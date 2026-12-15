// 3a.js — Core ESM Bundle
// packages/core/EventBus.js
class EventBus {
  constructor() {
    this._map = new Map;
    this._snaps = new Map;
  }
  on(event, fn) {
    let set = this._map.get(event);
    if (!set)
      this._map.set(event, set = new Set);
    if (!set.has(fn)) {
      set.add(fn);
      this._snaps.delete(event);
    }
    return () => this.off(event, fn);
  }
  once(event, fn) {
    const wrap = (payload) => {
      this.off(event, wrap);
      fn(payload);
    };
    return this.on(event, wrap);
  }
  off(event, fn) {
    const set = this._map.get(event);
    if (!set)
      return;
    if (set.delete(fn)) {
      this._snaps.delete(event);
      if (!set.size)
        this._map.delete(event);
    }
  }
  _snapshot(event) {
    const set = this._map.get(event);
    if (!set)
      return null;
    let snap = this._snaps.get(event);
    if (!snap) {
      snap = Array.from(set);
      this._snaps.set(event, snap);
    }
    return snap;
  }
  emit(event, payload) {
    const snap = this._snapshot(event);
    if (snap) {
      for (let i = 0;i < snap.length; i++)
        snap[i](payload);
    }
    const any = this._snapshot("*");
    if (any) {
      const wrapped = { event, payload };
      for (let i = 0;i < any.length; i++)
        any[i](wrapped);
    }
  }
  clear(event) {
    if (event) {
      this._map.delete(event);
      this._snaps.delete(event);
    } else {
      this._map.clear();
      this._snaps.clear();
    }
  }
}
// packages/core/TimeScaleStack.js
function sampleCurve(keys, t) {
  if (!keys?.length)
    return 1;
  if (t <= keys[0][0])
    return keys[0][1];
  for (let i = 1;i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1];
      const [t1, v1] = keys[i];
      return v0 + (v1 - v0) * (t - t0) / Math.max(0.000001, t1 - t0);
    }
  }
  return keys[keys.length - 1][1];
}

