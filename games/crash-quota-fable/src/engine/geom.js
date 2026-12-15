// Procedural low-poly geometry. Every model in the game is built with MeshBuilder:
// primitives are appended in local space, pushed through the builder's current
// transform, and come out as flat-shaded, vertex-coloured triangles (MeshData).
//
// MeshData = {
//   positions: Float32Array (xyz), normals: Float32Array (xyz), colors: Float32Array (rgb, sRGB 0..1),
//   indices: Uint16Array | Uint32Array, uvs?: Float32Array (uv)
// }
//
// Winding is counter-clockwise seen from outside. Face names follow the axes:
// 'px' (+X), 'nx' (-X), 'py' (top), 'ny' (bottom), 'pz' (+Z), 'nz' (-Z).
// Remember the car convention: +Z is the nose, +X is the car's LEFT side.

import { m4 } from './math.js';

// ---------------------------------------------------------------- colours
const colorCache = new Map();

/** Accepts '#rgb', '#rrggbb', 0xRRGGBB or [r,g,b] (0..1). Returns [r,g,b] in 0..1 (do not mutate the result). */
export function toRgb(c) {
  if (typeof c === 'string') {
    let v = colorCache.get(c);
    if (!v) {
      let h = c.charAt(0) === '#' ? c.slice(1) : c;
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      const n = parseInt(h, 16);
      v = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
      colorCache.set(c, v);
    }
    return v;
  }
  if (typeof c === 'number') return [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
  return c;
}

/** Blend two colours. */
export function mixColor(a, b, t) {
  a = toRgb(a);
  b = toRgb(b);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Brighten (k > 1) or darken (k < 1) a colour. */
export function scaleColor(c, k) {
  c = toRgb(c);
  return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
}

// ---------------------------------------------------------------- triangulation
/** Ear-clipping for a simple polygon [[x,y],...]. Returns index triples, counter-clockwise. */
export function triangulate(pts) {
  const n = pts.length;
  const out = [];
  if (n < 3) return out;
  let area2 = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    area2 += a[0] * b[1] - b[0] * a[1];
  }
  const V = [];
  for (let i = 0; i < n; i++) V.push(area2 >= 0 ? i : n - 1 - i);
  let guard = 0;
  while (V.length > 3 && guard++ < 5000) {
    let cut = false;
    for (let i = 0; i < V.length; i++) {
      const i0 = V[(i + V.length - 1) % V.length], i1 = V[i], i2 = V[(i + 1) % V.length];
      const a = pts[i0], b = pts[i1], c = pts[i2];
      const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (cr <= 1e-10) continue; // reflex or degenerate corner
      let ok = true;
      for (let k = 0; k < V.length; k++) {
        const j = V[k];
        if (j === i0 || j === i1 || j === i2) continue;
        const p = pts[j];
        const d1 = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
        const d2 = (c[0] - b[0]) * (p[1] - b[1]) - (c[1] - b[1]) * (p[0] - b[0]);
        const d3 = (a[0] - c[0]) * (p[1] - c[1]) - (a[1] - c[1]) * (p[0] - c[0]);
        if (d1 > 0 && d2 > 0 && d3 > 0) { ok = false; break; }
      }
      if (!ok) continue;
      out.push(i0, i1, i2);
      V.splice(i, 1);
      cut = true;
      break;
    }
    if (!cut) break; // malformed polygon: stop rather than loop forever
  }
  if (V.length === 3) out.push(V[0], V[1], V[2]);
  return out;
}

// ---------------------------------------------------------------- MeshBuilder
const T0 = [0, 0, 0], T1 = [0, 0, 0], T2 = [0, 0, 0], T3 = [0, 0, 0];
const FACE_NAMES = ['py', 'ny', 'pz', 'nz', 'px', 'nx'];
// corner order: bottom (x0z0, x1z0, x1z1, x0z1) then top, same order
const FACE_CORNERS = [
  [4, 7, 6, 5], // py
  [0, 1, 2, 3], // ny
  [3, 2, 6, 7], // pz
  [1, 0, 4, 5], // nz
  [2, 1, 5, 6], // px
  [0, 3, 7, 4], // nx
];

export class MeshBuilder {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.uv = [];
    this.idx = [];
    this.m = m4.create();
    this._stack = [];
    this._flip = false;
    this._tmp = m4.create();
  }

  get vertexCount() { return this.pos.length / 3; }
  get triangleCount() { return this.idx.length / 3; }

  // ----- transform stack (affects everything appended afterwards)
  push() { this._stack.push(new Float32Array(this.m)); return this; }
  pop() {
    const m = this._stack.pop();
    if (m) { this.m.set(m); this._updateFlip(); }
    return this;
  }
  identity() { m4.identity(this.m); this._flip = false; return this; }
  setMatrix(m) { this.m.set(m); this._updateFlip(); return this; }
  translate(x, y, z) { m4.translate(this.m, this.m, x, y, z); return this; }
  rotateX(a) { m4.multiply(this.m, this.m, m4.rotationX(this._tmp, a)); return this; }
  rotateY(a) { m4.multiply(this.m, this.m, m4.rotationY(this._tmp, a)); return this; }
  rotateZ(a) { m4.multiply(this.m, this.m, m4.rotationZ(this._tmp, a)); return this; }
  /** Negative scales mirror; winding is corrected automatically. */
  scale(x, y = x, z = x) { m4.scale(this.m, this.m, x, y, z); this._updateFlip(); return this; }

  _updateFlip() {
    const m = this.m;
    const det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]);
    this._flip = det < 0;
  }
  _tp(p, o) {
    const m = this.m, x = p[0], y = p[1], z = p[2];
    o[0] = m[0] * x + m[4] * y + m[8] * z + m[12];
    o[1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    o[2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    return o;
  }
  /** Transform a normal by the inverse-transpose (cofactor) of the current matrix. */
  _tn(n, o) {
    const m = this.m, x = n[0], y = n[1], z = n[2];
    const c00 = m[5] * m[10] - m[6] * m[9], c01 = m[6] * m[8] - m[4] * m[10], c02 = m[4] * m[9] - m[5] * m[8];
    const c10 = m[2] * m[9] - m[1] * m[10], c11 = m[0] * m[10] - m[2] * m[8], c12 = m[1] * m[8] - m[0] * m[9];
    const c20 = m[1] * m[6] - m[2] * m[5], c21 = m[2] * m[4] - m[0] * m[6], c22 = m[0] * m[5] - m[1] * m[4];
    let ox = c00 * x + c10 * y + c20 * z;
    let oy = c01 * x + c11 * y + c21 * z;
    let oz = c02 * x + c12 * y + c22 * z;
    const s = (this._flip ? -1 : 1) / (Math.hypot(ox, oy, oz) || 1);
    o[0] = ox * s; o[1] = oy * s; o[2] = oz * s;
    return o;
  }
  _vert(p, n, c, u = 0, v = 0) {
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(n[0], n[1], n[2]);
    this.col.push(c[0], c[1], c[2]);
    this.uv.push(u, v);
  }

  // ----- primitives
  /**
   * Flat quad a-b-c-d, counter-clockwise seen from its front.
   * opts.colors: four colours (a,b,c,d) for gradients; opts.uvs: four [u,v].
   */
  quad(a, b, c, d, col, opts) {
    const cs = opts && opts.colors;
    const uvs = opts && opts.uvs;
    let c0 = toRgb(cs ? cs[0] : col), c1 = toRgb(cs ? cs[1] : col), c2 = toRgb(cs ? cs[2] : col), c3 = toRgb(cs ? cs[3] : col);
    let u0 = uvs ? uvs[0] : null, u1 = uvs ? uvs[1] : null, u2 = uvs ? uvs[2] : null, u3 = uvs ? uvs[3] : null;
    const p0 = this._tp(a, T0);
    let p1 = this._tp(b, T1);
    const p2 = this._tp(c, T2);
    let p3 = this._tp(d, T3);
    if (this._flip) {
      let t = p1; p1 = p3; p3 = t;
      t = c1; c1 = c3; c3 = t;
      t = u1; u1 = u3; u3 = t;
    }
    const ux = p2[0] - p0[0], uy = p2[1] - p0[1], uz = p2[2] - p0[2];
    const vx = p3[0] - p1[0], vy = p3[1] - p1[1], vz = p3[2] - p1[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    const n = [nx / l, ny / l, nz / l];
    const base = this.pos.length / 3;
    this._vert(p0, n, c0, u0 ? u0[0] : 0, u0 ? u0[1] : 0);
    this._vert(p1, n, c1, u1 ? u1[0] : 0, u1 ? u1[1] : 0);
    this._vert(p2, n, c2, u2 ? u2[0] : 0, u2 ? u2[1] : 0);
    this._vert(p3, n, c3, u3 ? u3[0] : 0, u3 ? u3[1] : 0);
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    return this;
  }

  /** Flat triangle a-b-c, counter-clockwise seen from its front. */
  tri(a, b, c, col) {
    const cc = toRgb(col);
    const p0 = this._tp(a, T0);
    let p1 = this._tp(b, T1);
    let p2 = this._tp(c, T2);
    if (this._flip) { const t = p1; p1 = p2; p2 = t; }
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    const n = [nx / l, ny / l, nz / l];
    const base = this.pos.length / 3;
    this._vert(p0, n, cc);
    this._vert(p1, n, cc);
    this._vert(p2, n, cc);
    this.idx.push(base, base + 1, base + 2);
    return this;
  }

  /**
   * Six-faced solid from 8 corners: bottom ring (x0z0, x1z0, x1z1, x0z1) then the top ring in the same order.
   * opts.colors: { py, ny, pz, nz, px, nx } per-face overrides. opts.skip: face names to leave out, e.g. ['ny'].
   */
  hexa(c8, col, opts) {
    const colors = opts && opts.colors;
    const skip = opts && opts.skip;
    for (let f = 0; f < 6; f++) {
      const name = FACE_NAMES[f];
      if (skip && skip.indexOf(name) >= 0) continue;
      const fc = FACE_CORNERS[f];
      this.quad(c8[fc[0]], c8[fc[1]], c8[fc[2]], c8[fc[3]], (colors && colors[name]) || col);
    }
    return this;
  }

  /** Axis-aligned box centred on (cx, cy, cz) with full sizes (sx, sy, sz). */
  box(cx, cy, cz, sx, sy, sz, col, opts) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    return this.hexa([
      [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
      [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1],
    ], col, opts);
  }

  /** Box whose base sits at height y0 (handy for things standing on the ground). */
  boxBase(cx, y0, cz, sx, sy, sz, col, opts) {
    return this.box(cx, y0 + sy / 2, cz, sx, sy, sz, col, opts);
  }

  /**
   * Box whose top face has its own size (topSx, topSz) and optional offset - cabins, roofs, plinths.
   * opts.topOffsetX / opts.topOffsetZ shift the top face; other opts as hexa().
   */
  taperedBox(cx, cy, cz, sx, sy, sz, topSx, topSz, col, opts) {
    const ox = (opts && opts.topOffsetX) || 0, oz = (opts && opts.topOffsetZ) || 0;
    const x0 = cx - sx / 2, x1 = cx + sx / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    const X0 = cx + ox - topSx / 2, X1 = cx + ox + topSx / 2, Z0 = cz + oz - topSz / 2, Z1 = cz + oz + topSz / 2;
    const y0 = cy - sy / 2, y1 = cy + sy / 2;
    return this.hexa([
      [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
      [X0, y1, Z0], [X1, y1, Z0], [X1, y1, Z1], [X0, y1, Z1],
    ], col, opts);
  }

  /** Ramp: footprint (sx, sz) centred on (cx, cz), base at y0, rising by h toward +Z. opts.skip may list 'ny', 'pz'. */
  wedge(cx, y0, cz, sx, h, sz, col, opts) {
    const skip = (opts && opts.skip) || '';
    const colors = (opts && opts.colors) || null;
    const x0 = cx - sx / 2, x1 = cx + sx / 2, z0 = cz - sz / 2, z1 = cz + sz / 2, y1 = y0 + h;
    this.quad([x0, y0, z0], [x0, y1, z1], [x1, y1, z1], [x1, y0, z0], (colors && colors.py) || col); // slope
    if (skip.indexOf('pz') < 0) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], (colors && colors.pz) || col);
    if (skip.indexOf('ny') < 0) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], (colors && colors.ny) || col);
    this.tri([x1, y0, z1], [x1, y0, z0], [x1, y1, z1], (colors && colors.px) || col);
    this.tri([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], (colors && colors.nx) || col);
    return this;
  }

  /**
   * Cylinder / cone / frustum centred on (cx, cy, cz).
   * opts: { axis: 'y' | 'x' | 'z' = 'y', radiusTop = radius, capTop = true, capBottom = true,
   *         smooth = false (radial normals), colorTop, colorBottom }
   * "Top" is the +axis end.
   */
  cylinder(cx, cy, cz, radius, height, segments, col, opts) {
    const o = opts || {};
    const rt = o.radiusTop === undefined ? radius : o.radiusTop;
    const smooth = !!o.smooth;
    const cc = toRgb(col);
    this.push();
    this.translate(cx, cy, cz);
    if (o.axis === 'x') this.rotateZ(-Math.PI / 2);
    else if (o.axis === 'z') this.rotateX(Math.PI / 2);
    const h0 = -height / 2, h1 = height / 2;
    const slope = (radius - rt) / (height || 1);
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2, a1 = ((i + 1) / segments) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const A = [radius * c1, h0, radius * s1], B = [radius * c0, h0, radius * s0];
      const C = [rt * c0, h1, rt * s0], D = [rt * c1, h1, rt * s1];
      if (smooth) {
        const base = this.pos.length / 3;
        const n0 = this._tn([c0, slope, s0], [0, 0, 0]);
        const n1 = this._tn([c1, slope, s1], [0, 0, 0]);
        this._vert(this._tp(A, T0), n1, cc);
        this._vert(this._tp(B, T1), n0, cc);
        this._vert(this._tp(C, T2), n0, cc);
        this._vert(this._tp(D, T3), n1, cc);
        if (this._flip) this.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
        else this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      } else if (rt > 1e-6) {
        this.quad(A, B, C, D, cc);
      } else {
        this.tri(A, B, [0, h1, 0], cc);
      }
      if (o.capTop !== false && rt > 1e-6) this.tri([0, h1, 0], D, C, o.colorTop || cc);
      if (o.capBottom !== false && radius > 1e-6) this.tri([0, h0, 0], B, A, o.colorBottom || cc);
    }
    this.pop();
    return this;
  }

  /** Cone with its tip at the +axis end. Same opts as cylinder(). */
  cone(cx, cy, cz, radius, height, segments, col, opts) {
    return this.cylinder(cx, cy, cz, radius, height, segments, col, Object.assign({}, opts, { radiusTop: 0 }));
  }

  /** Low-poly UV sphere. opts: { smooth = false, scaleY = 1 } */
  sphere(cx, cy, cz, radius, segments, rings, col, opts) {
    const o = opts || {};
    const sy = o.scaleY === undefined ? 1 : o.scaleY;
    const cc = toRgb(col);
    const P = (ri, si) => {
      const phi = (ri / rings) * Math.PI, th = (si / segments) * Math.PI * 2;
      const r = Math.sin(phi);
      return [cx + radius * r * Math.cos(th), cy + radius * sy * Math.cos(phi), cz + radius * r * Math.sin(th)];
    };
    for (let ri = 0; ri < rings; ri++) {
      for (let si = 0; si < segments; si++) {
        const a = P(ri, si), b = P(ri, si + 1), c = P(ri + 1, si + 1), d = P(ri + 1, si);
        if (o.smooth) {
          const base = this.pos.length / 3;
          const quadPts = [a, b, c, d];
          for (let k = 0; k < 4; k++) {
            const p = quadPts[k];
            const n = this._tn([(p[0] - cx), (p[1] - cy) / (sy * sy || 1), (p[2] - cz)], [0, 0, 0]);
            this._vert(this._tp(p, T0), n, cc);
          }
          if (ri === 0) this.idx.push(...(this._flip ? [base, base + 3, base + 2] : [base, base + 2, base + 3]));
          else if (ri === rings - 1) this.idx.push(...(this._flip ? [base, base + 3, base + 1] : [base, base + 1, base + 3]));
          else if (this._flip) this.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
          else this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        } else if (ri === 0) this.tri(a, c, d, cc);
        else if (ri === rings - 1) this.tri(a, b, d, cc);
        else this.quad(a, b, c, d, cc);
      }
    }
    return this;
  }

  /**
   * Horizontal, upward-facing rectangle (ground patches, decals, roofs) with UVs.
   * opts.uvRect = [u0, v0, u1, v1] (default 0,0,1,1): u runs along +X, v along +Z.
   */
  plane(cx, y, cz, sx, sz, col, opts) {
    const r = (opts && opts.uvRect) || [0, 0, 1, 1];
    const x0 = cx - sx / 2, x1 = cx + sx / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    return this.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], col, {
      uvs: [[r[0], r[1]], [r[0], r[3]], [r[2], r[3]], [r[2], r[1]]],
      colors: opts && opts.colors,
    });
  }

  /**
   * Extrude a side profile along X - the classic way to build a car body.
   * profile: simple polygon as [[z, y], ...] (either winding). The solid spans x0..x1.
   * opts.xScaleAt(y): multiplier applied to x at height y (narrow the roof for a tumblehome).
   * opts.sideColor: colour of the two flat flanks (default col).
   * opts.edgeColor(i, a, b): optional colour override for the strip made from profile edge i (a -> b).
   */
  extrudeX(profile, x0, x1, col, opts) {
    const o = opts || {};
    let area2 = 0;
    const n = profile.length;
    for (let i = 0; i < n; i++) {
      const a = profile[i], b = profile[(i + 1) % n];
      area2 += a[0] * b[1] - b[0] * a[1];
    }
    const pts = area2 >= 0 ? profile : profile.slice().reverse();
    const sAt = o.xScaleAt || null;
    const X0 = (p) => x0 * (sAt ? sAt(p[1]) : 1);
    const X1 = (p) => x1 * (sAt ? sAt(p[1]) : 1);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const c = (o.edgeColor && o.edgeColor(i, a, b)) || col;
      this.quad([X0(a), a[1], a[0]], [X1(a), a[1], a[0]], [X1(b), b[1], b[0]], [X0(b), b[1], b[0]], c);
    }
    const tris = triangulate(pts);
    const side = o.sideColor || col;
    for (let i = 0; i < tris.length; i += 3) {
      const a = pts[tris[i]], b = pts[tris[i + 1]], c = pts[tris[i + 2]];
      this.tri([X0(a), a[1], a[0]], [X0(b), b[1], b[0]], [X0(c), c[1], c[0]], side); // -X flank
      this.tri([X1(a), a[1], a[0]], [X1(c), c[1], c[0]], [X1(b), b[1], b[0]], side); // +X flank
    }
    return this;
  }

  /** Append already-built MeshData, transformed by `matrix` (optional) and then the current transform. */
  merge(md, matrix) {
    this.push();
    if (matrix) { m4.multiply(this.m, this.m, matrix); this._updateFlip(); }
    const base = this.pos.length / 3;
    const p = [0, 0, 0], q = [0, 0, 0];
    const nv = md.positions.length / 3;
    for (let i = 0; i < nv; i++) {
      p[0] = md.positions[i * 3]; p[1] = md.positions[i * 3 + 1]; p[2] = md.positions[i * 3 + 2];
      this._tp(p, q);
      this.pos.push(q[0], q[1], q[2]);
      p[0] = md.normals[i * 3]; p[1] = md.normals[i * 3 + 1]; p[2] = md.normals[i * 3 + 2];
      this._tn(p, q);
      this.nor.push(q[0], q[1], q[2]);
      this.col.push(md.colors[i * 3], md.colors[i * 3 + 1], md.colors[i * 3 + 2]);
      if (md.uvs) this.uv.push(md.uvs[i * 2], md.uvs[i * 2 + 1]);
      else this.uv.push(0, 0);
    }
    const id = md.indices;
    for (let i = 0; i < id.length; i += 3) {
      if (this._flip) this.idx.push(base + id[i], base + id[i + 2], base + id[i + 1]);
      else this.idx.push(base + id[i], base + id[i + 1], base + id[i + 2]);
    }
    this.pop();
    return this;
  }

  /**
   * Fake ambient occlusion / ground bounce: multiply vertex colours by a factor that
   * runs from k0 at height y0 to k1 at height y1 (heights in the builder's output space).
   * Only vertices from index `fromVertex` on are touched.
   */
  shadeVertical(y0, y1, k0, k1, fromVertex = 0) {
    const nv = this.pos.length / 3;
    for (let i = fromVertex; i < nv; i++) {
      let t = (this.pos[i * 3 + 1] - y0) / (y1 - y0 || 1);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const k = k0 + (k1 - k0) * t;
      this.col[i * 3] *= k; this.col[i * 3 + 1] *= k; this.col[i * 3 + 2] *= k;
    }
    return this;
  }

  /** Finish. opts.uvs = true includes the uv array (needed for textured meshes). */
  build(opts) {
    const nv = this.pos.length / 3;
    const md = {
      positions: new Float32Array(this.pos),
      normals: new Float32Array(this.nor),
      colors: new Float32Array(this.col),
      indices: nv > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx),
    };
    if (opts && opts.uvs) md.uvs = new Float32Array(this.uv);
    return md;
  }
}

