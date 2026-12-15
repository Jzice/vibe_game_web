// Alien creatures — built from three.js primitives, each with its own body, animation and habits.
import * as THREE from 'three';
import { glowTexture, smokeTexture } from './textures.js';

const TAU = Math.PI * 2;
const MAT = {
  emissive: (color, intensity = 1.6, base = '#0a0a0a') => new THREE.MeshStandardMaterial({ color: base, emissive: color, emissiveIntensity: intensity, roughness: .4 }),
  skin: (color, rough = .55, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }),
};
function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; }
function glowSprite(color, size, opacity = .8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); return s;
}
// organic blob geometry with noise displacement
function blobGeo(radius, detail = 3, amp = .25, seed = 1) {
  const g = new THREE.IcosahedronGeometry(radius, detail);
  const p = g.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 3.1 + seed) * Math.cos(v.y * 2.7 + seed * 2) * Math.sin(v.z * 3.3 + seed * 3);
    v.multiplyScalar(1 + n * amp);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

/* =====================================================================
   1. GLOMP — a six-legged gelatinous grazing blob from the tide pools
      of Velskar-9. Eats rocks. Purrs when fed. Lures prey with sweet fog.
   ===================================================================== */
function buildGlomp() {
  const root = new THREE.Group();
  const teal = MAT.skin('#5ad1c4', .35, 0, { transparent: true, opacity: .85, emissive: '#1d6f6a', emissiveIntensity: .35 });
  const amber = MAT.skin('#ffb347', .5, 0, { emissive: '#ff8c1a', emissiveIntensity: .9 });
  const body = mesh(blobGeo(1.0, 3, .18, 3), teal, 0, .95, 0);
  body.scale.set(1.25, .8, 1.05);
  root.add(body);
  // glowing spots
  const spots = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const s = mesh(new THREE.SphereGeometry(.07 + Math.random() * .05, 8, 8), amber);
    const th = Math.random() * TAU, ph = Math.random() * Math.PI * .8;
    s.position.set(Math.cos(th) * Math.sin(ph) * 1.2, Math.cos(ph) * .78 + .95, Math.sin(th) * Math.sin(ph) * 1.0);
    spots.add(s);
  }
  root.add(spots);
  // six stubby legs
  const legs = [];
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1, k = (i / 2) | 0;
    const pivot = new THREE.Group(); pivot.position.set((k - 1) * .7, .55, side * .8); pivot.userData = { side, k };
    const leg = mesh(new THREE.CapsuleGeometry(.13, .45, 4, 8), teal, 0, -.2, 0);
    pivot.add(leg); root.add(pivot); legs.push(pivot);
  }
  // three eye stalks
  const eyes = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = -0.6 + i * 0.6;
    const stalk = mesh(new THREE.CylinderGeometry(.05, .07, .55, 6), teal, Math.sin(a) * .5, 1.6, Math.cos(a) * .7);
    stalk.rotation.x = -.4; stalk.rotation.z = -a * .5;
    const eye = mesh(new THREE.SphereGeometry(.17, 12, 12), MAT.skin('#fff6d5', .2), 0, .3, 0);
    const pupil = mesh(new THREE.SphereGeometry(.09, 10, 10), MAT.skin('#111', .2, 0, { emissive: '#ffb347', emissiveIntensity: .6 }), 0, .32, .1);
    const eg = new THREE.Group(); eg.add(eye, pupil); eg.position.y = .28; stalk.add(eg);
    eyes.add(stalk);
  }
  root.add(eyes);
  const mist = new THREE.Group();
  for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTexture(), color: '#ffc080', transparent: true, opacity: .25, depthWrite: false })); s.scale.setScalar(1.2 + Math.random()); s.position.set((Math.random() - .5) * 2, .4 + Math.random() * .8, (Math.random() - .5) * 2); mist.add(s); }
  root.add(mist);
  return {
    root, legs, eyes, spots, mist, body,
    animate(t, mood, moving) {
      const w = moving ? 1 : .25;
      legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 7 * w + i * 1.1) * .45 * w; l.rotation.z = l.userData.side * -.15; });
      body.scale.set(1.25 + Math.sin(t * 2.2) * .04, .8 + Math.sin(t * 2.2 + 1) * .05, 1.05 + Math.cos(t * 1.8) * .04);
      body.position.y = .95 + Math.sin(t * 2.2) * .04;
      eyes.children.forEach((e, i) => { e.rotation.z = Math.sin(t * .9 + i) * .18 - (i - 1) * .25; });
      spots.children.forEach((s, i) => { const k = (Math.sin(t * 2 + i * .7) + 1) / 2; s.material = (k > .5 ? s.material : s.material); s.scale.setScalar(.6 + k * .8); });
      mist.children.forEach((s, i) => { s.position.y = .4 + Math.sin(t * .7 + i) * .3 + .3; s.material.opacity = .12 + (Math.sin(t * .5 + i * 2) + 1) * .08; });
      if (mood === 'eat') { body.scale.y = .8 + Math.abs(Math.sin(t * 6)) * .12; }
      if (mood === 'alert') { body.position.y = .95 + Math.abs(Math.sin(t * 9)) * .1; }
    }
  };
}

