// Boot, main loop and the screen state machine. Wires input, UI, audio, the
// game rules and the scene presenter together.
//
// Screens: loading -> title -> garage -> race (<-> pause) -> results -> race | garage | title
// The world is built once. A "game" always exists: an attract-mode game (parked car,
// rivals lapping) behind the menus, or the real race.

import { CARS, DEFAULT_CAR, SIM_DT, MAX_STEPS_PER_FRAME } from './game/config.js';
import { clamp, clamp01 } from './engine/math.js';
import { createWorld } from './game/world.js';
import { createGame } from './game/game.js';
import { createView } from './view.js';
import { createAudio } from './sys/audio.js';
import { createInput } from './sys/input.js';
import { createStorage } from './sys/storage.js';
import { createUI } from './ui/ui.js';

const canvas = document.getElementById('scene');
const storage = createStorage();
const input = createInput();
const ui = createUI({ input });
const audio = createAudio();
const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const saved = storage.get('settings', null) || {};
const settings = {
  muted: !!saved.muted,
  music: saved.music !== false,
  car: CARS.some((c) => c.id === saved.car) ? saved.car : DEFAULT_CAR,
};
const bests = storage.get('best', null) || {};

const app = {
  /** 'loading' | 'title' | 'garage' | 'race' | 'pause' | 'results' | 'error' */
  screen: 'loading',
  musicMode: 'menu',
  finishedAt: -1,
  resultsShown: false,
  runs: 0,
};

let view = null;
let world = null;
let game = null;

function saveSettings() { storage.set('settings', settings); }
function bestOverall() {
  let best = 0;
  for (const k of Object.keys(bests)) if (bests[k] > best) best = bests[k];
  return best > 0 ? best : null;
}
function setMusic(mode) {
  if (app.musicMode === mode) return;
  app.musicMode = mode;
  audio.music(mode);
}
function fail(message) {
  app.screen = 'error';
  try { audio.pause(); } catch (err) { /* nothing to do */ }
  // back to menu input, so the driving pad goes away and the button on the error screen can be
  // pressed with the keyboard; the loop keeps running, but only to serve that screen
  try { input.setMode('menu'); } catch (err) { /* nothing to do */ }
  ui.show('error', { message });
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
}

// ---------------------------------------------------------------- games
function wireRace(g) {
  g.bus.on('sfx', (e) => audio.play(e.name, e));
  g.bus.on('toast', (e) => ui.toast(e.text, { kind: e.kind, sub: e.sub, color: e.color, key: e.key }));
  g.bus.on('countdown', (e) => ui.countdown(e.label));
  g.bus.on('finish', () => {
    app.finishedAt = time;
    app.resultsShown = false;
    setMusic(g.won ? 'win' : 'lose');
  });
}

function newAttractGame(carId) {
  if (game) game.dispose();
  game = createGame({ world, carId, seed: 7, attract: true, reducedMotion });
  acc = 0;
}

function startRace(carId) {
  settings.car = carId;
  saveSettings();
  if (game) game.dispose();
  app.runs++;
  const seed = ((Date.now() & 0xfffff) ^ (app.runs * 7919)) | 1;
  game = createGame({ world, carId, seed, attract: false, reducedMotion });
  wireRace(game);
  acc = 0;
  app.finishedAt = -1;
  app.resultsShown = false;
  app.screen = 'race';
  input.setMode('drive');
  ui.show('hud', { fresh: true });
  app.musicMode = '';
  setMusic('race');
}

function showTitle() {
  app.screen = 'title';
  input.setMode('menu');
  if (!game || !game.attract || game.spec.id !== settings.car) newAttractGame(settings.car);
  ui.show('title', { best: bestOverall(), muted: settings.muted, music: settings.music });
  setMusic('menu');
}

function showGarage() {
  app.screen = 'garage';
  input.setMode('menu');
  if (!game || !game.attract || game.spec.id !== settings.car) newAttractGame(settings.car);
  ui.show('garage', { cars: CARS, selected: settings.car, bests });
  setMusic('menu');
}

function openPause() {
  if (app.screen !== 'race' || game.state === 'won' || game.state === 'lost') return;
  app.screen = 'pause';
  input.setMode('menu');
  ui.show('pause', { muted: settings.muted, music: settings.music });
}

