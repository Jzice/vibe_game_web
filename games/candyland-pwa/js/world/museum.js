// The Museum: paintings, a dinosaur to put together, a mummy case, glass display cases, the planets and a rocket.
import { R, C, E, P, L, TX, EM, G, BASE, later, sign } from './kit.js';

const BONE = '#F6EBD3', BONE_D = '#D9C7A0';
const LOOT = ['gem', 'coin', 'crown', 'scroll', 'amphora', 'key', 'gem'];
// name, colour, size, how far down it hangs
const PLANETS = [['Mercury', '#B8B0A8', 18, 150], ['Venus', '#F4C56A', 26, 96], ['Earth', '#3FA9F5', 28, 176], ['Mars', '#E0683E', 22, 110], ['Jupiter', '#E8B777', 50, 190], ['Saturn', '#F6DC83', 40, 104], ['Neptune', '#5B6EF5', 30, 168]];
const px = (i) => -330 + i * 110;

export const fixtures = {
  // A painting in a gold frame. Tap it and the gallery hangs a different one.
  painting: {
    box: [-120, -180, 240, 184],
    init: { n: 0 },
    draw(st, f) {
      const arts = f.p.arts || ['🌻', '🌊', '🌌', '🗻', '🦋', '🌈'];
      const bgs = ['#DFF7D8', '#BFEAFF', '#27306B', '#FFE3EF', '#FFF4C9', '#DFF4FF'];
      const n = (st.n + (f.p.n || 0)) % arts.length;
      return L('M-50,-170 L0,-180 L50,-170', '#B8C0CC', 3) + R(-112, -170, 224, 166, 16, '#E0A800') + R(-104, -162, 208, 150, 12, '#FFD23F') + R(-90, -148, 180, 122, 6, bgs[n % bgs.length]) + EM(0, -86, 84, arts[n]) +
        [[-104, -162], [96, -162], [-104, -20], [96, -20]].map(([x, y]) => C(x + 4, y + 4, 9, '#E0A800')).join('') + R(-34, 2, 68, 14, 4, '#fff') + L('M-22,9 h44', '#B8C0CC', 3);
    },
    tap(api, f) { f.st.n = (f.st.n + 1) % 6; api.sfx('pop'); api.puff(f.x, f.y - 90, ['✨'], 3, 22); },
  },

  // Tap to dig up the next part of the skeleton. When the skull goes on, it roars.
  dinoBones: {
    box: [-330, -440, 660, 444],
    init: { n: 1 },
    draw(st, f) {
      const n = st.n, b = (d, w) => L(d, BONE_D, w + 5) + L(d, BONE, w);
      let s = '';
      if (n >= 1) s += b('M-44,-226 L-76,-150 L-108,-96 L-84,-36 h50', 15) + b('M-18,-232 L14,-152 L-28,-92 L2,-36 h54', 17) + C(-30, -232, 26, BONE_D) + C(-30, -232, 22, BONE);
      if (n >= 2) s += b('M-30,-232 Q-150,-250 -292,-160', 11) + L('M-30,-232 Q-150,-250 -292,-160', BONE, 24, 'stroke-dasharray="5 21" stroke-linecap="butt"') +
        b('M-30,-232 Q50,-262 128,-318', 13) + L('M-30,-232 Q50,-262 128,-318', BONE, 28, 'stroke-dasharray="5 19" stroke-linecap="butt"');
      if (n >= 3) s += [0, 1, 2, 3].map((i) => b(`M${16 + i * 26},${-252 - i * 14} q-22,56 10,${92 - i * 6}`, 6)).join('') + b('M104,-292 l34,32 l-14,18 M92,-284 l26,40', 7);
      if (n >= 4) s += G(P('M146,-296 q64,26 128,4 l-2,16 q-66,22 -122,-4Z', BONE, `stroke="${BONE_D}" stroke-width="4"`), f.on ? 'transform="rotate(14 150 -300)"' : '') +
        P('M118,-322 q6,-58 74,-60 q72,-2 96,40 q6,16 -8,22 h-92 q-34,12 -70,-2Z', BONE, `stroke="${BONE_D}" stroke-width="4"`) + C(188, -348, 13, '#5A4A6A') + C(266, -336, 5, '#5A4A6A') +
        P('M186,-300 l9,16 l9,-16 l9,16 l9,-16 l9,16 l9,-16 l9,16 l9,-16', BONE, `stroke="${BONE_D}" stroke-width="3" stroke-linejoin="round"`);
      return R(-310, -34, 620, 34, 12, '#8A5A3C') + R(-310, -34, 620, 10, 5, '#A9713F') + R(-70, -26, 140, 22, 6, '#FFD23F') + TX(0, -9, 16, 'T. REX', '#8A5A3C') +
        (n < 4 ? EM(210 - n * 30, -52, 34, '🦴') + EM(250 - n * 20, -48, 28, '🦴') + G(EM(150, -120, 34, '⛏️'), 'class="a-bob"') : '') +
        G(s, f.on ? 'class="a-flick" style="animation-duration:.12s;transform-origin:50% 100%"' : '');
    },
    surfaces: [{ x1: -300, x2: 300, y: -34 }],
    tap(api, f) {
      if (f.on) return;
      if (f.st.n < 4) {
        f.st.n++;
        api.sfx('pop');
        api.puff(f.x, f.y - 200, ['🦴', '✨'], 4, 24);
        if (f.st.n < 4) return;
      }
      f.on = true;
      api.sfx('roar');
      later(api, f, 900, () => { f.on = false; });
    },
  },

  // Tap the lid: there is a mummy inside, and sometimes a little treasure.
  mummyCase: {
    box: [-120, -400, 260, 400],
    draw(st) {
      const gold = '#FFD23F', blue = '#3F6FE0';
      const shell = 'M-84,0 L-96,-250 Q-96,-384 0,-390 Q96,-384 96,-250 L84,0Z';
      const back = P(shell, '#8A5A3C') + P('M-70,-8 L-80,-250 Q-80,-366 0,-372 Q80,-366 80,-250 L70,-8Z', '#3A2A22') +
        (st.open ? P('M-52,-14 L-58,-230 Q-58,-330 0,-336 Q58,-330 58,-230 L52,-14Z', '#F2E9D8') + [-292, -252, -212, -172, -132, -92, -52].map((y, i) => L(`M-56,${y} L56,${y + (i % 2 ? -14 : 14)}`, '#D9CBB0', 5)).join('') +
          R(-40, -300, 80, 26, 10, '#3A2A22') + G(C(-18, -287, 8, '#FFE45C') + C(18, -287, 8, '#FFE45C') + C(-18, -287, 3, '#3A2A22') + C(18, -287, 3, '#3A2A22'), 'class="blink"') : '');
      const lid = P(shell, gold) + P('M-60,-18 L-70,-240 Q-70,-352 0,-358 Q70,-352 70,-240 L60,-18Z', 'none', 'stroke="#E0A800" stroke-width="6"') +
        P('M-74,-250 Q-78,-372 0,-378 Q78,-372 74,-250 L52,-232 Q0,-262 -52,-232Z', blue) + [-58, -34, 34, 58].map((x) => L(`M${x},-360 V-244`, gold, 7)).join('') +
        E(0, -292, 44, 52, '#F4C56A') + C(-17, -300, 6, '#3A2A22') + C(17, -300, 6, '#3A2A22') + L('M-28,-312 h20 M8,-312 h20', '#3A2A22', 4) + L('M-10,-272 q10,8 20,0', '#B5651D', 4) + R(-8, -246, 16, 30, 6, blue) +
        [-190, -150, -110, -70].map((y, i) => R(-66 + i * 3, y, 132 - i * 6, 22, 6, i % 2 ? '#E0683E' : blue)).join('') + EM(0, -40, 26, '🪲');
      return { back, front: st.open ? G(lid, 'transform="translate(128,0) scale(.46,1)"') : lid };
    },
    tap(api, f) {
      f.st.open = !f.st.open;
      api.sfx(f.st.open ? 'open' : 'close');
      if (!f.st.open) return;
      api.sfx('boo');
      if (Math.random() < 0.6) api.spawn(api.pick(LOOT), f.x, f.y - 120, { vy: -620, vx: api.rand(-260, -120) });
    },
  },

  // Whatever you put on the plinth sits under the glass.
  displayCase: {
    box: [-92, -262, 184, 262],
    ghostFront: true,
    draw: (st, f) => ({
      back: R(-70, -120, 140, 120, 10, f.p.color || '#E8DFD0') + R(-70, -120, 140, 14, 0, '#000', 'opacity=".06"') + R(-80, -136, 160, 20, 8, '#fff') + R(-26, -78, 52, 22, 5, '#FFD23F') + L('M-16,-67 h32', '#8A5A3C', 3) + R(-66, -250, 132, 114, 14, '#F4FBFF'),
      front: R(-66, -250, 132, 114, 14, '#BFEAFF', 'opacity=".25"') + R(-66, -250, 132, 114, 14, 'none', 'stroke="#fff" stroke-width="6"') + L('M-48,-226 L-28,-240 M-50,-204 L-12,-236', '#fff', 5, 'opacity=".7"'),
    }),
    surfaces: [{ x1: -54, x2: 54, y: -136, behind: true, char: false }],
  },

  // The planets hang from the ceiling. Tap one to hear its name.
  planets: {
    box: [-400, -20, 800, 300],
    draw(st, f) {
      return PLANETS.map(([name, c, r, drop], i) => {
        const x = px(i), hot = f.hot === i;
        let extra = '';
        if (name === 'Earth') extra = P(`M${x - 16},${drop - 12} q12,-8 18,4 q8,10 -4,16 q-12,2 -14,-20Z M${x + 6},${drop + 6} q10,-2 12,8 q-8,8 -12,-8Z`, '#5FD068');
        if (name === 'Jupiter') extra = `<svg x="${x - r}" y="${drop - r}" width="${r * 2}" height="${r * 2}" viewBox="${-r} ${-r} ${r * 2} ${r * 2}"><clipPath id="jp"><circle r="${r}"/></clipPath><g clip-path="url(#jp)">` + R(-r, -22, r * 2, 10, 0, '#C98B5A') + R(-r, 2, r * 2, 14, 0, '#D9A066') + E(16, 10, 12, 7, '#E0683E') + R(-r, 28, r * 2, 8, 0, '#C98B5A') + `</g></svg>`;
        if (name === 'Saturn') extra = E(x, drop, r + 26, 10, 'none', 'stroke="#E8B777" stroke-width="8"');
        if (name === 'Mars') extra = C(x - 6, drop - 4, 5, '#B5512C') + C(x + 8, drop + 6, 4, '#B5512C');
        return L(`M${x},-20 V${drop - r}`, '#B8C0CC', 3) + G(C(x, drop, r, c) + extra + P(`M${x - r * 0.6},${drop - r * 0.5} q${r * 0.3},-${r * 0.4} ${r * 0.8},-${r * 0.4}`, 'none', 'stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"'), hot ? 'class="a-pulse"' : 'class="a-bob" style="animation-delay:-' + (i * 0.37).toFixed(2) + 's"');
      }).join('');
    },
    tap(api, f, x) {
      const i = Math.max(0, Math.min(PLANETS.length - 1, Math.round((x + 330) / 110)));
      f.hot = i;
      api.sfx('ding');
      api.speak(PLANETS[i][0]);
      api.word(f.x + px(i), f.y + PLANETS[i][3] + PLANETS[i][2] + 70, PLANETS[i][0]);
      later(api, f, 900, () => { f.hot = -1; });
    },
  },

  // Sit someone at the window, then tap the rocket for lift-off.
  rocketShip: {
    box: [-170, -470, 340, 480],
    draw(st, f) {
      const on = f.on;
      const back = L('M-150,0 L-84,-110 M150,0 L84,-110', '#8D99AE', 12) + R(-160, -10, 320, 14, 7, '#5A6470') + C(0, -262, 66, '#27306B') + C(-24, -284, 4, '#fff') + C(22, -246, 3, '#fff') + C(30, -292, 3, '#fff') +
        (on ? G(P('M-50,-66 Q-60,10 0,60 Q60,10 50,-66Z', '#FF9F43') + P('M-28,-66 Q-32,-10 0,26 Q32,-10 28,-66Z', '#FFE45C'), 'class="a-flick"') : '');
      const front = P('M-92,-130 l-64,84 v-150Z M92,-130 l64,84 v-150Z', '#FF5D6C') +
        P('M0,-462 Q94,-360 94,-180 L94,-66 H-94 L-94,-180 Q-94,-360 0,-462Z M0,-322 a60,60 0 1 0 0.1,0Z', '#F4F7FB', 'fill-rule="evenodd"') +
        P('M0,-462 Q50,-408 72,-340 H-72 Q-50,-408 0,-462Z', '#FF5D6C') + C(0, -262, 60, 'none', 'stroke="#3FA9F5" stroke-width="12"') + C(0, -262, 68, 'none', 'stroke="#DDE6EE" stroke-width="4"') +
        R(-94, -112, 188, 14, 0, '#3FA9F5') + R(-58, -66, 116, 18, 6, '#5A6470') + EM(0, -150, 34, '⭐') + P('M-70,-330 Q-78,-240 -76,-150', 'none', 'stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".7"');
      return { back, front: G(front, on ? 'class="a-flick" style="animation-duration:.1s;transform-origin:50% 50%"' : '') };
    },
    seats: [{ x: 0, y: -146, tuck: true, r: 80, happy: true }],
    tap(api, f) {
      if (f.on) return;
      f.on = true;
      api.sfx('launch');
      api.speak('3, 2, 1, blast off!');
      api.puff(f.x, f.y - 20, ['💨', '☁️', '✨'], 9, 34);
      for (const ch of api.seated(f)) api.setFace(ch, 'wow', 1600);
      later(api, f, 1700, () => { f.on = false; api.puff(f.x, f.y - 430, ['⭐', '🌟'], 6, 26); });
    },
  },
};

