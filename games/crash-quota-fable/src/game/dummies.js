// Crash-test dummies: the forty runaways loitering around the proving ground.
//
// Each dummy is a little state machine:
//   idle  - stands, sways, turns to watch the nearest car, waves now and then
//   walk  - wanders inside its home circle, or follows its path ('pace' / 'jog')
//   flee  - a moving car is bearing down on it: arms up, dodging sideways out of its path
//   fly   - knocked: a tumbling body under gravity, bouncing once or twice
//   down  - lying in a heap for DUMMY.lingerTime seconds, then
//   gone  - no longer simulated or drawn
//
// On their feet, dummies are circles that slide around static colliders and follow the
// terrain. A car that touches one either knocks it flying (closing speed at or above
// DUMMY.knockSpeed, emits 'dummyHit') or merely shoves it aside.
//
// How a dummy LOOKS in each state lives in ../art/dummy-art.js: this module only eases a
// few blend weights per dummy (d.anim) and writeDummyInstances() hands them to the rig.
//
// Pure JS, deterministic for a seed (all randomness comes from the rng given to
// createDummies), no allocations in the step and write paths.

import { DUMMY, GRAVITY, PALETTE } from './config.js';
import { pointInBox, pointVelocity, toWorld } from './kit.js';
import { m4, quat, TAU, clamp, clamp01, damp, dampAngle, angleDiff, wrapAngle, hash2, yawFromDir } from '../engine/math.js';
import { toRgb } from '../engine/geom.js';
import { DUMMY_RIG, createDummyAnim, createDummyPose, poseDummy, writeDummyMatrices, dummyStepLength } from '../art/dummy-art.js';

/** The four instanced meshes of a dummy, in the order the view draws them. */
export const DUMMY_PARTS = ['torso', 'head', 'arm', 'leg'];

// ---------------------------------------------------------------- tuning
/** Colour variants and how common each one is. Yellow is the classic. */
const VARIANTS = [
  { name: 'yellow', color: PALETTE.dummyYellow, weight: 4 },
  { name: 'orange', color: PALETTE.dummyOrange, weight: 2.5 },
  { name: 'white', color: PALETTE.dummyWhite, weight: 2 },
  { name: 'blue', color: PALETTE.dummyBlue, weight: 1.5 },
];
const VARIANT_TOTAL = VARIANTS.reduce((sum, v) => sum + v.weight, 0);

/** Idle dummies watch (and wave at) the nearest car within this range (m). */
const LOOK_RANGE = 45;
/** Cars slower than this (m/s) scare nobody. */
const FEAR_MIN_SPEED = 2.5;
/** A car this far past a dummy (m) has stopped being a threat. */
const FEAR_REAR = 1.5;
/** "Heading roughly its way": the car's path passes within BASE + SLOPE * distance-ahead of the dummy. */
const FEAR_CONE_BASE = 3;
const FEAR_CONE_SLOPE = 0.55;
/** Seconds between the danger passing and a dummy setting off for home. */
const CALM_TIME = 2;
/** ...of which it keeps running for RUN_ON seconds and takes SLOW_DOWN to come to a halt. */
const RUN_ON = 0.7;
const SLOW_DOWN = 0.4;
/** Magnet tow speed (m/s). */
const MAGNET_SPEED = 9;
/** Accelerations (m/s^2): strolling, bolting, being towed. */
const ACCEL_WALK = 7;
const ACCEL_FLEE = 18;
const ACCEL_MAGNET = 30;
/**
 * queryColliders() works with bounding circles, but pointInBox() grows a box with square
 * corners: query this much wider than the margin so the corner regions are not missed.
 */
const QUERY_PAD = Math.SQRT2 + 0.01;
/** Colliders whose top is this little above a dummy's feet are stepped over (m). */
const STEP_UP = 0.25;
const EPS = 1e-4;

/** Bodywork heading more than this far (cosine) away from a dummy it touches is leaving, not hitting. */
const AWAY_COS = 0.35;
/** A body that is already flying or down is punted again only by a car closing this fast (m/s)... */
const PUNT_SPEED = 6;
/** ...and at most once per this many seconds. */
const PUNT_COOLDOWN = 0.4;
/** Launch = this fraction of the car's velocity at the contact point. */
const LAUNCH_KEEP = 0.9;
const KICK_MIN = 4;
const KICK_MAX = 9;
/** Fraction of its horizontal velocity a car of average mass loses per knock-down. */
const CAR_SLOWDOWN = 0.015;
const CAR_MASS_REF = 1400;

/**
 * How far below its centre a tumbling body reaches when its long axis is vertical, on top of
 * DUMMY_RIG.restHeight (m at scale 1): the feet when it is upright, the head when it is upside
 * down. Flailing limbs make both a little shorter than the rig lengths.
 */
const REACH_FEET = 0.62;
const REACH_HEAD = 0.72;
/** Footprint radius of a flying or lying body against walls and cars (m). */
const BODY_RADIUS = 0.3;
const AIR_DRAG = 0.25;
const BOUNCE_FIRST = 0.42;
const BOUNCE_NEXT = 0.3;
/** Horizontal speed kept through a ground bounce. */
const BOUNCE_GRIP = 0.7;
/** A bounce weaker than this (m/s) is not worth another hop: the body stays down. */
const BOUNCE_MIN = 2;
/** Deceleration of a body sliding on the ground (m/s^2). */
const SLIDE_FRICTION = 14;

// ---------------------------------------------------------------- scratch (no allocations per step)
const NONE = [];
const NEAR = [];
const L2 = [0, 0];
const W2 = [0, 0];
const PV = [0, 0];
const OUT = [0, 0];
const V3A = [0, 0, 0];
const V3B = [0, 0, 0];
const AXIS_UP = [0, 1, 0];
const AXIS_FRONT = [0, 0, 1];
const POSE = createDummyPose();
/** What a dummy noticed this step: the car to watch, and the car to run from (see sense()). */
const SENSE = { look: null, lookDist: 0, threat: null, lat: 0, fx: 0, fz: 0, awayX: 0, awayZ: 0 };

// ---------------------------------------------------------------- creation
/**
 * Create the dummy population, one per entry of world.spawns.dummies.
 * @param {object} world see docs/ARCHITECTURE.md 4.2
 * @param {object} rng seeded generator from makeRng(); it is kept on D and drives every random choice
 * @returns {object} D = { items, total, remaining (dummies never knocked down yet), rng, time,
 *   solid (set by writeDummyInstances) }. Each item:
 *   id, x, y, z, yaw, state ('idle' | 'walk' | 'flee' | 'fly' | 'down' | 'gone'), alive (false after its
 *   first knock-down), variant, color [r, g, b], scale, behavior, group, vx, vy, vz, speed, anim ...
 *   (x, y, z) is the point on the ground under a dummy that is on its feet, and the centre of the body
 *   once it is flying or down.
 */
