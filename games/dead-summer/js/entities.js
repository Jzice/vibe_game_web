// Skinned characters: realistic CC-BY glTF bodies, own clips + live retarget from a CC0 clip set, hero gear frames, zombies
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { col } from './batch.js';
import { startRagdoll, stepRagdoll, endRagdoll, active as ragActive } from './ragdoll.js';
import * as RAG from './ragdoll.js';

// cool rim light on every character at night so silhouettes separate from the ground
export const rimU = { value: 0 };
export function addRim(m, k = 1) {
  m.onBeforeCompile = (sh) => { sh.uniforms.uRim = rimU; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRim;')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.2); totalEmissiveRadiance += vec3(0.30,0.44,0.78) * fr * uRim * ' + (0.3 * k).toFixed(3) + '; }'); };
  m.customProgramCacheKey = () => 'rim' + k; return m;
}
export const mk = (c, r = 0.85, m = 0, e = 0, ec = c) => { const mt = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: e ? ec : 0, emissiveIntensity: e }); return e ? mt : addRim(mt); };
export const G = {
  limb: new THREE.CapsuleGeometry(0.5, 1, 4, 12), box: new RoundedBoxGeometry(1, 1, 1, 3, 0.2), sph: new THREE.SphereGeometry(1, 16, 12), cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
  dome: new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
};
export function pt(parent, geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
export const FLOOR_H = 3.46, UG_Y = -4.76; export const floorY = (f) => f === 2 ? UG_Y : f * FLOOR_H;

// ------------------------------------------------------------------ model definitions
// own: clips shipped with the model; drv: clips retargeted live from the CC0 source rig
const ZDRV = { idle: 'Idle', walk: 'Walk', run: 'Run', attack: 'Punch', hit: 'RecieveHit', death: 'Death' };
const DEFS = {
  hero: { file: 'models/hero.glb', h: 1.8, own: { walk: 'walking' }, drv: { idle: 'Idle', run: 'Run', aim: 'Shoot_OneHanded', shoot: 'Shoot_OneHanded', swing: 'SwordSlash', hit: 'RecieveHit', death: 'Death' }, wts: 1 },
  z1: { file: 'models/z1.glb', h: 1.76, own: { walk: 'ANIMATION ZOMBIE' }, drv: ZDRV, wts: 1.5, hunch: 0.5 },
  z2: { file: 'models/z2.glb', h: 1.78, own: { idle: 'Idle', walk: 'Walk_InPlace', run: 'Run_InPlace', attack: 'Attack', death: 'FallingBack' }, drv: { hit: 'RecieveHit' }, wts: 1.6 },
  z3: { file: 'models/z3.glb', h: 1.84, own: { idle: 'Zombie_Idle', walk: 'Zombie_Walk_Root', attack: 'Zombie_Skill' }, drv: { run: 'Run', hit: 'RecieveHit', death: 'Death' }, wts: 1.5 },
  z6: { file: 'models/z6.glb', h: 1.8, own: { idle: '4458695856128_TempMotion' }, drv: ZDRV, wts: 1, hunch: 1 },
  z8: { file: 'models/z8.glb', h: 1.66, own: { walk: 'Animation', idle: 'Animation' }, drv: {}, wts: 1.3, crawler: true },
};
const SRC = 'chars/Casual2_Male.gltf';
const R = (s) => s.replace('Left', 'Right').replace(/^L(Arm|Leg|Thigh|Calf|Foot)/, 'R$1').replace(/^L_/, 'R_').replace(/L$/, 'R');
const CAN = { Hips: ['Hips', 'Pelvis', 'Hip'], Abdomen: ['Spine', 'Spine01', 'Spine1', 'Abdomen'], Torso: ['Spine2', 'Spine02', 'Torso'], Neck: ['Neck', 'NeckTwist01'], Head: ['Head'] };
for (const [k, a] of Object.entries({ UpperArmL: ['LeftArm', 'LArmUpperarm', 'L_Upperarm', 'UpperArmL'], LowerArmL: ['LeftForeArm', 'LArmForearm', 'L_Forearm', 'LowerArmL'], FistL: ['LeftHand', 'LArmPalm', 'L_Hand', 'FistL'],
  UpperLegL: ['LeftUpLeg', 'LLegThigh', 'LThigh', 'L_Thigh', 'UpperLegL'], LowerLegL: ['LeftLeg', 'LLegCalf', 'LCalf', 'L_Calf', 'LowerLegL'], FootL: ['LeftFoot', 'LLegFoot', 'LFoot', 'L_Foot', 'FootL'] })) { CAN[k] = a; CAN[R(k)] = a.map(R); }
const ORDER = Object.keys(CAN), CHILD = { UpperArmL: 'LowerArmL', LowerArmL: 'FistL', UpperLegL: 'LowerLegL', LowerLegL: 'FootL', UpperArmR: 'LowerArmR', LowerArmR: 'FistR', UpperLegR: 'LowerLegR', LowerLegR: 'FootR' };
const AFROM = { FistL: 'LowerArmL', FistR: 'LowerArmR', FootL: 'LowerLegL', FootR: 'LowerLegR' };
const norm = (n) => n.replace(/^mixamorig:?/, '').replace(/^Base_?Human/, '').replace(/^CC_Base_/, '').replace(/_\d+$/, '');

const lib = {}, cache = {};
export async function loadChars() {
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
  await Promise.all([['src', SRC], ...Object.entries(DEFS).map(([k, d]) => [k, d.file])].map(async ([k, f]) => { lib[k] = await L.loadAsync('./assets/' + f); }));
  cache.src = makeDriver().rest;
}
function collect(scene) {
  const all = [], by = {}, bones = {}, meshes = [];
  scene.traverse((n) => { if (n.isBone) { all.push(n); (by[norm(n.name)] ??= n); } if (n.isSkinnedMesh) meshes.push(n); });
  for (const k of ORDER) for (const alt of CAN[k]) if (by[alt]) { bones[k] = by[alt]; break; }
  return { all, bones, meshes };
}
// bind pose where it is usable; rigs whose bind space differs from the node hierarchy (scaled armatures) keep their authored pose
function bindPose(meshes, b, all, root) {
  const save = all.map((n) => [n.position.clone(), n.quaternion.clone(), n.scale.clone()]), span = () => { root.updateMatrixWorld(true); return b.Head.getWorldPosition(V()).distanceTo(b.Hips.getWorldPosition(V())); };
  const before = span(), seen = new Set(); for (const m of meshes) if (!seen.has(m.skeleton)) { seen.add(m.skeleton); m.skeleton.pose(); }
  const k = span() / before; if (!(k > 0.6 && k < 1.6)) all.forEach((n, i) => { n.position.copy(save[i][0]); n.quaternion.copy(save[i][1]); n.scale.copy(save[i][2]); });
}
function facingYaw(b, root) { root.updateMatrixWorld(true); const l = b.UpperArmL.getWorldPosition(V()).sub(b.UpperArmR.getWorldPosition(V())), f = l.cross(new THREE.Vector3(0, 1, 0)); return -Math.atan2(f.x, f.z); }
function restOf(b, root) {
  root.updateMatrixWorld(true); const q = {}, qi = {}, dir = {};
  for (const k of ORDER) if (b[k]) { q[k] = b[k].getWorldQuaternion(Q()); qi[k] = q[k].clone().invert(); }
  for (const k in CHILD) if (b[k] && b[CHILD[k]]) dir[k] = b[CHILD[k]].getWorldPosition(V()).sub(b[k].getWorldPosition(V())).normalize();
  const pos = {}; for (const k of ORDER) if (b[k]) pos[k] = b[k].getWorldPosition(V());
  return { q, qi, dir, pos, hip: b.Hips.getWorldPosition(V()) };
}
// hidden CC0 rig whose mixer provides the motion for retargeted states
function makeDriver() {
  const scene = skClone(lib.src.scene), wrap = new THREE.Group(); wrap.add(scene);
  const { all, bones, meshes } = collect(scene); bindPose(meshes, bones, all, wrap); wrap.rotation.y = facingYaw(bones, wrap);
  const d = { wrap, bones, mixer: new THREE.AnimationMixer(scene), acts: {} };
  d.rest = cache.src ?? restOf(bones, wrap);
  for (const c of lib.src.animations) d.acts[c.name] = d.mixer.clipAction(c);
  return d;
}

export function makeRig(key, opt = {}) {
  const def = DEFS[key], src = lib[key], scene = skClone(src.scene), root = new THREE.Group(), inner = new THREE.Group(); inner.add(scene); root.add(inner);
  const { all, bones, meshes } = collect(scene), mats = {};
  for (const m of meshes) { // plain, cheap, non-glossy materials (drops spec/ior extensions that render white)
    const o = m.material, n = new THREE.MeshStandardMaterial({ map: o.map, color: o.color, roughness: 0.82, metalness: 0, side: o.side, name: o.name.replace(/\.\d+$/, '') });
    if (o.transparent || o.alphaTest > 0) n.alphaTest = 0.45; if (/Eyelash|Moisture|Occlusion|Tearline|Cornea/i.test(o.name)) m.visible = false;
    addRim(n); m.material = n; mats[n.name] = n; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  }
  bindPose(meshes, bones, all, root);
  const c = cache[key] ??= (() => {
    const yaw = facingYaw(bones, root); inner.rotation.y = yaw; root.updateMatrixWorld(true);
    let lo = 1e9, hi = -1e9; const v = V();
    for (const m of meshes) { m.skeleton.update(); const n = m.geometry.attributes.position.count; for (let i = 0; i < n; i += 5) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } }
    const hp = bones.Hips.getWorldPosition(V()); return { yaw, lo, hi, hx: hp.x, hz: hp.z };
  })();
  const S = (opt.h ?? def.h) / (c.hi - c.lo);
  inner.rotation.y = c.yaw; inner.scale.setScalar(S); inner.position.set(-c.hx * S, -c.lo * S, -c.hz * S); root.updateMatrixWorld(true);
  const r = { key, def, root, inner, scene, bones, all, mats, meshes, mixer: new THREE.AnimationMixer(scene), acts: {}, act: null, sys: null, state: null, busy: 0, blend: 0, phase: Math.random() * 6, slots: {}, reach: 0.15, mat: {} };
  for (const cl of src.animations) r.acts[cl.name] = r.mixer.clipAction(cl);
  r.rest = restOf(bones, root); r.base = inner.position.clone();
  if (Object.keys(def.drv).length) {
    r.drv = makeDriver(); const s = r.drv.rest, aq = r.rest.aq = {}, A = {};
    for (const k of ORDER) if (bones[k]) { A[k] = r.rest.dir[k] && s.dir[k] ? Q().setFromUnitVectors(r.rest.dir[k], s.dir[k]) : Q(); }
    for (const k of ORDER) if (bones[k]) aq[k] = (A[AFROM[k]] ?? A[k]).clone().multiply(r.rest.q[k]);
    r.rest.hipK = r.rest.hip.y / s.hip.y;
  }
  r.snap = all.map(() => Q()); r.pure = all.map(() => Q());
  return r;
}
const _qs = Q(), _qp = Q(), _qr = Q(), _qt = Q(), _v = V(), _v2 = V();
function retarget(r) {
  const d = r.drv, s = d.rest, t = r.rest; d.wrap.updateMatrixWorld(true); r.root.updateWorldMatrix(true, false); r.root.getWorldQuaternion(_qr);
  for (const k of ORDER) {
    const sb = d.bones[k], tb = r.bones[k]; if (!sb || !tb) continue;
    sb.getWorldQuaternion(_qs).multiply(s.qi[k]); _qt.copy(_qr).multiply(_qs).multiply(t.aq[k]);
    tb.parent.updateWorldMatrix(true, false); tb.parent.getWorldQuaternion(_qp); tb.quaternion.copy(_qp.invert().multiply(_qt));
  }
  const hb = r.bones.Hips; d.bones.Hips.getWorldPosition(_v).sub(s.hip).multiplyScalar(t.hipK).add(t.hip); r.inner.position.copy(r.base);
  hb.parent.updateWorldMatrix(true, false); r.root.localToWorld(_v); hb.parent.worldToLocal(_v); hb.position.copy(_v);
}
function lockHips(r) { // remove root motion of the model's own clips
  const hb = r.bones.Hips; r.inner.position.copy(r.base); r.root.updateWorldMatrix(true, false); hb.updateWorldMatrix(true, false);
  r.root.worldToLocal(hb.getWorldPosition(_v)); r.inner.position.x -= _v.x - r.rest.hip.x; r.inner.position.z -= _v.z - r.rest.hip.z;
}
let HARD = false;
export function play(r, state, { once = false, clamp = false, ts = 1, fade = 0.18 } = {}) {
  if (!once && r.state === state) { r.act.timeScale = ts; return true; }
  const on = r.def.own[state], dn = r.def.drv[state]; let act, sys;
  if (on && r.acts[on]) { act = r.acts[on]; sys = 'own'; } else if (dn && r.drv?.acts[dn]) { act = r.drv.acts[dn]; sys = 'drv'; } else return false;
  if (!HARD && r.sys) { for (let i = 0; i < r.all.length; i++) r.snap[i].copy(r.blend > 0 ? r.all[i].quaternion : r.all[i].quaternion); r.blend = r.blendDur = fade; r.first = true; } else r.blend = 0;
  r.act?.stop(); act.reset(); act.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); act.clampWhenFinished = clamp; act.timeScale = ts; act.play();
  r.act = act; r.sys = sys; r.state = state; r.busy = once ? (clamp ? Infinity : act.getClip().duration / Math.max(ts, 0.01) - 0.1) : 0;
  return true;
}
export function tick(r, dt) {
  const bl = r.blend > 0, A = r.all;
  if (bl && !r.first) for (let i = 0; i < A.length; i++) A[i].quaternion.copy(r.pure[i]);
  if (r.sys === 'own') { r.mixer.update(dt); lockHips(r); } else if (r.sys === 'drv') { r.drv.mixer.update(dt); retarget(r); }
  if (bl) { r.first = false; r.blend -= dt; const k = 1 - Math.max(0, r.blend) / r.blendDur, e = k * k * (3 - 2 * k); for (let i = 0; i < A.length; i++) { r.pure[i].copy(A[i].quaternion); A[i].quaternion.slerpQuaternions(r.snap[i], r.pure[i], e); } }
}
export function pose(r, state, t) { HARD = true; r.state = null; play(r, state, { ts: 0 }); r.act.time = t; tick(r, 0); HARD = false; r.root.updateMatrixWorld(true); }
// world-aligned attachment frame at a point of the bind pose, parented to a bone so it follows the deformation
function frame(r, bone, pos, sx = 1, sy = sx, sz = sx) { const g = new THREE.Group(); g.position.copy(pos); g.scale.set(sx, sy, sz); r.root.add(g); g.updateMatrixWorld(true); r.bones[bone].attach(g); return g; }
const _q = Q(), _pw = Q(), _rw = Q(), _ax = V(), AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1), AY = new THREE.Vector3(0, 1, 0);
function rotW(r, bone, axis, ang) { // rotate a bone about an axis given in character space
  const b = r.bones[bone]; if (!b) return; b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_pw); r.root.getWorldQuaternion(_rw);
  _ax.copy(axis).applyQuaternion(_rw).applyQuaternion(_pw.invert()).normalize(); _q.setFromAxisAngle(_ax, ang); b.quaternion.premultiply(_q);
}
const bp = (r, n) => r.bones[n].getWorldPosition(V());

