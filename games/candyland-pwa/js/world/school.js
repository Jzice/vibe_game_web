// The School: a classroom with a talking blackboard, desks, a piano and an art easel.
import { R, C, E, P, L, TX, EM, G, BASE, later } from './kit.js';
import { defs, room, divider } from './home.js';

const LESSONS = [['A B C', 'A, B, C'], ['1 2 3', 'one, two, three'], ['🔺 🟦 🟡', 'triangle, square, circle'], ['2 + 2 = 4', 'two plus two is four'], ['🍎 apple', 'apple'], ['🌞 sun', 'sun'], ['G is for Gabriel', 'G is for Gabriel']];
const ART = [['🌈', '#DFF4FF'], ['🦖', '#DFF7D8'], ['🚀', '#27306B'], ['🌻', '#FFF4C9'], ['🐳', '#BFEAFF'], ['🏰', '#FFE3EF'], ['🦋', '#F1E6FF']];
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];

export const fixtures = {
  blackboard: {
    box: [-270, -250, 540, 262],
    init: { n: 0 },
    draw(st) {
      const [text] = LESSONS[st.n % LESSONS.length];
      return R(-262, -244, 524, 232, 16, '#C98B5A') + R(-246, -228, 492, 200, 8, '#2F6B4F') + R(-246, -228, 492, 200, 8, 'none', 'stroke="#fff" stroke-opacity=".12" stroke-width="3"') +
        TX(0, -112, text.length > 10 ? 44 : 64, text, '#fff') + L('M-200,-64 q20,-10 40,0 t40,0 t40,0', '#FFE45C', 5, 'opacity=".7"') +
        R(-250, -16, 500, 16, 6, '#B97F45') + R(-200, -26, 40, 10, 3, '#fff') + R(-150, -26, 30, 10, 3, '#FF9EC4') + R(150, -30, 54, 14, 4, '#8D99AE');
    },
    surfaces: [{ x1: -240, x2: 240, y: -16, char: false }],
    tap(api, f) {
      f.st.n = (f.st.n + 1) % LESSONS.length;
      api.sfx('tick');
      api.speak(LESSONS[f.st.n][1]);
    },
  },

  schoolDesk: {
    box: [-96, -200, 192, 200],
    draw(st, f) {
      const c = f.p.color || '#3FA9F5';
      const back = L('M-50,0 V-170', '#8D99AE', 9) + R(-70, -190, 44, 80, 12, c) + R(-74, -86, 96, 14, 7, c);
      const front = L('M-60,0 V-84 M70,0 V-100', '#8D99AE', 9) + R(-10, -116, 100, 18, 9, '#E8B777') + R(-10, -104, 100, 30, 6, '#D9A066') + R(24, -92, 30, 6, 3, '#B97F45');
      return { back, front };
    },
    surfaces: [{ x1: -4, x2: 86, y: -116 }],
    seats: [{ x: -26, y: -84, tuck: true, r: 62 }],
  },

  piano: {
    box: [-210, -260, 420, 260],
    draw(st, f) {
      let keys = '';
      for (let i = 0; i < 8; i++) keys += R(-176 + i * 44, -128, 42, 62, 6, f.hot === i ? '#FFE45C' : '#fff');
      for (const i of [0, 1, 3, 4, 5]) keys += R(-146 + i * 44, -128, 26, 38, 4, '#2D3142');
      return R(-196, -250, 392, 250, 16, '#7A4B2A') + R(-180, -234, 360, 86, 8, '#8A5A3C') + R(-60, -214, 120, 50, 6, '#FFF4E0') + EM(-24, -190, 26, '🎵') + EM(22, -188, 24, '🎶') +
        R(-200, -144, 400, 20, 8, '#5E3920') + R(-184, -132, 368, 70, 6, '#2D3142') + keys + R(-196, -62, 392, 62, 0, '#7A4B2A') + R(-30, -18, 22, 18, 6, '#E0A63A') + R(8, -18, 22, 18, 6, '#E0A63A');
    },
    surfaces: [{ x1: -190, x2: 190, y: -250 }],
    tap(api, f, x, y) {
      if (y < -140 || y > -56) return;
      const i = Math.max(0, Math.min(7, Math.floor((x + 176) / 44)));
      f.hot = i;
      api.note(SCALE[i]);
      api.puff(f.x - 154 + i * 44, f.y - 150, ['🎵'], 1, 22);
      later(api, f, 220, () => { if (f.hot === i) f.hot = -1; });
    },
  },

  easel: {
    box: [-130, -330, 260, 330],
    init: { n: 0 },
    draw(st) {
      const [g, bg] = ART[st.n % ART.length];
      return L('M-70,0 L-30,-310 M70,0 L30,-310 M0,-40 V-300', '#C98B5A', 11) + R(-110, -300, 220, 180, 10, '#fff') + R(-98, -288, 196, 156, 4, bg) + EM(0, -210, 96, g) +
        R(-120, -122, 240, 16, 6, '#B97F45') + C(-84, -132, 9, '#FF5D6C') + C(-60, -132, 9, '#FFD23F') + C(-36, -132, 9, '#3FA9F5');
    },
    surfaces: [{ x1: -10, x2: 114, y: -122, char: false }],
    tap(api, f) { f.st.n = (f.st.n + 1) % ART.length; api.sfx('pop'); api.puff(f.x, f.y - 210, ['🎨', '✨'], 4, 22); },
  },

  beanbag: {
    box: [-100, -120, 200, 124],
    draw: (st, f) => {
      const c = f.p.color || '#A66BF0';
      return E(0, -6, 92, 14, '#000', 'opacity=".08"') + P('M-88,-20 Q-96,-90 -30,-104 Q10,-114 50,-98 Q98,-76 88,-20 Q60,6 0,4 Q-60,6 -88,-20Z', c) + P('M-50,-70 Q0,-96 54,-66', 'none', 'stroke="#fff" stroke-opacity=".3" stroke-width="8" stroke-linecap="round"');
    },
    surfaces: [{ x1: -70, x2: 70, y: -64 }],
    seats: [{ x: 0, y: -58, r: 64 }],
  },
};

