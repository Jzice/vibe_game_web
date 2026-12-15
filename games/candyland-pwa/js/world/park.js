// The Park: fruit tree, swings, a slide, a sandbox, a trampoline and a duck pond.
import { R, C, E, P, L, EM, G, BASE, later, phase, skyDefs, sky, sunFixture } from './kit.js';

const FRUIT = ['apple', 'apple', 'greenapple', 'pear', 'cherries', 'peach', 'orange'];
const PICNIC = ['sandwich', 'juice', 'cookie', 'watermelon', 'cheese', 'strawberry', 'croissant', 'grapes', 'donut', 'hotdog'];

export const fixtures = {
  sun: sunFixture,

  tree: {
    box: [-190, -450, 380, 450],
    draw(st, f) {
      const leaf = '#5FC46A', leaf2 = '#4FB85F', leaf3 = '#74D47B';
      return P('M-30,0 q14,-90 -6,-190 h72 q-20,100 -6,190Z', '#8A5A3C') + P('M-6,-20 q8,-60 0,-120', 'none', 'stroke="#6E4630" stroke-width="5" stroke-linecap="round"') +
        G(C(-100, -246, 84, leaf2) + C(100, -246, 84, leaf2) + C(0, -300, 124, leaf) + C(-58, -352, 80, leaf3) + C(60, -350, 82, leaf) + C(0, -220, 90, leaf) +
          EM(-90, -260, 36, '🍎') + EM(70, -300, 36, '🍎') + EM(-20, -360, 34, '🍐') + EM(20, -230, 36, '🍑') + EM(110, -220, 30, '🍒'), f.on ? 'class="a-flick"' : 'class="a-sway"');
    },
    tap(api, f) {
      f.on = true;
      api.sfx('pop');
      api.spawn(api.pick(FRUIT), f.x + api.rand(-110, 110), f.y - 230, { vy: -120, vx: api.rand(-60, 60) });
      later(api, f, 280, () => { f.on = false; });
    },
  },

  swing: {
    box: [-210, -344, 420, 344],
    draw(st, f) {
      const one = (x, i) => G(L(`M${x - 28},-312 V-98 M${x + 28},-312 V-98`, '#8D99AE', 5) + R(x - 40, -102, 80, 14, 7, '#FFD23F'),
        f.occ[i] ? `class="a-swing" style="transform-origin:${x}px -312px;animation-delay:${phase(2.6)}"` : '');
      return L('M-150,0 L-128,-318 M150,0 L128,-318', '#E0424F', 14) + L('M-190,0 L-128,-318 M190,0 L128,-318', '#FF5D6C', 14) + L('M-140,-318 H140', '#FF5D6C', 16) + one(-64, 0) + one(64, 1);
    },
    seats: [
      { x: -64, y: -100, anim: 'swing', pivot: -212, period: 2.6, r: 62, happy: true },
      { x: 64, y: -100, anim: 'swing', pivot: -212, period: 2.6, r: 62, happy: true },
    ],
    onSeat() {},
  },

  slide: {
    box: [-216, -320, 440, 320],
    draw: () => L('M-52,-204 V0', '#2F8FD6', 12) + L('M-178,0 V-222 M-126,0 V-222', '#3FA9F5', 11) + [-44, -92, -140, -188].map((y) => L(`M-178,${y} H-126`, '#3FA9F5', 9)).join('') +
      P('M-44,-226 Q66,-204 116,-92 Q146,-28 204,-22 L204,-2 Q118,-6 82,-84 Q40,-180 -44,-198Z', '#FFD23F') + P('M-40,-218 Q66,-196 112,-90', 'none', 'stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-linecap="round"') +
      R(-190, -226, 152, 18, 9, '#FF5D6C') + L('M-182,-226 V-290 H-48 V-226', '#3FA9F5', 9) + C(-115, -290, 12, '#FFD23F'),
    surfaces: [{ x1: -186, x2: -44, y: -226 }],
    seats: [{
      x: -112, y: -228, r: 74,
      onSit(api, f, ch, i, quiet) {
        api.release(ch);
        if (quiet) { api.stand(ch); return; }
        api.sfx('slide');
        api.setFace(ch, 'happy', 1600);
        api.glide(ch, [[f.x - 40, f.y - 214], [f.x + 60, f.y - 150], [f.x + 120, f.y - 56], [f.x + 214, f.y - 6]], 360, () => { api.stand(ch); api.sfx('giggle'); }, 700);
      },
    }],
  },

  sandbox: {
    box: [-190, -190, 380, 214],
    init: { n: 1 },
    draw(st) {
      const n = st.n, s = '#F4C56A', d = '#E0AD4F';
      let castle = '';
      if (n >= 1) castle += P('M-70,-30 q70,-70 140,0Z', s);
      if (n >= 2) castle += R(-50, -96, 100, 66, 6, s) + P('M-50,-96 h20 v-14 h20 v14 h20 v-14 h20 v14 h20 v-14 h-100Z', s) + R(-14, -64, 28, 34, 14, d);
      if (n >= 3) castle += R(-84, -72, 34, 44, 4, s) + R(50, -72, 34, 44, 4, s) + P('M-88,-72 l21,-26 l21,26Z M46,-72 l21,-26 l21,26Z', '#FF5D6C') + L('M0,-110 V-160', '#8A5A3C', 4) + P('M0,-160 l34,12 l-34,12Z', '#FF5FA2') + EM(-110, -40, 24, '🐚') + EM(112, -38, 22, '⭐');
      return R(-176, -34, 352, 48, 12, '#C98B5A') + E(0, -30, 160, 24, '#FFE7A8') + E(-60, -30, 50, 8, '#F4D58A') + E(80, -26, 40, 7, '#F4D58A') + castle + R(-176, -6, 352, 20, 8, '#B97F45');
    },
    surfaces: [{ x1: -156, x2: 156, y: -24 }],
    tap(api, f) {
      f.st.n = (f.st.n + 1) % 4;
      api.sfx(f.st.n === 3 ? 'sparkle' : f.st.n === 0 ? 'whoosh' : 'pop');
      api.puff(f.x, f.y - 70, f.st.n ? ['✨'] : ['💨'], 4, 24);
    },
  },

  trampoline: {
    box: [-170, -112, 340, 112],
    draw: () => L('M-126,-74 V0 M126,-74 V0 M-150,0 H-100 M100,0 H150', '#8D99AE', 10) +
      L('M-110,-70 l12,24 l12,-24 l12,24 l12,-24 M62,-70 l12,24 l12,-24 l12,24 l12,-24', '#B8C0CC', 4) +
      R(-156, -92, 312, 26, 13, '#3FA9F5') + E(0, -80, 124, 9, '#2D3142') + R(-156, -92, 312, 8, 4, '#fff', 'opacity=".3"') + [-110, -40, 30, 100].map((x) => R(x, -92, 22, 26, 0, '#FFD23F')).join(''),
    surfaces: [{ x1: -128, x2: 128, y: -80, bounce: 0.9 }],
  },

  bench: {
    box: [-166, -168, 332, 168],
    draw: () => L('M-124,0 V-84 M124,0 V-84 M-124,-84 L-134,-160 M124,-84 L134,-160', '#5A6470', 11) +
      R(-156, -160, 312, 18, 9, '#C98B5A') + R(-156, -132, 312, 18, 9, '#D9A066') + R(-160, -92, 320, 20, 10, '#C98B5A') + R(-160, -92, 320, 7, 3, '#fff', 'opacity=".2"'),
    surfaces: [{ x1: -150, x2: 150, y: -92 }],
    seats: [{ x: -74, y: -90, r: 58 }, { x: 74, y: -90, r: 58 }],
  },

  picnicBasket: {
    box: [-80, -124, 160, 124],
    draw: (st, f) => (f.on ? P('M-58,-74 L-70,-118 H40 L58,-74Z', '#E0A873') + EM(-10, -92, 28, '🥪') : L('M-40,-70 Q0,-134 40,-70', '#B97F45', 10)) +
      P('M-64,-74 h128 l-10,74 h-108Z', '#D9A066') + L('M-58,-50 h116 M-54,-26 h108', '#B97F45', 5) + L('M-30,-74 l-6,74 M0,-74 V0 M30,-74 l6,74', '#B97F45', 5) + R(-68, -82, 136, 16, 8, '#C98B5A') + P('M-20,-82 h40 l-6,26 h-28Z', '#FF5D6C'),
    tap(api, f) {
      f.on = true;
      api.sfx('open');
      api.spawn(api.pick(PICNIC), f.x + api.rand(-20, 20), f.y - 100, { vy: -640, vx: api.rand(-260, 260) });
      later(api, f, 500, () => { f.on = false; });
    },
  },

  pond: {
    box: [-226, -60, 452, 120],
    draw: () => E(0, 4, 216, 46, '#63C06C') + E(0, 0, 200, 38, '#58C8F5') + E(-40, -8, 120, 16, '#8FE0FF', 'opacity=".6"') +
      G(L('M-120,10 q16,-8 32,0 t32,0 M40,16 q16,-8 32,0 t32,0', '#fff', 4, 'opacity=".7"'), 'class="a-wave"') +
      E(-140, 6, 30, 11, '#3FBF6B') + EM(-140, -2, 20, '🌸') + E(150, -12, 24, 9, '#3FBF6B') + E(196, 24, 16, 26, '#4FB85F') + E(-200, 22, 14, 24, '#4FB85F'),
    surfaces: [{
      x1: -176, x2: 176, y: 10, floor: true, float: true, quiet: true,
      onLand(api, f, e) { api.sfx('splash'); api.puff(e.x, e.y - 20, ['💦'], 4, 22); },
    }],
    tap(api, f) {
      api.sfx('ribbit');
      api.puff(f.x + api.rand(-100, 100), f.y - 10, ['💦', '⚪'], 3, 20);
      if (Math.random() < 0.4) api.spawn(api.pick(['frog', 'tropfish', 'frog', 'turtle']), f.x + api.rand(-120, 120), f.y - 30, { vy: -700, vx: api.rand(-80, 80) });
    },
  },
};

