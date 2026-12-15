// The rules hub. Owns one race: creates the vehicles, drivers, dummies, props and
// pickups, runs the simulation step in the order documented in docs/ARCHITECTURE.md,
// and turns simulation events (impacts, knock-downs, pickups, gates) into score,
// clock time, effects, sounds and HUD callouts.
//
// Pure JS: no DOM, no WebGL. The page talks to it through:
//   game.input            { steer, throttle, brake, handbrake, boost } written by main.js each frame
//   game.step(dt)         one fixed simulation step
//   game.recover() / game.repair() / game.horn()
//   game.hud() / game.mapState() / game.results()
//   game.bus              events for the page: 'sfx' { name, volume, pitch, pan },
//                         'toast' { text, kind, sub, color, key }, 'countdown' { label }, 'finish' (game)
//                         (a toast with a key replaces the one with the same key still on screen)

import { CARS, RIVALS, RULES, POWERUPS, PICKUP, COMBO_NAMES, PROP_TYPES, TEXT, DEFAULT_CAR } from './config.js';
import { createBus, toLocal, toWorld } from './kit.js';
import { makeRng, clamp, clamp01 } from '../engine/math.js';
import { toRgb } from '../engine/geom.js';
import { createVehicle, resetVehicle, stepVehicle, collideVehicleWorld, collideVehiclePair, repairVehicle } from './vehicle.js';
import { createDriver, stepDriver } from './ai.js';
import { createDummies, stepDummies } from './dummies.js';
import { createProps, stepProps } from './props.js';
import { createPickups, stepPickups } from './pickups.js';
import { createFx } from './fx.js';

const LA = [0, 0], LB = [0, 0], W2 = [0, 0];
const NEAR = {};

/** 12340 -> "12,340". */
function fmt(n) {
  return Math.round(n).toLocaleString('en-US');
}

