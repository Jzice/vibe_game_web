// Scenery art for Bashwell Proving Ground: the ground mesh and its detail texture, the flat
// decals (paved surfaces, then paint), every static object, and the checkpoint arch.
//
// Everything is generated from the world object made by src/game/world.js:
//   - paved decals come from world.layout.shapes, in the same order the surface grid was
//     rasterised, so what you see is what surfaceAt() reports;
//   - every solid comes from world.layout.structures, drawn inside its collider's footprint
//     and up to its collider's height;
//   - anything without a collider is either thin (flag poles, rails), overhead (canopies,
//     roof letters) or beyond the perimeter fence (trees, silos, barns, turbines, balloons).
//
// Pure geometry: no DOM, no WebGL. Deterministic for a given world.

import { MeshBuilder, toRgb, mixColor, scaleColor, triangulate } from '../engine/geom.js';
import { PALETTE, WORLD } from '../game/config.js';
import { makeRng, hash2, fbm2, valueNoise2, smoothstep, clamp01, TAU } from '../engine/math.js';

const HALF = WORLD.half;
const DEG = Math.PI / 180;
const P = PALETTE;

const COL = {
  white: P.paintWhite,
  yellow: P.paintYellow,
  black: P.hazardBlack,
  gravel: '#d9cba4',
  concreteLight: mixColor(P.concrete, '#ffffff', 0.3),
  dark: '#23262b',
  shutter: '#c9ced3',
  shutterRib: '#a3aab1',
  kerbRed: '#e2392d',
  kerbWhite: '#f6f6f0',
  seatOrange: '#ff8a2a',
  trunk: '#7a5a3a',
  leafA: '#3f8a3c',
  leafB: '#4f9a42',
  leafC: '#2f7436',
  pine: '#2b6b3f',
  pineDark: '#235a36',
  haze: '#b9d8e8',
  lamp: '#fff6c8',
};
const CONTAINER_COLORS = [P.brand, P.safetyOrange, P.barrierRed, '#2f6fd6', '#f2c21b', '#e9e7df', '#35a45a', '#77808a'];
const FLAG_COLORS = [P.brand, P.paintYellow, P.safetyOrange, P.barrierWhite, '#2f6fd6'];
const TONES = {
  asphalt: P.asphalt,
  asphaltLight: P.asphaltLight,
  concrete: P.concrete,
  concreteDark: P.concreteDark,
  concreteLight: COL.concreteLight,
  gravel: COL.gravel,
  dirt: P.dirt,
};

const PX = [1, 0, 0], NX = [-1, 0, 0], PY = [0, 1, 0], NY = [0, -1, 0], PZ = [0, 0, 1], NZ = [0, 0, -1];

// ---------------------------------------------------------------- low-level helpers
/** Quad a-b-c-d that must face along `n`: the winding is fixed up here, so callers never have to think about it. */
function q(mb, a, b, c, d, n, col, opts) {
  const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2];
  const vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
  const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
  if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) return mb.quad(a, b, c, d, col, opts);
  const cs = opts && opts.colors;
  return mb.quad(a, d, c, b, col, cs ? { colors: [cs[0], cs[3], cs[2], cs[1]] } : opts);
}
/** Triangle that must face along `n`. */
function tri(mb, a, b, c, n, col) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
  if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) mb.tri(a, b, c, col); else mb.tri(a, c, b, col);
}
/** Rectangle on a plane of constant z, facing +z (front) or -z. Optional vertical gradient [bottom, top]. */
function panelZ(mb, x0, x1, y0, y1, z, front, col, grad) {
  q(mb, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], front ? PZ : NZ, col, grad ? { colors: [grad[0], grad[0], grad[1], grad[1]] } : null);
}
/** Rectangle on a plane of constant x, facing +x (front) or -x. */
function panelX(mb, z0, z1, y0, y1, x, front, col, grad) {
  q(mb, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], front ? PX : NX, col, grad ? { colors: [grad[0], grad[0], grad[1], grad[1]] } : null);
}
/** Square-section beam between two points. `faces` limits it to the listed faces of the box (default all four sides). */
function beam(mb, a, b, t, col) {
  let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
  // side = ref x d, up = d x side (right-handed: side, up, d)
  let rx = 0, ry = 1, rz = 0;
  if (Math.abs(dy) > 0.9) { rx = 1; ry = 0; }
  let sx = ry * dz - rz * dy, sy = rz * dx - rx * dz, sz = rx * dy - ry * dx;
  const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
  const ux = dy * sz - dz * sy, uy = dz * sx - dx * sz, uz = dx * sy - dy * sx;
  const h = t / 2;
  const c = (p, i, j) => [p[0] + sx * h * i + ux * h * j, p[1] + sy * h * i + uy * h * j, p[2] + sz * h * i + uz * h * j];
  mb.hexa([c(a, -1, -1), c(a, 1, -1), c(b, 1, -1), c(b, -1, -1), c(a, -1, 1), c(a, 1, 1), c(b, 1, 1), c(b, -1, 1)], col, { skip: ['pz', 'nz'] });
}

// --- flat (ground) geometry: map points are [x, z]
function area2(pts) {
  let a = 0;
  for (let i = 0, n = pts.length; i < n; i++) { const p = pts[i], r = pts[(i + 1) % n]; a += p[0] * r[1] - r[0] * p[1]; }
  return a;
}
/** Upward-facing quad through four map points given in either winding. */
function flatQuad(mb, a, b, c, d, y, col) {
  const s = (a[0] * b[1] - b[0] * a[1]) + (b[0] * c[1] - c[0] * b[1]) + (c[0] * d[1] - d[0] * c[1]) + (d[0] * a[1] - a[0] * d[1]);
  // seen from above (y up, x right, z down) a counter-clockwise quad has NEGATIVE shoelace area in (x, z)
  if (s <= 0) mb.quad([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]], col);
  else mb.quad([a[0], y, a[1]], [d[0], y, d[1]], [c[0], y, c[1]], [b[0], y, b[1]], col);
}
function flatTri(mb, a, b, c, y, col) {
  const s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (s <= 0) mb.tri([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], col);
  else mb.tri([a[0], y, a[1]], [c[0], y, c[1]], [b[0], y, b[1]], col);
}
/** Fan of a convex map polygon. */
function flatFan(mb, pts, y, col) {
  for (let i = 1; i + 1 < pts.length; i++) flatTri(mb, pts[0], pts[i], pts[i + 1], y, col);
}
/** Axis-aligned flat rectangle. */
function flatRect(mb, x0, z0, x1, z1, y, col) {
  flatQuad(mb, [x0, z0], [x1, z0], [x1, z1], [x0, z1], y, col);
}
/** Flat rectangle of length `len` and width `wid`, centred on (x, z), its length along heading `yaw`. */
function flatBar(mb, x, z, yaw, len, wid, y, col) {
  const fx = Math.sin(yaw) * len / 2, fz = Math.cos(yaw) * len / 2, lx = Math.cos(yaw) * wid / 2, lz = -Math.sin(yaw) * wid / 2;
  flatQuad(mb, [x - fx - lx, z - fz - lz], [x + fx - lx, z + fz - lz], [x + fx + lx, z + fz + lz], [x - fx + lx, z - fz + lz], y, col);
}
/** Flat line of width `wid` from a to b. */
function flatLine(mb, a, b, wid, y, col) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
  const nx = (-dz / l) * wid / 2, nz = (dx / l) * wid / 2;
  flatQuad(mb, [a[0] - nx, a[1] - nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz], y, col);
}
/** Flat ring (annulus) of the given radii; optional `skip(x, z)` leaves out segments. */
function flatRing(mb, cx, cz, r0, r1, segs, y, col, skip) {
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * TAU, b = ((i + 1) / segs) * TAU;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    if (skip && skip(cx + ca * r1, cz + sa * r1)) continue;
    flatQuad(mb, [cx + ca * r0, cz + sa * r0], [cx + ca * r1, cz + sa * r1], [cx + cb * r1, cz + sb * r1], [cx + cb * r0, cz + sb * r0], y, col);
  }
}
function isConvex(pts) {
  let sign = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], c = pts[(i + 2) % n];
    const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(cr) < 1e-9) continue;
    if (sign === 0) sign = cr > 0 ? 1 : -1; else if ((cr > 0 ? 1 : -1) !== sign) return false;
  }
  return true;
}
/** Sutherland-Hodgman: clip a convex map polygon to an axis-aligned rectangle. */
function clipRect(pts, x0, z0, x1, z1) {
  let cur = pts;
  for (let e = 0; e < 4 && cur.length; e++) {
    const axis = e < 2 ? 0 : 1, lim = e === 0 ? x0 : e === 1 ? x1 : e === 2 ? z0 : z1, keepAbove = e % 2 === 0;
    const out = [];
    for (let i = 0, n = cur.length; i < n; i++) {
      const a = cur[i], b = cur[(i + 1) % n];
      const ia = keepAbove ? a[axis] >= lim : a[axis] <= lim, ib = keepAbove ? b[axis] >= lim : b[axis] <= lim;
      if (ia) out.push(a);
      if (ia !== ib) {
        const t = (lim - a[axis]) / (b[axis] - a[axis]);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    cur = out;
  }
  return cur;
}
/**
 * Fill a map polygon with square slabs of slightly varying tone, and draw the joints between
 * them. Without the joints the tone steps have nothing to explain them and look like a lighting
 * fault; with them the pad reads as cast concrete.
 */
function slabFill(mb, pts, y, base, cell, salt, spread) {
  const joint = scaleColor(base, 0.86), jw = 0.07, jy = y + 0.001;
  let parts;
  if (isConvex(pts)) {
    parts = [pts];
  } else {
    const idx = triangulate(pts);
    parts = [];
    for (let i = 0; i < idx.length; i += 3) parts.push([pts[idx[i]], pts[idx[i + 1]], pts[idx[i + 2]]]);
  }
  for (const part of parts) {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of part) { if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0]; if (p[1] < minZ) minZ = p[1]; if (p[1] > maxZ) maxZ = p[1]; }
    for (let cx = Math.floor(minX / cell); cx * cell < maxX; cx++) {
      for (let cz = Math.floor(minZ / cell); cz * cell < maxZ; cz++) {
        const piece = clipRect(part, cx * cell, cz * cell, (cx + 1) * cell, (cz + 1) * cell);
        if (piece.length < 3 || Math.abs(area2(piece)) < 0.02) continue;
        const k = 1 - spread / 2 + spread * hash2(cx * 7 + salt, cz * 13 - salt);
        flatFan(mb, piece, y, scaleColor(base, k));
      }
    }
    // joints: one thin strip along every slab line that crosses this part
    for (let cx = Math.floor(minX / cell) + 1; cx * cell < maxX; cx++) {
      const piece = clipRect(part, cx * cell - jw, minZ, cx * cell + jw, maxZ);
      if (piece.length >= 3 && Math.abs(area2(piece)) > 0.02) flatFan(mb, piece, jy, joint);
    }
    for (let cz = Math.floor(minZ / cell) + 1; cz * cell < maxZ; cz++) {
      const piece = clipRect(part, minX, cz * cell - jw, maxX, cz * cell + jw);
      if (piece.length >= 3 && Math.abs(area2(piece)) > 0.02) flatFan(mb, piece, jy, joint);
    }
  }
}

// --- a tiny 5 x 7 block font, enough for bay numbers and a few painted words
const FONT = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
};
const RUNS = {};
/** Horizontal runs of lit pixels of a glyph: [col0, col1 (exclusive), rowFromBottom]. */
function glyphRuns(ch) {
  if (RUNS[ch]) return RUNS[ch];
  const rows = FONT[ch];
  const runs = [];
  if (rows) {
    for (let r = 0; r < 7; r++) {
      let c = 0;
      while (c < 5) {
        if (rows[r][c] === '1') { let e = c; while (e < 5 && rows[r][e] === '1') e++; runs.push([c, e, 6 - r]); c = e; } else c++;
      }
    }
  }
  return (RUNS[ch] = runs);
}
const textWidth = (str, px) => (str.length * 6 - 1) * px;
/**
 * Paint text flat on the ground. (ox, oz) is the bottom-left corner of the first glyph; `right` and `up`
 * are unit map directions (reading direction and the direction the glyph tops point); px / py = pixel size.
 */
