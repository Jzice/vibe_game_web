// 天命人: data/player.json + wukong.anims.json (extra.actions / events) driven controller.
// Free locomotion, dodge chain + perfect dodge, light combo (combo windows/whitelists), sprint light, heavy charge
// (xuli start/loop/attack by focus level), gourd, hit reactions by stiff level, super armor, death.
import * as THREE from "three";
import { wrapAngle, targetMoveScale } from "./character.js";
import { HitTracker, hurtCapsule, blockMove } from "./combat.js";
import { computeDamage } from "./damage.js";
import { isHeavyAction } from "./feedback.js";
import { PlayerLocomotion } from "./locomotion.js";
import { tr } from "./i18n.js";

const DEG = Math.PI / 180;
const STICK_WALK = 0.5; // touch joystick deflection below this walks (keyboard: Alt)
const _dv = new THREE.Vector4(), _mv = new THREE.Vector3(), _tmp = new THREE.Vector3();

/** FUStPlayerSkillCtrlDesc: skillId -> [attackRangeM, attackSelectZLimitM] (all 360° omni, IgnoreAttackRangeWhenHasTarget=Yes) */
export const SKILL_CTRL = {
  10096: [14, 10], 10098: [14, 10], 10505: [8, 3.5], 10516: [25, 10], 10518: [50, 3.5], 10519: [50, 3.5],
  10601: [10, 6], 10602: [12, 6],
  10605: [12, 10], 10606: [14, 10], 10607: [16, 12], 10608: [18, 12], 10609: [20, 15],
  10610: [12, 10], 10611: [14, 10], 10612: [16, 12], 10613: [18, 12], 10614: [20, 15],
  10705: [8, 5], 10706: [8, 5], 10707: [9, 5], 10711: [8, 5], 10713: [8, 5], 10714: [12, 5],
  10720: [10, 5], 10721: [10, 5], 10723: [8, 5], 10724: [9, 5],
  10751: [8, 5], 10752: [7.5, 5], 10753: [6.5, 5], 10754: [6.5, 5], 10755: [9, 5],
  10800: [9, 5], 10801: [8, 5], 10802: [7.5, 5], 10803: [6.5, 5], 10804: [6.5, 5], 10805: [9, 5],
  10811: [9, 7], 10812: [11, 7], 10813: [13, 7], 10814: [15, 8], 10815: [17, 8],
  10830: [10, 7], 10831: [12, 7], 10832: [16, 7], 10833: [18, 8], 10834: [20, 15],
  10842: [8, 5], 10846: [10, 5], 10847: [10, 5], 10852: [12, 5],
  10860: [10, 5], 10861: [12, 7], 10862: [14, 9], 10863: [16, 11], 10864: [16, 11],
  10870: [15, 6], 10871: [19, 6], 10872: [23, 6], 10873: [23, 6], 10874: [23, 6],
  10875: [15, 6], 10876: [19, 6], 10877: [23, 6], 10878: [23, 6],
  10881: [15, 6], 10882: [19, 6], 10883: [23, 6], 10884: [23, 6], 10885: [23, 6],
  10992: [25, 10],
  19010: [8, 3], 19011: [8, 3], 19012: [8, 3], 19013: [8, 3], 19014: [8, 3], 19015: [8, 3],
  19016: [10, 3], 19017: [8, 3], 19018: [8, 3], 19020: [10, 3], 19021: [10, 3],
  19029: [8, 3], 19031: [8, 3], 19032: [8, 3], 19033: [8, 3], 19039: [8, 3],
  19041: [8, 3], 19042: [8, 3], 19043: [8, 3],
};

export class Player {
  constructor(game, ch, ctl, data) {
    this.game = game;
    this.isPlayer = true;
    this.maxMp = data.stats.mpMax;
    this.setForm(ch, ctl, data, "wukong");
    this.cap = { a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0 };
    this.pdCap = { a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0 };
    this.opponent = null;
    this.god = false;
    this.mods = []; // extension modules (see use())
  }

  /**
   * Binds the controlled unit: character, capsule controller, combat data (player.json schema) and form id ("wukong",
   * or a transformation / spirit form set by transform.js / spirit.js). Derived fields follow the data; hp/stamina/focus
   * values are the caller's business.
   */
  setForm(ch, ctl, data, form) {
    this.earlyInput = null;
    this.ch = ch; this.ctl = ctl; this.d = data; this.form = form;
    this.passives = (!form || form === "wukong") ? (data.passives || null) : null;
    this.stats = this.passives?.critMultiplierAdd
      ? { ...data.stats, critMultiplier: (data.stats.critMultiplier ?? 0) + this.passives.critMultiplierAdd }
      : data.stats;
    this.maxHp = data.stats.hpMax;
    this.maxStamina = data.stamina.max ?? data.stats.staminaMax;
    // a form without its own moveset (精魄 广谋) keeps the previous names: its Character lacks those clips, playLoco skips them
    this.act = ch.anims.actions || ch.anims.extra?.actions || this.act;
    this.pd = ch.anims.extra?.perfectDodge;
    this.gait = ch.anims.extra?.locomotion?.gaitCurves;
    this.loco ??= new PlayerLocomotion(ch.anims.extra?.locomotion, data.movement);
    this.loco.configure(ch.anims.extra?.locomotion, data.movement);
    this.vel = this.loco.vel;
    this.locoPhase = "idle";
    this.lastMoveGait = 0;
    this.comboStep = -1;
    this.dodgeChain = 0;
    const cfg = data.focus.configs[String(data.focus.activeConfig)];
    this.focusCfg = cfg;
    this.focusLevels = cfg.filter((l) => l.level > 0);
    this.focusMax = cfg[cfg.length - 1].threshold;
    this.chargeCap = (cfg.find((l) => l.normalMax) || cfg[cfg.length - 1]).threshold;
    this.hitter = new HitTracker(ch, 0.5);
    ch.moveScaleRate = (e) => this.moveScaleRate(e);
    ch.landingScaleRate = (e) => this.landingScaleRate(e);
  }

  /**
   * Registers an extension module (spells, stances, transformation, spirit; factories in modules.js). Every hook is
   * optional:
   *   attach(player)                      once, right after use()
   *   reset()                             end of Player.reset (new fight)
   *   update(dt, active)                  every frame after the built-in key mapping (read input, call press(name))
   *   owns(name) -> bool                  claims an input/action name (e.g. "spell:immobilize"; kinds may share it)
   *   bufferable(name) -> bool            press() during an action: buffer it now (default: inputBuffer/comboWindow)
   *   start(name, dir, from) -> bool      run a queued owned name; from = "free" | "action" (only if canInterrupt)
   *   canInterrupt(name, action) -> bool  queued owned name may cancel the running action now
   *   onActionEnd(action) -> bool         owned action kind's montage ended; true = handled (no toFree())
   *   receiveHit(attacker, e, point, info) -> number | undefined   handle an incoming hit before the default path
   *   resolveHits()                       per frame after the player's own hit resolution
   *   onHitLanded(hit, spec, effectId, result)  each landed own hit (after damage, not bounced): hit = {event, point}
   */
  use(mod) {
    this.mods.push(mod);
    mod.attach?.(this);
    return mod;
  }

  modFor(name) { return name ? this.mods.find((m) => m.owns?.(name)) : null; }

  get capsule() { return this.ch.anims.capsule; }
  get alive() { return this.hp > 0; }
  /** skill id of the running montage (boss CBG castingSkill on the player) */
  currentSkillId() { return this.state === "action" ? this.action.skill ?? this.action.spec?.skill ?? null : null; }
  get focusPips() { let l = 0; for (const c of this.focusCfg) if (this.focus >= c.threshold) l = c.level; return l; }
  get focusFrac() {
    const lv = this.focusPips, cfg = this.focusCfg;
    if (lv >= cfg[cfg.length - 1].level) return 1;
    const a = cfg[lv].threshold, b = cfg[lv + 1].threshold;
    return (this.focus - a) / (b - a);
  }

