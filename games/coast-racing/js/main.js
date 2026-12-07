/* main.js —— 入口：渲染器、场景装配、输入、主循环、自适应分辨率。 */
(function () {
  'use strict';
  var CR = window.CR;

  var renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.NoToneMapping;           // 色调映射在自己的后期里做
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  document.body.insertBefore(renderer.domElement, document.body.firstChild);
  CR.maxAniso = renderer.capabilities.getMaxAnisotropy();

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 1, 14000);

  CR.Track.build();
  CR.Sky.create(scene, renderer);
  CR.Terrain.create(scene);
  CR.Ocean.create(scene);
  CR.Road.create(scene);
  CR.Props.create(scene);
  CR.Car.create(scene);
  CR.Effects.create(scene);
  CR.Post.create(renderer);
  CR.Hud.create();
  CR.scene = scene; CR.camera = camera; CR.renderer = renderer;

  /* ---------- 尺寸与自适应分辨率（帧率不足时自动降低内部渲染分辨率） ---------- */
  var scale = Math.min(window.devicePixelRatio || 1, 1.5);
  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    var rw = Math.max(2, Math.round(w * scale)), rh = Math.max(2, Math.round(h * scale));
    renderer.setSize(rw, rh, false);
    CR.Post.setSize(rw, rh);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- 输入：WASD / 方向键，空格手刹，C 切视角，R 复位 ---------- */
  var keys = {}, input = { throttle: false, brake: false, steer: 0, handbrake: false };
  var USED = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Space: 1, KeyC: 1, KeyR: 1 };
  window.addEventListener('keydown', function (e) {
    if (!USED[e.code]) return;
    e.preventDefault();
    if (e.code === 'KeyC' && !e.repeat) CR.Cam.toggle();
    if (e.code === 'KeyR' && !e.repeat) { CR.Car.reset(true); }
    keys[e.code] = true;
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  window.addEventListener('blur', function () { keys = {}; });
  function readInput() {
    input.throttle = !!(keys.KeyW || keys.ArrowUp);
    input.brake = !!(keys.KeyS || keys.ArrowDown);
    input.steer = ((keys.KeyA || keys.ArrowLeft) ? 1 : 0) - ((keys.KeyD || keys.ArrowRight) ? 1 : 0);
    input.handbrake = !!keys.Space;
  }
  CR.input = input;

  /* ---------- 主循环：每帧把帧间隔均分成若干个不超过 1/120 秒的物理子步 ----------
     这样物理状态总是正好推进到当前渲染时刻。原先“固定步长 + 累加器”不做插值，
     每帧实际走 1 / 2 / 3 步不等，车的位移忽多忽少，近距离的追逐镜头下就表现为晃。 */
  var STEP = 1 / 120, last = performance.now(), focus = new THREE.Vector3();
  var fpsT = 0, fpsN = 0, warm = 3;

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (dt <= 0) return;
    CR.time.value += dt;
    var t = CR.time.value, st = CR.Car.state;

    if (!CR.autoInput) readInput();
    var n = Math.ceil(dt / STEP - 1e-6), h = dt / n;
    for (var i = 0; i < n; i++) CR.Car.step(h, input);
    CR.Car.sync(t);
    CR.Hud.update(dt);
    CR.Cam.update(camera, dt);
    focus.set(st.x, st.y, st.z);
    CR.Sky.update(camera, focus);
    CR.Props.update(dt, t, focus);
    CR.Effects.update(dt, CR.Post.height() * 0.5 * camera.projectionMatrix.elements[5]);
    CR.Post.render(scene, camera);

    // 自适应分辨率：连续 2 秒平均帧率低于 48 就降一档
    if (warm > 0) { warm -= dt; return; }
    fpsT += dt; fpsN++;
    if (fpsT >= 2) {
      var fps = fpsN / fpsT; fpsT = 0; fpsN = 0;
      if (fps < 48 && scale > 0.7) { scale = Math.max(0.7, scale - 0.2); resize(); warm = 1.5; }
    }
  }
  requestAnimationFrame(frame);
})();
