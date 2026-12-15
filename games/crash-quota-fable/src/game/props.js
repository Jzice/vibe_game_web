// Smashable props: cones, boxes, barrels, tyres, signs and fence sections.
//
// Every prop starts asleep: a static instance that costs one cheap overlap test per car.
// A car that drives into it wakes it and launches it. From then on it is a small free
// rigid body - gravity, quaternion spin, impulses wherever the points of its convex hull
// touch the terrain - until it calms down, is eased onto the nearest stable face of that
// hull and goes back to sleep. Props never shove cars around: the first hit on a prop
// just bleeds a little of the car's momentum.
//
// An item's `x, y, z` + `quat` are its model transform (origin = centre of the base, as
// the meshes in prop-art.js are modelled); the simulation works on the centre of mass
// `cx, cy, cz`. Flying props do not collide with each other or with cars - they are only
// kept out of the terrain, the static colliders and the edge of the map. Once a prop is
// slow, though, it is eased out of any other prop it overlaps, so a collapsed pile ends
// up as a heap of separate things instead of one fused lump.

import { GRAVITY, PROP_TYPES } from './config.js';
import { pointVelocity } from './kit.js';
import { TAU, clamp, quat } from '../engine/math.js';
import { PROP_HULLS } from '../art/prop-art.js';

// ---------------------------------------------------------------- tuning
const HIT_MIN_SPEED = 0.5;      // closing speed (m/s) a car needs to launch a prop
const HIT_COOLDOWN = 0.3;       // seconds before the same prop can be hit again
const MOMENTUM_COST = 1.6;      // a first hit scales the car's velocity by 1 - clamp(this * propMass / carMass, 0, MOMENTUM_CAP)
const MOMENTUM_CAP = 0.12;
const LAUNCH_GAIN = 1.08;       // launch speed = car speed at the contact x (this .. this + LAUNCH_SPREAD)
const LAUNCH_SPREAD = 0.14;
const KICK_MAX = 9.5;           // cap on the upward launch speed (m/s)
const POP_SPEED = 1.5;          // m/s added along the contact normal, so slow shoves still separate
const SCATTER_MIN = 0.1;        // sideways launch speed as a fraction of the car's speed: always at least this,
const SCATTER_EDGE = 0.2;       // more toward the corners of the bumper,
const SCATTER_RANDOM = 0.1;     // plus this much at random

const RESTITUTION = 0.3;
const BOUNCE_MIN = 1.2;         // approach speed (m/s) below which a contact does not bounce (keeps resting props quiet)
const FRICTION = 0.65;
const SOLVER_PASSES = 4;
const CONTACT_SLOP = 0.004;     // hull points this close to the ground (m) count as touching
const MAX_SUBSTEP = 1 / 50;     // longer steps are split so fast props cannot tunnel far
const AIR_SPIN_DAMP = 0.25;     // 1/s
const ROLL_DAMP = 0.9;          // 1/s, rolling resistance while touching the ground
const GROUND_SPIN_DAMP = 1.2;   // 1/s
const LATE_AFTER = 2.5;         // seconds awake after which the damping ramps up, so nothing rolls forever
const LATE_GAIN = 1.6;
const MAX_SPEED = 90;
const MAX_SPIN = 28;

const WALL_BOUNCE = 0.35;
const WALL_PUSH_MAX = 0.25;     // metres per step a flying prop is squeezed out of a wall
const STEP_UP = 0.45;           // a rise in the terrain taller than this in one step is a wall, not a slope

const COLLAPSE_SHOVE = 1.2;     // m/s outward for every member of a stack that collapses, at least
const COLLAPSE_GAIN = 0.1;      // plus this much per m/s of the hit that set it off
const COLLAPSE_MAX = 3.2;
const CROWD = 1.1;              // slow props are eased apart until their centres are this fraction of their summed radii apart
const CROWD_PATIENCE = 0.6;     // s a wedged prop keeps trying before it goes to sleep where it is
const CROWD_SPEED = 3;          // m/s: faster than this a prop passes straight through other props
const CROWD_RATE = 3;           // m/s: how fast an overlapping prop is slid clear

const CALM_SPEED = 0.6;         // m/s
const CALM_SPIN = 2.5;          // rad/s
const CALM_TIME = 0.2;          // s of calm contact before a prop starts to settle
const FORCE_SETTLE_AFTER = 4.5; // s since the last hit: settle now even if still rolling
const HARD_LIMIT = 9;           // s since the last hit: settle even in mid-air
const SETTLE_BRAKE = 8;         // 1/s
const SETTLE_SPIN = 2;          // rad/s the settling turn starts at
const SETTLE_ACCEL = 16;        // rad/s^2, so a prop that has to topple a long way falls over rather than glides
const SLEEP_SPEED = 0.25;       // m/s
const STABLE_MARGIN = 0.06;     // a hull face is a resting face when the centre of mass sits this far (m) inside it

const ASLEEP = 0, FLYING = 1, SETTLING = 2;

// Per type: k2 = radius of gyration squared (m^2), drag + drag2 * speed = air drag (1/s), lying = which
// hull faces (by outward normal, in model space) a knocked-over prop may come to rest on.
// A toppled cone, sign or fence never ends up standing again; a tyre always ends up flat.
const TUNING = {
  cone: { k2: 0.045, drag: 0.4, drag2: 0.012, lying: (nx, ny) => Math.abs(ny) < 0.6 },
  box: { k2: 0.095, drag: 0.5, drag2: 0.016, lying: null },
  barrel: { k2: 0.1, drag: 0.15, drag2: 0.01, lying: null },
  tire: { k2: 0.075, drag: 0.15, drag2: 0.01, lying: (nx, ny) => Math.abs(ny) > 0.9 },
  sign: { k2: 0.2, drag: 0.3, drag2: 0.012, lying: (nx, ny, nz) => Math.abs(nz) > 0.7 },
  fence: { k2: 0.22, drag: 0.4, drag2: 0.016, lying: (nx, ny, nz) => Math.abs(nz) > 0.7 },
};

// ---------------------------------------------------------------- bodies (one per prop type)

/** Fallback hull for a prop type without one in PROP_HULLS: its collision cylinder. */
function cylinderHull(spec) {
  const points = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    points.push([spec.radius * Math.cos(a), 0, spec.radius * Math.sin(a)], [spec.radius * Math.cos(a), spec.height, spec.radius * Math.sin(a)]);
  }
  return { com: spec.height / 2, points };
}