  reset(pos, yaw) {
    this.ch.position.copy(pos);
    this.ch.setYaw(yaw);
    this.ctl.vy = 0; this.ctl.grounded = false; this.ctl.noGravity = false; this.ctl.limitArea = false;
    this.hp = this.maxHp; this.mp = this.maxMp; this.stamina = this.maxStamina;
    this.focus = 0; this.lastFocusGain = 0; this.time = 0;
    this.noRegen = 0; this.depleted = 0;
    this.gourdCharges = this.d.gourd.charges;
    this.state = "idle"; this.action = null;
    this.lockOn = false;
    this.loco.reset(yaw);
    this.vel = this.loco.vel;
    this.locoClip = null; this.locoPhase = "idle"; this.lastMoveGait = 0; this.sprinting = false;
    this.comboStep = -1; this.dodgeChain = 0;
    this.queued = null; this.queuedAt = 0;
    this.earlyInput = null; this.inputTime = 0; this.inputReset = this.game.input.resetId;
    this.pdTimer = 0; this.pdAwarded = new Set(); this.invulnUntil = 0;
    this.pdDmgDefUntil = 0; this.pdAtkUntil = 0; this.fabaoDmgDefUntil = 0;
    this.cangFengStacks = 0; this.cangFengUntil = 0;
    this.soakLayers = 0; this.soakTimer = 0; this.soakTick = 0;
    this.airFast = false;
    this.armor = new Map();
    this.slowUntil = 0;
    this.timeScale = 1;
    this.hitter.reset();
    this.playLoco(this.act.idle, 0);
    for (const m of this.mods) m.reset?.();
  }

  // ------------------------------------------------------------------ helpers
  playLoco(name, fade = 0.16, loop = true) {
    if (!name || !this.ch.has(name) || this.locoClip === name) return false;
    this.locoClip = name;
    return this.ch.play(name, { loop, fade, rootMotion: false });
  }

  /** starts a montage-driven action */
  playAction(kind, clip, extra = {}) {
    if (!clip || !this.ch.has(clip)) { this.game.debugLog({ ev: "missingClip", clip }); return false; }
    this.locoClip = null;
    this.locoPhase = "idle";
    this.lastMoveGait = 0;
    this.state = "action";
    this.action = { kind, clip, ...extra };
    this.armor.clear();
    this.hitter.reset();
    this.ch.play(clip, { fade: extra.fade ?? 0.1, loop: false, onEnd: () => this.onActionEnd(clip) });
    return true;
  }

  onActionEnd(clip) {
    if (this.state !== "action" || this.action?.clip !== clip) return;
    if (this.action.kind === "heavyStart") return this.enterChargeLoop();
    if (this.action.kind === "airHeavyStart") return this.enterAirHeavyLoop();
    if (this.modFor(this.action.kind)?.onActionEnd?.(this.action)) return;
    this.toFree();
  }

  toFree(fade = 0.2) {
    this.state = "idle";
    this.action = null;
    if (this.ctl) this.ctl.noGravity = false;
    // A queued action starts next update; avoid flashing the idle pose between two attacks.
    if (!this.queued && !this.earlyInput) this.playLoco(this.act.idle, fade);
  }

  /** Original EBGUUnitState.SideWalking: manual lock-on onto a valid target while not sprinting */
  get sideWalking() {
    return !!(this.lockOn && this.opponent?.alive && this.opponent.canBeLocked() && !this.sprinting);
  }

  isBeatback() {
    const k = this.action?.kind;
    return k === "hit" || k === "knockdown" || k === "rebound";
  }

  /** Original EBGUUnitState.Attacking: active inside BANS_GSAttackState (or active loop/transition stages) */
  inAttackState() {
    if (this.state !== "action" || !this.action) return false;
    if (this.isBeatback()) return false;
    const k = this.action.kind;
    if (k === "heavyStart" || k === "heavyLoop" || k === "airHeavyStart" || k === "airHeavyLoop" ||
        k === "stance:charge" || k === "stance:spin" || k === "stance:fyz" ||
        k === "bianhua:cast" || k === "bianhua:back" || k === "spirit:enter" || k === "spirit:form") return true;
    const st = this.ch.events("attackState");
    if (!st.length) return !this.ch.cur?.ended;
    const t = this.ch.clipTime;
    return this.ch.inEvent("attackState") || t < st[0].start;
  }

  /** Original EBGUUnitState.AttackMoving: locomotion velocity allowed during BANS_GSAttackState(EnableMove) / heavyLoop */
  inAttackMoving() {
    if (this.state !== "action" || !this.action || this.isBeatback()) return false;
    if (this.action.kind === "heavyLoop") return true;
    return this.ch.activeEvents("attackState").some((e) => e.enableMove);
  }

  /** Steps horizontal locomotion velocity and facing via PlayerLocomotion; shared by freeUpdate and inAttackMoving() */
  stepMoveVelocity(dir, dt, { allowSprint = true } = {}) {
    const I = this.game.input;
    const stick = Math.hypot(I.stick.x, I.stick.y);
    const walkKey = I.held("AltLeft") || (stick > 0 && stick < STICK_WALK);
    const hasNoStaminaBuff = this.state === "action" && this.ch.activeEvents("buff").some((b) => (b.buffId ?? b.buff) === 131);
    this.sprinting = allowSprint && !!dir && I.held("ShiftLeft") && this.stamina > 0 && this.depleted <= 0 && !walkKey && !hasNoStaminaBuff;
    const gait = !dir ? 0 : this.sprinting ? 3 : walkKey ? 1 : 2;
    this.loco.M = this.d.movement;
    const lockDir = this.sideWalking ? this.toBoss() : null;
    const stepRes = this.loco.step({ rawDir: dir, gait, sideWalking: this.sideWalking, lockDir, yaw: this.ch.yaw, dt });
    if (this.sprinting) this.spend(this.d.stamina.sprintPerSec * (this.passives?.sprintStaminaMul ?? 1) * dt);
    this.ch.setYaw(stepRes.yaw);
    this._lastLocoStep = stepRes;
    return gait;
  }

  inputDir() {
    const I = this.game.input;
    let x = I.stick.x, z = I.stick.y;
    if (I.held("KeyW")) z += 1; if (I.held("KeyS")) z -= 1;
    if (I.held("KeyD")) x += 1; if (I.held("KeyA")) x -= 1;
    if (!x && !z) return null;
    const { f, r } = this.game.cam.basis();
    return new THREE.Vector3().addScaledVector(f, z).addScaledVector(r, x).normalize();
  }

  faceTowards(dir, degPerSec, dt) {
    if (!dir) return;
    const want = Math.atan2(dir.x, dir.z), diff = wrapAngle(want - this.ch.yaw), step = degPerSec * DEG * dt;
    this.ch.setYaw(this.ch.yaw + (Math.abs(diff) <= step ? diff : Math.sign(diff) * step));
  }

  toBoss() { return _tmp.subVectors(this.opponent.ch.position, this.ch.position).setY(0).normalize().clone(); }
  bossDist() { const p = this.opponent.ch.position, q = this.ch.position; return Math.hypot(p.x - q.x, p.z - q.z); }

  /**
   * Selects soft/hard-lock attack target for `skillId` per FUStPlayerSkillCtrlDesc (360° range + Z limit;
   * IgnoreAttackRangeWhenHasTarget = Yes returns the manual lock target directly).
   */
  selectAttackTarget(skillId) {
    const b = this.opponent;
    if (!b?.alive || !b.canBeLocked()) return null;
    if (this.lockOn) return b;
    const cfg = this.d.skillCtrl?.[String(skillId)] || SKILL_CTRL[skillId] || [8, 5];
    let [range, zLimit] = Array.isArray(cfg) ? cfg : [cfg.range ?? 8, cfg.zLimit ?? 5];
    if (Number(skillId) === 10801 && this.passives?.q1RangeAdd) range += this.passives.q1RangeAdd; // 直取 +1m
    const dz = Math.abs(b.ch.position.y - this.ch.position.y);
    return this.bossDist() <= range && dz <= zLimit ? b : null;
  }

  /** Active attack target for rotation / root-motion scaling: stored action.target (if cast selected one), else selectAttackTarget */
  attackTarget(skillId = this.currentSkillId()) {
    if (this.state === "action" && this.action && "target" in this.action) {
      const t = this.action.target;
      return t?.alive && t.canBeLocked() ? t : null;
    }
    return this.selectAttackTarget(skillId);
  }

  /** BANS_GSCalcAMScale target = the action's selected target; clamp fallback = the skill's */
  moveScaleRate(e) {
    const t = this.state === "action" ? this.attackTarget() : null;
    return targetMoveScale(this.ch, e, t?.ch.position, this.action?.spec?.moveScaleClamp);
  }