/* =====================================================================
   2. VELA — a floating jellyfish-like filter feeder from the gas clouds
      of Ossia. Drinks lightning. Herds travel by wind. Ghost-light lure.
   ===================================================================== */
function buildVela() {
  const root = new THREE.Group();
  const bell = mesh(blobGeo(.8, 3, .08, 5), MAT.skin('#9ad9ff', .25, 0, { transparent: true, opacity: .7, emissive: '#4fb3ff', emissiveIntensity: .8, side: THREE.DoubleSide }), 0, 1.9, 0);
  bell.scale.set(1, .7, 1);
  root.add(bell);
  const core = mesh(new THREE.SphereGeometry(.3, 14, 14), MAT.emissive('#ffffff', 2.2), 0, 1.9, 0);
  root.add(core);
  const halo = glowSprite('#8ff3ff', 3, .5); halo.position.y = 1.9; root.add(halo);
  const tentacles = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU, r = .5;
    const pivot = new THREE.Group(); pivot.position.set(Math.cos(a) * r, 1.75, Math.sin(a) * r); pivot.userData.a = a;
    let parent = pivot;
    for (let k = 0; k < 6; k++) {
      const g = new THREE.Group(); g.position.y = k === 0 ? 0 : -.3;
      const s = mesh(new THREE.CapsuleGeometry(.06 - k * .007, .26, 3, 6), MAT.skin('#cfe8ff', .3, 0, { emissive: '#6bc4ff', emissiveIntensity: .7 - k * .08 }), 0, -.15, 0);
      g.add(s); parent.add(g); parent = g;
    }
    tentacles.push(pivot); root.add(pivot);
  }
  // small lightning arc between core and a tentacle
  const arc = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1, 4), MAT.emissive('#ffffff', 2));
  arc.visible = false; root.add(arc);
  return {
    root, bell, core, tentacles, halo, arc,
    animate(t, mood, moving) {
      const bob = Math.sin(t * 1.3) * .15;
      bell.position.y = 1.9 + bob; core.position.y = 1.9 + bob; halo.position.y = 1.9 + bob;
      const pulse = .92 + Math.sin(t * 2.4) * .1;
      bell.scale.set(pulse, .7 / pulse, pulse);
      tentacles.forEach((p, i) => { p.rotation.x = Math.sin(t * 1.4 + i) * .25; p.rotation.z = Math.cos(t * 1.1 + i * 1.3) * .3; });
      halo.material.opacity = .35 + (Math.sin(t * 2.4) + 1) * .12;
      core.scale.setScalar(.9 + (Math.sin(t * 5) + 1) * .08);
      if (mood === 'alert') { core.material.emissiveIntensity = 3.5; halo.material.opacity = .8; } else core.material.emissiveIntensity = 2.2;
      arc.visible = mood === 'zap';
      if (mood === 'zap') { arc.position.set((Math.random() - .5) * .6, 1.6 + Math.random() * .4, (Math.random() - .5) * .6); arc.scale.y = .4 + Math.random() * .6; arc.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); }
      if (mood === 'eat') { bell.scale.y = .7 + Math.abs(Math.sin(t * 7)) * .1; }
    }
  };
}