/** A race that is counting down or under way: the states in which losing focus should pause. */
function raceLive() {
  return app.screen === 'race' && !!game && (game.state === 'racing' || game.state === 'countdown');
}

function resume() {
  if (app.screen !== 'pause') return;
  app.screen = 'race';
  input.setMode('drive');
  ui.show('hud', {});
  // paused mid-countdown: put the number back up, it is not announced again by the game
  if (game.state === 'countdown' && game.countdown <= 3) ui.countdown(String(Math.max(1, Math.ceil(game.countdown))));
  last = performance.now();
}

function showResults() {
  const r = game.results();
  const carId = game.spec.id;
  const previous = bests[carId] || 0;
  const newBest = r.score > previous;
  if (newBest) {
    bests[carId] = r.score;
    storage.set('best', bests);
  }
  app.screen = 'results';
  app.resultsShown = true;
  input.setMode('menu');
  ui.show('results', Object.assign({}, r, { best: Math.max(previous, r.score), newBest }));
}

function toggleMute() {
  settings.muted = !settings.muted;
  audio.setMuted(settings.muted);
  ui.setMuted(settings.muted);
  saveSettings();
}
function toggleMusic() {
  settings.music = !settings.music;
  audio.setMusicEnabled(settings.music);
  ui.setMusic(settings.music);
  saveSettings();
}

ui.onAction = (action, payload) => {
  if (app.screen === 'error' || app.screen === 'loading') return;
  switch (action) {
    case 'start':
      audio.play('uiSelect');
      showGarage();
      break;
    case 'pickCar':
      if (payload && CARS.some((c) => c.id === payload.carId) && payload.carId !== settings.car) {
        settings.car = payload.carId;
        saveSettings();
        audio.play('uiMove');
        if (app.screen === 'garage') newAttractGame(settings.car);
      }
      break;
    case 'go':
      audio.play('uiSelect');
      startRace(payload && CARS.some((c) => c.id === payload.carId) ? payload.carId : settings.car);
      break;
    case 'resume':
      audio.play('uiSelect');
      resume();
      break;
    case 'restart':
      audio.play('uiSelect');
      startRace(settings.car);
      break;
    case 'quit':
      audio.play('uiBack');
      if (app.screen === 'results') showGarage();
      else showTitle();
      break;
    case 'toggleMute':
      toggleMute();
      audio.play('uiSelect');
      break;
    case 'toggleMusic':
      toggleMusic();
      audio.play('uiSelect');
      break;
    default:
      break;
  }
};

// The first key press or tap is the earliest moment a page may make sound.
input.onFirstGesture(() => {
  audio.unlock();
  audio.setMuted(settings.muted);
  audio.setMusicEnabled(settings.music);
  audio.music(app.musicMode || 'menu');
});

// ---------------------------------------------------------------- loop
let raf = 0;
let last = 0;
let acc = 0;
let time = 0;
const audioState = { active: false, rpm: 0, throttle: 0, speed: 0, skid: 0, surface: 'asphalt', airborne: false, boost: false, damage: 0 };

