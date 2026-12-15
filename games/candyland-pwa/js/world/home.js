// Gabriel's house: living room + kitchen downstairs, bedroom + bathroom upstairs.
import { R, C, E, P, L, TX, EM, G, BASE, later, stars } from './kit.js';
import { TOYBOX } from '../items.js';
import { shade } from '../avatar.js';

const toggleOpen = (api, f) => { f.st.open = !f.st.open; api.sfx(f.st.open ? 'open' : 'close'); };

export const fixtures = {
  // ---------- shared bits ----------
  window: {
    box: [-128, -192, 256, 196],
    draw(st, f, env) {
      const n = env.night;
      return R(-120, -186, 240, 180, 20, '#fff') + R(-104, -170, 208, 148, 10, n ? '#27306B' : '#9EDBFF') +
        `<svg x="-104" y="-170" width="208" height="148" viewBox="0 0 208 148">` +
        (n ? stars(208, 148, 26, 11) + C(150, 44, 24, '#FFF3B0') + C(160, 38, 20, '#27306B')
          : C(154, 40, 24, '#FFE45C') + E(60, 60, 34, 14, '#fff') + E(84, 52, 24, 14, '#fff') + E(40, 120, 90, 40, '#8FE08A') + E(170, 130, 80, 36, '#6FD07A')) +
        `</svg>` + L('M0,-170 V-22 M-104,-96 H104', '#fff', 10) + R(-128, -24, 256, 18, 9, '#F6E7D4') +
        P('M-122,-188 h44 q-6,70 -34,96 q-8,40 -4,74 h-10Z', f.p.curtain || '#FF9EC4') + P('M122,-188 h-44 q6,70 34,96 q8,40 4,74 h10Z', f.p.curtain || '#FF9EC4') +
        R(-128, -196, 256, 14, 7, '#C98B5A');
    },
    tap(api) { api.toggleNight(); },
  },

  lamp: {
    box: [-70, -320, 140, 320],
    init: { on: true },
    draw(st) {
      return R(-34, -10, 68, 10, 5, '#8D99AE') + R(-5, -250, 10, 244, 5, '#B8C0CC') +
        P('M-52,-236 L-34,-312 H34 L52,-236Z', st.on ? '#FFE27A' : '#F3C9A0') + P('M-52,-236 h104 l-4,-14 h-96Z', st.on ? '#FFD23F' : '#E0AE7E') +
        L('M24,-232 v26', '#B8C0CC', 3) + C(24, -202, 5, '#FF5D6C');
    },
    glow: (st) => (st.on ? `<ellipse cx="0" cy="-200" rx="210" ry="200" fill="url(#glowY)"/>` : ''),
    tap(api, f) { f.st.on = !f.st.on; api.sfx('click'); },
  },

  tablelamp: {
    box: [-48, -112, 96, 112],
    init: { on: false },
    draw(st) {
      return R(-22, -8, 44, 8, 4, '#5B6EF5') + R(-6, -50, 12, 44, 6, '#8FA4FF') + C(0, -22, 13, '#5B6EF5') +
        P('M-38,-46 L-24,-106 H24 L38,-46Z', st.on ? '#FFE27A' : '#FFD9A8') + EM(0, -76, 22, '⭐');
    },
    glow: (st) => (st.on ? `<ellipse cx="0" cy="-76" rx="170" ry="160" fill="url(#glowY)"/>` : ''),
    tap(api, f) { f.st.on = !f.st.on; api.sfx('click'); },
  },

  door: {
    box: [-84, -276, 168, 276],
    draw(st, f) {
      const c = f.p.color || '#FF8A5C';
      return R(-78, -268, 156, 268, 14, '#fff') + R(-64, -254, 128, 254, 8, c) + R(-50, -240, 100, 96, 8, 'none', 'stroke="#fff" stroke-opacity=".5" stroke-width="5"') +
        R(-50, -128, 100, 112, 8, 'none', 'stroke="#fff" stroke-opacity=".5" stroke-width="5"') + C(44, -124, 9, '#FFE45C') +
        G(R(-46, -226, 92, 60, 14, '#fff') + EM(0, -204, 30, f.p.icon || '⬆️') + TX(0, -173, 13, f.p.label || '', '#5A4A6A'), 'class="a-bob"');
    },
    tap(api, f) { api.sfx('open'); api.goto(f.p.to); },
  },

  wallshelf: {
    box: [-112, -34, 224, 46],
    draw: (st, f) => R(-108, -24, 216, 14, 7, f.p.color || '#C98B5A') + P('M-84,-10 l10,20 h8 l-6,-20Z M84,-10 l-10,20 h-8 l6,-20Z', '#A9713F'),
    surfaces: [{ x1: -104, x2: 104, y: -24 }],
  },

  picture: {
    box: [-64, -112, 128, 112],
    init: { n: 0 },
    draw(st, f) {
      const arts = f.p.arts || ['🌈', '🚀', '🦖', '🐳', '🍭', '⚽'];
      const bgs = ['#DFF4FF', '#27306B', '#DFF7D8', '#BFEAFF', '#FFE3EF', '#E3F6C9'];
      return L('M-30,-104 L0,-112 L30,-104', '#B8C0CC', 3) + R(-58, -104, 116, 100, 12, '#FFD23F') + R(-46, -92, 92, 76, 6, bgs[st.n % bgs.length]) + EM(0, -54, 50, arts[st.n % arts.length]);
    },
    tap(api, f) { f.st.n = (f.st.n + 1) % 6; api.sfx('pop'); },
  },

  toybox: {
    box: [-86, -150, 172, 150],
    draw(st, f) {
      const c = f.p.color || '#5B6EF5';
      const lid = f.open
        ? P('M-80,-92 L-70,-146 H70 L80,-92Z', '#FFD23F') + EM(-30, -112, 30, '🧸') + EM(26, -116, 28, '🚀')
        : R(-80, -112, 160, 26, 12, '#FFD23F');
      return lid + R(-74, -92, 148, 92, 14, c) + R(-74, -92, 148, 16, 6, '#fff', 'opacity=".25"') + EM(0, -42, 44, '⭐') + R(-14, -98, 28, 20, 6, '#FF5D6C');
    },
    surfaces: [{ x1: -72, x2: 72, y: -112 }],
    tap(api, f) {
      f.open = true;
      api.sfx('pop');
      api.spawn(api.pick(f.p.loot || TOYBOX), f.x + api.rand(-20, 20), f.y - 130, { vy: -900, vx: api.rand(-220, 220) });
      later(api, f, 500, () => { f.open = false; });
    },
  },

  // ---------- living room ----------
  sofa: {
    box: [-212, -196, 424, 200],
    draw(st, f) {
      const c = f.p.color || '#FF7E9D', d = shade(c, -0.14), l = shade(c, 0.22);
      return R(-176, -12, 22, 14, 5, '#8A5A3C') + R(154, -12, 22, 14, 5, '#8A5A3C') +
        R(-180, -192, 360, 150, 36, c) + R(-166, -178, 160, 96, 22, l) + R(6, -178, 160, 96, 22, l) +
        R(-186, -96, 372, 66, 20, d) + R(-176, -104, 172, 40, 16, l) + R(4, -104, 172, 40, 16, l) +
        R(-208, -134, 46, 124, 22, c) + R(162, -134, 46, 124, 22, c) + R(-186, -34, 372, 24, 10, d);
    },
    surfaces: [{ x1: -160, x2: 160, y: -92 }, { x1: -208, x2: -162, y: -134, char: false }, { x1: 162, x2: 208, y: -134, char: false }],
    seats: [{ x: -108, y: -90, r: 52 }, { x: 0, y: -90, r: 52 }, { x: 108, y: -90, r: 52 }],
  },

  tv: {
    box: [-150, -262, 300, 262],
    init: { ch: 1 },
    draw(st) {
      const shows = [
        R(0, 0, 224, 126, 0, '#20222b') + L('M20,100 L70,20', '#fff', 10, 'opacity=".06"'),
        R(0, 0, 224, 126, 0, '#8FD3FE') + C(180, 30, 18, '#FFE45C') + E(60, 130, 120, 50, '#7BD67F') + E(190, 136, 100, 44, '#5FC46A') + G(EM(0, 86, 34, '🐰'), 'class="a-tvx"'),
        R(0, 0, 224, 126, 0, '#2F7FD6') + G(EM(0, 50, 34, '🐠') + EM(-70, 90, 26, '🐟'), 'class="a-tvx"') + EM(190, 104, 26, '🌿') + C(40, 30, 5, '#fff', 'opacity=".5"') + C(120, 60, 4, '#fff', 'opacity=".5"'),
        R(0, 0, 224, 126, 0, '#1B1F4B') + stars(224, 126, 18, 5) + G(EM(112, 64, 44, '🚀'), 'class="a-bob"') + EM(40, 34, 22, '🪐'),
        R(0, 0, 224, 126, 0, '#FFB3D1') + G(EM(60, 60, 36, '🎵'), 'class="a-bob"') + G(EM(150, 70, 40, '🎶'), 'class="a-bob" style="animation-delay:-.6s"'),
      ];
      return R(-146, -100, 292, 100, 14, '#C98B5A') + R(-132, -84, 126, 68, 8, '#E0A873') + R(6, -84, 126, 68, 8, '#E0A873') + C(-69, -50, 6, '#fff') + C(69, -50, 6, '#fff') +
        R(-30, -114, 60, 16, 4, '#3A3F4B') + R(-124, -252, 248, 142, 14, '#3A3F4B') +
        `<svg x="-112" y="-240" width="224" height="118" viewBox="0 0 224 126" preserveAspectRatio="none">${shows[st.ch % shows.length]}</svg>` +
        C(110, -116, 3, st.ch ? '#5FD068' : '#FF5D6C');
    },
    surfaces: [{ x1: -120, x2: 120, y: -252 }],
    tap(api, f, x, y) { f.st.ch = (f.st.ch + 1) % 5; api.sfx(f.st.ch ? 'beep' : 'click'); },
  },

  bookcase: {
    box: [-104, -346, 208, 346],
    draw: (st, f) => {
      const c = f.p.color || '#C98B5A';
      return R(-100, -340, 200, 340, 12, c) + R(-86, -326, 172, 312, 6, '#F6E0C4') +
        [-222, -118, -14].map((y) => R(-86, y, 172, 10, 3, c)).join('');
    },
    surfaces: [{ x1: -84, x2: 84, y: -340 }, { x1: -84, x2: 84, y: -222 }, { x1: -84, x2: 84, y: -118 }, { x1: -84, x2: 84, y: -14 }],
  },

  // ---------- kitchen ----------
  fridge: {
    box: [-112, -372, 284, 372],
    draw(st) {
      const c = '#7FDCCB', d = '#5CC4B2';
      const back = R(-92, -8, 30, 8, 3, '#5A6470') + R(62, -8, 30, 8, 3, '#5A6470') + R(-106, -368, 212, 362, 24, c) +
        R(-92, -354, 184, 334, 12, '#F2FBFF') + [-238, -128].map((y) => R(-92, y, 184, 8, 3, '#B9DCEA')).join('') + R(-92, -354, 184, 18, 8, '#FFF7C2', 'opacity=".9"');
      const front = st.open
        ? P('M106,-360 l58,16 v322 l-58,10Z', d) + P('M114,-340 l40,10 v60 l-40,-4Z M114,-230 l40,4 v60 l-40,0Z M114,-120 l40,0 v60 l-40,6Z', '#F2FBFF', 'opacity=".7"')
        : R(-106, -368, 212, 362, 24, c) + R(-106, -256, 212, 6, 3, d) + R(72, -236, 14, 96, 7, '#fff') + R(72, -336, 14, 60, 7, '#fff') +
          R(-96, -358, 26, 342, 12, '#fff', 'opacity=".22"') + EM(-40, -200, 26, '🍓') + EM(10, -150, 24, '⭐') + R(-66, -330, 70, 50, 6, '#fff') + EM(-31, -305, 28, '🖼️');
      return { back, front };
    },
    surfaces: [
      { x1: -90, x2: 90, y: -368 },
      { x1: -88, x2: 88, y: -238, inside: true, char: false }, { x1: -88, x2: 88, y: -128, inside: true, char: false },
      { x1: -88, x2: 88, y: -22, inside: true, char: false },
    ],
    tap: toggleOpen,
  },

  stove: {
    box: [-112, -200, 224, 232],
    draw(st, f) {
      const on = f.on;
      const flame = (x) => P(`M${x - 14},-160 q4,-20 14,-26 q10,6 14,26Z`, '#FF9F43', 'class="a-flick"') + P(`M${x - 7},-160 q2,-10 7,-14 q5,4 7,14Z`, '#FFE45C', 'class="a-flick"');
      const back = R(-102, -150, 204, 150, 12, '#F4F6F9') + R(-84, -116, 168, 104, 12, on ? '#7A2E12' : '#3A2A22') +
        (on ? E(0, -30, 70, 16, '#FF7A3C', 'class="a-pulse"') : '') + R(-80, -22, 160, 6, 3, '#8D99AE') +
        R(-108, -160, 216, 16, 7, '#3A3F4B') + E(-52, -160, 34, 5, '#5A6470') + E(52, -160, 34, 5, '#5A6470') + (on ? flame(-52) + flame(52) : '') +
        R(-102, -144, 204, 26, 6, '#E3E7EC') + [-66, -22, 22, 66].map((x, i) => C(x, -131, 9, on && i < 2 ? '#FF5D6C' : '#8D99AE') + R(x - 1.5, -139, 3, 9, 1.5, '#fff')).join('');
      const front = st.open
        ? P('M-84,-12 h168 l16,36 h-200Z', '#CBD2DA') + R(-62, 2, 124, 8, 4, '#9AA3B2')
        : R(-88, -118, 176, 108, 12, '#E3E7EC') + R(-64, -98, 128, 62, 10, on ? '#FF8A3C' : '#3A3F4B', on ? 'class="a-pulse"' : 'opacity=".9"') + R(-62, -112, 124, 8, 4, '#9AA3B2');
      return { back, front };
    },
    surfaces: [{ x1: -102, x2: 102, y: -160 }, { x1: -76, x2: 76, y: -22, inside: true, char: false }],
    tap(api, f, x, y) {
      if (y > -118) { toggleOpen(api, f); return; }
      if (f.on) return;
      f.on = true;
      api.sfx('click');
      later(api, f, 1700, () => {
        f.on = false;
        const list = [...api.itemsIn(f), ...api.itemsNear(f.x, f.y - 160, 112).filter((i) => !i.inside)];
        for (const it of list) if (it.def.cook) api.transform(it, it.def.cook);
        api.sfx('ding');
        api.puff(f.x, f.y - 190, ['♨️', '✨'], 4, 24);
      });
    },
  },

  sink: {
    box: [-112, -232, 224, 232],
    draw(st, f) {
      const c = f.p.color || '#FF8FB1';
      return R(-102, -150, 204, 150, 12, c) + R(-90, -128, 84, 112, 8, '#fff', 'opacity=".22"') + R(6, -128, 84, 112, 8, '#fff', 'opacity=".22"') + C(-16, -72, 6, '#fff') + C(16, -72, 6, '#fff') +
        R(-110, -162, 220, 18, 8, '#FFF4E0') + E(0, -158, 62, 7, '#C5D3DC') +
        L('M-4,-160 V-200 q0,-22 20,-22 h12 v14', '#9AA3B2', 10) + C(-30, -168, 7, '#FF5D6C') + C(-48, -168, 7, '#3FA9F5') +
        (f.on ? L('M28,-206 V-160', '#7FD0FF', 8, 'stroke-dasharray="12 7" class="a-flow"') + E(28, -160, 16, 4, '#BFE8FF') : '');
    },
    surfaces: [{ x1: -104, x2: 104, y: -162 }],
    tap(api, f) { if (f.on) { f.on = false; return; } f.on = true; api.sfx('water'); later(api, f, 1900, () => { f.on = false; }); },
  },

  counter: {
    box: [-112, -164, 224, 164],
    draw(st, f) {
      const c = f.p.color || '#FF8FB1';
      return R(-102, -150, 204, 150, 12, c) + [-124, -80, -36].map((y) => R(-88, y, 176, 34, 8, '#fff', 'opacity=".22"') + R(-18, y + 13, 36, 7, 3.5, '#fff')).join('') + R(-110, -162, 220, 18, 8, '#FFF4E0');
    },
    surfaces: [{ x1: -104, x2: 104, y: -162 }],
  },

  cabinet: {
    box: [-168, -202, 336, 210],
    draw(st, f) {
      const c = f.p.color || '#FF8FB1', l = '#FFA9C3';
      const back = R(-150, -198, 300, 198, 14, c) + R(-138, -186, 276, 174, 8, '#FFE9F0') + R(-138, -102, 276, 8, 3, c);
      const front = st.open
        ? R(-166, -196, 16, 194, 6, l) + R(150, -196, 16, 194, 6, l)
        : R(-146, -194, 144, 190, 10, l) + R(2, -194, 144, 190, 10, l) + C(-16, -96, 7, '#fff') + C(16, -96, 7, '#fff') + R(-134, -182, 120, 166, 6, 'none', 'stroke="#fff" stroke-opacity=".45" stroke-width="4"') + R(14, -182, 120, 166, 6, 'none', 'stroke="#fff" stroke-opacity=".45" stroke-width="4"');
      return { back, front };
    },
    surfaces: [{ x1: -134, x2: 134, y: -102, inside: true, char: false }, { x1: -134, x2: 134, y: -12, inside: true, char: false }],
    tap: toggleOpen,
  },

  table: {
    box: [-178, -134, 356, 134],
    draw: (st, f) => R(-150, -112, 20, 112, 8, '#B97F45') + R(130, -112, 20, 112, 8, '#B97F45') + R(-160, -116, 320, 18, 6, '#C98B5A') + R(-172, -130, 344, 22, 11, '#E8B777') +
      (f.p.cloth ? P('M-120,-130 h240 v30 q-20,14 -40,0 t-40,0 t-40,0 t-40,0 t-40,0 t-40,0Z', f.p.cloth) : ''),
    surfaces: [{ x1: -166, x2: 166, y: -130 }],
  },

  chair: {
    box: [-50, -196, 100, 196],
    draw: (st, f) => {
      const c = f.p.color || '#5FD068';
      return R(-38, -90, 12, 90, 6, '#B97F45') + R(26, -90, 12, 90, 6, '#B97F45') + R(-40, -190, 80, 76, 18, c) + R(-28, -178, 56, 20, 10, '#fff', 'opacity=".3"') +
        R(-34, -120, 10, 36, 4, c) + R(24, -120, 10, 36, 4, c) + R(-46, -96, 92, 20, 10, c);
    },
    seats: [{ x: 0, y: -92, r: 56 }],
  },

  // ---------- bedroom ----------
  wardrobe: {
    box: [-150, -366, 300, 366],
    draw(st, f) {
      const c = f.p.color || '#6FB7FF', d = shade(c, -0.16), ic = f.p.icons || ['👕', '🧢'];
      const back = R(-122, -360, 244, 360, 18, '#fff') + R(-108, -346, 216, 334, 8, '#EAF4FF') + [-236, -124].map((y) => R(-108, y, 216, 8, 3, '#BBD9F7')).join('') + R(-100, -10, 26, 10, 4, d) + R(74, -10, 26, 10, 4, d);
      const front = st.open
        ? R(-146, -350, 22, 336, 8, d) + R(124, -350, 22, 336, 8, d)
        : R(-116, -352, 114, 340, 12, c) + R(2, -352, 114, 340, 12, c) + C(-16, -180, 8, '#FFD23F') + C(16, -180, 8, '#FFD23F') + EM(-59, -250, 44, ic[0]) + EM(59, -250, 44, ic[1]) +
          R(-104, -340, 90, 316, 8, 'none', 'stroke="#fff" stroke-opacity=".4" stroke-width="4"') + R(14, -340, 90, 316, 8, 'none', 'stroke="#fff" stroke-opacity=".4" stroke-width="4"');
      return { back, front };
    },
    surfaces: [
      { x1: -110, x2: 110, y: -360 },
      { x1: -104, x2: 104, y: -236, inside: true, char: false }, { x1: -104, x2: 104, y: -124, inside: true, char: false }, { x1: -104, x2: 104, y: -14, inside: true, char: false },
    ],
    tap: toggleOpen,
  },

  mirror: {
    box: [-62, -306, 124, 306],
    draw: () => L('M-34,-8 L-22,-70 M34,-8 L22,-70', '#E0A63A', 10) + E(0, -176, 56, 124, '#FFD23F') + E(0, -176, 45, 112, '#D6F2FF') +
      L('M-20,-250 L8,-200 M-26,-200 L-10,-172', '#fff', 7, 'opacity=".8"') + G(EM(30, -276, 26, '✨'), 'class="a-pulse"') + R(-34, -74, 68, 30, 15, '#FF5FA2') + EM(0, -59, 18, '👕'),
    tap(api, f) { api.sfx('sparkle'); api.editor(api.charNear(f.x, 220)); },
  },

  bed: {
    box: [-220, -210, 440, 214],
    draw(st, f) {
      const c = f.p.color || '#6FB7FF', b = f.p.blanket || '#FFD23F';
      const back = R(-196, -12, 22, 14, 5, '#8A5A3C') + R(174, -12, 22, 14, 5, '#8A5A3C') + R(-210, -204, 36, 196, 16, c) + R(182, -128, 30, 120, 14, c) +
        R(-190, -56, 380, 46, 10, c) + R(-190, -100, 380, 52, 18, '#fff') + E(-118, -108, 62, 24, '#fff') + E(-118, -110, 54, 18, '#EAF4FF');
      const front = P('M-48,-152 q8,-12 30,-12 h178 q26,0 26,26 v98 h-234Z', b) + P('M-48,-152 q8,-12 30,-12 h10 v124 h-40Z', '#fff', 'opacity=".85"') +
        EM(40, -108, 26, '⭐') + EM(110, -84, 22, '⭐') + EM(140, -128, 18, '⭐') + R(-190, -44, 380, 8, 4, '#fff', 'opacity=".25"');
      return { back, front };
    },
    surfaces: [{ x1: -180, x2: 180, y: -118 }],
    seats: [{ x: -66, y: -100, pose: 'lie', dir: 'L', tuck: true, sleep: 'always', r: 150 }],
  },

  nightstand: {
    box: [-54, -116, 108, 116],
    draw: (st, f) => R(-48, -110, 96, 110, 12, f.p.color || '#fff') + R(-38, -92, 76, 34, 8, '#6FB7FF') + R(-38, -50, 76, 34, 8, '#6FB7FF') + C(0, -75, 6, '#FFD23F') + C(0, -33, 6, '#FFD23F'),
    surfaces: [{ x1: -46, x2: 46, y: -110 }],
  },

  desk: {
    box: [-128, -256, 256, 256],
    init: { ch: 1 },
    draw(st) {
      const screens = [
        R(0, 0, 128, 76, 0, '#20222b'),
        R(0, 0, 128, 76, 0, '#7CD6FF') + G(EM(30, 44, 26, '🦖') + EM(100, 50, 20, '🌵'), 'class="a-bob"'),
        R(0, 0, 128, 76, 0, '#FFF4E0') + L('M14,56 q20,-50 40,-10 t40,-14', '#FF5FA2', 6) + EM(104, 22, 22, '🖍️'),
        R(0, 0, 128, 76, 0, '#1B1F4B') + G(EM(64, 38, 32, '👾'), 'class="a-bob"'),
      ];
      return R(-110, -124, 18, 124, 8, '#B8C0CC') + R(92, -124, 18, 124, 8, '#B8C0CC') + R(20, -122, 84, 46, 8, '#6FB7FF') + C(62, -99, 6, '#fff') +
        R(-124, -136, 248, 18, 9, '#fff') + R(-6, -158, 12, 24, 4, '#8D99AE') + R(-30, -142, 60, 8, 4, '#8D99AE') +
        R(-74, -250, 148, 96, 12, '#3A3F4B') + `<svg x="-64" y="-241" width="128" height="76" viewBox="0 0 128 76">${screens[st.ch % 4]}</svg>`;
    },
    surfaces: [{ x1: -120, x2: 120, y: -136 }],
    tap(api, f, x, y) { if (y < -136) { f.st.ch = (f.st.ch + 1) % 4; api.sfx('beep'); } },
  },

  // ---------- bathroom ----------
  washbasin: {
    box: [-98, -344, 196, 344],
    draw(st, f) {
      return R(-80, -140, 160, 140, 14, '#fff') + R(-68, -122, 62, 106, 8, '#BFEFF0') + R(6, -122, 62, 106, 8, '#BFEFF0') + C(-14, -70, 5, '#FFD23F') + C(14, -70, 5, '#FFD23F') +
        R(-92, -160, 184, 24, 12, '#F2FBFF') + E(0, -156, 56, 7, '#C5E3EC') + L('M0,-158 V-186 q0,-16 16,-16 h8 v10', '#9AA3B2', 9) +
        (f.on ? L('M24,-190 V-158', '#7FD0FF', 7, 'stroke-dasharray="10 6" class="a-flow"') : '') +
        R(-70, -338, 140, 128, 28, '#FFD23F') + R(-58, -326, 116, 104, 20, '#D6F2FF') + L('M-34,-300 L-6,-262 M-40,-268 L-26,-248', '#fff', 6, 'opacity=".8"');
    },
    surfaces: [{ x1: -88, x2: 88, y: -160 }],
    tap(api, f) { if (f.on) { f.on = false; return; } f.on = true; api.sfx('water'); later(api, f, 1900, () => { f.on = false; }); },
  },

  toilet: {
    box: [-78, -214, 156, 214],
    draw(st, f) {
      return R(-54, -206, 108, 100, 16, '#fff') + R(-44, -196, 88, 20, 10, '#EAF6FA') + C(34, -160, 9, f.on ? '#3FA9F5' : '#B8C0CC') +
        P('M-60,-96 h120 q4,56 -30,74 v22 h-60 v-22 q-34,-18 -30,-74Z', '#fff') + R(-70, -110, 140, 22, 11, '#EAF6FA') +
        (f.on ? G(EM(0, -124, 26, '🌀'), 'class="a-spin"') : '');
    },
    seats: [{ x: 0, y: -106, r: 54 }],
    tap(api, f) { if (f.on) return; f.on = true; api.sfx('flush'); later(api, f, 1400, () => { f.on = false; }); },
  },

  bathtub: {
    box: [-222, -330, 444, 334],
    draw(st) {
      const on = st.on;
      const back = L('M188,-110 V-290 q0,-20 -20,-20 h-34', '#B8C0CC', 10) + P('M106,-322 h44 l10,22 h-64Z', '#B8C0CC') +
        (on ? [112, 128, 144].map((x, i) => L(`M${x},-296 V-120`, '#9EDFFF', 4, `stroke-dasharray="14 12" class="a-flow" style="animation-delay:-${i * 0.13}s"`)).join('') : '') +
        R(-200, -128, 400, 116, 44, '#DDF2F8') + (on ? R(-192, -108, 384, 90, 36, '#9EDFFF') : '');
      const foam = on ? [-170, -128, -84, -40, 8, 52, 96, 138, 172].map((x, i) => C(x, -122 - (i % 3) * 5, 20 + (i % 2) * 6, '#fff')).join('') +
        G(C(-100, -170, 9, '#fff', 'opacity=".8"') + C(40, -190, 6, '#fff', 'opacity=".8"') + C(120, -160, 8, '#fff', 'opacity=".8"'), 'class="a-bob"') : '';
      const front = foam + R(-208, -114, 416, 106, 46, '#fff') + R(-216, -128, 432, 24, 12, '#F2FBFF') + R(-180, -92, 300, 14, 7, '#EAF6FA') +
        E(-150, -4, 22, 9, '#FFD23F') + E(150, -4, 22, 9, '#FFD23F') + C(196, -116, 9, '#FF5D6C');
      return { back, front };
    },
    surfaces: [{ x1: -176, x2: 176, y: -112, behind: true, float: true, char: false }],
    seats: [{ x: -84, y: -44, tuck: true, r: 80, happy: true }, { x: 76, y: -44, tuck: true, r: 80, happy: true }],
    tap(api, f) { f.st.on = !f.st.on; api.sfx(f.st.on ? 'splash' : 'flush'); if (f.st.on) api.puff(f.x, f.y - 150, ['⚪', '💧'], 6, 20); },
  },

  washer: {
    box: [-82, -176, 164, 176],
    draw(st, f) {
      return R(-76, -170, 152, 170, 14, '#fff') + R(-76, -170, 152, 34, 14, '#EAF0F6') + C(-50, -153, 7, '#FF5D6C') + C(-28, -153, 7, '#FFD23F') + R(10, -160, 54, 14, 7, '#3A3F4B') +
        C(0, -70, 52, '#B8C0CC') + C(0, -70, 42, '#7FD0FF') +
        G(C(-14, -80, 14, '#FF7EB9') + C(14, -60, 16, '#FFD23F') + C(10, -92, 10, '#5FD068'), f.on ? 'class="a-spin" style="transform-origin:0px -70px;transform-box:view-box"' : '');
    },
    surfaces: [{ x1: -72, x2: 72, y: -170 }],
    tap(api, f) { if (f.on) return; f.on = true; api.sfx('water'); later(api, f, 2600, () => { f.on = false; api.sfx('ding'); }); },
  },
};

