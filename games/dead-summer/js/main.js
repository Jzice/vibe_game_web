// DEAD SUMMER — phase 1 core: renderer, camera, player, loop, debug hooks
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildMaterials, wetU, mulberry, M } from './tex.js';
import { col, Batch } from './batch.js';
import { world, car as buildCar } from './props.js';
import { buildWorld, heroU, trail } from './world.js';
import { buildSubway } from './subway.js';
import { drawLogo } from './logo.js';
import { ITEMS, DEFAULTS, equip, dressDefault, gearStats, pickupMesh } from './gear.js';
import { Env } from './env.js';
import { Hud } from './hud.js';
import { audio } from './audio.js';
import { makeFx } from './fx.js';
import { WEAPONS, AMMO, FIREARMS, addWeapons, weaponPickup } from './weapons.js';
import { makeLightPool } from './lightpool.js';
import { makeHuman, dressHero, animateHuman, refreshSilhouette, Zombie, loadChars, rimU, events, floorY, addRim, pose, mk, G as GEO, pt } from './entities.js';

const qs = new URLSearchParams(location.search);
const YAW = Math.PI / 6, PITCH = 38 * Math.PI / 180, DIST = 70;
const FWD = new THREE.Vector3(Math.sin(YAW), 0, -Math.cos(YAW)), RIGHT = new THREE.Vector3(Math.cos(YAW), 0, Math.sin(YAW));

