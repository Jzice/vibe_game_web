// 金岚 (SpellDesc 5019, key 4): the Destined One transforms into 小黄龙 (Unit_player_psd_long, ResID 19) and back.
// Data: data/bianhua.json (extract/B1Data/build_bianhua.py) — energy rules from SpellDesc.FloatParam + BUS_TransEnergyComp,
// the form moveset in the player.json schema (Player's dodge / movement / hit reactions run it), the CCG_player_psd_long
// combo graph (轻击 浮光, 重击 掠影 / 三千阳春 by 气势 level, light -> heavy guard chain), the form's buffs with their
// BrCompose rules (guard point: 22200 absorbs a hit -> 22210 + 19020 -> 19021: +100 气势 and slow motion, then 19022
// super armor) and the CostPlayerTransEnergy / IncreasePevalue / AddBuff effects of the montages' hits and triggers.
// The swap re-binds Player to the form's Character + capsule + data (Player.setForm); the Destined One's values are saved
// and restored, damage while transformed lands on the form's own HP bar. The lightning comes from the montages' Niagara
// notifies (vfx.json systems). BounceAttack (buff 19029, the light -> heavy 变招 R1_to_R2_* 0-0.9 s): a tiger melee hit
// still damages the dragon but the tiger plays that hit window's rebound montage with parry sparks + sound (Boss.rebound).
// The birth buffs' AddAttr effects last as long as the form and go into its stats (19001: DmgAdditionBase -1556, the
// game's 伤害加成 -15.56%); SwitchTransMusic (19001) plays the Loong theme in place of the boss BGM while the form lasts
// (music()). Not reproduced: buff effects other than IncreasePevalue / AddBuff / TimeScale and the collision-profile
// birth attributes.
import * as THREE from "three";
import { Character } from "./character.js";
import { CapsuleController } from "./collision.js";
import { dressLoong } from "./loong-appearance.js";
import { tr } from "./i18n.js";
import { scaleTimeAt } from "./spells.js";

const KEY = "Digit4";
const MUSIC = "EVT_music_bianshen_shenlong_play";
const rand = (a, b) => a + Math.random() * (b - a);
const _p = new THREE.Vector3();
/** ComboConditionType::PotentialEnergy operators (气势 level vs PotentialEnergyLevel) */
const PE_CMP = { ">=": (a, b) => a >= b, ">": (a, b) => a > b, "==": (a, b) => a === b, "<": (a, b) => a < b, "<=": (a, b) => a <= b };
/** EBGUAttrFloat ids (GSE.ProtobufDB) of AddAttr effects that feed the damage model -> form stat */
const ATTR_STAT = { 119: "dmgAddition", 120: "dmgDef" };

/** Destined One cast clips (trans to/from 小黄龙 + 精魄 enter/leave): one animation-only bundle, merged once */
export function ensureCastClips(game, ch) {
  const F = game.assets.files;
  if (!ch.has(F.bianhuaData.transform.cast.clip)) ch.addAnimations(F.bianhuaGlb, F.bianhuaAnims);
}

/** smoke / glow / dot layers shared by the transformation and the spirit (game Niagara material textures) */
export function ensureVfx(vfx) {
  vfx.addTextures({
    T_FluidSmoke_03_D: { file: "T_FluidSmoke_03_D.webp", flipbook: [8, 8], source: "b1/Content/00MainHZ/VFXRes/Textures/Smoke/T_FluidSmoke_03_D", material: "M_Howitzer_Smoke_Cheaper_Inst1 (NG_GYCY_SheBang_ChuXian)" },
    Glow_028: { file: "Glow_028.webp", source: "b1/Content/00MainHZ/VFXRes/Textures/Glow/Glow_028", material: "M_kuosan_01_Inst4 Tex" },
    T_Dian_01: { file: "T_Dian_01.webp", source: "b1/Content/00MainHZ/VFXRes/Textures/Glow/T_Dian_01", material: "M_Glow_Inst2 Texture (NG_GYCY_SheBang_*)" },
  });
  const L = vfx.layers;
  // gain/bright stand in for the materials' HDR emissive multipliers [INFERENCE]
  L.bhSmoke ??= vfx.addLayer("bhSmoke", "T_FluidSmoke_03_D", { blend: "normal", max: 260, gain: 2.2 });
  L.bhGlow ??= vfx.addLayer("bhGlow", "Glow_028", { blend: "additive", max: 64, gain: 1.6, bright: 2 });
  L.bhDot ??= vfx.addLayer("bhDot", "T_Dian_01", { blend: "additive", max: 256, gain: 2, bright: 2 });
  return L;
}

