// The Market: produce stand, grocery shelves, a freezer, a toy aisle, a trolley and the checkout.
import { R, C, E, P, L, TX, EM, G, BASE, later } from './kit.js';

const CRATES = [['watermelon', 'pineapple', 'grapes'], ['apple', 'banana', 'carrot']];
const CG = { watermelon: '🍉', pineapple: '🍍', grapes: '🍇', apple: '🍎', banana: '🍌', carrot: '🥕' };

const shelfUnit = (c, inner) => ({
  box: [-196, -400, 392, 400],
  draw: () => R(-186, -394, 372, 394, 14, c) + R(-172, -380, 344, 366, 8, inner) + [-262, -140].map((y) => R(-172, y, 344, 12, 4, c)).join('') + R(-186, -22, 372, 22, 8, c) + R(-186, -394, 372, 18, 8, '#fff', 'opacity=".25"'),
  surfaces: [{ x1: -168, x2: 168, y: -394 }, { x1: -168, x2: 168, y: -262 }, { x1: -168, x2: 168, y: -140 }, { x1: -168, x2: 168, y: -22 }],
});

export const fixtures = {
  produce: {
    box: [-206, -330, 412, 330],
    draw(st, f) {
      let crates = '';
      CRATES.forEach((row, r) => row.forEach((id, c) => {
        const x = -124 + c * 124, y = r ? -8 : -116, hot = f.hot === r * 3 + c;
        crates += G(R(x - 56, y - 76, 112, 76, 10, '#D9A066') + L(`M${x - 56},${y - 50} h112 M${x - 56},${y - 26} h112`, '#B97F45', 4) +
          EM(x - 26, y - 78, 40, CG[id]) + EM(x + 24, y - 80, 40, CG[id]) + EM(x, y - 96, 42, CG[id]), hot ? 'class="a-pulse"' : '');
      }));
      return L('M-180,0 V-300 M180,0 V-300', '#8A5A3C', 12) + R(-196, -120, 392, 14, 6, '#B97F45') + R(-196, -12, 392, 14, 6, '#B97F45') + crates +
        P('M-204,-322 h408 v30 q-34,26 -68,0 t-68,0 t-68,0 t-68,0 t-68,0 t-68,0Z', '#2FB170') + P('M-136,-292 q34,26 68,0 v-30 h-68Z M0,-292 q34,26 68,0 v-30 h-68Z M136,-292 q34,26 68,0 v-30 h-68Z', '#fff', 'opacity=".85"');
    },
    tap(api, f, x, y) {
      if (y < -250) return;
      const c = Math.max(0, Math.min(2, Math.floor((x + 186) / 124))), r = y < -116 ? 0 : 1;
      f.hot = r * 3 + c;
      api.sfx('pop');
      api.spawn(CRATES[r][c], f.x - 124 + c * 124, f.y + (r ? -100 : -210), { vy: -560, vx: api.rand(-160, 160) });
      later(api, f, 320, () => { f.hot = -1; });
    },
  },

  groceryShelf: shelfUnit('#FFB36B', '#FFF4E0'),
  toyShelf: shelfUnit('#A66BF0', '#F1E6FF'),

  freezer: {
    box: [-190, -396, 420, 396],
    draw(st) {
      const back = R(-180, -390, 360, 390, 18, '#8FD3FE') + R(-164, -374, 328, 344, 10, '#EAF8FF') + [-256, -138].map((y) => R(-164, y, 328, 10, 4, '#B9DCEA')).join('') +
        EM(-130, -350, 20, '❄️') + EM(120, -356, 18, '❄️') + R(-180, -24, 360, 24, 8, '#58C8F5');
      const front = st.open
        ? P('M180,-380 l44,14 v330 l-44,10Z', '#58C8F5') + P('M188,-360 l28,9 v296 l-28,6Z', '#DDF4FF', 'opacity=".7"')
        : R(-170, -380, 166, 352, 12, '#DDF4FF', 'opacity=".45"') + R(4, -380, 166, 352, 12, '#DDF4FF', 'opacity=".45"') + R(-170, -380, 166, 352, 12, 'none', 'stroke="#fff" stroke-width="6"') + R(4, -380, 166, 352, 12, 'none', 'stroke="#fff" stroke-width="6"') +
          R(-22, -250, 10, 90, 5, '#58C8F5') + R(12, -250, 10, 90, 5, '#58C8F5') + L('M-150,-330 L-110,-370 M-150,-290 L-80,-360 M30,-330 L70,-370', '#fff', 7, 'opacity=".8"') + EM(-88, -80, 30, '❄️') + EM(88, -300, 30, '❄️');
      return { back, front };
    },
    surfaces: [
      { x1: -170, x2: 170, y: -390 },
      { x1: -160, x2: 160, y: -256, inside: true, char: false }, { x1: -160, x2: 160, y: -138, inside: true, char: false }, { x1: -160, x2: 160, y: -26, inside: true, char: false },
    ],
    tap(api, f) { f.st.open = !f.st.open; api.sfx(f.st.open ? 'open' : 'close'); if (f.st.open) api.puff(f.x, f.y - 200, ['❄️'], 4, 22); },
  },

  trolley: {
    box: [-110, -190, 220, 190],
    draw() {
      const back = L('M-96,-170 H-70 L-52,-50 H70', '#8D99AE', 8) + P('M-64,-140 H96 L78,-58 H-50Z', '#DDE6EE', 'opacity=".5"');
      const front = P('M-64,-140 H96 L78,-58 H-50Z', 'none', 'stroke="#8D99AE" stroke-width="7" stroke-linejoin="round"') +
        L('M-56,-112 H90 M-52,-86 H84 M-30,-140 L-22,-58 M6,-140 L8,-58 M42,-140 L38,-58 M72,-140 L62,-58', '#B8C0CC', 4) +
        C(-44, -14, 14, '#3A3F4B') + C(66, -14, 14, '#3A3F4B') + C(-44, -14, 5, '#B8C0CC') + C(66, -14, 5, '#B8C0CC') + L('M-48,-50 L-44,-24 M68,-52 L66,-24', '#8D99AE', 6) + R(-108, -178, 34, 14, 7, '#FF5D6C');
      return { back, front };
    },
    ghostFront: true,
    surfaces: [{ x1: -50, x2: 84, y: -62, behind: true, char: false }],
    seats: [{ x: 16, y: -66, tuck: true, r: 60, happy: true }],
  },

  checkout: {
    box: [-270, -260, 540, 260],
    init: { n: 0 },
    draw(st, f) {
      return R(-260, -150, 520, 150, 14, '#3FA9F5') + R(-244, -130, 300, 110, 10, '#fff', 'opacity=".18"') + EM(-94, -72, 60, '🛒') +
        R(-266, -168, 380, 22, 11, '#3A3F4B') + G([...Array(12)].map((_, i) => R(-256 + i * 32, -164, 14, 14, 3, '#5A6470')).join(''), '') +
        R(112, -168, 150, 22, 11, '#DDE6EE') + L('M40,-168 V-232 H104 V-168', '#8D99AE', 10) + R(54, -236, 36, 14, 7, f.on ? '#FF5D6C' : '#5FD068', f.on ? 'class="a-pulse"' : '') +
        P('M150,-168 L162,-246 H248 L258,-168Z', '#2D3142') + R(170, -236, 72, 46, 6, '#B9F6CA') + TX(206, -204, 26, String(st.n), '#2F9A42') + EM(140, -196, 22, '🪙');
    },
    surfaces: [{
      x1: -256, x2: 104, y: -168,
      onLand(api, f, e) {
        if (e.kind !== 'item') return;
        f.st.n = Math.min(99, (f.st.n || 0) + 1);
        f.on = true;
        api.sfx('beep');
        api.puff(e.x, e.y - 70, ['💲'], 1, 26);
        api.redraw(f);
        later(api, f, 260, () => { f.on = false; });
      },
    }, { x1: 120, x2: 256, y: -168, char: false }],
    tap(api, f, x, y) {
      if (x < 130) return;
      api.sfx('cash');
      if (f.st.n > 0) api.spawn('bag', f.x + 190, f.y - 250, { vy: -300, vx: api.rand(-40, 40) });
      f.st.n = 0;
    },
  },
};

