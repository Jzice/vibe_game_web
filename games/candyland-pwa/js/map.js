// The town map: a wide illustrated overview (swipe sideways) with a tappable building per location.
import { R, C, E, P, L, TX, EM, G } from './world/kit.js';
import { avatarSvg } from './avatar.js';

export const MAP_W = 3720;

const label = (text, w, fill) =>
  R(-w / 2, 8, w, 40, 20, '#fff') + R(-w / 2 + 4, 12, w - 8, 32, 16, fill) + TX(0, 35, 20, text, '#fff');

const lolly = (x, y, s, c1, c2) =>
  G(R(-4, -70, 8, 74, 4, '#fff') + C(0, -92, 34, c1) + L('M0,-92 m-20,0 a20,20 0 1 1 20,20 a12,12 0 1 1 -12,-12', c2, 8) + E(0, 2, 22, 6, '#000', 'opacity=".08"'), `transform="translate(${x},${y}) scale(${s})"`);

const gumdrop = (x, y, s, c) => G(P('M-30,0 q0,-52 30,-52 q30,0 30,52Z', c) + E(-10, -34, 7, 10, '#fff', 'opacity=".45"'), `transform="translate(${x},${y}) scale(${s})"`);

const cloud = (x, y, s, delay) => G(G(E(0, 0, 60, 26, '#fff') + E(-36, 8, 36, 20, '#fff') + E(40, 8, 40, 20, '#fff') + E(8, -18, 34, 24, '#fff'), `transform="translate(${x},${y}) scale(${s})"`), `class="a-drift" style="animation-delay:${delay}s;animation-duration:120s" opacity=".95"`);

const shadow = E(0, 0, 150, 22, '#000', 'opacity=".1"');
const awning = (y, c1, c2) => [-112, -80, -48, -16, 16, 48, 80].map((x, i) => P(`M${x},${y} h32 v20 a16,16 0 0 1 -32,0Z`, i % 2 ? c1 : c2)).join('');
const win = (x, y, w = 42, h = 42) => R(x, y, w, h, 10, '#fff') + R(x + 6, y + 6, w - 12, h - 12, 6, '#9EDBFF');