export function createDummies(world, rng) {
  const spawns = (world.spawns && world.spawns.dummies) || NONE;
  const items = [];
  for (let i = 0; i < spawns.length; i++) items.push(makeDummy(i, spawns[i], world, rng));
  return { items, total: items.length, remaining: items.length, rng, time: 0, solid: 0 };
}

function pickVariant(u) {
  let acc = u * VARIANT_TOTAL;
  for (let i = 0; i < VARIANTS.length; i++) {
    acc -= VARIANTS[i].weight;
    if (acc < 0) return i;
  }
  return 0;
}

/** Stable number for a spawn group, whatever its type (number, string, missing). */
function groupKey(group) {
  if (typeof group === 'number') return group | 0;
  const s = String(group);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h;
}

function makeDummy(id, sp, world, rng) {
  // Most of a group wears the same colour, so clusters read as little crews.
  const variant = rng.chance(0.6) ? pickVariant(hash2(groupKey(sp.group), 7919)) : pickVariant(rng.next());
  const base = toRgb(VARIANTS[variant].color);
  const shade = rng.range(0.93, 1.03);
  const scale = rng.range(0.93, 1.07);
  const path = (sp.behavior === 'pace' || sp.behavior === 'jog') && sp.path && sp.path.length >= 2 ? sp.path : null;
  const anim = createDummyAnim();
  anim.t = rng.range(0, 40);
  const d = {
    id,
    x: sp.x, y: 0, z: sp.z, yaw: sp.yaw || 0,
    state: 'idle',
    alive: true,
    // identity
    variant: VARIANTS[variant].name,
    color: [Math.min(1, base[0] * shade), Math.min(1, base[1] * shade), Math.min(1, base[2] * shade)],
    scale,
    radius: DUMMY.radius,
    behavior: sp.behavior || 'idle',
    group: sp.group,
    homeX: sp.homeX ?? sp.x, homeZ: sp.homeZ ?? sp.z, homeR: sp.homeR ?? 4,
    /** Where an 'idle' dummy stands, and the way it faces there. */
    postX: sp.x, postZ: sp.z, postYaw: sp.yaw || 0,
    path, pathIndex: 0, pathDir: 1,
    /** Personal speed factor. */
    pace: rng.range(0.9, 1.1),
    // motion
    vx: 0, vy: 0, vz: 0,
    /** Ground speed actually achieved last step (m/s). */
    speed: 0,
    hasTarget: false, targetX: sp.x, targetZ: sp.z,
    /** Counts down while idle; the next stroll starts at 0. */
    timer: path ? rng.range(0, 1.5) : rng.range(0.5, 4),
    legTime: 0, legLimit: 0, stuck: 0,
    /** Sidestepping an obstacle: -1 / +1 = to the right / left of where it wants to go, 0 = not. */
    detour: 0, sidesteps: 0,
    turning: false,
    // fear
    calm: 0, startle: 0, dodge: 1, fleeX: 0, fleeZ: 1, blocked: 0,
    calmTime: CALM_TIME * rng.range(0.85, 1.25),
    /** Being towed by the magnet... */
    pulled: false,
    /** ...toward a spot this far (m) to the side of the magnet point. */
    lane: rng.range(-0.8, 0.8),
    // waving
    waveTimer: rng.range(2, 9), waveTime: 0,
    // knocked
    quat: quat.create(), flat: quat.create(),
    wx: 0, wy: 0, wz: 0,
    bounces: 0,
    /** Seconds until it may be punted again. */
    punt: 0,
    /** Seconds spent lying down. */
    downTime: 0,
    /** Times it has been knocked or punted. */
    hits: 0,
    anim,
  };
  // A spawn inside a wall would never get out by walking.
  d.y = world.heightAt(d.x, d.z);
  OUT[0] = d.x;
  OUT[1] = d.z;
  if (resolveStatic(world, d)) { d.x = OUT[0]; d.z = OUT[1]; }
  d.y = world.heightAt(d.x, d.z);
  return d;
}

// ---------------------------------------------------------------- step
/**
 * Advance every dummy by dt seconds.
 * @param {object} D from createDummies()
 * @param {object} ctx { world, vehicles, bus, time, magnet: null | { x, z, radius } }
 * @param {number} dt seconds
 */
export function stepDummies(D, ctx, dt) {
  if (!(dt > 0)) return;
  const world = ctx.world;
  const vehicles = ctx.vehicles || NONE;
  const bus = ctx.bus || null;
  const magnet = ctx.magnet || null;
  const items = D.items;
  D.time += dt;
  keepApart(items);
  for (let i = 0; i < items.length; i++) {
    const d = items[i];
    if (d.state === 'gone') continue;
    if (d.state === 'fly') stepFly(D, d, world, vehicles, bus, dt);
    else if (d.state === 'down') stepDown(D, d, world, vehicles, bus, dt);
    else stepOnFeet(D, d, world, vehicles, bus, magnet, dt);
  }
}

/** Walkers nudge each other apart instead of strolling through one another. */
function keepApart(items) {
  const min = DUMMY.radius * 2;
  for (let i = 0; i < items.length; i++) {
    const a = items[i];
    if (a.state !== 'walk' && a.state !== 'flee') continue;
    for (let j = 0; j < items.length; j++) {
      if (j === i) continue;
      const b = items[j];
      if (b.state !== 'idle' && b.state !== 'walk' && b.state !== 'flee') continue;
      const dx = a.x - b.x, dz = a.z - b.z;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min * min || d2 < 1e-8) continue;
      const dist = Math.sqrt(d2);
      const push = Math.min((min - dist) * 8, 1.5);
      a.vx += (dx / dist) * push;
      a.vz += (dz / dist) * push;
    }
  }
}

/**
 * Look around: SENSE.look = nearest car within LOOK_RANGE (something to stare at),
 * SENSE.threat = nearest live, moving car that is close and heading roughly this way.
 */
function sense(d, vehicles) {
  let look = null, lookD2 = LOOK_RANGE * LOOK_RANGE;
  let threat = null, threatD2 = Infinity;
  const far2 = DUMMY.fleeRadius * DUMMY.fleeRadius;
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    const dx = d.x - v.pos[0], dz = d.z - v.pos[2];
    const d2 = dx * dx + dz * dz;
    if (d2 < lookD2) { lookD2 = d2; look = v; }
    // Nobody runs from a car beyond the flee radius, whatever its speed: skip the rest.
    if (v.wrecked || d2 >= threatD2 || d2 > far2) continue;
    const vx = v.vel[0], vz = v.vel[2];
    const sp = Math.sqrt(vx * vx + vz * vz);
    if (sp < FEAR_MIN_SPEED) continue;
    // Slow cars have to come closer before anyone bothers to run.
    const reach = Math.min(DUMMY.fleeRadius, 4 + sp * 1.1);
    if (d2 > reach * reach) continue;
    const along = (dx * vx + dz * vz) / sp;
    if (along < -FEAR_REAR) continue;
    const lat = (dx * vz - dz * vx) / sp; // + = the dummy stands to the left of the car's path
    if (Math.abs(lat) > FEAR_CONE_BASE + FEAR_CONE_SLOPE * Math.max(0, along)) continue;
    const dist = Math.sqrt(d2) || 1;
    threat = v;
    threatD2 = d2;
    SENSE.lat = lat;
    SENSE.fx = vx / sp;
    SENSE.fz = vz / sp;
    SENSE.awayX = dx / dist;
    SENSE.awayZ = dz / dist;
  }
  SENSE.look = look;
  SENSE.lookDist = Math.sqrt(lookD2);
  SENSE.threat = threat;
}

