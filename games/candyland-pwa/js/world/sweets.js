// The Sweet Shop: candy jars, soft-serve, a cake case, a drinks bar and a popcorn cart.
import { R, C, E, P, L, TX, EM, G, BASE, later } from './kit.js';

const JARS = [['lollipop', 'candy', 'chocolate'], ['cookie', 'donut', 'dango']];
const GUM = ['gumred', 'gumblue', 'gumyellow', 'gumgreen', 'gumpurple'];
const SOFT = ['icecream', 'sundae', 'shavedice'];
const DRINKS = [['soda', 'bubbletea'], ['juice', 'milk']];
const GLYPH = { lollipop: '🍭', candy: '🍬', chocolate: '🍫', cookie: '🍪', donut: '🍩', dango: '🍡', icecream: '🍦', sundae: '🍨', shavedice: '🍧', soda: '🥤', bubbletea: '🧋', juice: '🧃', milk: '🥛' };

export const fixtures = {
  candyShelf: {
    box: [-176, -412, 352, 412],
    draw(st, f) {
      let jars = '';
      JARS.forEach((row, r) => row.forEach((id, c) => {
        const x = -104 + c * 104, y = r ? -16 : -206;
        const hot = f.hot === r * 3 + c;
        jars += G(R(x - 40, y - 118, 80, 118, 22, '#fff', 'opacity=".55"') + R(x - 40, y - 118, 80, 118, 22, 'none', 'stroke="#fff" stroke-width="4"') +
          EM(x - 12, y - 34, 30, GLYPH[id]) + EM(x + 14, y - 42, 30, GLYPH[id]) + EM(x, y - 74, 34, GLYPH[id]) +
          R(x - 32, y - 136, 64, 22, 9, ['#FF5D6C', '#FFD23F', '#5FD068', '#3FA9F5', '#A66BF0', '#FF9F43'][r * 3 + c]) + R(x - 24, y - 110, 8, 60, 4, '#fff', 'opacity=".6"'),
          hot ? 'class="a-pulse"' : '');
      }));
      return R(-166, -404, 332, 404, 20, '#FF8FC7') + R(-152, -390, 304, 376, 10, '#FFF4E0') + R(-152, -206, 304, 12, 4, '#FF8FC7') + R(-152, -16, 304, 10, 4, '#FF8FC7') + jars;
    },
    surfaces: [{ x1: -150, x2: 150, y: -404 }],
    tap(api, f, x, y) {
      const c = Math.max(0, Math.min(2, Math.floor((x + 156) / 104))), r = y < -206 ? 0 : 1;
      f.hot = r * 3 + c;
      api.sfx('pop');
      api.spawn(JARS[r][c], f.x - 104 + c * 104, f.y + (r ? -150 : -340), { vy: -520, vx: api.rand(40, 200) });
      later(api, f, 350, () => { f.hot = -1; });
    },
  },

  gumball: {
    box: [-74, -310, 148, 310],
    draw(st, f) {
      const cols = ['#FF5D6C', '#3FA9F5', '#FFD23F', '#5FD068', '#A66BF0', '#FF9F43', '#FF7EB9'];
      let balls = '';
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4, r = 12 + (i * 7) % 44;
        balls += C((Math.cos(a) * r).toFixed(0), (-222 + Math.sin(a) * r * 0.9 + 12).toFixed(0), 11, cols[i % cols.length]);
      }
      return P('M-34,0 L-22,-110 H22 L34,0Z', '#FF5D6C') + R(-46, -12, 92, 14, 7, '#D9404E') + R(-40, -150, 80, 56, 14, '#FF5D6C') + R(-18, -124, 36, 22, 6, '#3A3F4B') + C(0, -113, 6, '#FFD23F') +
        R(-16, -86, 32, 24, 6, '#3A3F4B') + G(C(0, -216, 66, '#DDF4FF') + `<g clip-path="none">${balls}</g>` + C(0, -216, 66, 'none', 'stroke="#fff" stroke-width="6"') + P('M-40,-250 q10,-22 34,-26', 'none', 'stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"'), f.on ? 'class="a-flick"' : '') +
        R(-30, -296, 60, 20, 10, '#FF5D6C');
    },
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      api.sfx('cash');
      later(api, f, 450, () => { f.on = false; api.spawn(api.pick(GUM), f.x, f.y - 70, { vy: -260, vx: api.rand(-160, 160) }); });
    },
  },

  shopCounter: {
    box: [-340, -176, 680, 176],
    draw: () => R(-326, -150, 652, 150, 14, '#FFD9EC') + [-326, -252, -178, -104, -30, 44, 118, 192, 266].map((x, i) => R(x, -150, 37, 150, 0, i % 2 ? '#FF9EC4' : '#FFC2DB', 'opacity=".9"')).join('') +
      R(-326, -40, 652, 40, 12, '#FF8FC7') + R(-336, -170, 672, 26, 13, '#fff') + R(-336, -150, 672, 8, 4, '#F0D9E6') +
      [-240, -80, 80, 240].map((x) => G(C(x, -92, 26, '#fff') + EM(x, -92, 28, ['🍰', '🍦', '🍩', '🍭'][(x + 240) / 160]), '')).join(''),
    surfaces: [{ x1: -330, x2: 330, y: -170 }],
  },

  softServe: {
    box: [-100, -216, 200, 216],
    draw(st, f) {
      const cols = ['#FFF4E0', '#FF9EC4', '#8FD3FE'];
      return R(-92, -206, 184, 196, 20, '#A8E6CF') + R(-92, -206, 184, 44, 20, '#7FDCCB') + TX(0, -176, 20, 'ICE CREAM', '#fff') + R(-92, -14, 184, 14, 7, '#7FDCCB') +
        [-56, 0, 56].map((x, i) => R(x - 22, -150, 44, 54, 10, '#fff') + C(x, -124, 13, cols[i]) + EM(x, -124, 17, GLYPH[SOFT[i]]) +
          R(x - 7, -96, 14, 22, 5, '#8D99AE') + G(R(x - 4, -86, 8, 30, 4, '#FF5D6C') + C(x, -54, 9, '#FF5D6C'), f.hot === i ? 'transform="translate(0,10)"' : '')).join('') +
        R(-80, -34, 160, 12, 6, '#5CC4B2');
    },
    tap(api, f, x) {
      const i = Math.max(0, Math.min(2, Math.floor((x + 84) / 56)));
      f.hot = i;
      api.sfx('whoosh');
      api.spawn(SOFT[i], f.x - 56 + i * 56, f.y - 70, { vy: -80, vx: 0 });
      later(api, f, 350, () => { f.hot = -1; });
    },
  },

  cakeCase: {
    box: [-136, -186, 272, 186],
    draw() {
      const back = R(-126, -12, 252, 12, 6, '#FF8FC7') + R(-122, -176, 244, 166, 18, '#F4FBFF') + R(-122, -96, 244, 8, 3, '#D4E6EE');
      const front = P('M-126,-150 q0,-30 30,-30 h192 q30,0 30,30 v140 h-252Z', '#BFEAFF', 'opacity=".28"') + P('M-126,-150 q0,-30 30,-30 h192 q30,0 30,30 v140 h-252Z', 'none', 'stroke="#fff" stroke-width="6"') +
        L('M-100,-150 L-70,-176 M-104,-120 L-60,-162', '#fff', 6, 'opacity=".7"');
      return { back, front };
    },
    ghostFront: true,
    surfaces: [{ x1: -112, x2: 112, y: -96, behind: true, char: false }, { x1: -112, x2: 112, y: -12, behind: true, char: false }, { x1: -110, x2: 110, y: -180 }],
  },

  register: {
    box: [-80, -150, 160, 174],
    draw(st, f) {
      return (f.on ? R(-58, -6, 116, 26, 6, '#3A3F4B') + EM(-30, 6, 18, '🪙') + EM(0, 6, 18, '🪙') + EM(30, 6, 18, '💵') : '') +
        R(-68, -70, 136, 70, 12, '#5B6EF5') + R(-56, -58, 112, 26, 6, '#8FA4FF') + [-40, -14, 12, 38].map((x) => C(x, -18, 8, '#fff')).join('') +
        P('M-40,-70 L-30,-132 H44 L54,-70Z', '#3A3F4B') + R(-22, -124, 62, 40, 6, '#B9F6CA') + TX(9, -96, 20, f.on ? '$$$' : '0.00', '#2F9A42');
    },
    surfaces: [{ x1: -60, x2: 60, y: -132, char: false }],
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      api.sfx('cash');
      if (Math.random() < 0.6) api.spawn('coin', f.x, f.y - 20, { vy: -500, vx: api.rand(-160, 160) });
      later(api, f, 1100, () => { f.on = false; });
    },
  },

  drinkBar: {
    box: [-130, -376, 260, 376],
    draw(st, f) {
      let btns = '';
      DRINKS.forEach((row, r) => row.forEach((id, c) => {
        const x = -52 + c * 104, y = -300 + r * 78, hot = f.hot === r * 2 + c;
        btns += R(x - 42, y - 30, 84, 62, 16, hot ? '#FFE45C' : '#fff') + EM(x, y + 2, 38, GLYPH[id]);
      }));
      return R(-120, -150, 240, 150, 14, '#8FA4FF') + R(-104, -130, 208, 112, 10, '#fff', 'opacity=".2"') + EM(0, -74, 54, '🥤') +
        R(-126, -168, 252, 22, 11, '#fff') + R(-110, -366, 220, 200, 22, '#5B6EF5') + R(-110, -366, 220, 26, 12, '#8FA4FF') + btns +
        R(-20, -190, 40, 22, 6, '#3A3F4B') + R(-60, -176, 120, 8, 4, '#C5D3DC');
    },
    surfaces: [{ x1: -120, x2: 120, y: -168 }],
    tap(api, f, x, y) {
      if (y > -180) return;
      const c = x < 0 ? 0 : 1, r = y < -262 ? 0 : 1;
      f.hot = r * 2 + c;
      api.sfx('water');
      later(api, f, 420, () => { f.hot = -1; api.sfx('pop'); api.spawn(DRINKS[r][c], f.x + api.rand(-60, 60), f.y - 250, { vy: 0, vx: 0 }); });
    },
  },

  cafeTable: {
    box: [-116, -134, 232, 134],
    draw: (st, f) => R(-9, -120, 18, 116, 8, '#B8C0CC') + E(0, -4, 58, 9, '#B8C0CC') + R(-110, -130, 220, 18, 9, f.p.color || '#fff') + R(-110, -118, 220, 6, 3, '#000', 'opacity=".06"'),
    surfaces: [{ x1: -106, x2: 106, y: -130 }],
  },

  stool: {
    box: [-48, -112, 96, 112],
    draw: (st, f) => L('M-22,-4 L-12,-88 M22,-4 L12,-88', '#B8C0CC', 9) + L('M-18,-40 H18', '#B8C0CC', 6) + R(-44, -106, 88, 24, 12, f.p.color || '#FF5D6C') + R(-34, -102, 68, 8, 4, '#fff', 'opacity=".35"'),
    seats: [{ x: 0, y: -104, r: 56 }],
  },

  popcornCart: {
    box: [-126, -350, 252, 350],
    draw(st, f) {
      let pc = '';
      for (let i = 0; i < 22; i++) pc += C(-70 + (i * 37) % 140, -188 - (i * 23) % 70, 13, i % 3 ? '#FFF7D6' : '#FFE79A');
      return C(-70, -34, 34, '#3A3F4B') + C(-70, -34, 20, '#FFD23F') + C(70, -34, 34, '#3A3F4B') + C(70, -34, 20, '#FFD23F') +
        R(-110, -160, 220, 104, 14, '#FF5D6C') + [-110, -66, -22, 22, 66].map((x, i) => R(x, -160, 22, 104, 0, '#fff', 'opacity=".9"')).filter((_, i) => i % 1 === 0).join('') + R(-110, -160, 220, 104, 14, 'none', 'stroke="#FF5D6C" stroke-width="8"') +
        R(-36, -132, 72, 48, 10, '#FFD23F') + EM(0, -108, 34, '🍿') +
        R(-100, -290, 200, 132, 14, '#EAF8FF') + G(pc, f.on ? 'class="a-flick"' : '') + R(-100, -290, 200, 132, 14, 'none', 'stroke="#fff" stroke-width="8"') +
        P('M-124,-284 q124,-70 248,0 v10 h-248Z', '#FF5D6C') + P('M-70,-306 q14,-14 28,-22 v40Z M70,-306 q-14,-14 -28,-22 v40Z', '#fff') + C(0, -334, 10, '#FFD23F');
    },
    surfaces: [{ x1: -110, x2: 110, y: -160, char: false }],
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      for (let i = 0; i < 4; i++) setTimeout(() => api.sfx('pop'), i * 110);
      later(api, f, 480, () => { f.on = false; api.spawn('popcorn', f.x + api.rand(-40, 40), f.y - 300, { vy: -620, vx: api.rand(-220, 220) }); });
    },
  },
};

