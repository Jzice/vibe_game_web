// 虎先锋 · 见切陪练 / Combat Coach (powered by 3a/coach CoachEngine + CoachOverlay, bilingual zh/en).
import { CoachEngine, CoachOverlay } from "3a/coach";
import { getLang, isEn, onLangChange, tr } from "./i18n.js";

const MOVE_CATALOG = {
  zh: {
    "202201": { name: "猛虎四连拳", intro: "拳拳紧逼，看准挥臂落点连续闪身，收尾重拳后可反打三棍" },
    "202202": { name: "铜头铁臂 · 化石金身", intro: "金身弹刀！切莫贪棍，有定风珠按 T 直接震碎金身，或拉开距离等其散去" },
    "202203": { name: "腾空重劈", intro: "高高跃起蓄势下砸，等虎身下坠瞬间向侧方精准闪身或劈棍识破" },
    "202204": { name: "拔刀快慢斩", intro: "招牌快慢刀！压低刀身蓄力，见白光出鞘瞬间按空格闪身或右键识破" },
    "202205": { name: "转身横扫", intro: "借势回身大范围挥砍，贴身向刀锋来向闪身可触发完美闪避" },
    "202206": { name: "血池虎啸", intro: "仰天怒吼震起气浪，看准挺胸张口瞬间闪身规避音波硬直" },
    "202207": { name: "旋风连斩", intro: "双臂轮转多段刀风，顺节奏连续闪身切勿提前抢棍" },
    "202208": { name: "蹬地突刺", intro: "压身蓄势直线猛扑，在其离地突进瞬间侧闪" },
    "202209": { name: "妖王怒吼", intro: "初入血池威慑咆哮，靠近时注意规避吼叫气浪" },
    "202212": { name: "化石遁形 · 奇袭", intro: "化作石像隐去真身，紧盯血池波纹与黑影掠来瞬间闪身！" },
    "202213": { name: "重刀三连劈", intro: "大开大合三连重刀，最后一击滞空极长，切忌早闪" },
    "202215": { name: "血刃风暴", intro: "挥刀激起多道血刃，侧向连续闪身绕后反击" },
    "202231": { name: "横刀垫步斩", intro: "垫步欺身快刀，出刀极快，见抬手即刻闪身" },
    "202240": { name: "化石冲拳", intro: "石像留影真身绕背猛击，听风辨位果断闪避" },
    "202246": { name: "横刀格挡", intro: "横刀护胸带弹反判定，停手观察或用重棍/法宝破防" },
    "202275": { name: "远程血月斩", intro: "挥刀劈出高速血色刀气，横向疾跑或迎面精准闪身" },
    "202297": { name: "狂暴连环斩", intro: "残血狂攻连段，稳住节奏逐段闪身，等收刀硬直再出手" },
    "202298": { name: "腾跃双连砸", intro: "连环跃击震地，注意落地二段冲击" },
  },
  en: {
    "202201": { name: "Four-Fist Flurry", intro: "Relentless 4-punch rush — dodge each swing in rhythm, then punish after the heavy finisher." },
    "202202": { name: "Rock Solid Stance", intro: "Stone form deflects light attacks! Press T (Wind Tamer) to shatter it, or wait it out." },
    "202203": { name: "Skyward Plunge Cleave", intro: "High aerial leap — hold your nerve and dodge as he plummets toward the blood pool." },
    "202204": { name: "Delayed Unsheathe Slash", intro: "Signature delayed draw! Wait for the white glint at the scabbard, then press Space or See Through." },
    "202205": { name: "Spinning Wide Sweep", intro: "Wide turnaround slash — dodge into the blade arc for a Perfect Dodge." },
    "202206": { name: "Blood-Pool Roar", intro: "Shockwave roar — dodge right as he throws his chest forward to avoid the stun wave." },
    "202207": { name: "Whirlwind Blade Dance", intro: "Multi-hit spinning slashes — chain dodges cleanly before counter-attacking." },
    "202208": { name: "Crouching Tiger Lunge", intro: "Coiled forward pounce — sidestep the instant his paws leave the floor." },
    "202209": { name: "Yaoguai King's Roar", intro: "Opening intimidation roar — dodge the shockwave if standing close." },
    "202212": { name: "Rock Solid Vanish Strike", intro: "Leaves a stone statue and strikes unseen — watch the blood ripples and dodge the shadow!" },
    "202213": { name: "Triple Heavy Cleave", intro: "Three heavy cleaves with a long delayed aerial 3rd slam — do not dodge early." },
    "202215": { name: "Blood-Gale Blades", intro: "Sends blood crescents across the arena — strafe and dodge diagonally." },
    "202231": { name: "Quick Step Cut", intro: "Fast advancing slash — dodge immediately on startup." },
    "202240": { name: "Phantom Stone Fist", intro: "Feints with a stone decoy and strikes from behind — dodge on the rush cue." },
    "202246": { name: "Blade Parry Stance", intro: "Active parry window — hold off light spam or shatter with Wind Tamer." },
    "202275": { name: "Blood Crescent Wave", intro: "Long-range blood blade projectile — sprint sideways or Perfect Dodge through it." },
    "202297": { name: "Frenzied Rampage", intro: "Low-HP berserk combo — dodge every beat and punish the long recovery." },
    "202298": { name: "Double Leap Slam", intro: "Two consecutive jumping slams — watch the landing shockwave." },
  },
};