function paintText(mb, str, ox, oz, right, up, px, py, y, col) {
  for (let i = 0; i < str.length; i++) {
    for (const [c0, c1, row] of glyphRuns(str[i])) {
      const u0 = (i * 6 + c0) * px, u1 = (i * 6 + c1) * px, v0 = row * py, v1 = (row + 1) * py;
      const pt = (u, v) => [ox + right[0] * u + up[0] * v, oz + right[1] * u + up[1] * v];
      flatQuad(mb, pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1), y, col);
    }
  }
}
/** Paint text centred on (cx, cz) so that a driver heading `yaw` reads it the right way up. */
function paintTextFor(mb, str, cx, cz, yaw, px, py, y, col) {
  const right = [-Math.cos(yaw), Math.sin(yaw)], up = [Math.sin(yaw), Math.cos(yaw)];
  const w = textWidth(str, px), h = 7 * py;
  paintText(mb, str, cx - right[0] * w / 2 - up[0] * h / 2, cz - right[1] * w / 2 - up[1] * h / 2, right, up, px, py, y, col);
}
/** Text on a wall that faces +z (local): thin panels just proud of plane z. x0 = left edge, y0 = baseline. */
function wallText(mb, str, x0, y0, z, px, col) {
  for (let i = 0; i < str.length; i++) {
    for (const [c0, c1, row] of glyphRuns(str[i])) {
      panelZ(mb, x0 + (i * 6 + c0) * px, x0 + (i * 6 + c1) * px, y0 + row * px, y0 + (row + 1) * px, z, true, col);
    }
  }
}

// ---------------------------------------------------------------- chunk manager
const CHUNK = 56;
function makeChunker() {
  const map = new Map();
  return {
    /** Builder of the spatial cell that contains (x, z). */
    at(x, z) {
      const k = Math.floor(x / CHUNK) * 4096 + Math.floor(z / CHUNK);
      let mb = map.get(k);
      if (!mb) { mb = new MeshBuilder(); map.set(k, mb); }
      return mb;
    },
    build() {
      return Array.from(map.keys()).sort((a, b) => a - b).map((k) => map.get(k)).filter((mb) => mb.triangleCount > 0).map((mb) => mb.build());
    },
  };
}
/** Run `fn` with the builder's frame at (x, y, z), heading yaw; returns the first vertex index it added. */
function place(mb, x, y, z, yaw, fn) {
  const v0 = mb.vertexCount;
  mb.push();
  mb.translate(x, y, z);
  if (yaw) mb.rotateY(yaw);
  fn(mb);
  mb.pop();
  return v0;
}
/** World map position of a point given in a structure's local frame. */
function toMap(s, lx, lz) {
  const c = Math.cos(s.yaw), si = Math.sin(s.yaw);
  return [s.x + lx * c + lz * si, s.z - lx * si + lz * c];
}

// ---------------------------------------------------------------- ground
function groundColor(world, x, z, h) {
  const out = Math.max(Math.abs(x), Math.abs(z)) - HALF;
  const n1 = fbm2(x / 46 + 31.7, z / 46 - 12.3, 3);
  const n2 = valueNoise2(x / 7.3 + 5.1, z / 7.3 + 9.7);
  let c = mixColor(P.grass, P.grassDark, smoothstep(0.4, 0.66, n1));
  c = mixColor(c, P.grassLight, clamp01(0.5 * smoothstep(0.5, 0.95, n2) + 0.3 * clamp01(h / 3.3)));
  // worn, unpaved ground (the mound)
  for (const d of world.layout.softDirt) {
    const r = Math.hypot((x - d.x) / d.rx, (z - d.z) / d.rz);
    if (r < 1.12) {
      const cover = 1 - smoothstep(0.84, 1.1, r);
      const dirt = mixColor(scaleColor(P.dirt, 0.86), scaleColor(P.dirt, 1.12), n2);
      c = mixColor(c, dirt, cover);
    }
  }
  if (out > 0) {
    // farmland beyond the fence: big soft fields, then haze
    const a = 0.5, ca = Math.cos(a), sa = Math.sin(a);
    const u = (x * ca + z * sa) / 74, v = (-x * sa + z * ca) / 58;
    const pick = hash2(Math.floor(u) + 40, Math.floor(v) - 17);
    const field = pick < 0.22 ? '#d6c66c' : pick < 0.4 ? '#9ac45c' : pick < 0.55 ? '#4f8c3c' : pick < 0.66 ? '#b08f5e' : pick < 0.82 ? P.grass : P.grassDark;
    c = mixColor(c, field, 0.85 * smoothstep(10, 70, out));
    c = mixColor(c, COL.haze, 0.34 * smoothstep(50, 170, out));
  }
  return c;
}

function buildGround(world) {
  const lines = [];
  for (let v = -HALF - 2; v <= HALF + 2; v += 4) lines.push(v);
  const outer = [224, 240, 260, 284, 312, 344, 380];
  for (const o of outer) { lines.push(o); lines.unshift(-o); }
  const n = lines.length;
  const positions = new Float32Array(n * n * 3), normals = new Float32Array(n * n * 3), colors = new Float32Array(n * n * 3), uvs = new Float32Array(n * n * 2);
  const hAt = world.baseHeightAt || world.heightAt;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = lines[i], z = lines[j], k = j * n + i;
      const h = hAt(x, z);
      positions[k * 3] = x; positions[k * 3 + 1] = h; positions[k * 3 + 2] = z;
      // smooth normal from the height field (wider sampling out in the coarse cells)
      const e = Math.max(Math.abs(x), Math.abs(z)) > HALF ? 8 : 2;
      const gx = (hAt(x + e, z) - hAt(x - e, z)) / (2 * e), gz = (hAt(x, z + e) - hAt(x, z - e)) / (2 * e);
      const l = 1 / Math.hypot(gx, 1, gz);
      normals[k * 3] = -gx * l; normals[k * 3 + 1] = l; normals[k * 3 + 2] = -gz * l;
      const c = groundColor(world, x, z, h);
      colors[k * 3] = c[0]; colors[k * 3 + 1] = c[1]; colors[k * 3 + 2] = c[2];
      uvs[k * 2] = x / 8; uvs[k * 2 + 1] = z / 8;
    }
  }
  const indices = new Uint16Array((n - 1) * (n - 1) * 6);
  let o = 0;
  for (let j = 0; j < n - 1; j++) {
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i, b = a + n, c = b + 1, d = a + 1;
      indices[o++] = a; indices[o++] = b; indices[o++] = c;
      indices[o++] = a; indices[o++] = c; indices[o++] = d;
    }
  }
  return { positions, normals, colors, uvs, indices };
}

/** Tiling speckle that multiplies the ground colour: mostly near white, never darker than about 205. */
function buildGroundDetail(size = 256) {
  const data = new Uint8Array(size * size * 4);
  const wrapNoise = (x, y, period) => {
    const fx = (x * period) / size, fy = (y * period) / size;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = fx - ix, ty = fy - iy;
    const ux = tx * tx * (3 - 2 * tx), uy = ty * ty * (3 - 2 * ty);
    const h = (a, b) => hash2((a % period) + period * 131, (b % period) + period * 977);
    const a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), d = h(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 231 + 20 * (wrapNoise(x, y, 8) - 0.5) + 18 * (wrapNoise(x, y, 32) - 0.5) + 12 * (wrapNoise(x, y, 64) - 0.5) + 14 * (hash2(x + 7, y + 13) - 0.5);
      v = v < 205 ? 205 : v > 255 ? 255 : Math.round(v);
      const k = (y * size + x) * 4;
      data[k] = v; data[k + 1] = v; data[k + 2] = v; data[k + 3] = 255;
    }
  }
  return { width: size, height: size, data };
}

