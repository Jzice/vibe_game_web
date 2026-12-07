/* post.js —— 后期管线（自写，不依赖外部库）：
   场景(HDR+MSAA+深度) → 半分辨率 AO → 合成(AO + 方向性大气雾 + 贴地/贴海薄雾)
   → 泛光(逐级降采样/升采样) → 终合成(远景景深 + ACES 色调映射 + 暗角 + 胶片颗粒)。 */
(function () {
  'use strict';
  var CR = window.CR;
  var VERT = 'varying vec2 vUv;\nvoid main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  var LEVELS = 5;
  var P = {}, quadScene, quadCam, quad, renderer;

  function mat(frag, uniforms) {
    return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms: uniforms, depthTest: false, depthWrite: false });
  }
  function rt(type) {
    var t = new THREE.WebGLRenderTarget(4, 4, { type: type || THREE.HalfFloatType, depthBuffer: false });
    t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter; t.texture.generateMipmaps = false;
    return t;
  }
  function pass(material, target) {
    quad.material = material; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam);
  }

  var Post = CR.Post = {
    create: function (r) {
      renderer = r;
      quadScene = new THREE.Scene(); quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
      quad = new THREE.Mesh(g, null); quad.frustumCulled = false; quadScene.add(quad);

      P.scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) });
      P.scene.texture.minFilter = P.scene.texture.magFilter = THREE.LinearFilter;
      P.ao = rt(THREE.UnsignedByteType); P.lit = rt();
      P.down = []; P.up = [];
      for (var i = 0; i < LEVELS; i++) { P.down.push(rt()); if (i < LEVELS - 1) P.up.push(rt()); }

      /* --- 环境光遮蔽：由深度重建视空间位置与法线 --- */
      P.mAO = mat([
        'uniform sampler2D tDepth; uniform mat4 uProj; uniform mat4 uInvProj; uniform vec2 uRes;',
        'vec3 vp(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 v = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }',
        'void main(){',
        '  float d = texture2D(tDepth, vUv).x;',
        '  if (d >= 0.9999995) { gl_FragColor = vec4(1.0); return; }',
        '  vec3 p = vp(vUv); float dist = -p.z;',
        '  if (dist > 170.0) { gl_FragColor = vec4(1.0); return; }',
        '  vec2 px = 1.0 / uRes;',
        '  vec3 pr = vp(vUv + vec2(px.x, 0.0)), pl = vp(vUv - vec2(px.x, 0.0)), pu = vp(vUv + vec2(0.0, px.y)), pd = vp(vUv - vec2(0.0, px.y));',
        '  vec3 dx = abs(pr.z - p.z) < abs(p.z - pl.z) ? pr - p : p - pl;',
        '  vec3 dy = abs(pu.z - p.z) < abs(p.z - pd.z) ? pu - p : p - pd;',
        '  vec3 n = normalize(cross(dx, dy));',
        '  float radius = 0.85;',
        '  float rs = clamp(radius * uProj[1][1] * 0.5 / dist, 2.5 * px.y, 0.07);',
        '  float ang = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;',
        '  float ao = 0.0;',
        '  for (int i = 0; i < 8; i++) {',
        '    float fi = (float(i) + 0.5) / 8.0, a = ang + float(i) * 2.399963;',
        '    vec2 o = vec2(cos(a), sin(a)) * rs * sqrt(fi); o.x *= uRes.y / uRes.x;',
        '    vec3 v = vp(vUv + o) - p; float l2 = dot(v, v);',
        '    ao += max(dot(n, v) * inversesqrt(l2 + 1e-4) - 0.14, 0.0) / (1.0 + l2 / (radius * radius));',
        '  }',
        '  ao = 1.0 - clamp(ao / 8.0 * 2.6, 0.0, 1.0);',
        '  gl_FragColor = vec4(mix(ao, 1.0, smoothstep(70.0, 170.0, dist)));',
        '}'].join('\n'),
        { tDepth: { value: null }, uProj: { value: new THREE.Matrix4() }, uInvProj: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2() } });

      /* --- 合成：AO + 朝向落日偏暖、背向偏冷的大气雾 + 贴地/贴海、缓慢漂移的薄雾 --- */
      P.mLit = mat([
        'uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tAO;',
        'uniform mat4 uInvProj; uniform mat4 uInvView; uniform vec3 uCamPos; uniform float uTime; uniform vec2 uAOpx;',
        CR.GLSL_SKY, CR.GLSL_NOISE,
        'void main(){',
        '  vec3 c = texture2D(tColor, vUv).rgb;',
        '  float d = texture2D(tDepth, vUv).x;',
        '  if (d < 0.9999995) {',
        '    float ao = (texture2D(tAO, vUv + uAOpx * vec2(1.0, 1.0)).r + texture2D(tAO, vUv + uAOpx * vec2(-1.0, 1.0)).r +',
        '                texture2D(tAO, vUv + uAOpx * vec2(1.0, -1.0)).r + texture2D(tAO, vUv + uAOpx * vec2(-1.0, -1.0)).r) * 0.25;',
        '    c *= mix(1.0, ao, 0.9);',
        '    vec4 v = uInvProj * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); v /= v.w;',
        '    vec3 wp = (uInvView * vec4(v.xyz, 1.0)).xyz;',
        '    vec3 rd = wp - uCamPos; float dist = length(rd); rd /= dist;',
        '    float f1 = 1.0 - exp(-dist * 0.00013);',
        '    float b = 0.19;',
        '    float n = crNoise(wp.xz * 0.011 + uTime * vec2(0.035, 0.012)) * 0.65 + crNoise(wp.xz * 0.031 - uTime * vec2(0.02, 0.03)) * 0.35;',
        '    float a = 0.0030 * (0.25 + 1.6 * n);',
        // 指数高度雾沿视线的解析积分：密度 a·exp(-b·y)
        '    float x = b * rd.y * dist;',
        '    float fac = abs(x) < 1e-3 ? 1.0 : (1.0 - exp(-x)) / x;',
        '    float fh = a * exp(-b * max(uCamPos.y, 0.0)) * dist * fac;',
        '    float f2 = 1.0 - exp(-max(fh, 0.0));',
        '    float f = 1.0 - (1.0 - f1) * (1.0 - f2);',
        '    vec3 fogc = crHorizon(rd) * 0.82 + vec3(1.0, 0.5, 0.2) * pow(max(dot(rd, uSunDir), 0.0), 10.0) * 0.5;',
        '    c = mix(c, fogc, f);',
        '  }',
        '  gl_FragColor = vec4(c, 1.0);',
        '}'].join('\n'),
        { tColor: { value: null }, tDepth: { value: null }, tAO: { value: null }, uInvProj: { value: new THREE.Matrix4() }, uInvView: { value: new THREE.Matrix4() },
          uCamPos: { value: new THREE.Vector3() }, uTime: CR.time, uAOpx: { value: new THREE.Vector2() }, uSunDir: { value: CR.SUN } });

      /* --- 泛光 --- */
      P.mDown = mat([
        'uniform sampler2D tSrc; uniform vec2 uPx; uniform float uThr;',
        'void main(){',
        '  vec3 c = texture2D(tSrc, vUv).rgb * 0.5;',
        '  c += (texture2D(tSrc, vUv + uPx).rgb + texture2D(tSrc, vUv - uPx).rgb + texture2D(tSrc, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(tSrc, vUv + vec2(-uPx.x, uPx.y)).rgb) * 0.125;',
        '  if (uThr > 0.0) { c = min(c, vec3(24.0)); float l = max(c.r, max(c.g, c.b)); c *= max(l - uThr, 0.0) / max(l, 1e-4); }',
        '  gl_FragColor = vec4(c, 1.0);',
        '}'].join('\n'), { tSrc: { value: null }, uPx: { value: new THREE.Vector2() }, uThr: { value: 0 } });
      P.mUp = mat([
        'uniform sampler2D tLow; uniform sampler2D tHigh; uniform vec2 uPx;',
        'void main(){',
        '  vec3 c = (texture2D(tLow, vUv + uPx).rgb + texture2D(tLow, vUv - uPx).rgb + texture2D(tLow, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(tLow, vUv + vec2(-uPx.x, uPx.y)).rgb) * 0.25;',
        '  gl_FragColor = vec4(texture2D(tHigh, vUv).rgb + c * 0.85, 1.0);',
        '}'].join('\n'), { tLow: { value: null }, tHigh: { value: null }, uPx: { value: new THREE.Vector2() } });

      /* --- 终合成 --- */
      P.mFinal = mat([
        'uniform sampler2D tLit; uniform sampler2D tBloom; uniform sampler2D tDepth;',
        'uniform vec2 uPx; uniform float uNear; uniform float uFar; uniform float uTime; uniform float uAspect;',
        'float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }',
        'float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
        'void main(){',
        '  vec3 c = texture2D(tLit, vUv).rgb;',
        // 远景景深：只虚化远处，近处的车和路保持锐利
        '  float coc = smoothstep(110.0, 800.0, lin(texture2D(tDepth, vUv).x));',
        '  if (coc > 0.02) {',
        '    vec2 r = uPx * coc * 2.4;',
        '    c += texture2D(tLit, vUv + r * vec2(1.0, 0.0)).rgb + texture2D(tLit, vUv + r * vec2(-1.0, 0.0)).rgb +',
        '         texture2D(tLit, vUv + r * vec2(0.0, 1.0)).rgb + texture2D(tLit, vUv + r * vec2(0.0, -1.0)).rgb +',
        '         texture2D(tLit, vUv + r * vec2(0.7, 0.7)).rgb + texture2D(tLit, vUv + r * vec2(-0.7, 0.7)).rgb +',
        '         texture2D(tLit, vUv + r * vec2(0.7, -0.7)).rgb + texture2D(tLit, vUv + r * vec2(-0.7, -0.7)).rgb;',
        '    c /= 9.0;',
        '  }',
        '  c += texture2D(tBloom, vUv).rgb * 0.12;',                                  // 轻微泛光
        '  c *= 1.17;',                                                              // 整体曝光
        '  c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);',   // ACES
        '  c = pow(c, vec3(1.0 / 2.2));',
        // 极轻的分离色调：暗部偏冷，高光保留夕阳的暖意，避免发灰。
        '  float l = dot(c, vec3(0.299, 0.587, 0.114));',
        '  c = mix(c * vec3(0.91, 0.98, 1.10), c, smoothstep(0.02, 0.38, l));',
        '  c = mix(c, c * vec3(1.055, 1.005, 0.94), smoothstep(0.42, 0.92, l));',
        '  vec2 q = (vUv - 0.5) * vec2(min(uAspect, 1.9) / 1.6, 1.0);',
        '  c *= 1.0 - 0.34 * smoothstep(0.28, 0.95, length(q) * 1.25);',                // 暗角
        '  float g = hash(gl_FragCoord.xy + fract(uTime * 7.31) * vec2(311.0, 173.0)) - 0.5;',
        '  c += g * 0.038 * (1.0 - 0.55 * dot(c, vec3(0.3, 0.6, 0.1)));',                // 胶片颗粒
        '  gl_FragColor = vec4(c, 1.0);',
        '}'].join('\n'),
        { tLit: { value: null }, tBloom: { value: null }, tDepth: { value: null }, uPx: { value: new THREE.Vector2() },
          uNear: { value: 1 }, uFar: { value: 1000 }, uTime: CR.time, uAspect: { value: 1 } });
    },

    setSize: function (w, h) {
      P.w = w; P.h = h;
      P.scene.setSize(w, h); P.lit.setSize(w, h);
      P.ao.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1));
      var dw = w, dh = h;
      for (var i = 0; i < LEVELS; i++) {
        dw = Math.max(2, dw >> 1); dh = Math.max(2, dh >> 1);
        P.down[i].setSize(dw, dh); if (i < LEVELS - 1) P.up[i].setSize(dw, dh);
      }
    },

    render: function (scene, camera) {
      var i, u;
      renderer.setRenderTarget(P.scene); renderer.render(scene, camera);

      u = P.mAO.uniforms; u.tDepth.value = P.scene.depthTexture;
      u.uProj.value.copy(camera.projectionMatrix); u.uInvProj.value.copy(camera.projectionMatrixInverse); u.uRes.value.set(P.ao.width, P.ao.height);
      pass(P.mAO, P.ao);

      u = P.mLit.uniforms; u.tColor.value = P.scene.texture; u.tDepth.value = P.scene.depthTexture; u.tAO.value = P.ao.texture;
      u.uInvProj.value.copy(camera.projectionMatrixInverse); u.uInvView.value.copy(camera.matrixWorld); u.uCamPos.value.copy(camera.position);
      u.uAOpx.value.set(1 / P.ao.width, 1 / P.ao.height);
      pass(P.mLit, P.lit);

      u = P.mDown.uniforms;
      for (i = 0; i < LEVELS; i++) {
        var src = i === 0 ? P.lit : P.down[i - 1];
        u.tSrc.value = src.texture; u.uPx.value.set(1 / src.width, 1 / src.height); u.uThr.value = i === 0 ? 1.15 : 0;
        pass(P.mDown, P.down[i]);
      }
      u = P.mUp.uniforms;
      var low = P.down[LEVELS - 1];
      for (i = LEVELS - 2; i >= 0; i--) {
        u.tLow.value = low.texture; u.tHigh.value = P.down[i].texture; u.uPx.value.set(1 / low.width, 1 / low.height);
        pass(P.mUp, P.up[i]); low = P.up[i];
      }

      u = P.mFinal.uniforms; u.tLit.value = P.lit.texture; u.tBloom.value = P.up[0].texture; u.tDepth.value = P.scene.depthTexture;
      u.uPx.value.set(1 / P.w, 1 / P.h); u.uNear.value = camera.near; u.uFar.value = camera.far; u.uAspect.value = P.w / P.h;
      pass(P.mFinal, null);
    },

    height: function () { return P.h; }
  };
})();
