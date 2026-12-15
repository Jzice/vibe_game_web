// Save data. Everything lives in localStorage on the device: no accounts,
// no network, nothing leaves the phone.

const KEY = 'sweet-town-save-v1';

const CAST = [
  { id: 'gabriel', scene: 'home', x: 760, cfg: { name: 'Gabriel', body: 'kid', skin: 1, hair: 'swoop', hairColor: '#4E3020', eyes: 'big', eyeColor: 0, mouth: 'smile', cheeks: true, glasses: 'none', top: 'tee', topColor: '#3FA9F5', print: 'letter', bottom: 'shorts', bottomColor: '#2D3142', shoeColor: '#FF5D6C' } },
  { id: 'mia', scene: 'home', x: 1010, cfg: { name: 'Mia', body: 'kid', skin: 3, hair: 'pigtails', hairColor: '#2A1B14', eyes: 'lash', eyeColor: 0, mouth: 'grin', cheeks: true, glasses: 'none', top: 'dress', topColor: '#FFD23F', print: 'heart', bottom: 'skirt', bottomColor: '#FF7EB9', shoeColor: '#A66BF0' } },
  { id: 'leo', scene: 'park', x: 900, cfg: { name: 'Leo', body: 'kid', skin: 4, hair: 'curly', hairColor: '#17171C', eyes: 'dot', eyeColor: 0, mouth: 'tongue', cheeks: true, glasses: 'round', top: 'stripes', topColor: '#5FD068', print: 'none', bottom: 'pants', bottomColor: '#5B6EF5', shoeColor: '#FFD23F' } },
  { id: 'zoe', scene: 'beach', x: 860, cfg: { name: 'Zoe', body: 'kid', skin: 0, hair: 'ponytail', hairColor: '#D8472B', eyes: 'big', eyeColor: 3, mouth: 'cat', cheeks: true, freckles: true, glasses: 'none', top: 'overalls', topColor: '#FFFFFF', print: 'none', bottom: 'shorts', bottomColor: '#27B5A5', shoeColor: '#FF9F43' } },
  { id: 'papa', scene: 'home', x: 1616, cfg: { name: 'Papa', body: 'grown', skin: 1, hair: 'short', hairColor: '#4E3020', eyes: 'dot', eyeColor: 0, mouth: 'smile', cheeks: true, glasses: 'square', top: 'hoodie', topColor: '#27B5A5', print: 'none', bottom: 'pants', bottomColor: '#2D3142', shoeColor: '#8D99AE' } },
  { id: 'mama', scene: 'market', x: 700, cfg: { name: 'Mama', body: 'grown', skin: 1, hair: 'long', hairColor: '#7B4A2A', eyes: 'lash', eyeColor: 1, mouth: 'smile', cheeks: true, glasses: 'none', top: 'jacket', topColor: '#FF7EB9', print: 'none', bottom: 'pants', bottomColor: '#5B6EF5', shoeColor: '#FFFFFF' } },
  { id: 'coco', scene: 'sweets', x: 1010, cfg: { name: 'Chef Coco', body: 'grown', skin: 4, hair: 'bun', hairColor: '#17171C', eyes: 'smile', eyeColor: 0, mouth: 'grin', cheeks: true, glasses: 'none', top: 'overalls', topColor: '#FFFFFF', print: 'none', bottom: 'pants', bottomColor: '#FF5D6C', shoeColor: '#2D3142' } },
  { id: 'nana', scene: 'grandma', x: 700, cfg: { name: 'Nana', body: 'grown', skin: 2, hair: 'bob', hairColor: '#ECECEC', eyes: 'smile', eyeColor: 0, mouth: 'tiny', cheeks: true, glasses: 'round', top: 'dress', topColor: '#A66BF0', print: 'star', bottom: 'skirt', bottomColor: '#A66BF0', shoeColor: '#FF7EB9' } },
  { id: 'pip', scene: 'home', x: 560, cfg: { name: 'Pip', body: 'dog', furColor: '#D9995B', topColor: '#FF5D6C' } },
  { id: 'mochi', scene: 'home2', x: 1040, cfg: { name: 'Mochi', body: 'cat', furColor: '#9AA3B2', topColor: '#3FA9F5' } },
  { id: 'grandpa', scene: 'grandma', x: 1250, cfg: { name: 'Grandpa', body: 'grown', skin: 2, hair: 'buzz', hairColor: '#ECECEC', eyes: 'smile', eyeColor: 0, mouth: 'smile', cheeks: true, glasses: 'square', top: 'stripes', topColor: '#5FD068', print: 'none', bottom: 'pants', bottomColor: '#8D99AE', shoeColor: '#7B4A2A' } },
  { id: 'ruby', scene: 'school', x: 330, cfg: { name: 'Ms. Ruby', body: 'grown', skin: 3, hair: 'afro', hairColor: '#2A1B14', eyes: 'lash', eyeColor: 0, mouth: 'grin', cheeks: true, glasses: 'round', top: 'dress', topColor: '#FF9F43', print: 'star', bottom: 'skirt', bottomColor: '#FF9F43', shoeColor: '#5B6EF5' } },
  { id: 'sam', scene: 'hospital', x: 1740, cfg: { name: 'Dr. Sam', body: 'grown', skin: 0, hair: 'short', hairColor: '#B8732F', eyes: 'dot', eyeColor: 0, mouth: 'smile', cheeks: true, glasses: 'none', top: 'jacket', topColor: '#FFFFFF', print: 'none', bottom: 'pants', bottomColor: '#27B5A5', shoeColor: '#2D3142' } },
  { id: 'kay', scene: 'therapy', x: 560, cfg: { name: 'Miss Kay', body: 'grown', skin: 1, hair: 'ponytail', hairColor: '#E3A93C', eyes: 'big', eyeColor: 2, mouth: 'grin', cheeks: true, glasses: 'none', top: 'tee', topColor: '#A66BF0', print: 'heart', bottom: 'pants', bottomColor: '#2D3142', shoeColor: '#FF7EB9' } },
  { id: 'marco', scene: 'pizza', x: 470, cfg: { name: 'Chef Marco', body: 'grown', skin: 2, hair: 'curly', hairColor: '#2A1B14', eyes: 'smile', eyeColor: 0, mouth: 'grin', cheeks: true, glasses: 'none', top: 'overalls', topColor: '#FFFFFF', print: 'none', bottom: 'pants', bottomColor: '#D8472B', shoeColor: '#2D3142' } },
  { id: 'bea', scene: 'bakery', x: 1950, cfg: { name: 'Baker Bea', body: 'grown', skin: 3, hair: 'bun', hairColor: '#7B4A2A', eyes: 'smile', eyeColor: 0, mouth: 'grin', cheeks: true, glasses: 'none', top: 'overalls', topColor: '#FFFFFF', print: 'none', bottom: 'pants', bottomColor: '#FF9F43', shoeColor: '#8D99AE' } },
  { id: 'dottie', scene: 'donuts', x: 1250, cfg: { name: 'Dottie', body: 'grown', skin: 0, hair: 'ponytail', hairColor: '#F58DBB', eyes: 'lash', eyeColor: 2, mouth: 'smile', cheeks: true, freckles: true, glasses: 'none', top: 'stripes', topColor: '#FF7EB9', print: 'none', bottom: 'skirt', bottomColor: '#27B5A5', shoeColor: '#FFFFFF' } },
  { id: 'finch', scene: 'museum', x: 330, cfg: { name: 'Mr. Finch', body: 'grown', skin: 4, hair: 'short', hairColor: '#ECECEC', eyes: 'dot', eyeColor: 0, mouth: 'smile', cheeks: true, glasses: 'round', top: 'jacket', topColor: '#5B6EF5', print: 'none', bottom: 'pants', bottomColor: '#2D3142', shoeColor: '#7B4A2A' } },
  { id: 'ace', scene: 'arcade', x: 2330, cfg: { name: 'Ace', body: 'kid', skin: 2, hair: 'spiky', hairColor: '#17171C', eyes: 'big', eyeColor: 0, mouth: 'grin', cheeks: true, glasses: 'none', top: 'hoodie', topColor: '#A66BF0', print: 'bolt', bottom: 'shorts', bottomColor: '#2D3142', shoeColor: '#FFD23F' } },
];
const FIRST_CAST = ['gabriel', 'mia', 'leo', 'zoe', 'papa', 'mama', 'coco', 'nana', 'pip', 'mochi'];

