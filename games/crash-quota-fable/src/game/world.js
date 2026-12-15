// The map: Bashwell Proving Ground.
//
// createWorld(seed) lays out the whole place - the Loop (the racing circuit), paved pads and
// service roads, buildings and barriers (static box colliders), jump ramps, rolling grass,
// the dirt mound, and every spawn table (player, rivals, dummies, props, pickups).
//
// The layout itself is hand-designed and fixed; the seed only drives the cosmetic and
// low-stakes parts (hill shapes, prop jitter, container colours), so every seed gives the
// same circuit. Everything is deterministic for a seed and nothing here touches the DOM.
//
// How the pieces stay consistent:
//   - `layout.shapes` is ONE ordered list of paved shapes. It is rasterised into the surface
//     grid behind surfaceAt() and drawn, in the same order, by src/art/world-art.js.
//   - `layout.structures` is ONE list of solid objects. Each entry owns exactly one collider
//     and is drawn by the art module with the same footprint and height.
//   - Terrain is a height grid. Hills are masked by the distance to anything paved or solid,
//     so roads, pads, building plots and ramp landings are exactly flat (height 0).
//
// Map frame (docs/ARCHITECTURE.md section 2): x east, z south, yaw 0 faces +z, the Loop is driven
// counter-clockwise as seen on the map (east along the south side, then north, west, south).

import { WORLD, RIVALS } from './config.js';
import { buildRoute, catmullRomClosed, makeBox, buildColliderIndex } from './kit.js';
import { makeRng, smoothstep, fbm2, wrapAngle, TAU } from '../engine/math.js';

const HALF = WORLD.half;
const DEG = Math.PI / 180;
const SURFACE_NAMES = ['grass', 'asphalt', 'concrete', 'dirt', 'dirt'];
const SURF = { grass: 0, asphalt: 1, concrete: 2, dirt: 3, softDirt: 4 };

// ---------------------------------------------------------------- the Loop
// The circuit is a polygon whose corners are rounded with exact fillet radii: straights
// stay straight and every corner radius is known by construction. `w` is the usable
// half-width through that corner (it blends along the straights in between).
const START = { x: -20, z: 150 };
const LOOP_CORNERS = [
  { x: 158, z: 150, r: 80, w: 7.5 },    // Lean-In Bend: the fast sweeper
  { x: 165, z: 30, r: 30, w: 7 },       // Wobble Alley 1 (left)
  { x: 139, z: -14, r: 30, w: 7 },      // Wobble Alley 2 (right)
  { x: 165, z: -58, r: 30, w: 7 },      // Wobble Alley 3 (left)
  { x: 139, z: -102, r: 30, w: 7 },     // Wobble Alley 4 (right)
  { x: 139, z: -168, r: 19, w: 7.5 },   // The Paperclip, first half
  { x: 101, z: -168, r: 19, w: 7.5 },   // The Paperclip, second half
  { x: 101, z: -98, r: 25, w: 7 },      // Yard Gate (right)
  { x: 38, z: -98, r: 22, w: 6.8 },     // Box Canyon chicane (right)
  { x: 12, z: -124, r: 22, w: 6.8 },    // Box Canyon chicane (left)
  { x: -92, z: -124, r: 45, w: 7.5 },   // Long Left onto the blast
  { x: -150, z: 150, r: 38, w: 7.5 },   // Last Orders: the final corner
];

/** Extra asphalt beyond the usable half-width (the white edge line sits just inside it). */
const SHOULDER = 0.6;
/** The kerb along the low end of each ramp flank: the share of the ramp's length it covers, and its height. */
const RAMP_KERB = { frac: 0.3, height: 0.42 };
/** Checkpoint arch posts: how far outside the gate's half-width they stand, their half-size and height. */
const GATE_POST = { out: 0.45, half: 0.4, height: 7.2 };

function buildLoop() {
  const n = LOOP_CORNERS.length;
  const cs = [];
  for (let i = 0; i < n; i++) {
    const v = LOOP_CORNERS[i], p = LOOP_CORNERS[(i + n - 1) % n], q = LOOP_CORNERS[(i + 1) % n];
    let ax = v.x - p.x, az = v.z - p.z;
    const al = Math.hypot(ax, az); ax /= al; az /= al;
    let bx = q.x - v.x, bz = q.z - v.z;
    const bl = Math.hypot(bx, bz); bx /= bl; bz /= bl;
    const cross = ax * bz - az * bx;
    const turn = Math.atan2(cross, ax * bx + az * bz);
    const t = v.r * Math.tan(Math.abs(turn) / 2);
    const sg = cross < 0 ? -1 : 1;
    const inX = v.x - ax * t, inZ = v.z - az * t;
    cs.push({
      w: v.w, r: v.r, turn, tangent: t, inX, inZ, outX: v.x + bx * t, outZ: v.z + bz * t,
      cx: inX - az * sg * v.r, cz: inZ + ax * sg * v.r,
    });
  }
  const ctrl = [];
  const push = (x, z, w) => {
    const last = ctrl[ctrl.length - 1];
    // Two fillets that meet (the hairpin) share a point: never emit a zero-length span.
    if (last && Math.hypot(last.x - x, last.z - z) < 1) return;
    ctrl.push({ x, z, w });
  };
  // Interior points of a straight. A stub 4 m from each end keeps the spline's
  // corner-entry blend short, so the straight really is straight.
  const straight = (x0, z0, w0, x1, z1, w1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 7) return;
    const stops = [];
    if (len > 14) {
      stops.push(4 / len);
      const inner = len - 8, k = Math.floor(inner / 14);
      for (let i = 1; i <= k; i++) stops.push((4 + (inner * i) / (k + 1)) / len);
      stops.push(1 - 4 / len);
    } else {
      stops.push(0.5);
    }
    for (const t of stops) push(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, w0 + (w1 - w0) * t);
  };
  const arc = (c) => {
    const a0 = Math.atan2(c.inZ - c.cz, c.inX - c.cx);
    const d = wrapAngle(Math.atan2(c.outZ - c.cz, c.outX - c.cx) - a0);
    const steps = Math.max(2, Math.ceil((Math.abs(d) * c.r) / 6));
    for (let k = 0; k <= steps; k++) {
      const a = a0 + (d * k) / steps;
      push(c.cx + Math.cos(a) * c.r, c.cz + Math.sin(a) * c.r, c.w);
    }
  };
  const first = cs[0], last = cs[n - 1];
  push(START.x, START.z, first.w);
  straight(START.x, START.z, first.w, first.inX, first.inZ, first.w);
  for (let i = 0; i < n; i++) {
    arc(cs[i]);
    if (i + 1 < n) straight(cs[i].outX, cs[i].outZ, cs[i].w, cs[i + 1].inX, cs[i + 1].inZ, cs[i + 1].w);
  }
  straight(last.outX, last.outZ, last.w, START.x, START.z, first.w);
  // drop a trailing point that would sit on top of the start
  while (Math.hypot(ctrl[ctrl.length - 1].x - START.x, ctrl[ctrl.length - 1].z - START.z) < 1) ctrl.pop();
  return { route: buildRoute(catmullRomClosed(ctrl, 3)), corners: cs };
}

// ---------------------------------------------------------------- small geometry helpers
/** Distance from (x, z) to an oriented box collider (0 inside). */
function distToBox(c, x, z) {
  const dx = x - c.x, dz = z - c.z;
  const co = Math.cos(c.yaw), si = Math.sin(c.yaw);
  const lx = Math.abs(dx * co - dz * si) - c.hx;
  const lz = Math.abs(dx * si + dz * co) - c.hz;
  return Math.hypot(lx > 0 ? lx : 0, lz > 0 ? lz : 0);
}

/** Open Catmull-Rom through [[x, z], ...] resampled about every `spacing` metres. */
function smoothPath(ctrl, spacing = 3) {
  const out = [];
  const n = ctrl.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(n - 1, i + 2)];
    const steps = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / spacing));
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const a = -0.5 * t3 + t2 - 0.5 * t, b = 1.5 * t3 - 2.5 * t2 + 1, c = -1.5 * t3 + 2 * t2 + 0.5 * t, d = 0.5 * t3 - 0.5 * t2;
      out.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]);
    }
  }
  out.push([ctrl[n - 1][0], ctrl[n - 1][1]]);
  return out;
}

