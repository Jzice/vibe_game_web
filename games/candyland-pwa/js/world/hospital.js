// The Hospital: a friendly waiting room and a check-up room with an X-ray machine.
import { R, C, E, P, L, TX, EM, G, BASE, later } from './kit.js';
import { defs, room, divider } from './home.js';

const REWARDS = ['lollipop', 'sticker', 'medal', 'sticker', 'candy', 'bandage'];
const APPLES = { kid: 5, grown: 8, dog: 2, cat: 2 };

export const fixtures = {
  fishTank: {
    box: [-146, -290, 292, 290],
    draw(st, f) {
      return R(-124, -112, 248, 112, 12, '#C98B5A') + R(-108, -94, 100, 78, 8, '#E0A873') + R(8, -94, 100, 78, 8, '#E0A873') +
        R(-136, -280, 272, 172, 14, '#8FD8FF') + `<svg x="-128" y="-272" width="256" height="156" viewBox="0 0 256 156">` +
        E(128, 160, 150, 22, '#F4D58A') + EM(40, 128, 34, '🌿') + EM(214, 130, 30, '🪨') + EM(180, 124, 26, '🐚') +
        G(EM(0, 50, 34, '🐠') + EM(-90, 96, 28, '🐟') + EM(-170, 36, 24, '🐡'), f.on ? 'class="a-tvx" style="animation-duration:1.2s"' : 'class="a-tvx" style="animation-duration:7s"') +
        G(C(60, 110, 5, '#fff', 'opacity=".7"') + C(70, 86, 4, '#fff', 'opacity=".7"') + C(200, 100, 5, '#fff', 'opacity=".7"'), 'class="a-rise"') + `</svg>` +
        R(-136, -280, 272, 172, 14, 'none', 'stroke="#fff" stroke-width="7"') + R(-140, -290, 280, 16, 8, '#5A6470') + L('M-110,-256 L-84,-270', '#fff', 6, 'opacity=".8"');
    },
    surfaces: [{ x1: -130, x2: 130, y: -290 }],
    tap(api, f) { f.on = true; api.sfx('bubbles'); api.puff(f.x, f.y - 200, ['⚪', '🔵'], 5, 18); later(api, f, 1500, () => { f.on = false; }); },
  },

  stickerJar: {
    box: [-56, -124, 112, 124],
    draw: (st, f) => G(R(-44, -96, 88, 96, 22, '#fff', 'opacity=".6"') + R(-44, -96, 88, 96, 22, 'none', 'stroke="#fff" stroke-width="4"') + EM(-14, -34, 28, '🍭') + EM(14, -40, 28, '🌟') + EM(0, -66, 28, '🏅') + R(-36, -114, 72, 22, 9, '#FF5FA2'), f.on ? 'class="a-pulse"' : ''),
    tap(api, f) {
      f.on = true;
      api.sfx('sparkle');
      api.spawn(api.pick(REWARDS), f.x, f.y - 110, { vy: -560, vx: api.rand(-200, 200) });
      later(api, f, 320, () => { f.on = false; });
    },
  },

  examBed: {
    box: [-216, -190, 432, 190],
    draw: () => L('M-160,0 V-90 M160,0 V-90 M-160,-40 H160', '#B8C0CC', 10) + C(-160, -4, 9, '#5A6470') + C(160, -4, 9, '#5A6470') +
      R(-196, -116, 392, 34, 16, '#8FD3FE') + P('M-200,-112 L-176,-176 Q-170,-188 -156,-184 L-70,-120Z', '#8FD3FE') + R(-60, -122, 250, 12, 6, '#fff') + E(-140, -150, 36, 14, '#fff', 'transform="rotate(-36 -140 -150)"') +
      R(-196, -90, 392, 12, 6, '#5DB6E8'),
    surfaces: [{ x1: -180, x2: 186, y: -120 }],
    seats: [{ x: -30, y: -122, pose: 'lie', dir: 'L', r: 140 }],
  },

  heartMonitor: {
    box: [-86, -350, 172, 350],
    draw(st, f) {
      return L('M0,-10 V-240 M-50,-6 H50', '#B8C0CC', 9) + C(-50, -4, 8, '#5A6470') + C(50, -4, 8, '#5A6470') +
        R(-76, -340, 152, 108, 14, '#EAF0F6') + R(-64, -328, 128, 70, 8, '#12203A') +
        L('M-58,-292 h22 l8,-22 l10,40 l10,-30 l8,12 h56', '#5FE08A', 4, 'stroke-dasharray="130 40" class="a-flow" style="animation-duration:1.1s"') +
        G(EM(44, -312, 16, '💚'), 'class="a-pulse"') + TX(-30, -242, 14, f.on ? 'beep!' : '♥ 90', '#5A6470') + C(40, -246, 6, '#FF5D6C') + C(58, -246, 6, '#FFD23F');
    },
    tap(api, f) { f.on = true; api.sfx('beep'); api.puff(f.x, f.y - 350, ['💚'], 3, 22); later(api, f, 600, () => { f.on = false; }); },
  },

  scale: {
    box: [-96, -360, 192, 360],
    draw(st, f) {
      const n = f.read ? APPLES[f.read] || 5 : 0;
      return R(-80, -18, 160, 18, 8, '#8D99AE') + R(-70, -26, 140, 12, 6, '#DDE6EE') + L('M70,-18 V-300', '#B8C0CC', 10) +
        [...Array(9)].map((_, i) => L(`M58,${-50 - i * 28} h${i % 2 ? 12 : 22}`, '#8D99AE', 4)).join('') + EM(70, -324, 44, '🦒') +
        R(-78, -330, 112, 64, 12, '#2D3142') + TX(-22, -286, 28, n ? `${n} 🍎` : '- -', '#B9F6CA') + TX(-22, -244, 15, 'apples tall', '#8D99AE');
    },
    seats: [{ x: -8, y: -24, pose: 'stand', r: 62 }],
    onSeat(api, f) {
      const who = api.seated(f)[0];
      if (who && !f.read) api.sfx('beep');
      f.read = who ? who.cfg.body : null;
    },
  },

  xray: {
    box: [-170, -400, 340, 400],
    draw(st, f) {
      const b = f.read, bone = '#DDF6FF';
      const back = L('M-140,0 V-380 M140,0 V-380', '#8D99AE', 14) + R(-160, -12, 320, 14, 7, '#5A6470') + R(-128, -360, 256, 340, 12, '#C9D6E2');
      let bones = '';
      if (b === 'dog' || b === 'cat') {
        bones = C(0, -110, 40, 'none', `stroke="${bone}" stroke-width="7"`) + C(-14, -116, 7, bone) + C(14, -116, 7, bone) + L('M-8,-94 h16', bone, 5) + L('M0,-70 V-30 M-22,-56 h44 M-18,-42 h36', bone, 7) + EM(0, -22, 26, '🦴');
      } else if (b) {
        const hy = b === 'grown' ? -232 : -182, hip = b === 'grown' ? -112 : -72;
        bones = C(0, hy, 42, 'none', `stroke="${bone}" stroke-width="8"`) + C(-15, hy - 4, 9, bone) + C(15, hy - 4, 9, bone) + L(`M-10,${hy + 20} h20`, bone, 5) +
          L(`M0,${hy + 46} V${hip}`, bone, 8) + [0.2, 0.42, 0.64].map((t) => L(`M-26,${hy + 46 + (hip - hy - 46) * t} q26,10 52,0`, bone, 6)).join('') +
          L(`M-28,${hy + 56} L-44,${hip - 6} M28,${hy + 56} L44,${hip - 6}`, bone, 7) + L(`M-22,${hip} h44`, bone, 9) + L(`M-18,${hip} V-34 M18,${hip} V-34`, bone, 8) + L('M-28,-30 h18 M10,-30 h18', bone, 7);
      }
      const front = R(-128, -360, 256, 340, 12, '#12203A', `opacity="${b ? 0.9 : 0.4}"`) + (b ? G(bones, 'class="a-pulse" style="animation-duration:1.4s"') : TX(0, -200, 36, 'X-RAY', '#8FD3FE') + EM(0, -130, 60, '🦴')) +
        R(-128, -360, 256, 340, 12, 'none', 'stroke="#fff" stroke-width="6"') + R(-60, -396, 120, 40, 12, '#3FA9F5') + TX(0, -368, 20, 'X-RAY');
      return { back, front };
    },
    ghostFront: true,
    seats: [{ x: 0, y: -16, pose: 'stand', tuck: true, r: 90 }],
    onSeat(api, f) {
      const who = api.seated(f)[0];
      if (who && !f.read) api.sfx('zip');
      f.read = who ? who.cfg.body : null;
    },
  },
};

