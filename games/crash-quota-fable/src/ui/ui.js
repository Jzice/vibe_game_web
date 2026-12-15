// Screens, HUD, callouts and menu navigation: everything the player reads or presses
// that is not the 3D scene. The DOM is built once inside the #ui overlay; style.css
// gives it the proving-ground signage look and every responsive rule.
//
//   const ui = createUI({ input });
//   ui.onAction = (action, payload) => { ... };
//   ui.show('title', { best, muted, music });
//
// Screens and the data they take
//   'loading' { hint?, progress? (0..1) }
//   'title'   { best: number | null, muted: bool, music: bool }
//   'garage'  { cars: CARS, selected: carId, bests: { [carId]: number } }
//   'hud'     { fresh? }               then ui.setHud(h) every frame; fresh: true = a new race, so
//                                      callouts, the countdown number and the combo banner are cleared
//   'pause'   { muted, music }         (the HUD stays visible underneath)
//   'results' { won, outcome, title, score, best, newBest, carName, stats: [{ label, value }], sub? }
//   'error'   { message }
//
// Actions sent to ui.onAction
//   'start', 'go' { carId }, 'pickCar' { carId }, 'resume', 'restart', 'quit',
//   'toggleMute', 'toggleMusic'
//
// ui.setHud(h) fields (all read every frame, the DOM is only touched when a value changes)
//   time (s left), timeLow, score, lap (1-based), laps, gate (gates cleared this lap), gates,
//   dummiesLeft, dummiesTotal, rivalsLeft, rivalsTotal, speedKmh, damage01, nitro01, boosting,
//   combo: null | { count, t01, name }, powerups: [{ id, name, t01, color }], wrongWay,
//   rivals: [{ name, unit, hp01, wrecked, color }], lapsDone? (laps completed, 0..laps; defaults to lap - 1)
//
// Menus work with the keyboard alone (arrows / WASD move, Enter or Space activate, Escape
// goes back), with touch alone (every target is at least 44 px) and with a mouse.
// Importing this module touches nothing; createUI() needs a document.

import { GAME_TAGLINE, RULES, TEXT } from '../game/config.js';
import { TOUCH_ICONS } from '../sys/input.js';
import { createMinimap } from './minimap.js';

const SCREENS = ['loading', 'title', 'garage', 'hud', 'pause', 'results', 'error'];

/** Callout lifetimes in ms, by kind. */
const TOAST_LIFE = { time: 1500, score: 1500, info: 1600, warn: 1700, power: 1900, combo: 1900 };
const TOAST_POOL = 5;
/** More callouts than this at once would cover the road; small windows get one fewer. */
const TOAST_VISIBLE = 3;
const TOAST_VISIBLE_SMALL = 2;
const SMALL_WINDOW_W = 500;
const SMALL_WINDOW_H = 600;
const POWER_POOL = 4;
const STAT_NAMES = [['speed', 'Speed'], ['accel', 'Accel'], ['armour', 'Armour'], ['weight', 'Weight']];
const OUTCOME_SUB = {
  laps: 'Every lap of the Loop, done.',
  rivals: 'Not one prototype left running.',
  dummies: 'Every last dummy, bonked.',
  time: 'The shift clock ran out.',
  wrecked: 'Your ride is scrap.',
};

const DIGIT = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const NUM = [];
for (let i = 0; i < 400; i++) NUM.push(String(i));
/** Small whole numbers as cached strings, so per-frame counters never allocate. */
function numStr(n) {
  return n >= 0 && n < 400 && n === (n | 0) ? NUM[n] : String(n);
}

/** 12340 -> "12,340". */
function formatInt(value) {
  let n = Math.round(Number(value) || 0);
  const neg = n < 0;
  if (neg) n = -n;
  let s = String(n);
  let out = '';
  while (s.length > 3) {
    out = ',' + s.slice(-3) + out;
    s = s.slice(0, -3);
  }
  return (neg ? '-' : '') + s + out;
}

/** Should text on this '#rrggbb' colour be dark? */
function isLight(hex) {
  if (typeof hex !== 'string' || hex.length < 7) return true;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return r * 0.299 + g * 0.587 + b * 0.114 > 140;
}

const clamp01 = (v) => (v > 0 ? (v < 1 ? v : 1) : 0);

// ------------------------------------------------------------------ markup
const CHEVRON_L = TOUCH_ICONS.left;
const CHEVRON_R = TOUCH_ICONS.right;
const WARN_ICON = '<svg viewBox="0 0 48 44" width="48" height="44" aria-hidden="true" focusable="false">'
  + '<path fill="#1d1d21" d="M24 1.5 47 42.5H1z"/><path fill="#ffc61a" d="M24 8.5 40.8 38.8H7.2z"/>'
  + '<path fill="#1d1d21" d="M21.6 17h4.8l-.9 12h-3zM24 31.2a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8z"/></svg>';

const LOGO = '<h1 class="logo" aria-label="Crash Quota">'
  + '<span class="logo-plate" aria-hidden="true"><span class="logo-w1">CRASH</span>'
  + '<span class="logo-w2">QU<i class="logo-o"></i>TA</span></span>'
  + '<span class="logo-tag" aria-hidden="true">' + GAME_TAGLINE + '</span></h1>';

const key = (label, wide) => '<kbd class="key' + (wide ? ' key-wide' : '') + '">' + label + '</kbd>';
const keyRow = (keys, text) => '<li><span class="keys">' + keys + '</span><span class="key-what">' + text + '</span></li>';

const KEY_LEGEND = '<ul class="keylist">'
  + keyRow(key('W') + key('&uarr;'), 'Gas')
  + keyRow(key('S') + key('&darr;'), 'Brake, reverse')
  + keyRow(key('A') + key('D') + key('&larr;') + key('&rarr;'), 'Steer')
  + keyRow(key('Space', true), 'Handbrake')
  + keyRow(key('Shift', true) + key('N'), 'Boost')
  + keyRow(key('R'), 'Recover <em>&minus;' + RULES.cost.recover + ' s</em>')
  + keyRow(key('F'), 'Repair <em>&minus;' + RULES.cost.repair + ' s</em>')
  + keyRow(key('C'), 'Camera')
  + keyRow(key('H'), 'Horn')
  + keyRow(key('M'), 'Mute')
  + keyRow(key('P') + key('Esc', true), 'Pause')
  + '</ul><p class="legend-note">Gamepads work too: stick, triggers, A to drift, X to boost.</p>';