/* =====================================================================
   3. SKITTERLING — a crystal-armored pack hunter from the methane deserts
      of Karrat. Eats metal (fences). Bounces off walls. Shrieks in unison.
   ===================================================================== */
function buildSkitter() {
  const root = new THREE.Group();
  const shellMat = MAT.skin('#7f8ea6', .25, .9, { emissive: '#3a5273', emissiveIntensity: .35 });
  const shell = mesh(new THREE.DodecahedronGeometry(.55, 0), shellMat, 0, .62, 0);
  shell.scale.set(1.1, .6, 1.3); root.add(shell);
  const crystal = mesh(new THREE.OctahedronGeometry(.32, 0), MAT.skin('#cfe6ff', .1, .3, { emissive: '#8ff3ff', emissiveIntensity: .9 }), 0, 1.0, -.2);
  root.add(crystal);
  const crystal2 = mesh(new THREE.OctahedronGeometry(.18, 0), MAT.skin('#cfe6ff', .1, .3, { emissive: '#8ff3ff', emissiveIntensity: .9 }), .3, .85, .25);
  root.add(crystal2);
  const eyes = [];
  for (let i = 0; i < 4; i++) {
    const e = mesh(new THREE.SphereGeometry(.06, 8, 8), MAT.emissive('#ff3b3b', 2.2), (i % 2 ? .22 : -.22), .7 + (i > 1 ? .1 : 0), .6);
    root.add(e); eyes.push(e);
  }
  const legs = [];
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1, k = (i / 2) | 0;
    const pivot = new THREE.Group(); pivot.position.set((k - 1) * .45, .5, side * .5); pivot.userData = { side, k };
    const upper = mesh(new THREE.CylinderGeometry(.035, .05, .5, 5), shellMat, side * .2, -.05, side * .1); upper.rotation.z = side * -1.1; upper.rotation.x = .2; pivot.add(upper);
    const lower = mesh(new THREE.CylinderGeometry(.025, .035, .45, 5), shellMat, side * .42, -.3, side * .25); lower.rotation.z = side * .35; pivot.add(lower);
    root.add(pivot); legs.push(pivot);
  }
  return {
    root, legs, eyes, shell, crystal, crystal2,
    animate(t, mood, moving) {
      const w = moving ? 1 : .2;
      legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 12 * w + i * 1.3) * .5 * w; l.rotation.y = Math.sin(t * 6 * w + i) * .15 * w; });
      shell.position.y = .62 + Math.abs(Math.sin(t * 12 * w)) * .04 * w;
      crystal.rotation.y = t * .8; crystal2.rotation.y = -t * .6;
      eyes.forEach((e, i) => { e.material.emissiveIntensity = 1.5 + Math.sin(t * 6 + i) * .8 + (mood === 'alert' ? 1.5 : 0); });
      if (mood === 'shriek') { root.scale.setScalar(1 + Math.sin(t * 40) * .04); } else root.scale.setScalar(1);
      if (mood === 'eat') { shell.rotation.x = Math.abs(Math.sin(t * 8)) * .2; }
    }
  };
}

/* =====================================================================
   4. THARN — a giant tree-like sage from the gravity forests of Ymir,
      who walks a few centimetres per day and speaks in falling leaves.
      Eats soil minerals. Dangerous: its roots crack concrete, and its
      patience is a trap.
   ===================================================================== */
