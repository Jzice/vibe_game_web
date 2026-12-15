// Car models: bodies, wheels and crumple deformation.
//
// Every body is one watertight "loft": a row of cross-sections (stations) from tail to nose,
// each a ring of K points running from the floor centre line, out along the floor, up the
// flank and back over the deck or roof to the top centre line. Neighbouring rings are joined
// with quads and the two ends are capped. Wheel wells, the cabin and the pickup bed are all
// just rings whose points move, so nothing is glued on and no internal faces exist. That also
// makes the shell evenly tessellated, which is what lets deformCarMesh() crumple it believably
// without opening cracks. Bumpers, lights, flares, numbers and the sensor pod are small solids
// added on top of the shell.
//
// Model space: origin on the ground under the middle of the car, +Z nose, +Y up, +X the car's LEFT.
// Pure JS: no DOM, no WebGL (it also runs under Node for tests and previews).

import { MeshBuilder, toRgb, mixColor, computeBounds, recomputeFlatNormals } from '../engine/geom.js';
import { clamp01 } from '../engine/math.js';
import { CARS, RIVALS, PALETTE } from '../game/config.js';

// ---------------------------------------------------------------- shared proportions
/** Ring points per half cross-section (see ringAt for what each one is). */
const K = 13;
/** Arch flares and bumpers stand this far proud of the flank, so they reach exactly halfWidth. */
const FLARE = 0.03;
/** Bumpers stick out this far beyond the shell, so they reach exactly halfLength. */
const BUMP = 0.07;
/** Height of the roof sensor pod; a prototype's roof is lowered by this so the total stays spec.height. */
const POD_H = 0.18;
/** Rise of the roof / deck centre line above its edges. */
const CROWN = 0.015;
/** Thickness of a number plate plus its digits; a player car's roof is lowered by this for the same reason. */
const PLATE_H = 0.03;
/** The fender always clears the wheel-arch opening by at least this much. */
const ARCH_MARGIN = 0.065;
/** Longest stretch of shell without a cross-section (keeps the mesh dense enough to crumple). */
const MAX_GAP = 0.46;
const EPS = 1e-4;

const LAMP_HEAD = '#fff3c4';
const LAMP_TAIL = '#e3241b';
const LAMP_AMBER = '#ff9d1a';
const WHITE = '#f4f4ee';

// ---------------------------------------------------------------- small helpers
/** Piecewise-linear lookup in [[z, y], ...] sorted by z; two points sharing a z make a step. */
function plerp(pts, z) {
  const n = pts.length;
  if (z <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < n; i++) {
    if (z <= pts[i][0]) {
      const a = pts[i - 1], b = pts[i];
      const t = (z - a[0]) / (b[0] - a[0] || 1);
      return a[1] + (b[1] - a[1]) * t;
    }
  }
  return pts[n - 1][1];
}

/** Relative luminance of an sRGB colour, 0..1 (linear light, so it predicts contrast properly). */
function luma(c) {
  const v = toRgb(c);
  return 0.2126 * Math.pow(v[0], 2.2) + 0.7152 * Math.pow(v[1], 2.2) + 0.0722 * Math.pow(v[2], 2.2);
}

/** A dark or a light ink, whichever stands out better on `c` (0.18 is where both contrast equally). */
function inkOn(c) {
  return luma(c) > 0.18 ? PALETTE.hazardBlack : WHITE;
}

const TA = [0, 0, 0], TB = [0, 0, 0], TC = [0, 0, 0], TD = [0, 0, 0];

function triArea2(a, b, c) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  return nx * nx + ny * ny + nz * nz;
}

/**
 * Quad a-b-c-d (counter-clockwise from outside) that may have collapsed corners: emits the
 * quad, one triangle, or nothing, so collapsed ring points never leave zero-area faces behind.
 */
function looseQuad(b, a, p, c, d, col) {
  const t1 = triArea2(a, p, c) > 1e-10, t2 = triArea2(a, c, d) > 1e-10;
  if (t1 && t2) b.quad(a, p, c, d, col);
  else if (t1) b.tri(a, p, c, col);
  else if (t2) b.tri(a, c, d, col);
}

// ---------------------------------------------------------------- blocky digits
// Each digit lives on a 3 x 5 grid of cells and is a handful of rectangles [x, y, w, h]
// (cells, y counted from the top), so a number is literally built from little boxes.
const GLYPHS = {
  0: [[0, 0, 1, 5], [2, 0, 1, 5], [1, 0, 1, 1], [1, 4, 1, 1]],
  1: [[1, 0, 1, 5], [0, 1, 1, 1], [0, 4, 1, 1], [2, 4, 1, 1]],
  2: [[0, 0, 3, 1], [2, 1, 1, 1], [0, 2, 3, 1], [0, 3, 1, 1], [0, 4, 3, 1]],
  3: [[2, 0, 1, 5], [0, 0, 2, 1], [0, 2, 2, 1], [0, 4, 2, 1]],
  4: [[0, 0, 1, 3], [1, 2, 1, 1], [2, 0, 1, 5]],
  5: [[0, 0, 3, 1], [0, 1, 1, 1], [0, 2, 3, 1], [2, 3, 1, 1], [0, 4, 3, 1]],
  6: [[0, 0, 1, 5], [1, 0, 2, 1], [1, 2, 2, 1], [1, 4, 2, 1], [2, 3, 1, 1]],
  7: [[0, 0, 3, 1], [2, 1, 1, 4]],
  8: [[0, 0, 1, 5], [2, 0, 1, 5], [1, 0, 1, 1], [1, 2, 1, 1], [1, 4, 1, 1]],
  9: [[2, 0, 1, 5], [0, 0, 2, 1], [0, 2, 2, 1], [0, 4, 2, 1], [0, 1, 1, 1]],
};

const FRAME = new Float32Array(16);

/**
 * Point the builder at a surface patch: local x runs along `v` (up the text), local y along the
 * outward normal u x v, local z along `u` (the reading direction). Caller must pop().
 */
function pushFrame(b, o, u, v) {
  FRAME[0] = v[0]; FRAME[1] = v[1]; FRAME[2] = v[2]; FRAME[3] = 0;
  FRAME[4] = u[1] * v[2] - u[2] * v[1]; FRAME[5] = u[2] * v[0] - u[0] * v[2]; FRAME[6] = u[0] * v[1] - u[1] * v[0]; FRAME[7] = 0;
  FRAME[8] = u[0]; FRAME[9] = u[1]; FRAME[10] = u[2]; FRAME[11] = 0;
  FRAME[12] = o[0]; FRAME[13] = o[1]; FRAME[14] = o[2]; FRAME[15] = 1;
  b.push();
  b.setMatrix(FRAME);
}

const NO_BACK = { skip: ['ny'] };

/**
 * A number on a surface: optional backing plate, then the digits as raised little boxes.
 * o = centre of the patch on the surface, u = reading direction, v = up (both unit vectors).
 * opts: { cell (m), plate: colour | null, ink: colour, lift (m, plate thickness) }
 */
