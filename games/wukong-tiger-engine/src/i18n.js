// Bilingual localization (中文 / English) for Black Myth: Wukong — Tiger Vanguard.
// Defaults to "zh" in headless Node tests; in browsers honors `?lang=zh|en`, localStorage("wk-lang"), or navigator.language,
// and supports zero-reload live switching at any time (loading screen button, HUD button, touch bar, or KeyL).

const listeners = new Set();

function detectInitialLang() {
  if (typeof window === "undefined") return "zh";
  try {
    const q = new URLSearchParams(location.search).get("lang");
    if (q === "en" || q === "zh") return q;
    const saved = localStorage.getItem("wk-lang");
    if (saved === "en" || saved === "zh") return saved;
  } catch { /* ignore storage errors */ }
  const nav = (typeof navigator !== "undefined" && (navigator.language || navigator.languages?.[0])) || "zh";
  return /^zh/i.test(nav) ? "zh" : "en";
}

let currentLang = detectInitialLang();

export function getLang() { return currentLang; }
export function isEn() { return currentLang === "en"; }

export function setLang(next) {
  const norm = next === "en" ? "en" : "zh";
  if (norm === currentLang) {
    applyDomI18n();
    return currentLang;
  }
  currentLang = norm;
  if (typeof window !== "undefined") {
    try { localStorage.setItem("wk-lang", norm); } catch { /* ignore */ }
  }
  applyDomI18n();
  for (const fn of listeners) fn(currentLang);
  return currentLang;
}