class TimeScaleStack {
  constructor() {
    this.base = 1;
    this.channels = new Map;
    this.effects = new Map;
    this.providers = new Map;
  }
  setChannel(name, scale) {
    if (scale === 1 || scale == null)
      this.channels.delete(name);
    else
      this.channels.set(name, scale);
  }
  channel(name) {
    return this.channels.get(name) ?? 1;
  }
  setProvider(id, fn) {
    if (!fn)
      this.providers.delete(id);
    else
      this.providers.set(id, fn);
  }
  playEffect(id, spec) {
    if (!spec)
      return;
    this.effects.set(id, { id, spec, age: 0 });
  }
  cancelEffect(id) {
    this.effects.delete(id);
  }
  evaluateGlobal(rawDt) {
    let mul = this.base;
    for (const [id, fx] of this.effects) {
      fx.age += rawDt;
      const s = fx.spec;
      let k = 1;
      if (Array.isArray(s.keys)) {
        const total = s.total ?? s.keys[s.keys.length - 1][0];
        if (fx.age >= total) {
          this.effects.delete(id);
          continue;
        }
        k = sampleCurve(s.keys, fx.age);
      } else {
        const blendIn = s.blendIn ?? 0;
        const total = s.total ?? 0;
        const blendOut = s.blendOut ?? 0;
        const target = s.scale ?? 1;
        if (fx.age < blendIn && blendIn > 0) {
          k = 1 + (target - 1) * fx.age / blendIn;
        } else if (fx.age < total) {
          k = target;
        } else if (fx.age < total + blendOut && blendOut > 0) {
          k = target + (1 - target) * (fx.age - total) / blendOut;
        } else {
          this.effects.delete(id);
          continue;
        }
      }
      mul *= k;
    }
    for (const fn of this.providers.values()) {
      const v = fn(rawDt);
      if (typeof v === "number" && Number.isFinite(v))
        mul *= v;
    }
    return Math.max(0, mul);
  }
  reset() {
    this.channels.clear();
    this.effects.clear();
  }
}
// packages/core/Input.js
class Input {
  constructor(dom, {
    pointerLock = true,
    dragLook = false,
    wheelZoom = false,
    ignoreTyping = true,
    preventKeys = ["Space", "Tab"]
  } = {}) {
    this.dom = dom;
    this.keys = new Set;
    this.pressed = new Set;
    this.released = new Set;
    this.mouse = { dx: 0, dy: 0 };
    this.wheelDelta = 0;
    this.stick = { x: 0, y: 0 };
    this.locked = false;
    this.dragging = false;
    this._dragLastX = 0;
    this._dragLastY = 0;
    this.enabled = true;
    this.pointerLock = pointerLock;
    this.dragLook = dragLook;
    this.wheelZoom = wheelZoom;
    this.ignoreTyping = ignoreTyping;
    this.listeners = new Set;
    this.resetId = 0;
    const preventSet = new Set(preventKeys);
    const isTypingTarget = () => {
      if (!this.ignoreTyping || typeof document === "undefined")
        return false;
      const tag = document.activeElement?.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || !!document.activeElement?.isContentEditable;
    };
    this._onKeyDown = (e) => {
      if (isTypingTarget())
        return;
      if (e.repeat)
        return;
      if (preventSet.has(e.code))
        e.preventDefault();
      this.down(e.code);
    };
    this._onKeyUp = (e) => this.up(e.code);
    this._onBlur = () => {
      this.dragging = false;
      for (const k of [...this.keys])
        this.up(k);
    };
    this._onMouseDown = (e) => {
      if (this.ignoreTyping && typeof document !== "undefined" && document.activeElement?.blur && isTypingTarget()) {
        document.activeElement.blur();
      }
      if (this.pointerLock && !this.locked && this.enabled && dom?.requestPointerLock) {
        this.lockPointer();
      } else if (this.dragLook && e.button === 0 && this.enabled) {
        this.dragging = true;
        this._dragLastX = e.clientX;
        this._dragLastY = e.clientY;
      }
      this.down(["Mouse0", "Mouse1", "Mouse2"][e.button] || `Mouse${e.button}`);
      if (e.button === 1)
        e.preventDefault();
    };
    this._onMouseUp = (e) => {
      if (e.button === 0)
        this.dragging = false;
      this.up(["Mouse0", "Mouse1", "Mouse2"][e.button] || `Mouse${e.button}`);
    };
    this._onContextMenu = (e) => e.preventDefault();
    this._onMouseMove = (e) => {
      if (this.locked) {
        this.mouse.dx += e.movementX;
        this.mouse.dy += e.movementY;
      } else if (this.dragLook && this.dragging) {
        const dx = e.clientX - this._dragLastX;
        const dy = e.clientY - this._dragLastY;
        this._dragLastX = e.clientX;
        this._dragLastY = e.clientY;
        this.mouse.dx += dx;
        this.mouse.dy += dy;
      }
    };
    this._onWheel = (e) => {
      if (!this.wheelZoom || !this.enabled)
        return;
      e.preventDefault();
      this.wheelDelta += e.deltaY;
    };
    this._onPointerLockChange = () => {
      this.locked = document.pointerLockElement === dom;
      if (this.locked)
        this.dragging = false;
    };
    if (typeof window !== "undefined") {
      addEventListener("keydown", this._onKeyDown);
      addEventListener("keyup", this._onKeyUp);
      addEventListener("blur", this._onBlur);
      addEventListener("mouseup", this._onMouseUp);
      addEventListener("mousemove", this._onMouseMove);
    }
    if (typeof document !== "undefined") {
      document.addEventListener("pointerlockchange", this._onPointerLockChange);
    }
    if (dom?.addEventListener) {
      dom.addEventListener("mousedown", this._onMouseDown);
      dom.addEventListener("contextmenu", this._onContextMenu);
      if (this.wheelZoom)
        dom.addEventListener("wheel", this._onWheel, { passive: false });
    }
  }
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  down(code) {
    if (!this.keys.has(code)) {
      this.keys.add(code);
      this.pressed.add(code);
      for (const fn of this.listeners)
        fn(code, true);
    }
  }
  up(code) {
    if (this.keys.has(code)) {
      this.keys.delete(code);
      this.released.add(code);
      for (const fn of this.listeners)
        fn(code, false);
    }
  }
  look(dx, dy) {
    this.mouse.dx += dx;
    this.mouse.dy += dy;
  }
  setStick(x, y) {
    this.stick.x = x;
    this.stick.y = y;
  }
  held(code) {
    return this.keys.has(code);
  }
  wasPressed(code) {
    return this.pressed.has(code);
  }
  wasReleased(code) {
    return this.released.has(code);
  }
  takeMouse(out = null) {
    const dx = this.mouse.dx;
    const dy = this.mouse.dy;
    this.mouse.dx = 0;
    this.mouse.dy = 0;
    if (out) {
      out.dx = dx;
      out.dy = dy;
      return out;
    }
    return { dx, dy };
  }
  takeWheel() {
    const d = this.wheelDelta;
    this.wheelDelta = 0;
    return d;
  }
  lockPointer() {
    if (this.locked || !this.enabled || !this.dom?.requestPointerLock)
      return;
    try {
      const p = this.dom.requestPointerLock();
      if (p && typeof p.catch === "function")
        p.catch(() => {});
    } catch {}
  }
  reset() {
    for (const k of [...this.keys])
      this.up(k);
    this.pressed.clear();
    this.released.clear();
    this.mouse.dx = 0;
    this.mouse.dy = 0;
    this.wheelDelta = 0;
    this.stick.x = 0;
    this.stick.y = 0;
    this.dragging = false;
    this.resetId++;
  }
  endFrame() {
    this.pressed.clear();
    this.released.clear();
  }
  dispose() {
    if (typeof window !== "undefined") {
      removeEventListener("keydown", this._onKeyDown);
      removeEventListener("keyup", this._onKeyUp);
      removeEventListener("blur", this._onBlur);
      removeEventListener("mouseup", this._onMouseUp);
      removeEventListener("mousemove", this._onMouseMove);
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("pointerlockchange", this._onPointerLockChange);
    }
    if (this.dom?.removeEventListener) {
      this.dom.removeEventListener("mousedown", this._onMouseDown);
      this.dom.removeEventListener("contextmenu", this._onContextMenu);
      this.dom.removeEventListener("wheel", this._onWheel);
    }
  }
}
// packages/core/TouchOverlay.js
function detectTouchMode() {
  if (typeof window === "undefined")
    return false;
  const q = new URLSearchParams(location.search).get("touch");
  return q != null ? q !== "0" : matchMedia("(pointer: coarse)").matches;
}
var STICK_ZONE = 0.42;
var STICK_R = 52;
var DEAD = 0.12;
var LOOK = 3;
var SPRINT_HOLD = 250;
var HIT_PAD = 10;
var clamp = (v, a, b) => Math.max(a, Math.min(b, v));