const PLACES = {
  home: {
    x: 500, y: 330, name: "Gabriel's House", w: 210, color: '#5B6EF5',
    art: () => shadow + R(52, -212, 28, 60, 6, '#C98B5A') + G(EM(70, -236, 24, '💗'), 'class="a-bob"') +
      R(-96, -136, 192, 136, 16, '#FFF4E0') + P('M-122,-126 Q-116,-140 -100,-150 L-12,-218 Q0,-226 12,-218 L100,-150 Q116,-140 122,-126Z', '#FF5D6C') + P('M-104,-130 h208', 'none', 'stroke="#E0424F" stroke-width="8" stroke-linecap="round"') +
      C(0, -170, 18, '#fff') + C(0, -170, 12, '#9EDBFF') + R(-24, -78, 48, 78, 12, '#5B8DEF') + C(12, -40, 5, '#FFE45C') + win(-80, -104) + win(38, -104) +
      E(-84, -4, 34, 20, '#5FC46A') + E(88, -4, 30, 18, '#5FC46A') + EM(-84, -16, 20, '🌷') + EM(90, -14, 18, '🌼'),
  },
  sweets: {
    x: 812, y: 286, name: 'Sweet Shop', w: 170, color: '#FF5FA2',
    art: () => shadow + R(-104, -150, 208, 150, 16, '#FFE3F1') +
      P('M-20,-214 L0,-164 L20,-214Z', '#E8B777') + C(0, -224, 26, '#FF9EC4') + C(-14, -244, 20, '#FFF4E0') + C(14, -246, 20, '#A8E6CF') + C(2, -266, 9, '#FF5D6C') +
      R(-112, -168, 224, 20, 10, '#FF5FA2') + awning(-150, '#fff', '#FF8FC7') +
      R(-84, -104, 76, 66, 12, '#fff') + R(-78, -98, 64, 54, 8, '#BFEAFF') + EM(-46, -70, 30, '🍰') + R(18, -100, 60, 100, 12, '#FF8FC7') + C(66, -50, 5, '#fff') + R(26, -92, 44, 36, 8, '#fff', 'opacity=".55"') +
      EM(-80, -14, 22, '🍭') + EM(96, -10, 20, '🍬'),
  },
  market: {
    x: 1116, y: 340, name: 'Market', w: 140, color: '#2FB170',
    art: () => shadow + R(-104, -140, 208, 140, 16, '#E4F7D4') + R(-70, -196, 140, 50, 16, '#fff') + R(-64, -190, 128, 38, 12, '#2FB170') + EM(-38, -170, 22, '🛒') + TX(12, -163, 20, 'SHOP') +
      R(-112, -152, 224, 18, 9, '#2FB170') + awning(-136, '#fff', '#6FD08C') +
      R(-26, -88, 52, 88, 10, '#9EDBFF') + R(-2, -88, 4, 88, 0, '#fff') + R(-92, -44, 56, 44, 8, '#C98B5A') + EM(-64, -48, 28, '🍎') + R(36, -44, 56, 44, 8, '#C98B5A') + EM(64, -48, 28, '🍌'),
  },
  school: {
    x: 1440, y: 296, name: 'School', w: 130, color: '#E0483E',
    art: () => shadow + R(-116, -120, 232, 120, 12, '#F0A07A') + R(-44, -196, 88, 196, 12, '#E58B63') + P('M-56,-190 L0,-240 L56,-190Z', '#B5512C') + L('M0,-240 V-272', '#8D99AE', 5) + P('M0,-272 l30,10 l-30,10Z', '#FFD23F') +
      C(0, -156, 22, '#fff') + L('M0,-156 V-170 M0,-156 H10', '#4A3A5E', 4) + R(-22, -70, 44, 70, 10, '#5B6EF5') + win(-102, -92) + win(60, -92) + R(-116, -128, 72, 12, 6, '#B5512C') + R(44, -128, 72, 12, 6, '#B5512C') + EM(-84, -10, 22, '✏️') + EM(88, -12, 22, '🍎'),
  },
  pizza: {
    x: 1760, y: 340, name: 'Pizza Place', w: 170, color: '#D8472B',
    art: () => shadow + R(-104, -140, 208, 140, 16, '#FFF1DC') + G(C(0, -196, 44, '#F6C56A') + C(0, -196, 36, '#F2994A') + C(-12, -206, 8, '#D8472B') + C(14, -190, 8, '#D8472B') + C(-6, -178, 7, '#D8472B') + C(12, -212, 5, '#3FA35A'), 'class="a-bob"') +
      R(-112, -154, 224, 18, 9, '#D8472B') + awning(-138, '#fff', '#2FB170') + R(-84, -92, 70, 60, 12, '#fff') + R(-78, -86, 58, 48, 8, '#BFEAFF') + EM(-49, -62, 28, '🍕') + R(14, -92, 62, 92, 12, '#D8472B') + C(64, -46, 5, '#fff') + EM(92, -12, 20, '🧀'),
  },
  hospital: {
    x: 2080, y: 296, name: 'Hospital', w: 150, color: '#3FA9F5',
    art: () => shadow + R(-110, -170, 220, 170, 14, '#fff') + R(-110, -60, 220, 12, 0, '#8FD3FE') + R(-50, -214, 100, 54, 12, '#fff') + C(0, -190, 22, '#FF5D6C') + R(-5, -204, 10, 28, 3, '#fff') + R(-14, -195, 28, 10, 3, '#fff') +
      win(-94, -146, 38, 38) + win(-44, -146, 38, 38) + win(6, -146, 38, 38) + win(56, -146, 38, 38) + win(-94, -100, 38, 34) + win(56, -100, 38, 34) + R(-30, -84, 60, 84, 10, '#9EDBFF') + R(-2, -84, 4, 84, 0, '#fff') + EM(-92, -14, 26, '🚑'),
  },
  therapy: {
    x: 2400, y: 340, name: 'Speech & OT', w: 170, color: '#A66BF0',
    art: () => shadow + R(-104, -136, 208, 136, 20, '#EADBFF') + P('M-116,-128 Q0,-200 116,-128Z', '#A66BF0') + G(R(-44, -214, 88, 56, 22, '#fff') + P('M-14,-160 l-8,18 l22,-18Z', '#fff') + EM(-16, -186, 26, '💬') + EM(18, -186, 24, '⭐'), 'class="a-bob"') +
      C(-62, -84, 24, '#fff') + C(-62, -84, 17, '#9EDBFF') + C(62, -84, 24, '#fff') + C(62, -84, 17, '#9EDBFF') + R(-24, -76, 48, 76, 14, '#FF8FC7') + C(12, -38, 5, '#fff') + EM(-88, -12, 22, '🧩') + EM(90, -12, 22, '🎈'),
  },
  grandma: {
    x: 2740, y: 300, name: "Grandma & Grandpa's", w: 250, color: '#C9785A',
    art: () => shadow + R(40, -196, 26, 56, 6, '#A85C42') + G(C(54, -214, 9, '#fff', 'opacity=".8"') + C(64, -234, 12, '#fff', 'opacity=".7"'), 'class="a-bob"') +
      R(-100, -120, 180, 120, 14, '#F6E2C8') + P('M-124,-112 L-10,-196 L104,-112Z', '#C9785A') + R(-30, -72, 44, 72, 12, '#7FDCCB') + C(4, -36, 4, '#FFE45C') + win(-88, -92, 40, 40) + win(28, -92, 40, 40) +
      // the hot tub
      R(84, -40, 70, 40, 12, '#A9713F') + R(80, -46, 78, 12, 6, '#C98B5A') + E(119, -42, 30, 5, '#7FD6F2') + G(L('M104,-52 q6,-10 0,-20 M132,-52 q6,-10 0,-20', '#fff', 4, 'opacity=".8"'), 'class="a-bob"') + EM(-104, -14, 22, '🌻') + EM(-70, -10, 18, '🌷'),
  },
  park: {
    x: 640, y: 590, name: 'Park', w: 120, color: '#3FA9F5',
    art: () => E(0, 0, 160, 22, '#000', 'opacity=".08"') + R(-92, -74, 14, 74, 6, '#8A5A3C') + C(-86, -112, 54, '#5FC46A') + C(-116, -86, 34, '#6FD07A') + C(-52, -90, 36, '#4FB85F') + EM(-96, -118, 18, '🍎') + EM(-64, -96, 16, '🍎') +
      L('M34,-4 V-104 M100,-4 V-104 M26,-104 H108', '#FF5D6C', 10) + L('M52,-104 V-40 M82,-104 V-40', '#8D99AE', 4) + R(44, -44, 46, 10, 5, '#FFD23F') +
      P('M-34,-70 h36 v10 q30,40 70,56 v10 h-20 q-50,-14 -86,-56Z', '#FFD23F') + L('M-28,-70 V-4 M-4,-70 V-4', '#3FA9F5', 8) + EM(118, -14, 22, '⚽'),
  },
  beach: {
    x: 1050, y: 606, name: 'Beach', w: 130, color: '#FF9F43',
    art: () => E(0, 4, 170, 30, '#FFE7A8') + L('M-70,0 q10,-70 -6,-120', '#B97F45', 12) + G(P('M-76,-120 q-60,-30 -84,14 q46,-22 84,-14Z M-76,-120 q-20,-60 -74,-48 q46,6 74,48Z M-76,-120 q20,-62 76,-44 q-48,2 -76,44Z M-76,-120 q60,-22 82,26 q-40,-30 -82,-26Z', '#3FBF6B'), 'class="a-sway"') +
      L('M40,0 V-110', '#fff', 6) + P('M-30,-104 q70,-66 140,0Z', '#FF5D6C') + P('M-6,-104 q30,-58 46,-62 q16,4 46,62Z', '#fff') + P('M26,-104 q10,-56 14,-62 q4,6 14,62Z', '#FF5D6C') +
      P('M70,0 h70 v-26 h-12 v-10 h-12 v10 h-10 v-22 h-12 v22 h-14Z', '#F4C56A') + L('M103,-48 v-22', '#8A5A3C', 3) + P('M103,-70 l18,7 l-18,7Z', '#FF5FA2') + EM(-10, -16, 26, '🏐') + EM(150, -8, 20, '🐚'),
  },
  waterpark: {
    x: 1700, y: 600, name: 'Waterpark', w: 160, color: '#27B5A5',
    art: () => E(10, 2, 150, 24, '#58C8F5') + E(10, 0, 134, 16, '#8FD8FF') + L('M-96,0 V-170 M-56,0 V-170', '#8D99AE', 8) + R(-108, -176, 66, 12, 6, '#FF5D6C') + P('M-116,-176 L-75,-204 L-34,-176Z', '#FFD23F') +
      L('M-50,-160 Q30,-170 40,-110 Q50,-50 110,-36', '#2C93E0', 30) + L('M-50,-160 Q30,-170 40,-110 Q50,-50 110,-36', '#8FD8FF', 16) + G(EM(120, -40, 26, '💦'), 'class="a-bob"') + EM(-110, -8, 20, '🩴') + EM(60, -8, 24, '🛟'),
  },
  playground: {
    x: 2010, y: 596, name: 'Playground', w: 160, color: '#FF9F43',
    art: () => E(0, 0, 160, 22, '#F3C98F') + L('M-90,0 V-130 M-20,0 V-130', '#B97F45', 10) + R(-100, -100, 90, 12, 6, '#C98B5A') + P('M-110,-128 L-55,-176 L0,-128Z', '#3FA9F5') + P('M-14,-100 Q30,-90 50,-40 Q60,-14 82,-8 L82,2 Q46,-6 32,-40 Q16,-84 -14,-86Z', '#FFD23F') +
      P('M70,0 L92,-30 L114,0Z', '#3FA9F5') + L('M40,-40 L144,-22', '#FF5D6C', 9) + EM(-120, -12, 22, '🏀') + EM(140, -40, 20, '🪁'),
  },
  zoo: {
    x: 2380, y: 606, name: 'Zoo', w: 110, color: '#2FB170',
    art: () => E(0, 0, 170, 22, '#000', 'opacity=".08"') + R(-110, -120, 40, 120, 10, '#E8B777') + R(70, -120, 40, 120, 10, '#E8B777') + P('M-124,-112 Q0,-200 124,-112 L124,-84 Q0,-166 -124,-84Z', '#2FB170') + TX(0, -124, 30, 'ZOO') +
      EM(-90, -150, 40, '🦒') + EM(92, -144, 36, '🦁') + EM(-20, -34, 40, '🐘') + EM(36, -22, 30, '🐧') + EM(140, -16, 26, '🌴') + EM(-144, -14, 24, '🐒'),
  },
  bakery: {
    x: 3070, y: 340, name: 'Bakery', w: 130, color: '#B5651D',
    art: () => shadow + R(60, -200, 28, 60, 6, '#A9713F') + G(C(74, -216, 9, '#fff', 'opacity=".8"') + C(86, -236, 12, '#fff', 'opacity=".7"'), 'class="a-bob"') +
      R(-104, -140, 208, 140, 16, '#FFF4E0') + G(P('M-58,-176 q10,-50 58,-52 q48,2 58,52 q-22,-22 -40,-8 q-18,-16 -36,0 q-18,-14 -40,8Z', '#E8A85C') + P('M-30,-216 q8,18 2,34 M0,-228 v40 M30,-216 q-8,18 -2,34', 'none', 'stroke="#C9853C" stroke-width="5" stroke-linecap="round"'), 'class="a-bob"') +
      R(-112, -154, 224, 18, 9, '#B5651D') + awning(-138, '#fff', '#E8B777') + R(-84, -92, 70, 60, 12, '#fff') + R(-78, -86, 58, 48, 8, '#BFEAFF') + EM(-49, -62, 28, '🥖') + R(14, -92, 62, 92, 12, '#B5651D') + C(64, -46, 5, '#fff') +
      R(22, -84, 46, 34, 8, '#fff', 'opacity=".5"') + EM(-92, -12, 20, '🥐') + EM(96, -12, 20, '🧁'),
  },
  donuts: {
    x: 3400, y: 296, name: 'Donut Shop', w: 170, color: '#FF5FA2',
    art: () => shadow + R(-104, -136, 208, 136, 16, '#BFEFFF') + R(-104, -36, 208, 36, 12, '#FF9EC4') +
      G(C(0, -196, 50, '#E8A85C') + C(0, -196, 43, '#FF7EB9') + C(0, -196, 16, '#D5F0FF') + C(0, -196, 16, 'none', 'stroke="#E8A85C" stroke-width="5"') +
        R(-30, -222, 12, 5, 2.5, '#fff', 'transform="rotate(30 -24 -220)"') + R(16, -226, 12, 5, 2.5, '#FFD23F', 'transform="rotate(-40 22 -224)"') + R(22, -182, 12, 5, 2.5, '#3FA9F5', 'transform="rotate(20 28 -180)"') + R(-34, -180, 12, 5, 2.5, '#5FD068', 'transform="rotate(-20 -28 -178)"') + R(-6, -164, 12, 5, 2.5, '#fff'), 'class="a-bob"') +
      R(-112, -150, 224, 18, 9, '#FF5FA2') + awning(-134, '#fff', '#58C8F5') + R(-86, -92, 76, 56, 12, '#fff') + R(-80, -86, 64, 44, 8, '#BFEAFF') + EM(-48, -64, 28, '🍩') + R(16, -92, 60, 92, 12, '#27B5A5') + C(64, -46, 5, '#fff') + EM(94, -12, 20, '☕'),
  },
  museum: {
    x: 2770, y: 610, name: 'Museum', w: 140, color: '#5B6EF5',
    art: () => E(0, 0, 170, 22, '#000', 'opacity=".1"') + R(-128, -16, 256, 16, 4, '#E8DFD0') + R(-116, -30, 232, 16, 4, '#F4EFE6') + R(-104, -132, 208, 104, 0, '#F4EFE6') +
      [-84, -42, 42, 84].map((x) => R(x - 11, -128, 22, 98, 6, '#fff') + L(`M${x - 4},-120 V-36 M${x + 4},-120 V-36`, '#DCD3C4', 3)).join('') + R(-20, -96, 40, 66, 8, '#5B6EF5') +
      R(-116, -146, 232, 18, 4, '#E8DFD0') + P('M-124,-144 L0,-212 L124,-144Z', '#F4EFE6') + P('M-124,-144 L0,-212 L124,-144Z', 'none', 'stroke="#DCD3C4" stroke-width="6" stroke-linejoin="round"') + EM(0, -166, 30, '🦖') +
      L('M-150,-4 V-150', '#8D99AE', 5) + P('M-150,-150 h44 v70 l-22,-14 l-22,14Z', '#E0483E') + EM(-128, -118, 20, '🖼️') + EM(146, -16, 26, '🏺'),
  },
  arcade: {
    x: 3130, y: 606, name: 'Arcade', w: 130, color: '#A66BF0',
    art: () => E(0, 0, 170, 22, '#000', 'opacity=".1"') + R(-104, -150, 208, 150, 16, '#3B2A6B') + R(-104, -150, 208, 150, 16, 'none', 'stroke="#FF7EB9" stroke-width="5"') +
      R(-92, -212, 184, 58, 22, '#1B1F4B') + R(-92, -212, 184, 58, 22, 'none', 'stroke="#FFE45C" stroke-width="5" class="a-twinkle"') + TX(0, -172, 28, 'ARCADE', '#FFE45C') +
      [-76, -38, 0, 38, 76].map((x, i) => C(x, -138, 6, ['#FF5D6C', '#FFD23F', '#5FD068', '#58C8F5', '#FF7EB9'][i], `class="a-twinkle" style="animation-delay:-${i * 0.2}s"`)).join('') +
      R(-84, -112, 74, 70, 12, '#1B1F4B') + EM(-47, -78, 34, '👾') + R(18, -100, 60, 100, 12, '#58C8F5') + C(66, -50, 5, '#fff') + EM(48, -70, 26, '🕹️') + G(EM(-104, -16, 24, '🎟️'), 'class="a-bob"') + EM(100, -12, 22, '⭐'),
  },
};