function buildTharn() {
  const root = new THREE.Group();
  const bark = MAT.skin('#5a4632', .9, 0, { flatShading: true });
  const barkLight = MAT.skin('#7d6248', .9, 0, { flatShading: true });
  const trunk = mesh(new THREE.CylinderGeometry(.55, .95, 3.2, 9), bark, 0, 1.6, 0); root.add(trunk);
  const crown = new THREE.Group(); crown.position.y = 3.2; root.add(crown);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU; const br = new THREE.Group(); br.position.y = 0; br.rotation.y = a; br.rotation.z = .9 + Math.random() * .3;
    const len = 1.6 + Math.random() * 1.1;
    const b = mesh(new THREE.CylinderGeometry(.08, .22, len, 6), barkLight, 0, len / 2, 0); br.add(b); crown.add(br);
    const tw = new THREE.Group(); tw.position.y = len; tw.rotation.z = -.4; br.add(tw);
    for (let k = 0; k < 3; k++) { const l = mesh(new THREE.ConeGeometry(.35, .9, 5), MAT.skin(k % 2 ? '#8ee06a' : '#5fbf5f', .7, 0, { emissive: '#2c7a3a', emissiveIntensity: .25 }), (Math.random() - .5) * .6, .3, (Math.random() - .5) * .6); l.rotation.set(Math.random(), Math.random(), Math.random()); tw.add(l); }
  }
  // face
  const face = new THREE.Group(); face.position.set(0, 2.5, .6); root.add(face);
  const eyeMat = MAT.emissive('#c6ff5e', 2.4);
  for (let i = 0; i < 2; i++) { const e = mesh(new THREE.SphereGeometry(.13, 10, 10), eyeMat, (i ? .3 : -.3), 0, 0); face.add(e); }
  const mouth = mesh(new THREE.TorusGeometry(.16, .04, 6, 12, Math.PI), MAT.skin('#1b1b1b', .8), 0, -.35, 0); mouth.rotation.x = Math.PI; face.add(mouth);
  // roots
  const roots = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU; const r = new THREE.Group(); r.position.set(Math.cos(a) * .7, .1, Math.sin(a) * .7); r.rotation.y = -a;
    const c = mesh(new THREE.CylinderGeometry(.12, .28, .9, 5), bark, .35, 0, 0); c.rotation.z = 1.2; r.add(c); root.add(r); roots.push(r);
  }
  const leaves = new THREE.Group(); root.add(leaves);
  const leafGeo = new THREE.PlaneGeometry(.22, .22); const leafMat = new THREE.MeshStandardMaterial({ color: '#9ee06a', side: THREE.DoubleSide, emissive: '#2c7a3a', emissiveIntensity: .3 });
  for (let i = 0; i < 40; i++) { const l = new THREE.Mesh(leafGeo, leafMat); l.position.set((Math.random() - .5) * 4, 2.5 + Math.random() * 3, (Math.random() - .5) * 4); l.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); l.userData = { y: l.position.y, ph: Math.random() * 6, sp: .2 + Math.random() * .3 }; leaves.add(l); }
  return {
    root, crown, face, roots, leaves, mouth,
    animate(t, mood, moving) {
      crown.rotation.z = Math.sin(t * .5) * .05; crown.rotation.x = Math.cos(t * .37) * .04;
      face.position.y = 2.5 + Math.sin(t * .8) * .03;
      leaves.children.forEach((l, i) => { l.position.y = l.userData.y + Math.sin(t * l.userData.sp * 2 + l.userData.ph) * .4 - ((t * l.userData.sp + l.userData.ph) % 4) * .1; l.rotation.x += .01; l.rotation.z += .013; if (l.position.y < 2.2) l.position.y = 5.4 + Math.random(); });
      roots.forEach((r, i) => { r.rotation.x = Math.sin(t * 1.2 + i) * .06; });
      if (mood === 'speak') { mouth.scale.setScalar(1 + Math.abs(Math.sin(t * 14)) * .8); } else mouth.scale.setScalar(1);
      if (mood === 'alert') { face.children[0].material.emissiveIntensity = 4; face.children[1].material.emissiveIntensity = 4; } else { face.children[0].material.emissiveIntensity = 2.4; face.children[1].material.emissiveIntensity = 2.4; }
    }
  };
}