// ------------------------------------------------------------------ hero
export function makeHuman() {
  const h = makeRig('hero'); h.hero = true;
  const top = h.mats.Wolf3D_Outfit_Top, bot = h.mats.Wolf3D_Outfit_Bottom; if (bot) { bot.map = null; bot.color.set(0xa8946a); } if (h.mats.Wolf3D_Outfit_Footwear) h.mats.Wolf3D_Outfit_Footwear.color.set(0xa8866a);
  h.mat = { shirt: top ?? new THREE.MeshStandardMaterial(), skin: new THREE.MeshStandardMaterial(), fore: new THREE.MeshStandardMaterial() };
  h.hairMesh = h.meshes.find((m) => /Hair/.test(m.material.name)); const gl = h.meshes.find((m) => /Glasses/.test(m.material.name)); if (gl) gl.visible = false;
  const head = bp(h, 'Head'), hips = bp(h, 'Hips'), shL = bp(h, 'UpperArmL'), headH = h.def.h - head.y, hs = headH / 0.235;
  const hf = frame(h, 'Head', head.clone().add(new THREE.Vector3(0, headH * 0.47, 0.015)), hs);
  h.slots.HEAD = new THREE.Group(); h.slots.FACE = new THREE.Group(); hf.add(h.slots.HEAD, h.slots.FACE);
  const sT = (shL.y - hips.y) / 0.5, sX = Math.abs(shL.x) / 0.215;
  const tf = frame(h, 'Torso', new THREE.Vector3(0, hips.y, hips.z - 0.005), sX, sT, sX * 1.04); h.torsoF = tf;
  for (const s of ['BODY', 'VEST', 'BACK']) { h.slots[s] = new THREE.Group(); tf.add(h.slots[s]); }
  return h;
}
// hero-only fixed kit: bandana, knee pads, holster, headlamp, hand weapons
export function dressHero(h, addKit) {
  const dark = mk(0x1c2530), pad = mk(0x25272a, 0.6), leather = mk(0x3a2a1c, 0.7);
  const nk = frame(h, 'Neck', bp(h, 'Neck').add(new THREE.Vector3(0, 0.035, 0)));
  pt(nk, G.cyl, dark, 0, 0, 0.008, 0.066, 0.06, 0.072); pt(nk, G.box, dark, 0, -0.055, 0.065, 0.085, 0.085, 0.018, 0.35, 0, Math.PI / 4);
  for (const sd of ['L', 'R']) {
    const knee = bp(h, 'LowerLeg' + sd), hip = bp(h, 'UpperLeg' + sd), kf = frame(h, 'LowerLeg' + sd, knee);
    pt(kf, G.limb, pad, 0, -0.01, 0.04, 0.105, 0.075, 0.075); pt(kf, G.box, pad, 0, -0.01, 0, 0.125, 0.03, 0.13);
    if (sd === 'R') { const tfm = frame(h, 'UpperLegR', hip); pt(tfm, G.box, leather, -0.085, -0.2, 0.01, 0.045, 0.19, 0.11); h.holsterGun = pt(tfm, G.box, mk(0x151517, 0.4, 0.6), -0.1, -0.13, 0.02, 0.032, 0.12, 0.065); pt(tfm, G.box, leather, -0.01, -0.1, 0, 0.17, 0.028, 0.18); }
    h['hand' + sd] = frame(h, 'Fist' + sd, bp(h, 'Fist' + sd));
  }
  pt(h.torsoF, G.box, mk(0x202224, 0.5), 0.13, 0.5, 0.15, 0.06, 0.06, 0.05); h.lens = pt(h.torsoF, G.cyl, mk(0x222222, 0.4, 0, 6, 0xfff2d0), 0.13, 0.5, 0.18, 0.024, 0.02, 0.024, Math.PI / 2);
  const cb = new THREE.Group(); h.handR.add(cb); h.crowbar = cb; const red = mk(0xb5281e, 0.45, 0.5);
  pt(cb, G.cyl, red, 0, 0, 0.3, 0.02, 0.82, 0.02, Math.PI / 2); pt(cb, G.box, red, 0, -0.05, 0.71, 0.036, 0.14, 0.036); pt(cb, G.box, red, 0, 0.02, -0.12, 0.032, 0.07, 0.032);
  const gun = new THREE.Group(); h.handR.add(gun); h.gun = gun; gun.visible = false; const gm = mk(0x1a1a1c, 0.4, 0.6);
  pt(gun, G.box, gm, 0, 0.03, 0.09, 0.035, 0.05, 0.22); pt(gun, G.box, gm, 0, -0.03, 0, 0.035, 0.12, 0.05, 0.2);
  // orient + seat the hand weapons from real poses: crowbar forward at rest, barrel forward when aiming; grip sits past the wrist
  const fit = (state, t, obj, dir) => { pose(h, state, t); const qh = h.handR.getWorldQuaternion(Q()).invert(); obj.quaternion.copy(qh.clone().multiply(Q().setFromUnitVectors(AZ, dir.normalize())));
    const w = bp(h, 'FistR'), e = bp(h, 'LowerArmR'); obj.position.copy(w.sub(e).normalize().multiplyScalar(0.085).applyQuaternion(qh)); };
  fit('idle', 0.01, cb, new THREE.Vector3(0.05, 0.35, 0.95)); fit('aim', 0.1, gun, new THREE.Vector3(0, 0, 1));
  h.weap = { crowbar: cb, pistol: gun }; addKit?.(h, fit);
  h.state = null; h.act?.stop(); h.sys = null; h.root.updateMatrixWorld(true);
}
export function animateHuman(h, dt, speed, mode) {
  HARD = dt === 0;
  if (mode === 'zombie') return animateZombie(h, dt, speed);
  const moving = speed > 0.05, run = speed > 4.2, sw = h.swing ?? 0;
  if (h.dead) { if (!h._dead) { h._dead = true; play(h, 'death', { once: true, clamp: true }); } }
  else {
    if (h._dead) { h._dead = false; h.busy = 0; h.state = null; }
    if (sw > 0 && !h._sw) play(h, 'swing', { once: true, ts: h.swingTs ?? 2.3, fade: 0.07 });
    else if (h.fire) play(h, 'shoot', { once: true, ts: 1.6, fade: 0.04 });
    else if (h.hitF && h.busy <= 0) play(h, 'hit', { once: true, ts: 1.4, fade: 0.06 });
    h._sw = sw > 0; h.fire = false; h.hitF = false; h.busy -= dt;
    if (h.busy <= 0) {
      if (moving) play(h, run ? 'run' : 'walk', { ts: (h.reverse ? -1 : 1) * (run ? speed / 5.2 : speed / 1.45 * h.def.wts) }); // reverse = backpedal
      else if (h.aiming) { play(h, 'aim', { ts: 0 }); h.act.time = 0.1; }
      else play(h, 'idle');
    }
  }
  if (HARD && moving && h.act) h.act.time = (h.phase % 1) * h.act.getClip().duration;
  for (const n of ARMS) { const b = h.bones[n], u = b.userData; if (u.out && b.quaternion.equals(u.out)) b.quaternion.copy(u.anim); }
  tick(h, dt);
  // upper body aims independently of the legs
  for (const n of ARMS) { const u = h.bones[n].userData; (u.anim ??= Q()).copy(h.bones[n].quaternion); }
  for (const n of ['Abdomen', 'Torso']) { if (h.twist && !h.dead) rotW(h, n, AY, h.twist * 0.48); }
  // two-handed long guns: support arm up to the fore-end; reload: weapon dips, support hand comes in
  if (!h.dead && !(h.swing > 0) && (h.twoHand || h.reloadK > 0)) { const k = h.reloadK || 0, w = h.twoHand ? 1 : 0;
    rotW(h, 'UpperArmL', AX, -0.95 * w - 0.5 * k); rotW(h, 'UpperArmL', AY, -0.55 * w - 0.3 * k); rotW(h, 'LowerArmL', AY, -0.5 * w - 0.4 * k);
    if (k > 0) { rotW(h, 'UpperArmR', AX, 0.55 * k); rotW(h, 'LowerArmR', AY, 0.45 * k); } }
  for (const n of ARMS) { const u = h.bones[n].userData; (u.out ??= Q()).copy(h.bones[n].quaternion); }
}
const ARMS = ['Abdomen', 'Torso', 'UpperArmL', 'LowerArmL', 'UpperArmR', 'LowerArmR'];
function animateZombie(h, dt, speed) {
  if (h.rag) return;
  const cr = h.def.crawler;
  if (h.dead) { if (!h._dead) { h._dead = true; if (!play(h, 'death', { once: true, clamp: true, ts: 1.3, fade: 0.1 }) && h.act) h.act.timeScale = 0; } }
  else {
    if (h._dead) { h._dead = false; h.busy = 0; h.state = null; }
    if (h.attack) play(h, 'attack', { once: true, ts: 1.2, fade: 0.1 }); else if (h.hitF && h.busy <= 0) play(h, 'hit', { once: true, ts: 1.3, fade: 0.06 });
    h.attack = false; h.hitF = false; h.busy -= dt;
    if (h.busy <= 0) { if (speed > 2.6 && play(h, 'run', { ts: h.sys === 'own' || h.def.own.run ? 1.15 : 0.95, fade: 0.2 })) { /* sprinting at the light */ } else if (speed > 0.05) play(h, 'walk', { ts: (0.4 + Math.min(speed, 2.2) * 0.42) * h.def.wts * (speed > 2.6 ? 1.5 : 1), fade: 0.3 }); else play(h, 'idle', { ts: cr ? 0 : 0.8, fade: 0.3 }); }
  }
  if (HARD && h.act && !h.dead) h.act.time = (h.phase % 1) * h.act.getClip().duration;
  tick(h, dt);
  if (!h.dead && h.sys === 'drv' && h.state === 'run' && !h.def.hunch) rotW(h, 'Abdomen', AX, 0.3);
  if (!h.dead && h.sys === 'drv' && h.def.hunch) { // hunched shamble + reaching arms on top of the retargeted clip
    const k = h.reach, u = h.def.hunch, w = Math.sin(h.phase + performance.now() * 0.002);
    rotW(h, 'Abdomen', AX, (0.2 + w * 0.03) * u); rotW(h, 'Torso', AX, 0.28 * u); rotW(h, 'Neck', AX, -0.1 * u); rotW(h, 'Head', AZ, 0.2 * h.tilt);
    rotW(h, 'UpperArmL', AX, -1.0 * k - 0.1); rotW(h, 'UpperArmR', AX, -1.2 * k - 0.1);
  }
}