/** mm:ss for the results table. */
function clockText(sec) {
  const s = Math.max(0, Math.round(sec));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

/**
 * Create a race.
 * @param {object} o
 * @param {object} o.world                 from createWorld()
 * @param {string} [o.carId]               id from CARS
 * @param {number} [o.seed]                same seed and inputs give the same race
 * @param {boolean} [o.attract]            title-screen mode: the player car is parked, rivals lap, nothing is scored
 * @param {boolean} [o.reducedMotion]      no camera shake
 */
export function createGame({ world, carId = DEFAULT_CAR, seed = 1, attract = false, reducedMotion = false }) {
  const rng = makeRng(seed);
  const bus = createBus();
  const fx = createFx({ reducedMotion });
  const route = world.route;
  const gates = world.checkpoints;

  // ---- cast
  const spec = CARS.find((c) => c.id === carId) || CARS[0];
  const sp = world.spawns.player;
  const player = createVehicle(spec, { id: 0, isPlayer: true, x: sp.x, z: sp.z, yaw: sp.yaw });
  resetVehicle(player, world, sp.x, sp.z, sp.yaw);
  const rivals = RIVALS.map((rs, i) => {
    const s = world.spawns.rivals[i % world.spawns.rivals.length];
    const v = createVehicle(rs, { id: i + 1, isPlayer: false, x: s.x, z: s.z, yaw: s.yaw });
    resetVehicle(v, world, s.x, s.z, s.yaw);
    return v;
  });
  const vehicles = [player, ...rivals];
  for (const v of vehicles) { v.boosting = false; v.ramPlate = false; }
  const drivers = rivals.map((v, i) => createDriver(v, world, makeRng(seed * 31 + i * 977 + 5)));
  const dummies = createDummies(world, makeRng(seed + 101));
  const props = createProps(world, makeRng(seed + 202));
  const pickups = createPickups(world, makeRng(seed + 303));

  // In attract mode the rivals are given a far-away target so that they simply lap.
  const ghost = createVehicle(spec, { id: 99, isPlayer: true, x: 99999, z: 99999, yaw: 0 });
  const vfx = vehicles.map(() => ({ tyre: 0, smoke: 0, dust: 0 }));
  /** Race time of the player's last contact with each rival: decides who gets credit for a wreck. */
  const lastPlayerHit = rivals.map(() => -99);
  const bodyColor = vehicles.map((v) => toRgb(v.spec.colors.body));

  const g = {
    world, bus, fx, rng, attract, spec,
    player, rivals, vehicles, drivers, dummies, props, pickups,
    /** 'attract' | 'countdown' | 'racing' | 'won' | 'lost' */
    state: attract ? 'attract' : 'countdown',
    won: false,
    /** 'laps' | 'rivals' | 'dummies' | 'time' | 'wrecked' */
    outcome: null,
    countdown: 3.2,
    countdownShown: 4,
    elapsed: 0,
    clock: RULES.startTime,
    score: 0,
    bonus: 0,
    bonusClock: 0,
    bonusGoal: 0,
    lap: 0,
    nextGate: gates.length > 1 ? 1 : 0,
    nitro: RULES.nitro.start,
    combo: { count: 0, timer: 0 },
    power: { ram: 0, magnet: 0 },
    wrongWay: false,
    wrongWayT: 0,
    driftT: 0,
    recoverCd: 0,
    scrapeCd: 0,
    lastTick: -1,
    endT: 0,
    input: { steer: 0, throttle: 0, brake: 0, handbrake: false, boost: false },
    stats: { dummies: 0, rivals: 0, rivalsByPlayer: 0, props: 0, gates: 0, airTime: 0, topSpeed: 0, timeEarned: 0, bestCombo: 0, driftTime: 0 },
  };

  // ---- outgoing events (objects are reused; listeners must not keep them)
  const sfxEvt = { name: '', volume: 1, pitch: 1, pan: 0 };
  const toastEvt = { text: '', kind: 'info', sub: '', color: null, key: null };
  const countEvt = { label: '' };

  /** Play a sound; with (x, z) it is attenuated and panned relative to the player. */
  function sfx(name, volume = 1, pitch = 1, x, z) {
    let vol = volume, pan = 0;
    if (x !== undefined) {
      toLocal(player.pos[0], player.pos[2], player.yaw, x, z, LA);
      const d2 = LA[0] * LA[0] + LA[1] * LA[1];
      vol *= 1 / (1 + d2 / 900);
      if (vol < 0.03) return;
      pan = clamp(-LA[0] / 18, -1, 1);
    }
    sfxEvt.name = name; sfxEvt.volume = vol; sfxEvt.pitch = pitch; sfxEvt.pan = pan;
    bus.emit('sfx', sfxEvt);
  }
  function toast(text, kind = 'info', sub = '', color = null, key = null) {
    toastEvt.text = text; toastEvt.kind = kind; toastEvt.sub = sub; toastEvt.color = color; toastEvt.key = key;
    bus.emit('toast', toastEvt);
  }
  function addTime(sec) {
    g.clock = Math.min(RULES.maxTime, g.clock + sec);
    g.stats.timeEarned += sec;
  }
  function addScore(n) { g.score += n; }
  function addNitro(n) { g.nitro = Math.min(RULES.nitro.max, g.nitro + n); }
  function rivalsLeft() {
    let n = 0;
    for (let i = 0; i < rivals.length; i++) if (!rivals[i].wrecked) n++;
    return n;
  }

  // Ways a race can end are collected during a step and settled once, at its end, so that the
  // order in which two things happen inside one step never decides the result. A win beats a loss:
  // wrecking the last prototype in the crash that also wrecks you still clears the shift.
  let pendingEnd = null;
  function requestEnd(won, outcome) {
    if (g.state !== 'racing') return;
    if (!pendingEnd || (won && !pendingEnd.won)) pendingEnd = { won, outcome };
  }

  function finish(won, outcome) {
    if (g.state !== 'racing') return;
    g.state = won ? 'won' : 'lost';
    g.won = won;
    g.outcome = outcome;
    g.endT = 0;
    player.boosting = false;
    if (won) {
      const s = RULES.score;
      g.bonusClock = Math.round(g.clock * s.finishPerSecondLeft);
      g.bonusGoal = outcome === 'laps' ? s.allLaps : outcome === 'rivals' ? s.allRivals : s.allDummies;
      g.bonus = g.bonusClock + g.bonusGoal;
      g.score += g.bonus;
      sfx('win');
      for (let i = 0; i < 4; i++) {
        fx.emit('confetti', player.pos[0], player.pos[1] + 3 + i, player.pos[2], { count: 26, spread: 1, speed: 7 });
      }
    } else {
      sfx('lose');
    }
    bus.emit('finish', g);
  }

  // ---- simulation events
  bus.on('impact', (e) => {
    const v = e.vehicle, s = e.speed;
    fx.emit('sparks', e.x, e.y, e.z, { count: Math.min(24, 4 + s * 0.9), dirX: e.nx, dirY: 0.5, dirZ: e.nz, speed: 3 + s * 0.35 });
    if (s > 8) {
      fx.emit('debris', e.x, e.y, e.z, {
        count: Math.min(9, Math.round(s / 4)), color: bodyColor[vehicles.indexOf(v)] || null,
        dirX: e.nx, dirY: 0.7, dirZ: e.nz, speed: 2 + s * 0.25, vx: v.vel[0] * 0.3, vz: v.vel[2] * 0.3,
      });
    }
    sfx(s > 14 ? 'crashHeavy' : 'crashLight', clamp(s / 22, 0.25, 1.3), 1, e.x, e.z);
    if (v === player || e.other === player) fx.shake(clamp(s / 30, 0.1, 0.9));
    // The player drove into a rival (being hit by one earns nothing): `damage` is what the rival lost.
    const rammed = e.other === player && v !== player && e.otherInto > 2;
    if (rammed) lastPlayerHit[rivals.indexOf(v)] = g.elapsed;
    if (g.state === 'racing' && rammed && e.damage > 0) {
      const pts = Math.round(e.damage * RULES.score.rivalHitPerDamage);
      addScore(pts);
      addNitro(RULES.nitro.gainRivalHit);
      // a solid ram buys a little time too: going after the fleet has to be able to pay for itself
      if (e.damage >= 10) {
        addTime(RULES.time.ram);
        if (!v.wrecked) toast('RAM!', 'score', v.spec.name + '  +' + fmt(pts) + '   +' + RULES.time.ram.toFixed(1) + ' s', null, 'ram');
      }
    }
  });

  bus.on('scrape', (e) => {
    fx.emit('sparks', e.x, e.y, e.z, { count: 3, speed: 2 + e.speed * 0.15, dirY: 0.4 });
    if (g.scrapeCd <= 0) {
      g.scrapeCd = 0.14;
      sfx('scrape', clamp(e.speed / 25, 0.2, 0.8), 1, e.x, e.z);
    }
  });

  bus.on('land', (e) => {
    const v = e.vehicle;
    const kind = v.surface === 'grass' ? 'grass' : v.surface === 'dirt' ? 'dirt' : 'dust';
    fx.emit(kind, v.pos[0], v.pos[1] + 0.15, v.pos[2], { count: clamp(Math.round(e.speed * 1.4), 4, 16), speed: 2 + e.speed * 0.2, spread: 1 });
    sfx('land', clamp(e.speed / 10, 0.3, 1.2), 1, v.pos[0], v.pos[2]);
    if (v !== player) return;
    fx.shake(clamp(e.speed / 22, 0.1, 0.6));
    if (g.state === 'racing' && e.airTime >= 0.8) {
      const t = e.airTime * RULES.time.airPerSec;
      addTime(t);
      addScore(Math.round(e.airTime * RULES.score.airPerSec));
      g.stats.airTime += e.airTime;
      toast('AIR TIME', 'time', e.airTime.toFixed(1) + ' s aloft   +' + t.toFixed(1) + ' s');
      sfx('timeBonus');
    }
  });

  bus.on('wreck', (e) => {
    const v = e.vehicle;
    fx.emit('explosion', v.pos[0], v.pos[1] + 0.8, v.pos[2], { color: bodyColor[vehicles.indexOf(v)] || null });
    sfx('carWrecked', 1.2, 1, v.pos[0], v.pos[2]);
    fx.shake(v === player ? 1 : 0.5);
    if (g.state !== 'racing') return;
    if (v === player) { requestEnd(false, 'wrecked'); return; }
    g.stats.rivals++;
    // Every wreck counts toward clearing the fleet, but only the player's own work pays out:
    // a prototype that drives itself into a wall, or into a parked player, earns nothing.
    if (g.elapsed - lastPlayerHit[rivals.indexOf(v)] < 6) {
      g.stats.rivalsByPlayer++;
      addScore(RULES.score.rivalWreck);
      addTime(RULES.time.rivalWreck);
      toast(v.spec.name + ' WRITTEN OFF', 'power', '+' + RULES.time.rivalWreck + ' s   +' + fmt(RULES.score.rivalWreck), v.spec.colors.body, 'wreck');
    } else {
      toast(v.spec.name + ' WROTE ITSELF OFF', 'info', 'no bonus for that one', null, 'wreck');
    }
    if (rivalsLeft() === 0) requestEnd(true, 'rivals');
  });

  bus.on('dummyHit', (e) => {
    const cv = e.vehicle;
    fx.emit('foam', e.x, e.y + 0.9, e.z, { count: e.first ? 12 : 5, speed: 2 + e.speed * 0.15, vx: cv.vel[0] * 0.35, vz: cv.vel[2] * 0.35 });
    if (e.first) fx.emit('bolts', e.x, e.y + 0.9, e.z, { count: 4, speed: 3 + e.speed * 0.2, vx: cv.vel[0] * 0.4, vz: cv.vel[2] * 0.4 });
    const scored = cv === player && e.first && g.state === 'racing';
    if (!scored) {
      sfx('dummyHit', cv === player ? 0.8 : 0.6, 0.94 + rng.next() * 0.12, e.x, e.z);
    } else {
      const c = g.combo;
      c.count = c.timer > 0 ? c.count + 1 : 1;
      c.timer = RULES.comboWindow;
      if (c.count > g.stats.bestCombo) g.stats.bestCombo = c.count;
      const pts = RULES.score.dummy * c.count;
      const t = Math.min(6, RULES.time.dummy + RULES.time.comboStep * (c.count - 1));
      addScore(pts);
      addTime(t);
      addNitro(RULES.nitro.gainDummy);
      g.stats.dummies++;
      sfx('dummyHit', 1, 0.94 + rng.next() * 0.12);
      if (c.count >= 2) {
        toast(COMBO_NAMES[Math.min(c.count - 2, COMBO_NAMES.length - 1)], 'combo', 'x' + c.count + '   +' + fmt(pts) + '   +' + t.toFixed(1) + ' s', null, 'combo');
        sfx('dummyCombo', 1, 1 + 0.07 * Math.min(10, c.count - 1));
      } else {
        toast('+' + t.toFixed(1) + ' s', 'time', 'BONK  +' + pts, null, 'combo');
      }
      fx.shake(0.18);
    }
    if (e.first && g.state === 'racing' && dummies.remaining === 0) requestEnd(true, 'dummies');
  });

  bus.on('propHit', (e) => {
    const def = PROP_TYPES[e.type];
    if (!def) return;
    const cv = e.vehicle;
    if (def.fx && def.fx !== 'none') {
      fx.emit(def.fx, e.x, e.y + 0.4, e.z, { count: e.first ? 8 : 3, speed: 2 + e.speed * 0.2, vx: cv.vel[0] * 0.4, vz: cv.vel[2] * 0.4 });
    }
    sfx(def.sound, clamp(e.speed / 18, 0.3, 1), 0.92 + rng.next() * 0.16, e.x, e.z);
    if (e.first && cv === player && g.state === 'racing') {
      addScore(def.score);
      addNitro(RULES.nitro.gainProp);
      g.stats.props++;
    }
  });

  bus.on('pickup', (e) => {
    if (e.vehicle !== player) return;
    const def = POWERUPS.find((p) => p.id === e.kind);
    if (!def) return;
    fx.emit('pickupBurst', e.pickup.x, e.pickup.y, e.pickup.z, { color: toRgb(def.color), count: 22 });
    sfx('pickup');
    sfx(def.sound);
    if (g.state !== 'racing') return;
    if (def.id === 'nitro') g.nitro = RULES.nitro.max;
    else if (def.id === 'ram') g.power.ram = def.duration;
    else if (def.id === 'magnet') g.power.magnet = def.duration;
    else if (def.id === 'repair') repairVehicle(player, RULES.repairFraction);
    else if (def.id === 'overtime') addTime(def.seconds);
    toast(def.name, 'power', def.hint, def.color);
  });

  // ---- rules helpers
  function passGate(gate) {
    const n = gates.length;
    g.stats.gates++;
    g.nextGate = (g.nextGate + 1) % n;
    if (gate.index === 0) {
      g.lap++;
      if (g.lap >= RULES.laps) { requestEnd(true, 'laps'); return; }
      addTime(RULES.time.lap);
      addScore(RULES.score.lap);
      const last = g.lap === RULES.laps - 1;
      toast(last ? 'FINAL LAP' : 'LAP ' + (g.lap + 1) + ' / ' + RULES.laps, 'info', '+' + RULES.time.lap.toFixed(1) + ' s', null, 'gate');
      sfx(last ? 'finalLap' : 'lap');
    } else {
      addTime(RULES.time.checkpoint);
      addScore(RULES.score.checkpoint);
      toast('+' + RULES.time.checkpoint.toFixed(1) + ' s', 'time', 'GATE ' + gate.index + ' / ' + n, null, 'gate');
      sfx('checkpoint');
    }
  }

  function checkGate() {
    const gate = gates[g.nextGate];
    toLocal(gate.x, gate.z, gate.yaw, player.prevPos[0], player.prevPos[2], LA);
    toLocal(gate.x, gate.z, gate.yaw, player.pos[0], player.pos[2], LB);
    if (LA[1] < 0 && LB[1] >= 0) {
      const t = LA[1] / (LA[1] - LB[1]);
      const lx = LA[0] + (LB[0] - LA[0]) * t;
      if (Math.abs(lx) <= gate.halfWidth + 1) passGate(gate);
    }
  }

  /** Tyre marks, smoke, dust and exhaust for one vehicle. */
  function vehicleFx(v, acc, dt) {
    const surf = v.surface;
    const paved = surf === 'asphalt' || surf === 'concrete';
    const moving = Math.abs(v.speed) + Math.abs(v.yawRate) * 2;
    for (let i = 0; i < 4; i++) {
      const w = v.wheels[i];
      const key = v.id * 4 + i;
      if (w.onGround && w.slip > 0.5 && moving > 3) {
        toWorld(v.pos[0], v.pos[2], v.yaw, w.x, w.z, W2);
        const wy = world.heightAt(W2[0], W2[1]);
        if (paved) fx.skid.add(key, W2[0], wy, W2[1], 0.24, clamp01(w.slip));
        else fx.skid.end(key);
        acc.tyre += dt * (3 + w.slip * 9);
        if (acc.tyre >= 1) {
          acc.tyre -= 1;
          fx.emit(paved ? 'tireSmoke' : surf === 'dirt' ? 'dirt' : 'grass', W2[0], wy + 0.15, W2[1], { count: 1, vx: v.vel[0] * 0.2, vz: v.vel[2] * 0.2 });
        }
      } else {
        fx.skid.end(key);
      }
    }
    if (!paved && v.onGround && Math.abs(v.speed) > 10) {
      acc.dust += dt * 12;
      if (acc.dust >= 1) {
        acc.dust -= 1;
        toWorld(v.pos[0], v.pos[2], v.yaw, 0, -v.spec.halfLength * 0.8, W2);
        fx.emit('dust', W2[0], v.pos[1] + 0.2, W2[1], { count: 1, vx: v.vel[0] * 0.25, vz: v.vel[2] * 0.25 });
      }
    }
    const dmg = 1 - v.hp / v.maxHp;
    if (v.wrecked || dmg > 0.5) {
      acc.smoke += dt * (v.wrecked ? 9 : 2 + dmg * 6);
      if (acc.smoke >= 1) {
        acc.smoke -= 1;
        toWorld(v.pos[0], v.pos[2], v.yaw, 0, v.spec.halfLength * 0.6, W2);
        const y = v.pos[1] + v.spec.height * 0.6;
        fx.emit(v.wrecked ? 'blackSmoke' : 'smoke', W2[0], y, W2[1], { count: 1, vx: v.vel[0] * 0.3, vz: v.vel[2] * 0.3 });
        if (v.wrecked && rng.next() < 0.5) fx.emit('fire', W2[0], y - 0.1, W2[1], { count: 1 });
      }
    }
    if (v.boosting) {
      toWorld(v.pos[0], v.pos[2], v.yaw, 0, -v.spec.halfLength, W2);
      fx.emit('nitro', W2[0], v.pos[1] + 0.4, W2[1], {
        count: 2, dirX: -Math.sin(v.yaw), dirY: 0.05, dirZ: -Math.cos(v.yaw), vx: v.vel[0] * 0.6, vz: v.vel[2] * 0.6,
      });
    }
  }

  // ---- context objects handed to the other modules (reused every step)
  const aiCtx = { world, player, vehicles, time: 0 };
  const magnet = { x: 0, z: 0, radius: PICKUP.magnetRadius };
  const simCtx = { world, vehicles, player, bus, time: 0, magnet: null };

  /** One fixed simulation step. */
  g.step = function step(dt) {
    const racing = g.state === 'racing';

    // 1. controls
    const pc = player.controls;
    if (racing) {
      const inp = g.input;
      pc.steer = clamp(inp.steer, -1, 1);
      pc.throttle = clamp(inp.throttle - inp.brake, -1, 1);
      pc.handbrake = !!inp.handbrake;
      pc.boost = !!inp.boost;
    } else {
      pc.steer = 0; pc.throttle = 0; pc.handbrake = true; pc.boost = false;
    }
    const boosting = racing && pc.boost && g.nitro > 0 && !player.wrecked;
    if (boosting && !player.boosting) sfx('nitro', 0.7);
    player.boosting = boosting;
    if (boosting) g.nitro = Math.max(0, g.nitro - RULES.nitro.drainPerSec * dt);
    player.ramPlate = g.power.ram > 0;

    aiCtx.player = g.attract ? ghost : player;
    aiCtx.time = g.elapsed;
    if (g.state === 'countdown' || g.state === 'won' || g.state === 'lost') {
      // held on the grid before the start; stood down after the finish instead of ramming a parked car
      for (let i = 0; i < rivals.length; i++) {
        const c = rivals[i].controls;
        c.steer = 0; c.throttle = 0; c.handbrake = true; c.boost = false;
      }
    } else {
      for (let i = 0; i < drivers.length; i++) stepDriver(drivers[i], aiCtx, dt);
    }
    if (g.attract) for (let i = 0; i < vehicles.length; i++) vehicles[i].hp = vehicles[i].maxHp;

    // 2. integrate
    for (let i = 0; i < vehicles.length; i++) stepVehicle(vehicles[i], world, dt);

    // 3. collisions
    for (let i = 0; i < vehicles.length; i++) {
      for (let j = i + 1; j < vehicles.length; j++) collideVehiclePair(vehicles[i], vehicles[j], bus);
    }
    for (let i = 0; i < vehicles.length; i++) collideVehicleWorld(vehicles[i], world, bus);

    // 4. inhabitants
    simCtx.time = g.elapsed;
    if (g.power.magnet > 0) {
      magnet.x = player.pos[0]; magnet.z = player.pos[2];
      simCtx.magnet = magnet;
    } else {
      simCtx.magnet = null;
    }
    stepDummies(dummies, simCtx, dt);
    stepProps(props, simCtx, dt);
    stepPickups(pickups, simCtx, dt);

    // 5. rules
    if (g.recoverCd > 0) g.recoverCd -= dt;
    if (g.scrapeCd > 0) g.scrapeCd -= dt;
    if (g.state === 'countdown') {
      g.countdown -= dt;
      const label = Math.ceil(g.countdown);
      if (g.countdown <= 0) {
        g.state = 'racing';
        countEvt.label = 'GO';
        bus.emit('countdown', countEvt);
        sfx('go');
      } else if (label !== g.countdownShown && label <= 3) {
        g.countdownShown = label;
        countEvt.label = String(label);
        bus.emit('countdown', countEvt);
        sfx('countdown');
      }
    } else if (racing && pendingEnd) {
      // the race was decided earlier in this step (a wreck, the last dummy): nothing more may change
      finish(pendingEnd.won, pendingEnd.outcome);
      pendingEnd = null;
    } else if (racing) {
      g.elapsed += dt;
      g.clock -= dt;
      checkGate();

      if (g.combo.timer > 0) {
        g.combo.timer -= dt;
        if (g.combo.timer <= 0) {
          if (g.combo.count >= 2) sfx('comboBreak', 0.5);
          g.combo.count = 0;
        }
      }
      if (g.power.ram > 0) g.power.ram -= dt;
      if (g.power.magnet > 0) g.power.magnet -= dt;

      const spd = Math.abs(player.speed);
      if (spd > g.stats.topSpeed) g.stats.topSpeed = spd;
      if (player.onGround && player.slip01 > 0.6 && spd > 9) {
        g.driftT += dt;
        g.stats.driftTime += dt;
        addScore(RULES.score.driftPerSec * dt);
        addNitro(RULES.nitro.gainDriftPerSec * dt);
      } else {
        if (g.driftT > 1.2) toast('DRIFT', 'score', g.driftT.toFixed(1) + ' s  +' + fmt(g.driftT * RULES.score.driftPerSec), null, 'drift');
        g.driftT = 0;
      }
      if (!player.onGround) addNitro(RULES.nitro.gainAirPerSec * dt);

      // wrong way: only flagged while travelling along the Loop against its direction, nose first or in reverse
      route.nearest(player.pos[0], player.pos[2], -1, NEAR);
      const hs = Math.hypot(player.vel[0], player.vel[2]);
      const along = hs > 0.1 ? (player.vel[0] * Math.sin(NEAR.yaw) + player.vel[2] * Math.cos(NEAR.yaw)) / hs : 1;
      const wrong = NEAR.dist < NEAR.w + 10 && hs > 6 && along < -0.5;
      g.wrongWayT = wrong ? g.wrongWayT + dt : 0;
      const ww = g.wrongWayT > 1.2;
      if (ww && !g.wrongWay) sfx('wrongWay');
      g.wrongWay = ww;

      if (g.clock <= RULES.lowTime) {
        const whole = Math.ceil(g.clock);
        if (whole !== g.lastTick) {
          g.lastTick = whole;
          if (whole > 0) sfx('timeLow');
        }
      }
      if (g.clock <= 0) {
        g.clock = 0;
        requestEnd(false, 'time');
      }

      // safety net: never leave the player lost under the map or in a non-finite state
      const py = player.pos[1];
      if (!(py === py) || py < world.heightAt(player.pos[0], player.pos[2]) - 6) g.recover(true);
      if (pendingEnd) {
        finish(pendingEnd.won, pendingEnd.outcome);
        pendingEnd = null;
      }
    } else if (g.state === 'won' || g.state === 'lost') {
      g.endT += dt;
    }

    // 6. effects
    for (let i = 0; i < vehicles.length; i++) vehicleFx(vehicles[i], vfx[i], dt);
    fx.step(dt, world);
  };

  /** Put the player back on the Loop, upright and stopped. Costs clock time unless `free`. */
  g.recover = function recover(free = false) {
    if (g.state !== 'racing') return false;
    if (!free && g.recoverCd > 0) return false;
    const x = player.pos[0], z = player.pos[2];
    route.nearest(x === x ? x : 0, z === z ? z : 0, -1, NEAR);
    resetVehicle(player, world, NEAR.x, NEAR.z, NEAR.yaw);
    g.recoverCd = 1.5;
    g.driftT = 0;
    if (!free) {
      // never adds time: with less than the fee on the clock it takes what is there, bar a moment to react
      const cost = Math.max(0, Math.min(RULES.cost.recover, g.clock - 0.3));
      g.clock -= cost;
      toast('BACK ON TRACK', 'warn', '-' + cost.toFixed(1) + ' s', null, 'recover');
    }
    sfx('recover');
    return true;
  };

  /** Spend clock time on a quick repair. */
  g.repair = function repair() {
    if (g.state !== 'racing' || player.wrecked) return false;
    if (player.hp >= player.maxHp - 1) return false;
    if (g.clock <= RULES.cost.repair + 2) {
      toast('NO TIME TO REPAIR', 'warn');
      return false;
    }
    repairVehicle(player, RULES.repairFraction);
    g.clock -= RULES.cost.repair;
    toast('PATCHED UP', 'warn', '-' + RULES.cost.repair + ' s', null, 'recover');
    sfx('repair');
    return true;
  };

  g.horn = function horn() { sfx('horn', 0.9); };

  // ---- read models for the page (objects reused between calls)
  const comboHud = { count: 0, t01: 0, name: '' };
  const ramDef = POWERUPS.find((p) => p.id === 'ram');
  const magnetDef = POWERUPS.find((p) => p.id === 'magnet');
  const ramHud = { id: 'ram', name: ramDef.name, t01: 0, color: ramDef.color };
  const magnetHud = { id: 'magnet', name: magnetDef.name, t01: 0, color: magnetDef.color };
  const hud = {
    time: 0, timeLow: false, score: 0, lap: 1, lapsDone: 0, laps: RULES.laps, gate: 0, gates: gates.length,
    dummiesLeft: 0, dummiesTotal: dummies.total, rivalsLeft: 0, rivalsTotal: rivals.length,
    speedKmh: 0, damage01: 0, nitro01: 0, boosting: false, combo: null, powerups: [], wrongWay: false,
    rivals: rivals.map((v) => ({ name: v.spec.name, unit: v.spec.unit, hp01: 1, wrecked: false, color: v.spec.colors.body })),
  };

  /** HUD numbers for ui.setHud(). */
  g.hud = function () {
    hud.time = Math.max(0, g.clock);
    hud.timeLow = g.state === 'racing' && g.clock <= RULES.lowTime;
    hud.score = Math.round(g.score);
    hud.lap = Math.min(RULES.laps, g.lap + 1);
    hud.lapsDone = Math.min(RULES.laps, g.lap);
    hud.gate = g.nextGate === 0 ? gates.length - 1 : g.nextGate - 1;
    hud.dummiesLeft = dummies.remaining;
    hud.rivalsLeft = rivalsLeft();
    hud.speedKmh = Math.round(Math.abs(player.speed) * 3.6);
    hud.damage01 = clamp01(1 - player.hp / player.maxHp);
    hud.nitro01 = clamp01(g.nitro / RULES.nitro.max);
    hud.boosting = !!player.boosting;
    if (g.combo.count >= 2 && g.combo.timer > 0) {
      comboHud.count = g.combo.count;
      comboHud.t01 = clamp01(g.combo.timer / RULES.comboWindow);
      comboHud.name = COMBO_NAMES[Math.min(g.combo.count - 2, COMBO_NAMES.length - 1)];
      hud.combo = comboHud;
    } else {
      hud.combo = null;
    }
    hud.powerups.length = 0;
    if (g.power.ram > 0) { ramHud.t01 = clamp01(g.power.ram / ramDef.duration); hud.powerups.push(ramHud); }
    if (g.power.magnet > 0) { magnetHud.t01 = clamp01(g.power.magnet / magnetDef.duration); hud.powerups.push(magnetHud); }
    hud.wrongWay = g.wrongWay;
    for (let i = 0; i < rivals.length; i++) {
      hud.rivals[i].hp01 = clamp01(rivals[i].hp / rivals[i].maxHp);
      hud.rivals[i].wrecked = !!rivals[i].wrecked;
    }
    return hud;
  };

  const mapPlayer = { x: 0, z: 0, yaw: 0 };
  const mapRivals = rivals.map((v) => ({ x: 0, z: 0, wrecked: false, color: v.spec.colors.body }));
  const dummyPool = dummies.items.map(() => ({ x: 0, z: 0 }));
  const pickupPool = pickups.items.map(() => ({ x: 0, z: 0 }));
  const mapState = { world, player: mapPlayer, rivals: mapRivals, dummies: [], pickups: [], nextGate: null };

  /** Positions for the minimap. */
  g.mapState = function () {
    mapPlayer.x = player.pos[0]; mapPlayer.z = player.pos[2]; mapPlayer.yaw = player.yaw;
    for (let i = 0; i < rivals.length; i++) {
      mapRivals[i].x = rivals[i].pos[0]; mapRivals[i].z = rivals[i].pos[2]; mapRivals[i].wrecked = !!rivals[i].wrecked;
    }
    let n = 0;
    for (let i = 0; i < dummies.items.length; i++) {
      const d = dummies.items[i];
      if (!d.alive) continue;
      const o = dummyPool[n++];
      o.x = d.x; o.z = d.z;
      mapState.dummies[n - 1] = o;
    }
    mapState.dummies.length = n;
    n = 0;
    for (let i = 0; i < pickups.items.length; i++) {
      const p = pickups.items[i];
      if (!p.active) continue;
      const o = pickupPool[n++];
      o.x = p.x; o.z = p.z;
      mapState.pickups[n - 1] = o;
    }
    mapState.pickups.length = n;
    mapState.nextGate = g.state === 'racing' || g.state === 'countdown' ? gates[g.nextGate] : null;
    return mapState;
  };

  /** Data for the results screen. */
  g.results = function () {
    const st = g.stats;
    const knocked = dummies.total - dummies.remaining;
    const wrecked = rivals.length - rivalsLeft();
    const stats = [
      { label: 'Time on shift', value: clockText(g.elapsed) },
      { label: 'Laps', value: Math.min(RULES.laps, g.lap) + ' / ' + RULES.laps },
      { label: 'Prototypes written off', value: wrecked + ' / ' + rivals.length + (st.rivalsByPlayer < wrecked ? ' (' + st.rivalsByPlayer + ' by you)' : '') },
      { label: 'Dummies bonked', value: knocked + ' / ' + dummies.total + (st.dummies < knocked ? ' (' + st.dummies + ' by you)' : '') },
      { label: 'Best combo', value: st.bestCombo >= 2 ? 'x' + st.bestCombo : '-' },
      { label: 'Props smashed', value: String(st.props) },
      { label: 'Top speed', value: Math.round(st.topSpeed * 3.6) + ' km/h' },
      { label: 'Air time', value: st.airTime.toFixed(1) + ' s' },
    ];
    if (g.won) {
      stats.push({ label: 'Clock bonus', value: '+' + fmt(g.bonusClock) });
      stats.push({ label: 'Shift cleared', value: '+' + fmt(g.bonusGoal) });
    }
    return {
      won: g.won,
      outcome: g.outcome,
      title: g.won ? TEXT.win[g.outcome] : TEXT.lose[g.outcome],
      score: Math.round(g.score),
      carName: spec.name,
      stats,
    };
  };

  g.dispose = function () { bus.clear(); };

  return g;
}