/* =====================================================================
   5. GRUMBLEWICK — a stocky, grumpy moss-covered predator from the rain
      world of Fenn. Snores. Collects shiny things. Sneezes spores.
   ===================================================================== */
function buildGrumble() {
  const root = new THREE.Group();
  const moss = MAT.skin('#4f7a3a', .95, 0, { flatShading: true });
  const moss2 = MAT.skin('#6b9a45', .95, 0, { flatShading: true });
  const body = mesh(new THREE.DodecahedronGeometry(.75, 1), moss, 0, .85, 0); body.scale.set(1.25, .9, 1.05); root.add(body);
  const head = mesh(new THREE.DodecahedronGeometry(.42, 1), moss2, 0, 1.25, .85); head.scale.set(1.15, .9, 1); root.add(head);
  const snout = mesh(new THREE.CylinderGeometry(.16, .24, .4, 8), MAT.skin('#3b2a1c', .9), 0, 1.15, 1.25); snout.rotation.x = Math.PI / 2; root.add(snout);
  const nose = mesh(new THREE.SphereGeometry(.13, 10, 10), MAT.skin('#1b1b1b', .6), 0, 1.15, 1.46); root.add(nose);
  const eyes = [];
  for (let i = 0; i < 2; i++) { const e = mesh(new THREE.SphereGeometry(.1, 10, 10), MAT.skin('#ffe066', .3, 0, { emissive: '#ffb347', emissiveIntensity: .6 }), (i ? .26 : -.26), 1.38, 1.1); root.add(e); eyes.push(e); }
  const pupils = [];
  for (let i = 0; i < 2; i++) { const p = mesh(new THREE.SphereGeometry(.05, 8, 8), MAT.skin('#111', .3), (i ? .26 : -.26), 1.38, 1.19); root.add(p); pupils.push(p); }
  const horns = [];
  for (let i = 0; i < 2; i++) { const h = mesh(new THREE.ConeGeometry(.1, .45, 6), MAT.skin('#d9c9a3', .6, .1), (i ? .3 : -.3), 1.65, .8); h.rotation.z = (i ? -1 : 1) * -.6; h.rotation.x = -.3; root.add(h); horns.push(h); }
  const legs = [];
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1, front = i > 1 ? 1 : -1;
    const pivot = new THREE.Group(); pivot.position.set(side * .55, .6, front * .45); pivot.userData = { side, front };
    const l = mesh(new THREE.CylinderGeometry(.16, .19, .6, 7), moss, 0, -.3, 0); pivot.add(l);
    const foot = mesh(new THREE.BoxGeometry(.3, .12, .38), MAT.skin('#3b2a1c', .9), 0, -.6, .06); pivot.add(foot);
    root.add(pivot); legs.push(pivot);
  }
  // shiny hoard (bits of metal stuck in the moss)
  for (let i = 0; i < 6; i++) { const s = mesh(new THREE.BoxGeometry(.08, .05, .08), MAT.skin('#ffd36b', .2, 1), (Math.random() - .5) * 1.3, 1.05 + Math.random() * .3, (Math.random() - .5) * .9); s.rotation.set(Math.random() * 3, Math.random() * 3, 0); root.add(s); }
  const spores = new THREE.Group();
  for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#c6ff5e', transparent: true, opacity: .0, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(.3); spores.add(s); }
  root.add(spores);
  return {
    root, legs, eyes, pupils, horns, spores, body, head, snout,
    animate(t, mood, moving) {
      const w = moving ? 1 : 0;
      legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 6 * w + (i % 2 ? Math.PI : 0) + (i > 1 ? 0 : Math.PI * .5)) * .45 * w; });
      body.position.y = .85 + Math.abs(Math.sin(t * 6 * w)) * .05 * w + Math.sin(t * 1.5) * .02;
      head.position.y = 1.25 + Math.sin(t * 1.5 + .5) * .03;
      head.rotation.z = Math.sin(t * .7) * .06; head.rotation.x = Math.sin(t * .5) * .05;
      if (mood === 'snore') { head.rotation.x = .35; body.scale.set(1.25 + Math.sin(t * 1.2) * .05, .9 + Math.sin(t * 1.2) * .04, 1.05); } else body.scale.set(1.25, .9, 1.05);
      if (mood === 'sneeze') { head.rotation.x = -.5 + Math.sin(t * 30) * .1; snout.scale.setScalar(1 + Math.sin(t * 20) * .2); } else snout.scale.setScalar(1);
      if (mood === 'sneeze') spores.children.forEach((s, i) => { s.material.opacity = .9 * (1 - ((t * 1.5 + i * .1) % 1)); s.position.set((Math.random() - .5) * 1.5 + Math.sin(i) * .5, 1 + Math.random(), 1.4 + ((t * 2 + i * .3) % 1) * 2); });
      else spores.children.forEach(s => s.material.opacity = 0);
      eyes.forEach(e => { e.scale.y = mood === 'snore' ? .15 : 1; });
      pupils.forEach(p => { p.visible = mood !== 'snore'; });
      if (mood === 'alert') { horns.forEach(h => h.rotation.x = -.6); } else horns.forEach(h => h.rotation.x = -.3);
    }
  };
}

