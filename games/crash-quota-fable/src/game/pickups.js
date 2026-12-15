// Power-up crates: hovering, slowly turning boxes that the player drives through.
//
// A crate does not know what it holds: the kind is drawn when it is collected (weighted by
// POWERUPS[i].weight, never the same kind twice running), so every crate looks alike and
// the tension is in the opening. A collected crate comes back after PICKUP.respawn seconds.
// Rivals never collect.

import { PICKUP, POWERUPS } from './config.js';
import { TAU } from '../engine/math.js';
import { CRATE_SIZE } from '../art/prop-art.js';

/** Height of a crate's centre above the ground (m). `item.y` is this centre, without the bob. */
export const PICKUP_HOVER = 0.9;
const BOB = 0.125;            // bob amplitude (m): a quarter of a metre from trough to crest
const BOB_RATE = 2.1;         // rad/s
const SPIN_RATE = 0.9;        // rad/s
const POP_TIME = 0.45;        // seconds a returning crate takes to swell back to full size
const VERTICAL_REACH = 3;     // a car higher or lower than this (m) flies past the crate
const HALF = CRATE_SIZE / 2;

/**
 * One crate per world.spawns.pickups entry, all active.
 * K.items: [{ id, x, y, z, active, respawn (seconds until it returns, 0 while active), phase, age }]
 * K.collected: crates collected so far. K.lastKind: the last kind handed out (null at first).
 */
export function createPickups(world, rng) {
  const spawns = (world.spawns && world.spawns.pickups) || [];
  const items = [];
  for (let i = 0; i < spawns.length; i++) {
    const s = spawns[i];
    items.push({
      id: i,
      x: s.x, y: world.heightAt(s.x, s.z) + PICKUP_HOVER, z: s.z,
      active: true,
      respawn: 0,
      phase: rng.next() * TAU,  // so a row of crates does not bob and turn in step
      age: POP_TIME,            // seconds since it (re)appeared; drives the pop
    });
  }
  return { items, rng, lastKind: null, collected: 0 };
}

/** Draw a power-up id by weight, excluding the kind that was handed out last. */
function drawKind(K) {
  const last = K.lastKind;
  let total = 0;
  for (let i = 0; i < POWERUPS.length; i++) {
    if (POWERUPS[i].id !== last && POWERUPS[i].weight > 0) total += POWERUPS[i].weight;
  }
  let kind = null;
  if (total > 0) {
    let r = K.rng.next() * total;
    for (let i = 0; i < POWERUPS.length; i++) {
      const p = POWERUPS[i];
      if (p.id === last || !(p.weight > 0)) continue;
      kind = p.id;              // also the answer if rounding walks r past the end
      r -= p.weight;
      if (r < 0) break;
    }
  } else if (POWERUPS.length) {
    kind = POWERUPS[0].id;      // a table with a single entry has to repeat
  }
  K.lastKind = kind;
  return kind;
}

/**
 * Count down respawns and let the player collect.
 * @param {object} K    from createPickups
 * @param {object} ctx  { world, player, bus, time }; ctx.player is the only vehicle that can collect
 * @param {number} dt   seconds
 */
export function stepPickups(K, ctx, dt) {
  const items = K.items;
  const v = ctx.player;
  const collector = v && v.isPlayer !== false ? v : null;
  const reach = PICKUP.radius;
  // A crate that is nowhere near the car costs one subtraction and a comparison, and the rest
  // is only worked out for one that is close: this function runs once a step, too seldom for
  // the engine to optimise it early, and until it does every float operation leaves a number
  // on the heap.
  let hw = 0, hl = 0, px = 0, pz = 0, far = 0, nearer = 0;
  if (collector) {
    hw = collector.spec.halfWidth;
    hl = collector.spec.halfLength;
    px = collector.pos[0];
    pz = collector.pos[2];
    far = hw + hl + reach * 2 + 0.01;   // a crate farther off than this along x or z cannot touch the car
    nearer = -far;
  }
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it.active) {
      it.respawn -= dt;
      if (it.respawn > 0) continue;
      it.respawn = 0;
      it.active = true;
      it.age = 0;
      continue;                 // collectable from the next step on
    }
    it.age += dt;
    if (!collector) continue;
    const dx = it.x - px;
    if (dx > far || dx < nearer) continue;
    const dz = it.z - pz;
    if (dz > far || dz < nearer) continue;
    const dy = collector.pos[1] + collector.spec.height * 0.5 - it.y;
    if (dy > VERTICAL_REACH || dy < -VERTICAL_REACH) continue;
    // the crate in the car's frame (lx to its left, lz toward its nose) against the body grown by `reach`
    const cs = Math.cos(collector.yaw), sn = Math.sin(collector.yaw);
    const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
    if (Math.abs(lx) > hw + reach || Math.abs(lz) > hl + reach) continue;
    const ox = Math.abs(lx) - hw, oz = Math.abs(lz) - hl;
    if (ox > 0 && oz > 0 && ox * ox + oz * oz > reach * reach) continue; // beyond a corner of the car
    const kind = drawKind(K);
    if (kind === null) continue;
    it.active = false;
    it.respawn = PICKUP.respawn;
    K.collected++;
    if (ctx.bus) ctx.bus.emit('pickup', { pickup: it, kind, vehicle: collector });
  }
}

/**
 * Write a model matrix for every active crate: bobbing, turning about its own centre, and
 * swelling back in with a little overshoot when it has just respawned.
 * @param {object} K
 * @param {Float32Array} out   16 floats per crate, K.items.length crates at most
 * @param {number} time        seconds, any steadily running clock (it only drives the bob and the spin)
 * @returns {number} how many matrices were written (active crates, in item order)
 */
export function writePickupInstances(K, out, time = 0) {
  const items = K.items;
  const cap = out.length >> 4;
  let n = 0;
  for (let i = 0; i < items.length && n < cap; i++) {
    const it = items[i];
    if (!it.active) continue;
    let s = 1;
    if (it.age < POP_TIME) {
      // ease-out-back: 0 -> a little over 1 -> 1
      const t = it.age / POP_TIME - 1;
      s = 1 + 2.70158 * t * t * t + 1.70158 * t * t;
    }
    const yaw = time * SPIN_RATE + it.phase;
    const c = Math.cos(yaw) * s, sn = Math.sin(yaw) * s;
    const o = n * 16;
    // T(centre) * Ry(yaw) * S(s) * T(0, -HALF, 0): the mesh's origin is the middle of its base
    out[o] = c; out[o + 1] = 0; out[o + 2] = -sn; out[o + 3] = 0;
    out[o + 4] = 0; out[o + 5] = s; out[o + 6] = 0; out[o + 7] = 0;
    out[o + 8] = sn; out[o + 9] = 0; out[o + 10] = c; out[o + 11] = 0;
    out[o + 12] = it.x;
    out[o + 13] = it.y + Math.sin(time * BOB_RATE + it.phase) * BOB - HALF * s;
    out[o + 14] = it.z;
    out[o + 15] = 1;
    n++;
  }
  return n;
}
