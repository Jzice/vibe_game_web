// Static geometry batcher: thousands of boxes/cylinders merged into one mesh per material
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color(), _nm = new THREE.Matrix3();
// face: normal axis/sign, u axis/sign, v axis/sign
const FACES = [
  [0, 1, 2, -1, 1, 1], [0, -1, 2, 1, 1, 1], [2, 1, 0, 1, 1, 1], [2, -1, 0, -1, 1, 1], [1, 1, 0, 1, 2, -1], [1, -1, 0, 1, 2, 1],
];
const QUAD = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const geoCache = new Map();

export class Batch {
  constructor() { this.by = new Map(); this.yOff = 0; }
  _b(mat) {
    let b = this.by.get(mat);
    if (!b) { b = { p: [], n: [], u: [], c: [], i: [] }; this.by.set(mat, b); }
    return b;
  }
  // box centred at x,z with bottom at y0
  box(mat, x, y0, z, w, h, d, o = {}) {
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y0 + h / 2, z);
    _m.compose(_p, _q, _s);
    return this.boxM(mat, _m, w, h, d, o);
  }
  boxM(mat, m, w, h, d, o = {}) {
    const b = this._b(mat), tile = mat.userData.tile || 2, hs = [w / 2, h / 2, d / 2], sz = [w, h, d];
    _c.set(o.c ?? 0xffffff); _nm.getNormalMatrix(m);
    const uo = o.fit ? 0 : (Math.abs(m.elements[12] * 0.37 + m.elements[14] * 0.61) % 1), vo = o.fit ? 0 : (Math.abs(m.elements[12] * 0.13 + m.elements[14] * 0.29) % 1);
    for (const f of FACES) {
      const base = b.p.length / 3, a = [0, 0, 0];
      if (o.skipBottom && f[0] === 1 && f[1] === -1) continue;
      for (const [su, sv] of QUAD) {
        a[f[0]] = f[1] * hs[f[0]]; a[f[2]] = su * f[3] * hs[f[2]]; a[f[4]] = sv * f[5] * hs[f[4]];
        _v.set(a[0], a[1], a[2]).applyMatrix4(m); b.p.push(_v.x, _v.y + this.yOff, _v.z);
        a[0] = a[1] = a[2] = 0; a[f[0]] = f[1]; _n.set(a[0], a[1], a[2]).applyMatrix3(_nm).normalize(); b.n.push(_n.x, _n.y, _n.z);
        if (o.fit) b.u.push((su + 1) / 2, (sv + 1) / 2); else b.u.push((su + 1) / 2 * sz[f[2]] / tile + uo, (sv + 1) / 2 * sz[f[4]] / tile + vo);
        b.c.push(_c.r, _c.g, _c.b);
      }
      b.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return this;
  }
  // arbitrary geometry with matrix
  add(mat, geo, m, c = 0xffffff, uvS = 1) {
    const b = this._b(mat), base = b.p.length / 3, pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv;
    _c.set(c); _nm.getNormalMatrix(m);
    for (let i = 0; i < pa.count; i++) {
      _v.fromBufferAttribute(pa, i).applyMatrix4(m); b.p.push(_v.x, _v.y + this.yOff, _v.z);
      _n.fromBufferAttribute(na, i).applyMatrix3(_nm).normalize(); b.n.push(_n.x, _n.y, _n.z);
      if (ua) b.u.push(ua.getX(i) * uvS, ua.getY(i) * uvS); else b.u.push(0, 0);
      b.c.push(_c.r, _c.g, _c.b);
    }
    if (geo.index) { const ia = geo.index; for (let i = 0; i < ia.count; i++) b.i.push(base + ia.getX(i)); }
    else for (let i = 0; i < pa.count; i++) b.i.push(base + i);
    return this;
  }
  cyl(mat, x, y0, z, r, h, o = {}) {
    const seg = o.seg || 12, key = 'c' + seg + '_' + (o.rTop ?? r) / r;
    let g = geoCache.get(key); if (!g) { g = new THREE.CylinderGeometry((o.rTop ?? r) / r, 1, 1, seg); geoCache.set(key, g); }
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); _q.setFromEuler(_e);
    const lift = (o.rx || o.rz) && !o.base ? 0 : h / 2;
    _p.set(x, y0 + lift, z); _m.compose(_p, _q, _v.set(r, h, r).clone());
    return this.add(mat, g, _m.clone(), o.c ?? 0xffffff, o.uv ?? 1);
  }
  sph(mat, x, y, z, rx, ry, rz, o = {}) {
    let g = geoCache.get('s' + (o.det ?? 1)); if (!g) { g = new THREE.IcosahedronGeometry(1, o.det ?? 1); geoCache.set('s' + (o.det ?? 1), g); }
    _e.set(0, o.ry || 0, 0); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, new THREE.Vector3(rx, ry, rz));
    return this.add(mat, g, _m.clone(), o.c ?? 0xffffff);
  }
  // line of box segments between two points (wires, pipes)
  beam(mat, a, b2, th, c, tw) {
    const dir = new THREE.Vector3().subVectors(b2, a), len = dir.length(); dir.normalize();
    _q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
    const m = new THREE.Matrix4().compose(new THREE.Vector3().addVectors(a, b2).multiplyScalar(0.5), _q, new THREE.Vector3(1, 1, 1));
    return this.boxM(mat, m, len, th, tw ?? th, { c });
  }
  build(parent, { cast = true, receive = true, clone = false, name = '' } = {}) {
    const out = [];
    for (const [mat, b] of this.by) {
      if (!b.i.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
      g.setIndex(b.i);
      const m = new THREE.Mesh(g, clone ? mat.clone() : mat);
      m.castShadow = cast && !mat.transparent && !mat.userData.noCast; m.receiveShadow = receive; m.name = name;
      parent.add(m); out.push(m);
    }
    this.by.clear();
    return out;
  }
}