/* =====================================================================
   6. NYX-WEEN — a four-eyed telepathic moth-priest from the night side of
      Lethene. Drinks dreams (and lamps). Prays to the moons. Glows brighter
      the more it has seen.
   ===================================================================== */
function buildNyx() {
  const root = new THREE.Group();
  const chitin = MAT.skin('#2b2140', .35, .2, { emissive: '#6a4cc4', emissiveIntensity: .35 });
  const robe = MAT.skin('#3a2a5a', .6, 0, { side: THREE.DoubleSide, emissive: '#4b2f8a', emissiveIntensity: .3 });
  const glow = MAT.emissive('#c6a7ff', 2.2);
  const thorax = mesh(new THREE.CapsuleGeometry(.35, .7, 6, 12), chitin, 0, 1.35, 0); root.add(thorax);
  const skirt = mesh(new THREE.ConeGeometry(.9, 1.3, 10, 1, true), robe, 0, .65, 0); root.add(skirt);
  const inner = mesh(new THREE.ConeGeometry(.5, 1.2, 8), MAT.emissive('#8a6cff', 1.2), 0, .6, 0); root.add(inner);
  const head = mesh(new THREE.SphereGeometry(.32, 14, 14), chitin, 0, 1.95, .05); head.scale.set(1, .85, 1.1); root.add(head);
  const eyes = [];
  for (let i = 0; i < 4; i++) { const e = mesh(new THREE.SphereGeometry(.09, 10, 10), glow, (i % 2 ? .17 : -.17), 2.0 + (i > 1 ? .14 : 0), .3); root.add(e); eyes.push(e); }
  const antennae = [];
  for (let i = 0; i < 2; i++) { const a = new THREE.Group(); a.position.set((i ? .12 : -.12), 2.2, 0); const s = mesh(new THREE.CylinderGeometry(.02, .03, .6, 5), chitin, 0, .3, 0); a.add(s); const tip = glowSprite('#c6a7ff', .35, .9); tip.position.y = .62; a.add(tip); a.rotation.z = (i ? -1 : 1) * .45; root.add(a); antennae.push(a); }
  const wings = [];
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    const w = new THREE.Group(); w.position.set(side * .3, 1.5, -.1); w.userData.side = side;
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(side * 1.4, .9, side * 1.9, -.2); shape.quadraticCurveTo(side * 1.5, -1.0, side * .2, -.7); shape.lineTo(0, 0);
    const g = new THREE.ShapeGeometry(shape, 12);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#5a3f9a', emissive: '#7a5cff', emissiveIntensity: .5, transparent: true, opacity: .85, side: THREE.DoubleSide }));
    m.castShadow = true; w.add(m); root.add(w); wings.push(w);
    const vein = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1.6, 4), MAT.emissive('#c6a7ff', 1.5)); vein.rotation.z = side * -1.2; vein.position.set(side * .8, .1, 0); w.add(vein);
  }
  const aura = glowSprite('#9a7cff', 3.2, .35); aura.position.y = 1.5; root.add(aura);
  const orb = mesh(new THREE.SphereGeometry(.12, 10, 10), MAT.emissive('#ffffff', 3), 0, 1.0, .6); root.add(orb);
  return {
    root, wings, eyes, antennae, aura, orb, head, skirt,
    animate(t, mood, moving) {
      const flap = mood === 'alert' ? 14 : 5;
      wings.forEach((w, i) => { w.rotation.y = Math.sin(t * flap + i * Math.PI) * .55 * w.userData.side * -1; w.rotation.z = Math.sin(t * flap * .5 + i) * .08; });
      const bob = Math.sin(t * 1.1) * .08;
      thorax.position.y = 1.35 + bob; head.position.y = 1.95 + bob; aura.position.y = 1.5 + bob; skirt.position.y = .65 + bob * .5; inner.position.y = .6 + bob * .5;
      antennae.forEach((a, i) => { a.rotation.x = Math.sin(t * .9 + i * 2) * .15; });
      eyes.forEach((e, i) => { e.material.emissiveIntensity = 1.8 + Math.sin(t * 3 + i) * .5; });
      orb.position.y = 1.0 + Math.sin(t * 2.2) * .25; orb.position.x = Math.sin(t * 1.3) * .4; orb.position.z = .5 + Math.cos(t * 1.7) * .3;
      if (mood === 'pray') { head.rotation.x = .3; wings.forEach(w => w.rotation.y = w.userData.side * -1.3); aura.material.opacity = .6; }
      else { head.rotation.x = 0; aura.material.opacity = .3; }
      if (mood === 'eat') { orb.scale.setScalar(1.5 + Math.sin(t * 9) * .3); } else orb.scale.setScalar(1);
    }
  };
}