// ---------------------------------------------------------------- decals
function buildDecals(world) {
  const lay = world.layout, route = world.route, L = route.length, ST = lay.stations, pad = lay.pad;
  const paved = new MeshBuilder(), paint = new MeshBuilder();
  const A = {}, B = {}, F = {};
  /** Loop frame at distance s: point, usable half-width, unit tangent and unit left. */
  const frame = (s, o) => {
    route.pointAt(s - 0.8, A); route.pointAt(s + 0.8, B);
    let tx = B.x - A.x, tz = B.z - A.z;
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    route.pointAt(s, A);
    o.x = A.x; o.z = A.z; o.w = A.w; o.tx = tx; o.tz = tz; o.lx = tz; o.lz = -tx; o.yaw = Math.atan2(tx, tz);
    return o;
  };
  const pt = (s, lat) => { frame(s, F); return [F.x + F.lx * lat, F.z + F.lz * lat]; };
  /** Point at distance s, `off` metres outside (+) or inside (-) the usable edge on `side` (+1 left, -1 right). */
  const edgePt = (s, side, off) => { frame(s, F); const lat = side * (F.w + off); return [F.x + F.lx * lat, F.z + F.lz * lat]; };
  const band = (mb, s0, s1, lat0, lat1, y, col, step = 2) => {
    const n = Math.max(1, Math.ceil((s1 - s0) / step));
    for (let i = 0; i < n; i++) {
      const a = s0 + ((s1 - s0) * i) / n, b = s0 + ((s1 - s0) * (i + 1)) / n;
      flatQuad(mb, pt(a, lat0), pt(a, lat1), pt(b, lat1), pt(b, lat0), y, col);
    }
  };
  const onPad = (x, z) => Math.hypot(x - pad.x, z - pad.z) < pad.r - 0.4;

  // ---- paved surfaces, in the order world.js rasterised them
  let y = 0.02;
  for (const sh of lay.shapes) {
    y += 0.002;
    const base = TONES[sh.tone] || TONES[sh.surface] || P.concrete;
    if (sh.kind === 'poly') {
      if (sh.surface === 'concrete') slabFill(paved, sh.points, y, base, sh.disc ? 9 : 8, sh.points.length * 3, 0.06);
      else { const idx = triangulate(sh.points); for (let i = 0; i < idx.length; i += 3) flatTri(paved, sh.points[idx[i]], sh.points[idx[i + 1]], sh.points[idx[i + 2]], y, base); }
      continue;
    }
    const n = sh.left.length, last = sh.closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const k = (i + 1) % n;
      // long, soft patches of lighter and darker tone: resurfaced stretches, gravel raked unevenly
      let tone = 1;
      if (sh.id === 'loop') {
        if (onPad((sh.left[i][0] + sh.right[i][0]) / 2, (sh.left[i][1] + sh.right[i][1]) / 2) && onPad((sh.left[k][0] + sh.right[k][0]) / 2, (sh.left[k][1] + sh.right[k][1]) / 2)) continue;
        tone = 0.95 + 0.11 * valueNoise2(i / 9, 3.7);
      } else if (sh.surface === 'dirt') tone = 0.94 + 0.12 * hash2(i, n);
      else tone = 0.97 + 0.06 * valueNoise2(i / 5, n);
      flatQuad(paved, sh.left[i], sh.left[k], sh.right[k], sh.right[i], y, scaleColor(base, tone));
    }
    // dirt tracks get two darker wheel ruts
    if (sh.surface === 'dirt' && sh.center) {
      for (const off of [-1.15, 1.15]) {
        for (let i = 0; i + 1 < sh.center.length; i++) {
          const a = sh.center[i], b = sh.center[i + 1];
          const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
          const ox = (dz / l) * off, oz = (-dx / l) * off;
          flatLine(paved, [a[0] + ox, a[1] + oz], [b[0] + ox, b[1] + oz], 0.5, y + 0.001, scaleColor(P.dirt, 0.8));
        }
      }
    }
  }

  // ---- paint
  const W = COL.white, Y = COL.yellow;
  const Y1 = 0.06;

  // kerbs: inside of every corner, outside of the two slowest exits
  const kerbs = [
    [ST.sweeperIn + 8, ST.sweeperOut - 8, 1],
    [ST.wobble[0] - 13, ST.wobble[0] + 13, 1], [ST.wobble[1] - 13, ST.wobble[1] + 13, -1],
    [ST.wobble[2] - 13, ST.wobble[2] + 13, 1], [ST.wobble[3] - 13, ST.wobble[3] + 13, -1],
    [ST.hairpinIn - 4, ST.hairpinOut + 4, 1], [ST.hairpinOut - 4, ST.hairpinOut + 16, -1],
    [ST.yardGate - 17, ST.yardGate + 17, -1],
    [ST.chicaneA - 9, ST.chicaneA + 9, -1], [ST.chicaneB - 9, ST.chicaneB + 9, 1],
    [ST.longLeftIn + 6, ST.blastIn - 6, 1],
    [ST.blastOut + 2, ST.lastOut - 2, 1], [ST.lastOut - 8, ST.lastOut + 18, -1],
  ];
  const kerbAt = (s, side) => kerbs.some((k) => k[2] === side && s >= k[0] && s <= k[1]);
  const steps = Math.round(L / 2), ds = L / steps;
  for (let i = 0; i < steps; i++) {
    const s0 = i * ds, s1 = s0 + ds, sm = s0 + ds / 2;
    const m = pt(sm, 0);
    const padHere = onPad(m[0], m[1]);
    for (const side of [1, -1]) {
      if (padHere) {
        // the blast across the skidpad: long yellow dashes instead of an asphalt edge
        if (i % 4 < 2) flatQuad(paint, edgePt(s0, side, -0.4), edgePt(s0, side, -0.1), edgePt(s1, side, -0.1), edgePt(s1, side, -0.4), Y1, Y);
      } else if (kerbAt(sm, side)) {
        flatQuad(paint, edgePt(s0, side, -0.45), edgePt(s0, side, 0.55), edgePt(s1, side, 0.55), edgePt(s1, side, -0.45), Y1, i % 2 ? COL.kerbRed : COL.kerbWhite);
      } else {
        flatQuad(paint, edgePt(s0, side, -0.4), edgePt(s0, side, -0.16), edgePt(s1, side, -0.16), edgePt(s1, side, -0.4), Y1, W);
      }
    }
  }

  // centre dashes (white), big chevrons on the skidpad, nothing through the start, the zebra and the word SLOW
  const sZebra = route.nearest(lay.zebra.x, lay.start.z, -1, {}).s;
  const sSlow = ST.hairpinIn - 27;
  for (let s = 6; s < L - 4; s += 9) {
    const m = pt(s + 1.5, 0);
    if (Math.abs(s + 1.5 - sZebra) < 5 || Math.abs(s + 1.5 - sSlow) < 8) continue;
    if (onPad(m[0], m[1])) continue;
    band(paint, s, s + 3, -0.11, 0.11, Y1, W, 1.5);
  }
  for (let s = ST.blastIn + 36; s < ST.blastOut - 60; s += 16) {
    for (const side of [1, -1]) flatQuad(paint, pt(s, side * 3), pt(s + 1, side * 3), pt(s + 4, 0), pt(s + 3, 0), Y1, Y);
  }

  // start / finish: chequered band and six grid slots
  {
    const cols = 20, rows = 3, sq = 0.75;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lat = (c - cols / 2) * sq, s = -rows * sq / 2 + r * sq;
        flatQuad(paint, pt(s, lat), pt(s, lat + sq), pt(s + sq, lat + sq), pt(s + sq, lat), Y1, (r + c) % 2 ? COL.black : W);
      }
    }
    for (let i = 0; i < 6; i++) {
      const s = -7 - i * 7, lat = i % 2 ? -3.2 : 3.2;
      band(paint, s - 0.12, s + 0.12, lat - 1.5, lat + 1.5, Y1, W);
      band(paint, s - 2, s, lat - 1.5, lat - 1.28, Y1, W);
      band(paint, s - 2, s, lat + 1.28, lat + 1.5, Y1, W);
    }
  }

  // the zebra crossing
  for (let i = 0; i < 11; i++) {
    const z = lay.zebra.z0 + 0.5 + i * 1.6;
    if (z + 0.8 > lay.zebra.z1) break;
    flatRect(paint, lay.zebra.x - 2.2, z, lay.zebra.x + 2.2, z + 0.8, Y1, W);
  }

  // SLOW, painted tall before the Paperclip
  { frame(sSlow, F); paintTextFor(paint, 'SLOW', F.x, F.z, F.yaw, 0.4, 1.25, Y1, W); }

  // hatched run-off around the outside of the sweeper
  {
    const concrete = (p) => world.surfaceAt(p[0], p[1]) === 'concrete';
    for (let s = ST.sweeperIn + 10; s < ST.sweeperOut - 8; s += 5) {
      const a = edgePt(s, -1, 1.7), b = edgePt(s + 0.8, -1, 1.7), c = edgePt(s + 4.6, -1, 7.4), d = edgePt(s + 3.8, -1, 7.4);
      if (concrete(c) && concrete(d) && concrete(edgePt(s + 4.6, -1, 8.6))) flatQuad(paint, a, b, c, d, Y1, Y);
    }
    for (let s = ST.sweeperIn + 10; s < ST.sweeperOut - 8; s += 2.5) {
      const a = edgePt(s, -1, 7.7), b = edgePt(s, -1, 7.95), c = edgePt(s + 2.5, -1, 7.95), d = edgePt(s + 2.5, -1, 7.7);
      if (concrete(b) && concrete(c) && concrete(edgePt(s + 1.2, -1, 8.6))) flatQuad(paint, a, b, c, d, Y1, Y);
    }
  }

  // the skidpad: concentric circles, rim, compass ticks
  {
    const inLane = (x, z) => { const r = route.nearest(x, z, -1, {}); return r.dist < r.w + 0.8; };
    flatRing(paint, pad.x, pad.z, 9.85, 10.15, 48, Y1, W);
    flatRing(paint, pad.x, pad.z, 18.85, 19.15, 64, Y1, W, inLane);
    flatRing(paint, pad.x, pad.z, 27.8, 28.2, 80, Y1, Y, (x, z) => inLane(x, z) || Math.floor((Math.atan2(z - pad.z, x - pad.x) / TAU) * 40 + 40) % 2 === 0);
    flatRing(paint, pad.x, pad.z, pad.r - 1.6, pad.r - 1.3, 96, Y1, W, inLane);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU, c = Math.cos(a), s = Math.sin(a), r0 = pad.r - (i % 6 === 0 ? 6 : 3.4), r1 = pad.r - 1.6;
      if (inLane(pad.x + c * r1, pad.z + s * r1) || inLane(pad.x + c * r0, pad.z + s * r0)) continue;
      flatLine(paint, [pad.x + c * r0, pad.z + s * r0], [pad.x + c * r1, pad.z + s * r1], 0.3, Y1, W);
    }
    flatRing(paint, pad.x, pad.z, 0, 0.9, 12, Y1, Y);
  }

  // Pit Row: pit-lane line, a box in front of every garage, parking bays behind the buildings
  {
    const g = lay.structures.find((s) => s.type === 'garages');
    const z0 = g.z + g.hz, bw = (g.hx * 2) / g.bays;
    flatRect(paint, -86, lay.pitWallZ - 2.6, 60, lay.pitWallZ - 2.38, Y1, Y);
    flatRect(paint, g.x - g.hx, z0 + 7, g.x + g.hx, z0 + 7.18, Y1, W);
    for (let i = 0; i <= g.bays; i++) flatRect(paint, g.x - g.hx + i * bw - 0.09, z0 + 0.3, g.x - g.hx + i * bw + 0.09, z0 + 7, Y1, W);
    for (let i = 0; i < g.bays; i++) {
      paintText(paint, String(i + 1), g.x - g.hx + (i + 0.5) * bw - 0.75, z0 + 6.2, [1, 0], [0, -1], 0.3, 0.3, Y1, Y);
    }
    paintTextFor(paint, 'PIT', -70, lay.pitWallZ - 9, Math.PI / 2, 0.42, 1.0, Y1, W);
    for (let x = -80; x <= -8; x += 2.7) flatRect(paint, x - 0.07, 99.4, x + 0.07, 104.6, Y1, W);
    for (let x = 28; x <= 58; x += 2.7) flatRect(paint, x - 0.07, 98.8, x + 0.07, 102.4, Y1, W);
    flatRect(paint, -80, 104.6, -8, 104.78, Y1, W);
    // keep-clear hatch at the foot of the control tower
    for (let i = 0; i < 6; i++) flatQuad(paint, [3 + i * 1.8, 119.6], [3.5 + i * 1.8, 119.6], [5.5 + i * 1.8, 123.4], [5 + i * 1.8, 123.4], Y1, Y);
    flatRect(paint, 2.4, 119.4, 15.2, 119.6, Y1, Y);
    flatRect(paint, 2.4, 123.4, 15.2, 123.6, Y1, Y);
  }

  // canteen car park
  for (let z = 35.4; z <= 49; z += 2.7) flatRect(paint, 15, z - 0.07, 20.6, z + 0.07, Y1, W);
  flatRect(paint, 20.6, 35.3, 20.78, 48.9 + 0.2, Y1, W);

  // container yard: lane lines and big row numbers
  {
    for (let x = -44; x < 86; x += 10) flatRect(paint, x, -167.1, x + 5, -166.9, Y1, Y);
    const rows = lay.structures.filter((s) => s.type === 'containers' && s.z < -150);
    rows.forEach((s, i) => {
      const west = s.x - s.hz;   // containers lie along x: hz is the half-length
      paintText(paint, String(i + 1), west + 1.2, s.z + s.hx + 5.4, [1, 0], [0, -1], 0.5, 0.5, Y1, W);
      flatRect(paint, west - 0.6, s.z + s.hx + 0.5, s.x + s.hz + 0.6, s.z + s.hx + 0.7, Y1, Y);
    });
  }

  // jump ramps: chevrons on the approach, distance bars and numbers along the landing strip
  for (const r of world.ramps) {
    const fx = Math.sin(r.yaw), fz = Math.cos(r.yaw), lx = Math.cos(r.yaw), lz = -Math.sin(r.yaw);
    const at = (along, lat) => [r.x + fx * along + lx * lat, r.z + fz * along + lz * lat];
    for (const d of [5, 9, 13]) {
      const b = -r.length / 2 - d;
      for (const side of [1, -1]) flatQuad(paint, at(b, side * 3.2), at(b - 0.8, side * 3.2), at(b + 1.4, 0), at(b + 2.2, 0), Y1, Y);
    }
    const top = r.length / 2;
    for (const side of [1, -1]) {
      for (let d = 2; d < r.landing - 2; d += 6) flatQuad(paint, at(top + d, side * 4.6), at(top + d, side * 4.85), at(top + d + 3, side * 4.85), at(top + d + 3, side * 4.6), Y1, W);
    }
    for (let d = 10; d <= r.landing - 4; d += 10) {
      flatQuad(paint, at(top + d - 0.15, -4.6), at(top + d + 0.15, -4.6), at(top + d + 0.15, 4.6), at(top + d - 0.15, 4.6), Y1, W);
      const o = at(top + d + 0.7, 4.3);
      paintText(paint, String(d), o[0], o[1], [-lx, -lz], [fx, fz], 0.26, 0.26, Y1, Y);
    }
  }

  // Bumper Garden: lane edges, countdown bars, the bullseye in front of the wall
  {
    const wall = lay.structures.find((s) => s.type === 'crashWall');
    const x = wall.x, zf = wall.z + wall.hz;
    flatRect(paint, x - 4.7, zf + 16, x - 4.5, 98, Y1, W);
    flatRect(paint, x + 4.5, zf + 16, x + 4.7, 98, Y1, W);
    for (let d = 20; d <= 120; d += 20) {
      flatRect(paint, x - 4.5, zf + d - 0.2, x + 4.5, zf + d + 0.2, Y1, W);
      const str = String(d);
      paintText(paint, str, x - textWidth(str, 0.3) / 2, zf + d + 3.4, [1, 0], [0, -1], 0.3, 0.42, Y1, Y);
    }
    const cz = zf + 6.5;
    flatRing(paint, x, cz, 3.6, 4.4, 32, Y1, P.safetyOrange);
    flatRing(paint, x, cz, 2.0, 2.8, 28, Y1, W);
    flatRing(paint, x, cz, 0, 1.1, 16, Y1, P.barrierRed);
    for (let i = 0; i < 9; i++) flatQuad(paint, [x - 16 + i * 4, zf + 13.6], [x - 15 + i * 4, zf + 13.6], [x - 13.4 + i * 4, zf + 15.6], [x - 14.4 + i * 4, zf + 15.6], Y1, Y);
  }

  // service roads: a thin dashed centre line
  for (const sh of lay.shapes) {
    if (sh.kind !== 'strip' || sh.surface !== 'asphalt' || !sh.center || sh.id === 'crash-lane') continue;
    let acc = 0;
    for (let i = 0; i + 1 < sh.center.length; i++) {
      const a = sh.center[i], b = sh.center[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (Math.floor(acc / 4) % 2 === 0 && world.surfaceAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) === 'asphalt') flatLine(paint, a, b, 0.14, Y1, W);
      acc += l;
    }
  }

  // hangar apron: its number, large
  {
    const h = lay.structures.find((s) => s.type === 'hangar');
    paintTextFor(paint, '09', h.x + h.hz + 9, h.z, -Math.PI / 2, 0.7, 0.7, Y1, W);
    flatRect(paint, h.x + h.hz + 0.4, h.z - 11, h.x + h.hz + 0.6, h.z + 11, Y1, Y);
  }

  return [paved.build(), paint.build()];
}