function addNumber(b, text, o, u, v, opts) {
  const s = opts.cell, n = text.length;
  const wide = (n * 3 + (n - 1)) * s, tall = 5 * s;
  const lift = opts.plate ? opts.lift || 0.014 : 0;
  pushFrame(b, o, u, v);
  // a lone digit still gets a roughly square plate, like a racing number board
  const pw = Math.max(wide + s * 1.6, (tall + s * 1.6) * 0.86);
  if (opts.plate) b.box(0, lift / 2, 0, tall + s * 1.6, lift, pw, opts.plate, NO_BACK);
  const th = 0.012;
  for (let i = 0; i < n; i++) {
    const rects = GLYPHS[text[i]];
    if (!rects) continue;
    const x0 = -wide / 2 + i * 4 * s;
    for (const r of rects) {
      b.box(tall / 2 - (r[1] + r[3] / 2) * s, lift + th / 2, x0 + (r[0] + r[2] / 2) * s, r[3] * s, th, r[2] * s, opts.ink, NO_BACK);
    }
  }
  b.pop();
}

// ---------------------------------------------------------------- wheel
/** Tyre width per body style (m). */
function wheelWidth(spec) {
  return spec.body === 'pickup' ? 0.32 : spec.body === 'hatch' ? 0.24 : 0.26;
}

/**
 * One wheel centred on its hub, axle along X: a 12-sided tyre, a dished rim and five chunky
 * spokes on each face so that spin is easy to read. Mirror-symmetric in X, so the same mesh
 * serves both sides of the car.
 */
function buildWheel(spec) {
  const b = new MeshBuilder();
  const R = spec.wheelRadius, hw = wheelWidth(spec) / 2;
  const SEG = 12, rr = R * 0.66, dish = 0.045;
  const tyre = PALETTE.tyre, wall = '#26262b', well = '#3b4048', rim = PALETTE.rim;
  for (let i = 0; i < SEG; i++) {
    // start at the bottom so a vertex sits exactly at y = -R
    const a0 = -Math.PI / 2 + (i / SEG) * Math.PI * 2, a1 = -Math.PI / 2 + ((i + 1) / SEG) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    // angle runs from -Z (c) toward +Y (s): points are (x, R*s, R*c)
    b.quad([-hw, R * s0, R * c0], [hw, R * s0, R * c0], [hw, R * s1, R * c1], [-hw, R * s1, R * c1], tyre);
    for (let side = -1; side <= 1; side += 2) {
      const x = side * hw, xc = side * (hw - dish);
      const o0 = [x, R * s0, R * c0], o1 = [x, R * s1, R * c1], i0 = [x, rr * s0, rr * c0], i1 = [x, rr * s1, rr * c1];
      if (side > 0) {
        b.quad(o0, i0, i1, o1, wall);
        b.tri(i0, [xc, 0, 0], i1, well);
      } else {
        b.quad(o0, o1, i1, i0, wall);
        b.tri(i0, i1, [xc, 0, 0], well);
      }
    }
  }
  // spokes: bars from the hub to the rim edge; their hidden ends are left out
  const sw = R * 0.2, SPOKES = 5;
  for (let side = -1; side <= 1; side += 2) {
    for (let k = 0; k < SPOKES; k++) {
      b.push();
      b.rotateX((k / SPOKES) * Math.PI * 2 + 0.3);
      // bar along local +Y from the hub outwards
      b.box(side * (hw - dish / 2 - 0.004), rr * 0.5, 0, dish, rr * 0.98, sw, rim, { skip: [side > 0 ? 'nx' : 'px', 'py', 'ny'] });
      b.pop();
    }
  }
  return b.build();
}

// ---------------------------------------------------------------- shell geometry
/** Underside height per body style (m). The test floor is 0.14, so all of these ride clear. */
const FLOOR = { hatch: 0.22, coupe: 0.2, pickup: 0.42, van: 0.26, wedge: 0.18 };

/** Numbers every style needs before it can lay itself out. */
function baseDims(spec, proto) {
  const L = spec.halfLength, hw = spec.halfWidth, R = spec.wheelRadius, zf = spec.wheelBase / 2;
  const floor = FLOOR[spec.body] || 0.22;
  // The arch opening is a circle around the hub, big enough for suspension travel.
  const ra = R * 1.12 + 0.06;
  const a1 = Math.sqrt(Math.max(0.01, ra * ra - (R - floor) * (R - floor)));
  const archZ = [];
  for (const zc of [-zf, zf]) archZ.push(zc - a1, zc - ra * 0.62, zc, zc + ra * 0.62, zc + a1);
  const Le = L - BUMP;
  return {
    spec, proto, L, Le, hw, W: hw - FLARE, R, zf, ra, a1, floor, archZ,
    /** Roof edge height: whatever rides on the roof (pod or number plate) has to fit under spec.height too. */
    H: spec.height - (proto ? POD_H : PLATE_H) - CROWN,
    archTop: R + ra,
    /** Inner wall of the wheel wells. */
    xi: spec.track / 2 - wheelWidth(spec) / 2 - 0.04,
    /** Move a design position onto a nearby arch station so no sliver cross-section appears. */
    snap(z) {
      let best = z, bd = 0.1;
      for (const q of archZ) if (Math.abs(q - z) < bd) { bd = Math.abs(q - z); best = q; }
      for (const q of [-Le, Le]) if (Math.abs(q - z) < bd) { bd = Math.abs(q - z); best = q; }
      return best;
    },
  };
}

/** 0 between the axles, rising to 1 at the nose (z > 0) or tail: drives plan taper and floor rise. */
function endT(g, z) {
  const z0 = g.zf + g.a1 * 0.5;
  return clamp01((Math.abs(z) - z0) / (g.Le - z0));
}
/** Half-width of the flank at z: the body narrows a little toward both ends. */
function widthAt(g, z) {
  const t = endT(g, z);
  return g.W - (z > 0 ? g.d.taperF : g.d.taperR) * t * t;
}
function floorAt(g, z) {
  return g.floor + (z > 0 ? g.d.riseF : g.d.riseR) * endT(g, z);
}
/** Height of the wheel-arch opening at z (the floor height away from the wheels). */
function archAt(g, z, floor) {
  const dz = Math.min(Math.abs(z - g.zf), Math.abs(z + g.zf));
  if (dz >= g.a1 - 1e-6) return floor;
  return Math.max(floor, g.R + Math.sqrt(g.ra * g.ra - dz * dz));
}
/**
 * Lowest the shoulder may sit at z so the fender clears the wheel arch: a flat-topped hump over
 * the middle of the wheel that falls away with the opening toward its ends.
 */
function humpAt(g, z) {
  const dz = Math.min(Math.abs(z - g.zf), Math.abs(z + g.zf));
  if (dz >= g.a1 - 1e-6) return 0;
  return g.R + (dz <= g.ra * 0.62 + 1e-6 ? g.ra : Math.sqrt(g.ra * g.ra - dz * dz)) + ARCH_MARGIN;
}
/** Shoulder height: the style's top line, lifted where a wheel arch needs the room. */
function topAt(g, z) {
  return Math.max(plerp(g.d.top, z), humpAt(g, z));
}
/** Height of the bonnet / boot centre line. */
function deckAt(g, z) {
  const dk = g.d.deck;
  return plerp(g.d.top, z) + (typeof dk === 'number' ? dk : plerp(dk, z));
}

/**
 * Fill `s.ring` (x, y pairs for the car's left half) for the cross-section at s.z.
 * `s.ze` is the position the design is sampled at; it differs from z by a hair on the two
 * sides of a step (cab back wall, bed ends) so both rings of the step can share one z.
 *
 *   0 floor centre        1 floor at the wheel-well wall   2 top of the well wall
 *   3 bottom of the flank 4 top of the sill                5 character line
 *   6 flank top           7 shoulder (after the bevel)     8 cabin base / bed wall top
 *   9 top of the side glass / bed wall foot               10 roof edge
 *   11 stripe edge        12 top centre
 *
 * Away from the cabin 8-10 collapse onto 7, and away from the wheels 1-2 coincide.
 */
