// 法宝 定风珠 (EquipFaBaoAttrDesc 19002, skill 10992 AM_wukong_dingfengzhu_02, key T):
// Qi energy (max 100) fills on landed hits via CostAttr(type 8) rows in player.json fabao.energyGainByEffect.
// Casting unleashes a 25 m wind-suppressing shockwave at 0.833 s (destroying enemy projectiles, breaking super armor &
// stone guard to force Tiger Vanguard into heavy stiff 4 stagger) and grants Buff 10141 (+48% damage reduction for 20 s).
import * as THREE from "three";
import { tr } from "./i18n.js";
import { landedEffectIds } from "./player.js";

const KEY = "KeyT";
const _p = new THREE.Vector3();

class Fabao {
  constructor(game) {
    this.game = game;
    this.F = game.assets.files.playerData.fabao;
    this.energy = this.F?.castEnergy ?? 100;
    this.activeLeft = 0;
    this.fired = false;
  }

  attach(p) {
    this.p = p;
    const g = this.game;
    if (!this.F) return;
    g.hud.addSlot("fabao", { key: "T", label: "定风", labelEn: "Wind", order: 55, code: KEY });
    g.hud.addGauge("fabao", { label: "元气", labelEn: "Vessel", color: "#d8b56a" });
    g.fabao = this;
    const dbg = typeof window !== "undefined" && window.__WK_DEBUG__;
    if (dbg) dbg.fabao = {
      state: () => ({ energy: +this.energy.toFixed(2), max: this.F.castEnergy, activeLeft: +this.activeLeft.toFixed(2) }),
      setEnergy: (v) => { this.energy = Math.max(0, Math.min(this.F.castEnergy, v)); },
      cast: () => p.press("fabao:cast"),
    };
  }

  reset() {
    if (!this.F) return;
    this.energy = this.F.castEnergy; // shrine rest refills FaBao Qi
    this.activeLeft = 0;
    this.fired = false;
  }

  get wukong() { return !this.p.form || this.p.form === "wukong"; }
  owns(name) { return name === "fabao:cast"; }
  bufferable() { return true; }

  canInterrupt(name, A) {
    const p = this.p, ch = p.ch;
    if (p.isBeatback() || A.kind === "fabao:cast" || A.kind?.startsWith("spirit:") || A.kind?.startsWith("bianhua:")) return false;
    if (!p.inAttackState()) return true;
    return ch.inEvent("itemWindow") || ch.inEvent("magicWindow") || ch.inEvent("dodgeWindow") || ch.inEvent("comboWindow");
  }

  start() {
    const p = this.p, g = this.game, F = this.F;
    if (!F || !this.wukong || g.transform?.busy || g.spirit?.busy) return false;
    if (this.energy < F.castEnergy) { g.hud.toast(tr("元气未满", "Qi Not Full"), 0.8); return false; }
    if (!p.ctl.grounded) return false;
    if (!p.ch.has(F.clip)) return false;
    p.sprinting = false;
    const target = p.aimAtStart(p.inputDir(), F.skill);
    if (!p.playAction("fabao:cast", F.clip, { skill: F.skill, spec: { skill: F.skill }, target, fade: 0.08 })) return false;
    this.fired = false; // the Qi is spent at BANS_GSFaBaoCastSucceed (resolveHits): a cast cancelled before keeps it
    g.debugLog({ ev: "fabaoCast", skill: F.skill, clip: F.clip });
    return true;
  }

  update(dt, active) {
    const F = this.F, g = this.game, p = this.p;
    if (!F) return;
    if (this.activeLeft > 0) this.activeLeft = Math.max(0, this.activeLeft - dt);
    if (active && this.wukong && g.input.wasPressed(KEY)) p.press("fabao:cast");
    const frac = this.energy / F.castEnergy;
    g.hud.setSlot("fabao", {
      cd: this.activeLeft > 0 ? 0 : 1 - frac,
      ready: frac >= 1 && this.wukong && !g.transform?.busy && !g.spirit?.busy,
      active: this.activeLeft > 0,
      text: this.activeLeft > 0 ? `${Math.ceil(this.activeLeft)}` : "",
    });
    g.hud.setGauge("fabao", frac, true);
  }

  resolveHits() {
    const F = this.F, p = this.p, g = this.game;
    if (!F || p.state !== "action" || p.action?.kind !== "fabao:cast") return;
    // BANS_GSFaBaoCastSucceed & SweepCheck at 0.8333s (25m sphere on hand_l)
    if (!this.fired && p.ch.clipTime >= 0.833) {
      this.fired = true;
      this.energy = 0;
      this.activeLeft = F.durationSec;
      p.fabaoDmgDefUntil = p.time + F.durationSec; // Buff 10141: +4800 DmgDefBase (+48% DR) for 20s

      const center = p.ch.bonePos("hand_l", _p) || _p.copy(p.ch.position).setY(p.ch.position.y + 1.4);
      // CanHitBackBullet: destroy all active enemy wind blades & tornadoes within 25 m
      if (g.hazards?.list) {
        for (const h of g.hazards.list) if (!h.dead && h.pos.distanceTo(center) <= 25) h.dead = true;
      }
      g.vfx?.burst("NG_WuKong_DingShen_BaoFa", center, 1.8); // system registered by spells.js (recipe spellsDingBaoFa)
      g.vfx?.shake("Middle", null);

      const boss = p.opponent ?? g.boss;
      if (boss?.alive && p.bossDist() <= 25) {
        const eff = F.spec?.damage?.["1099201"] || { type: "damage", damageMult: 1.0, flatDamage: 0, hitWeight: 5, armorBreak: 1000, damageType: 0, element: 0 };
        const res = boss.receiveHit(p, eff, boss.lockPoint(), { effectId: "1099201", skill: F.skill, forceStiff: true });
        if (res) {
          g.audio?.hit(p, boss, { point: boss.lockPoint() }, res);
          g.vfx?.hit("staff", boss.lockPoint(), { heavy: true, surface: res.surface, from: p.ch.position });
        }
        g.debugLog({ ev: "fabaoHit", dmg: res?.damage ?? 0, bossClip: boss.ch.clipName });
      }
    }
  }

  onHitLanded(h) {
    const F = this.F;
    if (!F || !this.wukong || this.p.action?.kind === "fabao:cast") return;
    const G = F.energyGainByEffect || {};
    let gain = 0;
    for (const id of landedEffectIds(this.p.ch, h.event)) gain += G[String(id)] ?? 0;
    if (gain > 0) this.energy = Math.min(F.castEnergy, this.energy + gain);
  }
}

export const makeFabao = (game) => new Fabao(game);