/** How far inside the face (plane n . p = d) the foot of the centre of mass lies; negative when outside. */
function faceMargin(pts, n, nx, ny, nz, d) {
  // any two unit vectors spanning the face plane
  let ux, uy, uz;
  if (Math.abs(nx) < 0.8) { ux = 0; uy = nz; uz = -ny; } else { ux = -nz; uy = 0; uz = nx; }
  const ul = Math.hypot(ux, uy, uz);
  ux /= ul; uy /= ul; uz /= ul;
  const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
  let margin = Infinity;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * TAU, c = Math.cos(a), s = Math.sin(a);
    const dx = ux * c + vx * s, dy = uy * c + vy * s, dz = uz * c + vz * s;
    let reach = -Infinity;
    for (let m = 0, o = 0; m < n; m++, o += 3) {
      if (nx * pts[o] + ny * pts[o + 1] + nz * pts[o + 2] < d - 1e-3) continue; // not a corner of this face
      const t = pts[o] * dx + pts[o + 1] * dy + pts[o + 2] * dz; // the foot point is n * d, at 0 along every in-plane direction
      if (t > reach) reach = t;
    }
    if (reach < margin) margin = reach;
  }
  return margin;
}

/**
 * Faces of the convex hull of `n` points (relative to the centre of mass), brute force:
 * every plane through three points that has all the others on one side.
 * Returns [{ nx, ny, nz, d, margin }] with outward unit normals.
 */
function hullFaces(pts, n) {
  const faces = [];
  for (let i = 0; i < n - 2; i++) {
    const ax = pts[i * 3], ay = pts[i * 3 + 1], az = pts[i * 3 + 2];
    for (let j = i + 1; j < n - 1; j++) {
      const bx = pts[j * 3] - ax, by = pts[j * 3 + 1] - ay, bz = pts[j * 3 + 2] - az;
      for (let k = j + 1; k < n; k++) {
        const cx = pts[k * 3] - ax, cy = pts[k * 3 + 1] - ay, cz = pts[k * 3 + 2] - az;
        let nx = by * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by * cx;
        const l = Math.hypot(nx, ny, nz);
        if (l < 1e-9) continue;
        nx /= l; ny /= l; nz /= l;
        let d = nx * ax + ny * ay + nz * az;
        let above = false, below = false;
        for (let m = 0, o = 0; m < n && !(above && below); m++, o += 3) {
          const s = nx * pts[o] + ny * pts[o + 1] + nz * pts[o + 2] - d;
          if (s > 1e-4) above = true; else if (s < -1e-4) below = true;
        }
        if (above && below) continue;
        if (above) { nx = -nx; ny = -ny; nz = -nz; d = -d; }
        let known = false;
        for (let f = 0; f < faces.length && !known; f++) {
          known = faces[f].nx * nx + faces[f].ny * ny + faces[f].nz * nz > 1 - 1e-6;
        }
        if (!known) faces.push({ nx, ny, nz, d, margin: faceMargin(pts, n, nx, ny, nz, d) });
      }
    }
  }
  return faces;
}

function makeBody(type) {
  const spec = PROP_TYPES[type];
  const hull = PROP_HULLS[type] || cylinderHull(spec);
  const tune = TUNING[type] || { k2: (spec.radius * spec.radius + spec.height * spec.height) / 6, drag: 0.3, drag2: 0.012, lying: null };
  const n = hull.points.length;
  const pts = new Float32Array(n * 3);
  let boundR = 0;
  for (let i = 0; i < n; i++) {
    const q = hull.points[i];
    pts[i * 3] = q[0];
    pts[i * 3 + 1] = q[1] - hull.com;
    pts[i * 3 + 2] = q[2];
    boundR = Math.max(boundR, Math.hypot(q[0], q[1] - hull.com, q[2]));
  }
  let faces = hullFaces(pts, n).filter((f) => f.margin >= STABLE_MARGIN);
  if (!faces.length) faces = [{ nx: 0, ny: -1, nz: 0, d: hull.com, margin: 0 }]; // degenerate hull: rest upright
  const faceN = new Float32Array(faces.length * 3);
  const faceLying = new Uint8Array(faces.length);
  let anyLying = false;
  faces.forEach((f, i) => {
    faceN[i * 3] = f.nx; faceN[i * 3 + 1] = f.ny; faceN[i * 3 + 2] = f.nz;
    faceLying[i] = !tune.lying || tune.lying(f.nx, f.ny, f.nz) ? 1 : 0;
    if (faceLying[i]) anyLying = true;
  });
  if (!anyLying) faceLying.fill(1);
  return {
    type, spec,
    /** Height of the centre of mass above the model origin. */
    com: hull.com,
    /** Hull points relative to the centre of mass, xyz interleaved. */
    pts, n,
    /** Radius of the bounding sphere around the centre of mass. */
    boundR,
    invK2: 1 / tune.k2,
    drag: tune.drag,
    drag2: tune.drag2,
    /** Stable resting faces: outward unit normals (model space) and whether a toppled prop may use them. */
    faces, faceN, faceLying, faceCount: faces.length,
  };
}

/** Physics shape of every prop type: { [type]: { spec, com, pts, n, boundR, faces, ... } }. */
export const PROP_BODIES = {};
let maxHullPoints = 0;
for (const type of Object.keys(PROP_TYPES)) {
  PROP_BODIES[type] = makeBody(type);
  maxHullPoints = Math.max(maxHullPoints, PROP_BODIES[type].n);
}

// ---------------------------------------------------------------- scratch (no allocations while stepping)
const PV = [0, 0];
const C = [0, 0, 0];                               // centre of mass being moved
const NRM = [0, 1, 0];                             // ground normal
const ROT = new Float64Array(9);                   // rotation matrix, column-major
const DQ = [0, 0, 0, 1];
const NEAR = [];                                   // collider query results
const TOUCH = new Float64Array(maxHullPoints * 3); // world-space offsets of the hull points on the ground
// Numbers that travel between the step functions go through this typed array, not through
// arguments: a float handed to a function the engine does not inline is boxed on the heap,
// and these run for every prop that is awake, every substep.
const NUM = new Float64Array(2);
const SUBSTEP = 0;                                 // length of the substep in progress (s)
const DEEPEST = 1;                                 // how far the lowest hull point is in the ground (m)

