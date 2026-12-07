/* terrain.js —— 一张非均匀网格覆盖从路肩到远山：环内缓坡、西/北侧山丘剪影、东/南侧入海的滩涂。
   路廊处高度贴合路面，再平滑过渡到自然地形，所以路与地形之间没有接缝。 */
(function () {
  'use strict';
  var CR = window.CR, ss = CR.ss, lerp = CR.lerp;
  var nr = {}, info = { d: 0, sea: 0, inside: false, n1: 0 };

  var Te = CR.Terrain = {
    pads: [   // 小平房的平整地基（西侧内坡）
      { x: -281, z: -96, rot: 1.75, w: 9, d: 6.5 },
      { x: -287, z: -22, rot: 1.45, w: 8, d: 6 },
      { x: -264, z: 58, rot: 1.2, w: 10, d: 6.5 }
    ],
    usePads: false,

    heightAt: function (x, z, out) {
      var T = CR.Track; T.nearest(x, z, nr);
      var d = nr.d, E = CR.baseElev(x, z);
      var n1 = CR.fbm(x * 0.004 + 10, z * 0.004 + 10, 4, 3), n2 = CR.fbm(x * 0.03, z * 0.03, 3, 7);
      var h, blendEnd = 44, sea = 0, inside = nr.lat > 0;
      if (inside) {
        h = E + 26 * ss(9, 210, d) * (0.55 + 0.9 * n1) + (n2 - 0.5) * 5 * ss(9, 45, d);
      } else {
        sea = ss(-110, 10, (x + z) * 0.7071 + (n1 - 0.5) * 90);
        var rg = 1 - Math.abs(CR.fbm(x * 0.0011 + 3, z * 0.0011 + 8, 5, 11) * 2 - 1); rg *= rg;
        var land = E + 16 * ss(9, 260, d) * (0.4 + 1.2 * n1) + (n2 - 0.5) * 5 * ss(9, 45, d) +
                   ss(220, 1700, d) * (50 + 330 * rg * (0.5 + n1));
        var shore = E - 0.3 - 2.4 * ss(9, 14, d) - Math.min(14, 0.085 * Math.max(d - 14, 0)) + (n2 - 0.5) * 0.9 * ss(12, 26, d);
        h = lerp(land, shore, sea);
        blendEnd = lerp(44, 12.5, sea);
      }
      h = lerp(h, -25, ss(3500, 4300, Math.hypot(x, z)));        // 远处沉入海面以下，不留断面
      h = lerp(nr.y - 0.3, h, ss(9, blendEnd, d));                 // 路廊贴合路面
      if (Te.usePads) for (var i = 0; i < Te.pads.length; i++) {
        var p = Te.pads[i], dd = Math.hypot(x - p.x, z - p.z);
        if (dd < 24) h = lerp(p.y, h, ss(9, 24, dd));
      }
      if (out) { out.d = d; out.sea = sea; out.inside = inside; out.n1 = n1; }
      return h;
    },

    create: function (scene) {
      var i;
      for (i = 0; i < Te.pads.length; i++) Te.pads[i].y = Te.heightAt(Te.pads[i].x, Te.pads[i].z) + 0.15;
      Te.usePads = true;

      var n = 420, count = (n + 1) * (n + 1);
      var dArr = new Float32Array(count), seaArr = new Float32Array(count), nArr = new Float32Array(count), inArr = new Uint8Array(count);
      var g = CR.Geo.warpGrid(n, 420, 4500, function (x, z, k) {
        var h = Te.heightAt(x, z, info);
        dArr[k] = info.d; seaArr[k] = info.sea; nArr[k] = info.n1; inArr[k] = info.inside ? 1 : 0;
        return h;
      });
      g.computeVertexNormals();

      // 每顶点：草 / 沙 / 岩 的混合权重 + 宏观色调
      var pos = g.attributes.position.array, nor = g.attributes.normal.array;
      var splat = new Float32Array(count * 3), col = new Float32Array(count * 3);
      for (i = 0; i < count; i++) {
        var h = pos[i * 3 + 1], ny = nor[i * 3 + 1], d = dArr[i], n1 = nArr[i];
        var rock = ss(0.86, 0.66, ny) + ss(180, 420, h) * 0.6;
        var sand = (1 - inArr[i]) * seaArr[i] * ss(3.4, 1.8, h) + 0.45 * ss(17, 9, d);
        rock = Math.min(1, rock); sand = Math.min(1 - rock, sand);
        splat[i * 3] = Math.max(0, 1 - rock - sand); splat[i * 3 + 1] = sand; splat[i * 3 + 2] = rock;
        var far = ss(260, 1300, d), k = 0.80 + 0.5 * n1;
        var px = pos[i * 3], pz = pos[i * 3 + 2];
        var patch = ss(0.36, 0.64, CR.fbm(px * 0.043, pz * 0.043, 3, 23)), fine = 0.88 + 0.24 * CR.noise2(px * 0.31, pz * 0.31, 29);
        k *= fine;                                             // 干草(偏黄) ↔ 青草(偏绿) 的大块斑驳，由不重复的噪声决定
        col[i * 3] = lerp(lerp(1.22, 0.80, patch) * k, 0.50, far); col[i * 3 + 1] = lerp(lerp(1.04, 0.98, patch) * k, 0.66, far); col[i * 3 + 2] = lerp(lerp(0.78, 0.92, patch) * k, 0.58, far);
        if (h < 0.6) { var wet = ss(0.6, -0.4, h) * 0.45; col[i * 3] *= 1 - wet; col[i * 3 + 1] *= 1 - wet; col[i * 3 + 2] *= 1 - wet; }
      }
      g.setAttribute('splat', new THREE.BufferAttribute(splat, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));

      var mat = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0, vertexColors: true });
      var tg = CR.Tex.get('grass'), ts = CR.Tex.get('sand'), tr = CR.Tex.get('rock');
      mat.onBeforeCompile = function (sh) {
        sh.uniforms.tGrass = { value: tg }; sh.uniforms.tSand = { value: ts }; sh.uniforms.tRock = { value: tr };
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec3 splat;\nvarying vec3 vSplat;\nvarying vec2 vWxz;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSplat = splat;\nvWxz = position.xz;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform sampler2D tGrass;\nuniform sampler2D tSand;\nuniform sampler2D tRock;\nvarying vec3 vSplat;\nvarying vec2 vWxz;')
          .replace('#include <map_fragment>', [
            'vec2 uvr = mat2(0.80, -0.60, 0.60, 0.80) * vWxz;',     // 第二层旋转采样，打散贴图重复感
            'vec3 tG = texture2D(tGrass, vWxz * 0.23).rgb * 0.5 + texture2D(tGrass, uvr * 0.083).rgb * 0.5;',
            'vec3 tS = texture2D(tSand, vWxz * 0.27).rgb * 0.5 + texture2D(tSand, uvr * 0.091).rgb * 0.5;',
            'vec3 tR = texture2D(tRock, vWxz * 0.13).rgb * (0.5 + 1.3 * texture2D(tRock, uvr * 0.017).g);',
            'diffuseColor.rgb *= tG * vSplat.x + tS * vSplat.y + tR * vSplat.z;'
          ].join('\n'));
      };
      var mesh = new THREE.Mesh(g, mat);
      mesh.receiveShadow = true; mesh.frustumCulled = false;
      scene.add(mesh);
      Te.mesh = mesh;

      // 岸线高度图，供海面 shader 做浅水色和浪花
      var S = 256, data = new Uint8Array(S * S * 4);
      for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
        var hh = Te.heightAt((x + 0.5) / S * 1536 - 768, (y + 0.5) / S * 1536 - 768);
        var o = (y * S + x) * 4;
        data[o] = CR.clamp((hh + 8) / 16, 0, 1) * 255; data[o + 3] = 255;
      }
      Te.shoreTex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
      Te.shoreTex.magFilter = Te.shoreTex.minFilter = THREE.LinearFilter;
      Te.shoreTex.needsUpdate = true;
    }
  };
})();