const column = (x) => R(x - 34, 60, 68, 440, 0, '#F4EFE6') + [-20, 0, 20].map((d) => L(`M${x + d},84 V476`, '#DCD3C4', 5)).join('') + R(x - 48, 40, 96, 26, 8, '#E8DFD0') + R(x - 48, 474, 96, 28, 8, '#E8DFD0');

export const scenes = {
  museum: {
    name: 'Museum', icon: '🏛️', width: 3460, floorY: 580, startX: 0,
    bg: (st) => `<defs>
        <pattern id="muFloor" width="120" height="70" patternUnits="userSpaceOnUse"><path d="M0,35 L60,0 L120,35 L60,70Z" fill="#fff" opacity=".45"/></pattern>
        <linearGradient id="muSpace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141A4A"/><stop offset="1" stop-color="#3B3F8F"/></linearGradient>
        <radialGradient id="glowY"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></radialGradient>
      </defs>` +
      R(0, 0, 3460, 500, 0, '#E9F1F4') + R(0, 400, 3460, 100, 0, '#C9D6DC') + R(0, 392, 3460, 12, 0, '#fff') +
      // the gallery wall is a deep red, the Egypt room sandy, the space hall midnight blue
      R(330, 0, 800, 392, 0, '#C9485A') + R(330, 0, 800, 392, 0, '#000', 'opacity=".04"') +
      R(1900, 0, 560, 392, 0, '#F4D9A0') + P('M1940,392 L2060,250 L2180,392Z', '#E8C27A') + P('M2060,250 L2100,392 H2180Z', '#D9AE62') + EM(2330, 150, 44, '☀️') + EM(2390, 350, 34, '🐫') +
      R(2460, 0, 1000, 500, 0, 'url(#muSpace)') + [[2520, 300], [2610, 380], [2700, 320], [2820, 420], [2950, 340], [3060, 440], [3130, 300], [3260, 60], [3340, 200], [3400, 380], [2560, 440], [3000, 300]].map(([x, y], i) => C(x, y, 2 + (i % 3), '#fff', `class="a-twinkle" style="animation-delay:-${(i * 0.31).toFixed(2)}s"`)).join('') + EM(3330, 330, 40, '🌙') +
      R(0, 500, 3460, 140, 0, '#D9C7A0') + R(0, 500, 3460, 140, 0, 'url(#muFloor)') + R(0, 486, 3460, 16, 0, '#fff') +
      [300, 1160, 1880].map(column).join('') +
      sign(730, 34, 220, 'GALLERY', '#8A2F3C') + sign(1520, 34, 260, 'DINOSAURS', '#2FB170') + sign(2180, 34, 200, 'EGYPT', '#B5651D') + sign(2790, 340, 200, 'SPACE', '#5B6EF5') +
      // welcome banner and a big leafy fern
      R(60, 70, 190, 250, 14, '#5B6EF5') + P('M60,320 l95,-40 l95,40Z', '#E9F1F4') + EM(155, 150, 70, '🏛️') + TX(155, 232, 26, 'MUSEUM') + TX(155, 262, 18, 'welcome!') +
      // dinosaur hall mural
      E(1520, 400, 330, 70, '#BFE3C2') + EM(1300, 330, 60, '🌋') + EM(1740, 340, 54, '🌴') + EM(1420, 150, 40, '🦕', 'opacity=".5"') + G(EM(1640, 130, 34, '🦅'), 'class="a-bob"'),
    fixtures: [
      { id: 'desk', type: 'counter', x: 150, y: BASE, color: '#5B6EF5' },
      { id: 'art1', type: 'painting', x: 500, y: 300, n: 0 },
      { id: 'art2', type: 'painting', x: 760, y: 300, n: 1 },
      { id: 'art3', type: 'painting', x: 1000, y: 300, n: 2 },
      { id: 'bench', type: 'bench', x: 740, y: BASE },
      { id: 'dino', type: 'dinoBones', x: 1520, y: BASE },
      { id: 'mummy', type: 'mummyCase', x: 2030, y: BASE },
      { id: 'case1', type: 'displayCase', x: 2250, y: BASE, color: '#F4D9A0' },
      { id: 'case2', type: 'displayCase', x: 2400, y: BASE, color: '#F4D9A0' },
      { id: 'case3', type: 'displayCase', x: 2580, y: BASE, color: '#8FA4FF' },
      { id: 'planets', type: 'planets', x: 2850, y: 20 },
      { id: 'rocket', type: 'rocketShip', x: 3284, y: BASE },
    ],
    items: [
      ['globe', 120, 400], ['ticket', 190, 400], ['magnifier', 1010, 580], ['camera', 880, 470],
      ['bone', 1330, 530], ['dino', 1700, 530], ['bronto', 1250, 580],
      ['amphora', 2250, 428], ['crown', 2400, 428], ['planet', 2580, 428], ['moai', 1960, 580], ['scroll', 2150, 580], ['hourglass', 2320, 580],
      ['telescope', 2700, 580], ['ufo', 2800, 580], ['rocket', 3040, 580], ['alien', 2940, 580], ['star', 3100, 580], ['masks', 1100, 580],
    ],
  },
};
