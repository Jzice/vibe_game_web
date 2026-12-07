/* camera.js —— 第三人称追逐镜头（拉远偏高、加速后拉、过弯侧移）与按 C 切换的高空俯瞰。
   镜头位置直接由“车的当前位置 + 平滑过的偏移量（朝向 / 距离 / 侧移）”算出，
   不再对位置本身做追赶式插值 —— 那种做法的滞后量 = 车速 / 追赶速率，
   帧间隔稍有波动，车在画面里就会前后抖。 */
(function () {
  'use strict';
  var CR = window.CR, lerp = CR.lerp, clamp = CR.clamp;
  var s = { yaw: 0, pull: 0, side: 0, sf: 0, lift: 0, mode: 0, blend: 0, init: false };
  var pos = new THREE.Vector3(), look = new THREE.Vector3();

  CR.Cam = {
    toggle: function () { s.mode = 1 - s.mode; },
    setMode: function (m) { s.mode = m; s.init = false; },

    update: function (camera, dt) {
      var st = CR.Car.state, k = function (rate) { return 1 - Math.exp(-dt * rate); };
      // 镜头朝向介于车头与实际速度方向之间：漂移时能看到车身横过来。
      // 权重随车速平滑渐入，避免在某个速度阈值上朝向突然跳变。
      var w = clamp((st.speed - 3) / 7, 0, 1) * clamp(st.vf / 4, 0, 1); w = w * w * (3 - 2 * w);
      var target = st.psi;
      if (w > 0) target += CR.angDiff(Math.atan2(st.vx, st.vz), st.psi) * 0.55 * w;
      var sfT = Math.min(1, st.speed / 62);
      var pullT = clamp(st.acc / 13, -0.6, 1) * (st.throttle ? 1 : 0.4);
      var sideT = clamp(-st.yawRate * 2.4, -2.6, 2.6);
      if (!s.init) { s.yaw = target; s.sf = sfT; s.pull = 0; s.side = 0; s.lift = 0; s.blend = s.mode; }
      s.yaw += CR.angDiff(target, s.yaw) * k(4.2);
      s.sf += (sfT - s.sf) * k(3);                 // 速度感（距离 / 视角）单独平滑，撞墙掉速时不会猛地一缩
      s.pull += (pullT - s.pull) * k(2.2);         // 加速时轻微后拉
      s.side += (sideT - s.side) * k(2.5);         // 过弯时向弯外侧偏移
      s.blend += (s.mode - s.blend) * k(3.2);

      var b = s.blend, sf = s.sf;
      // 追逐机位拉远偏高；高空机位抬到 30 m 高、48 m 外，并让视线越过车身看向前方，
      // 这样俯瞰时仍能看到一段完整公路、海岸线和天空，而不是只剩一片地面。
      var dist = lerp(12.2 + 2.0 * sf + 1.8 * s.pull, 48, b);
      var height = lerp(5.4 + 0.45 * sf, 30, b);
      var ahead = lerp(7.5, 38, b);
      var fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), lx = fz, lz = -fx, side = s.side * (1 - b * 0.55);
      pos.set(st.x - fx * dist + lx * side, st.y + height, st.z - fz * dist + lz * side);
      // 防止钻进山坡：抬升量做平滑，而不是硬夹（硬夹会让镜头高度突然一顿）
      var need = Math.max(0, CR.Terrain.heightAt(pos.x, pos.z) + 1.6 - pos.y);
      s.lift += (need - s.lift) * k(need > s.lift ? 12 : 3);
      pos.y += s.lift;
      look.set(st.x + fx * ahead + lx * side * 0.35, st.y + lerp(1.25, 1.1, b), st.z + fz * ahead + lz * side * 0.35);
      s.init = true;
      camera.position.copy(pos);
      camera.lookAt(look);
      var fov = lerp(53 + 12 * sf + 3 * Math.max(0, s.pull), 50, b);
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    }
  };
})();