// ---------------- collision ----------------
export const col = {
  sets: [{ boxes: [], circles: [] }, { boxes: [], circles: [] }, { boxes: [], circles: [] }], build: 0,
  get boxes() { return this.sets[this.build].boxes; }, get circles() { return this.sets[this.build].circles; },
  box(x0, z0, x1, z1) { this.boxes.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]); },
  rect(cx, cz, w, d) { this.box(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2); },
  // oriented box approximated by circles along its length
  obox(cx, cz, len, wid, ry) {
    const n = Math.max(1, Math.round(len / wid)), r = wid / 2 * 1.05;
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : (i / (n - 1) - 0.5) * (len - wid); this.circles.push([cx + Math.cos(ry) * t, cz - Math.sin(ry) * t, r]); }
  },
  circle(x, z, r) { this.circles.push([x, z, r]); },
  resolve(p, r, layer = 0) {
    const S = this.sets[layer];
    for (let it = 0; it < 2; it++) {
      for (const b of S.boxes) {
        if (p.x < b[0] - r || p.x > b[2] + r || p.z < b[1] - r || p.z > b[3] + r) continue;
        const cx = Math.max(b[0], Math.min(p.x, b[2])), cz = Math.max(b[1], Math.min(p.z, b[3]));
        let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
        if (d2 > r * r) continue;
        if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
        else { // inside: push out along smallest penetration
          const l = p.x - b[0], rr = b[2] - p.x, t = p.z - b[1], bb = b[3] - p.z, m = Math.min(l, rr, t, bb);
          if (m === l) p.x = b[0] - r; else if (m === rr) p.x = b[2] + r; else if (m === t) p.z = b[1] - r; else p.z = b[3] + r;
        }
      }
      for (const c of S.circles) {
        const dx = p.x - c[0], dz = p.z - c[1], rr = r + c[2], d2 = dx * dx + dz * dz;
        if (d2 < rr * rr && d2 > 1e-8) { const d = Math.sqrt(d2); p.x = c[0] + dx / d * rr; p.z = c[1] + dz / d * rr; }
      }
    }
  },
  blockedBox(x, z, layer = 0) { for (const b of this.sets[layer].boxes) if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) return true; return false; },
  blocked(x, z, r, layer = 0) {
    const S = this.sets[layer];
    for (const b of S.boxes) if (x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r) return true;
    for (const c of S.circles) { const dx = x - c[0], dz = z - c[1]; if (dx * dx + dz * dz < (r + c[2]) ** 2) return true; }
    return false;
  },
};
