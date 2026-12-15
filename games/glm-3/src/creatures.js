// Creatures: GLTF animals + procedural aliens, with steering, eating, neighbour and visitor reactions.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js';
import { ALIEN_BUILDERS } from './aliens.js';
import { SPECIES } from './species.js';
import { glowTexture } from './textures.js';

const loader = new GLTFLoader();
const modelCache = new Map();
export function loadModel(name, onProgress) {
  if (modelCache.has(name)) return Promise.resolve(modelCache.get(name));
  return new Promise((res, rej) => {
    loader.load(`assets/models/${name}.glb`, g => { modelCache.set(name, g); res(g); }, ev => { if (onProgress && ev.total) onProgress(ev.loaded / ev.total); }, rej);
  }).catch(e => { console.warn('model failed', name, e); return null; });
}

// Bounds of a model as it will actually render: skinned vertices are pushed through the bones exactly the
// way the vertex shader does it (rest position → bone matrices → bind inverse → world), plain meshes
// through their geometry. `model` must be an un-parented root whose mixer is already at the wanted time.
const _rest = new THREE.Vector3(), _skinned = new THREE.Vector3();
export function skinnedBounds(model) {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3();
  model.traverse(o => {
    if (!o.isMesh) return;
    if (o.isSkinnedMesh) {
      const pos = o.geometry.attributes.position; const step = Math.max(1, Math.floor(pos.count / 500));
      for (let i = 0; i < pos.count; i += step) { _rest.fromBufferAttribute(pos, i); _skinned.copy(_rest); o.applyBoneTransform(i, _skinned); _skinned.applyMatrix4(o.matrixWorld); box.expandByPoint(_skinned); }
    } else {
      o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    }
  });
  return box;
}
// Largest height the model reaches over the clips it is sized by (sampled), in model units at scale 1.
// Idle-only normalization is not enough: a rearing or jumping clip can lift the animal far higher.
function maxClipHeight(mix, actions, names) {
  let h = 0;
  for (const n of names) {
    const a = actions[n]; if (!a) continue; const dur = a.getClip().duration;
    mix.stopAllAction(); a.reset().play();
    for (let k = 0; k <= 4; k++) {
      mix.update(k === 0 ? .0001 : dur / 4);
      const b = skinnedBounds(mix.getRoot()); const s = new THREE.Vector3(); b.getSize(s);
      if (isFinite(s.y) && s.y < 50) h = Math.max(h, s.y);
    }
  }
  mix.stopAllAction();
  return h;
}