const GLYPHS = {
  zh: { Space: "空格", Mouse0: "左键", Mouse2: "右键", KeyT: "T", Digit1: "1", Digit2: "2", Digit3: "3", Digit4: "4", KeyR: "R", ControlLeft: "Ctrl" },
  en: { Space: "Space", Mouse0: "LMB", Mouse2: "RMB", KeyT: "T", Digit1: "1", Digit2: "2", Digit3: "3", Digit4: "4", KeyR: "R", ControlLeft: "Ctrl" },
};

const LABELS = {
  zh: {
    defaultTarget: "虎先锋",
    wrongKey: "误按",
    dodged: "完美化解",
    hitTaken: "受击",
    counterHits: (n) => ` · 反击 x${n}`,
    punishHits: (n) => `追击 x${n}`,
    punishDamage: (dmg) => `反打 (-${Math.round(dmg)})`,
    punishMissed: "错失反击",
    summaryTitle: "见切陪练战报",
    summaryWrong: (n) => ` · 误按 ${n}`,
    summaryBody: ({ rate, dodged, dodges, punishHits, maxCombo }) =>
      `化解率 <b>${rate}%</b> (${dodged}/${dodges}) · 反击命中 <b>${punishHits}</b> · 最高连段 <b>x${maxCombo}</b>`,
  },
  en: {
    defaultTarget: "Tiger Vanguard",
    wrongKey: "EARLY",
    dodged: "DODGED",
    hitTaken: "HIT",
    counterHits: (n) => ` · Counter x${n}`,
    punishHits: (n) => `Punish x${n}`,
    punishDamage: (dmg) => `Punished (-${Math.round(dmg)})`,
    punishMissed: "Missed Punish",
    summaryTitle: "Combat Coach Summary",
    summaryWrong: (n) => ` · Early ${n}`,
    summaryBody: ({ rate, dodged, dodges, punishHits, maxCombo }) =>
      `Dodge rate <b>${rate}%</b> (${dodged}/${dodges}) · Counter hits <b>${punishHits}</b> · Max combo <b>x${maxCombo}</b>`,
  },
};

const OVERLAY_LABELS = {
  zh: {
    captionTag: "招式拆解 · 见切陪练",
    badge: "陪练 [G]",
    idleTitle: (name) => `观察${name}起手架势…`,
    idleSlowHint: "慢放拆招已开启：看清快慢刀前摇，窗口前自动恢复原速",
    idleHint: "等待下一招起手提示（按 G 切换慢放 / 原速 / 关闭）",
  },
  en: {
    captionTag: "MOVE BREAKDOWN · COMBAT COACH",
    badge: "COACH [G]",
    idleTitle: (name) => `Read ${name}'s startup telegraph…`,
    idleSlowHint: "Link-Time active: slows wind-up, restores 1.0x speed right before impact",
    idleHint: "Waiting for next move cue (Press G to cycle Slow / 1.0x / Off)",
  },
};

