// The scene presenter: the only caller of the renderer. It turns the art factories'
// MeshData into GPU meshes once, then every frame reads the game state and submits
// draws: world, gates, vehicles (with crumple meshes), dummies, props, crates, effects.
// It also owns the camera (chase / far / bonnet, plus orbit shots for menus and endings)
// and adapts resolution and quality to the frame rate.

import { createRenderer } from './engine/renderer.js';
import { m4, v3, quat, clamp, damp, dampAngle, angleDiff, DEG } from './engine/math.js';
import { MeshBuilder, toRgb } from './engine/geom.js';
import { CAMERA, LIGHT, PALETTE, PROP_TYPES } from './game/config.js';
import { toWorld, pointInBox } from './game/kit.js';
import { buildWorldMeshes } from './art/world-art.js';
import { buildCarMeshes, deformCarMesh } from './art/car-art.js';
import { buildDummyParts } from './art/dummy-art.js';
import { buildPropMeshes } from './art/prop-art.js';
import { writeDummyInstances } from './game/dummies.js';
import { writePropInstances } from './game/props.js';
import { writePickupInstances } from './game/pickups.js';

const IDENT = m4.create();
const WHITE = [1, 1, 1];
const WRECK_TINT = [0.2, 0.19, 0.18];
const UP = [0, 1, 0];
const PROP_KEYS = Object.keys(PROP_TYPES);

/**
 * @param {HTMLCanvasElement} canvas
 * @returns view  { renderer, setWorld(world), setGame(game), render(game, alpha, dt, time, mode),
 *                  cycleCamera(), cameraName, noteFrameTime(ms), stats }
 * Throws Error('WebGL2 unavailable') when the browser cannot provide a WebGL2 context.
 */