/** smoke puff of a transformation (GS_Trans fluid smoke / NG_wukong_HS_In) at p */
export function transSmoke(L, p, s = 1, tint = [0.75, 0.68, 0.6]) {
  for (let i = 0; i < 12 * s; i++) {
    const a = Math.random() * 6.283, r = rand(0.2, 0.9) * s, v = rand(0.8, 2.6) * s;
    L.bhSmoke.spawn(p.x + Math.cos(a) * r, p.y + rand(0.2, 2.2) * s, p.z + Math.sin(a) * r, Math.cos(a) * v, rand(0.3, 1.6), Math.sin(a) * v,
      { size: [0.9 * s, 2.6 * s], life: rand(0.7, 1.2), color: tint, alpha: 0.32, drag: 1.6, frames: 64, rotSpeed: rand(-0.8, 0.8) });
  }
  L.bhGlow.spawn(p.x, p.y + 1.2 * s, p.z, 0, 0, 0, { size: [1 * s, 5 * s], life: 0.35, color: [1, 0.85, 0.6], alpha: 0.8 });
}

/**
 * Binds `form` ({id, ch, ctl, d}) to the player at the current unit's position/facing, swapping model visibility.
 * Runtime values (hp, stamina, focus) are left to the caller. loco=false: the caller starts an action right away (forms
 * without locomotion clips, e.g. the spirit).
 */
export function swapForm(player, form, { loco = true } = {}) {
  const from = player.ch, to = form.ch;
  to.position.copy(from.position); to.setYaw(from.yaw);
  form.ctl.vy = player.ctl.vy; form.ctl.grounded = player.ctl.grounded; form.ctl.limitArea = player.ctl.limitArea;
  form.ctl.noGravity = false;
  if (player.ctl) player.ctl.noGravity = false;
  from.root.visible = false; to.root.visible = true;
  player.setForm(to, form.ctl, form.d, form.id);
  player.state = "idle"; player.action = null; player.queued = null; player.locoClip = null;
  player.armor.clear(); player.vel.set(0, 0, 0); player.sprinting = false; player.pdTimer = 0;
  if (loco) player.playLoco(player.act.idle, 0);
}

/** snapshot / restore of the per-unit runtime values */
export const saveVitals = (p) => ({ hp: p.hp, stamina: p.stamina, focus: p.focus, lastFocusGain: p.lastFocusGain, noRegen: p.noRegen, depleted: p.depleted });
export const loadVitals = (p, v) => Object.assign(p, v);

/** comboWindow whitelist / blacklist (same rule as player.js) */
function allowed(cw, skill) {
  if (cw.whitelist?.length) return cw.whitelist.map(String).includes(String(skill));
  if (cw.blacklist?.length) return !cw.blacklist.map(String).includes(String(skill));
  return true;
}

class Transform {
  constructor(game) {
    this.game = game;
    const F = game.assets.files;
    this.D = F.bianhuaData;
    this.T = this.D.transform; this.F = this.D.form;
    this.E = this.T.energy;
    this.gltf = F.formGlb; this.anims = F.formAnims;
    this.id = this.anims.id; // Player.form while transformed ("psd_long")
    this.energy = this.E.max; this.phase = "none"; this.dt = 1 / 60; this.musicOn = false;
    this.buffs = new Map(); // buffs added by effects / compose rules: id -> seconds left
    this.windowOff = null; // montage buff windows a compose rule removed: {stamp, set}
    this.scales = []; // running ScaleTimeSetting envelopes (game.timeScale returns to 1 after the last one)
  }

