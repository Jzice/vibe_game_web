// The Beach: palm tree, snack hut, sun lounger, sandcastle, treasure chest, a boat and the sea.
import { R, C, E, P, L, TX, EM, G, BASE, later, phase, skyDefs, sky } from './kit.js';

const SNACKS = ['shavedice', 'soda', 'watermelon', 'hotdog'];
const SG = ['🍧', '🥤', '🍉', '🌭'];
const LOOT = ['gem', 'coin', 'coin', 'crown', 'star', 'key', 'medal', 'shell', 'gem'];

export const fixtures = {
  palm: {
    box: [-200, -460, 400, 460],
    draw(st, f) {
      const leaf = (r, c) => P('M0,0 Q70,-70 170,-20 Q90,-34 0,0Z', c, `transform="rotate(${r})"`);
      return P('M-22,0 Q-2,-180 30,-340 L62,-332 Q34,-170 26,0Z', '#C98B5A') + [-60, -130, -200, -270].map((y, i) => L(`M${-12 + i * 9},${y} q22,8 40,-2`, '#A9713F', 5)).join('') +
        G(G(leaf(-160, '#3FBF6B') + leaf(-200, '#35A85C') + leaf(-110, '#35A85C') + leaf(-60, '#3FBF6B') + leaf(-20, '#35A85C') + leaf(20, '#3FBF6B') + leaf(-240, '#3FBF6B'), 'transform="translate(46,-340)"'), f.on ? 'class="a-flick"' : 'class="a-sway"') +
        C(34, -330, 17, '#7A4B2A') + C(60, -322, 17, '#8A5A3C') + C(46, -306, 16, '#6E4630');
    },
    tap(api, f) {
      f.on = true;
      api.sfx('pop');
      api.spawn('coconut', f.x + api.rand(20, 80), f.y - 300, { vy: 0, vx: api.rand(-40, 120) });
      later(api, f, 280, () => { f.on = false; });
    },
  },

  kiosk: {
    box: [-200, -370, 400, 370],
    draw(st, f) {
      return R(-164, -260, 328, 260, 10, '#FFE9B0') + [-164, -82, 0, 82].map((x) => R(x, -260, 4, 260, 0, '#E9C877')).join('') +
        R(-134, -240, 268, 104, 10, '#7A4B2A') + R(-134, -182, 268, 8, 3, '#A9713F') + EM(-90, -206, 32, '🥥') + EM(-36, -206, 32, '🍍') + EM(20, -206, 32, '🧃') + EM(78, -206, 32, '🍦') + EM(-60, -158, 28, '🕶️') + EM(40, -158, 28, '🏐') +
        R(-180, -138, 360, 24, 12, '#C98B5A') +
        SNACKS.map((id, i) => { const x = -114 + i * 76; return R(x - 32, -100, 64, 70, 16, f.hot === i ? '#FFE45C' : '#fff') + EM(x, -66, 38, SG[i]); }).join('') +
        P('M-196,-256 L-150,-340 H150 L196,-256Z', '#27B5A5') + [-150, -50, 50].map((x) => P(`M${x},-340 h50 l${x < 0 ? -8 : x > 0 ? 24 : 8},84 h-66Z`, '#fff', 'opacity=".9"')).join('') +
        R(-70, -366, 140, 40, 14, '#FF5D6C') + TX(0, -338, 22, 'SNACKS');
    },
    surfaces: [{ x1: -176, x2: 176, y: -138 }],
    tap(api, f, x, y) {
      if (y < -110 || y > -20) return;
      const i = Math.max(0, Math.min(3, Math.floor((x + 152) / 76)));
      f.hot = i;
      api.sfx('ding');
      api.spawn(SNACKS[i], f.x - 114 + i * 76, f.y - 190, { vy: -200, vx: 0 });
      later(api, f, 350, () => { f.hot = -1; });
    },
  },

  lounger: {
    box: [-300, -350, 600, 350],
    draw: (st, f) => L('M-130,0 V-316', '#fff', 9) + P('M-286,-296 Q-130,-420 26,-296Z', '#FF5D6C') + P('M-208,-296 Q-170,-380 -130,-388 Q-90,-380 -52,-296Z', '#fff') + P('M-286,-296 q26,18 52,0 t52,0 t52,0 t52,0 t52,0 t52,0', 'none', 'stroke="#E0424F" stroke-width="5"') + C(-130, -392, 9, '#FFD23F') +
      L('M-30,0 L10,-50 M150,0 L120,-50 M-70,-40 L-30,-88', '#8D99AE', 9) + P('M-96,-128 L-28,-58 H176 q10,0 10,10 v6 H-40 L-110,-114Z', f.p.color || '#3FA9F5') + P('M40,-58 h50 v16 h-50Z M130,-58 h30 v16 h-30Z', '#fff', 'opacity=".8"'),
    surfaces: [{ x1: -30, x2: 180, y: -58 }],
    seats: [{ x: 66, y: -58, pose: 'lie', dir: 'L', r: 120, happy: false }],
  },

  sandcastle: {
    box: [-170, -250, 340, 262],
    init: { n: 2 },
    draw(st) {
      const n = st.n, s = '#F4C56A', d = '#E0AD4F', l = '#FFDD8F';
      let out = E(0, 0, 160, 16, d, 'opacity=".5"') + P('M-140,0 q140,-80 280,0Z', s);
      if (n >= 1) out += R(-90, -110, 180, 86, 8, s) + P('M-90,-110 h30 v-18 h30 v18 h30 v-18 h30 v18 h30 v-18 h30 v18Z', s) + P('M-22,-24 v-44 a22,22 0 0 1 44,0 v44Z', d) + R(-66, -90, 22, 28, 6, d) + R(44, -90, 22, 28, 6, d);
      if (n >= 2) out += R(-136, -150, 56, 130, 6, l) + R(80, -150, 56, 130, 6, l) + P('M-142,-150 l34,-44 l34,44Z M74,-150 l34,-44 l34,44Z', '#FF5D6C') + R(-118, -120, 20, 26, 8, d) + R(98, -120, 20, 26, 8, d);
      if (n >= 3) out += R(-30, -196, 60, 88, 6, l) + P('M-38,-196 l38,-44 l38,44Z', '#3FA9F5') + L('M0,-240 V-226', '#8A5A3C', 4) + P('M0,-250 l30,10 l-30,10Z', '#FF5FA2') + EM(-150, -8, 22, '🐚') + EM(150, -10, 22, '⭐') + R(-12, -176, 24, 30, 10, d);
      return out;
    },
    tap(api, f) {
      f.st.n = (f.st.n + 1) % 4;
      api.sfx(f.st.n === 3 ? 'sparkle' : f.st.n === 0 ? 'whoosh' : 'pop');
      api.puff(f.x, f.y - 100, f.st.n ? ['✨'] : ['💨'], 5, 24);
    },
  },

  chest: {
    box: [-100, -180, 200, 180],
    draw(st) {
      const body = R(-80, -78, 160, 78, 10, '#B5651D') + R(-80, -78, 160, 14, 4, '#8A4B14') + R(-62, -78, 16, 78, 0, '#FFD23F') + R(46, -78, 16, 78, 0, '#FFD23F') + R(-16, -66, 32, 30, 8, '#FFD23F') + C(0, -52, 6, '#8A4B14');
      return st.open
        ? G(E(0, -84, 70, 22, '#FFE45C'), 'class="a-pulse"') + EM(-34, -96, 30, '💎') + EM(4, -104, 32, '👑') + EM(40, -94, 28, '🪙') + P('M-84,-84 Q-84,-170 0,-170 Q84,-170 84,-84 q-84,-30 -168,0Z', '#C97A2B') + P('M-66,-90 Q-64,-150 -52,-158 M52,-158 Q64,-150 66,-90', 'none', 'stroke="#FFD23F" stroke-width="14"') + body
        : body + P('M-84,-74 Q-84,-136 0,-136 Q84,-136 84,-74Z', '#C97A2B') + P('M-62,-76 Q-60,-124 -46,-130 M46,-130 Q60,-124 62,-76', 'none', 'stroke="#FFD23F" stroke-width="15"');
    },
    tap(api, f) {
      f.st.open = !f.st.open;
      api.sfx(f.st.open ? 'open' : 'close');
      if (!f.st.open) return;
      api.sfx('sparkle');
      for (let i = 0; i < 2; i++) api.spawn(api.pick(LOOT), f.x + api.rand(-30, 30), f.y - 110, { vy: -api.rand(600, 900), vx: api.rand(-260, 260) });
    },
  },

  boat: {
    box: [-200, -300, 400, 350],
    draw() {
      const style = `class="a-boat" style="animation-delay:${phase(3.4)}"`;
      const back = G(L('M0,-40 V-280', '#8A5A3C', 10) + P('M10,-270 L136,-76 H10Z', '#fff') + P('M10,-170 L76,-170 L104,-124 H10Z', '#FF9EC4') + P('M-10,-250 L-110,-80 H-10Z', '#FFE45C') + P('M0,-290 l34,10 l-34,10Z', '#FF5FA2') +
        P('M-150,-52 H150 L140,-10 H-140Z', '#A9713F'), style);
      const front = G(P('M-176,-56 H176 Q160,28 96,30 H-96 Q-160,28 -176,-56Z', '#FF5D6C') + P('M-176,-56 H176 l-4,18 H-172Z', '#fff') + C(-70, -8, 12, '#BFEAFF') + C(0, -8, 12, '#BFEAFF') + C(70, -8, 12, '#BFEAFF') +
        C(-70, -8, 12, 'none', 'stroke="#fff" stroke-width="4"') + C(0, -8, 12, 'none', 'stroke="#fff" stroke-width="4"') + C(70, -8, 12, 'none', 'stroke="#fff" stroke-width="4"'), style);
      return { back, front };
    },
    surfaces: [{ x1: -150, x2: 150, y: -34, behind: true, char: false }],
    seats: [
      { x: -72, y: -36, tuck: true, anim: 'bob', period: 3.4, r: 70, happy: true },
      { x: 64, y: -36, tuck: true, anim: 'bob', period: 3.4, r: 70, happy: true },
    ],
    onSeat() {},
  },

  sea: {
    box: [-520, -70, 1040, 150],
    zFront: 100000,
    ghostFront: true,
    draw() {
      const back = R(-510, -50, 1020, 120, 0, '#fff', 'opacity="0"');
      const wave = (y, c, o, cls, d) => G(P(`M-560,${y} q20,-14 40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 V90 H-560Z`, c, `opacity="${o}"`), `class="${cls}" style="animation-delay:${d}s"`);
      const front = wave(-14, '#58C8F5', 0.55, 'a-wave', 0) + wave(8, '#3BA9EC', 0.6, 'a-wave', -1.3) + wave(34, '#2C93E0', 0.75, 'a-wave', -0.6);
      return { back, front };
    },
    surfaces: [
      { x1: -500, x2: 520, y: 16, floor: true, float: true, quiet: true, char: false, onLand(api, f, e) { api.sfx('splash'); api.puff(e.x, e.y - 50, ['💦'], 4, 22); } },
      { x1: -500, x2: 520, y: 50, floor: true, float: true, quiet: true, item: false, onLand(api, f, e) { api.sfx('splash'); api.puff(e.x, e.y - 90, ['💦'], 6, 26); } },
    ],
    tap(api, f, x) {
      api.sfx('splash');
      api.puff(f.x + x, f.y - 10, ['💦', '🐟', '💦'], 4, 26);
      if (Math.random() < 0.3) api.spawn(api.pick(['tropfish', 'shell', 'crab', 'octopus']), f.x + x, f.y - 20, { vy: -820, vx: api.rand(-120, 120) });
    },
  },
};