// ---------------------------------------------------------------- buildings and other solids
function drawGarages(ch, s) {
  const { hx, hz, h, bays } = s;
  const bw = (hx * 2) / bays;
  const word = 'BASHWELL', lpx = 0.36, wordW = textWidth(word, lpx);
  for (let i = 0; i < bays; i++) {
    const xa = -hx + i * bw, xb = xa + bw, xc = (xa + xb) / 2;
    const m = toMap(s, xc, 0);
    const mb = ch.at(m[0], m[1]);
    const v0 = place(mb, s.x, 0, s.z, s.yaw, () => {
      const skip = ['ny'];
      if (i > 0) skip.push('nx');
      if (i < bays - 1) skip.push('px');
      mb.box(xc, h / 2, 0, bw, h, hz * 2, P.wall, { skip, colors: { py: P.roof, nz: P.wallShade, px: P.wallShade, nx: P.wallShade } });
      const zf = hz + 0.04, teal = i % 3 === 1;
      // roll-up door, always down (the building is one solid block, so no bay may look open):
      // a ribbed shutter, teal on some bays and pale steel on the rest, with a dark kick rail
      const door = teal ? P.brand : COL.shutter, rib = teal ? P.brandDark : COL.shutterRib;
      panelZ(mb, xc - 3.2, xc + 3.2, 0.03, 3.8, zf, true, door);
      for (let k = 0; k < 4; k++) panelZ(mb, xc - 3.2, xc + 3.2, 0.7 + k * 0.8, 0.82 + k * 0.8, zf + 0.02, true, rib);
      panelZ(mb, xc - 3.2, xc + 3.2, 0.03, 0.3, zf + 0.02, true, P.steelDark);
      panelZ(mb, xa + 0.5, xb - 0.5, 4.2, 5.1, zf, true, P.glassDark, [P.glassDark, '#35566c']);
      panelZ(mb, xa, xb, 5.4, 6.2, zf, true, P.brand);
      wallText(mb, String(i + 1), xc - 0.24, 5.5, zf + 0.03, 0.085, COL.white);
      // back wall: a strip of windows and a service door
      panelZ(mb, xa + 1, xb - 1, 3.4, 4.5, -hz - 0.04, false, P.glassDark, [P.glassDark, '#35566c']);
      if (i % 2 === 0) panelZ(mb, xc - 0.7, xc + 0.7, 0.03, 2.3, -hz - 0.04, false, P.brandDark);
      panelZ(mb, xa, xb, 5.4, 6.2, -hz - 0.04, false, P.brand);
      if (i % 3 === 0) mb.boxBase(xc + 1.5, h, -1.5, 2.4, 0.9, 1.7, P.steel, { skip: ['ny'], colors: { py: P.steelDark } });
      // roof letters: the part of the word that stands over this bay
      const x0 = -wordW / 2;
      mb.boxBase(xc, h, hz - 0.9, bw, 0.14, 0.3, P.steelDark, { skip: ['ny', 'nx', 'px'] });
      for (let c = 0; c < word.length; c++) {
        for (const [c0, c1, row] of glyphRuns(word[c])) {
          const lx0 = x0 + (c * 6 + c0) * lpx, lx1 = x0 + (c * 6 + c1) * lpx, mid = (lx0 + lx1) / 2;
          if (mid < xa || mid >= xb) continue;
          mb.box(mid, h + 0.14 + (row + 0.5) * lpx, hz - 0.9, lx1 - lx0, lpx, 0.3, COL.white, { colors: { px: P.brandDark, nx: P.brandDark, py: P.brand, ny: P.brandDark, nz: P.brandDark } });
        }
      }
    });
    mb.shadeVertical(0, 2.6, 0.8, 1, v0);
  }
  // end walls get a brand band too
  const ends = [[-hx - 0.04, false], [hx + 0.04, true]];
  for (const [x, front] of ends) {
    const m = toMap(s, x, 0);
    const mb = ch.at(m[0], m[1]);
    place(mb, s.x, 0, s.z, s.yaw, () => panelX(mb, -hz, hz, 5.4, 6.2, x, front, P.brandDark));
  }
}

function drawTower(mb, s) {
  const { hx, hz, h } = s;
  // podium
  mb.boxBase(0, 0, 0, hx * 2, 4.2, hz * 2, P.wall, { skip: ['ny'], colors: { py: P.roof, nz: P.wallShade, nx: P.wallShade } });
  panelZ(mb, -hx, hx, 3.4, 4.2, hz + 0.04, true, P.brand);
  panelZ(mb, -hx, hx, 3.4, 4.2, -hz - 0.04, false, P.brandDark);
  panelX(mb, -hz, hz, 3.4, 4.2, hx + 0.04, true, P.brand);
  panelX(mb, -hz, hz, 3.4, 4.2, -hx - 0.04, false, P.brandDark);
  panelZ(mb, -1.1, 1.1, 0.03, 2.5, hz + 0.04, true, P.glassDark, [P.glassDark, '#3a6078']);
  for (const x of [-4, 4]) panelZ(mb, x - 1.3, x + 1.3, 1.2, 2.6, hz + 0.04, true, P.glassDark, [P.glassDark, '#3a6078']);
  for (const z of [-3, 3]) panelX(mb, z - 1.3, z + 1.3, 1.2, 2.6, hx + 0.04, true, P.glassDark, [P.glassDark, '#3a6078']);
  // shaft with a teal spine and a ladder of small windows
  mb.boxBase(0, 4.2, 0, 7, 7.6, 7, P.wall, { skip: ['ny', 'py'], colors: { nz: P.wallShade, nx: P.wallShade } });
  panelZ(mb, -0.9, 0.9, 4.2, 11.8, 3.54, true, P.brand);
  panelX(mb, -0.9, 0.9, 4.2, 11.8, 3.54, true, P.brand);
  for (let k = 0; k < 4; k++) {
    panelZ(mb, -0.5, 0.5, 5 + k * 1.7, 5.9 + k * 1.7, 3.58, true, P.glassDark);
    panelX(mb, -0.5, 0.5, 5 + k * 1.7, 5.9 + k * 1.7, 3.58, true, P.glassDark);
  }
  // cab: floor slab, outward-leaning glass, mullions, roof with a teal fascia
  mb.boxBase(0, 11.8, 0, 10.4, 0.5, 10.4, P.steelDark, { colors: { py: P.steel } });
  mb.taperedBox(0, 14, 0, 9.4, 3.4, 9.4, 11.6, 11.6, P.glass, { skip: ['ny', 'py'], colors: { nz: '#5fa9cf', nx: '#5fa9cf' } });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) beam(mb, [sx * 4.72, 12.3, sz * 4.72], [sx * 5.82, 15.7, sz * 5.82], 0.3, P.steelDark);
    beam(mb, [0, 12.3, sx * 4.74], [0, 15.7, sx * 5.84], 0.18, P.steelDark);
    beam(mb, [sx * 4.74, 12.3, 0], [sx * 5.84, 15.7, 0], 0.18, P.steelDark);
  }
  mb.boxBase(0, 15.7, 0, hx * 2, h - 15.7, hz * 2, P.brand, { colors: { py: P.roof, ny: P.steelDark, nz: P.brandDark, nx: P.brandDark } });
  // out of reach on the roof: mast, beacon, dish
  mb.boxBase(0, h, 0, 0.16, 5.2, 0.16, P.steelDark, { skip: ['ny'] });
  mb.boxBase(0, h + 5.2, 0, 0.4, 0.4, 0.4, P.safetyOrange);
  mb.boxBase(-3.4, h, 3.2, 1.4, 0.7, 1.4, P.steel, { skip: ['ny'] });
  mb.cylinder(3.4, h + 0.9, -3.2, 1.3, 0.5, 8, COL.white, { radiusTop: 0.3, capBottom: false });
  mb.boxBase(3.4, h, -3.2, 0.2, 0.7, 0.2, P.steelDark, { skip: ['ny'] });
}

function drawWorkshop(mb, s) {
  const { hx, hz, h } = s;
  const eave = 5.6;
  mb.boxBase(0, 0, 0, hx * 2, eave, hz * 2, P.wall, { skip: ['ny', 'py'], colors: { nz: P.wallShade, nx: P.wallShade } });
  // dark plinth all round
  panelZ(mb, -hx, hx, 0.02, 0.9, hz + 0.03, true, P.brandDark);
  panelZ(mb, -hx, hx, 0.02, 0.9, -hz - 0.03, false, P.brandDark);
  panelX(mb, -hz, hz, 0.02, 0.9, hx + 0.03, true, P.brandDark);
  panelX(mb, -hz, hz, 0.02, 0.9, -hx - 0.03, false, P.brandDark);
  // two tall sliding doors and a window band on the front
  for (const x of [-6.5, 6.5]) {
    panelZ(mb, x - 3.4, x + 3.4, 0.03, 4.5, hz + 0.05, true, P.brand);
    panelZ(mb, x - 0.08, x + 0.08, 0.03, 4.5, hz + 0.07, true, P.brandDark);
    panelZ(mb, x - 3.4, x + 3.4, 2.5, 3.3, hz + 0.07, true, P.glassDark);
  }
  panelZ(mb, -hx + 1, hx - 1, 4.7, 5.3, hz + 0.04, true, P.glassDark, [P.glassDark, '#35566c']);
  for (const z of [-5, 0, 5]) panelX(mb, z - 1.6, z + 1.6, 2.2, 3.8, hx + 0.04, true, P.glassDark, [P.glassDark, '#35566c']);
  for (const z of [-5, 0, 5]) panelX(mb, z - 1.6, z + 1.6, 2.2, 3.8, -hx - 0.04, false, P.glassDark);
  // saw-tooth roof: four teeth, glazed on their upright faces
  const teeth = 4, tw = (hx * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const x0 = -hx + i * tw, x1 = x0 + tw;
    q(mb, [x0, eave, -hz], [x0, eave, hz], [x1, h, hz], [x1, h, -hz], PY, P.roof);                 // slope
    q(mb, [x1, eave, -hz], [x1, eave, hz], [x1, h, hz], [x1, h, -hz], PX, '#9fd0ea');             // glazing
    tri(mb, [x0, eave, hz], [x1, eave, hz], [x1, h, hz], PZ, P.wall);
    tri(mb, [x0, eave, -hz], [x1, eave, -hz], [x1, h, -hz], NZ, P.wallShade);
  }
  // a vent stack, out of reach
  mb.cylinder(-hx + 3, h + 0.6, -hz + 3, 0.45, 2.4, 8, P.steel, { capBottom: false, colorTop: P.steelDark });
}