  // ------------------------------------------------------------------ setup
  attach(p) {
    this.p = p;
    const g = this.game;
    ensureCastClips(g, p.ch);
    this.base = { id: "wukong", ch: p.ch, ctl: p.ctl, d: p.d };
    this.cam0 = { height: g.cam.height, distance: g.cam.distance, lockDistance: g.cam.lockDistance };
    const ch = new Character(this.gltf, this.anims, this.id);
    dressLoong(ch, g.assets.files, { mobile: g.r.mobile }); // Body1 tail mask + TressFX hair, before any pose is applied
    g.stoneFx?.patchCharacter(ch, "player"); // the player forms' fade / fresnel layer, before the shader warm-up
    ch.root.visible = false;
    g.r.scene.add(ch.root);
    this.form = { id: this.id, ch, ctl: new CapsuleController(g.world, this.anims.capsule, { limitArea: false, areaLatch: true }), d: this.formData() };
    this.L = ensureVfx(g.vfx);
    g.hud.addSlot("bianhua", { key: "4", label: this.T.spell.name, labelEn: "Loong", order: 40, code: KEY });
    g.hud.addGauge("bianhua", { label: "变身", labelEn: "Might", color: "#e3b341" });
    // form HP 0 reverts instead of killing (BUS_DeadComp.CheckIsPlayerInTransState, DeadDontTransback 0); the form keeps
    // 1 HP through the invulnerable revert so nothing treats the player as dead (loadVitals replaces it at the swap)
    const die = p.die.bind(p);
    p.die = (stiff, attacker) => {
      if (!this.inForm) return die(stiff, attacker);
      p.hp = Math.max(p.hp, 1);
      return this.beginBack("hp");
    };
    g.transform = this;
    this.installDebug();
  }

  /** player.json-schema data of the form; stats from the Destined One's (FUStPlayerTransAttrDesc 19) plus the AddAttr
   * effects of the birth buffs (BUEffectAddAttr: params [attr, value], a float param overrides the value) */
  formData() {
    const F = this.F, S = this.base.d.stats, A = F.statsFromDestinedOne;
    const birth = { dmgAddition: 0, dmgDef: 0 };
    for (const id of this.T.birthBuffs) for (const e of this.T.buffs[String(id)]?.effects ?? []) {
      const stat = e.trigger === "Generation" && e.type === "AddAttr" ? ATTR_STAT[e.params[0]] : undefined;
      if (stat) birth[stat] += e.floats?.length ? e.floats[0] : e.params[1];
    }
    const stats = {
      ...S, hpMax: Math.round(S.hpMax * A.hpMul + A.hpBase), attack: S.attack * A.atkMul + A.atkBase,
      defense: S.defense * A.defMul + A.defBase, critRate: S.critRate * A.critRateMul + A.critRateBase,
      critMultiplier: S.critMultiplier * A.critMultiplierMul + A.critMultiplierBase,
      dmgAddition: S.dmgAddition * A.dmgAdditionMul + A.dmgAdditionBase + birth.dmgAddition,
      dmgDef: S.dmgDef * A.dmgDefMul + A.dmgDefBase + birth.dmgDef,
      tenacity: (S.tenacity ?? 0) * A.tenacityMul + A.tenacityBase, trueDamageRatio: A.trueDamageRatio,
    };
    return {
      resId: F.resId, stats, movement: F.movement, stamina: F.stamina, dodge: F.dodge, lightCombo: F.lightCombo, sprintLight: F.lightCombo[0],
      heavy: F.heavy, focus: F.focus, gourd: F.gourd, hitReactions: F.hitReactions, reboundClips: F.reboundClips,
    };
  }

  reset() {
    this.energy = this.E.max; // resting refills (BUS_PlayerRestComp)
    this.phase = "none"; this.buffs.clear(); this.windowOff = null; this.swapped = false;
    this.endScales();
    this.music(false, 0.3);
    if (this.form?.ch?.userData?.spearFlow) this.form.ch.userData.spearFlow.uSpearFlow.value = 0;
    if (this.inForm) this.restoreBase();
    else this.base.ch.root.visible = true; // a cast cut short by the fight's end (hidden at hideAt, never swapped)
    this.hidden = false;
  }

