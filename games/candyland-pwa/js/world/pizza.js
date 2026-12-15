// The Pizza Place: make dough, add toppings, bake it in the brick oven, then play the arcade.
import { R, C, E, P, L, TX, EM, G, BASE, later } from './kit.js';
import { TOYBOX } from '../items.js';

const TUBS = [['dough', '🫓'], ['tomato', '🍅'], ['cheese', '🧀'], ['mushroom', '🍄'], ['bellpepper', '🫑']];

export const fixtures = {
  pizzaOven: {
    box: [-200, -420, 400, 420],
    draw(st, f) {
      const on = f.on, brick = '#D8693F', dark = '#B5512C';
      let rows = '';
      for (let r = 0; r < 7; r++) for (let c = 0; c < 6; c++) rows += R(-186 + c * 64 + (r % 2) * 30 - 30, -110 + r * 16 - 6, 58, 12, 3, dark, 'opacity=".35"');
      const back = R(-60, -414, 120, 110, 10, dark) + R(-76, -420, 152, 22, 8, brick) + P('M-190,-120 Q-190,-330 0,-330 Q190,-330 190,-120Z', brick) +
        P('M-150,-124 Q-150,-280 0,-280 Q150,-280 150,-124Z', '#3A2A22') + (on ? P('M-140,-124 Q-140,-260 0,-262 Q140,-260 140,-124Z', '#FF7A3C', 'class="a-pulse"') : '') +
        [-100, -40, 30, 90].map((x, i) => P(`M${x - 16},-132 q6,-${on ? 46 : 22} 16,-${on ? 60 : 30} q10,${on ? 14 : 8} 16,${on ? 60 : 30}Z`, i % 2 ? '#FFD23F' : '#FF9F43', 'class="a-flick"')).join('') +
        R(-150, -134, 300, 12, 4, '#8D99AE');
      const front = P('M-190,-120 Q-190,-330 0,-330 Q190,-330 190,-120 h-34 Q156,-290 0,-290 Q-156,-290 -156,-120Z', brick) + P('M-176,-150 Q-170,-300 0,-312', 'none', 'stroke="#fff" stroke-opacity=".18" stroke-width="8" stroke-linecap="round"') +
        R(-196, -124, 392, 124, 12, brick) + `<svg x="-196" y="-124" width="392" height="124" viewBox="-196 -124 392 124">${rows}</svg>` + R(-200, -132, 400, 18, 8, '#F2D9B8') +
        R(-70, -84, 140, 56, 12, on ? '#FFE45C' : '#fff') + TX(0, -46, 26, on ? 'HOT!' : 'BAKE', on ? '#D8472B' : '#B5512C');
      return { back, front };
    },
    ghostFront: false,
    surfaces: [{ x1: -130, x2: 130, y: -134, behind: true, char: false }],
    tap(api, f, x, y) {
      if (f.on) return;
      f.on = true;
      api.sfx('fire');
      later(api, f, 1800, () => {
        f.on = false;
        let n = 0;
        for (const it of api.itemsNear(f.x, f.y - 134, 150)) if (it.behind && it.def.cook) { api.transform(it, it.def.cook); n++; }
        api.sfx('ding');
        api.puff(f.x, f.y - 300, n ? ['🍕', '✨'] : ['♨️'], 4, 26);
      });
    },
  },

  toppingBar: {
    box: [-250, -270, 500, 270],
    draw(st, f) {
      return R(-240, -150, 480, 150, 14, '#2FB170') + [-240, -144, -48, 48, 144].map((x, i) => R(x, -150, 48, 150, 0, '#fff', 'opacity=".16"')).join('') + R(-246, -164, 492, 20, 10, '#FFF4E0') +
        R(-236, -262, 472, 92, 14, '#B8C0CC') + TUBS.map(([id, g], i) => { const x = -184 + i * 92; return R(x - 40, -254, 80, 76, 12, f.hot === i ? '#FFE45C' : '#fff') + EM(x - 12, -210, 30, g) + EM(x + 14, -224, 30, g); }).join('') +
        P('M-236,-262 h472 v10 h-472Z', '#fff', 'opacity=".4"');
    },
    surfaces: [{ x1: -236, x2: 236, y: -164 }],
    tap(api, f, x, y) {
      if (y > -170) return;
      const i = Math.max(0, Math.min(4, Math.floor((x + 230) / 92)));
      f.hot = i;
      api.sfx('pop');
      api.spawn(TUBS[i][0], f.x - 184 + i * 92, f.y - 250, { vy: -260, vx: 0 });
      later(api, f, 320, () => { f.hot = -1; });
    },
  },

  arcade: {
    box: [-110, -380, 220, 380],
    init: { n: 0 },
    draw(st, f) {
      const on = f.on;
      const body = f.p.color || '#5B6EF5';
      return P('M-96,0 V-250 L-80,-370 H80 L96,-250 V0Z', body) + R(-80, -364, 160, 44, 10, '#FFD23F') + TX(0, -332, 24, f.p.title || 'ARCADE', body) +
        R(-74, -306, 148, 116, 10, '#1B1F4B') + `<svg x="-66" y="-298" width="132" height="100" viewBox="0 0 132 100">` +
        (on ? G(EM(30, 30, 24, '👾') + EM(70, 30, 24, '👾') + EM(110, 30, 24, '👾'), 'class="a-tvx" style="animation-duration:1.2s"') + EM(66, 80, 26, '🚀') + C(66, 56, 4, '#FFE45C', 'class="a-flick"')
          : TX(66, 44, 18, 'TAP TO', '#8FA4FF') + TX(66, 70, 22, 'PLAY', '#FFE45C')) + `</svg>` +
        P('M-96,-190 H96 L104,-150 H-104Z', '#8FA4FF') + L('M-40,-170 V-198', '#2D3142', 7) + C(-40, -202, 12, '#FF5D6C') + C(20, -172, 11, '#FFD23F') + C(54, -172, 11, '#5FD068') +
        R(-60, -120, 120, 46, 8, '#1B1F4B') + TX(0, -88, 26, String(st.n).padStart(4, '0'), '#5FD068') + R(-26, -50, 52, 30, 6, '#2D3142') + R(-6, -44, 12, 18, 3, '#FFD23F');
    },
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      api.sfx('game');
      later(api, f, 1500, () => { f.on = false; f.st.n = (f.st.n + 100 + Math.floor(Math.random() * 9) * 50) % 10000; api.sfx('yay'); api.puff(f.x, f.y - 330, ['⭐', '✨'], 5, 24);
        // in the Arcade a game pays out tickets
        for (let i = 0; i < (f.p.tickets || 0); i++) api.spawn('ticket', f.x, f.y - 40, { vy: -api.rand(380, 560), vx: api.rand(-200, 200) });
      });
    },
  },

  clawMachine: {
    box: [-120, -380, 240, 380],
    draw(st, f) {
      const on = f.on;
      return R(-110, -150, 220, 150, 14, '#FF5FA2') + R(-110, -370, 220, 44, 14, '#FF5FA2') + TX(0, -338, 24, 'PRIZES', '#fff') + R(-100, -330, 200, 184, 8, '#DFF4FF') +
        EM(-60, -176, 40, '🧸') + EM(-10, -172, 40, '🦄') + EM(40, -178, 40, '🤖') + EM(74, -170, 34, '⚽') + EM(-34, -206, 34, '🦖') + EM(20, -208, 34, '🎁') +
        G(L('M0,-330 V-270', '#8D99AE', 5) + L('M0,-270 l-16,26 M0,-270 l16,26 M0,-270 v24', '#8D99AE', 6), on ? 'class="a-bob" style="animation-duration:.3s"' : 'class="a-wave"') +
        R(-100, -330, 200, 184, 8, 'none', 'stroke="#fff" stroke-width="6"') + L('M-84,-310 L-60,-322', '#fff', 6, 'opacity=".8"') +
        R(-70, -120, 60, 60, 10, '#2D3142') + R(20, -112, 60, 22, 8, '#FFD23F') + C(50, -66, 16, on ? '#5FD068' : '#FF5D6C') + R(-80, -40, 80, 30, 6, '#2D3142');
    },
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      api.sfx('game');
      later(api, f, 1300, () => { f.on = false; api.sfx('yay'); api.spawn(api.pick(TOYBOX), f.x - 40, f.y - 40, { vy: -420, vx: api.rand(-200, -60) }); });
    },
  },
};

