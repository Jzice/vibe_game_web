/* geo.js —— 几何工具：合并、沿赛道的带状网格、非均匀网格、盒体 UV 修正。 */
(function () {
  'use strict';
  var CR = window.CR;
  var G = CR.Geo = {};

  /** 合并多个 BufferGeometry（position / normal / uv / color），返回带索引的新几何体 */
  G.merge = function (list) {
    var nv = 0, ni = 0, hasColor = false, i, g;
    for (i = 0; i < list.length; i++) {
      g = list[i];
      if (!g.attributes.normal) g.computeVertexNormals();
      nv += g.attributes.position.count;
      ni += g.index ? g.index.count : g.attributes.position.count;
      if (g.attributes.color) hasColor = true;
    }
    var pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
    var col = hasColor ? new Float32Array(nv * 3) : null;
    var idx = new Uint32Array(ni), vo = 0, io = 0, k;
    for (i = 0; i < list.length; i++) {
      g = list[i];
      var c = g.attributes.position.count;
      pos.set(g.attributes.position.array, vo * 3);
      nor.set(g.attributes.normal.array, vo * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
      if (col) {
        if (g.attributes.color) col.set(g.attributes.color.array, vo * 3);
        else col.fill(1, vo * 3, (vo + c) * 3);
      }
      if (g.index) { var a = g.index.array; for (k = 0; k < a.length; k++) idx[io++] = a[k] + vo; }
      else { for (k = 0; k < c; k++) idx[io++] = vo + k; }
      vo += c;
    }
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    return out;
  };

  /** 给几何体整体上一个顶点色（可带每顶点明暗抖动） */
  G.tint = function (g, r, gr, b, jitter, rng) {
    var n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      var k = jitter ? 1 + (rng() - 0.5) * jitter : 1;
      c[i * 3] = r * k; c[i * 3 + 1] = gr * k; c[i * 3 + 2] = b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };

  /**
   * 沿赛道采样点 i0..i1 拉出一条带状网格。
   * prof: [{lat, y, u}]，从左(lat 正)到右排列时法线朝上。v 坐标 = 路程 / tileV。
   */
  G.ribbon = function (T, i0, i1, prof, tileV) {
    var n = i1 - i0 + 1, m = prof.length, N = T.N;
    var pos = new Float32Array(n * m * 3), uv = new Float32Array(n * m * 2), idx = [];
    for (var k = 0; k < n; k++) {
      var i = ((i0 + k) % N + N) % N, sd = (i0 + k) * T.ds;
      for (var j = 0; j < m; j++) {
        var p = prof[j], o = (k * m + j);
        pos[o * 3] = T.px[i] + T.lx[i] * p.lat;
        pos[o * 3 + 1] = T.py[i] + p.y;
        pos[o * 3 + 2] = T.pz[i] + T.lz[i] * p.lat;
        uv[o * 2] = p.u; uv[o * 2 + 1] = sd / tileV;
        if (k < n - 1 && j < m - 1) {
          var a = o, b = o + 1, c = o + m, d = o + m + 1;
          idx.push(a, b, c, b, d, c);
        }
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };

  /**
   * 非均匀方形网格：中心区域细密，向外快速变疏，一张网格覆盖近景到远景。
   * inner: 线性区半宽；extent: 总半宽；heightFn(x,z) 返回高度。
   */
  G.warpGrid = function (n, inner, extent, heightFn) {
    var C = (extent - inner / 0.6) / 0.064;
    function warp(t) {
      var a = Math.abs(t), s = t < 0 ? -1 : 1, k = inner / 0.6;
      if (a < 0.6) return s * a * k;
      var e = a - 0.6;
      return s * (inner + k * e + C * e * e * e);
    }
    var v = n + 1, pos = new Float32Array(v * v * 3), idx = new Uint32Array(n * n * 6);
    var i, j, o = 0;
    for (i = 0; i < v; i++) {
      var z = warp(i / n * 2 - 1);
      for (j = 0; j < v; j++) {
        var x = warp(j / n * 2 - 1);
        pos[o++] = x; pos[o++] = heightFn ? heightFn(x, z, i * v + j) : 0; pos[o++] = z;
      }
    }
    o = 0;
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      var a = i * v + j, b = a + 1, c = a + v, d = c + 1;
      idx[o++] = a; idx[o++] = c; idx[o++] = b;
      idx[o++] = b; idx[o++] = c; idx[o++] = d;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    return g;
  };

  /** 让 BoxGeometry 的 UV 按真实尺寸铺贴（scale 米 = 一张贴图） */
  G.box = function (w, h, d, scale) {
    var g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv.array;
    var dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (var f = 0; f < 6; f++) for (var k = 0; k < 4; k++) {
      var o = (f * 4 + k) * 2;
      uv[o] *= dims[f][0] / scale; uv[o + 1] *= dims[f][1] / scale;
    }
    return g;
  };

  /** 把几何体摆到指定位置/旋转后返回（用于合并前） */
  G.place = function (g, x, y, z, rx, ry, rz) {
    var m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
    m.setPosition(x, y, z);
    g.applyMatrix4(m);
    return g;
  };
})();
