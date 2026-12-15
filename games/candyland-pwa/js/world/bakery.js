// The Bakery: baskets of fresh bread, an ingredient bar, a mixer, an oven that really bakes and a cake to decorate.
import { R, C, E, P, L, TX, EM, G, BASE, later } from './kit.js';

const BREADS = [['bread', 'baguette', 'croissant'], ['pretzel', 'bagel', 'cookie']];
const BG = { bread: '🍞', baguette: '🥖', croissant: '🥐', pretzel: '🥨', bagel: '🥯', cookie: '🍪' };
const BINS = [['egg', '🥚'], ['butter', '🧈'], ['apple', '🍎'], ['strawberry', '🍓'], ['chocolate', '🍫']];
// what comes out of the oven
const BAKE = { dough: 'bread', butter: 'croissant', egg: 'cupcake', apple: 'pie', cherries: 'pie', strawberry: 'cake', chocolate: 'cookie', honey: 'pancakes' };

export const fixtures = {
  breadWall: {
    box: [-196, -412, 392, 412],
    draw(st, f) {
      let out = '';
      BREADS.forEach((row, r) => row.forEach((id, c) => {
        const x = -116 + c * 116, y = r ? -24 : -206;
        out += G(EM(x - 22, y - 76, 40, BG[id]) + EM(x + 22, y - 80, 40, BG[id]) + EM(x, y - 100, 42, BG[id]) +
          P(`M${x - 52},${y - 66} h104 l-10,66 h-84Z`, '#D9A066') + L(`M${x - 48},${y - 44} h96 M${x - 45},${y - 22} h90`, '#B97F45', 4) + R(x - 56, y - 72, 112, 12, 6, '#C98B5A'),
          f.hot === r * 3 + c ? 'class="a-pulse"' : '');
      }));
      return R(-186, -404, 372, 404, 18, '#C98B5A') + R(-172, -390, 344, 376, 10, '#FFF4E0') + R(-172, -206, 344, 12, 4, '#C98B5A') + R(-172, -24, 344, 12, 4, '#C98B5A') + out;
    },
    surfaces: [{ x1: -170, x2: 170, y: -404 }],
    tap(api, f, x, y) {
      const c = Math.max(0, Math.min(2, Math.floor((x + 174) / 116))), r = y < -206 ? 0 : 1;
      f.hot = r * 3 + c;
      api.sfx('pop');
      api.spawn(BREADS[r][c], f.x - 116 + c * 116, f.y + (r ? -150 : -340), { vy: -520, vx: api.rand(40, 200) });
      later(api, f, 350, () => { f.hot = -1; });
    },
  },

  ingredientBar: {
    box: [-250, -270, 500, 270],
    draw(st, f) {
      return R(-240, -150, 480, 150, 14, '#E8B777') + [-240, -144, -48, 48, 144].map((x) => R(x, -150, 48, 150, 0, '#fff', 'opacity=".2"')).join('') + R(-246, -164, 492, 20, 10, '#FFF4E0') +
        R(-236, -262, 472, 92, 14, '#C98B5A') + BINS.map(([, g], i) => { const x = -184 + i * 92; return R(x - 40, -254, 80, 76, 12, f.hot === i ? '#FFE45C' : '#FFF4E0') + EM(x - 12, -210, 30, g) + EM(x + 14, -224, 30, g); }).join('') +
        P('M-236,-262 h472 v10 h-472Z', '#fff', 'opacity=".35"');
    },
    surfaces: [{ x1: -236, x2: 236, y: -164 }],
    tap(api, f, x, y) {
      if (y > -170) return;
      const i = Math.max(0, Math.min(4, Math.floor((x + 230) / 92)));
      f.hot = i;
      api.sfx('pop');
      api.spawn(BINS[i][0], f.x - 184 + i * 92, f.y - 250, { vy: -260, vx: 0 });
      later(api, f, 320, () => { f.hot = -1; });
    },
  },

  // Tap it and it whips up a ball of dough.
  mixer: {
    box: [-116, -320, 232, 320],
    draw(st, f) {
      const on = f.on;
      return R(-100, -150, 200, 150, 14, '#F2B8A2') + R(-84, -130, 168, 110, 10, '#fff', 'opacity=".22"') + C(0, -74, 9, '#fff') + R(-108, -166, 216, 20, 10, '#FFF4E0') +
        R(-78, -184, 150, 20, 10, '#5CC4B2') + R(34, -292, 34, 112, 12, '#7FDCCB') + P('M-84,-306 h122 q30,0 30,30 v16 h-152Z', '#7FDCCB') + P('M-84,-306 h122 q30,0 30,30 h-152Z', '#fff', 'opacity=".25"') +
        C(50, -210, 9, on ? '#FFD23F' : '#fff') + R(-40, -262, 12, 30, 5, '#8D99AE') +
        G(P('M-34,-236 q-26,34 0,58 q26,-24 0,-58Z', 'none', 'stroke="#B8C0CC" stroke-width="5"') + L('M-34,-236 V-180', '#B8C0CC', 5), on ? 'class="a-flick" style="transform-origin:50% 0"' : '') +
        P('M-86,-222 h104 q0,40 -52,40 q-52,0 -52,-40Z', '#fff') + R(-90, -228, 112, 10, 5, '#DDE6EE') + P('M-70,-214 q36,22 72,0', 'none', 'stroke="#DDE6EE" stroke-width="4" stroke-linecap="round"') +
        (on ? G(C(-70, -244, 9, '#fff') + C(-2, -250, 7, '#fff') + C(-40, -256, 6, '#fff'), 'class="a-rise"') : '') + TX(0, -44, 20, 'DOUGH', '#fff');
    },
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      api.sfx('whoosh');
      setTimeout(() => api.sfx('whoosh'), 320);
      later(api, f, 900, () => { f.on = false; api.sfx('pop'); api.spawn('dough', f.x - 34, f.y - 250, { vy: -420, vx: api.rand(-200, -60) }); });
    },
  },

  // Put things on the rack and tap: dough turns into bread, butter into a croissant, an egg into a cupcake…
  bakeOven: {
    box: [-176, -340, 352, 340],
    ghostFront: true,
    draw(st, f) {
      const on = f.on;
      const back = R(-166, -330, 332, 330, 18, '#B8C0CC') + R(-166, -60, 332, 60, 14, '#8D99AE') + R(-136, -254, 272, 158, 12, '#3A2A22') +
        (on ? R(-130, -248, 260, 146, 10, '#FF7A3C', 'class="a-pulse"') + [-90, -30, 30, 90].map((x, i) => P(`M${x - 14},-106 q6,-30 14,-40 q8,10 14,40Z`, i % 2 ? '#FFD23F' : '#FF9F43', 'class="a-flick"')).join('') : '') +
        R(-136, -112, 272, 8, 4, '#8D99AE') + [-90, -30, 30, 90].map((x) => L(`M${x},-112 V-100`, '#8D99AE', 5)).join('') +
        R(-150, -316, 300, 44, 12, '#DDE6EE') + C(-116, -294, 13, '#5A6470') + C(-78, -294, 13, '#5A6470') + L('M-116,-294 v-9 M-78,-294 l7,-6', '#fff', 4) +
        R(-30, -312, 168, 36, 12, on ? '#FFE45C' : '#fff') + TX(54, -286, 24, on ? 'HOT!' : 'BAKE', on ? '#D8472B' : '#8D99AE') + EM(0, -30, 26, '🔥', on ? '' : 'opacity=".35"');
      const front = R(-140, -258, 280, 166, 14, '#BFEAFF', 'opacity=".2"') + R(-140, -258, 280, 166, 14, 'none', 'stroke="#DDE6EE" stroke-width="9"') + L('M-116,-236 L-84,-250 M-120,-208 L-66,-246', '#fff', 6, 'opacity=".6"') + R(-96, -86, 192, 13, 6.5, '#5A6470');
      return { back, front };
    },
    surfaces: [{ x1: -126, x2: 126, y: -112, behind: true, char: false }, { x1: -160, x2: 160, y: -330 }],
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      api.sfx('fire');
      later(api, f, 1800, () => {
        f.on = false;
        let n = 0;
        for (const it of api.itemsNear(f.x, f.y - 112, 150)) {
          const to = it.behind && (BAKE[it.defId] || it.def.cook);
          if (to) { api.transform(it, to); n++; }
        }
        api.sfx('ding');
        api.puff(f.x, f.y - 290, n ? ['🥐', '✨'] : ['♨️'], 4, 26);
      });
    },
  },

  // Tap to build a cake a layer at a time; tap the finished cake to take it away.
  cakeStation: {
    box: [-140, -380, 280, 380],
    init: { n: 1 },
    draw(st) {
      const n = st.n, sponge = '#F4C56A', dark = '#E0AD4F';
      let cake = '';
      if (n >= 1) cake += R(-78, -256, 156, 62, 14, sponge) + R(-78, -214, 156, 8, 4, dark);
      if (n >= 2) cake += P('M-82,-262 h164 v20 q-14,22 -28,0 q-13,26 -27,0 q-14,20 -27,0 q-14,26 -28,0 q-13,20 -27,0 q-13,22 -27,0Z', '#FF9EC4');
      if (n >= 3) cake += R(-52, -312, 104, 52, 12, sponge) + P('M-56,-318 h112 v16 q-14,18 -28,0 q-14,20 -28,0 q-14,18 -28,0 q-14,20 -28,0Z', '#fff') +
        [[-34, -282, '#FF5D6C'], [-8, -276, '#3FA9F5'], [20, -284, '#5FD068'], [40, -274, '#FFD23F'], [-60, -230, '#3FA9F5'], [-22, -226, '#FFD23F'], [18, -232, '#FF5D6C'], [56, -226, '#5FD068']].map(([x, y, c]) => R(x, y, 10, 5, 2.5, c)).join('');
      if (n >= 4) cake += [-28, 0, 28].map((x, i) => R(x - 4, -350, 8, 34, 3, ['#3FA9F5', '#FFD23F', '#FF7EB9'][i]) + G(P(`M${x - 6},-352 q6,-22 6,-22 q0,0 6,22 q-6,8 -12,0Z`, '#FF9F43'), 'class="a-flick"')).join('') + EM(-62, -272, 22, '🍓') + EM(62, -272, 22, '🍓');
      return R(-112, -150, 224, 150, 14, '#FFC2DB') + R(-96, -130, 192, 110, 10, '#fff', 'opacity=".25"') + EM(0, -76, 46, '🎂', 'opacity=".55"') + R(-120, -166, 240, 20, 10, '#fff') +
        P('M-26,-166 h52 l-10,-20 h-32Z', '#DDE6EE') + E(0, -190, 96, 11, '#fff') + E(0, -188, 96, 9, '#DDE6EE', 'opacity=".6"') + (n ? cake : '') +
        (n < 4 ? G(P('M92,-300 l34,-16 l-10,56Z', '#fff') + P('M112,-262 l4,10 l-10,-6Z', '#FF9EC4') + EM(104, -330, 22, '✨'), 'class="a-bob"') : '');
    },
    tap(api, f) {
      if (f.st.n < 4) {
        f.st.n++;
        api.sfx(f.st.n === 4 ? 'sparkle' : 'pop');
        api.puff(f.x, f.y - 280, f.st.n === 4 ? ['🎉', '✨'] : ['✨'], 5, 24);
        return;
      }
      f.st.n = 0;
      api.sfx('yay');
      api.spawn('bigcake', f.x, f.y - 280, { vy: -500, vx: api.rand(-180, 180) });
    },
  },

  // A long shop counter. `color`, `trim` and `icons` dress it for each shop.
  serveCounter: {
    box: [-340, -176, 680, 176],
    draw(st, f) {
      const c = f.p.color || '#E8B777', t = f.p.trim || '#C98B5A', icons = f.p.icons || ['🥐', '🍞', '🥨', '🧁'];
      return R(-326, -150, 652, 150, 14, c) + [-326, -252, -178, -104, -30, 44, 118, 192, 266].map((x, i) => R(x, -150, 37, 150, 0, i % 2 ? '#fff' : t, `opacity="${i % 2 ? 0.22 : 0.35}"`)).join('') +
        R(-326, -40, 652, 40, 12, t) + R(-336, -170, 672, 26, 13, '#fff') + R(-336, -150, 672, 8, 4, '#000', 'opacity=".07"') +
        [-240, -80, 80, 240].map((x, i) => C(x, -92, 26, '#fff') + EM(x, -92, 28, icons[i % icons.length])).join('');
    },
    surfaces: [{ x1: -330, x2: 330, y: -170 }],
  },
};