const hangSign = (x, g, c) => L(`M${x - 40},0 V60 M${x + 40},0 V60`, '#B8C0CC', 4) + R(x - 70, 56, 140, 76, 18, c) + R(x - 62, 64, 124, 60, 12, '#fff', 'opacity=".25"') + EM(x, 95, 44, g);

export const scenes = {
  market: {
    name: 'Market', icon: '🛒', width: 2760, floorY: 580, startX: 60,
    bg: () => `<defs>
        <pattern id="mkTile" width="100" height="70" patternUnits="userSpaceOnUse"><rect width="100" height="70" fill="none" stroke="#000" stroke-opacity=".07" stroke-width="3"/></pattern>
        <radialGradient id="glowY"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></radialGradient>
      </defs>` +
      R(0, 0, 2760, 500, 0, '#FFF6D9') + R(0, 150, 2760, 50, 0, '#2FB170') + R(0, 200, 2760, 10, 0, '#6FD08C') + R(0, 430, 2760, 70, 0, '#FFE9B0') +
      R(0, 500, 2760, 140, 0, '#E9F1F6') + R(0, 500, 2760, 140, 0, 'url(#mkTile)') + R(0, 486, 2760, 16, 0, '#fff') +
      hangSign(260, '🍎', '#FF5D6C') + hangSign(700, '🥫', '#FF9F43') + hangSign(1140, '🧊', '#3FA9F5') + hangSign(1570, '🧸', '#A66BF0') + hangSign(2330, '💰', '#2FB170') +
      [480, 920, 1360, 1960, 2560].map((x) => R(x - 60, 0, 120, 14, 6, '#fff') + R(x - 50, 14, 100, 10, 5, '#FFF3B0')).join('') +
      // exit doors
      R(2610, 220, 130, 280, 12, '#BFEAFF') + R(2672, 220, 6, 280, 0, '#fff') + R(2600, 206, 150, 20, 10, '#2FB170') + TX(2675, 198, 20, 'EXIT', '#2FB170'),
    fixtures: [
      { id: 'produce', type: 'produce', x: 260, y: BASE },
      { id: 'grocery', type: 'groceryShelf', x: 700, y: BASE },
      { id: 'freezer', type: 'freezer', x: 1130, y: BASE },
      { id: 'toys', type: 'toyShelf', x: 1570, y: BASE },
      { id: 'trolley', type: 'trolley', x: 1900, y: BASE + 8 },
      { id: 'till', type: 'checkout', x: 2310, y: BASE },
    ],
    items: [
      ['can', 580, 300], ['can', 640, 300], ['honey', 710, 300], ['peanuts', 770, 300], ['salt', 826, 300],
      ['bread', 580, 422], ['croissant', 650, 422], ['baguette', 720, 422], ['pretzel', 790, 422], ['bagel', 840, 422],
      ['milk', 580, 540], ['juice', 640, 540], ['cheese', 710, 540], ['egg', 770, 540], ['butter', 826, 540], ['chocolate', 700, 168],
      ['icecream', 1010, 306], ['sundae', 1080, 306], ['shavedice', 1150, 306], ['ice', 1230, 306],
      ['pizza', 1010, 424], ['fish', 1090, 424], ['dumpling', 1170, 424], ['meat', 1244, 424],
      ['corn', 1010, 536], ['broccoli', 1090, 536], ['chicken', 1170, 536], ['potato', 1244, 536],
      ['teddy', 1460, 300], ['robot', 1540, 300], ['dino', 1620, 300], ['unicorn', 1700, 300],
      ['ball', 1450, 422], ['car', 1530, 422], ['train', 1610, 422], ['yoyo', 1690, 422],
      ['puzzle', 1450, 540], ['drum', 1530, 540], ['guitar', 1620, 540], ['gift', 1700, 540], ['balloon', 1570, 150],
      ['tomato', 1890, 500], ['bag', 2500, 396], ['coin', 2120, 580],
    ],
  },
};
