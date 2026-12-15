// Car physics, collisions and damage.
//
// A deliberately robust semi-arcade model:
//   - On the ground the car is driven in its own frame: forward speed from engine, brakes and
//     drag; sideways speed bled off by tyre grip up to a friction limit (the handbrake cuts that
//     limit, so the tail steps out); heading from a bicycle model whose turn rate is capped by
//     the same grip, which makes the steering naturally speed-sensitive.
//   - Height is ballistic: gravity always applies and the ground only ever pushes up. On the
//     ground the vertical speed tracks the terrain, so a crest or the lip of a ramp launches the
//     car with exactly the vertical speed the slope gave it.
//   - The body is an oriented box on the map with a vertical span. Collisions use a
//     separating-axis test, a positional push-out and an impulse with a little restitution.
// Nothing here can divide by a vanishing number or feed back on itself, so it cannot blow up.
//
// See docs/ARCHITECTURE.md sections 4.3 (fields), 4.4 (events) and 5.3 (exports).

import { GRAVITY, RULES, SURFACES } from './config.js';
import { quat, clamp, clamp01 } from '../engine/math.js';

/** Handling constants shared by every car; per-car numbers come from the spec (CARS / RIVALS). */
export const VEHICLE_TUNE = {
  /** Share of spec.accel available as launch acceleration (m/s^2 per unit). */
  launch: 0.5,
  reverse: 0.38,
  /** Peak sideways tyre grip in m/s^2 on asphalt for grip 1.0. */
  lateralGrip: 24,
  /** How quickly sideways speed is scrubbed (1/s) before the grip limit bites. */
  lateralStiffness: 10,
  /** Fraction of lateral grip left with the handbrake on. */
  handbrakeGrip: 0.3,
  handbrakeDrag: 5,
  /** Extra pull below 5 m/s so every car can start on the steepest slope of the map. */
  hillStart: 0.6,
  /** Share of gravity along a slope that reaches the car. */
  slopePull: 0.6,
  /** Turn rate is capped at this fraction of what the tyres can hold. */
  yawGripUse: 0.95,
  /** Steering lock shrinks as 1 / (1 + k * speed01). */
  steerSpeedFalloff: 3.0,
  steerRate: 7,
  rollingDrag: 0.35,
  coastDrag: 1.6,
  restitution: 0.25,
  wallFriction: 0.25,
  carRestitution: 0.2,
  maxDents: 14,
};

const T = VEHICLE_TUNE;
const HITS = [];
const CA = [[0, 0], [0, 0], [0, 0], [0, 0]];
const CB = [[0, 0], [0, 0], [0, 0], [0, 0]];
const SAT = { nx: 0, nz: 0, depth: 0 };
const CP = [0, 0];
// into / otherInto: how fast the vehicle / the other car was driving into the contact (m/s, before the bounce)
const impactEvt = { vehicle: null, other: null, kind: '', speed: 0, x: 0, y: 0, z: 0, nx: 0, nz: 0, damage: 0, into: 0, otherInto: 0 };
const scrapeEvt = { vehicle: null, x: 0, y: 0, z: 0, speed: 0 };
const landEvt = { vehicle: null, speed: 0, airTime: 0 };
const wreckEvt = { vehicle: null, by: null };

/**
 * Create a vehicle from a car spec (an entry of CARS or RIVALS). Call resetVehicle() to place it.
 * @param {object} spec
 * @param {{ id: number, isPlayer?: boolean, x?: number, z?: number, yaw?: number }} o
 */
export function createVehicle(spec, { id, isPlayer = false, x = 0, z = 0, yaw = 0 }) {
  const wheels = [];
  for (let i = 0; i < 4; i++) {
    wheels.push({
      x: (i % 2 === 0 ? 1 : -1) * spec.track / 2, // FL, RL on the left (+X)
      y: spec.wheelRadius,
      z: (i < 2 ? 1 : -1) * spec.wheelBase / 2,
      steer: 0, spin: 0, radius: spec.wheelRadius, onGround: true, slip: 0,
    });
  }
  const v = {
    id, isPlayer, spec,
    pos: [x, 0, z], prevPos: [x, 0, z], vel: [0, 0, 0],
    yaw, yawRate: 0,
    quat: quat.fromEuler([0, 0, 0, 1], yaw), prevQuat: quat.fromEuler([0, 0, 0, 1], yaw),
    speed: 0, onGround: true, airTime: 0,
    wheels, rpm01: 0, slip01: 0, surface: 'asphalt',
    hp: spec.maxHp, maxHp: spec.maxHp, wrecked: false,
    dents: [], dentVersion: 0,
    radius: Math.hypot(spec.halfWidth, spec.halfLength),
    controls: { throttle: 0, steer: 0, handbrake: false, boost: false },
    boosting: false, ramPlate: false,
    // internal state
    pitch: 0, roll: 0, pitchRate: 0, rollRate: 0, steerAngle: 0,
    py: 0, groundY: 0, sus: 0, susVel: 0, gear: 0, revs: 0,
    hitCd: 0, scrapeCd: 0, pairCd: new Float32Array(16),
    landSpeed: 0, landAir: 0,
    wheelTop: 0, rampT: 0, touchT: 0,
  };
  return v;
}