const lights = (x1, x2, y) => {
  let out = L(`M${x1},${y} Q${(x1 + x2) / 2},${y + 40} ${x2},${y}`, '#5A4A6A', 3);
  const n = Math.floor((x2 - x1) / 70), cols = ['#FF5D6C', '#FFD23F', '#5FD068', '#3FA9F5'];
  for (let i = 1; i < n; i++) { const t = i / n; out += C(x1 + (x2 - x1) * t, y + 80 * t * (1 - t) + 8, 9, cols[i % 4], 'class="a-twinkle" style="animation-delay:-' + (i * 0.23).toFixed(2) + 's"'); }
  return out;
};

export const scenes = {
  pizza: {
    name: 'Pizza Place', icon: '🍕', width: 2620, floorY: 580, startX: 0,
    bg: () => `<defs>
        <pattern id="pzBrick" width="80" height="40" patternUnits="userSpaceOnUse"><path d="M0,0 H80 M0,20 H80 M0,40 H80 M20,0 V20 M60,20 V40" stroke="#000" stroke-opacity=".08" stroke-width="3" fill="none"/></pattern>
        <pattern id="pzChk" width="90" height="56" patternUnits="userSpaceOnUse"><rect width="45" height="28" fill="#E0483E" opacity=".75"/><rect x="45" y="28" width="45" height="28" fill="#E0483E" opacity=".75"/></pattern>
        <radialGradient id="glowY"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></radialGradient>
      </defs>` +
      R(0, 0, 2620, 500, 0, '#FFF1DC') + R(0, 330, 2620, 170, 0, '#E58B63') + R(0, 330, 2620, 170, 0, 'url(#pzBrick)') + R(0, 320, 2620, 14, 0, '#fff') +
      R(0, 500, 2620, 140, 0, '#fff') + R(0, 500, 2620, 140, 0, 'url(#pzChk)') + R(0, 486, 2620, 16, 0, '#F2D9B8') +
      lights(0, 900, 20) + lights(900, 1800, 20) + lights(1800, 2620, 20) +
      R(540, 70, 420, 150, 24, '#2FB170') + R(554, 84, 392, 122, 14, '#fff') + TX(750, 140, 44, '🍕 PIZZA 🍕', '#E0483E') + TX(750, 186, 24, 'hot and fresh', '#2FB170') +
      R(1640, 110, 300, 190, 18, '#fff') + `<svg x="1654" y="124" width="272" height="162" viewBox="0 0 272 162">` + R(0, 0, 272, 162, 0, '#BFEAFF') + E(86, 166, 100, 50, '#8FE39A') + E(220, 170, 80, 40, '#7BD98A') + C(226, 46, 22, '#FFE45C') + `</svg>` + L('M1790,124 V286', '#fff', 10) +
      P('M1632,104 h316 v30 q-26,22 -52,0 t-52,0 t-52,0 t-52,0 t-52,0 t-56,0Z', '#E0483E') +
      [1180].map((x) => L(`M${x},0 V70`, '#8D99AE', 4) + P(`M${x - 46},116 q46,-80 92,0Z`, '#E0483E') + E(x, 116, 46, 8, '#FFF3B0')).join(''),
    fixtures: [
      { id: 'oven', type: 'pizzaOven', x: 240, y: BASE },
      { id: 'bar', type: 'toppingBar', x: 740, y: BASE },
      { id: 'cnt', type: 'counter', x: 1130, y: BASE, color: '#E0483E' },
      { id: 'till', type: 'register', x: 1130, y: BASE - 162 },
      { id: 'drinks', type: 'drinkBar', x: 1380, y: BASE },
      { id: 'chairL', type: 'chair', x: 1586, y: BASE, color: '#2FB170' },
      { id: 'table', type: 'table', x: 1788, y: BASE, cloth: '#fff' },
      { id: 'chairR', type: 'chair', x: 1990, y: BASE, color: '#E0483E' },
      { id: 'arcade', type: 'arcade', x: 2230, y: BASE },
      { id: 'claw', type: 'clawMachine', x: 2480, y: BASE },
    ],
    items: [
      ['dough', 300, 430], ['pizza', 200, 430], ['baguette', 1070, 402],
      ['pizza', 1700, 434], ['spaghetti', 1790, 434], ['salad', 1880, 434], ['soda', 1650, 434], ['plate', 1940, 434],
      ['pizzabox', 2090, 580], ['coin', 2340, 580],
    ],
  },
};
