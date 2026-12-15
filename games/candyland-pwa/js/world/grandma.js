// Grandma & Grandpa's: a cosy living room with a fireplace, and a back garden with a hot tub.
import { R, C, E, P, L, TX, EM, G, BASE, later, phase, skyDefs, sky } from './kit.js';
import { defs, room } from './home.js';

const TREATS = ['cookie', 'cookie', 'pie', 'cupcake', 'donut', 'cookie'];
const VEG = [['carrot', '🥕'], ['tomato', '🍅'], ['corn', '🌽'], ['pumpkin', '🎃'], ['lettuce', '🥬']];

export const fixtures = {
  fireplace: {
    box: [-190, -350, 380, 350],
    init: { on: true },
    draw(st) {
      const on = st.on, brick = '#C9785A';
      let rows = '';
      for (let r = 0; r < 11; r++) for (let c = 0; c < 6; c++) rows += R(-176 + c * 62 + (r % 2) * 30 - 30, -256 + r * 24, 56, 18, 3, '#A85C42', 'opacity=".35"');
      return R(-130, -346, 260, 90, 8, '#E9D2B4') + R(-172, -262, 344, 262, 10, brick) + `<svg x="-172" y="-262" width="344" height="262" viewBox="-172 -262 344 262">${rows}</svg>` +
        P('M-104,0 V-120 Q-104,-190 0,-190 Q104,-190 104,-120 V0Z', '#3A2A22') + (on ? P('M-96,0 V-116 Q-96,-180 0,-180 Q96,-180 96,-116 V0Z', '#FF7A3C', 'opacity=".5" class="a-pulse"') : '') +
        R(-70, -26, 140, 20, 10, '#7A4B2A') + R(-50, -42, 100, 18, 9, '#8A5A3C') +
        (on ? [-40, 0, 40].map((x, i) => P(`M${x - 22},-40 q8,-${50 + i * 14} 22,-${70 + i * 10} q14,20 22,${70 + i * 10}Z`, i % 2 ? '#FFD23F' : '#FF9F43', `class="a-flick" style="animation-delay:-${i * 0.07}s"`)).join('') : '') +
        R(-186, -280, 372, 24, 8, '#8A5A3C') + R(-186, -280, 372, 8, 4, '#fff', 'opacity=".15"');
    },
    glow: (st) => (st.on ? `<ellipse cx="0" cy="-100" rx="330" ry="250" fill="url(#glowY)"/>` : ''),
    surfaces: [{ x1: -176, x2: 176, y: -280 }],
    tap(api, f) { f.st.on = !f.st.on; api.sfx(f.st.on ? 'fire' : 'click'); },
  },

  rocker: {
    box: [-110, -240, 220, 250],
    draw(st, f) {
      const c = f.p.color || '#C98B5A';
      return G(L('M-84,-8 Q0,14 84,-8', '#8A5A3C', 10) + L('M-50,-2 L-44,-100 M50,-2 L44,-100', '#8A5A3C', 9) +
        R(-48, -226, 96, 130, 22, c) + [-24, 0, 24].map((x) => R(x - 5, -210, 10, 96, 5, '#fff', 'opacity=".22"')).join('') +
        R(-58, -106, 116, 20, 10, c) + L('M-56,-140 H-70 V-100 M56,-140 H70 V-100', '#8A5A3C', 9) + R(-40, -224, 80, 34, 14, '#FF8FB1'),
        f.occ[0] ? `class="a-rock" style="transform-origin:0px 0px;animation-delay:${phase(2.8)}"` : '');
    },
    seats: [{ x: 0, y: -102, anim: 'rock', pivot: 102, period: 2.8, r: 64 }],
    onSeat() {},
  },

  grandClock: {
    box: [-84, -440, 168, 440],
    draw(st, f) {
      return R(-62, -30, 124, 30, 8, '#5E3920') + R(-54, -400, 108, 380, 14, '#8A5A3C') + P('M-62,-396 Q0,-446 62,-396Z', '#5E3920') +
        (f.on ? G(R(-20, -430, 40, 30, 6, '#FFF4E0') + EM(0, -440, 34, '🐦'), 'class="a-bob" style="animation-duration:.25s"') : R(-16, -418, 32, 24, 6, '#5E3920')) +
        C(0, -320, 42, '#FFF4E0') + C(0, -320, 42, 'none', 'stroke="#E0A63A" stroke-width="6"') + L('M0,-320 V-348 M0,-320 L18,-310', '#4A3A5E', 5) + C(0, -320, 5, '#4A3A5E') +
        R(-34, -256, 68, 190, 12, '#3A2A22') + G(L('M0,-250 V-120', '#E0A63A', 5) + C(0, -110, 20, '#FFD23F'), 'class="a-sway" style="transform-box:view-box;transform-origin:0px -250px;animation-duration:1s"');
    },
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      api.sfx('chirp');
      setTimeout(() => api.sfx('ding'), 350);
      later(api, f, 1300, () => { f.on = false; });
    },
  },

  radio: {
    box: [-66, -110, 132, 110],
    draw: (st, f) => L('M30,-70 L56,-104', '#8D99AE', 4) + C(56, -104, 5, '#FF5D6C') + R(-60, -74, 120, 74, 16, '#E0483E') + C(-26, -37, 22, '#3A2A22') + C(-26, -37, 12, '#5A4A44') +
      R(10, -58, 40, 16, 5, '#FFF4E0') + C(20, -26, 8, '#FFD23F') + C(42, -26, 8, '#FFD23F') + (f.on ? G(EM(-40, -92, 22, '🎵') + EM(0, -100, 20, '🎶'), 'class="a-bob" style="animation-duration:.4s"') : ''),
    tap(api, f) { if (f.on) return; f.on = true; api.sfx('tune'); api.puff(f.x, f.y - 90, ['🎵', '🎶'], 4, 22); later(api, f, 2000, () => { f.on = false; }); },
  },

  cookieJar: {
    box: [-54, -118, 108, 118],
    draw: (st, f) => G(P('M-40,0 Q-52,-50 -34,-84 H34 Q52,-50 40,0Z', '#8FD3FE') + EM(0, -40, 40, '🍪') + R(-36, -100, 72, 20, 10, '#C9785A') + C(0, -106, 9, '#C9785A'), f.on ? 'class="a-pulse"' : ''),
    tap(api, f) {
      f.on = true;
      api.sfx('pop');
      api.spawn(api.pick(TREATS), f.x, f.y - 110, { vy: -520, vx: api.rand(40, 240) });
      later(api, f, 320, () => { f.on = false; });
    },
  },

  hotTub: {
    box: [-260, -260, 520, 276],
    init: { on: true },
    draw(st) {
      const on = st.on;
      const steam = on ? G([-150, -60, 40, 130].map((x, i) => L(`M${x},-130 q14,-22 0,-44 q-14,-22 0,-44`, '#fff', 8, `opacity=".55" class="a-rise" style="animation-delay:-${i * 0.45}s"`)).join(''), '') : '';
      const back = R(-226, -140, 452, 120, 34, '#7A4B2A') + R(-214, -118, 428, 96, 26, '#7FD6F2') + (on ? R(-214, -118, 428, 30, 14, '#BDEEFF', 'class="a-pulse"') : '') + steam;
      let planks = '';
      for (let i = 0; i < 11; i++) planks += R(-234 + i * 42.6, -100, 4, 104, 0, '#8A5A3C', 'opacity=".6"');
      const bubbles = on ? G([-180, -130, -80, -30, 20, 70, 120, 170].map((x, i) => C(x, -116 - (i % 3) * 5, 12 + (i % 2) * 5, '#fff', 'opacity=".9"')).join(''), 'class="a-flick"') : '';
      const front = bubbles + R(-238, -104, 476, 112, 30, '#A9713F') + planks + R(-240, -66, 480, 10, 5, '#8D99AE') + R(-240, -26, 480, 10, 5, '#8D99AE') +
        R(-246, -122, 492, 26, 13, '#C98B5A') + R(-246, -122, 492, 9, 4, '#fff', 'opacity=".2"') + C(214, -70, 12, on ? '#5FD068' : '#FF5D6C') + R(-60, -12, 120, 24, 8, '#8A5A3C');
      return { back, front };
    },
    surfaces: [{ x1: -196, x2: 196, y: -104, behind: true, float: true, char: false }],
    seats: [
      { x: -132, y: -34, tuck: true, r: 66, happy: true }, { x: 0, y: -34, tuck: true, r: 66, happy: true }, { x: 132, y: -34, tuck: true, r: 66, happy: true },
    ],
    tap(api, f) { f.st.on = !f.st.on; api.sfx(f.st.on ? 'bubbles' : 'click'); if (f.st.on) api.puff(f.x, f.y - 140, ['⚪', '💧'], 6, 20); },
  },

  veggiePatch: {
    box: [-210, -150, 420, 170],
    draw(st, f) {
      return P('M-200,10 Q-200,-36 -150,-40 H150 Q200,-36 200,10Z', '#8A5A3C') + L('M-170,-14 H170', '#6E4630', 6, 'opacity=".5" stroke-dasharray="20 16"') +
        VEG.map(([id, g], i) => { const x = -152 + i * 76; return G(P(`M${x},-40 q-22,-34 -10,-62 q10,22 10,40 q0,-24 12,-46 q12,26 -12,68Z`, '#4FB85F') + EM(x, -34, 38, g), f.hot === i ? 'class="a-flick"' : 'class="a-sway"'); }).join('') +
        R(-206, -8, 412, 22, 8, '#C98B5A');
    },
    tap(api, f, x) {
      const i = Math.max(0, Math.min(4, Math.floor((x + 190) / 76)));
      f.hot = i;
      api.sfx('pop');
      api.spawn(VEG[i][0], f.x - 152 + i * 76, f.y - 70, { vy: -600, vx: api.rand(-80, 80) });
      later(api, f, 320, () => { f.hot = -1; });
    },
  },
};