/** Place the car upright and at rest on the ground at (x, z) facing yaw. Damage is kept. */
export function resetVehicle(v, world, x, z, yaw) {
  const y = world.heightAt(x, z);
  v.pos[0] = x; v.pos[1] = y; v.pos[2] = z;
  v.prevPos[0] = x; v.prevPos[1] = y; v.prevPos[2] = z;
  v.vel[0] = v.vel[1] = v.vel[2] = 0;
  v.yaw = yaw; v.yawRate = 0;
  v.pitchRate = v.rollRate = 0;
  v.steerAngle = 0; v.speed = 0;
  // sit the car on the ground under its four wheels, tilted with the slope
  const sy = Math.sin(yaw), cy = Math.cos(yaw), hx = v.spec.track / 2, hz = v.spec.wheelBase / 2;
  const hFL = world.heightAt(x + cy * hx + sy * hz, z - sy * hx + cy * hz);
  const hFR = world.heightAt(x - cy * hx + sy * hz, z + sy * hx + cy * hz);
  const hRL = world.heightAt(x + cy * hx - sy * hz, z - sy * hx - cy * hz);
  const hRR = world.heightAt(x - cy * hx - sy * hz, z + sy * hx - cy * hz);
  const gy = (hFL + hFR + hRL + hRR) / 4;
  v.pitch = Math.atan2((hRL + hRR - hFL - hFR) / 2, v.spec.wheelBase);
  v.roll = Math.atan2((hFL + hRL - hFR - hRR) / 2, v.spec.track);
  v.pos[1] = gy; v.prevPos[1] = gy;
  v.py = gy; v.groundY = gy; v.sus = 0; v.susVel = 0;
  v.wheelTop = Math.max(hFL, hFR, hRL, hRR); v.rampT = 0; v.touchT = 0;
  v.onGround = true; v.airTime = 0; v.landSpeed = 0;
  v.slip01 = 0; v.rpm01 = 0; v.revs = 0;
  v.surface = world.surfaceAt(x, z);
  quat.fromEuler(v.quat, yaw, v.pitch, v.roll);
  quat.copy(v.prevQuat, v.quat);
  for (let i = 0; i < 4; i++) {
    const w = v.wheels[i];
    w.y = w.radius; w.steer = 0; w.slip = 0; w.onGround = true;
  }
}