function ringAt(g, s) {
  const d = g.d, ring = s.ring, ze = s.ze;
  const w = widthAt(g, ze), floor = floorAt(g, ze), arch = archAt(g, s.z, floor);
  const top = Math.max(plerp(d.top, ze), humpAt(g, s.z));
  const cb = d.bevel;
  const ySill = Math.min(Math.max(arch, floor + d.sill), top - cb);
  const yMid = d.midRow ? Math.min(Math.max(arch, (floor + d.sill + top - cb) / 2), top - cb) : top - cb;
  const xi = Math.min(g.xi, w - 0.08);
  const P = (k, x, y) => { ring[k * 2] = x; ring[k * 2 + 1] = y; };
  P(0, 0, floor); P(1, xi, floor); P(2, xi, arch); P(3, w, arch);
  P(4, w, ySill); P(5, w, yMid); P(6, w, top - cb); P(7, w - cb, top);
  s.w = w; s.floor = floor; s.arch = arch; s.top = top; s.cab = false; s.bed = false; s.h = 0;
  const bed = d.bed, roof = d.roof;
  if (bed && ze > bed.z0 && ze < bed.z1) {
    const xb = w - bed.wall;
    P(8, xb, top); P(9, xb, bed.y); P(10, xb, bed.y); P(11, d.stripeW, bed.y); P(12, 0, bed.y);
    s.bed = true; s.yc = bed.y;
  } else if (roof && ze >= roof[0][0] - 1e-9 && ze <= roof[roof.length - 1][0] + 1e-9) {
    const h = Math.max(0, plerp(roof, ze) - top);
    const wc = Math.min(d.wc, w - cb - 0.012);
    const rail = Math.min(d.rail, h * 0.35);
    const lean = d.lean / d.cabH;
    const yc = h > 0.004 ? top + h + CROWN : deckAt(g, ze);
    const xr = wc - lean * h - d.pillar;
    P(8, wc, top); P(9, wc - lean * (h - rail), top + h - rail); P(10, xr, top + h);
    P(11, Math.min(d.stripeW, xr - 0.05), yc - CROWN * 0.3); P(12, 0, yc);
    s.cab = true; s.h = h; s.yc = yc;
  } else {
    const yc = deckAt(g, ze), y11 = yc - CROWN * 0.3;
    // Where a fender humps high above a low bonnet, keep it flat until it is past the wheel
    // well, otherwise the well's ceiling would poke through the falling bonnet skin.
    let x10 = w - cb;
    if (arch > floor + 1e-3 && top - (top - y11) * (x10 - xi) / (x10 - d.stripeW) < arch + 0.03) x10 = Math.min(x10, xi - 0.03);
    P(8, w - cb, top); P(9, w - cb, top); P(10, x10, top); P(11, d.stripeW, y11); P(12, 0, yc);
    s.yc = yc;
  }
  return s;
}

/** Cross-sections from tail to nose: ends, arches, the style's key positions, then filler. */
function buildStations(g) {
  const d = g.d, zs = [];
  const add = (z) => {
    z = Math.max(-g.Le, Math.min(g.Le, z));
    for (const q of zs) if (Math.abs(q - z) < 0.02) return;
    zs.push(z);
  };
  add(-g.Le); add(g.Le);
  const breaks = d.breaks || [];
  for (const z of breaks) add(z);
  for (const z of g.archZ) add(z);
  for (const p of d.top) add(p[0]);
  if (d.roof) for (const p of d.roof) add(p[0]);
  if (d.keys) for (const z of d.keys) add(z);
  zs.sort((a, b) => a - b);
  const st = [];
  const mk = (z, ze) => st.push(ringAt(g, { z, ze, ring: new Float64Array(K * 2) }));
  for (let i = 0; i < zs.length; i++) {
    const z = zs[i];
    if (breaks.some((q) => Math.abs(q - z) < 1e-6)) { mk(z, z - EPS); mk(z, z + EPS); } else mk(z, z);
    if (i + 1 < zs.length) {
      const gap = zs[i + 1] - z, n = Math.ceil(gap / MAX_GAP - 1e-6);
      for (let k = 1; k < n; k++) mk(z + (gap * k) / n, z + (gap * k) / n);
    }
  }
  return st;
}

/** Colour of the shell strip between ring points k and k + 1, between stations s0 and s1. */
function shellColor(g, C, s0, s1, k) {
  const d = g.d;
  if (k === 0) return C.under;
  if (k === 1) return C.well;
  if (k === 2) return s0.arch > s0.floor + 1e-3 || s1.arch > s1.floor + 1e-3 ? C.well : C.under;
  if (k === 3) return C.sill;
  if (k === 4) return C.lower;
  if (k === 5) return C.upper;
  if (k < 8) return C.body;
  const zm = (s0.ze + s1.ze) / 2;
  const stripe = k === 11 && C.stripe;
  if (s1.z - s0.z < 1e-6) return (s0.bed || s1.bed) && !(s0.cab || s1.cab) ? C.bedIn : C.wall;
  if (s0.bed || s1.bed) return k < 10 ? C.bedIn : C.bedFloor;
  if (s0.cab && s1.cab) {
    if (k === 8) return d.sideGlass(zm) ? C.glass : C.cabSide;
    if (k === 9) return C.pillar;
    if (zm > d.glassF) return C.glass;
    if (zm < d.glassR) return d.rearGlass ? C.glass : stripe || C.body;
    return stripe || C.roof;
  }
  return stripe || C.body;
}

const QA = [0, 0, 0], QB = [0, 0, 0], QC = [0, 0, 0], QD = [0, 0, 0];

/** Join the rings into the shell and cap both ends. */
function addShell(b, g, st, C) {
  for (let i = 0; i + 1 < st.length; i++) {
    const s0 = st[i], s1 = st[i + 1], r0 = s0.ring, r1 = s1.ring;
    for (let k = 0; k < K - 1; k++) {
      const col = shellColor(g, C, s0, s1, k);
      for (let side = 1; side >= -1; side -= 2) {
        QA[0] = side * r0[k * 2]; QA[1] = r0[k * 2 + 1]; QA[2] = s0.z;
        QB[0] = side * r0[k * 2 + 2]; QB[1] = r0[k * 2 + 3]; QB[2] = s0.z;
        QC[0] = side * r1[k * 2 + 2]; QC[1] = r1[k * 2 + 3]; QC[2] = s1.z;
        QD[0] = side * r1[k * 2]; QD[1] = r1[k * 2 + 1]; QD[2] = s1.z;
        if (side > 0) looseQuad(b, QA, QB, QC, QD, col); else looseQuad(b, QA, QD, QC, QB, col);
      }
    }
  }
  for (let e = 0; e < 2; e++) {
    const s = st[e ? st.length - 1 : 0], r = s.ring, col = e ? C.nose : C.tail;
    QA[0] = 0; QA[1] = (r[1] + r[(K - 1) * 2 + 1]) / 2; QA[2] = s.z;
    for (let k = 0; k < K - 1; k++) {
      for (let side = 1; side >= -1; side -= 2) {
        QB[0] = side * r[k * 2]; QB[1] = r[k * 2 + 1]; QB[2] = s.z;
        QC[0] = side * r[k * 2 + 2]; QC[1] = r[k * 2 + 3]; QC[2] = s.z;
        if (triArea2(QA, QB, QC) < 1e-10) continue;
        // seen from the nose the left half runs counter-clockwise from the floor to the roof
        if ((e === 1) === (side > 0)) b.tri(QA, QB, QC, col); else b.tri(QA, QC, QB, col);
      }
    }
  }
}

