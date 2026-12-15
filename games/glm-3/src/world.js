// World: sky, terrain, ring path, enclosures, fences, signs, props, lights.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { grassTexture, dirtTexture, sandTexture, rockTexture, stoneWallTexture, woodTexture, metalTexture, cloudTexture, signTexture, logoTexture } from './textures.js';
import { SPECIES } from './species.js';

// Ring path: ellipse rx x rz, gate at the front (+z). theta measured in degrees, 90 = gate.
export const RING = { rx: 22, rz: 18, gateTheta: 90 };
const D2R = Math.PI / 180;

// Enclosure slots: theta along the ring (deg, 90 = gate), side (outer = outside the path, inner = inside).
// The tour leaves the gate counter-clockwise (theta increasing): Earth section first, then Xeno.
// Outer enclosures sit ~30° apart (a 12 m pen needs ~25° at that radius), inner ones half-way between them.
const SLOTS = [
  { th: 122, side: 'outer', sp: 'wolf', w: 12, d: 10 },
  { th: 137, side: 'inner', sp: 'husky', w: 7, d: 6 },
  { th: 152, side: 'outer', sp: 'deer', w: 12, d: 10 },
  { th: 167, side: 'inner', sp: 'alpaca', w: 7, d: 6 },
  { th: 182, side: 'outer', sp: 'fox', w: 11, d: 9 },
  { th: 197, side: 'inner', sp: 'snake', w: 7, d: 6 },
  { th: 212, side: 'outer', sp: 'cow', w: 12, d: 10 },
  { th: 227, side: 'inner', sp: 'horse', w: 8, d: 6 },
  { th: 242, side: 'outer', sp: 'sheep', w: 12, d: 10 },
  { th: 257, side: 'inner', sp: 'pig', w: 7, d: 6 },
  { th: 272, side: 'outer', sp: 'raccoon', w: 11, d: 9 },
  { th: 287, side: 'inner', sp: 'bunny', w: 7, d: 6 },
  // ---- XENO SECTION (far side, behind the plaza) ----
  { th: 300, side: 'outer', sp: 'bloop', w: 10, d: 9 },
  { th: 314, side: 'inner', sp: 'nyx', w: 7, d: 6 },
  { th: 328, side: 'outer', sp: 'grumble', w: 12, d: 10 },
  { th: 344, side: 'inner', sp: 'tharn', w: 7, d: 6 },
  { th: 354, side: 'outer', sp: 'skitter', w: 11, d: 10 },
  { th: 378, side: 'outer', sp: 'vela', w: 10, d: 9 },
  { th: 402, side: 'outer', sp: 'glomp', w: 13, d: 11 },
];

export function ringPoint(theta, out = new THREE.Vector3()) { return out.set(RING.rx * Math.cos(theta * D2R), 0, RING.rz * Math.sin(theta * D2R)); }
export function ringNormal(theta, out = new THREE.Vector3()) { out.set(Math.cos(theta * D2R) / RING.rx, 0, Math.sin(theta * D2R) / RING.rz); return out.normalize(); }