/** Advance one step. Collisions are resolved afterwards by the collide* functions. */
export function stepVehicle(v, world, dt) {
  const s = v.spec, c = v.controls, pos = v.pos, vel = v.vel;
  v.prevPos[0] = pos[0]; v.prevPos[1] = pos[1]; v.prevPos[2] = pos[2];
  quat.copy(v.prevQuat, v.quat);
  if (v.hitCd > 0) v.hitCd -= dt;
  if (v.scrapeCd > 0) v.scrapeCd -= dt;
  for (let i = 0; i < v.pairCd.length; i++) if (v.pairCd[i] > 0) v.pairCd[i] -= dt;
  if (v.rampT > 0) v.rampT -= dt;
  if (v.touchT > 0) v.touchT -= dt;

  const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw); // forward = (sy, cy), left = (cy, -sy)

  // ---- terrain under the four wheels
  const hx = s.track / 2, hz = s.wheelBase / 2;
  const hFL = world.heightAt(pos[0] + cy * hx + sy * hz, pos[2] - sy * hx + cy * hz);
  const hFR = world.heightAt(pos[0] - cy * hx + sy * hz, pos[2] + sy * hx + cy * hz);
  const hRL = world.heightAt(pos[0] + cy * hx - sy * hz, pos[2] - sy * hx - cy * hz);
  const hRR = world.heightAt(pos[0] - cy * hx - sy * hz, pos[2] + sy * hx - cy * hz);
  const groundY = (hFL + hFR + hRL + hRR) / 4;
  v.wheelTop = Math.max(hFL, hFR, hRL, hRR);
  const gPitch = Math.atan2((hRL + hRR - hFL - hFR) / 2, s.wheelBase); // front lower = nose down = positive
  const gRoll = Math.atan2((hFL + hRL - hFR - hRR) / 2, s.track); // left higher = leans right = positive
  const surfName = world.surfaceAt(pos[0], pos[2]);
  const surf = SURFACES[surfName] || SURFACES.asphalt;
  v.surface = surfName;

  // ---- height: ballistic, with the ground as a one-way constraint
  const wasGround = v.onGround;
  // How fast the ground under the car is rising. It is capped at what following the plane under
  // the four wheels would give, so a real slope launches the car off its crest while a sudden
  // step (a kerb, the flank of a ramp) is simply climbed, never turned into a leap.
  const slopeF = (hFL + hFR - hRL - hRR) / 2 / s.wheelBase;
  const slopeL = (hFL + hRL - hFR - hRR) / 2 / s.track;
  const follow = (vel[0] * sy + vel[2] * cy) * slopeF + (vel[0] * cy - vel[2] * sy) * slopeL;
  const groundVy = clamp((groundY - v.groundY) / dt, -40, Math.max(follow, 0) * 1.25 + 1);
  v.groundY = groundY;
  vel[1] -= GRAVITY * dt;
  v.py += vel[1] * dt;
  let grounded = false;
  if (v.py <= groundY + 0.02 || (wasGround && v.py - groundY < 0.1 && vel[1] - groundVy < 1.5)) {
    grounded = true;
    if (!wasGround) {
      const impact = groundVy - vel[1];
      if (v.airTime > 0.2 && impact > 1) {
        v.landSpeed = impact;
        v.landAir = v.airTime;
        v.susVel -= Math.min(impact, 14) * 0.4;
      }
    }
    v.py = groundY;
    vel[1] = groundVy;
  }
  v.onGround = grounded;
  v.airTime = grounded ? 0 : v.airTime + dt;

  const wrecked = v.wrecked;
  const thr = wrecked ? 0 : clamp(c.throttle, -1, 1);
  const hb = !wrecked && !!c.handbrake;
  const boost = !wrecked && !!v.boosting;
  let vf = vel[0] * sy + vel[2] * cy;
  let vl = vel[0] * cy - vel[2] * sy;
  const vf0 = vf;
  let wheelspin = 0, brakeLock = 0;

  if (grounded) {
    const grip = s.grip * surf.grip;
    const top = s.topSpeed * (boost ? RULES.nitro.topSpeedBoost : 1);
    const launch = s.accel * T.launch * (boost ? RULES.nitro.accelBoost : 1)
      * (vf < 5 ? 1 + T.hillStart * (1 - Math.max(vf, 0) / 5) : 1);
    // brakes work through the tyres: less bite on grass and dirt
    const brake = s.brake * surf.grip;

    // ---- longitudinal
    let aLong = 0, braking = false;
    if (thr > 0) {
      if (vf >= -0.5) {
        // Fades to exactly the rolling drag at top speed, so every car tops out at its spec figure.
        const u = clamp01(vf / top), u3 = u * u * u;
        aLong = thr * (launch * (1 - u3) + T.rollingDrag * u3);
        if (vf > top) aLong = -(vf - top) * 1.5; // ease back down when a boost ends
        if (vf < 6 && thr > 0.8) wheelspin = (1 - vf / 6) * 0.6;
      } else {
        aLong = brake * thr;
        braking = true;
      }
    } else if (thr < 0) {
      if (vf > 0.5) {
        aLong = brake * thr;
        braking = true;
        if (vf > 14 && thr < -0.9) brakeLock = 0.3;
      } else {
        const u = clamp01(-vf / s.reverseSpeed);
        aLong = s.accel * T.reverse * thr * (1 - u * u);
      }
    }
    aLong += GRAVITY * Math.sin(gPitch) * T.slopePull; // slopes pull
    vf += aLong * dt;
    if (braking && vf * vf0 < 0) vf = 0; // brakes stop the car, they do not reverse it

    let resist = T.rollingDrag + surf.drag * (2 + 0.12 * Math.abs(vf));
    if (thr === 0) resist += T.coastDrag + 0.03 * Math.abs(vf);
    // holding the throttle through a handbrake turn keeps some drive, so the slide carries on
    if (hb) resist += T.handbrakeDrag * grip * (1 - 0.5 * Math.max(0, thr));
    if (wrecked) resist += 3;
    const r = resist * dt;
    if (Math.abs(vf) <= r) vf = 0;
    else vf -= Math.sign(vf) * r;

    // ---- lateral: tyres scrub sideways speed, up to the friction limit
    const latMax = T.lateralGrip * grip;
    // a wreck is dead weight on dragging tyres: a heavier car can bulldoze it aside
    const lim = latMax * (hb ? T.handbrakeGrip : 1) * (wrecked ? 0.4 : 1) * dt;
    let dvl = -vl * T.lateralStiffness * dt;
    if (dvl > lim) dvl = lim; else if (dvl < -lim) dvl = -lim;
    vl += dvl;

    // parked: static friction holds the car, even on a slope
    if (thr === 0 && Math.abs(vf) < 0.5 && Math.abs(vl) < 0.5 && v.touchT <= 0) { vf = 0; vl = 0; }

    // ---- steering and heading
    const sp01 = clamp01(Math.abs(vf) / s.topSpeed);
    const lock = s.steerLock / (1 + T.steerSpeedFalloff * sp01);
    const targetSteer = wrecked ? 0 : -clamp(c.steer, -1, 1) * lock; // +steer = right = negative angle
    v.steerAngle += clamp(targetSteer - v.steerAngle, -T.steerRate * dt, T.steerRate * dt);
    let yawTarget = (vf * Math.tan(v.steerAngle)) / s.wheelBase;
    let yawMax = (latMax * T.yawGripUse) / Math.max(Math.abs(vf), 5);
    if (hb) { yawTarget *= 1.6; yawMax *= 2.3; }
    yawTarget = clamp(yawTarget, -yawMax, yawMax);
    v.yawRate += (yawTarget - v.yawRate) * clamp01(dt * (hb ? 5 : 10));

    vel[0] = sy * vf + cy * vl;
    vel[2] = cy * vf - sy * vl;

    // ---- body attitude: follow the ground, lean with acceleration
    const aMeasured = (vf - vf0) / dt;
    const tp = gPitch + clamp(-aMeasured * 0.0045, -0.05, 0.06);
    const tr = gRoll + clamp(vf * v.yawRate * 0.0035, -0.09, 0.09);
    v.pitchRate += ((tp - v.pitch) * 120 - v.pitchRate * 14) * dt;
    v.rollRate += ((tr - v.roll) * 120 - v.rollRate * 14) * dt;
  } else {
    // ---- airborne: keep momentum, let the nose follow the arc a little
    const drag = 1 - 0.03 * dt;
    vel[0] *= drag; vel[2] *= drag;
    v.yawRate *= 1 - 0.8 * dt;
    v.steerAngle += clamp(-clamp(c.steer, -1, 1) * s.steerLock * 0.5 - v.steerAngle, -T.steerRate * dt, T.steerRate * dt);
    const hs = Math.hypot(vel[0], vel[2]);
    const tp = clamp(-Math.atan2(vel[1], Math.max(hs, 6)) * 0.55, -0.5, 0.5);
    v.pitchRate += ((tp - v.pitch) * 7 - v.pitchRate * 2.4) * dt;
    v.rollRate += ((0 - v.roll) * 5 - v.rollRate * 2) * dt;
  }

  v.yaw += v.yawRate * dt;
  if (v.yaw > Math.PI) v.yaw -= Math.PI * 2; else if (v.yaw < -Math.PI) v.yaw += Math.PI * 2;
  v.pitch = clamp(v.pitch + v.pitchRate * dt, -0.9, 0.9);
  v.roll = clamp(v.roll + v.rollRate * dt, -0.7, 0.7);

  pos[0] += vel[0] * dt;
  pos[2] += vel[2] * dt;

  // ---- suspension squash (visual): a damped spring kicked by landings
  v.susVel += (-v.sus * 190 - v.susVel * 17) * dt;
  v.sus = clamp(v.sus + v.susVel * dt, -0.17, 0.09);
  if (v.sus <= -0.17 && v.susVel < 0) v.susVel = 0;
  pos[1] = v.py + (grounded ? v.sus : 0);

  quat.fromEuler(v.quat, v.yaw, v.pitch, v.roll);

  // ---- outputs
  const sy2 = Math.sin(v.yaw), cy2 = Math.cos(v.yaw);
  vf = vel[0] * sy2 + vel[2] * cy2;
  vl = vel[0] * cy2 - vel[2] * sy2;
  v.speed = vf;
  // sideways speed that counts as sliding: ordinary cornering stays well under 1
  const latSlip = grounded ? clamp01(Math.abs(vl) / (4 + 0.1 * Math.abs(vf))) : 0;
  const hbSlip = grounded && hb && Math.abs(vf) > 3 ? 0.85 : 0;
  v.slip01 = Math.max(latSlip, hbSlip, grounded ? wheelspin : 0);

  for (let i = 0; i < 4; i++) {
    const w = v.wheels[i];
    const front = i < 2;
    w.onGround = grounded;
    w.steer = front ? v.steerAngle : 0;
    // on the ground the wheels stay planted while the body dips; in the air they droop
    if (grounded) w.y = w.radius - v.sus;
    else w.y += (w.radius - 0.07 - w.y) * clamp01(dt * 18);
    if (!front && hb && grounded) {
      // locked
    } else {
      const rolling = grounded ? vf : front ? vf : vf + thr * 14;
      w.spin += ((rolling + (!front && wheelspin > 0 ? wheelspin * 22 : 0)) / w.radius) * dt;
      if (w.spin > 6283.185307179586 || w.spin < -6283.185307179586) w.spin %= 6283.185307179586; // whole turns: no visible jump
    }
    w.slip = front ? Math.max(latSlip, brakeLock) : Math.max(latSlip, hbSlip, wheelspin, brakeLock);
    if (!grounded) w.slip = 0;
  }

  // ---- engine revs: a five-speed box so the sound climbs and drops through the range
  const u = clamp01(Math.abs(vf) / (s.topSpeed * 1.02));
  const gear = Math.min(4, Math.floor(u * 5));
  let revs = 0.22 + 0.78 * (u * 5 - gear);
  if (!grounded) revs = thr > 0 ? 1 : 0.35;
  if (wrecked) revs = 0;
  v.gear = gear;
  v.revs += (revs - v.revs) * clamp01(dt * 9);
  v.rpm01 = v.revs;

  // last line of defence: never let a non-finite value escape into the rest of the game
  if (!(pos[0] === pos[0] && pos[1] === pos[1] && pos[2] === pos[2] && vel[0] === vel[0] && vel[2] === vel[2] && v.yaw === v.yaw)) {
    resetVehicle(v, world, v.prevPos[0] === v.prevPos[0] ? v.prevPos[0] : 0, v.prevPos[2] === v.prevPos[2] ? v.prevPos[2] : 0, 0);
  }
}

