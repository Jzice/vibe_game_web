// The Zoo: animals you can pick up and feed, a monkey tree, a penguin pool, a safari jeep and a petting pen.
import { R, C, E, P, L, TX, EM, G, BASE, later, phase, skyDefs, sky } from './kit.js';

const FEED = [['banana', '🍌'], ['carrot', '🥕'], ['fish', '🐟'], ['peanuts', '🥜']];

export const fixtures = {
  zooGate: {
    box: [-220, -410, 440, 410],
    draw: (st, f) => R(-200, -290, 70, 290, 12, '#E8B777') + R(130, -290, 70, 290, 12, '#E8B777') + R(-192, -210, 54, 70, 10, '#7A4B2A') + R(-186, -204, 42, 34, 6, f.on ? '#FFE45C' : '#BFEAFF') + EM(-165, -160, 22, '🎟️') +
      P('M-214,-280 Q0,-420 214,-280 L214,-230 Q0,-360 -214,-230Z', '#2FB170') + TX(0, -296, 56, 'ZOO', '#fff') + EM(-150, -330, 44, '🦒') + EM(150, -326, 44, '🦁') + EM(0, -384, 40, '🐵') +
      C(-165, -300, 12, '#FFD23F') + C(165, -300, 12, '#FFD23F'),
    tap(api, f) { f.on = true; api.sfx('ding'); api.spawn('ticket', f.x - 165, f.y - 150, { vy: -300, vx: api.rand(40, 160) }); later(api, f, 400, () => { f.on = false; }); },
  },

  lionRock: {
    box: [-250, -270, 500, 270],
    draw: () => P('M-230,0 Q-240,-90 -170,-150 Q-120,-180 60,-166 Q110,-150 100,-90 L220,-86 Q250,-50 236,0Z', '#B8A48C') + P('M-150,-156 Q-60,-176 60,-160 Q84,-146 70,-126 Q-40,-140 -150,-156Z', '#D6C6AE') +
      P('M100,-90 L220,-86 Q236,-70 214,-64 L96,-70Z', '#D6C6AE') + P('M-120,0 Q-124,-76 -60,-80 Q0,-76 0,0Z', '#5E4A3A') + E(-190, -8, 46, 14, '#8FBF6A') + E(190, -6, 40, 12, '#8FBF6A') + L('M-200,-90 q20,-20 46,-22', '#A39078', 6),
    surfaces: [{ x1: -150, x2: 70, y: -162 }, { x1: 96, x2: 222, y: -84 }],
  },

  feedCart: {
    box: [-150, -330, 300, 330],
    draw(st, f) {
      return C(-80, -30, 30, '#5A4A3A') + C(-80, -30, 14, '#E8B777') + C(80, -30, 30, '#5A4A3A') + C(80, -30, 14, '#E8B777') + L('M-116,-250 V-60 M116,-250 V-60', '#8A5A3C', 9) +
        R(-130, -150, 260, 96, 14, '#FF9F43') + TX(0, -64, 20, 'FEED THE ANIMALS', '#fff') +
        FEED.map(([id, g], i) => { const x = -93 + i * 62; return R(x - 27, -142, 54, 54, 12, f.hot === i ? '#FFE45C' : '#fff') + EM(x, -115, 32, g); }).join('') +
        P('M-146,-246 Q0,-330 146,-246 v14 h-292Z', '#2FB170') + [-146, -48, 50].map((x) => P(`M${x},-232 h49 v16 a24,16 0 0 1 -49,0Z`, '#fff')).join('') + [-97, 1, 99].map((x) => P(`M${x},-232 h47 v16 a24,16 0 0 1 -47,0Z`, '#6FD08C')).join('');
    },
    tap(api, f, x, y) {
      if (y < -160 || y > -80) return;
      const i = Math.max(0, Math.min(3, Math.floor((x + 124) / 62)));
      f.hot = i;
      api.sfx('pop');
      api.spawn(FEED[i][0], f.x - 93 + i * 62, f.y - 170, { vy: -520, vx: api.rand(-160, 160) });
      later(api, f, 320, () => { f.hot = -1; });
    },
  },

  monkeyTree: {
    box: [-230, -470, 460, 470],
    draw(st, f) {
      const leaf = '#3FA35A', leaf2 = '#4FB85F';
      return P('M-34,0 q16,-120 -4,-300 h76 q-22,170 -6,300Z', '#8A5A3C') + L('M-10,-250 H-190 M30,-330 H156 M40,-200 H140', '#8A5A3C', 22) +
        G(C(-120, -350, 76, leaf) + C(100, -400, 84, leaf2) + C(0, -400, 100, leaf) + C(-40, -330, 60, leaf2) + C(170, -330, 50, leaf) + EM(-100, -380, 34, '🍌') + EM(80, -420, 34, '🍌') + EM(20, -350, 30, '🥥'), f.on ? 'class="a-flick"' : 'class="a-sway"') +
        G(L('M130,-196 V-112', '#C9A77A', 6) + C(130, -84, 34, 'none', 'stroke="#2D3142" stroke-width="16"'), f.occ[0] ? `class="a-swing" style="transform-origin:130px -196px;animation-delay:${phase(2.6)}"` : '');
    },
    surfaces: [{ x1: -196, x2: -30, y: -261 }, { x1: 24, x2: 160, y: -341 }],
    seats: [{ x: 130, y: -70, anim: 'swing', pivot: -126, period: 2.6, r: 62, happy: true }],
    onSeat() {},
    tap(api, f) {
      f.on = true;
      api.sfx('monkey');
      api.spawn('banana', f.x + api.rand(-120, 120), f.y - 320, { vy: -100, vx: api.rand(-60, 60) });
      later(api, f, 300, () => { f.on = false; });
    },
  },

  penguinPool: {
    box: [-300, -190, 600, 240],
    draw() {
      const back = P('M-280,10 L-270,-60 Q-264,-88 -230,-86 H-110 Q-84,-84 -84,-50 L-70,10Z', '#fff') + P('M-270,-60 Q-264,-88 -230,-86 H-110 Q-84,-84 -84,-50 Q-170,-70 -270,-60Z', '#DDF4FF') +
        P('M-250,-86 l30,-70 l34,50 l26,-36 l30,56Z', '#EAF8FF') + E(90, 14, 196, 40, '#3BA9EC') + E(90, 10, 184, 32, '#58C8F5') + E(40, 2, 80, 10, '#9FE4FF', 'opacity=".6"') + P('M150,-10 l30,-24 l34,20 l-20,22Z', '#fff');
      const front = G(P('M-100,10 q20,-12 40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 V44 H-100Z', '#3BA9EC', 'opacity=".6"'), 'class="a-wave"');
      return { back, front };
    },
    ghostFront: true,
    surfaces: [
      { x1: -264, x2: -94, y: -86 },
      { x1: -86, x2: 270, y: 14, floor: true, float: true, quiet: true, onLand(api, f, e) { api.sfx('splash'); api.puff(e.x, e.y - 30, ['💦'], 4, 22); } },
    ],
  },

  safariJeep: {
    box: [-230, -260, 460, 270],
    draw(st, f) {
      const g = '#6FA84A', d = '#55883A';
      const back = L('M-150,-110 V-236 H110 V-110', '#5A6470', 12) + R(-120, -150, 80, 60, 14, '#7A4B2A') + R(10, -150, 80, 60, 14, '#7A4B2A');
      const front = G(P('M-214,-34 V-96 Q-214,-118 -190,-118 H96 L160,-96 H196 Q216,-94 216,-70 V-34Z', g) + P('M-120,-118 l20,60 M-40,-118 l-16,60 M40,-118 l20,60', 'none', `stroke="${d}" stroke-width="12" stroke-linecap="round" opacity=".7"`) +
        R(196, -84, 22, 22, 8, f.on ? '#FFE45C' : '#FFF3B0') + R(-222, -50, 444, 18, 9, d) + C(-130, -28, 42, '#2D3142') + C(-130, -28, 18, '#B8C0CC') + C(120, -28, 42, '#2D3142') + C(120, -28, 18, '#B8C0CC') +
        L('M-150,-118 V-150', '#5A6470', 10) + EM(60, -84, 26, '🐾'), f.on ? 'class="a-flick"' : '');
      return { back, front };
    },
    seats: [{ x: -80, y: -84, tuck: true, r: 66, happy: true }, { x: 50, y: -84, tuck: true, r: 66, happy: true }],
    surfaces: [{ x1: -200, x2: 90, y: -118, char: false }],
    tap(api, f) { if (f.on) return; f.on = true; api.sfx('honk'); later(api, f, 500, () => { f.on = false; }); },
  },

  pettingPen: {
    box: [-270, -170, 540, 186],
    draw() {
      const back = E(0, -4, 250, 26, '#E9D59A') + R(140, -76, 96, 70, 10, '#F4D06A') + L('M140,-52 h96 M140,-28 h96', '#D9B24A', 4) + R(-230, -34, 90, 28, 8, '#8A5A3C') + R(-222, -30, 74, 12, 4, '#7FD0FF');
      let posts = '';
      for (let x = -250; x <= 250; x += 100) posts += R(x - 9, -96, 18, 104, 7, '#C98B5A');
      const front = R(-256, -74, 512, 14, 7, '#D9A066') + R(-256, -38, 512, 14, 7, '#D9A066') + posts;
      return { back, front };
    },
    ghostFront: true,
    surfaces: [{ x1: 144, x2: 232, y: -76, behind: true }, { x1: -240, x2: 240, y: -4, behind: true }],
  },
};

