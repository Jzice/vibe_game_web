// Speech & OT: a speech room with talking picture cards, a talk board and a
// laptop that says whatever you type, and a sensory gym with a swing, ball pit, trampoline and climbing wall.
import { R, C, E, P, L, TX, EM, G, BASE, later, phase } from './kit.js';
import { defs, room, divider } from './home.js';

const CARDS = [['🐶', 'dog'], ['🐱', 'cat'], ['🚗', 'car'], ['🍎', 'apple'], ['⚽', 'ball'], ['🦆', 'duck'], ['🐟', 'fish'], ['🌞', 'sun'], ['🏠', 'house'], ['🥛', 'milk'],
  ['👟', 'shoe'], ['🐝', 'bee'], ['🚂', 'train'], ['🍌', 'banana'], ['⭐', 'star'], ['🐸', 'frog'], ['🧸', 'bear'], ['🌙', 'moon'], ['🍪', 'cookie'], ['🚀', 'rocket']];
const TALK = [['👋', 'hello'], ['👍', 'yes'], ['👎', 'no'], ['➕', 'more'], ['🍽️', 'eat'], ['🥤', 'drink'], ['🎮', 'play'], ['🙋', 'help'], ['🛑', 'stop'], ['😀', 'happy'], ['😢', 'sad'], ['❤️', 'love you']];
const BALLS = ['#FF5D6C', '#FFD23F', '#5FD068', '#3FA9F5', '#A66BF0', '#FF9F43'];

const ballRow = (y, n, x0, step, r, seed) => { let o = ''; for (let i = 0; i < n; i++) o += C(x0 + i * step + ((i * seed) % 7) - 3, y + ((i * 5 + seed) % 9) - 4, r, BALLS[(i + seed) % 6]) + C(x0 + i * step - r * 0.3, y - r * 0.35, r * 0.22, '#fff', 'opacity=".5"'); return o; };

