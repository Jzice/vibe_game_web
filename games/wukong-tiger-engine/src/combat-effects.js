// Browser approximations using the fight's exported blood, dust, spark and stone textures.
// Original notify timing is retained; geometry and counts are tuned for the browser.
import * as THREE from "three";
import { ParticleBudget } from "./feedback.js";

const _direction = new THREE.Vector3(), _velocity = new THREE.Vector3(), _jitter = new THREE.Vector3();
const _outward = new THREE.Vector3(), _side = new THREE.Vector3();
const random = (a, b) => a + Math.random() * (b - a);
// M_Blood_Liquid_Inst base colour, between TexA 860000 and TexB EE6C5F (linear), as in the tiger's blood systems
const BLOOD = [0.42, 0.03, 0.03], BLOOD_MIST = [0.32, 0.03, 0.022];
// NG_Hu_Stone_Blood_gather_weapon sits LocationOffset Z -200 cm along the blade from FX_weapon_Trail_01; the blood
// climbs from there towards the grip: targets at 1, 1.3 and 1.6 times that socket offset [INFERENCE]
const GATHER_REACH = [1, 1.3, 1.6];

export class CombatEffects {
  constructor(game, vfx) {
    this.game = game; this.vfx = vfx; this.mobile = game.r.mobile;
    this.budget = new ParticleBudget(this.mobile ? 80 : 150, this.mobile ? 36 : 72);
    this.gathers = [];
  }

  clear() {
    for (const gather of this.gathers) this.retire(gather);
    this.gathers.length = 0; this.budget.reset();
  }

  /** ownFlash: the attacker's own hit FX (Vfx.hit: vfx.json attackHitFx) replaces the generic flare and sparks */
  hit(kind, point, feedback, ownFlash = false) {
    const L = this.vfx.layers, B = this.budget;
    const stone = feedback.surface === "stone", blocked = feedback.blocked;
    const important = feedback.heavy || feedback.finisher || feedback.crit;
    const strength = important ? 1.3 : 0.85;
    const origin = feedback.from || (kind === "staff" ? this.game.player.ch.position : this.game.boss.ch.position);
    _direction.subVectors(point, origin).setY(0);
    if (_direction.lengthSq() < 0.0001) _direction.set(0, 0, 1);
    _direction.normalize();
    if (!ownFlash) B.spawn(L.flare, point.x, point.y, point.z, 0, 0, 0,
      { size: [0.12, 0.7 * strength], life: 0.085, color: [1, 0.77, 0.43], alpha: 0.65 });
    const sparks = ownFlash ? 0 : stone ? (this.mobile ? 7 : 13) : important ? (this.mobile ? 4 : 7) : 2;
    for (let i = 0; i < sparks; i++) {
      _velocity.copy(_direction).multiplyScalar(blocked ? -1 : 1)
        .add(_jitter.set(random(-0.9, 0.9), random(-0.2, 0.9), random(-0.9, 0.9))).normalize()
        .multiplyScalar(random(2.5, 5.5) * strength);
      B.spawn(L.spark, point.x, point.y, point.z, _velocity.x, _velocity.y, _velocity.z,
        { size: [0.08, 0.018], life: random(0.12, 0.26), color: stone ? [1, 0.73, 0.37] : [0.85, 0.53, 0.22],
          alpha: 0.75, gravity: 9, drag: 1.6, stretch: stone ? 3 : 1.5 });
    }
    if (stone) {
      for (let i = 0, n = this.mobile ? 3 : 6; i < n; i++) {
        B.spawn(L.debris, point.x, point.y, point.z, random(-1.8, 1.8), random(0.4, 2.0), random(-1.8, 1.8),
          { size: [0.09, 0.045], life: random(0.3, 0.5), color: [0.49, 0.44, 0.35], gravity: 16,
            frame: Math.floor(Math.random() * 16), rotSpeed: random(-5, 5) });
      }
      B.spawn(L.dust8, point.x, point.y, point.z, 0, 0.1, 0,
        { size: [0.22, 0.85 * strength], life: 0.42, color: [0.43, 0.38, 0.31], alpha: 0.2, frames: 64 });
      return;
    }
    // A blunt hit sprays out of the struck body: along its outward normal (back towards the attacker and the camera)
    // and sideways along the swing. Spraying along the blow put the drops behind the body that was hit.
    const victim = kind === "staff" ? this.game.boss.ch : this.game.player.ch;
    _outward.subVectors(point, victim.position).setY(0);
    if (_outward.lengthSq() < 0.0001) _outward.copy(_direction).negate();
    _outward.normalize();
    _side.set(-_outward.z, 0, _outward.x);
    for (let i = 0, n = this.mobile ? (important ? 9 : 5) : (important ? 18 : 10); i < n; i++) {
      _velocity.copy(_outward).multiplyScalar(random(0.5, 1)).addScaledVector(_side, random(-0.9, 0.9))
        .add(_jitter.set(0, random(0.15, 0.9), 0)).normalize().multiplyScalar(random(2, 4.6) * strength);
      B.spawn(L.liquid, point.x, point.y, point.z, _velocity.x, _velocity.y, _velocity.z,
        { size: [random(0.04, 0.08) * strength, random(0.16, 0.32) * strength], life: random(0.32, 0.55), color: BLOOD,
          alpha: 1, frames: 64, gravity: 9.8, drag: 0.6 });
    }
    if (important) for (let i = 0, n = this.mobile ? 2 : 4; i < n; i++) {
      _velocity.copy(_outward).addScaledVector(_side, random(-0.6, 0.6)).add(_jitter.set(0, random(0.1, 0.6), 0))
        .normalize().multiplyScalar(random(6, 9));
      B.spawn(L.liquid, point.x, point.y, point.z, _velocity.x, _velocity.y, _velocity.z,
        { size: [0.05, 0.09], life: random(0.18, 0.28), color: BLOOD, alpha: 1, frames: 64, gravity: 9.8, stretch: 2 });
    }
    B.spawn(L.splash, point.x, point.y, point.z, _outward.x * 0.6, 0.2, _outward.z * 0.6,
      { size: [0.2, 0.75 * strength], life: 0.2, color: BLOOD_MIST, alpha: 0.45 });
    this.game.bloodStains?.splatter(point, _outward, strength);
    if (kind === "staff") this.game.tigerBlood?.hit(point, feedback.heavy || feedback.crit ? 1.4 : feedback.finisher ? 1.1 : 0.7);
  }

