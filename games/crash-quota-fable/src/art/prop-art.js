// Meshes for the smashable props and the power-up crate, all modelled from scratch with
// MeshBuilder, plus the convex hulls that props.js tumbles them with.
//
// Every mesh has its origin at the centre of its base (y = 0 is the underside) and is
// sized from PROP_TYPES in config.js, whose radius / height describe the cylinder that
// cars are tested against. Props get knocked flying, so undersides are modelled too.
//
// PROP_HULLS (at the bottom) is built from the same dimension tables as the meshes, so a
// prop that has come to rest lies exactly on the faces you can see.

import { MeshBuilder, computeBounds, mixColor, scaleColor } from '../engine/geom.js';
import { TAU, lerp, m4 } from '../engine/math.js';
import { PALETTE, PROP_TYPES } from '../game/config.js';

const T = PROP_TYPES;

/** Edge length of the power-up crate (m). pickups.js hovers and spins it about its centre. */
export const CRATE_SIZE = 1.2;

/** Order of the keys returned by buildPropMeshes(). */
export const PROP_MESH_KEYS = ['cone', 'box', 'barrel', 'tire', 'sign', 'fence', 'crate'];

// Painted details sit this far proud of the surface under them: enough to stay clear of
// depth fighting at a distance, far too little to see.
const DECAL = 0.006;

// ---------------------------------------------------------------- dimensions
// One table per prop, shared by its mesh and its hull.

const CONE = {
  half: T.cone.radius,              // half-size of the square base plate
  height: T.cone.height,
  plate: 0.05,                      // thickness of the base plate
  plateTop: T.cone.radius * 0.9,    // the plate's top face is a little smaller (chamfer)
  r0: T.cone.radius * 0.66,         // body radius where it meets the plate
  r1: T.cone.radius * 0.17,         // body radius at the tip
  seg: 10,
};

const BOX = {
  hx: T.box.radius * 0.95,
  hz: T.box.radius * 0.88,
  height: T.box.height,
};

const BARREL = {
  radius: T.barrel.radius,
  height: T.barrel.height,
  rEnd: T.barrel.radius * 0.85,     // both ends are drawn in a little
  hoop: [0.16, 0.30, 0.70, 0.84],   // white hoops span 0..1 and 2..3 (fractions of the height)
  seg: 10,
};

const TIRE = {
  radius: T.tire.radius,
  height: T.tire.height,
  rIn: T.tire.radius * 0.56,        // the hole
  rCrest: T.tire.radius * 0.78,     // highest ring of the sidewall: what a tyre lying flat rests on
  bevel: T.tire.height * 0.2,       // how far the tread stops short of the full thickness
  seg: 12,
};
// (the tyre's six bands of twelve quads are 144 triangles: the budget is about 150)

const SIGN = {
  height: T.sign.height,
  footX: T.sign.radius * 0.87,      // half-sizes of the weighted foot
  footZ: T.sign.radius * 0.6,
  footH: 0.08,
  half: T.sign.radius * 1.13,       // half-diagonal of the diamond panel
  thick: 0.02,                      // half-thickness of the panel
};

const FENCE = {
  half: T.fence.radius,             // half-length of the rails
  height: T.fence.height,
  picketX: [-0.78, -0.39, 0, 0.39, 0.78].map((k) => k * T.fence.radius),
  picketW: 0.15,
  picketT: 0.03,                    // pickets span z = 0 .. picketT, rails z = -railT .. 0
  shoulder: T.fence.height - 0.1,   // where the pointed tops start
  innerY: 0.18,                     // the three middle pickets stop short of the ground
  railY: [0.3, 0.74],
  railH: 0.1,
  railT: 0.04,
  footW: 0.09,
  footH: 0.07,
  footZ: 0.25,                      // half-length of the two cross feet
};

const CRATE = {
  size: CRATE_SIZE,
  corner: 0.34,                     // edge of the eight corner blocks
  inset: 0.045,                     // how far the body sits behind the corner blocks
};

// ---------------------------------------------------------------- helpers

/**
 * Revolve an (r, y) profile around the Y axis. colors[i] paints the band between profile
 * points i and i + 1. Walk the profile counter-clockwise in the (r, y) plane (up the
 * outside, down the inside) for outward-facing bands; a point with r = 0 closes the
 * surface with a fan.
 */