class TouchOverlay {
  constructor(input, opts = {}) {
    this.input = input;
    this.rootSelector = opts.rootSelector ?? "#touch";
    this.hudSelector = opts.hudSelector ?? "#hud";
    this.sprintCode = opts.sprintCode ?? "ShiftLeft";
    this.layoutFn = opts.layout ?? null;
    this.el = document.querySelector(this.rootSelector);
    if (!this.el)
      return;
    this.stick = this.el.querySelector("#t-stick");
    this.knob = this.stick?.querySelector(".knob");
    this.ptrs = new Map;
    this.stickId = null;
    this.out = 0;
    this.base = { x: 0, y: 0 };
    this.idle = { x: 0, y: 0 };
    this.u = 1;
    this.dodgeHeld = false;
    this.sprint = false;
    this.safe = document.body.appendChild(document.createElement("div"));
    this.safe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;" + "inset:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
    this.portraitQuery = matchMedia("(orientation: portrait)");
    document.body.classList.add("touch");
    if (!document.fullscreenEnabled)
      this.el.querySelector("[data-action=fullscreen]")?.remove();
    this.el.addEventListener("pointerdown", (e) => this.down(e));
    addEventListener("pointermove", (e) => this.move(e));
    addEventListener("pointerup", (e) => this.up(e.pointerId, true));
    addEventListener("pointercancel", (e) => this.up(e.pointerId, false));
    for (const t of ["touchstart", "touchmove"])
      this.el.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    this.el.addEventListener("contextmenu", (e) => e.preventDefault());
    addEventListener("resize", () => this.layout());
    addEventListener("blur", () => this.releaseAll());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden)
        this.releaseAll();
    });
    this.portraitQuery.addEventListener("change", () => this.releaseAll());
    this.layout();
  }
  get portrait() {
    return this.portraitQuery?.matches ?? false;
  }
  down(e) {
    e.preventDefault();
    const { pointerId: id, clientX: x, clientY: y } = e;
    if (this.ptrs.has(id))
      return;
    const btn = this.hit(x, y);
    let p;
    if (btn)
      p = this.press(btn);
    else if (this.stickId == null && this.stick && x < innerWidth * STICK_ZONE) {
      p = { kind: "stick" };
      this.stickId = id;
      this.stickStart(x, y);
    } else
      p = { kind: "look", x, y };
    this.ptrs.set(id, p);
  }
  move(e) {
    const p = this.ptrs.get(e.pointerId);
    if (!p)
      return;
    if (p.kind === "stick")
      this.stickMove(e.clientX, e.clientY);
    else if (p.kind === "look") {
      this.input.look((e.clientX - p.x) * LOOK, (e.clientY - p.y) * LOOK);
      p.x = e.clientX;
      p.y = e.clientY;
    }
  }
  up(id, released) {
    const p = this.ptrs.get(id);
    if (!p)
      return;
    this.ptrs.delete(id);
    if (p.kind === "stick") {
      this.stickId = null;
      this.stickEnd();
      return;
    }
    if (p.kind !== "btn")
      return;
    p.el.classList.remove("pressed");
    for (const c of p.codes)
      this.input.up(c);
    if (p.dodge) {
      clearTimeout(p.timer);
      this.dodgeHeld = false;
      this.syncSprint();
    }
    if (released && p.el.dataset.action === "fullscreen")
      this.toggleFullscreen();
  }
  releaseAll() {
    if (!this.ptrs)
      return;
    for (const id of [...this.ptrs.keys()])
      this.up(id, false);
    this.setSprint(false);
  }
  hit(x, y) {
    let best = null, bestD = Infinity;
    const nodes = document.querySelectorAll(`${this.hudSelector} [data-code], ${this.hudSelector} [data-action]`);
    for (const el of nodes) {
      const r = el.getBoundingClientRect();
      if (!r.width)
        continue;
      if (x < r.left - HIT_PAD || x > r.right + HIT_PAD || y < r.top - HIT_PAD || y > r.bottom + HIT_PAD)
        continue;
      const d = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2);
      if (d < bestD) {
        best = el;
        bestD = d;
      }
    }
    return best;
  }
  press(el) {
    el.classList.add("pressed");
    const p = {
      kind: "btn",
      el,
      codes: (el.dataset.code || "").split(" ").filter(Boolean),
      dodge: "sprint" in el.dataset,
      timer: 0
    };
    for (const c of p.codes)
      this.input.down(c);
    if (p.dodge) {
      this.dodgeHeld = true;
      p.timer = setTimeout(() => this.setSprint(true), SPRINT_HOLD);
    }
    return p;
  }
  syncSprint() {
    if (this.sprint && !this.dodgeHeld && !this.out)
      this.setSprint(false);
  }
  setSprint(on) {
    if (on === this.sprint)
      return;
    this.sprint = on;
    if (on)
      this.input.down(this.sprintCode);
    else
      this.input.up(this.sprintCode);
    this.stick?.classList.toggle("sprint", on);
  }
  stickStart(x, y) {
    const R = STICK_R * this.u, s = this.safeRect();
    this.base.x = clamp(x, s.left + R, innerWidth * STICK_ZONE);
    this.base.y = clamp(y, s.top + R, s.bottom - R);
    this.stick.classList.add("active");
    this.stickMove(x, y);
  }
  stickMove(x, y) {
    const R = STICK_R * this.u;
    let dx = x - this.base.x, dy = y - this.base.y, d = Math.hypot(dx, dy);
    if (d > R) {
      this.base.x += dx * (1 - R / d);
      this.base.y += dy * (1 - R / d);
      dx *= R / d;
      dy *= R / d;
      d = R;
    }
    const m = d / R;
    this.out = m < DEAD ? 0 : (m - DEAD) / (1 - DEAD);
    if (this.out)
      this.input.setStick(dx / d * this.out, -dy / d * this.out);
    else {
      this.input.setStick(0, 0);
      this.syncSprint();
    }
    this.draw(dx, dy);
  }
  stickEnd() {
    this.out = 0;
    this.input.setStick(0, 0);
    this.base.x = this.idle.x;
    this.base.y = this.idle.y;
    this.stick.classList.remove("active");
    this.draw(0, 0);
    this.syncSprint();
  }
  draw(dx, dy) {
    if (!this.stick)
      return;
    this.stick.style.left = `${this.base.x}px`;
    this.stick.style.top = `${this.base.y}px`;
    if (this.knob)
      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  safeRect() {
    const r = this.safe.getBoundingClientRect();
    return {
      left: Math.max(r.left, 12),
      top: Math.max(r.top, 10),
      right: Math.min(r.right, innerWidth - 12),
      bottom: Math.min(r.bottom, innerHeight - 10)
    };
  }
  layout() {
    if (!this.el)
      return;
    const u = this.u = clamp(Math.min(innerWidth, innerHeight) / 400, 0.8, 1.5);
    document.documentElement.style.setProperty("--u", u.toFixed(3));
    const s = this.safeRect();
    if (this.layoutFn) {
      this.layoutFn(this, s, u);
    } else {
      const cx = s.right - 58 * u, cy = s.bottom - 58 * u;
      const put = (el, deg, r) => {
        if (!el)
          return;
        const a = deg * Math.PI / 180;
        el.style.left = `${cx + Math.cos(a) * r * u}px`;
        el.style.top = `${cy - Math.sin(a) * r * u}px`;
      };
      const $ = (q) => document.querySelector(q);
      put($("#t-light"), 0, 0);
      put($("#t-heavy"), 180, 100);
      put($("#t-item"), 135, 100);
      put($("#t-dodge"), 90, 100);
      const slots = document.querySelectorAll("#skills .slot");
      slots.forEach((el, i) => put(el, 180 - 90 * i / Math.max(1, slots.length - 1), 176));
      put($("#t-lock"), 90, 246);
    }
    this.idle.x = s.left + 96 * u;
    this.idle.y = s.bottom - 96 * u;
    if (this.stickId == null) {
      this.base.x = this.idle.x;
      this.base.y = this.idle.y;
      this.draw(0, 0);
    }
  }
  async enterFullscreen() {
    try {
      if (!document.fullscreenElement)
        await document.documentElement.requestFullscreen?.({ navigationUI: "hide" });
      await screen.orientation?.lock?.("landscape");
    } catch {}
  }
  toggleFullscreen() {
    if (document.fullscreenElement)
      document.exitFullscreen();
    else
      this.enterFullscreen();
  }
}
// packages/core/TouchKeys2D.js
function installTouchKeys2D(opts = {}) {
  if (typeof window === "undefined")
    return null;
  if (!opts.force && !window.matchMedia("(hover: none) and (pointer: coarse)").matches)
    return null;
  document.documentElement.classList.add("touch");
  const press = (code) => window.dispatchEvent(new KeyboardEvent("keydown", { code }));
  const release = (code) => window.dispatchEvent(new KeyboardEvent("keyup", { code }));
  document.addEventListener("gesturestart", (e) => e.preventDefault());
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  const buttonSelector = opts.buttonSelector || "#touch-controls [data-key]";
  for (const button of document.querySelectorAll(buttonSelector)) {
    const code = button.dataset.key;
    let pointer = null;
    button.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (pointer !== null)
        return;
      pointer = e.pointerId;
      button.setPointerCapture(e.pointerId);
      button.classList.add("pressed");
      press(code);
    });
    const up = (e) => {
      if (e.pointerId !== pointer)
        return;
      pointer = null;
      button.classList.remove("pressed");
      release(code);
    };
    button.addEventListener("pointerup", up);
    button.addEventListener("pointercancel", up);
  }
  const zone = document.getElementById(opts.zoneId || "touch-stick-zone");
  const stick = document.getElementById(opts.stickId || "touch-stick");
  const knob = document.getElementById(opts.knobId || "touch-stick-knob");
  const held = new Set;
  let stickPointer = null;
  let originX = 0;
  let originY = 0;
  function holdArrows(next) {
    for (const code of held) {
      if (!next.has(code)) {
        held.delete(code);
        release(code);
      }
    }
    for (const code of next) {
      if (!held.has(code)) {
        held.add(code);
        press(code);
      }
    }
  }
  function moveStick(e) {
    const dx = e.clientX - originX;
    const dy = e.clientY - originY;
    const radius = stick.offsetWidth / 2;
    const distance = Math.hypot(dx, dy);
    const clamp2 = distance > radius ? radius / distance : 1;
    knob.style.transform = `translate(${dx * clamp2}px, ${dy * clamp2}px)`;
    const next = new Set;
    if (distance > radius * 0.25) {
      const angle = Math.atan2(-dy, dx) * 180 / Math.PI;
      if (Math.abs(angle) < 70)
        next.add("ArrowRight");
      if (Math.abs(angle) > 110)
        next.add("ArrowLeft");
      if (angle > 30 && angle < 150)
        next.add("ArrowUp");
      if (angle < -30 && angle > -150)
        next.add("ArrowDown");
    }
    holdArrows(next);
  }
  if (zone && stick && knob) {
    zone.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (stickPointer !== null)
        return;
      stickPointer = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      const rect = zone.getBoundingClientRect();
      originX = e.clientX;
      originY = e.clientY;
      stick.style.left = `${e.clientX - rect.left}px`;
      stick.style.top = `${e.clientY - rect.top}px`;
      stick.classList.add("active");
      moveStick(e);
    });
    zone.addEventListener("pointermove", (e) => {
      if (e.pointerId === stickPointer)
        moveStick(e);
    });
    const endStick = (e) => {
      if (e.pointerId !== stickPointer)
        return;
      stickPointer = null;
      holdArrows(new Set);
      stick.classList.remove("active");
      stick.style.left = "";
      stick.style.top = "";
      knob.style.transform = "";
    };
    zone.addEventListener("pointerup", endStick);
    zone.addEventListener("pointercancel", endStick);
  }
  const pauseOverlay = opts.pauseOverlayId ? document.getElementById(opts.pauseOverlayId) : null;
  if (pauseOverlay) {
    if (opts.pauseResumeText) {
      const span = pauseOverlay.querySelector("span");
      if (span)
        span.textContent = opts.pauseResumeText;
    }
    const pauseKey = opts.pauseKey || "KeyP";
    pauseOverlay.addEventListener("pointerdown", () => {
      press(pauseKey);
      release(pauseKey);
    });
  }
  const root = document.documentElement;
  const requestFullscreen = root.requestFullscreen || root.webkitRequestFullscreen;
  const fullscreenButton = opts.fullscreenButtonId ? document.getElementById(opts.fullscreenButtonId) : null;
  const isFullscreen = () => document.fullscreenElement || document.webkitFullscreenElement;
  function enterFullscreen() {
    if (!requestFullscreen || isFullscreen())
      return;
    Promise.resolve(requestFullscreen.call(root, { navigationUI: "hide" })).then(() => screen.orientation?.lock?.("landscape")).catch(() => {});
  }
  if (fullscreenButton) {
    if (!requestFullscreen) {
      fullscreenButton.hidden = true;
    } else {
      fullscreenButton.addEventListener("click", () => {
        if (!isFullscreen())
          enterFullscreen();
        else
          (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      });
    }
  }
  return { press, release, enterFullscreen, isFullscreen };
}
// packages/core/AssetManager.js
async function mapConcurrent(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(Math.max(1, limit | 0), items.length) }, worker));
  return out;
}
async function fetchStreamBytes(url, onProgress = null, fetchOpts = { cache: "no-store" }) {
  const res = await fetch(url, fetchOpts);
  if (!res.ok) {
    const err = new Error(`${url}: HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const total = Number(res.headers.get("X-Raw-Length") || res.headers.get("Content-Length")) || 0;
  if (!res.body || !onProgress) {
    const b = new Uint8Array(await res.arrayBuffer());
    onProgress?.(b.length, b.length);
    return { bytes: b, response: res };
  }
  const reader = res.body.getReader();
  const chunks = [];
  let got = 0;
  for (;; ) {
    const { done, value } = await reader.read();
    if (done)
      break;
    chunks.push(value);
    got += value.length;
    onProgress(got, Math.max(total, got));
  }
  const out = new Uint8Array(got);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  onProgress(got, got);
  return { bytes: out, response: res };
}
async function fetchBytesWithRetry(url, onProgress = null, retries = 3, retryBaseMs = 350, fetchOpts) {
  let lastErr;
  for (let attempt = 0;attempt <= retries; attempt++) {
    try {
      const { bytes } = await fetchStreamBytes(url, onProgress, fetchOpts);
      return bytes;
    } catch (err) {
      lastErr = err;
      if (err?.status && err.status >= 400 && err.status < 500 && err.status !== 408 && err.status !== 429)
        throw err;
      if (attempt < retries) {
        onProgress?.(0, 0);
        await new Promise((r) => setTimeout(r, retryBaseMs * 2 ** attempt));
      }
    }
  }
  throw lastErr;
}

class AssetManager {
  constructor({
    baseUrl = "",
    decoders = {},
    onUrlModifier = null,
    persistentCacheName = null,
    concurrency = 6,
    retries = 3,
    retryBaseMs = 350
  } = {}) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.decoders = new Map(Object.entries(decoders));
    this.onUrlModifier = onUrlModifier;
    this.persistentCacheName = persistentCacheName;
    this.concurrency = concurrency;
    this.retries = retries;
    this.retryBaseMs = retryBaseMs;
    this._cachePromise = null;
    this.localFiles = null;
    this.objectUrls = new Map;
    this.groups = new Map;
    this.files = {};
  }
  enablePersistentCache(cacheName = "3a-assets-v1") {
    this.persistentCacheName = cacheName;
    this._cachePromise = null;
    return this;
  }
  async _openCache() {
    if (!this.persistentCacheName || typeof caches === "undefined" || typeof caches?.open !== "function")
      return null;
    if (!this._cachePromise) {
      this._cachePromise = caches.open(this.persistentCacheName).catch(() => null);
    }
    return this._cachePromise;
  }
  registerDecoder(type, fn) {
    this.decoders.set(type, fn);
    return this;
  }
  resolveUrl(logicalPath) {
    if (!this.baseUrl)
      return logicalPath;
    if (/^https?:\/\//.test(logicalPath) || logicalPath.startsWith("/"))
      return logicalPath;
    const stripped = logicalPath.replace(/^assets\//, "");
    return `${this.baseUrl}/${stripped}`;
  }
  async hasServerAssets(probePath) {
    try {
      const res = await fetch(this.resolveUrl(probePath), { cache: "no-store" });
      return res.ok;
    } catch {
      return false;
    }
  }
  useLocalFolder(fileList, requiredPaths = []) {
    const named = new Map;
    const loose = new Map;
    for (const f of fileList) {
      const parts = f.webkitRelativePath.split("/");
      const i = parts.indexOf("assets");
      if (i >= 0 && i < parts.length - 1)
        named.set(["assets", ...parts.slice(i + 1)].join("/"), f);
      else
        loose.set(["assets", ...parts.slice(1)].join("/"), f);
    }
    const files = named.size ? named : loose;
    const missing = requiredPaths.filter((p) => !files.has(p));
    if (missing.length)
      return missing;
    this.localFiles = files;
    if (this.onUrlModifier) {
      this.onUrlModifier((url) => this.resolveLocalObjectUrl(url));
    }
    return [];
  }
  resolveLocalObjectUrl(url) {
    if (!this.localFiles)
      return url;
    let logical = url;
    if (this.baseUrl && url.startsWith(this.baseUrl + "/")) {
      logical = "assets/" + url.slice(this.baseUrl.length + 1);
    }
    const f = this.localFiles.get(logical) || this.localFiles.get(url);
    if (!f)
      return url;
    if (!this.objectUrls.has(logical))
      this.objectUrls.set(logical, URL.createObjectURL(f));
    return this.objectUrls.get(logical);
  }
  async fetchBytes(logicalPath, onProgress = null) {
    const file = this.localFiles?.get(logicalPath);
    if (file) {
      const b = new Uint8Array(await file.arrayBuffer());
      onProgress?.(b.length, b.length);
      return b;
    }
    const url = this.resolveUrl(logicalPath);
    const cache = await this._openCache();
    if (cache) {
      try {
        const hit = await cache.match(url);
        if (hit && hit.ok) {
          const b = new Uint8Array(await hit.arrayBuffer());
          onProgress?.(b.length, b.length);
          return b;
        }
      } catch {}
    }
    const out = await fetchBytesWithRetry(url, onProgress, this.retries, this.retryBaseMs, { cache: cache ? "default" : "no-store" });
    if (cache) {
      try {
        cache.put(url, new Response(out.slice())).catch(() => {});
      } catch {}
    }
    return out;
  }
  async loadManifest(manifest, {
    group = "default",
    onProgress = null,
    prepare = null,
    formatProgress = null,
    concurrency = this.concurrency
  } = {}) {
    const entries = Object.entries(manifest).map(([key, spec]) => {
      const obj = typeof spec === "string" ? { path: spec } : spec;
      const ext = obj.path.split(".").pop()?.toLowerCase() || "";
      return {
        ...obj,
        key,
        path: obj.path,
        label: obj.label || key,
        type: obj.type || (ext === "json" ? "json" : ext),
        group: obj.group || group
      };
    });
    const state = Object.fromEntries(entries.map((e) => [e.key, { got: 0, total: 0, done: false }]));
    const report = (cur) => {
      if (!onProgress)
        return;
      let got = 0, total = 0, done = 0;
      for (const e of entries) {
        const s = state[e.key];
        got += s.got;
        total += Math.max(s.total, s.got, 1);
        if (s.done)
          done++;
      }
      const info = { label: cur.label, got, total, done, count: entries.length };
      const text = formatProgress ? formatProgress(info) : `${cur.label}  ${(got / 1048576).toFixed(1)} MB  (${done}/${entries.length})`;
      onProgress(got / total, text, info);
    };
    const fetchAll = mapConcurrent(entries, concurrency, async (e) => {
      const bytes = await this.fetchBytes(e.path, (g, t) => {
        state[e.key].got = g;
        state[e.key].total = t;
        report(e);
      });
      state[e.key].done = true;
      report(e);
      return bytes;
    });
    const [rawList] = await Promise.all([fetchAll, prepare ? prepare() : null]);
    onProgress?.(1, "Decoding assets...", { stage: "decode" });
    const parsedList = await Promise.all(entries.map(async (e, i) => {
      const bytes = rawList[i];
      const dec = this.decoders.get(e.type);
      if (dec)
        return dec(bytes, e, this);
      if (e.type === "json")
        return JSON.parse(new TextDecoder().decode(bytes));
      return bytes;
    }));
    const result = {};
    entries.forEach((e, i) => {
      const val = parsedList[i];
      result[e.key] = val;
      this.files[e.key] = val;
      let gmap = this.groups.get(e.group);
      if (!gmap)
        this.groups.set(e.group, gmap = new Map);
      gmap.set(e.key, val);
    });
    return result;
  }
  releaseGroup(groupId, disposer = null) {
    const gmap = this.groups.get(groupId);
    if (!gmap)
      return;
    for (const [k, v] of gmap) {
      disposer?.(v, k);
      if (this.files[k] === v)
        delete this.files[k];
    }
    this.groups.delete(groupId);
  }
}
// packages/core/Catalog.js
class Catalog {
  constructor() {
    this.entries = new Map;
    this.arenaToModule = new Map;
    this.arenaOrder = [];
    this.modules = new Map;
    this.loaders = new Map;
  }
  addEntry(entry) {
    if (!entry?.id)
      throw new Error("Catalog entry requires an id");
    this.entries.set(entry.id, entry);
    for (const arenaKey of Object.keys(entry.arenas || {})) {
      this.arenaToModule.set(arenaKey, entry.id);
      if (!this.arenaOrder.includes(arenaKey))
        this.arenaOrder.push(arenaKey);
    }
    if (entry.load)
      this.loaders.set(entry.id, entry.load);
    return this;
  }
  addEntries(list) {
    for (const entry of list)
      this.addEntry(entry);
    return this;
  }
  register(def, api) {
    const entry = this.entries.get(def.id);
    if (!entry)
      throw new Error(`Encounter module '${def.id}' is not in Catalog`);
    if (this.modules.has(def.id))
      return this.modules.get(def.id);
    const mod = def.install ? def.install(api, entry) : def;
    mod.id = def.id;
    mod.entry = entry;
    this.modules.set(def.id, mod);
    return mod;
  }
  async ensureLoaded(id, api) {
    if (this.modules.has(id))
      return this.modules.get(id);
    const loader = this.loaders.get(id);
    if (!loader)
      throw new Error(`No loader registered for encounter '${id}'`);
    const def = await loader();
    return this.register(def.default ?? def, api);
  }
  getEntry(id) {
    return this.entries.get(id) || null;
  }
  getModule(id) {
    return this.modules.get(id) || null;
  }
  getModuleForArena(arenaKey) {
    const id = this.arenaToModule.get(arenaKey);
    return id ? this.modules.get(id) || null : null;
  }
  nextArena(currentArenaKey) {
    if (!this.arenaOrder.length)
      return null;
    const idx = this.arenaOrder.indexOf(currentArenaKey);
    return this.arenaOrder[(idx + 1) % this.arenaOrder.length];
  }
  releaseOthers(keepId) {
    for (const [id, mod] of [...this.modules]) {
      if (id === keepId)
        continue;
      mod.release?.();
      this.modules.delete(id);
    }
  }
  listModes() {
    const out = [];
    for (const entry of this.entries.values()) {
      for (const mode of entry.modes || []) {
        out.push({ id: entry.id, name: entry.name, icon: entry.icon, ...mode });
      }
    }
    return out.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  }
}
// packages/core/DebugBridge.js
class DebugBridge {
  constructor({ maxLog = 500, aliases = [] } = {}) {
    this.log = [];
    this.maxLog = maxLog;
    this.aliases = aliases;
    this.timeFn = () => 0;
    this.api = {
      log: this.log,
      extend: (name, obj) => this.extend(name, obj)
    };
  }
  setClock(fn) {
    this.timeFn = fn;
  }
  record(entry) {
    this.log.push({ t: +this.timeFn().toFixed(3), ...entry });
    if (this.log.length > this.maxLog)
      this.log.shift();
  }
  extend(name, obj) {
    if (typeof name === "object" && name !== null) {
      const src = obj ?? name;
      Object.defineProperties(this.api, Object.getOwnPropertyDescriptors(src));
    } else {
      this.api[name] = obj;
    }
    return this;
  }
  install() {
    if (typeof window === "undefined")
      return this;
    window.__3A_DEBUG__ = this.api;
    for (const alias of this.aliases) {
      window[alias] = this.api;
    }
    return this;
  }
}
export {
  mapConcurrent,
  installTouchKeys2D,
  fetchBytesWithRetry,
  detectTouchMode,
  TouchOverlay,
  TimeScaleStack,
  Input,
  EventBus,
  DebugBridge,
  Catalog,
  AssetManager
};