// ---------------------------------------------------------------- collision helpers

/** Corners of a vehicle's footprint into out[0..3] as [x, z]: FL, FR, RR, RL. */
function carCorners(v, out) {
  const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw);
  const hw = v.spec.halfWidth, hl = v.spec.halfLength;
  const x = v.pos[0], z = v.pos[2];
  out[0][0] = x + cy * hw + sy * hl; out[0][1] = z - sy * hw + cy * hl;
  out[1][0] = x - cy * hw + sy * hl; out[1][1] = z + sy * hw + cy * hl;
  out[2][0] = x - cy * hw - sy * hl; out[2][1] = z + sy * hw - cy * hl;
  out[3][0] = x + cy * hw - sy * hl; out[3][1] = z - sy * hw - cy * hl;
  return out;
}

/**
 * Separating-axis test between two oriented boxes on the map.
 * Box = centre (x, z), unit axes X = (ax, az) with half-size hx and Z = (-az... ) given explicitly.
 * Returns false when apart; otherwise fills SAT with the push-out normal (from B toward A) and depth.
 */
function satBoxes(ax, az, aXx, aXz, aHx, aZx, aZz, aHz, bx, bz, bXx, bXz, bHx, bZx, bZz, bHz) {
  const dx = ax - bx, dz = az - bz;
  let best = Infinity, nx = 0, nz = 0;
  for (let k = 0; k < 4; k++) {
    const ux = k === 0 ? aXx : k === 1 ? aZx : k === 2 ? bXx : bZx;
    const uz = k === 0 ? aXz : k === 1 ? aZz : k === 2 ? bXz : bZz;
    const rA = aHx * Math.abs(aXx * ux + aXz * uz) + aHz * Math.abs(aZx * ux + aZz * uz);
    const rB = bHx * Math.abs(bXx * ux + bXz * uz) + bHz * Math.abs(bZx * ux + bZz * uz);
    const dist = dx * ux + dz * uz;
    const overlap = rA + rB - Math.abs(dist);
    if (overlap <= 0) return false;
    if (overlap < best) {
      best = overlap;
      const sgn = dist >= 0 ? 1 : -1;
      nx = ux * sgn; nz = uz * sgn;
    }
  }
  SAT.nx = nx; SAT.nz = nz; SAT.depth = best;
  return true;
}