function lathe(b, profile, colors, segments) {
  for (let i = 0; i < profile.length - 1; i++) {
    const r0 = profile[i][0], y0 = profile[i][1], r1 = profile[i + 1][0], y1 = profile[i + 1][1];
    const col = colors[i];
    for (let s = 0; s < segments; s++) {
      const a0 = (s / segments) * TAU, a1 = ((s + 1) / segments) * TAU;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const A = [r0 * c1, y0, r0 * s1], B = [r0 * c0, y0, r0 * s0];
      const C = [r1 * c0, y1, r1 * s0], D = [r1 * c1, y1, r1 * s1];
      if (r0 < 1e-6) b.tri(A, C, D, col);
      else if (r1 < 1e-6) b.tri(A, B, C, col);
      else b.quad(A, B, C, D, col);
    }
  }
}

/** Run fn with the builder turned so that its +Z is the side at `angle` around Y (0 = +Z, PI / 2 = +X). */
function onSide(b, angle, fn) {
  b.push().rotateY(angle);
  fn();
  b.pop();
}

/** Flat rectangle in the plane z = const, facing +Z. */
function panel(b, x0, y0, x1, y1, z, col) {
  b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], col);
}

// ---------------------------------------------------------------- cone
function buildCone() {
  const d = CONE;
  const b = new MeshBuilder();
  const rubber = PALETTE.hazardBlack;
  const orange = PALETTE.safetyOrange;
  const white = PALETTE.paintWhite;
  b.taperedBox(0, d.plate / 2, 0, d.half * 2, d.plate, d.half * 2, d.plateTop * 2, d.plateTop * 2, rubber,
    { colors: { py: scaleColor(rubber, 1.7) } });
  const at = (t) => [lerp(d.r0, d.r1, t), lerp(d.plate, d.height, t)];
  lathe(b, [at(0), at(0.4), at(0.68), at(1), [0, d.height]],
    [orange, white, orange, scaleColor(orange, 0.82)], d.seg);
  return b.build();
}

// ---------------------------------------------------------------- cardboard box
function buildBox() {
  const { hx, hz, height: H } = BOX;
  const b = new MeshBuilder();
  const card = PALETTE.cardboard;
  const tape = scaleColor(card, 0.66);
  const ink = mixColor(card, PALETTE.hazardBlack, 0.7);
  b.box(0, H / 2, 0, hx * 2, H, hz * 2, card, {
    colors: { py: scaleColor(card, 1.08), ny: scaleColor(card, 0.8), px: scaleColor(card, 0.95), nx: scaleColor(card, 0.95) },
  });

  // Packing tape over the lid seam and the bottom seam, turned a short way down both ends.
  const tw = 0.06;
  b.quad([-hx, H + DECAL, -tw], [-hx, H + DECAL, tw], [hx, H + DECAL, tw], [hx, H + DECAL, -tw], tape);
  b.quad([-hx, -DECAL, tw], [-hx, -DECAL, -tw], [hx, -DECAL, -tw], [hx, -DECAL, tw], tape);
  for (const a of [Math.PI / 2, -Math.PI / 2]) {
    onSide(b, a, () => {
      panel(b, -tw, H - 0.2, tw, H, hx + DECAL, tape);
      panel(b, -tw, 0, tw, 0.11, hx + DECAL, tape);
    });
  }

  // "This way up" stamped on both long sides: two arrows standing on a line.
  for (const a of [0, Math.PI]) {
    onSide(b, a, () => {
      const z = hz + DECAL;
      for (const cx of [hx * 0.36, hx * 0.7]) {
        panel(b, cx - 0.019, 0.15, cx + 0.019, 0.26, z, ink);
        b.tri([cx - 0.058, 0.26, z], [cx + 0.058, 0.26, z], [cx, 0.345, z], ink);
      }
      panel(b, hx * 0.18, 0.095, hx * 0.88, 0.12, z, ink);
    });
  }

  // Address label on the lid.
  const ly = H + DECAL;
  b.quad([-hx * 0.8, ly, 0.13], [-hx * 0.8, ly, hz * 0.84], [-hx * 0.18, ly, hz * 0.84], [-hx * 0.18, ly, 0.13], PALETTE.paintWhite);
  for (const lz of [0.19, 0.245]) {
    b.quad([-hx * 0.72, ly + DECAL, lz], [-hx * 0.72, ly + DECAL, lz + 0.022], [-hx * 0.3, ly + DECAL, lz + 0.022], [-hx * 0.3, ly + DECAL, lz], ink);
  }
  return b.build();
}

