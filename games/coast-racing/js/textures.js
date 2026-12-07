/* textures.js —— 全部贴图由代码生成（噪声 + canvas），不引用任何外部图片。 */
(function () {
  'use strict';
  var CR = window.CR, ss = CR.ss, tfbm = CR.tfbm, hash2 = CR.hash2;
  var T = CR.Tex = {}, cache = {};

  function pix(w, h, fn) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data, o = [0, 0, 0, 1];
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      o[3] = 1; fn(x / w, y / h, x, y, o);
      var i = (y * w + x) * 4;
      d[i] = o[0] * 255; d[i + 1] = o[1] * 255; d[i + 2] = o[2] * 255; d[i + 3] = o[3] * 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }
  function tex(c, srgb, rx, ry) {
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = CR.maxAniso || 8;
    if (rx) t.repeat.set(rx, ry || rx);
    return t;
  }
  function mix3(o, a, b, k) { o[0] = a[0] + (b[0] - a[0]) * k; o[1] = a[1] + (b[1] - a[1]) * k; o[2] = a[2] + (b[2] - a[2]) * k; }
  function mul(o, k) { o[0] *= k; o[1] *= k; o[2] *= k; }

  var make = {};

  /* ---------- 沥青路面：颗粒、轮迹磨损、裂缝 + 黄虚线 / 白实线 ---------- */
  make.road = function () {
    var W = 512, H = 512;
    var rb = document.createElement('canvas'); rb.width = W; rb.height = H;
    var rctx = rb.getContext('2d'), rimg = rctx.createImageData(W, H), rd = rimg.data;
    var white = [0.80, 0.79, 0.74], yellow = [0.82, 0.62, 0.14], base3 = [0, 0, 0];
    function g(u, c) { var t = (u - c) / 0.035; return Math.exp(-t * t); }
    var col = pix(W, H, function (u, v, x, y, o) {
      var grain = hash2(x, y, 11), blot = tfbm(u, v, 4, 4, 4, 21), fine = tfbm(u, v, 64, 64, 2, 5);
      var wear = (g(u, 0.20) + g(u, 0.37) + g(u, 0.63) + g(u, 0.80)) * (0.5 + tfbm(u, v, 8, 8, 2, 9));
      var b = 0.265 + (grain - 0.5) * 0.075 + (blot - 0.5) * 0.08 + (fine - 0.5) * 0.06 - 0.032 * wear;
      if (grain > 0.94) b += 0.07;                      // 露出的浅色骨料
      if (grain < 0.03) b -= 0.05;                      // 孔隙
      base3[0] = b * 1.02; base3[1] = b; base3[2] = b * 0.98;
      var paintWear = tfbm(u, v, 32, 32, 3, 77), paint = 0;
      var edge = Math.min(Math.abs(u - 0.045), Math.abs(u - 0.955)) < 0.0078;
      var center = Math.abs(u - 0.5) < 0.0078 && v > 0.08 && v < 0.42;
      o[0] = base3[0]; o[1] = base3[1]; o[2] = base3[2];
      if (edge || center) {
        paint = 0.12 + 0.82 * ss(0.22, 0.46, paintWear + (grain - 0.5) * 0.25);
        mix3(o, base3, edge ? white : yellow, paint);
      }
      var i = (y * W + x) * 4;
      rd[i] = (0.25 + grain * 0.5 + fine * 0.25 + paint * 0.1) * 255;                 // R: 凹凸
      rd[i + 1] = (0.92 - 0.10 * wear - 0.28 * paint + (grain - 0.5) * 0.12) * 255;   // G: 粗糙度
      rd[i + 2] = 0; rd[i + 3] = 255;
    });
    rctx.putImageData(rimg, 0, 0);
    // 裂缝与修补缝
    var ctx = col.getContext('2d'), r = CR.rng(301);
    for (var k = 0; k < 7; k++) {
      var x = r.range(40, 470), y = r.range(30, 200), len = 10 + r.int(22);
      ctx.strokeStyle = 'rgba(8,8,8,' + r.range(0.3, 0.6).toFixed(2) + ')';
      ctx.lineWidth = r.range(0.8, 1.6); ctx.beginPath(); ctx.moveTo(x, y);
      for (var s = 0; s < len; s++) { x += r.range(-5, 5); y += r.range(3, 11); if (y > 500) break; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    return { map: tex(col, true), rb: tex(rb, false) };
  };

  /* ---------- 路肩：碎石带 → 杂草，外缘用 alpha 渐隐融入地形 ---------- */
  make.shoulder = function () {
    var gravel = [0.44, 0.40, 0.35], weed = [0.33, 0.34, 0.15], dirt = [0.34, 0.28, 0.21];
    return tex(pix(256, 512, function (u, v, x, y, o) {
      var grain = hash2(x, y, 41), st = hash2(x >> 1, y >> 1, 43) * 0.6 + hash2(x >> 2, y >> 2, 44) * 0.4, n = tfbm(u, v, 3, 12, 4, 47), w = tfbm(u, v, 6, 24, 3, 53);
      mix3(o, dirt, gravel, ss(0.25, 0.6, n + (st - 0.5) * 0.5));
      mul(o, 0.72 + st * 0.5 + (grain - 0.5) * 0.25);
      var wk = ss(0.50, 0.66, w + u * 0.35 - 0.12) * (0.6 + 0.4 * grain);
      mix3(o, o, [weed[0] * (0.7 + grain * 0.6), weed[1] * (0.7 + grain * 0.6), weed[2]], wk);
      var a = ss(0.0, 0.09, u + (grain - 0.5) * 0.07);                        // 碎石撒上路缘
      a *= 1 - ss(0.40, 0.74, u + (n - 0.5) * 0.45 + (grain - 0.5) * 0.12);   // 外缘破碎渐隐
      o[3] = a;
    }), true);
  };

  /* ---------- 地表三件套：草地 / 沙地 / 岩石 ---------- */
  make.grass = function () {
    var dry = [0.52, 0.45, 0.23], green = [0.27, 0.33, 0.14];
    return tex(pix(256, 256, function (u, v, x, y, o) {
      var n = tfbm(u, v, 14, 14, 3, 61), bl = tfbm(u, v, 48, 12, 2, 63), grain = hash2(x, y, 65);
      mix3(o, dry, green, 0.25 + 0.5 * ss(0.3, 0.7, n));
      mul(o, (0.72 + 0.56 * bl) * (0.86 + 0.28 * grain));
    }), true);
  };
  make.sand = function () {
    return tex(pix(256, 256, function (u, v, x, y, o) {
      var n = tfbm(u, v, 14, 14, 3, 71), rip = tfbm(u, v, 4, 28, 2, 73), grain = hash2(x, y, 75);
      var k = 0.80 + 0.22 * n + 0.10 * (rip - 0.5) + 0.14 * (grain - 0.5);
      if (grain > 0.975) k *= 0.6;
      o[0] = 0.66 * k; o[1] = 0.58 * k; o[2] = 0.45 * k;
    }), true);
  };
  make.rock = function () {
    return tex(pix(256, 256, function (u, v, x, y, o) {
      var n = tfbm(u, v, 6, 6, 5, 81), rg = Math.abs(tfbm(u, v, 4, 4, 4, 83) * 2 - 1), st = tfbm(u, v, 2, 22, 3, 85);
      var grain = hash2(x, y, 87), li = ss(0.6, 0.75, tfbm(u, v, 5, 5, 3, 89));
      var k = (0.55 + 0.7 * n) * (0.5 + 0.5 * ss(0.0, 0.09, rg)) * (0.85 + 0.3 * st) * (0.9 + 0.2 * grain);
      o[0] = (0.42 + 0.10 * li) * k; o[1] = (0.385 + 0.07 * li) * k; o[2] = (0.35 - 0.05 * li) * k;
    }), true);
  };

  /* ---------- 混凝土（防波堤 / 码头） ---------- */
  make.concrete = function () {
    return tex(pix(256, 256, function (u, v, x, y, o) {
      var n = tfbm(u, v, 4, 4, 4, 91), streak = tfbm(u, v, 26, 2, 3, 93), grain = hash2(x, y, 95);
      var k = 0.80 + 0.26 * n - 0.20 * ss(0.5, 0.8, streak) + (grain - 0.5) * 0.08;
      if (grain < 0.035) k *= 0.72;
      if ((x % 128) < 2 || (y % 128) < 1) k *= 0.82;       // 模板缝
      o[0] = 0.60 * k; o[1] = 0.585 * k; o[2] = 0.555 * k;
    }), true);
  };

  /* ---------- 护栏：镀锌钢 + 锈迹 ---------- */
  make.rust = function () {
    var zinc = [0.55, 0.57, 0.58], rust = [0.44, 0.21, 0.09];
    return tex(pix(256, 256, function (u, v, x, y, o) {
      var n = tfbm(u, v, 8, 8, 3, 101), m = tfbm(u, v, 3, 3, 4, 103) + 0.3 * tfbm(u, v, 24, 2, 2, 105), grain = hash2(x, y, 107);
      var k = ss(0.70, 0.90, m + (grain - 0.5) * 0.12);
      mix3(o, zinc, [rust[0] * (0.6 + 0.8 * n), rust[1] * (0.6 + 0.8 * n), rust[2]], k);
      mul(o, 0.82 + 0.3 * n + (grain - 0.5) * 0.1);
    }), true);
  };

  /* ---------- 旧屋瓦：逐片色差、青苔、污渍 + 凹凸 ---------- */
  make.roof = function () {
    var W = 256, bump = document.createElement('canvas'); bump.width = bump.height = W;
    var bctx = bump.getContext('2d'), bimg = bctx.createImageData(W, W), bd = bimg.data;
    var terra = [0.56, 0.30, 0.20], grey = [0.40, 0.35, 0.31], moss = [0.31, 0.32, 0.20];
    var col = pix(W, W, function (u, v, x, y, o) {
      var row = Math.floor(v * 8), fv = v * 8 - row, cu = u * 10 + (row % 2) * 0.5, ci = Math.floor(cu), fu = cu - ci;
      var pt = hash2(((ci % 10) + 10) % 10, row, 111), pt2 = hash2(((ci % 10) + 10) % 10, row, 113);
      var round = Math.sin(fu * Math.PI), grain = hash2(x, y, 115);
      mix3(o, terra, grey, ss(0.6, 0.9, pt2));
      mul(o, (0.72 + 0.5 * pt) * (0.5 + 0.5 * round) * (0.55 + 0.45 * ss(0.0, 0.35, fv)) * (0.9 + 0.2 * grain));
      var ms = ss(0.56, 0.74, tfbm(u, v, 4, 4, 4, 117));
      mix3(o, o, [moss[0] * (0.7 + grain * 0.5), moss[1] * (0.7 + grain * 0.5), moss[2]], ms * 0.8);
      mul(o, 0.8 + 0.3 * tfbm(u, v, 3, 3, 3, 119));
      var i = (y * W + x) * 4, hgt = round * 0.65 + fv * 0.35;
      bd[i] = bd[i + 1] = bd[i + 2] = hgt * 255; bd[i + 3] = 255;
    });
    bctx.putImageData(bimg, 0, 0);
    return { map: tex(col, true), bump: tex(bump, false) };
  };

  /* ---------- 灰泥墙 / 木头 / 针叶明暗 ---------- */
  make.plaster = function () {
    return tex(pix(256, 256, function (u, v, x, y, o) {
      var n = tfbm(u, v, 4, 4, 4, 121), streak = tfbm(u, v, 22, 2, 3, 123), grain = hash2(x, y, 125);
      var k = 0.86 + 0.16 * n - 0.14 * ss(0.5, 0.85, streak) - 0.22 * ss(0.72, 1.0, v + (n - 0.5) * 0.2) + (grain - 0.5) * 0.06;
      o[0] = 0.80 * k; o[1] = 0.76 * k; o[2] = 0.68 * k;
    }), true);
  };
  make.wood = function () {
    return tex(pix(128, 128, function (u, v, x, y, o) {
      var k = 0.6 + 0.7 * tfbm(u, v, 3, 36, 3, 131) + (hash2(x, y, 133) - 0.5) * 0.15;
      o[0] = 0.25 * k; o[1] = 0.19 * k; o[2] = 0.14 * k;
    }), true);
  };
  make.foliage = function () {
    return tex(pix(128, 128, function (u, v, x, y, o) {
      var k = 0.5 + 0.35 * hash2(x, y, 141) + 0.3 * tfbm(u, v, 14, 14, 2, 143);
      o[0] = o[1] = o[2] = k;
    }), true);
  };

  /* ---------- 灯塔塔身：白底红带，风化 ---------- */
  make.lighthouse = function () {
    return tex(pix(128, 256, function (u, v, x, y, o) {
      var n = tfbm(u, v, 4, 8, 4, 151), streak = tfbm(u, v, 20, 2, 3, 153), band = (v > 0.22 && v < 0.40) || (v > 0.62 && v < 0.80);
      var k = 0.85 + 0.2 * n - 0.18 * ss(0.5, 0.85, streak);
      if (band) { o[0] = 0.62 * k; o[1] = 0.17 * k; o[2] = 0.13 * k; } else { o[0] = 0.84 * k; o[1] = 0.82 * k; o[2] = 0.77 * k; }
    }), true);
  };

  /* ---------- 海面波纹法线贴图（可平铺） ---------- */
  make.waterNormal = function () {
    var W = 256, hgt = new Float32Array(W * W), x, y;
    for (y = 0; y < W; y++) for (x = 0; x < W; x++) hgt[y * W + x] = tfbm(x / W, y / W, 6, 6, 5, 161);
    var t = tex(pix(W, W, function (u, v, px, py, o) {
      var xl = hgt[py * W + ((px + W - 1) % W)], xr = hgt[py * W + ((px + 1) % W)];
      var yu = hgt[((py + W - 1) % W) * W + px], yd = hgt[((py + 1) % W) * W + px];
      var dx = (xl - xr) * 9, dy = (yu - yd) * 9, l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      o[0] = dx * l * 0.5 + 0.5; o[1] = dy * l * 0.5 + 0.5; o[2] = hgt[py * W + px];
    }), false);
    return t;
  };

  /* ---------- 轮毂 / 尘土粒子 / 拱门横幅 ---------- */
  make.rim = function () {
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = '#0c0c0d'; x.fillRect(0, 0, 256, 256);
    x.translate(128, 128);
    x.fillStyle = '#141416'; x.beginPath(); x.arc(0, 0, 124, 0, 7); x.fill();
    x.strokeStyle = '#8f9399'; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 84, 0, 7); x.stroke();
    x.fillStyle = '#2a2b2e'; x.beginPath(); x.arc(0, 0, 78, 0, 7); x.fill();
    for (var i = 0; i < 5; i++) {
      x.save(); x.rotate(i * Math.PI * 2 / 5);
      x.fillStyle = '#9a9ea4'; x.beginPath(); x.moveTo(-7, 0); x.lineTo(-15, -80); x.lineTo(15, -80); x.lineTo(7, 0); x.fill();
      x.fillStyle = '#6d7076'; x.fillRect(-2, -78, 4, 70);
      x.restore();
    }
    x.fillStyle = '#a8acb2'; x.beginPath(); x.arc(0, 0, 17, 0, 7); x.fill();
    x.fillStyle = '#55585c'; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill();
    var t = tex(c, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  };
  make.dust = function () {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    var t = new THREE.CanvasTexture(c); return t;
  };
  make.banner = function () {
    var c = pix(512, 64, function (u, v, x, y, o) {
      var k = 0.85 + 0.25 * tfbm(u, v, 16, 2, 3, 171) + (hash2(x, y, 173) - 0.5) * 0.08;
      o[0] = 0.10 * k; o[1] = 0.14 * k; o[2] = 0.22 * k;
      var chk = (v < 0.2 || v > 0.8) && ((Math.floor(u * 64) + Math.floor(v * 10)) % 2 === 0);
      if (chk) { o[0] = 0.78 * k; o[1] = 0.76 * k; o[2] = 0.70 * k; }
      if (v > 0.36 && v < 0.64 && Math.abs(u - 0.5) < 0.16) { o[0] = 0.70 * k; o[1] = 0.33 * k; o[2] = 0.12 * k; }
    });
    var t = tex(c, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  };

  T.get = function (name) {
    if (!cache[name]) cache[name] = make[name]();
    return cache[name];
  };
})();