export const scenes = {
  beach: {
    name: 'Beach', icon: '🏖️', width: 2840, floorY: 580, startX: 300,
    bg: (st) => skyDefs + sky(2840, st.night, 380) +
      R(0, 340, 2840, 300, 0, 'url(#seaG)') + G(L('M200,380 h60 M520,400 h80 M900,372 h70 M1300,396 h60 M1650,380 h80 M2050,400 h60 M2400,376 h80 M2700,398 h60', '#fff', 4, 'opacity=".6"'), 'class="a-wave"') +
      E(1180, 344, 150, 26, st.night ? '#2E5E55' : '#6FCF8A') + L('M1180,330 q6,-36 -4,-58', '#8A5A3C', 6) + EM(1176, 262, 30, '🌴') + G(EM(2440, 318, 34, '⛵'), 'class="a-bob"') +
      P('M0,470 Q500,440 1000,462 Q1500,440 1760,470 Q1850,520 1900,640 H0Z', '#FFE7A8') + P('M1700,468 Q1790,480 1850,560 Q1880,600 1900,640 h-50 Q1830,560 1700,468Z', '#F4D58A') +
      P('M1760,470 Q1850,520 1900,640', 'none', 'stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"') +
      [[140, 520], [620, 600], [860, 540], [1250, 610], [1500, 530], [1680, 600], [380, 620]].map(([x, y]) => E(x, y, 36, 6, '#F4D58A')).join('') +
      // beach towel + surfboards
      P('M1180,560 h170 l26,64 h-216Z', '#A66BF0') + P('M1214,560 h34 l8,64 h-40Z M1282,560 h34 l18,64 h-40Z', '#fff', 'opacity=".7"') +
      G(P('M0,0 Q-26,-110 0,-220 Q26,-110 0,0Z', '#FF9F43') + L('M0,-10 V-210', '#fff', 5), 'transform="translate(1700,480) rotate(8)"') + G(P('M0,0 Q-26,-110 0,-220 Q26,-110 0,0Z', '#27B5A5') + L('M-14,-70 h28 M-16,-120 h32', '#fff', 6), 'transform="translate(1750,484) rotate(-6)"') +
      G(EM(700, 150, 26, '🕊️'), 'class="a-flutter" style="animation-duration:16s"'),
    fixtures: [
      { id: 'sun', type: 'sun', x: 460, y: 110 },
      { id: 'palm', type: 'palm', x: 190, y: BASE - 10 },
      { id: 'kiosk', type: 'kiosk', x: 640, y: BASE },
      { id: 'lounger', type: 'lounger', x: 1040, y: BASE },
      { id: 'castle', type: 'sandcastle', x: 1420, y: BASE - 10 },
      { id: 'chest', type: 'chest', x: 1640, y: BASE },
      { id: 'boat', type: 'boat', x: 2360, y: 572 },
      { id: 'sea', type: 'sea', x: 2400, y: 580 },
    ],
    items: [
      ['sunhat', 540, 426], ['goggles', 730, 426], ['shades', 1140, 506], ['beachball', 880, 580], ['bucket', 1260, 580],
      ['shell', 420, 580], ['shell', 1560, 580], ['starfish', 1760, 580], ['crab', 1300, 580], ['turtle', 1820, 580],
      ['ring', 2000, 620], ['octopus', 2130, 620], ['flamingo', 2640, 620], ['dolphin', 2760, 620], ['anchor', 2380, 530], ['coconut', 300, 580], ['icecream', 640, 426],
    ],
  },
};