  /** AxisZLanding scale: stretches/compresses downward landing root motion across terrain height steps */
  landingScaleRate(e) {
    if (this.state !== "action" || !this.game.world?.groundAt) return 1;
    const dy = this.ch.rootVerticalDelta?.(e.start, e.end) ?? 0;
    if (dy >= -0.15) return 1;
    const pos = this.ch.position;
    const g = this.game.world.groundAt(pos.x, pos.z, pos.y + 1.0, 20);
    if (!g) return 1;
    const wantDrop = Math.max(0, pos.y - g.point.y);
    const min = (e.minRate ?? e.min) > 0 ? (e.minRate ?? e.min) : 0.5;
    const max = (e.maxRate ?? e.max) > 0 ? (e.maxRate ?? e.max) : 3.0;
    return THREE.MathUtils.clamp(wantDrop / -dy, min, max);
  }

  invulnerable() {
    if (this.god || this.state === "dead") return true;
    if (this.time < this.invulnUntil) return true;
    return this.ch.inEvent("iframe");
  }

  spend(n) {
    if (!(n > 0)) return;
    const had = this.stamina > 0;
    this.stamina = Math.max(0, this.stamina - n);
    // the depletion buffs come when stamina reaches 0; costs paid at 0 (weak lights, smash heavy: minStaminaToStart 0)
    // must not re-arm them, which kept regen off for as long as the player kept attacking
    if (had && this.stamina <= 0) {
      // stamina depletion: buff 129 (no regen) + StaminaDepleted state
      const dp = this.d.stamina.depletion;
      this.noRegen = dp.noRegenSec; this.depleted = dp.staminaDepletedStateSec;
    }
  }

  gainFocus(v) {
    if (!(v > 0)) return;
    this.focus = Math.min(this.focusMax, this.focus + v);
    this.lastFocusGain = this.time;
  }

  decayFocus(dt) {
    const lvl = this.focusPips, cfg = this.focusCfg, L = cfg[lvl];
    if (!L || !(L.decayPerSec > 0) || L.protectTime < 0) return;
    if (this.time - this.lastFocusGain < L.protectTime) return;
    if (this.state === "action" && this.action.kind?.startsWith("heavy")) return; // charging holds focus
    const top = lvl === cfg[cfg.length - 1].level;
    const floor = top ? cfg[lvl - 1].threshold : L.threshold;
    this.focus = Math.max(floor, this.focus - L.decayPerSec * dt);
  }

  // ------------------------------------------------------------------ frame
  update(dt, active, realDt = dt) {
    const I = this.game.input, ch = this.ch;
    this.inputTime += realDt;
    if (!active || !this.alive || this.inputReset !== I.resetId) this.clearInputBuffer();
    this.inputReset = I.resetId;
    this.promoteEarlyInput();
    dt *= this.timeScale;
    this.time += dt;
    this.game.worldSlow = 1;
    if (active && this.alive) {
      // MouseEvent.button: 1 = middle (Mouse1), 2 = right (Mouse2)
      if (I.wasPressed("KeyQ") || I.wasPressed("Mouse1")) this.lockOn = !this.lockOn && this.opponent.canBeLocked();
      for (const [code, a] of [["Mouse0", "light"], ["Mouse2", "heavy"], ["Space", "dodge"], ["KeyR", "gourd"], ["ControlLeft", "jump"]]) {
        if (I.wasPressed(code)) this.press(a);
      }
    }
    for (const m of this.mods) m.update?.(dt, active && this.alive);
    if (this.lockOn && !this.opponent.canBeLocked()) this.lockOn = false;

    // perfect-dodge detection window (BUS_PreciseDodgeComp): enemy hit/warning shape overlapping the PD capsule
    this.updatePerfectWindow(dt);

    // stamina regen: paused in every `cost` window of the current action and while sprinting/depleted
    this.noRegen = Math.max(0, this.noRegen - dt); this.depleted = Math.max(0, this.depleted - dt);
    const blocked = this.noRegen > 0 || this.sprinting || (this.d.stamina.regenBlockedDuringCostWindows && ch.inEvent("cost"));
    if (!blocked) this.stamina = Math.min(this.maxStamina, this.stamina + this.d.stamina.regenPerSec * dt);
    this.decayFocus(dt);
    if (this.alive) this.updateSoak(dt);

    const dir = active && this.alive ? this.inputDir() : null;
    if (this.state !== "action" || (!this.inAttackState() && !this.isBeatback())) {
      this.comboStep = -1;
      this.dodgeChain = 0;
    }
    if (active && this.alive) {
      if (this.state === "jump") this.jumpUpdate(dir, dt);
      else if (this.state !== "action") this.freeUpdate(dir, dt);
      else this.actionUpdate(dir, dt);
    } else if (this.state === "jump") {
      this.jumpUpdate(null, dt); // the fight ended mid-air: still land instead of sliding on in the jump pose
    } else if (this.state === "action") {
      // fight over: charge loops never end on their own and air attacks only land through their update
      const k = this.action.kind;
      if (k === "heavyStart" || k === "heavyLoop") this.toFree();
      else if ((k === "airLight" && !this.action.landed) || k === "airHeavyStart" || k === "airHeavyLoop") this.actionUpdate(null, dt);
    } else if (this.state !== "dead") {
      this.vel.set(0, 0, 0); this.sprinting = false; this.state = "idle"; this.playLoco(this.act.idle);
    }

    ch.update(dt, _dv);
    if (this.state === "action") {
      const flying = ch.inEvent("flying") || (ch.events("flying").length > 0 && _dv.y > 1e-4);
      const plungeRm = this.action?.kind === "airHeavyStart" && !flying;
      this.ctl.noGravity = flying;
      _mv.set(_dv.x, (flying || plungeRm) ? _dv.y : 0, _dv.z);
      if (this.inAttackMoving()) { _mv.x += this.vel.x * dt; _mv.z += this.vel.z * dt; }
      ch.setYaw(ch.yaw + _dv.w);
    } else if (this.state === "dead") {
      this.ctl.noGravity = false;
      _mv.set(_dv.x, 0, _dv.z);
      ch.setYaw(ch.yaw + _dv.w);
    } else {
      this.ctl.noGravity = false;
      _mv.copy(this.vel).multiplyScalar(dt);
    }
    const b = this.opponent;
    if (b?.alive && this.state !== "dead" && !b.passThrough() && !this.windWalk) blockMove(ch.position, _mv, b.ch.position, this.capsule.radius + b.capsule.radius);
    this.ctl.move(ch.position, _mv, dt);

    if (this.state === "action") this.actionEvents();
  }

  // ------------------------------------------------------------------ input buffering
  canBuffer(a) {
    if (this.state !== "action") return true;
    if (!this.isBeatback() && !this.inAttackState()) return true;
    if ((this.action?.kind === "airLight" || this.action?.kind === "spell:airStrike") && this.action.vaulted && a === "heavy") return true;
    const ch = this.ch, mod = this.modFor(a);
    return mod ? (mod.bufferable?.(a) ?? (ch.inEvent("inputBuffer") || ch.inEvent("comboWindow")))
      : a === "dodge" ? (ch.inEvent("dodgeInputBuffer") || ch.inEvent("dodgeWindow") || ch.inEvent("hitCancel"))
        : a === "jump" ? ch.inEvent("dodgeWindow")
          : a === "gourd" ? ch.inEvent("itemWindow") || ch.inEvent("inputBuffer")
            : ch.inEvent("inputBuffer") || ch.inEvent("comboWindow");
  }

  clearInputBuffer() { this.queued = null; this.earlyInput = null; }

  queueInput(a) {
    // attack spam must not erase a requested dodge; in the air no dodge can run, so the air attacks take over
    if (this.queued === "dodge" && a !== "dodge" && this.state !== "jump") return;
    this.queued = a; this.queuedAt = this.time;
  }

  /** Allow a 120 ms early press, but still enter/cancel only through the authored action windows. */
  press(a) {
    if (!this.alive || this.state === "dead") return;
    if (this.earlyInput?.name === "dodge" && a !== "dodge") return;
    if (this.canBuffer(a)) { this.earlyInput = null; this.queueInput(a); return; }
    // Skill modules retain their own buffering rules; this grace applies to the basic controls.
    if (!["light", "heavy", "dodge", "gourd", "jump"].includes(a) || (this.queued && a !== "dodge")) return;
    this.earlyInput = { name: a, expires: this.inputTime + 0.12, ch: this.ch, stamp: this.ch.cur?.stamp };
  }

