/* effects.js —— 漂移轮胎痕（深浅随滑移强度变化）与尾尘粒子。 */
(function () {
  'use strict';
  var CR = window.CR;
  var CAP = 2400, DUST = 260;
  var skid = { cursor: 0, wheels: [{ on: false }, { on: false }] }, dust = { cursor: 0, p: [] };
  var wp = new THREE.Vector3(), r;

  var Fx = CR.Effects = {
    create: function (scene) {
      r = CR.rng(901);
      /* 轮胎痕：环形缓冲的四边形带，每个顶点带 alpha */
      var g = new THREE.BufferGeometry(), idx = new Uint32Array(CAP * 6);
      skid.pos = new Float32Array(CAP * 12); skid.col = new Float32Array(CAP * 16);
      for (var i = 0; i < CAP; i++) {
        idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
        for (var k = 0; k < 4; k++) { skid.col[i * 16 + k * 4] = skid.col[i * 16 + k * 4 + 1] = skid.col[i * 16 + k * 4 + 2] = 0.02; }
      }
      skid.pa = new THREE.BufferAttribute(skid.pos, 3); skid.ca = new THREE.BufferAttribute(skid.col, 4);
      skid.pa.setUsage(THREE.DynamicDrawUsage); skid.ca.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('position', skid.pa); g.setAttribute('color', skid.ca); g.setIndex(new THREE.BufferAttribute(idx, 1));
      var m = new THREE.Mesh(g, CR.Road.markMaterial()); m.frustumCulled = false; m.renderOrder = 2; scene.add(m);

      /* 尾尘：软粒子点精灵 */
      var dg = new THREE.BufferGeometry();
      dust.pos = new Float32Array(DUST * 3); dust.size = new Float32Array(DUST); dust.alpha = new Float32Array(DUST);
      for (i = 0; i < DUST; i++) dust.p.push({ life: 0, max: 1, vx: 0, vy: 0, vz: 0, s0: 1, a0: 0 });
      dust.pa = new THREE.BufferAttribute(dust.pos, 3); dust.sa = new THREE.BufferAttribute(dust.size, 1); dust.aa = new THREE.BufferAttribute(dust.alpha, 1);
      [dust.pa, dust.sa, dust.aa].forEach(function (a) { a.setUsage(THREE.DynamicDrawUsage); });
      dg.setAttribute('position', dust.pa); dg.setAttribute('aSize', dust.sa); dg.setAttribute('aAlpha', dust.aa);
      dust.mat = new THREE.ShaderMaterial({
        uniforms: { tMap: { value: CR.Tex.get('dust') }, uScale: { value: 500 }, uColor: { value: new THREE.Color(0.95, 0.66, 0.42) } },
        vertexShader: 'attribute float aSize; attribute float aAlpha; varying float vA; uniform float uScale;\nvoid main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uScale / max(-mv.z, 0.5); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform sampler2D tMap; uniform vec3 uColor; varying float vA;\nvoid main(){ float a = texture2D(tMap, gl_PointCoord).a * vA; if (a < 0.003) discard; gl_FragColor = vec4(uColor, a); }',
        transparent: true, depthWrite: false
      });
      var pts = new THREE.Points(dg, dust.mat); pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts);
    },

    emitDust: function (x, y, z, vx, vz, strength) {
      var p = dust.p[dust.cursor], i = dust.cursor; dust.cursor = (dust.cursor + 1) % DUST;
      p.max = p.life = r.range(0.9, 1.9); p.s0 = r.range(0.5, 0.9); p.a0 = (0.05 + 0.13 * strength) * r.range(0.6, 1);
      p.vx = vx * 0.25 + r.range(-1, 1); p.vy = r.range(0.5, 1.6); p.vz = vz * 0.25 + r.range(-1, 1);
      dust.pos[i * 3] = x + r.range(-0.2, 0.2); dust.pos[i * 3 + 1] = y + 0.12; dust.pos[i * 3 + 2] = z + r.range(-0.2, 0.2);
    },

    update: function (dt, pixelScale) {
      var st = CR.Car.state, i, dirty = false;
      /* 轮胎痕：每个后轮滑移时不断接上一小段，alpha = 滑移强度 → 深浅不一 */
      var fz = Math.cos(st.psi), fx = Math.sin(st.psi), on = st.slip > 0.04 && st.speed > 3 && !st.offroad;
      for (i = 0; i < 2; i++) {
        var w = skid.wheels[i]; CR.Car.rearWheel(i ? -1 : 1, wp);
        if (!on) { w.on = false; continue; }
        var a = Math.min(0.95, 0.42 + st.slip * 0.6) * (0.85 + 0.3 * r()), hw = 0.12;
        var lx = fz * hw, lz = -fx * hw;
        if (w.on) {
          var d = Math.hypot(wp.x - w.x, wp.z - w.z);
          if (d < 0.3) continue;
          if (d < 6) {
            var o = skid.cursor * 12, c = skid.cursor * 16, P = skid.pos;
            P[o] = w.x + w.lx; P[o + 1] = w.y; P[o + 2] = w.z + w.lz; P[o + 3] = w.x - w.lx; P[o + 4] = w.y; P[o + 5] = w.z - w.lz;
            P[o + 6] = wp.x + lx; P[o + 7] = wp.y; P[o + 8] = wp.z + lz; P[o + 9] = wp.x - lx; P[o + 10] = wp.y; P[o + 11] = wp.z - lz;
            skid.col[c + 3] = skid.col[c + 7] = w.a; skid.col[c + 11] = skid.col[c + 15] = a;
            skid.cursor = (skid.cursor + 1) % CAP; dirty = true;
          }
        }
        w.on = true; w.x = wp.x; w.y = wp.y; w.z = wp.z; w.lx = lx; w.lz = lz; w.a = a;
        if (r() < dt * 55 * (0.3 + st.slip)) Fx.emitDust(wp.x, wp.y, wp.z, st.vx, st.vz, st.slip);
      }
      if (dirty) { skid.pa.needsUpdate = true; skid.ca.needsUpdate = true; }
      // 冲上路肩碎石时也会扬尘
      if (st.offroad && st.speed > 8 && r() < dt * 40) { CR.Car.rearWheel(r.sign(), wp); Fx.emitDust(wp.x, wp.y, wp.z, st.vx, st.vz, 0.5); }

      for (i = 0; i < DUST; i++) {
        var p = dust.p[i];
        if (p.life <= 0) { dust.alpha[i] = 0; continue; }
        p.life -= dt;
        var k = 1 - Math.max(p.life, 0) / p.max;
        dust.pos[i * 3] += p.vx * dt; dust.pos[i * 3 + 1] += p.vy * dt; dust.pos[i * 3 + 2] += p.vz * dt;
        p.vx *= 1 - dt * 1.6; p.vz *= 1 - dt * 1.6; p.vy *= 1 - dt * 0.8;
        dust.size[i] = p.s0 + k * 3.4;
        dust.alpha[i] = p.a0 * Math.min(1, k * 8) * (1 - k) * (1 - k);
      }
      dust.pa.needsUpdate = dust.sa.needsUpdate = dust.aa.needsUpdate = true;
      dust.mat.uniforms.uScale.value = pixelScale;
    }
  };
})();