export function toggleLang() {
  return setLang(currentLang === "zh" ? "en" : "zh");
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Picks `en` or `zh` value cleanly. */
export const tr = (zh, en) => (currentLang === "en" ? en : zh);

export const ASSET_LABELS = {
  zh: {
    arenaJson: "场景信息", arenaGlb: "卧虎寺", collision: "碰撞", tigerGlb: "虎先锋", tigerAnims: "虎先锋动作", stoneDecoyGlb: "石像分身",
    playerGlb: "天命人", playerAnims: "天命人动作", tigerData: "虎先锋数值", playerData: "天命人数值", vfx: "特效",
    spellsGlb: "法术动作", spellsAnims: "法术动作表", spellsData: "法术数值", audio: "音效",
    stancesGlb: "棍法动作", stancesAnims: "棍法动作表", stancesData: "棍法数值",
    bianhuaGlb: "变身动作", bianhuaAnims: "变身动作表", bianhuaData: "变身数值", formGlb: "小黄龙", formAnims: "小黄龙动作",
    formHair: "小黄龙毛发", formTailMask: "小黄龙材质",
    sheGlb: "广谋", sheAnims: "广谋动作", snakeGlb: "毒蛇", snakeAnims: "毒蛇动作",
  },
  en: {
    arenaJson: "Arena Info", arenaGlb: "Crouching Tiger Temple", collision: "Collision", tigerGlb: "Tiger Vanguard", tigerAnims: "Tiger Anims", stoneDecoyGlb: "Rock Solid Statue",
    playerGlb: "Destined One", playerAnims: "Wukong Anims", tigerData: "Tiger Combat Data", playerData: "Player Combat Data", vfx: "Niagara VFX",
    spellsGlb: "Spell Anims", spellsAnims: "Spell Timelines", spellsData: "Spell Data", audio: "Wwise Audio",
    stancesGlb: "Stance Anims", stancesAnims: "Stance Timelines", stancesData: "Stance Data",
    bianhuaGlb: "Transform Anims", bianhuaAnims: "Transform Timelines", bianhuaData: "Transform Data", formGlb: "Yellow Loong", formAnims: "Yellow Loong Anims",
    formHair: "Yellow Loong Hair", formTailMask: "Yellow Loong Mask",
    sheGlb: "Guangmou", sheAnims: "Guangmou Anims", snakeGlb: "Viper Summon", snakeAnims: "Viper Anims",
  },
};

export const STANCE_SHORT = {
  zh: { smash: "劈", pillar: "立", thrust: "戳", 0: "劈", 1: "立", 2: "戳" },
  en: { smash: "Smash", pillar: "Pillar", thrust: "Thrust", 0: "Smash", 1: "Pillar", 2: "Thrust" },
};

export const TIGER_SUBTITLES_EN = {
  "202201": "Puny monkey... barely a mouthful to line my belly!",
  "202202": "Cheap little parlour tricks! Come out and face me!",
  "202203": "Hah! Got some bite in you!",
};

const HELP_HTML = {
  zh: `
    <div><b>WASD</b> 移动　<b>Shift</b> 疾跑　<b>Alt</b> 慢走　<b>Ctrl</b> 跳跃　<b>空格</b> 闪身</div>
    <div><b>左键</b> 轻棍（空中跳轻踏头）　<b>右键</b> 重棍（按住蓄力 / 空中跳劈）　<b>V</b> 棍花</div>
    <div><b>Z / X / C</b> 劈棍 / 立棍 / 戳棍　连击中 <b>右键</b>：识破 / 风云转 / 退寸进尺</div>
    <div><b>1</b> 定身法　<b>2</b> 聚形散气（隐身地面/空中 <b>左键</b> 破隐）　<b>3</b> 身外身法　<b>T</b> 定风珠</div>
    <div><b>4</b> 变身·金岚（小黄龙，再按 4 变回）　<b>F</b> 精魄·广谋　<b>G</b> 见切陪练（慢放拆招）</div>
    <div><b>R</b> 喝葫芦（可续饮）　<b>中键/Q</b> 锁定　<b>M</b> 静音　<b>L</b> 中/EN　<b>H</b> 帮助</div>
  `,
  en: `
    <div><b>WASD</b> Move · <b>Shift</b> Sprint · <b>Alt</b> Walk · <b>Ctrl</b> Jump · <b>Space</b> Dodge</div>
    <div><b>LMB</b> Light Attack (Air Vault) · <b>RMB</b> Heavy (Hold Charge / Air Plunge) · <b>V</b> Staff Spin</div>
    <div><b>Z / X / C</b> Smash / Pillar / Thrust Stance · Mid-Combo <b>RMB</b>: See Through / Swirling Winds</div>
    <div><b>1</b> Immobilize · <b>2</b> Cloud Step (Ground/Air <b>LMB</b> Unveil Strike) · <b>3</b> Pluck of Many · <b>T</b> Wind Tamer</div>
    <div><b>4</b> Yellow Loong Transform (<b>4</b> again to revert) · <b>F</b> Guangmou Spirit · <b>G</b> Combat Coach</div>
    <div><b>R</b> Gourd (Double Sip) · <b>MMB / Q</b> Lock-On · <b>M</b> Mute · <b>L</b> 中文/EN · <b>H</b> Toggle Help</div>
  `,
};

const PICK_HTML = {
  zh: `
    <p>在线资源暂时无法加载。你也可以选择本机的 <code>assets</code> 文件夹继续，要求见 <a href="https://github.com/anxiangsir/wukong-tiger-engine#资源准备" target="_blank" rel="noopener">README</a>。</p>
    <p>浏览器问是否「上传」时选确定：文件只在本机浏览器里读取，不会发到任何服务器。</p>
    <label>选择资源文件夹<input type="file" webkitdirectory multiple hidden></label>
  `,
  en: `
    <p>Remote assets could not be reached. You can pick your local <code>assets</code> folder to play offline — see <a href="https://github.com/anxiangsir/wukong-tiger-engine#readme" target="_blank" rel="noopener">README</a>.</p>
    <p>Files are read strictly inside your local browser and are never uploaded anywhere.</p>
    <label>Select Assets Folder<input type="file" webkitdirectory multiple hidden></label>
  `,
};

export function applyDomI18n() {
  if (typeof document === "undefined") return;
  const en = currentLang === "en";
  document.documentElement.lang = en ? "en" : "zh-CN";
  document.title = en ? "Black Myth: Wukong · Tiger Vanguard" : "黑神话：悟空 · 虎先锋";

  const setTxt = (sel, zh, enStr) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = en ? enStr : zh;
  };

  setTxt("#loading .title", "黑神话：悟空", "BLACK MYTH: WUKONG");
  setTxt("#loading .subtitle", "第二回 · 卧虎寺 · 虎先锋", "Chapter II · Crouching Tiger Temple · Tiger Vanguard");
  setTxt("#load-quality [data-quality='low'] b", "低画质", "Low Quality");
  setTxt("#load-quality [data-quality='low'] span", "约 83 MiB　手机、移动网络", "~83 MiB · Mobile & Wi-Fi");
  setTxt("#load-quality [data-quality='high'] b", "高画质", "High Quality");
  setTxt("#load-quality [data-quality='high'] span", "约 454 MiB　全分辨率贴图，建议电脑", "~454 MiB · Full-Res KTX2, Desktop GPU");
  setTxt("#load-hint", "低画质约 83 MiB，高画质约 454 MiB，建议连接 Wi-Fi；请横屏游玩", "Low ~83 MiB, High ~454 MiB (Wi-Fi recommended); play in landscape");
  setTxt("#load-start", "点击开始", "CLICK TO START");

  const pickEl = document.querySelector("#load-pick");
  if (pickEl && !pickEl.querySelector("input")?.files?.length) {
    // Preserve bound listener only if not actively mid-pick
    const lbl = pickEl.querySelector("label");
    const ps = pickEl.querySelectorAll("p");
    if (ps[0] && ps[1] && lbl) {
      ps[0].innerHTML = en
        ? `Remote assets could not be reached. You can pick your local <code>assets</code> folder to play — see <a href="https://github.com/anxiangsir/wukong-tiger-engine#readme" target="_blank" rel="noopener">README</a>.`
        : `在线资源暂时无法加载。你也可以选择本机的 <code>assets</code> 文件夹继续，要求见 <a href="https://github.com/anxiangsir/wukong-tiger-engine#资源准备" target="_blank" rel="noopener">README</a>。`;
      ps[1].textContent = en
        ? "Files are read strictly inside your local browser and are never uploaded anywhere."
        : "浏览器问是否「上传」时选确定：文件只在本机浏览器里读取，不会发到任何服务器。";
      const inp = lbl.querySelector("input");
      lbl.textContent = en ? "Select Assets Folder" : "选择资源文件夹";
      if (inp) lbl.appendChild(inp);
    }
  }

  setTxt("#boss-name", "虎先锋", "TIGER VANGUARD");
  setTxt("#gourd .icon", "葫", "G");
  setTxt("#t-light", "轻棍", "Light");
  setTxt("#t-heavy", "重棍", "Heavy");
  setTxt("#t-dodge", "闪身", "Dodge");
  setTxt("#t-jump", "跳跃", "Jump");
  setTxt("#t-lock", "锁定", "Lock");
  setTxt("#t-sys [data-code='KeyG']", "陪练", "Coach");
  setTxt("#t-sys [data-code='KeyM']", "静音", "Mute");
  setTxt("#t-sys [data-action='fullscreen']", "全屏", "Full");

  const helpEl = document.querySelector("#help");
  if (helpEl) helpEl.innerHTML = HELP_HTML[currentLang];

  const endHint = document.querySelector("#endscreen .hint");
  if (endHint) {
    endHint.innerHTML = en
      ? `<span class="kbd">Press Enter or </span>Click to Retry`
      : `<span class="kbd">按 Enter 或</span>点击 重新挑战`;
  }
  const endEl = document.querySelector("#endscreen");
  if (endEl && (endEl.classList.contains("victory") || endEl.classList.contains("defeat"))) {
    const win = endEl.classList.contains("victory");
    setTxt("#endscreen .big", win ? "得胜" : "身死", win ? "VICTORY" : "DEFEATED");
    setTxt("#endscreen .small", win ? "虎先锋　已被击败" : "败于 虎先锋 之手", win ? "Tiger Vanguard Vanquished" : "Felled by Tiger Vanguard");
  }

  setTxt("#rotate .big", "请横屏", "ROTATE DEVICE");
  const rotSub = document.querySelector("#rotate div:nth-child(2)");
  if (rotSub) rotSub.textContent = en ? "Turn your phone sideways to continue" : "将手机横过来继续战斗";

  for (const btn of document.querySelectorAll("[data-lang-toggle]")) {
    btn.textContent = en ? "中文" : "EN";
    btn.title = en ? "切换为中文 (L)" : "Switch to English (L)";
  }
}