  promoteEarlyInput() {
    const e = this.earlyInput;
    if (!e) return;
    if (this.inputTime > e.expires || e.ch !== this.ch || (this.state === "action" && e.stamp !== this.ch.cur?.stamp)) {
      this.earlyInput = null; return;
    }
    if (this.canBuffer(e.name)) { this.earlyInput = null; this.queueInput(e.name); }
  }

  takeQueued(a) { if (this.queued === a) { this.queued = null; return true; } return false; }

  freeUpdate(dir, dt) {
    const q = this.queued;
    if (q && this.time - this.queuedAt > 0.4) this.queued = null;
    const qm = this.modFor(this.queued);
    if (qm) { const name = this.queued; this.queued = null; if (qm.start(name, dir, "free")) return; }
    // at 0 stamina the dodge cannot run (depletion blocks regen for seconds): drop it instead of letting it hold off attacks
    if (this.queued === "dodge") { this.queued = null; if (this.stamina > 0) return this.startDodge(dir, this.dodgeChain ?? 0); }
    if (this.queued === "jump") { this.queued = null; if (this.startJump(dir)) return; }
    if (this.queued === "light") {
      this.queued = null;
      if (this.sprinting && this.stamina >= (this.d.sprintLight.minStaminaToStart ?? 0)) return this.startAttack("sprintLight", this.d.sprintLight, dir);
      return this.startLight(0, dir);
    }
    if (this.queued === "heavy") { this.queued = null; return this.startCharge(); }
    if (this.queued === "gourd") { this.queued = null; if (this.startGourd()) return; }

    const preYaw = this.ch.yaw;
    const gait = this.stepMoveVelocity(dir, dt, { allowSprint: true });
    const speed = this.vel.length();
    this.state = speed > 0.1 ? "move" : "idle";
    this.chooseLocoClip(speed, gait, dir, preYaw);
  }

  /** Airborne state from ControlLeft jump: allows air steering, aerial light kick (with head-vault) and aerial heavy slam */
  jumpUpdate(dir, dt) {
    const M = this.d.movement, J = this.d.air?.jump;
    if (this.queued && this.time - this.queuedAt > 0.5) this.queued = null;
    const qm = this.modFor(this.queued);
    if (qm) { const name = this.queued; this.queued = null; if (qm.start(name, dir, "jump")) return; }
    if (this.queued === "light" && this.stamina > 0) { this.queued = null; return this.startAirLight(dir); }
    if (this.queued === "heavy" && this.stamina > 0) { this.queued = null; return this.startAirHeavy(dir); }

    const maxSpd = this.airFast ? M.sprint : M.run;
    if (dir) {
      this.vel.addScaledVector(dir, 10 * dt);
      if (this.vel.length() > maxSpd) this.vel.setLength(maxSpd);
      if (!this.sideWalking) this.faceTowards(dir, M.turnSpeed, dt);
    }
    if (this.sideWalking) this.faceTowards(this.toBoss(), M.bigTurnSpeed, dt);

    if (this.ctl.vy < -1.0 && this.ch.clipTime > 0.3 && J?.fall && this.ch.has(J.fall)) {
      this.playLoco(J.fall, 0.2, true);
    }

    if (this.ctl.grounded && this.ctl.vy <= 0 && this.time - this.jumpStartedAt > 0.08) {
      this.airFast = false;
      if (dir) {
        this.state = "move";
        return this.freeUpdate(dir, dt);
      }
      this.state = "idle";
      this.vel.set(0, 0, 0);
      const landClip = J?.landSlow;
      if (landClip && this.ch.has(landClip)) {
        this.locoPhase = "stop";
        this.playLoco(landClip, 0.12, false);
      } else {
        this.playLoco(this.act.idle, 0.16, true);
      }
    }
  }

  chooseLocoClip(speed, gait, dir, preYaw = this.ch.yaw) {
    const A = this.act, M = this.d.movement, th = this.ch.anims.extra?.locomotion?.footSpeedThresholds || {};
    const sideWalking = this.sideWalking;
    const step = this._lastLocoStep;
    const activeDir = step?.filteredDir || dir;

    if (activeDir && gait > 0) {
      let loopClip, base;
      if (sideWalking) {
        const ref = speed > 0.2 ? this.vel : activeDir;
        const rel = wrapAngle(Math.atan2(ref.x, ref.z) - this.ch.yaw); // + = towards the character's left
        const a = rel / DEG;
        const set = gait >= 2 || speed > (th.run ?? 5) * 0.6 ? A.lockRun : A.lockWalk;
        const key = Math.abs(a) <= 30 ? "F" : Math.abs(a) >= 150 ? "B" : a > 0 ? (Math.abs(a) <= 90 ? "LF" : "LB") : (Math.abs(a) <= 90 ? "RF" : "RB");
        loopClip = set[key] || set.F;
        base = set === A.lockRun ? M.run : M.walk;
      } else if (gait === 3) { loopClip = A.sprint; base = M.sprint; }
      else if (gait === 2 || speed > (th.walk ?? 1) * 1.6) { loopClip = A.run; base = M.run; }
      else { loopClip = A.walk; base = M.walk; }

      // 180° full-speed sharp-turn pivot (free run / free sprint / lock-on run)
      if (gait >= 2 && step?.justSharpTurned) {
        const turnAbs = Math.abs(step.sharpTurnAngle || 0) / DEG;
        let pivotClip = null, pivotHold = 0.52;
        if (!sideWalking && turnAbs >= 120 && (step.sharpTurnSpeed ?? 0) >= (gait === 3 ? M.sprint * 0.65 : M.run * 0.65)) {
          pivotClip = gait === 3
            ? (step.sharpTurnAngle >= 0 ? "AS_Wukong_dash_turn_bwd_l" : "AS_Wukong_dash_turn_bwd_r")
            : (step.sharpTurnAngle >= 0 ? "AS_Wukong_run_bwd_turn_L" : "AS_Wukong_run_bwd_turn_R");
          pivotHold = gait === 3 ? 0.52 : 0.58;
        } else if (sideWalking && turnAbs >= 130 && (step.sharpTurnSpeed ?? 0) >= M.run * 0.55) {
          const relIn = wrapAngle(Math.atan2(activeDir.x, activeDir.z) - this.ch.yaw) / DEG;
          pivotClip = Math.abs(relIn) >= 135 ? "AS_Wukong_Run_Lock_sharpturn_F2B"
            : Math.abs(relIn) <= 45 ? "AS_Wukong_Run_Lock_sharpturn_B2F"
              : relIn < 0 ? "AS_Wukong_Run_Lock_sharpturn_L2R" : "AS_Wukong_Run_Lock_sharpturn_R2L";
          pivotHold = 0.48;
        }
        if (pivotClip && this.ch.has(pivotClip)) {
          this.locoPhase = "pivot";
          this.locoStartGait = gait;
          this.locoStartMax = pivotHold;
          this.lastMoveGait = gait;
          this.playLoco(pivotClip, 0.1, false);
          this.ch.setSpeed(1);
          return;
        }
      }

      // Start transition: idle / stop / turn -> directional or forward start clip -> loop clip
      if (!sideWalking && (this.locoPhase === "idle" || this.locoPhase === "stop" || this.locoPhase === "turn")) {
        let startClip, startHold;
        if (gait === 3) {
          startClip = A.sprintStart;
          startHold = 0.55;
        } else if (gait === 2) {
          const startRel = wrapAngle(Math.atan2(activeDir.x, activeDir.z) - preYaw) / DEG;
          const dirClip = Math.abs(startRel) <= 50 ? A.runStart
            : startRel > 0 ? (startRel <= 125 ? "AS_Wukong_run_left_start" : "AS_Wukong_run_bl_start")
              : (startRel >= -125 ? "AS_Wukong_run_right_start" : "AS_Wukong_run_br_start");
          startClip = (dirClip && this.ch.has(dirClip)) ? dirClip : A.runStart;
          startHold = startClip === A.runStart ? 0.62 : 0.52;
        } else {
          startClip = (this.walkFootLeft = !this.walkFootLeft) ? A.walkStartL : A.walkStartR;
          startHold = 0.75;
        }
        if (startClip && this.ch.has(startClip)) {
          this.locoPhase = "start";
          this.locoStartGait = gait;
          this.locoStartMax = startHold;
          this.lastMoveGait = gait;
          this.playLoco(startClip, 0.12, false);
          this.ch.setSpeed(1);
          return;
        }
      }

      if (this.locoPhase === "start" || this.locoPhase === "pivot") {
        const cur = this.ch.cur;
        const sameMode = this.locoPhase === "pivot" || (!sideWalking && !step?.isSharpTurn);
        if (sameMode && gait === this.locoStartGait && cur && !cur.ended && this.ch.clipTime < this.locoStartMax) {
          this.lastMoveGait = gait;
          return;
        }
      }

      this.locoPhase = "loop";
      this.lastMoveGait = gait;
      this.playLoco(loopClip, 0.2, true);
      this.ch.setSpeed(THREE.MathUtils.clamp(Math.max(speed, base * 0.5) / base, 0.5, 1.3));
      return;
    }

    // Input released after moving -> play stop transition clip once before returning to idle
    if (this.locoPhase === "start" || this.locoPhase === "loop" || this.locoPhase === "pivot") {
      const stopClip = this.lastMoveGait === 3 ? A.sprintStop : this.lastMoveGait === 2 ? A.runStop : A.walkStop;
      this.lastMoveGait = 0;
      if (stopClip && this.ch.has(stopClip)) {
        this.locoPhase = "stop";
        this.playLoco(stopClip, 0.16, false);
        this.ch.setSpeed(1);
        return;
      }
      this.locoPhase = "idle";
    }

    if (this.locoPhase === "stop") {
      const cur = this.ch.cur;
      if (cur && !cur.ended && this.ch.clipTime < Math.min(cur.duration, 1.15)) return;
      this.locoPhase = "idle";
    }

    // Stationary lock-on turn-in-place (turnL90/R90/L180/R180)
    if (sideWalking && speed < 0.15) {
      const tb = this.toBoss();
      const rel = wrapAngle(Math.atan2(tb.x, tb.z) - this.ch.yaw), deg = Math.abs(rel) / DEG;
      if (this.locoPhase !== "turn" && deg >= 60) {
        const turnClip = deg >= 135 ? (rel > 0 ? A.turnL180 : A.turnR180) : (rel > 0 ? A.turnL90 : A.turnR90);
        if (turnClip && this.ch.has(turnClip)) {
          this.locoPhase = "turn";
          this.playLoco(turnClip, 0.14, false);
          this.ch.setSpeed(1);
          return;
        }
      }
      if (this.locoPhase === "turn") {
        const cur = this.ch.cur;
        if (deg >= 12 && cur && !cur.ended && this.ch.clipTime < 0.85) return;
        this.locoPhase = "idle";
      }
    } else if (this.locoPhase === "turn") {
      this.locoPhase = "idle";
    }

    if (speed < 0.15) {
      this.locoPhase = "idle";
      this.playLoco(A.idle, 0.2, true);
    }
  }