function frame(now) {
  raf = requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (!(dt > 0)) dt = 0;
  if (dt > 0.1) dt = 0.1;
  time += dt;

  if (app.screen === 'error') {
    // nothing left to simulate or draw: just keep the error screen's button alive
    try { input.update(dt); ui.update(dt); } catch (err) { /* already reporting an error */ }
    return;
  }

  try {
    input.update(dt);
    const screen = app.screen;

    if (input.pressed('mute')) toggleMute(); // works on every screen, as the legend promises
    if (screen === 'race') {
      if (input.pressed('pause')) openPause();
      if (input.pressed('camera')) ui.toast('CAMERA: ' + view.cycleCamera().toUpperCase(), { kind: 'info', key: 'camera' });
      if (input.pressed('recover')) game.recover();
      if (input.pressed('repair')) game.repair();
      if (input.pressed('horn')) game.horn();
    } else {
      if (screen === 'pause' && input.pressed('pause')) resume();
      if (input.pressed('up') || input.pressed('down') || input.pressed('left') || input.pressed('right')) {
        audio.play('uiMove', { volume: 0.6 });
      }
    }
    ui.update(dt);

    // simulation: fixed steps; a brief slow-motion beat right after the finish
    if (app.screen !== 'pause' && !view.renderer.contextLost) {
      let scale = 1;
      if (app.finishedAt >= 0 && !reducedMotion && time - app.finishedAt < 1.3) scale = 0.35;
      acc += dt * scale;
      let steps = 0;
      const gi = game.input;
      while (acc >= SIM_DT && steps < MAX_STEPS_PER_FRAME) {
        gi.steer = input.steer;
        gi.throttle = input.throttle;
        gi.brake = input.brake;
        gi.handbrake = input.handbrake;
        gi.boost = input.boost;
        game.step(SIM_DT);
        acc -= SIM_DT;
        steps++;
      }
      if (acc > SIM_DT) acc = 0; // fell behind (slow device or a long frame): drop the backlog
    }

    const mode = app.screen === 'title' ? 'title' : app.screen === 'garage' ? 'garage' : 'race';
    view.render(game, clamp01(acc / SIM_DT), dt, time, mode);
    view.noteFrameTime(dt * 1000);

    const racingScreen = app.screen === 'race' || app.screen === 'pause';
    if (app.screen === 'race') {
      const h = game.hud();
      ui.setHud(h);
      ui.drawMinimap(game.mapState());
      if (game.state === 'racing') setMusic(h.timeLow ? 'tense' : 'race');
      if (app.finishedAt >= 0 && !app.resultsShown && time - app.finishedAt > 2.4) showResults();
    }

    const p = game.player;
    audioState.active = racingScreen && app.screen === 'race' && (game.state === 'racing' || game.state === 'countdown');
    audioState.rpm = p.rpm01 || 0;
    audioState.throttle = clamp01(input.throttle);
    audioState.speed = clamp(Math.abs(p.speed) / p.spec.topSpeed, 0, 1);
    audioState.skid = p.onGround ? p.slip01 || 0 : 0;
    audioState.surface = p.surface || 'asphalt';
    audioState.airborne = !p.onGround;
    audioState.boost = !!p.boosting;
    audioState.damage = clamp01(1 - p.hp / p.maxHp);
    audio.update(dt, audioState);
  } catch (err) {
    console.error(err);
    fail('Something broke while running the game. Reload the page to try again.');
  }
}

function startLoop() {
  if (raf || app.screen === 'error' || app.screen === 'loading') return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
function stopLoop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}

// Stop everything while the tab is hidden; pause the race (countdown included) when focus is lost.
let quietForBlur = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopLoop();
    audio.pause();
    if (raceLive()) openPause();
  } else {
    if (!quietForBlur) audio.resume();
    startLoop();
  }
});
window.addEventListener('blur', () => {
  if (!raceLive()) return;
  openPause();
  // a race paused because the window went to the background should not keep playing music there
  quietForBlur = true;
  audio.pause();
});
window.addEventListener('focus', () => {
  if (!quietForBlur) return;
  quietForBlur = false;
  if (!document.hidden) audio.resume();
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------------------------------------------------------------- boot
function boot() {
  ui.show('loading', {});
  ui.setMuted(settings.muted);
  ui.setMusic(settings.music);
  try {
    view = createView(canvas);
  } catch (err) {
    console.error(err);
    fail('This game needs WebGL 2, which this browser or device did not provide. Try a current version of Chrome, Firefox or Safari.');
    return;
  }
  // A lost GPU context (driver reset, tab discarded and brought back) pauses the race; the
  // renderer rebuilds itself when the context returns.
  view.renderer.onContextLost = () => { if (raceLive()) openPause(); };

  // Let the loading screen paint before the heavy one-off work (map and meshes).
  setTimeout(() => {
    try {
      world = createWorld();
      view.setWorld(world);
      const touchRoot = document.getElementById('touch') || document.getElementById('ui');
      if (touchRoot) input.attachTouch(touchRoot);
      app.screen = 'title';
      showTitle();
      startLoop();
    } catch (err) {
      console.error(err);
      fail('The game could not start. Reload the page to try again.');
    }
  }, 30);
}

// A small handle for automated playtests and debugging; the game itself never reads it.
globalThis.__crashQuota = {
  app, settings, input, ui, audio,
  get view() { return view; },
  get world() { return world; },
  get game() { return game; },
  startRace,
  showTitle,
};

boot();