  /** NG_Hu_Stone_Blood_gather_weapon (attached to its socket at the notify offset): blood rises from the floor or pool
   * around that point onto the blade. Droplets start on the surface and converge on points towards the grip, which
   * follow the weapon until the montage moves on. */
  gather(ch, socket, origin, local = null) {
    if (!socket || !ch.root.visible || !ch.model.visible || !ch.bone?.(socket)) return false;
    if (this.gathers.some((g) => g.ch === ch && g.stamp === ch.cur?.stamp && g.socket === socket)) return true;
    if (this.gathers.length >= 2) this.retire(this.gathers.shift());
    // the floor or blood surface under the notify point, even when the blade (and so the point) is below the floor
    const top = Math.max(origin.y, ch.position?.y ?? origin.y) + 1.5;
    const ground = this.game.world?.groundAt(origin.x, origin.z, top, 6)?.point;
    const floor = new THREE.Vector3(origin.x, ground ? this.game.bloodPool?.surfaceAt(ground) ?? ground.y : origin.y, origin.z);
    const reach = GATHER_REACH.map((k) => ({ local: local ? local.clone().multiplyScalar(k) : new THREE.Vector3(), point: origin.clone(), active: true }));
    this.gathers.push({ ch, socket, stamp: ch.cur?.stamp, floor, reach, t: 0, credit: 0, active: true });
    this.game.bloodPool?.disturb(floor, 0.9);
    return true;
  }

  retire(g) {
    g.active = false;
    for (const r of g.reach) r.active = false;
  }

  update(dt) {
    this.budget.update(dt);
    let keep = 0;
    for (const g of this.gathers) {
      g.t += dt;
      if (g.t > 1.05 || this.game.state !== "fight" || g.ch.cur?.stamp !== g.stamp || !g.ch.model.visible || !g.ch.root.visible) {
        this.retire(g); continue;
      }
      for (const r of g.reach) g.ch.socketPoint(g.socket, r.local, r.point);
      if (g.t < 0.62) {
        g.credit = Math.min(3, g.credit + dt * (this.mobile ? 18 : 32));
        while (g.credit >= 1) {
          g.credit--;
          const a = Math.random() * Math.PI * 2, radius = random(0.5, 1.6);
          this.budget.spawn(this.vfx.layers.liquid,
            g.floor.x + Math.cos(a) * radius, g.floor.y + random(0, 0.25), g.floor.z + Math.sin(a) * radius, 0, 0, 0,
            { size: [0.24, 0.07], life: random(0.4, 0.62), color: BLOOD, alpha: 1, frames: 64,
              target: g.reach[(Math.random() * g.reach.length) | 0] });
        }
      }
      this.gathers[keep++] = g;
    }
    this.gathers.length = keep;
  }
}