  /** interrupts / chaining while a montage plays (windows from the clip's events) */
  actionUpdate(dir, dt) {
    const ch = this.ch, A = this.action;
    if (this.queued && this.time - this.queuedAt > 1.0) this.queued = null;
    if (A.kind === "heavyStart" || A.kind === "heavyLoop") return this.chargeUpdate(dt);
    // after landing, the End section takes the generic windows (dodge cancel, attack-state release, module interrupts)
    if (A.kind === "airLight" && !A.landed) return this.airLightUpdate(dir, dt);
    if (A.kind === "airHeavyStart" || A.kind === "airHeavyLoop") return this.airHeavyUpdate(dir, dt);
    // Once BANS_GSAttackState ends (and not in Beatback), any queued action or movement input blends out immediately
    // (BUS_PlayerInputActionComp.TickForSkillEndingWithMoving / DoAttackLogic: resets combo graph and executes in free state).
    if (!this.isBeatback() && !this.inAttackState() && (this.queued || dir)) {
      this.toFree(this.queued ? 0.12 : 0.2);
      return this.freeUpdate(dir, dt);
    }
    const qm = this.modFor(this.queued);
    if (qm?.canInterrupt?.(this.queued, A)) { const name = this.queued; this.queued = null; if (qm.start(name, dir, "action")) return; }
    // dodge / jump inside cancel windows
    if (this.queued === "dodge" && (ch.inEvent("dodgeWindow") || ch.inEvent("hitCancel")) && this.stamina > 0) {
      this.queued = null;
      return this.startDodge(dir, this.dodgeChain ?? 0);
    }
    if (this.queued === "jump" && ch.inEvent("dodgeWindow")) {
      this.queued = null;
      if (this.startJump(dir)) return;
    }
    // attacks inside combo windows (whitelist / blacklist of next skill ids); a module-owned light/heavy (小黄龙's combo
    // graph) waits for its module's window instead
    const cws = ch.activeEvents("comboWindow");
    if (cws.length && !this.modFor(this.queued)) {
      if (this.queued === "light") {
        let next = this.stances?.lightNext(A);
        if (next == null) {
          // the sprint light opens the combo like q1: its window whitelists q2 (10802 / weak 10752)
          if (A.kind === "light" || A.kind === "sprintLight") next = ((A.step ?? 0) + 1) % this.d.lightCombo.length;
          else if ((A.kind === "dodge" || A.kind === "perfectDodge") && (!this.form || this.form === "wukong") &&
                   this.comboStep >= 0 && this.comboStep < this.d.lightCombo.length - 1) {
            next = this.comboStep + 1;
          } else next = 0;
        }
        const skill = this.lightSpec(next).skill;
        if (cws.some((cw) => allowed(cw, skill))) { this.queued = null; return this.startLight(next, dir); }
      }
      if (this.queued === "heavy") {
        // stance light->heavy follow-ups (识破 / 风云转 / 退寸进尺, combo graph CCG_Player_Wukong): stances.js
        for (const cw of cws) if (this.stances?.heavyFollowUp(A, cw, dir)) { this.queued = null; return; }
        const L = this.d.heavy.levels[this.focusPips];
        if (cws.some((cw) => allowed(cw, L.chargeStartSkill ?? L.skill))) { this.queued = null; return this.startCharge(); }
      }
    }
    if (this.queued === "gourd" && ch.inEvent("itemWindow")) { this.queued = null; if (this.startGourd()) return; }
    // movement input cancels inside BANS_GSMoveWindow
    if (dir && !this.queued && ch.inEvent("moveWindow")) {
      this.toFree(0.2);
      return this.freeUpdate(dir, dt);
    }
    // EBGUUnitState.AttackMoving (EnableMove=true): allow locomotion while montage plays
    if (this.inAttackMoving()) {
      this.stepMoveVelocity(dir, dt, { allowSprint: false });
    } else {
      this.vel?.set(0, 0, 0);
    }
    // BANS_GSAttackRotation windows: steer toward the target / input at window speed
    const rot = ch.activeEvents("rotate")[0];
    if (rot && rot.speed) {
      const t = this.attackTarget();
      this.faceTowards(t ? this.toBoss() : dir, rot.speed, dt);
    }
    if (A.kind === "gourd") this.gourdUpdate();
  }

  /** point events on the running montage */
  actionEvents() {
    for (const e of this.ch.crossed("focus")) {
      if (e.value === -99) this.focus = 0; else this.gainFocus(e.value);
    }
    for (const e of this.ch.crossed("heal")) this.applyHeal();
    const sl = this.ch.activeEvents("slowTime")[0];
    this.game.worldSlow = sl ? sl.scale : 1;
  }

