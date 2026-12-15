// Prop library: vehicles, street furniture, interior furniture. All write into a Batch.
import * as THREE from 'three';
import { M, mulberry } from './tex.js';
import { col } from './batch.js';

export const P = mulberry(777);
export const pick = (a) => a[(P() * a.length) | 0];
export const rr = (a, b) => a + P() * (b - a);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat4 = (x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(sx, sy, sz));
// local frame helper
export function fr(x, z, ry) { const c = Math.cos(ry), s = Math.sin(ry); return (lx, lz) => [x + c * lx + s * lz, z - s * lx + c * lz]; }
function lb(B, F, ry, mat, lx, y, lz, w, h, d, c, o = {}) { const [wx, wz] = F(lx, lz); B.box(mat, wx, y, wz, w, h, d, { ry: ry + (o.ry || 0), c, rx: o.rx, rz: o.rz, fit: o.fit }); }

export const world = { lights: [], interact: [], buildings: [], roads: [], spawn: [], headl: [] };
export function nightLight(l, base) { l.userData.base = base ?? l.intensity; world.lights.push(l); return l; }

const GOODS = [0xb3221a, 0xd9a520, 0x2a5a9a, 0xe8e2d0, 0x3a7a3a, 0xd96a1a, 0x7a2a6a, 0xcfcfcf, 0x8a5a2a, 0x1f8a8a, 0xe0c060, 0x9a1a3a];
const MEDS = [0xf0f0ec, 0xdfe8ee, 0x9ac0e0, 0xf0f0ec, 0xe8d0d0, 0x7ab08a, 0xf4f0e0, 0xd04040];
const BOOKS = [0x5a2a1a, 0x1f3a5a, 0x2a4a2a, 0x7a6a3a, 0x3a3a3a, 0x8a2a2a, 0xcab890];
export function goods(B, F, ry, lx, y, lz, len, depth, pal = GOODS, fill = 0.85, hMax = 0.3) {
  let u = -len / 2 + 0.03;
  while (u < len / 2 - 0.08) {
    const w = rr(0.08, 0.24);
    if (P() < fill) { const h = rr(0.1, hMax), d = depth * rr(0.6, 0.95); lb(B, F, ry, M.plain, lx + u + w / 2, y, lz, w * 0.92, h, d, pick(pal), { ry: P() < 0.1 ? rr(-0.4, 0.4) : 0 }); }
    u += w;
  }
}
export function gondola(B, x, z, len, ry = 0, pal = GOODS) {
  const F = fr(x, z, ry);
  lb(B, F, ry, M.metal, 0, 0, 0, len, 0.14, 0.9, 0x8a8a84);
  lb(B, F, ry, M.plain, 0, 0.14, 0, len, 1.36, 0.05, 0xcfcabb);
  for (const e of [-len / 2, len / 2]) lb(B, F, ry, M.metal, e, 0, 0, 0.04, 1.55, 0.9, 0x9a9a94);
  for (let s = 0; s < 4; s++) {
    const y = 0.14 + s * 0.36;
    for (const side of [-1, 1]) {
      lb(B, F, ry, M.plain, 0, y, side * 0.24, len, 0.03, 0.42, 0xd8d4c8);
      goods(B, F, ry, 0, y + 0.03, side * 0.26, len - 0.1, 0.34, pal, 0.8 - s * 0.08, 0.28);
    }
  }
  col.obox(x, z, len, 0.9, ry);
}
export function wallShelf(B, x, z, len, ry = 0, pal = GOODS, h = 2.0) {
  const F = fr(x, z, ry);
  lb(B, F, ry, M.metal, 0, 0, -0.18, len, h, 0.04, 0x55585a);
  for (const e of [-len / 2, len / 2]) lb(B, F, ry, M.metal, e, 0, 0, 0.05, h, 0.42, 0x3a3d40);
  const n = Math.floor(h / 0.42);
  for (let s = 0; s < n; s++) { const y = 0.1 + s * 0.42; lb(B, F, ry, M.plain, 0, y, 0, len, 0.035, 0.4, 0x6a6d70); goods(B, F, ry, 0, y + 0.035, 0, len - 0.12, 0.34, pal, 0.82, 0.32); }
  col.obox(x, z, len, 0.5, ry);
}
export function cooler(B, x, z, ry = 0) {
  const F = fr(x, z, ry);
  lb(B, F, ry, M.gloss, 0, 0, -0.05, 1.25, 2.1, 0.7, 0x2a2e33);
  lb(B, F, ry, M.cool, 0, 0.15, 0.2, 1.1, 1.8, 0.04, 0xffffff);
  for (let s = 0; s < 4; s++) { lb(B, F, ry, M.plain, 0, 0.25 + s * 0.42, 0.26, 1.1, 0.02, 0.1, 0xdddddd); goods(B, F, ry, 0, 0.27 + s * 0.42, 0.27, 1.05, 0.09, [0xb3221a, 0x2a7a3a, 0xd9a520, 0x2a5a9a, 0xf0f0f0], 0.75, 0.26); }
  lb(B, F, ry, M.glass, 0, 0.12, 0.33, 1.15, 1.86, 0.02);
  lb(B, F, ry, M.metal, 0, 1.98, 0.3, 1.25, 0.12, 0.06, 0x8a8f94); lb(B, F, ry, M.metal, 0, 0, 0.3, 1.25, 0.12, 0.06, 0x8a8f94);
  col.obox(x, z, 1.25, 0.75, ry);
}
export function counter(B, x, z, len, ry = 0, c = 0x6a4a30) {
  const F = fr(x, z, ry);
  lb(B, F, ry, M.wood, 0, 0, 0, len, 0.95, 0.7, c);
  lb(B, F, ry, M.gloss, 0, 0.95, 0, len + 0.08, 0.05, 0.8, 0xbdb6a6);
  lb(B, F, ry, M.gloss, -len * 0.25, 1.0, 0, 0.42, 0.3, 0.4, 0x25272a); lb(B, F, ry, M.screen, -len * 0.25, 1.3, -0.08, 0.3, 0.2, 0.04);
  goods(B, F, ry, len * 0.2, 1.0, 0.1, len * 0.4, 0.3, GOODS, 0.6, 0.18);
  col.obox(x, z, len, 0.75, ry);
}
export function table(B, x, z, w, d, ry = 0, c = 0x7a5a3a, chairs = 2) {
  const F = fr(x, z, ry);
  lb(B, F, ry, M.wood, 0, 0.72, 0, w, 0.06, d, c);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lb(B, F, ry, M.wood, a * (w / 2 - 0.07), 0, b * (d / 2 - 0.07), 0.07, 0.72, 0.07, c);
  for (let i = 0; i < chairs; i++) chair(B, ...F((i - (chairs - 1) / 2) * 0.8, (i % 2 ? 1 : -1) * (d / 2 + 0.35)), ry + (i % 2 ? Math.PI : 0) + rr(-0.5, 0.5));
  if (P() < 0.8) goods(B, F, ry, 0, 0.78, 0, w * 0.6, d * 0.5, GOODS, 0.4, 0.2);
  col.obox(x, z, w, d, ry);
}
export function chair(B, x, z, ry = 0, c = 0x5a4632) {
  const F = fr(x, z, ry);
  lb(B, F, ry, M.wood, 0, 0.42, 0, 0.42, 0.05, 0.42, c); lb(B, F, ry, M.wood, 0, 0.47, -0.19, 0.42, 0.5, 0.05, c);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lb(B, F, ry, M.wood, a * 0.18, 0, b * 0.18, 0.05, 0.42, 0.05, c);
}
export function bed(B, x, z, ry = 0, c = 0x6a7a8a) {
  const F = fr(x, z, ry);
  lb(B, F, ry, M.wood, 0, 0, 0, 2.1, 0.32, 1.5, 0x5a4028); lb(B, F, ry, M.wood, -1.05, 0, 0, 0.08, 1.0, 1.5, 0x5a4028);
  lb(B, F, ry, M.plain, 0.02, 0.32, 0, 2.0, 0.2, 1.42, 0xd8d2c0); lb(B, F, ry, M.plain, 0.3, 0.5, 0, 1.4, 0.07, 1.46, c, { ry: 0.04 });
  lb(B, F, ry, M.plain, -0.78, 0.52, -0.35, 0.4, 0.1, 0.55, 0xe8e4d8, { ry: 0.2 }); lb(B, F, ry, M.plain, -0.78, 0.52, 0.36, 0.4, 0.1, 0.55, 0xe8e4d8);
  col.obox(x, z, 2.1, 1.5, ry);
}
export function sofa(B, x, z, ry = 0, c = 0x6a4a3a) {
  const F = fr(x, z, ry);
  lb(B, F, ry, M.plain, 0, 0, 0, 2.0, 0.42, 0.85, c); lb(B, F, ry, M.plain, 0, 0.42, -0.32, 2.0, 0.45, 0.22, c);
  for (const e of [-1, 1]) lb(B, F, ry, M.plain, e * 0.92, 0.42, 0.05, 0.18, 0.22, 0.75, c);
  lb(B, F, ry, M.plain, -0.45, 0.42, 0.08, 0.8, 0.1, 0.55, 0x7a5a48); lb(B, F, ry, M.plain, 0.45, 0.42, 0.08, 0.8, 0.1, 0.55, 0x7a5a48, { ry: 0.05 });
  col.obox(x, z, 2.0, 0.85, ry);
}
export function cabinet(B, x, z, w, h, d, ry = 0, c = 0x6a5038, mat = M.wood) {
  const F = fr(x, z, ry);
  lb(B, F, ry, mat, 0, 0, 0, w, h, d, c);
  lb(B, F, ry, M.plain, 0, h * 0.1, d / 2, 0.02, h * 0.8, 0.01, 0x1a1a1a);
  col.obox(x, z, w, d, ry);
}
export function boxPile(B, x, z, n = 4, s = 0.5) {
  for (let i = 0; i < n; i++) {
    const a = P() * 6.28, d = P() * s * 1.2, w = rr(0.3, 0.6) * (s / 0.5), h = rr(0.25, 0.5);
    const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    B.box(M.plain, px, 0, pz, w, h, w * rr(0.7, 1.1), { ry: P() * 3, c: pick([0xa8895a, 0x957848, 0xb89a6a, 0x8a6f44]) });
    if (P() < 0.4) B.box(M.plain, px + rr(-0.1, 0.1), h, pz, w * 0.8, h * 0.8, w * 0.7, { ry: P() * 3, c: 0xa8895a });
  }
  col.circle(x, z, s * 0.9);
}
// ------------------------------------------------ street props
export function barrel(B, x, z, c = pick([0x8a3a1a, 0x2a4a7a, 0x6a6a62, 0x9a2a1a]), fallen = false) {
  if (fallen) B.cyl(M.rust, x, 0.3, z, 0.3, 0.9, { rz: Math.PI / 2, ry: P() * 3, c, seg: 12 });
  else { B.cyl(M.plain, x, 0, z, 0.3, 0.9, { c, seg: 12 }); B.cyl(M.metal, x, 0.9, z, 0.31, 0.03, { c: 0x555555, seg: 12 }); }
  col.circle(x, z, 0.33);
}
export function crate(B, x, z, s = 0.9, ry = P() * 3) {
  B.box(M.wood, x, 0, z, s, s, s, { ry, c: pick([0xb09060, 0x9a7a4a, 0x8a6a40]) });
  col.circle(x, z, s * 0.6);
}
export function pallet(B, x, z, ry = P() * 3, n = 1) {
  const F = fr(x, z, ry);
  for (let k = 0; k < n; k++) { const y = k * 0.15; for (let i = -2; i <= 2; i++) lb(B, F, ry, M.wood, i * 0.26, y + 0.1, 0, 0.2, 0.03, 1.1, 0xa08660); for (const i of [-1, 0, 1]) lb(B, F, ry, M.wood, 0, y, i * 0.48, 1.2, 0.1, 0.1, 0x8a7050); }
}
export function tires(B, x, z, n = 3) {
  for (let i = 0; i < n; i++) B.cyl(M.rubber, x + rr(-0.05, 0.05), i * 0.23, z + rr(-0.05, 0.05), 0.36, 0.22, { seg: 12 });
  col.circle(x, z, 0.38);
}
export function cone(B, x, z, fallen = P() < 0.3) {
  if (fallen) B.cyl(M.plain, x, 0.14, z, 0.16, 0.6, { rTop: 0.04, rz: Math.PI / 2, ry: P() * 6, c: 0xd9601a, seg: 8 });
  else { B.box(M.plain, x, 0, z, 0.36, 0.03, 0.36, { c: 0xd9601a, ry: P() }); B.cyl(M.plain, x, 0.03, z, 0.14, 0.6, { rTop: 0.03, c: 0xd9601a, seg: 8 }); B.cyl(M.plain, x, 0.3, z, 0.105, 0.1, { rTop: 0.09, c: 0xf0f0f0, seg: 8 }); }
}
export function barrier(B, x, z, ry = 0, plastic = true) {
  const F = fr(x, z, ry);
  if (plastic) {
    for (let i = 0; i < 4; i++) lb(B, F, ry, M.plain, -0.75 + i * 0.5, 0, 0, 0.5, 0.85, 0.42, i % 2 ? 0xe6e2d8 : 0xb3261a);
    lb(B, F, ry, M.plain, 0, 0.85, 0, 2.0, 0.1, 0.25, 0xe6e2d8);
  } else { lb(B, F, ry, M.concrete, 0, 0, 0, 2.4, 0.3, 0.6, 0xcccccc); lb(B, F, ry, M.concrete, 0, 0.3, 0, 2.4, 0.55, 0.28, 0xcccccc); }
  col.obox(x, z, 2.2, 0.5, ry);
}
export function dumpster(B, x, z, ry = 0) {
  const F = fr(x, z, ry);
  lb(B, F, ry, M.car, 0, 0.1, 0, 2.1, 1.15, 1.2, 0x2f4a36);
  lb(B, F, ry, M.plain, 0, 1.25, -0.25, 2.14, 0.05, 0.7, 0x1c1c1c, { rx: -0.15 }); lb(B, F, ry, M.plain, 0, 1.4, 0.3, 2.14, 0.05, 0.7, 0x1c1c1c, { rx: 0.9 });
  for (const e of [-0.9, 0.9]) lb(B, F, ry, M.rubber, e, 0, 0.4, 0.1, 0.12, 0.1);
  for (let i = 0; i < 3; i++) { const [bx, bz] = F(rr(-1.6, 1.6), rr(0.9, 1.5)); B.sph(M.gloss, bx, 0.22, bz, rr(0.25, 0.4), 0.24, rr(0.25, 0.38), { c: 0x16181a }); }
  col.obox(x, z, 2.1, 1.2, ry);
}
export function acUnit(B, x, y, z, ry = 0) {
  const F = fr(x, z, ry);
  lb(B, F, ry, M.plain, 0, y, 0, 1.3, 0.8, 0.9, 0xb9b8ae); lb(B, F, ry, M.plain, 0, y + 0.1, 0.46, 1.1, 0.6, 0.02, 0x3a3a38);
  const [fx, fz] = F(0, 0); B.cyl(M.plain, fx, y + 0.8, fz, 0.36, 0.03, { c: 0x2a2a28, seg: 12 });
  lb(B, F, ry, M.metal, 0, y - 0.08, 0, 1.4, 0.08, 0.12, 0x555555);
}
export function vending(B, x, z, ry = 0, sign = M.sVend) {
  const F = fr(x, z, ry);
  lb(B, F, ry, M.gloss, 0, 0, 0, 1.0, 1.9, 0.8, sign === M.sVend ? 0x8a1a14 : 0x1a3a6a);
  lb(B, F, ry, sign, -0.12, 0.35, 0.405, 0.68, 1.45, 0.02, 0xffffff, { fit: true });
  lb(B, F, ry, M.gloss, 0.36, 0.7, 0.405, 0.2, 0.6, 0.02, 0x1a1a1a);
  col.obox(x, z, 1.0, 0.8, ry);
}
export function pump(B, x, z, ry = 0) {
  const F = fr(x, z, ry);
  lb(B, F, ry, M.car, 0, 0.18, 0, 0.9, 1.25, 0.5, 0xd8d6cc); lb(B, F, ry, M.car, 0, 1.43, 0, 0.96, 0.4, 0.56, 0xa5231a);
  for (const s of [-1, 1]) { lb(B, F, ry, M.gloss, 0, 0.95, s * 0.255, 0.6, 0.35, 0.02, 0x15181a); lb(B, F, ry, M.screen, -0.1, 1.08, s * 0.262, 0.3, 0.12, 0.01); lb(B, F, ry, M.rubber, 0.38, 0.5, s * 0.27, 0.07, 0.75, 0.05); }
  lb(B, F, ry, M.tubeGreen, 0, 1.83, 0, 0.9, 0.05, 0.5);
  col.obox(x, z, 0.9, 0.6, ry);
}
export function bench(B, x, z, ry = 0) {
  const F = fr(x, z, ry);
  for (let i = 0; i < 3; i++) lb(B, F, ry, M.wood, 0, 0.45, -0.15 + i * 0.15, 1.6, 0.04, 0.13, 0x7a5a3a);
  for (let i = 0; i < 2; i++) lb(B, F, ry, M.wood, 0, 0.6 + i * 0.16, -0.26, 1.6, 0.13, 0.04, 0x7a5a3a);
  for (const e of [-0.7, 0.7]) lb(B, F, ry, M.metal, e, 0, -0.05, 0.06, 0.45, 0.45, 0x2a2a2a);
  col.obox(x, z, 1.6, 0.5, ry);
}
export function picnic(B, x, z, ry = 0) {
  const F = fr(x, z, ry);
  lb(B, F, ry, M.wood, 0, 0.72, 0, 1.8, 0.05, 0.75, 0xa58a62);
  for (const s of [-1, 1]) { lb(B, F, ry, M.wood, 0, 0.42, s * 0.7, 1.8, 0.05, 0.28, 0xa58a62); for (const e of [-0.7, 0.7]) lb(B, F, ry, M.wood, e, 0, s * 0.38, 0.08, 0.74, 0.08, 0x8a7050, { rx: s * 0.45 }); }
  col.obox(x, z, 1.8, 1.6, ry);
}
export function sign(B, x, z, ry, mat, w = 0.75, h = 0.75, ph = 2.2) {
  const F = fr(x, z, ry);
  B.cyl(M.metal, x, 0, z, 0.04, ph + h, { c: 0x777777, seg: 6 });
  lb(B, F, ry, mat, 0, ph, 0.05, w, h, 0.03, 0xffffff, { fit: true });
  col.circle(x, z, 0.08);
}
export function trashBags(B, x, z, n = 3) {
  // matte, slumped bin bags with a tied knot (glossy black spheres read as a rendering glitch)
  for (let i = 0; i < n; i++) { const bx = x + rr(-0.5, 0.5), bz = z + rr(-0.5, 0.5), c = pick([0x2c3329, 0x353b31, 0x262c24, 0x3a3f3a]), w = rr(0.26, 0.36);
    B.sph(M.plain, bx, 0.17, bz, w, rr(0.17, 0.22), w * rr(0.8, 1.1), { c, ry: P() * 3 }); B.sph(M.plain, bx, 0.36, bz, w * 0.55, 0.12, w * 0.5, { c, ry: P() * 3 }); B.sph(M.plain, bx, 0.48, bz, 0.05, 0.06, 0.05, { c }); }
}
// ---------------------------------------------- vegetation (chunky voxel style)
const LEAF = [0x6f9a3a, 0x5a8a30, 0x7ea845, 0x4a7828, 0x8aae4c, 0x55803a];
let lobeG;
function lobes() { if (lobeG) return lobeG; lobeG = [];
  for (let v = 0; v < 3; v++) { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.16 * Math.sin(x * 5.1 + v * 2) * Math.sin(y * 4.3 + v) + 0.12 * Math.sin(z * 6.7 + x * 3 + v * 1.7) + 0.07 * Math.sin((x + y + z) * 11); p.setXYZ(i, x * n, y * n, z * n); } lobeG.push(g); }
  return lobeG; }