const acacia = (x, y, s) => G(L('M0,0 q-6,-60 10,-110', '#8A6A4A', 12) + E(10, -124, 90, 24, '#8FBF6A') + E(-30, -112, 50, 16, '#7DAE5C'), `transform="translate(${x},${y}) scale(${s})"`);

export const scenes = {
  zoo: {
    name: 'Zoo', icon: '🦁', width: 3320, floorY: 580, startX: 0,
    bg: (st) => skyDefs + sky(3320, st.night) +
      P('M0,430 Q300,330 640,410 Q980,320 1320,410 Q1700,330 2060,410 Q2400,330 2760,410 Q3060,340 3320,400 V640 H0Z', st.night ? '#3E7F6A' : '#A8E6B0') +
      R(0, 470, 3320, 170, 0, '#8FE39A') + P('M0,540 Q800,516 1660,540 Q2500,516 3320,540 V640 H0Z', '#F1DDB0') +
      // savanna
      E(700, 500, 320, 60, '#F4DC8A') + acacia(470, 490, 1) + acacia(900, 486, 0.8) +
      // jungle
      E(1460, 500, 300, 56, '#6FCF8A') + EM(1250, 470, 50, '🌿') + EM(1690, 474, 50, '🌴') +
      // ice
      E(1980, 520, 330, 60, '#DDF4FF') + P('M1760,500 l40,-90 l40,60 l30,-40 l40,70Z', '#EAF8FF') + P('M2160,500 l30,-60 l40,60Z', '#EAF8FF') +
      // barn
      R(2790, 250, 420, 240, 12, '#D8472B') + P('M2770,260 L3000,120 L3230,260Z', '#B5382B') + R(2940, 340, 120, 150, 10, '#7A2A1E') + L('M2940,340 L3060,490 M3060,340 L2940,490', '#fff', 6) + R(2950, 180, 100, 60, 10, '#FFF4E0') + TX(3000, 222, 22, 'FARM', '#D8472B') +
      [240, 1090, 2380].map((x) => L(`M${x},560 V500`, '#8A5A3C', 8) + R(x - 50, 470, 100, 40, 10, '#FFF4E0') ).join('') + EM(1090, 490, 26, '🐒') + EM(2380, 490, 26, '🐧') +
      G(EM(600, 220, 26, '🐦'), 'class="a-flutter" style="animation-duration:15s"') + G(EM(2200, 260, 24, '🦋'), 'class="a-flutter"'),
    fixtures: [
      { id: 'sun', type: 'sun', x: 520, y: 110 },
      { id: 'gate', type: 'zooGate', x: 220, y: BASE },
      { id: 'rock', type: 'lionRock', x: 700, y: BASE },
      { id: 'cart', type: 'feedCart', x: 1090, y: BASE },
      { id: 'mtree', type: 'monkeyTree', x: 1470, y: BASE - 10 },
      { id: 'pool', type: 'penguinPool', x: 1990, y: 566 },
      { id: 'jeep', type: 'safariJeep', x: 2530, y: BASE + 4 },
      { id: 'pen', type: 'pettingPen', x: 3010, y: BASE },
    ],
    items: [
      ['lion', 640, 400], ['tiger', 870, 478], ['zebra', 480, 580], ['croc', 360, 580], ['camel', 960, 580], ['giraffe', 1250, 580], ['elephant', 1720, 580],
      ['monkey', 1330, 290], ['koala', 1400, 290], ['monkey', 1540, 210], ['parrot', 1600, 210], ['gorilla', 1600, 580], ['panda', 1380, 580],
      ['penguin', 1780, 476], ['penguin', 1850, 476], ['seal', 2060, 570], ['hippo', 2180, 570], ['flamingo', 2260, 580], ['kangaroo', 2340, 580], ['snake', 2740, 580],
      ['goat', 2840, 560], ['sheep', 2940, 560], ['rabbit', 3040, 560], ['chick', 3200, 486], ['peacock', 3270, 580], ['hay', 2900, 580], ['carrot', 3100, 580],
    ],
  },
};