const pendant = (x, c) => L(`M${x},0 V64`, '#B8C0CC', 4) + P(`M${x - 40},104 q40,-70 80,0Z`, c) + E(x, 104, 40, 7, '#FFF3B0');

export const scenes = {
  bakery: {
    name: 'Bakery', icon: '🥐', width: 2880, floorY: 580, startX: 0,
    bg: () => `<defs>
        <pattern id="bkWall" width="120" height="120" patternUnits="userSpaceOnUse"><circle cx="30" cy="30" r="5" fill="#F2D9B8"/><circle cx="90" cy="90" r="5" fill="#F2D9B8"/></pattern>
        <pattern id="bkPlank" width="60" height="170" patternUnits="userSpaceOnUse"><rect x="57" width="3" height="170" fill="#000" opacity=".07"/></pattern>
        <pattern id="bkTile" width="90" height="56" patternUnits="userSpaceOnUse"><rect width="45" height="28" fill="#D9A066" opacity=".5"/><rect x="45" y="28" width="45" height="28" fill="#D9A066" opacity=".5"/></pattern>
        <radialGradient id="glowY"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></radialGradient>
      </defs>` +
      R(0, 0, 2880, 500, 0, '#FFF6E6') + R(0, 0, 2880, 500, 0, 'url(#bkWall)') + R(0, 350, 2880, 150, 0, '#E8B777') + R(0, 350, 2880, 150, 0, 'url(#bkPlank)') + R(0, 340, 2880, 14, 0, '#fff') +
      R(0, 500, 2880, 140, 0, '#FFF4E0') + R(0, 500, 2880, 140, 0, 'url(#bkTile)') + R(0, 486, 2880, 16, 0, '#C98B5A') +
      // shop sign
      R(1030, 40, 440, 130, 26, '#C98B5A') + R(1044, 54, 412, 102, 16, '#FFF4E0') + TX(1250, 124, 52, 'BAKERY', '#B5651D') + EM(1090, 104, 44, '🥐') + EM(1410, 104, 44, '🥖') +
      // chalk board
      R(1780, 70, 260, 190, 14, '#8A5A3C') + R(1794, 84, 232, 162, 8, '#3F4A3C') + TX(1910, 122, 24, 'TODAY', '#FFF4E0') + EM(1846, 170, 38, '🍞') + EM(1910, 170, 38, '🧁') + EM(1974, 170, 38, '🥧') + L('M1830,214 h160', '#FFF4E0', 4, 'opacity=".6" stroke-dasharray="10 10"') +
      // a string of wheat and a wall clock
      C(720, 150, 46, '#fff') + C(720, 150, 46, 'none', 'stroke="#C98B5A" stroke-width="8"') + L('M720,150 V120 M720,150 H742', '#5A4A6A', 5) + C(720, 150, 5, '#5A4A6A') +
      [420, 930, 1640, 2250].map((x) => pendant(x, '#F2994A')).join('') +
      // sacks of flour in the corner
      P('M2760,500 q-16,-70 10,-104 h70 q26,34 10,104Z', '#F2E2C4') + P('M2780,396 q30,-26 60,0Z', '#E0CDA8') + TX(2812, 462, 18, 'FLOUR', '#B5651D') + EM(2812, 430, 22, '🌾'),
    fixtures: [
      { id: 'win', type: 'window', x: 2600, y: 320, curtain: '#F2994A' },
      { id: 'bread', type: 'breadWall', x: 230, y: BASE },
      { id: 'bins', type: 'ingredientBar', x: 700, y: BASE },
      { id: 'mixer', type: 'mixer', x: 1090, y: BASE },
      { id: 'oven', type: 'bakeOven', x: 1400, y: BASE },
      { id: 'cake', type: 'cakeStation', x: 1730, y: BASE },
      { id: 'counter', type: 'serveCounter', x: 2220, y: BASE },
      { id: 'case', type: 'cakeCase', x: 2110, y: BASE - 170 },
      { id: 'till', type: 'register', x: 2390, y: BASE - 170 },
      { id: 'stool', type: 'stool', x: 2640, y: BASE, color: '#F2994A' },
      { id: 'tbl', type: 'cafeTable', x: 2770, y: BASE },
    ],
    items: [
      ['egg', 560, 400], ['butter', 660, 400], ['strawberry', 840, 400], ['dough', 1360, 452], ['apple', 1450, 452],
      ['croissant', 2050, 298], ['pie', 2130, 298], ['cupcake', 2190, 298], ['cake', 2060, 382], ['cookie', 2160, 382],
      ['baguette', 2290, 394], ['bread', 1400, 234], ['tea', 2740, 434], ['bagel', 2810, 434], ['basket', 930, 580], ['bag', 2530, 580],
    ],
  },
};