/** Fill ROT with the rotation matrix of unit quaternion q (columns = the prop's axes in world space). */
function rotationOf(q) {
  const x = q[0], y = q[1], z = q[2], w = q[3];
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  ROT[0] = 1 - (yy + zz); ROT[1] = xy + wz; ROT[2] = xz - wy;
  ROT[3] = xy - wz; ROT[4] = 1 - (xx + zz); ROT[5] = yz + wx;
  ROT[6] = xz + wy; ROT[7] = yz - wx; ROT[8] = 1 - (xx + yy);
}

/** Ground normal under the centre being moved (C) into NRM; straight up when the world has none or it is unusable. */
function groundNormal(world) {
  if (world.normalAt) world.normalAt(C[0], C[2], NRM);
  if (!(NRM[1] > 0.5)) { NRM[0] = 0; NRM[1] = 1; NRM[2] = 0; } // also catches NaN
}

// ---------------------------------------------------------------- create

/**
 * One prop per world.spawns.props entry ({ type, x, z, yaw, y, stack }), asleep, with its
 * base at world.heightAt(x, z) + y. All randomness later on comes from `rng`.
 *
 * P.items: [{ id, type, spec, slot, stack, x, y, z, quat, vx, vy, vz, wx, wy, wz, asleep, hit, hits,
 *             cx, cy, cz (centre of mass), bottom, top (height span), r (footprint radius), ... }]
 * P.capacity[type]: number of props of that type (every type of PROP_TYPES has a key).
 * P.byType[type]: the items of a type in instance order. P.total, P.smashed (props hit at least once),
 * P.collapsed (stacks knocked down), P.awake (number of props awake), P.version (bumps whenever a prop moved).
 */
export function createProps(world, rng) {
  const kinds = Object.keys(PROP_TYPES);
  const P = {
    items: [], capacity: {}, byType: {}, kinds,
    stacks: new Map(),
    world, rng,
    time: 0, total: 0, smashed: 0, collapsed: 0, awake: 0, version: 0, skipped: 0,
  };
  for (const k of kinds) { P.capacity[k] = 0; P.byType[k] = []; }
  const spawns = (world.spawns && world.spawns.props) || [];
  for (let i = 0; i < spawns.length; i++) {
    const s = spawns[i];
    const body = PROP_BODIES[s.type];
    if (!body) { P.skipped++; continue; } // unknown type: there is no mesh to draw it with
    const lift = s.y > 0 ? s.y : 0;
    const p = {
      id: P.items.length, type: s.type, spec: body.spec, body,
      slot: P.byType[s.type].length,
      stack: s.stack >= 0 ? s.stack : -1,
      x: 0, y: 0, z: 0, quat: [0, 0, 0, 1],
      vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0,
      asleep: true, hit: false, hits: 0,
      cx: 0, cy: 0, cz: 0,
      px: 0, py: 0, pz: 0, pquat: [0, 0, 0, 1],
      bottom: 0, top: 0, r: body.spec.radius, radius: body.spec.radius,
      mode: ASLEEP, toppled: false,
      lastHit: -Infinity, awakeTime: 0, calmTime: 0, crowdTime: 0, gy: 0, face: 0, settleRate: 0,
      homeX: s.x, homeZ: s.z, homeLift: lift, homeYaw: s.yaw || 0,
    };
    toSpawn(p, world);
    P.items.push(p);
    P.byType[s.type].push(p);
  }
  for (const k of kinds) P.capacity[k] = P.byType[k].length;
  P.total = P.items.length;
  buildStacks(P);
  return P;
}

function toSpawn(p, world) {
  const ground = world.heightAt(p.homeX, p.homeZ);
  p.x = p.homeX; p.y = ground + p.homeLift; p.z = p.homeZ;
  quat.fromEuler(p.quat, p.homeYaw);
  p.vx = p.vy = p.vz = 0;
  p.wx = p.wy = p.wz = 0;
  p.cx = p.x; p.cy = p.y + p.body.com; p.cz = p.z;
  p.px = p.x; p.py = p.y; p.pz = p.z;
  quat.copy(p.pquat, p.quat);
  p.bottom = p.y; p.top = p.y + p.spec.height; p.r = p.spec.radius;
  p.asleep = true; p.mode = ASLEEP; p.hit = false; p.hits = 0; p.toppled = false;
  p.lastHit = -Infinity; p.awakeTime = 0; p.calmTime = 0; p.gy = ground;
}

function buildStacks(P) {
  P.stacks.clear();
  for (let i = 0; i < P.items.length; i++) {
    const p = P.items[i];
    if (p.stack < 0) continue;
    let list = P.stacks.get(p.stack);
    if (!list) P.stacks.set(p.stack, (list = []));
    list.push(p);
  }
}

/** Put every prop back where it was spawned, asleep and never hit. Pass a fresh rng to replay a run. */
export function resetProps(P, rng = P.rng) {
  P.rng = rng;
  for (let i = 0; i < P.items.length; i++) toSpawn(P.items[i], P.world);
  buildStacks(P);
  P.time = 0; P.smashed = 0; P.collapsed = 0; P.awake = 0;
  P.version++;
}

// ---------------------------------------------------------------- step

/**
 * Advance the props by dt: test every vehicle against every prop, then move the awake ones.
 * @param {object} P    from createProps
 * @param {object} ctx  { world, vehicles, bus, time }
 * @param {number} dt   seconds
 */
export function stepProps(P, ctx, dt) {
  if (!(dt > 0)) return;
  const world = ctx.world || P.world;
  P.world = world;
  P.time += dt;

  const vehicles = ctx.vehicles;
  if (vehicles) for (let i = 0; i < vehicles.length; i++) hitProps(P, vehicles[i], ctx.bus);

  if (P.awake === 0) return;
  const steps = Math.max(1, Math.ceil(dt / MAX_SUBSTEP - 1e-9));
  const h = dt / steps;
  NUM[SUBSTEP] = h;
  const items = P.items;
  for (let i = 0; i < items.length; i++) {
    const p = items[i];
    if (p.asleep) continue;
    p.px = p.x; p.py = p.y; p.pz = p.z;
    p.pquat[0] = p.quat[0]; p.pquat[1] = p.quat[1]; p.pquat[2] = p.quat[2]; p.pquat[3] = p.quat[3];
    for (let s = 0; s < steps && !p.asleep; s++) {
      p.awakeTime += h;
      if (p.mode === SETTLING) settle(P, p, world);
      else fly(P, p, world);
    }
    const sum = p.cx + p.cy + p.cz + p.quat[0] + p.quat[3] + p.vx + p.vy + p.vz;
    if (!(sum - sum === 0)) rescue(P, p, world); // NaN or infinite
  }
  P.version++;
}