export function createView(canvas) {
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const renderer = createRenderer(canvas, { antialias: true, maxPixelRatio: coarse ? 1.75 : 2, shadowMapSize: 2048 });
  const qualities = ['low', 'medium', 'high'];
  let qualityIndex = coarse ? 1 : 2;
  const maxQuality = qualityIndex;
  renderer.setQuality(qualities[qualityIndex]);

  // ---- meshes that never change
  const mesh = {};
  {
    const props = buildPropMeshes();
    for (const k of Object.keys(props)) mesh[k] = renderer.createMesh(props[k]);
    const parts = buildDummyParts();
    for (const k of Object.keys(parts)) mesh['dummy_' + k] = renderer.createMesh(parts[k]);
    mesh.cube = renderer.createMesh(new MeshBuilder().box(0, 0, 0, 1, 1, 1, '#ffffff').build());
    mesh.beam = renderer.createMesh(new MeshBuilder().cylinder(0, 34, 0, 0.42, 68, 10, '#ffffff', { capTop: false, capBottom: false }).build());
    const mk = new MeshBuilder();
    mk.cone(0, 0.3, 0, 0.42, 0.6, 4, '#ffffff', { capBottom: false });
    mk.push().scale(1, -1, 1).cone(0, 0.3, 0, 0.42, 0.6, 4, '#ffffff', { capBottom: false }).pop();
    mesh.marker = renderer.createMesh(mk.build());
    const ar = new MeshBuilder();
    ar.tri([-0.85, 0, 0.1], [0, 0, 1.5], [0.85, 0, 0.1], '#ffffff');
    ar.quad([-0.32, 0, -1.0], [-0.32, 0, 0.1], [0.32, 0, 0.1], [0.32, 0, -1.0], '#ffffff');
    mesh.arrow = renderer.createMesh(ar.build());
  }

  // ---- world
  let world = null;
  let ground = null, groundTex = null, gateMesh = null;
  const decals = [], chunks = [];

  function setWorld(w) {
    world = w;
    const wm = buildWorldMeshes(w);
    ground = renderer.createMesh(wm.ground);
    groundTex = wm.groundDetail ? renderer.createTexture(wm.groundDetail, { repeat: true, mipmaps: true, smooth: true }) : null;
    OPT_GROUND.texture = groundTex;
    decals.length = 0;
    chunks.length = 0;
    for (const d of wm.decals) decals.push(renderer.createMesh(d));
    for (const c of wm.chunks) chunks.push(renderer.createMesh(c));
    gateMesh = renderer.createMesh(wm.gate);
  }

  // ---- cars (meshes are cached per spec; a dented car gets its own dynamic mesh)
  const carKits = new Map();
  function carKit(spec, prototype) {
    const key = spec.id + (prototype ? ':p' : '');
    let kit = carKits.get(key);
    if (!kit) {
      const data = buildCarMeshes(spec, { prototype });
      kit = { data, body: renderer.createMesh(data.body), wheel: renderer.createMesh(data.wheel) };
      carKits.set(key, kit);
    }
    return kit;
  }

  let game = null;
  let cars = [];
  let dbuf = null, pbuf = null, kbuf = null, halo = null;
  let skidMesh = null, skidVersion = -1, frameNo = 0;

  function setGame(g) {
    for (const cv of cars) if (cv.dyn) renderer.destroyMesh(cv.dyn);
    if (skidMesh) { renderer.destroyMesh(skidMesh); skidMesh = null; }
    game = g;
    cars = g.vehicles.map((v) => ({ v, kit: carKit(v.spec, !v.isPlayer), dyn: null, dynData: null, version: 0, deformedAt: -1, tint: toRgb(v.spec.colors.body) }));
    // Build each car's crumple mesh now, while a loading hitch goes unnoticed, instead of on
    // its first dent in the middle of a crash.
    for (const cv of cars) {
      cv.dynData = deformCarMesh(cv.kit.data.body, cv.v.dents, null);
      cv.dyn = renderer.createMesh(cv.dynData, { dynamic: true });
      cv.version = cv.v.dentVersion;
    }
    const n = g.dummies.total;
    dbuf = {
      torso: new Float32Array(16 * n), head: new Float32Array(16 * n), arm: new Float32Array(32 * n), leg: new Float32Array(32 * n),
      torsoColor: new Float32Array(4 * n), headColor: new Float32Array(4 * n), armColor: new Float32Array(8 * n), legColor: new Float32Array(8 * n),
    };
    pbuf = {};
    for (const k of PROP_KEYS) pbuf[k] = new Float32Array(16 * Math.max(1, (g.props.capacity && g.props.capacity[k]) || 0));
    kbuf = new Float32Array(16 * Math.max(1, g.pickups.items.length));
    halo = new Float32Array(8 * Math.max(1, g.pickups.items.length));
    skidMesh = renderer.createMesh(g.fx.skid.mesh, { dynamic: true });
    skidVersion = g.fx.skid.version;
    cam.init = false;
  }

  // ---- reusable draw options (mutated in place; the renderer copies what it needs)
  const OPT_GROUND = { texture: null, castShadow: false };
  const OPT_DECAL = { depthBias: true, castShadow: false };
  const OPT_SKID = { depthBias: true, alpha: 0.6, castShadow: false };
  const OPT_GATE = { tint: [1, 1, 1], emissive: 0.2 };
  const OPT_BEAM = { tint: [1, 1, 1], emissive: 1, alpha: 0.28, castShadow: false, doubleSided: true };
  const OPT_CAR = { tint: WHITE, specular: 0.3 };
  const OPT_WHEEL = { tint: WHITE };
  const OPT_MARKER = { tint: [1, 1, 1], emissive: 0.85, castShadow: false };
  const OPT_ARROW = { tint: [1, 1, 1], emissive: 1, alpha: 0.9, castShadow: false, doubleSided: true };
  const OPT_INST = { colors: null };
  const OPT_CRATE = { emissive: 0.3, tint: [1, 1, 1] };
  const OPT_CHUNKS = { colors: null, castShadow: false };
  const OPT_ALPHA = { additive: false };
  const OPT_ADD = { additive: true };

  const GATE_NEXT = toRgb(PALETTE.gateNext);
  const GATE_IDLE = toRgb(PALETTE.gate);

  const frame = {
    view: m4.create(), proj: m4.create(), cameraPos: [0, 0, 0],
    sunDir: LIGHT.sunDir, sunColor: LIGHT.sunColor,
    ambientSky: LIGHT.ambientSky, ambientGround: LIGHT.ambientGround,
    fogColor: toRgb(PALETTE.fog), fogDensity: LIGHT.fogDensity,
    skyTop: toRgb(PALETTE.skyTop), skyHorizon: toRgb(PALETTE.skyHorizon), sunDisk: true,
    shadowCenter: [0, 0, 0], shadowRadius: LIGHT.shadowRadius, time: 0,
  };

  // ---- camera
  const cam = { pos: [0, 6, -12], look: [0, 1, 0], yaw: 0, fov: CAMERA.fov, mode: 0, init: false, reverseT: 0, orbit: 0, pull: 1 };
  const P = [0, 0, 0], Q = [0, 0, 0, 1];
  const want = [0, 0, 0], wantLook = [0, 0, 0], upVec = [0, 1, 0], dir = [0, 0, 0], right = [0, 0, 0];
  const hits = [];
  /** Photo mode: when set to { eye: [x,y,z], look: [x,y,z], fov }, the camera is pinned there (cover shots). */
  let photo = null;

  function updateCamera(alpha, dt, mode, aspect) {
    const v = game.player;
    v3.lerp(P, v.prevPos, v.pos, alpha);
    const portrait = clamp((1.25 - aspect) / 0.75, 0, 1);
    const ended = game.state === 'won' || game.state === 'lost';
    let fovDeg, snap = !cam.init;

    if (mode !== 'race' || ended) {
      const garage = mode === 'garage';
      const radius = (garage ? 7.6 : mode === 'title' ? 12.5 : 9.5) * (1 + portrait * 0.5);
      const height = garage ? 2.3 : mode === 'title' ? 4.4 : 3.6;
      cam.orbit += dt * (garage ? 0.34 : 0.13);
      // menus start on a front three-quarter view of the car; the ending orbit starts from behind it
      const a = v.yaw + (mode === 'race' ? Math.PI * 0.82 : garage ? 0.55 : 0.9) + cam.orbit;
      want[0] = P[0] + Math.sin(a) * radius; want[1] = P[1] + height; want[2] = P[2] + Math.cos(a) * radius;
      wantLook[0] = P[0]; wantLook[1] = P[1] + (garage ? 0.75 : 1.0); wantLook[2] = P[2];
      fovDeg = garage ? 42 : 54;
      const gy = world.heightAt(want[0], want[2]) + 0.8;
      if (want[1] < gy) want[1] = gy;
      const k = snap ? 1 : 1 - Math.exp(-3.2 * dt);
      for (let i = 0; i < 3; i++) {
        cam.pos[i] += (want[i] - cam.pos[i]) * k;
        cam.look[i] += (wantLook[i] - cam.look[i]) * k;
      }
      cam.yaw = Math.atan2(cam.look[0] - cam.pos[0], cam.look[2] - cam.pos[2]);
    } else {
      const m = CAMERA.modes[cam.mode];
      const bonnet = m.back <= 0;
      const spd01 = clamp(Math.abs(v.speed) / v.spec.topSpeed, 0, 1.3);
      // Sit behind the direction of travel rather than the nose, so drifts read well.
      let targetYaw = v.yaw;
      const hs = Math.hypot(v.vel[0], v.vel[2]);
      if (!bonnet) {
        if (hs > 6 && v.speed > 0) targetYaw = v.yaw + clamp(angleDiff(v.yaw, Math.atan2(v.vel[0], v.vel[2])), -0.6, 0.6) * 0.55;
        cam.reverseT = v.speed < -3 ? cam.reverseT + dt : 0;
        if (cam.reverseT > 0.5) targetYaw = v.yaw + Math.PI;
      }
      cam.yaw = snap ? targetYaw : dampAngle(cam.yaw, targetYaw, bonnet ? 40 : 5.5, dt);
      const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw);
      // On tall screens the camera pulls back and up, but never as high as the beam of a gate
      // (about 6 m), or every gate would wipe across the view. The bonnet view moves forward
      // instead, so the bonnet does not fill the lower half of a portrait screen.
      const back = bonnet ? m.back - portrait * 0.75 : m.back * (1 + portrait * 0.4) + spd01 * 1.1;
      const up = bonnet ? v.spec.height * 0.93 + portrait * 0.22 : Math.min(m.up * (1 + portrait * 0.35), 5.6);
      const ox = P[0], oy = P[1] + 1.3, oz = P[2];
      want[0] = P[0] - fx * back; want[1] = P[1] + up; want[2] = P[2] - fz * back;

      // Keep the lens out of buildings: march from the car toward the wanted spot.
      let t = 1;
      if (!bonnet) {
        world.queryColliders(ox, oz, back + 4, hits);
        for (let s = 1; s <= 8 && t === 1; s++) {
          const k = s / 8;
          const x = ox + (want[0] - ox) * k, y = oy + (want[1] - oy) * k, z = oz + (want[2] - oz) * k;
          for (let i = 0; i < hits.length; i++) {
            const c = hits[i];
            if (y < c.y1 + 0.4 && y > c.y0 - 0.4 && pointInBox(c.x, c.z, c.yaw, c.hx, c.hz, x, z, 0.5)) {
              t = Math.max(0.12, (s - 1) / 8);
              break;
            }
          }
        }
      }
      cam.pull = snap ? t : t < cam.pull ? t : damp(cam.pull, t, 5, dt);
      if (cam.pull < 0.999) {
        const k = cam.pull;
        want[0] = ox + (want[0] - ox) * k;
        want[2] = oz + (want[2] - oz) * k;
        want[1] += (1 - k) * 1.6;
      }
      const gy = world.heightAt(want[0], want[2]) + 0.7;
      if (want[1] < gy) want[1] = gy;

      cam.pos[0] = want[0];
      cam.pos[2] = want[2];
      cam.pos[1] = snap ? want[1] : damp(cam.pos[1], want[1], 9, dt);
      cam.look[0] = P[0] + fx * m.lookAhead;
      cam.look[1] = P[1] + m.lookUp + (bonnet ? v.spec.height * 0.6 : 0);
      cam.look[2] = P[2] + fz * m.lookAhead;
      fovDeg = CAMERA.fov + CAMERA.fovBoost * clamp(spd01 - 0.35, 0, 1) + (v.boosting ? 6 : 0);
    }
    if (photo) {
      v3.copy(cam.pos, photo.eye);
      v3.copy(cam.look, photo.look);
      fovDeg = photo.fov || fovDeg;
      snap = true;
    }
    cam.init = true;
    cam.fov = snap ? fovDeg : damp(cam.fov, fovDeg, 4, dt);

    // Vertical field of view: keep the horizontal view wide enough on tall, narrow screens.
    let fovY = cam.fov * DEG;
    if (aspect < 1.35) {
      const fovH = 2 * Math.atan(Math.tan(fovY / 2) * 1.35);
      fovY = Math.min(2 * Math.atan(Math.tan(fovH / 2) / aspect), 98 * DEG);
    }

    // Camera shake: offset along the camera's right / up axes and roll the horizon.
    v3.sub(dir, cam.look, cam.pos);
    v3.normalize(dir, dir);
    v3.cross(right, dir, UP);
    v3.normalize(right, right);
    const fxs = game.fx;
    const sx = fxs.shakeX || 0, sy = fxs.shakeY || 0, roll = fxs.shakeRoll || 0;
    const eye = frame.cameraPos;
    eye[0] = cam.pos[0] + right[0] * sx; eye[1] = cam.pos[1] + sy; eye[2] = cam.pos[2] + right[2] * sx;
    want[0] = cam.look[0] + right[0] * sx; want[1] = cam.look[1] + sy; want[2] = cam.look[2] + right[2] * sx;
    const sr = Math.sin(roll), cr = Math.cos(roll);
    upVec[0] = right[0] * sr; upVec[1] = cr; upVec[2] = right[2] * sr;
    m4.lookAt(frame.view, eye, want, upVec);
    m4.perspective(frame.proj, fovY, aspect, CAMERA.near, CAMERA.far);

    // Shadow map follows the player, biased toward where the camera is looking.
    const dl = Math.hypot(dir[0], dir[2]) || 1;
    frame.shadowCenter[0] = P[0] + (dir[0] / dl) * 16;
    frame.shadowCenter[1] = P[1];
    frame.shadowCenter[2] = P[2] + (dir[2] / dl) * 16;
  }

  // ---- drawing
  const M = m4.create(), T = m4.create(), p3 = [0, 0, 0], W2 = [0, 0];
  const wheelMats = new Float32Array(64);

  function drawWorld() {
    renderer.draw(ground, IDENT, OPT_GROUND);
    for (let i = 0; i < decals.length; i++) renderer.draw(decals[i], IDENT, OPT_DECAL);
    for (let i = 0; i < chunks.length; i++) renderer.draw(chunks[i], IDENT, null);
  }

  function drawGates(time) {
    const gates = world.checkpoints;
    const racing = game.state === 'racing' || game.state === 'countdown';
    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    for (let i = 0; i < gates.length; i++) {
      const gt = gates[i];
      const y = world.heightAt(gt.x, gt.z);
      const next = racing && i === game.nextGate;
      const c = next ? GATE_NEXT : GATE_IDLE;
      const k = next ? 0.8 + 0.2 * pulse : racing ? 0.55 : 0.9;
      OPT_GATE.tint[0] = c[0] * k; OPT_GATE.tint[1] = c[1] * k; OPT_GATE.tint[2] = c[2] * k;
      OPT_GATE.emissive = next ? 0.45 + 0.25 * pulse : 0.12;
      m4.compose(M, gt.x, y, gt.z, gt.yaw);
      renderer.draw(gateMesh, M, OPT_GATE);
      if (next) {
        OPT_BEAM.tint[0] = c[0]; OPT_BEAM.tint[1] = c[1]; OPT_BEAM.tint[2] = c[2];
        OPT_BEAM.alpha = 0.2 + 0.12 * pulse;
        for (let s = -1; s <= 1; s += 2) {
          toWorld(gt.x, gt.z, gt.yaw, s * gt.halfWidth, 0, W2);
          m4.translation(M, W2[0], y, W2[1]);
          renderer.draw(mesh.beam, M, OPT_BEAM);
        }
      }
    }
  }

  function drawVehicles(alpha, time) {
    for (let ci = 0; ci < cars.length; ci++) {
      const cv = cars[ci], v = cv.v;
      v3.lerp(p3, v.prevPos, v.pos, alpha);
      quat.slerp(Q, v.prevQuat, v.quat, alpha);
      m4.fromQuatPos(M, Q, p3[0], p3[1], p3[2]);

      let body = cv.kit.body;
      if (v.dentVersion > 0) {
        // Re-crumple at most ~12 times a second per car: deforming is the one heavy CPU job here.
        if (cv.version !== v.dentVersion && time - cv.deformedAt > 0.08) {
          cv.dynData = deformCarMesh(cv.kit.data.body, v.dents, cv.dynData);
          if (cv.dyn) renderer.updateMesh(cv.dyn, cv.dynData);
          else cv.dyn = renderer.createMesh(cv.dynData, { dynamic: true });
          cv.version = v.dentVersion;
          cv.deformedAt = time;
        }
        if (cv.dyn) body = cv.dyn;
      }
      OPT_CAR.tint = v.wrecked ? WRECK_TINT : WHITE;
      OPT_CAR.specular = v.wrecked ? 0 : 0.3;
      renderer.draw(body, M, OPT_CAR);

      for (let i = 0; i < 4; i++) {
        const w = v.wheels[i];
        m4.compose(T, w.x, w.y, w.z, w.steer, w.spin, 0);
        m4.multiply(T, M, T);
        wheelMats.set(T, i * 16);
      }
      OPT_WHEEL.tint = v.wrecked ? WRECK_TINT : WHITE;
      renderer.drawInstanced(cv.kit.wheel, wheelMats, 4, OPT_WHEEL);

      // A bobbing marker over every live rival so the player can find them.
      if (!photo && !v.isPlayer && !v.wrecked && game.state !== 'attract') {
        const c = cv.tint;
        OPT_MARKER.tint[0] = c[0]; OPT_MARKER.tint[1] = c[1]; OPT_MARKER.tint[2] = c[2];
        const my = p3[1] + v.spec.height + 1.25 + Math.sin(time * 3 + ci) * 0.14;
        const eye = frame.cameraPos;
        const dist = Math.hypot(p3[0] - eye[0], my - eye[1], p3[2] - eye[2]);
        // Up close the car itself is obvious and the marker would only fill the lens; far away
        // it grows so that it can still be picked out.
        if (dist > 10) {
          const sc = clamp(dist / 30, 0.8, 2.6);
          m4.compose(T, p3[0], my + (sc - 0.8) * 0.6, p3[2], time * 1.6 + ci, 0, 0, sc, sc, sc);
          renderer.draw(mesh.marker, T, OPT_MARKER);
        }
      }
    }

    // A pointer to the next gate when it is some way off: an arrow lying on the ground beside
    // the car, on the side the gate is on and aimed at it. Ahead of the nose when the gate is
    // ahead, between the car and the camera when it is behind, so the two can never be confused.
    // (Left out of pinned photo shots, where it is only clutter.)
    if (!photo && (game.state === 'racing' || game.state === 'countdown')) {
      const gt = world.checkpoints[game.nextGate];
      const dx = gt.x - P[0], dz = gt.z - P[2];
      const d = Math.hypot(dx, dz);
      if (d > 22) {
        const ax = P[0] + (dx / d) * 3.7, az = P[2] + (dz / d) * 3.7;
        const pulse = 0.95 + 0.08 * Math.sin(time * 6);
        OPT_ARROW.tint[0] = GATE_NEXT[0]; OPT_ARROW.tint[1] = GATE_NEXT[1]; OPT_ARROW.tint[2] = GATE_NEXT[2];
        m4.compose(T, ax, Math.max(world.heightAt(ax, az), P[1]) + 0.2, az, Math.atan2(dx, dz), 0, 0, pulse, pulse, pulse);
        renderer.draw(mesh.arrow, T, OPT_ARROW);
      }
    }
  }

  /**
   * Drop instances the camera cannot see: far off, or outside a wide cone around the view
   * direction (wide enough that things just off screen still cast their shadows into it).
   */
  function visible(x, y, z, far) {
    const eye = frame.cameraPos;
    const dx = x - eye[0], dy = y - eye[1], dz = z - eye[2];
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < 400) return true;
    if (d2 > far * far) return false;
    return dx * dir[0] + dy * dir[1] + dz * dir[2] > 0.18 * Math.sqrt(d2);
  }
  function cullMatrices(buf, count, far) {
    let j = 0;
    for (let i = 0; i < count; i++) {
      const o = i * 16;
      if (!visible(buf[o + 12], buf[o + 13], buf[o + 14], far)) continue;
      if (j !== i) buf.copyWithin(j * 16, o, o + 16);
      j++;
    }
    return j;
  }
  function cullDummies(count) {
    let j = 0;
    for (let i = 0; i < count; i++) {
      const o = i * 16;
      if (!visible(dbuf.torso[o + 12], dbuf.torso[o + 13], dbuf.torso[o + 14], 240)) continue;
      if (j !== i) {
        dbuf.torso.copyWithin(j * 16, o, o + 16);
        dbuf.head.copyWithin(j * 16, o, o + 16);
        dbuf.arm.copyWithin(j * 32, i * 32, i * 32 + 32);
        dbuf.leg.copyWithin(j * 32, i * 32, i * 32 + 32);
        dbuf.torsoColor.copyWithin(j * 4, i * 4, i * 4 + 4);
        dbuf.headColor.copyWithin(j * 4, i * 4, i * 4 + 4);
        dbuf.armColor.copyWithin(j * 8, i * 8, i * 8 + 8);
        dbuf.legColor.copyWithin(j * 8, i * 8, i * 8 + 8);
      }
      j++;
    }
    return j;
  }

  function drawInhabitants(time, alpha) {
    const n = cullDummies(writeDummyInstances(game.dummies, dbuf));
    if (n > 0) {
      OPT_INST.colors = dbuf.torsoColor; renderer.drawInstanced(mesh.dummy_torso, dbuf.torso, n, OPT_INST);
      OPT_INST.colors = dbuf.headColor; renderer.drawInstanced(mesh.dummy_head, dbuf.head, n, OPT_INST);
      OPT_INST.colors = dbuf.armColor; renderer.drawInstanced(mesh.dummy_arm, dbuf.arm, n * 2, OPT_INST);
      OPT_INST.colors = dbuf.legColor; renderer.drawInstanced(mesh.dummy_leg, dbuf.leg, n * 2, OPT_INST);
    }
    const counts = writePropInstances(game.props, pbuf, alpha);
    for (let i = 0; i < PROP_KEYS.length; i++) {
      const k = PROP_KEYS[i];
      const seen = counts[k] > 0 ? cullMatrices(pbuf[k], counts[k], 200) : 0;
      if (seen > 0) renderer.drawInstanced(mesh[k], pbuf[k], seen, null);
    }
    const kn = writePickupInstances(game.pickups, kbuf, time);
    if (kn > 0) {
      const glow = 0.25 + 0.15 * Math.sin(time * 5);
      OPT_CRATE.emissive = glow;
      renderer.drawInstanced(mesh.crate, kbuf, kn, OPT_CRATE);
      for (let i = 0; i < kn; i++) {
        const o = i * 8, m = i * 16;
        const hue = time * 0.6 + i * 0.9;
        halo[o] = kbuf[m + 12]; halo[o + 1] = kbuf[m + 13] + 0.6; halo[o + 2] = kbuf[m + 14];
        halo[o + 3] = 4.2 + Math.sin(time * 5 + i) * 0.5;
        halo[o + 4] = 0.6 + 0.4 * Math.sin(hue);
        halo[o + 5] = 0.6 + 0.4 * Math.sin(hue + 2.1);
        halo[o + 6] = 0.6 + 0.4 * Math.sin(hue + 4.2);
        halo[o + 7] = 0.38;
      }
      renderer.drawParticles(halo, kn, OPT_ADD);
    }
  }

  function drawFx() {
    const fx = game.fx;
    // the whole strip buffer is re-sent when it changes, so do that at most every third frame
    if (fx.skid.version !== skidVersion && frameNo % 3 === 0) {
      renderer.updateMesh(skidMesh, fx.skid.mesh);
      skidVersion = fx.skid.version;
    }
    renderer.draw(skidMesh, IDENT, OPT_SKID);
    if (fx.chunks.count > 0) {
      OPT_CHUNKS.colors = fx.chunks.colors;
      renderer.drawInstanced(mesh.cube, fx.chunks.matrices, fx.chunks.count, OPT_CHUNKS);
    }
    if (fx.alphaCount > 0) renderer.drawParticles(fx.alphaData, fx.alphaCount, OPT_ALPHA);
    if (fx.additiveCount > 0) renderer.drawParticles(fx.additiveData, fx.additiveCount, OPT_ADD);
  }

  /**
   * Draw one frame.
   * @param {object} g      the current game (from createGame)
   * @param {number} alpha  0..1 interpolation between the last two simulation steps
   * @param {number} dt     real seconds since the previous frame (camera smoothing)
   * @param {number} time   seconds, monotonically increasing (animation)
   * @param {'title'|'garage'|'race'} mode
   */
  function render(g, alpha, dt, time, mode) {
    if (!world || !g) return;
    if (g !== game) setGame(g);
    renderer.resize();
    const aspect = renderer.width / Math.max(1, renderer.height);
    updateCamera(alpha, Math.min(dt, 0.1), mode, aspect);
    frame.time = time;
    frameNo++;
    renderer.begin(frame);
    drawWorld();
    drawGates(time);
    drawVehicles(alpha, time);
    drawInhabitants(time, alpha);
    drawFx();
    renderer.end();
  }

  // ---- frame-rate governor: trade resolution first, then shadow quality - and give them back.
  // "Slow" is judged against the display's own refresh interval (the fastest frames seen), so a
  // screen capped at 30 Hz is not mistaken for a struggling one. A brief hitch changes nothing;
  // after a sustained slow spell one notch goes, after a sustained easy spell one comes back,
  // and if a restored notch has to be taken away again the next attempt waits longer.
  let ema = 16.7, refresh = 16.7, slowFor = 0, easyFor = 0, clockMs = 0, raisedAt = -1e9, raiseAfter = 6000;
  function noteFrameTime(ms) {
    if (!(ms > 0) || ms > 250) return; // a tab switch or a stalled page is not a frame
    clockMs += ms;
    ema += (ms - ema) * 0.08;
    refresh = ms < refresh ? refresh + (ms - refresh) * 0.25 : Math.min(34, refresh + (ms - refresh) * 0.002);
    slowFor = ema > refresh * 1.45 + 1.5 ? slowFor + ms : 0;
    easyFor = ema < refresh * 1.15 + 0.8 ? easyFor + ms : 0;
    const scale = renderer.renderScale === undefined ? 1 : renderer.renderScale;
    if (slowFor > 2500) {
      if (scale > 0.62) renderer.setRenderScale(Math.max(0.6, scale - 0.1));
      else if (qualityIndex > 0) renderer.setQuality(qualities[--qualityIndex]);
      if (clockMs - raisedAt < 12000) raiseAfter = Math.min(raiseAfter * 2, 60000);
      slowFor = 0; easyFor = 0;
    } else if (easyFor > raiseAfter && (qualityIndex < maxQuality || scale < 1)) {
      if (qualityIndex < maxQuality) renderer.setQuality(qualities[++qualityIndex]);
      else renderer.setRenderScale(Math.min(1, scale + 0.1));
      raisedAt = clockMs;
      easyFor = 0;
    }
  }

  return {
    renderer,
    setWorld,
    setGame,
    render,
    noteFrameTime,
    cycleCamera() {
      cam.mode = (cam.mode + 1) % CAMERA.modes.length;
      return CAMERA.modes[cam.mode].id;
    },
    get cameraName() { return CAMERA.modes[cam.mode].id; },
    /** Pin the camera for a still ({ eye, look, fov }) or pass null to release it. */
    setPhoto(shot) { photo = shot || null; },
    get stats() { return renderer.stats; },
  };
}