export function tree(B, x, z, s = 1) {
  const h = rr(2.4, 3.6) * s, G = lobes(), n = 2 + (P() * 3 | 0);
  B.cyl(M.bark, x, 0, z, 0.22 * s, h + 0.8 * s, { rTop: 0.14 * s, c: 0xb09a80, seg: 7 });
  for (let i = 0; i < n; i++) { const a = P() * 6.28, d = i ? rr(0.7, 1.5) * s : 0, r = (i ? rr(1.1, 1.7) : rr(1.7, 2.2)) * s, y = h + (i ? rr(0.2, 1.3) : 1.1) * s;
    B.add(M.leaves, G[i % 3], mat4(x + Math.cos(a) * d, y, z + Math.sin(a) * d, P() * 6, 0, 0, r, r * rr(0.62, 0.8), r), pick([0x4f7a2c, 0x5a8632, 0x466e28, 0x3c6224, 0x638c38]), 2); }
  B.add(M.leaves, G[1], mat4(x, h + 1.8 * s, z, P() * 6, 0, 0, 1.3 * s, 0.5 * s, 1.3 * s), pick([0x9cc050, 0x8ab444, 0xa8c85c]), 2);
  col.circle(x, z, 0.3 * s);
}
export function bush(B, x, z, s = 1) {
  const n = 3 + (P() * 4 | 0), ry = P() * 3;
  for (let i = 0; i < n; i++) { const a = P() * 6.28, d = P() * 0.8 * s, w = rr(0.6, 1.2) * s; B.box(M.leaves, x + Math.cos(a) * d, 0, z + Math.sin(a) * d, w, rr(0.5, 1.2) * s, w, { ry, c: pick([0x4a6a2a, 0x3d5a24, 0x567a30, 0x33501e, 0x62803a]) }); }
}
// ---------------------------------------------- poles / wires / fences
export function pole(B, x, z, ry = 0, transformer = false) {
  B.cyl(M.wood, x, 0, z, 0.14, 8.6, { rTop: 0.1, c: 0x6a5642, seg: 8 });
  const F = fr(x, z, ry);
  lb(B, F, ry, M.wood, 0, 7.7, 0.12, 2.3, 0.11, 0.11, 0x5a4a38); lb(B, F, ry, M.wood, 0, 6.9, 0.12, 1.5, 0.1, 0.1, 0x5a4a38);
  for (const o of [-1.0, 0, 1.0]) { const [ix, iz] = F(o, 0.12); B.cyl(M.gloss, ix, 7.81, iz, 0.05, 0.14, { c: 0x4a6a6a, seg: 6 }); }
  if (transformer) { const [tx, tz] = F(0.42, 0); B.cyl(M.metal, tx, 5.6, tz, 0.3, 0.9, { c: 0x6a7072, seg: 10 }); }
  col.circle(x, z, 0.18);
  return [-1.0, 0, 1.0].map(o => { const [ix, iz] = F(o, 0.12); return V(ix, 7.95, iz); });
}
export function wire(B, a, b, sag = 0.9, th = 0.03) {
  const n = 7; let prev = a;
  for (let i = 1; i <= n; i++) { const t = i / n, p = new THREE.Vector3().lerpVectors(a, b, t); p.y -= Math.sin(t * Math.PI) * sag; B.beam(M.rubber, prev, p, th); prev = p; }
}
export function chainFence(B, x0, z0, x1, z1, h = 2.0, collide = true) {
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), n = Math.max(1, Math.round(len / 3));
  for (let i = 0; i <= n; i++) B.cyl(M.metal, x0 + dx * i / n, 0, z0 + dz * i / n, 0.04, h + 0.08, { c: 0x8a8d8a, seg: 6 });
  B.box(M.fence, (x0 + x1) / 2, 0.05, (z0 + z1) / 2, len, h - 0.05, 0.012, { ry });
  B.box(M.metal, (x0 + x1) / 2, h, (z0 + z1) / 2, len, 0.04, 0.04, { ry, c: 0x8a8d8a });
  if (collide) { const k = Math.ceil(len / 0.5); for (let i = 0; i <= k; i++) col.circle(x0 + dx * i / k, z0 + dz * i / k, 0.26); }
}
export function woodFence(B, x0, z0, x1, z1, h = 1.1, c = 0xb5ac98) {
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), n = Math.round(len / 0.22);
  for (let i = 0; i <= n; i++) { if (P() < 0.07) continue; const t = i / n; B.box(M.wood, x0 + dx * t, 0, z0 + dz * t, 0.14, h * rr(0.9, 1.03), 0.03, { ry, c, rz: P() < 0.08 ? rr(-0.25, 0.25) : 0 }); }
  for (const y of [0.3, h - 0.25]) B.box(M.wood, (x0 + x1) / 2, y, (z0 + z1) / 2, len, 0.08, 0.05, { ry, c: 0x9a927e });
  const k = Math.ceil(len / 0.5); for (let i = 0; i <= k; i++) col.circle(x0 + dx * i / k, z0 + dz * i / k, 0.26);
}
// ---------------------------------------------- vehicles
const carGeo = {};
function profile(pts, depth, bevel = 0.07) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, steps: 1 });
  g.translate(0, 0, -(depth - bevel * 2) / 2); return g;
}
const CARCOL = [0x8a8f92, 0xb8b4a8, 0x6a2a22, 0x2a3f5a, 0x3a4a3a, 0xc8c2b0, 0x4a4a4c, 0x9a7a3a];
export function car(B, x, z, ry, kind = 'sedan', o = {}) {
  const c = o.c ?? pick(CARCOL), tilt = o.tilt ?? rr(-0.02, 0.02), M0 = mat4(x, 0, z, ry, tilt, 0);
  const L = (lx, ly, lz, e = [0, 0, 0], s = [1, 1, 1]) => M0.clone().multiply(mat4(lx, ly, lz, e[1], e[0], e[2], s[0], s[1], s[2]));
  let len, wid = 1.78, wheelX, glassPts, r = 0.34;
  if (kind === 'sedan') {
    len = 4.5; wheelX = [-1.4, 1.42];
    carGeo.sedan ??= profile([[-2.2, 0.32], [-2.24, 0.72], [-2.1, 0.92], [-1.35, 0.97], [-0.8, 1.42], [0.6, 1.42], [1.2, 0.98], [2.08, 0.9], [2.24, 0.7], [2.2, 0.32]], wid);
    carGeo.sedanG ??= profile([[-1.22, 0.99], [-0.76, 1.37], [0.57, 1.37], [1.08, 0.99]], wid + 0.03, 0.02);
    B.add(M.car, carGeo.sedan, L(0, 0, 0), c, 1 / 2.2); B.add(M.carGlass, carGeo.sedanG, L(0, 0, 0));
    B.boxM(M.carGlass, L(0.93, 1.2, 0, [0, 0, -0.64]), 0.74, 0.03, wid - 0.3); B.boxM(M.carGlass, L(-1.1, 1.2, 0, [0, 0, 0.69]), 0.7, 0.03, wid - 0.3);
  } else { // pickup
    len = 5.3; wheelX = [-1.65, 1.7]; r = 0.4; wid = 1.9;
    carGeo.pickup ??= profile([[-2.62, 0.45], [-2.65, 1.08], [-0.5, 1.08], [-0.48, 1.72], [0.62, 1.72], [1.18, 1.14], [2.5, 1.06], [2.66, 0.85], [2.62, 0.45]], wid);
    carGeo.pickupG ??= profile([[-0.4, 1.16], [-0.4, 1.66], [0.58, 1.66], [1.04, 1.16]], wid + 0.03, 0.02);
    B.add(M.car, carGeo.pickup, L(0, 0, 0), c, 1 / 2.2); B.add(M.carGlass, carGeo.pickupG, L(0, 0, 0));
    B.boxM(M.carGlass, L(0.92, 1.44, 0, [0, 0, -0.8]), 0.78, 0.03, wid - 0.3);
    B.boxM(M.rubber, L(-1.55, 1.085, 0), 1.9, 0.01, wid - 0.25);
    B.boxM(M.metal, L(-0.52, 1.72, 0), 0.08, 0.35, wid - 0.2, { c: 0x222222 });
  }
  const flat = o.wreck ? (P() * 4 | 0) : -1; let wi = 0;
  for (const wx of wheelX) for (const s of [-1, 1]) {
    if (wi++ === flat && P() < 0.5) continue;
    B.add(M.rubber, cylG(), L(wx, r, s * (wid / 2 - 0.12), [Math.PI / 2, 0, 0], [r, 0.24, r]));
    B.add(M.metal, cylG(), L(wx, r, s * (wid / 2 - 0.02), [Math.PI / 2, 0, 0], [r * 0.55, 0.06, r * 0.55]), 0x8a8a8a);
  }
  const hy = kind === 'sedan' ? 0.72 : 0.88, dk = 0x15171a, HM = o.headMat ?? (o.lights ? M.head : M.gloss), TM = o.tailMat ?? (o.lights ? M.tail : M.gloss);
  // details: grille, plates, mirrors, door seams, handles, wheel arches, pillars
  B.boxM(M.metal, L(len / 2 + 0.005, hy - 0.03, 0), 0.05, 0.2, wid * 0.42, { c: dk }); B.boxM(M.metal, L(len / 2 + 0.03, hy + 0.08, 0), 0.02, 0.025, wid * 0.44, { c: 0xb0b0b0 });
  B.boxM(M.plain, L(len / 2 + 0.06, hy - 0.3, 0), 0.02, 0.11, 0.34, { c: 0xd8d4c4 }); B.boxM(M.plain, L(-len / 2 - 0.06, hy - 0.3, 0), 0.02, 0.11, 0.34, { c: 0xd8d4c4 });
  const cabX = kind === 'sedan' ? -0.1 : 0.1, belt = kind === 'sedan' ? 0.97 : 1.14;
  for (const s of [-1, 1]) {
    B.boxM(M.car, L(cabX + 0.82, belt + 0.06, s * (wid / 2 + 0.09)), 0.1, 0.1, 0.16, { c }); 
    for (const dx of kind === 'sedan' ? [-0.75, 0.05, 0.85] : [-0.42, 0.72]) B.boxM(M.plain, L(cabX + dx, belt - 0.3, s * (wid / 2 + 0.002)), 0.018, 0.56, 0.012, { c: dk });
    for (const dx of kind === 'sedan' ? [-0.6, 0.2] : [-0.3]) B.boxM(M.metal, L(cabX + dx + 0.5, belt - 0.1, s * (wid / 2 + 0.012)), 0.13, 0.025, 0.02, { c: 0x9a9a9a });
    B.boxM(M.car, L(cabX + (kind === 'sedan' ? -0.08 : 0.05), belt + 0.2, s * (wid / 2 - 0.045)), 0.08, 0.4, 0.035, { c });
    for (const wx of wheelX) B.add(M.rubber, cylG(), L(wx, r + 0.02, s * (wid / 2 - 0.05), [Math.PI / 2, 0, 0], [r + 0.09, 0.05, r + 0.09]), 0x101010);
    B.boxM(M.plain, L(0, 0.36, s * (wid / 2 - 0.02)), len * 0.58, 0.1, 0.04, { c: dk });
  }
  if (kind === 'pickup') { for (const s of [-1, 1]) B.boxM(M.car, L(-1.55, 1.12, s * (wid / 2 - 0.05)), 2.0, 0.1, 0.09, { c }); B.boxM(M.car, L(-2.6, 1.12, 0), 0.08, 0.1, wid - 0.1, { c }); B.boxM(M.metal, L(-0.52, 1.9, 0), 0.06, 0.05, wid - 0.3, { c: 0x222222 });
    if (o.rack) { B.boxM(M.metal, L(0.1, 1.76, 0), 0.5, 0.07, 1.1, { c: 0x1a1a1a }); for (const s of [-0.4, -0.13, 0.13, 0.4]) B.boxM(HM, L(0.36, 1.76, s), 0.03, 0.06, 0.2); } }
  else if (o.rack) { B.boxM(M.metal, L(-0.1, 1.47, 0), 1.2, 0.03, 1.3, { c: 0x2a2a2a }); B.boxM(M.plain, L(-0.1, 1.5, 0.1), 0.9, 0.22, 0.6, { c: 0x6a5a3a }); }
  B.boxM(M.metal, L(len / 2 - 0.02, hy - 0.32, 0), 0.14, 0.2, wid - 0.06, { c: 0x2a2a2a }); B.boxM(M.metal, L(-len / 2 + 0.02, hy - 0.32, 0), 0.14, 0.2, wid - 0.06, { c: 0x2a2a2a });
  for (const s of [-1, 1]) {
    B.boxM(HM, L(len / 2 - 0.02, hy, s * (wid / 2 - 0.32)), 0.06, 0.16, 0.36, { c: 0xd8d8d0 });
    B.boxM(TM, L(-len / 2 + 0.01, hy, s * (wid / 2 - 0.26)), 0.06, 0.14, 0.3, { c: 0x7a1410 });
  }
  if (o.hood) B.boxM(M.car, L(1.55, 1.25, 0, [0, 0, 0.9]), 1.0, 0.04, wid - 0.2, { c });
  if (!o.noCol) col.obox(x, z, len, wid, ry);
  return { x, z, ry, len, kind };
}
let _cyl; function cylG() { return _cyl ??= new THREE.CylinderGeometry(1, 1, 1, 14); }
export function truck(B, x, z, ry, kind = 'grain', o = {}) {
  const M0 = mat4(x, 0, z, ry);
  const L = (lx, ly, lz, e = [0, 0, 0], s = [1, 1, 1]) => M0.clone().multiply(mat4(lx, ly, lz, e[1], e[0], e[2], s[0], s[1], s[2]));
  const cabC = o.c ?? 0x9a3a22;
  // chassis
  B.boxM(M.metal, L(-0.6, 0.75, 0), 8.6, 0.25, 1.1, { c: 0x2a2a2a });
  // cab + hood
  B.boxM(M.car, L(2.75, 1.95, 0), 1.9, 1.9, 2.3, { c: cabC }); B.boxM(M.car, L(4.25, 1.55, 0), 1.5, 1.1, 2.0, { c: cabC });
  B.boxM(M.carGlass, L(3.72, 2.35, 0), 0.04, 0.8, 2.0); for (const s of [-1, 1]) B.boxM(M.carGlass, L(2.95, 2.35, s * 1.16), 1.1, 0.75, 0.03);
  B.boxM(M.metal, L(5.03, 1.45, 0), 0.06, 0.8, 1.4, { c: 0x999999 }); B.boxM(M.metal, L(5.1, 0.8, 0), 0.2, 0.3, 2.3, { c: 0x777777 });
  for (const s of [-1, 1]) { B.boxM(o.lights ? M.head : M.gloss, L(5.05, 1.3, s * 0.82), 0.06, 0.24, 0.3, { c: 0xd8d8d0 }); B.boxM(o.lights ? M.tail : M.gloss, L(-4.92, 1.0, s * 0.95), 0.06, 0.2, 0.3, { c: 0x7a1410 }); B.cyl; }
  B.add(M.metal, cylG(), L(2.0, 3.0, 1.05, [0, 0, 0], [0.09, 2.2, 0.09]), 0x777777);
  if (kind === 'grain') {
    B.boxM(M.corrug, L(-1.6, 2.1, 0), 6.4, 2.3, 2.5, { c: 0xb0b0aa });
    for (let i = 0; i < 9; i++) B.boxM(M.metal, L(-4.7 + i * 0.775, 2.1, 0), 0.08, 2.4, 2.58, { c: 0x77776f });
    B.boxM(M.soil, L(-1.6, 3.2, 0), 6.2, 0.22, 2.3, { c: 0xffe9a0 });
  } else {
    B.add(M.metal, cylG(), L(-1.6, 2.2, 0, [0, 0, Math.PI / 2], [1.22, 6.6, 1.22]), o.tc ?? 0xb9b4a4);
    for (const e of [-4.2, -1.6, 1.0]) B.add(M.metal, cylG(), L(e, 2.2, 0, [0, 0, Math.PI / 2], [1.26, 0.12, 1.26]), 0x6a6a66);
    B.boxM(M.car, L(-1.6, 1.0, 0), 6.4, 0.25, 2.3, { c: 0x8a2a1a });
  }
  for (const wx of [4.1, -2.6, -3.9]) for (const s of [-1, 1]) B.add(M.rubber, cylG(), L(wx, 0.52, s * 1.0, [Math.PI / 2, 0, 0], [0.52, wx > 0 ? 0.3 : 0.6, 0.52]));
  col.obox(x - Math.cos(ry) * 0.2, z + Math.sin(ry) * 0.2, 10, 2.5, ry);
}
export { GOODS, MEDS, BOOKS, mat4 };