// ---------------------------------------------------------------- cars against props

function hitProps(P, v, bus) {
  const spec = v.spec, pos = v.pos, vel = v.vel;
  const hw = spec.halfWidth, hl = spec.halfLength;
  const vx0 = pos[0], vz0 = pos[2], y0 = pos[1], y1 = y0 + spec.height;
  const yaw = v.yaw, yawRate = v.yawRate || 0;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const reach = Math.sqrt(hw * hw + hl * hl);
  const now = P.time;
  const items = P.items;
  for (let i = 0; i < items.length; i++) {
    const p = items[i];
    const rr = reach + p.r;
    const dx = p.cx - vx0;
    if (dx > rr || dx < -rr) continue;
    const dz = p.cz - vz0;
    if (dz > rr || dz < -rr) continue;
    if (y0 >= p.top || y1 <= p.bottom) continue;            // the car is above or below it
    // The prop in the car's frame, against the body grown by the prop's radius. (pointInBox()
    // written out: handing it eight floats would box every one of them for each prop a car
    // drives close to.)
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    if (Math.abs(lx) > hw + p.r || Math.abs(lz) > hl + p.r) continue;
    const ox = Math.abs(lx) - hw, oz = Math.abs(lz) - hl;   // > 0: that far outside the box on this axis
    if (ox > 0 && oz > 0 && ox * ox + oz * oz > p.r * p.r) continue; // round the corners of the grown box
    if (now - p.lastHit < HIT_COOLDOWN) continue;

    // Contact normal in the car's frame (x = its left, z = its nose), pointing at the prop.
    const outside = ox > 0 || oz > 0;
    let nlx, nlz;
    if (outside) {
      nlx = ox > 0 ? (lx < 0 ? -ox : ox) : 0;
      nlz = oz > 0 ? (lz < 0 ? -oz : oz) : 0;
    } else {
      // The prop's centre is already under the car: no face is meaningful, so use the
      // direction from the middle of the car.
      nlx = lx; nlz = lz;
    }
    let nl = Math.hypot(nlx, nlz);
    if (nl < 1e-6) { nlx = 0; nlz = 1; nl = 1; }
    nlx /= nl; nlz /= nl;

    // Velocity of the car at the prop, relative to the prop, in the car's frame.
    pointVelocity(vx0, vz0, vel[0], vel[2], yawRate, p.cx, p.cz, PV);
    const rvx = PV[0] - p.vx, rvz = PV[1] - p.vz;
    const rlx = rvx * c - rvz * s, rlz = rvx * s + rvz * c;
    let closing = rlx * nlx + rlz * nlz;
    if (p.asleep || p.awakeTime === 0) { // asleep, or woken this very step by a stack-mate
      if (!outside) {
        // A sleeping prop under the car is run down whichever way the car moves.
        closing = Math.hypot(rlx, rlz);
      } else if (ox > 0 && oz <= 0) {
        // Beside the flank. It got there because a corner of the car swept past it, and at
        // speed that moment falls between two steps - so rebuild the corner's contact:
        // the deeper the overlap, the more head-on it was.
        const k = ox / p.r, along = Math.sqrt(1 - k * k);
        const swept = (lx < 0 ? -rlx : rlx) * k + Math.abs(rlz) * along;
        if (swept > closing) {
          closing = swept;
          nlx = lx < 0 ? -k : k;
          nlz = rlz < 0 ? -along : along;
        }
      }
    }
    // (A prop that is already moving has to be closing along the normal, or one the car has
    // just launched would be hit again the moment the cooldown ran out.)
    if (!(closing > HIT_MIN_SPEED)) continue;
    const nx = nlx * c + nlz * s, nz = -nlx * s + nlz * c;

    strike(P, p, v, bus, closing, nx, nz, clamp(lx / hw, -1, 1));
  }
}

function strike(P, p, v, bus, closing, nx, nz, side) {
  const first = !p.hit;
  wake(P, p);
  launch(P, p, v, closing, nx, nz, side);
  p.mode = FLYING;
  p.toppled = true;
  p.lastHit = P.time;
  p.awakeTime = 0;
  p.calmTime = 0;
  p.hits++;
  if (first) {
    p.hit = true;
    P.smashed++;
    const carMass = v.spec.mass;
    if (carMass > 0) {
      const keep = 1 - clamp((MOMENTUM_COST * p.spec.mass) / carMass, 0, MOMENTUM_CAP);
      v.vel[0] *= keep; v.vel[1] *= keep; v.vel[2] *= keep;
    }
  }
  wakeStack(P, p, closing);
  if (bus) {
    bus.emit('propHit', { prop: p, type: p.type, vehicle: v, speed: closing, x: p.cx, y: p.cy - p.body.com, z: p.cz, first });
  }
}

/** Send a prop flying: the car's velocity at the contact, a little faster, plus lift, scatter and tumble. */
function launch(P, p, v, closing, nx, nz, side) {
  const rng = P.rng, spec = p.spec;
  const pvx = PV[0], pvz = PV[1];
  const speed = Math.hypot(pvx, pvz);
  const gain = LAUNCH_GAIN + LAUNCH_SPREAD * rng.next();
  let vx = pvx * gain, vz = pvz * gain;
  // Sideways scatter, always away from the car's centre line, so a row of props parts like
  // a bow wave instead of being juggled along in front of the bumper.
  const away = side > 0.15 || (side > -0.15 && rng.next() < 0.5) ? 1 : -1;
  const drift = away * (SCATTER_MIN + SCATTER_EDGE * Math.abs(side) + SCATTER_RANDOM * rng.next()) * speed;
  vx += Math.cos(v.yaw) * drift;
  vz -= Math.sin(v.yaw) * drift;
  // The bumper springs it away along the contact normal; glancing hits deflect more.
  const pop = POP_SPEED + closing * 0.15;
  vx += nx * pop;
  vz += nz * pop;
  // Light props are flipped high, heavy ones barely leave the ground.
  const light = 1 / (1 + spec.mass / 10);
  let vy = 0.9 + closing * (0.2 + 0.14 * rng.next()) * light;
  if (vy > KICK_MAX) vy = KICK_MAX;
  if (v.vel[1] > 0) vy += v.vel[1] * 0.6;
  p.vx = vx; p.vy = vy; p.vz = vz;

  // Tumble about the axis across the direction of travel: short props are kicked over
  // forwards, tall ones have their feet taken away and fall back toward the car.
  let rate = (closing * (0.25 + 0.4 * rng.next()) * light) / Math.max(0.4, spec.height * 0.6);
  if (rate > 16) rate = 16;
  if (spec.height > 1.05) rate = -rate;
  const tx = speed > 1e-3 ? pvx / speed : nx, tz = speed > 1e-3 ? pvz / speed : nz;
  p.wx = tz * rate + rng.range(-0.4, 0.4) * rate;
  p.wy = rng.range(-0.6, 0.6) * rate;
  p.wz = -tx * rate + rng.range(-0.4, 0.4) * rate;
}

