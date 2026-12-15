// Tiny SVG drawing kit shared by all locations.
export const R = (x, y, w, h, r, fill, a = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${a}/>`;
export const C = (cx, cy, r, fill, a = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${a}/>`;
export const E = (cx, cy, rx, ry, fill, a = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${a}/>`;
export const P = (d, fill, a = '') => `<path d="${d}" fill="${fill}" ${a}/>`;
export const L = (d, stroke, w, a = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
export const TX = (x, y, size, text, fill = '#fff', a = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${fill}" font-family="Fredoka, 'Arial Rounded MT Bold', 'Trebuchet MS', system-ui, sans-serif" ${a}>${text}</text>`;
export const EM = (x, y, size, glyph, a = '') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central" class="emo" ${a}>${glyph}</text>`;
export const G = (inner, a = '') => `<g ${a}>${inner}</g>`;

export const FLOOR = 580;   // where loose things stand
export const BASE = 566;    // where furniture stands (a touch further back)
export const WALL = 500;    // where the wall meets the floor

// Runs fn later, but only if the player is still in the same scene.
export function later(api, f, ms, fn) {
  setTimeout(() => { if (api.fix(f.id) === f) { fn(); api.redraw(f); } }, ms);
}

export const stars = (w, h, n, seed = 7) => {
  let s = seed, out = '';
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) out += C((rnd() * w).toFixed(0), (rnd() * h).toFixed(0), (0.8 + rnd() * 1.8).toFixed(1), '#fff', `opacity="${(0.5 + rnd() * 0.5).toFixed(2)}"`);
  return out;
};

// Soft sign board with text
export const sign = (x, y, w, text, fill = '#FF5FA2', col = '#fff') =>
  R(x - w / 2, y - 22, w, 44, 22, fill) + R(x - w / 2 + 4, y - 18, w - 8, 36, 18, 'none', `stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"`) + TX(x, y + 8, 24, text, col);

// Negative animation-delay that phase-locks a CSS animation to the global clock,
// so a swing and the child sitting on it move together.
export const phase = (period, offset = 0) => `-${((performance.now() / 1000 + offset) % period).toFixed(3)}s`;

// ---------- outdoors ----------
export const skyDefs = `<defs>
  <linearGradient id="skyDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6EC6FF"/><stop offset="1" stop-color="#DDF3FF"/></linearGradient>
  <linearGradient id="skyNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141A4A"/><stop offset="1" stop-color="#3B3F8F"/></linearGradient>
  <linearGradient id="seaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58C8F5"/><stop offset="1" stop-color="#2C93E0"/></linearGradient>
  <radialGradient id="glowY"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></radialGradient>
</defs>`;

export const cloud = (x, y, s = 1, delay = 0) =>
  G(G(E(0, 0, 60, 26, '#fff') + E(-36, 8, 36, 20, '#fff') + E(40, 8, 40, 20, '#fff') + E(8, -18, 34, 24, '#fff'), `transform="translate(${x},${y}) scale(${s})"`), `class="a-drift" style="animation-delay:${delay}s;animation-duration:${90 + Math.abs(delay)}s" opacity=".92"`);

export const sky = (w, night, h = 520) =>
  R(0, 0, w, h, 0, night ? 'url(#skyNight)' : 'url(#skyDay)') +
  (night ? stars(w, h - 160, Math.round(w / 22), 9) : cloud(200, 90, 1.1, -5) + cloud(900, 150, 0.8, -40) + cloud(1500, 70, 1, -70) + cloud(2100, 130, 0.9, -20));

// The sun (tap it and it becomes the moon: night falls over the whole scene).
export const sunFixture = {
  box: [-90, -90, 180, 180],
  draw(st, f, env) {
    return env.night
      ? C(0, 0, 56, '#FFF6C9') + C(22, -14, 46, '#232A66') + C(-22, 8, 6, '#EADF9E') + C(-34, -16, 4, '#EADF9E')
      : G(C(0, 0, 78, '#FFE45C', 'opacity=".3"'), 'class="a-pulse"') + C(0, 0, 54, '#FFE45C') + C(-18, -8, 6, '#C98B00') + C(18, -8, 6, '#C98B00') + L('M-16,14 Q0,30 16,14', '#C98B00', 5) + E(-30, 10, 9, 6, '#FF9F43', 'opacity=".6"') + E(30, 10, 9, 6, '#FF9F43', 'opacity=".6"');
  },
  tap(api) { api.toggleNight(); api.sfx('sparkle'); },
};
