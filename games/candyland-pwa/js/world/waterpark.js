// The Waterpark: a giant water slide, a splash pad, a tipping bucket, a diving board and a big pool,
// then a lazy river that loops round an island and a wave pool with a wave machine.
import { R, C, E, P, L, TX, EM, G, BASE, later, sign, skyDefs, sky } from './kit.js';

const splash = (n, size) => function onLand(api, f, e) { api.sfx('splash'); api.puff(e.x, e.y - (e.kind === 'char' ? 90 : 50), ['💦'], n, size); if (e.kind === 'char') api.setFace(e, 'happy', 1200); };

// a band of rippling water, `n` ripples wide, that fills down to `bottom` (`shelf` slopes its left end, like a beach)
const ripple = (x0, n, y, bottom, c, o, d, shelf = 0) => G(P(`M${x0 - shelf},${bottom} L${x0},${y} ${'q20,-12 40,0 t40,0 '.repeat(n)}V${bottom}Z`, c, `opacity="${o}"`), `class="a-wave" style="animation-delay:${d}s"`);

// ---------- lazy river ----------
// Seen from the side the loop is two lanes: the near one flows right, the far
// one (behind the island) flows back left, and a bend at each end joins them.
const RL = 400, FLOW = 52;    // half the length of a lane, and how fast it carries things (px/s)
const lane = (y, o) => ({ x1: -RL - 30, x2: RL + 30, pad: 30, y, float: true, quiet: true, tube: true, onLand: splash(5, 24), ...o });
const turn = (side) => function onEnd(api, f, e) {
  const to = (side > 0 ? FAR : NEAR)[e.kind === 'char' ? 0 : 1];
  const x = f.x + side * RL, y0 = e.y, dy = f.y + to.y - y0;
  api.glide(e, [[x + side * 20, y0 + dy * 0.25], [x + side * 26, y0 + dy * 0.5]], FLOW, () => {
    api.layer(e, side > 0);
    api.glide(e, [[x + side * 20, y0 + dy * 0.75], [x, y0 + dy]], FLOW, () => api.rest(e, f, to));
  });
};
const NEAR = [lane(0, { floor: true, item: false, flow: FLOW, onEnd: turn(1) }), lane(14, { floor: true, char: false, flow: FLOW, onEnd: turn(1) })];
const FAR = [lane(-76, { behind: true, item: false, flow: -FLOW, onEnd: turn(-1) }), lane(-62, { behind: true, char: false, flow: -FLOW, onEnd: turn(-1) })];

const rocks = (x, k) => G(P('M-96,70 Q-110,-40 -66,-84 Q-40,-118 0,-104 Q26,-132 62,-102 Q104,-76 96,70Z', '#9AA3B2') + P('M-66,-84 Q-40,-118 0,-104 Q-30,-70 -52,-20 Q-70,-50 -66,-84Z', '#B8C0CC') + P('M0,-104 Q26,-132 62,-102 Q40,-80 34,-40 Q10,-70 0,-104Z', '#AEB7C4') +
  P('M-104,70 Q-100,10 -60,-6 Q-24,-10 -8,70Z', '#8D99AE') + P('M20,70 Q30,0 66,-4 Q100,6 106,70Z', '#8590A3') + E(-52, -84, 26, 9, '#6FCF8A') + E(40, -104, 22, 8, '#5FC46A') + EM(k * 34, -122, 30, k > 0 ? '🐸' : '🌺') + EM(-k * 50, -98, 24, k > 0 ? '🌼' : '🐚'),
  `transform="translate(${x},0)"`);

// ---------- wave pool ----------
const WH = 420, SURGE = 2.3, GAP = 0.85, ROLLS = 3;   // half its width; each wave's crossing time, the gap between waves, how many
const X0 = WH - 90, X1 = 30 - WH;                     // a wave rolls from the machine to the shallow end