export const fixtures = {
  flashcards: {
    box: [-170, -350, 340, 350],
    init: { n: 0 },
    draw(st, f) {
      const [g, w] = CARDS[st.n % CARDS.length];
      return L('M-90,0 L-40,-320 M90,0 L40,-320', '#C98B5A', 11) + G(R(-150, -336, 300, 246, 24, '#FFD23F') + R(-134, -320, 268, 214, 14, '#fff') + EM(0, -238, 120, g) + TX(0, -128, 44, w, '#4A3A5E'), f.on ? 'class="a-pulse"' : '') +
        R(-150, -92, 300, 16, 8, '#B97F45') + R(96, -150, 44, 44, 22, '#5FD068') + P('M110,-138 l18,10 l-18,10Z', '#fff');
    },
    tap(api, f) {
      f.st.n = (f.st.n + 1) % CARDS.length;
      const [, w] = CARDS[f.st.n];
      f.on = true;
      api.sfx('pop');
      api.speak(w);
      api.word(f.x, f.y - 350, w);
      later(api, f, 400, () => { f.on = false; });
    },
  },

  talkBoard: {
    box: [-300, -250, 600, 262],
    draw(st, f) {
      let b = '';
      TALK.forEach(([g, w], i) => {
        const x = -230 + (i % 6) * 92, y = -176 + Math.floor(i / 6) * 104;
        b += R(x - 42, y - 46, 84, 94, 16, f.hot === i ? '#FFE45C' : '#fff') + EM(x, y - 12, 42, g) + TX(x, y + 36, 15, w, '#4A3A5E');
      });
      return R(-290, -244, 580, 236, 22, '#5B6EF5') + R(-290, -244, 580, 22, 12, '#8FA4FF') + b;
    },
    tap(api, f, x, y) {
      const c = Math.max(0, Math.min(5, Math.floor((x + 276) / 92))), r = y < -124 ? 0 : 1, i = r * 6 + c;
      f.hot = i;
      api.sfx('pop');
      api.speak(TALK[i][1]);
      api.word(f.x - 230 + c * 92, f.y - 232 + r * 104, TALK[i][1]);
      later(api, f, 500, () => { if (f.hot === i) f.hot = -1; });
    },
  },

  // A toy laptop: tap it for a big-letter keyboard that says what you type.
  // Its screen keeps the last word.
  typer: {
    box: [-84, -90, 168, 94],
    draw(st) {
      const w = String(st.w || '').replace(/[^a-z ]/g, ''), size = Math.min(30, Math.floor(168 / Math.max(w.length, 1)));
      return R(-66, -84, 132, 76, 12, '#4A3A5E') + R(-57, -75, 114, 58, 6, '#EAF4FF') +
        (w ? TX(0, -46 + size * 0.34, size, w, '#4A3A5E') : TX(-8, -36, 30, 'abc', '#B9C2DE') + G(R(22, -60, 5, 28, 2, '#FF5FA2'), 'class="a-pulse"')) +
        R(-80, -12, 160, 12, 6, '#B8C0CC') + R(-80, -12, 160, 4, 2, '#fff', 'opacity=".45"') + R(-20, -6, 40, 3, 1.5, '#4A3A5E', 'opacity=".35"');
    },
    tap(api, f) {
      api.sfx('pop');
      api.typer(f, f.st.w, (w) => { f.st.w = w; });
    },
  },

  stickerChart: {
    box: [-140, -190, 280, 200],
    init: { n: 3 },
    draw(st) {
      let s = '';
      for (let i = 0; i < 10; i++) { const x = -96 + (i % 5) * 48, y = -98 + Math.floor(i / 5) * 50; s += C(x, y, 20, '#F1ECF7') + (i < st.n ? EM(x, y, 30, '⭐') : ''); }
      return R(-130, -184, 260, 178, 18, '#FF8FC7') + R(-118, -172, 236, 154, 10, '#fff') + TX(0, -136, 22, st.n >= 10 ? 'GREAT JOB!' : 'My stars', '#FF5FA2') + s;
    },
    tap(api, f) {
      if (f.st.n >= 10) { f.st.n = 0; api.sfx('whoosh'); return; }
      f.st.n++;
      api.puff(f.x, f.y - 100, ['⭐'], 3, 24);
      if (f.st.n >= 10) { api.sfx('yay'); api.puff(f.x, f.y - 120, ['🎉', '🎊', '⭐'], 10, 28); api.speak('Great job!'); api.word(f.x, f.y - 200, 'Great job!'); }
      else api.sfx('ding');
    },
  },

  bubbleMachine: {
    box: [-80, -200, 160, 200],
    draw(st, f) {
      return R(-50, -90, 100, 90, 18, '#27B5A5') + R(-36, -74, 72, 30, 10, '#fff', 'opacity=".3"') + C(0, -30, 13, f.on ? '#FFE45C' : '#fff') + R(-18, -118, 36, 32, 8, '#1E9486') + C(0, -128, 22, 'none', 'stroke="#fff" stroke-width="6"') +
        (f.on ? G([[-30, -150, 14], [20, -160, 18], [-6, -180, 11], [40, -140, 9], [-44, -176, 8]].map(([x, y, r]) => C(x, y, r, '#DDF6FF', 'opacity=".7"') + C(x - r * 0.3, y - r * 0.3, r * 0.25, '#fff')).join(''), 'class="a-rise"') : '');
    },
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      api.sfx('bubbles');
      for (let i = 0; i < 4; i++) setTimeout(() => { if (api.fix(f.id) === f) { api.puff(f.x, f.y - 140, ['⚪', '🔵', '⚪'], 4, 20 + i * 4); api.sfx('bubbles'); } }, i * 450);
      later(api, f, 2200, () => { f.on = false; });
    },
  },

  therapySwing: {
    box: [-170, -450, 340, 450],
    draw(st, f) {
      const occ = f.occ[0];
      return R(-150, -448, 300, 20, 10, '#8D99AE') + C(0, -436, 9, '#5A6470') +
        G(L('M0,-432 L-80,-112 M0,-432 L80,-112 M0,-432 V-140', '#C9A7F5', 6) + R(-110, -116, 220, 24, 12, '#A66BF0') + R(-110, -116, 220, 9, 4, '#fff', 'opacity=".3"') + P('M-110,-104 q-12,-50 0,-60 M110,-104 q12,-50 0,-60', 'none', 'stroke="#A66BF0" stroke-width="10" stroke-linecap="round"'),
          occ ? `class="a-swing" style="transform-origin:0px -432px;animation-delay:${phase(2.6)}"` : '');
    },
    seats: [{ x: 0, y: -112, anim: 'swing', pivot: -320, period: 2.6, r: 80, happy: true }],
    onSeat() {},
  },

  therapyBall: {
    box: [-90, -160, 180, 164],
    draw(st, f) {
      const c = f.p.color || '#FF9F43';
      return E(0, 0, 60, 8, '#000', 'opacity=".1"') + G(C(0, -72, 72, c) + P('M-50,-110 q30,-26 70,-14', 'none', 'stroke="#fff" stroke-opacity=".5" stroke-width="10" stroke-linecap="round"') + L('M-70,-66 q70,26 140,0', '#fff', 5, 'opacity=".35"'),
        f.occ[0] ? `class="a-spring" style="transform-origin:0px 0px;animation-delay:${phase(1)}"` : '');
    },
    seats: [{ x: 0, y: -134, anim: 'spring', pivot: 134, period: 1, r: 64, happy: true }],
    onSeat(api, f) { if (api.seated(f).length) api.sfx('boing'); },
  },

  ballPit: {
    box: [-232, -170, 464, 184],
    draw(st, f) {
      const back = R(-220, -120, 440, 124, 30, '#8FD3FE') + ballRow(-96, 12, -190, 34, 20, 3) + ballRow(-66, 12, -196, 35, 21, 5);
      const front = G(ballRow(-58, 13, -204, 34, 21, 2) + ballRow(-34, 13, -200, 34, 21, 4), f.on ? 'class="a-flick"' : '') + R(-226, -44, 452, 52, 24, '#5B8DEF') + R(-226, -44, 452, 14, 7, '#fff', 'opacity=".25"') + TX(0, -8, 22, 'BALL PIT', '#fff');
      return { back, front };
    },
    ghostFront: true,
    surfaces: [{ x1: -196, x2: 196, y: -6, behind: true, bounce: 0.45, quiet: true }],
    tap(api, f, x) {
      f.on = true;
      api.sfx('pop');
      api.puff(f.x + x, f.y - 90, ['🔴', '🟡', '🔵', '🟢'], 5, 22);
      later(api, f, 350, () => { f.on = false; });
    },
  },

  climbWall: {
    box: [-140, -440, 280, 440],
    draw: () => R(-128, -432, 256, 432, 18, '#FFE9B0') + R(-128, -432, 256, 432, 18, 'none', 'stroke="#E9C877" stroke-width="6"') +
      [[-80, -60], [20, -90], [84, -150], [-40, -180], [-92, -250], [30, -260], [86, -330], [-30, -350], [-90, -400], [50, -410], [0, -120], [70, -40]].map(([x, y], i) => E(x, y, 20, 15, BALLS[i % 6], `transform="rotate(${i * 37} ${x} ${y})"`) + C(x - 5, y - 4, 4, '#fff', 'opacity=".5"')).join('') +
      E(0, 2, 150, 12, '#5FD068', 'opacity=".5"'),
    seats: [
      { x: -40, y: -70, pose: 'held', r: 70, happy: true }, { x: 36, y: -160, pose: 'held', r: 70, happy: true }, { x: -30, y: -250, pose: 'held', r: 70, happy: true },
    ],
  },
};