/**
 * Working values of stepOnFeet(): the way a dummy wants to go, how fast, how hard it
 * accelerates and turns, the heading to face, and where it stood before moving. They live in a
 * typed array rather than in local variables: a float that is assigned in several branches, or
 * handed to a function the engine does not inline, is boxed on the heap, and this runs for
 * every standing dummy every step.
 */
const GO = new Float64Array(8);
const DIR_X = 0, DIR_Z = 1, WANT = 2, ACCEL = 3, TURN = 4, FACE_YAW = 5, FROM_X = 6, FROM_Z = 7;

function stepOnFeet(D, d, world, vehicles, bus, magnet, dt) {
  const rng = D.rng;
  const a = d.anim;
  const G = GO;
  sense(d, vehicles);
  const threat = SENSE.threat;
  G[DIR_X] = 0;
  G[DIR_Z] = 0;
  G[WANT] = 0;
  G[ACCEL] = ACCEL_WALK;
  G[TURN] = 9;
  G[FACE_YAW] = d.yaw;
  let face = false;

  // ---- what does it want to do?
  let pulled = false;
  if (magnet && d.alive) {
    let mx = magnet.x - d.x, mz = magnet.z - d.z;
    const md = Math.sqrt(mx * mx + mz * mz);
    if (md < magnet.radius) {
      // The magnet beats everything, fear included.
      pulled = true;
      if (md > 0.5) {
        // Each dummy is drawn to its own spot a little to one side of the point, so a crowd
        // arrives as a front rather than in single file.
        const side = (d.lane * Math.min(1, md / 4)) / md;
        mx += mz * side;
        mz -= (magnet.x - d.x) * side;
        const ml = Math.sqrt(mx * mx + mz * mz);
        G[DIR_X] = mx / ml;
        G[DIR_Z] = mz / ml;
        G[WANT] = MAGNET_SPEED;
        G[FACE_YAW] = yawFromDir(mx, mz);
        face = true;
      }
      G[ACCEL] = ACCEL_MAGNET;
      G[TURN] = 12;
    }
  }
  if (pulled !== d.pulled) {
    d.pulled = pulled;
    d.state = 'walk';
    d.hasTarget = false;
    d.calm = 0;
    d.waveTime = 0;
    d.detour = 0;
    d.sidesteps = 0;
  }

  if (!pulled) {
    if (threat) {
      if (d.state !== 'flee') {
        d.state = 'flee';
        d.startle = rng.range(0.04, 0.2);
        d.dodge = Math.abs(SENSE.lat) > 0.5 ? Math.sign(SENSE.lat) : rng.sign();
        d.blocked = 0;
        d.waveTime = 0;
        d.turning = false;
      } else if (SENSE.lat * d.dodge < -1.2) {
        d.dodge = -d.dodge; // the car swung right across: dodge the other way
      }
      d.calm = d.calmTime;
      // Sideways out of the car's path, with a little "away from the car" mixed in.
      const fx = SENSE.fz * d.dodge + SENSE.awayX * 0.45;
      const fz = -SENSE.fx * d.dodge + SENSE.awayZ * 0.45;
      const fl = Math.sqrt(fx * fx + fz * fz) || 1;
      d.fleeX = fx / fl;
      d.fleeZ = fz / fl;
    }

    if (d.state === 'flee') {
      if (!threat) d.calm -= dt;
      d.startle -= dt;
      if (d.calm <= 0) {
        // Calm again: head home.
        d.state = 'walk';
        d.hasTarget = false;
      } else {
        G[DIR_X] = d.fleeX;
        G[DIR_Z] = d.fleeZ;
        // Keep running a moment after the danger has passed, then pull up and look around.
        const run = clamp01((d.calm - (d.calmTime - RUN_ON - SLOW_DOWN)) / SLOW_DOWN);
        if (d.startle <= 0) G[WANT] = DUMMY.fleeSpeed * d.pace * run;
        G[ACCEL] = ACCEL_FLEE;
        G[TURN] = 14;
      }
    } else if (d.state === 'idle') {
      d.timer -= dt;
      if (d.timer <= 0) {
        if (chooseTarget(D, d, world)) d.state = 'walk';
        else d.timer = rng.range(2, 5);
      }
    }

    if (d.state === 'walk') {
      if (!d.hasTarget && !chooseTarget(D, d, world)) {
        d.state = 'idle';
        d.timer = rng.range(2, 5);
      } else {
        const tx = d.targetX - d.x, tz = d.targetZ - d.z;
        const td = Math.sqrt(tx * tx + tz * tz);
        const jog = d.behavior === 'jog';
        d.legTime += dt;
        if (td < (jog ? 0.5 : 0.3)) {
          arrive(D, d);
        } else if (d.legTime > d.legLimit || d.stuck > 1) {
          giveUp(D, d);
        } else {
          G[DIR_X] = tx / td;
          G[DIR_Z] = tz / td;
          G[WANT] = (jog ? DUMMY.jogSpeed : DUMMY.walkSpeed) * d.pace;
        }
      }
    }
  }

  // ---- blocked? Shuffle sideways along the obstacle until the way ahead is clear again.
  if (d.detour !== 0) {
    if (G[WANT] < 0.5 || d.state === 'flee' || wayClear(world, vehicles, d)) {
      d.detour = 0;
    } else {
      const sx = G[DIR_Z] * d.detour, sz = -G[DIR_X] * d.detour;
      const bx = G[DIR_X] * 0.3 + sx, bz = G[DIR_Z] * 0.3 + sz;
      const l = Math.sqrt(bx * bx + bz * bz) || 1;
      G[DIR_X] = bx / l;
      G[DIR_Z] = bz / l;
    }
  }

  // ---- move: ease the velocity toward what it wants, then slide along whatever is in the way
  const want = G[WANT];
  const dvx = G[DIR_X] * want - d.vx, dvz = G[DIR_Z] * want - d.vz;
  const dv = Math.sqrt(dvx * dvx + dvz * dvz);
  const maxDv = G[ACCEL] * dt;
  if (dv > maxDv) { d.vx += (dvx / dv) * maxDv; d.vz += (dvz / dv) * maxDv; } else { d.vx += dvx; d.vz += dvz; }
  const ox = d.x, oz = d.z;
  G[FROM_X] = ox;
  G[FROM_Z] = oz;
  if (d.vx !== 0 || d.vz !== 0) {
    OUT[0] = d.x + d.vx * dt;
    OUT[1] = d.z + d.vz * dt;
    if (resolveStatic(world, d)) { d.x = OUT[0]; d.z = OUT[1]; }
    d.y = world.heightAt(d.x, d.z);
  }
  const mvx = d.x - ox, mvz = d.z - oz;
  const moved = Math.sqrt(mvx * mvx + mvz * mvz);
  d.speed = moved / dt;

  // Getting nowhere? Runners dodge the other way; walkers sidestep, then try the other
  // side, and finally give up on the target (see the walk branch above).
  if (want > 0.5 && d.speed < want * 0.3) {
    d.stuck += dt;
    d.blocked += dt;
    if (d.state === 'flee') {
      if (d.blocked > 0.3) { d.dodge = -d.dodge; d.blocked = 0; }
    } else if (d.blocked > 0.25 && d.sidesteps < 2) {
      d.detour = d.detour !== 0 ? -d.detour : rng.sign();
      d.sidesteps++;
      d.blocked = 0;
      d.stuck = 0;
    }
  } else {
    d.stuck = 0;
    d.blocked = 0;
  }

  // ---- facing
  if (!face && moved > 1e-5 && d.speed > 0.25) { G[FACE_YAW] = yawFromDir(mvx, mvz); face = true; }
  if (face) {
    d.yaw = wrapAngle(dampAngle(d.yaw, G[FACE_YAW], G[TURN], dt));
  } else if (d.state === 'idle') {
    idleTurn(d, dt);
  }

  // ---- cars
  if (touchVehicles(D, d, world, vehicles, bus)) return; // knocked flying

  // ---- animation inputs
  a.t += dt;
  const gait = pulled ? 0 : strideFor(d.speed / d.scale);
  a.stride = damp(a.stride, gait, 10, dt);
  a.phase = (a.phase + (Math.PI * moved) / (dummyStepLength(a.stride) * d.scale)) % TAU;
  a.panic = damp(a.panic, d.state === 'flee' && (threat || want > 0) ? 1 : 0, 14, dt);
  a.reach = damp(a.reach, pulled ? 1 : 0, 10, dt);
  a.stagger = damp(a.stagger, 0, 3.5, dt);
  a.tumble = damp(a.tumble, 0, 20, dt);
  a.splay = damp(a.splay, 0, 20, dt);
  // Rubbernecking: the head follows the nearest car as far as a neck allows.
  let look = 0;
  if (SENSE.look && !pulled && (d.state !== 'walk' || SENSE.lookDist < 30)) {
    look = clamp(angleDiff(d.yaw, yawFromDir(SENSE.look.pos[0] - d.x, SENSE.look.pos[2] - d.z)), -1.25, 1.25);
  }
  a.look = damp(a.look, look, 8, dt);
  // Waving.
  if (d.state === 'idle') {
    d.waveTimer -= dt;
    if (d.waveTimer <= 0) {
      d.waveTimer = rng.range(5, 12);
      if ((SENSE.look && SENSE.lookDist < 35) || rng.chance(0.25)) {
        d.waveTime = rng.range(1.4, 2.2);
        a.waveArm = a.look >= 0 ? 1 : -1;
      }
    }
  }
  if (d.waveTime > 0) d.waveTime -= dt;
  a.wave = damp(a.wave, d.waveTime > 0 ? 1 : 0, 9, dt);
}