export const scenes = {
  hospital: {
    name: 'Hospital', icon: '🏥', width: 2900, floorY: 580, startX: 0,
    bg: () => defs('hp') + room('hp', 0, 1100, '#E3F6FF', 'dots', '#F3EEE4', 'chk') + room('hp', 1100, 1800, '#D5F3E6', 'tile', '#EAF3F8', 'chk') + divider(1100) +
      C(250, 150, 54, '#fff') + R(238, 116, 24, 68, 6, '#FF5D6C') + R(216, 138, 68, 24, 6, '#FF5D6C') + TX(250, 236, 22, 'WELCOME', '#3FA9F5') +
      R(770, 100, 250, 80, 20, '#3FA9F5') + TX(895, 152, 30, 'Be brave! ⭐') + E(450, 600, 220, 22, '#8FD3FE', 'opacity=".6"') +
      // eye chart + posters
      R(1450, 90, 130, 190, 10, '#fff') + TX(1515, 136, 40, 'E', '#2D3142') + TX(1515, 176, 28, 'F P', '#2D3142') + TX(1515, 208, 20, 'T O Z', '#2D3142') + TX(1515, 234, 14, 'L P E D', '#2D3142') + TX(1515, 256, 10, 'P E C F D', '#2D3142') +
      R(1250, 110, 150, 150, 14, '#fff') + EM(1325, 170, 64, '🦷') + TX(1325, 240, 18, 'brush brush!', '#3FA9F5') + R(2230, 90, 110, 110, 14, '#fff') + EM(2285, 145, 60, '🧼') +
      L('M1120,60 H2880', '#8FD3FE', 8, 'opacity=".6"'),
    fixtures: [
      { id: 'c1', type: 'chair', x: 130, y: BASE, color: '#3FA9F5' },
      { id: 'c2', type: 'chair', x: 262, y: BASE, color: '#FF9F43' },
      { id: 'win', type: 'window', x: 560, y: 300, curtain: '#8FD3FE' },
      { id: 'toys', type: 'toybox', x: 430, y: BASE, color: '#5FD068' },
      { id: 'tank', type: 'fishTank', x: 690, y: BASE },
      { id: 'desk', type: 'counter', x: 950, y: BASE, color: '#3FA9F5' },
      { id: 'jar', type: 'stickerJar', x: 990, y: BASE - 162 },
      { id: 'exam', type: 'examBed', x: 1350, y: BASE },
      { id: 'mon', type: 'heartMonitor', x: 1630, y: BASE },
      { id: 'scale', type: 'scale', x: 1850, y: BASE },
      { id: 'xray', type: 'xray', x: 2120, y: BASE },
      { id: 'basin', type: 'washbasin', x: 2410, y: BASE },
      { id: 'meds', type: 'cabinet', x: 2700, y: 300, color: '#8FD3FE' },
      { id: 'pc', type: 'desk', x: 2700, y: BASE },
    ],
    items: [
      ['clipboard', 890, 402], ['stethoscope', 1420, 444], ['teddy', 1300, 444], ['thermometer', 2360, 404], ['soap', 2460, 404],
      ['bandage', 2600, 196], ['pill', 2670, 196], ['syringe', 2740, 196], ['tooth', 2610, 286], ['lotion', 2700, 286], ['bandage', 2790, 286],
      ['magnifier', 2610, 428], ['bookblue', 330, 580], ['ball', 560, 580], ['balloon', 1000, 300],
    ],
  },
};