function drawCanteen(mb, s) {
  const { hx, hz, h } = s;
  mb.boxBase(0, 0, 0, hx * 2, h, hz * 2, P.wall, { skip: ['ny'], colors: { py: P.roof, nz: P.wallShade, nx: P.wallShade } });
  panelZ(mb, -hx, hx, h - 0.7, h, hz + 0.04, true, P.brand);
  panelX(mb, -hz, hz, h - 0.7, h, hx + 0.04, true, P.brand);
  panelX(mb, -hz, hz, h - 0.7, h, -hx - 0.04, false, P.brandDark);
  panelZ(mb, -hx, hx, h - 0.7, h, -hz - 0.04, false, P.brandDark);
  // shopfront: glass with white frames, a door in the middle
  panelZ(mb, -hx + 1, hx - 1, 0.5, 3.1, hz + 0.04, true, P.glassDark, ['#22394a', '#4a7f9e']);
  for (let x = -hx + 1; x <= hx - 0.9; x += 2.75) panelZ(mb, x - 0.08, x + 0.08, 0.5, 3.1, hz + 0.06, true, COL.white);
  panelZ(mb, -1, 1, 0.03, 2.6, hz + 0.07, true, P.brandDark);
  // striped awning, high enough to drive under
  const stripes = 12, sw = (hx * 2 - 2) / stripes;
  for (let i = 0; i < stripes; i++) {
    const x0 = -hx + 1 + i * sw, x1 = x0 + sw, col = i % 2 ? COL.white : P.brand;
    q(mb, [x0, 3.5, hz], [x1, 3.5, hz], [x1, 2.75, hz + 2.3], [x0, 2.75, hz + 2.3], PY, col);
    q(mb, [x0, 3.5, hz], [x1, 3.5, hz], [x1, 2.75, hz + 2.3], [x0, 2.75, hz + 2.3], NY, scaleColor(col, 0.7));
    panelZ(mb, x0, x1, 2.45, 2.75, hz + 2.3, true, col);
  }
  for (const z of [-3, 2.5]) panelX(mb, z - 1.4, z + 1.4, 1.2, 2.8, hx + 0.04, true, P.glassDark);
  for (const z of [-3, 2.5]) panelX(mb, z - 1.4, z + 1.4, 1.2, 2.8, -hx - 0.04, false, P.glassDark);
  // the giant mug on the roof (you cannot miss the canteen)
  mb.cylinder(5.5, h + 1.25, -1, 1.7, 2.5, 12, COL.white, { capBottom: false, colorTop: '#6b4a2c' });
  mb.cylinder(5.5, h + 1.0, -1, 1.73, 0.5, 12, P.brand, { capBottom: false, capTop: false });
  mb.boxBase(7.55, h + 1.75, -1, 0.9, 0.28, 0.34, COL.white);
  mb.boxBase(7.55, h + 0.75, -1, 0.9, 0.28, 0.34, COL.white);
  mb.boxBase(7.86, h + 1.03, -1, 0.28, 0.72, 0.34, COL.white);
  mb.boxBase(-6, h, 2, 2.2, 0.8, 1.6, P.steel, { skip: ['ny'], colors: { py: P.steelDark } });
}

function drawGrandstand(ch, s, rng) {
  const { hx, hz, h, bays } = s;
  const bw = (hx * 2) / bays;
  const stepD = 1.5, stepH = 0.95, rows = 6, y0 = 1.0;
  const backZ = hz - rows * stepD;          // back edge of the top tread
  const deckY = y0 + (rows - 1) * stepH;
  const roofY = h - 0.6;
  for (let i = 0; i < bays; i++) {
    const xa = -hx + i * bw, xb = xa + bw, xc = (xa + xb) / 2;
    const m = toMap(s, xc, 0);
    const mb = ch.at(m[0], m[1]);
    const v0 = place(mb, s.x, 0, s.z, s.yaw, () => {
      for (let r = 0; r < rows; r++) {
        const zf = hz - r * stepD, zb = zf - stepD, yt = y0 + r * stepH, yb = r === 0 ? 0 : yt - stepH;
        panelZ(mb, xa, xb, yb, yt, zf, true, r === 0 ? P.wall : P.concreteDark);
        q(mb, [xa, yt, zb], [xb, yt, zb], [xb, yt, zf], [xa, yt, zf], PY, P.concrete);
        // a bench of seats on every tread, in blocks of colour
        const pick = (i + r) % 4;
        const col = pick === 0 ? COL.white : pick === 2 ? COL.seatOrange : P.brand;
        mb.boxBase(xc, yt, zb + 0.5, bw - 0.7, 0.46, 0.55, col, { skip: ['ny'] });
      }
      panelZ(mb, xa, xb, 0.25, 0.75, hz + 0.03, true, P.brand);
      // concourse behind the top row, rear wall, roof
      q(mb, [xa, deckY, -hz + 0.6], [xb, deckY, -hz + 0.6], [xb, deckY, backZ], [xa, deckY, backZ], PY, P.concreteDark);
      mb.boxBase(xc, 0, -hz + 0.3, bw, roofY, 0.6, P.wall, { skip: ['ny', 'py', 'nx', 'px'], colors: { nz: P.wallShade, pz: P.wallShade } });
      panelZ(mb, xa, xb, roofY - 1.2, roofY, -hz - 0.03, false, P.brand);
      mb.boxBase(xc, roofY, -1.6, bw, h - roofY, hz * 2 - 3.2, P.roof, { skip: ['nx', 'px'], colors: { ny: P.steelDark, pz: P.brand, nz: P.brandDark } });
      for (const x of [xa + 0.2, xb - 0.2]) mb.boxBase(x, deckY, backZ - 0.4, 0.3, roofY - deckY, 0.3, P.steelDark, { skip: ['ny', 'py'] });
    });
    mb.shadeVertical(0, 2.2, 0.82, 1, v0);
    // a flag on the roof above every second bay (thin pole, out of reach)
    if (i % 2 === 0) {
      const f = toMap(s, xc, hz - 3.6);
      drawFlag(ch.at(f[0], f[1]), f[0], h, f[1], 3.6, FLAG_COLORS[(i / 2) % FLAG_COLORS.length], rng);
    }
  }
  // stepped end walls
  const prof = [[hz, 0]];
  for (let r = 0; r < rows; r++) { prof.push([hz - r * stepD, y0 + r * stepH]); prof.push([hz - (r + 1) * stepD, y0 + r * stepH]); }
  prof.push([-hz + 0.6, deckY], [-hz + 0.6, roofY], [-hz, roofY], [-hz, 0]);
  const idx = triangulate(prof);
  for (const [x, n] of [[-hx, NX], [hx, PX]]) {
    const m = toMap(s, x, 0);
    const mb = ch.at(m[0], m[1]);
    place(mb, s.x, 0, s.z, s.yaw, () => {
      for (let k = 0; k < idx.length; k += 3) {
        const a = prof[idx[k]], b = prof[idx[k + 1]], c = prof[idx[k + 2]];
        tri(mb, [x, a[1], a[0]], [x, b[1], b[0]], [x, c[1], c[0]], n, P.wallShade);
      }
      // the roof's open ends
      const ex = x + (n === PX ? -0.001 : 0.001);
      q(mb, [ex, roofY, -hz], [ex, roofY, hz - 3.2], [ex, h, hz - 3.2], [ex, h, -hz], n, P.brandDark);
    });
  }
}

function drawHangar(mb, s, rng) {
  const { hx, hz, h } = s;
  const wallH = 5.4;
  // barrel roof: profile across the width, extruded along the depth
  const prof = [[-hx, 0], [hx, 0], [hx, wallH]];
  const segs = 8;
  for (let i = 1; i < segs; i++) {
    const a = (i / segs) * Math.PI;
    prof.push([hx * Math.cos(a), wallH + (h - wallH) * Math.sin(a)]);
  }
  prof.push([-hx, wallH]);
  mb.push();
  mb.rotateY(Math.PI / 2);   // profile z -> local x, extrusion x -> local -z
  mb.extrudeX(prof, -hz, hz, P.roof, {
    sideColor: P.wall,
    edgeColor: (i, a, b) => (a[1] < 0.01 && b[1] < 0.01 ? P.steelDark : Math.abs(a[0] - b[0]) < 0.01 ? P.wall : scaleColor(P.roof, 0.86 + 0.2 * Math.min(a[1], b[1]) / h)),
  });
  mb.pop();
  // front: a wide sliding door of four teal leaves, shut (the hangar is one solid block), under
  // a dark head track; then the hangar number and a teal band
  const zf = hz + 0.05;
  panelZ(mb, -10.7, 10.7, 6.6, 6.95, zf, true, P.steelDark);
  for (let k = 0; k < 4; k++) {
    const x0 = -10.5 + k * 5.25, x1 = x0 + 5.25;
    panelZ(mb, x0, x1, 0.03, 6.6, zf + 0.03, true, k % 2 ? scaleColor(P.brand, 0.93) : P.brand);
    panelZ(mb, x0 + 1.0, x1 - 1.0, 3.4, 4.6, zf + 0.05, true, P.glassDark);
    if (k > 0) panelZ(mb, x0 - 0.06, x0 + 0.06, 0.03, 6.6, zf + 0.05, true, P.brandDark);
  }
  // hazard kick strip along the foot of the door
  for (let k = 0; k < 14; k++) panelZ(mb, -10.5 + k * 1.5, -9.0 + k * 1.5, 0.82, 1.12, zf + 0.05, true, k % 2 ? COL.black : P.hazardYellow);
  wallText(mb, '09', -textWidth('09', 0.26) / 2, 7.2, zf, 0.26, P.brandDark);
  panelZ(mb, -hx, hx, 0.02, 0.8, zf - 0.02, true, P.brandDark);
  panelZ(mb, -hx, hx, 0.02, 0.8, -zf + 0.02, false, P.brandDark);
  // side walls: plinth and a row of windows
  for (const [x, front] of [[hx + 0.04, true], [-hx - 0.04, false]]) {
    panelX(mb, -hz, hz, 0.02, 0.8, x, front, P.brandDark);
    for (let z = -hz + 3; z < hz - 3; z += 6.2) panelX(mb, z, z + 3.6, 2.6, 4.2, x, front, P.glassDark, [P.glassDark, '#35566c']);
  }
  drawFlagLocal(mb, 0, h, hz - 1, 3.4, P.brand, rng);
}

function drawShed(mb, s) {
  const { hx, hz, h } = s;
  const eave = 3.3;
  mb.boxBase(0, 0, 0, hx * 2, eave, hz * 2, P.wall, { skip: ['ny', 'py'], colors: { nz: P.wallShade, nx: P.wallShade } });
  // gable roof, ridge along local x
  q(mb, [-hx, eave, hz], [hx, eave, hz], [hx, h, 0], [-hx, h, 0], PY, P.brand);
  q(mb, [-hx, eave, -hz], [hx, eave, -hz], [hx, h, 0], [-hx, h, 0], PY, P.brandDark);
  tri(mb, [hx, eave, -hz], [hx, eave, hz], [hx, h, 0], PX, P.wall);
  tri(mb, [-hx, eave, -hz], [-hx, eave, hz], [-hx, h, 0], NX, P.wallShade);
  panelZ(mb, -2.6, 2.6, 0.03, 2.9, hz + 0.04, true, P.brandDark);
  for (let k = 0; k < 3; k++) panelZ(mb, -2.6, 2.6, 0.6 + k * 0.8, 0.7 + k * 0.8, hz + 0.06, true, P.brand);
  for (const x of [-5.6, 5.6]) panelZ(mb, x - 1, x + 1, 1.3, 2.4, hz + 0.04, true, P.glassDark);
  panelZ(mb, -hx, hx, 0.02, 0.6, hz + 0.03, true, P.steelDark);
}