  /** back to the Destined One after a fight reset (Player.reset already ran on the form) */
  restoreBase() {
    const p = this.p, pos = p.ch.position.clone(), yaw = p.ch.yaw;
    swapForm(p, this.base);
    p.ch.position.copy(pos); p.ch.setYaw(yaw);
    p.hp = p.maxHp; p.stamina = p.maxStamina; p.focus = 0; p.gourdCharges = p.d.gourd.charges;
    this.applyCamera(false);
  }

  applyCamera(form) {
    const cam = this.game.cam, c = this.T.camera;
    if (!form) { Object.assign(cam, this.cam0); return; }
    // OrbitCam now uses direct UE arm lengths (7.2 m / 8.5 m); Loong CameraBoom1 / FUStPlayerCameraDesc 1989xx = 9.0–9.5 m
    cam.distance = c.armLength;
    cam.lockDistance = Math.max(this.cam0.lockDistance, c.armLength);
    cam.height = this.anims.capsule.halfHeight + 1.0;
  }

  // ------------------------------------------------------------------ module hooks
  get inForm() { return this.p.form === this.id; }
  get busy() { return this.phase !== "none" || this.inForm; }

  owns(name) {
    // the montage kinds too: their end (onActionEnd) swaps when resolveHits no longer runs (fight over mid-cast)
    if (name.startsWith("bianhua:")) return true;
    return this.inForm && (name === "light" || name === "heavy" || name === "gourd");
  }

  bufferable(name) {
    const ch = this.p.ch;
    if (name === "bianhua:toggle" || name === "gourd") return true;
    return ch.inEvent("inputBuffer") || ch.inEvent("comboWindow") || ch.inEvent("dodgeInputBuffer");
  }

  update(dt, active) {
    const g = this.game, p = this.p;
    this.dt = dt;
    if (g.state === "fight") this.tickEnergy(dt);
    // the fight's end hands the music back: the boss BGM's outro plays over the end screen, not the looping theme
    // (0.9 s = the outro's crossfade)
    else if (this.musicOn) this.music(false, 0.9);
    for (const [b, t] of this.buffs) { const left = t - dt; if (left <= 0) this.buffs.delete(b); else this.buffs.set(b, left); }
    this.updateScales();
    // born / return montages cancelled through their combo / dodge windows end the phase too
    const k = p.action?.kind;
    if (this.phase === "born" && k !== "bianhua:born") this.phase = "form";
    if (this.phase === "return" && k !== "bianhua:return") this.phase = "none";
    // EnergyEmpty (BUS_TransEnergyComp.TickEndTrans), deferred while buff 20000 (变身通用-不退出变身) is on
    if (this.energy <= 0 && this.phase === "form" && !this.hasBuff(20000)) {
      g.debugLog({ ev: "bianhuaEnd", reason: "energy" });
      this.beginBack("energy");
    }
    if (active && g.input.wasPressed(KEY)) p.press("bianhua:toggle");
    this.updateSpearFlow(dt);
    this.hud();
  }

  updateSpearFlow(dt) {
    const sf = this.form?.ch?.userData?.spearFlow;
    if (!sf) return;
    if (!this.inForm) { sf.uSpearFlow.value = 0; return; }
    const pips = this.p.focusPips;
    const goal = pips >= 3 ? 1.45 : pips === 2 ? 1.0 : pips === 1 ? 0.55 : 0;
    sf.uSpearFlow.value += (goal - sf.uSpearFlow.value) * Math.min(1, dt * 10);
    sf.uSpearTime.value += dt;
    if (pips >= 3) sf.uSpearColor.value.setRGB(3.8, 1.15, 0.32); // 3-pip 三千阳春: fiery orange-gold lightning
    else sf.uSpearColor.value.setRGB(1.3, 2.5, 3.6);             // 1–2 pip: white-hot cyan lightning
  }