/** Chunky trim lips around the four wheel arches; they stand FLARE proud of the flank. */
function addFlares(b, g, st, col) {
  const fw = 0.075;
  for (const zc of [-g.zf, g.zf]) {
    const list = st.filter((s) => Math.abs(s.z - zc) <= g.a1 + 1e-6);
    // outer contour of the lip: the arch edge pushed away from the hub (ends stay level with the floor)
    const pts = list.map((s, i) => {
      const end = i === 0 || i === list.length - 1;
      let dz = s.z - zc, dy = end ? 0 : s.arch - g.R;
      const l = Math.hypot(dz, dy) || 1;
      dz /= l; dy /= l;
      return { z: s.z, y: s.arch, w: s.w, oz: s.z + dz * fw, oy: s.arch + dy * fw };
    });
    for (let side = 1; side >= -1; side -= 2) {
      for (let i = 0; i + 1 < pts.length; i++) {
        const p = pts[i], q = pts[i + 1];
        const e0 = [side * p.w, p.y, p.z], e1 = [side * q.w, q.y, q.z];
        const f0 = [side * (p.w + FLARE), p.y, p.z], f1 = [side * (q.w + FLARE), q.y, q.z];
        const o0 = [side * p.w, p.oy, p.oz], o1 = [side * q.w, q.oy, q.oz];
        if (side > 0) { looseQuad(b, f0, o0, o1, f1, col); looseQuad(b, e0, f0, f1, e1, col); }
        else { looseQuad(b, f0, f1, o1, o0, col); looseQuad(b, e0, e1, f1, f0, col); }
      }
      // close the two feet of the lip
      const a = pts[0], z = pts[pts.length - 1];
      const ea = [side * a.w, a.y, a.z], fa = [side * (a.w + FLARE), a.y, a.z], oa = [side * a.w, a.oy, a.oz];
      const ez = [side * z.w, z.y, z.z], fz = [side * (z.w + FLARE), z.y, z.z], oz = [side * z.w, z.oy, z.oz];
      if (side > 0) { b.tri(ea, oa, fa, col); b.tri(ez, fz, oz, col); } else { b.tri(ea, fa, oa, col); b.tri(ez, oz, fz, col); }
    }
  }
}

// ---------------------------------------------------------------- body styles
// A style turns the spec's numbers into a design `d`:
//   top       shoulder line [[z, y], ...] tail to nose (wheel arches lift it where they must)
//   deck      height of the bonnet / boot centre line above `top` (number or [[z, dy], ...])
//   roof      cabin roof line [[z, y], ...]; y = null means "meets the shoulder here"
//   glassF/R  the flat roof lies between these; ahead is windscreen, behind is the rear slope
//   wc, lean  cabin half-width at its base and how far the sides lean in at full height
//   num       [z0, z1] stretch of the centre line that carries the top number; podZ: sensor pod
// Everything is derived from the wheel positions so the arches always land on the wheels.
const DEFAULTS = {
  deck: 0.02, bevel: 0.05, sill: 0.12, midRow: false, rail: 0.05, pillar: 0.06, stripeW: 0.2,
  taperF: 0.08, taperR: 0.05, riseF: 0.05, riseR: 0.07, rearGlass: true, sideGlass: () => true,
  bumperH: 0.22, head: [0.26, 0.11], tail: [0.22, 0.13], exhausts: 1, mirrorZ: 0.1,
};

const STYLES = {
  // Stubby hot hatch: short bonnet, tall cabin pushed right to the tail, roof lip spoiler.
  hatch(g) {
    const belt = g.archTop + 0.1, H = g.H, Le = g.Le;
    const zWind = g.snap(g.zf - g.a1), zRoofF = zWind - 0.64, zRoofR = g.snap(-g.zf - g.ra * 0.62);
    const zPillar = zRoofF - 0.56;
    return {
      belt, zWind, zRoofF, zRoofR,
      top: [[-Le, belt - 0.03], [-g.zf, belt], [zWind, belt], [g.zf, belt - 0.04], [Le, belt - 0.2]],
      roof: [[-Le, null], [zRoofR, H - 0.035], [zRoofF, H], [zWind, null]],
      glassF: zRoofF, glassR: zRoofR,
      // solid C-pillars, and a B-pillar splitting the side glass into door and quarter windows
      sideGlass: (z) => z > zRoofR && !(z > zPillar && z < zPillar + 0.08), keys: [zPillar, zPillar + 0.08],
      wc: g.W - 0.06, lean: 0.13, taperF: 0.09,
      num: g.proto ? [zRoofR + 0.1, zRoofF - 0.62] : [zRoofR + 0.3, zRoofF - 0.3], podZ: zRoofF - 0.32,
      head: [0.25, 0.11], tail: [0.24, 0.16],
    };
  },

  // Muscle coupe: long bonnet with a power bulge, cabin set back, fastback tail, fenders that
  // swell above the belt line.
  coupe(g) {
    const belt = g.archTop - 0.03, H = g.H, Le = g.Le;
    const zWind = 0.18 * g.L, zRoofF = zWind - 0.56, zRoofR = g.snap(zRoofF - 0.8), zBoot = g.snap(-g.zf - g.ra * 0.62);
    const zDoor = g.snap(-g.zf + g.a1);
    return {
      belt, zWind, zRoofF, zRoofR,
      top: [[-Le, belt + 0.06], [zBoot, belt + 0.07], [zDoor, belt], [zWind, belt + 0.02], [g.zf, belt - 0.02], [Le, belt - 0.14]],
      deck: [[-Le, 0.02], [zWind, 0.025], [zWind + 0.25, 0.075], [Le - 0.35, 0.075], [Le, 0.03]],
      roof: [[zBoot, null], [zRoofR, H - 0.03], [zRoofF, H], [zWind, null]],
      glassF: zRoofF, glassR: zRoofR, sideGlass: (z) => z > zRoofR - 0.3,
      wc: g.W - 0.08, lean: 0.14, taperF: 0.08, taperR: 0.06, riseR: 0.08,
      // a prototype's roof belongs to the pod, so its number rides on the fastback instead
      num: g.proto ? [zBoot + 0.06, zRoofR - 0.04] : [zRoofR + 0.05, zRoofF - 0.05], podZ: (zRoofF + zRoofR) / 2,
      head: [0.3, 0.1], tail: [0.4, 0.11], exhausts: 2, keys: [zWind + 0.25], doorZ: -0.25,
    };
  },

  // Tall pickup: blunt nose, upright cab, open bed with wheel tubs and a tailgate.
  pickup(g) {
    const belt = g.archTop + 0.08, H = g.H, Le = g.Le;
    const zWind = g.snap(g.zf - g.a1), zRoofF = zWind - 0.48, zWall = -0.2 * g.L, zBed = -Le + 0.1;
    return {
      belt, zWind, zRoofF, zRoofR: zWall, zWall,
      top: [[-Le, belt], [zWind, belt], [g.zf, belt - 0.01], [Le, belt - 0.09]],
      deck: 0.025,
      roof: [[zWall, H], [zRoofF, H], [zWind, null]],
      glassF: zRoofF, glassR: zWall - 1, rearGlass: false,
      bed: { z0: zBed, z1: zWall, y: belt - 0.36, wall: 0.09 }, breaks: [zBed, zWall],
      wc: g.W - 0.05, lean: 0.09, pillar: 0.065, bevel: 0.045, sill: 0.14, midRow: true,
      taperF: 0.05, taperR: 0.03, riseF: 0.06, riseR: 0.06,
      num: g.proto ? [zWall + 0.04, zRoofF - 0.56] : [zWall + 0.2, zRoofF - 0.2], podZ: zRoofF - 0.3,
      bumperH: 0.24, head: [0.28, 0.15], tail: [0.14, 0.3], mirrorZ: 0.14, doorZ: (zWall + zWind) / 2,
    };
  },

  // Boxy van: one tall box with a stubby sloped nose, glass only around the front seats.
  van(g) {
    const H = g.H, Le = g.Le, belt = Math.max(g.archTop + 0.2, H * 0.6);
    const zWind = g.snap(g.zf + g.ra * 0.62), zRoofF = zWind - 0.47, zRoofR = -Le + 0.14;
    return {
      belt, zWind, zRoofF, zRoofR,
      top: [[-Le, belt], [zWind, belt], [Le, belt - 0.2]],
      roof: [[-Le, null], [zRoofR, H - 0.02], [zRoofF, H], [zWind, null]],
      glassF: zRoofF, glassR: zRoofR, sideGlass: (z) => z > zWind - 1.05,
      wc: g.W - 0.035, lean: 0.07, rail: 0.06, pillar: 0.07, bevel: 0.045, sill: 0.14, midRow: true,
      taperF: 0.1, taperR: 0.03, riseR: 0.03,
      num: [-g.zf - 0.1, -g.zf + 1.1], podZ: zRoofF - 0.4,
      bumperH: 0.26, head: [0.24, 0.14], tail: [0.13, 0.34], mirrorZ: 0.12, twoTone: true,
    };
  },

  // Low wedge: a nose you could shave with, fenders humped over the wheels, cabin far forward,
  // long engine cover running to a chopped tail.
  wedge(g) {
    const H = g.H, Le = g.Le, belt = g.archTop - 0.1;
    const zWind = g.snap(g.zf - g.a1), zRoofF = zWind - 0.88, zRoofR = zRoofF - 0.85;
    return {
      belt, zWind, zRoofF, zRoofR,
      top: [[-Le, belt + 0.12], [-g.zf, belt + 0.14], [g.snap(-g.zf + g.a1), belt + 0.02], [zWind, belt], [Le, belt - 0.26]],
      // the bonnet's spine rides higher than its edges so the valley between the fenders stays shallow
      deck: [[-Le, 0.01], [zWind, 0.03], [g.zf, 0.12], [Le, 0.03]],
      roof: [[-Le, belt + 0.2], [zRoofR, H], [zRoofF, H], [zWind, null]],
      glassF: zRoofF, glassR: zRoofR, rearGlass: false, sideGlass: (z) => z > zRoofR - 0.05,
      wc: g.W - 0.1, lean: 0.16, bevel: 0.045, sill: 0.11,
      taperF: 0.12, taperR: 0.04, riseF: 0.04, riseR: 0.07,
      num: [-Le + 0.22, zRoofR - 0.1], podZ: (zRoofF + zRoofR) / 2,
      bumperH: 0.13, head: [0.3, 0.05], tail: [0.5, 0.07], tailBar: true, doorZ: 0.07,
    };
  },
};