export const scenes = {
  therapy: {
    name: 'Speech & OT', icon: '🗣️', width: 2860, floorY: 580, startX: 0, rev: 2,
    // The laptop arrived in rev 2: anything left on the table where it now stands goes down to the floor.
    upgrade(st) { for (const it of st.items) if (!it.in && Math.abs(it.x - 880) < 100 && Math.abs(it.y - (BASE - 130)) < 8) it.y = 580; },
    bg: () => defs('th') + room('th', 0, 1300, '#FFE9F3', 'dots', '#E3A869', 'wood') + room('th', 1300, 1560, '#E3F0FF', 'stars', '#BDE6C9', 'chk') + divider(1300) +
      R(480, 36, 300, 60, 30, '#FF5FA2') + TX(630, 78, 30, 'SPEECH ROOM') + E(800, 602, 280, 24, '#C9A7F5', 'opacity=".6"') +
      R(1900, 36, 420, 64, 32, '#5FD068') + TX(2110, 80, 30, 'YOU CAN DO IT! 💪') +
      // floor mats
      [1340, 1620, 1900, 2180, 2460].map((x, i) => R(x, 566, 270, 30, 8, ['#FF8FB1', '#8FD3FE', '#FFD23F', '#A8E6CF', '#C9A7F5'][i], 'opacity=".75"')).join('') +
      // handprints
      [[1380, 200, '#FF5D6C'], [1440, 250, '#3FA9F5'], [1390, 300, '#5FD068'], [2360, 180, '#FFD23F'], [2420, 240, '#A66BF0']].map(([x, y, c]) => EM(x, y, 44, '🖐️', `opacity=".5"`)).join(''),
    fixtures: [
      { id: 'mirror', type: 'mirror', x: 130, y: BASE + 4 },
      { id: 'cards', type: 'flashcards', x: 400, y: BASE },
      { id: 'talk', type: 'talkBoard', x: 880, y: 372 },
      { id: 'c1', type: 'chair', x: 690, y: BASE, color: '#FF8FB1' },
      { id: 'tbl', type: 'cafeTable', x: 880, y: BASE, color: '#FFF4E0' },
      { id: 'typer', type: 'typer', x: 880, y: BASE - 130 },
      { id: 'c2', type: 'chair', x: 1070, y: BASE, color: '#8FD3FE' },
      { id: 'chart', type: 'stickerChart', x: 160, y: 250 },
      { id: 'bubbles', type: 'bubbleMachine', x: 1210, y: BASE },
      { id: 'tball', type: 'therapyBall', x: 1420, y: BASE },
      { id: 'tswing', type: 'therapySwing', x: 1680, y: BASE },
      { id: 'pit', type: 'ballPit', x: 2060, y: BASE + 6 },
      { id: 'tramp', type: 'trampoline', x: 2440, y: BASE },
      { id: 'wall', type: 'climbWall', x: 2710, y: BASE },
    ],
    items: [
      ['blocks', 1140, 580], ['puzzle', 660, 580], ['mic', 975, 434], ['headphones', 250, 580], ['wand', 560, 580], ['cards', 600, 580],
      ['teddy', 1980, 556], ['ball', 2130, 556], ['yoyo', 1300, 580], ['bookgreen', 1000, 580], ['crayon', 760, 580], ['sticker', 300, 580], ['duck', 2560, 580],
    ],
  },
};