  // ------------------------------------------------------------------ actions
  startDodge(dir, chainIdx = this.dodgeChain ?? 0) {
    const D = this.d.dodge;
    const perfect = this.pdTimer > 0 && !this.pdAwarded.has(this.pdKey);
    const clips = perfect ? D.perfect.clips : D.chain[chainIdx].clips;
    const sideWalking = this.sideWalking;
    this.sprinting = false;
    let key = "F";
    if (sideWalking) {
      if (dir) {
        const rel = wrapAngle(Math.atan2(dir.x, dir.z) - this.ch.yaw), a = Math.abs(rel);
        key = a < Math.PI / 4 ? "F" : a > 3 * Math.PI / 4 ? "B" : rel > 0 ? "L" : "R";
      }
      // dir == null: BGUFuncLibInput.CalcInputDir(0, 0) returns ESkillDirection.Forward ("F")
    } else if (dir) {
      this.ch.setYaw(Math.atan2(dir.x, dir.z));
    }
    if (perfect) {
      // perfect dodge: no stamina cost, invulnerability + focus award + CangFeng 2/4pc + Buff 1005/1095/1118 (no bogus "识破" toast)
      const P = this.passives, suit = P?.suitCangFeng, pdb = P?.perfectDodgeBuffs;
      this.pdAwarded.add(this.pdKey);
      this.invulnUntil = this.time + D.perfect.rewards.invulnerableSec;
      const focusBonus = suit?.perfectDodgeFocusBonus ?? 0;
      this.gainFocus((D.perfect.rewards.focusGain ?? this.d.focus.perfectDodgeGain) + focusBonus);
      this.pdDmgDefUntil = this.time + (pdb?.dmgDefSec ?? 2.0);
      this.pdAtkUntil = this.time + (pdb?.atkBonusSec ?? 2.5);
      if (suit?.perfectDodgeSpellCdDelta) this.game.spells?.reduceCooldowns?.(-suit.perfectDodgeSpellCdDelta);
      if (suit?.legMaxStacks) {
        if (this.time > this.cangFengUntil) this.cangFengStacks = 0;
        this.cangFengStacks++;
        this.cangFengUntil = this.time + (suit.legStackSec ?? 6.0);
        if (this.cangFengStacks >= suit.legMaxStacks) {
          this.cangFengStacks = 0;
          this.mp = Math.min(this.maxMp, this.mp + (suit.legMpRecover ?? 10));
        }
      }
      this.dodgeChain = 0;
      this.game.debugLog({ ev: "perfectDodge", clip: clips[key] });
      return this.playAction("perfectDodge", clips[key], { fade: 0.05 });
    }
    this.spend(D.chain[chainIdx].staminaCost * (this.passives?.dodgeStaminaMul ?? 1));
    this.dodgeChain = (chainIdx + 1) % D.chain.length;
    this.game.debugLog({ ev: "dodge", chain: chainIdx, clip: clips[key] });
    return this.playAction("dodge", clips[key], { fade: 0.05, chain: chainIdx });
  }

  startJump(dir) {
    const air = this.d.air;
    if ((this.form && this.form !== "wukong") || !air?.jump || !this.ctl?.grounded) return false;
    const clip = dir ? air.jump.startF : air.jump.startN;
    if (!this.ch.has(clip)) return false;
    const fast = this.sprinting;
    this.sprinting = false;
    this.airFast = fast;
    this.state = "jump";
    this.action = null;
    this.locoClip = null;
    this.locoPhase = "idle";
    if (dir) {
      const spd = fast ? this.d.movement.sprint : this.d.movement.run;
      this.vel.copy(dir).multiplyScalar(Math.max(this.vel.length(), spd * 0.85));
      if (!this.sideWalking) this.ch.setYaw(Math.atan2(dir.x, dir.z));
    }
    this.ctl.grounded = false;
    this.ctl.noGravity = false;
    this.ctl.vy = air.jump.vy ?? 9.2;
    this.jumpStartedAt = this.time;
    this.ch.play(clip, { fade: 0.08, loop: false, rootMotion: false });
    this.game.debugLog({ ev: "jump", fast, clip });
    return true;
  }

  startAirLight(dir) {
    const air = this.d.air;
    const spec = this.airFast ? air?.sprintLight : air?.light;
    if (!spec || !this.ch.has(spec.clip) || this.stamina <= 0) return false;
    const target = this.aimAtStart(dir, spec.skill);
    this.spend(spec.staminaCost);
    this.vel.set(0, 0, 0);
    this.ctl.vy = Math.max(this.ctl.vy, 0);
    this.game.debugLog({ ev: "airLight", skill: spec.skill, clip: spec.clip });
    return this.playAction("airLight", spec.clip, { spec, target, fast: spec === air.sprintLight, vaulted: false, landed: false, fade: 0.06 });
  }

  airLightUpdate(dir, dt) {
    const ch = this.ch, A = this.action;
    if (A.vaulted && !this.ctl.grounded && ch.clipTime >= 6.0 && this.queued === "heavy" && this.stamina > 0) {
      this.queued = null;
      return this.startAirHeavy(dir);
    }
    const rot = ch.activeEvents("rotate")[0];
    if (rot && rot.speed) {
      const t = this.attackTarget();
      this.faceTowards(t ? this.toBoss() : dir, rot.speed, dt);
    }
    if (!A.landed && this.ctl.grounded && !ch.inEvent("flying") && ch.clipTime > 0.2) {
      if (A.vaulted) {
        this.toFree(0.16);
        if (dir) this.freeUpdate(dir, dt);
        return;
      }
      A.landed = true;
      ch.jumpToSection("End");
    }
  }

  startAirHeavy(dir) {
    const air = this.d.air;
    const lv = Math.min(4, this.focusPips);
    const H = air?.heavyLevels?.[lv];
    if (!H || !this.ch.has(H.start.clip) || this.stamina <= 0) return false;
    const target = this.aimAtStart(dir, H.start.skill);
    this.spend(H.start.staminaCost * (this.passives?.heavyStaminaMul ?? 1));
    this.vel.set(0, 0, 0);
    this.ctl.vy = 0;
    this.game.debugLog({ ev: "airHeavyStart", level: lv, skill: H.start.skill, clip: H.start.clip });
    return this.playAction("airHeavyStart", H.start.clip, { spec: H.start, endSpec: H.end, level: lv, target, fade: 0.06 });
  }

  enterAirHeavyLoop() {
    const A = this.action, loopClip = this.d.air?.heavyLoop;
    if (!loopClip || !this.ch.has(loopClip)) return this.finishAirHeavy();
    this.playAction("airHeavyLoop", loopClip, { spec: null, endSpec: A.endSpec, level: A.level, target: A.target, fade: 0.05 });
    this.ch.cur.loop = true;
    this.ctl.vy = -24;
  }

  airHeavyUpdate(dir, dt) {
    const ch = this.ch, A = this.action;
    if (A.kind === "airHeavyLoop") this.ctl.vy = Math.min(this.ctl.vy, -22);
    const rot = ch.activeEvents("rotate")[0];
    if (rot && rot.speed) {
      const t = this.attackTarget();
      this.faceTowards(t ? this.toBoss() : dir, rot.speed, dt);
    }
    if (this.ctl.grounded && !ch.inEvent("flying") && (A.kind === "airHeavyLoop" || ch.clipTime > 0.25)) {
      this.finishAirHeavy();
    }
  }

  finishAirHeavy() {
    const A = this.action, end = A?.endSpec;
    if (!end || !this.ch.has(end.clip)) return this.toFree(0.15);
    this.ctl.vy = 0;
    this.focus = 0;
    this.game.debugLog({ ev: "airHeavyEnd", level: A.level, skill: end.skill, clip: end.clip });
    this.playAction("airHeavyEnd", end.clip, { spec: end, level: A.level, target: A.target, feedbackHeavy: true, fade: 0.04 });
  }

  aimAtStart(dir, skillId) {
    const t = this.selectAttackTarget(skillId);
    if (t) { const v = this.toBoss(); this.ch.setYaw(Math.atan2(v.x, v.z)); }
    else if (dir) this.ch.setYaw(Math.atan2(dir.x, dir.z));
    return t;
  }

  startAttack(kind, spec, dir, extra = {}) {
    if (this.stamina < (spec.minStaminaToStart ?? 0) || (spec.minStaminaToStart == null && this.stamina <= 0)) return false;
    const target = this.aimAtStart(dir, spec.skill);
    this.spend(spec.staminaCost);
    this.sprinting = false;
    this.game.debugLog({ ev: "attack", kind, clip: spec.clip });
    return this.playAction(kind, spec.clip, { spec, target, ...extra });
  }

  lightSpec(step) {
    if ((this.stamina <= 0 || this.depleted > 0) && this.d.weakLightCombo?.[step] && this.ch?.has?.(this.d.weakLightCombo[step].clip)) {
      return this.d.weakLightCombo[step];
    }
    return this.d.lightCombo[step];
  }

  startLight(step, dir) {
    const spec = this.lightSpec(step);
    const ok = this.startAttack("light", spec, dir, { step, weak: spec !== this.d.lightCombo[step] });
    if (ok) this.comboStep = step;
    return ok;
  }

  startCharge() {
    if (this.stances?.startHeavy(this.inputDir())) return; // 立棍 / 戳棍 heavies live in stances.js
    const H = this.d.heavy, lv = this.focusPips, L = H.levels[lv];
    if (this.stamina < (L.minStaminaToStart ?? 0)) return;
    const hm = this.passives?.heavyStaminaMul ?? 1;
    const skill = L.chargeStartSkill ?? L.skill;
    const target = this.aimAtStart(this.inputDir(), skill);
    this.spend(L.chargeStartCost * hm);
    this.chargeTime = 0;
    this.playAction("heavyStart", L.chargeStartClip, { fade: 0.1, skill, target });
    if (!this.game.input.held("Mouse2")) this.action.released = true;
  }