// ---------------------------------------------------------------- MeshData helpers
/** Axis-aligned bounds of a mesh: { min:[x,y,z], max:[x,y,z] }. */
export function computeBounds(md) {
  const p = md.positions;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const v = p[i + k];
      if (v < min[k]) min[k] = v;
      if (v > max[k]) max[k] = v;
    }
  }
  return { min, max };
}

/** Deep copy (typed arrays are cloned). */
export function cloneMeshData(md) {
  const out = {
    positions: new Float32Array(md.positions),
    normals: new Float32Array(md.normals),
    colors: new Float32Array(md.colors),
    indices: md.indices.slice(),
  };
  if (md.uvs) out.uvs = new Float32Array(md.uvs);
  return out;
}

/**
 * Recompute flat normals in place after vertices were moved (crumple damage).
 * Assumes builder output: vertices are not shared between differently-facing faces.
 */
export function recomputeFlatNormals(md) {
  const p = md.positions, n = md.normals, id = md.indices;
  n.fill(0);
  for (let i = 0; i < id.length; i += 3) {
    const a = id[i] * 3, b = id[i + 1] * 3, c = id[i + 2] * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    n[a] += nx; n[a + 1] += ny; n[a + 2] += nz;
    n[b] += nx; n[b + 1] += ny; n[b + 2] += nz;
    n[c] += nx; n[c + 1] += ny; n[c + 2] += nz;
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
  }
  return md;
}