const fence = (x1, x2, y) => { let o = R(x1, y + 16, x2 - x1, 10, 5, '#fff', 'opacity=".9"') + R(x1, y + 42, x2 - x1, 10, 5, '#fff', 'opacity=".9"'); for (let x = x1 + 20; x < x2; x += 78) o += R(x, y, 16, 64, 6, '#fff', 'opacity=".9"'); return o; };

export const scenes = {
  grandma: {
    name: "Grandma & Grandpa's", icon: '🏡', width: 3240, floorY: 580, startX: 420,
    bg: (st) => defs('gm') + skyDefs + room('gm', 0, 1500, '#F6E2C8', 'dots', '#D9A066', 'wood') +
      `<svg x="1500" y="0" width="1740" height="640" viewBox="0 0 1740 640">${sky(1740, st.night)}</svg>` +
      P('M1500,430 Q1800,330 2140,410 Q2500,320 2860,410 Q3080,350 3240,400 V640 H1500Z', st.night ? '#3E7F6A' : '#A8E6B0') + R(1500, 470, 1740, 170, 0, '#8FE39A') + P('M1500,524 Q2300,500 3240,524 V640 H1500Z', '#7BD98A') +
      fence(1530, 3240, 404) + E(1830, 592, 300, 24, '#D9C7A3', 'opacity=".8"') +
      // inside wall decor
      R(600, 100, 110, 130, 12, '#FFD23F') + R(612, 112, 86, 106, 6, '#FFF4E0') + EM(655, 165, 60, '👵') + R(730, 130, 90, 100, 12, '#C98B5A') + R(740, 140, 70, 80, 6, '#FFF4E0') + EM(775, 180, 46, '👴') +
      E(1010, 602, 300, 26, '#C9785A', 'opacity=".55"') + E(1010, 602, 250, 18, '#E9B08E', 'opacity=".6"') +
      // the back door
      R(1486, 0, 28, 640, 0, '#F6E7D4') + R(1390, 250, 104, 250, 12, '#fff') + R(1400, 260, 84, 240, 8, '#7FDCCB') + R(1412, 274, 60, 90, 8, '#BFEAFF') + C(1470, 392, 7, '#FFE45C') +
      TX(1442, 236, 16, 'GARDEN', '#27B5A5') + EM(3140, 500, 30, '🌼') + EM(2470, 520, 28, '🌷') + EM(1570, 540, 26, '🌸') +
      G(EM(2300, 250, 26, '🦋'), 'class="a-flutter"'),
    fixtures: [
      { id: 'fire', type: 'fireplace', x: 230, y: BASE },
      { id: 'jar', type: 'cookieJar', x: 120, y: BASE - 280 },
      { id: 'rock', type: 'rocker', x: 540, y: BASE + 2 },
      { id: 'clock', type: 'grandClock', x: 860, y: BASE },
      { id: 'win', type: 'window', x: 1070, y: 290, curtain: '#C9785A' },
      { id: 'sofa', type: 'sofa', x: 1070, y: BASE, color: '#9B7BD4' },
      { id: 'side', type: 'nightstand', x: 1326, y: BASE, color: '#F6E2C8' },
      { id: 'radio', type: 'radio', x: 1326, y: BASE - 110 },
      { id: 'sun', type: 'sun', x: 1780, y: 110 },
      { id: 'tub', type: 'hotTub', x: 1840, y: BASE },
      { id: 'bench', type: 'bench', x: 2320, y: BASE - 14 },
      { id: 'patch', type: 'veggiePatch', x: 2720, y: BASE + 4 },
      { id: 'tree', type: 'tree', x: 3060, y: BASE - 20 },
    ],
    items: [
      ['pie', 230, 284], ['tea', 320, 284], ['yarn', 640, 580], ['bookred', 1000, 472], ['specs', 1180, 472], ['bone', 760, 580],
      ['duck', 1760, 460], ['basket', 2260, 458], ['sunflower', 2500, 580], ['seedling', 2960, 580], ['ball', 2140, 580], ['teapot', 2380, 458],
    ],
  },
};