  enterChargeLoop() {
    const prevTarget = this.action?.target ?? null;
    this.playAction("heavyLoop", this.d.heavy.loopClip, { fade: 0.1, target: prevTarget });
    this.ch.cur.loop = true;
    this.loopTime = 0;
  }

  chargeUpdate(dt) {
    const H = this.d.heavy, I = this.game.input, A = this.action;
    const hm = this.passives?.heavyStaminaMul ?? 1;
    if (!I.held("Mouse2")) A.released = true;
    this.chargeTime += dt;
    // buff 246: from focusGainStartsAfter into the start stage, focus +55/s capped at the first normalMax level
    if (this.chargeTime >= H.charge.focusGainStartsAfter && this.focus < this.chargeCap) {
      this.focus = Math.min(this.chargeCap, this.focus + H.charge.focusGainPerSec * dt);
      this.lastFocusGain = this.time;
    }
    if (A.kind === "heavyLoop") {
      this.loopTime += dt;
      if (this.loopTime >= H.loopLength) { this.loopTime -= H.loopLength; this.spend(H.loopStaminaCost * hm); }
    }
    // Talent 100203 冲霄: allow sprinting while charging smash heavy
    const allowSprint = !!this.passives?.sprintWhileCharging;
    if (this.inAttackMoving()) this.stepMoveVelocity(this.inputDir(), dt, { allowSprint });
    else if (this.sideWalking) this.faceTowards(this.toBoss(), this.d.movement.turnSpeed, dt);
    else this.faceTowards(this.inputDir(), this.d.movement.turnSpeed, dt);
    if (this.queued === "dodge" && this.ch.inEvent("dodgeWindow") && this.stamina > 0) {
      this.queued = null;
      return this.startDodge(this.inputDir(), this.dodgeChain ?? 0);
    }
    if (A.released || this.stamina <= 0) this.releaseHeavy();
  }

  releaseHeavy() {
    const H = this.d.heavy, lv = this.focusPips, L = H.levels[lv];
    const hm = this.passives?.heavyStaminaMul ?? 1;
    this.spend(L.staminaCost * hm);
    const target = this.aimAtStart(this.inputDir(), L.skill);
    this.sprinting = false;
    this.game.debugLog({ ev: "heavy", level: lv, clip: L.clip });
    this.playAction("heavy", L.clip, { spec: L, level: lv, target, fade: 0.08 });
    if (H.charge.consumesAllFocus && !this.ch.events("focus").some((e) => e.value === -99)) this.focus = 0;
  }

  startGourd() {
    const G = this.d.gourd;
    if (this.gourdCharges <= 0) { this.game.hud.toast(tr("葫芦已空", "Gourd Empty"), 0.8); return false; }
    const contClip = this.act?.drinkContinue;
    const isChain = this.state === "action" && this.action?.kind === "gourd" &&
      !!(contClip && this.ch.has(contClip) &&
      (this.ch.activeEvents("buff").some((b) => (b.buffId ?? b.buff) === 239) || this.ch.inEvent("itemWindow")));
    this.healed = false;
    this.sprinting = false;
    const clip = isChain ? contClip : G.clip;
    this.game.debugLog({ ev: "gourdStart", clip, chain: isChain });
    return this.playAction("gourd", clip, { fade: isChain ? 0.12 : 0.15, chain: isChain });
  }

  gourdUpdate() {
    const G = this.d.gourd;
    if (!this.healed && !this.ch.events("heal").length && this.ch.clipTime >= G.healTime) this.applyHeal();
  }

  applyHeal() {
    if (this.healed || this.action?.kind !== "gourd") return;
    const G = this.d.gourd, S = G.soak;
    this.healed = true;
    this.gourdCharges--;
    const heal = this.maxHp * G.healPctOfHpMax + G.healFlat;
    this.hp = Math.min(this.maxHp, this.hp + heal);
    // Consume 2307 瑶池莲子 -> FUStBuffDesc 92307 (Duration 5s, Interval 1s, MaxLayer 3, ReduceLayer, +1% MaxHp/tick)
    if (S && (!this.form || this.form === "wukong")) {
      if (this.soakLayers <= 0) this.soakTick = 0;
      this.soakLayers = Math.min(S.maxStacks ?? 3, (this.soakLayers || 0) + 1);
      this.soakTimer = S.durationSec ?? 5.0;
    }
    this.game.debugLog({ ev: "gourd", heal, hp: this.hp, left: this.gourdCharges, soakLayers: this.soakLayers || 0 });
  }

  updateSoak(dt) {
    if (!(this.soakLayers > 0)) return;
    if (this.form && this.form !== "wukong") return; // Wukong buff paused while transformed
    const S = this.d.gourd?.soak;
    if (!S) { this.soakLayers = 0; return; }
    const iv = S.intervalSec ?? 1.0, dur = S.durationSec ?? 5.0, pct = S.healPctPerTick ?? 0.01;
    let rem = dt;
    while (rem > 1e-6 && this.soakLayers > 0) {
      const step = Math.min(rem, this.soakTimer);
      rem -= step;
      this.soakTimer -= step;
      this.soakTick += step;
      while (this.soakTick + 1e-6 >= iv) {
        this.soakTick -= iv;
        const hot = this.maxHp * pct * this.soakLayers;
        this.hp = Math.min(this.maxHp, this.hp + hot);
      }
      if (this.soakTimer <= 1e-6) {
        this.soakLayers--;
        this.soakTimer = this.soakLayers > 0 ? dur : 0;
      }
    }
  }

  // ------------------------------------------------------------------ perfect dodge window
  updatePerfectWindow(dt) {
    this.pdTimer = Math.max(0, this.pdTimer - dt);
    const b = this.opponent;
    if (!this.d.dodge.perfect) return; // form without a precise dodge (小黄龙: no FUStRollSkillDesc precise row)
    if (!b?.alive || b.state !== "skill" || b.immobilized) return; // 定身 pauses attack warnings / sweep checks
    const c = this.pd?.capsule || { radius: 0.9, halfHeight: 1.6 };
    const cap = hurtCapsule(this.ch, c, this.pdCap);
    for (const type of ["hit", "warning"]) {
      const e = b.hitter.overlapsNow(type, cap);
      if (e) {
        this.pdTimer = this.pd?.tolerantTime ?? this.d.dodge.perfect.toleranceSec;
        // a warning window and the hit window it announces count as one award window
        const evs = b.ch.cur.meta.events;
        const hitEv = type === "hit" ? e : evs.find((x) => x.type === "hit" && x.start >= e.start) || e;
        this.pdKey = `${b.ch.cur.stamp}:${evs.indexOf(hitEv)}`;
        return;
      }
    }
  }

  // ------------------------------------------------------------------ combat
  resolveHits() {
    this.resolveOwnHits();
    for (const m of this.mods) m.resolveHits?.();
  }

  effectiveAttackStats(action) {
    let mul = 1;
    if (this.time < this.pdAtkUntil) {
      mul *= 1 + (this.passives?.perfectDodgeBuffs?.atkBonusMul ?? 0.1);
      this.pdAtkUntil = 0; // Buff 1118 consumed on the boosted hit
    }
    if ((action.kind === "heavy" || action.kind === "airHeavyEnd") && this.passives?.smashHeavyDamageMul) {
      mul *= this.passives.smashHeavyDamageMul; // 15008 出云棍
    }
    return mul === 1 ? this.stats : { ...this.stats, attack: this.stats.attack * mul };
  }