const flower = (x, y, g, s = 26) => L(`M${x},${y} v-${s * 0.8}`, '#3FA35A', 4) + EM(x, y - s, s, g);
const bush = (x, y, s = 1) => G(E(0, 0, 60, 34, '#4FB85F') + E(-40, 10, 36, 24, '#5FC46A') + E(44, 10, 34, 22, '#5FC46A') + C(-10, -8, 5, '#FF7EB9') + C(24, 2, 5, '#FFD23F') + C(-34, 8, 4, '#fff'), `transform="translate(${x},${y}) scale(${s})"`);

export const scenes = {
  park: {
    name: 'Park', icon: '🌳', width: 3120, floorY: 580, startX: 380,
    bg: (st) => skyDefs + sky(3120, st.night) +
      P('M0,420 Q300,300 620,400 Q900,310 1260,410 Q1600,300 1960,400 Q2300,310 2640,410 Q2900,330 3120,400 V640 H0Z', st.night ? '#3E7F6A' : '#A8E6B0') +
      P('M0,470 Q400,430 800,462 Q1300,430 1800,466 Q2400,430 3120,462 V640 H0Z', '#8FE39A') + P('M0,520 Q600,496 1200,516 Q2000,496 3120,520 V640 H0Z', '#7BD98A') +
      (st.night ? '' : G(L('M1500,470 A420,420 0 0 1 2340,470', '#FF5D6C', 16) + L('M1516,470 A404,404 0 0 1 2324,470', '#FFD23F', 16) + L('M1532,470 A388,388 0 0 1 2308,470', '#5FD068', 16) + L('M1548,470 A372,372 0 0 1 2292,470', '#3FA9F5', 16), 'opacity=".35"')) +
      // fence
      [...Array(40)].map((_, i) => R(30 + i * 78, 404, 16, 64, 6, '#fff', 'opacity=".9"')).join('') + R(0, 420, 3120, 10, 5, '#fff', 'opacity=".9"') + R(0, 446, 3120, 10, 5, '#fff', 'opacity=".9"') +
      // worn patches under the play equipment
      E(690, 590, 210, 26, '#E9D59A', 'opacity=".8"') + E(1150, 592, 250, 24, '#E9D59A', 'opacity=".8"') +
      // picnic blanket
      P('M2390,566 h360 l40,60 h-440Z', '#FF8FB1') + P('M2450,566 h60 l14,60 h-70Z M2570,566 h60 l34,60 h-70Z M2690,566 h60 l40,60 h-66Z', '#fff', 'opacity=".75"') +
      bush(470, 470, 1.1) + bush(1400, 474, 0.9) + bush(1740, 470, 1.2) + bush(2100, 474, 1) + bush(3050, 470, 1.1) +
      flower(520, 540, '🌼') + flower(960, 530, '🌷') + flower(1350, 540, '🌻', 32) + flower(1700, 532, '🌸') + flower(2110, 540, '🌷') + flower(2360, 530, '🌼') + flower(3060, 560, '🌻', 32) + flower(60, 550, '🌸') +
      G(EM(800, 260, 26, '🦋'), 'class="a-flutter"') + G(EM(1900, 300, 24, '🦋'), 'class="a-flutter" style="animation-delay:-4s"') + G(EM(1500, 180, 26, '🐦'), 'class="a-flutter" style="animation-duration:14s"'),
    fixtures: [
      { id: 'sun', type: 'sun', x: 520, y: 120 },
      { id: 'tree', type: 'tree', x: 250, y: BASE - 20 },
      { id: 'swing', type: 'swing', x: 690, y: BASE },
      { id: 'slide', type: 'slide', x: 1140, y: BASE },
      { id: 'sand', type: 'sandbox', x: 1570, y: BASE + 6 },
      { id: 'tramp', type: 'trampoline', x: 1930, y: BASE },
      { id: 'bench', type: 'bench', x: 2230, y: BASE - 14 },
      { id: 'basket', type: 'picnicBasket', x: 2560, y: BASE + 8 },
      { id: 'pond', type: 'pond', x: 2910, y: 566 },
    ],
    items: [
      ['ball', 930, 580], ['basketball', 1380, 580], ['kite', 420, 580], ['bucket', 1470, 540], ['snail', 1680, 540],
      ['ladybug', 2110, 580], ['sunflower', 60, 580], ['duck', 2840, 570], ['duck', 2960, 570], ['frog', 3070, 580],
      ['scooter', 1760, 580], ['skateboard', 2060, 580], ['balloon', 1400, 300], ['juice', 2180, 470], ['sandwich', 2690, 580], ['watermelon', 2460, 580], ['bone', 330, 580],
    ],
  },
};
