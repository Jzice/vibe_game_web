/* track.js —— 环形海岸公路中心线。坐标：+x 东，+z 南，+y 上。逆时针行驶：
   北(发车直道，向西) → 西(内陆缓坡) → 南(海湾 S 弯，向东迎着落日) → 东(沿海直冲) → 回到北。
   lat > 0 表示行驶方向左侧 = 环线内侧。 */
(function () {
  'use strict';
  var CR = window.CR, ss = CR.ss;

  CR.ROAD_HALF = 5.0;

  /** 平滑的基准地面高程：东、南贴海(约 4.6m)，西侧爬上缓坡(约 16m)，北侧略高 */
  CR.baseElev = function (x, z) {
    var w = ss(-120, -330, x), south = 1 - ss(60, 220, z), north = ss(-120, -260, z);
    return 4.6 + 11.5 * w * south + 3.0 * north * (1 - 0.5 * w);
  };

  var CTRL = [
    [110, -261], [0, -262], [-200, -260], [-290, -220], [-340, -120], [-330, 10], [-300, 130],
    [-220, 215], [-130, 250], [-50, 195], [30, 250], [110, 190], [190, 240],
    [280, 180], [320, 60], [330, -80], [300, -200], [200, -258]
  ];
  var CELL = 40;

  var T = CR.Track = {
    build: function () {
      var pts = CTRL.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); });
      var curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
      curve.arcLengthDivisions = 4000;
      var L = curve.getLength(), N = Math.round(L / 2), sp = curve.getSpacedPoints(N), i;
      T.N = N; T.length = L; T.ds = L / N;
      T.px = new Float32Array(N); T.py = new Float32Array(N); T.pz = new Float32Array(N);
      T.tx = new Float32Array(N); T.tz = new Float32Array(N); T.lx = new Float32Array(N); T.lz = new Float32Array(N);
      T.slope = new Float32Array(N); T.kappa = new Float32Array(N);
      for (i = 0; i < N; i++) { T.px[i] = sp[i].x; T.pz[i] = sp[i].z; T.py[i] = CR.baseElev(sp[i].x, sp[i].z); }
      for (i = 0; i < N; i++) {
        var a = (i + N - 1) % N, b = (i + 1) % N;
        var dx = T.px[b] - T.px[a], dz = T.pz[b] - T.pz[a], l = Math.hypot(dx, dz);
        T.tx[i] = dx / l; T.tz[i] = dz / l; T.lx[i] = T.tz[i]; T.lz[i] = -T.tx[i];
        T.slope[i] = (T.py[b] - T.py[a]) / l;
      }
      for (i = 0; i < N; i++) {           // 曲率（带符号，左弯为正）
        var p = (i + N - 6) % N, q = (i + 6) % N;
        T.kappa[i] = CR.angDiff(Math.atan2(T.tx[q], T.tz[q]), Math.atan2(T.tx[p], T.tz[p])) / (12 * T.ds);
      }
      // 空间哈希，加速最近点查询
      T.grid = {};
      for (i = 0; i < N; i++) {
        var key = Math.floor(T.px[i] / CELL) * 4096 + Math.floor(T.pz[i] / CELL);
        (T.grid[key] || (T.grid[key] = [])).push(i);
      }
      // 分段：内侧护栏只在北直道；外侧全程有护栏，S 弯段换成混凝土防波堤
      T.iStraight0 = T.indexNear(200, -258) - N;      // 负索引 = 跨起点
      T.iStraight1 = T.indexNear(-200, -260);
      T.iWall0 = T.indexNear(-235, 205);
      T.iWall1 = T.indexNear(292, 160);
      T.iWest0 = T.indexNear(-290, -220);
      T.iWest1 = T.indexNear(-300, 130);
      T.outerLimit = 5.8; T.innerRailLimit = 5.8; T.innerSoftLimit = 10.5;
    },

    indexNear: function (x, z) {
      var best = 0, bd = 1e18;
      for (var i = 0; i < T.N; i++) { var d = (T.px[i] - x) * (T.px[i] - x) + (T.pz[i] - z) * (T.pz[i] - z); if (d < bd) { bd = d; best = i; } }
      return best;
    },

    innerHasRail: function (i) { return i <= T.iStraight1 || i >= T.iStraight0 + T.N; },

    /** 最近点查询：结果写入 out {i,t,s,lat,d,y,tx,tz,slope} */
    nearest: function (x, z, out) {
      var N = T.N, best = -1, bd = 1e18, i, d, k;
      var cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
      for (var gx = -1; gx <= 1; gx++) for (var gz = -1; gz <= 1; gz++) {
        var list = T.grid[(cx + gx) * 4096 + cz + gz];
        if (!list) continue;
        for (k = 0; k < list.length; k++) {
          i = list[k]; d = (T.px[i] - x) * (T.px[i] - x) + (T.pz[i] - z) * (T.pz[i] - z);
          if (d < bd) { bd = d; best = i; }
        }
      }
      if (best < 0 || bd > CELL * CELL) {            // 离赛道较远：粗扫 + 局部细化
        var cb = 0; bd = 1e18;
        for (i = 0; i < N; i += 6) { d = (T.px[i] - x) * (T.px[i] - x) + (T.pz[i] - z) * (T.pz[i] - z); if (d < bd) { bd = d; cb = i; } }
        best = cb;
        for (k = -6; k <= 6; k++) { i = (cb + k + N) % N; d = (T.px[i] - x) * (T.px[i] - x) + (T.pz[i] - z) * (T.pz[i] - z); if (d < bd) { bd = d; best = i; } }
      }
      var t = ((x - T.px[best]) * T.tx[best] + (z - T.pz[best]) * T.tz[best]) / T.ds, i0 = best;
      if (t < 0) { i0 = (best + N - 1) % N; t += 1; }
      t = t < 0 ? 0 : (t > 1 ? 1 : t);
      var i1 = (i0 + 1) % N;
      var px = T.px[i0] + (T.px[i1] - T.px[i0]) * t, pz = T.pz[i0] + (T.pz[i1] - T.pz[i0]) * t;
      var lx = T.lx[i0] + (T.lx[i1] - T.lx[i0]) * t, lz = T.lz[i0] + (T.lz[i1] - T.lz[i0]) * t;
      out.i = i0; out.t = t; out.s = (i0 + t) * T.ds;
      out.lat = (x - px) * lx + (z - pz) * lz;
      out.d = Math.hypot(x - px, z - pz);
      out.y = T.py[i0] + (T.py[i1] - T.py[i0]) * t;
      out.tx = T.tx[i0] + (T.tx[i1] - T.tx[i0]) * t; out.tz = T.tz[i0] + (T.tz[i1] - T.tz[i0]) * t;
      out.lx = lx; out.lz = lz;
      out.slope = T.slope[i0] + (T.slope[i1] - T.slope[i0]) * t;
      return out;
    },

    /** 路程 s、横向偏移 lat 处的世界坐标 */
    pointAt: function (s, lat, out) {
      var N = T.N, f = ((s / T.ds) % N + N) % N, i0 = Math.floor(f) % N, t = f - Math.floor(f), i1 = (i0 + 1) % N;
      var lx = T.lx[i0] + (T.lx[i1] - T.lx[i0]) * t, lz = T.lz[i0] + (T.lz[i1] - T.lz[i0]) * t;
      out.x = T.px[i0] + (T.px[i1] - T.px[i0]) * t + lx * lat;
      out.y = T.py[i0] + (T.py[i1] - T.py[i0]) * t;
      out.z = T.pz[i0] + (T.pz[i1] - T.pz[i0]) * t + lz * lat;
      return out;
    },
    headingAt: function (s) {
      var i = ((Math.round(s / T.ds) % T.N) + T.N) % T.N;
      return Math.atan2(T.tx[i], T.tz[i]);
    }
  };
})();