/** Resolve the design for a spec: style output over the defaults, with the roof's base points filled in. */
function makeDesign(g) {
  const style = STYLES[g.spec.body] || STYLES.hatch;
  const d = Object.assign({}, DEFAULTS, style(g));
  g.d = d;
  d.cabH = Math.max(0.1, g.H - d.belt);
  if (d.roof) for (const p of d.roof) if (p[1] === null) p[1] = topAt(g, p[0]);
  return d;
}

// ---------------------------------------------------------------- colours and add-on parts
function makeColors(spec, proto, d) {
  const c = spec.colors, body = c.body;
  const dark = (col, k) => mixColor(col, '#000000', k);
  const top = d.twoTone ? c.accent : body;
  return {
    body, accent: c.accent, trim: c.trim, glass: c.glass,
    under: dark(c.trim, 0.3), well: dark(c.trim, 0.55), sill: c.trim,
    lower: body, upper: body, wall: body, nose: body, tail: body,
    roof: mixColor(top, '#ffffff', 0.16), cabSide: top, pillar: top,
    bedIn: dark(body, 0.22), bedFloor: dark(c.trim, 0.05),
    // player cars wear a racing stripe down the middle; the feral rigs do not
    stripe: proto ? null : c.accent,
  };
}

/** Linear lookup of a per-station value along the car (ignores the zero-length steps). */
function alongAt(st, z, get) {
  for (let i = 0; i + 1 < st.length; i++) {
    const a = st[i], c = st[i + 1];
    if (c.z - a.z < 1e-6 || z > c.z) continue;
    const t = clamp01((z - a.z) / (c.z - a.z));
    return get(a) + (get(c) - get(a)) * t;
  }
  return get(st[st.length - 1]);
}
const getYc = (s) => s.yc;
const getRoofX = (s) => s.ring[20];

/**
 * Bumper across one end (dir = +1 nose, -1 tail). It is cut into slanted segments so that it
 * crumples with the shell; on a prototype the segments alternate into hazard stripes.
 */
function addBumper(b, g, dir, s, C) {
  const hw = Math.min(g.hw, s.w + FLARE), y0 = s.floor, y1 = s.floor + g.d.bumperH;
  const zIn = g.Le - 0.05, zOut = g.L;
  const n = Math.max(5, Math.round((hw * 2) / 0.28));
  const hazard = g.proto, skew = hazard ? (y1 - y0) * 0.85 : 0;
  const colA = hazard ? PALETTE.hazardYellow : C.trim, colB = hazard ? PALETTE.hazardBlack : C.trim;
  const topCol = hazard ? PALETTE.hazardBlack : mixColor(C.trim, '#ffffff', 0.07);
  b.push();
  b.scale(1, 1, dir);
  if (skew > 0) {
    b.tri([-hw, y0, zOut], [-hw + skew, y1, zOut], [-hw, y1, zOut], colB);
    b.quad([-hw, y1, zOut], [-hw + skew, y1, zOut], [-hw + skew, y1, zIn], [-hw, y1, zIn], topCol);
  }
  for (let j = 0; j < n; j++) {
    const xa = -hw + (2 * hw * j) / n, xb = -hw + (2 * hw * (j + 1)) / n;
    const ta = Math.min(hw, xa + skew), tb = Math.min(hw, xb + skew);
    looseQuad(b, [xa, y0, zOut], [xb, y0, zOut], [tb, y1, zOut], [ta, y1, zOut], j % 2 ? colB : colA);
    looseQuad(b, [ta, y1, zOut], [tb, y1, zOut], [tb, y1, zIn], [ta, y1, zIn], topCol);
    b.quad([xa, y0, zIn], [xb, y0, zIn], [xb, y0, zOut], [xa, y0, zOut], C.under);
  }
  b.quad([hw, y0, zOut], [hw, y0, zIn], [hw, y1, zIn], [hw, y1, zOut], colB);
  b.quad([-hw, y0, zIn], [-hw, y0, zOut], [-hw, y1, zOut], [-hw, y1, zIn], colB);
  b.pop();
}