const bunting = (x1, x2, y) => {
  const cols = ['#FF5D6C', '#FFD23F', '#5FD068', '#3FA9F5', '#A66BF0', '#FF7EB9'];
  let out = L(`M${x1},${y} Q${(x1 + x2) / 2},${y + 46} ${x2},${y}`, '#fff', 4);
  const n = Math.floor((x2 - x1) / 60);
  for (let i = 1; i < n; i++) {
    const t = i / n, x = x1 + (x2 - x1) * t, yy = y + 4 * 46 * t * (1 - t) * 0.5 + 2;
    out += P(`M${x - 16},${yy} h32 l-16,34Z`, cols[i % cols.length]);
  }
  return out;
};

export const scenes = {
  sweets: {
    name: 'Sweet Shop', icon: '🍭', width: 2360, floorY: 580, startX: 120,
    bg: () => `<defs>
        <pattern id="swStripe" width="90" height="10" patternUnits="userSpaceOnUse"><rect width="45" height="10" fill="#fff" opacity=".5"/></pattern>
        <pattern id="swChk" width="90" height="56" patternUnits="userSpaceOnUse"><rect width="45" height="28" fill="#FF9EC4" opacity=".55"/><rect x="45" y="28" width="45" height="28" fill="#FF9EC4" opacity=".55"/></pattern>
        <radialGradient id="glowY"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></radialGradient>
      </defs>` +
      R(0, 0, 2360, 500, 0, '#FFE3F1') + R(0, 0, 2360, 500, 0, 'url(#swStripe)') + R(0, 380, 2360, 120, 0, '#FFC2DB') + R(0, 372, 2360, 12, 0, '#fff') +
      R(0, 500, 2360, 140, 0, '#FFF4E0') + R(0, 500, 2360, 140, 0, 'url(#swChk)') + R(0, 486, 2360, 16, 0, '#fff') +
      bunting(40, 760, 30) + bunting(760, 1500, 30) + bunting(1500, 2320, 30) +
      // menu board
      R(1030, 58, 300, 136, 16, '#5A4A6A') + R(1042, 70, 276, 112, 8, '#3A2F4A') + TX(1180, 104, 26, 'MENU', '#FFD23F') +
      EM(1080, 144, 32, '🍦') + EM(1147, 144, 32, '🍰') + EM(1213, 144, 32, '🍩') + EM(1280, 144, 32, '🧋') +
      // big window
      R(1640, 110, 380, 240, 22, '#fff') + R(1656, 126, 348, 208, 12, '#BFEAFF') + E(1740, 334, 110, 60, '#8FE39A') + E(1930, 340, 100, 54, '#7BD98A') + C(1940, 180, 26, '#FFE45C') + L('M1830,126 V334', '#fff', 10) +
      P('M1630,104 h400 v34 q-25,24 -50,0 t-50,0 t-50,0 t-50,0 t-50,0 t-50,0 t-50,0 t-50,0Z', '#FF5FA2') +
      // pendant lamps
      [640, 980, 1460, 1830].map((x) => L(`M${x},0 V64`, '#B8C0CC', 4) + P(`M${x - 40},104 q40,-70 80,0Z`, '#FFD23F') + E(x, 104, 40, 7, '#FFF3B0')).join(''),
    fixtures: [
      { id: 'jars', type: 'candyShelf', x: 240, y: BASE },
      { id: 'gum', type: 'gumball', x: 520, y: BASE },
      { id: 'counter', type: 'shopCounter', x: 980, y: BASE },
      { id: 'soft', type: 'softServe', x: 770, y: BASE - 170 },
      { id: 'cakes', type: 'cakeCase', x: 990, y: BASE - 170 },
      { id: 'till', type: 'register', x: 1220, y: BASE - 170 },
      { id: 'drinks', type: 'drinkBar', x: 1480, y: BASE },
      { id: 'stoolL', type: 'stool', x: 1700, y: BASE, color: '#FF5D6C' },
      { id: 'tbl', type: 'cafeTable', x: 1840, y: BASE },
      { id: 'stoolR', type: 'stool', x: 1980, y: BASE, color: '#3FA9F5' },
      { id: 'pop', type: 'popcornCart', x: 2200, y: BASE },
    ],
    items: [
      ['cake', 920, 298], ['pie', 1000, 298], ['cupcake', 1066, 298], ['bigcake', 940, 382], ['custard', 1050, 382],
      ['sundae', 1775, 434], ['bubbletea', 1905, 434], ['waffle', 1130, 394], ['pancakes', 1840, 434],
      ['balloon', 600, 300], ['gift', 1620, 580], ['bell', 1290, 394],
    ],
  },
};