// ---------------------------------------------------------------- water barrel
function buildBarrel() {
  const d = BARREL;
  const b = new MeshBuilder();
  const H = d.height, R = d.radius;
  const blue = PALETTE.water;
  const white = PALETTE.barrierWhite;
  const y = d.hoop.map((k) => k * H);
  // The first and last hoop edges sit on the straight line from the rim to the belly, so
  // the silhouette stays a clean drum and only the paint changes there.
  const rc = lerp(d.rEnd, R, y[0] / y[1]);
  lathe(b,
    [[0, 0], [d.rEnd, 0], [rc, y[0]], [R, y[1]], [R, y[2]], [rc, y[3]], [d.rEnd, H], [0, H]],
    [scaleColor(blue, 0.7), blue, white, blue, white, blue, scaleColor(blue, 1.12)], d.seg);
  // Filler cap, off-centre on the lid.
  b.cylinder(R * 0.42, H + 0.02, 0, 0.075, 0.04, 6, PALETTE.hazardBlack,
    { capBottom: false, colorTop: scaleColor(PALETTE.hazardBlack, 1.8) });
  return b.build();
}

// ---------------------------------------------------------------- tyre
function buildTire() {
  const d = TIRE;
  const b = new MeshBuilder();
  const H = d.height, R = d.radius;
  const rubber = PALETTE.tyre;
  // Painted sidewalls: a bare black ring is hard to pick out on dark asphalt.
  const wall = PALETTE.paintWhite;
  const shoulder = scaleColor(rubber, 1.9);
  const tread = scaleColor(rubber, 1.15);
  const hole = scaleColor(rubber, 0.75);
  const lip = d.bevel * 1.15;
  lathe(b,
    [[d.rIn, lip], [d.rCrest, 0], [R, d.bevel], [R, H - d.bevel], [d.rCrest, H], [d.rIn, H - lip], [d.rIn, lip]],
    [wall, shoulder, tread, shoulder, wall, hole], d.seg);
  return b.build();
}

// ---------------------------------------------------------------- warning sign
function buildSign() {
  const d = SIGN;
  const b = new MeshBuilder();
  const rubber = PALETTE.hazardBlack;
  const yellow = PALETTE.hazardYellow;
  const black = PALETTE.hazardBlack;
  const panelY = d.height - d.half;
  const a = d.half / Math.SQRT2;      // half-side of the panel before it is turned 45 degrees
  const a2 = a - 0.036;               // half-side of the yellow face inside the black rim
  const t = d.thick;

  b.taperedBox(0, d.footH / 2, 0, d.footX * 2, d.footH, d.footZ * 2, d.footX * 1.7, d.footZ * 1.5, rubber,
    { colors: { py: scaleColor(rubber, 1.8) } });
  // The post is thinner than the panel so it never shows through the faces.
  b.box(0, (d.footH + panelY) / 2, 0, 0.056, panelY - d.footH, 0.032, PALETTE.steel, { skip: ['py', 'ny'] });

  // Diamond panel: black rim, yellow face on both sides.
  b.push().translate(0, panelY, 0).rotateZ(Math.PI / 4);
  b.box(0, 0, 0, a * 2, a * 2, t * 2, black, { skip: ['pz', 'nz'] });
  for (const flip of [0, Math.PI]) {
    onSide(b, flip, () => {
      panel(b, -a2, -a2, a2, a2, t, yellow);
      b.quad([-a, -a, t], [a, -a, t], [a2, -a2, t], [-a2, -a2, t], black);
      b.quad([a, -a, t], [a, a, t], [a2, a2, t], [a2, -a2, t], black);
      b.quad([a, a, t], [-a, a, t], [-a2, a2, t], [a2, a2, t], black);
      b.quad([-a, a, t], [-a, -a, t], [-a2, -a2, t], [-a2, a2, t], black);
    });
  }
  b.pop();

  // Exclamation mark, upright on both faces.
  for (const flip of [0, Math.PI]) {
    onSide(b, flip, () => {
      const z = t + DECAL;
      b.quad([-0.03, panelY - 0.03, z], [0.03, panelY - 0.03, z], [0.05, panelY + 0.19, z], [-0.05, panelY + 0.19, z], black);
      panel(b, -0.038, panelY - 0.15, 0.038, panelY - 0.075, z, black);
    });
  }
  return b.build();
}

