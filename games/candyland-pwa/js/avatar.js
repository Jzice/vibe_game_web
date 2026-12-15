// Character art generator. Every character is drawn as SVG from a small config
// object, so avatars are fully editable and cost nothing to store.
// Coordinates: feet at (0,0), y grows downward, head is up at negative y.

export const SKINS = ['#FFE3CC', '#F9CFA7', '#EBB07F', '#CF8C5E', '#A2653F', '#70432B'];
export const HAIR_COLORS = ['#2A1B14', '#4E3020', '#7B4A2A', '#B8732F', '#E3A93C', '#F6DC83', '#D8472B', '#17171C', '#F58DBB', '#5C8FF0', '#6FD0A2', '#B77BEA', '#ECECEC'];
export const EYE_COLORS = ['#3B2416', '#6B4423', '#2F6FB5', '#3E9A63', '#7A7F8C', '#8A56C2'];
export const CLOTH_COLORS = ['#FF5D6C', '#FF9F43', '#FFD23F', '#5FD068', '#27B5A5', '#3FA9F5', '#5B6EF5', '#A66BF0', '#FF7EB9', '#FFFFFF', '#8D99AE', '#2D3142'];

export const HAIR_STYLES = ['swoop', 'short', 'spiky', 'curly', 'buzz', 'bowl', 'mohawk', 'afro', 'long', 'bob', 'pigtails', 'ponytail', 'bun', 'none'];
export const EYE_STYLES = ['big', 'dot', 'lash', 'smile', 'sleepy'];
export const MOUTH_STYLES = ['smile', 'grin', 'cat', 'tongue', 'tiny'];
export const TOP_STYLES = ['tee', 'stripes', 'hoodie', 'overalls', 'jacket', 'dress'];
export const SWIM_TOPS = ['swimsuit', 'swimtop', 'rashguard', 'noshirt'];
export const PRINTS = ['none', 'letter', 'star', 'heart', 'bolt', 'rainbow', 'paw', 'rocket'];
export const BOTTOM_STYLES = ['shorts', 'pants', 'skirt'];
export const SWIM_BOTTOMS = ['trunks', 'swimbottom'];
export const SHOE_STYLES = ['sneakers', 'flipflops', 'barefoot'];
export const GLASSES = ['none', 'round', 'square', 'shades'];
export const SPECIES = ['kid', 'grown', 'dog', 'cat'];

const BODY = {
  kid: { leg: 56, torso: 74, tw: 80, arm: 58, aw: 21, lw: 27, gap: 20, rx: 70, ry: 64 },
  grown: { leg: 100, torso: 98, tw: 88, arm: 82, aw: 22, lw: 29, gap: 21, rx: 65, ry: 60 },
};
export const CHAR_SCALE = 0.82;