function wake(P, p) {
  if (!p.asleep) return;
  p.asleep = false;
  p.mode = FLYING;
  p.awakeTime = 0;
  p.calmTime = 0;
  p.r = p.spec.radius;
  p.gy = P.world.heightAt(p.cx, p.cz);
  P.awake++;
}

/**
 * A pile collapses once. Hitting any member wakes the rest of its stack: whatever stood on
 * top of something is tipped off and falls, and every member is shoved outward from the
 * middle of the pile (harder for a harder hit), which is what leaves room on the ground
 * for the ones coming down - props do not hold each other up.
 */
function wakeStack(P, p, closing) {
  if (p.stack < 0) return;
  const members = P.stacks.get(p.stack);
  if (!members) return;
  P.stacks.delete(p.stack);
  P.collapsed++;
  let mx = 0, mz = 0;
  for (let i = 0; i < members.length; i++) { mx += members[i].cx; mz += members[i].cz; }
  mx /= members.length; mz /= members.length;
  const rng = P.rng;
  const shove = clamp(COLLAPSE_SHOVE + closing * COLLAPSE_GAIN, COLLAPSE_SHOVE, COLLAPSE_MAX);
  for (let i = 0; i < members.length; i++) {
    const q = members[i];
    if (q === p || !q.asleep) continue;
    wake(P, q);
    let dx = q.cx - mx, dz = q.cz - mz;
    const d = Math.hypot(dx, dz);
    if (d > 0.05) {
      dx /= d; dz /= d;
    } else {
      const a = rng.next() * TAU;
      dx = Math.cos(a); dz = Math.sin(a);
    }
    const out = shove * rng.range(0.6, 1.2);
    const swirl = rng.range(-0.5, 0.5) * shove;
    q.vx = dx * out - dz * swirl;
    q.vz = dz * out + dx * swirl;
    q.vy = rng.range(0.2, 0.9);
    q.wx = rng.range(-1.8, 1.8);
    q.wy = rng.range(-1, 1);
    q.wz = rng.range(-1.8, 1.8);
    q.toppled = true;
  }
}

// ---------------------------------------------------------------- flight

function fly(P, p, world) {
  const body = p.body, h = NUM[SUBSTEP];
  p.vy -= GRAVITY * h;
  // Air drag with a speed-squared part: a prop flung off at motorway speed does not sail for a hundred metres.
  let k = 1 - (body.drag + body.drag2 * Math.sqrt(p.vx * p.vx + p.vz * p.vz)) * h;
  if (k < 0.5) k = 0.5;
  p.vx *= k; p.vz *= k;
  k = 1 - AIR_SPIN_DAMP * h;
  p.wx *= k; p.wy *= k; p.wz *= k;

  C[0] = p.cx + p.vx * h;
  C[1] = p.cy + p.vy * h;
  C[2] = p.cz + p.vz * h;
  // Turn by the angular velocity over h and renormalise (quat.integrate, written out).
  const q = p.quat, hx = p.wx * h * 0.5, hy = p.wy * h * 0.5, hz = p.wz * h * 0.5;
  const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
  const ix = qx + hx * qw + hy * qz - hz * qy, iy = qy - hx * qz + hy * qw + hz * qx;
  const iz = qz + hx * qy - hy * qx + hz * qw, iw = qw - hx * qx - hy * qy - hz * qz;
  const il = Math.sqrt(ix * ix + iy * iy + iz * iz + iw * iw) || 1;
  q[0] = ix / il; q[1] = iy / il; q[2] = iz / il; q[3] = iw / il;

  const speed = Math.sqrt(p.vx * p.vx + p.vz * p.vz);
  if (speed < CROWD_SPEED) makeRoom(P, p);
  keepInside(p, world, true);

  // A sudden rise in the terrain (the tall end of a ramp) is a wall, not a slope: probe one
  // radius ahead and bounce off it rather than be lifted on top of it.
  let gy;
  if (speed > 0.5) {
    const ahead = p.spec.radius / speed;
    gy = world.heightAt(C[0] + p.vx * ahead, C[2] + p.vz * ahead);
    if (gy - p.gy > STEP_UP && C[1] - body.boundR < gy) {
      C[0] = p.cx; C[2] = p.cz;
      p.vx *= -WALL_BOUNCE; p.vz *= -WALL_BOUNCE;
    }
  }
  gy = world.heightAt(C[0], C[2]);
  p.gy = gy;

  const touching = C[1] - body.boundR < gy + CONTACT_SLOP && touchGround(p, world);
  if (touching) {
    const late = p.awakeTime > LATE_AFTER ? (p.awakeTime - LATE_AFTER) * LATE_GAIN : 0;
    k = 1 - (ROLL_DAMP + late) * h;
    if (k < 0) k = 0;
    p.vx *= k; p.vz *= k;
    k = 1 - (GROUND_SPIN_DAMP + late) * h;
    if (k < 0) k = 0;
    p.wx *= k; p.wy *= k; p.wz *= k;
  }

  const v2 = p.vx * p.vx + p.vy * p.vy + p.vz * p.vz;
  if (v2 > MAX_SPEED * MAX_SPEED) {
    k = MAX_SPEED / Math.sqrt(v2);
    p.vx *= k; p.vy *= k; p.vz *= k;
  }
  const w2 = p.wx * p.wx + p.wy * p.wy + p.wz * p.wz;
  if (w2 > MAX_SPIN * MAX_SPIN) {
    k = MAX_SPIN / Math.sqrt(w2);
    p.wx *= k; p.wy *= k; p.wz *= k;
  }

  commit(p);

  if (touching && v2 < CALM_SPEED * CALM_SPEED && w2 < CALM_SPIN * CALM_SPIN) p.calmTime += h;
  else p.calmTime = 0;
  if (p.calmTime >= CALM_TIME || (touching && p.awakeTime > FORCE_SETTLE_AFTER) || p.awakeTime > HARD_LIMIT) {
    beginSettle(p, world);
  }
}

