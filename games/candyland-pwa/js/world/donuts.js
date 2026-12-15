// The Donut Shop: a machine that fries fresh donuts, glaze to dip them in, a coffee machine and booths to sit in.
import { R, C, E, P, L, TX, EM, G, BASE, later } from './kit.js';

// the four glazes: what a donut becomes, and the colour of the pot
const GLAZE = [['donut', '#7B4A2A', '#5E3620'], ['donutpink', '#FF7EB9', '#E85C9E'], ['donutblue', '#58C8F5', '#2FA4DA'], ['donutmint', '#7FDCA8', '#4FC287']];
const HOT = ['tea', 'milk', 'juice'];
const HG = ['☕', '🥛', '🧃'];
const sprinkles = (pts) => pts.map(([x, y, c, r]) => R(x - 6, y - 2.5, 12, 5, 2.5, c, `transform="rotate(${r} ${x} ${y})"`)).join('');

export const fixtures = {
  // Tap GO: batter drops in, donuts bob along the fryer and a fresh one rolls out of the chute.
  donutMaker: {
    box: [-280, -340, 560, 340],
    draw(st, f) {
      const on = f.on, ring = (x) => C(x, 0, 19, '#E8A85C') + C(x, 0, 19, 'none', 'stroke="#C9853C" stroke-width="4"') + C(x, 0, 6, '#F6B94A');
      return R(-260, -150, 520, 150, 14, '#FF9F43') + [-260, -156, -52, 52, 156].map((x) => R(x, -150, 52, 150, 0, '#fff', 'opacity=".18"')).join('') + R(-268, -166, 536, 20, 10, '#FFF4E0') +
        // batter hopper
        P('M-236,-330 h112 l-26,70 h-60Z', '#B8C0CC') + R(-244, -338, 128, 16, 8, '#8D99AE') + R(-192, -262, 24, 26, 6, '#8D99AE') + (on ? G(C(-180, -224, 9, '#F6DC83'), 'class="a-flick"') : '') +
        // the fryer
        R(-250, -234, 400, 70, 14, '#8D99AE') + R(-240, -226, 380, 50, 10, '#F6B94A') +
        `<svg x="-240" y="-226" width="380" height="50" viewBox="-240 -26 380 50">` + G(ring(-200) + ring(-110) + ring(-20), on ? 'class="a-tvx" style="animation-duration:1.4s"' : '') +
        [-190, -90, 10, 90].map((x, i) => C(x, 14, 5, '#FFE9A0', `class="a-rise" style="animation-delay:-${i * 0.4}s"`)).join('') + `</svg>` +
        R(-240, -226, 380, 12, 6, '#fff', 'opacity=".3"') +
        // chute and landing tray
        P('M150,-232 h36 l74,56 v12 h-110Z', '#B8C0CC') + P('M150,-232 h36 l74,56 h-22 l-62,-44 h-26Z', '#DDE6EE') +
        R(-70, -122, 140, 64, 18, on ? '#FFE45C' : '#fff') + TX(0, -78, 34, 'GO', on ? '#D8472B' : '#FF9F43') + EM(-160, -90, 40, '🍩') + EM(160, -90, 40, '🍩') +
        (on ? G(L('M-60,-250 q10,-14 0,-28 M10,-250 q10,-14 0,-28 M80,-250 q10,-14 0,-28', '#fff', 6, 'opacity=".8"'), 'class="a-rise"') : '');
    },
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      api.sfx('fire');
      later(api, f, 1100, () => { f.on = false; api.sfx('ding'); api.spawn('donut', f.x + 226, f.y - 200, { vy: -160, vx: api.rand(60, 200) }); });
    },
  },

  // Drop a donut in a pot and it comes out glazed that colour.
  glazeBar: {
    box: [-260, -300, 520, 300],
    draw(st, f) {
      return R(-250, -150, 500, 150, 14, '#FF8FC7') + [-250, -150, -50, 50, 150].map((x) => R(x, -150, 50, 150, 0, '#fff', 'opacity=".2"')).join('') + R(-256, -166, 512, 20, 10, '#fff') +
        TX(0, -72, 30, 'DIP A DONUT', '#fff') + EM(-196, -82, 34, '🍩') + EM(196, -82, 34, '🍩') +
        GLAZE.map(([, c, d], i) => {
          const x = -180 + i * 120;
          return G(R(x - 48, -236, 96, 70, 16, '#DDE6EE') + R(x - 54, -244, 108, 16, 8, '#B8C0CC') + E(x, -236, 44, 12, c) + E(x - 12, -239, 16, 4, '#fff', 'opacity=".45"') +
            P(`M${x - 48},-196 q10,22 20,0 q10,30 22,0 q10,18 20,0 v-12 h-62Z`, c) + P(`M${x - 48},-196 q10,22 20,0 q10,30 22,0 q10,18 20,0`, 'none', `stroke="${d}" stroke-width="3" opacity=".5"`),
            f.hot === i ? 'class="a-pulse"' : '');
        }).join('') +
        // sprinkle shaker
        G(R(222, -214, 26, 44, 8, '#fff') + R(220, -224, 30, 14, 6, '#FF5D6C') + sprinkles([[230, -200, '#3FA9F5', 30], [240, -190, '#FFD23F', -40], [232, -180, '#5FD068', 10]]), 'class="a-bob"');
    },
    accept(api, f, item, x, y) {
      if (!/^donut/.test(item.defId) || y < -330 || y > -150 || Math.abs(x) > 240) return false;
      const i = Math.max(0, Math.min(3, Math.floor((x + 240) / 120))), px = f.x - 180 + i * 120;
      f.hot = i;
      api.sfx('bubbles');
      item.x = px; item.y = f.y - 230;
      api.transform(item, GLAZE[i][0]);
      api.puff(px, f.y - 250, ['✨', '💗'], 4, 20);
      api.startFall(item, { vy: -520, vx: api.rand(-90, 90) });
      later(api, f, 350, () => { f.hot = -1; });
      return true;
    },
    tap(api, f, x, y) {
      if (y > -170) return;
      const i = Math.max(0, Math.min(3, Math.floor((x + 240) / 120)));
      f.hot = i;
      api.sfx('bubbles');
      api.word(f.x - 180 + i * 120, f.y - 270, '🍩 ⬇️');
      later(api, f, 350, () => { f.hot = -1; });
    },
  },

  coffeeBar: {
    box: [-130, -350, 260, 350],
    draw(st, f) {
      return R(-120, -150, 240, 150, 14, '#7B4A2A') + R(-104, -130, 208, 112, 10, '#fff', 'opacity=".14"') + EM(0, -76, 50, '☕') + R(-126, -168, 252, 22, 11, '#FFF4E0') +
        R(-104, -340, 208, 172, 20, '#C9785A') + R(-104, -340, 208, 26, 12, '#E0926F') + R(-88, -230, 176, 50, 10, '#3A2A22') + R(-70, -186, 140, 10, 5, '#B8C0CC') +
        HOT.map((id, i) => { const x = -60 + i * 60; return R(x - 25, -306, 50, 58, 14, f.hot === i ? '#FFE45C' : '#fff') + EM(x, -276, 30, HG[i]); }).join('') +
        [-40, 40].map((x) => R(x - 8, -232, 16, 18, 4, '#8D99AE')).join('') + (f.hot >= 0 ? G(L('M-12,-204 q8,-10 0,-20 M12,-204 q8,-10 0,-20', '#fff', 5, 'opacity=".8"'), 'class="a-rise"') : '');
    },
    surfaces: [{ x1: -120, x2: 120, y: -168 }],
    tap(api, f, x, y) {
      if (y > -240) return;
      const i = Math.max(0, Math.min(2, Math.floor((x + 90) / 60)));
      f.hot = i;
      api.sfx('water');
      later(api, f, 500, () => { f.hot = -1; api.sfx('pop'); api.spawn(HOT[i], f.x + api.rand(-50, 50), f.y - 220, { vy: 0, vx: 0 }); });
    },
  },

  // A diner booth with room for two.
  booth: {
    box: [-136, -250, 272, 250],
    draw(st, f) {
      const c = f.p.color || '#FF5D6C';
      return R(-126, -244, 252, 190, 34, c) + [-63, 0, 63].map((x) => L(`M${x},-226 V-112`, '#000', 4, 'opacity=".1"')).join('') + R(-110, -230, 220, 22, 11, '#fff', 'opacity=".28"') +
        R(-130, -110, 260, 40, 20, c) + R(-130, -110, 260, 12, 6, '#fff', 'opacity=".25"') + R(-118, -74, 236, 74, 10, '#5A4A6A') + R(-118, -74, 236, 12, 0, '#000', 'opacity=".15"');
    },
    seats: [{ x: -60, y: -106, r: 56 }, { x: 60, y: -106, r: 56 }],
  },
};

