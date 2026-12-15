// The talking typer: a big-letter keyboard that fills the screen. Type a word,
// press the green button and the device says it out loud. It has its own keys
// (rather than the phone's keyboard) so they stay big enough for small fingers
// and never cover half the screen.
import { data } from './store.js';
import { sfx, speak } from './audio.js';

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const MAX = 16;
const DEL = '<svg viewBox="0 0 34 24" aria-hidden="true"><path d="M11,2 H29 a3,3 0 0 1 3,3 V19 a3,3 0 0 1 -3,3 H11 L2,12Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M16,8 l8,8 M24,8 l-8,8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

const SPEAKER = '<path d="M4,12 h6 l8,-6 v20 l-8,-6 h-6Z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>';
const SAY = `<svg viewBox="0 0 34 32" aria-hidden="true">${SPEAKER}<path d="M23,11 q4,5 0,10 M27,7 q7,9 0,18" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
const MUTED = `<svg viewBox="0 0 34 32" aria-hidden="true">${SPEAKER}<path d="M23,12 l8,8 M31,12 l-8,8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;

const $ = (id) => document.getElementById(id);
let text = '', onDone = null;

// Only small letters and single spaces, never longer than the screen can show.
export const cleanWord = (s) => String(s || '').toLowerCase().replace(/[^a-z ]/g, '').replace(/ +/g, ' ').replace(/^ /, '').slice(0, MAX);

export const typerOpen = () => !$('typer').hidden;

export function initTyper() {
  const key = (k) => `<button class="ty-key" data-k="${k}">${k}</button>`;
  $('ty-keys').innerHTML =
    `<div class="ty-row">${[...ROWS[0]].map(key).join('')}</div>` +
    `<div class="ty-row">${[...ROWS[1]].map(key).join('')}</div>` +
    `<div class="ty-row">${[...ROWS[2]].map(key).join('')}<button class="ty-key del" data-k="del" aria-label="Rub out">${DEL}</button></div>` +
    `<div class="ty-row"><button class="ty-key space" data-k=" " aria-label="Space"></button></div>`;

  // Letters answer the moment a finger lands, so quick little taps all count.
  $('ty-keys').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    e.preventDefault();
    press(b.dataset.k);
  });
  // The voice has to start from a finished tap, or phones refuse to speak.
  $('ty-say').addEventListener('click', sayIt);
  $('ty-close').addEventListener('click', closeTyper);

  // A real keyboard works too.
  document.addEventListener('keydown', (e) => {
    if (!typerOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'Enter') sayIt();
    else if (k === 'Escape') closeTyper();
    else if (k === 'Backspace') press('del');
    else if (k === ' ' || (k >= 'a' && k <= 'z' && k.length === 1)) press(k);
    else return;
    e.preventDefault();
  });
}

export function openTyper(start, done) {
  text = cleanWord(start);
  onDone = done || null;
  $('ty-say').innerHTML = data.opts.sfx ? SAY : MUTED;   // with sounds switched off the word still bounces
  $('typer').hidden = false;
  render();
}

export function closeTyper() {
  if (!typerOpen()) return;
  $('typer').hidden = true;
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  sfx('pop');
  const done = onDone;
  onDone = null;
  if (done) done(text.trim());
}

function press(k) {
  const b = $('ty-keys').querySelector(`[data-k="${k}"]`);
  if (b) { b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 130); }
  const before = text;
  text = k === 'del' ? text.slice(0, -1) : cleanWord(text + k);
  if (text === before) { sfx('tick'); return; }   // nothing to rub out, or no room left
  sfx(k === 'del' ? 'drop' : 'tap');
  render();
}

function sayIt() {
  const w = text.trim();
  if (!w) { sfx('tick'); return; }
  speak(w);
  const el = $('ty-word');
  el.classList.remove('said');
  void el.offsetWidth;   // restart the bounce
  el.classList.add('said');
}

function render() {
  $('ty-text').textContent = text;
  $('ty-word').style.setProperty('--n', Math.max(6, text.length + 1));
  $('ty-say').classList.toggle('ready', !!text.trim());
}
