// Presentation-only helpers. All textures and particle storage come from the existing VFX system.
import * as THREE from "three";

export const STAFF_TIP = "FX_Weapon_Trail_01";

export function isHeavyAction(action) {
  return !!action && (action.kind === "heavy" || action.kind === "airHeavyEnd" || action.kind === "fabao:cast" || action.kind === "followUp" ||
    (action.kind === "stance:attack" && (action.level != null || action.feedbackHeavy)));
}

/** Limit additional cosmetic births and leave room in each shared pool for combat effects. */
export class ParticleBudget {
  constructor(rate, burst) { this.rate = rate; this.burst = burst; this.reset(); }
  reset() { this.tokens = this.burst; }
  update(dt) { this.tokens = Math.min(this.burst, this.tokens + Math.max(0, dt) * this.rate); }
  spawn(layer, ...args) {
    if (!layer || this.tokens < 1 || layer.n >= Math.floor(layer.max * 0.8)) return false;
    this.tokens--;
    layer.spawn(...args);
    return true;
  }
}

/** Two small attached glows plus bounded inward sparks, shared by all three staff stances. */
export class WeaponFeedback {
  constructor(game, vfx) {
    this.game = game; this.vfx = vfx;
    this.mobile = game.r.mobile;
    this.budget = new ParticleBudget(this.mobile ? 18 : 32, this.mobile ? 5 : 9);
    this.tip = new THREE.Vector3();
    this.shaft = new THREE.Vector3();
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: vfx.tex.Glow_028, color: 0xffb957, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0,
    }));
    this.glow.name = "staff-charge-glow";
    this.shaftGlow = new THREE.Sprite(this.glow.material);
    this.shaftGlow.name = "staff-shaft-glow";
    // A small additive cue must remain readable against the character and staff silhouette.
    this.glow.material.depthTest = false;
    this.glow.material.depthWrite = false;
    this.glow.renderOrder = this.shaftGlow.renderOrder = 15;
    game.r.scene.add(this.glow, this.shaftGlow);
    this.reset();
  }

  reset() {
    this.ch = null; this.charging = false; this.afterglow = 0;
    this.intensity = 0; this.level = 0; this.spawnCredit = 0; this.phase = 0;
    this.glow.visible = this.shaftGlow.visible = false; this.budget.reset();
  }

  update(dt) {
    this.budget.update(dt);
    const p = this.game.player, ch = p.ch, action = p.action;
    if (p.form !== "wukong" || !p.alive || this.game.state !== "fight" || !ch.root.visible || !ch.model.visible) {
      this.reset(); return;
    }
    if (this.ch !== ch) { this.reset(); this.ch = ch; }
    const charging = p.state === "action" && ["heavyStart", "heavyLoop", "stance:charge"].includes(action?.kind);
    if (this.charging && !charging) {
      this.afterglow = isHeavyAction(action) ? 0.22 : 0;
      this.spawnCredit = 0;
    }
    this.charging = charging;
    if (!charging && (!isHeavyAction(action) || p.state !== "action")) this.afterglow = 0;
    if (!charging && this.afterglow <= 0) {
      this.glow.visible = this.shaftGlow.visible = false; this.intensity = 0; return;
    }
    if (!ch.bonePos(STAFF_TIP, this.tip)) { this.glow.visible = this.shaftGlow.visible = false; return; }
    const shaftVisible = !!ch.bonePos("FX_Weapon_Trail_13", this.shaft);
    this.phase += dt;
    if (charging) {
      this.level = Math.min(4, p.focusPips);
      const chargeCeiling = p.focus >= p.chargeCap;
      const strength = Math.min(1, (this.level + (chargeCeiling ? 0 : p.focusFrac)) / 4);
      const target = 0.22 + strength * 0.78;
      this.intensity += (target - this.intensity) * (1 - Math.exp(-12 * dt));
      this.glow.material.color.setRGB(1, 0.74 - strength * 0.28, 0.22 - strength * 0.14);
      this.spawnCredit = Math.min(3, this.spawnCredit + dt * (this.mobile ? 7 + 8 * strength : 12 + 16 * strength));
      while (this.spawnCredit >= 1) {
        this.spawnCredit--;
        const angle = Math.random() * Math.PI * 2, radius = 0.25 + Math.random() * 0.35;
        const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius, y = (Math.random() - 0.5) * radius;
        const life = 0.16 + Math.random() * 0.09;
        const anchor = shaftVisible && Math.random() < 0.5 ? this.shaft : this.tip;
        this.budget.spawn(this.vfx.layers.dot, anchor.x + x, anchor.y + y, anchor.z + z,
          -x / life, -y / life, -z / life, { size: [0.025 + strength * 0.035, 0.012], life,
            color: [1, 0.62 - strength * 0.16, 0.12], alpha: 0.4 + strength * 0.25 });
      }
    } else this.afterglow = Math.max(0, this.afterglow - dt);
    const fade = charging ? 1 : this.afterglow / 0.22;
    const pulse = 0.97 + 0.03 * Math.sin(this.phase * 5);
    this.glow.visible = fade > 0;
    this.glow.position.copy(this.tip);
    this.glow.scale.setScalar((0.22 + this.intensity * 0.46) * pulse);
    this.glow.material.opacity = (0.25 + 0.5 * this.intensity) * fade;
    // Keep a readable hint on the upper staff when the far tip leaves a close follow camera.
    this.shaftGlow.visible = this.glow.visible && shaftVisible;
    this.shaftGlow.position.copy(this.shaft);
    this.shaftGlow.scale.copy(this.glow.scale).multiplyScalar(0.72);
  }

  /** Tune the existing ghost ribbon, without extra geometry or screen distortion passes. */
  trail(rb, player, tip, dt) {
    if (rb.mode !== "ghost" || player.form !== "wukong" || !tip) return;
    const stamp = player.ch.cur?.stamp;
    let motion = rb.feedbackMotion;
    if (!motion || motion.ch !== player.ch || motion.stamp !== stamp) {
      motion = rb.feedbackMotion = { ch: player.ch, stamp, tip: tip.clone(), speed: 0 };
      rb.count = 0;
    }
    const travel = motion.tip.distanceTo(tip);
    if (travel > Math.max(3, dt * 100)) { rb.count = 0; motion.speed = 0; }
    else if (dt > 0) motion.speed += (Math.min(65, travel / dt) - motion.speed) * (1 - Math.exp(-18 * dt));
    motion.tip.copy(tip);
    const speed = THREE.MathUtils.smoothstep(motion.speed, 2, 30), heavy = isHeavyAction(player.action);
    rb.life = Math.min(this.mobile ? 0.26 : 0.43, rb.baseLife * (heavy ? 0.7 + 0.5 * speed : 0.4 + 0.35 * speed));
    rb.opacity = (heavy ? 0.6 : 0.35) + speed * 0.35;
    rb.mesh.material.uniforms.uGain.value = rb.baseGain * (heavy ? 1.06 + speed * 0.16 : 0.85 + speed * 0.15);
  }
}
