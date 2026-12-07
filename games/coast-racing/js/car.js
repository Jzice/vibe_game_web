/* car.js —— 程序化低趴双门跑车（放样曲面车身 + 金属漆 + 深色半透明车窗）与驾驶物理。
   车头朝局部 +z，局部 +x 是驾驶员左手边；航向 psi 增大 = 左转。 */
(function () {
  'use strict';
  var CR = window.CR, clamp = CR.clamp;
  var WHEEL_R = 0.335, WB = 2.65, AX_F = 1.35, AX_R = -1.30;

  function cr4(a, b, c, d, t) { return 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t); }
  function sp(c, e) { return (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), e); }

  /** 沿车长放样一圈圈超椭圆截面。st: [{z,w,y0,y1}]；th0..th1 为截面角范围 */
  function loft(st, u0, u1, nz, th0, th1, nt, e, grow, caps) {
    var pos = [], idx = [], n = st.length, k, j;
    function f(u, key) {
      var i = Math.min(n - 2, Math.floor(u)), t = u - i;
      return cr4(st[Math.max(0, i - 1)][key], st[i][key], st[i + 1][key], st[Math.min(n - 1, i + 2)][key], t);
    }
    for (k = 0; k <= nz; k++) {
      var u = (u0 + (u1 - u0) * k / nz) * (n - 1), z = f(u, 'z'), w = f(u, 'w') * grow, y0 = f(u, 'y0'), y1 = f(u, 'y1');
      var mid = (y0 + y1) / 2, hh = (y1 - y0) / 2 * grow;
      for (j = 0; j <= nt; j++) {
        var th = th0 + (th1 - th0) * j / nt;
        pos.push(w * sp(Math.cos(th), e), mid + hh * sp(Math.sin(th), e), z);
        if (k < nz && j < nt) { var a = k * (nt + 1) + j, b = a + 1, c = a + nt + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
      }
    }
    if (caps) {
      [0, nz].forEach(function (kk) {
        var base = kk * (nt + 1), ci = pos.length / 3, cy = 0;
        for (j = 0; j <= nt; j++) cy += pos[(base + j) * 3 + 1];
        pos.push(0, cy / (nt + 1), pos[base * 3 + 2]);
        for (j = 0; j < nt; j++) { if (kk === 0) idx.push(ci, base + j + 1, base + j); else idx.push(ci, base + j, base + j + 1); }
      });
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  var BODY = [
    { z: -2.22, w: 0.55, y0: 0.40, y1: 0.66 }, { z: -2.12, w: 0.82, y0: 0.29, y1: 0.80 }, { z: -1.80, w: 0.91, y0: 0.21, y1: 0.87 },
    { z: -1.30, w: 0.935, y0: 0.17, y1: 0.885 }, { z: -0.50, w: 0.925, y0: 0.16, y1: 0.85 }, { z: 0.30, w: 0.92, y0: 0.16, y1: 0.81 },
    { z: 1.00, w: 0.92, y0: 0.17, y1: 0.765 }, { z: 1.35, w: 0.915, y0: 0.18, y1: 0.725 }, { z: 1.80, w: 0.87, y0: 0.20, y1: 0.65 },
    { z: 2.10, w: 0.75, y0: 0.26, y1: 0.555 }, { z: 2.22, w: 0.50, y0: 0.33, y1: 0.47 }
  ];
  // 座舱：y0 取负的镜像值，只用上半圈，形成向内收的玻璃罩
  var CABIN = [
    { z: -1.72, w: 0.56, y0: 0.52, y1: 0.86 }, { z: -1.15, w: 0.70, y0: 0.42, y1: 1.03 }, { z: -0.60, w: 0.745, y0: 0.36, y1: 1.135 },
    { z: -0.15, w: 0.745, y0: 0.35, y1: 1.15 }, { z: 0.30, w: 0.715, y0: 0.40, y1: 1.085 }, { z: 0.72, w: 0.66, y0: 0.56, y1: 0.90 },
    { z: 1.02, w: 0.58, y0: 0.66, y1: 0.775 }
  ];

  var st = {
    x: 0, y: 0, z: 0, psi: 0, vx: 0, vz: 0, yawRate: 0, steer: 0, vf: 0, vl: 0, speed: 0,
    grip: 9, drifting: false, slip: 0, lat: 0, s: 0, acc: 0, latAcc: 0, offroad: false, handbrake: false, brake: false, throttle: 0
  };
  var nr = {}, parts = {};

  var Car = CR.Car = {
    state: st, WHEEL_R: WHEEL_R,

    create: function (scene) {
      var root = new THREE.Group(), body = new THREE.Group(); root.name = 'playerCar'; root.rotation.order = 'YXZ'; root.add(body);
      // 金属车漆：金属底 + 清漆层，反射来自天空环境贴图
      var paint = new THREE.MeshPhysicalMaterial({ color: 0x6e1216, metalness: 0.62, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 1.25 });
      var glass = new THREE.MeshPhysicalMaterial({ color: 0x06090c, metalness: 0.55, roughness: 0.06, transparent: true, opacity: 0.84, envMapIntensity: 1.5 });
      var black = new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 0.75 });
      var trim = new THREE.MeshStandardMaterial({ color: 0x121315, roughness: 0.4, metalness: 0.5 });
      var chrome = new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 1, roughness: 0.2, envMapIntensity: 1.4 });
      var plate = new THREE.MeshStandardMaterial({ color: 0xe6e3d8, roughness: 0.55 });
      var drl = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: new THREE.Color(0.8, 0.9, 1.0), emissiveIntensity: 1.8, roughness: 0.3 });
      function add(geo, mat, x, y, z, parent) { var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; (parent || body).add(m); return m; }

      add(loft(BODY, 0, 1, 44, -Math.PI / 2, Math.PI * 1.5, 28, 0.56, 1, true), paint);
      add(new THREE.BoxGeometry(1.25, 0.34, 1.7), black, 0, 0.84, -0.35);                                   // 内饰暗块
      var cab = add(loft(CABIN, 0, 1, 26, 0, Math.PI, 18, 0.72, 1, true), glass); cab.renderOrder = 3;
      add(loft(CABIN, 0.2, 0.62, 12, Math.PI * 0.27, Math.PI * 0.73, 10, 0.72, 1.012, false), paint);       // 车顶漆面
      add(new THREE.BoxGeometry(1.52, 0.035, 0.24), paint, 0, 0.905, -2.0);                                 // 小尾翼
      add(new THREE.BoxGeometry(1.15, 0.13, 0.08), trim, 0, 0.36, 2.17);                                    // 进气格栅
      add(new THREE.BoxGeometry(1.5, 0.1, 0.1), trim, 0, 0.33, -2.14);                                      // 后扩散器
      add(new THREE.BoxGeometry(1.7, 0.08, 3.9), black, 0, 0.2, 0);
      [-1, 1].forEach(function (s) {
        add(new THREE.BoxGeometry(0.2, 0.09, 0.12), paint, s * 0.93, 0.92, 0.62);                           // 后视镜
        add(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 14).rotateX(Math.PI / 2), chrome, s * 0.42, 0.3, -2.2);     // 镀铬排气尾管
      });
      var hl = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: new THREE.Color(1.0, 0.9, 0.72), emissiveIntensity: 1.1, roughness: 0.2 });
      parts.tail = new THREE.MeshStandardMaterial({ color: 0x1a0202, emissive: new THREE.Color(1.0, 0.05, 0.03), emissiveIntensity: 0.9, roughness: 0.3 });
      [-1, 1].forEach(function (s) {
        add(new THREE.BoxGeometry(0.26, 0.045, 0.08), hl, s * 0.55, 0.455, 2.175).rotation.y = -s * 0.35;
        add(new THREE.BoxGeometry(0.46, 0.06, 0.08), parts.tail, s * 0.52, 0.74, -2.165).rotation.y = s * 0.22;
      });

      /* 细节件：前唇、侧裙、侧进气口、引擎盖散热口、日行灯、贯穿尾灯、扩散器导流片、车牌、鲨鱼鳍 */
      add(new THREE.BoxGeometry(1.54, 0.05, 0.34), trim, 0, 0.245, 2.06);                                   // 前唇
      add(new THREE.BoxGeometry(1.0, 0.016, 0.05), parts.tail, 0, 0.74, -2.168);                            // 贯穿式尾灯条
      add(new THREE.BoxGeometry(0.46, 0.12, 0.02), plate, 0, 0.53, -2.222);                                 // 后车牌
      add(new THREE.BoxGeometry(0.03, 0.06, 0.2), black, 0, 1.14, -0.75);                                  // 鲨鱼鳍天线
      [-1, 1].forEach(function (s) {
        add(new THREE.BoxGeometry(0.08, 0.08, 2.3), trim, s * 0.87, 0.2, 0.02);                              // 侧裙
        add(new THREE.BoxGeometry(0.03, 0.15, 0.42), black, s * 0.925, 0.52, -0.82);                        // 侧进气口
        add(new THREE.BoxGeometry(0.16, 0.03, 0.06), trim, s * 0.83, 0.885, 0.62);                          // 后视镜支架
        add(new THREE.BoxGeometry(0.22, 0.012, 0.03), drl, s * 0.56, 0.415, 2.19).rotation.y = -s * 0.35;   // 日行灯
        add(new THREE.BoxGeometry(0.22, 0.012, 0.34), black, s * 0.36, 0.732, 1.3).rotation.x = 0.13;       // 引擎盖散热口
        add(new THREE.BoxGeometry(0.025, 0.12, 0.3), trim, s * 0.2, 0.25, -2.08);                           // 扩散器导流片
        add(new THREE.BoxGeometry(0.025, 0.12, 0.3), trim, s * 0.55, 0.25, -2.08);
      });

      // 车轮：轮拱暗槽 + 轮胎 + 带辐条贴图的轮毂
      var tireG = new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.25, 28).rotateZ(Math.PI / 2);
      var tireM = new THREE.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.88 });
      var rimG = new THREE.CircleGeometry(WHEEL_R * 0.86, 28), rimM = new THREE.MeshStandardMaterial({ map: CR.Tex.get('rim'), roughness: 0.3, metalness: 0.75 });
      var lipG = new THREE.TorusGeometry(WHEEL_R * 0.86, 0.016, 8, 32).rotateY(Math.PI / 2);             // 轮辋镀铬边
      var wellG = new THREE.CylinderGeometry(0.415, 0.415, 0.46, 24).rotateZ(Math.PI / 2);
      parts.wheels = [];
      [[1, AX_F], [-1, AX_F], [1, AX_R], [-1, AX_R]].forEach(function (w, i) {
        add(wellG, black, w[0] * 0.715, WHEEL_R + 0.02, w[1]);
        var pivot = new THREE.Group(), spin = new THREE.Group();
        pivot.position.set(w[0] * 0.84, WHEEL_R, w[1]); pivot.add(spin); root.add(pivot);
        add(tireG, tireM, 0, 0, 0, spin);
        var rim = add(rimG, rimM, w[0] * 0.128, 0, 0, spin); rim.rotation.y = w[0] * Math.PI / 2;
        add(lipG, chrome, w[0] * 0.126, 0, 0, spin);
        parts.wheels.push({ pivot: pivot, spin: spin, front: i < 2 });
      });
      scene.add(root);
      parts.root = root; parts.body = body;
      Car.reset();
    },

    reset: function (keepPlace) {
      var T = CR.Track, p = new THREE.Vector3(), s = T.length - 14;
      if (keepPlace) { T.nearest(st.x, st.z, nr); s = nr.s; }
      T.pointAt(s, 0, p);
      st.x = p.x; st.z = p.z; st.y = p.y; st.psi = T.headingAt(s);
      st.vx = st.vz = st.yawRate = st.steer = st.vf = st.vl = st.slip = st.acc = st.latAcc = 0; st.grip = 9; st.drifting = false; st.s = s; st.lat = 0;
    },

    /** 物理步进。input: {throttle, brake, steer(-1..1，左为正), handbrake} */
    step: function (dt, input) {
      var T = CR.Track;
      var fx = Math.sin(st.psi), fz = Math.cos(st.psi), lx = fz, lz = -fx;
      var vf = st.vx * fx + st.vz * fz, vl = st.vx * lx + st.vz * lz;

      // 转向输入平滑，车速越高可用转角越小
      st.steer += (input.steer - st.steer) * Math.min(1, dt * (input.steer === 0 ? 6 : 4));
      var maxSteer = 0.52 / (1 + Math.pow(Math.abs(vf) / 21, 1.35));
      var delta = st.steer * maxSteer;

      // 纵向：发动机 / 刹车 / 倒车 / 阻力
      var acc = 0, off = st.offroad;
      if (input.throttle) acc += vf >= -0.5 ? 13.5 * Math.max(0, 1 - Math.pow(Math.max(vf, 0) / 68, 2)) : 20;
      if (input.brake) acc -= vf > 0.8 ? 25 : (vf > -13 ? 7 : 0);
      acc -= 0.0021 * vf * Math.abs(vf) + 0.35 * Math.sign(vf) * Math.min(1, Math.abs(vf));
      if (off) acc -= vf * 0.55;
      if (input.handbrake) acc -= Math.sign(vf) * Math.min(7, Math.abs(vf) / dt);
      vf += acc * dt;
      st.acc += (acc - st.acc) * Math.min(1, dt * 6);

      // 横摆：自行车模型；手刹让后轮失去抓地，车尾甩出
      var yawT = vf * Math.tan(delta) / WB * (input.handbrake ? 1.45 : 1);
      st.yawRate += (yawT - st.yawRate) * Math.min(1, dt * (st.drifting ? 5 : 10));

      // 侧向抓地：超过极限就滑移（漂移）
      if (!st.drifting && (Math.abs(vl) > 3.6 || (input.handbrake && Math.abs(vf) > 9))) st.drifting = true;
      if (st.drifting && Math.abs(vl) < 1.1 && !input.handbrake) st.drifting = false;
      var gripT = input.handbrake ? 1.5 : (st.drifting ? 3.4 : 9.5);
      st.grip += (gripT - st.grip) * Math.min(1, dt * (gripT < st.grip ? 12 : 2.2));
      var maxLat = off ? 9 : (input.handbrake ? 10 : (st.drifting ? 14.5 : 18));
      var latAcc = clamp(-vl * st.grip, -maxLat, maxLat);
      if (Math.abs(vl) < Math.abs(latAcc * dt)) vl = 0; else vl += latAcc * dt;
      st.latAcc += (vf * st.yawRate - st.latAcc) * Math.min(1, dt * 5);

      st.vx = fx * vf + lx * vl; st.vz = fz * vf + lz * vl;
      st.psi += st.yawRate * dt;
      st.x += st.vx * dt; st.z += st.vz * dt;

      // 赛道约束：护栏 / 防波堤硬碰，内侧草地软限制
      T.nearest(st.x, st.z, nr);
      var lim = nr.lat > 0 ? (T.innerHasRail(nr.i) ? T.innerRailLimit : T.innerSoftLimit) : T.outerLimit;
      if (Math.abs(nr.lat) > lim) {
        var sgn = nr.lat > 0 ? 1 : -1, over = Math.abs(nr.lat) - lim;
        st.x -= nr.lx * sgn * over; st.z -= nr.lz * sgn * over;
        var vn = (st.vx * nr.lx + st.vz * nr.lz) * sgn;
        if (vn > 0) { st.vx -= nr.lx * sgn * vn * 1.25; st.vz -= nr.lz * sgn * vn * 1.25; st.vx *= 0.985; st.vz *= 0.985; }
        st.psi += CR.angDiff(Math.atan2(nr.tx, nr.tz), st.psi) * Math.min(1, dt * 2.5) * (Math.cos(CR.angDiff(Math.atan2(nr.tx, nr.tz), st.psi)) > 0 ? 1 : 0);
      }
      st.lat = nr.lat; st.s = nr.s; st.offroad = Math.abs(nr.lat) > CR.ROAD_HALF + 0.3;
      st.y += (nr.y - (st.offroad ? 0.12 : 0) - st.y) * Math.min(1, dt * 14);
      st.slope = nr.slope * (nr.tx * fx + nr.tz * fz);
      st.vf = vf; st.vl = vl; st.speed = Math.hypot(st.vx, st.vz);
      st.slip = clamp((Math.abs(vl) - 1.6) / 7, 0, 1);
      if (input.handbrake && st.speed > 6) st.slip = Math.max(st.slip, 0.55);
      st.handbrake = input.handbrake; st.brake = input.brake && vf > 1; st.throttle = input.throttle ? 1 : 0;
      st.delta = delta;
      for (var i = 0; i < 4; i++) parts.wheels[i].spin.rotation.x += (input.handbrake && i > 1 ? 0 : vf) * dt / WHEEL_R;
    },

    /** 把物理状态写到模型：车轮转向、车身侧倾与点头、刹车灯 */
    sync: function (t) {
      var root = parts.root;
      var bump = st.offroad ? Math.sin(t * 31) * 0.012 * Math.min(1, st.speed / 12) : 0;
      root.position.set(st.x, st.y + bump, st.z);
      root.rotation.set(-Math.atan(st.slope || 0), st.psi, 0);
      parts.body.rotation.z = clamp(st.latAcc * 0.0042, -0.075, 0.075);
      parts.body.rotation.x = clamp(-st.acc * 0.0022, -0.035, 0.05);
      parts.body.position.y = -Math.abs(parts.body.rotation.z) * 0.25;
      parts.wheels[0].pivot.rotation.y = parts.wheels[1].pivot.rotation.y = st.delta || 0;
      parts.tail.emissiveIntensity = st.brake ? 6 : 0.9;
    },

    /** 后轮接地点（世界坐标），供轮胎痕与尾尘使用 */
    rearWheel: function (side, out) {
      var fx = Math.sin(st.psi), fz = Math.cos(st.psi);
      out.set(st.x + fx * AX_R + fz * side * 0.84, st.y + 0.03, st.z + fz * AX_R - fx * side * 0.84);
      return out;
    }
  };
})();
