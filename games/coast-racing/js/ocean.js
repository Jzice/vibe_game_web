/* ocean.js —— 动态海面 shader：缓慢起伏的波浪、菲涅尔天空反射、落日碎金反光带、岸边浅水与浪花。 */
(function () {
  'use strict';
  var CR = window.CR;

  // 三组方向波：JS 与 GLSL 用同一份参数，船和浮标才能真正“随浪”
  var WAVES = [
    { dx: 0.86, dz: 0.51, k: 0.048, w: 0.55, a: 0.26 },
    { dx: -0.34, dz: 0.94, k: 0.105, w: 0.85, a: 0.12 },
    { dx: 0.64, dz: -0.77, k: 0.21, w: 1.30, a: 0.055 }
  ];
  function f(x) { return x.toFixed(4); }
  var glslWaves = 'float crWave(vec2 p, float t, out vec2 grad){\n  float h = 0.0, ph; grad = vec2(0.0);\n';
  WAVES.forEach(function (w) {
    glslWaves += '  ph = dot(p, vec2(' + f(w.dx) + ',' + f(w.dz) + ')) * ' + f(w.k) + ' + t * ' + f(w.w) + ';\n' +
      '  h += ' + f(w.a) + ' * sin(ph); grad += vec2(' + f(w.dx) + ',' + f(w.dz) + ') * ' + f(w.a * w.k) + ' * cos(ph);\n';
  });
  glslWaves += '  return h;\n}\n';

  var Ocean = CR.Ocean = {
    heightAt: function (x, z, t) {
      var h = 0;
      for (var i = 0; i < 3; i++) { var w = WAVES[i]; h += w.a * Math.sin((x * w.dx + z * w.dz) * w.k + t * w.w); }
      return h;
    },

    create: function (scene) {
      var g = CR.Geo.warpGrid(220, 620, 11500, null);
      var mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: CR.time, uSunDir: { value: CR.SUN },
          tNorm: { value: CR.Tex.get('waterNormal') }, tShore: { value: CR.Terrain.shoreTex }
        },
        vertexShader: [
          'uniform float uTime;', 'varying vec3 vW;', glslWaves,
          'void main(){',
          '  vec3 p = position; vec2 g;',
          '  p.y += crWave(p.xz, uTime, g) * (1.0 - smoothstep(1500.0, 4500.0, length(p.xz)));',
          '  vW = p;',
          '  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform float uTime;', 'uniform sampler2D tNorm;', 'uniform sampler2D tShore;', 'varying vec3 vW;',
          CR.GLSL_SKY, glslWaves,
          'void main(){',
          '  vec2 p = vW.xz; vec2 g;',
          '  crWave(p, uTime, g);',
          '  vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;',
          // 三层反向滚动的细波纹；远处减弱，避免地平线闪烁
          '  vec2 r1 = texture2D(tNorm, p * 0.071 + uTime * vec2(0.021, 0.013)).xy * 2.0 - 1.0;',
          '  vec2 r2 = texture2D(tNorm, p * 0.023 - uTime * vec2(0.011, 0.016)).xy * 2.0 - 1.0;',
          '  vec2 r3 = texture2D(tNorm, p * 0.0063 + uTime * vec2(0.004, -0.006)).xy * 2.0 - 1.0;',
          '  float str = mix(0.34, 0.11, smoothstep(40.0, 2500.0, dist));',
          '  vec2 rip = (r1 * 0.5 + r2 * 0.9 + r3 * 0.7) * str;',
          '  vec3 N = normalize(vec3(-g.x + rip.x, 1.0, -g.y + rip.y));',
          '  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);',
          '  vec3 R = reflect(-V, N); R.y = abs(R.y);',
          '  vec3 sky = crSky(R);',
          // 岸线：浅水偏青，贴岸处有随浪进退的碎浪
          '  vec2 suv = p / 1536.0 + 0.5;',
          '  float inR = step(abs(p.x), 760.0) * step(abs(p.y), 760.0);',
          '  float depthW = mix(10.0, 8.0 - texture2D(tShore, suv).r * 16.0, inR);',
          '  float shallow = 1.0 - smoothstep(0.0, 5.5, depthW);',
          '  vec3 water = mix(vec3(0.012, 0.050, 0.085), vec3(0.035, 0.125, 0.135), shallow);',
          '  vec3 c = mix(water, sky, fres);',
          // 落日在水面的碎金：高光被波纹法线打碎，随视角与时间闪烁
          '  float sd = max(dot(R, uSunDir), 0.0);',
          '  c += vec3(1.0, 0.70, 0.36) * (pow(sd, 700.0) * 55.0 + pow(sd, 90.0) * 2.2 + pow(sd, 14.0) * 0.16);',
          '  float fn = texture2D(tNorm, p * 0.09 + vec2(uTime * 0.03, 0.0)).z;',
          '  float edge = 1.1 + 0.45 * sin(uTime * 0.7 + p.x * 0.06 + p.y * 0.045);',
          '  float foam = (1.0 - smoothstep(0.0, edge, depthW)) * smoothstep(0.38, 0.62, fn + (1.0 - depthW) * 0.12);',
          '  c = mix(c, vec3(0.72, 0.60, 0.50), foam * 0.75);',
          '  gl_FragColor = vec4(c, 1.0);',
          '}'
        ].join('\n')
      });
      var mesh = new THREE.Mesh(g, mat);
      mesh.frustumCulled = false;
      scene.add(mesh);
      Ocean.mesh = mesh;
    }
  };
})();
