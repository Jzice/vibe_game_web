// The Arcade: every game pays out tickets. Feed the tickets to the prize counter, then tap a prize that lights up.
import { R, C, E, P, L, TX, EM, G, BASE, later } from './kit.js';

const PRIZES = [['candy', 1], ['yoyo', 2], ['teddy', 3], ['robot', 4], ['unicorn', 6]];
const WEDGES = [[1, '#FF5D6C'], [2, '#FFD23F'], [1, '#5FD068'], [3, '#3FA9F5'], [1, '#A66BF0'], [2, '#FF9F43']];
const HOLES = [-112, 0, 112];
const pay = (api, x, y, n) => { for (let i = 0; i < n; i++) api.spawn('ticket', x, y, { vy: -api.rand(360, 560), vx: api.rand(-220, 220) }); };
// bank a ticket at the prize counter
function munch(api, f, e) {
  if (e.defId !== 'ticket') return false;
  const x = e.x;
  api.remove(e);
  f.st.n = Math.min(99, (f.st.n || 0) + 1);
  api.sfx('munch');
  api.puff(x, f.y - 200, ['🎟️', '✨'], 3, 22);
  api.redraw(f);
  return true;
}

export const fixtures = {
  prizeCounter: {
    box: [-340, -430, 680, 430],
    init: { n: 0 },
    draw(st, f) {
      const n = st.n || 0;
      return R(-326, -420, 652, 250, 18, '#2D3142') + R(-326, -420, 652, 40, 18, '#A66BF0') + TX(0, -391, 26, 'PRIZES', '#fff') +
        PRIZES.map(([, cost], i) => {
          const x = -248 + i * 124, ok = n >= cost;
          return G(R(x - 54, -370, 108, 184, 14, ok ? '#FFF4C9' : '#454B63') + R(x - 54, -370, 108, 184, 14, 'none', `stroke="${ok ? '#FFD23F' : '#5A6078'}" stroke-width="6"`), ok ? 'class="a-twinkle"' : '') +
            EM(x, -300, 62, ['🍬', '🪀', '🧸', '🤖', '🦄'][i], f.hot === i ? 'class="a-pulse"' : '') + R(x - 42, -238, 84, 40, 20, ok ? '#5FD068' : '#2D3142') + EM(x - 18, -218, 22, '🎟️') + TX(x + 18, -208, 26, String(cost), '#fff');
        }).join('') +
        R(-326, -150, 652, 150, 14, '#A66BF0') + [-326, -196, -66, 64, 194].map((x) => R(x, -150, 65, 150, 0, '#fff', 'opacity=".14"')).join('') + R(-336, -170, 672, 24, 12, '#fff') +
        // the ticket muncher
        R(-300, -136, 190, 116, 22, '#5FD068') + C(-240, -100, 16, '#fff') + C(-170, -100, 16, '#fff') + C(-236, -98, 7, '#2D3142') + C(-166, -98, 7, '#2D3142') +
        R(-268, -70, 126, 34, 14, '#2D3142') + P('M-262,-70 l10,12 l10,-12 l10,12 l10,-12 l10,12 l10,-12 l10,12 l10,-12 l10,12 l10,-12 l10,12 l10,-12Z', '#fff') + G(EM(-205, -30, 22, '⬆️'), 'class="a-bob"') +
        R(-70, -132, 250, 104, 18, '#1B1F4B') + EM(-18, -80, 48, '🎟️') + TX(96, -60, 60, String(n), '#FFE45C') + EM(250, -80, 54, '🎁');
    },
    surfaces: [{ x1: -330, x2: 330, y: -170, onLand(api, f, e) { munch(api, f, e); } }],
    accept(api, f, item) { return munch(api, f, item); },
    tap(api, f, x, y) {
      if (y > -180) { api.sfx('tap'); api.word(f.x - 205, f.y - 150, '🎟️ ➡️ 😋'); return; }
      const i = Math.max(0, Math.min(4, Math.floor((x + 310) / 124))), [id, cost] = PRIZES[i], cx = f.x - 248 + i * 124;
      if ((f.st.n || 0) < cost) { api.sfx('boing'); api.word(cx, f.y - 380, `${cost - (f.st.n || 0)} × 🎟️`); return; }
      f.st.n -= cost;
      f.hot = i;
      api.sfx('yay');
      api.puff(cx, f.y - 300, ['🎉', '⭐', '✨'], 8, 26);
      api.spawn(id, cx, f.y - 300, { vy: -500, vx: api.rand(-160, 160) });
      later(api, f, 500, () => { f.hot = -1; });
    },
  },

  // Tap to start, then bonk each critter that pops up: every bonk is a ticket.
  whack: {
    box: [-210, -330, 420, 330],
    draw(st, f) {
      const on = f.on;
      return R(-196, -150, 392, 150, 16, '#2FB170') + [-196, -98, 0, 98].map((x) => R(x, -150, 49, 150, 0, '#fff', 'opacity=".14"')).join('') +
        R(-180, -322, 360, 96, 18, '#FFD23F') + TX(0, -262, 44, 'BONK!', '#E0483E') + [-150, 150].map((x) => C(x, -274, 12, on ? '#FF5D6C' : '#fff', on ? 'class="a-twinkle"' : '')).join('') +
        P('M-196,-150 L-176,-232 H176 L196,-150Z', '#5FD068') + HOLES.map((x, i) => {
          const up = f.up === i, hit = f.bonk === i;
          return E(x, -186, 50, 17, '#1E6B45') + `<svg x="${x - 50}" y="-266" width="100" height="84" viewBox="${x - 50} -266 100 84">` + G(EM(x, -206, 58, hit ? '💫' : '🐹'), `style="transition:transform .12s" transform="translate(0,${up || hit ? 0 : 70})"`) + `</svg>` +
            P(`M${x - 50},-186 a50,17 0 0 0 100,0 v6 a50,17 0 0 1 -100,0Z`, '#3FA35A');
        }).join('') +
        (on ? '' : R(-84, -112, 168, 58, 18, '#fff') + TX(0, -72, 30, 'PLAY', '#2FB170')) + G(R(206 - 60, -214, 16, 70, 6, '#C98B5A') + R(206 - 82, -250, 60, 44, 12, '#FF5D6C'), on ? 'class="a-flick" style="transform-origin:50% 100%"' : 'transform="rotate(18 150 -150)"');
    },
    tap(api, f, x, y) {
      if (!f.on) {
        f.on = true; f.up = -1; f.bonk = -1;
        api.sfx('game');
        let k = 0;
        const pop = () => {
          if (api.fix(f.id) !== f) return;
          if (k++ >= 7) { f.on = false; f.up = -1; f.bonk = -1; api.sfx('yay'); api.redraw(f); return; }
          let i;
          do { i = Math.floor(Math.random() * 3); } while (i === f.up);
          f.up = i; f.bonk = -1;
          api.sfx('pop');
          api.redraw(f);
          setTimeout(pop, 1150);
        };
        setTimeout(pop, 500);
        return;
      }
      if (y > -150 || y < -290) return;
      const i = x < -56 ? 0 : x > 56 ? 2 : 1;
      if (i !== f.up) { api.sfx('tap'); return; }
      f.up = -1; f.bonk = i;
      api.sfx('squeak');
      api.puff(f.x + HOLES[i], f.y - 230, ['⭐'], 3, 24);
      pay(api, f.x + HOLES[i], f.y - 250, 1);
    },
  },

  // Tap to spin: the wheel stops on 1, 2 or 3 tickets.
  spinWheel: {
    box: [-160, -420, 320, 420],
    init: { a: 30 },
    draw(st, f) {
      const r = 128, pt = (deg, k = 1) => { const t = deg * Math.PI / 180; return `${(Math.sin(t) * r * k).toFixed(1)},${(-250 - Math.cos(t) * r * k).toFixed(1)}`; };
      const wheel = C(0, -250, r + 10, '#fff') + WEDGES.map(([n, c], i) => P(`M0,-250 L${pt(i * 60)} A${r},${r} 0 0 1 ${pt(i * 60 + 60)}Z`, c) +
        G(EM(0, -250 - r * 0.74, 22, '🎟️') + TX(0, -250 - r * 0.42, 30, String(n), '#fff'), `transform="rotate(${i * 60 + 30} 0 -250)"`)).join('') +
        [0, 60, 120, 180, 240, 300].map((d) => `<circle cx="${pt(d, 1.04).split(',')[0]}" cy="${pt(d, 1.04).split(',')[1]}" r="6" fill="#FFD23F"/>`).join('') + C(0, -250, 22, '#fff') + C(0, -250, 12, '#FF5D6C');
      return L('M-70,0 L-14,-240 M70,0 L14,-240', '#8D99AE', 14) + R(-96, -12, 192, 14, 7, '#5A6470') +
        G(wheel, f.on ? 'class="a-spin" style="animation-duration:.5s"' : `transform="rotate(${st.a} 0 -250)"`) +
        P('M-18,-404 h36 l-18,40Z', '#2D3142') + C(0, -404, 10, '#FFD23F') + (f.on ? '' : G(R(-56, -78, 112, 46, 16, '#fff') + TX(0, -46, 26, 'SPIN', '#A66BF0'), 'class="a-bob"'));
    },
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      api.sfx('zip');
      for (let i = 1; i < 6; i++) setTimeout(() => api.sfx('tick'), i * 230);
      later(api, f, 1500, () => {
        const k = Math.floor(Math.random() * 6);
        f.on = false;
        f.st.a = 360 - (k * 60 + 30);   // turns wedge k to the pointer
        api.sfx('ding');
        pay(api, f.x, f.y - 60, WEDGES[k][0]);
      });
    },
  },

  // Drop a ball through the hoop for a ticket.
  hoopShot: {
    box: [-150, -420, 300, 420],
    init: { n: 0 },
    draw: (st) => R(-136, -412, 272, 412, 18, '#FF9F43') + R(-120, -396, 240, 286, 12, '#2D3142') + R(-70, -382, 140, 96, 10, '#fff') + R(-34, -346, 68, 50, 4, 'none', 'stroke="#FF5D6C" stroke-width="5"') +
      E(0, -280, 50, 11, 'none', 'stroke="#FF5D6C" stroke-width="9"') + L('M-46,-276 L-30,-218 M-20,-272 L-14,-218 M20,-272 L14,-218 M46,-276 L30,-218 M-30,-218 H30', '#fff', 4, 'opacity=".9"') +
      P('M-120,-110 L120,-150 V-110Z', '#5A6078') + R(-120, -110, 240, 110, 0, '#E0862B') + R(-76, -92, 152, 60, 12, '#1B1F4B') + TX(-18, -50, 34, String(st.n).padStart(2, '0'), '#5FD068') + EM(44, -62, 28, '🏀') +
      R(-136, -412, 272, 26, 12, '#fff', 'opacity=".25"') + G(EM(96, -340, 26, '⬇️'), 'class="a-bob"'),
    accept(api, f, item, x, y) {
      if (!item.def.bounce || y < -420 || y > -170 || Math.abs(x) > 120) return false;
      f.st.n = (f.st.n + 1) % 100;
      api.sfx('yay');
      api.puff(f.x, f.y - 300, ['⭐', '✨'], 5, 26);
      item.x = f.x; item.y = f.y - 270;
      api.startFall(item, { vy: 240, vx: api.rand(-160, 160) });
      pay(api, f.x, f.y - 120, 1);
      return true;
    },
    tap(api, f) { api.sfx('boing'); api.word(f.x, f.y - 430, '🏀 ⬇️'); },
  },

  // Sit in the seat and tap the screen to race. There are more tickets when somebody is driving.
  racer: {
    box: [-190, -360, 380, 360],
    draw(st, f) {
      const on = f.on;
      return R(-6, -350, 180, 350, 18, '#E0483E') + R(8, -336, 152, 30, 12, '#FFD23F') + TX(84, -313, 20, 'RACE!', '#E0483E') + R(8, -296, 152, 130, 10, '#1B1F4B') +
        `<svg x="14" y="-290" width="140" height="118" viewBox="0 0 140 118">` + R(0, 0, 140, 60, 0, '#58C8F5') + P('M0,60 h140 v58 h-140Z', '#5FD068') + P('M52,60 h36 l34,58 h-104Z', '#5A6470') +
        G(L('M70,64 V116', '#fff', 5, 'stroke-dasharray="12 12"'), on ? 'class="a-flow"' : '') + G(EM(70, 92, 34, '🏎️'), on ? 'class="a-flick" style="animation-duration:.22s"' : '') + (on ? '' : TX(70, 36, 20, 'TAP!', '#fff')) + `</svg>` +
        R(-6, -150, 180, 24, 10, '#B5382F') + C(40, -196, 30, 'none', 'stroke="#2D3142" stroke-width="10"') + L('M40,-196 V-166 M14,-196 H66', '#2D3142', 7) + L('M40,-166 L60,-140', '#5A6470', 10) +
        // the driver's seat
        R(-176, -70, 160, 70, 14, '#2D3142') + R(-170, -104, 150, 40, 18, '#FF5D6C') + P('M-176,-250 q0,-26 26,-26 h34 q26,0 26,26 v170 h-86Z', '#FF5D6C') + R(-160, -258, 54, 110, 16, '#fff', 'opacity=".25"');
    },
    seats: [{ x: -90, y: -100, r: 70, happy: true }],
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      api.sfx('honk');
      setTimeout(() => api.sfx('whoosh'), 500);
      later(api, f, 1700, () => { f.on = false; api.sfx('yay'); pay(api, f.x + 84, f.y - 60, api.seated(f).length ? 2 : 1); });
    },
  },
};

