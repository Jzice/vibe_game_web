/* rng.js —— 带种子的随机数与噪声。所有随机都从 CR.SEED 派生，保证每次运行完全一致。 */
(function () {
  'use strict';
  var CR = window.CR = window.CR || {};

  CR.SEED = 20261109;
  CR.time = { value: 0 };          // 全局共享的时间 uniform

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /** 每个模块用不同的 salt 取一条独立的随机序列 */
  CR.rng = function (salt) {
    var r = mulberry32((CR.SEED ^ Math.imul(salt | 0, 0x9E3779B1)) | 0);
    var f = function () { return r(); };
    f.range = function (a, b) { return a + (b - a) * r(); };
    f.int = function (n) { return Math.floor(r() * n); };
    f.sign = function () { return r() < 0.5 ? -1 : 1; };
    return f;
  };

  function hash2(ix, iy, seed) {
    var h = Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul((seed | 0) + CR.SEED, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  CR.hash2 = hash2;

  function fade(t) { return t * t * (3 - 2 * t); }
  function mod(i, p) { return ((i % p) + p) % p; }

  /** 值噪声 0..1 */
  CR.noise2 = function (x, y, seed) {
    var ix = Math.floor(x), iy = Math.floor(y);
    var fx = fade(x - ix), fy = fade(y - iy);
    var a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
    var c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };

  CR.fbm = function (x, y, oct, seed) {
    var s = 0, a = 0.5, n = 0;
    for (var o = 0; o < oct; o++) {
      s += a * CR.noise2(x, y, seed + o * 17);
      n += a; x *= 2.03; y *= 2.03; a *= 0.5;
    }
    return s / n;
  };

  /** 可平铺的值噪声：x 方向周期 px，y 方向周期 py */
  CR.tnoise = function (x, y, px, py, seed) {
    var ix = Math.floor(x), iy = Math.floor(y);
    var fx = fade(x - ix), fy = fade(y - iy);
    var x0 = mod(ix, px), x1 = mod(ix + 1, px), y0 = mod(iy, py), y1 = mod(iy + 1, py);
    var a = hash2(x0, y0, seed), b = hash2(x1, y0, seed);
    var c = hash2(x0, y1, seed), d = hash2(x1, y1, seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };

  /** 可平铺 fbm：u,v ∈ [0,1) */
  CR.tfbm = function (u, v, pu, pv, oct, seed) {
    var s = 0, a = 0.5, n = 0;
    for (var o = 0; o < oct; o++) {
      s += a * CR.tnoise(u * pu, v * pv, pu, pv, seed + o * 31);
      n += a; pu *= 2; pv *= 2; a *= 0.5;
    }
    return s / n;
  };

  CR.clamp = function (x, a, b) { return x < a ? a : (x > b ? b : x); };
  CR.lerp = function (a, b, t) { return a + (b - a) * t; };
  /** 支持 e0 > e1 的反向 smoothstep */
  CR.ss = function (e0, e1, x) {
    var t = (x - e0) / (e1 - e0);
    t = t < 0 ? 0 : (t > 1 ? 1 : t);
    return t * t * (3 - 2 * t);
  };
  CR.angDiff = function (a, b) {           // 从 b 到 a 的最短角差
    var d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
})();
