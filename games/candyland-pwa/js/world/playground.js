// The Playground: a climbing fort, monkey bars, a seesaw, a merry-go-round, spring riders and a basketball hoop.
import { R, C, E, P, L, TX, EM, G, BASE, phase, skyDefs, sky } from './kit.js';

export const fixtures = {
  fort: {
    box: [-300, -450, 600, 454],
    draw: () => L('M-150,0 V-330 M100,0 V-330 M-20,0 V-236', '#B97F45', 16) +
      // climbing net
      L('M-270,0 L-150,-236 M-230,0 L-150,-160 M-190,0 L-150,-84 M-262,-18 H-150 M-232,-76 H-150 M-200,-136 H-150 M-172,-196 H-150', '#E8B777', 6) +
      // slide
      P('M96,-244 Q190,-226 236,-110 Q262,-40 296,-24 L296,-2 Q230,-10 196,-96 Q160,-196 96,-214Z', '#FFD23F') + P('M100,-236 Q186,-218 230,-108', 'none', 'stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-linecap="round"') +
      R(-164, -244, 278, 20, 10, '#C98B5A') + L('M-156,-244 V-300 H106 V-244', '#FF5D6C', 9) + [-100, -40, 20, 70].map((x) => L(`M${x},-300 V-244`, '#FF5D6C', 6)).join('') +
      P('M-186,-326 L-25,-446 L136,-326Z', '#3FA9F5') + P('M-186,-326 L-25,-446 L-25,-326Z', '#5BB8FF') + L('M-25,-446 V-450', '#8A5A3C', 4) + R(-120, -110, 190, 110, 12, '#E8B777') + R(-90, -84, 60, 50, 10, '#BFEAFF') + R(-10, -76, 56, 76, 10, '#8A5A3C') + EM(-60, -60, 26, '⭐'),
    surfaces: [{ x1: -156, x2: 96, y: -244 }],
    seats: [{
      x: 126, y: -246, r: 62,
      onSit(api, f, ch, i, quiet) {
        api.release(ch);
        if (quiet) { api.stand(ch); return; }
        api.sfx('slide');
        api.setFace(ch, 'happy', 1500);
        api.glide(ch, [[f.x + 150, f.y - 226], [f.x + 216, f.y - 116], [f.x + 304, f.y - 6]], 340, () => { api.stand(ch); api.sfx('giggle'); }, 700);
      },
    }],
  },

  monkeyBars: {
    box: [-240, -350, 480, 350],
    draw: () => L('M-204,0 V-320 M204,0 V-320 M-170,0 V-300 M170,0 V-300', '#3FA9F5', 12) + [-60, -130, -200, -260].map((y) => L(`M-204,${y} H-170 M170,${y} H204`, '#8FD3FE', 8)).join('') +
      L('M-210,-314 H210', '#FF5D6C', 14) + [-150, -100, -50, 0, 50, 100, 150].map((x) => L(`M${x},-322 V-306`, '#FFD23F', 8)).join(''),
    seats: [-110, 0, 110].map((x, i) => ({ x, y: -166, pose: 'held', anim: 'swing', pivot: -144, period: 2.6, offset: i * 0.7, r: 60, happy: true })),
  },

  seesaw: {
    box: [-270, -200, 540, 204],
    draw(st, f) {
      const going = f.occ[0] || f.occ[1];
      return P('M-46,0 L0,-74 L46,0Z', '#3FA9F5') + C(0, -70, 12, '#2D3142') +
        G(R(-246, -86, 492, 20, 10, '#FF5D6C') + R(-246, -86, 492, 7, 3, '#fff', 'opacity=".3"') + R(-236, -98, 90, 16, 8, '#FFD23F') + R(146, -98, 90, 16, 8, '#FFD23F') +
          L('M-150,-88 V-130 H-126 M150,-88 V-130 H126', '#8D99AE', 8), going ? `class="a-seesaw" style="transform-origin:0px -70px;animation-delay:${phase(2.4)}"` : 'transform="rotate(-7 0 -70)"');
    },
    seats: [
      { x: -190, y: -92, anim: 'seesaw', pivotX: 190, pivot: 22, period: 2.4, r: 70, happy: true },
      { x: 190, y: -92, anim: 'seesaw', pivotX: -190, pivot: 22, period: 2.4, r: 70, happy: true },
    ],
    onSeat(api, f) { if (api.seated(f).length) api.sfx('boing'); },
  },

  merryGo: {
    box: [-240, -230, 480, 240],
    draw() {
      const post = (i) => G(L('M0,-20 V-150', '#FFD23F', 9) + C(0, -152, 11, '#FF5D6C') + R(-34, -70, 68, 14, 7, ['#FF5D6C', '#5FD068', '#3FA9F5'][i]), `class="a-carousel" style="animation-delay:${phase(3.2, i * 1.07)}"`);
      return E(0, -6, 214, 22, '#8D99AE') + E(0, -16, 206, 22, '#A66BF0') + E(0, -20, 150, 13, '#C9A7F5') + L('M0,-20 V-210', '#8D99AE', 14) + P('M-70,-200 Q0,-236 70,-200Z', '#FF9F43') +
        G(post(0), 'transform="translate(-110,0)"') + G(post(1), '') + G(post(2), 'transform="translate(110,0)"');
    },
    seats: [0, 1, 2].map((i) => ({ x: -110 + i * 110, y: -66, anim: 'carousel', period: 3.2, offset: i * 1.07, r: 56, happy: true })),
    onSeat() {},
  },

  springRider: {
    box: [-90, -180, 180, 184],
    draw(st, f) {
      const c = f.p.color || '#FFD23F';
      return R(-40, -8, 80, 10, 5, '#5A6470') + L('M-16,-8 l32,-12 l-32,-12 l32,-12 l-32,-12 l16,-6', '#8D99AE', 7) +
        G(P('M-66,-96 Q-70,-60 -30,-58 H30 Q64,-60 60,-96 Q56,-116 30,-112 H-20 Q-34,-150 -62,-144 Q-84,-136 -72,-112Z', c) + C(-58, -128, 6, '#2D3142') + P('M-84,-124 l-18,6 l18,8Z', '#FF9F43') +
          L('M-12,-110 V-134 H12', '#8D99AE', 7) + R(-30, -116, 70, 14, 7, '#fff', 'opacity=".35"'), f.occ[0] ? `class="a-spring" style="transform-origin:0px 0px;animation-delay:${phase(1)}"` : '');
    },
    seats: [{ x: 6, y: -110, anim: 'spring', pivot: 110, period: 1, r: 58, happy: true }],
    onSeat(api, f) { if (api.seated(f).length) api.sfx('boing'); },
  },

  hoop: {
    box: [-140, -440, 280, 444],
    init: { n: 0 },
    draw: (st) => L('M80,0 V-380 H40', '#8D99AE', 14) + R(46, -8, 68, 12, 6, '#5A6470') + R(-80, -420, 130, 104, 12, '#fff') + R(-80, -420, 130, 104, 12, 'none', 'stroke="#FF5D6C" stroke-width="6"') +
      R(-52, -372, 60, 44, 4, 'none', 'stroke="#FF5D6C" stroke-width="5"') + TX(18, -384, 30, String(st.n), '#3FA9F5') +
      E(-40, -310, 46, 10, 'none', 'stroke="#FF9F43" stroke-width="8"') + L('M-82,-306 L-64,-250 M-56,-302 L-48,-250 M-24,-302 L-32,-250 M2,-306 L-16,-250 M-64,-250 H-16', '#fff', 4, 'opacity=".9"'),
    accept(api, f, item, x, y) {
      if (!item.def.bounce || y < -420 || y > -230 || Math.abs(x + 40) > 80) return false;
      f.st.n = (f.st.n + 1) % 100;
      api.sfx('yay');
      api.puff(f.x - 40, f.y - 330, ['⭐', '✨'], 6, 26);
      item.x = f.x - 40; item.y = f.y - 300;
      api.startFall(item, { vy: 200 });
      return true;
    },
  },
};