/** Deepest point(s) of a corner set along direction (dx, dz): writes the contact into CP. */
function supportPoint(corners, dx, dz) {
  let best = -Infinity, second = -Infinity, bi = 0, si = 0;
  for (let i = 0; i < 4; i++) {
    const d = corners[i][0] * dx + corners[i][1] * dz;
    if (d > best) { second = best; si = bi; best = d; bi = i; } else if (d > second) { second = d; si = i; }
  }
  if (best - second < 0.08) {
    CP[0] = (corners[bi][0] + corners[si][0]) / 2;
    CP[1] = (corners[bi][1] + corners[si][1]) / 2;
  } else {
    CP[0] = corners[bi][0];
    CP[1] = corners[bi][1];
  }
  return CP;
}

/** Turn a velocity change applied at a contact point into a bounded yaw kick. */
function yawKick(v, px, pz, dvx, dvz) {
  const rx = px - v.pos[0], rz = pz - v.pos[2];
  const inertia = (v.spec.halfWidth * v.spec.halfWidth + v.spec.halfLength * v.spec.halfLength) / 3;
  v.yawRate = clamp(v.yawRate + clamp(((rz * dvx - rx * dvz) / inertia) * 0.3, -2.2, 2.2), -5, 5);
}

/** World point -> car space [lx, lz] written into CP. */
function toCar(v, x, z) {
  const dx = x - v.pos[0], dz = z - v.pos[2];
  const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw);
  CP[0] = dx * cy - dz * sy;
  CP[1] = dx * sy + dz * cy;
  return CP;
}