export const fixtures = {
  showerPost: {
    box: [-80, -360, 160, 364],
    draw(st) {
      return E(0, 0, 70, 10, '#BFE8FF', 'opacity=".8"') + L('M-30,0 V-320 Q-30,-346 -4,-346 H20', '#B8C0CC', 12) + P('M0,-352 h56 l10,22 h-76Z', '#8D99AE') + C(-30, -150, 12, st.on ? '#3FA9F5' : '#FF5D6C') +
        (st.on ? [8, 24, 40, 56].map((x, i) => L(`M${x},-326 V-10`, '#7FD0FF', 5, `stroke-dasharray="16 12" class="a-flow" style="animation-delay:-${i * 0.09}s"`)).join('') : '');
    },
    tap(api, f) { f.st.on = !f.st.on; api.sfx(f.st.on ? 'water' : 'click'); },
  },

  splashPad: {
    box: [-230, -320, 460, 340],
    init: { on: true },
    draw(st) {
      const on = st.on;
      const jet = (x, h, d) => L(`M${x},-6 V${-h}`, '#7FD0FF', 8, `stroke-dasharray="14 10" class="a-flow" style="animation-delay:-${d}s"`) + C(x, -h, 10, '#BFE8FF', 'class="a-pulse"');
      return E(0, 4, 216, 26, '#58C8F5') + E(0, 2, 196, 18, '#8FD8FF') + [-150, -80, 80, 150].map((x) => C(x, 0, 9, '#2C93E0')).join('') +
        (on ? jet(-150, 130, 0) + jet(-80, 190, 0.12) + jet(80, 190, 0.2) + jet(150, 130, 0.05) : '') +
        R(-14, -220, 28, 220, 12, '#FFF4E0') + (on ? [-104, -60, 60, 104].map((x, i) => L(`M${x},-232 q${x < 0 ? -10 : 10},110 ${x < 0 ? -14 : 14},226`, '#9EDFFF', 7, `stroke-dasharray="18 12" class="a-flow" style="animation-delay:-${i * 0.1}s" opacity=".85"`)).join('') : '') +
        P('M-130,-226 Q-120,-310 0,-312 Q120,-310 130,-226Z', '#FF5D6C') + C(-60, -268, 16, '#fff') + C(20, -284, 18, '#fff') + C(76, -250, 12, '#fff') + C(-10, -244, 10, '#fff');
    },
    tap(api, f) { f.st.on = !f.st.on; api.sfx(f.st.on ? 'splash' : 'click'); if (f.st.on) api.puff(f.x, f.y - 200, ['💦'], 6, 24); },
  },

  waterSlide: {
    box: [-350, -440, 700, 444],
    draw: () => L('M-310,0 V-330 M-160,0 V-330', '#8D99AE', 12) + L('M-310,-80 L-160,-160 M-310,-160 L-160,-240 M-310,0 L-160,-80', '#B8C0CC', 8) + [-40, -120, -200, -280].map((y) => L(`M-330,${y} h40`, '#FFD23F', 8)).join('') +
      L('M-150,-290 Q-10,-300 46,-196 Q96,-106 204,-66 Q280,-40 336,-38', '#2C93E0', 64) + L('M-150,-290 Q-10,-300 46,-196 Q96,-106 204,-66 Q280,-40 336,-38', '#8FD8FF', 40) +
      L('M-150,-290 Q-10,-300 46,-196 Q96,-106 204,-66 Q280,-40 336,-38', '#fff', 6, 'stroke-dasharray="26 34" class="a-flow" style="animation-duration:.5s" opacity=".8"') +
      L('M60,-150 V0 M220,-40 V0', '#8D99AE', 10) + R(-324, -322, 180, 18, 9, '#FF5D6C') + L('M-316,-322 V-392 M-152,-322 V-392', '#8D99AE', 8) + P('M-340,-388 L-234,-438 L-128,-388Z', '#FFD23F') + P('M-234,-438 l0,-0 l40,18 l-40,0Z', '#FF5FA2') +
      R(-300, -372, 130, 34, 12, '#fff') + TX(-235, -347, 20, 'WHEEE!', '#2C93E0'),
    surfaces: [{ x1: -320, x2: -150, y: -322 }],
    seats: [{
      x: -236, y: -324, r: 84,
      onSit(api, f, ch, i, quiet) {
        api.release(ch);
        if (quiet) { api.stand(ch); return; }
        api.sfx('slide');
        api.setFace(ch, 'happy', 2200);
        api.glide(ch, [[f.x - 150, f.y - 296], [f.x - 20, f.y - 276], [f.x + 50, f.y - 186], [f.x + 110, f.y - 104], [f.x + 210, f.y - 62], [f.x + 336, f.y - 38]], 300,
          () => { api.pose(ch, 'stand'); api.startFall(ch, { vx: 260, vy: -260 }); }, 900);
      },
    }],
  },

  pool: {
    box: [-540, -70, 1080, 150],
    zFront: 100000,
    ghostFront: true,
    draw() {
      const back = R(-520, -50, 1040, 120, 0, '#fff', 'opacity="0"');
      return { back, front: ripple(-580, 14, -12, 90, '#8FE6F5', 0.5, 0) + ripple(-580, 14, 10, 90, '#58D0EA', 0.6, -1.2) + ripple(-580, 14, 36, 90, '#33B8DC', 0.72, -0.5) };
    },
    surfaces: [
      { x1: -516, x2: 516, y: 16, floor: true, float: true, quiet: true, char: false, onLand: splash(4, 22) },
      { x1: -516, x2: 516, y: 50, floor: true, float: true, quiet: true, item: false, onLand: splash(7, 28) },
    ],
    tap(api, f, x) { api.sfx('splash'); api.puff(f.x + x, f.y - 10, ['💦'], 4, 26); },
  },

  bucketDump: {
    box: [-150, -450, 300, 456],
    draw(st, f) {
      const on = f.on;
      return L('M0,0 V-420 M0,-400 H70', '#8D99AE', 12) + C(0, -424, 12, '#FFD23F') +
        (on ? R(60, -330, 60, 330, 20, '#7FD0FF', 'opacity=".8" class="a-flick"') + E(90, -6, 90, 16, '#BFE8FF', 'class="a-pulse"') : '') +
        G(P('M30,-392 h80 l-12,84 h-56Z', '#FF9F43') + R(26, -398, 88, 14, 7, '#E0862B') + (on ? '' : E(70, -390, 34, 6, '#7FD0FF')) + EM(70, -346, 26, '💧'), on ? 'transform="rotate(118 70 -392)"' : 'class="a-sway"');
    },
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      api.sfx('whoosh');
      setTimeout(() => api.sfx('splash'), 250);
      api.puff(f.x + 90, f.y - 60, ['💦'], 10, 30);
      later(api, f, 1300, () => { f.on = false; });
    },
  },

  divingBoard: {
    box: [-250, -260, 500, 264],
    draw: () => L('M70,0 V-214 M130,0 V-214', '#8D99AE', 11) + [-40, -90, -140, -190].map((y) => L(`M70,${y} H130`, '#B8C0CC', 8)).join('') + L('M60,-214 V-256 H140 V-214', '#8D99AE', 8) +
      R(-236, -212, 380, 16, 8, '#3FA9F5') + R(-236, -212, 380, 6, 3, '#fff', 'opacity=".35"') + [-200, -150, -100].map((x) => R(x, -212, 16, 16, 0, '#fff', 'opacity=".5"')).join('') + L('M20,-196 V0', '#B8C0CC', 10),
    surfaces: [{ x1: -236, x2: 140, y: -212, bounce: 0.78 }],
  },

  lazyRiver: {
    box: [-RL - 130, -150, RL * 2 + 260, 220],
    zFront: 100000,
    ghostFront: true,
    draw() {
      const back = R(-RL - 96, -112, RL * 2 + 192, 160, 0, '#fff', 'opacity="0"') +
        L(`M${RL + 40},-92 H${-RL - 40}`, '#fff', 5, 'stroke-dasharray="14 24" class="a-flow" style="animation-duration:1.5s" opacity=".55"');
      const front = ripple(-RL - 80, 12, -12, 60, '#8FE6F5', 0.5, 0) + ripple(-RL - 80, 12, 12, 60, '#58D0EA', 0.62, -1.2) + rocks(-RL - 26, -1) + rocks(RL + 26, 1);
      return { back, front };
    },
    surfaces: [...FAR, ...NEAR],
    tap(api, f, x, y) { api.sfx('splash'); api.puff(f.x + x, f.y + Math.min(y, -10), ['💦'], 4, 26); },
  },

  // The island in the middle of the river: it sits in front of the far lane and behind the near one.
  riverIsle: {
    box: [-RL - 110, -330, RL * 2 + 220, 340],
    z: 30,
    ghost: true,
    draw() {
      const leaf = (r, c) => P('M0,0 Q52,-52 126,-16 Q66,-26 0,0Z', c, `transform="rotate(${r})"`);
      const palm = (x, h, lean) => P(`M${x - 13},-40 Q${x - 4 + lean * 0.4},${-40 - h / 2} ${x + lean - 9},${-40 - h} h20 Q${x + 12 + lean * 0.4},${-40 - h / 2} ${x + 13},-40Z`, '#C98B5A') +
        [0.25, 0.5, 0.75].map((k) => L(`M${x - 9 + lean * k},${-40 - h * k} q10,5 20,-1`, '#A9713F', 4)).join('') +
        G(G(leaf(-160, '#3FBF6B') + leaf(-205, '#35A85C') + leaf(-110, '#35A85C') + leaf(-62, '#3FBF6B') + leaf(-18, '#35A85C') + leaf(22, '#3FBF6B') + leaf(-245, '#3FBF6B'), `transform="translate(${x + lean},${-44 - h})"`), 'class="a-sway"') +
        C(x + lean - 8, -36 - h, 11, '#7A4B2A') + C(x + lean + 9, -32 - h, 11, '#8A5A3C');
      return ripple(-RL - 80, 12, -88, -6, '#58D0EA', 0.6, -0.8) +
        L(`M${-RL + 30},-70 H${RL - 30}`, '#fff', 4, 'stroke-dasharray="14 24" class="a-flow" style="animation-duration:1.5s;animation-direction:reverse" opacity=".5"') +
        P(`M${-RL + 20},-6 Q${-RL + 10},-52 ${-RL + 90},-58 Q-200,-72 -40,-62 Q120,-76 ${RL - 100},-58 Q${RL - 8},-50 ${RL - 20},-6Z`, '#FFE7A8') +
        P(`M${-RL + 20},-6 Q${-RL + 14},-30 ${-RL + 50},-34 Q0,-22 ${RL - 50},-34 Q${RL - 14},-28 ${RL - 20},-6Z`, '#F4D58A') +
        palm(-196, 196, 34) + palm(214, 172, -28) +
        L('M-22,-52 V-112 M22,-52 V-112', '#A9713F', 7) + sign(0, -122, 196, 'LAZY RIVER', '#27B5A5') +
        EM(-296, -62, 30, '🦩') + EM(-104, -54, 22, '🌺') + EM(112, -52, 22, '🐚') + EM(300, -56, 26, '🌴') + EM(64, -48, 18, '⭐');
    },
  },

  wavePool: {
    box: [-WH - 40, -360, WH * 2 + 240, 450],
    zFront: 100000,
    ghostFront: true,
    draw(st, f) {
      const on = !!f.on, t = on ? (performance.now() - f.t0) / 1000 : 0, bx = WH + 86;
      const back = R(-WH, -50, WH * 2, 120, 0, '#fff', 'opacity="0"') +
        // the wave machine
        R(WH, -300, 172, 390, 14, '#27B5A5') + R(WH, -300, 172, 390, 14, 'url(#wpTile)') + R(WH - 12, -318, 196, 34, 14, '#1E9488') + R(WH + 12, -292, 148, 8, 4, '#fff', 'opacity=".25"') +
        sign(bx, -252, 150, 'WAVES', '#FF5FA2') +
        G(C(bx, -150, 62, '#fff', 'opacity=".45"'), on ? '' : 'class="a-pulse" style="transform-box:fill-box;transform-origin:center"') + C(bx, -150, 52, '#fff') + C(bx, -150, 43, on ? '#FFD23F' : '#FF5D6C') + C(bx, -150, 43, 'none', `stroke="${on ? '#E0A800' : '#D8424F'}" stroke-width="5"`) + EM(bx, -150, 46, '🌊') +
        (on ? [-1, 1].map((k) => L(`M${bx + k * 64},-178 l${k * 14},-10 M${bx + k * 70},-150 h${k * 16} M${bx + k * 64},-122 l${k * 14},10`, '#FFD23F', 6, 'class="a-flick"')).join('') : '') +
        [0, 1, 2].map((i) => R(WH + 14, -104 + i * 24, 144, 13, 6.5, '#17786E')).join('');
      const crest = P('M-130,74 Q-84,64 -60,-6 Q-38,-82 -96,-86 Q-10,-124 52,-36 Q84,24 160,74Z', '#58D0EA') + P('M-60,-6 Q-38,-82 -96,-86 Q-26,-96 2,-40 Q20,10 60,74 H-130 Q-84,64 -60,-6Z', '#8FE6F5') +
        L('M-64,6 Q-38,-82 -96,-86 Q-10,-124 52,-36', '#fff', 9) + C(-96, -80, 10, '#fff') + C(-80, -64, 7, '#fff') + C(-104, -62, 6, '#fff');
      const front = ripple(-WH + 130, 9, -12, 90, '#8FE6F5', 0.5, 0, 150) + ripple(-WH + 170, 8, 10, 90, '#58D0EA', 0.6, -1.2, 130) + ripple(-WH + 210, 8, 36, 90, '#33B8DC', 0.72, -0.5, 90) +
        (on ? Array.from({ length: ROLLS }, (_, i) => G(crest, `class="a-surge" style="--x0:${X0}px;--dx:${X1 - X0}px;animation-duration:${SURGE}s;animation-delay:${(i * GAP - t).toFixed(2)}s"`)).join('') : '') +
        R(WH - 2, -32, 174, 130, 0, '#27B5A5') + R(WH - 2, -32, 174, 130, 0, 'url(#wpTile)');   // the foot of the machine, where the waves come out
      return { back, front };
    },
    surfaces: [
      { x1: -WH + 30, x2: WH - 16, y: 16, floor: true, float: true, quiet: true, char: false, onLand: splash(4, 22) },
      { x1: -WH + 10, x2: -WH + 190, y: 24, floor: true, quiet: true, item: false, onLand: splash(4, 22) },   // paddling in the shallow end
      { x1: -WH + 190, x2: WH - 16, y: 50, floor: true, float: true, quiet: true, item: false, onLand: splash(7, 28) },
    ],
    tap(api, f, x) {
      if (x < WH) { api.sfx('splash'); api.puff(f.x + x, f.y - 10, ['💦'], 4, 26); return; }
      if (f.on) return;
      f.on = true; f.t0 = performance.now();
      api.sfx('toot');
      const done = new Set();   // which wave has already lifted whom
      const roll = () => {
        if (api.fix(f.id) !== f) return;
        const t = (performance.now() - f.t0) / 1000;
        if (t > (ROLLS - 1) * GAP + SURGE) { f.on = false; api.redraw(f); return; }
        for (let i = 0; i < ROLLS; i++) {
          const k = (t - i * GAP) / SURGE;
          if (k < 0 || k > 1) continue;
          if (!done.has(i)) { done.add(i); api.sfx('whoosh'); }
          const cx = f.x + X0 + (X1 - X0) * k;
          for (const e of api.resting(f)) {
            if (e.x < cx || e.x > cx + 90 || done.has(i + e.id)) continue;
            done.add(i + e.id);
            api.startFall(e, { vy: -api.rand(520, 800), vx: -api.rand(0, 60) });
          }
        }
        setTimeout(roll, 50);
      };
      roll();
    },
  },
};