const pu = (icon) => '<i class="pu">' + icon + '</i>';
const TOUCH_LEGEND = '<div class="pad" aria-hidden="true">'
  + '<div class="pad-row pad-top"><span class="pad-group">' + pu(TOUCH_ICONS.pause) + pu(TOUCH_ICONS.camera) + '</span>'
  + '<span class="pad-group">' + pu(TOUCH_ICONS.recover) + pu(TOUCH_ICONS.repair) + pu(TOUCH_ICONS.mute) + '</span></div>'
  + '<div class="pad-row pad-bottom"><span class="pad-steer"><i class="pb">' + CHEVRON_L + '</i><i class="pb">' + CHEVRON_R + '</i></span>'
  + '<span class="pad-pedals"><i class="pm">Drift</i><i class="pm">Boost</i><i class="pb">Brake</i><i class="pb pb-gas">Gas</i></span></div>'
  + '</div>'
  + '<ul class="pad-notes">'
  + '<li><b>Left thumb</b> steer</li>'
  + '<li><b>Right thumb</b> gas, brake, boost, drift</li>'
  + '<li><b>Top corners</b> pause, camera &middot; recover <em>&minus;' + RULES.cost.recover + ' s</em>, repair <em>&minus;' + RULES.cost.repair + ' s</em>, sound</li>'
  + '</ul>';

const legend = (cls, tabs) => '<div class="legend ' + cls + '" data-legend data-tab="keys">'
  + '<div class="legend-head"><h2 class="stencil">Controls</h2>'
  + (tabs
    ? '<div class="tabs"><button type="button" class="tab" data-act="tab" data-tab="keys" data-nav aria-pressed="true">Keyboard</button>'
      + '<button type="button" class="tab" data-act="tab" data-tab="touch" data-nav aria-pressed="false">Touch</button></div>'
    : '')
  + '</div><div class="legend-pane legend-keys">' + KEY_LEGEND + '</div>'
  + '<div class="legend-pane legend-touch">' + TOUCH_LEGEND + '</div></div>';

const toggle = (act, name, label) => '<button type="button" class="btn btn-small btn-toggle" data-act="' + act + '" data-toggle="' + name + '" data-nav aria-pressed="true">'
  + '<span>' + label + '</span><i class="lamp" aria-hidden="true"></i><b class="toggle-state">On</b></button>';
const toggles = () => '<div class="btn-row toggles">'
  + '<button type="button" class="btn btn-small only-compact" data-act="controls" data-nav>Controls</button>'
  + toggle('toggleMute', 'sound', 'Sound') + toggle('toggleMusic', 'music', 'Music') + '</div>';

// The driving controls in one line, shown on the garage card so nobody starts a race without
// having seen them. It follows the same keyboard / touch switch as the full legend.
const DRIVE_STRIP = '<div class="drive-strip" data-legend data-tab="keys" role="note" aria-label="Driving controls">'
  + '<p class="strip-keys">'
  + '<span class="strip-item"><span class="keys">' + key('W') + key('A') + key('S') + key('D') + '</span><i>or</i>'
  + '<span class="keys">' + key('&larr;') + key('&uarr;') + key('&darr;') + key('&rarr;') + '</span><span>drive</span></span>'
  + '<span class="strip-item">' + key('Space', true) + '<span>handbrake</span></span>'
  + '<span class="strip-item">' + key('Shift', true) + '<span>boost</span></span>'
  + '<span class="strip-item">' + key('P') + '<span>pause</span></span></p>'
  + '<p class="strip-touch"><span class="strip-item"><b>Left thumb</b><span>steer</span></span>'
  + '<span class="strip-item"><b>Right thumb</b><span>gas, brake, boost, drift</span></span></p></div>';

const goal = (name, label) => '<div class="goal goal-' + name + '" data-ref="goal-' + name + '"><span class="lbl">' + label + '</span>'
  + '<b class="goal-n" data-ref="goalN-' + name + '">0/0</b><i class="bar"><i data-ref="goalBar-' + name + '"></i></i></div>';

const way = (name, label, text) => '<li><span class="tag tag-' + name + '">' + label + '</span><span class="way-text">' + text + '</span></li>';