  resolveOwnHits() {
    const boss = this.opponent;
    if (!boss.alive || this.state !== "action" || !this.action.spec?.damage) return;
    const hits = this.hitter.test(hurtCapsule(boss.ch, boss.capsule, boss.cap), "boss");
    const action = this.action, spec = action.spec;
    for (const h of hits) {
      const ids = h.event.effects || h.event.effectIds || [h.event.id];
      const dmgId = ids.map(String).find((id) => spec.damage[id]);
      if (!dmgId) continue;
      const effect = spec.damage[dmgId];
      const origStats = this.stats;
      this.stats = this.effectiveAttackStats(action);
      const res = boss.receiveHit(this, effect, h.point, { effectId: dmgId, skill: spec.skill });
      this.stats = origStats;
      if (!res) continue;
      this.game.audio?.hit(this, boss, h, res);
      if (res.bounced) {
        const clip = this.d.reboundClips?.[String(spec.skill)];
        if (clip) { this.game.debugLog({ ev: "rebound", clip }); this.playAction("rebound", clip, { fade: 0.05 }); }
        return;
      }
      this.gainFocus(focusGainFor(spec, dmgId));
      for (const m of this.mods) m.onHitLanded?.(h, spec, dmgId, res);
      if (res.damage > 0) this.game.vfx?.hit("staff", h.point, {
        crit: res.crit,
        surface: res.surface, from: this.ch.position,
        heavy: isHeavyAction(action),
        finisher: action.kind === "light" && action.step === this.d.lightCombo.length - 1,
        resId: this.d.resId, damageType: effect.damageType, // attacker hit FX (FUStAttackHitFXMapDesc)
      });
      // Aerial light kick connecting vaults off the Tiger's head into Jump_Success (enabling aerial heavy follow-up)
      if (action.kind === "airLight" && !action.fast && !action.vaulted) {
        action.vaulted = true;
        this.ch.jumpToSection("Jump_Success");
        this.ctl.grounded = false;
        this.ctl.vy = this.d.air?.jump?.vaultVy ?? 8.6;
        this.game.debugLog({ ev: "airVault", clip: action.clip });
      }
    }
  }

  /** tiger -> player. e = damage effect. Returns damage applied */
  receiveHit(attacker, e, point, info = {}) {
    if (!this.alive) return 0;
    for (const m of this.mods) { const r = m.receiveHit?.(attacker, e, point, info); if (r !== undefined) return r; }
    // CommonDamageImmue (dodge i-frames / perfect dodge) ignores hits with damageImmuneLevel < 1
    if (this.invulnerable() && (e.damageImmuneLevel ?? 0) < 1) return 0;
    let dmgDefAdd = 0;
    if (this.time < this.pdDmgDefUntil) dmgDefAdd += this.passives?.perfectDodgeBuffs?.dmgDefAdd ?? 1500;
    if (this.time < this.fabaoDmgDefUntil) dmgDefAdd += this.d.fabao?.dmgDefAdd ?? 4800;
    const victim = dmgDefAdd > 0
      ? { stats: { ...this.stats, dmgDef: (this.stats.dmgDef ?? 0) + dmgDefAdd }, maxHp: this.maxHp, isPlayer: true }
      : this;
    let { damage, crit } = computeDamage(this.game.damageModel, attacker.stats, victim, e);
    if (this.state === "action" && (this.action.kind === "heavyStart" || this.action.kind === "heavyLoop"))
      damage = Math.floor(damage * (1 - this.d.heavy.charge.damageReductionWhileCharging));
    if (this.god) damage = 0;
    this.hp = Math.max(0, this.hp - damage);
    this.game.hud.damage(this.game.r.camera, point || this.ch.position, damage, "player");
    this.game.debugLog({ ev: "playerHit", dmg: damage, crit, hp: this.hp, effect: info.effectId, clip: attacker.ch.clipName });
    const stiff = (e.hitWeight ?? 0) - (this.stats.tenacity ?? 0);
    if (this.hp <= 0) { this.die(stiff, attacker); return damage; }
    // player super armor windows: armor = window value, reduced by armorBreak; > 0 left -> no reaction
    const sa = this.superArmorWindow();
    if (sa) {
      if (!this.armor.has(sa.i)) this.armor.set(sa.i, this.saValue(sa.e));
      const left = this.armor.get(sa.i) - (e.armorBreak ?? 0);
      this.armor.set(sa.i, left);
      if (left > 0) return damage;
    }
    this.react(stiff, attacker);
    return damage;
  }

  superArmorWindow() {
    const ev = this.ch.cur?.meta?.events;
    if (!ev || this.state !== "action") return null;
    const t = this.ch.clipTime;
    for (let i = 0; i < ev.length; i++) if (ev[i].type === "superArmor" && t >= ev[i].start && t < ev[i].end) return { e: ev[i], i };
    return null;
  }

  saValue(e) { return this.game.boss.d.poise.superArmorLevels[String(e.level)]?.value ?? 0; }

  dirKey(attacker) {
    const v = _tmp.subVectors(attacker.ch.position, this.ch.position);
    const rel = wrapAngle(Math.atan2(v.x, v.z) - this.ch.yaw), a = Math.abs(rel);
    return a <= Math.PI / 4 ? "f" : a >= 3 * Math.PI / 4 ? "b" : rel > 0 ? "l" : "r";
  }

  react(stiff, attacker) {
    if (stiff <= 0) return;
    const byLv = this.act.hitByStiffLevel;
    const levels = Object.keys(byLv).map(Number).sort((x, y) => x - y);
    const lv = byLv[String(stiff)] ? stiff : levels.filter((l) => l <= stiff).pop() ?? levels[0];
    const list = byLv[String(lv)];
    const d = this.dirKey(attacker);
    const match = list.filter((c) => c.includes(`_d${d}_`));
    const pool = match.length ? match : list;
    const clip = pool[Math.floor(Math.random() * pool.length)];
    this.sprinting = false; this.vel.set(0, 0, 0);
    this.comboStep = -1; this.dodgeChain = 0;
    if (this.ctl) this.ctl.noGravity = false;
    this.clearInputBuffer();
    this.game.debugLog({ ev: "playerReact", stiff, clip });
    this.playAction(lv >= 8 ? "knockdown" : "hit", clip, { fade: 0.05 });
  }

  applySlowTime() { this.game.debugLog({ ev: "playerSlowTime" }); }

  applyDamageDirect(n) {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - n);
    if (this.hp <= 0) this.die(1, this.opponent);
  }

  die(stiff, attacker) {
    this.clearInputBuffer();
    this.lockOn = false; this.sprinting = false; this.vel.set(0, 0, 0);
    this.comboStep = -1; this.dodgeChain = 0;
    if (this.ctl) this.ctl.noGravity = false;
    const D = this.act.die;
    const clip = stiff >= 8 ? D.knockdown : stiff >= 3 ? D.heavy : this.dirKey(attacker) === "b" ? D.B : D.F;
    this.state = "dead"; this.action = null;
    this.ch.play(clip, { fade: 0.1, loop: false });
    this.game.debugLog({ ev: "playerDeath", clip });
    this.opponent.onKilledPlayer?.();
    this.game.onPlayerDefeated();
  }
}

/** comboWindow whitelist / blacklist test for the next skill id */
function allowed(cw, skill) {
  if (cw.whitelist?.length) return cw.whitelist.map(String).includes(String(skill));
  if (cw.blacklist?.length) return !cw.blacklist.map(String).includes(String(skill));
  return true;
}

/**
 * Effect ids a landed hit window applies: its EffectIDList plus the BANS_GSSweepCheck EffectsWithCondition_Before groups
 * that only need a living target (Target UnitState != Dead). The exporter put just the first list into `event.effects`;
 * the CostAttr 法宝 / 精魄 energy rows sit in the conditional group (ComboA_q1: 1080192 / 1080193). `ch` is the attacker
 * whose current montage produced `event` (cached on the event).
 */
export function landedEffectIds(ch, event) {
  if (event._landed) return event._landed;
  const meta = ch.cur?.meta;
  if (!meta?.events?.includes(event)) return event.effects || [];
  const ids = [...(event.effects || [])];
  for (const g of meta.notifies?.[event.notify]?.props?.EffectsWithCondition_Before || []) {
    const c = g.Conditions || [];
    if (g.UnitType === "DetectedUnitType::Target" && !g.IsReverseCondition && c.length === 1 && c[0].bReverseCondition &&
        c[0].DetectedElementType === "DetectedElementType::UnitState" && c[0].UnitState === "EBGUUnitState::Dead") ids.push(...(g.EffectIDList || []));
  }
  return (event._landed = ids);
}

/** focus gain for a landed hit window: single entry -> every window; several -> matched by the effect id's last
 * digit (q4: 1080491 (+3) <-> 1080401/1080411, 1080492 (+13) <-> 1080402) [INFERENCE, CombatData] */
function focusGainFor(spec, dmgId) {
  const g = spec.focusGain || [];
  if (!g.length) return 0;
  if (g.length === 1) return g[0].value;
  const d = String(dmgId).slice(-1);
  return g.find((x) => String(x.effect).slice(-1) === d)?.value ?? 0;
}

function curveAt(pts, x) {
  if (!pts?.length) return null;
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
  }
  return pts[pts.length - 1][1];
}