/** Stride (see createDummyAnim) that suits a ground speed, for a dummy of scale 1. */
function strideFor(speed) {
  const w = DUMMY.walkSpeed, j = DUMMY.jogSpeed, f = DUMMY.fleeSpeed;
  if (speed <= w) return (0.45 * speed) / w;
  if (speed <= j) return 0.45 + (0.25 * (speed - w)) / (j - w);
  return Math.min(1.1, 0.7 + (0.3 * (speed - j)) / (f - j));
}

/** Standing around: turn the body when the car being watched gets too far round for the neck. */
function idleTurn(d, dt) {
  const v = SENSE.look;
  if (v) {
    const off = angleDiff(d.yaw, yawFromDir(v.pos[0] - d.x, v.pos[2] - d.z));
    if (Math.abs(off) > 1) d.turning = true;
    if (d.turning) {
      d.yaw = wrapAngle(d.yaw + clamp(off, -2.4 * dt, 2.4 * dt));
      if (Math.abs(off) < 0.2) d.turning = false;
    }
  } else if (d.behavior === 'idle') {
    // Nothing to look at: face the way it was posted.
    d.turning = false;
    d.yaw = wrapAngle(d.yaw + clamp(angleDiff(d.yaw, d.postYaw), -1.2 * dt, 1.2 * dt));
  }
}

// ---------------------------------------------------------------- where to walk
function setTarget(d, x, z) {
  d.targetX = x;
  d.targetZ = z;
  d.hasTarget = true;
  d.legTime = 0;
  d.stuck = 0;
  d.detour = 0;
  d.sidesteps = 0;
  // Generous allowance; past it the target is taken to be unreachable.
  const speed = (d.behavior === 'jog' ? DUMMY.jogSpeed : DUMMY.walkSpeed) * d.pace;
  const dx = x - d.x, dz = z - d.z;
  d.legLimit = (Math.sqrt(dx * dx + dz * dz) / speed) * 2.5 + 4;
}

/** Pick the next place to walk to. Returns false when the dummy should just stand. */
function chooseTarget(D, d, world) {
  const rng = D.rng;
  if (d.path) {
    const p = d.path[d.pathIndex];
    setTarget(d, p.x, p.z);
    return true;
  }
  if (d.behavior === 'idle') {
    const px = d.postX - d.x, pz = d.postZ - d.z;
    if (px * px + pz * pz < 0.4 * 0.4) return false;
    setTarget(d, d.postX, d.postZ); // it was chased or shoved off its post
    return true;
  }
  // Wanderers: a clear spot inside the home circle.
  const reach = Math.max(0, d.homeR - 0.5);
  for (let tries = 0; tries < 4; tries++) {
    const ang = rng.range(0, TAU), rad = reach * Math.sqrt(rng.next());
    const x = d.homeX + Math.sin(ang) * rad, z = d.homeZ + Math.cos(ang) * rad;
    if (isClear(world, x, z, d.radius, d.y)) {
      setTarget(d, x, z);
      return true;
    }
  }
  return false;
}

function arrive(D, d) {
  const rng = D.rng;
  d.hasTarget = false;
  if (d.path) {
    const n = d.path.length;
    if (d.behavior === 'jog') {
      d.pathIndex = (d.pathIndex + 1) % n; // joggers lap their path
      return;
    }
    // Pacing: there and back again, with a breather at each end.
    let next = d.pathIndex + d.pathDir;
    if (next < 0 || next >= n) {
      d.pathDir = -d.pathDir;
      next = d.pathIndex + d.pathDir;
      d.state = 'idle';
      d.timer = rng.range(0.8, 2.4);
    }
    d.pathIndex = next;
    return;
  }
  d.state = 'idle';
  d.timer = d.behavior === 'idle' ? rng.range(3, 6) : rng.range(1.5, 5);
}

