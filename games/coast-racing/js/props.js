/* props.js —— 场景布景：松树、杂草、礁石、电线杆与下垂电线、小平房、码头与灯塔、
   发车拱门与旗帜、远处小岛、渔船、红绿浮标、海鸥。全部程序化生成。 */
(function () {
  'use strict';
  var CR = window.CR, ss = CR.ss;
  var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(), eul = new THREE.Euler();
  var boats = [], buoys = [], gulls = null, lamp = null;

  /** 给材质加随风摆动：越高摆得越多，按实例位置错开相位 */
  function addSway(mat, amp) {
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uTime = CR.time;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          '#ifdef USE_INSTANCING', 'vec2 swp = instanceMatrix[3].xz;', '#else', 'vec2 swp = vec2(0.0);', '#endif',
          'float swh = max(position.y, 0.0);',
          'float sw = sin(uTime * 1.1 + swp.x * 0.21 + swp.y * 0.17) + 0.5 * sin(uTime * 2.3 + swp.x * 0.4 + position.y);',
          'transformed.x += sw * swh * swh * ' + amp.toFixed(5) + ';',
          'transformed.z += sw * swh * swh * ' + (amp * 0.6).toFixed(5) + ';'
        ].join('\n'));
    };
    return mat;
  }

  function mesh(geo, mat, cast, recv) {
    var m = new THREE.Mesh(geo, mat); m.castShadow = !!cast; m.receiveShadow = recv !== false; return m;
  }

  /* ---------------- 松树 ---------------- */
  function pineGeo(r, H) {
    var G = CR.Geo, parts = [];
    var trunk = new THREE.CylinderGeometry(0.09, 0.24, H * 0.6, 6); trunk.translate(0, H * 0.3, 0);
    parts.push(G.tint(trunk, 0.30, 0.22, 0.16, 0.2, r));
    var layers = 7;
    for (var k = 0; k < layers; k++) {
      var kf = k / (layers - 1), rad = (0.35 + 2.3 * Math.pow(1 - kf, 0.85)) * r.range(0.82, 1.18), hgt = H * (0.24 - 0.08 * kf);
      var c = new THREE.ConeGeometry(rad, hgt, 9, 1, true), p = c.attributes.position.array, n = p.length / 3;
      var ph1 = r() * 6.28, ph2 = r() * 6.28, col = new Float32Array(n * 3), gb = r.range(0.8, 1.2);
      for (var i = 0; i < n; i++) {
        var x = p[i * 3], z = p[i * 3 + 2], ang = Math.atan2(z, x), rr = Math.hypot(x, z) / rad;
        var f = 1 + 0.26 * Math.sin(ang * 3 + ph1) + 0.2 * Math.sin(ang * 4 + ph2);   // 参差的枝叶轮廓
        p[i * 3] = x * f; p[i * 3 + 2] = z * f; p[i * 3 + 1] -= rr * (0.25 + 0.3 * Math.sin(ang * 2 + ph1));   // 枝条下垂
        var b = (0.5 + 0.75 * rr) * gb;
        col[i * 3] = 0.075 * b; col[i * 3 + 1] = 0.118 * b; col[i * 3 + 2] = 0.062 * b;
      }
      c.setAttribute('color', new THREE.BufferAttribute(col, 3));
      c.computeVertexNormals();
      c.translate(r.range(-0.25, 0.25), H * (0.36 + 0.62 * kf), r.range(-0.25, 0.25));
      parts.push(c);
    }
    return G.merge(parts);
  }

  function scatter(scene) {
    var Te = CR.Terrain, r = CR.rng(701), info = {}, H = [10, 12.5, 8];
    var mat = addSway(new THREE.MeshStandardMaterial({ vertexColors: true, map: CR.Tex.get('foliage'), roughness: 0.92, side: THREE.DoubleSide }), 0.0011);
    var lists = [[], [], []], tries = 0, count = 0;
    while (count < 850 && tries < 60000) {
      tries++;
      var zone = r(), x, z;
      if (zone < 0.5) { x = r.range(-640, -110); z = r.range(-440, 300); }       // 西侧坡地
      else if (zone < 0.75) { x = r.range(-420, 280); z = r.range(-470, -272); } // 北直道外侧
      else { x = r.range(-300, 290); z = r.range(-240, 220); }                   // 环内山坡
      var h = Te.heightAt(x, z, info);
      if (info.d < 13.5 || h < 3.2 || info.sea > 0.35) continue;
      if (CR.fbm(x * 0.012, z * 0.012, 3, 91) < (x > -100 && info.inside ? 0.56 : 0.44)) continue;
      var ok = true;
      for (var i = 0; i < Te.pads.length; i++) if (Math.hypot(x - Te.pads[i].x, z - Te.pads[i].z) < 15) ok = false;
      if (!ok) continue;
      lists[r.int(3)].push({ x: x, y: h - 0.3, z: z, s: r.range(0.7, 1.35), rot: r() * 6.28 });
      count++;
    }
    lists.forEach(function (list, vi) {
      var im = new THREE.InstancedMesh(pineGeo(CR.rng(710 + vi), H[vi]), mat, list.length);
      list.forEach(function (t, i) {
        q.setFromEuler(eul.set(0, t.rot, 0)); sc.set(t.s, t.s * (0.9 + 0.2 * ((i * 7) % 10) / 10), t.s);
        im.setMatrixAt(i, m4.compose(v3.set(t.x, t.y, t.z), q, sc));
      });
      im.castShadow = true; im.receiveShadow = true; scene.add(im);
    });

    /* 路边杂草丛 */
    var blades = [], rb = CR.rng(720);
    for (var b = 0; b < 8; b++) {
      var w = 0.022, hh = rb.range(0.16, 0.42), g = new THREE.BufferGeometry(), lean = rb.range(-0.18, 0.18);
      g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, lean, hh, 0], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute([0.12, 0.14, 0.065, 0.12, 0.14, 0.065, 0.27, 0.25, 0.12], 3));
      g.computeVertexNormals();
      CR.Geo.place(g, rb.range(-0.18, 0.18), 0, rb.range(-0.18, 0.18), 0, rb() * 6.28, 0);
      blades.push(g);
    }
    var tufts = [], T = CR.Track, rt = CR.rng(730);
    for (var k = 0; k < T.N; k++) for (var e = 0; e < 8; e++) {
      var side = rt.sign(), lat = side * (7.6 + 11 * Math.pow(rt(), 1.6)), s = (k + rt()) * T.ds;
      T.pointAt(s, lat, v3);
      var y = Te.heightAt(v3.x, v3.z);
      if (y < 1.6 || Math.abs(y - v3.y) > 2.2) continue;
      tufts.push({ x: v3.x, y: y - 0.03, z: v3.z, s: rt.range(0.7, 1.7), rot: rt() * 6.28 });
    }
    var gm = addSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 0.22);
    var gi = new THREE.InstancedMesh(CR.Geo.merge(blades), gm, tufts.length);
    tufts.forEach(function (t, i) {
      q.setFromEuler(eul.set(0, t.rot, 0)); sc.set(t.s, t.s, t.s);
      gi.setMatrixAt(i, m4.compose(v3.set(t.x, t.y, t.z), q, sc));
    });
    gi.receiveShadow = true; scene.add(gi);

    /* 岸边礁石 */
    var rg = new THREE.IcosahedronGeometry(1, 2), p = rg.attributes.position.array, nn = rg.attributes.normal.array;
    for (var i2 = 0; i2 < p.length; i2 += 3) {
      var f = 0.7 + 0.65 * CR.noise2(p[i2] * 1.3 + p[i2 + 1] * 1.9 + 5, p[i2 + 2] * 1.5 - p[i2 + 1] + 5, 77);
      p[i2] *= f; p[i2 + 1] *= f * 0.7; p[i2 + 2] *= f;
      var nl = Math.hypot(p[i2], p[i2 + 1] / 0.5, p[i2 + 2]);          // 平滑法线，避免低模棱角
      nn[i2] = p[i2] / nl; nn[i2 + 1] = p[i2 + 1] / 0.5 / nl; nn[i2 + 2] = p[i2 + 2] / nl;
    }
    var rocks = [], rr = CR.rng(740);
    for (k = 0; k < T.N; k += 2) {
      T.pointAt(k * T.ds, -rr.range(11, 30), v3);
      var hy = Te.heightAt(v3.x, v3.z, info);
      if (info.sea < 0.6 || hy > 3.5 || hy < -1.6 || rr() < 0.3) continue;
      rocks.push({ x: v3.x, y: hy + 0.1, z: v3.z, s: rr.range(0.45, 1.9) });
    }
    for (k = 0; k < 46; k++) {     // 码头两侧的护脚石
      var t = rr(), sd = rr.sign();
      rocks.push({ x: 297 + 0.7507 * t * 122 + 0.6606 * sd * rr.range(3.8, 6), y: rr.range(-0.6, 0.7), z: 197 + 0.6606 * t * 122 - 0.7507 * sd * rr.range(3.8, 6), s: rr.range(0.8, 1.9) });
    }
    var rm = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ map: CR.Tex.get('rock'), roughness: 0.95 }), rocks.length);
    rocks.forEach(function (t, i) {
      q.setFromEuler(eul.set(rr() * 6.28, rr() * 6.28, rr() * 6.28)); sc.set(t.s * rr.range(0.8, 1.4), t.s * rr.range(0.6, 1), t.s);
      rm.setMatrixAt(i, m4.compose(v3.set(t.x, t.y, t.z), q, sc));
    });
    rm.castShadow = rm.receiveShadow = true; scene.add(rm);
  }

  /* ---------------- 电线杆 + 下垂电线 ---------------- */
  function poles(scene) {
    var T = CR.Track, G = CR.Geo, r = CR.rng(750), geos = [], tops = [], wood = CR.Tex.get('wood');
    for (var i = T.iWest0 - 12; i <= T.iWest1 + 12; i += 19) {
      T.pointAt(i * T.ds, -10.2, v3);
      var y = CR.Terrain.heightAt(v3.x, v3.z) - 0.3, ry = T.headingAt(i * T.ds), lean = r.range(-0.035, 0.035);
      var pole = new THREE.CylinderGeometry(0.10, 0.15, 9.4, 7); pole.translate(0, 4.7, 0);
      var arm = new THREE.BoxGeometry(2.0, 0.12, 0.12); arm.translate(0, 8.5, 0);
      var arm2 = new THREE.BoxGeometry(1.2, 0.1, 0.1); arm2.translate(0, 7.7, 0);
      [pole, arm, arm2].forEach(function (g) { geos.push(G.place(g, v3.x, y, v3.z, 0, ry, lean)); });
      var cx = Math.cos(ry), sz = -Math.sin(ry);          // 横担方向（局部 +x）
      tops.push([-0.9, 0, 0.9].map(function (o) { return new THREE.Vector3(v3.x + cx * o, y + 8.62 + (o === 0 ? 0.75 : 0), v3.z + sz * o); }));
    }
    var pm = mesh(G.merge(geos), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.9 }), true);
    scene.add(pm);
    var pts = [];
    for (var k = 0; k < tops.length - 1; k++) for (var w = 0; w < 3; w++) {
      var a = tops[k][w], b = tops[k + 1][w], sag = 0.85 + 0.25 * w, prev = null;
      for (var s = 0; s <= 14; s++) {
        var t = s / 14, p = new THREE.Vector3().lerpVectors(a, b, t); p.y -= sag * 4 * t * (1 - t);
        if (prev) pts.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
        prev = p;
      }
    }
    var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x0c0b0b })));
  }

  /* ---------------- 沿海小平房（旧瓦屋顶） ---------------- */
  function houses(scene) {
    var G = CR.Geo, roofT = CR.Tex.get('roof');
    var plaster = new THREE.MeshStandardMaterial({ map: CR.Tex.get('plaster'), roughness: 0.92, side: THREE.DoubleSide });
    var roofM = new THREE.MeshStandardMaterial({ map: roofT.map, bumpMap: roofT.bump, bumpScale: 1.5, roughness: 0.86, side: THREE.DoubleSide });
    var woodM = new THREE.MeshStandardMaterial({ map: CR.Tex.get('wood'), roughness: 0.8 });
    var glass = new THREE.MeshStandardMaterial({ color: 0x0b0e12, roughness: 0.12, metalness: 0.6 });
    var lit = new THREE.MeshStandardMaterial({ color: 0x1a1208, emissive: new THREE.Color(1.0, 0.56, 0.22), emissiveIntensity: 1.5, roughness: 0.4 });
    var frame = new THREE.MeshStandardMaterial({ color: 0x8d8678, roughness: 0.8 });
    CR.Terrain.pads.forEach(function (p, hi) {
      var g = new THREE.Group(), w = p.w, d = p.d, wh = 2.8, rh = 1.55, ov = 0.55;
      g.position.set(p.x, p.y, p.z); g.rotation.y = p.rot;
      var base = mesh(G.box(w + 0.5, 0.5, d + 0.5, 3), new THREE.MeshStandardMaterial({ map: CR.Tex.get('concrete'), roughness: 0.9 }), true);
      base.position.y = -0.2; g.add(base);
      var walls = mesh(G.box(w, wh, d, 3.2), plaster, true); walls.position.y = wh / 2; g.add(walls);
      var hw = w / 2 + ov, hd = d / 2 + ov, ey = wh - rh * ov / (d / 2), ry = wh + rh, sl = Math.hypot(hd, ry - ey) / 2.4;
      var rg = new THREE.BufferGeometry();
      rg.setAttribute('position', new THREE.Float32BufferAttribute([
        -hw, ey, hd, hw, ey, hd, hw, ry, 0, -hw, ry, 0,
        hw, ey, -hd, -hw, ey, -hd, -hw, ry, 0, hw, ry, 0], 3));
      rg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, hw / 1.5, 0, hw / 1.5, sl, 0, sl, 0, 0, hw / 1.5, 0, hw / 1.5, sl, 0, sl], 2));
      rg.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); rg.computeVertexNormals();
      g.add(mesh(rg, roofM, true));
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute([
        w / 2, wh, d / 2, w / 2, wh, -d / 2, w / 2, ry - 0.08, 0, -w / 2, wh, -d / 2, -w / 2, wh, d / 2, -w / 2, ry - 0.08, 0], 3));
      gg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, d / 3.2, 0, d / 6.4, 0.5, 0, 0, d / 3.2, 0, d / 6.4, 0.5], 2));
      gg.computeVertexNormals(); g.add(mesh(gg, plaster, true));
      function win(x, y, z, ry2, mat, ww, hh) {
        var f = mesh(new THREE.BoxGeometry(ww + 0.16, hh + 0.16, 0.06), frame); f.position.set(x, y, z); f.rotation.y = ry2; g.add(f);
        var m = mesh(new THREE.BoxGeometry(ww, hh, 0.1), mat); m.position.set(x, y, z); m.rotation.y = ry2; g.add(m);
      }
      win(-w * 0.2, 1.05, d / 2 + 0.01, 0, woodM, 0.95, 2.05);
      win(w * 0.22, 1.55, d / 2 + 0.01, 0, hi === 1 ? lit : glass, 1.2, 1.0);
      win(-w * 0.05, 1.55, -d / 2 - 0.01, 0, glass, 1.2, 1.0);
      win(w / 2 + 0.01, 1.55, 0, Math.PI / 2, hi === 0 ? lit : glass, 1.1, 1.0);
      var ch = mesh(G.box(0.55, 1.5, 0.55, 2), plaster, true); ch.position.set(-w * 0.28, ry - 0.3, -d * 0.18); g.add(ch);
      scene.add(g);
    });
  }

  /* ---------------- 码头 + 灯塔 ---------------- */
  function lighthouse(scene) {
    var G = CR.Geo, dx = 0.7507, dz = 0.6606, len = 125, ang = Math.atan2(dx, dz);
    var conc = new THREE.MeshStandardMaterial({ map: CR.Tex.get('concrete'), roughness: 0.9 });
    var pier = new THREE.Group(); pier.position.set(297 + dx * len / 2, 0, 197 + dz * len / 2); pier.rotation.y = ang;
    var deck = mesh(G.box(6.5, 9, len, 4), conc, true); deck.position.y = -2.2; pier.add(deck);
    [-1, 1].forEach(function (s) { var c = mesh(G.box(0.45, 0.6, len, 4), conc, true); c.position.set(s * 3.0, 2.6, 0); pier.add(c); });
    scene.add(pier);
    var tip = new THREE.Group(); tip.position.set(297 + dx * (len + 1), 0, 197 + dz * (len + 1));
    var head = mesh(new THREE.CylinderGeometry(6.2, 6.6, 9, 20), conc, true); head.position.y = -2.0; tip.add(head);
    var base = mesh(new THREE.CylinderGeometry(3.3, 3.7, 1.6, 20), conc, true); base.position.y = 3.3; tip.add(base);
    var tower = mesh(new THREE.CylinderGeometry(1.55, 2.6, 19, 24), new THREE.MeshStandardMaterial({ map: CR.Tex.get('lighthouse'), roughness: 0.8 }), true);
    tower.position.y = 13.6; tip.add(tower);
    var dark = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.6, metalness: 0.4 });
    var gal = mesh(new THREE.CylinderGeometry(2.4, 2.2, 0.35, 20), dark, true); gal.position.y = 23.2; tip.add(gal);
    var railing = mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.9, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }), false);
    railing.position.y = 23.8; tip.add(railing);
    lamp = new THREE.MeshStandardMaterial({ color: 0x241808, emissive: new THREE.Color(1.0, 0.78, 0.45), emissiveIntensity: 2, roughness: 0.2 });
    var lan = mesh(new THREE.CylinderGeometry(1.25, 1.25, 2.3, 12), lamp, false); lan.position.y = 24.5; tip.add(lan);
    var cap = mesh(new THREE.ConeGeometry(1.75, 1.6, 12), dark, true); cap.position.y = 26.45; tip.add(cap);
    scene.add(tip);
  }

  /* ---------------- 发车拱门 + 旗帜 ---------------- */
  function arch(scene) {
    var T = CR.Track, G = CR.Geo, a = new THREE.Vector3(), b = new THREE.Vector3();
    T.pointAt(0, 8.3, a); T.pointAt(0, -8.3, b);
    var ya = CR.Terrain.heightAt(a.x, a.z), yb = CR.Terrain.heightAt(b.x, b.z), top = Math.max(a.y, b.y) + 6.6;
    var steel = new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.55, metalness: 0.6 });
    var g = new THREE.Group(), th = Math.atan2(-(a.z - b.z), a.x - b.x), mid = a.clone().add(b).multiplyScalar(0.5);
    g.position.set(mid.x, 0, mid.z); g.rotation.y = th;
    [[8.3, ya], [-8.3, yb]].forEach(function (p) {
      var h = top + 1.3 - p[1] + 0.5;
      [-0.35, 0.35].forEach(function (o) { var col = mesh(G.box(0.22, h, 0.22, 2), steel, true); col.position.set(p[0], p[1] - 0.5 + h / 2, o); g.add(col); });
      for (var y = p[1] + 1; y < top; y += 1.5) { var br = mesh(new THREE.BoxGeometry(0.1, 0.1, 0.8), steel, true); br.position.set(p[0], y, 0); g.add(br); }
    });
    var beam = mesh(G.box(17.2, 1.3, 0.75, 2), steel, true); beam.position.y = top + 0.65; g.add(beam);
    var bm = new THREE.MeshStandardMaterial({ map: CR.Tex.get('banner'), roughness: 0.85, side: THREE.DoubleSide });
    [-0.4, 0.4].forEach(function (o) { var pl = mesh(new THREE.PlaneGeometry(15.6, 1.05), bm, false); pl.position.set(0, top + 0.65, o); g.add(pl); });
    scene.add(g);

    // 旗帜：顶点着色器里做布料波动
    var fm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
    fm.onBeforeCompile = function (sh) {
      sh.uniforms.uTime = CR.time;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          'float fw = position.x / 1.9; float fph = modelMatrix[3].x * 0.7 + modelMatrix[3].z * 0.3;',
          'transformed.z += sin(position.x * 3.3 - uTime * 5.6 + fph) * 0.17 * fw + sin(position.x * 7.1 - uTime * 8.3 + fph) * 0.04 * fw;',
          'transformed.y += sin(position.x * 2.1 - uTime * 3.9 + fph) * 0.06 * fw - 0.16 * fw * fw;'
        ].join('\n'));
    };
    var colors = [[0.55, 0.12, 0.10], [0.80, 0.77, 0.70], [0.12, 0.18, 0.34], [0.76, 0.56, 0.15]];
    var poleM = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.4, metalness: 0.7 }), r = CR.rng(760), n = 0;
    [-12, -26, -40].forEach(function (s) {
      [8.9, -8.9].forEach(function (lat) {
        T.pointAt(T.length + s, lat, a);
        var y = CR.Terrain.heightAt(a.x, a.z) - 0.2;
        var pole = mesh(new THREE.CylinderGeometry(0.035, 0.05, 6.4, 6), poleM, true); pole.position.set(a.x, y + 3.2, a.z); scene.add(pole);
        var fg = new THREE.PlaneGeometry(1.9, 1.15, 14, 5); fg.translate(0.95, 0, 0);
        var c = colors[n++ % 4]; G.tint(fg, c[0], c[1], c[2], 0.06, r);
        var flag = mesh(fg, fm, true); flag.position.set(a.x, y + 5.7, a.z); flag.rotation.y = Math.atan2(-0.32, -0.95) + r.range(-0.15, 0.15);
        scene.add(flag);
      });
    });
  }

  /* ---------------- 远处小岛、渔船、浮标 ---------------- */
  function sea(scene) {
    var G = CR.Geo;
    var isl = new THREE.MeshStandardMaterial({ color: 0x1c1d19, roughness: 1 });
    [[2500, -520, 330, 120, 3], [3250, 980, 460, 165, 5], [2050, 1420, 210, 75, 9]].forEach(function (I) {
      var g = new THREE.PlaneGeometry(2 * I[2], 2 * I[2], 36, 36); g.rotateX(-Math.PI / 2);
      var p = g.attributes.position.array;
      for (var i = 0; i < p.length; i += 3) {
        var rr = Math.hypot(p[i], p[i + 2] * 1.5) / I[2];
        p[i + 1] = I[3] * Math.pow(Math.max(0, 1 - rr * rr), 1.3) * (0.45 + 1.0 * CR.fbm(p[i] * 0.006 + I[4], p[i + 2] * 0.006, 4, I[4])) - 4;
      }
      g.computeVertexNormals();
      var m = mesh(g, isl, false, false); m.position.set(I[0], 0, I[1]); m.rotation.y = I[4]; scene.add(m);
    });

    // 渔船：只求剪影
    var hull = new THREE.BoxGeometry(2.3, 1.0, 6.8, 2, 1, 8), p = hull.attributes.position.array;
    for (var i = 0; i < p.length; i += 3) {
      var t = p[i + 2] / 3.4;
      p[i] *= (1 - 0.9 * ss(0.15, 1, t)) * (1 - 0.2 * ss(-0.4, -1, t)) * (p[i + 1] < 0 ? 0.55 : 1);
      p[i + 1] += 0.4 * ss(0.2, 1, t);
    }
    hull.computeVertexNormals();
    var cabin = new THREE.BoxGeometry(1.35, 1.2, 1.7); cabin.translate(0, 1.05, -1.3);
    var mast = new THREE.CylinderGeometry(0.04, 0.06, 3.6, 5); mast.translate(0, 2.2, 0.7);
    var boom = new THREE.CylinderGeometry(0.03, 0.03, 2.6, 4); boom.rotateX(1.1); boom.translate(0, 2.3, 1.7);
    var bg = G.merge([hull, cabin, mast, boom]);
    var bm = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.75 });
    var r = CR.rng(770);
    [[560, -90], [700, 190], [470, 345], [980, -300], [210, 372], [1250, 420]].forEach(function (b) {
      var m = mesh(bg, bm, false, false); m.position.set(b[0], 0, b[1]); m.scale.setScalar(r.range(1.0, 1.5));
      m.userData = { yaw: r() * 6.28, ph: r() * 6.28 }; m.rotation.order = 'YXZ';
      scene.add(m); boats.push(m);
    });

    // 红绿浮标
    var body = new THREE.CylinderGeometry(0.42, 0.42, 0.55, 10), cone = new THREE.CylinderGeometry(0.07, 0.34, 1.5, 8); cone.translate(0, 1.0, 0);
    var bgeo = G.merge([body, cone]), lg = new THREE.SphereGeometry(0.13, 8, 6);
    [[245, 322, 1], [282, 350, 0], [430, 150, 1], [468, 176, 0], [445, -150, 1], [486, -128, 0], [130, 330, 1], [640, 40, 0]].forEach(function (b) {
      var red = b[2] === 1, g = new THREE.Group();
      g.add(mesh(bgeo, new THREE.MeshStandardMaterial({ color: red ? 0x8c1712 : 0x12602c, roughness: 0.6 }), false, false));
      var l = mesh(lg, new THREE.MeshStandardMaterial({ color: 0x000000, emissive: red ? new THREE.Color(1, 0.12, 0.06) : new THREE.Color(0.1, 1, 0.35), emissiveIntensity: 3.5 }), false, false);
      l.position.y = 1.85; g.add(l);
      g.position.set(b[0], 0, b[1]); g.userData = { ph: r() * 6.28 }; scene.add(g); buoys.push(g);
    });
  }

  /* ---------------- 海鸥群 ---------------- */
  function makeGulls(scene) {
    var r = CR.rng(780), mat = new THREE.MeshStandardMaterial({ color: 0xb8b6b0, roughness: 0.8, side: THREE.DoubleSide });
    var wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.16, 0, 0, -0.14, 0.62, 0, 0.04, 0.62, 0, 0.04, 0, 0, -0.14, 1.15, 0, -0.16], 3));
    wing.computeVertexNormals();
    var body = new THREE.OctahedronGeometry(0.13); body.scale(0.8, 0.7, 2.6);
    gulls = { group: new THREE.Group(), birds: [], t: 9, dur: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), rng: r };
    for (var i = 0; i < 11; i++) {
      var b = new THREE.Group(), L = new THREE.Mesh(wing, mat), R = new THREE.Mesh(wing, mat);
      R.scale.x = -1; b.add(new THREE.Mesh(body, mat)); b.add(L); b.add(R);
      b.userData = { L: L, R: R, off: new THREE.Vector3(r.range(-9, 9), r.range(-2.5, 2.5), r.range(-14, 14)), ph: r() * 6.28, sp: r.range(7, 10) };
      gulls.group.add(b); gulls.birds.push(b);
    }
    gulls.group.visible = false; scene.add(gulls.group);
  }

  function updateGulls(dt, t, focus) {
    var g = gulls; g.t -= dt;
    if (g.t <= 0) {
      if (g.group.visible) { g.group.visible = false; g.t = g.rng.range(9, 20); return; }     // 飞走后歇一阵
      var a = g.rng() * 6.28, cx = focus.x + g.rng.range(20, 70), cz = focus.z + g.rng.range(-30, 50), h = focus.y + g.rng.range(13, 26);
      g.from.set(cx - Math.cos(a) * 190, h, cz - Math.sin(a) * 190); g.to.set(cx + Math.cos(a) * 190, h + g.rng.range(-4, 6), cz + Math.sin(a) * 190);
      g.dur = g.rng.range(20, 27); g.t = g.dur; g.group.visible = true;
      g.group.rotation.y = Math.atan2(g.to.x - g.from.x, g.to.z - g.from.z);
    }
    if (!g.group.visible) return;
    var k = 1 - g.t / g.dur;
    g.group.position.lerpVectors(g.from, g.to, k);
    g.group.position.y += Math.sin(k * 9) * 1.5;
    for (var i = 0; i < g.birds.length; i++) {
      var b = g.birds[i], u = b.userData, fl = Math.sin(t * u.sp + u.ph);
      var glide = Math.sin(t * 0.6 + u.ph) > 0.55 ? 0.15 : 1;       // 偶尔滑翔
      b.position.set(u.off.x + Math.sin(t * 0.7 + u.ph) * 1.2, u.off.y + Math.sin(t * 1.1 + u.ph) * 0.5, u.off.z);
      u.L.rotation.z = fl * 0.6 * glide + 0.12; u.R.rotation.z = -(fl * 0.6 * glide + 0.12);
      b.rotation.z = Math.sin(t * 0.5 + u.ph) * 0.2;
    }
  }

  CR.Props = {
    create: function (scene) {
      scatter(scene); poles(scene); houses(scene); lighthouse(scene); arch(scene); sea(scene); makeGulls(scene);
    },
    update: function (dt, t, focus) {
      var O = CR.Ocean, i, m, h, e = 2.5;
      for (i = 0; i < boats.length; i++) {       // 渔船随浪起伏、轻微摇晃
        m = boats[i]; var x = m.position.x, z = m.position.z, u = m.userData;
        h = O.heightAt(x, z, t);
        m.position.y = h + 0.12;
        m.rotation.set((O.heightAt(x, z + e, t) - O.heightAt(x, z - e, t)) / (2 * e) * 0.9 + Math.sin(t * 0.9 + u.ph) * 0.035, u.yaw + Math.sin(t * 0.13 + u.ph) * 0.12,
          (O.heightAt(x + e, z, t) - O.heightAt(x - e, z, t)) / (2 * e) * 0.9 + Math.sin(t * 1.3 + u.ph) * 0.06);
      }
      for (i = 0; i < buoys.length; i++) {
        m = buoys[i];
        m.position.y = O.heightAt(m.position.x, m.position.z, t) + 0.05;
        m.rotation.x = Math.sin(t * 1.4 + m.userData.ph) * 0.11; m.rotation.z = Math.cos(t * 1.1 + m.userData.ph) * 0.11;
      }
      if (lamp) lamp.emissiveIntensity = 1.6 + 9 * Math.pow(Math.max(0, Math.sin(t * 0.9)), 24);
      updateGulls(dt, t, focus);
    }
  };
})();