// ------------------------------------------------------------------ backgrounds

export const defs = (id) => `<defs>
  <pattern id="${id}dots" width="64" height="64" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="5" fill="#fff" opacity=".55"/><circle cx="48" cy="48" r="5" fill="#fff" opacity=".55"/></pattern>
  <pattern id="${id}tile" width="56" height="56" patternUnits="userSpaceOnUse"><rect width="56" height="56" fill="none" stroke="#fff" stroke-width="3" opacity=".55"/></pattern>
  <pattern id="${id}chk" width="80" height="50" patternUnits="userSpaceOnUse"><rect width="40" height="25" fill="#000" opacity=".06"/><rect x="40" y="25" width="40" height="25" fill="#000" opacity=".06"/></pattern>
  <pattern id="${id}wood" width="180" height="35" patternUnits="userSpaceOnUse"><path d="M0,0 H180 M60,0 V35 M150,0 V35" stroke="#000" stroke-opacity=".08" stroke-width="3" fill="none"/></pattern>
  <pattern id="${id}stars" width="120" height="110" patternUnits="userSpaceOnUse"><path d="M30,20 l4,9 l10,1 l-7,7 l2,10 l-9,-5 l-9,5 l2,-10 l-7,-7 l10,-1Z" fill="#fff" opacity=".6"/><circle cx="90" cy="76" r="5" fill="#fff" opacity=".5"/></pattern>
  <radialGradient id="glowY"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></radialGradient>
</defs>`;