export function shade(hex, amt) {
  // amt in [-1, 1]: negative darkens, positive lightens
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round(r + (t - r) * p); g = Math.round(g + (t - g) * p); b = Math.round(b + (t - b) * p);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

function geo(cfg) {
  const B = BODY[cfg.body === 'grown' ? 'grown' : 'kid'];
  const hipY = -(B.leg + 10);
  const shY = hipY - B.torso;
  const cy = shY - B.ry + 16;
  return { ...B, hipY, shY, cy, top: cy - B.ry, px: B.tw / 2 - 5, py: shY + 17 };
}

const isPet = cfg => cfg.body === 'dog' || cfg.body === 'cat';

// ---------- pose maths (shared by the renderer and the scene engine) ----------

export function armAngle(pose, holding) {
  if (pose === 'held') return 152;
  if (pose === 'lie') return 6;
  if (holding) return pose === 'sit' ? 48 : 42;
  return pose === 'sit' ? 14 : 9;
}

function bodyTf(cfg, pose, dir) {
  if (isPet(cfg)) {
    if (pose === 'lie') return { tx: 0, ty: 0, rot: 0 };
    return { tx: 0, ty: 0, rot: 0 };
  }
  const g = geo(cfg);
  if (pose === 'sit') return { tx: 0, ty: g.leg - 4, rot: 0 };
  if (pose === 'lie') {
    const half = -g.top / 2;
    return dir === 'R' ? { tx: -half, ty: -34, rot: 90 } : { tx: half, ty: -34, rot: -90 };
  }
  return { tx: 0, ty: 0, rot: 0 };
}

function applyTf(p, tf) {
  const a = tf.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return { x: (p.x * c - p.y * s + tf.tx) * CHAR_SCALE, y: (p.x * s + p.y * c + tf.ty) * CHAR_SCALE, rot: tf.rot };
}

// Returns positions (in world px relative to the character's anchor) of the
// spots things attach to: mouth, head top, face, both hands, body centre.
export function anchors(cfg, pose = 'stand', dir = 'L', holdL = false, holdR = false) {
  const tf = bodyTf(cfg, pose, dir);
  if (isPet(cfg)) {
    const P = PETS[cfg.body].anchors;
    const out = {};
    for (const k in P) out[k] = applyTf(P[k], tf);
    return out;
  }
  const g = geo(cfg);
  const aL = armAngle(pose, holdL) * Math.PI / 180, aR = armAngle(pose, holdR) * Math.PI / 180;
  return {
    mouth: applyTf({ x: 0, y: g.cy + 30 }, tf),
    head: applyTf({ x: 0, y: g.top + 16 }, tf),
    face: applyTf({ x: 0, y: g.cy + 2 }, tf),
    headC: applyTf({ x: 0, y: g.cy }, tf),
    handL: applyTf({ x: -g.px - g.arm * Math.sin(aL), y: g.py + g.arm * Math.cos(aL) }, tf),
    handR: applyTf({ x: g.px + g.arm * Math.sin(aR), y: g.py + g.arm * Math.cos(aR) }, tf),
    body: applyTf({ x: 0, y: (g.shY + g.hipY) / 2 }, tf),
    hip: applyTf({ x: 0, y: g.hipY }, tf),
  };
}

export function charHeight(cfg) {
  if (isPet(cfg)) return PETS[cfg.body].height * CHAR_SCALE;
  return (-geo(cfg).top + 12) * CHAR_SCALE;
}

// ---------- hair ----------

const HAIR = {
  none: () => ({}),
  buzz: () => ({ front: `<path d="M-69,-12 C-74,-60 -38,-72 0,-72 C38,-72 74,-60 69,-12 C52,-40 -52,-40 -69,-12Z" opacity=".85"/>` }),
  short: () => ({ front: `<path d="M-72,-2 C-82,-62 -40,-84 2,-84 C46,-84 82,-58 72,-2 C68,-24 54,-40 30,-44 C6,-34 -44,-34 -62,-28 C-67,-20 -70,-12 -72,-2Z"/>` }),
  swoop: () => ({ front: `<path d="M-72,0 C-84,-60 -44,-88 0,-88 C28,-88 54,-82 68,-64 C82,-74 96,-66 90,-50 C82,-32 77,-16 72,0 C66,-28 46,-46 14,-40 C-20,-33 -52,-34 -63,-25 C-68,-17 -70,-9 -72,0Z"/><path d="M-30,-70 C0,-80 40,-76 62,-58" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="6" stroke-linecap="round"/>` }),
  spiky: () => ({ front: `<path d="M-72,-2 L-76,-46 L-58,-38 L-58,-74 L-37,-53 L-27,-92 L-7,-59 L10,-96 L24,-59 L45,-84 L48,-49 L72,-62 L67,-30 L73,-2 C56,-36 -52,-38 -72,-2Z" stroke-linejoin="round" stroke-width="6"/>`, stroke: true }),
  bowl: () => ({ front: `<path d="M-74,8 C-86,-62 -42,-86 0,-86 C42,-86 86,-62 74,8 C73,-6 70,-14 66,-20 C30,-29 -30,-29 -66,-20 C-70,-14 -73,-6 -74,8Z"/>` }),
  curly: () => ({
    back: `<circle cx="-62" cy="6" r="22"/><circle cx="62" cy="6" r="22"/>`,
    front: [[-62, -18], [-52, -46], [-30, -66], [0, -74], [30, -66], [52, -46], [62, -18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="24"/>`).join('') + `<path d="M-66,-16 C-60,-64 60,-64 66,-16 C40,-44 -40,-44 -66,-16Z"/>`,
  }),
  afro: () => ({
    back: `<circle cx="0" cy="-20" r="98"/>`,
    front: `<path d="M-67,-14 C-62,-58 -30,-68 0,-68 C30,-68 62,-58 67,-14 C42,-42 -42,-42 -67,-14Z"/>`,
  }),
  mohawk: () => ({ front: `<path d="M-68,-14 C-70,-58 -36,-70 0,-70 C36,-70 70,-58 68,-14 C50,-38 -50,-38 -68,-14Z" opacity=".35"/><path d="M-20,-50 C-30,-108 30,-112 20,-50 C10,-62 -10,-62 -20,-50Z"/>` }),
  long: () => ({
    back: `<path d="M-80,-6 C-90,-72 -44,-92 0,-92 C44,-92 90,-72 80,-6 L88,86 C70,100 46,98 36,92 L-36,92 C-46,98 -70,100 -88,86Z"/>`,
    front: `<path d="M-72,2 C-82,-62 -40,-86 0,-86 C42,-86 82,-62 72,2 C68,-30 40,-54 -8,-58 C-36,-52 -63,-30 -72,2Z"/>`,
  }),
  bob: () => ({
    back: `<path d="M-80,-6 C-90,-72 -44,-92 0,-92 C44,-92 90,-72 80,-6 L84,40 C72,54 56,52 50,44 L-50,44 C-56,52 -72,54 -84,40Z"/>`,
    front: `<path d="M-74,6 C-86,-62 -42,-86 0,-86 C42,-86 86,-62 74,6 C73,-6 70,-14 66,-20 C30,-29 -30,-29 -66,-20 C-70,-14 -73,-6 -74,6Z"/>`,
  }),
  pigtails: () => ({
    back: `<ellipse cx="-92" cy="14" rx="24" ry="36"/><ellipse cx="92" cy="14" rx="24" ry="36"/>`,
    front: `<path d="M-72,0 C-84,-62 -42,-86 0,-86 C42,-86 84,-62 72,0 C66,-28 50,-42 20,-44 C-10,-36 -48,-36 -64,-28 C-68,-20 -70,-10 -72,0Z"/>`,
    extra: `<circle cx="-76" cy="-14" r="9" fill="#FF7EB9"/><circle cx="76" cy="-14" r="9" fill="#FF7EB9"/>`,
  }),
  ponytail: () => ({
    back: `<path d="M34,-74 C104,-92 128,-18 100,50 C92,22 72,-8 48,-30Z"/>`,
    front: `<path d="M-72,0 C-84,-62 -42,-86 0,-86 C42,-86 84,-62 72,0 C66,-28 50,-42 20,-44 C-10,-36 -48,-36 -64,-28 C-68,-20 -70,-10 -72,0Z"/>`,
    extra: `<circle cx="52" cy="-66" r="9" fill="#FFD23F"/>`,
  }),
  bun: () => ({
    back: `<circle cx="0" cy="-88" r="30"/>`,
    front: `<path d="M-72,-2 C-82,-62 -40,-84 2,-84 C46,-84 82,-58 72,-2 C66,-30 44,-48 0,-50 C-40,-48 -66,-30 -72,-2Z"/>`,
    extra: `<path d="M-22,-74 Q0,-66 22,-74" fill="none" stroke="#FF7EB9" stroke-width="7" stroke-linecap="round"/>`,
  }),
};

// ---------- face ----------

function eyesSvg(cfg, skin) {
  const ec = EYE_COLORS[cfg.eyeColor ?? 0] || EYE_COLORS[0];
  const dark = '#2B1A14';
  const one = (x) => {
    switch (cfg.eyes) {
      case 'dot': return `<ellipse cx="${x}" cy="2" rx="9" ry="11.5" fill="${dark}"/><circle cx="${x - 3}" cy="-3" r="3.4" fill="#fff"/>`;
      case 'lash': { const k = x < 0 ? -1 : 1; return `<ellipse cx="${x}" cy="2" rx="9.5" ry="12" fill="${dark}"/><circle cx="${x - 3}" cy="-3" r="3.4" fill="#fff"/><path d="M${x + k * 8.5},-2 l${k * 9},-2 M${x + k * 8.5},5 l${k * 8},3" stroke="${dark}" stroke-width="3.2" stroke-linecap="round"/>`; }
      case 'smile': return `<path d="M${x - 11},5 Q${x},-11 ${x + 11},5" fill="none" stroke="${dark}" stroke-width="5.5" stroke-linecap="round"/>`;
      case 'sleepy': return `<ellipse cx="${x}" cy="3" rx="10" ry="11" fill="${dark}"/><circle cx="${x - 3}" cy="2" r="3" fill="#fff"/><path d="M${x - 13},-9 h26 v8 q-13,-5 -26,0Z" fill="${skin}"/><path d="M${x - 12},-2 q12,-5 24,0" fill="none" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>`;
      default: return `<ellipse cx="${x}" cy="1" rx="13.5" ry="15.5" fill="#fff"/><circle cx="${x}" cy="3" r="9.5" fill="${ec}"/><circle cx="${x}" cy="3" r="5" fill="#17100c"/><circle cx="${x - 4}" cy="-2" r="3.6" fill="#fff"/>`;
    }
  };
  const closed = (x) => `<path d="M${x - 11},1 Q${x},11 ${x + 11},1" fill="none" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>`;
  const happy = (x) => `<path d="M${x - 11},6 Q${x},-10 ${x + 11},6" fill="none" stroke="${dark}" stroke-width="5.5" stroke-linecap="round"/>`;
  const wide = (x) => `<circle cx="${x}" cy="1" r="14" fill="#fff"/><circle cx="${x}" cy="1" r="6" fill="#17100c"/>`;
  return `<g class="e-def"><g class="blink">${one(-26)}${one(26)}</g></g><g class="e-closed">${closed(-26)}${closed(26)}</g><g class="e-happy">${happy(-26)}${happy(26)}</g><g class="e-wide">${wide(-26)}${wide(26)}</g>`;
}

function mouthSvg(cfg) {
  const dark = '#5A2020';
  let def;
  switch (cfg.mouth) {
    case 'grin': def = `<path d="M-17,23 Q0,48 17,23Z" fill="${dark}"/><path d="M-13,25 h26 q-2,6 -13,6 t-13,-6Z" fill="#fff"/>`; break;
    case 'cat': def = `<path d="M-15,26 Q-7,36 0,26 Q7,36 15,26" fill="none" stroke="${dark}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`; break;
    case 'tongue': def = `<path d="M-14,25 Q0,39 14,25" fill="none" stroke="${dark}" stroke-width="4.5" stroke-linecap="round"/><path d="M-1,32 q8,14 14,-2Z" fill="#FF7B93"/>`; break;
    case 'tiny': def = `<path d="M-7,28 Q0,34 7,28" fill="none" stroke="${dark}" stroke-width="4.5" stroke-linecap="round"/>`; break;
    default: def = `<path d="M-15,25 Q0,41 15,25" fill="none" stroke="${dark}" stroke-width="4.8" stroke-linecap="round"/>`;
  }
  return `<g class="m-def">${def}</g>` +
    `<g class="m-open"><ellipse cx="0" cy="32" rx="13" ry="14" fill="${dark}"/><ellipse cx="0" cy="40" rx="8" ry="5" fill="#FF7B93"/></g>` +
    `<g class="m-chew"><ellipse cx="0" cy="31" rx="11" ry="9" fill="${dark}"/></g>` +
    `<g class="m-flat"><ellipse cx="0" cy="31" rx="5" ry="6" fill="${dark}"/></g>` +
    `<g class="m-yuck"><path d="M-15,31 q5,-8 10,0 t10,0 t10,0" fill="none" stroke="${dark}" stroke-width="4.5" stroke-linecap="round"/><path d="M-2,33 q6,16 12,0Z" fill="#7BC96F"/></g>`;
}

function glassesSvg(kind) {
  if (!kind || kind === 'none') return '';
  if (kind === 'shades') return `<g><path d="M-48,-10 h40 v10 a20,18 0 0 1 -40,0Z M8,-10 h40 v10 a20,18 0 0 1 -40,0Z" fill="#20222b"/><path d="M-8,-6 h16 M-48,-7 l-18,-5 M48,-7 l18,-5" stroke="#20222b" stroke-width="5" stroke-linecap="round"/><path d="M-40,-5 l10,0 M16,-5 l10,0" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/></g>`;
  const lens = kind === 'square'
    ? `<rect x="-47" y="-15" width="38" height="33" rx="8"/><rect x="9" y="-15" width="38" height="33" rx="8"/>`
    : `<circle cx="-27" cy="2" r="20"/><circle cx="27" cy="2" r="20"/>`;
  return `<g fill="#fff" fill-opacity=".22" stroke="${kind === 'square' ? '#2D3142' : '#E0483E'}" stroke-width="5">${lens}<path d="M-8,0 q8,-6 16,0 M-47,-2 l-19,-6 M47,-2 l19,-6" fill="none" stroke-linecap="round"/></g>`;
}

// ---------- clothes ----------

function printSvg(kind, cx, cy, col, cfg) {
  const light = '#fff';
  switch (kind) {
    case 'letter': {
      const ch = ((cfg.name || '?').trim()[0] || '?').toUpperCase().replace(/[<>&"]/g, '?');
      return `<text x="${cx}" y="${cy + 13}" font-size="38" font-weight="900" text-anchor="middle" fill="${light}" font-family="Fredoka, 'Arial Rounded MT Bold', system-ui, sans-serif">${ch}</text>`;
    }
    case 'star': return `<path transform="translate(${cx},${cy}) scale(1.05)" d="M0,-17 L5,-6 L17,-5 L8,3 L11,15 L0,9 L-11,15 L-8,3 L-17,-5 L-5,-6Z" fill="#FFE45C" stroke="#FFE45C" stroke-width="3" stroke-linejoin="round"/>`;
    case 'heart': return `<path transform="translate(${cx},${cy + 2})" d="M0,13 C-22,-2 -14,-18 -4,-15 C-1,-14 0,-11 0,-10 C0,-11 1,-14 4,-15 C14,-18 22,-2 0,13Z" fill="#FF5D8F"/>`;
    case 'bolt': return `<path transform="translate(${cx},${cy})" d="M4,-19 L-11,3 L-2,3 L-6,19 L11,-4 L2,-4Z" fill="#FFE45C" stroke="#FFE45C" stroke-width="2.5" stroke-linejoin="round"/>`;
    case 'rainbow': return `<g transform="translate(${cx},${cy + 9})" fill="none" stroke-width="5.2" stroke-linecap="round"><path d="M-18,0 a18,18 0 0 1 36,0" stroke="#FF5D6C"/><path d="M-12.5,0 a12.5,12.5 0 0 1 25,0" stroke="#FFD23F"/><path d="M-7,0 a7,7 0 0 1 14,0" stroke="#3FA9F5"/></g>`;
    case 'paw': return `<g transform="translate(${cx},${cy + 2})" fill="${light}"><ellipse cx="0" cy="6" rx="10" ry="8.5"/><circle cx="-12" cy="-5" r="4.6"/><circle cx="-4.5" cy="-12" r="4.8"/><circle cx="4.5" cy="-12" r="4.8"/><circle cx="12" cy="-5" r="4.6"/></g>`;
    case 'rocket': return `<g transform="translate(${cx},${cy}) rotate(35)"><path d="M0,-20 C10,-10 10,6 6,12 L-6,12 C-10,6 -10,-10 0,-20Z" fill="#fff"/><circle cx="0" cy="-5" r="4.5" fill="#3FA9F5"/><path d="M-6,5 l-8,9 l8,-2Z M6,5 l8,9 l-8,-2Z" fill="#FF5D6C"/><path d="M-4,13 q4,12 8,0Z" fill="#FFD23F"/></g>`;
    default: return '';
  }
}

let uid = 0;

function humanSvg(cfg) {
  const g = geo(cfg);
  const id = 'c' + (++uid);
  const skin = SKINS[cfg.skin ?? 1] || SKINS[1];
  const skinD = shade(skin, -0.14);
  const top = cfg.topColor || '#3FA9F5', topD = shade(top, -0.16);
  const bot = cfg.bottomColor || '#5B6EF5', botD = shade(bot, -0.16);
  const shoe = cfg.shoeColor || '#FF5D6C';
  const hairC = cfg.hairColor || HAIR_COLORS[1];
  const w = g.tw / 2, sh = g.shY, hip = g.hipY, tb = hip + 14;
  const longSleeve = cfg.top === 'hoodie' || cfg.top === 'jacket';
  const tummy = cfg.top === 'noshirt' || cfg.top === 'swimtop';   // tops that leave the tummy bare
  const sleeve = longSleeve ? g.arm - 12 : tummy || cfg.top === 'swimsuit' ? 0 : Math.min(26, g.arm * 0.42);
  const bottoms = cfg.top === 'dress' || cfg.top === 'swimsuit' ? 'none' : (cfg.bottom || 'shorts');
  const legCol = bottoms === 'pants' ? bot : skin;
  const shoes = cfg.shoes || 'sneakers';

  // legs (standing + sitting variants, toggled with CSS by pose)
  const lx = (s) => s * g.gap - g.lw / 2;
  let legsStand = '', legsSit = '';
  for (const s of [-1, 1]) {
    legsStand += `<rect x="${lx(s)}" y="${hip}" width="${g.lw}" height="${g.leg + 2}" rx="${g.lw / 2}" fill="${legCol}"/>`;
    if (bottoms === 'shorts') legsStand += `<path d="M${lx(s) - 2},${hip} h${g.lw + 4} v${Math.min(34, g.leg * 0.5)} h${-(g.lw + 4)}Z" fill="${bot}"/>`;
    if (bottoms === 'trunks') {
      const th = Math.min(44, g.leg * 0.64);
      legsStand += `<path d="M${lx(s) - 3},${hip} h${g.lw + 6} v${th} h${-(g.lw + 6)}Z" fill="${bot}"/><rect x="${s < 0 ? lx(s) - 3 : lx(s) + g.lw - 4}" y="${hip}" width="7" height="${th}" fill="#fff" opacity=".85"/>`;
    }
    const fx = s * (g.gap + 3), sx = s * (g.gap + 2), sy = hip + 50;
    legsSit += `<rect x="${lx(s) - 1}" y="${hip}" width="${g.lw + 2}" height="46" rx="${g.lw / 2}" fill="${bottoms === 'pants' || bottoms === 'shorts' || bottoms === 'trunks' ? bot : skin}"/>`;
    if (shoes === 'barefoot') {
      legsStand += `<ellipse cx="${fx}" cy="-8" rx="18" ry="9.5" fill="${skin}"/><path d="M${fx - 11},-3 q11,5 22,0" fill="none" stroke="${skinD}" stroke-width="2.5" stroke-linecap="round"/>`;
      legsSit += `<ellipse cx="${sx}" cy="${sy}" rx="16" ry="13.5" fill="${skin}"/><ellipse cx="${sx}" cy="${sy + 3}" rx="10" ry="7.5" fill="${shade(skin, 0.22)}"/>`;
    } else if (shoes === 'flipflops') {
      legsStand += `<rect x="${fx - 22}" y="-5" width="44" height="7" rx="3.5" fill="${shoe}"/><ellipse cx="${fx}" cy="-10" rx="18" ry="8.5" fill="${skin}"/><path d="M${fx - 13},-7 L${fx},-17 L${fx + 13},-7" fill="none" stroke="${shoe}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      legsSit += `<ellipse cx="${sx}" cy="${sy}" rx="19" ry="15" fill="${shoe}"/><path d="M${sx - 10},${sy - 3} h20 M${sx - 9},${sy + 5} h18" stroke="${shade(shoe, -0.2)}" stroke-width="3" stroke-linecap="round"/>`;
    } else {
      legsStand += `<ellipse cx="${fx}" cy="-9" rx="21" ry="11.5" fill="${shoe}"/><path d="M${fx - 19},-4 q19,9 38,0" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>`;
      legsSit += `<ellipse cx="${sx}" cy="${sy}" rx="19" ry="15" fill="${shoe}"/><ellipse cx="${sx}" cy="${sy + 4}" rx="13" ry="8" fill="#fff" opacity=".85"/>`;
    }
  }
  const skirt = bottoms === 'skirt' ? `<path d="M${-w + 2},${hip + 4} h${g.tw - 4} l12,40 q-${w + 10},10 -${g.tw + 20},0Z" fill="${bot}"/><path d="M${-w - 9},${hip + 40} q${w + 9},10 ${g.tw + 18},0" fill="none" stroke="${botD}" stroke-width="4"/>` : '';

  // torso
  const torsoPath = `M${-w},${sh + 24} Q${-w},${sh} ${-w + 24},${sh} L${w - 24},${sh} Q${w},${sh} ${w},${sh + 24} L${w + 2},${tb - 12} Q${w + 2},${tb} ${w - 10},${tb} L${-w + 10},${tb} Q${-w - 2},${tb} ${-w - 2},${tb - 12}Z`;
  const pcx = 0, pcy = sh + (tb - sh) * 0.52;
  let torso = `<clipPath id="${id}t"><path d="${torsoPath}"/></clipPath><path d="${torsoPath}" fill="${tummy ? skin : top}"/>`;
  const onTorso = (inner) => `<g clip-path="url(#${id}t)">${inner}</g>`;
  const navel = `<path d="M-3,${tb - 38} q3,4 6,0" fill="none" stroke="${skinD}" stroke-width="3" stroke-linecap="round"/>`;
  let deco = '';
  if (cfg.top === 'stripes') {
    let s = '';
    for (let y = sh + 18; y < tb; y += 22) s += `<rect x="${-w - 4}" y="${y}" width="${g.tw + 8}" height="10" fill="#fff" opacity=".85"/>`;
    deco = onTorso(s);
  } else if (cfg.top === 'swimsuit') {
    // one-piece: cut away at the legs, with the chosen picture on the front
    deco = onTorso(`<ellipse cx="${-w - 5}" cy="${tb + 2}" rx="19" ry="25" fill="${skin}"/><ellipse cx="${w + 5}" cy="${tb + 2}" rx="19" ry="25" fill="${skin}"/>`) + printSvg(cfg.print, pcx, pcy - 4, top, cfg);
  } else if (cfg.top === 'swimtop') {
    const ch = Math.round((tb - sh) * 0.46);
    deco = onTorso(`<rect x="${-w - 4}" y="${sh - 4}" width="${g.tw + 8}" height="${ch + 4}" fill="${top}"/><rect x="${-w - 4}" y="${sh + ch - 6}" width="${g.tw + 8}" height="6" fill="${topD}"/>`) + navel;
  } else if (cfg.top === 'rashguard') {
    deco = onTorso(`<rect x="${-w - 4}" y="${sh}" width="15" height="${tb - sh}" fill="${topD}"/><rect x="${w - 11}" y="${sh}" width="15" height="${tb - sh}" fill="${topD}"/>`) + printSvg(cfg.print, pcx, pcy, top, cfg);
  } else if (cfg.top === 'noshirt') {
    deco = navel;
  } else if (cfg.top === 'hoodie') {
    deco = `<path d="M-22,${tb - 30} h44 q6,0 6,6 v14 h-56 v-14 q0,-6 6,-6Z" fill="${topD}"/><path d="M-9,${sh + 10} v20 M9,${sh + 10} v20" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>` + printSvg(cfg.print, pcx, pcy - 12, top, cfg);
  } else if (cfg.top === 'overalls') {
    deco = `<path d="M-24,${sh + 30} h48 v${tb - sh - 30} h-48Z" fill="${bot}"/><path d="M-20,${sh + 34} L-28,${sh + 2} M20,${sh + 34} L28,${sh + 2}" stroke="${bot}" stroke-width="11" stroke-linecap="round"/><circle cx="-19" cy="${sh + 37}" r="4.5" fill="#FFD23F"/><circle cx="19" cy="${sh + 37}" r="4.5" fill="#FFD23F"/><path d="M${-w - 2},${tb - 16} h${g.tw + 4} v6 q0,10 -12,10 h-${g.tw - 20} q-12,0 -12,-10Z" fill="${bot}"/>`;
  } else if (cfg.top === 'jacket') {
    deco = `<path d="M-13,${sh} h26 l-4,${tb - sh} h-18Z" fill="#fff"/><path d="M-13,${sh} l-6,26 l10,-6 M13,${sh} l6,26 l-10,-6" fill="none" stroke="${topD}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
  } else if (cfg.top === 'dress') {
    torso += `<path d="M${-w},${hip - 6} h${g.tw} l16,${Math.min(58, g.leg * 0.8)} q-${w + 16},12 -${g.tw + 32},0Z" fill="${top}"/><path d="M${-w - 14},${hip - 6 + Math.min(58, g.leg * 0.8) - 2} q${w + 14},12 ${g.tw + 28},0" fill="none" stroke="${topD}" stroke-width="4"/>`;
    deco = `<path d="M${-w - 1},${hip - 10} h${g.tw + 2}" stroke="${topD}" stroke-width="6"/>` + printSvg(cfg.print, pcx, pcy - 8, top, cfg);
  } else {
    deco = printSvg(cfg.print, pcx, pcy, top, cfg);
  }
  // swim bottoms, and whatever is worn under a bare tummy, come up over the hips
  if (bottoms === 'swimbottom' || (tummy && bottoms !== 'none')) {
    deco += onTorso(`<rect x="${-w - 4}" y="${tb - 27}" width="${g.tw + 8}" height="32" fill="${bot}"/>` +
      (bottoms === 'trunks' ? `<rect x="${-w - 4}" y="${tb - 27}" width="${g.tw + 8}" height="6" fill="#fff" opacity=".85"/>` : ''));
  }
  const collar = `<ellipse cx="0" cy="${sh + 1}" rx="16" ry="9" fill="${skin}"/>` +
    `<path d="M-17,${sh + 2} q17,13 34,0" fill="none" stroke="${cfg.top === 'rashguard' ? '#fff' : tummy ? skinD : topD}" stroke-width="${cfg.top === 'rashguard' ? 6 : 3.5}"/>`;

  // arms
  const arm = (s) => {
    const x = s * g.px;
    return `<g class="arm arm${s < 0 ? 'L' : 'R'}" data-px="${x}" data-py="${g.py}" transform="rotate(${-s * 9} ${x} ${g.py})">` +
      `<path d="M${x},${g.py} v${g.arm}" stroke="${skin}" stroke-width="${g.aw}" stroke-linecap="round"/>` +
      (sleeve ? `<path d="M${x},${g.py} v${sleeve}" stroke="${cfg.top === 'rashguard' ? topD : top}" stroke-width="${g.aw + 3}" stroke-linecap="round"/>` : '') +
      `<circle cx="${x}" cy="${g.py + g.arm}" r="${g.aw / 2 + 2.5}" fill="${skin}"/></g>`;
  };

  // head
  const hair = (HAIR[cfg.hair] || HAIR.short)();
  const hairAttr = `fill="${hairC}"${hair.stroke ? ` stroke="${hairC}"` : ''}`;
  const head =
    `<g transform="translate(0,${g.cy})">` +
    (hair.back ? `<g ${hairAttr}>${hair.back}</g>` : '') +
    `<circle cx="${-g.rx + 3}" cy="5" r="13" fill="${skin}"/><circle cx="${g.rx - 3}" cy="5" r="13" fill="${skin}"/>` +
    `<circle cx="${-g.rx + 3}" cy="5" r="6" fill="${skinD}"/><circle cx="${g.rx - 3}" cy="5" r="6" fill="${skinD}"/>` +
    `<ellipse cx="0" cy="0" rx="${g.rx}" ry="${g.ry}" fill="${skin}"/>` +
    (cfg.cheeks !== false ? `<ellipse cx="-44" cy="24" rx="12" ry="8" fill="#FF7B93" opacity=".42"/><ellipse cx="44" cy="24" rx="12" ry="8" fill="#FF7B93" opacity=".42"/>` : '') +
    (cfg.freckles ? `<g fill="${shade(skin, -0.28)}"><circle cx="-46" cy="18" r="2.2"/><circle cx="-38" cy="23" r="2.2"/><circle cx="-52" cy="25" r="2.2"/><circle cx="46" cy="18" r="2.2"/><circle cx="38" cy="23" r="2.2"/><circle cx="52" cy="25" r="2.2"/></g>` : '') +
    `<ellipse cx="0" cy="16" rx="5" ry="3.2" fill="${skinD}"/>` +
    eyesSvg(cfg, skin) + mouthSvg(cfg) +
    `<g class="blush"><ellipse cx="-44" cy="24" rx="15" ry="10" fill="#FF4D6D" opacity=".55"/><ellipse cx="44" cy="24" rx="15" ry="10" fill="#FF4D6D" opacity=".55"/></g>` +
    (hair.front ? `<g ${hairAttr}>${hair.front}</g>` : '') + (hair.extra || '') +
    glassesSvg(cfg.glasses) +
    `</g>`;

  return `<g class="body">` +
    `<g class="legs-stand">${legsStand}</g><g class="legs-sit">${legsSit}</g>` +
    arm(-1) + arm(1) + torso + deco + skirt + collar + head + `</g>`;
}

// ---------- pets ----------

const PETS = {
  dog: {
    height: 150,
    anchors: { mouth: { x: 0, y: -76 }, head: { x: 0, y: -146 }, face: { x: 0, y: -100 }, headC: { x: 0, y: -98 }, handL: { x: -40, y: -20 }, handR: { x: 40, y: -20 }, body: { x: 0, y: -40 }, hip: { x: 0, y: -26 } },
    draw(cfg) {
      const c = cfg.furColor || '#D9995B', d = shade(c, -0.22), l = shade(c, 0.55);
      return `<g class="body"><path class="tail" d="M40,-40 q40,-10 34,-52" fill="none" stroke="${c}" stroke-width="15" stroke-linecap="round"/>` +
        `<ellipse cx="0" cy="-36" rx="50" ry="38" fill="${c}"/><ellipse cx="0" cy="-26" rx="28" ry="24" fill="${l}"/>` +
        `<ellipse cx="-30" cy="-6" rx="17" ry="11" fill="${l}"/><ellipse cx="30" cy="-6" rx="17" ry="11" fill="${l}"/>` +
        `<g transform="translate(0,-98)"><path d="M-50,-30 C-86,-34 -84,24 -64,36 C-54,20 -50,0 -50,-30Z" fill="${d}"/><path d="M50,-30 C86,-34 84,24 64,36 C54,20 50,0 50,-30Z" fill="${d}"/>` +
        `<ellipse cx="0" cy="0" rx="58" ry="50" fill="${c}"/><ellipse cx="0" cy="18" rx="32" ry="25" fill="${l}"/><path d="M14,-44 C40,-48 54,-24 44,-6 C30,-10 18,-22 14,-44Z" fill="${d}" opacity=".7"/>` +
        petFace(8) + `</g>` + collarSvg(cfg, -56) + `</g>`;
    },
  },
  cat: {
    height: 146,
    anchors: { mouth: { x: 0, y: -74 }, head: { x: 0, y: -142 }, face: { x: 0, y: -96 }, headC: { x: 0, y: -94 }, handL: { x: -38, y: -18 }, handR: { x: 38, y: -18 }, body: { x: 0, y: -38 }, hip: { x: 0, y: -24 } },
    draw(cfg) {
      const c = cfg.furColor || '#9AA3B2', d = shade(c, -0.2), l = shade(c, 0.6);
      return `<g class="body"><path class="tail" d="M36,-20 q54,4 40,-58" fill="none" stroke="${c}" stroke-width="14" stroke-linecap="round"/>` +
        `<ellipse cx="0" cy="-34" rx="44" ry="36" fill="${c}"/><ellipse cx="0" cy="-24" rx="24" ry="22" fill="${l}"/>` +
        `<ellipse cx="-24" cy="-6" rx="15" ry="10" fill="${l}"/><ellipse cx="24" cy="-6" rx="15" ry="10" fill="${l}"/>` +
        `<g transform="translate(0,-94)"><path d="M-56,-14 L-50,-64 L-18,-40Z" fill="${c}"/><path d="M56,-14 L50,-64 L18,-40Z" fill="${c}"/><path d="M-48,-22 L-45,-52 L-27,-38Z" fill="#FFB3C7"/><path d="M48,-22 L45,-52 L27,-38Z" fill="#FFB3C7"/>` +
        `<ellipse cx="0" cy="0" rx="58" ry="48" fill="${c}"/><path d="M-12,-46 l5,16 M0,-48 v17 M12,-46 l-5,16" stroke="${d}" stroke-width="5" stroke-linecap="round"/>` +
        `<path d="M-30,20 h-34 M-30,27 l-32,8 M30,20 h34 M30,27 l32,8" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".9"/>` +
        petFace(4, true) + `</g>` + collarSvg(cfg, -54) + `</g>`;
    },
  },
};

function collarSvg(cfg, y) {
  const c = cfg.topColor || '#FF5D6C';
  return `<path d="M-30,${y} q30,16 60,0" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/><circle cx="0" cy="${y + 12}" r="7" fill="#FFD23F"/>`;
}

function petFace(dy, cat) {
  const dark = '#2B1A14';
  const eye = (x) => `<ellipse cx="${x}" cy="${-6 + dy}" rx="8.5" ry="10.5" fill="${dark}"/><circle cx="${x - 3}" cy="${-10 + dy}" r="3.2" fill="#fff"/>`;
  const closed = (x) => `<path d="M${x - 10},${-6 + dy} q10,9 20,0" fill="none" stroke="${dark}" stroke-width="4.5" stroke-linecap="round"/>`;
  const happy = (x) => `<path d="M${x - 10},${-2 + dy} q10,-14 20,0" fill="none" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>`;
  const wide = (x) => `<circle cx="${x}" cy="${-6 + dy}" r="12" fill="#fff"/><circle cx="${x}" cy="${-6 + dy}" r="5.5" fill="${dark}"/>`;
  const my = 16 + dy;
  return `<g class="e-def"><g class="blink">${eye(-24)}${eye(24)}</g></g><g class="e-closed">${closed(-24)}${closed(24)}</g><g class="e-happy">${happy(-24)}${happy(24)}</g><g class="e-wide">${wide(-24)}${wide(24)}</g>` +
    `<path d="M-8,${my - 8} h16 q0,9 -8,10 q-8,-1 -8,-10Z" fill="${cat ? '#FF8FA8' : dark}"/>` +
    `<g class="m-def"><path d="M-13,${my + 6} q6.5,8 13,0 q6.5,8 13,0" fill="none" stroke="${dark}" stroke-width="4" stroke-linecap="round"/></g>` +
    `<g class="m-open"><path d="M-12,${my + 4} h24 q0,20 -12,20 t-12,-20Z" fill="#5A2020"/><ellipse cx="0" cy="${my + 18}" rx="7" ry="6" fill="#FF7B93"/></g>` +
    `<g class="m-chew"><ellipse cx="0" cy="${my + 9}" rx="10" ry="7" fill="#5A2020"/></g>` +
    `<g class="m-flat"><path d="M-8,${my + 7} h16" stroke="${dark}" stroke-width="4" stroke-linecap="round"/></g>` +
    `<g class="m-yuck"><path d="M-12,${my + 8} q4,-6 8,0 t8,0 t8,0" fill="none" stroke="${dark}" stroke-width="4" stroke-linecap="round"/></g>` +
    `<g class="blush"><ellipse cx="-40" cy="${12 + dy}" rx="11" ry="7" fill="#FF4D6D" opacity=".5"/><ellipse cx="40" cy="${12 + dy}" rx="11" ry="7" fill="#FF4D6D" opacity=".5"/></g>`;
}

// ---------- public render ----------

const VB = { x: -130, y: -362, w: 260, h: 380 };

export function avatarSvg(cfg, opts = {}) {
  const inner = isPet(cfg) ? PETS[cfg.body].draw(cfg) : humanSvg(cfg);
  if (opts.crop === 'head') {
    const cy = isPet(cfg) ? PETS[cfg.body].anchors.headC.y - 4 : geo(cfg).cy - 8;
    return `<svg class="ch" viewBox="-104 ${cy - 104} 208 208" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }
  if (opts.crop === 'feet') return `<svg class="ch" viewBox="-45 -60 90 72" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  if (opts.crop === 'full') {
    const h = (isPet(cfg) ? PETS[cfg.body].height : -geo(cfg).top) + 50;
    return `<svg class="ch" viewBox="-130 ${-h} 260 ${h + 14}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }
  const s = CHAR_SCALE;
  return `<svg class="ch" viewBox="${VB.x} ${VB.y} ${VB.w} ${VB.h}" width="${VB.w * s}" height="${VB.h * s}" style="left:${VB.x * s}px;top:${VB.y * s}px" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
}

// Apply a pose to an already-rendered character element.
export function applyPose(root, cfg, pose, dir, holdL, holdR) {
  const body = root.querySelector('.body');
  if (!body) return;
  const tf = bodyTf(cfg, pose, dir);
  body.setAttribute('transform', `translate(${tf.tx} ${tf.ty}) rotate(${tf.rot})`);
  root.dataset.pose = pose;
  if (isPet(cfg)) return;
  const aL = armAngle(pose, holdL), aR = armAngle(pose, holdR);
  const L = root.querySelector('.armL'), R = root.querySelector('.armR');
  if (L) L.setAttribute('transform', `rotate(${aL} ${L.dataset.px} ${L.dataset.py})`);
  if (R) R.setAttribute('transform', `rotate(${-aR} ${R.dataset.px} ${R.dataset.py})`);
}

const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function randomCfg(body = 'kid', name = '') {
  if (body === 'dog' || body === 'cat') {
    return { name, body, furColor: pick(['#D9995B', '#8A5A3C', '#F2E2C4', '#9AA3B2', '#3A3A44', '#F4A261', '#FFFFFF']), topColor: pick(CLOTH_COLORS) };
  }
  const top = pick(TOP_STYLES);
  return {
    name, body,
    skin: Math.floor(Math.random() * SKINS.length),
    hair: pick(HAIR_STYLES.slice(0, -1)), hairColor: pick(HAIR_COLORS.slice(0, 8)),
    eyes: pick(EYE_STYLES), eyeColor: Math.floor(Math.random() * EYE_COLORS.length),
    mouth: pick(MOUTH_STYLES), cheeks: true, freckles: Math.random() < 0.25,
    glasses: Math.random() < 0.2 ? pick(GLASSES.slice(1)) : 'none',
    top, topColor: pick(CLOTH_COLORS.slice(0, 9)), print: pick(PRINTS),
    bottom: pick(BOTTOM_STYLES), bottomColor: pick(CLOTH_COLORS), shoeColor: pick(CLOTH_COLORS),
  };
}
