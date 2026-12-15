// Pooled combat effects: muzzle flash sprite, shell casings, tracers / pellet streaks, impact puffs, blood decals.
// Every pool is one InstancedMesh (one draw call, hidden when empty); nothing is allocated per shot.
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color(), _d = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), FX = new THREE.Vector3(1, 0, 0);
function radial(stops) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [o, s] of stops) gr.addColorStop(o, s); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function pool(geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.visible = false; m.setColorAt(0, _c.set(1, 1, 1)); _m.makeScale(0, 0, 0); for (let i = 0; i < n; i++) m.setMatrixAt(i, _m); return m; }

export function makeFx(scene, col) {
  // ---- muzzle flash: additive star sprite (light comes from the shared muzzle point light)
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial([[0, 'rgba(255,250,220,1)'], [0.18, 'rgba(255,214,120,0.95)'], [0.45, 'rgba(255,140,40,0.35)'], [1, 'rgba(255,90,20,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false }));
  flash.visible = false; flash.renderOrder = 9; scene.add(flash); let flashT = 0, flashS = 1;
  // ---- casings
  const NC = 24, cas = pool(new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.8 }), NC); scene.add(cas);
  const C = Array.from({ length: NC }, () => ({ t: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), fy: 0, big: 0, bounced: 0, shell: false }));
  let ci = 0;
  // ---- tracers / pellet streaks (unit box stretched along +X)
  const NT = 12, tr = pool(new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false }), NT); tr.renderOrder = 9; scene.add(tr);
  const TR = Array.from({ length: NT }, () => ({ t: 0, life: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), w: 0.03, k: 1 })); let ti = 0;
  // ---- puffs (blood spray + dust)
  const NP = 64, pf = pool(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false, fog: false }), NP); pf.renderOrder = 7; scene.add(pf);
  const PF = Array.from({ length: NP }, () => ({ t: 0, life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), s0: 0, s1: 0, g: 0, fy: 0 })); let pi = 0;
  // ---- blood decals on the ground
  const ND = 40, dc = pool(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), ND); dc.renderOrder = 2; scene.add(dc);
  const DC = Array.from({ length: ND }, () => ({ on: false, x: 0, y: 0, z: 0, s: 1, sx: 1, r: 0, floor: 0 })); let di = 0, layerUnder = false;
  const putDecal = (i) => { const d = DC[i]; if (!d.on || (d.floor === 2) !== layerUnder) _m.makeScale(0, 0, 0); else { _q.setFromAxisAngle(UP, d.r); _m.compose(_p.set(d.x, d.y, d.z), _q, _s.set(d.s * d.sx, 1, d.s)); } dc.setMatrixAt(i, _m); };

  const api = {
    flash(pos, size = 1) { flash.position.copy(pos); flashS = size; flash.scale.setScalar(size); flash.material.rotation = Math.random() * 6.28; flash.visible = true; flashT = 0.055; },
    // type: 0 pistol (brass, small), 1 shotgun shell (red, big), 2 rifle (brass, long)
    casing(pos, right, type, fy) {
      const c = C[ci]; ci = (ci + 1) % NC; c.t = 2.2; c.p.copy(pos); c.v.copy(right).multiplyScalar(2.2 + Math.random() * 1.4); c.v.y = 2.4 + Math.random() * 1.2; c.v.x += (Math.random() - 0.5) * 0.8; c.v.z += (Math.random() - 0.5) * 0.8;
      c.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); c.w.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30); c.fy = fy; c.bounced = 0; c.type = type;
      cas.setColorAt((ci + NC - 1) % NC, _c.set(type === 1 ? 0xb3261c : 0xd8a840)); cas.instanceColor.needsUpdate = true; cas.visible = true;
    },
    tracer(a, b, w, life, k = 1) { const t = TR[ti]; ti = (ti + 1) % NT; t.a.copy(a); t.b.copy(b); t.w = w; t.t = t.life = life; t.k = k; tr.visible = true; },
    // kind: 'blood' | 'dust' | 'spark'
    puff(pos, dir, kind, n = 6, fy = 0) {
      for (let j = 0; j < n; j++) { const f = PF[pi]; const idx = pi; pi = (pi + 1) % NP; f.p.copy(pos); f.fy = fy;
        const blood = kind === 'blood', sp = blood ? 2.5 : kind === 'spark' ? 5 : 1.2; f.v.set((Math.random() - 0.5) * sp, (blood ? 0.5 : 0.8) + Math.random() * sp * 0.6, (Math.random() - 0.5) * sp); if (dir) f.v.addScaledVector(dir, sp * (0.4 + Math.random() * 0.8));
        f.t = f.life = blood ? 0.45 + Math.random() * 0.35 : kind === 'spark' ? 0.18 : 0.55 + Math.random() * 0.4; f.s0 = blood ? 0.05 + Math.random() * 0.05 : kind === 'spark' ? 0.025 : 0.07 + Math.random() * 0.07; f.s1 = blood ? f.s0 * 0.4 : kind === 'spark' ? 0.01 : f.s0 * 2.4; f.g = blood ? 9 : kind === 'spark' ? 6 : -0.4;
        pf.setColorAt(idx, kind === 'blood' ? _c.setRGB(0.32 + Math.random() * 0.12, 0.02, 0.02) : kind === 'spark' ? _c.setRGB(1, 0.75, 0.35) : _c.setRGB(0.42 * api.dim, 0.39 * api.dim, 0.35 * api.dim)); }
      pf.instanceColor.needsUpdate = true; pf.visible = true;
    },
    decal(x, y, z, s = 1, floor = 0) { const d = DC[di]; d.on = true; d.x = x; d.y = y + 0.035 + di * 0.0004; d.z = z; d.s = s * (0.35 + Math.random() * 0.45); d.sx = 0.6 + Math.random() * 0.9; d.r = Math.random() * 6.28; d.floor = floor;
      dc.setColorAt(di, _c.setRGB(0.2 + Math.random() * 0.1, 0.012, 0.01)); dc.instanceColor.needsUpdate = true; putDecal(di); di = (di + 1) % ND; dc.instanceMatrix.needsUpdate = true; dc.visible = true; },
    setLayer(under) { if (under === layerUnder) return; layerUnder = under; for (let i = 0; i < ND; i++) putDecal(i); dc.instanceMatrix.needsUpdate = true; },
    dim: 1, // dust is unlit: scaled by daylight so it never glows at night
    onLand: null, // (x, y, z, type) -> casing hit the ground (sound)
    update(dt) {
      if (flash.visible) { flashT -= dt; flash.scale.setScalar(flashS * (0.7 + Math.random() * 0.5)); if (flashT <= 0) flash.visible = false; }
      if (cas.visible) { let any = false;
        for (let i = 0; i < NC; i++) { const c = C[i]; if (c.t <= 0) continue; c.t -= dt; any = true;
          if (c.bounced < 3) { c.v.y -= 15 * dt; c.p.addScaledVector(c.v, dt); c.r.addScaledVector(c.w, dt);
            if (c.p.y < c.fy + 0.02) { c.p.y = c.fy + 0.02; if (c.v.y < -0.6) { api.onLand?.(c.p.x, c.p.y, c.p.z, c.type, c.bounced); c.v.y *= -0.35; c.v.x *= 0.5; c.v.z *= 0.5; c.w.multiplyScalar(0.5); c.bounced++; } else { c.v.set(0, 0, 0); c.bounced = 3; c.r.x = Math.PI / 2; } } }
          const L = c.type === 1 ? 0.07 : c.type === 2 ? 0.065 : 0.03, R = c.type === 1 ? 0.012 : c.type === 2 ? 0.0065 : 0.006, sc = c.t < 0.3 ? c.t / 0.3 : 1;
          _m.compose(c.p, _q.setFromEuler(_e.set(c.r.x, c.r.y, c.r.z)), _s.set(R * sc, L * sc, R * sc)); cas.setMatrixAt(i, _m); }
        cas.instanceMatrix.needsUpdate = true; cas.visible = any; }
      if (tr.visible) { let any = false;
        for (let i = 0; i < NT; i++) { const t = TR[i]; if (t.t <= 0) { if (t.life) { t.life = 0; tr.setMatrixAt(i, _m.makeScale(0, 0, 0)); } continue; } t.t -= dt; any = true; const f = Math.max(0, t.t / t.life);
          _d.subVectors(t.b, t.a); const L = _d.length(); _q.setFromUnitVectors(FX, _d.multiplyScalar(1 / Math.max(L, 1e-4))); _m.compose(t.a, _q, _s.set(L, t.w * (0.5 + f * 0.5), t.w * (0.5 + f * 0.5))); tr.setMatrixAt(i, _m);
          tr.setColorAt(i, _c.setRGB(4 * f * t.k, 2.6 * f * t.k, 1.1 * f * t.k)); }
        tr.instanceMatrix.needsUpdate = true; if (tr.instanceColor) tr.instanceColor.needsUpdate = true; tr.visible = any; }
      if (pf.visible) { let any = false;
        for (let i = 0; i < NP; i++) { const f = PF[i]; if (f.t <= 0) { if (f.life) { f.life = 0; pf.setMatrixAt(i, _m.makeScale(0, 0, 0)); } continue; } f.t -= dt; any = true; const k = 1 - Math.max(0, f.t) / f.life;
          f.v.y -= f.g * dt; f.v.multiplyScalar(Math.max(0, 1 - dt * 2.5)); f.p.addScaledVector(f.v, dt); if (f.p.y < f.fy + 0.03) { f.p.y = f.fy + 0.03; f.v.set(0, 0, 0); }
          const s = f.s0 + (f.s1 - f.s0) * k; _m.compose(f.p, _q.identity(), _s.set(s, s, s)); pf.setMatrixAt(i, _m); }
        pf.instanceMatrix.needsUpdate = true; pf.visible = any; }
    },
    // first solid box along a ray (bullets stop at walls); returns distance or Infinity
    wallHit(x, z, dx, dz, maxD, floor) { for (let d = 0.6; d < maxD; d += 0.5) if (col.blockedBox(x + dx * d, z + dz * d, floor)) return d; return Infinity; },
  };
  return api;
}