  tickEnergy(dt) {
    const E = this.E;
    // BUS_TransEnergyComp: CurEnergy -= EnergyConsumeSpeed*dt while Transforming, += EnergyIncreaseSpeed*dt otherwise
    if (this.inForm) this.spendEnergy((E.drainPerSec + (this.p.sprinting ? E.sprintDrainPerSec : 0)) * dt);
    else if (this.phase === "none") this.energy = Math.min(E.max, this.energy + E.regenPerSec * dt);
  }

  spendEnergy(n) {
    if (this.inForm && n > 0) this.energy = Math.max(0, this.energy - n);
  }

  hud() {
    const h = this.game.hud, E = this.E, f = this.energy / E.max;
    h.setSlot("bianhua", { cd: this.inForm ? 0 : 1 - f, ready: this.inForm || (f >= 1 && this.p.form === "wukong"), active: this.inForm,
      text: this.inForm ? "" : `${Math.floor(this.energy)}` });
    h.setGauge("bianhua", f, true);
  }

  canInterrupt(name, A) {
    const p = this.p, ch = p.ch;
    if (A.kind?.startsWith("bianhua:") && A.kind !== "bianhua:born") return false;
    if (!p.isBeatback() && !p.inAttackState()) return true;
    if (name === "bianhua:toggle") {
      if (p.isBeatback()) return false;
      return ch.inEvent("comboWindow") || ch.inEvent("dodgeWindow") || ch.inEvent("moveWindow");
    }
    if (name === "gourd") return true;
    // the form's light/heavy go through the combo graph (start()) only, never through the built-in Destined One combo
    // path (Player.actionUpdate skips owned names): consume them when an active window allows the routed skill, else
    // keep them queued for a later window (R2_01: heavy-only window, then the light one)
    const spec = this.route(name, A);
    return !!spec && ch.activeEvents("comboWindow").some((cw) => allowed(cw, spec.skill));
  }

  start(name, dir, from) {
    const p = this.p, A = from === "action" ? p.action : null;
    if (name === "gourd") return true; // FUStPlayerTransUnitConfDesc 1900 DrinkSkillId 0: no gourd while transformed
    if (name === "bianhua:toggle") {
      if (this.inForm) return this.phase === "form" ? this.beginBack("cast") : false;
      return this.beginCast();
    }
    const spec = this.route(name, A);
    if (!spec) return false;
    const cws = A ? p.ch.activeEvents("comboWindow") : [];
    if (cws.length && !cws.some((cw) => allowed(cw, spec.skill))) return false;
    const step = this.F.lightCombo.findIndex((s) => s.skill === spec.skill);
    this.game.debugLog({ ev: "bianhuaSkill", input: name, node: this.node(A), skill: spec.skill });
    return p.startAttack(name, spec, dir, step >= 0 ? { step } : {});
  }

  /** combo-graph node of the running action: its skill when the graph has that node, else Idle */
  node(A) {
    const s = A?.spec?.skill;
    return s != null && this.F.combo[String(s)] ? String(s) : "idle";
  }

  /** CCG_player_psd_long: the first route of the node's input whose conditions all hold (buffs on, 气势 level) */
  route(input, A) {
    const pips = this.p.focusPips;
    for (const r of this.F.combo[this.node(A)]?.[input] ?? []) {
      if (r.when.every((c) => (c.buff != null ? this.hasBuff(c.buff) : PE_CMP[c.pe[0]](pips, c.pe[1])))) return this.F.skills[String(r.skill)];
    }
    return null;
  }

  onActionEnd(A) {
    if (A.kind === "bianhua:cast") {
      if (this.swapped) return true;
      if (this.game.state === "fight") { this.swapIn(); return true; }
      // the fight ended mid-cast (resolveHits stopped before swapAt): stay the Destined One, visible, no transformation
      // music over the end screen
      this.phase = "none"; this.hidden = false; this.base.ch.root.visible = true;
      return false;
    }
    if (A.kind === "bianhua:back") { if (this.inForm) this.swapOut(); return true; }
    if (A.kind === "bianhua:born") { this.phase = "form"; return false; }
    if (A.kind === "bianhua:return") { this.phase = "none"; return false; }
    return false;
  }

