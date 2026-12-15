// Weapons: stats, ammo types and code-built models (each weapon = 1-2 merged meshes)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, mk } from './entities.js';

// melee: dmg per hit, kb = knockback, swing = total swing time, hitAt = remaining time when the blow lands, reach / arc (dot) of the hit cone,
//        wear = durability lost per hit, ts = animation speed
// firearms: mag size, ammo type, dmg per pellet, cycle = time between shots (pump / bolt), reload = time (per shell for the shotgun),
//           alert = radius (m) in which zombies hear the shot, shake = camera shake
export const WEAPONS = {
  crowbar: { name: 'CROWBAR', melee: true, dmg: 40, kb: 4.5, swing: 0.42, hitAt: 0.24, reach: 2.0, arc: 0.35, wear: 0.6, ts: 2.3, shake: 0.05, metal: true },
  bat: { name: 'BASEBALL BAT', melee: true, dmg: 50, kb: 9.5, swing: 0.62, hitAt: 0.34, reach: 2.3, arc: 0.25, wear: 0.9, ts: 1.55, shake: 0.13, metal: false },
  machete: { name: 'MACHETE', melee: true, dmg: 36, kb: 2.2, swing: 0.29, hitAt: 0.17, reach: 1.9, arc: 0.4, wear: 0.75, ts: 3.2, shake: 0.03, metal: true },
  pistol: { name: 'PISTOL', ammo: '9mm', mag: 7, dmg: 55, pellets: 1, spread: 0.012, range: 30, kb: 4.5, cycle: 0.28, reload: 1.4, alert: 25, shake: 0.14, flash: 160, slot: 2 },
  shotgun: { name: 'PUMP SHOTGUN', ammo: '12ga', mag: 6, dmg: 19, pellets: 8, spread: 0.17, range: 15, kb: 10, cycle: 0.95, reload: 0.55, perShell: true, alert: 30, shake: 0.5, flash: 320, slot: 3 },
  rifle: { name: 'HUNTING RIFLE', ammo: '308', mag: 5, dmg: 150, pellets: 1, spread: 0.003, range: 62, kb: 7.5, cycle: 1.75, reload: 2.6, alert: 40, shake: 0.32, flash: 240, tracer: true, pierce: 2, slot: 4 },
};
export const AMMO = { '9mm': { name: '9MM', item: '9MM ROUNDS', w: 0.012 }, '12ga': { name: '12 GA', item: '12-GAUGE SHELLS', w: 0.04 }, '308': { name: '.308', item: '.308 ROUNDS', w: 0.025 } };
export const FIREARMS = ['pistol', 'shotgun', 'rifle'], MELEE = ['crowbar', 'bat', 'machete'];

