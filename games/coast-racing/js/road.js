/* road.js —— 路面、标线、碎石路肩、护栏、防波堤、弯道刹车痕、发车线。 */
(function () {
  'use strict';
  var CR = window.CR;

  /** 沿赛道的一条深色轮胎痕（顶点带 alpha），返回写入的四边形数 */
  function streak(T, out, s0, len, lat0, lat1, alpha, width) {
    var steps = Math.max(2, Math.round(len / 2)), p = new THREE.Vector3(), prev = null;
    for (var k = 0; k <= steps; k++) {
      var t = k / steps, s = s0 + len * t, lat = lat0 + (lat1 - lat0) * t * t;
      var a = alpha * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 0.6);
      var L = T.pointAt(s, lat + width / 2, p).clone(), R = T.pointAt(s, lat - width / 2, p).clone();
      L.y += 0.02; R.y += 0.02;
      if (prev) {
        var b = out.pos.length / 3;
        out.pos.push(prev.L.x, prev.L.y, prev.L.z, prev.R.x, prev.R.y, prev.R.z, L.x, L.y, L.z, R.x, R.y, R.z);
        out.col.push(0.02, 0.02, 0.02, prev.a, 0.02, 0.02, 0.02, prev.a, 0.02, 0.02, 0.02, a, 0.02, 0.02, 0.02, a);
        out.idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
      prev = { L: L, R: R, a: a };
    }
  }

  CR.Road = {
    markMaterial: function () {
      return new THREE.MeshBasicMaterial({
        vertexColors: true, transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
      });
    },

    create: function (scene) {
      var T = CR.Track, G = CR.Geo, N = T.N, H = CR.ROAD_HALF, i;

      /* 路面：沥青颗粒 + 黄虚线 + 白实线 */
      var rt = CR.Tex.get('road'), tile = T.length / Math.round(T.length / 12);
      var road = new THREE.Mesh(
        G.ribbon(T, 0, N, [{ lat: H, y: 0, u: 0 }, { lat: 0, y: 0.02, u: 0.5 }, { lat: -H, y: 0, u: 1 }], tile),
        new THREE.MeshStandardMaterial({ map: rt.map, roughnessMap: rt.rb, bumpMap: rt.rb, bumpScale: 0.6, roughness: 1, metalness: 0 })
      );
      road.receiveShadow = true; scene.add(road);

      /* 路肩：碎石带 → 杂草 → 渐隐进地形 */
      var sm = new THREE.MeshStandardMaterial({
        map: CR.Tex.get('shoulder'), transparent: true, depthWrite: false, roughness: 0.95,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
      });
      var sl = new THREE.Mesh(G.ribbon(T, 0, N, [{ lat: 10.0, y: -0.62, u: 1 }, { lat: 7.4, y: -0.14, u: 0.5 }, { lat: H - 0.2, y: 0.015, u: 0 }], tile), sm);
      var sr = new THREE.Mesh(G.ribbon(T, 0, N, [{ lat: -H + 0.2, y: 0.015, u: 0 }, { lat: -7.4, y: -0.14, u: 0.5 }, { lat: -10.0, y: -0.62, u: 1 }], tile), sm);
      sl.receiveShadow = sr.receiveShadow = true; sl.renderOrder = sr.renderOrder = 1;
      scene.add(sl); scene.add(sr);

      /* 护栏：W 形波形梁 + 立柱，带锈迹 */
      var railMat = new THREE.MeshStandardMaterial({ map: CR.Tex.get('rust'), roughness: 0.55, metalness: 0.45, side: THREE.DoubleSide });
      var rails = [], posts = [];
      function rail(i0, i1, side) {         // side: +1 内侧, -1 外侧
        var l = side * 7.2, b = side * 0.07;
        rails.push(G.ribbon(T, i0, i1, [
          { lat: l, y: 0.86, u: 0 }, { lat: l - b, y: 0.78, u: 0.25 }, { lat: l, y: 0.70, u: 0.5 },
          { lat: l - b, y: 0.62, u: 0.75 }, { lat: l, y: 0.54, u: 1 }], 1.6));
        for (var k = i0; k <= i1; k += 2) posts.push({ s: k * T.ds, lat: l + side * 0.09 });
      }
      rail(T.iStraight0, T.iStraight1, 1);
      rail(T.iWall1, T.iWall0 + N, -1);
      var railMesh = new THREE.Mesh(G.merge(rails), railMat);
      railMesh.castShadow = railMesh.receiveShadow = true; scene.add(railMesh);
      var postMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.95, 0.14), railMat, posts.length);
      var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), yAxis = new THREE.Vector3(0, 1, 0);
      for (i = 0; i < posts.length; i++) {
        T.pointAt(posts[i].s, posts[i].lat, p); p.y += 0.36;
        q.setFromAxisAngle(yAxis, T.headingAt(posts[i].s) + Math.PI / 2);
        postMesh.setMatrixAt(i, m4.compose(p, q, sc));
      }
      postMesh.castShadow = true; scene.add(postMesh);

      /* 混凝土防波堤：沿南侧海湾 S 弯外缘 */
      var wallGeo = G.merge([
        G.ribbon(T, T.iWall0, T.iWall1, [{ lat: -7.15, y: -0.4, u: 0 }, { lat: -7.15, y: 0.92, u: 0.66 }], 2),
        G.ribbon(T, T.iWall0, T.iWall1, [{ lat: -7.15, y: 0.92, u: 0 }, { lat: -7.75, y: 0.92, u: 0.3 }], 2),
        G.ribbon(T, T.iWall0, T.iWall1, [{ lat: -7.75, y: 0.92, u: 0 }, { lat: -8.3, y: -2.6, u: 1.75 }], 2)
      ]);
      var conc = CR.Tex.get('concrete');
      var wall = new THREE.Mesh(wallGeo, new THREE.MeshStandardMaterial({ map: conc, roughness: 0.9, side: THREE.DoubleSide }));
      wall.castShadow = wall.receiveShadow = true; scene.add(wall);

      /* 弯道处多层、深浅不一的刹车痕 */
      var r = CR.rng(501), out = { pos: [], col: [], idx: [] }, corners = [];
      for (i = 0; i < N; i++) {
        var k = Math.abs(T.kappa[i]), peak = k > 0.0075;
        for (var j = -30; j <= 30 && peak; j++) if (Math.abs(T.kappa[(i + j + N) % N]) > k) peak = false;
        if (peak) corners.push(i);
      }
      corners.forEach(function (ci) {
        var sign = T.kappa[ci] > 0 ? 1 : -1, n = 10 + r.int(9);
        for (var m = 0; m < n; m++) {
          var len = r.range(10, 46), s0 = ci * T.ds - r.range(12, 70), lat0 = r.range(-3.6, 3.4);
          var lat1 = lat0 + sign * r.range(-0.2, 1.3), a = r.range(0.22, 0.62) * (r() < 0.3 ? 1.45 : 1), w = r.range(0.18, 0.28);
          streak(T, out, s0, len, lat0, lat1, a, w);
          streak(T, out, s0 + r.range(-0.6, 0.6), len * r.range(0.8, 1), lat0 - 1.55, lat1 - 1.55, a * r.range(0.6, 1), w);
        }
      });
      // 发车线
      var a0 = new THREE.Vector3(), b0 = new THREE.Vector3(), c0 = new THREE.Vector3(), d0 = new THREE.Vector3();
      T.pointAt(-0.25, 4.4, a0); T.pointAt(-0.25, -4.4, b0); T.pointAt(0.25, 4.4, c0); T.pointAt(0.25, -4.4, d0);
      var bi = out.pos.length / 3;
      [a0, b0, c0, d0].forEach(function (v) { out.pos.push(v.x, v.y + 0.02, v.z); out.col.push(0.42, 0.41, 0.38, 0.85); });
      out.idx.push(bi, bi + 1, bi + 2, bi + 1, bi + 3, bi + 2);

      var mg = new THREE.BufferGeometry();
      mg.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
      mg.setAttribute('color', new THREE.Float32BufferAttribute(out.col, 4));
      mg.setIndex(out.idx);
      var marks = new THREE.Mesh(mg, CR.Road.markMaterial());
      marks.renderOrder = 2; scene.add(marks);
    }
  };
})();