/** Left / right edges of a ribbon of constant half-width around an open polyline. */
function ribbon(center, halfWidth) {
  const left = [], right = [];
  const n = center.length;
  for (let i = 0; i < n; i++) {
    const a = center[Math.max(0, i - 1)], b = center[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1];
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    // left of the travel direction (tx, tz) is (tz, -tx)
    left.push([center[i][0] + tz * halfWidth, center[i][1] - tx * halfWidth]);
    right.push([center[i][0] - tz * halfWidth, center[i][1] + tx * halfWidth]);
  }
  return { left, right };
}

/** Exact squared Euclidean distance transform of one row/column (Felzenszwalb & Huttenlocher). */
function edt1d(f, n, d, v, z) {
  let k = 0;
  v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const p = v[k];
    d[q] = (q - p) * (q - p) + f[p];
  }
}

// ---------------------------------------------------------------- createWorld
/**
 * Build Bashwell Proving Ground.
 * @param {number} [seed=WORLD.seed] drives hill shapes and prop / colour jitter; the circuit is fixed
 * @returns {object} the World described in docs/ARCHITECTURE.md section 4.2, plus:
 *   baseHeightAt(x, z)  terrain height ignoring jump ramps (what the ground mesh uses)
 *   layout              everything the art module draws: shapes, structures, ramps, decor anchors
 */