async function start() {
  try { await Promise.all([document.fonts.load('40px "Bebas Neue"'), document.fonts.load('500 20px "Oswald"')]); } catch (e) { /* fallback fonts */ }
  { const lc = document.getElementById('logo'); if (lc) drawLogo(lc, 1600); window.__logo = () => { const c = document.createElement('canvas'); drawLogo(c, 1600); return c.toDataURL('image/png'); }; }
  const canvas = document.getElementById('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1)); renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, innerWidth / innerHeight, 6, 700);

  await loadChars();
  // keep close surfaces from blowing out under point/spot lights
  THREE.ShaderChunk.lights_pars_begin = THREE.ShaderChunk.lights_pars_begin.replace('max( pow( lightDistance, decayExponent ), 0.01 )', 'max( pow( lightDistance, decayExponent ), decayExponent > 1.99 ? 50.0 : 1.6 )');
  { // surface dissolve for every fogged material: world position varying + radius smuggled in the integer part of fogDensity
    const SC = THREE.ShaderChunk; SC.fog_pars_vertex = SC.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vSurfW;'); SC.fog_pars_fragment = SC.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vSurfW;');
    SC.fog_vertex = SC.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vSurfW = ( inverse( viewMatrix ) * vec4( mvPosition.xyz, 1.0 ) ).xyz;');
    SC.fog_fragment = SC.fog_fragment.replace('fogDensity * fogDensity', 'fract( fogDensity ) * fract( fogDensity )').replace('#ifdef USE_FOG', `#ifdef USE_FOG
    #ifdef FOG_EXP2
    { float sR = floor( fogDensity ) * 0.25; if ( sR > 0.0 && vSurfW.y > -0.4 ) { float sn = ( sin( vSurfW.x * 0.9 ) + sin( vSurfW.z * 1.1 + vSurfW.x * 0.37 ) + sin( vSurfW.x * 2.3 - vSurfW.z * 1.9 ) * 0.6 + sin( vSurfW.z * 5.3 + vSurfW.y * 3.0 + vSurfW.x * 4.1 ) * 0.3 ) * 0.4;
      float sd = length( vSurfW.xz - vec2( 12.05, 34.0 ) ) + sn * min( 5.0, sR * 0.25 ); if ( sd < sR ) discard; float se = smoothstep( sR + 1.6, sR, sd ); gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( vec3( 0.02, 0.014, 0.01 ), vec3( 0.22, 0.17, 0.12 ), smoothstep( 0.8, 1.0, se ) ), se ); } }
    #endif`); }
  buildMaterials(); addRim(M.leaves, 0.3);
  const env = new Env(scene);
  const n0 = scene.children.length, W = buildWorld(scene); const surface = scene.children.slice(n0).filter((o) => !o.isLight && o.type !== 'Object3D'); buildSubway(scene); surface.push(...world.subway.surf);

  // ---------------- player
  const heroOpts = { shirt: 0x8a8d8c, pants: 0x9d8c66, skin: 0xc79a78, hair: 0x3a2a1c, boots: 0x5e422e, glove: 0x8a6a50 };
  const ph = makeHuman(heroOpts); dressHero(ph, addWeapons); dressDefault(ph); ph.sil = true; refreshSilhouette(ph);
  scene.add(ph.root); ph.root.position.set(27, 0, -12.5);
  const owned = Object.values(DEFAULTS).filter((id) => ITEMS[id].name !== '—');
  const player = {
    h: ph, p: ph.root.position, floor: 0, y: 0, body: 0, gear: gearStats(ph.gear, 0.1), battery: 100, batteries: 1, swapT: 0, driving: false, facing: 0, slot: -1, torchOn: true,
    weapon: 'crowbar', melee: 'crowbar', dur: { crowbar: 46, bat: 100, machete: 100 }, guns: ['pistol'], mag: { pistol: 7, shotgun: 0, rifle: 0 }, res: { '9mm': 14, '12ga': 0, '308': 0 },
    aimA: 0, aimV: 0, reloadT: 0, reloadW: null, cycleT: 0, ejectT: 0, ejectW: null, recoil: 0, bandages: 2, food: 3, stepAcc: 0, stepCd: 0, buzzT: 0, dead: false, hurtT: 0, swingT: 0, speed: 0,
    stats: { health: 78, stamina: 100, hunger: 62, thirst: 48, sleep: 66 },
    hurt(d) { if (this.dead) return; this.stats.health -= d * (1 - Math.min(0.75, this.gear.armor / 40)); this.hurtT = 0.5; ph.hitF = true; sfx('hurt'); if (this.stats.health <= 0) { this.stats.health = 0; this.dead = true; hud.toast('YOU DIED — RESPAWNING'); this.respawn = 4; } },
  };
  // headlamp beam: far + narrow when standing, shorter when walking, short + wide + swaying when running
  const BEAM = { stand: { range: 30, ang: 0.24, I: 1500, sway: 0, lead: 15 }, walk: { range: 17, ang: 0.33, I: 800, sway: 0.012, lead: 9 }, run: { range: 10.5, ang: 0.5, I: 760, sway: 0.06, lead: 5.5 } }, beam = { ...BEAM.stand };
  const torch = new THREE.SpotLight(0xfff0d0, 0, 30, 0.24, 0.6, 2); torch.castShadow = true; torch.shadow.mapSize.set(512, 512); torch.shadow.camera.near = 0.4; torch.shadow.camera.far = 34; torch.shadow.bias = -0.002; torch.shadow.normalBias = 0.04;
  scene.add(torch, torch.target);
  const coneU = { uOp: { value: 0 } };
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 28, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: coneU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ vUv = uv; vN = normalMatrix*normal; vec4 mv = modelViewMatrix*vec4(position,1.0); vP = mv.xyz; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float uOp; varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ float f = abs(dot(normalize(vN + vec3(1e-5)), normalize(vP))); gl_FragColor = vec4(max(vec3(0.0), vec3(1.0,0.95,0.82)*uOp*pow(clamp(vUv.y,0.0001,1.0),1.6)*f*f), 1.0); }' }));
  cone.frustumCulled = false; cone.renderOrder = 6; scene.add(cone);
  // all sound goes through js/audio.js (synthesized, positional); sfx() = play at the hero
  const logS = (k) => { G.log.push(k); if (G.log.length > 400) G.log.splice(0, 200); };
  function sfx(kind, p) { logS(kind); audio.play(kind, player.p.x, player.p.y + 1.2, player.p.z, p); }
  function sfxAt(kind, x, y, z, p) { logS(kind); audio.play(kind, x, y, z, p); }
  const aura = new THREE.PointLight(0xffdcb8, 0, 6, 1.4); scene.add(aura);
  // soft contact shadow under the hero
  const bc = document.createElement('canvas'); bc.width = bc.height = 64; { const bg = bc.getContext('2d'), gr = bg.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); bg.fillStyle = gr; bg.fillRect(0, 0, 64, 64); }
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); blob.renderOrder = 3; scene.add(blob);
  // ---------------- driveable pickup
  const carHead = M.head.clone(), carTail = M.tail.clone(), vb = new Batch(), vg = new THREE.Group();
  buildCar(vb, 0, 0, 0, 'pickup', { c: 0xd8d6cc, noCol: true, headMat: carHead, tailMat: carTail, rack: true, tilt: 0 }); vb.build(vg); scene.add(vg);
  const car = { g: vg, x: 9.6, z: -9.2, ry: -0.62, vd: -0.62, v: 0, pv: 0, roll: 0, pitch: 0, slip: 0, fuel: 40 }, vel = new THREE.Vector3(), pickMeshes = [];
  const coneC = cone.material.clone(), hcone = new THREE.Mesh(cone.geometry, coneC); hcone.rotation.y = Math.PI / 2; hcone.position.set(2.7, 0.95, 0); hcone.scale.set(4.2, 1.5, 15); hcone.frustumCulled = false; hcone.renderOrder = 6; vg.add(hcone);
  const headL = new THREE.SpotLight(0xfff0c8, 0, 46, 0.52, 0.6, 1.3); headL.position.set(2.7, 0.95, 0); headL.target.position.set(14, -0.4, 0); vg.add(headL, headL.target);
  const tailL = new THREE.PointLight(0xff2010, 0, 9, 1.6); tailL.position.set(-3.1, 0.9, 0); vg.add(tailL);
  // ---------------- loot pickups + equipment preview
  for (const [id, x, z, ry] of world.pickups) { const m = pickupMesh(id); m.position.set(x, 0.07, z); m.rotation.y = ry; m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(m); world.interact.push({ x, z, r: 1.7, label: 'TAKE ' + ITEMS[id].name, item: id, mesh: m, y: 1.1 }); }
  // AA battery packs (respawn slowly) + searchable desks / cars
  const carried = () => player.batteries * 0.1 + player.guns.reduce((a, g) => a + ({ pistol: 0.9, shotgun: 3.4, rifle: 3.9 })[g], 0) + Object.keys(AMMO).reduce((a, k) => a + player.res[k] * AMMO[k].w, 0);
  const refreshGear = () => { player.gear = gearStats(ph.gear, carried()); if (invOpen) hud.inventory(invOpen, ph.gear, owned, player.gear, player.batteries, player); };
  { const yl = mk(0xe8c020, 0.5), bk = mk(0x1a1a1a, 0.5), FH = world.stairs.H;
    for (const [x, z, f = 0, n = 2] of [[19.4, -19.6], [12.2, -24.8], [22.6, -23.6, 0, 1], [16, -24.4], [42, 16.4], [36.2, 19.8], [38.6, 14.6, 1], [46, 21.8, 1], [34, 23.4, 1, 1], [16.5, 14.8], [11.2, 18.2, 0, 1], [-23, 16.5], [-17, 14.2, 0, 1], [-23.5, -21.5], [-19.6, -25.4, 0, 1], [64.4, -65.6, 0, 1], [-26, -101.4, 0, 1]]) {
      const m = new THREE.Group(); pt(m, GEO.box, bk, 0, 0.03, 0, 0.26, 0.05, 0.2); for (let i = 0; i < 3; i++) pt(m, GEO.cyl, yl, -0.07 + i * 0.07, 0.07, 0, 0.03, 0.17, 0.03, Math.PI / 2); m.position.set(x, f * FH + 0.07, z); m.rotation.y = x * 7; scene.add(m);
      world.interact.push({ x, z, r: 1.5, floor: f, label: 'TAKE BATTERIES', bat: n, mesh: m, y: 1.0, cool: 0 }); }
    for (const [x, z, f = 0] of [[34.5, 18.7], [41.5, 19.7], [37, 13.1, 1], [44, 13.1, 1]]) world.interact.push({ x, z, r: 1.3, floor: f, label: 'SEARCH DESK', pBat: 0.6, y: 1.8 });
    for (const [x, z] of [[15.5, -11.6], [-29, -11.5], [36, 8.6], [62, 2.2], [-1.2, 1.6]]) world.interact.push({ x, z, r: 2.7, label: 'SEARCH CAR', pBat: 0.35, y: 2.0 }); }
  // weapons lying around: bat in the store workshop, machete in the yellow house, shotgun by the police car, rifle in the grain elevator office
  for (const [id, x, z, ry] of [['bat', 22.3, -24.0, 0.4], ['machete', -17.6, 14.2, 2.1], ['shotgun', 31.8, -10.2, 1.2], ['rifle', -23.0, -100.6, 0.3]]) {
    const m = weaponPickup(id); m.position.set(x, 0.07, z); m.rotation.y = ry; scene.add(m); world.interact.push({ x, z, r: 1.6, label: 'TAKE ' + WEAPONS[id].name, weapon: id, mesh: m, y: 1.1 }); }
  world.interact.push({ x: 29.6, z: -8.6, r: 2.6, label: 'SEARCH POLICE CAR', ammo: { '12ga': 0.75, '9mm': 0.6 }, y: 2.2 }, { x: -27.5, z: -102.5, r: 1.5, label: 'SEARCH DESK', ammo: { '308': 0.75, '9mm': 0.2 }, y: 1.8 }, { x: 33.6, z: -25.9, r: 1.5, label: 'SEARCH CRATES', ammo: { '12ga': 0.4, '308': 0.2 }, y: 1.6 });
  // ammo odds per kind of place (shelves, cars, office desks, gas station, subway)
  for (const it of world.interact) if (!it.ammo && !it.item && !it.weapon && !it.bat) for (const [re, a] of [[/CAR/, { '9mm': 0.25, '12ga': 0.15 }], [/DESK|RECEPTION|MEETING|SERVER/, { '9mm': 0.35, '308': 0.08 }], [/SHELVES|STORAGE|WORKBENCH|COUNTER/, { '12ga': 0.25, '9mm': 0.15, '308': 0.12 }], [/TICKET|VENDING/, { '9mm': 0.35, '12ga': 0.1 }]]) if (re.test(it.label)) { it.ammo = a; break; }
  const pv = { r: new THREE.WebGLRenderer({ canvas: document.getElementById('prev'), alpha: true, antialias: true }), s: new THREE.Scene(), c: new THREE.PerspectiveCamera(28, 380 / 560, 0.5, 30), h: makeHuman(heroOpts) };
  pv.r.setSize(760, 1120, false); pv.r.toneMapping = THREE.ACESFilmicToneMapping; pv.c.position.set(0, 1.3, 4.25); pv.c.lookAt(0, 0.96, 0); dressHero(pv.h, addWeapons); dressDefault(pv.h); pv.s.add(pv.h.root);
  pv.h.crowbar.visible = false; pv.h.backBar.visible = true;
  { const k = new THREE.DirectionalLight(0xfff0dc, 2.6); k.position.set(2.5, 4, 3.5); const r = new THREE.DirectionalLight(0x62d8c8, 2.2); r.position.set(-3, 2.5, -3); pv.s.add(k, r, new THREE.HemisphereLight(0xbfd0e8, 0x3a3228, 1.1)); }
  let invOpen = false;
  function setGear(slot, id) { equip(ph, slot, id); equip(pv.h, slot, id); if (pv.h.backBar) pv.h.backBar.visible = true; if (slot === 'WEAPON') { player.melee = id; if (player.slot > 1 && player.slot < 5) player.slot = 1; } refreshGear(); hud.inventory(invOpen, ph.gear, owned, player.gear, player.batteries, player); }
  function loot(id) { if (!owned.includes(id)) owned.push(id); setGear(ITEMS[id].slot, id); hud.toast('EQUIPPED: ' + ITEMS[id].name); }
  // weapons lying in the world: melee goes through the gear system (WEAPON slot), firearms into the gun list with a few rounds
  function lootWeapon(id) {
    const W = WEAPONS[id]; sfx('pick');
    if (W.melee) { player.dur[id] = 100; loot(id); player.slot = 1; hud.toast('TOOK ' + W.name + ' — HOTKEY 2'); }
    else { if (!player.guns.includes(id)) player.guns.push(id); player.mag[id] = W.mag; player.res[W.ammo] += id === 'shotgun' ? 6 : 5; player.slot = W.slot; hud.toast('TOOK ' + W.name + ' — HOTKEY ' + (W.slot + 1)); refreshGear(); }
  }
  function toggleInv(o) { const was = invOpen; invOpen = o ?? !invOpen; if (was !== invOpen) sfx('zip', { close: !invOpen }); hud.inventory(invOpen, ph.gear, owned, player.gear, player.batteries, player); document.body.style.cursor = invOpen ? 'default' : 'crosshair'; }
  document.getElementById('inv').addEventListener('mousedown', (e) => { e.stopPropagation(); const r = e.target.closest('.row'); if (!r) return; if (r.dataset.eq) setGear(ITEMS[r.dataset.eq].slot, r.dataset.eq); else if (r.dataset.un) setGear(r.dataset.un, DEFAULTS[r.dataset.un]); else if (r.dataset.gun) { selectSlot(WEAPONS[r.dataset.gun].slot); hud.inventory(invOpen, ph.gear, owned, player.gear, player.batteries, player); } });
  function enterExit() {
    if (player.driving) { const sx = Math.sin(car.ry), cz = Math.cos(car.ry); for (const k of [-1.9, 1.9, -2.6, 2.6]) { const x = car.x + sx * k, z = car.z + cz * k; if (!col.blocked(x, z, 0.4)) { player.p.set(x, 0, z); break; } } player.driving = false; ph.root.visible = true; car.v = 0; }
    else if (Math.hypot(car.x - player.p.x, car.z - player.p.z) < 3.4) { player.driving = true; ph.root.visible = false; player.reloadT = 0; hud.toast('W/S THROTTLE · A/D STEER · E EXIT'); }
    audio.engine(player.driving); G.log.push(player.driving ? 'engineOn' : 'engineOff');
  }
  // hinged doors: pushed open by whoever walks through, spring back slowly
  const doorMat = new THREE.MeshStandardMaterial({ map: M.car.map, roughness: 0.6, metalness: 0.2 });
  for (const d of world.doors) { const g = new THREE.Group(); g.position.set(d.hx, d.y, d.hz); const m = new THREE.Mesh(new THREE.BoxGeometry(d.w * 0.96, 2.08, 0.06), doorMat.clone()); m.material.color.set(d.c); m.position.set(d.w * 0.48, 1.06, 0); m.castShadow = m.receiveShadow = true;
    const win = new THREE.Mesh(new THREE.BoxGeometry(d.w * 0.6, 0.7, 0.07), M.carGlass); win.position.set(d.w * 0.48, 1.5, 0); g.add(m, win); g.rotation.y = d.ns ? 0 : -Math.PI / 2; d.base = g.rotation.y; d.a = 0; d.va = 0; d.g = g; scene.add(g); surface.push(g); }
  function stepDoors(dt) { for (const d of world.doors) { let push = 0; const cx = d.hx + (d.ns ? d.w / 2 : 0), cz = d.hz + (d.ns ? 0 : d.w / 2);
      const feel = (x, z, fl) => { if (fl !== d.layer) return; const dx = x - cx, dz = z - cz, along = d.ns ? dx : dz, acr = d.ns ? dz : dx; if (Math.abs(along) < d.w * 0.7 && Math.abs(acr) < 1.25) push += Math.sign(acr || 1) * (1.3 - Math.abs(acr)) * (d.ns ? 1 : -1); };
      feel(player.p.x, player.p.z, player.floor); for (const z of zombies) if (!z.dead && Math.abs(z.p.x - cx) < 2 && Math.abs(z.p.z - cz) < 2) feel(z.p.x, z.p.z, z.floor);
      d.va += (push * 26 - d.a * (push ? 0 : 3.2) - d.va * 4.5) * dt; d.cr = (d.cr || 0) - dt; if (Math.abs(d.va) > 1.6 && d.cr <= 0) { d.cr = 1.4; sfxAt('door', cx, d.y + 1.2, cz); } d.a = Math.max(-1.75, Math.min(1.75, d.a + d.va * dt)); if (Math.abs(d.a) >= 1.75) d.va = 0; d.g.rotation.y = d.base + d.a; } }
  const muzzle = new THREE.PointLight(0xffc070, 0, 14, 1.6); scene.add(muzzle);
  const fx = makeFx(scene, col); fx.onLand = (x, y, z, type, n) => audio.play('casing', x, y, z, { type, n }); let shake = 0;

  // ---------------- zombies
  const zr = mulberry(99), zombies = world.spawn.map(([x, z, t, f]) => new Zombie(scene, x, z, zr, t, f ?? 0));
  const hud = new Hud();

  // ---------------- post
  const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: qs.has('hq') ? 4 : 0, stencilBuffer: true });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.5, 0.6, 1.0); composer.addPass(bloom);
  const tilt = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uN: { value: 20 }, uFocus: { value: 0.5 }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) }, uAmt: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uN; uniform float uFocus; uniform vec2 uRes; uniform float uAmt; varying vec2 vUv;
      void main(){ float d = abs(vUv.y - uFocus); float r = smoothstep(0.12, 0.5, d) * uRes.y * 0.0095 * uAmt;
        vec3 c = texture2D(tDiffuse, vUv).rgb; float n = 1.0;
        if (r > 0.3) { for (int i = 0; i < 20; i++) { float fi = float(i); if (fi >= uN) break; float a = fi*2.39996; float rad = sqrt((fi+0.5)/uN)*r; c += texture2D(tDiffuse, vUv + vec2(cos(a),sin(a))*rad/uRes).rgb; n += 1.0; } }
        gl_FragColor = vec4(c/n, 1.0); }`,
  });
  composer.addPass(tilt);
  composer.addPass(new OutputPass());
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uDay: { value: 0 }, uRain: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform float uDay; uniform float uRain; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299,0.587,0.114));
        // day: warm hazy sepia, lifted blacks. night: deep blue-black
        vec3 sep = l*vec3(1.10,0.97,0.74); c = mix(c, sep, 0.27*uDay*(1.0-uRain*0.6)); c = mix(c, c*0.93+vec3(0.115,0.1,0.07), uDay*0.9);
        c = mix(c, c*vec3(0.92,0.98,1.1), (1.0-uDay)*0.6); c = mix(c, vec3(l)*vec3(0.95,1.0,1.06), uRain*0.2);
        vec2 q = (vUv-0.5)*vec2(1.12,1.0); float v = smoothstep(0.38, 0.95, length(q)*1.25); c *= mix(1.0, 0.32+0.46*uDay, v);
        c += (h(vUv*vec2(1920.0,1080.0)+fract(uTime)*91.7)-0.5)*0.045;
        gl_FragColor = vec4(c,1.0); }`,
  });
  composer.addPass(finish);

  // ---------------- input
  const keys = {}; const mouse = new THREE.Vector2(0.2, 0.1); let mouseDown = false, skyLook = 0, forcedAim = null;
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'F1') { e.preventDefault(); const h = document.getElementById('help'); h.style.display = h.style.display === 'block' ? 'none' : 'block'; }
    if (e.code === 'BracketLeft') env.setTime(env.time - 1); if (e.code === 'BracketRight') env.setTime(env.time + 1); if (e.code === 'KeyT') env.setTime(env.time + 3);
    if (e.code === 'KeyQ') { setQuality(quality === 'low' ? 'auto' : 'low'); }
    if (e.code === 'F9') { e.preventDefault(); env.auto = false; env.rainTarget = env.rainTarget > 0 ? 0 : 0.8; hud.toast(env.rainTarget ? 'RAIN' : 'CLEARING'); }
    if (e.code === 'KeyR' && !e.repeat) startReload();
    if (e.code === 'KeyM' && !e.repeat) { const m = audio.mute(); hud.toast(m ? 'SOUND OFF (M)' : 'SOUND ON (M)'); }
    if (e.code === 'Digit1') { player.torchOn = !player.torchOn; player.slot = player.torchOn ? 0 : -1; sfx('torch'); }
    if (e.code === 'KeyL') { player.torchOn = !player.torchOn; sfx('torch'); }
    if ((e.code === 'KeyB' || e.code === 'Digit8') && player.swapT <= 0) { if (player.batteries < 1) hud.toast('NO SPARE BATTERIES'); else if (player.battery > 95) hud.toast('BATTERY IS FULL'); else { player.batteries--; player.swapT = 0.9; sfx('battery'); hud.toast('SWAPPING BATTERY…'); refreshGear(); } }
    if (e.code === 'Digit2') { if (player.slot === 1) { const ms = ['crowbar', 'bat', 'machete'].filter((m) => owned.includes(m)); if (ms.length > 1) { setGear('WEAPON', ms[(ms.indexOf(player.melee) + 1) % ms.length]); sfx('pick'); hud.toast(WEAPONS[player.melee].name); } } else selectSlot(1); }
    for (let i = 3; i <= 5; i++) if (e.code === 'Digit' + i) selectSlot(i - 1);
    if (e.code === 'Digit6') { if (player.bandages < 1) hud.toast('NO BANDAGES'); else if (player.stats.health >= 100) hud.toast('NOT HURT'); else { player.bandages--; player.stats.health = Math.min(100, player.stats.health + 25); sfx('zip', { close: true }); hud.toast('BANDAGED +25 HEALTH'); } }
    if (e.code === 'Digit7') { if (player.food < 1) hud.toast('NO FOOD'); else { player.food--; player.stats.hunger = Math.min(100, player.stats.hunger + 30); sfx('rummage'); hud.toast('ATE CANNED BEANS +30'); } }
    if (e.code === 'KeyI' || (e.code === 'Escape' && invOpen)) toggleInv(); if (e.code === 'KeyE') enterExit();
    if (e.code === 'KeyF' && near && near.item) { sfx('pick'); loot(near.item); scene.remove(near.mesh); world.interact.splice(world.interact.indexOf(near), 1); near = null; }
    else if (e.code === 'KeyF' && near && near.weapon) { lootWeapon(near.weapon); scene.remove(near.mesh); world.interact.splice(world.interact.indexOf(near), 1); near = null; }
    else if (e.code === 'KeyF' && near && near.bat) { player.batteries += near.bat; hud.toast('TOOK AA BATTERIES ×' + near.bat); sfx('pick'); near.mesh.visible = false; near.cool = 240; near = null; refreshGear(); }
    else if (e.code === 'KeyF' && near && near.cool > 0) hud.toast('ALREADY SEARCHED');
    else if (e.code === 'KeyF' && near) search(near);
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('mousemove', (e) => { mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); forcedAim = null; });
  addEventListener('mousedown', (e) => { if (e.button === 0 && !invOpen) mouseDown = true; });
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); tilt.uniforms.uRes.value.set(innerWidth, innerHeight); });

  // ---------------- loop state
  const camT = new THREE.Vector3().copy(player.p), aim = new THREE.Vector3(1, 0, 0), aimPt = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.0);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(); let near = null, frozen = false, forceCut = null, frames = 0, last = performance.now(), walkPose = 0, dbgMove = null, manual = false, started = false;
  const g = { player, env, zombies, camYaw: YAW, car }; let camD = DIST, zoomD = null, camO = {}, closeO = null, pvSpin = 0.7, ugWant = false, ugK = 0, surfHid = false;

  function updatePlayer(dt) {
    const s = player.stats;
    if (player.dead) { player.respawn -= dt; ph.dead = true; animateHuman(ph, dt, 0, 'player'); if (player.respawn <= 0) { player.dead = false; ph.dead = false; s.health = 70; setUnder(false); player.floor = 0; player.p.set(27, 0, -12.5); vel.set(0, 0, 0); } return; }
    if (player.driving) { updateCar(dt); return; }
    let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), mz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    tmp.set(0, 0, 0).addScaledVector(RIGHT, mx).addScaledVector(FWD, mz); let runK = keys.ShiftLeft || keys.ShiftRight; if (dbgMove) { tmp.set(dbgMove[0], 0, dbgMove[1]); runK = dbgMove[2]; }
    const run = runK && s.stamina > 1 && tmp.lengthSq() > 0, back = tmp.lengthSq() > 0 && (tmp.x * Math.sin(player.facing) + tmp.z * Math.cos(player.facing)) / Math.sqrt(tmp.lengthSq()) < -0.35, sp = (run ? 5.6 : 3.1) * (back ? 0.65 : 1); // backpedal slower
    // weighty movement: accelerate / decelerate instead of snapping to speed
    if (tmp.lengthSq() > 0) tmp.normalize().multiplyScalar(sp); { const ak = 1 - Math.exp(-dt * (tmp.lengthSq() > 0 ? 8 : 11)); vel.x += (tmp.x - vel.x) * ak; vel.z += (tmp.z - vel.z) * ak; }
    player.p.x += vel.x * dt; player.p.z += vel.z * dt; player.speed = Math.hypot(vel.x, vel.z); if (player.speed < 0.12) player.speed = 0;
    col.resolve(player.p, 0.36, player.floor);
    { const s2 = world.subway.stair, p = player.p, inX = p.x > s2.x0 - 0.1 && p.x < s2.x1 + 0.1, inZ = inX && p.z > s2.z0 && p.z < s2.z1, sy = (p.z - s2.z1) / (s2.z1 - s2.z0) * s2.H;
      if (player.floor === 0 && inZ && p.z < s2.z1 - 0.5) player.floor = 2; else if (player.floor === 2 && inX && p.z > s2.z1 - 0.25) player.floor = 0;
      if (inZ) { if (vel.z < -0.2) ugWant = sy < -2.3; else if (vel.z > 0.2) ugWant = false; } else ugWant = player.floor === 2;
      if (player.floor === 2) { player.y = inZ ? sy : floorY(2); p.y += (player.y - p.y) * Math.min(1, dt * 14); plane.constant = -(1 + p.y); } }
    if (player.floor === 2) { /* handled above */ } else
    { const st = world.stairs, p = player.p; if (p.x > st.x0 && p.x < st.x1 && p.z > st.z0 && p.z < st.z1) { const t = (st.z1 - p.z) / (st.z1 - st.z0); player.y = t * st.H; player.floor = t > 0.5 ? 1 : 0; } else player.y = player.floor * st.H;
      p.y += (player.y - p.y) * Math.min(1, dt * 14); plane.constant = -(1 + p.y); }
    for (const t of [-1.6, 0, 1.6]) { const cx = car.x + Math.cos(car.ry) * t, cz = car.z - Math.sin(car.ry) * t, dx = player.p.x - cx, dz = player.p.z - cz, d = Math.hypot(dx, dz); if (d < 1.35 && d > 0.001) { player.p.x = cx + dx / d * 1.35; player.p.z = cz + dz / d * 1.35; } }
    player.p.x = Math.max(-240, Math.min(240, player.p.x)); player.p.z = Math.max(-136, Math.min(136, player.p.z));
    s.stamina = Math.max(0, Math.min(100, s.stamina + (run ? -11 : 7) * dt)); s.hunger = Math.max(0, s.hunger - dt * 0.05); s.thirst = Math.max(0, s.thirst - dt * 0.08); s.sleep = Math.max(0, s.sleep - dt * 0.03);
    // aim
    if (forcedAim) aimPt.copy(forcedAim); else { ray.setFromCamera(mouse, camera); ray.ray.intersectPlane(plane, aimPt); }
    // human aim: the body turns toward the cursor on a slightly under-damped spring with a turn-rate cap; shots go where the body points
    { const dx = aimPt.x - player.p.x, dz = aimPt.z - player.p.z, tgt = dx * dx + dz * dz > 0.01 ? Math.atan2(dx, dz) : player.aimA; let e = Math.atan2(Math.sin(tgt - player.aimA), Math.cos(tgt - player.aimA));
      const W0 = 24, Z0 = 0.82, MAXW = 7.0; let h = Math.min(dt, 0.05); // ~400 deg/s cap, settles in ~0.2 s with a hint of overshoot
      while (h > 0) { const st = Math.min(h, 1 / 120); player.aimV += (W0 * W0 * e - 2 * Z0 * W0 * player.aimV) * st; player.aimV = Math.max(-MAXW, Math.min(MAXW, player.aimV)); player.aimA += player.aimV * st; e = Math.atan2(Math.sin(tgt - player.aimA), Math.cos(tgt - player.aimA)); h -= st; }
      player.aimA = Math.atan2(Math.sin(player.aimA), Math.cos(player.aimA)); aim.set(Math.sin(player.aimA), 0, Math.cos(player.aimA)); }
    const want = player.aimA; let d = want - player.facing; d = Math.atan2(Math.sin(d), Math.cos(d)); player.facing += d * Math.min(1, dt * 16);
    // legs relative to the aim: forward/strafe -> hips turn toward the move direction (max 60 deg, upper body keeps aiming);
    // backwards -> hips face the aim side and the walk cycle plays in reverse (backpedal), so feet move with the ground
    { const ad = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), moving = player.speed > 0.4, mvA = moving ? Math.atan2(vel.x, vel.z) : player.facing, dm = ad(mvA, player.facing), bk = moving && Math.abs(dm) > 1.95;
      const off = bk ? ad(mvA + Math.PI, player.facing) : dm, tg = player.facing + Math.max(-1.05, Math.min(1.05, off)); ph.reverse = bk;
      player.body += ad(tg, player.body) * Math.min(1, dt * 8); ph.root.rotation.y = player.body; ph.twist = Math.max(-1.5, Math.min(1.5, ad(player.facing, player.body))); }
    // ---- weapons
    player.weapon = player.slot >= 2 && player.slot <= 4 && player.guns.includes(FIREARMS[player.slot - 2]) ? FIREARMS[player.slot - 2] : player.melee;
    const w = player.weapon, W = WEAPONS[w], fire = !W.melee, pistol = fire;
    player.cycleT -= dt;
    if (player.reloadT > 0) { if (player.reloadW !== w) player.reloadT = 0; else { player.reloadT -= dt; if (player.reloadT <= 0) finishReload(); } }
    if (player.ejectT > 0) { player.ejectT -= dt; if (player.ejectT <= 0) eject(player.ejectW); }
    if (mouseDown && player.swingT <= 0) {
      if (fire) {
        if (player.reloadT > 0 && W.perShell && player.mag[w] > 0) player.reloadT = 0; // pump gun: firing interrupts the shell-by-shell reload
        if (player.reloadT > 0 || player.cycleT > 0) { /* still cycling / reloading */ }
        else if (player.mag[w] > 0) shoot(w, W);
        else { sfx('dry'); player.cycleT = 0.3; if (player.res[W.ammo] > 0) startReload(); else hud.toast('NO ' + AMMO[W.ammo].name + ' AMMO'); }
      } else { player.swingT = W.swing; player.hit = false; sfx('whoosh', { w }); }
    }
    mouseDown = false;
    if (player.swingT > 0) { player.swingT -= dt; if (!fire && !player.hit && player.swingT < W.hitAt) meleeHit(w, W); }
    muzzle.intensity *= Math.max(0, 1 - dt * 22); player.recoil *= Math.max(0, 1 - dt * 9);
    ph.swing = !fire && player.swingT > 0 ? 1 - player.swingT / W.swing : 0; ph.swingTs = W.ts; ph.aiming = fire; ph.twoHand = w === 'shotgun' || w === 'rifle'; ph.torchOn = player.torchOn;
    ph.reloadK = (ph.reloadK || 0) + ((player.reloadT > 0 ? 1 : 0) - (ph.reloadK || 0)) * Math.min(1, dt * 10);
    for (const id in ph.weap) { const m = ph.weap[id], on = id === w; m.visible = on;
      if (on && m.userData.base) { const cyc = player.cycleT > 0 && ph.twoHand ? Math.sin(Math.max(0, Math.min(1, (W.cycle - player.cycleT - 0.3) / (W.cycle - 0.45))) * Math.PI) : 0; tmp.set(0, 0, 1).applyQuaternion(m.quaternion); m.position.copy(m.userData.base).addScaledVector(tmp, -(player.recoil * 0.09 + cyc * 0.05)); } }
    ph.holsterGun.visible = w !== 'pistol' && player.guns.includes('pistol'); if (ph.backBar) ph.backBar.visible = fire && player.melee === 'crowbar';
    // footsteps by surface (+ splashes when wet)
    if (player.speed > 0.4 && dt > 0) { player.stepCd -= dt; for (const fk of ['FootL', 'FootR']) { const fb = ph.bones[fk]; if (!fb) continue; const fy = fb.getWorldPosition(tmp2).y - player.p.y, st = (ph.feet ??= {})[fk] ??= { y: fy, dn: false };
        const dn = fy < st.y - 0.0005; if (st.dn && !dn && fy < 0.2 && player.stepCd <= 0) { player.stepCd = 0.18; const sf = surfaceAt(), out = sf === 'asphalt' || sf === 'grass' || sf === 'wheat'; sfxAt('step', player.p.x, player.p.y + 0.05, player.p.z, { s: sf, run: player.speed > 4.2, wet: out && env.wet > 0.4 }); } st.dn = dn; st.y = fy; } }

    if (walkPose) { ph.phase = walkPose[0]; animateHuman(ph, 0, walkPose[1], 'player'); player.speed = walkPose[1]; } else animateHuman(ph, dt, player.speed, 'player');
    player.hurtT = Math.max(0, player.hurtT - dt);
    // torch
    { const mv = player.speed > 4.2 ? BEAM.run : player.speed > 0.05 ? BEAM.walk : BEAM.stand, k = 1 - Math.exp(-dt / 0.11); for (const n in beam) beam[n] += (mv[n] - beam[n]) * k;
      if (player.swapT > 0) { player.swapT -= dt; if (player.swapT <= 0) { player.battery = 100; sfx('torch'); hud.toast('BATTERY REPLACED'); } }
      const lit = player.torchOn && player.battery > 0 && player.swapT <= 0;
      if (lit) { player.battery = Math.max(0, player.battery - dt * 100 / 480); if (player.battery === 0) { hud.toast('BATTERY DEAD — PRESS B'); sfx('torch'); } if (player.battery < 20 && (player.buzzT -= dt) <= 0) { player.buzzT = 5 + Math.random() * 4; sfx('buzz'); } }
      const tt = wetU.uTime.value, low = player.battery < 20, fl = low && Math.sin(tt * 43) * Math.sin(tt * 6.1 + 1.3) > 0.42 ? 0.2 : 1, bf = lit ? (low ? 0.3 + 0.5 * player.battery / 20 : 1) * fl : 0;
      const cyc = ph.act && player.speed > 0.05 ? ph.act.time / ph.act.getClip().duration * 6.2832 : 0, yaw = Math.sin(cyc) * beam.sway, pit = Math.sin(cyc * 2) * beam.sway * 0.35;
      tmp.set(aim.x * Math.cos(yaw) + aim.z * Math.sin(yaw), 0, aim.z * Math.cos(yaw) - aim.x * Math.sin(yaw));
      torch.intensity = bf * beam.I * (0.1 + 0.9 * env.night); torch.distance = beam.range; torch.angle = beam.ang;
      torch.position.copy(player.p).addScaledVector(aim, 0.3); torch.position.y += 1.42; torch.target.position.copy(player.p).addScaledVector(tmp, beam.lead); torch.target.position.y += 0.35 + pit * beam.lead;
      const L = beam.range * 0.6, rad = L * Math.tan(beam.ang * 0.85); cone.position.copy(torch.position); cone.scale.set(rad, rad, L); cone.lookAt(torch.target.position); coneU.uOp.value = bf * env.night * (0.05 + 0.04 * env.rain); cone.visible = bf > 0;
      ph.lens.material.emissiveIntensity = bf * 6; player.beam = beam; player.lit = bf > 0.25 && env.night > 0.3; player.aimX = aim.x; player.aimZ = aim.z; }
    aura.position.copy(player.p).addScaledVector(FWD, -1.5).addScaledVector(RIGHT, 0.7); aura.position.y += 2.6; aura.intensity = 2 + 20 * env.night;
  }
  // ---------------- combat helpers
  const mp = new THREE.Vector3(), sd = new THREE.Vector3(), sd2 = new THREE.Vector3(), hitMap = new Map(), cand = [], BARREL = { pistol: 0.25, shotgun: 0.85, rifle: 1.0 };
  function selectSlot(i) {
    if (i >= 2 && i <= 4) { const g = FIREARMS[i - 2]; if (!player.guns.includes(g)) { hud.toast('NO ' + WEAPONS[g].name + ' YET — FIND ONE'); return; } }
    player.slot = player.slot === i ? -1 : i; sfx('pick');
  }
  function shoot(w, W) {
    player.aimV += (Math.random() < 0.5 ? -1 : 1) * (w === 'shotgun' ? 2.2 : w === 'rifle' ? 1.4 : 0.7) * (0.6 + Math.random() * 0.4);
    player.mag[w]--; player.cycleT = W.cycle; ph.fire = true; player.recoil = 1; G.log.push('shoot:' + w);
    ph.handR.getWorldPosition(mp); mp.addScaledVector(aim, BARREL[w]); if (!(mp.y > player.p.y + 0.7 && mp.y < player.p.y + 2)) mp.y = player.p.y + 1.35;
    muzzle.intensity = W.flash; muzzle.position.copy(mp); fx.flash(mp, w === 'shotgun' ? 2.5 : w === 'rifle' ? 2.0 : 1.3);
    sfxAt('gun', mp.x, mp.y, mp.z, { w }); shake = Math.max(shake, W.shake); hitMap.clear();
    for (let i = 0; i < W.pellets; i++) {
      const a = (Math.random() + Math.random() - 1) * W.spread, ca = Math.cos(a), sa = Math.sin(a); sd.set(aim.x * ca + aim.z * sa, 0, aim.z * ca - aim.x * sa);
      const wall = fx.wallHit(player.p.x, player.p.z, sd.x, sd.z, W.range, player.floor), maxD = Math.min(W.range * (W.pellets > 1 ? 0.8 + Math.random() * 0.2 : 1), wall);
      cand.length = 0; for (const z of zombies) { if (z.dead || z.floor !== player.floor) continue; tmp.subVectors(z.p, player.p); const along = tmp.x * sd.x + tmp.z * sd.z; if (along < 0.3 || along > maxD) continue; if (Math.abs(tmp.x * sd.z - tmp.z * sd.x) < (z.crawler ? 0.55 : 0.45)) cand.push(z); z._al = along; }
      cand.sort((p, q) => p._al - q._al); let pierce = W.pierce || 1, end = maxD, stopped = false;
      for (const z of cand) { if (pierce <= 0) break; pierce--; const dmg = W.dmg * (W.pellets > 1 ? Math.max(0.35, 1 - z._al / W.range * 0.7) : 1); hitMap.set(z, (hitMap.get(z) || 0) + dmg);
        tmp2.set(z.p.x, z.p.y + (z.crawler ? 0.35 : 1.15 + Math.random() * 0.35), z.p.z).addScaledVector(sd, -0.2); fx.puff(tmp2, sd, 'blood', W.pellets > 1 ? 3 : 7, z.p.y);
        if (Math.random() < (W.pellets > 1 ? 0.3 : 0.85)) fx.decal(z.p.x + sd.x * (0.5 + Math.random() * 1.3), z.p.y, z.p.z + sd.z * (0.5 + Math.random() * 1.3), W.pellets > 1 ? 0.6 : 1, z.floor);
        if (pierce <= 0) { end = z._al; stopped = true; } }
      tmp2.set(player.p.x + sd.x * end, mp.y, player.p.z + sd.z * end);
      if (!stopped) { if (wall <= maxD + 0.01) { sd2.copy(sd).negate(); fx.puff(tmp2, sd2, 'dust', 3, player.p.y); fx.puff(tmp2, sd2, 'spark', 2, player.p.y); } else { tmp2.y = player.p.y + 0.05; fx.puff(tmp2, null, 'dust', 2, player.p.y); } }
      if (w === 'rifle') fx.tracer(mp, tmp2, 0.05, 0.075, 1.7); else if (w === 'shotgun') fx.tracer(mp, tmp2, 0.024, 0.08, 0.6); else fx.tracer(mp, tmp2, 0.018, 0.05, 0.45);
    }
    let n = 0; for (const [z, dmg] of hitMap) { const k = W.pellets > 1 ? Math.min(1, dmg / (W.dmg * 4)) : 1; z.hit(dmg, aim, W.kb * (0.35 + 0.65 * k)); if (n++ < 2) sfxAt('thud', z.p.x, z.p.y + 1.1, z.p.z, { heavy: w === 'pistol' ? 0.6 : 0.9 }); }
    // gunshots are loud: everything in range comes running (a couple of them shriek)
    let sh = 0; for (const z of zombies) if (z.hear(player.p.x, player.p.z, W.alert, player.floor) && sh < 2) { sh++; events.push(['shriek', z.p.x, z.p.y + 1.5, z.p.z, z.voice, 0.15 + Math.random() * 0.5]); }
    player.ejectW = w; player.ejectT = w === 'pistol' ? 0.02 : w === 'shotgun' ? 0.55 : 0.75; if (w === 'shotgun') sfx('pump', { delay: 0.4 }); if (w === 'rifle') sfx('bolt', { delay: 0.32 });
  }
  function eject(w) { ph.handR.getWorldPosition(mp); if (!(mp.y > player.p.y + 0.5)) mp.set(player.p.x, player.p.y + 1.3, player.p.z); sd.set(-aim.z, 0, aim.x); fx.casing(mp, sd, w === 'shotgun' ? 1 : w === 'rifle' ? 2 : 0, player.p.y); }
  function startReload() {
    const w = player.weapon, W = WEAPONS[w]; if (W.melee || player.reloadT > 0 || player.driving || player.dead) return;
    if (player.mag[w] >= W.mag) { hud.toast(W.name + ' IS FULL'); return; } if (player.res[W.ammo] <= 0) { hud.toast('NO ' + AMMO[W.ammo].name + ' AMMO — SEARCH CARS, DESKS, SHELVES'); return; }
    player.reloadW = w; player.reloadT = W.reload + (W.perShell ? 0.2 : 0); G.log.push('reload:' + w);
    if (w === 'pistol') { sfx('magOut'); sfx('magIn', { delay: 0.75 }); } else if (w === 'rifle') sfx('rifleLoad');
  }
  function finishReload() {
    const w = player.reloadW, W = WEAPONS[w];
    if (W.perShell) { player.mag[w]++; player.res[W.ammo]--; sfx('shellIn'); if (player.mag[w] < W.mag && player.res[W.ammo] > 0) player.reloadT = W.reload; else { sfx('pump', { delay: 0.15 }); player.cycleT = 0.45; } }
    else { const n = Math.min(W.mag - player.mag[w], player.res[W.ammo]); player.mag[w] += n; player.res[W.ammo] -= n; }
    refreshGear();
  }
  function meleeHit(w, W) {
    player.hit = true; let any = 0; const wear = 0.5 + 0.5 * player.dur[w] / 100;
    for (const z of zombies) { if (z.dead || z.floor !== player.floor) continue; tmp.subVectors(z.p, player.p); const dd = tmp.length(); if (dd < W.reach && tmp.normalize().dot(aim) > W.arc) { z.hit(W.dmg * wear, aim, W.kb); any++;
      tmp2.set(z.p.x, z.p.y + (z.crawler ? 0.35 : 1.3), z.p.z); fx.puff(tmp2, aim, 'blood', w === 'machete' ? 8 : 4, z.p.y); if (Math.random() < 0.5) fx.decal(z.p.x + aim.x * 0.5, z.p.y, z.p.z + aim.z * 0.5, 0.7, z.floor); } }
    if (any) { sfxAt('thud', player.p.x + aim.x * 1.2, player.p.y + 1.2, player.p.z + aim.z * 1.2, { heavy: w === 'bat' ? 1.3 : 1, cut: w === 'machete' }); shake = Math.max(shake, W.shake);
      const d0 = player.dur[w]; player.dur[w] = Math.max(0, d0 - W.wear * any);
      if (player.dur[w] <= 0 && w !== 'crowbar') { owned.splice(owned.indexOf(w), 1); setGear('WEAPON', 'crowbar'); hud.toast(W.name + ' BROKE'); sfx('clang'); }
      else if (player.dur[w] < 15 && d0 >= 15) hud.toast(W.name + (w === 'crowbar' ? ' IS WORN OUT' : ' IS ALMOST BROKEN')); }
    else { const x = player.p.x + aim.x * 1.25, z = player.p.z + aim.z * 1.25; if (col.blockedBox(x, z, player.floor)) { tmp2.set(x, player.p.y + 1.1, z);
      if (W.metal) { sfxAt('clang', x, player.p.y + 1.1, z); fx.puff(tmp2, null, 'spark', 5, player.p.y); } else sfxAt('thud', x, player.p.y + 1.1, z, { heavy: 0.5 }); player.dur[w] = Math.max(0, player.dur[w] - W.wear * 0.5); } }
  }
  function search(it) {
    it.cool = 150; sfx('rummage');
    if (it.ammo) for (const a of Object.keys(it.ammo).sort(() => Math.random() - 0.5)) if (Math.random() < it.ammo[a]) { const n = a === '9mm' ? 5 + (Math.random() * 6 | 0) : a === '12ga' ? 3 + (Math.random() * 4 | 0) : 3 + (Math.random() * 3 | 0); player.res[a] += n; hud.toast('FOUND: ' + AMMO[a].item + ' ×' + n); sfx('ammo', { delay: 0.5 }); refreshGear(); return; }
    if (Math.random() < (it.pBat ?? 0.15)) { player.batteries++; hud.toast('FOUND: AA BATTERIES'); sfx('pick', { delay: 0.5 }); refreshGear(); return; }
    const l = ['NOTHING USEFUL', 'FOUND: CANNED BEANS', 'FOUND: BANDAGE', 'FOUND: WATER BOTTLE', 'EMPTY'][Math.random() * 5 | 0]; hud.toast(l);
    if (l.includes('WATER')) player.stats.thirst = Math.min(100, player.stats.thirst + 25); if (l.includes('BEANS')) player.food++; if (l.includes('BANDAGE')) player.bandages++;
  }
  // what the rain is hitting near the hero: metal (car roof / canopy / parked pickup), leaves (grass, wheat, yards) or hard ground
  function rainSurf() { const p = player.p; if (player.driving || (Math.abs(p.x - 41) < 8 && Math.abs(p.z + 18) < 6) || Math.hypot(car.x - p.x, car.z - p.z) < 4) return 'metal'; const sf = surfaceAt(); return sf === 'grass' || sf === 'wheat' ? 'leaf' : 'hard'; }
  function surfaceAt() {
    const p = player.p;
    if (player.floor === 2) { const s2 = world.subway.stair; return p.x > s2.x0 && p.x < s2.x1 && p.z > s2.z0 && p.z < s2.z1 ? 'metal' : 'tile'; }
    const st = world.stairs; if (p.x > st.x0 && p.x < st.x1 && p.z > st.z0 && p.z < st.z1) return 'metal';
    for (const b of world.buildings) if (p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1) return /house/.test(b.name) || b.z0 < -90 ? 'wood' : 'tile';
    for (const r of world.roads) if (p.x > r[0] && p.x < r[2] && p.z > r[1] && p.z < r[3]) return 'asphalt';
    if (p.x > 28 && p.x < 54 && p.z > -28 && p.z < -5) return 'asphalt';
    if (p.z > -76 && p.z < -42 && Math.abs(p.x) > 5.5 && Math.abs(p.x) < 175.5) return 'wheat';
    return 'grass';
  }
  // kick loose litter around when something runs / drives through it
  function scatter(dt, x, z, r, vx, vz) { const L = world.litter; if (!r || !L) return; const a = L.im.instanceMatrix.array, r2 = r * r, sp = Math.hypot(vx, vz); if (sp < 1) return;
    for (let i = 0; i < L.n; i++) { const dx = a[i * 16 + 12] - x, dz = a[i * 16 + 14] - z, d2 = dx * dx + dz * dz; if (d2 < r2 && a[i * 16 + 13] < 1) { const d = Math.sqrt(d2) + 0.05; L.vx[i] = vx * 0.55 + dx / d * sp * 0.5; L.vz[i] = vz * 0.55 + dz / d * sp * 0.5; L.live.add(i); } } }
  function stepLitter(dt) { const L = world.litter; if (!L || !L.live.size) return; const a = L.im.instanceMatrix.array, k = Math.exp(-dt * 4.5);
    for (const i of L.live) { a[i * 16 + 12] += L.vx[i] * dt; a[i * 16 + 14] += L.vz[i] * dt; L.vx[i] *= k; L.vz[i] *= k; if (Math.abs(L.vx[i]) + Math.abs(L.vz[i]) < 0.05) L.live.delete(i); } L.im.instanceMatrix.needsUpdate = true; }
  function setUnder(on) { ugWant = on; ugK = on ? 1 : 0; player.floor = on ? 2 : 0; player.y = floorY(player.floor); }
  function updateCar(dt) {
    const thr = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), st = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    car.thr = thr; if (car.fuel > 0) car.v += thr * (thr * car.v < 0 ? 16 : 7.5) * dt; car.v -= car.v * 0.45 * dt; if (!thr) car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 2.2 * dt); car.v = Math.max(-6, Math.min(18, car.v));
    car.ry += st * Math.max(-1, Math.min(1, car.v / 5)) * 1.35 * dt;
    // grip: the velocity direction lags the heading (more on wet asphalt) -> skids; suspension: roll in turns, pitch on throttle / brake
    const ad = Math.atan2(Math.sin(car.ry - car.vd), Math.cos(car.ry - car.vd)); car.vd += ad * Math.min(1, dt * (env.wet > 0.5 ? 2.6 : 7)); car.slip = ad;
    car.roll += (Math.max(-0.11, Math.min(0.11, -st * car.v * 0.011 - ad * 0.25)) - car.roll) * Math.min(1, dt * 5); car.pitch += (Math.max(-0.06, Math.min(0.06, -(car.v - car.pv) / Math.max(dt, 1e-3) * 0.007)) - car.pitch) * Math.min(1, dt * 5); car.pv = car.v;
    const hx = Math.cos(car.ry), hz = -Math.sin(car.ry), fx = Math.cos(car.vd), fz = -Math.sin(car.vd), nx = car.x + fx * car.v * dt, nz = car.z + fz * car.v * dt, sg = Math.sign(car.v) || 1;
    if (col.blocked(nx + fx * 1.9 * sg, nz + fz * 1.9 * sg, 0.85) || col.blocked(nx, nz, 0.85)) car.v *= -0.25; else { car.x = nx; car.z = nz; }
    car.fuel = Math.max(0, car.fuel - Math.abs(car.v) * dt * 0.006);
    if (Math.abs(car.v) > 2.5) for (const z of zombies) { if (z.dead || z.floor !== player.floor) continue; const dx = z.p.x - (car.x + fx * 1.5 * sg), dz = z.p.z - (car.z + fz * 1.5 * sg); if (dx * dx + dz * dz < 2.9) { tmp.set(fx * sg + dx * 0.3, 0, fz * sg + dz * 0.3).normalize(); if (!z.dead && G.t - (car.hitS || -9) > 0.15) { car.hitS = G.t; sfxAt('carHit', z.p.x, z.p.y + 1, z.p.z); } z.hit(Math.abs(car.v) * 9, tmp, Math.abs(car.v) * 1.1); } }
    player.p.set(car.x, 0, car.z); player.speed = 0; aim.set(hx, 0, hz); aimPt.copy(player.p).addScaledVector(aim, 10 + car.v); player.facing = player.aimA = Math.atan2(hx, hz); player.aimV = 0; scatter(dt, car.x, car.z, 1.7, fx * car.v, fz * car.v);
    player.lit = false; torch.intensity = 0; cone.visible = false; mouseDown = false;
  }
  function updateCutaway(dt) {
    if (player.floor === 2) return; let any = false;
    for (const b of world.buildings) {
      let inside = player.p.x > b.x0 - 0.1 && player.p.x < b.x1 + 0.1 && player.p.z > b.z0 - 0.1 && player.p.z < b.z1 + 0.1;
      if (b.cond) inside = b.cond(inside, player);
      if (forceCut && forceCut[b.name] !== undefined) inside = forceCut[b.name] === true || (typeof forceCut[b.name] === 'number');
      any ||= inside; const tg = forceCut && typeof forceCut[b.name] === 'number' ? forceCut[b.name] : (inside ? 1 : 0);
      const nt = typeof forceCut?.[b.name] === 'number' ? tg : Math.max(0, Math.min(1, b.t + Math.sign(tg - b.t) * dt / 0.75)); if (nt === b.t && b.applied) continue; b.t = nt; b.applied = true; b.U.dis.value = b.t;
      for (const m of b.fade) { m.visible = b.t < 0.999; m.castShadow = m.userData.wasCast && b.t < 0.35; }
    }
    env.inside = any;
  }
  let lightPool = { update() {} };
  const drawList = [];
  const camFr = new THREE.Frustum(), camPV = new THREE.Matrix4(), camSph = new THREE.Sphere(new THREE.Vector3(), 2.2);
  // ---------------- performance: adaptive resolution + quality toggle (Q)
  let quality = qs.get('q') || 'auto', pr = Math.min(window.devicePixelRatio, 1), prMax = Math.min(window.devicePixelRatio, 1), ftAcc = 0, ftN = 0, ftT = 0, fastN = 0;
  function applyPR(v) { pr = Math.max(0.5, Math.min(prMax, v)); renderer.setPixelRatio(pr); composer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); tilt.uniforms.uRes.value.set(innerWidth * pr, innerHeight * pr); }
  function setQuality(q) { quality = q; const low = q === 'low'; bloom.enabled = !low; tilt.uniforms.uN.value = low ? 8 : 20; torch.castShadow = !low; env.dir.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); if (env.dir.shadow.map) { env.dir.shadow.map.dispose(); env.dir.shadow.map = null; } applyPR(low ? Math.min(prMax, 0.8) : prMax); hud.toast(low ? 'QUALITY: LOW (Q)' : 'QUALITY: AUTO (Q)'); }
  function frame() {
    requestAnimationFrame(frame); if (manual) return;
    const now = performance.now(), raw = (now - last) / 1000, dt = started ? Math.min(0.05, raw) : 0; last = now;
    if (started && raw < 0.5) { ftAcc += raw; ftN++; ftT += raw; if (ftT > 1.2) { const avg = ftAcc / ftN; ftAcc = ftN = ftT = 0;
      if (avg > 1 / 38 && pr > 0.55) { fastN = 0; applyPR(pr - (avg > 1 / 22 ? 0.15 : 0.08)); } else if (avg < 1 / 57 && pr < prMax && quality !== 'low') { if (++fastN >= 4) { fastN = 0; applyPR(pr + 0.05); } } else fastN = 0;
      if (avg > 1 / 25 && pr <= 0.56 && quality === 'auto') setQuality('low'); } }
    tick(dt);
  }
  function tick(dt, render = true) {
    wetU.uTime.value += dt; rimU.value = env.night; G.t += dt;
    for (const it of world.interact) if (it.cool > 0) { it.cool -= dt; if (it.cool <= 0 && it.mesh) it.mesh.visible = true; }
    updatePlayer(dt);
    car.g.position.set(car.x, 0.02 + Math.abs(car.roll) * 0.4, car.z); car.g.rotation.set(car.roll, car.ry, car.pitch, 'YXZ'); coneC.uniforms.uOp.value = (player.driving ? 0.07 : 0) * env.night; hcone.visible = player.driving;
    stepDoors(dt); if (!player.driving) scatter(dt, player.p.x, player.p.z, player.speed > 4.2 ? 0.55 : 0, vel.x, vel.z); stepLitter(dt);
    if (player.floor === 0 && player.speed > 0 && !player.driving) trail.stamp(player.p.x, player.p.z); for (const z of zombies) if (z.floor === 0 && z.speed > 0 && !z.dead) trail.stamp(z.p.x, z.p.z, 0.42); trail.flush(); const drv = player.driving ? 1 : 0;
    headL.intensity = drv * (140 + 420 * env.night); tailL.intensity = drv * 14; carHead.emissiveIntensity = drv ? 9 : 0.2; carTail.emissiveIntensity = drv ? 5 : 0.3;
    heroU.value.set(player.p.x, 0, player.p.z, player.driving ? 0 : 1); blob.position.set(player.p.x, player.p.y + 0.09, player.p.z); blob.visible = !player.driving;
    if (player.driving) aura.intensity = 0;
    camera.updateMatrixWorld();
    { const pk = ugK; ugK = Math.max(0, Math.min(1, ugK + (ugWant ? 1 : -1) * dt / 0.8)); if (pk === 0 && ugK > 0) sfx('whooshUG'); if (pk === 1 && ugK < 1) sfx('whooshUG'); const hid = ugK >= 1;
      if (hid !== surfHid) { surfHid = hid; for (const o of surface) { if (hid) { o.userData.vis = o.visible; o.visible = false; } else o.visible = o.userData.vis ?? true; } if (hid) hud.toast('SUBWAY STATION'); fx.setLayer(hid); }
      env.ugK = ugK; env.under = ugK > 0.5; env.surfR = hid ? 400 : 170 * ugK * ugK; world.subway.group.visible = player.p.y < -0.25 || ugK > 0; }
    // characters: always simulate on the active layer, but only draw the ones inside the camera view (skinned meshes are the heaviest thing in the frame)
    camFr.setFromProjectionMatrix(camPV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    drawList.length = 0; let chaseN = 0;
    for (const z of zombies) { const act = z.floor === 2 ? world.subway.group.visible : !surfHid; if (act) z.update(dt, player, camera.quaternion, frozen);
      if (act && !z.dead && z.floor === player.floor && dt > 0) { const ex = z.p.x - player.p.x, ez = z.p.z - player.p.z, d2 = ex * ex + ez * ez; if (z.state === 'chase' && d2 < 700) chaseN++;
        if (d2 < 900 && (z.gT -= dt) <= 0) { z.gT = z.state === 'chase' ? 2.2 + Math.random() * 3 : 6 + Math.random() * 10; audio.play('groan', z.p.x, z.p.y + (z.crawler ? 0.4 : 1.5), z.p.z, { pitch: z.voice }); } }
      camSph.center.set(z.p.x, z.p.y + 0.9, z.p.z); const inView = act && camFr.intersectsSphere(camSph); z.h.root.visible = false; if (inView) { z._d = (z.p.x - player.p.x) ** 2 + (z.p.z - player.p.z) ** 2; drawList.push(z); } }
    // skinned characters are the most expensive thing to draw: cap how many are drawn, and only the nearest cast shadows
    drawList.sort((a, b) => a._d - b._d); const maxDraw = quality === 'low' ? 7 : 12, maxShadow = quality === 'low' ? 0 : 4;
    for (let i = 0; i < drawList.length && i < maxDraw; i++) { const z = drawList[i]; z.h.root.visible = true; const sh = i < maxShadow; if (z._sh !== sh) { z._sh = sh; z.h.root.traverse((o) => { if (o.isMesh) o.castShadow = sh; }); } }
    { // segmented health bar next to the zombie you are aiming at / just hit
      let tz = null, bd = 30; if (!WEAPONS[player.weapon].melee && !player.driving) { for (const z of zombies) { if (z.dead || z.floor !== player.floor) continue; tmp.subVectors(z.p, player.p); const al = tmp.dot(aim); if (al < 0.3 || al > bd) continue; if (Math.abs(tmp.x * aim.z - tmp.z * aim.x) < 0.6) { bd = al; tz = z; } } }
      if (!tz) for (const z of zombies) if (!z.dead && z.hitT > 0 && z.floor === player.floor && (!tz || z.hitT > tz.hitT)) tz = z;
      G.tz = tz; }
    while (events.length) { const e = events.pop(); if (typeof e === 'string') sfx(e); else sfxAt(e[0], e[1], e[2], e[3], { pitch: e[4], delay: e[5] || 0 }); }
    fx.dim = 0.2 + 0.8 * env.dayF; fx.update(dt);
    audio.update(dt, { x: player.p.x, y: player.p.y + 1.6, z: player.p.z, fx: FWD.x, fz: FWD.z, night: env.night, rain: env.rain, wet: env.wet, space: player.floor === 2 || ugK > 0.5 ? 'sub' : env.inside ? 'in' : 'out', chase: Math.min(1, chaseN / 3), car: player.driving ? car : null, rainSurf: rainSurf() });
    updateCutaway(dt);
    // camera follow with slight aim lead
    tmp.copy(player.p).addScaledVector(aim, Math.min(5, tmp2.set(aimPt.x - player.p.x, 0, aimPt.z - player.p.z).length() * 0.16));
    camT.lerp(tmp, Math.min(1, dt * 2.3));
    skyLook += ((keys.KeyV ? 1 : 0) - skyLook) * Math.min(1, dt * 4);
    camD += ((zoomD ?? (player.driving ? DIST + 12 : DIST)) - camD) * Math.min(1, zoomD ? 1 : dt * 2);
    { const cy = camO.yaw ?? YAW, cp = camO.pitch ?? PITCH; camT.x += camO.ox ?? 0; camT.z += camO.oz ?? 0; camera.position.set(camT.x - Math.sin(cy) * Math.cos(cp) * camD, camT.y + Math.sin(cp) * camD, camT.z + Math.cos(cy) * Math.cos(cp) * camD); }
    let shx = 0, shy = 0, shz = 0; if (shake > 0.003) { shx = (Math.random() - 0.5) * shake * 1.6; shy = (Math.random() - 0.5) * shake * 1.1; shz = (Math.random() - 0.5) * shake * 1.6; camera.position.x += shx; camera.position.y += shy; camera.position.z += shz; } shake *= Math.exp(-dt * 10);
    tmp.copy(camT).setY(camT.y + 1); tmp.x += shx; tmp.y += shy; tmp.z += shz; if (skyLook > 0.001) { tmp2.copy(camera.position).addScaledVector(env.night > 0.5 ? env.moonDir : env.sunDir, 60); tmp2.y -= 5; tmp.lerp(tmp2, skyLook); } camera.lookAt(tmp);
    // trailer-only close camera (debug hook): low 3/4 orbit around the hero, relative to his body yaw (yaw = PI: from behind)
    if (closeO) { const c = closeO, a = player.body + (c.yaw ?? Math.PI * 0.8), pp = c.pitch ?? 0.32, dd = c.dist ?? 3.6; tmp.set(player.p.x, player.p.y + (c.h ?? 1.25), player.p.z);
      camera.position.set(tmp.x + Math.sin(a) * Math.cos(pp) * dd + shx * 0.2, tmp.y + Math.sin(pp) * dd + shy * 0.2, tmp.z + Math.cos(a) * Math.cos(pp) * dd + shz * 0.2); camera.lookAt(tmp);
      if (camera.near !== 0.1 || camera.fov !== (c.fov ?? 38)) { camera.near = 0.1; camera.fov = c.fov ?? 38; camera.updateProjectionMatrix(); } }
    else if (camera.near !== 6) { camera.near = 6; camera.fov = 24; camera.updateProjectionMatrix(); }
    env.update(dt, camT, camera.position);
    if (world.flicker) for (const l of world.flicker) { const n = Math.sin(wetU.uTime.value * 31 + l.position.x) * Math.sin(wetU.uTime.value * 7.3 + l.position.z); l.intensity *= n > 0.25 ? 0.12 : 1; }
    lightPool.update(player.p);
    // interaction prompt
    near = null; let nd = 1e9; if (!player.driving) for (const it of world.interact) { if ((it.floor ?? 0) !== player.floor || (it.bat && it.cool > 0)) continue; const d = Math.hypot(it.x - player.p.x, it.z - player.p.z); if (d < it.r && d < nd) { nd = d; near = it; } }
    camera.updateMatrixWorld();
    { const nc = player.floor === 0 && (player.driving || Math.hypot(car.x - player.p.x, car.z - player.p.z) < 3.4);
      if (invOpen) hud.prompt(tmp, camera, null); else if (near) hud.prompt(tmp.set(near.x, player.p.y + (near.y ?? 2.3), near.z), camera, near.label); else if (nc) hud.prompt(tmp.set(car.x, 2.3, car.z), camera, player.driving ? 'GET OUT' : 'DRIVE', 'E', true); else hud.prompt(tmp, camera, null);
      const tz = G.tz; hud.zbar(tz ? tmp2.set(tz.p.x, tz.p.y + (tz.crawler ? 0.5 : 1.25), tz.p.z) : tmp2, camera, tz ? tz.hp / tz.maxHp : 0, !!tz); }
    { const PW = WEAPONS[player.weapon]; hud.pips(tmp2.copy(player.p).setY(player.p.y + 2.25), camera, player.mag[player.weapon] ?? 0, !PW.melee && !player.driving && !invOpen, PW.mag || 7, player.weapon === 'shotgun'); }
    if (invOpen) { pv.h.root.rotation.y += dt * pvSpin; animateHuman(pv.h, dt, 0, 'player'); pv.r.render(pv.s, pv.c); }
    hud.update(dt, g);
    tmp.copy(player.p).setY(player.p.y + 1).project(camera); tilt.uniforms.uFocus.value = tmp.y * 0.5 + 0.5; tilt.uniforms.uAmt.value = (1 - skyLook) * (closeO ? 0.3 : 1);
    finish.uniforms.uTime.value = wetU.uTime.value; finish.uniforms.uDay.value = env.dayF; finish.uniforms.uRain.value = env.rain;
    bloom.strength = 0.4 + 0.12 * env.night;
    env.dir.shadow.autoUpdate = false; if ((frames & 1) === 0 || dt === 0) env.dir.shadow.needsUpdate = true;
    if (render) composer.render(dt);
    frames++; G.frames = frames;
  }

  // ---------------- debug hooks
  function begin() { if (started) return; started = true; document.getElementById('start')?.remove(); G.audio = audio.init(); const vs = document.getElementById('vol'); if (vs && audio.e) vs.value = audio.e.vol; }
  { const vs = document.getElementById('vol'); if (vs) { vs.addEventListener('mousedown', (e) => e.stopPropagation()); vs.addEventListener('input', () => audio.volume(+vs.value)); } }
  document.getElementById('start')?.addEventListener('click', begin);
  const G = {
    log: [], t: 0, key: (code, down = true) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code })),
    start: begin, manual: (m = true) => { manual = m; }, step: (dt) => tick(dt), sim: (dt, n = 1) => { for (let i = 0; i < n; i++) tick(dt, false); },
    move: (dx, dz, run = false) => { dbgMove = dx === undefined ? null : [dx, dz, run]; }, setBattery: (v, n) => { player.battery = v; if (n !== undefined) player.batteries = n; refreshGear(); },
    poseZ: (i, state, t) => { const h = zombies[i].h; pose(h, state, 0); pose(h, state, h.act.getClip().duration * t); },
    ready: false, frames: 0, env, player, zombies, world, scene, camera, renderer,
    setTime: (h) => env.setTime(h), setRain: (v) => env.setRain(v), teleport: (x, z, f = 0) => { if (forcedAim) { player.aimA = player.facing = Math.atan2(forcedAim.x - x, forcedAim.z - z); player.aimV = 0; } setUnder(f === 2); ugWant = f === 2; player.floor = f; player.y = floorY(f); player.p.set(x, player.y, z); vel.set(0, 0, 0); camT.copy(player.p); }, under: (on) => setUnder(on),
    aimAt: (x, z) => { forcedAim = new THREE.Vector3(x, 1, z); }, torch: (on) => { player.torchOn = !!on; }, slot: (i) => { player.slot = i; },
    zoom: (d) => { zoomD = d; }, spinSpeed: (v) => { pvSpin = v; }, equip: (slot, id) => setGear(slot, id), closeCam: (o) => { closeO = o || null; }, cam: (o = {}) => { camO = o; if (o.dist) zoomD = o.dist; },
    label: (t) => { let el = document.getElementById('tlabel'); if (!el) { el = document.createElement('div'); el.id = 'tlabel'; el.style.cssText = 'position:absolute;left:calc(var(--u)*232);top:calc(var(--u)*50);font-size:calc(var(--u)*30);letter-spacing:calc(var(--u)*3);border-left:calc(var(--u)*5) solid var(--red);padding:calc(var(--u)*3) 0 0 calc(var(--u)*12);line-height:1;white-space:nowrap'; document.getElementById('hud').appendChild(el); } el.textContent = t || ''; el.style.display = t ? 'block' : 'none'; }, swing: () => { mouseDown = true; },
    loot, inv: (o) => toggleInv(o), car, drive: (on) => { if (!!on !== player.driving) { if (on) player.p.set(car.x + 2, 0, car.z + 2); enterExit(); } }, spinPreview: (a) => { pv.h.root.rotation.y = a; },
    freeze: (f = true) => { frozen = f; }, cut: (o) => { forceCut = o; }, walkPose: (p, sp = 3.1) => { walkPose = p ? [p, sp] : 0; },
    placeZombie: (i, x, z, face, pose = 1, chase = false, f = 0) => { const zz = zombies[i]; zz.floor = f; zz.state = chase ? 'chase' : zz.state; zz.p.set(x, floorY(f), z); zz.home.set(x, 0, z); zz.tgt.set(x, 0, z); zz.h.root.rotation.y = zz.face = face; zz.h.phase = pose; zz.speed = 0.6; zz.h.reach = chase ? 1 : 0.15; animateHuman(zz.h, 0, 0.6, 'zombie'); },
    give: (id) => lootWeapon(id), ammo: (a, n) => { player.res[a] += n; refreshGear(); }, select: (i) => selectSlot(i), fire: () => { mouseDown = true; }, reload: () => startReload(), fx, audio, weapons: WEAPONS,
    stats: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, programs: renderer.info.programs.length }),
  };
  if (qs.has('debug')) window.__game = G;
  lightPool = makeLightPool(scene, [aura, tailL, muzzle]); G.lightPool = lightPool;
  { // integrated GPUs (laptops) start in low quality; Q switches back
    let gpu = ''; try { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (e) { /* unknown */ }
    G.gpu = gpu; if (!qs.get('q') && /Intel|UHD|Iris|Radeon\(TM\) Graphics|Radeon Graphics|Vega|Mali|Adreno|Apple M|SwiftShader|llvmpipe/i.test(gpu) && !/RTX|GTX|RX \d/i.test(gpu)) setQuality('low');
    else if (qs.get('q') === 'low') setQuality('low'); }
  { const ld = document.getElementById('load'); ld.textContent = 'DEAD SUMMER — PREPARING SHADERS…'; tick(0, false); try { await renderer.compileAsync(scene, camera); } catch (e) { /* compiles on first frame instead */ } }
  document.getElementById('load').remove();
  frame();
  G.ready = true;
}
start().catch((e) => { console.error('BOOT FAILED', e); document.getElementById('load').textContent = 'FAILED TO START: ' + e.message; });