/**
 * Resolve the hull points of `p` that are in the ground at C (ground height p.gy): sequential
 * impulses with friction (unit mass, scalar inertia), then lift the body out. Returns false
 * when nothing touches.
 */
function touchGround(p, world) {
  const body = p.body, gy = p.gy;
  groundNormal(world);
  const nx = NRM[0], ny = NRM[1], nz = NRM[2];
  rotationOf(p.quat);
  const pts = body.pts, n = body.n;
  const base = (C[1] - gy) * ny; // distance from the ground plane to the centre of mass
  let count = 0;
  NUM[DEEPEST] = 0;
  for (let i = 0, o = 0; i < n; i++, o += 3) {
    const lx = pts[o], ly = pts[o + 1], lz = pts[o + 2];
    const rx = ROT[0] * lx + ROT[3] * ly + ROT[6] * lz;
    const ry = ROT[1] * lx + ROT[4] * ly + ROT[7] * lz;
    const rz = ROT[2] * lx + ROT[5] * ly + ROT[8] * lz;
    const d = base + rx * nx + ry * ny + rz * nz;
    if (d < CONTACT_SLOP) {
      const t = count * 3;
      TOUCH[t] = rx; TOUCH[t + 1] = ry; TOUCH[t + 2] = rz;
      count++;
      if (-d > NUM[DEEPEST]) NUM[DEEPEST] = -d;
    }
  }
  if (count === 0) return false;

  const ik = body.invK2;
  let vx = p.vx, vy = p.vy, vz = p.vz, wx = p.wx, wy = p.wy, wz = p.wz;
  for (let pass = 0; pass < SOLVER_PASSES; pass++) {
    for (let t = 0; t < count * 3; t += 3) {
      const rx = TOUCH[t], ry = TOUCH[t + 1], rz = TOUCH[t + 2];
      // velocity of the contact point
      let ux = vx + wy * rz - wz * ry, uy = vy + wz * rx - wx * rz, uz = vz + wx * ry - wy * rx;
      let un = ux * nx + uy * ny + uz * nz;
      if (un >= 0) continue;
      // normal impulse
      const ax = ry * nz - rz * ny, ay = rz * nx - rx * nz, az = rx * ny - ry * nx; // r x n
      const e = pass === 0 && un < -BOUNCE_MIN ? RESTITUTION : 0;
      const j = (-(1 + e) * un) / (1 + (ax * ax + ay * ay + az * az) * ik);
      vx += j * nx; vy += j * ny; vz += j * nz;
      wx += ax * j * ik; wy += ay * j * ik; wz += az * j * ik;
      // friction impulse, against the sliding direction, inside the friction cone
      ux = vx + wy * rz - wz * ry; uy = vy + wz * rx - wx * rz; uz = vz + wx * ry - wy * rx;
      un = ux * nx + uy * ny + uz * nz;
      let tx = ux - un * nx, ty = uy - un * ny, tz = uz - un * nz;
      const slide = Math.sqrt(tx * tx + ty * ty + tz * tz);
      if (slide < 1e-6) continue;
      tx /= slide; ty /= slide; tz /= slide;
      const bx = ry * tz - rz * ty, by = rz * tx - rx * tz, bz = rx * ty - ry * tx; // r x t
      let jt = slide / (1 + (bx * bx + by * by + bz * bz) * ik);
      if (jt > FRICTION * j) jt = FRICTION * j;
      vx -= jt * tx; vy -= jt * ty; vz -= jt * tz;
      wx -= bx * jt * ik; wy -= by * jt * ik; wz -= bz * jt * ik;
    }
  }
  p.vx = vx; p.vy = vy; p.vz = vz;
  p.wx = wx; p.wy = wy; p.wz = wz;
  const deepest = NUM[DEEPEST];
  C[0] += nx * deepest; C[1] += ny * deepest; C[2] += nz * deepest;
  return true;
}

/**
 * Ease the slow prop `p` (centre C) out of any other prop whose footprint and height span
 * it overlaps: slide it away along the line of centres and take away the speed it has
 * toward the other one. Deterministic, no rng. Returns true when it had to move.
 */
function makeRoom(P, p) {
  const items = P.items;
  const pr = p.radius, lo = p.bottom + 0.05, hi = p.top - 0.05;
  const step = CROWD_RATE * NUM[SUBSTEP];
  let moved = false;
  for (let i = 0; i < items.length; i++) {
    const m = items[i];
    const reach = (pr + m.radius) * CROWD;
    const dx = C[0] - m.cx;
    if (dx > reach || dx < -reach) continue;
    const dz = C[2] - m.cz;
    if (dz > reach || dz < -reach || m === p) continue;
    const d2 = dx * dx + dz * dz;
    if (d2 >= reach * reach || lo > m.top || hi < m.bottom) continue;
    const d = Math.sqrt(d2);
    let nx, nz;
    if (d > 1e-3) {
      nx = dx / d; nz = dz / d;
    } else {
      // dead centre (one tyre dropping into the one below): any direction, but always the same one
      nx = Math.cos(p.id * 2.4); nz = Math.sin(p.id * 2.4);
    }
    let push = (reach - d) * (m.asleep ? 1 : 0.5); // two awake props each do half
    if (push > step) push = step;
    C[0] += nx * push; C[2] += nz * push;
    const vn = (p.vx - m.vx) * nx + (p.vz - m.vz) * nz;
    if (vn < 0) { p.vx -= vn * nx; p.vz -= vn * nz; }
    moved = true;
  }
  return moved;
}

