/* sky.js —— 程序化黄昏天空穹顶、太阳与光晕、环境反射贴图、暖色平行光（软阴影）。 */
(function () {
  'use strict';
  var CR = window.CR;

  CR.SUN = new THREE.Vector3(0.97, 0.118, 0.20).normalize();   // 低角度落日，悬在东边海平线上方

  /* 天空/雾/海面反射共用的 GLSL：保证地平线一圈颜色处处一致、闭合 */
  CR.GLSL_SKY = [
    'uniform vec3 uSunDir;',
    'vec3 crHorizon(vec3 d){',
    '  float k = 0.5 + 0.5 * dot(normalize(d.xz + vec2(1e-5)), normalize(uSunDir.xz));',
    // 落日一侧是金橙，背阳侧也保留一层暖灰玫瑰色；再往上迅速过渡到冷蓝。
    '  vec3 c = mix(vec3(0.40, 0.31, 0.31), vec3(0.88, 0.47, 0.31), smoothstep(0.0, 0.92, k));',
    '  c = mix(c, vec3(1.70, 0.73, 0.24), pow(k, 7.0));',
    '  return c;',
    '}',
    'vec3 crSky(vec3 d){',
    '  float h = max(d.y, 0.0);',
    '  vec3 c = mix(vec3(0.15, 0.27, 0.53), vec3(0.040, 0.090, 0.255), smoothstep(0.0, 0.65, h));',
    '  c = mix(c, crHorizon(d), exp(-h * 6.5));',
    '  float sd = max(dot(d, uSunDir), 0.0);',
    '  c += vec3(1.0, 0.40, 0.11) * pow(sd, 9.0) * 0.60;',
    '  c += vec3(1.0, 0.58, 0.24) * pow(sd, 80.0) * 1.45;',
    '  return c;',
    '}'
  ].join('\n');

  CR.GLSL_NOISE = [
    'float crHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    'float crNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(crHash(i), crHash(i + vec2(1, 0)), f.x), mix(crHash(i + vec2(0, 1)), crHash(i + vec2(1, 1)), f.x), f.y); }',
    'float crFbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * crNoise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }'
  ].join('\n');

  function domeMaterial(disk) {
    return new THREE.ShaderMaterial({
      uniforms: { uSunDir: { value: CR.SUN }, uTime: CR.time, uDisk: { value: disk } },
      vertexShader: 'varying vec3 vDir;\nvoid main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'varying vec3 vDir;', 'uniform float uTime;', 'uniform float uDisk;',
        CR.GLSL_SKY, CR.GLSL_NOISE,
        'void main(){',
        '  vec3 d = normalize(vDir);',
        '  vec3 c = crSky(d);',
        '  float sd = max(dot(d, uSunDir), 0.0);',
        '  if (d.y > 0.0) {',                                    // 高空卷云：朝阳一侧被染成金橙，背阳一侧是灰紫
        '    vec2 cuv = d.xz / (d.y + 0.14);',
        '    float n = crFbm(vec2(cuv.x * 0.55 + uTime * 0.004, cuv.y * 1.35) + 3.0);',
        '    float m = smoothstep(0.50, 0.78, n) * smoothstep(0.015, 0.10, d.y) * (1.0 - smoothstep(0.45, 0.9, d.y)) * 0.8;',
        '    float k = 0.5 + 0.5 * dot(normalize(d.xz), normalize(uSunDir.xz));',
        '    vec3 cc = mix(vec3(0.25, 0.23, 0.33), vec3(1.25, 0.60, 0.33), k * k);',
        '    cc = mix(cc, vec3(2.2, 1.2, 0.6), pow(sd, 7.0));',
        '    c = mix(c, cc, m);',
        '  } else {',
        '    c = mix(crHorizon(d) * 0.7, vec3(0.02, 0.05, 0.08), smoothstep(0.0, -0.22, d.y));',
        '  }',
        '  c += vec3(1.0, 0.78, 0.48) * smoothstep(0.99986, 0.99996, sd) * 34.0 * uDisk;',
        '  gl_FragColor = vec4(c, 1.0);',
        '}'
      ].join('\n'),
      side: THREE.BackSide, depthTest: false, depthWrite: false
    });
  }

  var tmp = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();

  var Sky = CR.Sky = {
    create: function (scene, renderer) {
      // 穹顶：跟随相机，永远包住整个场景
      var dome = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 24), domeMaterial(1));
      dome.renderOrder = -100; dome.frustumCulled = false;
      scene.add(dome); Sky.dome = dome;

      // 用同一片天空生成环境贴图（不含太阳圆盘，避免反射里出现噪点），给车漆和全部 PBR 材质做环境反射
      var envScene = new THREE.Scene();
      envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), domeMaterial(0)));
      var pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(envScene, 0.02).texture;
      scene.environmentIntensity = 1.35;
      pm.dispose();

      // 低角度暖金色阳光
      var sun = new THREE.DirectionalLight(new THREE.Color(1.0, 0.57, 0.27), 5.1);
      sun.castShadow = true;
      sun.shadow.mapSize.set(4096, 4096);
      var c = sun.shadow.camera; c.left = -75; c.right = 75; c.top = 75; c.bottom = -75; c.near = 1; c.far = 800;
      sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06; sun.shadow.radius = 2.5;
      scene.add(sun); scene.add(sun.target); Sky.sun = sun;

      scene.add(new THREE.HemisphereLight(0x687dad, 0x584333, 0.78));

      // 用于把阴影相机对齐到纹素网格，避免移动时阴影闪烁
      up.set(0, 1, 0); right.crossVectors(up, CR.SUN).normalize(); up.crossVectors(CR.SUN, right).normalize();
    },

    update: function (camera, focus) {
      Sky.dome.position.copy(camera.position);
      var texel = 150 / 4096;
      var r = Math.round(focus.dot(right) / texel) * texel, u = Math.round(focus.dot(up) / texel) * texel, f = focus.dot(CR.SUN);
      tmp.set(0, 0, 0).addScaledVector(right, r).addScaledVector(up, u).addScaledVector(CR.SUN, f);
      Sky.sun.target.position.copy(tmp);
      Sky.sun.position.copy(tmp).addScaledVector(CR.SUN, 400);
    }
  };
})();