function drawWaterTower(mb, s) {
  const { hx, h } = s;
  const legTop = 10.4, t = 0.42, o = hx - t / 2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mb.boxBase(sx * o, 0, sz * o, t, legTop, t, P.steelDark, { skip: ['ny', 'py'] });
  for (const y of [3.4, 6.9, 10.2]) {
    for (const sg of [-1, 1]) {
      beam(mb, [-o, y, sg * o], [o, y, sg * o], 0.2, P.steel);
      beam(mb, [sg * o, y, -o], [sg * o, y, o], 0.2, P.steel);
    }
  }
  for (const [ya, yb] of [[0.2, 3.4], [3.4, 6.9], [6.9, 10.2]]) {
    for (const sg of [-1, 1]) {
      beam(mb, [-o, ya, sg * o], [o, yb, sg * o], 0.12, P.steel);
      beam(mb, [sg * o, yb, -o], [sg * o, ya, o], 0.12, P.steel);
    }
  }
  mb.cylinder(0, legTop / 2, 0, 0.34, legTop, 6, P.steel, { capBottom: false, capTop: false });
  // the tank and its cone roof, far above anything a car can reach
  mb.cylinder(0, legTop + 0.25, 0, 3.4, 0.5, 14, P.steelDark, { radiusTop: 4.5 });
  mb.cylinder(0, legTop + 1.3, 0, 4.5, 1.6, 14, COL.white, { capBottom: false, capTop: false });
  mb.cylinder(0, legTop + 2.7, 0, 4.5, 1.2, 14, P.brand, { capBottom: false, capTop: false });
  mb.cylinder(0, legTop + 4.0, 0, 4.5, 1.4, 14, COL.white, { capBottom: false, capTop: false });
  mb.cone(0, legTop + 4.7 + (h - legTop - 4.7) / 2, 0, 4.75, h - legTop - 4.7, 14, P.roof, { capBottom: true });
  mb.boxBase(0, h, 0, 0.12, 1.6, 0.12, P.steelDark, { skip: ['ny'] });
}

function drawTree(mb, s, rng) {
  const k = s.size || 1;
  mb.boxBase(0, 0, 0, 0.56, 4.3 * k, 0.56, COL.trunk, { skip: ['ny', 'py'] });
  // the canopy starts above 3.4 m: cars pass underneath, only the trunk is solid
  const blobs = [[0, 5.9 * k, 0, 3.0 * k, COL.leafA], [1.5 * k, 5.2 * k, 0.6 * k, 2.1 * k, COL.leafB], [-1.3 * k, 5.4 * k, -0.9 * k, 2.2 * k, COL.leafC], [0.2 * k, 7.6 * k, -0.3 * k, 1.9 * k, COL.leafB]];
  for (const [x, y, z, r, col] of blobs) {
    mb.push();
    mb.translate(x, y, z);
    mb.rotateY(rng.range(0, TAU));
    mb.sphere(0, 0, 0, r, 6, 4, col, { scaleY: 0.78 });
    mb.pop();
  }
}

function drawCrashWall(mb, s) {
  const { hx, hz, h } = s;
  // a slab at the front, three buttresses behind it, all inside the footprint
  mb.boxBase(0, 0, hz - 0.9, hx * 2, h, 1.8, P.concrete, { skip: ['ny'], colors: { py: P.concreteDark, nz: P.concreteDark, nx: P.concreteDark } });
  for (const x of [-hx + 1, 0, hx - 1]) {
    mb.wedge(x, 0, -hz + 0.6, 1.6, h * 0.8, 1.2, P.concreteDark, { skip: 'ny pz' });
  }
  const zf = hz + 0.03;
  // bullseye
  const cy = 2.35;
  const ring = (r0, r1, col, z) => {
    const n = 20;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, b = ((i + 1) / n) * TAU;
      q(mb, [Math.cos(a) * r0, cy + Math.sin(a) * r0, z], [Math.cos(a) * r1, cy + Math.sin(a) * r1, z], [Math.cos(b) * r1, cy + Math.sin(b) * r1, z], [Math.cos(b) * r0, cy + Math.sin(b) * r0, z], PZ, col);
    }
  };
  ring(1.55, 2.1, P.safetyOrange, zf);
  ring(0.95, 1.55, COL.white, zf);
  ring(0.4, 0.95, P.safetyOrange, zf);
  ring(0, 0.4, P.barrierRed, zf);
  // hazard chevrons along the top and down both ends
  const stripe = 0.9;
  for (let x = -hx; x < hx - 0.01; x += stripe) {
    const col = Math.round((x + hx) / stripe) % 2 ? COL.black : P.hazardYellow;
    q(mb, [x, h - 0.7, zf], [x + stripe, h - 0.7, zf], [Math.min(hx, x + stripe + 0.5), h, zf], [Math.min(hx, x + 0.5), h, zf], PZ, col);
  }
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const yb = 0.1 + k * 0.84, col = k % 2 ? COL.black : P.hazardYellow;
      const xa = sx * hx, xb = sx * (hx - 0.7);
      q(mb, [xa, yb, zf], [xb, yb + 0.3, zf], [xb, yb + 1.14, zf], [xa, yb + 0.84, zf], PZ, col);
    }
  }
  // scuffs where earlier test subjects met the wall
  for (const [x, y, w, hh] of [[-1.2, 0.5, 1.6, 0.5], [0.9, 0.9, 1.1, 0.4], [-0.2, 0.25, 2.4, 0.3]]) panelZ(mb, x - w / 2, x + w / 2, y, y + hh, zf + 0.01, true, '#7d786d');
}

function drawCrashBlock(mb, s) {
  const { hx, hz, h } = s;
  mb.boxBase(0, 0, 0, hx * 2, h, hz * 2, P.concrete, { skip: ['ny'], colors: { py: P.concreteDark } });
  for (const [x, front] of [[hx + 0.02, true], [-hx - 0.02, false]]) {
    for (let k = 0; k < 4; k++) {
      const z0 = -hz + k * (hz / 2), col = k % 2 ? COL.black : P.hazardYellow;
      q(mb, [x, 0.12, z0], [x, 0.12, z0 + hz / 2], [x, h - 0.12, z0 + hz / 2 - 0.3], [x, h - 0.12, z0 - 0.3 < -hz ? -hz : z0 - 0.3], front ? PX : NX, col);
    }
  }
  panelZ(mb, -hx, hx, 0.12, h - 0.12, hz + 0.02, true, P.hazardYellow);
  panelZ(mb, -hx, hx, 0.12, h - 0.12, -hz - 0.02, false, P.hazardYellow);
}

function drawContainers(ch, s, lay) {
  const { rows, cols, levels, colors } = s;
  const C = lay.container, len = C.len - 0.16, wid = C.wid - 0.1, hgt = C.hgt - 0.08;
  let n = 0;
  for (let l = 0; l < levels; l++) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const col = CONTAINER_COLORS[colors[n++ % colors.length] % CONTAINER_COLORS.length];
        const lx = (c - (cols - 1) / 2) * C.wid, lz = (r - (rows - 1) / 2) * C.len, y0 = l * C.hgt;
        const m = toMap(s, lx, lz);
        const mb = ch.at(m[0], m[1]);
        const v0 = place(mb, s.x, 0, s.z, s.yaw, () => {
          const skip = ['ny'];
          if (l < levels - 1) skip.push('py');
          if (c > 0) skip.push('nx');
          if (c < cols - 1) skip.push('px');
          const dark = scaleColor(col, 0.8);
          mb.boxBase(lx, y0, lz, wid, hgt, len, col, { skip, colors: { py: scaleColor(col, 0.9) } });
          // corrugation ribs on the exposed long sides
          for (const [side, face] of [[-1, 'nx'], [1, 'px']]) {
            if (skip.indexOf(face) >= 0) continue;
            const x = lx + side * (wid / 2 + 0.03);
            for (let k = 0; k < 6; k++) {
              const z0 = lz - len / 2 + 0.6 + k * ((len - 1.2) / 6);
              panelX(mb, z0 + 0.2, z0 + 1.0, y0 + 0.25, y0 + hgt - 0.25, x, side > 0, dark);
            }
          }
          // doors on the +z end, a plain ribbed end on the other
          if (r === rows - 1) {
            const z = lz + len / 2 + 0.03;
            panelZ(mb, lx - wid / 2 + 0.12, lx - 0.04, y0 + 0.15, y0 + hgt - 0.15, z, true, dark);
            panelZ(mb, lx + 0.04, lx + wid / 2 - 0.12, y0 + 0.15, y0 + hgt - 0.15, z, true, dark);
            for (const x of [-0.7, -0.3, 0.3, 0.7]) panelZ(mb, lx + x - 0.035, lx + x + 0.035, y0 + 0.1, y0 + hgt - 0.1, z + 0.02, true, P.steel);
          }
          if (r === 0) {
            const z = lz - len / 2 - 0.03;
            for (let k = 0; k < 3; k++) panelZ(mb, lx - wid / 2 + 0.25 + k * 0.72, lx - wid / 2 + 0.6 + k * 0.72, y0 + 0.25, y0 + hgt - 0.25, z, false, dark);
          }
        });
        if (l === 0) mb.shadeVertical(0, 1.4, 0.8, 1, v0);
      }
    }
  }
}

function drawBarrier(ch, s) {
  // jersey barriers: short tapered segments in alternating colours
  const len = s.hz * 2, segLen = s.style === 'hazard' ? 2 : 3, n = Math.max(1, Math.round(len / segLen)), sl = len / n;
  const base = s.hx * 2, a = s.style === 'hazard' ? P.hazardYellow : P.barrierRed, b = s.style === 'hazard' ? COL.black : P.barrierWhite;
  // keep the colour phase continuous along a run that was split into several colliders
  const phase = Math.round((s.x * Math.sin(s.yaw) + s.z * Math.cos(s.yaw) - s.hz) / sl);
  for (let i = 0; i < n; i++) {
    const lz = -s.hz + (i + 0.5) * sl;
    const m = toMap(s, 0, lz);
    const mb = ch.at(m[0], m[1]);
    const col = (i + phase) % 2 ? a : b;
    const v0 = place(mb, s.x, 0, s.z, s.yaw, () => {
      mb.taperedBox(0, 0.16, lz, base, 0.32, sl - 0.05, base * 0.72, sl - 0.05, col, { skip: ['ny', 'py'] });
      mb.taperedBox(0, s.h / 2 + 0.16, lz, base * 0.72, s.h - 0.32, sl - 0.05, base * 0.4, sl - 0.05, col, { skip: ['ny'], colors: { py: scaleColor(col, 0.92) } });
    });
    mb.shadeVertical(0, 0.5, 0.78, 1, v0);
  }
}

function drawTyreWall(ch, s) {
  // `tyres` is the height of the tyre stacks when the wall also carries a board (see below)
  const th = s.tyres || s.h;
  const len = s.hz * 2, n = Math.max(1, Math.round(len / (s.hx * 2))), sl = len / n;
  for (let i = 0; i < n; i++) {
    const lz = -s.hz + (i + 0.5) * sl;
    const m = toMap(s, 0, lz);
    const mb = ch.at(m[0], m[1]);
    place(mb, s.x, 0, s.z, s.yaw, () => {
      const r = s.hx * 0.98;
      mb.cylinder(0, th * 0.25, lz, r, th * 0.5, 8, P.tyre, { capBottom: false, capTop: false });
      mb.cylinder(0, th * 0.75, lz, r, th * 0.5, 8, i % 2 ? P.barrierRed : P.barrierWhite, { capBottom: false, colorTop: '#2a2a2e' });
    });
  }
  if (!s.board) return;
  // A chevron board bolted on top of the tyres, up to the collider's top. Its face looks at the
  // road (local x = s.board) and the chevrons point the way the traffic goes (local +z).
  const mb = ch.at(s.x, s.z);
  place(mb, s.x, 0, s.z, s.yaw, () => {
    const y0 = th + 0.12, y1 = s.h, ym = (y0 + y1) / 2, t = 0.07, side = s.board, n2 = side > 0 ? PX : NX;
    mb.box(0, ym, 0, t * 2, y1 - y0, len, COL.white, { colors: { [side > 0 ? 'nx' : 'px']: P.steelDark, py: P.steelDark } });
    for (let z = -s.hz + 0.3; z < s.hz - 0.3; z += 3.4) mb.boxBase(-side * 0.12, th - 0.05, z, 0.12, y0 - th + 0.4, 0.12, P.steelDark, { skip: ['ny'] });
    const x = side * (t + 0.012), cw = 0.62, step = 1.5, reach = (y1 - y0) / 2 - 0.1;
    for (let z = -s.hz + 0.45; z + cw + reach < s.hz - 0.2; z += step) {
      q(mb, [x, ym + reach, z], [x, ym + reach, z + cw], [x, ym, z + cw + reach], [x, ym, z + reach], n2, P.barrierRed);
      q(mb, [x, ym - reach, z], [x, ym - reach, z + cw], [x, ym, z + cw + reach], [x, ym, z + reach], n2, P.barrierRed);
    }
  });
}