/** Keep the centre of mass C inside the map and out of static colliders. bounce = also reflect the velocity. */
function keepInside(p, world, bounce) {
  const b = world.bounds;
  const r = p.spec.radius;
  if (b) {
    if (C[0] < b.minX + r) { C[0] = b.minX + r; if (p.vx < 0) p.vx *= -WALL_BOUNCE; }
    else if (C[0] > b.maxX - r) { C[0] = b.maxX - r; if (p.vx > 0) p.vx *= -WALL_BOUNCE; }
    if (C[2] < b.minZ + r) { C[2] = b.minZ + r; if (p.vz < 0) p.vz *= -WALL_BOUNCE; }
    else if (C[2] > b.maxZ - r) { C[2] = b.maxZ - r; if (p.vz > 0) p.vz *= -WALL_BOUNCE; }
  }
  if (!world.queryColliders) return;
  const wr = r * 0.8;
  const count = world.queryColliders(C[0], C[2], wr, NEAR);
  for (let i = 0; i < count; i++) {
    const c = NEAR[i];
    if (c.kind === 'ramp') continue;                        // ramps are terrain: heightAt() carries the prop over them
    if (C[1] > c.y1 || C[1] < c.y0 - 0.3) continue;         // flying over it, or under it
    const dx = C[0] - c.x, dz = C[2] - c.z;
    const cs = c.cos, sn = c.sin;
    const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
    const ox = Math.abs(lx) - c.hx, oz = Math.abs(lz) - c.hz;
    if (ox >= wr || oz >= wr) continue;
    let nlx = 0, nlz = 0, pen;
    if (ox > 0 && oz > 0) {
      const d = Math.sqrt(ox * ox + oz * oz);
      if (d >= wr) continue;
      nlx = (lx < 0 ? -ox : ox) / d; nlz = (lz < 0 ? -oz : oz) / d;
      pen = wr - d;
    } else if (ox > oz) {
      nlx = lx < 0 ? -1 : 1;
      pen = wr - ox;
    } else {
      nlz = lz < 0 ? -1 : 1;
      pen = wr - oz;
    }
    const nx = nlx * cs + nlz * sn, nz = -nlx * sn + nlz * cs;
    if (bounce && pen > WALL_PUSH_MAX) pen = WALL_PUSH_MAX;
    C[0] += nx * pen; C[2] += nz * pen;
    if (bounce) {
      const vn = p.vx * nx + p.vz * nz;
      if (vn < 0) {
        p.vx -= (1 + WALL_BOUNCE) * vn * nx;
        p.vz -= (1 + WALL_BOUNCE) * vn * nz;
        p.wy += vn * 0.5; // a clip against a wall sets it spinning
      }
    }
  }
}

/** Store the moved centre of mass and derive the model origin and the height span from it. */
function commit(p) {
  const body = p.body, q = p.quat, com = body.com;
  p.cx = C[0]; p.cy = C[1]; p.cz = C[2];
  // origin = centre of mass - (the prop's own up axis) * com
  p.x = C[0] - com * 2 * (q[0] * q[1] - q[3] * q[2]);
  p.y = C[1] - com * (1 - 2 * (q[0] * q[0] + q[2] * q[2]));
  p.z = C[2] - com * 2 * (q[1] * q[2] + q[3] * q[0]);
  // Height span of the hull as it is turned now (the y row of the rotation is all that takes),
  // so a car passing under a tumbling prop, or over one lying flat, misses it.
  const r10 = 2 * (q[0] * q[1] + q[3] * q[2]), r11 = 1 - 2 * (q[0] * q[0] + q[2] * q[2]), r12 = 2 * (q[1] * q[2] - q[3] * q[0]);
  const pts = body.pts;
  let lo = 0, hi = 0;
  for (let i = 0, o = 0; i < body.n; i++, o += 3) {
    const y = r10 * pts[o] + r11 * pts[o + 1] + r12 * pts[o + 2];
    if (y < lo) lo = y; else if (y > hi) hi = y;
  }
  p.bottom = C[1] + lo;
  p.top = C[1] + hi;
}

// ---------------------------------------------------------------- settling and sleep

/** Pick the resting face nearest to how the prop lies now and start easing onto it. */
function beginSettle(p, world) {
  const body = p.body;
  C[0] = p.cx; C[2] = p.cz;
  groundNormal(world);
  rotationOf(p.quat);
  // "down" (into the ground) expressed in the prop's own frame
  const dx = -(ROT[0] * NRM[0] + ROT[1] * NRM[1] + ROT[2] * NRM[2]);
  const dy = -(ROT[3] * NRM[0] + ROT[4] * NRM[1] + ROT[5] * NRM[2]);
  const dz = -(ROT[6] * NRM[0] + ROT[7] * NRM[1] + ROT[8] * NRM[2]);
  const fn = body.faceN;
  let best = 0, bestDot = -Infinity;
  for (let f = 0; f < body.faceCount; f++) {
    if (p.toppled && !body.faceLying[f]) continue;
    const dot = fn[f * 3] * dx + fn[f * 3 + 1] * dy + fn[f * 3 + 2] * dz;
    if (dot > bestDot) { bestDot = dot; best = f; }
  }
  p.face = best;
  p.mode = SETTLING;
  p.crowdTime = 0;
  p.settleRate = Math.max(SETTLE_SPIN, Math.hypot(p.wx, p.wy, p.wz) * 0.5);
  p.wx = p.wy = p.wz = 0;
  if (p.vy > 0) p.vy = 0;
}

/** Kinematic last act: turn the chosen face onto the ground, slide to a stop, then sleep. */
function settle(P, p, world) {
  const body = p.body, h = NUM[SUBSTEP];
  let k = 1 - SETTLE_BRAKE * h;
  if (k < 0) k = 0;
  p.vx *= k; p.vz *= k;
  C[0] = p.cx + p.vx * h;
  C[1] = p.cy;
  C[2] = p.cz + p.vz * h;
  let crowded = makeRoom(P, p);
  if (crowded) {
    p.crowdTime += h;
    if (p.crowdTime > CROWD_PATIENCE) crowded = false;
  }
  keepInside(p, world, false);
  const gy = world.heightAt(C[0], C[2]);
  p.gy = gy;
  groundNormal(world);
  const nx = NRM[0], ny = NRM[1], nz = NRM[2];

  // Rotate the face normal toward straight into the ground, accelerating like something falling over.
  rotationOf(p.quat);
  const f = p.face * 3, fn = body.faceN;
  const fx = ROT[0] * fn[f] + ROT[3] * fn[f + 1] + ROT[6] * fn[f + 2];
  const fy = ROT[1] * fn[f] + ROT[4] * fn[f + 1] + ROT[7] * fn[f + 2];
  const fz = ROT[2] * fn[f] + ROT[5] * fn[f + 1] + ROT[8] * fn[f + 2];
  let ax = fz * ny - fy * nz, ay = fx * nz - fz * nx, az = fy * nx - fx * ny; // face normal x (-n)
  const sin = Math.sqrt(ax * ax + ay * ay + az * az);
  const angle = Math.atan2(sin, -(fx * nx + fy * ny + fz * nz));
  p.settleRate += SETTLE_ACCEL * h;
  const aligned = angle <= p.settleRate * h;
  const turn = aligned ? angle : p.settleRate * h;
  if (turn > 1e-6) {
    if (sin > 1e-6) {
      ax /= sin; ay /= sin; az /= sin;
    } else {
      // The face points straight up: any horizontal axis will do to tip it over.
      ax = ny; ay = -nx; az = 0;
      const l = Math.hypot(ax, ay) || 1;
      ax /= l; ay /= l;
    }
    quat.fromAxisAngle(DQ, ax, ay, az, turn);
    quat.multiply(p.quat, DQ, p.quat);
    quat.normalize(p.quat, p.quat);
    rotationOf(p.quat);
  }

  // The hull's reach toward the ground decides how high the centre of mass rests.
  const restY = gy + hullReach(body, nx, ny, nz) / ny;
  let down = false;
  if (C[1] <= restY) {
    C[1] = restY;
    p.vy = 0;
    down = true;
  } else {
    p.vy -= GRAVITY * h;
    C[1] += p.vy * h;
    if (C[1] <= restY) { C[1] = restY; p.vy = 0; down = true; }
  }
  commit(p);
  if (aligned && down && !crowded && p.vx * p.vx + p.vz * p.vz < SLEEP_SPEED * SLEEP_SPEED) fallAsleep(P, p, world);
}