const COACH_ACTION_KEYS = new Set(["Space"]);

export function predictMontageWorldTime(ch, targetClipTime, nowWorld, worldTimeScale = 1) {
  const c = ch?.cur;
  if (!c || targetClipTime <= c.time) return nowWorld;
  const step = 1 / 120;
  let t = c.time;
  let acc = 0;
  const baseSpeed = Math.max(c.speed || 1, 0.05) * Math.max(worldTimeScale || 1, 0.05);
  while (t < targetClipTime) {
    const dt = Math.min(step, targetClipTime - t);
    const rate = Math.max(ch.rateAt(t + dt * 0.5), 0.05);
    acc += dt / (baseSpeed * rate);
    t += dt;
  }
  return nowWorld + acc;
}

export function extractComboHitBeats(ch, nowWorld, worldTimeScale = 1) {
  const c = ch?.cur;
  if (!c?.meta?.events) return [];
  const sec = c.sections?.[c.secIdx];
  const maxClipT = sec && !sec.next ? Math.min(sec.end, c.duration) : c.duration;
  const hits = c.meta.events
    .filter((e) => e.type === "hit" && e.start >= c.time - 0.02 && e.start <= maxClipT)
    .sort((a, b) => a.start - b.start);
  const beats = [];
  for (const h of hits) {
    const atWorld = predictMontageWorldTime(ch, h.start, nowWorld, worldTimeScale);
    const prev = beats[beats.length - 1];
    if (prev && atWorld - prev.impactAt < 0.22) continue;
    beats.push({ clipStart: h.start, impactAt: atWorld });
    if (beats.length >= 4) break;
  }
  return beats;
}