const W = 5440, RX = 3790, WX = 4820;   // how wide the park is, and where the river and the wave pool sit

export const scenes = {
  waterpark: {
    name: 'Waterpark', icon: '💦', width: W, floorY: 580, startX: 900, rev: 2,
    bg: (st) => skyDefs + `<defs><pattern id="wpTile" width="90" height="60" patternUnits="userSpaceOnUse"><rect width="90" height="60" fill="none" stroke="#000" stroke-opacity=".06" stroke-width="3"/></pattern>` +
      `<linearGradient id="wpShore"><stop offset="0" stop-color="#F9EBD0"/><stop offset=".25" stop-color="#F9EBD0"/><stop offset="1" stop-color="#F9EBD0" stop-opacity="0"/></linearGradient></defs>` + sky(W, st.night) +
      P(`M0,430 Q400,340 800,410 Q1200,330 1600,410 Q2000,340 2400,410 Q2800,340 3200,410 Q3600,330 4000,410 Q4400,340 4800,410 Q5200,330 ${W},400 V640 H0Z`, st.night ? '#3E7F6A' : '#A8E6B0') +
      // far slides
      L('M2300,440 Q2360,300 2460,330 Q2560,360 2600,250', '#FF8FC7', 26, 'opacity=".7"') + L('M2760,440 Q2800,330 2900,340 Q3000,350 3040,270', '#FFD23F', 26, 'opacity=".7"') + R(2580, 200, 40, 250, 8, '#C9D6E2', 'opacity=".8"') + R(3020, 220, 40, 230, 8, '#C9D6E2', 'opacity=".8"') +
      [140, 1160, 3226, 4340].map((x) => L(`M${x},470 q10,-70 -6,-120`, '#B97F45', 12) + G(G(P('M0,0 q-60,-30 -84,14 q46,-22 84,-14Z M0,0 q-20,-60 -74,-48 q46,6 74,48Z M0,0 q20,-62 76,-44 q-48,2 -76,44Z M0,0 q60,-22 82,26 q-40,-30 -82,-26Z', '#3FBF6B'), `transform="translate(${x - 6},350)"`), 'class="a-sway"')).join('') +
      [3560, 3990, 4660, 5020].map((x, i) => L(`M${x},474 V402`, '#fff', 6, 'opacity=".9"') + P(`M${x - 62},410 Q${x},346 ${x + 62},410Z`, ['#FF8FC7', '#FFD23F', '#3FA9F5', '#FF9F43'][i], 'opacity=".9"') + P(`M${x - 20},410 Q${x},352 ${x + 20},410Z`, '#fff', 'opacity=".7"')).join('') +
      R(0, 470, W, 170, 0, '#F9EBD0') + R(0, 470, W, 170, 0, 'url(#wpTile)') + R(0, 470, W, 10, 0, '#fff', 'opacity=".6"') +
      // pool basin
      R(2040, 500, 1084, 140, 0, 'url(#seaG)') + R(2020, 492, 1118, 18, 9, '#fff') + R(2020, 492, 26, 148, 9, '#fff') + R(3112, 492, 26, 148, 9, '#fff') + [2300, 2560, 2820].map((x) => L(`M${x},520 V640`, '#fff', 5, 'opacity=".35" stroke-dasharray="14 12"')).join('') +
      E(1310, 590, 260, 26, '#BFE8FF', 'opacity=".7"') +
      // lazy river channel
      R(RX - RL - 106, 476, RL * 2 + 212, 220, 96, '#fff') + R(RX - RL - 94, 488, RL * 2 + 188, 220, 84, 'url(#seaG)') +
      // wave pool basin, with a sloping shallow end
      R(WX - WH, 500, WH * 2, 140, 0, 'url(#seaG)') + R(WX - WH + 150, 492, WH * 2 - 150, 18, 9, '#fff') + [WX - 60, WX + 180].map((x) => L(`M${x},520 V640`, '#fff', 5, 'opacity=".35" stroke-dasharray="14 12"')).join('') +
      R(WX - WH - 2, 498, 300, 144, 0, 'url(#wpShore)') + G(L(`M${WX - WH + 96},506 q18,17 0,34 t0,34 t0,34 t0,34`, '#fff', 7, 'opacity=".75"'), 'class="a-wave"'),
    fixtures: [
      { id: 'sun', type: 'sun', x: 480, y: 110 },
      { id: 'kiosk', type: 'kiosk', x: 290, y: BASE },
      { id: 'lounger', type: 'lounger', x: 760, y: BASE, color: '#FF8FC7' },
      { id: 'shower', type: 'showerPost', x: 1040, y: BASE },
      { id: 'pad', type: 'splashPad', x: 1310, y: BASE + 6 },
      { id: 'slide', type: 'waterSlide', x: 1800, y: BASE },
      { id: 'bucket', type: 'bucketDump', x: 2500, y: 600 },
      { id: 'board', type: 'divingBoard', x: 3010, y: BASE },
      { id: 'pool', type: 'pool', x: 2580, y: 580 },
      { id: 'river', type: 'lazyRiver', x: RX, y: 600 },
      { id: 'isle', type: 'riverIsle', x: RX, y: 600 },
      { id: 'waves', type: 'wavePool', x: WX, y: 580 },
    ],
    // a 4th number marks things that arrived with a later `rev` of the park
    items: [
      ['goggles', 200, 426], ['snorkel', 360, 426], ['icecream', 290, 426], ['shades', 860, 506], ['flipflop', 640, 580], ['squirt', 940, 580], ['beachball', 1540, 580],
      ['ring', 2260, 596], ['ring', 2780, 596], ['duck', 2380, 596], ['whale', 2900, 596], ['dolphin', 2660, 596], ['sunhat', 1160, 580], ['soda', 560, 580],
      ['ring', 3560, 614, 2], ['duck', 3930, 614, 2], ['turtle', 3700, 538, 2], ['flamingo', 4040, 538, 2],
      ['beachball', 4640, 596, 2], ['ring', 4900, 596, 2], ['octopus', 5080, 596, 2], ['goggles', 4350, 580, 2],
    ],
  },
};