/** Largest distance of a hull point from the centre of mass along -n, for the orientation in ROT. */
function hullReach(body, nx, ny, nz) {
  const pts = body.pts;
  let reach = 0;
  for (let i = 0, o = 0; i < body.n; i++, o += 3) {
    const lx = pts[o], ly = pts[o + 1], lz = pts[o + 2];
    const d = -((ROT[0] * lx + ROT[3] * ly + ROT[6] * lz) * nx + (ROT[1] * lx + ROT[4] * ly + ROT[7] * lz) * ny
      + (ROT[2] * lx + ROT[5] * ly + ROT[8] * lz) * nz);
    if (d > reach) reach = d;
  }
  return reach;
}

function fallAsleep(P, p, world) {
  const body = p.body;
  p.vx = p.vy = p.vz = 0;
  p.wx = p.wy = p.wz = 0;

  // If it stopped inside a static collider's footprint, move it out and seat it again there.
  C[0] = p.cx; C[1] = p.cy; C[2] = p.cz;
  keepInside(p, world, false);
  rotationOf(p.quat);
  if (C[0] !== p.cx || C[2] !== p.cz) {
    groundNormal(world);
    p.gy = world.heightAt(C[0], C[2]);
    C[1] = p.gy + hullReach(body, NRM[0], NRM[1], NRM[2]) / NRM[1];
    commit(p);
  }

  // Footprint of the pose it sleeps in, for the car test: a sign lying flat covers more ground than one standing.
  const pts = body.pts;
  let far = 0;
  for (let i = 0, o = 0; i < body.n; i++, o += 3) {
    const lx = pts[o], ly = pts[o + 1], lz = pts[o + 2];
    const rx = ROT[0] * lx + ROT[3] * ly + ROT[6] * lz;
    const rz = ROT[2] * lx + ROT[5] * ly + ROT[8] * lz;
    const d2 = rx * rx + rz * rz;
    if (d2 > far) far = d2;
  }
  p.r = Math.max(p.spec.radius, Math.sqrt(far) * 0.85);

  p.px = p.x; p.py = p.y; p.pz = p.z;
  quat.copy(p.pquat, p.quat);
  p.mode = ASLEEP;
  p.asleep = true;
  p.calmTime = 0;
  P.awake--;
}

/** Last resort if a prop's state ever stops being finite: put it back where it was spawned. */
function rescue(P, p, world) {
  if (!p.asleep) P.awake--;
  const hit = p.hit, hits = p.hits;
  toSpawn(p, world);
  p.hit = hit; p.hits = hits;
}

// ---------------------------------------------------------------- instances

function writeMatrix(o, at, q, x, y, z) {
  const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
  const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz;
  const xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2;
  const wx = qw * x2, wy = qw * y2, wz = qw * z2;
  o[at] = 1 - (yy + zz); o[at + 1] = xy + wz; o[at + 2] = xz - wy; o[at + 3] = 0;
  o[at + 4] = xy - wz; o[at + 5] = 1 - (xx + zz); o[at + 6] = yz + wx; o[at + 7] = 0;
  o[at + 8] = xz + wy; o[at + 9] = yz - wx; o[at + 10] = 1 - (xx + yy); o[at + 11] = 0;
  o[at + 12] = x; o[at + 13] = y; o[at + 14] = z; o[at + 15] = 1;
}

/**
 * Write the model matrix of every prop, per type, in a stable order (the order of P.byType[type]).
 * @param {object} P
 * @param {object} out    { [type]: Float32Array(16 * P.capacity[type]) }; types without a buffer are skipped
 * @param {number} [alpha=1]  optional render interpolation between the previous step (0) and the current one (1)
 * @returns {{ cone, box, barrel, tire, sign, fence }} instance count per type (always the capacity: props never disappear).
 *   The same object is returned every call.
 */
export function writePropInstances(P, out, alpha = 1) {
  const kinds = P.kinds;
  const blend = alpha < 1 && P.awake > 0;
  for (let k = 0; k < kinds.length; k++) {
    const arr = out[kinds[k]];
    if (!arr) continue;
    const list = P.byType[kinds[k]];
    const n = Math.min(list.length, arr.length >> 4);
    for (let i = 0; i < n; i++) {
      const p = list[i];
      if (blend && !p.asleep) {
        const a = alpha < 0 ? 0 : alpha, q0 = p.pquat, q1 = p.quat;
        // nlerp along the short way round: one step never turns far enough to need a slerp
        const s = q0[0] * q1[0] + q0[1] * q1[1] + q0[2] * q1[2] + q0[3] * q1[3] < 0 ? -a : a;
        DQ[0] = q0[0] * (1 - a) + q1[0] * s; DQ[1] = q0[1] * (1 - a) + q1[1] * s;
        DQ[2] = q0[2] * (1 - a) + q1[2] * s; DQ[3] = q0[3] * (1 - a) + q1[3] * s;
        quat.normalize(DQ, DQ);
        writeMatrix(arr, i * 16, DQ, p.px + (p.x - p.px) * a, p.py + (p.y - p.py) * a, p.pz + (p.z - p.pz) * a);
      } else {
        writeMatrix(arr, i * 16, p.quat, p.x, p.y, p.z);
      }
    }
  }
  return P.capacity;
}