// ---------------------------------------------------------------- crowd fence
function buildFence() {
  const d = FENCE;
  const b = new MeshBuilder();
  const wood = PALETTE.wood;
  const railCol = scaleColor(wood, 0.8);
  const footCol = scaleColor(wood, 0.66);
  const shades = [1.0, 0.93, 1.06, 0.96, 1.02];

  // Pickets are extruded front to back: turned a quarter, extrudeX's (z, y) profile becomes (x, y).
  b.push().rotateY(Math.PI / 2);
  d.picketX.forEach((cx, i) => {
    const outer = i === 0 || i === d.picketX.length - 1;
    const y0 = outer ? d.footH : d.innerY;
    const w = d.picketW / 2;
    b.extrudeX([[cx - w, y0], [cx + w, y0], [cx + w, d.shoulder], [cx, d.height], [cx - w, d.shoulder]],
      -d.picketT, 0, scaleColor(wood, shades[i % shades.length]));
  });
  b.pop();

  for (const ry of d.railY) b.box(0, ry + d.railH / 2, -d.railT / 2, d.half * 2, d.railH, d.railT, railCol);
  for (const sx of [-1, 1]) {
    b.box(sx * d.picketX[d.picketX.length - 1], d.footH / 2, 0, d.footW, d.footH, d.footZ * 2, footCol);
  }
  return b.build();
}

// ---------------------------------------------------------------- power-up crate
/** One square face of a corner block: black tip, yellow diagonal band, black far corner. */
function stripedFace(b, O, u, v, c, dark, stripe) {
  const P = (s, t) => [O[0] + u[0] * s + v[0] * t, O[1] + u[1] * s + v[1] * t, O[2] + u[2] * s + v[2] * t];
  const a = c * 0.6, e = c * 0.4;
  b.tri(P(0, 0), P(a, 0), P(0, a), dark);
  b.quad(P(a, 0), P(c, 0), P(c, e), P(e, c), stripe);
  b.quad(P(a, 0), P(e, c), P(0, c), P(0, a), stripe);
  b.tri(P(c, e), P(c, c), P(e, c), dark);
}

function buildCrate() {
  const S = CRATE.size, h = S / 2, c = CRATE.corner, hc = h - CRATE.inset;
  const b = new MeshBuilder();
  const body = PALETTE.crate;
  const dark = PALETTE.hazardBlack;
  const stripe = PALETTE.hazardYellow;
  const glow = '#ffffff';            // exactly white: the game tints these panels
  const y0 = h - hc, y1 = c, y2 = S - c, y3 = h + hc;
  const g = h - c;                   // half-size of the gap between two corner blocks

  // Body: four sides, each a broad glowing belt between two strips of crate yellow,
  // with a power bolt (two overlapping triangles) on the belt.
  for (let i = 0; i < 4; i++) {
    onSide(b, (i * Math.PI) / 2, () => {
      panel(b, -hc, y0, hc, y1, hc, body);
      panel(b, -hc, y1, hc, y2, hc, glow);
      panel(b, -hc, y2, hc, y3, hc, body);
      const z = hc + DECAL;
      b.tri([0.075, h + 0.215, z], [-0.125, h - 0.04, z], [0.02, h - 0.04, z], dark);
      b.tri([-0.075, h - 0.215, z], [0.125, h + 0.04, z], [-0.02, h + 0.04, z], dark);
    });
  }
  // Lid: a glowing square framed in yellow. Plain underside.
  const lid = scaleColor(body, 1.06);
  b.quad([-g, y3, -g], [-g, y3, g], [g, y3, g], [g, y3, -g], glow);
  b.quad([-hc, y3, g], [-hc, y3, hc], [hc, y3, hc], [hc, y3, g], lid);
  b.quad([-hc, y3, -hc], [-hc, y3, -g], [hc, y3, -g], [hc, y3, -hc], lid);
  b.quad([-hc, y3, -g], [-hc, y3, g], [-g, y3, g], [-g, y3, -g], lid);
  b.quad([g, y3, -g], [g, y3, g], [hc, y3, g], [hc, y3, -g], lid);
  b.quad([-hc, y0, hc], [-hc, y0, -hc], [hc, y0, -hc], [hc, y0, hc], scaleColor(body, 0.7));

  // Eight chunky corner blocks, modelled once and mirrored into place.
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.push().translate(0, h, 0).scale(sx, sy, sz);
        const m = h - c / 2;
        b.box(m, m, m, c, c, c, dark, { skip: ['px', 'py', 'pz'] });
        stripedFace(b, [h, h, h], [0, -1, 0], [0, 0, -1], c, dark, stripe);
        stripedFace(b, [h, h, h], [0, 0, -1], [-1, 0, 0], c, dark, stripe);
        stripedFace(b, [h, h, h], [-1, 0, 0], [0, -1, 0], c, dark, stripe);
        b.pop();
      }
    }
  }
  return b.build();
}

// ---------------------------------------------------------------- exports