const TEMPLATE = ''
  // ---- HUD
  + '<div class="hud" data-ref="hud" hidden>'
  + '<div class="hud-vignette" aria-hidden="true"></div>'
  + '<div class="hud-score plate"><div class="score-row"><span class="lbl">Score</span><b class="score-val" data-ref="score">0</b></div>'
  + '<div class="lap-row"><span class="lap-item"><span class="lbl">Lap</span><b data-ref="lap">1</b><i>/</i><span data-ref="laps">3</span></span>'
  + '<span class="lap-item"><span class="lbl">Gate</span><b data-ref="gate">0</b><i>/</i><span data-ref="gates">10</span></span></div></div>'
  + '<div class="hud-clock"><div class="clock" data-ref="clock" role="timer" aria-label="Shift clock">'
  + '<span class="cd" data-ref="c0">0</span><span class="cd" data-ref="c1">0</span><span class="cs">:</span>'
  + '<span class="cd" data-ref="c2">0</span><span class="cd" data-ref="c3">0</span><span class="cs cs-dot">.</span><span class="cd cd-t" data-ref="c4">0</span></div></div>'
  + '<div class="hud-stack" aria-hidden="true">'
  + '<div class="combo" data-ref="combo" hidden><b class="combo-n" data-ref="comboN">x2</b><span class="combo-name" data-ref="comboName"></span>'
  + '<i class="combo-bar"><i data-ref="comboBar"></i></i></div>'
  + '<div class="wrongway" data-ref="wrongway" hidden><span>Wrong way</span></div>'
  + '<div class="toasts" data-ref="toasts"></div></div>'
  + '<div class="hud-goals plate">' + goal('laps', 'Laps') + goal('wrecks', 'Wrecks') + goal('dummies', 'Dummies')
  + '<div class="roster" data-ref="roster" aria-hidden="true"></div></div>'
  + '<div class="hud-power" data-ref="power" aria-hidden="true"></div>'
  + '<div class="hud-map plate"><canvas class="minimap" data-ref="map" aria-hidden="true"></canvas></div>'
  + '<div class="hud-gauges plate"><div class="speed"><b data-ref="speed">0</b><span class="lbl">km/h</span></div>'
  + '<div class="meters"><div class="meter meter-nitro" data-ref="nitroBox"><i class="bar"><i data-ref="nitro"></i></i><span class="meter-lbl">Nitro</span></div>'
  + '<div class="meter meter-damage" data-ref="damageBox" data-level="0"><i class="bar"><i data-ref="damage"></i></i><span class="meter-lbl">Damage</span></div></div></div>'
  + '<div class="hud-hint" aria-hidden="true">' + key('P') + '<span>pause</span>' + key('R') + '<span>recover &minus;' + RULES.cost.recover + ' s</span>'
  + key('F') + '<span>repair &minus;' + RULES.cost.repair + ' s</span>' + key('C') + '<span>camera</span>' + key('M') + '<span>mute</span></div>'
  + '</div>'
  + '<div class="countdown" data-ref="countdown" aria-hidden="true" hidden></div>'

  // ---- loading
  + '<section class="screen screen-loading" data-screen="loading" hidden><div class="poster">' + LOGO
  + '<p class="loading-hint" data-ref="loadHint">Setting out the cones</p>'
  + '<div class="loadbar" data-ref="loadBar" role="progressbar" aria-label="Loading"><i data-ref="loadFill"></i></div></div></section>'

  // ---- title
  + '<section class="screen screen-title" data-screen="title" hidden><div class="title-grid">'
  + '<header class="title-head">' + LOGO + '</header>'
  + '<div class="title-brief sign"><p class="premise">' + TEXT.premise + '</p>'
  + '<div class="ways-box"><h2 class="stencil">Three ways to clear the shift</h2><ol class="ways">'
  + way('laps', 'Laps', TEXT.objectives[0]) + way('wrecks', 'Wrecks', TEXT.objectives[1]) + way('dummies', 'Dummies', TEXT.objectives[2])
  + '</ol></div><p class="ways-note">Smashing things puts seconds back on the clock.</p></div>'
  + '<div class="title-legend sign only-roomy">' + legend('legend-full', true) + '</div>'
  + '<div class="title-actions"><p class="best" data-ref="titleBest"></p>'
  + '<button type="button" class="btn btn-big" data-act="start" data-nav data-first>Start shift</button>'
  + toggles()
  + '<a class="arcade-link" href="/" data-nav>Back to the arcade</a></div>'
  + '</div></section>'

  // ---- garage
  + '<section class="screen screen-garage" data-screen="garage" hidden>'
  + '<header class="garage-head"><button type="button" class="btn btn-small btn-back" data-act="quit" data-nav>' + CHEVRON_L + '<span>Back</span></button>'
  + '<h2 class="banner">Pick your ride</h2><span class="garage-count" data-ref="carCount" aria-hidden="true">1 / 3</span></header>'
  + '<button type="button" class="arrow-btn arrow-prev" data-act="prevCar" aria-label="Previous car" tabindex="-1">' + CHEVRON_L + '</button>'
  + '<button type="button" class="arrow-btn arrow-next" data-act="nextCar" aria-label="Next car" tabindex="-1">' + CHEVRON_R + '</button>'
  + '<div class="garage-card sign" data-ref="carCard"><div class="car-id"><span class="car-num" data-ref="carNum" aria-hidden="true">8</span>'
  + '<div class="car-text"><h3 class="car-name" data-ref="carName"></h3><p class="car-blurb" data-ref="carBlurb"></p></div></div>'
  + '<ul class="stats" data-ref="carStats">'
  + STAT_NAMES.map(([id, label]) => '<li><span class="lbl">' + label + '</span><span class="pips" data-stat="' + id + '"><i></i><i></i><i></i><i></i><i></i></span></li>').join('')
  + '</ul>' + DRIVE_STRIP + '<div class="car-foot"><p class="car-best" data-ref="carBest"></p>'
  + '<button type="button" class="btn btn-big" data-act="go" data-nav data-first>Go</button></div></div>'
  + '</section>'

  // ---- pause
  + '<section class="screen screen-pause" data-screen="pause" hidden><div class="pause-box sign sign-striped">'
  + '<h2 class="sign-title">Paused</h2>'
  + '<div class="pause-btns"><button type="button" class="btn btn-big" data-act="resume" data-nav data-first>Resume</button>'
  + '<button type="button" class="btn" data-act="restart" data-nav>Restart</button>'
  + '<button type="button" class="btn" data-act="quit" data-nav>Quit to title</button></div>'
  + '<div class="pause-side">' + toggles() + '<div class="only-roomy">' + legend('legend-mini', false) + '</div></div>'
  + '</div></section>'

  // ---- results
  + '<section class="screen screen-results" data-screen="results" hidden><div class="results-box" data-ref="results" data-won="1">'
  + '<div class="verdict"><span class="verdict-kicker" data-ref="verdictKicker"></span>'
  + '<h2 class="verdict-title" data-ref="verdictTitle"></h2><p class="verdict-sub" data-ref="verdictSub"></p></div>'
  + '<div class="results-score sign"><div class="rs-main"><span class="lbl">Score</span><b class="rs-score" data-ref="resScore">0</b>'
  + '<span class="newbest" data-ref="newBest" hidden>New best</span></div>'
  + '<div class="rs-side"><span><span class="lbl">Best</span> <b data-ref="resBest">0</b></span><span class="rs-car"><span class="lbl">Car</span> <b data-ref="resCar"></b></span></div></div>'
  + '<dl class="results-stats sign" data-ref="resStats"></dl>'
  + '<div class="btn-row results-btns"><button type="button" class="btn btn-big" data-act="restart" data-nav data-first>Play again</button>'
  + '<button type="button" class="btn" data-act="quit" data-nav>Change car</button></div>'
  + '</div></section>'

  // ---- error
  + '<section class="screen screen-error" data-screen="error" hidden><div class="poster"><div class="error-box sign sign-striped">'
  + '<div class="error-icon">' + WARN_ICON + '</div><h2 class="sign-title">Shift cancelled</h2>'
  + '<p class="error-msg" data-ref="errorMsg"></p>'
  + '<button type="button" class="btn" data-act="reload" data-nav data-first>Try again</button></div></div></section>'

  // ---- controls sheet (opened from title or pause on small screens)
  + '<section class="screen screen-controls" data-screen="controls" hidden><div class="controls-box sign">'
  + legend('legend-full', true)
  + '<button type="button" class="btn" data-act="closeControls" data-nav data-first>Got it</button></div></section>';

/**
 * Build the UI inside the #ui overlay.
 *
 * @param {object} [opts]
 * @param {object} [opts.input] the input system (createInput()). Without one the menus still work by click, tap and Tab.
 * @param {Element} [opts.root] overlay element; defaults to document.getElementById('ui')
 * @param {Document} [opts.doc] defaults to the global document
 * @returns {object} ui
 *   ui.onAction = (action, payload) => {}   assign a handler; see the list at the top of this file
 *   ui.show(screen, data)
 *   ui.update(dt)                           once per frame: menu navigation from input.pressed(...)
 *   ui.setHud(h)                            every frame while racing
 *   ui.toast(text, { kind, sub, color, key })  kind: 'time' | 'score' | 'combo' | 'info' | 'warn' | 'power';
 *                                           a callout with a key replaces the one on screen with the same key
 *   ui.countdown(label)                     '3', '2', '1', 'GO'
 *   ui.drawMinimap(state)                   { world, player, rivals, dummies, pickups, nextGate }
 *   ui.setMuted(bool), ui.setMusic(bool)
 *   ui.screen                               the screen showing now
 *   ui.el                                   the element everything was built in
 */