  // ------------------------------------------------------------------ transformation flow
  beginCast() {
    const p = this.p, g = this.game;
    if (p.form !== "wukong" || this.phase !== "none" || g.spirit?.busy) return false;
    if (this.energy < this.E.max) { g.hud.toast(tr("变身能量未满", "Might Not Full"), 0.8); return false; }
    if (!p.ctl.grounded) return false; // BUIAUseSkillByType: no BianShen while falling
    p.sprinting = false;
    if (!p.playAction("bianhua:cast", this.T.cast.clip, { fade: 0.1 })) return false;
    p.aimAtStart(p.inputDir());
    this.phase = "cast"; this.swapped = false; this.hidden = false;
    g.debugLog({ ev: "bianhuaCast", energy: this.energy });
    return true;
  }

  swapIn() {
    const p = this.p, g = this.game;
    this.swapped = true;
    this.saved = saveVitals(p);
    swapForm(p, this.form);
    p.hp = p.maxHp; // PlayerTransAttrDataInit: Hp = HpMax; born effect 2200000 RecoverAttr 151 100%
    p.stamina = p.maxStamina; p.focus = 0; p.lastFocusGain = p.time; p.noRegen = 0; p.depleted = 0;
    this.applyCamera(true);
    this.buffs.clear(); this.windowOff = null;
    p.playAction("bianhua:born", this.T.born.clip, { fade: 0.05, spec: this.T.born.spec });
    this.phase = "born";
    this.music(true, 0.5);
    // the born montage has no Niagara notify: a lightning flash marks the arrival [INFERENCE]
    g.vfx.burst("NG_LYS_Dage_Atk07_xuli_shan1", _p.copy(p.ch.position).setY(p.ch.position.y + 1.5), 1.3);
    g.vfx.shake("Middle", null);
    g.debugLog({ ev: "bianhuaIn", hp: p.hp, maxHp: p.maxHp, wukongHp: this.saved.hp });
  }

  /** reason: cast (key 4) | energy | hp */
  beginBack(reason) {
    const p = this.p;
    if (!this.inForm || this.phase === "back") return false;
    this.phase = "back"; this.backReason = reason;
    p.invulnUntil = p.time + this.T.back.swapAt; // buff 19009: ImmueDamage/Stiff until the swap
    p.sprinting = false;
    p.playAction("bianhua:back", this.T.back.clip, { fade: 0.08 });
    this.game.debugLog({ ev: "bianhuaBack", reason, energy: +this.energy.toFixed(2), formHp: p.hp });
    return true;
  }

  swapOut() {
    const p = this.p, g = this.game, E = this.E, R = this.T.wukongReturn.energy;
    if (g.stoneFx?.P) g.stoneFx.P.uFxOpacity.value = 1;
    this.music(false, 0.7);
    // BUS_TransPlayerDataBindComp attr 188: at most TransEnergyMax - EnergyMinConsume survives the return
    this.energy = Math.min(this.energy, E.capAfterReturn);
    swapForm(p, this.base);
    loadVitals(p, this.saved);
    this.applyCamera(false);
    this.buffs.clear(); this.windowOff = null;
    // effect 2200999 RecoverAttr 188 (ratio) on AM_wukong_trans_from_psd_long [INFERENCE: ratio of max]
    this.energy = Math.min(E.max, this.energy + E.max * (R.float[0] ?? 0) / 10000);
    this.phase = "return";
    p.playAction("bianhua:return", this.T.wukongReturn.clip, { fade: 0.05 });
    transSmoke(this.L, p.ch.position, 1.1);
    g.debugLog({ ev: "bianhuaOut", reason: this.backReason, hp: p.hp, energy: +this.energy.toFixed(2) });
  }

  /** SwitchTransMusic: the theme on, boss BGM ducked (fade s) / theme faded out, boss BGM back */
  music(on, fade) {
    const a = this.game.audio;
    this.musicOn = on;
    if (on) a?.post?.(MUSIC, null, "transBgm"); else a?.stop?.(MUSIC, fade);
    a?.duckBgm?.(on, fade);
  }