/** A marshal post: a small raised cabin with a window band all round, a door and a flag. */
function drawMarshalPost(mb, s, rng) {
  const { hx, hz, h } = s, e = 0.02;
  mb.boxBase(0, 0, 0, hx * 2, 0.5, hz * 2, P.concreteDark, { skip: ['ny', 'py'] });
  mb.boxBase(0, 0.5, 0, hx * 2, h - 0.5 - 0.22, hz * 2, COL.white, { skip: ['ny', 'py'] });
  mb.boxBase(0, h - 0.22, 0, hx * 2, 0.22, hz * 2, P.brand, { skip: ['ny'], colors: { py: P.brandDark } });
  // orange band under the windows, dark glass above it
  for (const [front, sg] of [[true, 1], [false, -1]]) {
    panelZ(mb, -hx, hx, 0.5, 1.25, sg * (hz + e), front, P.safetyOrange);
    panelZ(mb, -hx + 0.25, hx - 0.25, 1.7, 2.7, sg * (hz + e), front, P.glassDark, [P.glassDark, '#35566c']);
    panelX(mb, -hz, hz, 0.5, 1.25, sg * (hx + e), front, P.safetyOrange);
  }
  // the door is on the side away from the road; the road side gets a window
  const d = s.door || 1;
  panelX(mb, -0.5, 0.5, 0.5, 2.6, d * (hx + 2 * e), d > 0, P.brandDark);
  panelX(mb, -hz + 0.25, hz - 0.25, 1.7, 2.7, -d * (hx + e), d < 0, P.glassDark, [P.glassDark, '#35566c']);
  drawFlagLocal(mb, hx - 0.25, h, -hz + 0.25, 2.6, P.paintYellow, rng);
}

function drawPole(mb, s) {
  const reach = s.reach === undefined ? 2.4 : s.reach;
  mb.boxBase(0, 0, 0, s.hx * 2, 1.0, s.hz * 2, P.concrete, { skip: ['ny'], colors: { py: P.concreteDark } });
  panelZ(mb, -s.hx, s.hx, 0.55, 0.85, s.hz + 0.01, true, P.hazardYellow);
  panelZ(mb, -s.hx, s.hx, 0.55, 0.85, -s.hz - 0.01, false, P.hazardYellow);
  panelX(mb, -s.hz, s.hz, 0.55, 0.85, s.hx + 0.01, true, P.hazardYellow);
  panelX(mb, -s.hz, s.hz, 0.55, 0.85, -s.hx - 0.01, false, P.hazardYellow);
  mb.boxBase(0, 1.0, 0, 0.18, s.h - 1.0, 0.18, P.steel, { skip: ['ny'] });
  if (reach > 0) {
    beam(mb, [0, s.h - 0.15, 0], [0, s.h + 0.25, reach], 0.14, P.steel);
    mb.box(0, s.h + 0.22, reach + 0.3, 0.75, 0.2, 0.95, P.steelDark, { colors: { ny: COL.lamp } });
  } else {
    // flood-light cluster
    mb.box(0, s.h + 0.1, 0, 1.9, 0.14, 0.14, P.steel);
    for (const x of [-0.7, 0, 0.7]) mb.box(x, s.h + 0.42, 0.1, 0.55, 0.5, 0.3, P.steelDark, { colors: { pz: COL.lamp, nz: COL.lamp } });
  }
}

function drawRamp(mb, r) {
  const hw = r.halfWidth, len = r.length, h = r.height;
  mb.wedge(0, 0, 0, hw * 2, h, len, P.steel, { skip: 'ny', colors: { pz: P.hazardYellow, px: P.steelDark, nx: P.steelDark } });
  const yAt = (z) => h * (z / len + 0.5) + 0.025;
  // yellow chevrons climbing the deck
  for (let k = 0; k < 4; k++) {
    const z0 = -len / 2 + 1 + k * 2.2;
    for (const sx of [-1, 1]) {
      q(mb, [sx * (hw - 0.7), yAt(z0), z0], [sx * (hw - 0.7), yAt(z0 + 0.7), z0 + 0.7], [0, yAt(z0 + 1.9), z0 + 1.9], [0, yAt(z0 + 1.2), z0 + 1.2], PY, P.hazardYellow);
    }
  }
  // edge stripes and a striped lip at the top
  for (const sx of [-1, 1]) q(mb, [sx * hw, yAt(-len / 2), -len / 2], [sx * (hw - 0.3), yAt(-len / 2), -len / 2], [sx * (hw - 0.3), yAt(len / 2), len / 2], [sx * hw, yAt(len / 2), len / 2], PY, COL.white);
  const n = 8, sw = (hw * 2) / n;
  for (let i = 0; i < n; i += 2) panelZ(mb, -hw + i * sw, -hw + (i + 1) * sw, 0.05, h - 0.05, len / 2 + 0.02, true, COL.black);
  // flank triangles: a dark skirt along the ground
  for (const [x, front] of [[hw + 0.01, true], [-hw - 0.01, false]]) {
    q(mb, [x, 0.02, -len / 2 + 1.6], [x, 0.02, len / 2], [x, 0.28, len / 2], [x, 0.28, -len / 2 + 1.6], front ? PX : NX, P.hazardYellow);
  }
}

/** The low kerb along the entry end of a ramp flank: hazard blocks the size of its collider. */
function drawRampKerb(mb, s) {
  const n = 3, sl = (s.hz * 2) / n;
  for (let i = 0; i < n; i++) {
    const col = i % 2 ? COL.black : P.hazardYellow;
    mb.boxBase(0, 0, -s.hz + (i + 0.5) * sl, s.hx * 2, s.h, sl, col, { skip: ['ny'], colors: { py: scaleColor(col, 0.9) } });
  }
}

/** A flag on a thin pole, built straight in map coordinates. */
function drawFlag(mb, x, y, z, height, col, rng) {
  mb.push();
  mb.translate(x, y, z);
  mb.rotateY(rng.range(-0.5, 0.5) + 2.4);
  drawFlagLocal(mb, 0, 0, 0, height, col, rng);
  mb.pop();
}
function drawFlagLocal(mb, x, y, z, height, col, rng) {
  mb.boxBase(x, y, z, 0.09, height, 0.09, P.steel, { skip: ['ny'] });
  // three panels with a slight wave, both sides
  const fw = 0.72, fh = 1.15, top = y + height - 0.1, ph = rng.range(0, TAU);
  for (let i = 0; i < 3; i++) {
    const x0 = x + 0.05 + i * fw, x1 = x0 + fw;
    const z0 = z + Math.sin(ph + i * 1.3) * 0.16 * i, z1 = z + Math.sin(ph + (i + 1) * 1.3) * 0.16 * (i + 1);
    const c = i === 1 ? scaleColor(col, 1.12) : col;
    const a = [x0, top - fh, z0], b = [x1, top - fh - 0.06, z1], cc = [x1, top - 0.06, z1], d = [x0, top, z0];
    mb.quad(a, b, cc, d, c);
    mb.quad(a, d, cc, b, scaleColor(c, 0.88));
  }
}

// ---------------------------------------------------------------- perimeter and backdrop
function drawFence(ch, world) {
  const hAt = world.baseHeightAt || world.heightAt;
  const E = HALF + 0.8, spans = 50, banner = [P.brand, COL.white, P.safetyOrange, P.paintYellow];
  // four sides, walked so that the inside of the map is always on the left
  const corners = [[-E, -E], [-E, E], [E, E], [E, -E]];
  let count = 0;
  for (let k = 0; k < 4; k++) {
    const a = corners[k], b = corners[(k + 1) % 4];
    const dx = (b[0] - a[0]) / spans, dz = (b[1] - a[1]) / spans, sl = Math.hypot(dx, dz);
    const inward = [dz / sl, 0, -dx / sl];   // left of the walking direction
    for (let i = 0; i < spans; i++) {
      const x0 = a[0] + dx * i, z0 = a[1] + dz * i, x1 = x0 + dx, z1 = z0 + dz;
      const y0 = hAt(x0, z0), y1 = hAt(x1, z1);
      const mb = ch.at((x0 + x1) / 2, (z0 + z1) / 2);
      mb.boxBase(x0, y0 - 0.2, z0, 0.16, 3.3, 0.16, P.steelDark, { skip: ['ny'] });
      for (const [hgt, t] of [[3.0, 0.09], [2.0, 0.06], [1.0, 0.06]]) beam(mb, [x0, y0 + hgt, z0], [x1, y1 + hgt, z1], t, P.steel);
      q(mb, [x0, y0 - 0.2, z0], [x1, y1 - 0.2, z1], [x1, y1 + 0.5, z1], [x0, y0 + 0.5, z0], inward, P.concrete);
      const ux = dx / sl, uz = dz / sl, ix = inward[0] * 0.06, iz = inward[2] * 0.06;
      if (count % 5 !== 4) {
        // advertising-free banner panels hung on the rails
        const col = banner[Math.floor(count / 5) % banner.length];
        const ax = x0 + ux * 0.5 + ix, az = z0 + uz * 0.5 + iz, bx = x1 - ux * 0.5 + ix, bz = z1 - uz * 0.5 + iz;
        q(mb, [ax, y0 + 1.05, az], [bx, y1 + 1.05, bz], [bx, y1 + 1.95, bz], [ax, y0 + 1.95, az], inward, col);
      }
      count++;
    }
  }
}