/** Shared response to hitting something immovable with outward normal (nx, nz) at (px, pz). */
function hitStatic(v, nx, nz, depth, px, pz, kind, bus) {
  const pos = v.pos, vel = v.vel;
  pos[0] += nx * (depth + 0.001);
  pos[2] += nz * (depth + 0.001);
  const vn = vel[0] * nx + vel[2] * nz;
  if (vn >= 0) return;
  const closing = -vn;
  const e = closing > 3 ? T.restitution : 0;
  let dvx = -(1 + e) * vn * nx, dvz = -(1 + e) * vn * nz;
  // friction along the surface: glancing blows keep most of their speed
  const tx = -nz, tz = nx;
  const vt = vel[0] * tx + vel[2] * tz;
  const cut = Math.min(Math.abs(vt), T.wallFriction * closing) * Math.sign(vt);
  dvx -= cut * tx; dvz -= cut * tz;
  vel[0] += dvx; vel[2] += dvz;
  yawKick(v, px, pz, dvx, dvz);

  let damage = 0;
  if (closing > RULES.damage.minSpeed) {
    damage = (closing - RULES.damage.minSpeed) * RULES.damage.wallScale * (v.ramPlate ? RULES.damage.ramPlateTaken : 1);
    damage = Math.min(damage, v.maxHp * RULES.damage.maxHitFraction);
  }
  if (closing > 1.5 && v.hitCd <= 0) {
    v.hitCd = 0.25;
    if (bus) {
      impactEvt.vehicle = v; impactEvt.other = null; impactEvt.kind = kind; impactEvt.speed = closing;
      impactEvt.x = px; impactEvt.y = pos[1] + 0.5; impactEvt.z = pz; impactEvt.nx = nx; impactEvt.nz = nz; impactEvt.damage = damage;
      impactEvt.into = closing; impactEvt.otherInto = 0;
      bus.emit('impact', impactEvt);
    }
    if (damage > 0) {
      const l = toCar(v, px, pz);
      damageVehicle(v, damage, l[0], 0.55, l[1], bus, null);
    }
  } else if (Math.abs(vt) > 3 && v.scrapeCd <= 0 && v.hitCd <= 0.15) {
    v.scrapeCd = 0.1;
    if (bus) {
      scrapeEvt.vehicle = v; scrapeEvt.x = px; scrapeEvt.y = pos[1] + 0.4; scrapeEvt.z = pz; scrapeEvt.speed = Math.abs(vt);
      bus.emit('scrape', scrapeEvt);
    }
  }
}

/** Resolve the car against static colliders and the world bounds. Emits impact / scrape / land. */
export function collideVehicleWorld(v, world, bus) {
  const s = v.spec, pos = v.pos;

  if (v.landSpeed > 0) {
    if (bus && v.landSpeed > 2) {
      landEvt.vehicle = v; landEvt.speed = v.landSpeed; landEvt.airTime = v.landAir;
      bus.emit('land', landEvt);
    }
    v.landSpeed = 0;
  }

  const n = world.queryColliders(pos[0], pos[2], v.radius + 0.6, HITS);
  for (let i = 0; i < n; i++) {
    const c = HITS[i];
    // a car flying above an obstacle, or passing under one, misses it
    if (pos[1] > c.y1 - 0.3 || pos[1] + s.height < c.y0) continue;
    if (c.kind === 'ramp') {
      // The plates around a jump ramp only stop cars at ground level. A car with a wheel on the
      // ramp itself is above them, and stays clear of them for a moment after it leaves the lip.
      if (v.wheelTop > c.y0 + 0.3) v.rampT = 0.6;
      if (v.rampT > 0) continue;
    }
    const sy = Math.sin(v.yaw), cy = Math.cos(v.yaw);
    if (!satBoxes(pos[0], pos[2], cy, -sy, s.halfWidth, sy, cy, s.halfLength, c.x, c.z, c.cos, -c.sin, c.hx, c.sin, c.cos, c.hz)) continue;
    let nx = SAT.nx, nz = SAT.nz, depth = SAT.depth;
    // Deep overlap (a fast hit on something thin): push back toward the side the car came from.
    if (depth > 0.9) {
      const px = v.prevPos[0] - c.x, pz = v.prevPos[2] - c.z;
      const dx = pos[0] - c.x, dz = pos[2] - c.z;
      for (let k = 0; k < 2; k++) {
        const ux = k === 0 ? c.cos : c.sin, uz = k === 0 ? -c.sin : c.cos;
        const half = k === 0 ? c.hx : c.hz;
        const rA = s.halfWidth * Math.abs(cy * ux - sy * uz) + s.halfLength * Math.abs(sy * ux + cy * uz);
        const was = px * ux + pz * uz;
        if (Math.abs(was) >= half + rA - 0.05) {
          const sgn = was >= 0 ? 1 : -1;
          nx = ux * sgn; nz = uz * sgn;
          depth = half + rA - (dx * ux + dz * uz) * sgn;
          break;
        }
      }
    }
    carCorners(v, CA);
    const cp = supportPoint(CA, -nx, -nz);
    hitStatic(v, nx, nz, depth, cp[0], cp[1], c.kind, bus);
  }

  // world bounds: four walls facing inward
  const b = world.bounds;
  carCorners(v, CA);
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, ix0 = 0, ix1 = 0, iz0 = 0, iz1 = 0;
  for (let i = 0; i < 4; i++) {
    if (CA[i][0] < minX) { minX = CA[i][0]; ix0 = i; }
    if (CA[i][0] > maxX) { maxX = CA[i][0]; ix1 = i; }
    if (CA[i][1] < minZ) { minZ = CA[i][1]; iz0 = i; }
    if (CA[i][1] > maxZ) { maxZ = CA[i][1]; iz1 = i; }
  }
  if (minX < b.minX) hitStatic(v, 1, 0, b.minX - minX, CA[ix0][0], CA[ix0][1], 'bounds', bus);
  else if (maxX > b.maxX) hitStatic(v, -1, 0, maxX - b.maxX, CA[ix1][0], CA[ix1][1], 'bounds', bus);
  if (minZ < b.minZ) hitStatic(v, 0, 1, b.minZ - minZ, CA[iz0][0], CA[iz0][1], 'bounds', bus);
  else if (maxZ > b.maxZ) hitStatic(v, 0, -1, maxZ - b.maxZ, CA[iz1][0], CA[iz1][1], 'bounds', bus);
}