export function createUI(opts = {}) {
  const input = opts.input || null;
  const d = opts.doc || (typeof document !== 'undefined' ? document : null);
  if (!d) throw new Error('createUI needs a document');
  const host = opts.root || d.getElementById('ui') || d.body;
  const view = d.defaultView || globalThis;
  const reduced = typeof view.matchMedia === 'function' && view.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = () => (view.performance ? view.performance.now() : Date.now());

  // The page ships a static splash so something shows while the modules load.
  const boot = host.querySelector('[data-boot]');
  if (boot) boot.remove();

  const layer = d.createElement('div');
  layer.className = 'ui';
  layer.innerHTML = TEMPLATE;
  host.appendChild(layer);

  const refs = {};
  for (const el of layer.querySelectorAll('[data-ref]')) refs[el.getAttribute('data-ref')] = el;
  const screens = {};
  for (const el of layer.querySelectorAll('[data-screen]')) screens[el.getAttribute('data-screen')] = el;
  const legends = layer.querySelectorAll('[data-legend]');
  const tabs = layer.querySelectorAll('[data-act="tab"]');
  const soundToggles = layer.querySelectorAll('[data-toggle="sound"]');
  const musicToggles = layer.querySelectorAll('[data-toggle="music"]');
  const statPips = {};
  for (const el of refs.carStats.querySelectorAll('[data-stat]')) statPips[el.getAttribute('data-stat')] = el.children;

  const minimap = createMinimap(refs.map);

  const ui = {
    onAction: null,
    screen: '',
    el: layer,
    show,
    update,
    setHud,
    toast,
    countdown,
    drawMinimap,
    setMuted,
    setMusic,
  };

  let current = '';
  let sheetOpen = false;
  let sheetReturn = null;
  let sheetUnder = null;
  let focusEl = null;
  let lockUntil = 0;
  let shownFrame = -1;
  let skipNav = false;
  let muted = false;
  let music = true;
  let legendTab = '';
  let legendPicked = false;
  let touchLayout = null;
  let lastRunEl = null;
  let lastRunAt = -1e9;
  const garage = { cars: [], index: 0, bests: {} };
  const score = { active: false, t: 0, to: 0, timer: 0 };

  function emit(action, payload) {
    if (typeof ui.onAction === 'function') ui.onAction(action, payload);
  }

  // ------------------------------------------------------------------ sound toggles
  function paintToggle(list, on) {
    for (const el of list) {
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
      el.querySelector('.toggle-state').textContent = on ? 'On' : 'Off';
    }
  }

  /** @param {boolean} value true = all sound off */
  function setMuted(value) {
    muted = !!value;
    paintToggle(soundToggles, !muted);
    d.documentElement.setAttribute('data-muted', muted ? '1' : '0'); // the touch mute button reads this
  }

  /** @param {boolean} value true = music on */
  function setMusic(value) {
    music = !!value;
    paintToggle(musicToggles, music);
  }

  // ------------------------------------------------------------------ legend
  function setLegendTab(tab, picked) {
    if (picked) legendPicked = true;
    if (tab === legendTab) return;
    legendTab = tab;
    for (const el of legends) el.setAttribute('data-tab', tab);
    for (const el of tabs) el.setAttribute('aria-pressed', el.getAttribute('data-tab') === tab ? 'true' : 'false');
  }

  /** Follow the input system: make room for the on-screen controls and show the matching legend. */
  function syncTouch() {
    const t = !!(input && (input.touchLayout !== undefined ? input.touchLayout : input.usingTouch));
    if (t === touchLayout) return;
    touchLayout = t;
    layer.classList.toggle('is-touch', t);
    if (!legendPicked) setLegendTab(t ? 'touch' : 'keys', false);
  }

  // ------------------------------------------------------------------ focus and navigation
  function activeRoot() {
    return sheetOpen ? screens.controls : screens[current] || null;
  }

  function navItems() {
    const root = activeRoot();
    const out = [];
    if (!root) return out;
    for (const el of root.querySelectorAll('[data-nav]')) {
      if (!el.disabled && el.getClientRects().length > 0) out.push(el);
    }
    return out;
  }

  function setFocus(el, quiet) {
    if (focusEl && focusEl !== el) focusEl.classList.remove('is-focus');
    focusEl = el || null;
    if (!el) return;
    el.classList.add('is-focus');
    if (!quiet && d.activeElement !== el && typeof el.focus === 'function') el.focus({ preventScroll: true });
  }

  function focusFirst() {
    const items = navItems();
    let first = null;
    for (const el of items) {
      if (el.hasAttribute('data-first')) {
        first = el;
        break;
      }
    }
    setFocus(first || items[0] || null);
    if (!first && !items[0] && d.activeElement && typeof d.activeElement.blur === 'function' && layer.contains(d.activeElement)) {
      d.activeElement.blur();
    }
  }

  /** Move the focus to the nearest control in a direction; up and down wrap around. */
  function move(dir) {
    const items = navItems();
    if (items.length === 0) return;
    if (!focusEl || items.indexOf(focusEl) < 0) {
      setFocus(items[0]);
      return;
    }
    const a = focusEl.getBoundingClientRect();
    const ax = (a.left + a.right) / 2;
    const ay = (a.top + a.bottom) / 2;
    const vertical = dir === 'up' || dir === 'down';
    const sign = dir === 'down' || dir === 'right' ? 1 : -1;
    let best = null;
    let bestScore = Infinity;
    let wrap = null;
    let wrapScore = Infinity;
    for (const el of items) {
      if (el === focusEl) continue;
      const b = el.getBoundingClientRect();
      const bx = (b.left + b.right) / 2;
      const by = (b.top + b.bottom) / 2;
      const along = (vertical ? by - ay : bx - ax) * sign;
      // Sideways distance counts double, and not at all when the two controls line up.
      let across;
      if (vertical) across = b.right < a.left || b.left > a.right ? Math.abs(bx - ax) : 0;
      else across = b.bottom < a.top || b.top > a.bottom ? Math.abs(by - ay) : 0;
      if (along > 4) {
        const s = along + across * 2;
        if (s < bestScore) {
          bestScore = s;
          best = el;
        }
      } else if (vertical && along < -4) {
        const s = along + across * 2; // most negative = the far end
        if (s < wrapScore) {
          wrapScore = s;
          wrap = el;
        }
      }
    }
    if (best || wrap) setFocus(best || wrap);
  }

  function lock(ms) {
    lockUntil = clock() + ms;
  }

  // ------------------------------------------------------------------ actions
  function openSheet() {
    if (sheetOpen) return;
    sheetOpen = true;
    sheetReturn = focusEl;
    sheetUnder = screens[current] || null;
    // The screen under the sheet must not take Tab, clicks or Enter while it is covered.
    if (sheetUnder) sheetUnder.setAttribute('inert', '');
    screens.controls.hidden = false;
    focusFirst();
  }

  function closeSheet(restore) {
    if (!sheetOpen) return;
    sheetOpen = false;
    if (sheetUnder) sheetUnder.removeAttribute('inert');
    sheetUnder = null;
    screens.controls.hidden = true;
    if (restore && sheetReturn && sheetReturn.getClientRects().length > 0) setFocus(sheetReturn);
    else if (restore) focusFirst();
    sheetReturn = null;
  }

  function back() {
    if (sheetOpen) closeSheet(true);
    else if (current === 'garage' || current === 'results') emit('quit');
    else if (current === 'pause') emit('resume');
  }

  function run(el) {
    const act = el.getAttribute('data-act');
    const t = clock();
    if (el === lastRunEl && t - lastRunAt < 40) return; // one press, two event paths
    lastRunEl = el;
    lastRunAt = t;
    switch (act) {
      case 'start':
      case 'resume':
      case 'restart':
      case 'quit':
        emit(act);
        break;
      case 'go':
        emit('go', { carId: garage.cars[garage.index] ? garage.cars[garage.index].id : undefined });
        break;
      case 'toggleMute':
        setMuted(!muted);
        emit('toggleMute');
        break;
      case 'toggleMusic':
        setMusic(!music);
        emit('toggleMusic');
        break;
      case 'prevCar':
        stepCar(-1);
        break;
      case 'nextCar':
        stepCar(1);
        break;
      case 'controls':
        openSheet();
        break;
      case 'closeControls':
        closeSheet(true);
        break;
      case 'tab':
        setLegendTab(el.getAttribute('data-tab'), true);
        break;
      case 'reload':
        if (view.location && typeof view.location.reload === 'function') view.location.reload();
        break;
      default:
        break;
    }
  }

  /** Keyboard / gamepad activation of the focused control. */
  function activate() {
    const el = focusEl;
    if (!el || el.disabled || el.getClientRects().length === 0) return;
    if (clock() < lockUntil) return;
    const root = activeRoot();
    if (root && !root.contains(el)) return; // focus strayed outside the screen on top
    el.click(); // buttons run their action through the click handler; the arcade link navigates
  }

  layer.addEventListener('click', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (clock() < lockUntil) {
      // A screen that has only just appeared ignores presses meant for the one before it.
      e.preventDefault();
      return;
    }
    if (!el || !layer.contains(el) || el.disabled) return;
    if (el.hasAttribute('data-nav')) setFocus(el);
    run(el);
  });

  // Tab still works: keep our focus marker on whatever the browser focused.
  layer.addEventListener('focusin', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-nav]') : null;
    if (sheetOpen && !(el && screens.controls.contains(el))) {
      focusFirst(); // Tab walked off the sheet: bring it back
      return;
    }
    if (el && el !== focusEl) setFocus(el, true);
  });

  // With a mouse, the control under the pointer is the focused one: a single highlight.
  layer.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.target && e.target.closest ? e.target.closest('[data-nav]') : null;
    if (el && el !== focusEl && !el.disabled) setFocus(el);
  });

  layer.addEventListener('contextmenu', (e) => {
    if (!(e.target && e.target.closest && e.target.closest('a'))) e.preventDefault();
  });

  // Swiping across the garage changes the car, like the arrow buttons.
  let swipeId = -1;
  let swipeX = 0;
  let swipeY = 0;
  screens.garage.addEventListener('pointerdown', (e) => {
    if (e.target && e.target.closest && e.target.closest('button')) return;
    swipeId = e.pointerId;
    swipeX = e.clientX;
    swipeY = e.clientY;
  });
  screens.garage.addEventListener('pointerup', (e) => {
    if (e.pointerId !== swipeId) return;
    swipeId = -1;
    const dx = e.clientX - swipeX;
    const dy = e.clientY - swipeY;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) stepCar(dx < 0 ? 1 : -1);
  });
  screens.garage.addEventListener('pointercancel', () => { swipeId = -1; });

  // ------------------------------------------------------------------ garage
  function paintCar(dir) {
    const car = garage.cars[garage.index];
    if (!car) return;
    refs.carName.textContent = car.name || '';
    refs.carBlurb.textContent = car.blurb || '';
    refs.carNum.textContent = car.number || String(garage.index + 1);
    refs.carCount.textContent = (garage.index + 1) + ' / ' + garage.cars.length;
    const body = car.colors && car.colors.body ? car.colors.body : '#ffc61a';
    refs.carCard.style.setProperty('--car', body);
    refs.carCard.style.setProperty('--car-ink', isLight(body) ? '#1d1d21' : '#f7f6f0');
    const stats = car.stats || {};
    for (const [id] of STAT_NAMES) {
      const pips = statPips[id];
      const n = Math.max(0, Math.min(5, Math.round(stats[id] || 0)));
      for (let i = 0; i < pips.length; i++) pips[i].className = i < n ? 'on' : '';
      pips[0].parentNode.setAttribute('aria-label', n + ' of 5');
    }
    const best = garage.bests ? garage.bests[car.id] : 0;
    refs.carBest.textContent = best > 0 ? 'Best ' + formatInt(best) : 'No score yet';
    if (dir && !reduced) {
      // Re-inserting the text block restarts its slide-in animation without a forced layout.
      const text = refs.carName.parentNode;
      text.setAttribute('data-dir', dir > 0 ? 'next' : 'prev');
      text.parentNode.appendChild(text);
    }
  }

  function stepCar(dir) {
    const n = garage.cars.length;
    if (n < 2) return;
    garage.index = (garage.index + dir + n) % n;
    paintCar(dir);
    emit('pickCar', { carId: garage.cars[garage.index].id });
  }

  // ------------------------------------------------------------------ screens
  function fillResults(data) {
    const won = !!data.won;
    refs.results.setAttribute('data-won', won ? '1' : '0');
    refs.verdictKicker.textContent = won ? 'Shift cleared' : 'Shift failed';
    refs.verdictTitle.textContent = data.title || (won ? 'Shift cleared' : 'Shift over');
    refs.verdictSub.textContent = data.sub || OUTCOME_SUB[data.outcome] || '';
    refs.resBest.textContent = formatInt(data.best || 0);
    refs.resCar.textContent = data.carName || '';
    refs.resCar.parentNode.hidden = !data.carName;
    refs.newBest.hidden = !data.newBest;
    const list = refs.resStats;
    while (list.firstChild) list.removeChild(list.firstChild);
    const stats = Array.isArray(data.stats) ? data.stats : [];
    for (const row of stats) {
      const item = d.createElement('div');
      const dt = d.createElement('dt');
      const dd = d.createElement('dd');
      dt.textContent = row.label;
      dd.textContent = row.value;
      item.appendChild(dt);
      item.appendChild(dd);
      list.appendChild(item);
    }
    list.setAttribute('data-rows', String(stats.length));
    // The score counts up; update() drives it and a timer settles it if nobody calls update().
    score.to = Math.round(Number(data.score) || 0);
    view.clearTimeout(score.timer);
    if (reduced || score.to <= 0) {
      score.active = false;
      refs.resScore.textContent = formatInt(score.to);
    } else {
      score.active = true;
      score.t = 0;
      refs.resScore.textContent = '0';
      score.timer = view.setTimeout(() => {
        score.active = false;
        refs.resScore.textContent = formatInt(score.to);
      }, 1500);
    }
  }

  /**
   * Switch to a screen. The 3D scene stays visible behind every screen except 'loading' and 'error'.
   * @param {'loading' | 'title' | 'garage' | 'hud' | 'pause' | 'results' | 'error'} screen
   * @param {object} [data] see the top of this file
   */
  function show(screen, data) {
    if (SCREENS.indexOf(screen) < 0) return;
    data = data || {};
    const previous = current;
    closeSheet(false);
    current = screen;
    ui.screen = screen;
    layer.setAttribute('data-screen', screen);
    for (const name in screens) screens[name].hidden = name !== screen;
    refs.hud.hidden = !(screen === 'hud' || screen === 'pause');
    if (screen !== 'hud' && screen !== 'pause') {
      clearCallouts();
    } else if (screen === 'hud' && (data.fresh || previous !== 'pause')) {
      // A new race starts with a clean sheet, also when it is restarted from the pause menu.
      clearCallouts();
      refs.combo.hidden = true;
      hc.comboOn = false;
      hc.comboCount = -1;
      refs.wrongway.hidden = true;
      hc.wrong = false;
      minimap.resize();
    }

    if (screen === 'loading') {
      if (typeof data.hint === 'string') refs.loadHint.textContent = data.hint;
      const known = typeof data.progress === 'number';
      refs.loadBar.classList.toggle('is-known', known);
      if (known) refs.loadFill.style.transform = 'scaleX(' + clamp01(data.progress) + ')';
    } else if (screen === 'title' || screen === 'pause') {
      if (data.muted !== undefined) setMuted(data.muted);
      if (data.music !== undefined) setMusic(data.music);
      if (screen === 'title') {
        refs.titleBest.textContent = data.best > 0 ? 'Best score ' + formatInt(data.best) : 'No score on the board yet';
      }
    } else if (screen === 'garage') {
      garage.cars = Array.isArray(data.cars) ? data.cars : [];
      garage.bests = data.bests || {};
      garage.index = 0;
      for (let i = 0; i < garage.cars.length; i++) if (garage.cars[i].id === data.selected) garage.index = i;
      paintCar(0);
    } else if (screen === 'results') {
      fillResults(data);
    } else if (screen === 'error') {
      refs.errorMsg.textContent = data.message || 'The game could not start.';
    }

    // Presses still on their way to the previous screen must not land on this one. Results
    // gets longer: it appears on its own while the player may still be hammering the keys.
    lock(screen === 'results' ? 700 : 160);
    shownFrame = input && typeof input.frame === 'number' ? input.frame : -1;
    skipNav = shownFrame < 0;
    syncTouch();
    focusFirst();
  }

  /**
   * Per-frame work: menu navigation from the input system, and the results score count-up.
   * @param {number} dt seconds
   */
  function update(dt) {
    syncTouch();
    if (score.active) {
      score.t += dt > 0 ? dt : 0;
      const k = clamp01(score.t / 0.9);
      const eased = 1 - (1 - k) * (1 - k) * (1 - k);
      refs.resScore.textContent = formatInt(score.to * eased);
      if (k >= 1) {
        score.active = false;
        view.clearTimeout(score.timer);
      }
    }
    if (!input || typeof input.pressed !== 'function') return;
    if (current === 'hud' || current === 'loading' || current === '') return;
    // The press that opened this screen belongs to the previous one.
    if (shownFrame >= 0 && input.frame === shownFrame) return;
    if (skipNav) {
      skipNav = false;
      return;
    }
    if (input.pressed('back')) {
      if (clock() >= lockUntil) back();
      return;
    }
    if (current === 'garage' && !sheetOpen) {
      if (input.pressed('left')) {
        stepCar(-1);
        return;
      }
      if (input.pressed('right')) {
        stepCar(1);
        return;
      }
    }
    if (input.pressed('up')) move('up');
    else if (input.pressed('down')) move('down');
    else if (input.pressed('left')) move('left');
    else if (input.pressed('right')) move('right');
    else if (input.pressed('confirm')) activate();
  }

  // ------------------------------------------------------------------ HUD
  const digits = [refs.c0, refs.c1, refs.c2, refs.c3, refs.c4];
  const goals = {
    laps: { n: refs['goalN-laps'], bar: refs['goalBar-laps'], box: refs['goal-laps'], a: -1, b: -1, q: -1, done: null },
    wrecks: { n: refs['goalN-wrecks'], bar: refs['goalBar-wrecks'], box: refs['goal-wrecks'], a: -1, b: -1, q: -1, done: null },
    dummies: { n: refs['goalN-dummies'], bar: refs['goalBar-dummies'], box: refs['goal-dummies'], a: -1, b: -1, q: -1, done: null },
  };
  const hc = {
    tenths: -1, d: [-1, -1, -1, -1, -1], low: null, score: null, lap: -1, laps: -1, gate: -1, gates: -1,
    speed: -1, nitro: -1, boosting: null, damage: -1, level: -1,
    comboOn: null, comboCount: -1, comboName: null, comboBar: -1, wrong: null,
  };
  const pips = []; // rival roster chips: { el, label, bar, unit, color, wrecked, hp }
  let pipsShown = 0;
  const chips = []; // power-up chips: { el, name, bar, id, label, color, t, on }
  for (let i = 0; i < POWER_POOL; i++) {
    const el = d.createElement('div');
    el.className = 'chip';
    el.hidden = true;
    const name = d.createElement('span');
    name.className = 'chip-name';
    const track = d.createElement('i');
    track.className = 'bar';
    const bar = d.createElement('i');
    track.appendChild(bar);
    el.appendChild(name);
    el.appendChild(track);
    refs.power.appendChild(el);
    chips.push({ el, name, bar, id: null, label: null, color: null, t: -1, on: false });
  }

  function setBar(el, value) {
    el.style.transform = 'scaleX(' + value + ')';
  }

  function setGoal(g, done, total, progress) {
    if (done !== g.a || total !== g.b) {
      g.a = done;
      g.b = total;
      g.n.textContent = numStr(done) + '/' + numStr(total);
    }
    const q = Math.round(clamp01(progress) * 200);
    if (q !== g.q) {
      g.q = q;
      setBar(g.bar, q / 200);
    }
    const complete = total > 0 && done >= total;
    if (complete !== g.done) {
      g.done = complete;
      g.box.classList.toggle('is-done', complete);
    }
  }

  function ensurePips(n) {
    while (pips.length < n) {
      const el = d.createElement('span');
      el.className = 'pip';
      const label = d.createElement('b');
      const bar = d.createElement('i');
      el.appendChild(label);
      el.appendChild(bar);
      refs.roster.appendChild(el);
      pips.push({ el, label, bar, unit: null, color: null, wrecked: null, hp: -1 });
    }
    for (let i = 0; i < pips.length; i++) pips[i].el.hidden = i >= n;
    pipsShown = n;
  }

  /**
   * Feed the HUD. Call every frame while racing; only values that changed touch the DOM.
   * @param {object} h see the top of this file
   */
  function setHud(h) {
    if (!h) return;
    syncTouch();

    // clock, mm:ss.t, rounded down so it never shows more than is left
    const tenths = Math.floor((h.time > 0 ? h.time : 0) * 10 + 1e-6);
    if (tenths !== hc.tenths) {
      hc.tenths = tenths;
      const t = tenths % 10;
      const secs = (tenths - t) / 10;
      const s = secs % 60;
      const m = Math.min(99, (secs - s) / 60);
      const v0 = (m / 10) | 0;
      const v2 = (s / 10) | 0;
      if (hc.d[0] !== v0) { hc.d[0] = v0; digits[0].textContent = DIGIT[v0]; }
      if (hc.d[1] !== m % 10) { hc.d[1] = m % 10; digits[1].textContent = DIGIT[m % 10]; }
      if (hc.d[2] !== v2) { hc.d[2] = v2; digits[2].textContent = DIGIT[v2]; }
      if (hc.d[3] !== s % 10) { hc.d[3] = s % 10; digits[3].textContent = DIGIT[s % 10]; }
      if (hc.d[4] !== t) { hc.d[4] = t; digits[4].textContent = DIGIT[t]; }
    }
    const low = !!h.timeLow;
    if (low !== hc.low) {
      hc.low = low;
      refs.clock.classList.toggle('is-low', low);
      refs.hud.classList.toggle('is-timelow', low);
    }

    if (h.score !== hc.score) {
      hc.score = h.score;
      refs.score.textContent = formatInt(h.score);
    }
    if (h.lap !== hc.lap) { hc.lap = h.lap; refs.lap.textContent = numStr(h.lap); }
    if (h.laps !== hc.laps) { hc.laps = h.laps; refs.laps.textContent = numStr(h.laps); }
    if (h.gate !== hc.gate) { hc.gate = h.gate; refs.gate.textContent = numStr(h.gate); }
    if (h.gates !== hc.gates) { hc.gates = h.gates; refs.gates.textContent = numStr(h.gates); }

    // the three ways to win
    const laps = h.laps > 0 ? h.laps : 1;
    let lapsDone = typeof h.lapsDone === 'number' ? h.lapsDone : h.lap - 1;
    if (!(lapsDone > 0)) lapsDone = 0;
    if (lapsDone > laps) lapsDone = laps;
    const part = lapsDone < laps && h.gates > 0 ? clamp01(h.gate / h.gates) : 0;
    setGoal(goals.laps, lapsDone, laps, (lapsDone + part) / laps);
    const wrecks = h.rivalsTotal - h.rivalsLeft;
    setGoal(goals.wrecks, wrecks, h.rivalsTotal, h.rivalsTotal > 0 ? wrecks / h.rivalsTotal : 0);
    const bonked = h.dummiesTotal - h.dummiesLeft;
    setGoal(goals.dummies, bonked, h.dummiesTotal, h.dummiesTotal > 0 ? bonked / h.dummiesTotal : 0);

    // rival roster
    const rivals = h.rivals;
    const rn = rivals ? rivals.length : 0;
    if (rn !== pipsShown) ensurePips(rn);
    for (let i = 0; i < rn; i++) {
      const r = rivals[i];
      const p = pips[i];
      if (r.unit !== p.unit) {
        p.unit = r.unit;
        p.label.textContent = r.unit;
        p.el.setAttribute('title', r.name || '');
      }
      if (r.color !== p.color) {
        p.color = r.color;
        p.el.style.setProperty('--rc', r.color);
        p.el.style.setProperty('--rc-ink', isLight(r.color) ? '#1d1d21' : '#f7f6f0');
      }
      const wrecked = !!r.wrecked;
      if (wrecked !== p.wrecked) {
        p.wrecked = wrecked;
        p.el.classList.toggle('is-wrecked', wrecked);
      }
      const hp = wrecked ? 0 : Math.round(clamp01(r.hp01) * 20);
      if (hp !== p.hp) {
        p.hp = hp;
        setBar(p.bar, hp / 20);
      }
    }

    // speed, nitro, damage
    const speed = Math.round(h.speedKmh > 0 ? h.speedKmh : 0);
    if (speed !== hc.speed) {
      hc.speed = speed;
      refs.speed.textContent = numStr(speed);
    }
    const nitro = Math.round(clamp01(h.nitro01) * 100);
    if (nitro !== hc.nitro) {
      hc.nitro = nitro;
      setBar(refs.nitro, nitro / 100);
    }
    const boosting = !!h.boosting;
    if (boosting !== hc.boosting) {
      hc.boosting = boosting;
      refs.nitroBox.classList.toggle('is-boosting', boosting);
    }
    const damage = Math.round(clamp01(h.damage01) * 100);
    if (damage !== hc.damage) {
      hc.damage = damage;
      setBar(refs.damage, damage / 100);
      const level = damage >= 80 ? 2 : damage >= 50 ? 1 : 0;
      if (level !== hc.level) {
        hc.level = level;
        refs.damageBox.setAttribute('data-level', DIGIT[level]);
      }
    }

    // combo banner
    const c = h.combo;
    const comboOn = !!c;
    if (comboOn !== hc.comboOn) {
      hc.comboOn = comboOn;
      refs.combo.hidden = !comboOn;
      if (!comboOn) hc.comboCount = -1;
    }
    if (c) {
      if (c.count !== hc.comboCount) {
        hc.comboCount = c.count;
        refs.comboN.textContent = 'x' + numStr(c.count);
        // Re-inserting restarts the pop animation without forcing a layout.
        refs.combo.insertBefore(refs.comboN, refs.combo.firstChild);
      }
      if (c.name !== hc.comboName) {
        hc.comboName = c.name;
        refs.comboName.textContent = c.name;
      }
      const q = Math.round(clamp01(c.t01) * 100);
      if (q !== hc.comboBar) {
        hc.comboBar = q;
        setBar(refs.comboBar, q / 100);
      }
    }

    const wrong = !!h.wrongWay;
    if (wrong !== hc.wrong) {
      hc.wrong = wrong;
      refs.wrongway.hidden = !wrong;
    }

    // power-up chips
    const list = h.powerups;
    const pn = list ? Math.min(list.length, chips.length) : 0;
    for (let i = 0; i < chips.length; i++) {
      const chip = chips[i];
      if (i >= pn) {
        if (chip.on) {
          chip.on = false;
          chip.el.hidden = true;
        }
        continue;
      }
      const p = list[i];
      if (p.id !== chip.id || p.name !== chip.label) {
        chip.id = p.id;
        chip.label = p.name;
        chip.name.textContent = p.name;
      }
      if (p.color !== chip.color) {
        chip.color = p.color;
        chip.el.style.setProperty('--pc', p.color || '#ffc61a');
      }
      const q = Math.round(clamp01(p.t01) * 100);
      if (q !== chip.t) {
        chip.t = q;
        setBar(chip.bar, q / 100);
      }
      if (!chip.on) {
        chip.on = true;
        chip.el.hidden = false;
      }
    }
  }

  // ------------------------------------------------------------------ callouts
  const toasts = [];
  let toastSerial = 0;
  for (let i = 0; i < TOAST_POOL; i++) {
    const el = d.createElement('div');
    el.hidden = true;
    const inner = d.createElement('div');
    inner.className = 'toast-in';
    const main = d.createElement('b');
    const sub = d.createElement('span');
    inner.appendChild(main);
    inner.appendChild(sub);
    el.appendChild(inner);
    const t = { el, main, sub, busy: false, key: '', born: 0, timer: 0, done: null };
    t.done = () => {
      t.busy = false;
      t.key = '';
      t.el.hidden = true;
    };
    toasts.push(t);
  }

  function clearCallouts() {
    for (const t of toasts) {
      view.clearTimeout(t.timer);
      t.done();
    }
    view.clearTimeout(countdownTimer);
    refs.countdown.hidden = true;
  }

  /**
   * Float a callout up the middle of the screen.
   * @param {string} text
   * @param {object} [o]
   * @param {'time' | 'score' | 'combo' | 'info' | 'warn' | 'power'} [o.kind='info']
   * @param {string} [o.sub] smaller second line
   * @param {string} [o.color] '#rrggbb', used by kind 'power'
   * @param {string} [o.key] a callout still on screen with the same key is rewritten in place
   *   (text, second line and lifetime) instead of a new line being added under it
   */
  function toast(text, o) {
    const kind = o && TOAST_LIFE[o.kind] !== undefined ? o.kind : 'info';
    const sub = o && o.sub ? String(o.sub) : '';
    const tag = o && o.key ? String(o.key) : '';
    let slot = null;
    let same = null;
    let oldest = null;
    let busy = 0;
    for (const t of toasts) {
      if (!t.busy) {
        if (!slot) slot = t;
      } else {
        busy++;
        if (tag && t.key === tag) same = t;
        if (!oldest || t.born < oldest.born) oldest = t;
      }
    }
    if (same) {
      slot = same;
    } else {
      const small = view.innerHeight < SMALL_WINDOW_H || view.innerWidth < SMALL_WINDOW_W;
      const limit = small ? TOAST_VISIBLE_SMALL : TOAST_VISIBLE;
      // Make room: the oldest callouts leave first.
      while (busy >= limit || !slot) {
        view.clearTimeout(oldest.timer);
        oldest.done();
        busy--;
        if (!slot) slot = oldest;
        oldest = null;
        for (const t of toasts) if (t.busy && (!oldest || t.born < oldest.born)) oldest = t;
        if (!oldest) break;
      }
    }
    slot.busy = true;
    slot.key = tag;
    slot.born = ++toastSerial;
    // A rewritten callout skips the fade-in: it only bumps, so a streak does not flicker.
    slot.el.className = 'toast toast-' + kind + (sub ? ' has-sub' : '') + (same ? ' is-again' : '');
    slot.main.textContent = String(text);
    slot.sub.textContent = sub;
    if (kind === 'power' && o && o.color) slot.el.style.setProperty('--tc', o.color);
    else slot.el.style.removeProperty('--tc');
    slot.el.hidden = false;
    // (Re)inserting restarts the animation. A new callout goes to the bottom; a rewritten one keeps its place.
    if (same) refs.toasts.insertBefore(slot.el, slot.el.nextSibling);
    else refs.toasts.appendChild(slot.el);
    view.clearTimeout(slot.timer);
    slot.timer = view.setTimeout(slot.done, TOAST_LIFE[kind]);
  }

  let countdownTimer = 0;
  /**
   * Pop a huge label in the middle of the screen.
   * @param {string} label '3', '2', '1' or 'GO'
   */
  function countdown(label) {
    const el = refs.countdown;
    el.textContent = String(label);
    el.setAttribute('data-go', label === 'GO' ? '1' : '0');
    el.hidden = false;
    el.parentNode.insertBefore(el, el.nextSibling); // restarts the pop animation
    view.clearTimeout(countdownTimer);
    countdownTimer = view.setTimeout(() => { el.hidden = true; }, 950);
  }

  /**
   * Draw the minimap (throttled inside to about 20 redraws a second).
   * @param {object} state { world, player: { x, z, yaw }, rivals, dummies, pickups, nextGate }
   */
  function drawMinimap(state) {
    if (current === 'hud') minimap.draw(state, clock());
  }

  // ------------------------------------------------------------------ first paint
  setMuted(false);
  setMusic(true);
  syncTouch();
  if (legendTab === '') setLegendTab('keys', false);
  return ui;
}