const T = new THREE.Object3D();
// parts: [geometry, material, x, y, z, sx, sy, sz, rx, ry, rz] -> one mesh per material
function merged(parent, parts) {
  const by = new Map();
  for (const [geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0] of parts) {
    T.position.set(x, y, z); T.scale.set(sx, sy, sz); T.rotation.set(rx, ry, rz); T.updateMatrix();
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(T.matrix); if (!by.has(mat)) by.set(mat, []); by.get(mat).push(g);
  }
  for (const [mat, gs] of by) { const m = new THREE.Mesh(mergeGeometries(gs), mat); m.castShadow = true; parent.add(m); }
  return parent;
}
const H = Math.PI / 2;
// all models: grip at the origin, business end along +Z
export function weaponModel(id) {
  const g = new THREE.Group();
  if (id === 'bat') {
    const wood = mk(0xc89a5c, 0.6), tape = mk(0x1c1c1e, 0.9);
    merged(g, [[new THREE.CylinderGeometry(0.036, 0.019, 0.52, 12), wood, 0, 0, 0.5, 1, 1, 1, H], [new THREE.CylinderGeometry(0.018, 0.016, 0.3, 10), wood, 0, 0, 0.1, 1, 1, 1, H],
      [G.sph, wood, 0, 0, 0.76, 0.036, 0.036, 0.02], [new THREE.CylinderGeometry(0.019, 0.019, 0.2, 10), tape, 0, 0, 0.02, 1, 1, 1, H], [new THREE.CylinderGeometry(0.03, 0.03, 0.025, 12), tape, 0, 0, -0.1, 1, 1, 1, H]]);
  } else if (id === 'machete') {
    const steel = mk(0xb8bcc0, 0.3, 0.85), grip = mk(0x231a14, 0.8);
    merged(g, [[G.box, steel, 0, 0.012, 0.34, 0.006, 0.05, 0.44], [G.box, steel, 0, 0.022, 0.585, 0.006, 0.07, 0.07, 0.5], [G.box, steel, 0, -0.012, 0.6, 0.006, 0.03, 0.06, -0.4],
      [G.box, grip, 0, 0, 0.0, 0.024, 0.036, 0.19], [G.box, grip, 0, 0, 0.1, 0.03, 0.06, 0.02]]);
  } else if (id === 'shotgun') {
    const m = mk(0x1c1d20, 0.45, 0.6), wood = mk(0x6a4126, 0.55);
    merged(g, [[G.box, m, 0, 0.035, 0.07, 0.045, 0.075, 0.24], [G.cyl, m, 0, 0.055, 0.46, 0.013, 0.6, 0.013, H], [G.cyl, m, 0, 0.025, 0.37, 0.012, 0.42, 0.012, H],
      [G.box, wood, 0, 0.022, 0.36, 0.05, 0.045, 0.17], [G.box, wood, 0, -0.03, -0.05, 0.035, 0.11, 0.05, 0.25], [G.box, wood, 0, 0.0, -0.24, 0.042, 0.1, 0.34, 0.1], [G.box, m, 0, 0.0, -0.415, 0.044, 0.11, 0.02, 0.1]]);
  } else if (id === 'rifle') {
    const m = mk(0x222326, 0.4, 0.65), wood = mk(0x7a4a2a, 0.5);
    merged(g, [[G.box, m, 0, 0.045, 0.08, 0.034, 0.05, 0.2], [G.cyl, m, 0, 0.05, 0.5, 0.01, 0.72, 0.01, H], [G.cyl, m, 0, 0.11, 0.1, 0.02, 0.32, 0.02, H], [G.cyl, m, 0, 0.11, 0.27, 0.026, 0.05, 0.026, H], [G.cyl, m, 0, 0.11, -0.07, 0.024, 0.05, 0.024, H],
      [G.box, m, 0, 0.085, 0.06, 0.012, 0.04, 0.012], [G.box, m, 0, 0.085, 0.14, 0.012, 0.04, 0.012], [G.cyl, m, 0.035, 0.05, 0.0, 0.008, 0.06, 0.008, 0, 0, H], [G.sph, m, 0.065, 0.05, 0.0, 0.014, 0.014, 0.014],
      [G.box, wood, 0, 0.02, 0.3, 0.04, 0.05, 0.42], [G.box, wood, 0, -0.025, -0.03, 0.034, 0.1, 0.06, 0.3], [G.box, wood, 0, 0.0, -0.25, 0.042, 0.11, 0.38, 0.12]]);
  }
  return g;
}
// loot model: the weapon lying flat on the ground
export function weaponPickup(id) { const g = new THREE.Group(), m = weaponModel(id); m.rotation.set(0, 0, H); m.position.y = 0.04; g.add(m); g.traverse((o) => { if (o.isMesh) o.castShadow = false; }); return g; }
// hand-held copies seated on the hero's right hand (fit = entities.dressHero's pose-based fitter)
export function addWeapons(h, fit) {
  for (const id of ['bat', 'machete', 'shotgun', 'rifle']) { const m = weaponModel(id); m.visible = false; h.handR.add(m); h.weap[id] = m; }
  fit('idle', 0.01, h.weap.bat, new THREE.Vector3(0.05, 0.4, 0.92)); fit('idle', 0.01, h.weap.machete, new THREE.Vector3(0.05, 0.3, 0.95));
  fit('aim', 0.1, h.weap.shotgun, new THREE.Vector3(0, 0.02, 1)); fit('aim', 0.1, h.weap.rifle, new THREE.Vector3(0, 0.02, 1));
  for (const id in h.weap) h.weap[id].userData.base = h.weap[id].position.clone();
}