/**
 * How a car takes a hit depending on where it lands: the rammer is hurt less, a side hit more.
 * `into` is the car's speed toward the other car just before the impact.
 */
function takenFactor(v, px, pz, into) {
  const l = toCar(v, px, pz);
  const frontal = Math.abs(l[1]) > v.spec.halfLength * 0.75;
  const side = !frontal && Math.abs(l[0]) > v.spec.halfWidth * 0.7;
  if (frontal && into > 2) return 0.5;
  if (frontal) return 0.8; // bumpers are made to be hit
  if (side) return 1.25;
  return 1;
}

/** Resolve two cars against each other. Emits impact for both. */
export function collideVehiclePair(a, b, bus) {
  const dx0 = a.pos[0] - b.pos[0], dz0 = a.pos[2] - b.pos[2];
  const rr = a.radius + b.radius;
  if (dx0 * dx0 + dz0 * dz0 > rr * rr) return;
  // one flying over the other
  if (a.pos[1] > b.pos[1] + b.spec.height - 0.3 || b.pos[1] > a.pos[1] + a.spec.height - 0.3) return;
  const sa = Math.sin(a.yaw), ca = Math.cos(a.yaw), sb = Math.sin(b.yaw), cb = Math.cos(b.yaw);
  if (!satBoxes(a.pos[0], a.pos[2], ca, -sa, a.spec.halfWidth, sa, ca, a.spec.halfLength,
    b.pos[0], b.pos[2], cb, -sb, b.spec.halfWidth, sb, cb, b.spec.halfLength)) return;
  const nx = SAT.nx, nz = SAT.nz, depth = SAT.depth; // from b toward a
  a.touchT = 0.3; b.touchT = 0.3;
  const ma = a.spec.mass, mb = b.spec.mass;
  const wa = 1 / ma, wb = 1 / mb, wsum = wa + wb;

  // push apart, heavier car moves less
  const ka = wa / wsum, kb = wb / wsum;
  a.pos[0] += nx * depth * ka; a.pos[2] += nz * depth * ka;
  b.pos[0] -= nx * depth * kb; b.pos[2] -= nz * depth * kb;

  // contact point: the corner of one car that is buried deepest in the other
  carCorners(a, CA);
  carCorners(b, CB);
  const pa = supportPoint(CA, -nx, -nz);
  const pax = pa[0], paz = pa[1];
  const pb = supportPoint(CB, nx, nz);
  const px = (pax + pb[0]) / 2, pz = (paz + pb[1]) / 2;

  const vrel = (a.vel[0] - b.vel[0]) * nx + (a.vel[2] - b.vel[2]) * nz;
  if (vrel >= 0) return;
  const closing = -vrel;
  // who was driving into whom, measured before the bounce changes the velocities
  const intoA = -(a.vel[0] * nx + a.vel[2] * nz);
  const intoB = b.vel[0] * nx + b.vel[2] * nz;
  const e = closing > 3 ? T.carRestitution : 0;
  const j = (-(1 + e) * vrel) / wsum;
  const dax = nx * j * wa, daz = nz * j * wa, dbx = -nx * j * wb, dbz = -nz * j * wb;
  a.vel[0] += dax; a.vel[2] += daz;
  b.vel[0] += dbx; b.vel[2] += dbz;
  yawKick(a, px, pz, dax, daz);
  yawKick(b, px, pz, dbx, dbz);

  if (closing <= 1.5 || a.pairCd[b.id & 15] > 0) return;
  a.pairCd[b.id & 15] = 0.25;
  b.pairCd[a.id & 15] = 0.25;

  const D = RULES.damage;
  let da = 0, db = 0;
  if (closing > D.minSpeed || ((a.isPlayer || b.isPlayer) && closing > 1.5)) {
    // two prototypes hitting each other do little harm, or the fleet would write itself off
    const scale = D.carScale * 2 * (a.isPlayer || b.isPlayer ? 1 : D.rivalVsRival);
    // A shunt from behind closes slowly however fast the rammer is going, so the player's own
    // speed into the hit counts for part of it: chasing a prototype down and hitting it must hurt it.
    const hitA = Math.max(closing, b.isPlayer ? intoB * D.playerShunt : 0) - D.minSpeed;
    const hitB = Math.max(closing, a.isPlayer ? intoA * D.playerShunt : 0) - D.minSpeed;
    da = Math.max(0, hitA) * scale * (mb / (ma + mb)) * b.spec.ramPower * takenFactor(a, px, pz, intoA)
      * (a.isPlayer ? D.playerTaken : 1) * (b.ramPlate ? D.ramPlateDealt : 1) * (a.ramPlate ? D.ramPlateTaken : 1);
    db = Math.max(0, hitB) * scale * (ma / (ma + mb)) * a.spec.ramPower * takenFactor(b, px, pz, intoB)
      * (b.isPlayer ? D.playerTaken : 1) * (a.ramPlate ? D.ramPlateDealt : 1) * (b.ramPlate ? D.ramPlateTaken : 1);
    // the player's own rams are what the game is about: they hit harder and may take a bigger bite
    if (b.isPlayer && intoB > 2) da *= D.playerDealt;
    if (a.isPlayer && intoA > 2) db *= D.playerDealt;
    da = Math.min(da, a.maxHp * (b.ramPlate ? D.ramPlateHitFraction : b.isPlayer ? D.playerHitFraction : D.maxHitFraction));
    db = Math.min(db, b.maxHp * (a.ramPlate ? D.ramPlateHitFraction : a.isPlayer ? D.playerHitFraction : D.maxHitFraction));
  }
  // nothing left to damage on a wreck
  if (a.wrecked) da = 0;
  if (b.wrecked) db = 0;
  const y = Math.max(a.pos[1], b.pos[1]) + 0.55;
  if (bus) {
    impactEvt.vehicle = a; impactEvt.other = b; impactEvt.kind = 'car'; impactEvt.speed = closing;
    impactEvt.x = px; impactEvt.y = y; impactEvt.z = pz; impactEvt.nx = nx; impactEvt.nz = nz; impactEvt.damage = da;
    impactEvt.into = intoA; impactEvt.otherInto = intoB;
    bus.emit('impact', impactEvt);
    impactEvt.vehicle = b; impactEvt.other = a; impactEvt.nx = -nx; impactEvt.nz = -nz; impactEvt.damage = db;
    impactEvt.into = intoB; impactEvt.otherInto = intoA;
    bus.emit('impact', impactEvt);
  }
  if (da > 0) { const l = toCar(a, px, pz); damageVehicle(a, da, l[0], 0.55, l[1], bus, b); }
  if (db > 0) { const l = toCar(b, px, pz); damageVehicle(b, db, l[0], 0.55, l[1], bus, a); }
}