/** The target cannot be reached (walled off, or a car is parked on it). */
function giveUp(D, d) {
  if (d.path) {
    arrive(D, d); // skip this waypoint
    return;
  }
  if (d.behavior === 'idle') { d.postX = d.x; d.postZ = d.z; } // this spot will do
  d.hasTarget = false;
  d.state = 'idle';
  d.timer = D.rng.range(1, 3);
}

// ---------------------------------------------------------------- static world
/** Does this collider stand in the way of a dummy whose feet are at height y? */
function blocks(c, y) {
  return c.y1 > y + STEP_UP && c.y0 < y + DUMMY.height;
}

/**
 * Push dummy d's circle, placed at (OUT[0], OUT[1]), out of the static colliders and back
 * inside the bounds, and write the result to OUT again. (The spot travels in OUT both ways
 * so that no float crosses the call.) Returns false when no free spot was found nearby
 * (wedged in a corner): the caller then stays where it was.
 */
function resolveStatic(world, d) {
  const b = world.bounds;
  const r = d.radius, y = d.y;
  let x = OUT[0], z = OUT[1];
  for (let pass = 0; pass < 4; pass++) {
    x = clamp(x, b.minX + r, b.maxX - r);
    z = clamp(z, b.minZ + r, b.maxZ - r);
    const n = world.queryColliders(x, z, r * QUERY_PAD, NEAR);
    let pushed = false;
    for (let i = 0; i < n; i++) {
      const c = NEAR[i];
      if (!blocks(c, y) || !pointInBox(c.x, c.z, c.yaw, c.hx, c.hz, x, z, r, L2)) continue;
      // Out through the nearest face: that keeps the motion along the wall, i.e. a slide.
      if (c.hx + r - Math.abs(L2[0]) < c.hz + r - Math.abs(L2[1])) L2[0] = (L2[0] < 0 ? -1 : 1) * (c.hx + r + EPS);
      else L2[1] = (L2[1] < 0 ? -1 : 1) * (c.hz + r + EPS);
      toWorld(c.x, c.z, c.yaw, L2[0], L2[1], W2);
      x = W2[0];
      z = W2[1];
      pushed = true;
    }
    if (!pushed) {
      OUT[0] = x;
      OUT[1] = z;
      return true;
    }
  }
  return false;
}

/** Could dummy d take a good step the way it wants to go (GO) without walking into a wall or a car? */
function wayClear(world, vehicles, d) {
  const x = d.x + GO[DIR_X] * 0.7, z = d.z + GO[DIR_Z] * 0.7, r = d.radius;
  if (!isClear(world, x, z, r, d.y)) return false;
  const top = d.y + DUMMY.height * d.scale;
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    if (v.pos[1] >= top || v.pos[1] + v.spec.height <= d.y) continue;
    if (pointInBox(v.pos[0], v.pos[2], v.yaw, v.spec.halfWidth, v.spec.halfLength, x, z, r)) return false;
  }
  return true;
}

/** Is the circle (x, z, r) inside the bounds and clear of every collider? */
function isClear(world, x, z, r, y) {
  const b = world.bounds;
  if (x < b.minX + r || x > b.maxX - r || z < b.minZ + r || z > b.maxZ - r) return false;
  const n = world.queryColliders(x, z, r * QUERY_PAD, NEAR);
  for (let i = 0; i < n; i++) {
    const c = NEAR[i];
    if (blocks(c, y) && pointInBox(c.x, c.z, c.yaw, c.hx, c.hz, x, z, r)) return false;
  }
  return true;
}

// ---------------------------------------------------------------- cars against dummies on their feet
/** Result of carContact(): see there. */
const CONTACT = { nx: 0, nz: 0, outX: 0, outZ: 0, pvx: 0, pvz: 0, carSpeed: 0, closing: 0 };

/**
 * Does the circle (x, z, r), moving with (vx, vz), touch the body of car v? If so fills CONTACT:
 *   nx, nz      outward normal of the nearest face of the body (world)
 *   outX, outZ  the spot just outside that face
 *   pvx, pvz    velocity of the bodywork at the circle, carSpeed its magnitude
 *   closing     speed of that bodywork relative to the circle - or 0 when the face is moving
 *               away from it. Deliberately generous otherwise: anything overlapping the body
 *               itself, a glancing fender, a tail swinging round all count in full.
 * The height test is the caller's business.
 */
function carContact(v, x, z, r, vx, vz) {
  const hw = v.spec.halfWidth, hl = v.spec.halfLength;
  if (!pointInBox(v.pos[0], v.pos[2], v.yaw, hw, hl, x, z, r, L2)) return false;
  const under = Math.abs(L2[0]) <= hw && Math.abs(L2[1]) <= hl;
  let nlx = 0, nlz = 0;
  if (hw + r - Math.abs(L2[0]) < hl + r - Math.abs(L2[1])) { nlx = L2[0] < 0 ? -1 : 1; L2[0] = nlx * (hw + r + EPS); } else { nlz = L2[1] < 0 ? -1 : 1; L2[1] = nlz * (hl + r + EPS); }
  toWorld(v.pos[0], v.pos[2], v.yaw, L2[0], L2[1], W2);
  const cs = Math.cos(v.yaw), sn = Math.sin(v.yaw);
  const c = CONTACT;
  c.nx = nlx * cs + nlz * sn;
  c.nz = -nlx * sn + nlz * cs;
  c.outX = W2[0];
  c.outZ = W2[1];
  pointVelocity(v.pos[0], v.pos[2], v.vel[0], v.vel[2], v.yawRate || 0, x, z, PV);
  c.pvx = PV[0];
  c.pvz = PV[1];
  c.carSpeed = Math.sqrt(PV[0] * PV[0] + PV[1] * PV[1]);
  const rvx = PV[0] - vx, rvz = PV[1] - vz;
  const rel = Math.sqrt(rvx * rvx + rvz * rvz);
  c.closing = !under && rvx * c.nx + rvz * c.nz < -AWAY_COS * rel ? 0 : rel;
  return true;
}

/**
 * Test a standing dummy against every car body. Returns true when it was knocked flying.
 * GO[FROM_X], GO[FROM_Z] is where the dummy stood before this step, a known-good spot to fall back on.
 */