/**
 * Build every prop mesh.
 * @returns {{ cone, box, barrel, tire, sign, fence, crate }} MeshData each, origin at the centre of the base.
 *   crate: its pure white (#ffffff) belt and lid panel are meant to be tinted by the renderer.
 */
export function buildPropMeshes() {
  return {
    cone: buildCone(),
    box: buildBox(),
    barrel: buildBarrel(),
    tire: buildTire(),
    sign: buildSign(),
    fence: buildFence(),
    crate: buildCrate(),
  };
}

/** All seven meshes side by side along X in one MeshData, for tools/preview-mesh.mjs. */
export function previewProps() {
  const meshes = buildPropMeshes();
  const gap = 0.45;
  let total = -gap;
  const spans = PROP_MESH_KEYS.map((k) => {
    const bounds = computeBounds(meshes[k]);
    total += bounds.max[0] - bounds.min[0] + gap;
    return bounds;
  });
  const b = new MeshBuilder();
  const mat = m4.create();
  let x = -total / 2;
  PROP_MESH_KEYS.forEach((k, i) => {
    b.merge(meshes[k], m4.translation(mat, x - spans[i].min[0], 0, 0));
    x += spans[i].max[0] - spans[i].min[0] + gap;
  });
  return b.build();
}

// ---------------------------------------------------------------- collision hulls
const rect = (hx, y, hz) => [[-hx, y, -hz], [hx, y, -hz], [hx, y, hz], [-hx, y, hz]];
const ring = (r, y, seg) => {
  const out = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * TAU;
    out.push([r * Math.cos(a), y, r * Math.sin(a)]);
  }
  return out;
};

function fenceHull() {
  const d = FENCE;
  const legX = d.picketX[d.picketX.length - 1];
  const pts = [];
  for (const sx of [-1, 1]) {
    const fx = sx * (legX + d.footW / 2);
    for (const sz of [-1, 1]) pts.push([fx, 0, sz * d.footZ], [fx, d.footH, sz * d.footZ]);
    const top = d.railY[d.railY.length - 1] + d.railH;
    pts.push([sx * d.half, d.railY[0], -d.railT], [sx * d.half, d.railY[0], 0], [sx * d.half, top, -d.railT], [sx * d.half, top, 0]);
    const px = sx * (legX + d.picketW / 2);
    pts.push([sx * legX, d.height, 0], [sx * legX, d.height, d.picketT], [px, d.shoulder, 0], [px, d.shoulder, d.picketT]);
  }
  return pts;
}

/**
 * Convex hull of each prop in model space, and the height of its centre of mass above
 * the base. props.js bounces these point sets on the terrain and derives the stable
 * resting faces from them.
 * { [type]: { com: number, points: [[x, y, z], ...] } }
 */
export const PROP_HULLS = {
  cone: {
    com: CONE.height * 0.28,
    points: [...rect(CONE.half, 0, CONE.half), ...rect(CONE.r1, CONE.height, CONE.r1)],
  },
  box: {
    com: BOX.height / 2,
    points: [...rect(BOX.hx, 0, BOX.hz), ...rect(BOX.hx, BOX.height, BOX.hz)],
  },
  barrel: {
    com: BARREL.height * 0.48,
    points: [
      ...ring(BARREL.rEnd, 0, BARREL.seg),
      ...ring(BARREL.radius, BARREL.hoop[1] * BARREL.height, BARREL.seg),
      ...ring(BARREL.radius, BARREL.hoop[2] * BARREL.height, BARREL.seg),
      ...ring(BARREL.rEnd, BARREL.height, BARREL.seg),
    ],
  },
  tire: {
    com: TIRE.height / 2,
    points: [
      ...ring(TIRE.rCrest, 0, TIRE.seg),
      ...ring(TIRE.radius, TIRE.bevel, TIRE.seg),
      ...ring(TIRE.radius, TIRE.height - TIRE.bevel, TIRE.seg),
      ...ring(TIRE.rCrest, TIRE.height, TIRE.seg),
    ],
  },
  sign: {
    com: SIGN.height * 0.3,
    points: [
      ...rect(SIGN.footX, 0, SIGN.footZ),
      [-SIGN.half, SIGN.height - SIGN.half, -SIGN.thick], [-SIGN.half, SIGN.height - SIGN.half, SIGN.thick],
      [SIGN.half, SIGN.height - SIGN.half, -SIGN.thick], [SIGN.half, SIGN.height - SIGN.half, SIGN.thick],
      [0, SIGN.height, -SIGN.thick], [0, SIGN.height, SIGN.thick],
    ],
  },
  fence: {
    com: FENCE.height * 0.45,
    points: fenceHull(),
  },
};