const ORDER = ['sweets', 'home', 'market', 'school', 'pizza', 'hospital', 'therapy', 'grandma', 'donuts', 'bakery', 'park', 'beach', 'waterpark', 'playground', 'zoo', 'museum', 'arcade'];
const ROAD = 'M500,340 Q520,420 640,440 Q760,450 812,300 M640,440 Q660,520 640,560 M812,300 Q960,420 1116,350 M1116,350 Q1140,480 1050,560 M640,560 Q840,640 1010,600 ' +
  'M1116,350 Q1280,440 1440,310 Q1600,440 1760,350 Q1920,440 2080,310 Q2240,440 2400,350 Q2570,440 2740,310 M1760,350 Q1780,500 1700,560 M2080,310 Q2100,480 2010,560 M2400,350 Q2440,480 2380,560 M1700,560 Q1860,640 2010,600 Q2200,650 2380,610 ' +
  'M2740,310 Q2900,440 3070,350 Q3230,440 3400,310 M2740,310 Q2790,460 2770,570 M3070,350 Q3110,480 3130,566 M2380,610 Q2570,660 2770,620 Q2950,670 3130,616';

const hills = (y, amp, step, phase, fill) => {
  let d = `M-50,${y}`;
  for (let x = -50 + step, i = 0; x <= MAP_W + step; x += step, i++) d += ` Q${x - step / 2},${y - amp * (0.6 + ((i + phase) % 3) * 0.3)} ${x},${y + ((i + phase) % 2) * 26 - 13}`;
  return P(`${d} V720 H-50Z`, fill);
};