export function buildWorld(scene, renderer) {
  const world = { enclosures: [], signs: [], animated: [], colliders: [], lights: [], queue: null, gate: null, tour: [], saucers: [] };
  const tex = { grass: grassTexture(), dirt: dirtTexture(), sand: sandTexture(), rock: rockTexture(), wall: stoneWallTexture(), wood: woodTexture(), metal: metalTexture() };

  // ---------- sky ----------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#1d3f7a') }, mid: { value: new THREE.Color('#7fb4e8') }, bot: { value: new THREE.Color('#f3d9a8') }, sunDir: { value: new THREE.Vector3(.4, .35, -.6).normalize() } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top, mid, bot, sunDir; varying vec3 vP;
      void main(){ float h = vP.y; vec3 c = mix(bot, mid, smoothstep(-0.05, 0.25, h)); c = mix(c, top, smoothstep(0.2, 0.9, h));
      float s = max(dot(vP, sunDir), 0.0); c += vec3(1.0, 0.85, 0.6) * pow(s, 60.0) * 1.6; c += vec3(1.0, 0.7, 0.4) * pow(s, 6.0) * 0.25;
      gl_FragColor = vec4(c, 1.0); }`
  }));
  scene.add(sky);
  scene.fog = new THREE.FogExp2('#c9d9ea', 0.0035);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight('#cfe6ff', '#4a6b3a', .65); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1d6', 2.2); sun.position.set(40, 55, -30); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.near = 10; sun.shadow.camera.far = 180;
  sun.shadow.camera.left = -60; sun.shadow.camera.right = 60; sun.shadow.camera.top = 60; sun.shadow.camera.bottom = -60; sun.shadow.bias = -0.0008; sun.shadow.normalBias = .03;
  scene.add(sun); scene.add(sun.target);
  world.lights.push({ light: sun, hemi });

  // ---------- ground ----------
  tex.grass.repeat.set(40, 40);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // xeno-zone ground tint (east side)
  const sector = new THREE.Mesh(new THREE.CircleGeometry(46, 48, -0.6, 2.4), new THREE.MeshStandardMaterial({ color: '#5a4a8a', roughness: 1, transparent: true, opacity: .35, depthWrite: false }));
  sector.rotation.x = -Math.PI / 2; sector.position.y = .02; sector.receiveShadow = true; scene.add(sector);
  // outer hills
  const hills = new THREE.Mesh(new THREE.CylinderGeometry(100, 112, 14, 48, 1, true), new THREE.MeshStandardMaterial({ color: '#5d7f3f', roughness: 1, side: THREE.BackSide }));
  hills.position.y = 1; scene.add(hills);

  // ---------- path (ring) ----------
  buildPath(scene, world, tex);

  // ---------- central plaza ----------
  buildPlaza(scene, world, tex);

  // ---------- entrance gate ----------
  world.gate = buildGate(scene, tex);

  // ---------- enclosures ----------
  for (const S of SLOTS) buildEnclosure(scene, world, S, tex);

  // ---------- scattered props ----------
  scatterProps(scene, world, tex);

  // ---------- clouds ----------
  const cloudGroup = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTexture(), transparent: true, opacity: .55, depthWrite: false, color: '#ffffff' }));
    m.scale.set(30 + Math.random() * 30, 12 + Math.random() * 10, 1);
    m.position.set((Math.random() - .5) * 300, 45 + Math.random() * 25, (Math.random() - .5) * 300);
    m.userData.speed = .3 + Math.random() * .5; cloudGroup.add(m);
  }
  scene.add(cloudGroup);
  world.animated.push(dt => { cloudGroup.children.forEach(c => { c.position.x += c.userData.speed * dt; if (c.position.x > 170) c.position.x = -170; }); });

  // ---------- tour ----------
  computeTour(world);
  return world;
}

function buildPath(scene, world, tex) {
  // closed ring + the lead-in through the gate
  const ringPts = []; for (let i = 0; i < 48; i++) ringPts.push(ringPoint(90 + i * 7.5));
  world.ring = new THREE.CatmullRomCurve3(ringPts, true, 'catmullrom', .5);
  const pts = world.ring.getSpacedPoints(480);
  const geo = ribbon(pts, 3.0);
  tex.dirt.repeat.set(1, 1);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex.dirt, roughness: 1 })); mesh.receiveShadow = true; scene.add(mesh);
  // edge stones
  const N = pts.length;
  const off = (p, i, s) => { const a = pts[(i + 1) % N], b = pts[(i - 1 + N) % N]; const dx = a.x - b.x, dz = a.z - b.z; const l = Math.hypot(dx, dz) || 1; return new THREE.Vector3(p.x - dz / l * 1.9 * s, .08, p.z + dx / l * 1.9 * s); };
  const edgeGeoL = ribbon(pts.map((p, i) => off(p, i, 1)), .35), edgeGeoR = ribbon(pts.map((p, i) => off(p, i, -1)), .35);
  scene.add(new THREE.Mesh(mergeGeometries([edgeGeoL, edgeGeoR]), new THREE.MeshStandardMaterial({ color: '#b9b2a2', roughness: .9 })));
  // lead-in path from the gate to the ring (a short straight strip)
  const lead = new THREE.Mesh(new THREE.PlaneGeometry(3, 14), new THREE.MeshStandardMaterial({ map: tex.dirt, roughness: 1 })); lead.rotation.x = -Math.PI / 2; lead.position.set(0, .025, RING.rz + 7); lead.receiveShadow = true; scene.add(lead);
  world.path = { curve: world.ring, pts, mesh };
  world.pathLength = world.ring.getLength();
}
function ribbon(pts, width) {
  const n = pts.length; const pos = [], uv = [], idx = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + 1) % n], b = pts[(i - 1 + n) % n];
    const dx = a.x - b.x, dz = a.z - b.z; const l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l, nz = dx / l;
    pos.push(p.x + nx * width / 2, p.y + .02, p.z + nz * width / 2, p.x - nx * width / 2, p.y + .02, p.z - nz * width / 2);
    uv.push(0, i * .5, 1, i * .5);
    if (i < n - 1) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

function buildPlaza(scene, world, tex) {
  const g = new THREE.Group(); scene.add(g);
  // paved disc
  const disc = new THREE.Mesh(new THREE.CircleGeometry(8.5, 48), new THREE.MeshStandardMaterial({ map: tex.wall, roughness: .9 })); disc.rotation.x = -Math.PI / 2; disc.position.y = .03; disc.receiveShadow = true; g.add(disc);
  // fountain
  const stone = new THREE.MeshStandardMaterial({ map: tex.wall, roughness: .85 });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, .8, 24), stone); basin.position.y = .4; basin.castShadow = basin.receiveShadow = true; g.add(basin);
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.9, 32), new THREE.MeshStandardMaterial({ color: '#3f9fdc', roughness: .1, metalness: .2, transparent: true, opacity: .85 })); water.rotation.x = -Math.PI / 2; water.position.y = .78; g.add(water);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(.45, .7, 2.4, 12), stone); column.position.y = 1.9; column.castShadow = true; g.add(column);
  // the founders' memorial: a little alien statue holding a fish
  const statueMat = new THREE.MeshStandardMaterial({ color: '#6f7f6a', metalness: .7, roughness: .4 });
  const statue = new THREE.Group(); statue.position.y = 3.1;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.35, .7, 6, 12), statueMat); body.position.y = .6; body.castShadow = true; statue.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.32, 14, 14), statueMat); head.position.y = 1.35; head.scale.set(1, 1.1, .9); head.castShadow = true; statue.add(head);
  for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 10), new THREE.MeshStandardMaterial({ color: '#222', emissive: '#ffd36b', emissiveIntensity: 1.5 })); eye.position.set(s * .13, 1.4, .25); statue.add(eye); }
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .9, 8), statueMat); arm.position.set(.5, .9, .3); arm.rotation.set(0, 0, -1.1); statue.add(arm);
  const fish = new THREE.Mesh(new THREE.ConeGeometry(.15, .6, 8), new THREE.MeshStandardMaterial({ color: '#c9a227', metalness: .8, roughness: .3 })); fish.position.set(.95, 1.1, .3); fish.rotation.z = Math.PI / 2; statue.add(fish);
  g.add(statue);
  // water spray: a few sprites rising from the top
  const drops = [];
  for (let i = 0; i < 24; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTexture(), color: '#bfe6ff', transparent: true, opacity: .6, depthWrite: false })); s.scale.setScalar(.35); s.userData = { ph: Math.random(), a: Math.random() * 6.28, r: .2 + Math.random() * .5 }; drops.push(s); g.add(s); }
  world.animated.push(dt => { const t = performance.now() / 1000; for (const d of drops) { const p = (t * .5 + d.userData.ph) % 1; d.position.set(Math.cos(d.userData.a) * d.userData.r * p * 2, 4.3 + Math.sin(p * Math.PI) * 1.2 - p * 2, Math.sin(d.userData.a) * d.userData.r * p * 2); d.material.opacity = .6 * (1 - p); } });
  // flower beds around the plaza
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#e85d75', roughness: .8 }); const flowerMat2 = new THREE.MeshStandardMaterial({ color: '#ffd36b', roughness: .8 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#3f8a3a', roughness: 1 });
  const fg = [], fg2 = [], sg = [];
  for (let i = 0; i < 120; i++) { const a = Math.random() * 6.28, r = 7 + Math.random() * 1.3; const x = Math.cos(a) * r, z = Math.sin(a) * r; const h = .3 + Math.random() * .35; const st = new THREE.CylinderGeometry(.02, .02, h, 4); st.translate(x, h / 2 + .03, z); sg.push(st); const f = new THREE.SphereGeometry(.07, 6, 5); f.translate(x, h + .03, z); (Math.random() < .5 ? fg : fg2).push(f); }
  g.add(new THREE.Mesh(mergeGeometries(sg), stemMat)); g.add(new THREE.Mesh(mergeGeometries(fg), flowerMat)); g.add(new THREE.Mesh(mergeGeometries(fg2), flowerMat2));
  // benches around the fountain
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const b = new THREE.Mesh(benchGeo(0, 0, 0), new THREE.MeshStandardMaterial({ map: tex.wood, roughness: .9 })); b.position.set(Math.cos(a) * 4.6, 0, Math.sin(a) * 4.6); b.rotation.y = -a + Math.PI / 2; b.castShadow = true; g.add(b); }
  // a big central-ish "You are here" map board
  const map = makeMapBoard(); map.position.set(5.5, 0, 6.2); map.rotation.y = -.7; g.add(map);
  // colliders: fountain + benches + map
  world.colliders.push({ type: 'circle', x: 0, z: 0, r: 3.6 });
  world.colliders.push({ type: 'circle', x: 5.5, z: 6.2, r: 1.0 });
}
function makeMapBoard() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384; const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6ecd2'; ctx.fillRect(0, 0, 512, 384); ctx.strokeStyle = '#1b2430'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, 502, 374);
  ctx.fillStyle = '#1b2430'; ctx.font = '800 30px "Segoe UI", Arial'; ctx.textAlign = 'center'; ctx.fillText('YOU ARE HERE', 256, 42);
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 14; ctx.beginPath(); ctx.ellipse(256, 210, 170, 110, 0, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#5d7f3f'; ctx.beginPath(); ctx.ellipse(256, 210, 150, 92, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#3f9fdc'; ctx.beginPath(); ctx.arc(256, 210, 14, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(256, 322, 9, 0, 6.283); ctx.fill(); ctx.font = '700 16px "Segoe UI", Arial'; ctx.fillText('GATE', 256, 352);
  // enclosure dots
  for (let i = 0; i < 19; i++) { const a = (110 + i * 15.5) * Math.PI / 180; const r = i % 2 ? 150 : 175; ctx.fillStyle = i < 12 ? '#1b2430' : '#8ff3ff'; ctx.beginPath(); ctx.arc(256 + Math.cos(a) * r, 210 + Math.sin(a) * r * .62, 6, 0, 6.283); ctx.fill(); }
  ctx.fillStyle = '#8ff3ff'; ctx.font = '700 14px "Segoe UI", Arial'; ctx.fillText('XENO SECTION', 410, 110); ctx.fillStyle = '#1b2430'; ctx.fillText('EARTH', 90, 300);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 2.2, 8), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: .9 })); p.position.set(s * 1.1, 1.1, 0); p.castShadow = true; g.add(p); }
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, .08), new THREE.MeshStandardMaterial({ map: t, roughness: .7 })); board.position.y = 1.9; board.rotation.x = -.25; board.castShadow = true; g.add(board);
  return g;
}

function buildGate(scene, tex) {
  const g = new THREE.Group();
  const P = 8; // pillar offset — wide enough that the camera never clips a pillar
  const pillarGeo = new THREE.BoxGeometry(1.3, 6, 1.3);
  const mat = new THREE.MeshStandardMaterial({ map: tex.wall, roughness: .9 });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(pillarGeo, mat); p.position.set(s * P, 3, 0); p.castShadow = p.receiveShadow = true; g.add(p); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(P * 2 + 2.6, 1.8, 1.5), mat); beam.position.y = 6.8; beam.castShadow = true; g.add(beam);
  const logo = logoTexture();
  for (const s of [1, -1]) { const sign = new THREE.Mesh(new THREE.PlaneGeometry(P * 2 - 1, 3), new THREE.MeshStandardMaterial({ map: logo, transparent: true, emissive: '#ffffff', emissiveIntensity: .35, emissiveMap: logo })); sign.position.set(0, 6.8, s * .78); sign.rotation.y = s > 0 ? 0 : Math.PI; g.add(sign); }
  // lanterns on the pillars
  for (const s of [-1, 1]) { const l = new THREE.PointLight('#ffd9a0', 10, 16, 2); l.position.set(s * P, 5.4, 1.2); g.add(l); const bulb = new THREE.Mesh(new THREE.SphereGeometry(.25, 10, 10), new THREE.MeshStandardMaterial({ color: '#ffe9b0', emissive: '#ffcf7a', emissiveIntensity: 2 })); bulb.position.set(s * P, 5.4, 1.0); g.add(bulb); }
  // flags
  for (const s of [-1, 1]) { const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshStandardMaterial({ color: s < 0 ? '#45d6d0' : '#ffb347', side: THREE.DoubleSide })); flag.position.set(s * (P + .8) + s * .8, 7.9, 0); flag.castShadow = true; g.add(flag); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.4, 6), new THREE.MeshStandardMaterial({ color: '#444', metalness: .6, roughness: .4 })); pole.position.set(s * (P + .8), 7.8, 0); g.add(pole); }
  g.position.set(0, 0, RING.rz + 2.5); scene.add(g);
  g.userData.pillarX = P;
  return g;
}

function buildEnclosure(scene, world, S, tex) {
  const spec = SPECIES[S.sp]; const alien = spec.kind === 'alien';
  const E = ringPoint(S.th), n = ringNormal(S.th);
  const dir = S.side === 'outer' ? 1 : -1;
  const dist = S.side === 'outer' ? 8.0 : 6.8;
  const cx = E.x + n.x * dist * dir, cz = E.z + n.z * dist * dir;
  const grp = new THREE.Group(); grp.position.set(cx, 0, cz);
  grp.rotation.y = Math.atan2(-n.x * dir, -n.z * dir); // local +z points to the path
  scene.add(grp);
  const hw = S.w / 2, hd = S.d / 2;
  const L = { ...S, cx, cz, hw, hd, alien, name: spec.name };
  // floor
  const floorTex = alien ? tex.rock : tex[S.floor || (['snake'].includes(S.sp) ? 'sand' : ['fox', 'pig', 'raccoon'].includes(S.sp) ? 'dirt' : 'grass')];
  const ft = floorTex.clone(); ft.needsUpdate = true; ft.repeat.set(S.w / 4, S.d / 4);
  const floorMat = alien ? new THREE.MeshStandardMaterial({ map: ft, color: '#7a74a0', roughness: .9, emissive: '#2b2550', emissiveIntensity: .3 }) : new THREE.MeshStandardMaterial({ map: ft, roughness: 1 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(S.w - .6, S.d - .6), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = .06; floor.receiveShadow = true; grp.add(floor);
  const inner = new THREE.Group(); inner.position.y = .06; grp.add(inner);
  if (alien) alienProps(inner, S, spec); else earthProps(inner, S, spec);
  // fence
  const fence = new THREE.Group(); grp.add(fence);
  if (alien) fieldFence(fence, hw, hd, S, spec);
  else if (S.sp === 'snake') glassFence(fence, hw, hd);
  else woodFence(fence, hw, hd, tex);
  // sign (faces the path, local +z): on the path side, beside the front corner the visitor arrives from,
  // angled towards them. It is read on the approach and sits at the edge of the view at the stop itself,
  // never between the camera and the animals.
  const sign = makeSign(spec);
  const pHere = grp.worldToLocal(ringPoint(S.th).clone()); const pNext = grp.worldToLocal(ringPoint(S.th + 2).clone());
  const fromLeft = (pNext.x - pHere.x) < 0; // camera arrives moving towards -x: put the sign on its left
  sign.position.set(fromLeft ? -(hw + 1.0) : hw + 1.0, 0, hd + 1.2);
  sign.rotation.y = fromLeft ? .55 : -.55;
  grp.add(sign);
  world.signs.push(sign);
  grp.updateMatrixWorld(true);
  const sw = sign.getWorldPosition(new THREE.Vector3());
  world.colliders.push({ type: 'circle', x: sw.x, z: sw.z, r: .55 });
  // collider (oriented rectangle in world space)
  world.colliders.push({ type: 'rect', cx, cz, hw: hw + .35, hd: hd + .35, rot: grp.rotation.y });
  const enc = { ...L, spec, group: grp, inner, floor, fence, sign, animals: [], center: new THREE.Vector3(cx, 0, cz), lookY: { vela: 2.0, tharn: 3.6, glomp: 1.1, grumble: 1.1, nyx: 1.6, skitter: .8, bloop: .9, deer: 1.4, horse: 1.3, cow: 1.2 }[S.sp] || 1.0, fov: { tharn: 50, glomp: 46, vela: 46 }[S.sp] || 40, pathTheta: S.th, side: S.side };
  world.enclosures.push(enc);
  return enc;
}

function makeSign(spec) {
  const g = new THREE.Group();
  const alien = spec.kind === 'alien';
  const postMat = new THREE.MeshStandardMaterial({ color: alien ? '#2a2a3a' : '#5a3a1e', roughness: .8, metalness: alien ? .6 : 0 });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, 2.4, 8), postMat); p.position.set(s * .85, 1.2, 0); p.castShadow = true; g.add(p); }
  const face = signTexture(spec, spec.kind);
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.38, .08), [postMat, postMat, postMat, postMat, new THREE.MeshStandardMaterial({ map: face, roughness: .55, emissive: '#ffffff', emissiveIntensity: alien ? .45 : .08, emissiveMap: face }), postMat]);
  board.position.y = 1.75; board.rotation.x = -.18; board.castShadow = true; g.add(board);
  // little cap roof for earth signs
  if (!alien) { const cap = new THREE.Mesh(new THREE.BoxGeometry(2.45, .1, .3), new THREE.MeshStandardMaterial({ color: '#8a1f2b', roughness: .7 })); cap.position.set(0, 2.55, .08); cap.rotation.x = -.18; g.add(cap); }
  else { const gl = new THREE.PointLight('#8ff3ff', 3, 6, 2); gl.position.set(0, 2.0, 1.2); g.add(gl); }
  return g;
}

function woodFence(g, hw, hd, tex) {
  const mat = new THREE.MeshStandardMaterial({ map: tex.wood, roughness: .9 });
  // low paddock fence: the visitor (eye 1.7 m) must see the animals over it
  const h = .95, step = 2.2;
  const sides = [[-hw, -hd, hw, -hd], [hw, -hd, hw, hd], [hw, hd, -hw, hd], [-hw, hd, -hw, -hd]];
  const geos = [];
  for (const [x1, z1, x2, z2] of sides) {
    const len = Math.hypot(x2 - x1, z2 - z1); const n = Math.round(len / step);
    for (let i = 0; i <= n; i++) { const t = i / n; const post = new THREE.BoxGeometry(.16, h, .16); post.translate(x1 + (x2 - x1) * t, h / 2, z1 + (z2 - z1) * t); geos.push(post); }
    const rails = new THREE.BoxGeometry(.06, .14, len); rails.rotateY(Math.atan2(x2 - x1, z2 - z1));
    for (const y of [.3, .6, .88]) { const r = rails.clone(); r.translate((x1 + x2) / 2, y, (z1 + z2) / 2); geos.push(r); }
  }
  const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = m.receiveShadow = true; g.add(m);
}
function glassFence(g, hw, hd) {
  // terrarium-style: a low glass sheet on a dark curb, top rail well below the visitor's eye line
  const glass = new THREE.MeshPhysicalMaterial({ color: '#cfeeff', transparent: true, opacity: .16, roughness: .05, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#5d6873', metalness: .7, roughness: .4 });
  const sides = [[-hw, -hd, hw, -hd], [hw, -hd, hw, hd], [hw, hd, -hw, hd], [-hw, hd, -hw, -hd]];
  for (const [x1, z1, x2, z2] of sides) {
    const len = Math.hypot(x2 - x1, z2 - z1); const rot = Math.atan2(x2 - x1, z2 - z1); const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    const p = new THREE.Mesh(new THREE.BoxGeometry(.04, .8, len), glass); p.position.set(mx, .55, mz); p.rotation.y = rot; g.add(p);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(.07, .06, len), frameMat); frame.position.set(mx, .95, mz); frame.rotation.y = rot; g.add(frame);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(.14, .18, len), frameMat); curb.position.set(mx, .09, mz); curb.rotation.y = rot; g.add(curb);
    for (const t of [0, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.08, .95, .08), frameMat); post.position.set(x1 + (x2 - x1) * t, .475, z1 + (z2 - z1) * t); g.add(post); }
  }
}
function fieldFence(g, hw, hd, L, spec) {
  const postMat = new THREE.MeshStandardMaterial({ color: '#3a3a4a', metalness: .8, roughness: .3, emissive: '#8ff3ff', emissiveIntensity: .4 });
  const sides = [[-hw, -hd, hw, -hd], [hw, -hd, hw, hd], [hw, hd, -hw, hd], [-hw, hd, -hw, -hd]];
  const postGeo = new THREE.CylinderGeometry(.05, .07, 1.5, 8);
  const tipGeo = new THREE.SphereGeometry(.09, 10, 10);
  const tipMat = new THREE.MeshStandardMaterial({ color: '#45d6d0', emissive: '#45d6d0', emissiveIntensity: 2 });
  const wallMat = new THREE.MeshBasicMaterial({ color: '#45d6d0', transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const walls = [];
  for (const [x1, z1, x2, z2] of sides) {
    const len = Math.hypot(x2 - x1, z2 - z1); const n = Math.max(2, Math.round(len / 2.5));
    for (let i = 0; i <= n; i++) { const t = i / n; const p = new THREE.Mesh(postGeo, postMat); p.position.set(x1 + (x2 - x1) * t, .75, z1 + (z2 - z1) * t); p.castShadow = true; g.add(p); const tip = new THREE.Mesh(tipGeo, tipMat); tip.position.set(p.position.x, 1.55, p.position.z); g.add(tip); }
    const w = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.4), wallMat.clone()); w.position.set((x1 + x2) / 2, .8, (z1 + z2) / 2); w.rotation.y = Math.atan2(x2 - x1, z2 - z1) + Math.PI / 2; g.add(w); walls.push(w);
  }
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.6, .8, .3, 16), postMat); disc.position.y = .15; g.add(disc);
  const light = new THREE.PointLight('#45d6d0', 6, L.w + 6, 2); light.position.set(0, 2.5, 0); g.add(light);
  g.userData.scan = { t: Math.random() * 6, walls, light, disc };
}

function earthProps(inner, L, spec) {
  const r = (s) => { let x = s; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; };
  const rnd = r(L.th * 7 + L.sp.length);
  const small = ['fox', 'raccoon', 'bunny', 'pig', 'snake', 'husky'].includes(L.sp); // tiny tenants: tiny scenery
  const rockMat = new THREE.MeshStandardMaterial({ map: rockTexture(), roughness: .95 });
  const geos = [];
  const nRocks = small ? 4 : 6;
  for (let i = 0; i < nRocks; i++) { const s = (small ? .2 : .35) + rnd() * (small ? .25 : .45); const g = new THREE.DodecahedronGeometry(1, 0); g.scale(s, s * .7, s); g.rotateY(rnd() * 6); const atSide = i >= nRocks - 2; g.translate(atSide ? (i % 2 ? -1 : 1) * (L.w / 2 - 1.0 - rnd()) : (rnd() - .5) * (L.w - 3), s * .35, atSide ? (rnd() - .5) * (L.d - 3) * .7 : -(L.d / 2) + 1.2 + rnd() * (L.d * .4)); geos.push(g); }
  const rocks = new THREE.Mesh(mergeGeometries(geos), rockMat); rocks.castShadow = rocks.receiveShadow = true; inner.add(rocks);
  const th = small ? .4 : .6, tw = small ? .18 : .25;
  const tuftGeo = new THREE.ConeGeometry(tw, th, 4); tuftGeo.translate(0, th / 2, 0);
  const tufts = [];
  for (let i = 0; i < (small ? 28 : 36); i++) { const g = tuftGeo.clone(); const atSide = rnd() < .55; g.translate(atSide ? (rnd() < .5 ? -1 : 1) * (L.w / 2 - .8 - rnd() * 1.2) : (rnd() - .5) * (L.w - 2), 0, atSide ? (rnd() - .5) * (L.d - 2) : -(L.d / 2) + .5 + rnd() * (L.d * .35)); tufts.push(g); }
  inner.add(new THREE.Mesh(mergeGeometries(tufts), new THREE.MeshStandardMaterial({ color: '#5e9b3a', roughness: 1, side: THREE.DoubleSide })));
  // a tree only where it cannot swallow the pen; small pens get a bush in the back corner instead
  if (L.w >= 10) { const tree = makeTree(rnd); tree.scale.setScalar(Math.min(.85, L.w / 14, L.d / 12)); tree.position.set(-(L.w / 2) + 1.6, 0, -(L.d / 2) + 1.6); inner.add(tree); }
  else { const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(small ? .55 : .8, 1), new THREE.MeshStandardMaterial({ color: '#4c9a3c', roughness: .9, flatShading: true })); bush.position.set(-(L.w / 2) + 1.0, .4, -(L.d / 2) + 1.0); bush.castShadow = true; inner.add(bush); }
  const trough = makeTrough(false); trough.position.set(-(L.w / 2) + 2.0, 0, (rnd() - .5) * 2); trough.rotation.y = Math.PI / 2; inner.add(trough);
  const water = makeWater(small ? 1.6 : 2.8, small ? 1.3 : 2.0); water.position.set((L.w / 2) - (small ? 1.4 : 2.2), 0, -(L.d / 2) + (small ? 1.4 : 2.2)); inner.add(water);
  // a hay bale for the herbivores, at the side so the front stays open
  if (['deer', 'cow', 'horse', 'sheep', 'alpaca'].includes(L.sp)) { const hay = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .9, 10), new THREE.MeshStandardMaterial({ color: '#d9b56a', roughness: 1 })); hay.rotation.z = Math.PI / 2; hay.position.set((L.w / 2) - 1.4, .5, (L.d / 2) - 1.2); hay.castShadow = true; inner.add(hay); }
  inner.userData = { trough, water, rnd };
}
function alienProps(inner, L, spec) {
  const r = (s) => { let x = s; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; };
  const rnd = r(L.th * 13 + L.sp.length);
  const crystalMat = new THREE.MeshStandardMaterial({ color: '#7de9f5', emissive: '#45d6d0', emissiveIntensity: .8, roughness: .2, metalness: .1, transparent: true, opacity: .9 });
  const geos = [];
  // crystals cluster along the back and the sides so the front stays open for viewing
  for (let i = 0; i < 10; i++) { const h = .4 + rnd() * 1.2; const g = new THREE.ConeGeometry(.15 + rnd() * .25, h, 5 + (rnd() * 3 | 0)); const back = i < 7; const x = back ? (rnd() - .5) * (L.w - 3) : (rnd() < .5 ? -1 : 1) * (L.w / 2 - 1.2); const z = back ? -(L.d / 2) + .8 + rnd() * 2.2 : (rnd() - .5) * (L.d - 3); g.translate(x, h / 2, z); geos.push(g); }
  const crystals = new THREE.Mesh(mergeGeometries(geos), crystalMat); crystals.castShadow = true; inner.add(crystals);
  const rockMat = new THREE.MeshStandardMaterial({ map: rockTexture(), color: '#8d86a8', roughness: .95 });
  const rg = []; for (let i = 0; i < 6; i++) { const s = .4 + rnd() * .6; const g = new THREE.DodecahedronGeometry(1, 0); g.scale(s, s * .6, s); g.rotateY(rnd() * 6); const side = i >= 4; g.translate(side ? (i % 2 ? -1 : 1) * (L.w / 2 - 1.0) : (rnd() - .5) * (L.w - 3), s * .3, side ? (rnd() - .5) * (L.d - 3) : -(L.d / 2) + 1.0 + rnd() * 1.5); rg.push(g); }
  const rocks = new THREE.Mesh(mergeGeometries(rg), rockMat); rocks.castShadow = rocks.receiveShadow = true; inner.add(rocks);
  const trough = makeTrough(true); trough.position.set(-(L.w / 2) + 1.8, 0, 0); trough.rotation.y = Math.PI / 2; inner.add(trough);
  const water = makeWater(2.8, 2.0, '#8ff3ff'); water.position.set((L.w / 2) - 2.2, 0, -(L.d / 2) + 2.0); inner.add(water);
  inner.userData = { trough, water, rnd };
}
function makeTree(rnd) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.18, .3, 2.4, 7), new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: .9 })); trunk.position.y = 1.2; trunk.castShadow = true; g.add(trunk);
  const foliage = new THREE.MeshStandardMaterial({ color: '#3f8a3a', roughness: .85, flatShading: true });
  for (let i = 0; i < 5; i++) { const s = 1 + rnd() * .8; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), foliage); m.position.set((rnd() - .5) * 1.6, 2.6 + rnd() * 1.2, (rnd() - .5) * 1.6); m.castShadow = true; g.add(m); }
  return g;
}
function makeTrough(alien) {
  const g = new THREE.Group();
  const mat = alien ? new THREE.MeshStandardMaterial({ color: '#3a3a4a', metalness: .7, roughness: .35 }) : new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: .9 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, .5, .7), mat); box.position.y = .25; box.castShadow = true; g.add(box);
  const food = new THREE.Mesh(new THREE.BoxGeometry(1.3, .18, .5), alien ? new THREE.MeshStandardMaterial({ color: '#c6a7ff', emissive: '#9a7cff', emissiveIntensity: 1.2 }) : new THREE.MeshStandardMaterial({ color: '#d9b56a', roughness: 1 }));
  food.position.y = .5; g.add(food); g.userData.food = food;
  return g;
}
function makeWater(w, d, color = '#3f9fdc') {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: .15, metalness: .1, transparent: true, opacity: .85 });
  const w1 = new THREE.Mesh(new THREE.CircleGeometry(1, 24), mat); w1.rotation.x = -Math.PI / 2; w1.scale.set(w / 2, d / 2, 1); w1.position.y = .07; g.add(w1);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, .12, 6, 28), new THREE.MeshStandardMaterial({ color: '#8d8678', roughness: .9 })); rim.rotation.x = Math.PI / 2; rim.scale.set(w / 2, d / 2, 1); rim.position.y = .12; g.add(rim);
  return g;
}

function scatterProps(scene, world, tex) {
  const r = (s) => { let x = s; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; };
  const rnd = r(1234);
  // trees around the outside
  const geos = []; const fol = [];
  for (let i = 0; i < 80; i++) {
    const a = rnd() * Math.PI * 2, rad = 46 + rnd() * 40; const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    const t = 2 + rnd() * 3;
    const trunk = new THREE.CylinderGeometry(.2, .35, t, 6); trunk.translate(x, t / 2, z); geos.push(trunk);
    for (let k = 0; k < 4; k++) { const s = 1.2 + rnd() * 1.2; const f = new THREE.IcosahedronGeometry(s, 0); f.translate(x + (rnd() - .5) * 2, t + rnd() * 1.5, z + (rnd() - .5) * 2); fol.push(f); }
  }
  const trunks = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: .95 })); trunks.castShadow = true; scene.add(trunks);
  const foliage = new THREE.Mesh(mergeGeometries(fol), new THREE.MeshStandardMaterial({ color: '#3f8a3a', roughness: .9, flatShading: true })); foliage.castShadow = true; scene.add(foliage);
  // lamp posts on the verge between the path and the enclosures — only in the gaps between enclosures
  const pts = world.path.pts; const N = pts.length;
  const encThetas = world.enclosures.map(e => e.pathTheta);
  const inGap = th => encThetas.every(t => { let d = Math.abs(th - t) % 360; d = Math.min(d, 360 - d); return d > 9; });
  const lampGeos = []; const lampLights = [];
  for (let i = 0; i < N; i += 20) {
    const p = pts[i]; const th = 90 + i / N * 360;
    if (!inGap(th)) continue;
    const a = pts[(i + 1) % N], b = pts[(i - 1 + N) % N];
    const dx = a.x - b.x, dz = a.z - b.z; const l = Math.hypot(dx, dz) || 1; const nx = -dz / l, nz = dx / l;
    const outward = (p.x * nx + p.z * nz) > 0 ? 1 : -1;
    const side = (i % 40 === 0) ? 1 : -1;
    const bx = p.x + nx * 2.1 * side * outward, bz = p.z + nz * 2.1 * side * outward;
    if (Math.hypot(bx, bz - RING.rz) < 5) continue;
    const pole = new THREE.CylinderGeometry(.06, .1, 3.2, 6); pole.translate(bx, 1.6, bz); lampGeos.push(pole);
    const head = new THREE.SphereGeometry(.22, 10, 10); head.translate(bx, 3.3, bz); lampGeos.push(head);
    if (lampLights.length < 8) lampLights.push(new THREE.Vector3(bx, 3.3, bz));
  }
  const lamps = new THREE.Mesh(mergeGeometries(lampGeos), new THREE.MeshStandardMaterial({ color: '#2a2a2a', metalness: .6, roughness: .5, emissive: '#ffcf7a', emissiveIntensity: .6 })); scene.add(lamps);
  for (const p of lampLights) { const l = new THREE.PointLight('#ffcf7a', 5, 9, 2); l.position.copy(p); scene.add(l); }
  // benches in the gaps, facing the path
  const benchGeos = [];
  for (let i = 10; i < N; i += 20) {
    const p = pts[i]; const th = 90 + i / N * 360; if (!inGap(th)) continue;
    const a = pts[(i + 1) % N], b = pts[(i - 1 + N) % N];
    const dx = a.x - b.x, dz = a.z - b.z; const l = Math.hypot(dx, dz) || 1; const nx = -dz / l, nz = dx / l;
    const outward = (p.x * nx + p.z * nz) > 0 ? 1 : -1;
    const bx = p.x + nx * 2.2 * outward, bz = p.z + nz * 2.2 * outward;
    if (Math.hypot(bx, bz - RING.rz) < 5) continue;
    benchGeos.push(benchGeo(bx, bz, Math.atan2(-nx * outward, -nz * outward)));
  }
  const bench = new THREE.Mesh(mergeGeometries(benchGeos), new THREE.MeshStandardMaterial({ map: tex.wood, roughness: .9 })); bench.castShadow = true; scene.add(bench);
  // ticket booth + balloon cart near the gate (outside)
  const booth = makeTicketBooth(tex); booth.position.set(-8, 0, RING.rz + 9); booth.rotation.y = Math.PI; scene.add(booth);
  world.colliders.push({ type: 'rect', cx: -8, cz: RING.rz + 9, hw: 2.2, hd: 2.2, rot: 0 });
  const cart = makeBalloonCart(); cart.position.set(6.5, 0, RING.rz + 7); cart.rotation.y = -.4; scene.add(cart);
  world.colliders.push({ type: 'circle', x: 6.5, z: RING.rz + 7, r: 1.2 });
  // alien skyline on the horizon
  const spireGeos = []; const spMat = new THREE.MeshStandardMaterial({ color: '#2d2a4a', emissive: '#5a3f9a', emissiveIntensity: .5, roughness: .5, metalness: .3 });
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2 + .1; const rad = 118 + rnd() * 20; const h = 10 + rnd() * 30; const g = new THREE.CylinderGeometry(.6 + rnd() * 1.5, 4 + rnd() * 4, h, 5 + (rnd() * 3 | 0)); g.translate(Math.cos(a) * rad, h / 2, Math.sin(a) * rad); spireGeos.push(g); }
  scene.add(new THREE.Mesh(mergeGeometries(spireGeos), spMat));
  // parked saucers
  for (let i = 0; i < 2; i++) { const s = makeSaucer(); s.position.set(-16 + i * 34, 7 + i * 1.5, RING.rz + 16 + i * 3); Object.assign(s.userData, { base: s.position.y, ph: i * 2 }); scene.add(s); world.saucers.push(s); }
  // ringed planet + moon
  const planet = new THREE.Group();
  planet.add(new THREE.Mesh(new THREE.SphereGeometry(26, 32, 32), new THREE.MeshBasicMaterial({ color: '#c98ad9', fog: false })));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(40, 1.6, 8, 64), new THREE.MeshBasicMaterial({ color: '#e6c3f0', transparent: true, opacity: .7, fog: false })); ring.rotation.x = Math.PI / 2.3; ring.rotation.y = .3; planet.add(ring);
  planet.position.set(-150, 60, -230); scene.add(planet); world.planet = planet;
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 24), new THREE.MeshBasicMaterial({ color: '#9ad9ff', fog: false })); moon.position.set(170, 95, -160); scene.add(moon);
}
function benchGeo(x, z, rot) {
  const wood = new THREE.BoxGeometry(1.8, .08, .5); wood.translate(0, .5, 0);
  const back = new THREE.BoxGeometry(1.8, .5, .06); back.translate(0, .85, -.25);
  const l1 = new THREE.BoxGeometry(.08, .5, .45); l1.translate(-.7, .25, 0);
  const l2 = l1.clone(); l2.translate(1.4, 0, 0);
  const merged = mergeGeometries([wood, back, l1, l2]);
  merged.rotateY(rot); merged.translate(x, 0, z); return merged;
}
function makeTicketBooth(tex) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 2.4), new THREE.MeshStandardMaterial({ map: tex.wood, color: '#d8b98a', roughness: .9 })); body.position.y = 1.3; body.castShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.4, 4), new THREE.MeshStandardMaterial({ color: '#8a1f2b', roughness: .8 })); roof.position.y = 3.3; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .9), new THREE.MeshStandardMaterial({ color: '#1b2430', roughness: .2, metalness: .5 })); win.position.set(0, 1.7, 1.21); g.add(win);
  const signC = document.createElement('canvas'); signC.width = 512; signC.height = 128; const ctx = signC.getContext('2d');
  ctx.fillStyle = '#ffd36b'; ctx.fillRect(0, 0, 512, 128); ctx.fillStyle = '#1b2430'; ctx.font = '900 56px Impact, "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('TICKETS · ALL SPECIES', 256, 64);
  const st = new THREE.CanvasTexture(signC); st.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .8), new THREE.MeshStandardMaterial({ map: st, emissive: '#ffffff', emissiveMap: st, emissiveIntensity: .25 })); sign.position.set(0, 2.95, 1.22); g.add(sign);
  return g;
}
function makeBalloonCart() {
  const g = new THREE.Group();
  const cart = new THREE.Mesh(new THREE.BoxGeometry(1.4, .9, .8), new THREE.MeshStandardMaterial({ color: '#45d6d0', roughness: .6 })); cart.position.y = .75; cart.castShadow = true; g.add(cart);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.3, .08, 8, 16), new THREE.MeshStandardMaterial({ color: '#333', roughness: .8 })); w.position.set(s * .7, .3, 0); w.rotation.y = Math.PI / 2; g.add(w); }
  const colors = ['#ff5c8a', '#8ff3ff', '#ffd36b', '#c6a7ff', '#7de97d'];
  const balloons = [];
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.28, 12, 12), new THREE.MeshStandardMaterial({ color: colors[i % 5], roughness: .3, metalness: .1 })); const a = i / 7 * 6.28; b.position.set(Math.cos(a) * .5, 2.4 + Math.random() * .6, Math.sin(a) * .5); b.scale.y = 1.2; b.castShadow = true; g.add(b); balloons.push(b); const str = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, b.position.y - 1.2, 3), new THREE.MeshStandardMaterial({ color: '#fff' })); str.position.set(b.position.x * .5, (b.position.y + 1.2) / 2, b.position.z * .5); g.add(str); }
  g.userData.balloons = balloons;
  return g;
}
function makeSaucer() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.6, 20, 10), new THREE.MeshStandardMaterial({ color: '#b8c4d0', metalness: .9, roughness: .25 })); body.scale.set(1, .3, 1); g.add(body);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.8, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#8ff3ff', transparent: true, opacity: .45, roughness: .05 })); dome.position.y = .35; g.add(dome);
  const lights = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const l = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffb347' })); l.position.set(Math.cos(a) * 1.3, -.05, Math.sin(a) * 1.3); g.add(l); lights.push(l); }
  g.userData.lights = lights;
  return g;
}

function computeTour(world) {
  // Tour curve: from outside the gate, through the gate onto the ring, then counter-clockwise around, back to the gate.
  const lead = [new THREE.Vector3(0, 1.7, RING.rz + 7), new THREE.Vector3(0, 1.7, RING.rz + 3), new THREE.Vector3(0, 1.7, RING.rz)];
  const ring = world.ring; const N = 480; const loop = [];
  // the ring's own parameter 0 is at theta = 90° (the gate), increasing with theta — exactly the tour direction
  for (let i = 0; i < N; i++) loop.push(ring.getPointAt((i / N) % 1).clone().setY(1.7));
  const pts = [...lead, ...loop, new THREE.Vector3(0, 1.7, RING.rz + 4)];
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .5);
  // parameter of each stop along the curve
  const L = curve.getLength(); const div = 800; const lens = [0]; let acc = 0; let prev = curve.getPointAt(0);
  for (let i = 1; i <= div; i++) { const p = curve.getPointAt(i / div); acc += p.distanceTo(prev); prev = p; lens.push(acc); }
  const uAtPoint = (pt) => { let best = 0, bd = 1e9; for (let i = 0; i <= div; i++) { const p = curve.getPointAt(i / div); const d = (p.x - pt.x) ** 2 + (p.z - pt.z) ** 2; if (d < bd) { bd = d; best = i; } } return lens[best] / L; };
  const stops = [{ id: 'gate', title: 'COSMIC ZOO', sub: 'welcome', u: 0.0 }];
  for (const enc of world.enclosures) { const p = ringPoint(enc.pathTheta); stops.push({ id: enc.sp, enc, u: uAtPoint(p) }); }
  stops.sort((a, b) => a.u - b.u);
  // Voronoi zone of every stop (half-way to the neighbours) — the tour looks at one stop at a time
  for (let i = 0; i < stops.length; i++) {
    const s = stops[i]; const prev = stops[i - 1], next = stops[i + 1];
    s.lo = prev ? (prev.u + s.u) / 2 : 0; s.hi = next ? (s.u + next.u) / 2 : 1;
  }
  // Variable speed: the camera slows to 40 % right at a stop and cruises in between, so every
  // enclosure gets a proper look while the whole lap still takes the same 60 s.
  const M = 2000; const cum = [0]; let tt = 0;
  const speedAt = u => 1 - .6 * Math.max(0, ...stops.map(s => 1 - Math.abs(s.u - u) / .03));
  for (let i = 1; i <= M; i++) { const u0 = (i - 1) / M, u1 = i / M; tt += (u1 - u0) / ((speedAt(u0) + speedAt(u1)) / 2); cum.push(tt); }
  const timeToU = t => { const T = Math.min(1, Math.max(0, t)) * tt; let lo = 0, hi = M; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] < T) lo = mid; else hi = mid; } const f = (T - cum[lo]) / (cum[hi] - cum[lo] || 1); return (lo + f) / M; };
  world.tour = { curve, stops, length: L, timeToU };
}