function touchVehicles(D, d, world, vehicles, bus) {
  const r = d.radius;
  const top = d.y + DUMMY.height * d.scale;
  const c = CONTACT;
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    // A car flying over a dummy misses it.
    if (v.pos[1] >= top || v.pos[1] + v.spec.height <= d.y) continue;
    // Nearly every pair ends at this cheap test: a dummy farther from the car's centre than the
    // far corner of its body (grown by r) cannot touch it. Written out here, like the same test
    // in puntCheck(), so that no float has to be handed to a function for the pairs that miss.
    const dx = d.x - v.pos[0], dz = d.z - v.pos[2];
    const hw = v.spec.halfWidth + r, hl = v.spec.halfLength + r;
    if (dx * dx + dz * dz > (hw * hw + hl * hl) * 1.0001 + 1e-6) continue;
    if (!carContact(v, d.x, d.z, r, d.vx, d.vz)) continue;

    // A dummy cannot knock itself out on a parked car - unless the magnet is hurling it.
    if (c.closing >= DUMMY.knockSpeed && (c.carSpeed > 1 || d.pulled)) {
      knock(D, d, v, c.pvx, c.pvz, c.closing, bus);
      return true;
    }

    // Shoved: out through the nearest face of the body.
    const nx = c.nx, nz = c.nz, carSpeed = c.carSpeed, pvx = c.pvx, pvz = c.pvz, closing = c.closing;
    OUT[0] = c.outX;
    OUT[1] = c.outZ;
    const free = resolveStatic(world, d)
      && !pointInBox(v.pos[0], v.pos[2], v.yaw, v.spec.halfWidth, v.spec.halfLength, OUT[0], OUT[1], r);
    if (free) {
      d.x = OUT[0];
      d.z = OUT[1];
    } else if (carSpeed > 0.3) {
      // Pinned between the car and a wall: it pops out the only way left - upward.
      knock(D, d, v, pvx, pvz, Math.max(closing, DUMMY.knockSpeed), bus);
      return true;
    } else {
      d.x = GO[FROM_X];
      d.z = GO[FROM_Z];
    }
    d.y = world.heightAt(d.x, d.z);
    const vn = d.vx * nx + d.vz * nz;
    if (carSpeed > 0.3) {
      // A moving car: stumble clear of it and keep going for a moment.
      const push = Math.min(3.5, 1.5 + carSpeed * 0.8);
      if (vn < push) { d.vx += nx * (push - vn); d.vz += nz * (push - vn); }
      d.anim.stagger = 1;
      if (!d.pulled) {
        if (d.state !== 'flee') { d.state = 'flee'; d.startle = 0; d.blocked = 0; d.waveTime = 0; d.detour = 0; }
        d.fleeX = nx;
        d.fleeZ = nz;
        d.calm = Math.max(d.calm, d.calmTime - RUN_ON * 0.5);
      }
    } else if (vn < 0) {
      // A parked car is just another obstacle: lose the velocity into it and slide along.
      d.vx -= vn * nx;
      d.vz -= vn * nz;
    }
  }
  return false;
}

// ---------------------------------------------------------------- knock-downs
/**
 * Send a dummy flying. (pvx, pvz) is the velocity of the car body at the contact,
 * speed the closing speed. Emits 'dummyHit'.
 */
function knock(D, d, v, pvx, pvz, speed, bus) {
  const rng = D.rng;
  const a = d.anim;
  const first = d.alive;
  if (first) {
    d.alive = false;
    D.remaining--;
  }
  if (d.state !== 'fly' && d.state !== 'down') {
    // On its feet until now: carry the stance over and move the reference point to the hips.
    poseDummy(POSE, a);
    quat.fromEuler(d.quat, d.yaw, POSE.pitch, POSE.roll);
    d.y += (DUMMY_RIG.hipHeight + POSE.lift) * d.scale;
    a.splayArmL = rng.range(0.7, 2.3);
    a.splayArmR = rng.range(0.7, 2.3);
    a.splayLegL = rng.range(0.1, 0.6);
    a.splayLegR = rng.range(0.1, 0.6);
    a.splayHead = rng.range(-0.8, 0.8);
  }

  // Direction of the blow: the way the bodywork is travelling, or straight out from the
  // car when it is the dummy that ran into it.
  const dx = d.x - v.pos[0], dz = d.z - v.pos[2];
  const carSpeed = Math.sqrt(pvx * pvx + pvz * pvz);
  let fx, fz;
  if (carSpeed > 0.5) { fx = pvx / carSpeed; fz = pvz / carSpeed; } else { const l = Math.sqrt(dx * dx + dz * dz) || 1; fx = dx / l; fz = dz / l; }
  // Sideways scatter: off-centre hits glance off to their own side, the rest is luck.
  const lat = dx * fz - dz * fx;
  const side = clamp(lat / (v.spec.halfWidth + d.radius), -1, 1) * 0.6 + rng.range(-0.5, 0.5);
  const scatter = side * (1.2 + 0.11 * speed);
  d.vx = pvx * LAUNCH_KEEP + fz * scatter;
  d.vz = pvz * LAUNCH_KEEP - fx * scatter;
  d.vy = clamp((KICK_MIN + (speed - DUMMY.knockSpeed) * 0.2) * rng.range(0.94, 1.06), KICK_MIN, KICK_MAX);
  // Legs swept from under it: the head goes back as the feet go forward.
  const spin = clamp(4 + speed * 0.35, 5, 14) * rng.range(0.8, 1.2);
  d.wx = -fz * spin + rng.range(-2, 2);
  d.wz = fx * spin + rng.range(-2, 2);
  d.wy = rng.range(-5, 5);

  d.state = 'fly';
  d.bounces = 0;
  d.punt = PUNT_COOLDOWN;
  d.downTime = 0;
  d.hits++;
  d.speed = 0;
  d.pulled = false;
  d.hasTarget = false;
  d.waveTime = 0;

  // The car pays a little momentum; heavy ones barely notice.
  const k = 1 - CAR_SLOWDOWN * clamp(CAR_MASS_REF / (v.spec.mass || CAR_MASS_REF), 0.6, 1.4);
  v.vel[0] *= k;
  v.vel[2] *= k;

  // A fresh object per event: listeners are free to keep it.
  if (bus) bus.emit('dummyHit', { dummy: d, vehicle: v, speed, x: d.x, y: d.y, z: d.z, first });
}

/** Let the on-its-feet animation inputs die away once a dummy is airborne or down. */
function fadeStanding(a, dt) {
  a.t += dt;
  a.stride = damp(a.stride, 0, 12, dt);
  a.panic = damp(a.panic, 0, 12, dt);
  a.reach = damp(a.reach, 0, 12, dt);
  a.wave = damp(a.wave, 0, 12, dt);
  a.stagger = damp(a.stagger, 0, 12, dt);
  a.look = damp(a.look, 0, 12, dt);
}

/**
 * A flying or lying body against the car bodies: punted again if one closes fast enough.
 * Returns true when it was punted.
 */