/* =====================================================================
   7. BLOOP — a tiny clown from the puddles of Glig. Made of rubber and
      bad intentions. Juggles its own eyeballs. Steals socks.
   ===================================================================== */
function buildBloop() {
  const root = new THREE.Group();
  const rubber = MAT.skin('#ff5c8a', .35, 0, { emissive: '#a81f4a', emissiveIntensity: .25 });
  const body = mesh(new THREE.SphereGeometry(.5, 16, 16), rubber, 0, .7, 0); body.scale.set(1, .9, 1); root.add(body);
  const belly = mesh(new THREE.SphereGeometry(.34, 12, 12), MAT.skin('#ffe4ec', .4), 0, .62, .32); belly.scale.set(1, .9, .6); root.add(belly);
  const eyes = [];
  for (let i = 0; i < 2; i++) { const e = new THREE.Group(); const w = mesh(new THREE.SphereGeometry(.15, 12, 12), MAT.skin('#fff', .2), 0, 0, 0); const p = mesh(new THREE.SphereGeometry(.07, 8, 8), MAT.skin('#111', .2), 0, 0, .12); e.add(w, p); e.position.set((i ? .2 : -.2), .92, .38); root.add(e); eyes.push(e); }
  const mouth = mesh(new THREE.TorusGeometry(.18, .035, 6, 16, Math.PI), MAT.skin('#7a1030', .5), 0, .62, .44); mouth.rotation.x = Math.PI; mouth.rotation.z = Math.PI; root.add(mouth);
  const hat = mesh(new THREE.ConeGeometry(.18, .5, 8), MAT.skin('#ffd36b', .5, 0, { emissive: '#ffb347', emissiveIntensity: .3 }), 0, 1.25, 0); hat.rotation.z = .25; root.add(hat);
  const pom = glowSprite('#ffd36b', .4, .9); pom.position.set(-.08, 1.5, 0); root.add(pom);
  const arms = [];
  for (let i = 0; i < 2; i++) { const side = i ? 1 : -1; const a = new THREE.Group(); a.position.set(side * .45, .75, 0); const s = mesh(new THREE.CylinderGeometry(.06, .08, .5, 6), rubber, 0, -.25, 0); a.add(s); const hand = mesh(new THREE.SphereGeometry(.1, 8, 8), rubber, 0, -.5, 0); a.add(hand); a.rotation.z = side * -.8; root.add(a); arms.push(a); }
  const balls = [];
  for (let i = 0; i < 3; i++) { const b = mesh(new THREE.SphereGeometry(.1, 10, 10), [MAT.skin('#8ff3ff', .3, 0, { emissive: '#45d6d0', emissiveIntensity: .8 }), MAT.skin('#ffd36b', .3, 0, { emissive: '#ffb347', emissiveIntensity: .8 }), MAT.skin('#c6a7ff', .3, 0, { emissive: '#9a7cff', emissiveIntensity: .8 })][i], 0, 1.6, 0); root.add(b); balls.push(b); }
  const feet = [];
  for (let i = 0; i < 2; i++) { const f = mesh(new THREE.SphereGeometry(.16, 8, 8), rubber, (i ? .22 : -.22), .12, .1); f.scale.set(1, .5, 1.4); root.add(f); feet.push(f); }
  return {
    root, eyes, mouth, arms, balls, feet, hat, body,
    animate(t, mood, moving) {
      const bounce = Math.abs(Math.sin(t * (moving ? 7 : 2.2)));
      root.children.forEach(() => {});
      body.position.y = .7 + bounce * .12; eyes.forEach(e => e.position.y = .92 + bounce * .12); mouth.position.y = .62 + bounce * .12; hat.position.y = 1.25 + bounce * .12; pom.position.y = 1.5 + bounce * .12; arms.forEach(a => a.position.y = .75 + bounce * .12);
      balls.forEach((b, i) => { const a = t * 3 + i * TAU / 3; b.position.set(Math.cos(a) * .55, 1.3 + Math.sin(a) * .3 + bounce * .1, Math.sin(a) * .1); });
      arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (-.8 + Math.sin(t * 3 + i * Math.PI) * .3); a.rotation.x = Math.sin(t * 3 + i * Math.PI) * .3; });
      feet.forEach((f, i) => { f.position.z = .1 + Math.sin(t * 7 * (moving ? 1 : 0) + i * Math.PI) * .2; });
      eyes.forEach((e, i) => { e.position.x = (i ? .2 : -.2) + Math.sin(t * 1.3) * .04; });
      if (mood === 'alert') { eyes.forEach(e => e.scale.setScalar(1.4)); } else eyes.forEach(e => e.scale.setScalar(1));
      if (mood === 'laugh') { mouth.scale.setScalar(1 + Math.abs(Math.sin(t * 16)) * .5); } else mouth.scale.setScalar(1);
      if (mood === 'eat') { mouth.scale.y = .3 + Math.abs(Math.sin(t * 10)) * .9; }
    }
  };
}

export const ALIEN_BUILDERS = { glomp: buildGlomp, vela: buildVela, skitter: buildSkitter, tharn: buildTharn, grumble: buildGrumble, nyx: buildNyx, bloop: buildBloop };