const tileStripe = (y, c) => R(0, y, 2760, 16, 0, c);

export const scenes = {
  donuts: {
    name: 'Donut Shop', icon: '🍩', width: 2760, floorY: 580, startX: 0,
    bg: () => `<defs>
        <pattern id="dnDots" width="110" height="110" patternUnits="userSpaceOnUse"><circle cx="28" cy="28" r="12" fill="#fff" opacity=".5"/><circle cx="83" cy="83" r="12" fill="#fff" opacity=".5"/></pattern>
        <pattern id="dnChk" width="90" height="56" patternUnits="userSpaceOnUse"><rect width="45" height="28" fill="#58C8F5" opacity=".5"/><rect x="45" y="28" width="45" height="28" fill="#58C8F5" opacity=".5"/></pattern>
        <radialGradient id="glowY"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></radialGradient>
      </defs>` +
      R(0, 0, 2760, 500, 0, '#BFEFFF') + R(0, 0, 2760, 500, 0, 'url(#dnDots)') + R(0, 370, 2760, 130, 0, '#FF9EC4') + tileStripe(354, '#fff') + tileStripe(370, '#FF7EB9') +
      R(0, 500, 2760, 140, 0, '#fff') + R(0, 500, 2760, 140, 0, 'url(#dnChk)') + R(0, 486, 2760, 16, 0, '#fff') +
      // the giant donut that turns above the shop
      G(C(1320, 170, 128, '#E8A85C') + C(1320, 170, 112, '#FF7EB9') + C(1320, 170, 44, '#BFEFFF') + C(1320, 170, 44, 'none', 'stroke="#E8A85C" stroke-width="10"') + P('M1232,116 q20,-44 70,-56', 'none', 'stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".5"') +
        sprinkles([[1250, 150, '#fff', 30], [1280, 230, '#FFD23F', -20], [1340, 78, '#3FA9F5', 60], [1390, 130, '#5FD068', -50], [1400, 210, '#fff', 20], [1330, 262, '#3FA9F5', 80], [1262, 96, '#FFD23F', -70], [1380, 250, '#FF5D6C', 40], [1236, 200, '#5FD068', 70], [1300, 92, '#FF5D6C', 10]]),
        'class="a-spin-slow"') +
      R(1480, 96, 380, 110, 26, '#FF5FA2') + R(1492, 108, 356, 86, 18, '#fff') + TX(1670, 168, 46, 'DONUTS', '#FF5FA2') +
      R(780, 96, 380, 110, 26, '#27B5A5') + R(792, 108, 356, 86, 18, '#fff') + TX(970, 168, 46, 'FRESH!', '#27B5A5') +
      // window
      R(2290, 110, 340, 220, 22, '#fff') + `<svg x="2306" y="126" width="308" height="188" viewBox="0 0 308 188">` + R(0, 0, 308, 188, 0, '#9EDBFF') + E(80, 192, 110, 56, '#8FE39A') + E(250, 196, 90, 46, '#7BD98A') + C(250, 50, 24, '#FFE45C') + `</svg>` + L('M2460,126 V314', '#fff', 10) +
      P('M2282,104 h356 v30 q-22,22 -44.5,0 t-44.5,0 t-44.5,0 t-44.5,0 t-44.5,0 t-44.5,0 t-44.5,0 t-44.5,0Z', '#FF5FA2') +
      [300, 620, 1980, 2460].map((x, i) => L(`M${x},0 V60`, '#B8C0CC', 4) + P(`M${x - 40},100 q40,-70 80,0Z`, i % 2 ? '#FF7EB9' : '#27B5A5') + E(x, 100, 40, 7, '#FFF3B0')).join(''),
    fixtures: [
      { id: 'maker', type: 'donutMaker', x: 320, y: BASE },
      { id: 'glaze', type: 'glazeBar', x: 900, y: BASE },
      { id: 'counter', type: 'serveCounter', x: 1540, y: BASE, color: '#58C8F5', trim: '#27B5A5', icons: ['🍩', '☕', '🍩', '🥛'] },
      { id: 'case', type: 'cakeCase', x: 1440, y: BASE - 170 },
      { id: 'till', type: 'register', x: 1710, y: BASE - 170 },
      { id: 'coffee', type: 'coffeeBar', x: 2020, y: BASE },
      { id: 'boothL', type: 'booth', x: 2300, y: BASE, color: '#FF5D6C' },
      { id: 'tbl', type: 'cafeTable', x: 2560, y: BASE, color: '#FFF4E0' },
    ],
    items: [
      ['donut', 380, 580], ['donut', 620, 580], ['donutpink', 1380, 298], ['donutblue', 1450, 298], ['donutmint', 1510, 298], ['donut', 1400, 382], ['donutpink', 1490, 382],
      ['tea', 2520, 434], ['milk', 2610, 434], ['donutblue', 2565, 434], ['pizzabox', 1620, 394], ['coin', 1900, 580],
    ],
  },
};