function puntCheck(D, d, vehicles, bus) {
  if (d.punt > 0) return false;
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    // Needs to be level with the bodywork: a body above the roof line bounces off instead.
    if (d.y >= v.pos[1] + v.spec.height || d.y + BODY_RADIUS <= v.pos[1]) continue;
    const dx = d.x - v.pos[0], dz = d.z - v.pos[2];
    const hw = v.spec.halfWidth + BODY_RADIUS, hl = v.spec.halfLength + BODY_RADIUS;
    if (dx * dx + dz * dz > (hw * hw + hl * hl) * 1.0001 + 1e-6) continue; // out of reach, see touchVehicles()
    if (!carContact(v, d.x, d.z, BODY_RADIUS, d.vx, d.vz) || CONTACT.closing < PUNT_SPEED) continue;
    knock(D, d, v, CONTACT.pvx, CONTACT.pvz, CONTACT.closing, bus);
    return true;
  }
  return false;
}

/**
 * How far below its centre a flying or lying body reaches, from the way it is turned: next to
 * nothing when flat, most of a leg when upright. Keeps heads and feet out of the ground.
 */
function lowReach(d) {
  const q = d.quat;
  const up = 1 - 2 * (q[0] * q[0] + q[2] * q[2]); // world-up component of the body's long axis
  return (DUMMY_RIG.restHeight + Math.abs(up) * (up > 0 ? REACH_FEET : REACH_HEAD)) * d.scale;
}

function stepFly(D, d, world, vehicles, bus, dt) {
  const rng = D.rng;
  const a = d.anim;
  const rest = lowReach(d);
  fadeStanding(a, dt);
  a.tumble = damp(a.tumble, 1, 20, dt);
  a.splay = damp(a.splay, 0, 12, dt);
  d.punt -= dt;

  d.vy -= GRAVITY * dt;
  const drag = Math.max(0, 1 - AIR_DRAG * dt);
  d.vx *= drag;
  d.vz *= drag;
  const wasBottom = d.y - rest;
  let nx = d.x + d.vx * dt, ny = d.y + d.vy * dt, nz = d.z + d.vz * dt;

  // World bounds: bounce back in.
  const b = world.bounds, r = BODY_RADIUS;
  if (nx < b.minX + r) { nx = b.minX + r; if (d.vx < 0) d.vx *= -0.4; } else if (nx > b.maxX - r) { nx = b.maxX - r; if (d.vx > 0) d.vx *= -0.4; }
  if (nz < b.minZ + r) { nz = b.minZ + r; if (d.vz < 0) d.vz *= -0.4; } else if (nz > b.maxZ - r) { nz = b.maxZ - r; if (d.vz > 0) d.vz *= -0.4; }

  // Static solids: a wall to bounce off, or - coming down from above - a roof to land on.
  let floor = world.heightAt(nx, nz);
  const n = world.queryColliders(nx, nz, r * QUERY_PAD, NEAR);
  for (let i = 0; i < n; i++) {
    const c = NEAR[i];
    if (!pointInBox(c.x, c.z, c.yaw, c.hx, c.hz, nx, nz, r, L2)) continue;
    if (wasBottom >= c.y1 - 0.35) {
      if (Math.abs(L2[0]) <= c.hx && Math.abs(L2[1]) <= c.hz && c.y1 > floor) floor = c.y1;
      continue;
    }
    if (ny + r <= c.y0) continue; // passing underneath
    let nlx = 0, nlz = 0;
    if (c.hx + r - Math.abs(L2[0]) < c.hz + r - Math.abs(L2[1])) { nlx = L2[0] < 0 ? -1 : 1; L2[0] = nlx * (c.hx + r + EPS); } else { nlz = L2[1] < 0 ? -1 : 1; L2[1] = nlz * (c.hz + r + EPS); }
    toWorld(c.x, c.z, c.yaw, L2[0], L2[1], W2);
    nx = W2[0];
    nz = W2[1];
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    const wnx = nlx * cs + nlz * sn, wnz = -nlx * sn + nlz * cs;
    const vn = d.vx * wnx + d.vz * wnz;
    if (vn < 0) {
      // Splat: lose most of the speed into the wall, keep a little rebound.
      d.vx = (d.vx - 1.35 * vn * wnx) * 0.75;
      d.vz = (d.vz - 1.35 * vn * wnz) * 0.75;
      d.wx *= -0.5;
      d.wz *= -0.5;
      d.wy = rng.range(-6, 6);
    }
  }

  // Car roofs are something to bounce off as well.
  let roofCar = null;
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i], spec = v.spec;
    const roof = v.pos[1] + spec.height;
    if (roof <= floor || wasBottom < roof - 0.4 || ny - rest >= roof) continue;
    if (!pointInBox(v.pos[0], v.pos[2], v.yaw, spec.halfWidth, spec.halfLength, nx, nz, r * 0.5)) continue;
    floor = roof;
    roofCar = v;
  }

  if (ny < floor + rest) {
    ny = floor + rest;
    if (roofCar) {
      // Off a car roof: dragged along a little and thrown clear to one side. It never
      // comes to rest up there, so this does not count as one of its ground bounces.
      const v = roofCar;
      pointVelocity(v.pos[0], v.pos[2], v.vel[0], v.vel[2], v.yawRate || 0, nx, nz, PV);
      d.vx += (PV[0] - d.vx) * 0.5;
      d.vz += (PV[1] - d.vz) * 0.5;
      // car-left component of the offset decides which side it rolls off
      const cs = Math.cos(v.yaw), sn = Math.sin(v.yaw);
      const off = (nx - v.pos[0]) * cs - (nz - v.pos[2]) * sn;
      const side = off === 0 ? rng.sign() : Math.sign(off);
      d.vx += cs * side * 2.4;
      d.vz += -sn * side * 2.4;
      d.vy = Math.max(-d.vy * 0.45, 3.2);
      d.wx = rng.range(-7, 7);
      d.wz = rng.range(-7, 7);
    } else if (d.vy < 0) {
      const impact = -d.vy;
      d.bounces++;
      d.vy = impact * (d.bounces === 1 ? BOUNCE_FIRST : BOUNCE_NEXT);
      d.vx *= BOUNCE_GRIP;
      d.vz *= BOUNCE_GRIP;
      // The ground grabs it: the tumble becomes a forward roll along the way it is going.
      const sp = Math.sqrt(d.vx * d.vx + d.vz * d.vz);
      if (sp > 0.3) {
        const roll = Math.min(sp * 1.5, 9);
        d.wx = (d.vz / sp) * roll + rng.range(-1.5, 1.5);
        d.wz = (-d.vx / sp) * roll + rng.range(-1.5, 1.5);
      } else {
        d.wx *= 0.4;
        d.wz *= 0.4;
      }
      d.wy *= 0.5;
      if (d.bounces >= 2 || d.vy < BOUNCE_MIN) land(d);
    }
  }
  d.x = nx;
  d.y = ny;
  d.z = nz;
  quat.integrate(d.quat, d.quat, d.wx, d.wy, d.wz, dt);
  if (d.state === 'fly') puntCheck(D, d, vehicles, bus);
}