export class Creature {
  constructor(enc, spec, opts) {
    this.enc = enc; this.spec = spec; this.kind = spec.kind; this.model = null; this.alien = null;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.heading = Math.random() * 6.28;
    this.state = 'idle'; this.timer = 1 + Math.random() * 3; this.target = new THREE.Vector3(); this.mood = 'idle';
    this.speed = spec.speed; this.mix = null; this.actions = {}; this.current = null; this.fade = 0;
    this.root = new THREE.Group(); enc.group.add(this.root);
    this.eatT = 0; this.alertT = 0; this.hunger = .4 + Math.random() * .5; this.callT = 3 + Math.random() * 12;
    this.headNode = null; this.scale = (opts.scale || 1) * (spec.scale || 1);
    this.animTime = Math.random() * 100; this.buildPhase = Math.random() * 6.28;
    this.collR = 1.0; this.reacting = false; this.reactTimer = 0;
    this.home = this.pickPoint(); this.pos.copy(this.home); this.target.copy(this.home);
  }
  // a spot inside the enclosure, biased towards the front (local +z faces the path) so the visitors see them
  pickPoint() {
    const e = this.enc; const m = 1.6;
    const bias = this.spec.roam === undefined ? .6 : this.spec.roam;
    return new THREE.Vector3((Math.random() - .5) * (e.w - m * 2), 0, e.hd - m - Math.pow(Math.random(), 1 + bias) * (e.d - m * 2));
  }
  async build() {
    const spec = this.spec; let idleName = 'Idle';
    if (this.kind === 'alien') {
      this.alien = ALIEN_BUILDERS[spec.builder]();
      this.root.add(this.alien.root);
      this.root.scale.setScalar(this.scale);
      this.collR = { glomp: 1.2, vela: .9, skitter: .8, tharn: 1.3, grumble: 1.1, nyx: .9, bloop: .6 }[spec.builder] || 1;
      this.headNode = this.alien.eyes || null;
    } else {
      const gltf = await loadModel(spec.model);
      if (!gltf) { this.root.visible = false; return this; }
      const model = skeletonClone(gltf.scene);
      model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) { o.material = o.material.clone(); o.material.metalness = 0; o.material.roughness = .85; } if (o.isSkinnedMesh) o.frustumCulled = false; } });
      // animation mixer with named actions
      this.mix = new THREE.AnimationMixer(model);
      this.actions = {};
      for (const clip of gltf.animations) {
        const name = clip.name.split('|').pop(); // "AnimalArmature|AnimalArmature|Idle" → "Idle"
        if (!this.actions[name] || clip.duration > this.actions[name].getClip().duration) this.actions[name] = this.mix.clipAction(clip);
      }
      // normalize: these rigs are tiny in bind pose and only reach real size once a clip drives the
      // bones, so measure the really-skinned vertices over every clip (a plain Box3 is useless).
      idleName = spec.idleAnims[0] || 'Idle';
      model.scale.setScalar(1); model.position.set(0, 0, 0);
      const targetH = { wolf: 1.1, deer: 1.9, fox: .8, husky: .85, alpaca: 1.6, snake: .75, cow: 1.6, horse: 1.9, sheep: .9, pig: .85, raccoon: .7, bunny: .7 }[spec.model] || 1;
      let maxH = maxClipHeight(this.mix, this.actions, [...spec.idleAnims, spec.walkAnim].filter(Boolean));
      if (!isFinite(maxH) || maxH < .001) maxH = 1;
      model.scale.setScalar(targetH / maxH);
      // ground it on the idle pose
      if (this.actions[idleName]) { this.actions[idleName].reset().play(); this.mix.update(.0001); }
      const b2 = skinnedBounds(model); model.position.y -= isFinite(b2.min.y) ? b2.min.y : 0;
      this.root.add(model); this.model = model;
      const size = new THREE.Vector3(); b2.getSize(size);
      this.collR = { wolf: .6, deer: .8, fox: .45, husky: .5, alpaca: .6, snake: .5, cow: .8, horse: .8, sheep: .45, pig: .45, raccoon: .4, bunny: .35 }[spec.model] || Math.max(.4, size.x * .45);
      // find a head-ish bone for look-at: prefer names containing 'head'/'neck' or the top-most bone
      const bones = []; model.traverse(o => { if (o.isBone) bones.push(o); });
      this.headNode = bones.find(b => /head/i.test(b.name)) || null;
      this.spineNode = bones.find(b => /spine|neck/i.test(b.name)) || null;
      this.forwardSign = 1;
    }
    this.current = idleName; this.play(idleName, .5);
    return this;
  }
  play(name, fade = .3) {
    if (!this.mix || !this.actions[name]) return false;
    if (this.current === name) return true;
    const next = this.actions[name];
    next.reset().fadeIn(fade).play();
    if (this.current && this.actions[this.current]) this.actions[this.current].fadeOut(fade);
    this.current = name; return true;
  }
  setMood(m, t = 2) { this.mood = m; this.moodT = t; }
  update(dt, t, ctx) {
    this.animTime += dt;
    // ---- state machine ----
    this.timer -= dt;
    const nearVisitor = ctx.visitor && this.pos.distanceTo(ctx.visitorLocal) < 9;
    const spec = this.spec;
    // hunger drives eating
    this.hunger += dt * (spec.kind === 'alien' ? .012 : .02);
    if (this.hunger > 1 && this.state !== 'eat') {
      this.state = 'eat'; this.timer = 5 + Math.random() * 5; this.eatT = 0;
      const trough = this.enc.inner.userData.trough;
      if (trough) { const p = this.enc.inner.localToWorld(new THREE.Vector3(trough.position.x + (Math.random() - .5) * 1.4, 0, trough.position.z + (Math.random() - .5) * 1.2)); const l = this.enc.group.worldToLocal(p); this.target.set(l.x, 0, l.z); this.state = 'wander'; this.timer = 9; this.eatWhenArrive = true; }
    }
    if (this.eatWhenArrive && this.pos.distanceTo(this.target) < .9) { this.eatWhenArrive = false; this.state = 'eat'; this.timer = 5 + Math.random() * 5; this.eatT = 0; }
    if (this.state === 'eat') {
      this.hunger = Math.max(0, this.hunger - dt * .25);
      this.eatT += dt;
      this.setMood(spec.kind === 'alien' ? 'eat' : 'eat', .3);
      if (this.timer <= 0) { this.state = 'wander'; this.timer = 3 + Math.random() * 6; this.pickTarget(); }
    } else if (this.state === 'idle') {
      this.vel.multiplyScalar(.9);
      if (this.timer <= 0) { this.state = Math.random() < .6 ? 'wander' : 'idle'; this.timer = this.state === 'wander' ? 4 + Math.random() * 6 : 2 + Math.random() * 4; if (this.state === 'wander') this.pickTarget(); }
    } else if (this.state === 'wander') {
      this.moveToward(this.target, dt, this.speed);
      if (this.timer <= 0 || this.pos.distanceTo(this.target) < .6) { this.state = 'idle'; this.timer = 2 + Math.random() * 5; }
    } else if (this.state === 'react') {
      // face the visitor, special animation
      this.faceTo(ctx.visitorLocal, dt, 4);
      this.reactTimer -= dt;
      if (this.reactTimer <= 0) { this.state = 'idle'; this.timer = 2; this.reacting = false; }
    } else if (this.state === 'flee') {
      this.moveToward(this.target, dt, spec.runSpeed);
      if (this.timer <= 0) { this.state = 'idle'; this.timer = 2; }
    }
    // visitor proximity reaction (cooldown)
    if (ctx.visitor && !this.reacting) {
      const d = this.pos.distanceTo(ctx.visitorLocal);
      if (d < 7 && Math.random() < dt * .9) this.startReact(ctx);
    }
    // sedentary aliens slowly turn to face the visitors at the rail (enclosure +z is the path side)
    if (this.alien && spec.faceFront && !this.reacting && (this.state === 'idle' || this.state === 'eat')) {
      const toVisitor = ctx.visitor && this.pos.distanceTo(ctx.visitorLocal) < 14 ? Math.atan2(ctx.visitorLocal.x - this.pos.x, ctx.visitorLocal.z - this.pos.z) : 0;
      let diff = toVisitor - this.heading;
      while (diff > Math.PI) diff -= 6.283; while (diff < -Math.PI) diff += 6.283;
      this.heading += diff * Math.min(1, dt * .8);
    }
    // sounds
    this.callT -= dt;
    if (this.callT <= 0) { this.callT = 8 + Math.random() * 20; if (ctx.sound) ctx.sound.creature(spec.sound, ctx.visitorDist || 0); }
    // ---- apply animation ----
    this.root.position.set(this.pos.x, this.pos.y, this.pos.z);
    this.root.rotation.y = this.heading;
    if (this.mix) {
      const moving = this.state === 'wander' || this.state === 'flee';
      const want = this.state === 'eat' ? spec.eatAnim : this.state === 'react' ? (spec.reactAnim || spec.idleAnims[0]) : moving ? (this.state === 'flee' ? (spec.runAnim || 'Gallop') : (spec.walkAnim || 'Walk')) : (this.mood === 'alert' ? spec.idleAnims[0] : spec.idleAnims[(Math.floor(t / 7) + this.buildPhase) % spec.idleAnims.length | 0]);
      this.play(want, .25);
      this.mix.update(dt);
    }
    if (this.alien) this.alien.animate(this.animTime, this.state === 'eat' ? 'eat' : this.state === 'react' ? this.alienMood() : (this.mood === 'alert' ? 'alert' : 'idle'), this.state === 'wander' || this.state === 'flee');
    // mood decay
    if (this.moodT !== undefined) { this.moodT -= dt; if (this.moodT <= 0) this.mood = 'idle'; }
  }
  alienMood() {
    // per species react flavour
    const b = this.spec.builder;
    if (this.state === 'eat') return 'eat';
    if (this.state === 'react') return { glomp: 'alert', vela: 'zap', skitter: 'shriek', tharn: 'speak', grumble: 'sneeze', nyx: 'pray', bloop: 'laugh' }[b] || 'alert';
    return 'idle';
  }
  pickTarget() { this.target.copy(this.pickPoint()); }
  goTo(localPos) { if (localPos) { this.target.copy(localPos); this.state = 'wander'; this.timer = 8; } }
  moveToward(target, dt, speed) {
    const dx = target.x - this.pos.x, dz = target.z - this.pos.z; const d = Math.hypot(dx, dz);
    if (d < .05) return;
    const desired = new THREE.Vector3(dx / d * speed, 0, dz / d * speed);
    // separation from neighbours
    const sep = new THREE.Vector3();
    for (const o of this.enc.animals) { if (o === this) continue; const dd = this.pos.distanceTo(o.pos); if (dd < (this.collR + o.collR) * 1.6 && dd > .01) { sep.addScaledVector(new THREE.Vector3().subVectors(this.pos, o.pos).normalize(), (1 - dd / ((this.collR + o.collR) * 1.6)) * 2); } }
    desired.add(sep);
    this.vel.lerp(desired, Math.min(1, dt * 4));
    this.pos.addScaledVector(this.vel, dt);
    // keep inside enclosure with a margin
    const m = Math.max(1, this.collR) + .8; const e = this.enc;
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, -e.hw + m, e.hw - m); this.pos.z = THREE.MathUtils.clamp(this.pos.z, -e.hd + m, e.hd - m);
    if (this.vel.lengthSq() > .01) { const want = Math.atan2(this.vel.x, this.vel.z); let diff = want - this.heading; while (diff > Math.PI) diff -= 6.283; while (diff < -Math.PI) diff += 6.283; this.heading += diff * Math.min(1, dt * 5); }
  }
  faceTo(p, dt, rate = 3) {
    const dx = p.x - this.pos.x, dz = p.z - this.pos.z; const want = Math.atan2(dx, dz);
    let diff = want - this.heading; while (diff > Math.PI) diff -= 6.283; while (diff < -Math.PI) diff += 6.283; this.heading += diff * Math.min(1, dt * rate);
  }
  startReact(ctx) {
    const spec = this.spec;
    this.reacting = true; this.state = 'react'; this.reactTimer = 2.5 + Math.random() * 1.5;
    // shy species run away, curious ones approach
    const shy = ['deer', 'bunny', 'snake', 'fox', 'raccoon', 'vela'].includes(spec.model || spec.builder);
    if (shy) { this.state = 'flee'; this.timer = 2.5; const away = new THREE.Vector3().subVectors(this.pos, ctx.visitorLocal).normalize(); this.target.copy(this.pos).addScaledVector(away, 5); this.pickTarget(); this.target.x = this.pos.x + away.x * 5; this.target.z = this.pos.z + away.z * 5; }
    else { this.setMood('alert', 2.5); }
    if (ctx.sound) ctx.sound.creature(spec.sound, ctx.visitorDist || 0);
    if (ctx.onReact) ctx.onReact(this);
  }
}

export function spawnAll(world, onProgress) {
  const list = [];
  const jobs = [];
  for (const enc of world.enclosures) {
    const spec = SPECIES[enc.sp];
    const n = spec.group;
    // pre-load models once
    if (spec.model && !modelCache.has(spec.model)) jobs.push(loadModel(spec.model, onProgress));
    for (let i = 0; i < n; i++) { const c = new Creature(enc, spec, { scale: .9 + Math.random() * .2 }); list.push(c); enc.animals.push(c); }
  }
  return Promise.all(jobs).then(async () => {
    for (const c of list) await c.build();
    return list;
  });
}