const neon = (x, y, w, text, c) => R(x - w / 2, y - 34, w, 68, 34, 'none', `stroke="${c}" stroke-width="7" class="a-twinkle"`) + TX(x, y + 12, 36, text, c);

export const scenes = {
  arcade: {
    name: 'Arcade', icon: '🕹️', width: 3120, floorY: 580, startX: 0,
    bg: () => `<defs>
        <pattern id="arStars" width="150" height="130" patternUnits="userSpaceOnUse"><path d="M30,24 l5,11 l12,1 l-9,8 l3,12 l-11,-6 l-11,6 l3,-12 l-9,-8 l12,-1Z" fill="#FFD23F" opacity=".55"/><circle cx="104" cy="86" r="7" fill="#FF7EB9" opacity=".6"/><path d="M96,20 l14,8 l-14,8Z" fill="#58C8F5" opacity=".6"/><rect x="34" y="88" width="14" height="14" rx="3" fill="#5FD068" opacity=".5"/></pattern>
        <pattern id="arWall" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M0,80 L80,0" stroke="#fff" stroke-opacity=".05" stroke-width="10"/></pattern>
        <radialGradient id="glowY"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></radialGradient>
      </defs>` +
      R(0, 0, 3120, 500, 0, '#3B2A6B') + R(0, 0, 3120, 500, 0, 'url(#arWall)') + R(0, 400, 3120, 100, 0, '#2A1D52') + R(0, 392, 3120, 8, 0, '#FF7EB9') +
      R(0, 500, 3120, 140, 0, '#27306B') + R(0, 500, 3120, 140, 0, 'url(#arStars)') + R(0, 486, 3120, 16, 0, '#58C8F5') +
      neon(700, 90, 360, 'ARCADE', '#FFE45C') + neon(1700, 90, 420, 'WIN TICKETS', '#58C8F5') + neon(2460, 90, 260, '🎟️ ➜ 🎁', '#FF7EB9') +
      EM(380, 110, 54, '🕹️') + EM(1140, 100, 50, '👾') + EM(1320, 150, 40, '⭐') + EM(2180, 110, 54, '🎟️') + EM(2350, 180, 40, '🎮') + G(EM(960, 190, 40, '🚀'), 'class="a-bob"') +
      [140, 520, 900, 1280, 1660, 2040, 2420, 2800].map((x, i) => C(x, 26, 12, ['#FF5D6C', '#FFD23F', '#5FD068', '#58C8F5'][i % 4], `class="a-twinkle" style="animation-delay:-${(i * 0.27).toFixed(2)}s"`) + C(x + 190, 44, 12, ['#58C8F5', '#FF7EB9', '#FFD23F', '#5FD068'][i % 4], `class="a-twinkle" style="animation-delay:-${(i * 0.19 + 0.4).toFixed(2)}s"`)).join('') +
      L('M0,16 Q780,70 1560,16 T3120,16', '#5A4A8A', 3),
    fixtures: [
      { id: 'whack', type: 'whack', x: 260, y: BASE },
      { id: 'game1', type: 'arcade', x: 600, y: BASE, tickets: 1 },
      { id: 'game2', type: 'arcade', x: 840, y: BASE, tickets: 2, color: '#E0483E', title: 'SPACE' },
      { id: 'wheel', type: 'spinWheel', x: 1120, y: BASE },
      { id: 'hoop', type: 'hoopShot', x: 1440, y: BASE },
      { id: 'racer', type: 'racer', x: 1800, y: BASE },
      { id: 'claw', type: 'clawMachine', x: 2130, y: BASE },
      { id: 'prizes', type: 'prizeCounter', x: 2700, y: BASE },
    ],
    items: [
      ['basketball', 1300, 580], ['ball', 1590, 580], ['ticket', 2330, 580], ['ticket', 480, 580], ['coin', 720, 580],
      ['joystick', 990, 580], ['gamepad', 1620, 470], ['soda', 2000, 580], ['popcorn', 1040, 580], ['dart', 2260, 580], ['eightball', 1660, 580],
    ],
  },
};