  // ------------------------------------------------------------------ per frame after movement (montage time is current)
  resolveHits() {
    const p = this.p, A = p.action;
    if (A?.kind === "bianhua:cast") {
      const ch = p.ch, t = ch.clipTime;
      if (!this.hidden && t >= this.T.cast.hideAt) { this.hidden = true; ch.root.visible = false; transSmoke(this.L, ch.position, 1); }
      if (!this.swapped && t >= this.T.cast.swapAt) this.swapIn();
      return;
    }
    if (A?.kind === "bianhua:back" && this.inForm) {
      // BAN_DispLibModifyMaterial: smooth 0.1s opacity fade-out right before swapOut
      const rem = this.T.back.swapAt - p.ch.clipTime;
      if (rem <= 0.1 && rem > 0 && this.game.stoneFx?.P) {
        this.game.stoneFx.P.uFxOpacity.value = Math.max(0, rem / 0.1);
      }
      if (p.ch.clipTime >= this.T.back.swapAt) this.swapOut();
    }
    if (!this.inForm) return;
    // a montage buff window starting now can complete a compose rule (169: 22211 while 19021 is on -> 19022)
    for (const e of p.ch.crossed("buff")) this.composeBuffs(e.buff);
    for (const e of p.ch.crossed("trigger")) this.applyEffect(e.effect);
  }

  /** CostPlayerTransEnergy / IncreasePevalue / AddBuff / RecoverAttr rows referenced by hits and montage triggers */
  applyEffect(id) {
    const T = this.T, k = String(id), p = this.p;
    if (T.energyEffects[k] != null) this.spendEnergy(T.energyEffects[k]);
    if (T.peEffects[k] != null) {
      const v = T.peEffects[k];
      if (v > 0) p.gainFocus(v); else p.focus = Math.max(0, p.focus + v);
    }
    if (T.buffEffects[k] != null) this.addBuff(T.buffEffects[k]);
    const h = T.healEffects[k];
    if (h?.attr === 151) p.hp = Math.min(p.maxHp, p.hp + (h.ratio ? p.maxHp * h.value / 10000 : h.value));
  }

  onHitLanded(h) {
    if (!this.inForm) return;
    for (const id of h.event.effects || []) this.applyEffect(id);
  }

  /** BeAttacked while transformed. BounceAttack (buff 19029 【龙】重击变招-弹刀: R1_to_R2_01..04 0-0.9 s) on a melee hit
   * window ({event} from Boss.resolveHits; bullets never bounce): the attacker rebounds (Boss.rebound) and the damage
   * still applies (BUS_BeAttackedComp.HandleNormalDamageEffectLogic: DoDamageLogic runs before the rebound feedback).
   * A hit absorbed by an active buff's simple states (ImmueDamage, or CommonDamageImmue against damageImmuneLevel < 1)
   * deals nothing and runs the active buffs' BeAttacked effects (GP: 22200 -> 22210) */
  receiveHit(attacker, e, point, info = {}) {
    if (!this.inForm) return undefined;
    const on = this.activeBuffs();
    if (info.event && this.stateOn(on, "BounceAttack")) attacker.rebound?.(info.event, point);
    const absorbing = [...on].filter((id) => {
      const st = this.T.buffs[String(id)]?.simpleStates || [];
      return st.includes("ImmueDamage") || (st.includes("CommonDamageImmue") && (e.damageImmuneLevel ?? 0) < 1);
    });
    if (!absorbing.length) return undefined;
    for (const id of on) for (const fx of this.T.buffs[String(id)]?.effects ?? []) if (fx.trigger === "BeAttacked") this.buffEffect(fx);
    this.game.debugLog({ ev: "bianhuaAbsorb", buffs: absorbing, clip: attacker.ch.clipName });
    return 0;
  }

  /** does an active buff (set `on`) carry simple state `name` */
  stateOn(on, name) {
    for (const id of on) if (this.T.buffs[String(id)]?.simpleStates?.includes(name)) return true;
    return false;
  }

  // ------------------------------------------------------------------ buffs (FUStBuffDesc rows of the form)
  /** a montage buff window (BANS_GSAddBuffByID) or a timed buff from an effect / compose rule */
  hasBuff(id) {
    return this.buffs.has(id) || (this.p.ch.activeEvents("buff").some((e) => e.buff === id) && !this.removed(id));
  }