/** Touchdown: from here on the body lies in a heap. Works out the flat orientation it will settle into. */
function land(d) {
  d.state = 'down';
  d.downTime = 0;
  d.vy = 0;
  // Lie along the way the body already points; face up unless it is clearly face down
  // (a face-down dummy would bury its toes).
  quat.rotateVec3(V3A, d.quat, AXIS_UP);
  let hx = V3A[0], hz = V3A[2];
  if (hx * hx + hz * hz < 0.05 * 0.05) {
    // dead upright: fall over along the direction of travel
    hx = d.vx;
    hz = d.vz;
    if (hx * hx + hz * hz < 0.05 * 0.05) { hx = Math.sin(d.yaw); hz = Math.cos(d.yaw); }
  }
  quat.rotateVec3(V3B, d.quat, AXIS_FRONT);
  if (V3B[1] > -0.4) quat.fromEuler(d.flat, Math.atan2(-hx, -hz), -Math.PI / 2, 0);
  else quat.fromEuler(d.flat, Math.atan2(hx, hz), Math.PI / 2, 0);
}

function stepDown(D, d, world, vehicles, bus, dt) {
  const a = d.anim;
  fadeStanding(a, dt);
  a.tumble = damp(a.tumble, 0, 9, dt);
  a.splay = damp(a.splay, 1, 9, dt);
  d.punt -= dt;
  d.downTime += dt;
  if (d.downTime >= DUMMY.lingerTime) {
    d.state = 'gone';
    d.vx = d.vy = d.vz = 0;
    return;
  }

  const sp = Math.sqrt(d.vx * d.vx + d.vz * d.vz);
  const settling = d.downTime < 1.5;
  if (sp > 0.02 || settling) {
    const r = BODY_RADIUS;
    let nx = d.x, nz = d.z;
    if (sp > 0.02) {
      // Slide to a stop.
      const k = Math.max(0, sp - SLIDE_FRICTION * dt) / sp;
      d.vx *= k;
      d.vz *= k;
      const b = world.bounds;
      nx = clamp(d.x + d.vx * dt, b.minX + r, b.maxX - r);
      nz = clamp(d.z + d.vz * dt, b.minZ + r, b.maxZ - r);
    } else {
      d.vx = 0;
      d.vz = 0;
    }
    // What is it lying on, and what is in its way?
    let floor = world.heightAt(nx, nz);
    const n = world.queryColliders(nx, nz, r * QUERY_PAD, NEAR);
    for (let i = 0; i < n; i++) {
      const c = NEAR[i];
      if (!pointInBox(c.x, c.z, c.yaw, c.hx, c.hz, nx, nz, r, L2)) continue;
      if (d.y >= c.y1 - 0.2) {
        if (Math.abs(L2[0]) <= c.hx && Math.abs(L2[1]) <= c.hz && c.y1 > floor) floor = c.y1; // lying on a roof
        continue;
      }
      if (d.y + r <= c.y0) continue;
      let nlx = 0, nlz = 0;
      if (c.hx + r - Math.abs(L2[0]) < c.hz + r - Math.abs(L2[1])) { nlx = L2[0] < 0 ? -1 : 1; L2[0] = nlx * (c.hx + r + EPS); } else { nlz = L2[1] < 0 ? -1 : 1; L2[1] = nlz * (c.hz + r + EPS); }
      toWorld(c.x, c.z, c.yaw, L2[0], L2[1], W2);
      nx = W2[0];
      nz = W2[1];
      const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
      const wnx = nlx * cs + nlz * sn, wnz = -nlx * sn + nlz * cs;
      const vn = d.vx * wnx + d.vz * wnz;
      if (vn < 0) { d.vx -= vn * wnx; d.vz -= vn * wnz; }
    }
    d.x = nx;
    d.z = nz;
    const lie = floor + lowReach(d);
    if (d.y > lie + 0.6) {
      // Slid off an edge: it is falling again.
      d.state = 'fly';
      d.bounces = 1;
      return;
    }
    // Topple flat; the centre comes down as the body does.
    d.y = d.y < lie ? lie : Math.max(lie, d.y - 2.5 * dt);
    quat.slerp(d.quat, d.quat, d.flat, 1 - Math.exp(-11 * dt));
    quat.normalize(d.quat, d.quat);
  }
  puntCheck(D, d, vehicles, bus);
}

// ---------------------------------------------------------------- instances
/** Seconds over which a dummy fades out at the end of its time lying around. */
const FADE_TIME = 1;

function writeColor(out, o, c, alpha) {
  out[o] = c[0];
  out[o + 1] = c[1];
  out[o + 2] = c[2];
  out[o + 3] = alpha;
}

/** Opacity of a dummy: 1, except over the last FADE_TIME seconds it lies around. */
function alphaOf(d) {
  return d.state === 'down' ? clamp01((DUMMY.lingerTime - d.downTime) / FADE_TIME) : 1;
}

function writeOne(d, alpha, out, n) {
  poseDummy(POSE, d.anim);
  // A knocked dummy is placed by its tumbling orientation; a standing one by its heading and pose.
  const tumbling = d.state === 'fly' || d.state === 'down';
  writeDummyMatrices(d, tumbling, POSE, out.torso, n * 16, out.head, n * 16, out.arm, n * 32, out.leg, n * 32);
  const c = d.color;
  writeColor(out.torsoColor, n * 4, c, alpha);
  writeColor(out.headColor, n * 4, c, alpha);
  writeColor(out.armColor, n * 8, c, alpha);
  writeColor(out.armColor, n * 8 + 4, c, alpha);
  writeColor(out.legColor, n * 8, c, alpha);
  writeColor(out.legColor, n * 8 + 4, c, alpha);
}

/**
 * Write the model matrices and colours of every dummy that is not 'gone'.
 * @param {object} D from createDummies()
 * @param {object} out { torso, head: Float32Array(16 * D.total), arm, leg: Float32Array(32 * D.total),
 *        torsoColor, headColor: Float32Array(4 * D.total), armColor, legColor: Float32Array(8 * D.total) }
 *        Dummy n fills slot n of torso / head and slots 2n (left) and 2n + 1 (right) of arm / leg.
 *        Colours are (r, g, b, a) multipliers; a falls to 0 over the last second a dummy lies around.
 *        Fully opaque dummies are written first: afterwards D.solid says how many, so the first
 *        D.solid can be drawn opaque and only the rest (the ones fading out) with blending.
 * @returns {number} dummies written (arm and leg hold twice as many instances)
 */
export function writeDummyInstances(D, out) {
  const items = D.items;
  let n = 0;
  for (let i = 0; i < items.length; i++) {
    const d = items[i];
    if (d.state !== 'gone' && alphaOf(d) >= 1) writeOne(d, 1, out, n++);
  }
  D.solid = n;
  for (let i = 0; i < items.length; i++) {
    const d = items[i];
    if (d.state === 'gone') continue;
    const alpha = alphaOf(d);
    if (alpha < 1) writeOne(d, alpha, out, n++);
  }
  return n;
}