const seed = (c) => ({ id: c.id, cfg: { ...c.cfg }, scene: c.scene, x: c.x, y: null, pose: 'stand', seat: null, held: {} });

function fresh() {
  const chars = {}, order = [];
  for (const c of CAST) {
    chars[c.id] = seed(c);
    order.push(c.id);
  }
  return { v: 1, chars, order, cast: CAST.map((c) => c.id), scenes: {}, pack: [], opts: { sfx: true, music: true }, n: 1, seen: {} };
}

export let data = fresh();
let timer = 0;

export function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && raw.v === 1 && raw.chars && raw.chars.gabriel) data = raw;
  } catch { /* corrupt or unavailable: start fresh */ }
  data.pack ||= []; data.scenes ||= {}; data.opts ||= { sfx: true, music: true }; data.seen ||= {};
  // Neighbours who moved to town in a later update join existing saves once
  // (and stay away if they were removed afterwards).
  data.cast ||= FIRST_CAST.slice();
  for (const c of CAST) {
    if (data.cast.includes(c.id)) continue;
    data.cast.push(c.id);
    if (!data.chars[c.id]) { data.chars[c.id] = seed(c); data.order.push(c.id); }
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  return data;
}

export function flush() {
  clearTimeout(timer); timer = 0;
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage full or blocked */ }
}

export function save() {
  if (!timer) timer = setTimeout(flush, 500);
}

export function resetAll() {
  data = fresh();
  flush();
}

export function newId(prefix) {
  return prefix + (data.n++).toString(36);
}

addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