  activeBuffs() {
    const on = new Set(this.buffs.keys());
    for (const e of this.p.ch.activeEvents("buff")) if (!this.removed(e.buff)) on.add(e.buff);
    return on;
  }

  removed(id) { return this.windowOff?.stamp === this.p.ch.cur?.stamp && this.windowOff.set.has(id); }

  removeBuff(id) {
    this.buffs.delete(id);
    const stamp = this.p.ch.cur?.stamp;
    if (this.windowOff?.stamp !== stamp) this.windowOff = { stamp, set: new Set() };
    this.windowOff.set.add(id);
  }

  /** adds buff `id` (duration from its row): its display (vfx.json buffDisplay: 19021 识破 -> DBC_player_long_GP), Generation
   * effects, then the compose rules it completes */
  addBuff(id) {
    const B = this.T.buffs[String(id)];
    this.buffs.set(id, B?.duration > 0 ? B.duration : Infinity);
    this.game.vfx?.buffDisplay(id, this.p.ch);
    for (const e of B?.effects ?? []) if (e.trigger === "Generation") this.buffEffect(e);
    this.composeBuffs(id);
  }

  /** the buff effect types this port runs: IncreasePevalue (气势), AddBuff, TimeScale (ScaleTimeSetting asset) */
  buffEffect(e) {
    if (e.type === "IncreasePevalue") this.p.gainFocus(e.floats?.[0] ?? 0);
    else if (e.type === "AddBuff") this.addBuff(e.params[0]);
    else if (e.type === "TimeScale") {
      const ts = e.strings.map((s) => this.T.timeScales[s]).find(Boolean);
      if (ts) this.startScale(ts);
    }
  }

  /** BrCompose (FUStBuffRuleDesc): buff `id` arriving while all `needs` are on adds `compose`; keepOld false removes `needs` */
  composeBuffs(id) {
    for (const r of this.T.buffRules) {
      if (r.buff !== id || !r.needs.every((b) => this.hasBuff(b))) continue;
      if (!r.keepOld) for (const b of r.needs) this.removeBuff(b);
      for (const b of r.compose) if (b !== id) this.addBuff(b);
      this.game.debugLog({ ev: "bianhuaBuffRule", rule: r.id, buff: id, add: r.compose });
    }
  }

  // ------------------------------------------------------------------ ScaleTimeSetting envelopes (buff TimeScale effects)
  startScale(ts) {
    this.scales.push({ t0: performance.now(), ts });
  }

  /** the slowest running envelope wins; game.timeScale returns to 1 when the last one ends (not to a value captured from
   * another running envelope, e.g. a strike hitstop) */
  updateScales() {
    if (!this.scales.length) return;
    const now = performance.now();
    let k = 1;
    this.scales = this.scales.filter((s) => {
      const v = scaleTimeAt(s.ts, (now - s.t0) / 1000);
      if (v != null) k = Math.min(k, v);
      return v != null;
    });
    this.game.timeScale = k;
  }

  endScales() {
    if (this.scales.length) this.game.timeScale = 1;
    this.scales = [];
  }

  // ------------------------------------------------------------------ debug (window.__WK_DEBUG__.bianhua)
  installDebug() {
    const dbg = window.__WK_DEBUG__;
    if (!dbg) return;
    dbg.bianhua = {
      state: () => ({ form: this.p.form, phase: this.phase, energy: +this.energy.toFixed(2), maxEnergy: this.E.max, hp: this.p.hp, maxHp: this.p.maxHp,
        wukongHp: this.inForm ? this.saved?.hp : this.p.hp, focus: this.p.focus, focusPips: this.p.focusPips, buffs: [...this.activeBuffs()],
        action: this.p.action?.kind ?? null, skill: this.p.action?.spec?.skill ?? null, clip: this.p.ch.clipName, timeScale: this.game.timeScale }),
      setEnergy: (v) => { this.energy = Math.max(0, Math.min(this.E.max, v)); },
      toggle: () => this.p.press("bianhua:toggle"),
    };
  }
}

export const makeTransform = (game) => new Transform(game);