/** Headlights, grille and indicators on the nose; tail-lights, indicators and exhausts at the back. */
function addLamps(b, g, st, C) {
  const d = g.d, f = st[st.length - 1], r = st[0];
  const dark = mixColor(C.trim, '#000000', 0.35);
  // ---- nose
  // lamps live in the band between the bumper and the shoulder bevel, and shrink to fit it
  let lw = d.head[0], lh = Math.min(d.head[1], f.top - d.bevel - 0.02 - (f.floor + d.bumperH + 0.015));
  let y = f.top - d.bevel - 0.02 - lh / 2;
  const xo = f.w - 0.035;
  for (let side = -1; side <= 1; side += 2) {
    b.box(side * (xo - 0.035), y, g.Le + 0.005, 0.07, lh, 0.05, LAMP_AMBER, { skip: ['nz'] });
    b.box(side * (xo - 0.085 - lw / 2), y, g.Le + 0.005, lw, lh, 0.05, LAMP_HEAD, { skip: ['nz'] });
  }
  const gx = xo - 0.085 - lw - 0.05;
  if (gx > 0.08) b.box(0, y, g.Le, gx * 2, lh * 0.86, 0.036, dark, { skip: ['nz'] });
  // ---- tail
  lw = d.tail[0]; lh = Math.min(d.tail[1], r.top - d.bevel - 0.02 - (r.floor + d.bumperH + 0.015));
  y = r.top - d.bevel - 0.02 - lh / 2;
  const xr = r.w - 0.035;
  if (d.tailBar) {
    b.box(0, y, -g.Le - 0.005, xr * 2 - 0.2, lh, 0.05, LAMP_TAIL, { skip: ['pz'] });
    for (let side = -1; side <= 1; side += 2) b.box(side * (xr - 0.045), y, -g.Le - 0.005, 0.09, lh, 0.05, LAMP_AMBER, { skip: ['pz'] });
  } else {
    const tall = lh > lw;
    for (let side = -1; side <= 1; side += 2) {
      b.box(side * (xr - lw / 2), y, -g.Le - 0.005, lw, lh, 0.05, LAMP_TAIL, { skip: ['pz'] });
      // amber sits inboard of the red lamp
      if (tall) b.box(side * (xr - lw - 0.045), y - lh / 4, -g.Le - 0.005, 0.06, lh / 2, 0.05, LAMP_AMBER, { skip: ['pz'] });
      else b.box(side * (xr - lw - 0.05), y, -g.Le - 0.005, 0.07, lh, 0.05, LAMP_AMBER, { skip: ['pz'] });
    }
  }
  for (let i = 0; i < d.exhausts; i++) {
    b.cylinder(-(0.34 + i * 0.13), r.floor - 0.03, -g.L + 0.1, 0.042, 0.2, 6, PALETTE.steel, { axis: 'z', capTop: false, colorBottom: '#141416' });
  }
}

/** Door mirrors (side sensor pods on a prototype): the only parts allowed outside halfWidth. */
function addMirrors(b, g, C) {
  const d = g.d, z = d.zWind - d.mirrorZ, y = topAt(g, z) + 0.07;
  const x0 = Math.min(d.wc, widthAt(g, z) - d.bevel) - 0.03, x1 = g.hw + 0.09;
  const col = g.proto ? PALETTE.hazardBlack : C.body;
  for (let side = -1; side <= 1; side += 2) {
    b.push();
    b.scale(side, 1, 1);
    b.hexa([
      [x0, y - 0.02, z - 0.02], [x1, y - 0.05, z - 0.045], [x1, y - 0.05, z + 0.04], [x0, y - 0.02, z + 0.03],
      [x0, y + 0.02, z - 0.02], [x1, y + 0.06, z - 0.045], [x1, y + 0.06, z + 0.04], [x0, y + 0.02, z + 0.03],
    ], col, { skip: ['nx'], colors: { nz: g.proto ? PALETTE.safetyOrange : '#aebdc9' } });
    b.pop();
  }
}

/** The parts that give each style its silhouette: spoilers, the pickup's bed furniture, intakes. */
function addExtras(b, g, st, C) {
  const d = g.d, style = g.spec.body, r = st[0];
  const roofHalf = d.wc - d.lean - d.pillar;
  const dark = mixColor(C.trim, '#000000', 0.35);
  if (style === 'hatch') {
    // roof lip hanging over the rear window
    b.box(0, g.H - 0.023, d.zRoofR - 0.08, (roofHalf + 0.03) * 2, 0.04, 0.22, C.trim);
  } else if (style === 'coupe') {
    // small wing on two stubby posts
    const y = r.top + 0.13, w = r.w - 0.03;
    b.box(0, y, -g.Le + 0.1, w * 2, 0.035, 0.22, C.trim);
    for (let side = -1; side <= 1; side += 2) {
      b.box(side * w * 0.55, (r.top + y) / 2 - 0.012, -g.Le + 0.12, 0.05, y - r.top + 0.01, 0.1, C.trim, { skip: ['py', 'ny'] });
    }
    // bonnet scoop sitting on the power bulge
    const zs = d.zWind + 0.62;
    b.box(0, deckAt(g, zs) + 0.03, zs, 0.36, 0.08, 0.5, C.trim, { skip: ['ny'], colors: { pz: '#0c0c0e' } });
  } else if (style === 'pickup') {
    // wheel tubs: the arches rise above the bed floor, exactly as on the real thing
    const bed = d.bed, x0 = g.xi - 0.03, x1 = g.W - bed.wall + 0.004, yTop = g.archTop + 0.035;
    for (let side = -1; side <= 1; side += 2) {
      b.box(side * (x0 + x1) / 2, (bed.y + yTop) / 2 - 0.01, -g.zf, x1 - x0, yTop - bed.y + 0.02, g.a1 * 1.9, C.bedIn, { skip: ['ny', side > 0 ? 'px' : 'nx'] });
    }
    // rear window in the cab's back wall
    const y0 = d.belt + 0.13, y1 = g.H - 0.1;
    b.box(0, (y0 + y1) / 2, d.zWall - 0.006, (roofHalf - 0.05) * 2, y1 - y0, 0.03, C.glass, { skip: ['pz'] });
  } else if (style === 'wedge') {
    // engine intakes ahead of the rear wheels and a low tail wing between two end plates
    const zi = -g.zf + g.a1 + 0.22, yi = g.floor + d.sill + 0.2;
    for (let side = -1; side <= 1; side += 2) {
      b.box(side * (g.W + 0.006), yi, zi, 0.03, 0.17, 0.3, dark, { skip: [side > 0 ? 'nx' : 'px'] });
      b.box(side * (r.w - 0.035), (r.top + r.yc + 0.05) / 2, -g.Le + 0.09, 0.03, r.yc + 0.05 - r.top + 0.02, 0.2, C.trim, { skip: ['ny'] });
    }
    b.box(0, r.yc + 0.035, -g.Le + 0.09, (r.w - 0.05) * 2, 0.03, 0.2, C.trim);
  }
}

