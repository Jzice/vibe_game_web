// Fixed-size light pool.
// three.js builds one shader branch per light, so a scene with dozens of point lights
// produces huge shaders (very slow to compile on Windows/ANGLE) and recompiles every
// material whenever the number of visible lights changes. We keep the real lamps as
// data only and drive a constant set of POOL point lights toward the lamps nearest the player.
import * as THREE from 'three';

const POOL = 8;

export function makeLightPool(scene, keep = []) {
  const keepSet = new Set(keep);
  const sources = [];
  const found = [];
  scene.traverse((o) => { if (o.isPointLight && !keepSet.has(o)) found.push(o); });
  scene.updateMatrixWorld(true);
  for (const l of found) {
    const parent = l.parent;
    const pos = new THREE.Vector3();
    l.getWorldPosition(pos);
    parent.remove(l);
    sources.push({ l, parent, pos });
  }
  const pool = [];
  for (let i = 0; i < POOL; i++) {
    const p = new THREE.PointLight(0xffffff, 0, 10, 1.8);
    scene.add(p);
    pool.push(p);
  }
  const visible = (o) => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  const cand = [];
  function update(focus) {
    cand.length = 0;
    for (const s of sources) {
      const l = s.l;
      if (!(l.intensity > 0.01) || !l.visible || !visible(s.parent)) continue;
      const d = s.pos.distanceTo(focus) - (l.distance || 20) * 0.35;
      cand.push([d, s]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < POOL; i++) {
      const p = pool[i], c = cand[i];
      if (!c) { p.intensity = 0; continue; }
      const l = c[1].l;
      p.position.copy(c[1].pos);
      p.color.copy(l.color);
      p.intensity = l.intensity;
      p.distance = l.distance;
      p.decay = l.decay;
    }
  }
  return { update, sources, pool };
}