// faint see-through silhouette (drawn only where the hero is hidden behind something)
const silMat = new THREE.MeshBasicMaterial({ color: 0xffd9a6, transparent: true, opacity: 0.4, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false, toneMapped: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
export function refreshSilhouette(h) {
  const list = []; h.root.traverse((m) => { if (m.isMesh && !m.userData.sil) list.push(m); });
  for (const m of list) {
    const mt = m.material; if (!mt.stencilWrite) { mt.stencilWrite = true; mt.stencilRef = 1; mt.stencilFunc = THREE.AlwaysStencilFunc; mt.stencilZPass = THREE.ReplaceStencilOp; mt.needsUpdate = true; }
    if (m.userData.hasSil) continue; m.userData.hasSil = true;
    let s; if (m.isSkinnedMesh) { s = new THREE.SkinnedMesh(m.geometry, silMat); s.bind(m.skeleton, m.bindMatrix); s.frustumCulled = false; m.parent.add(s); } else { s = new THREE.Mesh(m.geometry, silMat); m.add(s); }
    s.userData.sil = true; s.renderOrder = 20;
  }
}

// ------------------------------------------------------------------ zombies
const _c = new THREE.Color();
export const events = [];
// is this zombie inside the lit headlamp cone (or right next to the lit pool) with a clear line of sight?
function seesBeam(z, pl, dist, dx, dz) {
  const b = pl.beam; if (!b || dist < 0.01) return false; const ax = pl.aimX, az = pl.aimZ, along = -(dx * ax + dz * az); let hit = false;
  if (dist < b.range * 0.92 && along / dist > Math.cos(b.ang * 0.95)) hit = true;
  else if (along > 0) { const L = Math.min(b.range * 0.45, b.lead), px = pl.p.x + ax * L - z.p.x, pz = pl.p.z + az * L - z.p.z; hit = px * px + pz * pz < 16; }
  if (!hit) return false;
  const n = Math.ceil(dist / 0.8); for (let i = 1; i < n - 1; i++) { const t = i / n; if (col.blockedBox(pl.p.x - dx * t, pl.p.z - dz * t, z.floor)) return false; }
  return true;
}
const ALL = [];
export class Zombie {
  constructor(scene, x, z, rnd, type = 'z2', floor = 0) {
    const h = this.h = makeRig(type, { h: DEFS[type].h * (0.94 + rnd() * 0.1) }); this.type = type; this.crawler = !!h.def.crawler; this.floor = floor;
    h.tilt = rnd() < 0.5 ? 1 : -1;
    const v = 0.72 + rnd() * 0.3, hue = rnd(); _c.setRGB(v * (0.92 + 0.16 * hue), v * (0.94 + 0.1 * rnd()), v * (1.08 - 0.16 * hue)); // random tint so crowds don't look cloned
    if (type === 'z6') _c.multiplyScalar(0.42); if (type === 'z1') _c.multiplyScalar(0.9);
    for (const m of h.meshes) m.material.color.multiply(_c);
    this.p = h.root.position; this.p.set(x, floorY(floor), z); this.home = new THREE.Vector3(x, 0, z);
    this.hp = this.maxHp = this.crawler ? 60 : 100; this.state = this.crawler ? 'lie' : 'wander'; this.tgt = new THREE.Vector3(x, 0, z); this.wait = rnd() * 4; this.face = rnd() * 6.28; h.root.rotation.y = this.face; this.atkCd = 0; this.dead = 0; this.knock = new THREE.Vector3(); this.rnd = rnd; this.speed = 0; this.alert = 0; this.react = 0; this.lose = 0; this.seeT = rnd() * 0.25; this.seen = false; this.heardT = 0; this.voice = (this.crawler ? 0.72 : 0.82) + Math.random() * 0.4; this.gT = 2 + Math.random() * 8; ALL.push(this);
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.07), new THREE.MeshBasicMaterial({ color: 0xd02a1e, depthTest: false, transparent: true, toneMapped: false })); bar.position.y = this.crawler ? 0.9 : 2.15; bar.visible = false; bar.renderOrder = 10; this.bar = bar; h.root.add(bar);
    scene.add(h.root);
  }
  alarm() { // caught by the light: snap toward it, groan, wake the ones nearby
    this.react = 0.4; this.state = 'chase'; events.push(['shriek', this.p.x, this.p.y + 1.5, this.p.z, this.voice]);
    for (const o of ALL) { if (o === this || o.dead || o.floor !== this.floor || o.alert > 0) continue; const ex = o.p.x - this.p.x, ez = o.p.z - this.p.z; if (ex * ex + ez * ez < 36) { o.alert = 3.5; o.react = 0.5 + this.rnd() * 0.35; o.state = 'chase'; } }
  }
  // a loud noise (gunshot) at x,z: everyone in range on this floor turns and sprints toward it; returns true if this one newly woke up
  hear(x, z, r, floor) {
    if (this.dead || floor !== this.floor) return false; const dx = x - this.p.x, dz = z - this.p.z; if (dx * dx + dz * dz > r * r) return false;
    const fresh = this.state !== 'chase'; this.state = 'chase'; this.alert = Math.max(this.alert, 4.5); this.heardT = 10; if (fresh) this.react = 0.15 + this.rnd() * 0.45; return fresh;
  }
  hit(dmg, dir, kb = 4.5) {
    if (this.dead) return; this.hp -= dmg; this.knock.copy(dir).multiplyScalar(this.crawler ? kb * 0.3 : kb); this.hitT = 2.5; this.spin = (this.rnd() - 0.5) * 2.4; this.state = 'chase'; this.h.hitF = true;
    if (this.hp <= 0) { this.dead = 0.001; this.bar.visible = false; this.h.dead = true; this.deadT = 0; if (!this._fell) { this._fell = true; events.push(['exhale', this.p.x, this.p.y + 1.2, this.p.z, this.voice, 0.05], ['fall', this.p.x, this.p.y + 0.3, this.p.z, 1, 0.5]); } // one landing per body
      if (RAG.active < 6) { const g = startRagdoll(this.h, this.knock, this.rnd); if (g) { this.h.rag = g; this.h.act?.stop(); this.h.sys = null; this.h.state = null; this.h.blend = 0; } } }
  }
  update(dt, player, camQuat, frozen) {
    const h = this.h; this.p.y = floorY(this.floor); this.hitT = (this.hitT || 0) - dt;
    if (this.dead && h.rag) { if (!frozen || h.rag.t < 9) stepRagdoll(h, h.rag, frozen ? 0 : dt); this.deadT = (this.deadT || 0) + dt; if (this.deadT > 60) { endRagdoll(h.rag); h.rag = null; this.dead = 0; this.deadT = 0; this._fell = false; this.hp = this.maxHp; h.dead = false; h._dead = false; this.p.x = this.home.x; this.p.z = this.home.z; this.state = this.crawler ? 'lie' : 'wander'; } return; }
    if (this.dead) {
      if (this.dead < 1) { h.root.rotation.y += (this.spin || 0) * dt * (1 - this.dead); this.dead = Math.min(1, this.dead + dt * 1.2); this.p.x += this.knock.x * dt; this.p.z += this.knock.z * dt; this.knock.multiplyScalar(Math.max(0, 1 - dt * 5)); }
      animateHuman(h, frozen ? 0 : dt, 0, 'zombie');
      this.deadT = (this.deadT || 0) + dt;
      if (this.deadT > 75) { this.dead = 0; this.deadT = 0; this._fell = false; this.hp = this.maxHp; h.dead = false; this.p.x = this.home.x; this.p.z = this.home.z; this.state = this.crawler ? 'lie' : 'wander'; }
      return;
    }
    if (frozen) { animateHuman(h, 0, this.speed, 'zombie'); return; }
    const dx = player.p.x - this.p.x, dz = player.p.z - this.p.z, same = player.floor === this.floor, dist = same ? Math.hypot(dx, dz) : 1e3; this.heardT -= dt;
    const sense = this.crawler ? 6.5 : 7 + (player.gear?.noise ?? 0) * 0.8 + (player.driving ? 8 : 0);
    this.seeT -= dt; if (this.seeT <= 0) { this.seeT = 0.15 + this.rnd() * 0.1; this.seen = same && !player.dead && !!player.lit && seesBeam(this, player, dist, dx, dz); }
    if (this.seen) { if (this.alert <= 0) this.alarm(); this.alert = 3.5; } else this.alert -= dt;
    const hot = this.alert > 0; this.react -= dt;
    if (this.state === 'lie') { this.speed = 0; if (dist < sense && !player.dead) this.state = 'chase'; }
    else if (this.state === 'wander') {
      if (dist < sense && !player.dead) this.state = 'chase';
      this.wait -= dt;
      const tx = this.tgt.x - this.p.x, tz = this.tgt.z - this.p.z, td = Math.hypot(tx, tz);
      if (td < 0.4 || this.wait < -9) { if (this.wait < 0) { this.wait = 1.5 + this.rnd() * 5; const a = this.rnd() * 6.28, r = 2 + this.rnd() * 7; this.tgt.set(this.home.x + Math.cos(a) * r, 0, this.home.z + Math.sin(a) * r); } this.speed = 0; }
      else if (this.wait < 0) { this.face = Math.atan2(tx, tz); this.speed = 0.55; }
      else this.speed = 0;
    } else {
      if (!hot && dist > 9 && this.heardT <= 0) this.lose += dt; else this.lose = 0; // light off / out of sight: they lose you after a few seconds
      if (this.heardT > 0 && dist > 9) this.alert = Math.max(this.alert, 0.5); // still running at the gunshot
      if (dist > (this.heardT > 0 ? 60 : 36) || player.dead || this.lose > 3) { this.lose = 0; this.state = this.crawler ? 'lie' : 'wander'; this.home.x = this.p.x; this.home.z = this.p.z; this.tgt.copy(this.home).setY(0); }
      this.face = Math.atan2(dx, dz); this.speed = this.react > 0 ? 0 : dist > (this.crawler ? 1.25 : 1.05) ? (this.crawler ? (hot ? 1.3 : 0.75) : (hot ? 3.7 : 1.75)) : 0;
      this.atkCd -= dt;
      if (dist < 1.4 && this.atkCd <= 0 && !player.driving) { this.atkCd = 1.2; h.attack = true; player.hurt(this.crawler ? 6 : 9); events.push(['growl', this.p.x, this.p.y + 1.4, this.p.z, this.voice]); }
    }
    h.reach += ((this.state === 'chase' ? 1 : 0.15) - h.reach) * Math.min(1, dt * 4);
    let d = this.face - h.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); h.root.rotation.y += d * Math.min(1, dt * (this.crawler ? 2.5 : this.react > 0 ? 11 : 5));
    this.p.x += (Math.sin(h.root.rotation.y) * this.speed + this.knock.x) * dt; this.p.z += (Math.cos(h.root.rotation.y) * this.speed + this.knock.z) * dt;
    this.knock.multiplyScalar(Math.max(0, 1 - dt * 7));
    col.resolve(this.p, 0.34, this.floor);
    animateHuman(h, dt, this.speed, 'zombie');
    if (this.bar.visible) { this.bar.quaternion.copy(h.root.quaternion).invert().multiply(camQuat); this.bar.scale.x = Math.max(0.02, this.hp / this.maxHp); }
  }
}