function drawBackdrop(ch, world, rng) {
  const hAt = world.baseHeightAt || world.heightAt;
  const conifer = (x, z, k) => {
    const y = hAt(x, z), mb = ch.at(x, z);
    mb.cylinder(x, y + 1.0 * k, z, 0.3 * k, 2.4 * k, 4, COL.trunk, { capBottom: false, capTop: false });
    mb.cone(x, y + 3.6 * k, z, 2.5 * k, 4.4 * k, 6, COL.pine, { capBottom: false });
    mb.cone(x, y + 6.3 * k, z, 1.8 * k, 3.8 * k, 6, COL.pineDark, { capBottom: false });
  };
  const broadleaf = (x, z, k, shade) => {
    const y = hAt(x, z), mb = ch.at(x, z);
    mb.cylinder(x, y + 1.4 * k, z, 0.34 * k, 3.2 * k, 4, COL.trunk, { capBottom: false, capTop: false });
    mb.sphere(x, y + 5.2 * k, z, 3.1 * k, 6, 3, shade ? COL.leafA : COL.leafB, { scaleY: 0.85 });
  };
  const tree = (x, z, k) => { if (rng.chance(0.55)) conifer(x, z, k); else broadleaf(x, z, k * 1.05, rng.chance(0.5)); };
  // a hedge-line of trees just behind the fence
  for (let k = 0; k < 4; k++) {
    for (let t = -HALF - 14; t <= HALF + 14; t += 10.5) {
      if (rng.chance(0.24)) continue;
      const along = t + rng.range(-3.5, 3.5), outd = HALF + rng.range(7, 22);
      const x = k === 0 ? along : k === 1 ? outd : k === 2 ? along : -outd;
      const z = k === 0 ? -outd : k === 1 ? along : k === 2 ? outd : along;
      tree(x, z, rng.range(0.85, 1.35));
    }
  }
  // woods scattered over the hills
  let placed = 0, tries = 0;
  while (placed < 300 && tries++ < 6000) {
    const x = rng.range(-HALF - 158, HALF + 158), z = rng.range(-HALF - 158, HALF + 158);
    const out = Math.max(Math.abs(x), Math.abs(z)) - HALF;
    if (out < 26) continue;
    if (fbm2(x / 70 + 3.3, z / 70 + 8.1, 2) < 0.53) continue;
    tree(x, z, rng.range(1.0, 1.7));
    placed++;
  }
  // farm buildings
  const barn = (x, z, yaw, w, d, col) => {
    const y = hAt(x, z) - 0.3, mb = ch.at(x, z);
    place(mb, x, y, z, yaw, () => {
      mb.boxBase(0, 0, 0, w, 5, d, COL.white, { skip: ['ny', 'py'], colors: { nz: P.wallShade, nx: P.wallShade } });
      q(mb, [-w / 2, 5, d / 2], [w / 2, 5, d / 2], [w / 2, 8.4, 0], [-w / 2, 8.4, 0], PY, col);
      q(mb, [-w / 2, 5, -d / 2], [w / 2, 5, -d / 2], [w / 2, 8.4, 0], [-w / 2, 8.4, 0], PY, scaleColor(col, 0.82));
      tri(mb, [w / 2, 5, -d / 2], [w / 2, 5, d / 2], [w / 2, 8.4, 0], PX, COL.white);
      tri(mb, [-w / 2, 5, -d / 2], [-w / 2, 5, d / 2], [-w / 2, 8.4, 0], NX, P.wallShade);
      panelZ(mb, -2.2, 2.2, 0.3, 4, d / 2 + 0.05, true, '#6b4a34');
    });
  };
  barn(-48, -HALF - 78, 0.2, 22, 12, '#b5482f');
  barn(HALF + 82, -64, 1.5, 20, 11, '#b5482f');
  barn(HALF + 70, 156, 1.9, 18, 10, P.roof);
  barn(-150, HALF + 76, 3.3, 22, 12, '#b5482f');
  barn(66, HALF + 88, 2.9, 18, 11, P.roof);
  barn(-HALF - 84, -30, -1.4, 20, 11, '#b5482f');
  const silo = (x, z, r, hh) => {
    const y = hAt(x, z) - 0.3, mb = ch.at(x, z);
    mb.cylinder(x, y + hh / 2, z, r, hh, 10, '#dfe3e6', { capBottom: false, capTop: false });
    mb.cylinder(x, y + hh * 0.72, z, r + 0.04, 1.2, 10, P.brand, { capBottom: false, capTop: false });
    mb.cone(x, y + hh + 1.1, z, r + 0.2, 2.2, 10, P.steel, { capBottom: false });
  };
  for (const [x, z] of [[118, -HALF - 86], [-HALF - 90, 64], [HALF + 96, 40]]) {
    silo(x, z, 3.6, 15); silo(x + 8.4, z + 1.5, 3.6, 13); silo(x + 3.8, z - 7.6, 3.1, 17);
  }
  // three wind turbines on the far hills
  const turbine = (x, z, spin) => {
    const y = hAt(x, z) - 0.5, mb = ch.at(x, z);
    mb.cylinder(x, y + 22, z, 1.3, 44, 6, COL.white, { radiusTop: 0.7, capBottom: false });
    place(mb, x, y + 44.4, z, Math.atan2(-x, -z), () => {
      mb.box(0, 0, 0.4, 1.5, 1.5, 3.6, '#e9edf0');
      for (let b = 0; b < 3; b++) {
        mb.push();
        mb.translate(0, 0, 2.4);
        mb.rotateZ(spin + (b * TAU) / 3);
        mb.taperedBox(0, 9.5, 0, 1.3, 19, 0.3, 0.35, 0.16, COL.white);
        mb.pop();
      }
    });
  };
  turbine(HALF + 118, -HALF - 96, 0.4);
  turbine(HALF + 132, 4, 1.3);
  turbine(-HALF - 122, -HALF - 70, 2.1);
  turbine(-HALF - 128, HALF + 60, 0.9);
  // two tethered balloons so that the sky is never empty either
  const balloon = (x, y, z, a, b) => {
    const mb = ch.at(x, z), segs = 8, rings = 5, R = 9;
    for (let ri = 0; ri < rings; ri++) {
      for (let si = 0; si < segs; si++) {
        const pnt = (r, sI) => {
          const phi = (r / rings) * Math.PI * 0.86, th = (sI / segs) * TAU, rad = Math.sin(phi) * R;
          return [x + rad * Math.cos(th), y + R * 1.12 * Math.cos(phi), z + rad * Math.sin(th)];
        };
        const col = si % 2 ? a : b;
        const p0 = pnt(ri, si), p1 = pnt(ri, si + 1), p2 = pnt(ri + 1, si + 1), p3 = pnt(ri + 1, si);
        if (ri === 0) mb.tri(p0, p2, p3, col); else mb.quad(p0, p1, p2, p3, col);
      }
    }
    mb.cylinder(x, y - R * 1.12 * 0.92 - 1.2, z, 2.4, 3.2, 8, a, { radiusTop: 3.9, capBottom: false, capTop: false });
    mb.box(x, y - 16.6, z, 2, 1.5, 2, '#8a5a34');
  };
  balloon(-HALF - 96, 96, -92, P.brand, COL.white);
  balloon(HALF + 74, 124, HALF + 60, P.safetyOrange, P.paintYellow);
}

// ---------------------------------------------------------------- scenery chunks
function buildChunks(world) {
  const lay = world.layout;
  const ch = makeChunker();
  const rng = makeRng((world.seed ^ 0x51ab3) >>> 0);
  // the Wobble Alley dressing draws from its own generator, so the rest of the scenery keeps its shapes
  const rngDress = makeRng((world.seed ^ 0x7d3e1) >>> 0);
  const single = {
    marshalPost: drawMarshalPost,
    tower: drawTower, workshop: drawWorkshop, canteen: drawCanteen, hangar: drawHangar, shed: drawShed,
    waterTower: drawWaterTower, tree: drawTree, crashWall: drawCrashWall, crashBlock: drawCrashBlock, pole: drawPole,
  };
  for (const s of lay.structures) {
    if (s.type === 'garages') drawGarages(ch, s);
    else if (s.type === 'grandstand') drawGrandstand(ch, s, rng);
    else if (s.type === 'containers') drawContainers(ch, s, lay);
    else if (s.type === 'barrier') drawBarrier(ch, s);
    else if (s.type === 'tyreWall') drawTyreWall(ch, s);
    else if (single[s.type]) {
      const mb = ch.at(s.x, s.z);
      const v0 = place(mb, s.x, 0, s.z, s.yaw, () => single[s.type](mb, s, s.dressing ? rngDress : rng));
      if (s.kind === 'building' || s.type === 'crashWall') mb.shadeVertical(0, 2.6, 0.8, 1, v0);
    }
    else if (s.type === 'rampSide' && s.kerb) {
      const mb = ch.at(s.x, s.z);
      place(mb, s.x, 0, s.z, s.yaw, () => drawRampKerb(mb, s));
    }
    // the other rampSide strips, rampBack: the wedge below is their visible object
    // gatePost: part of the checkpoint arch (buildGate), which the renderer draws at every gate
  }
  for (const r of world.ramps) {
    const mb = ch.at(r.x, r.z);
    place(mb, r.x, 0, r.z, r.yaw, () => drawRamp(mb, r));
  }
  // flags that mark the big buildings from afar (poles are thin and stand on roofs)
  const g = lay.structures.find((s) => s.type === 'garages');
  if (g) for (const lx of [-g.hx + 1, g.hx - 1]) { const m = toMap(g, lx, -g.hz + 1); drawFlag(ch.at(m[0], m[1]), m[0], g.h, m[1], 4.2, lx < 0 ? P.brand : P.paintYellow, rng); }
  drawFence(ch, world);
  drawBackdrop(ch, world, rng);
  return ch.build();
}

// ---------------------------------------------------------------- checkpoint arch
function buildGate(post) {
  const mb = new MeshBuilder();
  // The posts stand where world.js put their colliders: the foot fills the collider's footprint
  // and the beam's top is the collider's top.
  const HW = WORLD.gateHalfWidth, px = HW + post.out, foot = post.half * 2, top = post.height - 0.9, GLOW = '#ffffff';
  for (const sx of [-1, 1]) {
    const x = sx * px;
    // weighted foot in hazard colours, slim steel post
    mb.boxBase(x, 0, 0, foot, 0.34, foot, COL.black, { skip: ['ny'] });
    mb.boxBase(x, 0.34, 0, foot - 0.12, 0.36, foot - 0.12, P.hazardYellow, { skip: ['ny'] });
    mb.boxBase(x, 0.7, 0, 0.34, top + 0.9 - 0.7, 0.34, P.steelDark, { skip: ['ny'] });
    // light strips on the faces a driver sees, and on the inner face
    for (const sz of [-1, 1]) q(mb, [x - 0.1, 1.1, sz * 0.18], [x + 0.1, 1.1, sz * 0.18], [x + 0.1, top - 0.2, sz * 0.18], [x - 0.1, top - 0.2, sz * 0.18], sz > 0 ? PZ : NZ, GLOW);
    q(mb, [x - sx * 0.18, 1.1, -0.1], [x - sx * 0.18, 1.1, 0.1], [x - sx * 0.18, top - 0.2, 0.1], [x - sx * 0.18, top - 0.2, -0.1], sx > 0 ? NX : PX, GLOW);
    // corner brace
    beam(mb, [x, top - 1.5, 0], [x - sx * 1.6, top + 0.1, 0], 0.14, P.steelDark);
  }
  // top beam: a slim dark truss carrying white chevrons that point at the middle of the opening
  mb.box(0, top + 0.45, 0, px * 2 + 0.5, 0.9, 0.26, P.steelDark);
  for (const sz of [-1, 1]) {
    const z = sz * 0.145, n = sz > 0 ? PZ : NZ;
    for (let i = 0; i < 7; i++) {
      for (const sx of [-1, 1]) {
        const x0 = sx * (1.6 + i * 1.12);
        q(mb, [x0, top + 0.45, z], [x0 + sx * 0.42, top + 0.45, z], [x0 + sx * 0.82, top + 0.8, z], [x0 + sx * 0.4, top + 0.8, z], n, GLOW);
        q(mb, [x0, top + 0.45, z], [x0 + sx * 0.42, top + 0.45, z], [x0 + sx * 0.82, top + 0.1, z], [x0 + sx * 0.4, top + 0.1, z], n, GLOW);
      }
    }
    // centre diamond
    q(mb, [-0.55, top + 0.45, z], [0, top + 0.06, z], [0.55, top + 0.45, z], [0, top + 0.84, z], n, GLOW);
  }
  // light bar under the beam
  mb.box(0, top - 0.08, 0, HW * 2 - 0.4, 0.12, 0.16, GLOW);
  return mb.build();
}

// ---------------------------------------------------------------- entry point
/**
 * Build every static mesh of the map.
 * @param {object} world from createWorld()
 * @returns {{ ground: object, groundDetail: { width: number, height: number, data: Uint8Array }, decals: object[], chunks: object[], gate: object }}
 */
export function buildWorldMeshes(world) {
  const decals = buildDecals(world);
  // Decals lie flat on the ground. A sliver quad that collapsed to zero area has no normal of
  // its own, so give it the one every decal shares: straight up.
  for (const md of decals) {
    const n = md.normals;
    for (let i = 0; i < n.length; i += 3) {
      if (n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2] < 1e-6) { n[i] = 0; n[i + 1] = 1; n[i + 2] = 0; }
    }
  }
  return {
    ground: buildGround(world),
    groundDetail: buildGroundDetail(256),
    decals,
    chunks: buildChunks(world),
    gate: buildGate(world.layout.gatePost),
  };
}