/** Race number (player) or unit number (prototype) on both doors and on the roof or rear deck. */
function addNumbers(b, g, st, C) {
  const d = g.d, text = String((g.proto ? g.spec.unit : g.spec.number) || '');
  if (!text) return;
  const cols = text.length * 4 - 1;
  // player cars carry the number on an accent plate; the rigs have it stencilled straight on
  const plate = g.proto ? null : C.accent;
  const inkPlate = luma(C.accent) > 0.18 ? PALETTE.hazardBlack : luma(C.body) > 0.4 ? C.body : WHITE;
  // ---- doors
  const zc = d.doorZ || 0, w = widthAt(g, zc), yLo = floorAt(g, zc) + d.sill + 0.03, yHi = topAt(g, zc) - d.bevel - 0.03;
  const room = (g.zf - g.a1 - Math.abs(zc)) * 2 - 0.16;
  let cell = Math.min((yHi - yLo) / (plate ? 6.6 : 5.2), room / (cols + (plate ? 1.6 : 0)), 0.11);
  for (let side = -1; side <= 1; side += 2) {
    // read left to right from outside: toward the tail on the left flank, toward the nose on the right
    addNumber(b, text, [side * (w + 0.002), (yLo + yHi) / 2, zc], [0, 0, -side], [0, 1, 0], { cell, plate, ink: plate ? inkPlate : inkOn(C.lower) });
  }
  // ---- top: laid along the centre line so it reads the right way up from a chase camera
  const z0 = d.num[0], z1 = d.num[1], zm = (z0 + z1) / 2;
  const y0 = alongAt(st, z0, getYc), y1 = alongAt(st, z1, getYc), len = Math.hypot(z1 - z0, y1 - y0);
  cell = Math.min(len / (plate ? 6.6 : 5.4), (alongAt(st, zm, getRoofX) * 2 - 0.1) / (cols + 1.6), 0.115);
  const surface = zm > d.glassF ? C.glass : zm < d.glassR ? (d.rearGlass ? C.glass : C.body) : C.roof;
  addNumber(b, text, [0, alongAt(st, zm, getYc) + 0.004, zm], [-1, 0, 0], [0, (y1 - y0) / len, (z1 - z0) / len], { cell, plate, ink: plate ? inkPlate : inkOn(surface) });
}

/** Roof sensor pod: two rails, a mounting plate and a lidar-style puck. Its top is exactly spec.height. */
function addPod(b, g, st, C) {
  const z = g.d.podZ, top = g.spec.height, yRoof = alongAt(st, z, getYc), half = alongAt(st, z, getRoofX) + 0.04;
  const o = toRgb(PALETTE.safetyOrange), c = toRgb(C.body);
  // an orange car gets a teal puck so the pod never blends into the paint
  const bright = Math.hypot(o[0] - c[0], o[1] - c[1], o[2] - c[2]) < 0.4 ? PALETTE.brand : PALETTE.safetyOrange;
  const yPlate = top - 0.13;
  for (let k = -1; k <= 1; k += 2) {
    b.box(0, (yRoof - 0.012 + yPlate) / 2, z + k * 0.15, half * 2, yPlate - yRoof + 0.012, 0.05, PALETTE.hazardBlack, NO_BACK);
  }
  b.box(0, yPlate + 0.01, z, 0.48, 0.02, 0.46, PALETTE.steelDark);
  // dark turntable, bright spinning head with a darker lid and a little lens facing forward
  b.cylinder(0, yPlate + 0.035, z, 0.215, 0.03, 10, '#17181c', { capBottom: false });
  b.cylinder(0, top - 0.04, z, 0.175, 0.08, 10, bright, { capBottom: false, colorTop: mixColor(bright, '#000000', 0.4) });
  b.box(0, top - 0.04, z + 0.165, 0.12, 0.045, 0.03, '#101114', { skip: ['nz'] });
}

// ---------------------------------------------------------------- public API
/** Look a car up by id in CARS and RIVALS. */
export function carSpec(id) {
  return CARS.find((c) => c.id === id) || RIVALS.find((c) => c.id === id) || null;
}

/**
 * Build the meshes for one car.
 * @param {object} spec  an entry of CARS or RIVALS
 * @param {{ prototype?: boolean }} [opts]  prototype = true dresses it as a feral self-driving rig
 * @returns {{ body: MeshData, wheel: MeshData, info: object }}
 *   body: car model space. wheel: centred on its hub, axle along X, radius spec.wheelRadius.
 *   info: { wheelWidth, mirrors: [firstVertex, endVertex] } - the mirrors are the only body
 *   vertices allowed outside halfWidth.
 */
export function buildCarMeshes(spec, { prototype = false } = {}) {
  const g = baseDims(spec, prototype);
  const d = makeDesign(g);
  const C = makeColors(spec, prototype, d);
  const st = buildStations(g);
  const b = new MeshBuilder();
  addShell(b, g, st, C);
  addFlares(b, g, st, C.trim);
  addBumper(b, g, 1, st[st.length - 1], C);
  addBumper(b, g, -1, st[0], C);
  // a faint darkening toward the ground stands in for bounce light; real lighting is the renderer's job
  b.shadeVertical(g.floor, spec.height * 0.7, 0.86, 1);
  addLamps(b, g, st, C);
  const m0 = b.vertexCount;
  addMirrors(b, g, C);
  const m1 = b.vertexCount;
  addExtras(b, g, st, C);
  addNumbers(b, g, st, C);
  if (prototype) addPod(b, g, st, C);
  return { body: b.build(), wheel: buildWheel(spec), info: { wheelWidth: wheelWidth(spec), mirrors: [m0, m1], stations: st.length } };
}

// ---------------------------------------------------------------- crumple damage
/** No vertex ever moves further than this (m). */
const MAX_PUSH = 0.45;
/** Nothing is pushed below this height (m), so a wrecked car never sinks into the road. */
const MIN_Y = 0.12;
/** A vertex keeps at least this share of its distance from the car's centre planes (never crosses over). */
const KEEP = 0.3;
/** Wavelength of the crumple noise (m): about one shell quad, so neighbouring panels fold differently. */
const CRUMPLE_SIZE = 0.21;

function hash3(x, y, z) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1440662683)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Smooth value noise in -1..1. */
function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const a = hash3(ix, iy, iz), b = hash3(ix + 1, iy, iz), c = hash3(ix, iy + 1, iz), d = hash3(ix + 1, iy + 1, iz);
  const e = hash3(ix, iy, iz + 1), f = hash3(ix + 1, iy, iz + 1), g = hash3(ix, iy + 1, iz + 1), h = hash3(ix + 1, iy + 1, iz + 1);
  const lo = a + (b - a) * fx + (c - a + (a - b - c + d) * fx) * fy;
  const hi = e + (f - e) * fx + (g - e + (e - f - g + h) * fx) * fy;
  return (lo + (hi - lo) * fz) * 2 - 1;
}

const crumpleCache = new WeakMap();
let dentBuf = new Float32Array(8 * 16);

/**
 * Per-mesh data that never changes: where "inward" is, and a crumple vector per vertex. The
 * vector depends only on the vertex position, so the copies of a corner that the flat-shaded
 * faces around it own always move together and the shell cannot tear.
 */
function crumpleData(base) {
  let c = crumpleCache.get(base);
  if (c) return c;
  const p = base.positions, nv = p.length / 3, bd = computeBounds(base);
  const noise = new Float32Array(p.length), k = 1 / CRUMPLE_SIZE;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] * k, y = p[i + 1] * k, z = p[i + 2] * k;
    noise[i] = noise3(x + 11.3, y + 5.7, z + 2.1);
    noise[i + 1] = noise3(x + 40.9, y + 71.2, z + 13.4);
    noise[i + 2] = noise3(x + 93.6, y + 28.5, z + 57.8);
  }
  c = {
    noise, moved: new Uint8Array(nv), dirty: new Uint8Array(nv),
    yT: bd.max[1] * 0.45, zT: Math.max(-bd.min[2], bd.max[2]) * 0.42,
  };
  crumpleCache.set(base, c);
  return c;
}