export const room = (id, x, w, wall, pat, floor, fpat, trim = '#fff') =>
  R(x, 0, w, 500, 0, wall) + R(x, 0, w, 500, 0, `url(#${id}${pat})`) + R(x, 500, w, 140, 0, floor) + R(x, 500, w, 140, 0, `url(#${id}${fpat})`) + R(x, 484, w, 18, 0, trim) + R(x, 0, w, 26, 0, trim, 'opacity=".7"');

export const divider = (x) => R(x - 14, 0, 28, 640, 0, '#F6E7D4') + R(x - 14, 0, 6, 640, 0, '#000', 'opacity=".05"');

export const pendant = (x, c) => L(`M${x},0 V70`, '#8D99AE', 4) + P(`M${x - 46},116 q46,-80 92,0Z`, c) + E(x, 116, 46, 8, '#FFF3B0');

export const scenes = {
  home: {
    name: 'Home', icon: '🏠', width: 2560, floorY: 580, startX: 380,
    bg: () => defs('h') +
      room('h', 0, 1350, '#FFE1C9', 'dots', '#E3A869', 'wood') + room('h', 1350, 1210, '#BDEBDD', 'tile', '#FFF1DC', 'chk') + divider(1350) +
      E(770, 596, 330, 36, '#8FD3FE') + E(770, 596, 300, 28, '#BDE6FF') + E(770, 596, 200, 16, '#8FD3FE') +
      C(345, 250, 34, '#fff') + C(345, 250, 28, '#FFF4E0') + L('M345,250 V232 M345,250 H358', '#5A4A6A', 4) +
      R(1650, 236, 160, 64, 10, '#D5DCE4') + P('M1670,300 h120 l14,26 h-148Z', '#B8C0CC') + pendant(2270, '#FF8FB1') +
      G(EM(1560, 120, 40, '🍴') + EM(2150, 150, 54, '🍉') + EM(2400, 210, 46, '🕐'), 'opacity=".9"') +
      // potted plant
      R(1270, 520, 60, 46, 12, '#FF8A5C') + E(1300, 500, 40, 34, '#5FC46A') + E(1280, 474, 26, 30, '#6FD07A') + E(1322, 470, 24, 30, '#4FB85F'),
    fixtures: [
      { id: 'up', type: 'door', x: 112, y: BASE, to: 'home2', icon: '🛏️', label: 'UPSTAIRS', color: '#5B8DEF' },
      { id: 'tv', type: 'tv', x: 345, y: BASE },
      { id: 'lamp', type: 'lamp', x: 536, y: BASE },
      { id: 'win', type: 'window', x: 770, y: 290 },
      { id: 'sofa', type: 'sofa', x: 770, y: BASE },
      { id: 'pic', type: 'picture', x: 1052, y: 200 },
      { id: 'shelf', type: 'wallshelf', x: 1052, y: 346 },
      { id: 'toys', type: 'toybox', x: 1052, y: BASE },
      { id: 'books', type: 'bookcase', x: 1228, y: BASE },
      { id: 'fridge', type: 'fridge', x: 1492, y: BASE },
      { id: 'stove', type: 'stove', x: 1730, y: BASE },
      { id: 'sink', type: 'sink', x: 1946, y: BASE },
      { id: 'cab', type: 'cabinet', x: 1946, y: 310 },
      { id: 'chairL', type: 'chair', x: 2076, y: BASE, color: '#FFD23F' },
      { id: 'table', type: 'table', x: 2278, y: BASE, cloth: '#fff' },
      { id: 'chairR', type: 'chair', x: 2480, y: BASE, color: '#5FD068' },
    ],
    items: [
      ['crown', 1010, 320], ['cap', 1094, 320], ['bookred', 1180, 220], ['bookblue', 1230, 220], ['robot', 1280, 220],
      ['teddy', 1200, 340], ['rocket', 1270, 340], ['car', 1190, 444], ['puzzle', 1260, 444], ['dino', 1228, 548],
      ['milk', 1440, 326], ['juice', 1500, 326], ['cheese', 1550, 326], ['egg', 1436, 436], ['egg', 1482, 436], ['meat', 1546, 436],
      ['apple', 1436, 542], ['carrot', 1492, 542], ['strawberry', 1548, 542],
      ['bread', 1680, 404], ['potato', 1770, 404], ['banana', 1880, 404], ['teapot', 2010, 404],
      ['cookie', 1850, 206], ['honey', 1920, 206], ['corn', 2040, 206], ['tea', 1860, 296], ['plate', 1950, 296], ['can', 2040, 296],
      ['pizza', 2200, 434], ['cupcake', 2290, 434], ['cake', 2360, 434],
      ['ball', 620, 580], ['bone', 480, 580],
    ],
  },

  home2: {
    name: 'Upstairs', icon: '🛏️', width: 2400, floorY: 580, startX: 300,
    bg: () => defs('u') +
      room('u', 0, 1380, '#C9E6FF', 'stars', '#E3A869', 'wood') + room('u', 1380, 1020, '#B4ECEC', 'tile', '#E9F7FB', 'chk') + divider(1380) +
      E(800, 600, 300, 30, '#FFD23F') + E(800, 600, 270, 22, '#FFE27A') +
      R(500, 110, 120, 150, 10, '#fff') + R(510, 120, 100, 130, 6, '#1B1F4B') + EM(560, 185, 64, '🚀') +
      G(EM(1010, 150, 44, '🪐') + EM(1090, 230, 30, '⭐') + EM(960, 250, 26, '⭐'), 'opacity=".95"') +
      L('M1600,250 h260', '#9AA3B2', 8) + R(1630, 250, 70, 110, 10, '#FF8FB1') + R(1730, 250, 70, 90, 10, '#FFD23F') +
      E(2030, 600, 190, 22, '#8FD3FE') + E(2030, 600, 160, 14, '#BDE6FF'),
    fixtures: [
      { id: 'down', type: 'door', x: 112, y: BASE, to: 'home', icon: '🛋️', label: 'DOWNSTAIRS', color: '#FF8A5C' },
      { id: 'robe', type: 'wardrobe', x: 340, y: BASE },
      { id: 'mirror', type: 'mirror', x: 560, y: BASE + 4 },
      { id: 'win', type: 'window', x: 800, y: 280, curtain: '#6FB7FF' },
      { id: 'bed', type: 'bed', x: 810, y: BASE },
      { id: 'stand', type: 'nightstand', x: 1082, y: BASE },
      { id: 'nlamp', type: 'tablelamp', x: 1082, y: BASE - 110 },
      { id: 'shelf', type: 'wallshelf', x: 1250, y: 250, color: '#fff' },
      { id: 'desk', type: 'desk', x: 1250, y: BASE },
      { id: 'basin', type: 'washbasin', x: 1520, y: BASE },
      { id: 'bshelf', type: 'wallshelf', x: 1740, y: 240, color: '#fff' },
      { id: 'toilet', type: 'toilet', x: 1740, y: BASE },
      { id: 'tub', type: 'bathtub', x: 2040, y: BASE },
      { id: 'washer', type: 'washer', x: 2310, y: BASE },
    ],
    items: [
      ['tophat', 290, 328], ['sunhat', 390, 328], ['shades', 290, 440], ['specs', 390, 440], ['gradcap', 290, 550], ['helmet', 390, 550], ['bow', 340, 204],
      ['trophy', 1190, 224], ['globe', 1250, 224], ['unicorn', 1315, 224],
      ['bookgreen', 1160, 428], ['alien', 1340, 428], ['teddy', 900, 446],
      ['toothbrush', 1470, 404], ['soap', 1570, 404], ['lotion', 1700, 214], ['sponge', 1780, 214],
      ['duck', 1960, 452], ['whale', 2110, 452], ['basket', 2310, 394], ['train', 660, 580], ['drum', 1180, 580], ['crayon', 960, 580],
    ],
  },
};