export function createTigerCoach(game, { mountDom = typeof document !== "undefined" } = {}) {
  let lastSkillStamp = -1;
  let lastStonePromptAt = -99;
  let mode = "off"; // "off" | "slow" | "normal"

  const coach = new CoachEngine({
    now: () => game.simTime,
    isPlaying: () => game.state === "fight",
    playerHp: () => game.player?.hp ?? 0,
    targetHp: () => game.boss?.hp ?? 0,
    enabled: false,
    linkTime: true,
    glyphs: GLYPHS[getLang()],
    labels: LABELS[getLang()],
    actionKeys: COACH_ACTION_KEYS,
    createScript: (ctx) => ({
      name: tr("虎先锋", "Tiger Vanguard"),
      reset() {
        lastSkillStamp = -1;
        lastStonePromptAt = -99;
      },
      update() {
        const b = game.boss, p = game.player;
        if (!b?.alive || !p?.alive || !b.aware) return;
        const cat = MOVE_CATALOG[getLang()];

        if (b.hasBuff("202202") && game.simTime - lastStonePromptAt > 6.0 && !ctx.current) {
          lastStonePromptAt = game.simTime;
          const hasFabao = !!game.fabao?.ready;
          ctx.announce({ key: "buff:202202", name: cat["202202"].name, intro: cat["202202"].intro, slow: hasFabao });
          if (hasFabao) {
            ctx.show({
              kind: "202202",
              title: tr("铜头铁臂 · 定风破金身", "Rock Solid · Shatter with Wind Tamer"),
              hint: tr("趁石化金身按 T 祭出定风珠，直接震碎金身打出大硬直！", "Press T to unleash Wind Tamer and shatter Rock Solid into a heavy stagger!"),
              type: "punish",
              steps: [{ key: "KeyT", label: tr("定风珠破防", "Wind Tamer"), at: ctx.now + 0.45, early: ctx.now + 0.05, late: ctx.now + 1.4 }],
              endsAt: ctx.now + 1.8,
            });
            return;
          }
        }

        if (b.state !== "skill" || !b.skill || b.skill.reaction || !b.ch?.cur) return;
        const stamp = b.ch.cur.stamp;
        if (stamp === lastSkillStamp) return;

        const dist = Math.hypot(b.ch.position.x - p.ch.position.x, b.ch.position.z - p.ch.position.z);
        if (dist > 22) return;

        const beats = extractComboHitBeats(b.ch, ctx.now, b.timeScale || 1);
        if (!beats.length) return;
        const firstWait = beats[0].impactAt - ctx.now;
        if (firstWait > 2.6 || firstWait < 0.08) return;

        lastSkillStamp = stamp;
        const sid = String(b.skill.id);
        const info = cat[sid] || {
          name: tr(`虎先锋 · 招式 ${sid}`, `Tiger Vanguard · Skill ${sid}`),
          intro: tr("看准刀拳落点前一瞬按空格精准闪身", "Press Space right before impact for a Perfect Dodge"),
        };
        ctx.announce({ key: `skill:${sid}`, name: info.name, intro: info.intro });

        const canSeeThrough = (!p.form || p.form === "wukong") && p.focusPips >= 1 && p.state === "action" && p.action?.kind === "light";
        const steps = beats.map((bt, idx) => {
          const sweet = Math.max(ctx.now + 0.04, bt.impactAt - 0.07);
          const early = Math.max(ctx.now + 0.01, bt.impactAt - 0.24);
          const late = bt.impactAt + 0.05;
          const keys = idx === 0 && canSeeThrough ? ["Space", "Mouse2"] : "Space";
          const label = beats.length > 1
            ? tr(`第 ${idx + 1} 段闪身`, `Beat ${idx + 1} Dodge`)
            : (canSeeThrough ? tr("精准闪身 / 识破", "Dodge / See Through") : tr("精准闪身", "Perfect Dodge"));
          return { key: keys, label, at: sweet, early, late };
        });
        const lastBeat = beats[beats.length - 1];
        ctx.show({
          kind: sid,
          title: info.name,
          hint: beats.length > 1
            ? tr(`共 ${beats.length} 段攻击判定，跟随光标落入黄区依次按空格闪身`, `${beats.length}-hit sequence — press Space as the cursor crosses each gold mark`)
            : info.intro,
          type: "dodge",
          counter: true,
          steps,
          endsAt: lastBeat.impactAt + 0.45,
        });
      },
    }),
  });

  const overlay = mountDom && typeof document !== "undefined"
    ? new CoachOverlay(coach, { container: document.body, labels: OVERLAY_LABELS[getLang()] })
    : null;

  const unsubLang = onLangChange((lang) => {
    coach.glyphs = { ...GLYPHS[lang] };
    coach.labels = { ...LABELS[lang] };
    coach.targetName = isEn() ? "Tiger Vanguard" : "虎先锋";
    if (overlay) {
      overlay.labels = { ...OVERLAY_LABELS[lang] };
      overlay.root.querySelector(".coach-cap-tag").textContent = overlay.labels.captionTag;
      overlay.root.querySelector(".coach-badge").textContent = overlay.labels.badge;
      overlay.render();
    }
  });

  const unsubscribe = game.input?.subscribe?.((code, isDown) => {
    if (coach.enabled) coach.onKey(code, isDown);
  });

  function setMode(next) {
    mode = next;
    if (mode === "off") coach.setEnabled(false);
    else if (mode === "slow") { coach.linkTime = true; coach.setEnabled(true); }
    else { coach.linkTime = false; coach.setEnabled(true); }
    overlay?.render();
    return mode;
  }

  function cycleMode() {
    const next = mode === "off" ? "slow" : mode === "slow" ? "normal" : "off";
    setMode(next);
    const msg = next === "slow"
      ? tr("见切陪练：慢放拆招", "Combat Coach: Slow-Mo")
      : next === "normal"
        ? tr("见切陪练：原速实战", "Combat Coach: 1.0x Speed")
        : tr("见切陪练：已关闭", "Combat Coach: Off");
    game.hud?.toast?.(msg, 1.3);
    return next;
  }

  return {
    coach,
    overlay,
    get mode() { return mode; },
    setMode,
    cycleMode,
    reset() { coach.reset(); overlay?.render(); },
    timeScale(rawDt) { return coach.timeScale(rawDt); },
    update(dt, rawDt) {
      if (game.input?.wasPressed?.("KeyG")) cycleMode();
      coach.update(dt, rawDt);
      overlay?.render();
      if (overlay && game.state !== "fight") overlay.root.classList.add("hidden"); // not over the victory / defeat screen
    },
    dispose() { unsubscribe?.(); unsubLang?.(); },
  };
}