function sameShape(out, base) {
  return !!out && out !== base && out.positions && out.positions.length === base.positions.length &&
    out.normals && out.normals.length === base.normals.length && out.colors && out.colors.length === base.colors.length &&
    out.indices && out.indices.length === base.indices.length;
}

/**
 * Body mesh with the dents pushed in.
 *
 * Every vertex within `radius` of a dent centre moves toward the car's centre line by up to
 * `depth`, fading smoothly to nothing at the edge of the dent, plus a little position-keyed
 * crumple so panels fold rather than bow. A vertex never moves more than 0.45 m, never crosses
 * to the other side of the car and never drops below y = 0.12. Paint inside a dent is scuffed
 * darker. Flat normals are recomputed; untouched parts stay bit-identical to `base`.
 *
 * @param {MeshData} base   body from buildCarMeshes (never modified)
 * @param {Array<{x:number,y:number,z:number,depth:number,radius:number}>} dents  car space, metres
 * @param {MeshData|null} [out]  reused when its arrays match `base` in size; otherwise a new MeshData
 * @returns {MeshData} `out`, or a new MeshData. With no dents it equals `base`.
 */
export function deformCarMesh(base, dents, out = null) {
  const P = base.positions, n3 = P.length;
  if (!sameShape(out, base)) {
    out = { positions: new Float32Array(n3), normals: new Float32Array(n3), colors: new Float32Array(base.colors.length), indices: base.indices.slice() };
    if (base.uvs) out.uvs = base.uvs.slice();
  } else out.indices.set(base.indices);
  const O = out.positions, C0 = base.colors, C1 = out.colors;
  const cd = crumpleData(base);
  const count = dents ? dents.length : 0;
  if (dentBuf.length < count * 8) dentBuf = new Float32Array(count * 16);
  const S = dentBuf;
  let nd = 0;
  for (let j = 0; j < count; j++) {
    const dn = dents[j];
    const depth = Math.min(MAX_PUSH, +dn.depth || 0), radius = +dn.radius || 0;
    if (!(depth > 1e-4) || !(radius > 1e-3)) continue;
    // inward = toward the nearest point of the centre line (a segment through the cabin), so side
    // hits cave the flank in, nose and tail hits shorten the car and a roof hit flattens it
    const tz = Math.max(-cd.zT, Math.min(cd.zT, dn.z));
    const ax = -dn.x, ay = (cd.yT - dn.y) * 0.6, az = tz - dn.z;
    const l = Math.hypot(ax, ay, az);
    if (l < 1e-6) continue;
    const o = nd * 8, k = depth / l;
    S[o] = dn.x; S[o + 1] = dn.y; S[o + 2] = dn.z; S[o + 3] = radius * radius;
    S[o + 4] = ax * k; S[o + 5] = ay * k; S[o + 6] = az * k; S[o + 7] = depth;
    nd++;
  }
  if (nd === 0) {
    O.set(P); out.normals.set(base.normals); C1.set(C0);
    return out;
  }
  const N = cd.noise, moved = cd.moved, dirty = cd.dirty;
  moved.fill(0);
  dirty.fill(0);
  for (let i = 0, v = 0; i < n3; i += 3, v++) {
    const px = P[i], py = P[i + 1], pz = P[i + 2];
    let dx = 0, dy = 0, dz = 0, cw = 0;
    for (let j = 0; j < nd; j++) {
      const o = j * 8, ex = px - S[o], ey = py - S[o + 1], ez = pz - S[o + 2];
      const q = (ex * ex + ey * ey + ez * ez) / S[o + 3];
      if (q >= 1) continue;
      const f = (1 - q) * (1 - q);
      dx += S[o + 4] * f; dy += S[o + 5] * f; dz += S[o + 6] * f; cw += S[o + 7] * f;
    }
    if (cw <= 1e-5) {
      O[i] = px; O[i + 1] = py; O[i + 2] = pz;
      C1[i] = C0[i]; C1[i + 1] = C0[i + 1]; C1[i + 2] = C0[i + 2];
      continue;
    }
    const amp = Math.min(0.085, cw * 0.42);
    dx += N[i] * amp; dy += N[i + 1] * amp * 0.7; dz += N[i + 2] * amp;
    const l = Math.hypot(dx, dy, dz);
    if (l > MAX_PUSH) { const k = MAX_PUSH / l; dx *= k; dy *= k; dz *= k; }
    let x = px + dx, y = py + dy, z = pz + dz;
    if (px > 0) { if (x < px * KEEP) x = px * KEEP; } else if (px < 0) { if (x > px * KEEP) x = px * KEEP; }
    if (pz > 0) { if (z < pz * KEEP) z = pz * KEEP; } else if (pz < 0) { if (z > pz * KEEP) z = pz * KEEP; }
    const yMin = py < MIN_Y ? py : MIN_Y;
    if (y < yMin) y = yMin;
    O[i] = x; O[i + 1] = y; O[i + 2] = z;
    const s = 1 - 0.3 * Math.min(1, cw / 0.2);
    C1[i] = C0[i] * s; C1[i + 1] = C0[i + 1] * s; C1[i + 2] = C0[i + 2] * s;
    moved[v] = 1;
  }
  recomputeFlatNormals(out);
  // faces that did not move keep the builder's normals exactly (no shading pop on the first dent)
  const id = base.indices, B = base.normals, Q = out.normals;
  for (let t = 0; t < id.length; t += 3) {
    const a = id[t], b = id[t + 1], c = id[t + 2];
    if (moved[a] | moved[b] | moved[c]) dirty[a] = dirty[b] = dirty[c] = 1;
  }
  for (let i = 0, v = 0; i < n3; i += 3, v++) {
    if (dirty[v] && Q[i] * Q[i] + Q[i + 1] * Q[i + 1] + Q[i + 2] * Q[i + 2] > 0.25) continue;
    Q[i] = B[i]; Q[i + 1] = B[i + 1]; Q[i + 2] = B[i + 2];
  }
  return out;
}

// ---------------------------------------------------------------- previews
/**
 * A whole car as one MeshData, for looking at it: body (optionally dented) plus four wheels
 * in place. Dev aid for tools/preview-mesh.mjs; the game draws body and wheels separately.
 * @param {string} id  car id from CARS or RIVALS
 * @param {{ prototype?: boolean, dents?: Array, wheels?: boolean }} [opts]  prototype defaults to "is it a rival"
 */
export function previewCar(id, opts = {}) {
  const spec = carSpec(id);
  if (!spec) throw new Error('unknown car id: ' + id);
  const prototype = opts.prototype === undefined ? RIVALS.indexOf(spec) >= 0 : !!opts.prototype;
  const { body, wheel } = buildCarMeshes(spec, { prototype });
  const b = new MeshBuilder();
  b.merge(opts.dents ? deformCarMesh(body, opts.dents) : body);
  if (opts.wheels !== false) {
    for (let i = 0; i < 4; i++) {
      b.push();
      b.translate((i & 1 ? -1 : 1) * spec.track / 2, spec.wheelRadius, (i & 2 ? -1 : 1) * spec.wheelBase / 2);
      b.rotateX(0.35 + i * 0.5);
      b.merge(wheel);
      b.pop();
    }
  }
  return b.build();
}