/**
 * Remove hp and leave a dent at the car-space point (lx, ly, lz). Emits 'wreck' when hp reaches 0.
 * @param {object|null} by  the vehicle responsible, if any
 */
export function damageVehicle(v, amount, lx, ly, lz, bus, by = null) {
  if (!(amount > 0) || v.wrecked) return;
  v.hp = Math.max(0, v.hp - amount);

  const hw = v.spec.halfWidth, hl = v.spec.halfLength;
  const x = clamp(lx, -hw, hw), z = clamp(lz, -hl, hl), yy = clamp(ly, 0.25, v.spec.height);
  const depth = clamp(amount * 0.014, 0.05, 0.4), radius = clamp(0.5 + amount * 0.02, 0.5, 1.1);
  let merged = false;
  for (let i = 0; i < v.dents.length; i++) {
    const d = v.dents[i];
    if (Math.abs(d.x - x) + Math.abs(d.z - z) < 0.7) {
      d.depth = Math.min(0.4, d.depth + depth * 0.6);
      d.radius = Math.max(d.radius, radius);
      merged = true;
      break;
    }
  }
  if (!merged) {
    if (v.dents.length >= T.maxDents) {
      let si = 0;
      for (let i = 1; i < v.dents.length; i++) if (v.dents[i].depth < v.dents[si].depth) si = i;
      v.dents.splice(si, 1);
    }
    v.dents.push({ x, y: yy, z, depth, radius });
  }
  v.dentVersion++;

  if (v.hp <= 0) {
    v.wrecked = true;
    v.boosting = false;
    // A write-off goes out with a bang: popped off the ground and sent spinning.
    const side = v.dentVersion % 2 ? 1 : -1;
    v.vel[1] = Math.max(v.vel[1], 0) + 7;
    v.py += 0.12;
    v.onGround = false;
    v.yawRate += side * 3.2;
    v.pitchRate += 2.5;
    v.rollRate -= side * 2;
    if (bus) {
      wreckEvt.vehicle = v; wreckEvt.by = by;
      bus.emit('wreck', wreckEvt);
    }
  }
}

/** Restore `fraction` of maxHp and beat the dents back out by about the same share. */
export function repairVehicle(v, fraction) {
  if (v.wrecked) return;
  v.hp = Math.min(v.maxHp, v.hp + v.maxHp * fraction);
  const keep = clamp01(1 - fraction * 1.2);
  for (let i = v.dents.length - 1; i >= 0; i--) {
    v.dents[i].depth *= keep;
    if (v.dents[i].depth < 0.04) v.dents.splice(i, 1);
  }
  v.dentVersion++;
}