const letters = (x, y) => 'ABCDEFGHIJ'.split('').map((ch, i) => R(x + i * 62, y, 54, 54, 12, ['#FF5D6C', '#FF9F43', '#FFD23F', '#5FD068', '#3FA9F5', '#A66BF0'][i % 6]) + TX(x + 27 + i * 62, y + 39, 34, ch)).join('');

export const scenes = {
  school: {
    name: 'School', icon: '🏫', width: 2800, floorY: 580, startX: 120,
    bg: () => defs('sc') + room('sc', 0, 1720, '#FFF1C9', 'dots', '#E3A869', 'wood') + room('sc', 1720, 1080, '#D9F0FF', 'stars', '#EFE3F7', 'chk') + divider(1720) +
      letters(400, 40) + C(980, 150, 40, '#fff') + C(980, 150, 33, '#FFF4E0') + L('M980,150 V128 M980,150 H996', '#5A4A6A', 4) +
      R(1420, 90, 150, 110, 10, '#fff') + EM(1495, 145, 70, '🗺️') + E(900, 600, 300, 26, '#FF9EC4', 'opacity=".55"') +
      TX(2260, 70, 34, '♪ MUSIC  &  ART ♪', '#8FA4FF') + EM(1840, 150, 50, '🎼') + EM(2640, 150, 50, '🖌️') + E(2250, 604, 260, 22, '#8FD3FE', 'opacity=".7"'),
    fixtures: [
      { id: 'tdesk', type: 'table', x: 190, y: BASE },
      { id: 'board', type: 'blackboard', x: 640, y: 350 },
      { id: 'win', type: 'window', x: 1210, y: 300, curtain: '#FFD23F' },
      { id: 'desk1', type: 'schoolDesk', x: 640, y: BASE, color: '#3FA9F5' },
      { id: 'desk2', type: 'schoolDesk', x: 880, y: BASE, color: '#FF5D6C' },
      { id: 'desk3', type: 'schoolDesk', x: 1120, y: BASE, color: '#5FD068' },
      { id: 'bag', type: 'beanbag', x: 1350, y: BASE + 6 },
      { id: 'books', type: 'bookcase', x: 1570, y: BASE, color: '#5B6EF5' },
      { id: 'piano', type: 'piano', x: 1990, y: BASE },
      { id: 'easel', type: 'easel', x: 2340, y: BASE },
      { id: 'cubby', type: 'wardrobe', x: 2630, y: BASE, color: '#FF9F43', icons: ['🎒', '🍎'] },
    ],
    items: [
      ['apple', 110, 434], ['bell', 190, 434], ['notebook', 270, 434], ['pencil', 690, 448], ['ruler', 930, 448], ['abacus', 1170, 448],
      ['globe', 1530, 220], ['trophy', 1610, 220], ['bookred', 1510, 340], ['bookgreen', 1570, 340], ['bookblue', 1630, 340],
      ['magnifier', 1520, 444], ['scissors', 1600, 444], ['blocks', 1540, 548], ['puzzle', 1620, 548],
      ['paint', 2400, 442], ['crayon', 2180, 580], ['guitar', 1810, 580], ['drum', 2120, 310], ['trumpet', 1880, 310],
      ['backpack', 2580, 328], ['sandwich', 2680, 328], ['juice', 2580, 440], ['banana', 2680, 440], ['ball', 2600, 550], ['medal', 2680, 550],
    ],
  },
};
