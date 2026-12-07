/* hud.js —— 极简 HUD：只有数字速度与圈速计时。 */
(function () {
  'use strict';
  var CR = window.CR;
  var elSpd, elLap, lastSpd = -1, lastTxt = '';
  var lap = { running: false, time: 0, checkpoint: false, prevS: 0, hold: 0, last: 0 };

  function fmt(t) {
    var m = Math.floor(t / 60), s = t - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(3);
  }

  CR.Hud = {
    lap: lap,
    create: function () {
      elSpd = document.getElementById('spdNum'); elLap = document.getElementById('lap');
      lap.prevS = CR.Car.state.s;
    },
    reset: function () { lap.running = false; lap.time = 0; lap.checkpoint = false; lap.hold = 0; lap.prevS = CR.Car.state.s; },

    update: function (dt) {
      var st = CR.Car.state, L = CR.Track.length, s = st.s;
      if (lap.running) lap.time += dt;
      if (s > L * 0.45 && s < L * 0.55) lap.checkpoint = true;
      if (lap.prevS > L * 0.8 && s < L * 0.2) {              // 正向冲过发车线
        if (lap.running && lap.checkpoint) { lap.last = lap.time; lap.hold = 3.5; }
        if (!lap.running || lap.checkpoint) { lap.running = true; lap.time = 0; lap.checkpoint = false; }
      }
      lap.prevS = s;
      if (lap.hold > 0) lap.hold -= dt;

      var spd = Math.round(Math.abs(st.speed) * 3.6);
      if (spd !== lastSpd) { elSpd.textContent = spd; lastSpd = spd; }
      var txt = fmt(lap.hold > 0 ? lap.last : lap.time);       // 完成一圈后短暂停留显示该圈成绩
      if (txt !== lastTxt) { elLap.textContent = txt; lastTxt = txt; }
    }
  };
})();