export function createWorld(seed = WORLD.seed) {
  const rng = makeRng(seed);
  const { route, corners } = buildLoop();
  const L = route.length;
  const NR = {}, PT = {};
  /** Distance along the Loop of the route point nearest to (x, z). */
  const sAt = (x, z) => route.nearest(x, z, -1, NR).s;
  /** Point at distance s, shifted `side` metres to the left (+) or right (-) of the driving direction. */
  const at = (s, side = 0) => {
    route.pointAt(s, PT);
    return { x: PT.x + Math.cos(PT.yaw) * side, z: PT.z - Math.sin(PT.yaw) * side, yaw: PT.yaw, w: PT.w, s: PT.s };
  };

  // ---- stations along the Loop (distance s of each landmark)
  const hairpinCx = (LOOP_CORNERS[5].x + LOOP_CORNERS[6].x) / 2, hairpinCz = LOOP_CORNERS[5].z + LOOP_CORNERS[5].r;
  const blastA = { x: corners[10].outX, z: corners[10].outZ };
  const blastB = { x: corners[11].inX, z: corners[11].inZ };
  const blastLen = Math.hypot(blastB.x - blastA.x, blastB.z - blastA.z);
  const blastDir = { x: (blastB.x - blastA.x) / blastLen, z: (blastB.z - blastA.z) / blastLen };
  const blastYaw = Math.atan2(blastDir.x, blastDir.z);
  const blastLeft = { x: Math.cos(blastYaw), z: -Math.sin(blastYaw) };
  /** Point on the skidpad blast: `d` metres from its start, `side` metres to the left. */
  const blastAt = (d, side = 0) => ({ x: blastA.x + blastDir.x * d + blastLeft.x * side, z: blastA.z + blastDir.z * d + blastLeft.z * side });
  const ST = {
    sweeperIn: sAt(corners[0].inX, corners[0].inZ),
    sweeperOut: sAt(corners[0].outX, corners[0].outZ),
    wobble: [1, 2, 3, 4].map((i) => sAt(LOOP_CORNERS[i].x, LOOP_CORNERS[i].z)),
    hairpinIn: sAt(corners[5].inX, corners[5].inZ),
    hairpinApex: sAt(hairpinCx, hairpinCz - 40),
    hairpinOut: sAt(corners[6].outX, corners[6].outZ),
    yardGate: sAt(LOOP_CORNERS[7].x, LOOP_CORNERS[7].z),
    chicaneA: sAt(LOOP_CORNERS[8].x, LOOP_CORNERS[8].z),
    chicaneB: sAt(LOOP_CORNERS[9].x, LOOP_CORNERS[9].z),
    longLeftIn: sAt(corners[10].inX, corners[10].inZ),
    blastIn: sAt(blastA.x, blastA.z),
    blastOut: sAt(blastB.x, blastB.z),
    lastOut: sAt(corners[11].outX, corners[11].outZ),
  };

  // The skidpad: a concrete disc the blast cuts across off-centre.
  const padFoot = blastAt(85, 0);
  const pad = { x: padFoot.x - blastLeft.x * 22, z: padFoot.z - blastLeft.z * 22, r: 58 };
  // The dirt mound, well away from the Loop.
  const mound = { x: -160, z: -150, r: 30, h: 6 };

  // ---------------------------------------------------------------- solids
  const colliders = [];
  const structures = [];
  const ramps = [];
  /** Rectangles that must stay flat and empty: [x, z, hx, hz, yaw]. */
  const keepFlat = [];

  const add = (kind, type, x, z, hx, hz, yaw, h, extra) => {
    const c = makeBox(kind, x, z, hx, hz, yaw, 0, h);
    colliders.push(c);
    const s = Object.assign({ type, kind, x, z, hx, hz, yaw, h, collider: c }, extra);
    structures.push(s);
    return s;
  };
  /** A straight run of thin wall from (x0, z0) to (x1, z1), split into pieces of at most 30 m. */
  const run = (kind, type, x0, z0, x1, z1, half, h, extra) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const pieces = Math.max(1, Math.ceil(len / 30));
    const yaw = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i < pieces; i++) {
      const t = (i + 0.5) / pieces;
      add(kind, type, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, half, len / pieces / 2, yaw, h, extra);
    }
  };
  const pole = (x, z, yaw, extra) => add('pole', 'pole', x, z, 0.3, 0.3, yaw, 9, extra);

  // --- Pit Row: garages, control tower, workshop, pit wall (north of the main straight)
  add('building', 'garages', -43, 114.5, 35, 6.5, 0, 6.5, { bays: 8 });
  add('building', 'tower', 8, 113, 6, 6, 0, 16.5);
  add('building', 'workshop', 42, 112, 14, 9, 0, 7.5);
  const PIT_WALL_Z = 139.8;
  for (const [a, b] of [[-80, -52], [-44, -12], [-4, 28], [36, 58]]) {
    run('barrier', 'barrier', a, PIT_WALL_Z, b, PIT_WALL_Z, 0.3, 0.9, { style: 'hazard' });
  }
  for (const x of [-66, -28, 12, 47]) pole(x, PIT_WALL_Z - 0.6, 0, { reach: 2.6 });

  // --- grandstand side (south of the main straight)
  add('building', 'grandstand', -34, 175.5, 38, 6.5, Math.PI, 9.5, { bays: 8 });
  const STAND_RAIL_Z = 160.3;
  run('barrier', 'barrier', -76, STAND_RAIL_Z, 8, STAND_RAIL_Z, 0.3, 0.9, { style: 'redwhite' });
  for (const x of [-62, -34, -6]) pole(x, STAND_RAIL_Z + 0.6, Math.PI, { reach: 2.6 });

  // --- prototype hangar in the south-west corner (door faces east)
  add('building', 'hangar', -184, 177, 15, 16, Math.PI / 2, 10);

  // --- Tea Break Lawn: canteen, water tower, three trees
  add('building', 'canteen', 38, 43, 12, 7, 0, 4.6);
  add('building', 'waterTower', 86, 24, 1.7, 1.7, 0, 17);
  for (const [x, z, size] of [[62, 62, 1], [0, 44, 1.15], [72, 8, 0.9], [110, 38, 1.1], [116, -44, 1], [-24, 66, 0.95], [-98, 64, 1.05]]) {
    add('pole', 'tree', x, z, 0.3, 0.3, 0, 4, { size });
  }

  // --- Bumper Garden: the crash wall and its barrier blocks
  add('wall', 'crashWall', -62, -39.5, 6, 1.5, 0, 5);
  for (const [x, z] of [[-71, -30], [-53, -30], [-73.5, -21], [-50.5, -21], [-76, -11], [-48, -11]]) {
    add('barrier', 'crashBlock', x, z, 0.6, 1.2, 0, 1.0);
  }

  // --- marshal shed in the north-east corner (door faces west)
  add('building', 'shed', 184, -170, 8, 6, -Math.PI / 2, 5);

  // --- Box Canyon: container blocks. Each block is `rows` containers end to end (along x),
  // `cols` side by side and `levels` high, and owns one collider.
  const CONT = { len: 12.2, wid: 2.44, hgt: 2.6 };
  const containers = (cx, cz, rows, cols, levels) => {
    const colors = [];
    for (let i = 0; i < rows * cols * levels; i++) colors.push(rng.int(0, 7));
    add('building', 'containers', cx, cz, (cols * CONT.wid) / 2, (rows * CONT.len) / 2, Math.PI / 2, levels * CONT.hgt, { rows, cols, levels, colors });
  };
  containers(63.3, -112, 3, 2, 2);        // A: inside of the chicane's first apex
  containers(63.2, -116.88, 2, 2, 1);     // A2: step on its north side
  containers(-11.7, -108.5, 3, 2, 2);     // B: inside of the second apex
  containers(-11.8, -103.62, 2, 2, 1);    // B2: step on its south side
  containers(60, -134, 3, 2, 2);          // C: canyon wall north of A
  containers(-26, -158, 3, 2, 2);         // the yard rows
  containers(22, -158, 3, 2, 3);
  containers(66, -158, 3, 2, 1);
  containers(-20, -178, 2, 3, 2);
  containers(30, -180, 3, 2, 2);
  containers(68, -178, 2, 2, 3);
  pole(0, -168, 0, { reach: 2.2 });
  pole(46, -168, Math.PI, { reach: 2.2 });

  // --- The Paperclip: red-and-white barrier wrapping the outside of the hairpin
  {
    const R = 41, a0 = 40 * DEG, a1 = 170 * DEG, segs = 4;
    for (let i = 0; i < segs; i++) {
      const p = a0 + ((a1 - a0) * i) / segs, q = a0 + ((a1 - a0) * (i + 1)) / segs;
      run('barrier', 'barrier', hairpinCx - R * Math.cos(p), hairpinCz - R * Math.sin(p), hairpinCx - R * Math.cos(q), hairpinCz - R * Math.sin(q), 0.3, 0.9, { style: 'redwhite' });
    }
  }
  pole(hairpinCx, hairpinCz + 22, 0, { reach: 0 });

  // --- Lean-In Bend: tyre wall around the outside of the sweeper
  {
    const cx = corners[0].cx, cz = corners[0].cz, R = 114;
    const pts = [52, 67, 82].map((deg) => [cx + R * Math.sin(deg * DEG), cz + R * Math.cos(deg * DEG)]);
    for (let i = 0; i + 1 < pts.length; i++) run('wall', 'tyreWall', pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 0.6, 1.2);
  }

  // --- light poles around the skidpad and along Wobble Alley
  for (const deg of [146, 212, 262]) {
    const a = deg * DEG;
    pole(pad.x + Math.cos(a) * (pad.r + 3.5), pad.z + Math.sin(a) * (pad.r + 3.5), Math.atan2(-Math.cos(a), -Math.sin(a)), { reach: 3 });
  }
  for (const [i, side] of [[0, -13], [1, 13], [2, -13]]) {
    const p = at(ST.wobble[i], side);
    pole(p.x, p.z, p.yaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2), { reach: 3 });
  }

  // --- Wobble Alley dressing, so the S-bends are not just road on a lawn. Everything stands in
  // or beyond the run-off, at least 14 m from the centre line:
  //   - a tyre wall carrying a chevron board on the outside of bends 1, 3 and 4 (the outside of
  //     bend 2 is the tower road junction and stays open)
  //   - two marshal posts
  //   - trees beyond the run-off
  {
    const W = ST.wobble, inside = [1, -1, 1, -1];   // which side the inside of each bend is on
    for (const k of [0, 2, 3]) {
      const c = at(W[k], -inside[k] * 15.5);
      add('wall', 'tyreWall', c.x, c.z, 0.6, 9, c.yaw, 2.3, { tyres: 1.2, board: inside[k], dressing: true });
    }
    for (const [s, side] of [[W[1] - 17, 15], [W[3] - 15, 15]]) {
      const c = at(s, side);
      // the door is on the side away from the road
      add('building', 'marshalPost', c.x, c.z, 1.3, 1.3, c.yaw, 3.3, { door: Math.sign(side), dressing: true });
    }
    for (const [x, z, size] of [[139, 36, 1.1], [187, -6, 0.95], [169, -14, 1.05], [134, -59, 1], [176, -95, 1.15]]) {
      add('pole', 'tree', x, z, 0.3, 0.3, 0, 4, { size, dressing: true });
    }
  }

  // --- jump ramps. (x, z) is the centre of the footprint; the low edge is at the back.
  const addRamp = (name, x, z, yaw, halfWidth, length, height, landing) => {
    const ramp = { name, x, z, yaw, halfWidth, length, height, landing };
    ramps.push(ramp);
    const fx = Math.sin(yaw), fz = Math.cos(yaw), lx = Math.cos(yaw), lz = -Math.sin(yaw);
    const T = 0.3;
    // Side strips run the whole length of each flank, so a car beside the ramp can never roll onto
    // it sideways. The two upper ones are stepped, inside the footprint, with their tops under the
    // ramp surface. The lowest one is the entry kerb (RAMP_KERB): it has to stand proud of the
    // deck where the deck is still near the ground, because a wall lower than a wheel would not
    // stop anything, so it sits just OUTSIDE the footprint and leaves the whole deck to drive on.
    for (const side of [-1, 1]) {
      for (const [a, b] of [[0, RAMP_KERB.frac], [RAMP_KERB.frac, 0.62], [0.62, 1]]) {
        const kerb = a === 0;
        const mid = ((a + b) / 2 - 0.5) * length, off = side * (halfWidth + (kerb ? T / 2 : -T / 2));
        add('ramp', 'rampSide', x + fx * mid + lx * off, z + fz * mid + lz * off, T / 2, ((b - a) * length) / 2, yaw, kerb ? RAMP_KERB.height : a * height - 0.03, { ramp, kerb });
      }
    }
    const back = length / 2 - T / 2;
    add('ramp', 'rampBack', x + fx * back, z + fz * back, halfWidth, T / 2, yaw, height * (1 - T / length) - 0.03, { ramp });
    // run-up, ramp and landing strip stay flat and empty
    const from = -length / 2 - 16, to = length / 2 + landing;
    keepFlat.push([x + fx * (from + to) / 2, z + fz * (from + to) / 2, halfWidth + 1.5, (to - from) / 2, yaw]);
    return ramp;
  };
  const rampA = addRamp('Grandstand Kicker', 64, 165.5, Math.PI / 2, 4, 10, 1.9, 56);
  const rb = blastAt(63, 14.5);
  const rampB = addRamp('Skidpad Hop', rb.x, rb.z, blastYaw, 4, 10, 2.0, 46);
  const rampC = addRamp('Canyon Leap', -19, -138.5, -Math.PI / 2, 4, 10, 1.8, 44);

  // ---------------------------------------------------------------- gates
  // (placed here, among the solids, because their posts are colliders like any other pole)
  const gateAnchors = [
    [START.x, START.z],
    [corners[0].cx + 80 * Math.sin(40 * DEG), corners[0].cz + 80 * Math.cos(40 * DEG)],   // in the sweeper, after the Kicker's landing
    [164.5, 54],                                                                           // into Wobble Alley
    [(LOOP_CORNERS[2].x + LOOP_CORNERS[3].x) / 2, (LOOP_CORNERS[2].z + LOOP_CORNERS[3].z) / 2],
    [139, -128],                                                                           // braking for the Paperclip
    [101, -136],                                                                           // out of the Paperclip
    [(LOOP_CORNERS[8].x + LOOP_CORNERS[9].x) / 2, (LOOP_CORNERS[8].z + LOOP_CORNERS[9].z) / 2],   // middle of the chicane
    [blastAt(10).x, blastAt(10).z],
    [blastAt(152).x, blastAt(152).z],                                                      // off the skidpad
    [-96, 150],                                                                            // onto the main straight
  ];
  const checkpoints = gateAnchors.map((a, index) => {
    const s = index === 0 ? 0 : sAt(a[0], a[1]);
    const p = at(s, 0);
    return { index, x: p.x, z: p.z, yaw: p.yaw, halfWidth: WORLD.gateHalfWidth, s };
  });
  // The arch over every gate stands on two weighted posts just outside the opening. They are as
  // solid as they look; the opening between them stays exactly as wide as the gate.
  for (const g of checkpoints) {
    for (const side of [-1, 1]) {
      const off = side * (g.halfWidth + GATE_POST.out);
      add('pole', 'gatePost', g.x + Math.cos(g.yaw) * off, g.z - Math.sin(g.yaw) * off, GATE_POST.half, GATE_POST.half, g.yaw, GATE_POST.height, { gate: g.index });
    }
  }

  // ---------------------------------------------------------------- paved shapes (ordered: later ones lie on top)
  const shapes = [];
  const poly = (id, surface, tone, points, extra) => { shapes.push(Object.assign({ id, kind: 'poly', surface, tone, points }, extra)); };
  const rect = (id, surface, tone, x0, z0, x1, z1, extra) => poly(id, surface, tone, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], extra);
  const strip = (id, surface, tone, center, halfWidth, extra) => {
    const r = ribbon(center, halfWidth);
    shapes.push(Object.assign({ id, kind: 'strip', surface, tone, left: r.left, right: r.right, center, halfWidth, closed: false }, extra));
  };
  /** Crescent along the Loop from s0 to s1: from the centre line out to (w + extra) on one side. */
  const lune = (id, surface, tone, s0, s1, side, extraMax) => {
    const inner = [], outer = [];
    const steps = Math.max(4, Math.round((s1 - s0) / 4));
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const p = at(s0 + (s1 - s0) * u, 0);
      const bulge = Math.pow(Math.sin(Math.PI * u), 0.6) * extraMax;
      const off = side * (p.w + SHOULDER * 0.5 + bulge);
      inner.push([p.x, p.z]);
      outer.push([p.x + Math.cos(p.yaw) * off, p.z - Math.sin(p.yaw) * off]);
    }
    shapes.push({ id, kind: 'strip', surface, tone, left: inner, right: outer, closed: false });
  };

  // pads
  rect('paddock', 'concrete', 'concrete', -88, 98, 62, 143);
  rect('stand-apron', 'concrete', 'concrete', -84, 156, 16, 186);
  {
    // run-off outside the sweeper, including the lane and landing strip of the Grandstand Kicker
    const pts = [[16, 150], [16, 173], [118, 173], [142, 166], [160, 151], [174, 131], [183, 108], [187, 86], [172, 72.5]];
    const sb = sAt(164, 73), sa = sAt(16, 150);
    for (let s = sb; s > sa + 4; s -= 8) { const p = at(s, 0); pts.push([p.x, p.z]); }
    poly('sweeper-runoff', 'concrete', 'concreteDark', pts);
  }
  rect('yard', 'concrete', 'concrete', -50, -192, 92.5, -90);
  rect('yard-tongue', 'concrete', 'concrete', -76, -146, -50, -131);
  poly('canteen-terrace', 'concrete', 'concreteLight', [[14, 34], [26, 34], [26, 50], [54, 50], [54, 66], [14, 66]]);
  rect('crash-apron', 'concrete', 'concreteDark', -80, -50, -44, -20);
  rect('hangar-apron', 'concrete', 'concrete', -168, 158, -148, 196);
  rect('shed-apron', 'concrete', 'concrete', 168, -180, 178, -160);
  // gravel traps
  lune('gravel-paperclip', 'dirt', 'gravel', ST.hairpinIn - 14, ST.hairpinOut - 6, -1, 11);
  lune('gravel-last', 'dirt', 'gravel', ST.blastOut - 6, ST.lastOut - 10, -1, 11);
  // dirt tracks to and from the mound
  strip('track-mound-south', 'dirt', 'dirt', smoothPath([[pad.x - 8.5, pad.z - pad.r + 3], [-152, -90], [-158, -119]], 4), 3.5);
  strip('track-mound-east', 'dirt', 'dirt', smoothPath([[-131, -152], [-95, -163], [-49, -166]], 4), 3.5);
  // service roads
  strip('crash-lane', 'asphalt', 'asphaltLight', [[-62, 99], [-62, 40], [-62, -21]], 5);
  strip('spine-road', 'asphalt', 'asphaltLight', smoothPath([[10, 99], [10, 60], [10, 28], [22, 2], [48, -24], [62, -50], [62, -90]], 4), 4);
  strip('pad-link', 'asphalt', 'asphaltLight', [[8, 20], [-40, 20], [-90, 20]], 4);
  strip('hangar-road', 'asphalt', 'asphaltLight', [[-150, 178], [-116, 178], [-82, 178]], 4);
  strip('tower-road', 'asphalt', 'asphaltLight', smoothPath([[38, -15], [70, -12], [104, -12.5], [138, -14]], 4), 4);
  // the Loop itself
  {
    const left = [], right = [];
    const pts = route.points, n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let tx = b.x - a.x, tz = b.z - a.z;
      const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const hw = pts[i].w + SHOULDER;
      left.push([pts[i].x + tz * hw, pts[i].z - tx * hw]);
      right.push([pts[i].x - tz * hw, pts[i].z + tx * hw]);
    }
    shapes.push({ id: 'loop', kind: 'strip', surface: 'asphalt', tone: 'asphalt', left, right, closed: true });
  }
  // the skidpad lies over the Loop: the blast crosses bare concrete
  {
    const pts = [];
    for (let i = 0; i < 72; i++) pts.push([pad.x + Math.cos((i / 72) * TAU) * pad.r, pad.z + Math.sin((i / 72) * TAU) * pad.r]);
    poly('skidpad', 'concrete', 'concreteLight', pts, { disc: { x: pad.x, z: pad.z, r: pad.r } });
  }
  // unpaved, worn ground: coloured on the ground mesh, follows the terrain (not flat)
  const softDirt = [
    { x: mound.x, z: mound.z, rx: mound.r + 2, rz: mound.r + 2 },
  ];

  // ---------------------------------------------------------------- rasters
  // Surface grid: 0.5 m nodes over the playable square.
  const SRES = 0.5, SLIM = HALF + 2, SN = Math.round((SLIM * 2) / SRES) + 1;
  const surf = new Uint8Array(SN * SN);
  const xs = [];
  const fillPoly = (pts, code) => {
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < pts.length; i++) { if (pts[i][1] < minZ) minZ = pts[i][1]; if (pts[i][1] > maxZ) maxZ = pts[i][1]; }
    const j0 = Math.max(0, Math.ceil((minZ + SLIM) / SRES)), j1 = Math.min(SN - 1, Math.floor((maxZ + SLIM) / SRES));
    for (let j = j0; j <= j1; j++) {
      const z = -SLIM + j * SRES;
      xs.length = 0;
      for (let i = 0, n = pts.length; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        if ((a[1] <= z) !== (b[1] <= z)) xs.push(a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const i0 = Math.max(0, Math.ceil((xs[k] + SLIM) / SRES)), i1 = Math.min(SN - 1, Math.floor((xs[k + 1] + SLIM) / SRES));
        for (let i = i0; i <= i1; i++) surf[j * SN + i] = code;
      }
    }
  };
  const QUAD = [null, null, null, null];
  for (const sh of softDirt) {
    const pts = [];
    for (let i = 0; i < 40; i++) pts.push([sh.x + Math.cos((i / 40) * TAU) * sh.rx, sh.z + Math.sin((i / 40) * TAU) * sh.rz]);
    fillPoly(pts, SURF.softDirt);
  }
  for (const sh of shapes) {
    const code = SURF[sh.surface];
    if (sh.kind === 'poly') {
      fillPoly(sh.points, code);
    } else {
      const n = sh.left.length, last = sh.closed ? n : n - 1;
      for (let i = 0; i < last; i++) {
        const k = (i + 1) % n;
        QUAD[0] = sh.left[i]; QUAD[1] = sh.left[k]; QUAD[2] = sh.right[k]; QUAD[3] = sh.right[i];
        fillPoly(QUAD, code);
      }
    }
  }

  // Flat mask: 1 m nodes. A node is "flat" when it is on or beside anything paved or solid.
  const FLIM = HALF + 40, FN = FLIM * 2 + 1;
  const flat = new Uint8Array(FN * FN);
  for (let j = 0; j < FN; j++) {
    const z = -FLIM + j;
    for (let i = 0; i < FN; i++) {
      const x = -FLIM + i;
      if (x < -SLIM + 1 || x > SLIM - 1 || z < -SLIM + 1 || z > SLIM - 1) continue;
      const si = Math.round((x + SLIM) / SRES), sj = Math.round((z + SLIM) / SRES);
      let f = 0;
      for (let dj = -2; dj <= 2 && !f; dj++) {
        for (let di = -2; di <= 2; di++) {
          const c = surf[(sj + dj) * SN + si + di];
          if (c >= 1 && c <= 3) { f = 1; break; }
        }
      }
      flat[j * FN + i] = f;
    }
  }
  const stampBox = (x, z, hx, hz, yaw, grow) => {
    const co = Math.cos(yaw), si = Math.sin(yaw), r = Math.hypot(hx, hz) + grow;
    const i0 = Math.max(0, Math.floor(x - r + FLIM)), i1 = Math.min(FN - 1, Math.ceil(x + r + FLIM));
    const j0 = Math.max(0, Math.floor(z - r + FLIM)), j1 = Math.min(FN - 1, Math.ceil(z + r + FLIM));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const dx = i - FLIM - x, dz = j - FLIM - z;
        if (Math.abs(dx * co - dz * si) <= hx + grow && Math.abs(dx * si + dz * co) <= hz + grow) flat[j * FN + i] = 1;
      }
    }
  };
  const stampDisc = (x, z, r) => {
    const i0 = Math.max(0, Math.floor(x - r + FLIM)), i1 = Math.min(FN - 1, Math.ceil(x + r + FLIM));
    const j0 = Math.max(0, Math.floor(z - r + FLIM)), j1 = Math.min(FN - 1, Math.ceil(z + r + FLIM));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const dx = i - FLIM - x, dz = j - FLIM - z;
        if (dx * dx + dz * dz <= r * r) flat[j * FN + i] = 1;
      }
    }
  };
  for (const c of colliders) stampBox(c.x, c.z, c.hx, c.hz, c.yaw, 2);
  for (const k of keepFlat) stampBox(k[0], k[1], k[2], k[3], k[4], 1);
  stampDisc(mound.x, mound.z, mound.r + 3);   // no hills under the mound: its own shape is added below

  // distance (m) from every node to the nearest flat node
  const dist = new Float32Array(FN * FN);
  {
    const INF = 1e12;
    const f = new Float64Array(FN), d = new Float64Array(FN), v = new Int32Array(FN), zz = new Float64Array(FN + 1);
    for (let i = 0; i < FN; i++) {
      for (let j = 0; j < FN; j++) f[j] = flat[j * FN + i] ? 0 : INF;
      edt1d(f, FN, d, v, zz);
      for (let j = 0; j < FN; j++) dist[j * FN + i] = d[j];
    }
    for (let j = 0; j < FN; j++) {
      for (let i = 0; i < FN; i++) f[i] = dist[j * FN + i];
      edt1d(f, FN, d, v, zz);
      for (let i = 0; i < FN; i++) dist[j * FN + i] = Math.sqrt(d[i]);
    }
  }

  // Height grid: 2 m nodes, reaching far past the fence for the backdrop hills.
  const HS = 2, HLIM = HALF + 170, HN = (HLIM * 2) / HS + 1;
  const H = new Float32Array(HN * HN);
  {
    // Hills start FLAT0 from the nearest flat node. That is 4 m of guaranteed flat ground around
    // everything paved, plus the diagonal of a height cell and the slack of the flat mask.
    const FLAT0 = 8.4, FLAT1 = 34;
    const ox = rng.range(-500, 500), oz = rng.range(-500, 500);
    for (let j = 0; j < HN; j++) {
      const z = -HLIM + j * HS;
      for (let i = 0; i < HN; i++) {
        const x = -HLIM + i * HS;
        let m = 1;
        if (x >= -FLIM && x <= FLIM && z >= -FLIM && z <= FLIM) m = smoothstep(FLAT0, FLAT1, dist[(z + FLIM) * FN + x + FLIM]);
        if (m <= 0) continue;
        const n = fbm2((x + ox) / 58, (z + oz) / 58, 2);
        H[j * HN + i] = 3.3 * smoothstep(0.3, 0.76, n) * m;
      }
    }
    // Slope limiter: lower any node that stands too far above a neighbour. Zeros stay zero.
    const S = Math.tan(14 * DEG) * HS, SD = S * Math.SQRT2;
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 1; j < HN; j++) {
        for (let i = 1; i < HN - 1; i++) {
          const k = j * HN + i;
          let h = H[k];
          if (H[k - 1] + S < h) h = H[k - 1] + S;
          if (H[k - HN] + S < h) h = H[k - HN] + S;
          if (H[k - HN - 1] + SD < h) h = H[k - HN - 1] + SD;
          if (H[k - HN + 1] + SD < h) h = H[k - HN + 1] + SD;
          H[k] = h;
        }
      }
      for (let j = HN - 2; j >= 0; j--) {
        for (let i = HN - 2; i >= 1; i--) {
          const k = j * HN + i;
          let h = H[k];
          if (H[k + 1] + S < h) h = H[k + 1] + S;
          if (H[k + HN] + S < h) h = H[k + HN] + S;
          if (H[k + HN + 1] + SD < h) h = H[k + HN + 1] + SD;
          if (H[k + HN - 1] + SD < h) h = H[k + HN - 1] + SD;
          H[k] = h;
        }
      }
    }
    // Whatever the seed, never steeper than 17 degrees inside the fence.
    let steep = 0;
    const lo = (HLIM - HALF) / HS, hi = HN - 1 - lo;
    for (let j = lo; j < hi; j++) {
      for (let i = lo; i < hi; i++) {
        const k = j * HN + i;
        const gx = Math.max(Math.abs(H[k + 1] - H[k]), Math.abs(H[k + HN + 1] - H[k + HN]));
        const gz = Math.max(Math.abs(H[k + HN] - H[k]), Math.abs(H[k + HN + 1] - H[k + 1]));
        const g = Math.hypot(gx, gz) / HS;
        if (g > steep) steep = g;
      }
    }
    const limit = Math.tan(17 * DEG);
    if (steep > limit) { const k = limit / steep; for (let i = 0; i < H.length; i++) H[i] *= k; }
    // the mound, and the backdrop hills beyond the fence
    const bx = rng.range(-500, 500), bz = rng.range(-500, 500);
    for (let j = 0; j < HN; j++) {
      const z = -HLIM + j * HS;
      for (let i = 0; i < HN; i++) {
        const x = -HLIM + i * HS;
        const k = j * HN + i;
        const dm = Math.hypot(x - mound.x, z - mound.z);
        if (dm < mound.r) H[k] += mound.h * 0.5 * (1 + Math.cos((Math.PI * dm) / mound.r));
        const out = Math.max(Math.abs(x), Math.abs(z)) - HALF;
        if (out > 8) {
          const rise = smoothstep(8, 150, out);
          H[k] += rise * (9 + 30 * fbm2((x + bx) / 150, (z + bz) / 150, 3)) + rise * rise * 6;
        }
      }
    }
  }

  // ---------------------------------------------------------------- queries
  for (const r of ramps) {
    r.cos = Math.cos(r.yaw);
    r.sin = Math.sin(r.yaw);
    r.reach2 = r.halfWidth * r.halfWidth + (r.length * r.length) / 4;
  }
  const HMAX = HN - 1.0001;
  function baseHeightAt(x, z) {
    let fx = (x + HLIM) / HS, fz = (z + HLIM) / HS;
    if (!(fx > 0)) fx = 0; else if (fx > HMAX) fx = HMAX;
    if (!(fz > 0)) fz = 0; else if (fz > HMAX) fz = HMAX;
    const ix = fx | 0, iz = fz | 0;
    fx -= ix; fz -= iz;
    const k = iz * HN + ix;
    const a = H[k], b = H[k + 1], c = H[k + HN], d = H[k + HN + 1];
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  }
  function rampAt(x, z) {
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      const dx = x - r.x, dz = z - r.z;
      if (dx * dx + dz * dz > r.reach2) continue;
      const lx = dx * r.cos - dz * r.sin, lz = dx * r.sin + dz * r.cos;
      if (lx >= -r.halfWidth && lx <= r.halfWidth && lz >= -r.length / 2 && lz <= r.length / 2) return r;
    }
    return null;
  }
  function heightAt(x, z) {
    const r = rampAt(x, z);
    if (r) return r.height * (((x - r.x) * r.sin + (z - r.z) * r.cos) / r.length + 0.5);
    return baseHeightAt(x, z);
  }
  function normalAt(x, z, out) {
    const r = rampAt(x, z);
    let gx, gz;
    if (r) {
      const g = r.height / r.length;
      gx = r.sin * g; gz = r.cos * g;
    } else {
      gx = (baseHeightAt(x + 1, z) - baseHeightAt(x - 1, z)) * 0.5;
      gz = (baseHeightAt(x, z + 1) - baseHeightAt(x, z - 1)) * 0.5;
    }
    const l = 1 / Math.sqrt(gx * gx + 1 + gz * gz);
    out[0] = -gx * l; out[1] = l; out[2] = -gz * l;
    return out;
  }
  function surfaceAt(x, z) {
    const i = Math.round((x + SLIM) / SRES), j = Math.round((z + SLIM) / SRES);
    if (!(i >= 0 && j >= 0 && i < SN && j < SN)) return 'grass';
    return SURFACE_NAMES[surf[j * SN + i]];
  }
  const queryColliders = buildColliderIndex(colliders);

  // ---------------------------------------------------------------- spawns
  const inBounds = (x, z, margin) => x >= -HALF + margin && x <= HALF - margin && z >= -HALF + margin && z <= HALF - margin;
  const clearOf = (x, z, margin) => {
    for (let i = 0; i < colliders.length; i++) if (distToBox(colliders[i], x, z) < margin) return false;
    return true;
  };

  const startPoint = at(8, 0);
  const player = { x: startPoint.x, z: startPoint.z, yaw: startPoint.yaw };

  // One per RIVALS entry, in the same order: tailgater, sunday, blindspot, brakecheck, roadhog.
  const rivalStations = [L - 105, ST.sweeperOut + 8, ST.yardGate + 30, ST.sweeperIn + 26, ST.blastIn + 166];
  const rivals = RIVALS.map((_, i) => {
    const p = at(rivalStations[i % rivalStations.length] + Math.floor(i / rivalStations.length) * 70, 0);
    return { x: p.x, z: p.z, yaw: p.yaw };
  });

  // --- dummies: nine groups, each with a little story
  const dummies = [];
  const dummy = (group, behavior, x, z, yaw, homeR, path = null, homeX = x, homeZ = z) => {
    dummies.push({ x, z, yaw, group, behavior, homeX, homeZ, homeR, path });
  };
  const jit = (a) => rng.range(-a, a);
  {
    // 0: the zebra crossing - a queue shuffling to and fro across the main straight
    const zx = 32;
    for (let i = 0; i < 5; i++) {
      const x = zx + (i % 2 ? 1.1 : -1.1) + jit(0.3), z = 141.5 + i * 4.6;
      const north = { x, z: 136.5 }, south = { x, z: 165.5 };
      dummy(0, 'pace', x, z, i % 2 ? Math.PI : 0, 16, i % 2 ? [north, south] : [south, north], zx, 151);
    }
    // 1: joggers lapping the apron in front of the grandstand
    const lap = [{ x: -68, z: 163.6 }, { x: 0, z: 163.6 }, { x: 2.5, z: 165.2 }, { x: 0, z: 166.8 }, { x: -68, z: 166.8 }, { x: -70.5, z: 165.2 }];
    for (let i = 0; i < 4; i++) {
      const x = -58 + i * 17;
      dummy(1, 'jog', x, 163.6, Math.PI / 2, 38, lap.slice(), -34, 165.2);
    }
    // 2: cone inspectors standing about in Wobble Alley
    for (const [k, side] of [[1, 3], [2, -3], [3, 3]]) {
      const p = at(ST.wobble[k], side);
      dummy(2, 'idle', p.x, p.z, p.yaw + Math.PI + jit(0.5), 2);
    }
    for (const [s, side] of [[(ST.wobble[0] + ST.wobble[1]) / 2, -2.5], [(ST.wobble[2] + ST.wobble[3]) / 2, 2]]) {
      const p = at(s, side);
      dummy(2, 'wander', p.x, p.z, jit(3), 6);
    }
    // 3: a picnic at the Paperclip - two in the road at the exit, two on the island
    for (const [d, side] of [[10, 2.6], [19, -2.8]]) {
      const p = at(ST.hairpinOut + d, side);
      dummy(3, 'idle', p.x, p.z, p.yaw + Math.PI + jit(0.4), 2);
    }
    dummy(3, 'wander', hairpinCx - 4, hairpinCz + 27, 0.6, 4.5, null, hairpinCx, hairpinCz + 28);
    dummy(3, 'wander', hairpinCx + 4.5, hairpinCz + 30, -2, 4.5, null, hairpinCx, hairpinCz + 28);
    // 4: a queue for a forklift that never comes, deep in the container yard
    for (let i = 0; i < 4; i++) dummy(4, 'idle', 13 + i * 2.3, -168.6 + jit(0.25), Math.PI / 2, 2);
    dummy(4, 'pace', -30, -166.4, Math.PI / 2, 36, [{ x: -40, z: -166.4 }, { x: 40, z: -166.4 }], 0, -166.4);
    // 5: circle-walkers on the skidpad, and two who keep crossing the blast
    const ring = [];
    for (let i = 0; i < 6; i++) ring.push({ x: pad.x + Math.cos((i / 6) * TAU) * 18, z: pad.z + Math.sin((i / 6) * TAU) * 18 });
    for (let i = 0; i < 3; i++) {
      const a = ((i * 2 + 0.5) / 6) * TAU;
      const order = ring.slice(i * 2 + 1).concat(ring.slice(0, i * 2 + 1));
      dummy(5, 'jog', pad.x + Math.cos(a) * 18 * 0.87, pad.z + Math.sin(a) * 18 * 0.87, 0, 20, order, pad.x, pad.z);
    }
    for (let i = 0; i < 2; i++) {
      const a = blastAt(78 + i * 14, -15), b = blastAt(78 + i * 14, 7);
      const m = blastAt(78 + i * 14, i ? 2 : -6);
      dummy(5, 'pace', m.x, m.z, blastYaw + Math.PI / 2, 12, i ? [{ x: a.x, z: a.z }, { x: b.x, z: b.z }] : [{ x: b.x, z: b.z }, { x: a.x, z: a.z }], (a.x + b.x) / 2, (a.z + b.z) / 2);
    }
    // 6: the coffee-break circle on the canteen terrace
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      dummy(6, 'idle', 38 + Math.sin(a) * 1.7, 58.5 + Math.cos(a) * 1.7, a + Math.PI, 1.5, null, 38, 58.5);
    }
    dummy(6, 'wander', 28, 60, 1, 5);
    // 7: volunteers lined up on the crash wall's target, and one pacing the lane
    for (let i = 0; i < 3; i++) dummy(7, 'idle', -64.6 + i * 2.6, -32.5, jit(0.2), 1.5);
    dummy(7, 'pace', -62, -2, 0, 16, [{ x: -62, z: -16 }, { x: -62, z: 12 }], -62, -2);
    // 8: mountaineers on the mound, and one trudging up the dirt track
    dummy(8, 'wander', mound.x + 2, mound.z - 1, 0, 6, null, mound.x, mound.z);
    dummy(8, 'wander', mound.x - 3, mound.z + 3, 2, 6, null, mound.x, mound.z);
    dummy(8, 'pace', -151.5, -88, Math.PI, 14, [{ x: -150.5, z: -82 }, { x: -156.5, z: -110 }], -153.5, -96);
  }

  // --- props
  const props = [];
  let stackId = 0;
  const prop = (type, x, z, yaw = 0, y = 0, stack = -1) => {
    if (!inBounds(x, z, 3) || !clearOf(x, z, 1.2)) return false;
    props.push({ type, x, z, yaw, y, stack });
    return true;
  };
  const coneLine = (x0, z0, x1, z1, n) => {
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0;
      prop('cone', x0 + (x1 - x0) * t + jit(0.08), z0 + (z1 - z0) * t + jit(0.08), jit(3));
    }
  };
  const barrelRow = (x0, z0, x1, z1, n) => {
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0;
      prop('barrel', x0 + (x1 - x0) * t + jit(0.06), z0 + (z1 - z0) * t + jit(0.06), jit(3));
    }
  };
  /** A flat-faced pyramid of boxes (base, base - 1, ... 1) standing across the direction `yaw`. */
  const boxWall = (x, z, yaw, base) => {
    const id = stackId++, lx = Math.cos(yaw), lz = -Math.sin(yaw);
    for (let level = 0; level < base; level++) {
      const count = base - level;
      for (let i = 0; i < count; i++) {
        const off = (i - (count - 1) / 2) * 0.88;
        prop('box', x + lx * off, z + lz * off, yaw + jit(0.05), level * 0.7, id);
      }
    }
  };
  /** A square pile: 3 x 3, then 2 x 2, then one on top (14 boxes). */
  const boxPile = (x, z, yaw) => {
    const id = stackId++, lx = Math.cos(yaw), lz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
    for (let level = 0; level < 3; level++) {
      const count = 3 - level;
      for (let i = 0; i < count; i++) {
        for (let j = 0; j < count; j++) {
          const a = (i - (count - 1) / 2) * 0.88, b = (j - (count - 1) / 2) * 0.88;
          prop('box', x + lx * a + fx * b, z + lz * a + fz * b, yaw + jit(0.05), level * 0.7, id);
        }
      }
    }
  };
  const tyreStack = (x, z, n) => {
    const id = stackId++;
    for (let i = 0; i < n; i++) prop('tire', x + jit(0.03), z + jit(0.03), jit(3), i * 0.3, id);
  };
  /** A run of `n` fence panels starting at (x0, z0) and heading toward (x1, z1); each panel faces across the run. */
  const fenceRun = (x0, z0, x1, z1, n) => {
    const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len;
    const yaw = Math.atan2(-uz, ux);
    for (let i = 0; i < n; i++) prop('fence', x0 + ux * (0.95 + i * 1.9), z0 + uz * (0.95 + i * 1.9), yaw, 0, -1);
  };
  /** A sign beside the Loop at distance s, `side` metres off the centre line, facing oncoming traffic. */
  const signAt = (s, side) => { const p = at(s, side); prop('sign', p.x, p.z, p.yaw + Math.PI); };
  /** Cones along the inside edge of a corner. */
  const apexCones = (s, side, n, gap = 2.6) => {
    for (let i = 0; i < n; i++) {
      const p = at(s + (i - (n - 1) / 2) * gap, 0);
      const off = side * (p.w - 0.7);
      prop('cone', p.x + Math.cos(p.yaw) * off + jit(0.06), p.z - Math.sin(p.yaw) * off + jit(0.06), jit(3));
    }
  };
  {
    // main straight: pit-exit lane closure, signs, paddock clutter
    coneLine(60, 142.6, 76, 146.2, 6);
    signAt(ST.sweeperIn - 34, 9.4);
    signAt(ST.sweeperIn - 6, -9.2);
    tyreStack(-84, 134, 3);
    tyreStack(-82.4, 135.6, 3);
    barrelRow(-4.5, 124, -4.5, 128.2, 3);
    boxWall(42, 125.5, 0, 3);
    fenceRun(62, 139.8, 80, 139.8, 5);

    // the three ramps: a cone funnel and a sign each, and something to land in
    for (const r of ramps) {
      const fx = Math.sin(r.yaw), fz = Math.cos(r.yaw), lx = Math.cos(r.yaw), lz = -Math.sin(r.yaw);
      for (const d of [5, 11]) {
        for (const side of [-1, 1]) {
          const back = r.length / 2 + d, off = side * (r.halfWidth + 0.9);
          prop('cone', r.x - fx * back + lx * off, r.z - fz * back + lz * off, jit(3));
        }
      }
      const sb = r.length / 2 - 1, so = r.halfWidth + 2.2;
      prop('sign', r.x - fx * sb - lx * so, r.z - fz * sb - lz * so, r.yaw + Math.PI);
      const far = r.length / 2 + r.landing + 4;
      boxWall(r.x + fx * far, r.z + fz * far, r.yaw, 4);
    }

    // Lean-In Bend: barrels along the hatched run-off
    for (let i = 0; i < 5; i++) {
      const p = at(ST.sweeperIn + 46 + i * 10, -(13.5 + (i % 2) * 1.2));
      prop('barrel', p.x, p.z, jit(3));
    }
    signAt(ST.sweeperOut + 4, -9.3);

    // Wobble Alley: cones on every apex; tyres, barrels and fence panels on the outside
    const wobSide = [1, -1, 1, -1];   // which side the inside of each bend is on
    for (let k = 0; k < 4; k++) {
      apexCones(ST.wobble[k], wobSide[k], 4);
      const o = at(ST.wobble[k], -wobSide[k] * 10.4);
      if (k % 2 === 0) {
        tyreStack(o.x, o.z, 4);
      } else {
        const o2 = at(ST.wobble[k] + 1.4, -wobSide[k] * 11.6);
        prop('barrel', o.x, o.z, jit(3));
        prop('barrel', o2.x, o2.z, jit(3));
      }
    }
    signAt(ST.wobble[0] - 26, 9.2);
    signAt(ST.wobble[2] - 22, 9.2);
    {
      const a = at(ST.wobble[1] + 14, -12), b = at(ST.wobble[1] + 26, -12);
      fenceRun(a.x, a.z, b.x, b.z, 6);
    }

    // The Paperclip: tyres on the apex, barrels in the gravel, panels on the island
    signAt(ST.hairpinIn - 30, -9.4);
    signAt(ST.hairpinIn - 8, 9.3);
    for (const d of [-7, 7]) { const p = at(ST.hairpinApex + d, 9.6); tyreStack(p.x, p.z, 3); }
    apexCones(ST.hairpinApex, 1, 4, 3.4);
    for (let i = 0; i < 5; i++) {
      const p = at(ST.hairpinApex + (i - 2) * 7.5, -15.5);
      prop('barrel', p.x, p.z, jit(3));
    }
    fenceRun(hairpinCx - 5.7, hairpinCz + 36, hairpinCx + 5.7, hairpinCz + 36, 6);

    // Box Canyon: cones and tyres on both apexes, barrels on the outside, clutter in the yard
    signAt(ST.chicaneA - 30, 9.2);
    apexCones(ST.chicaneA, -1, 3);
    apexCones(ST.chicaneB, 1, 3);
    { const p = at(ST.chicaneA, -9.6); tyreStack(p.x, p.z, 3); }
    { const p = at(ST.chicaneB, 9.6); tyreStack(p.x, p.z, 3); }
    for (let i = 0; i < 3; i++) { const p = at(ST.chicaneA + 2 + i * 2.2, 11.2); prop('barrel', p.x, p.z, jit(3)); }
    for (let i = 0; i < 3; i++) { const p = at(ST.chicaneB - 2 - i * 2.2, -11.2); prop('barrel', p.x, p.z, jit(3)); }
    boxPile(90, -168, 0.3);
    barrelRow(-46, -150, -46, -145.6, 3);
    fenceRun(-47, -186, -47, -173, 5);

    // Long Left and the skidpad
    signAt(ST.longLeftIn - 20, -9.3);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      prop('cone', pad.x + Math.cos(a) * 9.5, pad.z + Math.sin(a) * 9.5, jit(3));
    }
    for (const d of [34, 36.2]) { const p = blastAt(d, 21); barrelRow(p.x, p.z, p.x + blastLeft.x * 2.2, p.z + blastLeft.z * 2.2, 2); }
    { const p = blastAt(100, 27); tyreStack(p.x, p.z, 3); }

    // Last Orders: tyres and cones on the apex
    signAt(ST.blastOut - 30, -9.4);
    signAt(ST.blastOut - 8, 9.3);
    for (const d of [-8, 6]) { const p = at((ST.blastOut + ST.lastOut) / 2 + d, 9.6); tyreStack(p.x, p.z, 3); }
    apexCones((ST.blastOut + ST.lastOut) / 2, 1, 4, 4);

    // Bumper Garden: cones down the crash lane, boxes to plough through, barrels at the wall
    for (const z of [80, 55, 5, -15]) { prop('cone', -67.6, z, jit(3)); prop('cone', -56.4, z, jit(3)); }
    boxWall(-62, 30, 0, 4);
    barrelRow(-69.4, -34.2, -66.6, -34.2, 3);
    barrelRow(-57.4, -34.2, -54.6, -34.2, 3);

    // Tea Break Lawn
    boxWall(47.5, 53.4, 0, 3);
    fenceRun(55.6, 51, 55.6, 65, 5);

    // the hangar and the mound
    boxWall(-158, 177, Math.PI / 2, 3);
    barrelRow(-151, 163, -151, 165.4, 2);
    boxWall(mound.x + 40, mound.z + 4, Math.PI / 2, 3);

    // Wobble Alley again, last so that the scatter of everything above stays as it was: tyre
    // stacks at the ends of the tyre walls, warning signs for the two right-handers, a picket
    // fence inside bends 1 and 3, and barrels by the marshal posts
    for (const k of [0, 2, 3]) {
      // (the far end of the last wall is where the Paperclip's fence panels already stand)
      for (const d of k === 3 ? [-10.5] : [-10.5, 10.5]) { const p = at(ST.wobble[k] + d, -wobSide[k] * 13.2); tyreStack(p.x, p.z, 3); }
    }
    signAt(ST.wobble[1] - 22, -9.2);
    signAt(ST.wobble[3] - 22, -9.2);
    for (const k of [0, 2]) {
      const a = at(ST.wobble[k] - 9, 12.5), b = at(ST.wobble[k] + 9, 12.5);
      fenceRun(a.x, a.z, b.x, b.z, 7);
    }
    for (const [s, side] of [[ST.wobble[1] - 13.5, 13.4], [ST.wobble[3] - 19, 13.4]]) {
      for (const d of [0, 1.3]) { const p = at(s + d, side); prop('barrel', p.x, p.z, jit(3)); }
    }
  }

  // --- pickups: five on the Loop (off-centre), three for explorers
  const pickups = [
    at(30, 3.2), at(ST.sweeperOut + 16, -3), at((ST.wobble[2] + ST.wobble[3]) / 2 + 6, 3), at(ST.hairpinOut + 30, -3), at(ST.blastIn + 108, -4),
  ].map((p) => ({ x: p.x, z: p.z }));
  pickups.push({ x: mound.x, z: mound.z }, { x: -62, z: 58 }, { x: -22, z: -167.5 });

  // ---------------------------------------------------------------- zones and minimap
  const zones = [
    { name: 'Pit Row', x: -10, z: 140, r: 82 },
    { name: 'Wobble Alley', x: 156, z: -10, r: 96 },
    { name: 'The Paperclip', x: hairpinCx, z: hairpinCz, r: 46 },
    { name: 'Box Canyon', x: 20, z: -140, r: 74 },
    { name: 'Doughnut Flats', x: pad.x, z: pad.z, r: pad.r + 8 },
    { name: 'Tea Break Lawn', x: 48, z: 24, r: 62 },
    { name: 'Bumper Garden', x: -62, z: 8, r: 46 },
    { name: 'Mulch Mountain', x: mound.x, z: mound.z, r: 56 },
  ];

  const mm = [];
  mm.push({ kind: 'grass', points: [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]], closed: true });
  const outline = (sh) => (sh.kind === 'poly' ? sh.points.map((p) => [p[0], p[1]]) : sh.left.concat(sh.right.slice().reverse()).map((p) => [p[0], p[1]]));
  const thin = (pts, step) => pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
  for (const sh of shapes) if (sh.surface === 'concrete') mm.push({ kind: 'pad', points: sh.disc ? thin(sh.points, 3) : outline(sh), closed: true });
  for (const sh of shapes) if (sh.surface === 'dirt') mm.push({ kind: 'dirt', points: outline(sh), closed: true });
  {
    const pts = [];
    for (let i = 0; i < 20; i++) pts.push([mound.x + Math.cos((i / 20) * TAU) * mound.r, mound.z + Math.sin((i / 20) * TAU) * mound.r]);
    mm.push({ kind: 'dirt', points: pts, closed: true });
  }
  // the Loop first among the roads, then the service roads as open centre lines
  mm.push({ kind: 'road', points: route.points.filter((_, i) => i % 2 === 0).map((p) => [p.x, p.z]), closed: true });
  for (const sh of shapes) if (sh.surface === 'asphalt' && sh.center) mm.push({ kind: 'road', points: thin(sh.center, 3).map((p) => [p[0], p[1]]), closed: false });
  const boxOutline = (x, z, hx, hz, yaw) => {
    const co = Math.cos(yaw), si = Math.sin(yaw);
    return [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([a, b]) => [x + a * co + b * si, z - a * si + b * co]);
  };
  for (const s of structures) {
    if (s.kind === 'building' || s.type === 'crashWall' || s.type === 'tyreWall') mm.push({ kind: 'building', points: boxOutline(s.x, s.z, s.hx, s.hz, s.yaw), closed: true });
  }
  for (const r of ramps) mm.push({ kind: 'ramp', points: boxOutline(r.x, r.z, r.halfWidth, r.length / 2, r.yaw), closed: true });

  return {
    seed,
    bounds: { minX: -HALF, maxX: HALF, minZ: -HALF, maxZ: HALF },
    heightAt,
    normalAt,
    surfaceAt,
    colliders,
    queryColliders,
    route,
    checkpoints,
    spawns: { player, rivals, dummies, props, pickups },
    ramps,
    zones,
    minimap: { shapes: mm },
    // ---- extras
    baseHeightAt,
    layout: {
      shapes, softDirt, structures, pad, mound, corners, stations: ST,
      start: { x: START.x, z: START.z, yaw: checkpoints[0].yaw },
      shoulder: SHOULDER,
      gatePost: GATE_POST,
      container: CONT,
      zebra: { x: 32, z0: 141.2, z1: 158.8 },
      pitWallZ: PIT_WALL_Z,
      blast: { x: blastA.x, z: blastA.z, yaw: blastYaw, length: blastLen },
      hairpin: { x: hairpinCx, z: hairpinCz },
      rampNames: [rampA.name, rampB.name, rampC.name],
    },
  };
}