const hop = (x, y) => [[0, 0, 1], [1, 0, 2], [2, -0.5, 3], [2, 0.5, 4], [3, 0, 5], [4, -0.5, 6], [4, 0.5, 7], [5, 0, 8]].map(([c, r, n]) => P(`M${x + c * 46 + r * 14},${y + r * 22} h44 l8,22 h-44Z`, ['#FF8FB1', '#8FD3FE', '#FFD23F', '#A8E6CF'][n % 4], 'opacity=".9"') + TX(x + c * 46 + r * 14 + 26, y + r * 22 + 18, 14, String(n), '#fff')).join('');

export const scenes = {
  playground: {
    name: 'Playground', icon: '🛝', width: 3080, floorY: 580, startX: 100,
    bg: (st) => skyDefs + sky(3080, st.night) +
      P('M0,420 Q380,320 760,410 Q1140,330 1520,410 Q1900,330 2280,410 Q2700,330 3080,400 V640 H0Z', st.night ? '#3E7F6A' : '#A8E6B0') + R(0, 470, 3080, 170, 0, '#8FE39A') +
      P('M0,530 Q800,508 1540,530 Q2300,508 3080,530 V640 H0Z', '#F3C98F') + P('M0,560 Q800,544 1540,560 Q2300,544 3080,560 V640 H0Z', '#EDBB7A', 'opacity=".6"') +
      [...Array(40)].map((_, i) => R(30 + i * 78, 404, 16, 64, 6, '#fff', 'opacity=".9"')).join('') + R(0, 420, 3080, 10, 5, '#fff', 'opacity=".9"') + R(0, 446, 3080, 10, 5, '#fff', 'opacity=".9"') +
      [[700, 470, 1.1], [1700, 474, 1], [2470, 470, 1.2]].map(([x, y, s]) => G(E(0, 0, 60, 34, '#4FB85F') + E(-40, 10, 36, 24, '#5FC46A') + E(44, 10, 34, 22, '#5FC46A') + C(-10, -8, 5, '#FF7EB9') + C(24, 2, 5, '#FFD23F'), `transform="translate(${x},${y}) scale(${s})"`)).join('') +
      hop(2090, 556) + G(EM(1100, 250, 26, '🦋'), 'class="a-flutter"') + G(EM(2300, 200, 26, '🐦'), 'class="a-flutter" style="animation-duration:14s"') + G(EM(1880, 120, 50, '🪁'), 'class="a-bob"'),
    fixtures: [
      { id: 'sun', type: 'sun', x: 760, y: 110 },
      { id: 'fort', type: 'fort', x: 400, y: BASE },
      { id: 'bars', type: 'monkeyBars', x: 980, y: BASE },
      { id: 'saw', type: 'seesaw', x: 1500, y: BASE },
      { id: 'go', type: 'merryGo', x: 2010, y: BASE },
      { id: 'duckie', type: 'springRider', x: 2360, y: BASE, color: '#FFD23F' },
      { id: 'duckie2', type: 'springRider', x: 2520, y: BASE, color: '#FF8FC7' },
      { id: 'hoop', type: 'hoop', x: 2760, y: BASE },
      { id: 'bench', type: 'bench', x: 2940, y: BASE - 14 },
    ],
    items: [
      ['basketball', 2640, 580], ['basketball', 2840, 580], ['ball', 1240, 580], ['tennis', 1760, 580], ['kite', 760, 580], ['scooter', 1180, 580], ['skateboard', 2240, 580],
      ['yoyo', 320, 320], ['balloon', 640, 300], ['juice', 2890, 458], ['sandwich', 2990, 458], ['whistle', 700, 580],
    ],
  },
};
