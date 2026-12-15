// Cheap verlet ragdoll: 15 points + stick constraints in character space; the skeleton is posed from the sticks
import * as THREE from 'three';
const PTS = ['Hips', 'Neck', 'Head', 'UpperArmL', 'LowerArmL', 'FistL', 'UpperArmR', 'LowerArmR', 'FistR', 'UpperLegL', 'LowerLegL', 'FootL', 'UpperLegR', 'LowerLegR', 'FootR'];
const STICKS = [[0, 1], [1, 2], [1, 3], [1, 6], [3, 6], [0, 9], [0, 12], [9, 12], [3, 9], [6, 12], [3, 0], [6, 0], [9, 1], [12, 1], [3, 12], [6, 9], [2, 3], [2, 6],
  [3, 4], [4, 5], [6, 7], [7, 8], [9, 10], [10, 11], [12, 13], [13, 14]];
const LIMB = { UpperArmL: [3, 4], LowerArmL: [4, 5], FistL: [4, 5], UpperArmR: [6, 7], LowerArmR: [7, 8], FistR: [7, 8], UpperLegL: [9, 10], LowerLegL: [10, 11], FootL: [10, 11], UpperLegR: [12, 13], LowerLegR: [13, 14], FootR: [13, 14] };
const SPINE = ['Hips', 'Abdomen', 'Torso', 'Neck', 'Head'], ORDER = [...SPINE, 'UpperArmL', 'LowerArmL', 'FistL', 'UpperArmR', 'LowerArmR', 'FistR', 'UpperLegL', 'LowerLegL', 'FootL', 'UpperLegR', 'LowerLegR', 'FootR'];
const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Quaternion(), qp = new THREE.Quaternion(), qr = new THREE.Quaternion(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
export let active = 0;
function basis(p, out) { // spine frame from pelvis->neck (up) and shoulder line (right)
  a.set(p[3] - p[0], p[4] - p[1], p[5] - p[2]).normalize(); b.set(p[18] - p[9], p[19] - p[10], p[20] - p[11]); c.crossVectors(b, a).normalize(); b.crossVectors(a, c).normalize(); return out.makeBasis(b, a, c);
}
export function startRagdoll(r, impulse, rnd) {
  const root = r.root, n = PTS.length, p = new Float32Array(n * 3), o = new Float32Array(n * 3); root.updateMatrixWorld(true);
  for (let i = 0; i < n; i++) { const bn = r.bones[PTS[i]]; if (!bn) return null; root.worldToLocal(bn.getWorldPosition(v)); p.set([v.x, v.y, v.z], i * 3); }
  // impulse in character space: the higher the point, the harder it is pushed -> the body topples
  v.copy(impulse).applyQuaternion(root.getWorldQuaternion(q).invert());
  for (let i = 0; i < n; i++) { const k = 0.25 + 0.75 * Math.min(1, p[i * 3 + 1] / 1.5), j = 0.012; o[i * 3] = p[i * 3] - (v.x * k + (rnd() - 0.5) * 0.6) * 0.0167; o[i * 3 + 1] = p[i * 3 + 1] - (0.9 * k + rnd() * j) * 0.0167; o[i * 3 + 2] = p[i * 3 + 2] - (v.z * k + (rnd() - 0.5) * 0.6) * 0.0167; }
  const len = STICKS.map(([i, j]) => Math.hypot(p[i * 3] - p[j * 3], p[i * 3 + 1] - p[j * 3 + 1], p[i * 3 + 2] - p[j * 3 + 2]));
  // rest reference for posing: built from the rig's rest pose in the same character space
  const rp = new Float32Array(n * 3), keep = r.all.map((x) => [x.position.clone(), x.quaternion.clone()]);
  const rest = r.rest, R = { q: rest.q, dir: {}, m: new THREE.Matrix4() };
  for (const k in LIMB) if (rest.dir[k]) R.dir[k] = rest.dir[k]; R.dir.FistL = rest.dir.LowerArmL; R.dir.FistR = rest.dir.LowerArmR; R.dir.FootL = rest.dir.LowerLegL; R.dir.FootR = rest.dir.LowerLegR;
  for (let i = 0; i < n; i++) { const w = rest.pos[PTS[i]]; rp.set([w.x, w.y, w.z], i * 3); } basis(rp, R.m).invert();
  active++; return { p, o, len, R, t: 0, done: false };
}
export function stepRagdoll(r, g, dt) {
  if (g.done) return; const { p, o, len } = g, n = PTS.length, h = Math.min(dt, 0.033); g.t += dt;
  for (let i = 0; i < n * 3; i += 3) {
    const vx = (p[i] - o[i]) * 0.985, vy = (p[i + 1] - o[i + 1]) * 0.985, vz = (p[i + 2] - o[i + 2]) * 0.985; o[i] = p[i]; o[i + 1] = p[i + 1]; o[i + 2] = p[i + 2];
    p[i] += vx; p[i + 1] += vy - 15 * h * h; p[i + 2] += vz;
    const fl = i === 6 ? 0.13 : 0.09; if (p[i + 1] < fl) { p[i + 1] = fl; o[i] += (p[i] - o[i]) * 0.5; o[i + 2] += (p[i + 2] - o[i + 2]) * 0.5; o[i + 1] = fl; }
  }
  for (let it = 0; it < 5; it++) for (let s = 0; s < STICKS.length; s++) { const i = STICKS[s][0] * 3, j = STICKS[s][1] * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.hypot(dx, dy, dz) || 1e-4, k = (d - len[s]) / d * 0.5;
    p[i] += dx * k; p[i + 1] += dy * k; p[i + 2] += dz * k; p[j] -= dx * k; p[j + 1] -= dy * k; p[j + 2] -= dz * k; }
  pose(r, g);
  if (g.t > 3.2) { g.done = true; active--; }
}
function pose(r, g) {
  const { p, R } = g, root = r.root; root.updateWorldMatrix(true, false); root.getWorldQuaternion(qr);
  basis(p, m1).multiply(R.m); const qs = new THREE.Quaternion().setFromRotationMatrix(m1);
  const hb = r.bones.Hips; r.inner.position.copy(r.base); hb.parent.updateWorldMatrix(true, false); v.set(p[0], p[1], p[2]); root.localToWorld(v); hb.parent.worldToLocal(v); hb.position.copy(v);
  for (const k of ORDER) { const bn = r.bones[k]; if (!bn) continue;
    if (LIMB[k]) { const [i, j] = LIMB[k]; if (!R.dir[k]) continue; a.set(p[j * 3] - p[i * 3], p[j * 3 + 1] - p[i * 3 + 1], p[j * 3 + 2] - p[i * 3 + 2]).normalize(); q.setFromUnitVectors(R.dir[k], a); } else q.copy(qs);
    q.premultiply(qr).multiply(R.q[k]); bn.parent.updateWorldMatrix(true, false); bn.parent.getWorldQuaternion(qp); bn.quaternion.copy(qp.invert().multiply(q)); }
}
export function endRagdoll(g) { if (g && !g.done) { g.done = true; active--; } }