export function mapSvg() {
  let out = `<svg viewBox="0 0 ${MAP_W} 720" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="mSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7CCBFF"/><stop offset=".6" stop-color="#D5F0FF"/></linearGradient>
    <linearGradient id="mSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4FC3F7"/><stop offset="1" stop-color="#2E9BE6"/></linearGradient>
  </defs>
  <rect width="${MAP_W}" height="720" fill="url(#mSky)"/>`;
  out += C(1250, 96, 54, '#FFE45C') + G(C(1250, 96, 74, '#FFE45C', 'opacity=".28"'), 'class="a-pulse"');
  out += cloud(0, 90, 1, -8) + cloud(0, 170, 0.7, -40) + cloud(0, 60, 0.85, -70) + cloud(0, 130, 0.9, -100);
  out += hills(320, 150, 400, 0, '#C9A7F5') + hills(392, 120, 480, 1, '#FFB3D9') + hills(460, 90, 620, 0, '#8FE39A') + hills(552, 70, 760, 1, '#7BD98A');
  // sea bay by the beach
  out += P('M860,720 Q900,600 1100,590 Q1300,570 1440,612 Q1500,660 1516,720Z', '#FFE7A8') + P('M1010,720 Q1080,650 1220,632 Q1340,618 1400,646 Q1444,680 1456,720Z', 'url(#mSea)') +
    G(L('M1130,690 q20,-12 40,0 t40,0 M1280,660 q20,-12 40,0 t40,0', '#fff', 5, 'opacity=".7"'), 'class="a-wave"') + G(EM(1330, 690, 30, '⛵'), 'class="a-bob"');
  // roads
  out += L(ROAD, '#FFF4E0', 26) + L(ROAD, '#F2D9B8', 4, 'stroke-dasharray="2 18"');
  // candy scenery
  out += lolly(360, 420, 0.9, '#FF8FC7', '#fff') + lolly(960, 250, 0.7, '#A8E6CF', '#fff') + lolly(1290, 440, 0.95, '#FFD23F', '#FF9F43') + lolly(410, 610, 1.05, '#8FD3FE', '#fff') + lolly(860, 520, 0.7, '#C9A7F5', '#fff') +
    lolly(1600, 260, 0.8, '#FF8FC7', '#fff') + lolly(1920, 450, 0.9, '#8FD3FE', '#fff') + lolly(2240, 260, 0.75, '#FFD23F', '#FF9F43') + lolly(2570, 470, 0.95, '#A8E6CF', '#fff') + lolly(2940, 440, 1, '#C9A7F5', '#fff') + lolly(3250, 250, 0.8, '#FF8FC7', '#fff') + lolly(3560, 470, 1, '#8FD3FE', '#fff') + lolly(3400, 640, 0.9, '#FFD23F', '#FF9F43') +
    gumdrop(690, 300, 0.8, '#FF9F43') + gumdrop(1270, 300, 0.9, '#FF5FA2') + gumdrop(420, 480, 1, '#A66BF0') + gumdrop(900, 680, 1.1, '#5FD068') + gumdrop(330, 690, 1.2, '#FF5D6C') + gumdrop(1560, 500, 0.8, '#3FA9F5') +
    gumdrop(1880, 300, 0.9, '#5FD068') + gumdrop(2250, 480, 1, '#FF9F43') + gumdrop(2560, 300, 0.8, '#FF5FA2') + gumdrop(2700, 660, 1.2, '#A66BF0') + gumdrop(2950, 690, 1.1, '#3FA9F5') + gumdrop(1520, 690, 1.1, '#FFD23F') + gumdrop(3230, 470, 0.9, '#5FD068') + gumdrop(3600, 300, 0.9, '#FF9F43') + gumdrop(3620, 640, 1.2, '#FF5FA2') + gumdrop(2910, 300, 0.8, '#A66BF0') +
    G(EM(250, 150, 54, '🎈'), 'class="a-bob"') + G(EM(700, 120, 26, '🦋'), 'class="a-flutter"') + G(EM(2000, 110, 26, '🦋'), 'class="a-flutter" style="animation-delay:-4s"') + G(EM(2620, 130, 46, '🎈'), 'class="a-bob" style="animation-delay:-.7s"') + G(EM(3560, 150, 50, '🎈'), 'class="a-bob" style="animation-delay:-.3s"') + G(EM(3150, 110, 26, '🦋'), 'class="a-flutter" style="animation-delay:-2s"');
  for (const id of ORDER) {
    const p = PLACES[id];
    out += `<g class="place" data-scene="${id}" transform="translate(${p.x},${p.y})"><g class="pin"><rect x="-130" y="-235" width="260" height="290" rx="30" fill="#fff" opacity="0"/>${p.art()}${label(p.name, p.w, p.color)}</g></g>`;
  }
  out += `<g id="map-gabriel" transform="translate(372,356) scale(.42)"></g>`;
  return out + '</svg>';
}

export function drawMap(el, gabrielCfg) {
  const left = el.scrollLeft;
  el.innerHTML = mapSvg();
  el.scrollLeft = left;
  // Gabriel stands outside his house, waving.
  const g = el.querySelector('#map-gabriel');
  if (g && gabrielCfg) {
    const tmp = document.createElement('div');
    tmp.innerHTML = avatarSvg(gabrielCfg, { crop: 'full' });
    const body = tmp.querySelector('.body');
    if (body) {
      g.innerHTML = '<ellipse cx="0" cy="2" rx="60" ry="14" fill="#000" opacity=".12"/>';
      g.appendChild(body);
      g.classList.add('ch');
      const armR = g.querySelector('.armR');
      if (armR) armR.setAttribute('transform', `rotate(-150 ${armR.dataset.px} ${armR.dataset.py})`);
    }
  }
}
