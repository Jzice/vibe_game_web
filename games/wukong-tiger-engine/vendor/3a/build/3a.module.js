// 3a.js — Unified ESM Runtime Bundle (core, coach, action-3d, fsm-2d)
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
// packages/coach/CoachEngine.js
var DEFAULT_GLYPHS = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  KeyW: "W",
  KeyA: "A",
  KeyS: "S",
  KeyD: "D",
  Space: "Space",
  Mouse0: "LMB",
  Mouse2: "RMB",
  Mouse1: "MMB",
  ShiftLeft: "Shift",
  KeyR: "R",
  KeyV: "V",
  KeyQ: "Q",
  KeyF: "F",
  KeyZ: "Z",
  KeyX: "X",
  KeyC: "C",
  KeyB: "B",
  KeyE: "E",
  KeyG: "G",
  KeyI: "I",
  KeyU: "U",
  Digit1: "1",
  Digit2: "2",
  Digit4: "4"
};
var DEFAULT_COACH_COLORS = {
  PERFECT: "#ffe08a",
  GREAT: "#9fe7ff",
  GOOD: "#b8f0a0",
  MISS: "#ff6b6b",
  WRONG: "#ff6b6b",
  gold: "#d4af6a",
  goldBright: "#ffd280",
  ink: "rgba(6, 6, 10, 0.84)",
  dim: "#8d8a80",
  text: "#f1ede2"
};
var COACH_TIMING = {
  PERFECT_FRACTION: 0.3,
  GREAT_FRACTION: 0.65,
  PERFECT_FLOOR: 0.034,
  EDGE_SLACK: 0.000001,
  RESULT_TIME: 1.1,
  POP_TIME: 0.75,
  CAPTION_TIME: 3.2,
  LINK: { scale: 0.25, real: 1.6, ease: 0.15, clear: 0.2 }
};
var DEFAULT_LABELS = {
  defaultTarget: "Target",
  wrongKey: "WRONG",
  dodged: "DODGED",
  hitTaken: "HIT",
  counterHits: (n) => ` · HIT x${n}`,
  punishHits: (n) => `HIT x${n}`,
  punishDamage: (dmg) => `PUNISHED (-${Math.round(dmg)})`,
  punishMissed: "MISSED",
  summaryTitle: "Coach Summary",
  summaryWrong: (n) => ` · Wrong ${n}`,
  summaryBody: ({ rate, dodged, dodges, punishHits, maxCombo }) => `Dodge rate <b>${rate}%</b> (${dodged}/${dodges}) · Punish hits <b>${punishHits}</b> · Max combo <b>x${maxCombo}</b>`
};
var DEFAULT_ACTION_KEYS = new Set([
  "Space",
  "Mouse0",
  "Mouse2",
  "KeyV",
  "Digit1",
  "Digit2",
  "Digit4",
  "KeyF",
  "KeyR",
  "KeyZ",
  "KeyX",
  "KeyC",
  "KeyB",
  "KeyA",
  "KeyN",
  "KeyE",
  "KeyG",
  "KeyU"
]);
var SIDE_ARROWS = new Set(["ArrowLeft", "ArrowRight"]);
var NO_KEYS = [];
function defaultGlyph(code, glyphs = DEFAULT_GLYPHS) {
  return glyphs[code] || String(code || "").replace(/^Key|^Digit/, "");
}
function gradeTiming(step, t) {
  const { EDGE_SLACK, PERFECT_FLOOR, PERFECT_FRACTION, GREAT_FRACTION } = COACH_TIMING;
  if (t < step.early - EDGE_SLACK || t > step.late + EDGE_SLACK)
    return "MISS";
  const d = t - step.at;
  const half = d < 0 ? step.at - step.early : step.late - step.at;
  const a = Math.abs(d);
  if (a <= Math.max(PERFECT_FLOOR, half * PERFECT_FRACTION))
    return "PERFECT";
  if (a <= half * GREAT_FRACTION)
    return "GREAT";
  return "GOOD";
}

class CoachEngine {
  constructor(opts) {
    this.opts = opts;
    this.enabled = opts.enabled !== undefined ? !!opts.enabled : true;
    this.linkTimeEnabled = (opts.linkTime ?? opts.slowMo) !== false;
    this.aliases = opts.aliases || {};
    this.glyphs = { ...DEFAULT_GLYPHS, ...opts.glyphs || {} };
    this.labels = { ...DEFAULT_LABELS, ...opts.labels || {} };
    this.actionKeys = opts.actionKeys || DEFAULT_ACTION_KEYS;
    this.countDamageAsAmount = !!opts.countDamageAsAmount;
    this.held = new Set;
    this.announced = new Set;
    this.history = [];
    this.watching = [];
    this.clock = 0;
    const self = this;
    this.ctx = {
      ...opts.extraCtx || {},
      get now() {
        return opts.now();
      },
      get current() {
        return self.prompt;
      },
      show: (def) => this.show(def),
      end: (p) => {
        if (!p || p === this.prompt)
          this.finish(false, p || this.prompt);
      },
      announce: (move) => this.announce(move),
      glyph: (code) => this.glyph(code),
      isHeld: (code) => this.held.has(this.aliases[code] || code)
    };
    this.script = opts.createScript ? opts.createScript(this.ctx) || {} : {};
    this.targetName = this.script.name || this.labels.defaultTarget;
    this.reset();
  }
  get active() {
    return this.enabled;
  }
  set active(on) {
    this.setEnabled(on);
  }
  get linkTime() {
    return this.linkTimeEnabled;
  }
  set linkTime(on) {
    this.linkTimeEnabled = !!on;
    if (!this.linkTimeEnabled) {
      this.link = null;
      this.linkScale = 1;
    }
  }
  glyph(code) {
    return defaultGlyph(code, this.glyphs);
  }
  readTargetHp() {
    if (this.script.targetHp)
      return this.script.targetHp();
    return this.opts.targetHp?.() ?? 0;
  }
  reset() {
    this.stats = {
      PERFECT: 0,
      GREAT: 0,
      GOOD: 0,
      MISS: 0,
      wrong: 0,
      dodges: 0,
      dodged: 0,
      punishes: 0,
      punishHits: 0,
      hitsTaken: 0,
      unpromptedHits: 0,
      maxCombo: 0,
      kinds: {}
    };
    this.combo = 0;
    this.prompt = null;
    this.promptSerial = 0;
    this.watching = [];
    this.finished = null;
    this.pops = [];
    this.history = [];
    this.caption = null;
    this.link = null;
    this.linkScale = 1;
    this.announced.clear();
    this.lastPlayerHp = this.opts.playerHp?.() ?? 0;
    this.lastTargetHp = this.readTargetHp();
    this.script.reset?.();
  }
  setEnabled(on) {
    this.enabled = !!on;
    if (!this.enabled) {
      if (this.prompt)
        this.finish(true);
      this.watching = [];
      this.link = null;
      this.linkScale = 1;
      this.caption = null;
    }
    this.lastPlayerHp = this.opts.playerHp?.() ?? 0;
    this.lastTargetHp = this.readTargetHp();
    return this.enabled;
  }
  toggle() {
    return this.setEnabled(!this.enabled);
  }
  tick(rawDt) {
    this.clock += rawDt;
    this.pops = this.pops.filter((x) => this.clock - x.born < COACH_TIMING.POP_TIME);
    if (this.caption && this.clock - this.caption.born >= COACH_TIMING.CAPTION_TIME)
      this.caption = null;
    if (this.finished && this.clock - this.finished.endedClock >= COACH_TIMING.RESULT_TIME)
      this.finished = null;
  }
  kindStats(kind) {
    return this.stats.kinds[kind] ||= { seen: 0, dodged: 0, hit: 0, punishHits: 0 };
  }
  pushPop(text, kind) {
    const color = DEFAULT_COACH_COLORS[kind] || DEFAULT_COACH_COLORS.gold;
    this.pops.push({ text, kind, color, born: this.clock });
    if (this.pops.length > 4)
      this.pops.shift();
  }
  breakCombo() {
    this.combo = 0;
  }
  addCombo(n = 1) {
    this.combo += n;
    if (this.combo > this.stats.maxCombo)
      this.stats.maxCombo = this.combo;
  }
  recordHistory(p, step, grade) {
    const key = Array.isArray(step.key) ? step.key[0] : step.key;
    this.history.push({
      t: +this.opts.now().toFixed(3),
      kind: p.kind,
      title: p.title,
      key,
      grade,
      delta: step.timed && step.pressAt >= 0 ? +(step.pressAt - step.at).toFixed(3) : null
    });
    if (this.history.length > 200)
      this.history.shift();
  }
  judge(step, g, p = this.prompt) {
    step.grade = g;
    if (p)
      this.recordHistory(p, step, g);
    this.stats[g] = (this.stats[g] || 0) + 1;
    if (g === "MISS")
      this.breakCombo();
    else
      this.addCombo();
    this.pushPop(g, g);
  }
  announce(move) {
    if (!this.enabled || !move || this.announced.has(move.key))
      return;
    this.announced.add(move.key);
    this.caption = { name: move.name, intro: move.intro || "", born: this.clock, lines: null };
    if (this.linkTimeEnabled && move.slow !== false) {
      this.link = { age: 0 };
    }
  }
  timeScale(rawDt) {
    const { LINK } = COACH_TIMING;
    if (!this.enabled || !this.link || !this.opts.isPlaying())
      return this.linkScale = 1;
    const age = this.link.age;
    if (age >= LINK.real) {
      this.link = null;
      return this.linkScale = 1;
    }
    this.link.age += rawDt;
    const ease = Math.max(0, Math.min(1, age / LINK.ease, (LINK.real - age) / LINK.ease));
    let scale = 1 - (1 - LINK.scale) * ease;
    const step = this.prompt?.steps.find((s, i) => i >= this.prompt.index && s.timed && s.status === "pending");
    if (step) {
      const room = step.early - LINK.clear - this.opts.now();
      if (room <= rawDt * scale) {
        this.link = null;
        return this.linkScale = 1;
      }
      scale = Math.max(scale, 1 - room / LINK.clear);
    }
    return this.linkScale = Math.max(0.15, Math.min(1, scale));
  }
  show(def) {
    if (!this.enabled || !def)
      return null;
    if (this.prompt) {
      const prev = this.prompt;
      this.prompt = null;
      if (prev.index > 0 || !prev.steps.length || prev.damaged)
        this.watching.push(prev);
      else
        this.kindStats(prev.kind).seen--;
    }
    const now = this.opts.now();
    this.prompt = {
      type: "dodge",
      result: true,
      hint: "",
      kind: "move",
      title: "",
      ...def,
      id: ++this.promptSerial,
      shownAt: now,
      bornWorld: now,
      index: 0,
      damaged: false,
      hits: 0,
      dealtDamage: 0,
      steps: (def.steps || []).map((s) => ({
        ...s,
        timed: s.at !== undefined,
        status: "pending",
        grade: null,
        pressAt: -1,
        holding: false,
        release: false
      }))
    };
    this.kindStats(this.prompt.kind).seen++;
    return this.prompt;
  }
  nextStep(p = this.prompt) {
    return p && p.index < p.steps.length ? p.steps[p.index] : null;
  }
  stepDeadline(step, p = this.prompt) {
    if (step.timed)
      return step.late;
    if (step.deadline !== undefined)
      return step.deadline;
    const timed = p.steps.find((s, i) => i > p.index && s.timed);
    return timed ? timed.late : Infinity;
  }
  isPromptOver(p, now) {
    if (p.isOver)
      return p.isOver();
    if (p.endsAt != null)
      return now >= p.endsAt;
    return p.index >= p.steps.length && now - Math.max(...p.steps.map((s) => s.pressAt), p.shownAt) > 0.35;
  }
  finish(replaced = false, p = this.prompt) {
    if (p === this.prompt)
      this.prompt = null;
    if (!p)
      return;
    const k = this.kindStats(p.kind);
    const now = this.opts.now();
    for (let i = p.index;i < p.steps.length && !replaced; i++) {
      const s = p.steps[i];
      if (s.status !== "pending")
        continue;
      if (now > this.stepDeadline(s, p) + COACH_TIMING.EDGE_SLACK) {
        s.status = "missed";
        if (s.timed)
          this.judge(s, "MISS", p);
        else {
          this.stats.MISS++;
          this.breakCombo();
          this.recordHistory(p, s, "MISS");
        }
      } else {
        s.status = "dropped";
      }
    }
    if (p.result !== false) {
      if (p.type === "dodge") {
        this.stats.dodges++;
        if (p.damaged)
          k.hit++;
        else {
          this.stats.dodged++;
          k.dodged++;
        }
        p.outcome = p.damaged ? this.labels.hitTaken : this.labels.dodged;
        if (p.counter) {
          k.punishHits += p.hits;
          if (p.hits)
            p.outcome += this.labels.counterHits(p.hits);
        }
      } else if (p.type === "punish") {
        this.stats.punishes++;
        k.punishHits += p.hits;
        if (this.countDamageAsAmount) {
          p.outcome = p.dealtDamage > 0 ? this.labels.punishDamage(p.dealtDamage) : this.labels.punishMissed;
        } else {
          p.outcome = p.hits ? this.labels.punishHits(p.hits) : this.labels.punishMissed;
        }
      }
    }
    p.endedAt = now;
    p.endedClock = this.clock;
    this.finished = p;
  }
  onKey(rawCode, down) {
    const code = this.aliases[rawCode] || rawCode;
    if (down)
      this.held.add(code);
    else
      this.held.delete(code);
    if (!this.enabled || !this.prompt || !this.opts.isPlaying())
      return;
    const now = this.opts.now();
    if (!down) {
      for (const s of this.prompt.steps) {
        const expected = Array.isArray(s.key) ? s.key : [s.key];
        if (s.holding && expected.includes(code))
          s.holding = false;
      }
      return;
    }
    const step = this.nextStep();
    const prev = this.prompt.index ? this.prompt.steps[this.prompt.index - 1] : null;
    const waiting = step && prev && (step.gap && now - prev.pressAt < step.gap || prev.hold === true && prev.holding && !prev.concurrent);
    const matchesKey = (s, c) => Array.isArray(s.key) ? s.key.includes(c) : s.key === c;
    if (step && !waiting && matchesKey(step, code) && (!step.mod || this.held.has(step.mod))) {
      if (step.timed && now < step.early - 0.15)
        return;
      step.pressAt = now;
      step.status = "done";
      if (step.hold)
        step.holding = true;
      if (step.timed)
        this.judge(step, gradeTiming(step, now));
      else if (step.gradeUntimed)
        this.judge(step, "GOOD");
      this.prompt.index++;
      return;
    }
    if (this.prompt.steps.some((s, i) => i < this.prompt.index && matchesKey(s, code)))
      return;
    const wrong = this.actionKeys.has(code) || step && !Array.isArray(step.key) && SIDE_ARROWS.has(step.key) && SIDE_ARROWS.has(code);
    if (step && wrong && step.strict !== false) {
      this.stats.wrong++;
      this.breakCombo();
      step.wrongAt = this.clock;
      this.history.push({ t: +now.toFixed(3), kind: this.prompt.kind, title: this.prompt.title, key: code, grade: "WRONG", delta: null });
      if (this.history.length > 200)
        this.history.shift();
      this.pushPop(this.labels.wrongKey, "WRONG");
    }
  }
  update(simDt, rawDt = null) {
    if (rawDt != null)
      this.tick(rawDt);
    if (!this.enabled || !this.opts.isPlaying())
      return;
    const now = this.opts.now();
    const php = this.opts.playerHp?.() ?? this.lastPlayerHp;
    if (php < this.lastPlayerHp) {
      this.stats.hitsTaken++;
      if (this.prompt)
        this.prompt.damaged = true;
      for (const w of this.watching)
        w.damaged = true;
      if (!this.prompt && !this.watching.length) {
        if (this.finished && now - this.finished.endedAt < 0.05)
          this.finished.damaged = true;
        else
          this.stats.unpromptedHits++;
      }
      this.breakCombo();
    }
    this.lastPlayerHp = php;
    const thp = this.readTargetHp();
    if (thp < this.lastTargetHp) {
      const dealt = this.lastTargetHp - thp;
      const counts = (q) => q && (q.type === "punish" || q.counter);
      const punish = counts(this.prompt) ? this.prompt : this.watching.find(counts);
      if (punish) {
        punish.hits++;
        punish.dealtDamage += dealt;
        this.stats.punishHits++;
        this.addCombo();
      }
    }
    this.lastTargetHp = thp;
    this.script.update?.(simDt);
    for (const w of this.watching.slice()) {
      if (this.isPromptOver(w, now)) {
        this.watching.splice(this.watching.indexOf(w), 1);
        this.finish(true, w);
      }
    }
    if (!this.prompt)
      return;
    for (const s of this.prompt.steps) {
      if (!s.holding)
        continue;
      if (s.hold === true ? s.until?.() : now - s.pressAt >= s.hold) {
        s.holding = false;
        s.release = true;
      }
    }
    for (let step = this.nextStep();step && now > this.stepDeadline(step) + COACH_TIMING.EDGE_SLACK; step = this.nextStep()) {
      step.status = "missed";
      if (step.timed)
        this.judge(step, "MISS");
      else {
        this.stats.MISS++;
        this.breakCombo();
        this.pushPop("MISS", "MISS");
        this.recordHistory(this.prompt, step, "MISS");
      }
      this.prompt.index++;
    }
    if (this.isPromptOver(this.prompt, now))
      this.finish();
  }
  cueKeys() {
    const s = this.enabled && this.prompt ? this.prompt.steps[this.prompt.index] : null;
    if (!s)
      return NO_KEYS;
    if (!s.cue) {
      const k = Array.isArray(s.key) ? s.key[0] : s.key;
      s.cue = s.mod ? [s.mod, k] : [k];
    }
    return s.cue;
  }
  view() {
    const p = this.prompt;
    return {
      active: this.enabled,
      combo: this.combo,
      stats: JSON.parse(JSON.stringify(this.stats)),
      prompt: p && {
        id: p.id,
        kind: p.kind,
        title: p.title,
        type: p.type,
        index: p.index,
        damaged: p.damaged,
        hits: p.hits,
        leastDamage: !!p.leastDamage,
        steps: p.steps.map((s) => ({
          key: s.key,
          mod: s.mod || null,
          label: s.label,
          hold: s.hold || 0,
          gap: s.gap || 0,
          concurrent: !!s.concurrent,
          pressAt: s.pressAt,
          timed: s.timed,
          at: s.at,
          early: s.early,
          late: s.late,
          deadline: s.deadline,
          status: s.status,
          grade: s.grade,
          holding: s.holding,
          release: s.release
        }))
      },
      finished: this.finished && {
        id: this.finished.id,
        kind: this.finished.kind,
        outcome: this.finished.outcome || null,
        endedAt: this.finished.endedAt
      },
      history: this.history.slice(-40),
      caption: this.caption && { name: this.caption.name, intro: this.caption.intro },
      announced: [...this.announced],
      linkTime: this.linkTimeEnabled,
      timeScale: this.linkScale
    };
  }
  summaryHtml() {
    const s = this.stats;
    const judged = s.PERFECT + s.GREAT + s.GOOD + s.MISS;
    if (!judged && !s.dodges && !s.punishes)
      return "";
    const rate = s.dodges ? Math.round(s.dodged / s.dodges * 100) : 0;
    return `<div class="coach-summary"><b>${this.labels.summaryTitle}</b><br/>` + `<span class="g-perfect">PERFECT ${s.PERFECT}</span> · <span class="g-great">GREAT ${s.GREAT}</span> · ` + `<span class="g-good">GOOD ${s.GOOD}</span> · <span class="g-miss">MISS ${s.MISS}</span>` + (s.wrong ? this.labels.summaryWrong(s.wrong) : "") + "<br/>" + this.labels.summaryBody({ rate, dodged: s.dodged, dodges: s.dodges, punishHits: s.punishHits, maxCombo: s.maxCombo }) + `</div>`;
  }
  snapshot() {
    return {
      enabled: this.enabled,
      targetName: this.targetName,
      combo: this.combo,
      slowScale: this.linkScale,
      caption: this.caption,
      prompt: this.prompt,
      finished: this.finished,
      pops: this.pops,
      stats: { ...this.stats },
      now: this.opts.now(),
      clock: this.clock
    };
  }
}
// packages/coach/CoachOverlay.js
var DEFAULT_OVERLAY_LABELS = {
  captionTag: "MOVE BREAKDOWN",
  badge: "COACH [T]",
  idleTitle: (name) => `Watch ${name}'s telegraph...`,
  idleSlowHint: "Slow-motion active: read the startup animation",
  idleHint: "Waiting for the next move cue"
};

class CoachOverlay {
  constructor(coach, { container = document.body, labels = {} } = {}) {
    this.coach = coach;
    this.labels = { ...DEFAULT_OVERLAY_LABELS, ...labels };
    this.root = document.createElement("div");
    this.root.className = "coach-root hidden";
    this.root.innerHTML = `
      <div class="coach-caption hidden">
        <div class="coach-cap-tag"></div>
        <div class="coach-cap-name"></div>
        <div class="coach-cap-intro"></div>
      </div>
      <div class="coach-lane">
        <div class="coach-header">
          <span class="coach-badge"></span>
          <span class="coach-title"></span>
          <span class="coach-combo"></span>
        </div>
        <div class="coach-steps"></div>
        <div class="coach-track hidden">
          <div class="coach-zone"></div>
          <div class="coach-sweet"></div>
          <div class="coach-cursor"></div>
        </div>
        <div class="coach-hint"></div>
        <div class="coach-pop"></div>
      </div>
    `;
    this.injectStyle();
    container.appendChild(this.root);
    this.root.querySelector(".coach-cap-tag").textContent = this.labels.captionTag;
    this.root.querySelector(".coach-badge").textContent = this.labels.badge;
    this.elCap = this.root.querySelector(".coach-caption");
    this.elCapName = this.root.querySelector(".coach-cap-name");
    this.elCapIntro = this.root.querySelector(".coach-cap-intro");
    this.elTitle = this.root.querySelector(".coach-title");
    this.elCombo = this.root.querySelector(".coach-combo");
    this.elSteps = this.root.querySelector(".coach-steps");
    this.elTrack = this.root.querySelector(".coach-track");
    this.elZone = this.root.querySelector(".coach-zone");
    this.elSweet = this.root.querySelector(".coach-sweet");
    this.elCursor = this.root.querySelector(".coach-cursor");
    this.elHint = this.root.querySelector(".coach-hint");
    this.elPop = this.root.querySelector(".coach-pop");
  }
  injectStyle() {
    if (document.getElementById("coach-3a-style"))
      return;
    const style = document.createElement("style");
    style.id = "coach-3a-style";
    style.textContent = `
      .coach-root { position: fixed; inset: 0; pointer-events: none; z-index: 40; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #f4efe3; }
      .coach-root.hidden { display: none; }
      .coach-caption { position: fixed; top: 88px; left: 50%; transform: translateX(-50%); background: rgba(10, 9, 8, 0.78); border: 1px solid rgba(216, 180, 90, 0.55); border-radius: 6px; padding: 10px 20px; text-align: center; max-width: min(560px, 86vw); box-shadow: 0 8px 28px rgba(0,0,0,0.45); backdrop-filter: blur(4px); }
      .coach-caption.hidden { display: none; }
      .coach-cap-tag { font-size: 11px; letter-spacing: 0.16em; color: #d8b45a; margin-bottom: 4px; }
      .coach-cap-name { font-size: 20px; font-weight: 700; color: #ffe39a; }
      .coach-cap-intro { font-size: 13px; color: #e2dac8; margin-top: 4px; line-height: 1.5; }
      .coach-lane { position: fixed; left: 50%; bottom: 132px; transform: translateX(-50%); min-width: min(460px, 88vw); max-width: 92vw; background: rgba(9, 9, 12, 0.78); border: 1px solid rgba(216, 180, 90, 0.45); border-radius: 8px; padding: 10px 16px 12px; backdrop-filter: blur(4px); }
      .coach-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 8px; font-size: 13px; }
      .coach-badge { color: #d8b45a; font-weight: 600; font-size: 12px; }
      .coach-title { font-weight: 700; color: #fff3d1; font-size: 15px; flex: 1; text-align: center; }
      .coach-combo { color: #9fe7ff; font-weight: 700; font-size: 13px; min-width: 72px; text-align: right; }
      .coach-steps { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; min-height: 36px; align-items: center; }
      .coach-step { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.22); background: rgba(255,255,255,0.06); font-size: 13px; transition: transform 0.1s; }
      .coach-step.active { border-color: #ffd280; background: rgba(216, 180, 90, 0.2); transform: scale(1.06); }
      .coach-step.done-ok { border-color: #7ee081; color: #b8f0a0; opacity: 0.72; }
      .coach-step.done-miss { border-color: #ff6b6b; color: #ff8e8e; opacity: 0.72; }
      .coach-kbd { display: inline-block; padding: 2px 7px; border-radius: 4px; background: rgba(216, 180, 90, 0.25); border: 1px solid rgba(255, 224, 138, 0.65); color: #ffe59e; font-weight: 700; font-size: 12px; }
      .coach-track { position: relative; height: 10px; background: rgba(255,255,255,0.12); border-radius: 999px; margin-top: 9px; overflow: hidden; }
      .coach-track.hidden { display: none; }
      .coach-zone { position: absolute; top: 0; bottom: 0; background: rgba(159, 231, 255, 0.32); border-radius: 999px; }
      .coach-sweet { position: absolute; top: 0; bottom: 0; width: 8px; transform: translateX(-50%); background: #ffe08a; box-shadow: 0 0 8px #ffe08a; }
      .coach-cursor { position: absolute; top: -2px; bottom: -2px; width: 4px; transform: translateX(-50%); background: #ffffff; box-shadow: 0 0 8px #ffffff; }
      .coach-hint { margin-top: 7px; font-size: 12px; color: #cfc7b4; text-align: center; min-height: 16px; }
      .coach-pop { position: absolute; right: 16px; top: -24px; font-weight: 800; font-size: 18px; letter-spacing: 0.08em; text-shadow: 0 2px 10px rgba(0,0,0,0.8); }
      .coach-pop.PERFECT { color: #ffe08a; }
      .coach-pop.GREAT { color: #9fe7ff; }
      .coach-pop.GOOD { color: #b8f0a0; }
      .coach-pop.MISS, .coach-pop.WRONG { color: #ff6b6b; }
    `;
    document.head.appendChild(style);
  }
  render() {
    const s = this.coach.snapshot();
    this.root.classList.toggle("hidden", !s.enabled);
    if (!s.enabled)
      return;
    if (s.caption) {
      this.elCap.classList.remove("hidden");
      this.elCapName.textContent = s.caption.name;
      this.elCapIntro.textContent = s.caption.intro;
    } else {
      this.elCap.classList.add("hidden");
    }
    this.elCombo.textContent = s.combo > 0 ? `${s.combo} COMBO` : "";
    const lastPop = s.pops[s.pops.length - 1];
    if (lastPop) {
      this.elPop.textContent = lastPop.text;
      this.elPop.className = `coach-pop ${lastPop.kind}`;
    } else {
      this.elPop.textContent = "";
      this.elPop.className = "coach-pop";
    }
    const p = s.prompt;
    if (p) {
      this.elTitle.textContent = p.title;
      this.elHint.textContent = p.hint;
      this.elSteps.innerHTML = p.steps.map((st, idx) => {
        const cls = st.status === "done" ? "done-ok" : st.status === "missed" ? "done-miss" : idx === p.index ? "active" : "";
        const keys = (Array.isArray(st.key) ? st.key : [st.key]).map((k) => this.coach.glyph(k)).join(" / ");
        return `<span class="coach-step ${cls}"><span class="coach-kbd">${keys}</span><span>${st.label || ""}</span></span>`;
      }).join("");
      const active = p.steps[p.index];
      if (active && active.timed) {
        const spanStart = Math.min(p.bornWorld, active.early - 0.6);
        const spanEnd = active.late + 0.12;
        const span = Math.max(0.25, spanEnd - spanStart);
        const pct = (t) => Math.max(0, Math.min(100, (t - spanStart) / span * 100));
        this.elTrack.classList.remove("hidden");
        const l = pct(active.early), r = pct(active.late);
        this.elZone.style.left = `${l}%`;
        this.elZone.style.width = `${Math.max(3, r - l)}%`;
        this.elSweet.style.left = `${pct(active.at)}%`;
        this.elCursor.style.left = `${pct(s.now)}%`;
      } else {
        this.elTrack.classList.add("hidden");
      }
      return;
    }
    this.elTrack.classList.add("hidden");
    if (s.finished) {
      this.elTitle.textContent = s.finished.title;
      const good = s.finished.type === "punish" ? s.finished.hits > 0 || s.finished.dealtDamage > 0 : !s.finished.damaged;
      this.elSteps.innerHTML = s.finished.outcome ? `<span class="coach-step ${good ? "done-ok" : "done-miss"}">${s.finished.outcome}</span>` : "";
      this.elHint.textContent = "";
    } else {
      this.elTitle.textContent = typeof this.labels.idleTitle === "function" ? this.labels.idleTitle(s.targetName) : this.labels.idleTitle;
      this.elSteps.innerHTML = "";
      this.elHint.textContent = s.slowScale < 0.99 ? this.labels.idleSlowHint : this.labels.idleHint;
    }
  }
  dispose() {
    this.root.remove();
  }
}
// packages/coach/CoachCanvas2D.js
var DEFAULT_CANVAS_LABELS = {
  panelTitle: "Move Hints",
  idleDesc: (name) => `Watch ${name}'s startup: press keys in order and time the final press on the line.`,
  waiting: (name) => `Waiting for ${name}...`,
  touchWaitingHint: "Tap lit buttons in order, time the final hit on the line",
  standStill: "Hold position · No input",
  holdSuffix: " · Hold",
  releaseCue: "Release",
  closeHint: "[T] Close",
  touchCloseHint: (toggle) => `Tap ${toggle} to close`
};
var FONT = '"Noto Serif SC", "Songti SC", "Microsoft YaHei", serif';
var TITLE_FONT = '"TrajanPro", "Noto Serif SC", "Songti SC", "Microsoft YaHei", serif';
var NO_LINE_START = "，。：；！？、）》」』…·,.;:!?)";
var PANEL = { x: 286, y: 707, w: 868, h: 100 };
var COL_LEFT = 204;
var COL_RIGHT = 184;
var KEY_DESK = { r: 8, inset: 4, glyph: (g) => g.length > 2 ? 24 : 32, glyphY: 0.58, label: 12, labelUp: 5, blur: 14, bar: 3, release: 11 };
var KEY_TOUCH = { r: 6, inset: 3, glyph: () => 13, glyphY: 0.55, label: 9, labelUp: 3, blur: 8, bar: 2, release: 9 };
var TRACK_DESK = { pps: 320, rail: 12, zone: 8, lineUp: 7, lineH: 26, mark: 7, markText: 10 };
var TRACK_TOUCH = { pps: 140, rail: 7, zone: 5, lineUp: 4, lineH: 15, mark: 4.5, markText: 0 };
var RIGHT_DESK = { outcome: 24, outcomeY: 46, pop: 28, grow: 6, popY: 48, rise: 6, blur: 16, combo: 18, comboIdle: 14, comboY: 84 };
var RIGHT_TOUCH = { outcome: 15, outcomeY: 31, pop: 17, grow: 4, popY: 32, rise: 4, blur: 10, combo: 11, comboIdle: 9, comboY: 51 };
var CAPTION_W = 720;
var TOUCH_W = 480;
var TOUCH_H = 58;

class CoachCanvas2D {
  constructor(coach, opts) {
    this.coach = coach;
    this.ctx = opts.ctx;
    this.worldWidth = opts.worldWidth;
    this.worldHeight = opts.worldHeight;
    this.touch = opts.touch || null;
    this.transformText = opts.transformText || null;
    this.labels = { ...DEFAULT_CANVAS_LABELS, ...opts.labels || {} };
    this.panel = opts.panel || PANEL;
    this.colors = { ...DEFAULT_COACH_COLORS, ...opts.colors || {} };
    this.said = new Map;
    this.touchBox = null;
    this.touchBoxAt = -Infinity;
  }
  keyName(code) {
    const k = Array.isArray(code) ? code[0] : code;
    return this.touch?.labels?.[k] || this.coach.glyph(k);
  }
  say(str) {
    if (!this.touch || !str)
      return str || "";
    if (!this.transformText)
      return str;
    let out = this.said.get(str);
    if (out === undefined) {
      out = this.transformText(str, this.touch);
      this.said.set(str, out);
    }
    return out;
  }
  stepGlyph(s) {
    return s.mod ? `${this.keyName(s.mod)}+${this.keyName(s.key)}` : this.keyName(s.key);
  }
  roundRect(x, y, w, h, r) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  text(str, x, y, size, color, align = "left", font = FONT, weight = "bold", maxW = 0) {
    const ctx = this.ctx;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    if (maxW)
      ctx.fillText(str, x, y, maxW);
    else
      ctx.fillText(str, x, y);
  }
  wrapText(str, x, y, maxW, size, color, lineH, maxLines) {
    const ctx = this.ctx;
    ctx.font = `${size}px ${FONT}`;
    let line = "";
    let lines = 0;
    for (const ch of str) {
      if (ctx.measureText(line + ch).width > maxW && line && !NO_LINE_START.includes(ch)) {
        this.text(line, x, y + lines * lineH, size, color, "left", FONT, "normal");
        line = ch;
        if (++lines >= maxLines)
          return;
      } else
        line += ch;
    }
    if (line)
      this.text(line, x, y + lines * lineH, size, color, "left", FONT, "normal");
  }
  textLines(str, maxW, font, max) {
    if (max <= 0)
      return [];
    const ctx = this.ctx;
    ctx.font = font;
    const out = [];
    let line = "";
    for (const ch of str) {
      if (ctx.measureText(line + ch).width > maxW && line && !NO_LINE_START.includes(ch)) {
        if (out.length === max - 1) {
          while (line && ctx.measureText(`${line}…`).width > maxW)
            line = line.slice(0, -1);
          out.push(`${line}…`);
          return out;
        }
        out.push(line);
        line = ch;
      } else
        line += ch;
    }
    if (line)
      out.push(line);
    return out;
  }
  drawKey(s, x, y, w, h, current, alpha, M = KEY_DESK) {
    const ctx = this.ctx;
    const clock = this.coach.clock;
    const COLORS = this.colors;
    const done = s.status === "done";
    const missed = s.status === "missed";
    const wrongFlash = s.wrongAt !== undefined && clock - s.wrongAt < 0.25;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (current) {
      ctx.shadowColor = s.timed ? "#ffd280" : "#e8e2cf";
      ctx.shadowBlur = M.blur + 6 * Math.sin(clock * 9);
    }
    this.roundRect(x, y, w, h, M.r);
    const fill = ctx.createLinearGradient(0, y, 0, y + h);
    if (done) {
      fill.addColorStop(0, "#6d5526");
      fill.addColorStop(1, "#3b2d12");
    } else if (missed || wrongFlash) {
      fill.addColorStop(0, "#5a1f1f");
      fill.addColorStop(1, "#2b0f0f");
    } else {
      fill.addColorStop(0, current ? "#2d2c35" : "#1b1b22");
      fill.addColorStop(1, current ? "#15141b" : "#0e0e13");
    }
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = s.timed ? 2.5 : 1.5;
    ctx.strokeStyle = missed || wrongFlash ? "#ff6b6b" : done ? COLORS.goldBright : current ? "#f3e6c4" : "rgba(212, 175, 106, 0.55)";
    ctx.stroke();
    if (s.timed) {
      this.roundRect(x + M.inset, y + M.inset, w - 2 * M.inset, h - 2 * M.inset, M.r - 3);
      ctx.lineWidth = 1;
      ctx.strokeStyle = done ? "rgba(255, 224, 138, 0.8)" : "rgba(255, 210, 128, 0.45)";
      ctx.stroke();
    }
    const g = this.stepGlyph(s);
    this.text(g, x + w / 2, y + h * M.glyphY, M.glyph(g), missed ? "#ff9b9b" : done ? "#fff3cf" : COLORS.text, "center");
    const label = s.hold ? `${this.say(s.label)}${this.labels.holdSuffix}` : this.say(s.label);
    if (M !== KEY_TOUCH || label !== g) {
      this.text(label, x + w / 2, y + h - M.labelUp, M.label, done ? "#f5dfa8" : "#b9b3a3", "center", FONT, "normal");
    }
    if (s.hold && (s.holding || s.release)) {
      const frac = s.release ? 1 : s.hold === true ? 0.5 + 0.5 * Math.sin(clock * 6) * 0.3 : Math.min(1, (this.coach.opts.now() - s.pressAt) / s.hold);
      ctx.fillStyle = s.release ? "#9fe7ff" : COLORS.goldBright;
      ctx.fillRect(x + 6, y + h + 3, (w - 12) * frac, M.bar);
      if (s.release && s.hold === true)
        this.text(this.labels.releaseCue, x + w / 2, y - 5, M.release, "#9fe7ff", "center");
    }
    ctx.restore();
  }
  drawTrack(p, x0, y, w, alpha, M = TRACK_DESK) {
    const timed = p.steps.filter((s) => s.timed);
    if (!timed.length)
      return;
    const ctx = this.ctx;
    const COLORS = this.colors;
    const { GREAT_FRACTION, PERFECT_FLOOR, PERFECT_FRACTION } = COACH_TIMING;
    const lineX = x0 + w * 0.28;
    const now = p === this.coach.prompt ? this.coach.opts.now() : p.endedAt;
    ctx.save();
    ctx.globalAlpha = alpha;
    this.roundRect(x0, y, w, M.rail, M.rail / 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.fill();
    ctx.strokeStyle = "rgba(212, 175, 106, 0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();
    const cur = timed.find((s) => s.status === "pending") || timed[timed.length - 1];
    const zone = (sE, sL, color) => {
      const l = Math.max(x0, lineX - sL * M.pps);
      ctx.fillStyle = color;
      ctx.fillRect(l, y + (M.rail - M.zone) / 2, Math.min(x0 + w, lineX + sE * M.pps) - l, M.zone);
    };
    const hE = cur.at - cur.early;
    const hL = cur.late - cur.at;
    zone(hE, hL, "rgba(184, 240, 160, 0.22)");
    zone(hE * GREAT_FRACTION, hL * GREAT_FRACTION, "rgba(159, 231, 255, 0.30)");
    zone(Math.max(PERFECT_FLOOR, hE * PERFECT_FRACTION), Math.max(PERFECT_FLOOR, hL * PERFECT_FRACTION), "rgba(255, 224, 138, 0.55)");
    ctx.fillStyle = COLORS.goldBright;
    ctx.shadowColor = COLORS.goldBright;
    ctx.shadowBlur = 8;
    ctx.fillRect(lineX - 1.5, y - M.lineUp, 3, M.lineH);
    ctx.shadowBlur = 0;
    for (const s of timed) {
      const t = s.status === "done" ? s.pressAt : now;
      const mx = lineX + (s.at - t) * M.pps;
      if (mx < x0 - 6 || mx > x0 + w + 6)
        continue;
      const isCur = s === cur && s.status === "pending";
      ctx.save();
      ctx.translate(mx, y + M.rail / 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = s.status === "done" ? COLORS[s.grade] || COLORS.gold : s.status === "missed" ? COLORS.MISS : isCur ? "#ffffff" : "#bfb8a6";
      ctx.fillRect(-M.mark, -M.mark, 2 * M.mark, 2 * M.mark);
      ctx.strokeStyle = "#1a1406";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-M.mark, -M.mark, 2 * M.mark, 2 * M.mark);
      ctx.restore();
      if (M.markText)
        this.text(this.stepGlyph(s), mx, y + 10, M.markText, "#1a1406", "center");
    }
    ctx.restore();
  }
  drawPrompt(p, alpha) {
    const { x, y, w } = this.panel;
    const ctx = this.ctx;
    const lx = x + 16;
    ctx.save();
    ctx.globalAlpha = alpha;
    this.text(p.title, lx, y + 28, 20, this.colors.goldBright, "left", TITLE_FONT);
    this.wrapText(p.hint || "", lx, y + 50, COL_LEFT - 26, 12, "#d9d3c3", 16, 3);
    ctx.restore();
    const cx0 = x + COL_LEFT;
    const cw = w - COL_LEFT - COL_RIGHT;
    const n = p.steps.length;
    if (n) {
      const kw = (s) => s.mod ? 80 : 66;
      const gap = n > 4 ? 14 : 22;
      const total = p.steps.reduce((a, s) => a + kw(s), 0) + gap * (n - 1);
      let kx = cx0 + (cw - total) / 2;
      p.steps.forEach((s, i) => {
        if (i)
          this.text("›", kx - gap / 2, y + 44, 18, "rgba(212, 175, 106, 0.7)", "center");
        this.drawKey(s, kx, y + 9, kw(s), 58, p === this.coach.prompt && i === p.index, alpha);
        kx += kw(s) + gap;
      });
    } else {
      ctx.save();
      ctx.globalAlpha = alpha;
      this.text(p.idleText || this.labels.standStill, cx0 + cw / 2, y + 46, 22, "#e8e2cf", "center");
      ctx.restore();
    }
    this.drawTrack(p, cx0 + 12, y + 80, cw - 24, alpha);
  }
  drawLinkTint() {
    const k = (1 - this.coach.linkScale) / (1 - COACH_TIMING.LINK.scale);
    if (k <= 0)
      return;
    const ctx = this.ctx;
    const W = this.worldWidth();
    const H = this.worldHeight();
    ctx.save();
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.95);
    g.addColorStop(0, "rgba(40, 90, 140, 0)");
    g.addColorStop(1, `rgba(20, 50, 90, ${0.42 * k})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(120, 190, 255, ${0.07 * k})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  captionAge() {
    const cap = this.coach.caption;
    if (!cap)
      return -1;
    const age = this.coach.clock - cap.born;
    if (age < COACH_TIMING.CAPTION_TIME)
      return age;
    this.coach.caption = null;
    return -1;
  }
  drawCaption() {
    const age = this.captionAge();
    if (age < 0)
      return;
    const cap = this.coach.caption;
    const ctx = this.ctx;
    if (!cap.lines) {
      ctx.font = `normal 14px ${FONT}`;
      const lines = [];
      let line = "";
      for (const ch of cap.intro) {
        if (ctx.measureText(line + ch).width > CAPTION_W && line && !NO_LINE_START.includes(ch)) {
          lines.push(line);
          line = ch;
        } else
          line += ch;
      }
      if (line)
        lines.push(line);
      cap.lines = lines.slice(0, 2);
      cap.width = Math.max(0, ...cap.lines.map((l) => ctx.measureText(l).width));
    }
    const W = this.worldWidth();
    const y = 92;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, age / 0.12, (COACH_TIMING.CAPTION_TIME - age) / 0.5));
    ctx.font = `bold 26px ${TITLE_FONT}`;
    const w = Math.max(ctx.measureText(cap.name).width, cap.width) + 64;
    this.roundRect(W / 2 - w / 2, y, w, 48 + (cap.lines.length ? 6 + 20 * cap.lines.length : 0), 10);
    ctx.fillStyle = "rgba(8, 8, 12, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "rgba(212, 175, 106, 0.6)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.shadowColor = "#ffd280";
    ctx.shadowBlur = 12;
    this.text(cap.name, W / 2, y + 34, 26, this.colors.goldBright, "center", TITLE_FONT);
    ctx.shadowBlur = 0;
    cap.lines.forEach((l, i) => this.text(l, W / 2, y + 66 + i * 20, 14, "#e8e2cf", "center", FONT, "normal"));
    ctx.restore();
  }
  drawPanel(x, y, w, h, r, colL, colR, ruleInset) {
    const ctx = this.ctx;
    this.roundRect(x, y, w, h, r);
    const bg = ctx.createLinearGradient(0, y, 0, y + h);
    bg.addColorStop(0, "rgba(14, 13, 19, 0.86)");
    bg.addColorStop(1, "rgba(4, 4, 7, 0.92)");
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(212, 175, 106, 0.55)";
    ctx.stroke();
    ctx.fillStyle = "rgba(212, 175, 106, 0.35)";
    ctx.fillRect(x + colL, y + ruleInset, 1, h - 2 * ruleInset);
    ctx.fillRect(x + w - colR, y + ruleInset, 1, h - 2 * ruleInset);
  }
  drawRight(rx, y, showFinished, R, fitW = 0) {
    const ctx = this.ctx;
    const { clock, pops, finished, combo } = this.coach;
    const { RESULT_TIME, POP_TIME } = COACH_TIMING;
    const last = pops[pops.length - 1];
    if (showFinished && finished.outcome && (!last || last.born < finished.endedClock)) {
      const good = finished.type === "punish" ? finished.hits > 0 : !finished.damaged;
      const a = 1 - Math.max(0, clock - finished.endedClock - RESULT_TIME * 0.6) / (RESULT_TIME * 0.4);
      ctx.globalAlpha = Math.max(0, a);
      this.text(finished.outcome, rx, y + R.outcomeY, R.outcome, good ? "#ffe08a" : "#ff6b6b", "center", TITLE_FONT, "bold", fitW);
      ctx.globalAlpha = 1;
    } else if (last && clock - last.born < POP_TIME) {
      const t = (clock - last.born) / POP_TIME;
      ctx.globalAlpha = 1 - t * t;
      ctx.shadowColor = last.color;
      ctx.shadowBlur = R.blur;
      this.text(last.text, rx, y + R.popY - R.rise * t, R.pop + R.grow * (1 - t) * (1 - t), last.color, "center", TITLE_FONT, "bold", fitW);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
    this.text(combo > 0 ? `COMBO ×${combo}` : "COMBO", rx, y + R.comboY, combo > 0 ? R.combo : R.comboIdle, combo > 0 ? this.colors.goldBright : "#5f5c55", "center", TITLE_FONT, "bold", fitW);
  }
  draw() {
    if (!this.coach.enabled)
      return;
    this.drawLinkTint();
    if (this.touch) {
      this.drawTouch();
      return;
    }
    this.drawCaption();
    const { x, y, w, h } = this.panel;
    const { clock, prompt, finished, targetName } = this.coach;
    const ctx = this.ctx;
    ctx.save();
    this.drawPanel(x, y, w, h, 12, COL_LEFT, COL_RIGHT, 12);
    const showFinished = finished && clock - finished.endedClock < COACH_TIMING.RESULT_TIME;
    if (prompt)
      this.drawPrompt(prompt, 1);
    else if (showFinished)
      this.drawPrompt(finished, Math.max(0.25, 1 - (clock - finished.endedClock) / COACH_TIMING.RESULT_TIME));
    else {
      this.text(this.labels.panelTitle, x + 16, y + 34, 20, "rgba(255, 210, 128, 0.75)", "left", TITLE_FONT);
      this.wrapText(this.labels.idleDesc(targetName), x + 16, y + 56, COL_LEFT - 22, 12, this.colors.dim, 16, 3);
      this.text(this.labels.waiting(targetName), x + COL_LEFT + (w - COL_LEFT - COL_RIGHT) / 2, y + 50, 16, this.colors.dim, "center", FONT, "normal");
    }
    this.drawRight(x + w - COL_RIGHT / 2, y, showFinished, RIGHT_DESK);
    this.text(this.labels.closeHint, x + w - 10, y + 16, 10, "#6c685f", "right", FONT, "normal");
    ctx.restore();
  }
  drawTouch() {
    const { clock, prompt, finished, targetName } = this.coach;
    if (clock - this.touchBoxAt > 0.5 || clock < this.touchBoxAt) {
      this.touchBox = this.touch.box();
      this.touchBoxAt = clock;
    }
    const B = this.touchBox;
    if (!B || !(B.s > 0))
      return;
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(1 / B.s, 0, 0, 1 / B.s, -B.ox / B.s, -B.oy / B.s);
    const w = Math.max(0, Math.min(TOUCH_W, B.right - B.left));
    const x = (B.left + B.right - w) / 2;
    const y = B.top;
    const colL = w < 400 ? 82 : 96;
    const colR = w < 400 ? 58 : 68;
    this.drawPanel(x, y, w, TOUCH_H, 10, colL, colR, 8);
    const showFinished = finished && clock - finished.endedClock < COACH_TIMING.RESULT_TIME;
    if (prompt)
      this.drawTouchPrompt(prompt, 1, x, y, w, colL, colR);
    else if (showFinished)
      this.drawTouchPrompt(finished, Math.max(0.25, 1 - (clock - finished.endedClock) / COACH_TIMING.RESULT_TIME), x, y, w, colL, colR);
    else {
      const cx = x + colL + (w - colL - colR) / 2;
      this.text(this.labels.panelTitle, x + 8, y + 33, 13, "rgba(255, 210, 128, 0.75)", "left", TITLE_FONT);
      this.text(this.labels.waiting(targetName), cx, y + 26, 12, this.colors.dim, "center", FONT, "normal");
      this.text(this.labels.touchWaitingHint, cx, y + 45, 9, this.colors.dim, "center", FONT, "normal");
    }
    this.drawRight(x + w - colR / 2, y, showFinished, RIGHT_TOUCH, colR - 8);
    this.text(this.labels.touchCloseHint(this.touch.toggle), x + w - 6, y + 11, 9, "#6c685f", "right", FONT, "normal");
    if (this.captionAge() >= 0)
      this.drawTouchCaption(x + w / 2, y + TOUCH_H + 4, B);
    ctx.restore();
  }
  drawTouchPrompt(p, alpha, x, y, w, colL, colR) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    const title = this.textLines(this.say(p.title), colL - 14, `bold 13px ${TITLE_FONT}`, 2);
    title.forEach((l, i) => this.text(l, x + 8, y + (title.length > 1 ? 24 : 33) + i * 17, 13, this.colors.goldBright, "left", TITLE_FONT));
    ctx.restore();
    const cx0 = x + colL;
    const cw = w - colL - colR;
    const n = p.steps.length;
    if (n) {
      const widths = p.steps.map((s) => {
        ctx.font = `bold 13px ${FONT}`;
        const g = ctx.measureText(this.stepGlyph(s)).width;
        ctx.font = `normal 9px ${FONT}`;
        const lbl = s.hold ? `${this.say(s.label)}${this.labels.holdSuffix}` : this.say(s.label);
        return Math.max(34, g + 14, ctx.measureText(lbl).width + 10);
      });
      const sum = widths.reduce((a, b) => a + b, 0);
      const gap = sum + 10 * (n - 1) <= cw - 8 ? 10 : 4;
      let kx = cx0 + (cw - sum - gap * (n - 1)) / 2;
      p.steps.forEach((s, i) => {
        if (i)
          this.text("›", kx - gap / 2, y + 25, 11, "rgba(212, 175, 106, 0.7)", "center");
        this.drawKey(s, kx, y + 6, widths[i], 31, p === this.coach.prompt && i === p.index, alpha, KEY_TOUCH);
        kx += widths[i] + gap;
      });
    } else {
      ctx.save();
      ctx.globalAlpha = alpha;
      this.text(this.say(p.idleText || this.labels.standStill), cx0 + cw / 2, y + 31, 13, "#e8e2cf", "center");
      ctx.restore();
    }
    this.drawTrack(p, cx0 + 8, y + 44, cw - 16, alpha, TRACK_TOUCH);
  }
  drawTouchCaption(cx, top, B) {
    const cap = this.coach.caption;
    const maxW = Math.min(520, B.capRight - B.capLeft);
    if (maxW < 120)
      return;
    const age = this.coach.clock - cap.born;
    const lines = this.textLines(this.say(cap.intro), maxW - 20, `normal 11px ${FONT}`, Math.min(3, Math.floor((B.bottom - top - 28) / 14)));
    const name = this.say(cap.name);
    const ctx = this.ctx;
    ctx.font = `bold 14px ${TITLE_FONT}`;
    let w = ctx.measureText(name).width;
    ctx.font = `normal 11px ${FONT}`;
    for (const l of lines)
      w = Math.max(w, ctx.measureText(l).width);
    w = Math.min(maxW, w + 24);
    const x = Math.min(Math.max(cx - w / 2, B.capLeft), B.capRight - w);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, age / 0.12, (COACH_TIMING.CAPTION_TIME - age) / 0.5));
    this.roundRect(x, top, w, 26 + 14 * lines.length, 8);
    ctx.fillStyle = "rgba(8, 8, 12, 0.78)";
    ctx.fill();
    ctx.strokeStyle = "rgba(212, 175, 106, 0.6)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.shadowColor = "#ffd280";
    ctx.shadowBlur = 8;
    this.text(name, x + w / 2, top + 18, 14, this.colors.goldBright, "center", TITLE_FONT);
    ctx.shadowBlur = 0;
    lines.forEach((l, i) => this.text(l, x + w / 2, top + 34 + i * 14, 11, "#e8e2cf", "center", FONT, "normal"));
    ctx.restore();
  }
}
// packages/action-3d/math.js
var TAU = Math.PI * 2;
var DEG = Math.PI / 180;
function wrapAngle(a) {
  a = (a + Math.PI) % TAU;
  if (a < 0)
    a += TAU;
  return a - Math.PI;
}
function curveAt(pts, x, fallback = null) {
  if (!pts?.length)
    return fallback;
  if (x <= pts[0][0])
    return pts[0][1];
  for (let i = 1;i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      return y0 + (y1 - y0) * (x - x0) / Math.max(0.000001, x1 - x0);
    }
  }
  return pts[pts.length - 1][1];
}
function pointInBoxMarker(marker, p) {
  if (!marker)
    return false;
  const dx = p.x - marker.center[0];
  const dy = p.y - marker.center[1];
  const dz = p.z - marker.center[2];
  const c = Math.cos(marker.yaw || 0);
  const s = Math.sin(marker.yaw || 0);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  return Math.abs(lx) <= marker.halfExtents[0] && Math.abs(dy) <= marker.halfExtents[1] && Math.abs(lz) <= marker.halfExtents[2];
}
function arenaYawToActorYaw(yaw) {
  return (yaw || 0) + Math.PI / 2;
}
function hFovToVFovDeg(hFovDeg, aspect) {
  return 2 * Math.atan(Math.tan(hFovDeg * DEG * 0.5) / Math.max(aspect || 1, 1)) / DEG;
}
// packages/action-3d/Stage.js
import * as THREE from "three";
import { MeshBVH, acceleratedRaycast } from "three-mesh-bvh";
THREE.Mesh.prototype.raycast = acceleratedRaycast;
var VARIANT_KEYS = ["transparent", "depthWrite", "emissiveMap", "alphaTest", "side", "wireframe", "flatShading", "fog"];
var TEXTURE_SLOTS = [
  "map",
  "normalMap",
  "roughnessMap",
  "metalnessMap",
  "emissiveMap",
  "aoMap",
  "alphaMap",
  "envMap",
  "bumpMap",
  "displacementMap",
  "lightMap"
];
var toColor = (c, fallback) => {
  if (c == null)
    return new THREE.Color(fallback);
  if (Array.isArray(c))
    return new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
  return new THREE.Color(c);
};
function isTextureUploadReady(tex) {
  if (!tex || !tex.isTexture)
    return false;
  if (tex.isDataTexture || tex.isCompressedTexture || tex.isFramebufferTexture)
    return true;
  const img = tex.image;
  if (!img)
    return false;
  if (typeof HTMLImageElement !== "undefined" && img instanceof HTMLImageElement) {
    return !!(img.complete && img.naturalWidth > 0);
  }
  return true;
}
function collectTextures(root, out) {
  if (!root?.traverse)
    return;
  root.traverse((o) => {
    if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite)
      return;
    if (o.userData?.skipWarmUp)
      return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (let i = 0;i < mats.length; i++) {
      const m = mats[i];
      if (!m)
        continue;
      for (let s = 0;s < TEXTURE_SLOTS.length; s++) {
        const t = m[TEXTURE_SLOTS[s]];
        if (t?.isTexture)
          out.add(t);
      }
      if (m.uniforms) {
        for (const key in m.uniforms) {
          const val = m.uniforms[key]?.value;
          if (val?.isTexture)
            out.add(val);
        }
      }
    }
  });
}

class Stage {
  constructor(container, { mobile = false, fov = 55, antialias = true, renderer = null } = {}) {
    this.mobile = !!mobile;
    const width = typeof innerWidth === "number" ? innerWidth : 1280;
    const height = typeof innerHeight === "number" ? innerHeight : 720;
    const dpr = typeof devicePixelRatio === "number" ? devicePixelRatio : 1;
    const r = renderer || new THREE.WebGLRenderer({ antialias, powerPreference: "high-performance" });
    this.shadowSize = this.mobile ? 1024 : 2048;
    if (!renderer) {
      r.setPixelRatio(Math.min(dpr, this.mobile ? 1 : 1.5));
      r.setSize(width, height);
      r.toneMapping = THREE.ACESFilmicToneMapping;
      r.toneMappingExposure = 1;
      r.outputColorSpace = THREE.SRGBColorSpace;
      r.shadowMap.enabled = true;
      if (!r.shadowMap.type)
        r.shadowMap.type = THREE.PCFShadowMap;
    }
    if (container && r.domElement)
      container.appendChild(r.domElement);
    this.renderer = r;
    this.scene = new THREE.Scene;
    this.camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 3000);
    this.sun = null;
    this.hemi = null;
    this.skyDome = null;
    this.pointLights = [];
    this.sunDir = new THREE.Vector3(-0.4, -1, -0.3).normalize();
    this.arenaRoot = null;
    this.warmUpVariants = [];
    this.shadowThrottle = {
      enabled: false,
      minMoveDist: 3.5,
      maxIntervalFrames: 6,
      framesSinceUpdate: 0,
      lastSunX: Infinity,
      lastSunZ: Infinity
    };
    this._onResize = () => {
      if (typeof innerWidth !== "number" || typeof innerHeight !== "number")
        return;
      r.setSize?.(innerWidth, innerHeight);
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.updateProjectionMatrix();
    };
    if (typeof addEventListener === "function")
      addEventListener("resize", this._onResize);
  }
  get dom() {
    return this.renderer?.domElement ?? null;
  }
  registerWarmUpVariant(variant) {
    if (!variant?.root || typeof variant.mutate !== "function")
      return () => {};
    this.warmUpVariants.push(variant);
    return () => {
      const idx = this.warmUpVariants.indexOf(variant);
      if (idx >= 0)
        this.warmUpVariants.splice(idx, 1);
    };
  }
  async warmUp({ targets = null, variants = [], extraObjects = [], initTextures = true, async: useAsyncOpt = true } = {}) {
    const r = this.renderer;
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    const stats = {
      compiledPasses: 0,
      variantPasses: 0,
      extraObjectsCompiled: 0,
      texturesInitialized: 0,
      usedAsync: false,
      durationMs: 0,
      skipped: false
    };
    if (!r || typeof r.compile !== "function" && typeof r.compileAsync !== "function") {
      stats.skipped = true;
      return stats;
    }
    const useAsync = !!(useAsyncOpt && typeof r.compileAsync === "function");
    stats.usedAsync = useAsync;
    const runCompile = async (obj, targetScene) => {
      if (useAsync)
        await r.compileAsync(obj, this.camera, targetScene);
      else
        r.compile(obj, this.camera, targetScene);
      stats.compiledPasses++;
    };
    const skipped = [];
    for (let i = this.scene.children.length - 1;i >= 0; i--) {
      const child = this.scene.children[i];
      if (child?.userData?.skipWarmUp) {
        skipped.push(child);
        this.scene.remove(child);
      }
    }
    let warmGroup = null;
    if (extraObjects?.length) {
      warmGroup = new THREE.Group;
      warmGroup.name = "__3a_warmup__";
      for (let i = 0;i < extraObjects.length; i++) {
        if (extraObjects[i])
          warmGroup.add(extraObjects[i]);
      }
      if (warmGroup.children.length) {
        this.scene.add(warmGroup);
        stats.extraObjectsCompiled = warmGroup.children.length;
      } else {
        warmGroup = null;
      }
    }
    try {
      if (targets?.length) {
        for (let i = 0;i < targets.length; i++) {
          if (targets[i])
            await runCompile(targets[i], this.scene);
        }
        if (warmGroup)
          await runCompile(warmGroup, this.scene);
      } else {
        await runCompile(this.scene, this.scene);
      }
      const allVariants = this.warmUpVariants.length || variants?.length ? [...this.warmUpVariants, ...variants || []] : [];
      for (let vi = 0;vi < allVariants.length; vi++) {
        const entry = allVariants[vi];
        if (!entry?.root || typeof entry.mutate !== "function")
          continue;
        const seen = new Set;
        const saved = [];
        entry.root.traverse((o) => {
          if (!o.isMesh || o.userData?.skipWarmUp)
            return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (let mi = 0;mi < mats.length; mi++) {
            const m = mats[mi];
            if (!m || seen.has(m))
              continue;
            seen.add(m);
            const snap = {};
            for (let ki = 0;ki < VARIANT_KEYS.length; ki++) {
              const k = VARIANT_KEYS[ki];
              snap[k] = m[k];
            }
            const ret = entry.mutate(m);
            let changed = ret === true;
            if (!changed) {
              for (let ki = 0;ki < VARIANT_KEYS.length; ki++) {
                const k = VARIANT_KEYS[ki];
                if (m[k] !== snap[k]) {
                  changed = true;
                  break;
                }
              }
            }
            if (changed)
              m.needsUpdate = true;
            saved.push({ m, snap, changed });
          }
        });
        try {
          await runCompile(entry.root, this.scene);
          stats.variantPasses++;
        } finally {
          for (let si = 0;si < saved.length; si++) {
            const { m, snap, changed } = saved[si];
            for (let ki = 0;ki < VARIANT_KEYS.length; ki++) {
              const k = VARIANT_KEYS[ki];
              m[k] = snap[k];
            }
            if (changed)
              m.needsUpdate = true;
          }
        }
      }
      if (initTextures && typeof r.initTexture === "function") {
        const textures = new Set;
        if (this.scene.environment?.isTexture)
          textures.add(this.scene.environment);
        if (targets?.length) {
          for (let i = 0;i < targets.length; i++)
            collectTextures(targets[i], textures);
          if (warmGroup)
            collectTextures(warmGroup, textures);
        } else {
          collectTextures(this.scene, textures);
        }
        for (const tex of textures) {
          if (!isTextureUploadReady(tex))
            continue;
          try {
            r.initTexture(tex);
            stats.texturesInitialized++;
          } catch {}
        }
      }
    } finally {
      if (warmGroup) {
        this.scene.remove(warmGroup);
        for (let i = 0;i < warmGroup.children.length; i++) {
          const obj = warmGroup.children[i];
          if (obj.userData?.disposeGeometryAfterWarmUp)
            obj.geometry?.dispose?.();
          if (obj.isSkinnedMesh)
            obj.skeleton?.boneTexture?.dispose?.();
        }
      }
      for (let i = skipped.length - 1;i >= 0; i--) {
        this.scene.add(skipped[i]);
      }
      stats.durationMs = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
    }
    return stats;
  }
  setupEnvironment(arena = {}, { skyDomeTexture = null } = {}) {
    const s = this.scene;
    if (this.sun) {
      s.remove(this.sun, this.sun.target);
      this.sun = null;
    }
    if (this.hemi) {
      s.remove(this.hemi);
      this.hemi = null;
    }
    if (this.skyDome) {
      s.remove(this.skyDome);
      this.skyDome.geometry?.dispose?.();
      this.skyDome.material?.dispose?.();
      this.skyDome = null;
    }
    if (this.pointLights.length) {
      for (let i = 0;i < this.pointLights.length; i++)
        s.remove(this.pointLights[i]);
      this.pointLights.length = 0;
    }
    if (arena.exposure != null && this.renderer) {
      this.renderer.toneMappingExposure = arena.exposure;
    }
    const skyC = arena.sky?.color ? new THREE.Color().setRGB(...arena.sky.color) : new THREE.Color(9083824);
    const fog = arena.fog || {};
    const fogC = toColor(fog.color, skyC.getHex());
    s.background = skyC.clone();
    s.fog = fog.density ? new THREE.FogExp2(fogC, fog.density) : new THREE.Fog(fogC, fog.near ?? 30, fog.far ?? 400);
    this.camera.far = arena.cameraFar ?? Math.max(600, (fog.far ?? 400) * 1.5);
    this.camera.updateProjectionMatrix();
    const ground = fogC.clone().multiplyScalar(0.35);
    if (this.renderer?.getContext) {
      const envScene = new THREE.Scene;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { top: { value: skyC }, mid: { value: fogC }, bot: { value: ground } },
        vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: "uniform vec3 top, mid, bot; varying vec3 vP; void main(){ float h = normalize(vP).y;" + " vec3 c = h > 0. ? mix(mid, top, pow(h, .6)) : mix(mid, bot, pow(-h, .5)); gl_FragColor = vec4(c, 1.); }"
      }));
      envScene.add(dome);
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment?.dispose?.();
      this.scene.environment = pmrem.fromScene(envScene, 0.04).texture;
      pmrem.dispose();
    }
    this.scene.environmentIntensity = arena.environmentIntensity ?? 0.6;
    const sun = arena.sun || {};
    const dir = new THREE.Vector3(...sun.direction || [-0.4, -1, -0.3]).normalize();
    if (dir.y > 0)
      dir.negate();
    this.sunDir = dir;
    const light = new THREE.DirectionalLight(toColor(sun.color, 16773596), sun.intensity ?? 3);
    light.castShadow = sun.castShadow ?? true;
    light.shadow.mapSize.set(this.shadowSize, this.shadowSize);
    const S = sun.shadowExtent ?? 22;
    Object.assign(light.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: sun.shadowNear ?? 1, far: sun.shadowFar ?? 200 });
    light.shadow.bias = sun.shadowBias ?? -0.0004;
    light.shadow.normalBias = sun.shadowNormalBias ?? 0.03;
    s.add(light, light.target);
    this.sun = light;
    this.hemi = new THREE.HemisphereLight(skyC, ground, arena.hemiIntensity ?? 0.35);
    s.add(this.hemi);
    if (Array.isArray(arena.pointLights) && arena.pointLights.length) {
      this.addPointLights(arena.pointLights);
    }
    if (skyDomeTexture) {
      this.mountSkyDome(skyDomeTexture, arena.sky?.dome || {});
    }
  }
  addPointLights(lights = []) {
    for (let i = 0;i < lights.length; i++) {
      const fl = lights[i];
      if (!fl?.pos)
        continue;
      const pl = new THREE.PointLight(toColor(fl.color, 16749650), fl.intensity ?? 10, fl.distance ?? fl.dist ?? 16, fl.decay ?? 1.8);
      pl.position.set(fl.pos[0], fl.pos[1], fl.pos[2]);
      this.scene.add(pl);
      this.pointLights.push(pl);
    }
    return this.pointLights;
  }
  mountSkyDome(skyTexture, opts = {}) {
    if (!skyTexture)
      return null;
    if (this.skyDome) {
      this.scene.remove(this.skyDome);
      this.skyDome.geometry?.dispose?.();
      this.skyDome.material?.dispose?.();
      this.skyDome = null;
    }
    const radius = opts.radius ?? 1800;
    if (this.camera.far < radius + 400) {
      this.camera.far = radius + 800;
      this.camera.updateProjectionMatrix();
    }
    const fogC = opts.fogColor ? toColor(opts.fogColor, 10331566) : this.scene.fog?.color ? this.scene.fog.color.clone() : new THREE.Color(10331566);
    const tint = opts.tint || [1.18, 1.21, 1.25];
    const repeatX = opts.repeatX ?? 1.5;
    const offsetX = opts.offsetX ?? 0.18;
    const fogMix = opts.fogMix ?? 0.38;
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uSkyTex: { value: skyTexture },
        uFogColor: { value: fogC },
        uSkyTint: { value: new THREE.Vector3(tint[0], tint[1], tint[2]) },
        uSkyParams: { value: new THREE.Vector3(repeatX, offsetX, fogMix) }
      },
      vertexShader: [
        "varying vec3 vDir;",
        "void main() {",
        "  vDir = normalize(position);",
        "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
        "}"
      ].join(`
`),
      fragmentShader: [
        "uniform sampler2D uSkyTex;",
        "uniform vec3 uFogColor;",
        "uniform vec3 uSkyTint;",
        "uniform vec3 uSkyParams;",
        "varying vec3 vDir;",
        "void main() {",
        "  float phi = atan(vDir.z, vDir.x) / 6.2831853 + 0.5;",
        "  float elev = clamp(vDir.y, 0.0, 1.0);",
        "  vec2 uv = vec2(fract(phi * uSkyParams.x + uSkyParams.y), clamp(1.0 - elev * 1.15, 0.04, 0.96));",
        "  vec3 cloud = texture2D(uSkyTex, uv).rgb * uSkyTint;",
        "  vec3 skyCol = mix(uFogColor, mix(cloud, uFogColor * 1.06, uSkyParams.z), smoothstep(0.02, 0.36, elev));",
        "  gl_FragColor = vec4(skyCol, 1.0);",
        "  #include <colorspace_fragment>",
        "}"
      ].join(`
`)
    }));
    skyDome.renderOrder = -1000;
    skyDome.frustumCulled = false;
    skyDome.userData.skipWarmUp = false;
    this.scene.add(skyDome);
    this.skyDome = skyDome;
    return skyDome;
  }
  applyArenaRvtBlending(arenaScene, rvtConfig, {
    rvtTexture = null,
    topLayerTexture = null,
    materialFilter = null,
    groundSlabFilter = null,
    hideSkyMeshes = true
  } = {}) {
    if (!arenaScene || !rvtTexture && !topLayerTexture)
      return 0;
    const matchMaterial = typeof materialFilter === "function" ? materialFilter : materialFilter instanceof RegExp ? (name) => materialFilter.test(name) : (name) => /^(MF_LYS_Rock_|MF_HFM_Rock_|MF_HFS_Rock_|MF_HYS_Rock_|MI_Mossy_|MI_Nordic_Beach_|MI_Forest_Roots|MI_Huge_Icelandic|MI_Massive_Nordic|MI_Japanese_Shrine_Stone_Floor|MF_mountain_ybf)/.test(name);
    const matchGroundSlab = typeof groundSlabFilter === "function" ? groundSlabFilter : groundSlabFilter instanceof RegExp ? (name) => groundSlabFilter.test(name) : (name) => /^MF_LYS_Rock_(31|63|64)$/.test(name) || /^MF_HYS_Rock_17$/.test(name) || /^MF_HFM_Rock_(24|53)$/.test(name) || /^MF_HFS_Rock_Py_32$/.test(name) || /^MI_(Mossy_Rocks|Mossy_Embankment|Mossy_Mounds|Forest_Roots|Japanese_Shrine_Stone_Floor|Nordic_Beach_Boulder)/i.test(name);
    const rvtUniforms = rvtTexture && rvtConfig?.origin && rvtConfig?.span ? {
      uRvtTex: { value: rvtTexture },
      uRvtOrigin: { value: new THREE.Vector2(rvtConfig.origin[0], rvtConfig.origin[1]) },
      uRvtSpan: { value: rvtConfig.span },
      uRvtHRange: { value: new THREE.Vector2(rvtConfig.heightMin ?? -6, rvtConfig.heightMax ?? 6) }
    } : null;
    const uniqueMats = new Set;
    arenaScene.traverse((o) => {
      if (!o.isMesh)
        return;
      if (hideSkyMeshes && o.name?.includes("SM_SkySphere")) {
        o.visible = false;
        return;
      }
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (let i = 0;i < mats.length; i++) {
        if (mats[i])
          uniqueMats.add(mats[i]);
      }
    });
    let patchedCount = 0;
    for (const m of uniqueMats) {
      const n = m.name || "";
      if (!matchMaterial(n, m))
        continue;
      const isGroundSlab = !!matchGroundSlab(n, m);
      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (shader, renderer) => {
        if (prev)
          prev(shader, renderer);
        if (rvtUniforms)
          Object.assign(shader.uniforms, rvtUniforms);
        if (topLayerTexture)
          shader.uniforms.uTopMossTex = { value: topLayerTexture };
        shader.uniforms.uIsGroundSlab = { value: isGroundSlab ? 1 : 0 };
        if (!shader.vertexShader.includes("varying vec3 vRvtWorldPos;")) {
          shader.vertexShader = `varying vec3 vRvtWorldPos;
varying vec3 vRvtWorldUp;
varying vec2 vRvtLocalXZ;
` + shader.vertexShader.replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
              vec4 rvtWp = vec4(transformed, 1.0);
              vec3 rvtWn = objectNormal;
              #ifdef USE_INSTANCING
                rvtWp = instanceMatrix * rvtWp;
                rvtWn = mat3(instanceMatrix) * rvtWn;
                vec3 rvtPivot = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
              #else
                vec3 rvtPivot = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
              #endif
              rvtWp = modelMatrix * rvtWp;
              rvtWn = normalize(mat3(modelMatrix) * rvtWn);
              vRvtWorldPos = rvtWp.xyz;
              vRvtWorldUp = rvtWn;
              vRvtLocalXZ = rvtWp.xz - rvtPivot.xz;`);
          const topBlock = topLayerTexture ? `
            float upMask = smoothstep(0.46, 0.86, vRvtWorldUp.y);
            vec3 topSample = texture2D(uTopMossTex, vRvtWorldPos.xz * 0.36).rgb;
            vec3 topMoss = pow(max(topSample, vec3(0.0)), vec3(2.2)) * vec3(0.86, 0.96, 0.72);
            float mPatch = smoothstep(0.28, 0.76, sin(vRvtWorldPos.x * 0.42 + cos(vRvtWorldPos.z * 0.39) * 1.9) * 0.5 + 0.5);
            diffuseColor.rgb = mix(diffuseColor.rgb, topMoss, upMask * mPatch * (0.34 + 0.28 * uIsGroundSlab));
          ` : "";
          const rvtBlock = rvtUniforms ? `
            vec2 rvtUv = (vRvtWorldPos.xz - uRvtOrigin) / uRvtSpan;
            if (rvtUv.x > 0.002 && rvtUv.x < 0.998 && rvtUv.y > 0.002 && rvtUv.y < 0.998) {
              vec4 rvtSample = texture2D(uRvtTex, rvtUv);
              vec3 rvtLin = pow(max(rvtSample.rgb, vec3(0.0)), vec3(2.2));
              float terrainH = mix(uRvtHRange.x, uRvtHRange.y, rvtSample.a);
              float dy = vRvtWorldPos.y - terrainH;
              float hBlend = 1.0 - smoothstep(-0.08, mix(0.65, 0.42, uIsGroundSlab), dy);
              float localDist = length(vRvtLocalXZ);
              float rimBlend = uIsGroundSlab * smoothstep(1.05, 2.35, localDist) * 0.92;
              ${topBlock}
              float slabBase = uIsGroundSlab * 0.48;
              float rvtWeight = clamp(max(max(hBlend * mix(0.72, 0.98, uIsGroundSlab), rimBlend), slabBase), 0.0, 0.99);
              vec3 rvtTint = rvtLin / max(dot(rvtLin, vec3(0.333)), 0.035);
              vec3 rockMatched = mix(diffuseColor.rgb, diffuseColor.rgb * clamp(rvtTint, vec3(0.55), vec3(1.25)) * 0.68, uIsGroundSlab * 0.72);
              diffuseColor.rgb = mix(rockMatched, rvtLin, rvtWeight);
            }
          ` : topBlock;
          shader.fragmentShader = (rvtUniforms ? `uniform sampler2D uRvtTex;
uniform vec2 uRvtOrigin;
uniform float uRvtSpan;
uniform vec2 uRvtHRange;
` : "") + (topLayerTexture ? `uniform sampler2D uTopMossTex;
` : "") + `uniform float uIsGroundSlab;
varying vec3 vRvtWorldPos;
varying vec3 vRvtWorldUp;
varying vec2 vRvtLocalXZ;
` + shader.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
{${rvtBlock}}`);
        }
      };
      m.customProgramCacheKey = () => `3a-rvt-v1-${rvtUniforms ? 1 : 0}-${topLayerTexture ? 1 : 0}-${isGroundSlab ? 1 : 0}`;
      m.needsUpdate = true;
      patchedCount++;
    }
    return patchedCount;
  }
  mountArenaMesh(arenaScene, arenaJson, { shadowPadding = 40, occluderRadius = 45 } = {}) {
    if (this.arenaRoot)
      this.scene.remove(this.arenaRoot);
    this.arenaRoot = arenaScene;
    const pc = new THREE.Vector3(...arenaJson.playArea.center);
    const castR = arenaJson.playArea.radius + shadowPadding;
    const occluders = [];
    arenaScene.updateMatrixWorld(true);
    arenaScene.traverse((o) => {
      if (!o.isMesh)
        return;
      o.receiveShadow = true;
      if (!o.geometry.boundingSphere)
        o.geometry.computeBoundingSphere();
      if (o.isInstancedMesh)
        o.computeBoundingSphere();
      const bs = (o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere).clone().applyMatrix4(o.matrixWorld);
      const gap = bs.center.distanceTo(pc) - bs.radius;
      o.castShadow = gap < castR;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (gap < occluderRadius && !m.transparent && !(m.alphaTest > 0)) {
        o.geometry.boundsTree ??= new MeshBVH(o.geometry);
        occluders.push(o);
      }
    });
    this.scene.add(arenaScene);
    return occluders;
  }
  followSun(focus, snapStep = 0) {
    if (!this.sun || !focus)
      return;
    if (snapStep > 0) {
      const sx = Math.round(focus.x / snapStep) * snapStep;
      const sz = Math.round(focus.z / snapStep) * snapStep;
      this.sun.target.position.set(sx, focus.y, sz);
    } else {
      this.sun.target.position.copy(focus);
    }
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, -80);
    if (this.shadowThrottle.enabled && this.renderer?.shadowMap?.enabled) {
      const dx = this.sun.target.position.x - this.shadowThrottle.lastSunX;
      const dz = this.sun.target.position.z - this.shadowThrottle.lastSunZ;
      if (Math.hypot(dx, dz) >= this.shadowThrottle.minMoveDist) {
        this.markShadowDirty();
      }
    }
  }
  configureShadowThrottle({ enabled = false, minMoveDist = 3.5, maxIntervalFrames = 6 } = {}) {
    this.shadowThrottle.enabled = !!enabled;
    this.shadowThrottle.minMoveDist = minMoveDist;
    this.shadowThrottle.maxIntervalFrames = maxIntervalFrames;
    if (this.renderer?.shadowMap) {
      this.renderer.shadowMap.autoUpdate = !enabled;
      if (enabled)
        this.markShadowDirty();
    }
    return this;
  }
  markShadowDirty() {
    if (!this.renderer?.shadowMap)
      return;
    this.renderer.shadowMap.needsUpdate = true;
    this.shadowThrottle.framesSinceUpdate = 0;
    if (this.sun) {
      this.shadowThrottle.lastSunX = this.sun.target.position.x;
      this.shadowThrottle.lastSunZ = this.sun.target.position.z;
    }
  }
  setShadowsEnabled(enabled) {
    if (this.renderer?.shadowMap) {
      this.renderer.shadowMap.enabled = !!enabled;
      if (enabled)
        this.markShadowDirty();
    }
    if (this.sun)
      this.sun.castShadow = !!enabled;
  }
  render() {
    if (this.shadowThrottle.enabled && this.renderer?.shadowMap?.enabled) {
      this.shadowThrottle.framesSinceUpdate++;
      if (this.shadowThrottle.framesSinceUpdate >= this.shadowThrottle.maxIntervalFrames) {
        this.markShadowDirty();
      }
    }
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    if (typeof removeEventListener === "function")
      removeEventListener("resize", this._onResize);
    this.warmUpVariants.length = 0;
    this.renderer?.dispose?.();
  }
}
// packages/action-3d/OrbitCamera.js
import * as THREE2 from "three";
var _t = new THREE2.Vector3;
var _f = new THREE2.Vector3;
var _p = new THREE2.Vector3;
var _d = new THREE2.Vector3;
var _o = new THREE2.Vector3;
var _r = new THREE2.Vector3;
var _u = new THREE2.Vector3;
var UP = new THREE2.Vector3(0, 1, 0);
var DOWN = new THREE2.Vector3(0, -1, 0);
var PROBE = 0.35;
var PROBES = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
var FLOOR_CLEAR = 1.3;

class OrbitCamera {
  constructor(camera, world, occluders = [], opts = {}) {
    this.camera = camera;
    this.world = world;
    this.occluders = occluders;
    this.raycaster = new THREE2.Raycaster;
    this.raycaster.firstHitOnly = true;
    this.yaw = 0;
    this.pitch = -0.18;
    this.distance = opts.distance ?? 4.6;
    this.lockDistance = opts.lockDistance ?? 6.8;
    this.curDistance = this.distance;
    this.obstructedDistance = this.distance;
    this.sens = opts.sens ?? 0.0024;
    this.height = opts.height ?? 1.5;
    this.smoothTarget = new THREE2.Vector3;
    this.first = true;
    this.lift = 0;
    this._hits = [];
    this._rayHit = { point: new THREE2.Vector3, normal: new THREE2.Vector3, distance: 0 };
  }
  setWorld(world, occluders = []) {
    this.world = world;
    this.occluders = occluders;
  }
  basis(out = null) {
    const sx = Math.sin(this.yaw);
    const cz = Math.cos(this.yaw);
    if (out) {
      out.f.set(sx, 0, cz);
      out.r.set(-cz, 0, sx);
      return out;
    }
    const f = new THREE2.Vector3(sx, 0, cz);
    const r = new THREE2.Vector3(-cz, 0, sx);
    return { f, r };
  }
  snap(yaw, pitch = -0.15) {
    this.yaw = wrapAngle(yaw);
    this.pitch = pitch;
    this.first = true;
  }
  update(dt, focus, mouse, lockTarget) {
    const reset = this.first;
    if (reset) {
      this.lift = 0;
      this.curDistance = lockTarget ? this.lockDistance : this.distance;
    }
    this.yaw -= mouse.dx * this.sens;
    this.pitch = THREE2.MathUtils.clamp(this.pitch - mouse.dy * this.sens, -80 * DEG, 45 * DEG);
    if (lockTarget) {
      _d.subVectors(lockTarget, focus);
      const want = Math.atan2(_d.x, _d.z);
      const horiz = Math.hypot(_d.x, _d.z);
      const wantPitch = THREE2.MathUtils.clamp(Math.atan2(lockTarget.y - (focus.y + this.height), Math.max(horiz, 1)) - 0.16, -25 * DEG, 60 * DEG);
      const ky = 1 - Math.exp(-8 * dt);
      const kp = 1 - Math.exp(-8 * dt);
      this.yaw += wrapAngle(want - this.yaw) * ky;
      this.pitch += (wantPitch - this.pitch) * kp;
    }
    this.yaw = wrapAngle(this.yaw);
    _t.copy(focus);
    _t.y += this.height;
    if (this.first) {
      this.smoothTarget.copy(_t);
      this.first = false;
    }
    this.smoothTarget.lerp(_t, 1 - Math.exp(-14 * dt));
    _f.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    this.curDistance += ((lockTarget ? this.lockDistance : this.distance) - this.curDistance) * (1 - Math.exp(-3 * dt));
    let dist = this.curDistance;
    _d.copy(_f).negate();
    _r.crossVectors(_f, UP).normalize();
    _u.crossVectors(_r, _f);
    for (let i = 0;i < PROBES.length; i++) {
      const a = PROBES[i][0], b = PROBES[i][1];
      _o.copy(this.smoothTarget).addScaledVector(_r, a * PROBE).addScaledVector(_u, b * PROBE);
      if (this.world) {
        const hit = this.world.raycast(_o, _d, dist + 0.3, this._rayHit);
        if (hit)
          dist = Math.min(dist, Math.max(0.15, hit.distance - 0.3));
      }
      if (this.occluders.length) {
        this.raycaster.set(_o, _d);
        this.raycaster.far = dist + 0.3;
        this._hits.length = 0;
        this.raycaster.intersectObjects(this.occluders, false, this._hits);
        if (this._hits.length)
          dist = Math.min(dist, Math.max(0.15, this._hits[0].distance - 0.3));
      }
    }
    this._hits.length = 0;
    if (reset || dist < this.obstructedDistance)
      this.obstructedDistance = dist;
    else
      this.obstructedDistance += (dist - this.obstructedDistance) * (1 - Math.exp(-5 * dt));
    _p.copy(this.smoothTarget).addScaledVector(_f, -this.obstructedDistance);
    let lift = 0;
    if (this.world) {
      _o.set(_p.x, Math.max(_p.y, this.smoothTarget.y) + 0.5, _p.z);
      const floor = this.world.raycast(_o, DOWN, 6, this._rayHit);
      if (floor)
        lift = Math.max(0, floor.point.y + FLOOR_CLEAR - _p.y);
    }
    this.lift += (lift - this.lift) * (1 - Math.exp(-10 * dt));
    _p.y += this.lift;
    this.camera.position.copy(_p);
    this.camera.lookAt(this.smoothTarget);
  }
}
// packages/action-3d/CollisionWorld.js
import * as THREE3 from "three";
import { MeshBVH as MeshBVH2 } from "three-mesh-bvh";
var COMPACT_MAGIC = 826493783;
var _box = new THREE3.Box3;
var _seg = new THREE3.Line3;
var _triPt = new THREE3.Vector3;
var _capPt = new THREE3.Vector3;
var _v = new THREE3.Vector3;
var _ray = new THREE3.Ray;
var _origin = new THREE3.Vector3;
var DOWN2 = new THREE3.Vector3(0, -1, 0);
function parseCollisionBinary(bytes, meshoptDecoder = null) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos, idx;
  if (bytes.byteLength >= 20 && dv.getUint32(0, true) === COMPACT_MAGIC) {
    if (!meshoptDecoder)
      throw new Error("Compact collision binary requires MeshoptDecoder");
    const vc = dv.getUint32(4, true);
    const tc = dv.getUint32(8, true);
    const vb = dv.getUint32(12, true);
    const ib = dv.getUint32(16, true);
    if (bytes.byteLength < 20 + vb + ib) {
      throw new Error(`collision binary truncated: ${bytes.byteLength} < ${20 + vb + ib}`);
    }
    pos = new Float32Array(vc * 3);
    idx = new Uint32Array(tc * 3);
    meshoptDecoder.decodeVertexBuffer(new Uint8Array(pos.buffer), vc, 12, bytes.subarray(20, 20 + vb));
    meshoptDecoder.decodeIndexBuffer(new Uint8Array(idx.buffer), tc * 3, 4, bytes.subarray(20 + vb, 20 + vb + ib));
  } else {
    const vc = dv.getUint32(0, true);
    const tc = dv.getUint32(4, true);
    const need = 8 + vc * 12 + tc * 12;
    if (bytes.byteLength < need) {
      throw new Error(`collision binary truncated: ${bytes.byteLength} < ${need}`);
    }
    pos = new Float32Array(bytes.slice(8, 8 + vc * 12).buffer);
    idx = new Uint32Array(bytes.slice(8 + vc * 12, need).buffer);
  }
  const g = new THREE3.BufferGeometry;
  g.setAttribute("position", new THREE3.BufferAttribute(pos, 3));
  g.setIndex(new THREE3.BufferAttribute(idx, 1));
  return g;
}

class CollisionWorld {
  constructor(geometry, arenaJson) {
    this.geometry = geometry;
    this.bvh = new MeshBVH2(geometry, { targetLeafSize: 16 });
    this.mesh = new THREE3.Mesh(geometry, new THREE3.MeshBasicMaterial({ wireframe: true, color: 65416 }));
    this.mesh.visible = false;
    this.mesh.userData.skipWarmUp = true;
    const pa = arenaJson?.playArea || { center: [0, 0, 0], radius: 50 };
    this.playCenter = new THREE3.Vector3(...pa.center);
    this.playRadius = pa.radius;
    this.playBounds = pa.bounds || null;
    this._rcFarSq = Infinity;
    this._rcHit = false;
    this._rcPt = new THREE3.Vector3;
    this._rcBestPt = new THREE3.Vector3;
    this._rcBestN = new THREE3.Vector3;
    this._rcBoxHit = new THREE3.Vector3;
    const rayBoxEntryDistSq = (box) => {
      if (box.containsPoint(_ray.origin))
        return 0;
      const p = _ray.intersectBox(box, this._rcBoxHit);
      return p !== null ? _ray.origin.distanceToSquared(p) : Infinity;
    };
    this._rcCallbacks = {
      boundsTraverseOrder: rayBoxEntryDistSq,
      intersectsBounds: (box, _isLeaf, score) => {
        const dSq = score !== undefined ? score : rayBoxEntryDistSq(box);
        return dSq <= this._rcFarSq;
      },
      intersectsTriangle: (tri) => {
        const hit = _ray.intersectTriangle(tri.a, tri.b, tri.c, false, this._rcPt);
        if (hit === null)
          return false;
        const dSq = _ray.origin.distanceToSquared(this._rcPt);
        if (dSq > this._rcFarSq)
          return false;
        this._rcFarSq = dSq;
        this._rcHit = true;
        this._rcBestPt.copy(this._rcPt);
        tri.getNormal(this._rcBestN);
        return false;
      }
    };
  }
  isInsideArena(pos, margin = 0) {
    const b = this.playBounds;
    if (b) {
      return pos.x >= b.minX + margin && pos.x <= b.maxX - margin && pos.z >= b.minZ + margin && pos.z <= b.maxZ - margin;
    }
    const pr = this.playRadius - margin;
    return pr > 0 && Math.hypot(pos.x - this.playCenter.x, pos.z - this.playCenter.z) <= pr;
  }
  clampToArena(pos, radius = 0) {
    const b = this.playBounds;
    if (b) {
      const x = THREE3.MathUtils.clamp(pos.x, b.minX + radius, b.maxX - radius);
      const z = THREE3.MathUtils.clamp(pos.z, b.minZ + radius, b.maxZ - radius);
      const clamped = x !== pos.x || z !== pos.z;
      pos.x = x;
      pos.z = z;
      return clamped;
    }
    const pc = this.playCenter;
    const pr = Math.max(0, this.playRadius - radius);
    const dx = pos.x - pc.x;
    const dz = pos.z - pc.z;
    const dd = Math.hypot(dx, dz);
    if (dd > pr && dd > 0.00000001) {
      pos.x = pc.x + dx / dd * pr;
      pos.z = pc.z + dz / dd * pr;
      return true;
    }
    return false;
  }
  raycast(origin, dir, far, out = null) {
    _ray.origin.copy(origin);
    _ray.direction.copy(dir);
    this._rcFarSq = far != null && Number.isFinite(far) ? far * far : Infinity;
    this._rcHit = false;
    this.bvh.shapecast(this._rcCallbacks);
    if (!this._rcHit)
      return null;
    if (this._rcBestN.lengthSq() < 0.000000000001)
      this._rcBestN.set(0, 1, 0);
    if (this._rcBestN.dot(dir) > 0)
      this._rcBestN.negate();
    const distance = Math.sqrt(this._rcFarSq);
    if (out) {
      out.point.copy(this._rcBestPt);
      out.normal.copy(this._rcBestN);
      out.distance = distance;
      return out;
    }
    return { point: this._rcBestPt.clone(), normal: this._rcBestN.clone(), distance };
  }
  groundAt(x, z, fromY, maxDrop, out = null) {
    _origin.set(x, fromY, z);
    return this.raycast(_origin, DOWN2, maxDrop, out);
  }
}

class CapsuleController {
  constructor(world, capsule, opts = {}) {
    this.world = world;
    this.radius = capsule.radius;
    this.height = Math.max(2 * capsule.halfHeight, 2 * capsule.radius);
    this.stepHeight = opts.stepHeight ?? Math.min(0.45, this.height * 0.25);
    this.snap = opts.snap ?? 0.35;
    this.gravity = opts.gravity ?? 9.8 * 2.2;
    this.vy = 0;
    this.grounded = false;
    this.noGravity = false;
    this.limitArea = opts.limitArea ?? true;
    this.areaLatch = opts.areaLatch ?? false;
    this._rayHit = { point: new THREE3.Vector3, normal: new THREE3.Vector3, distance: 0 };
    this._pushed = false;
    this._shapecastArgs = {
      intersectsBounds: (b) => b.intersectsBox(_box),
      intersectsTriangle: (tri) => {
        const r = this.radius;
        const d = tri.closestPointToSegment(_seg, _triPt, _capPt);
        if (d < r) {
          _v.subVectors(_capPt, _triPt);
          _v.y = 0;
          const l = _v.length();
          if (l < 0.000001)
            return false;
          _v.multiplyScalar((r - d) / l);
          _seg.start.add(_v);
          _seg.end.add(_v);
          this._pushed = true;
        }
        return false;
      }
    };
  }
  move(pos, delta, dt) {
    if (!this.noGravity) {
      if (!this.grounded || this.vy > 0)
        this.vy -= this.gravity * dt;
      else
        this.vy = Math.min(this.vy, 0);
      delta.y += this.vy * dt;
    } else {
      this.vy = 0;
    }
    pos.add(delta);
    const r = this.radius;
    const bottom = this.stepHeight + r;
    const top = Math.max(bottom, this.height - r);
    for (let iter = 0;iter < 3; iter++) {
      _seg.start.set(pos.x, pos.y + bottom, pos.z);
      _seg.end.set(pos.x, pos.y + top, pos.z);
      _box.makeEmpty();
      _box.expandByPoint(_seg.start);
      _box.expandByPoint(_seg.end);
      _box.min.addScalar(-r);
      _box.max.addScalar(r);
      this._pushed = false;
      this.world.bvh.shapecast(this._shapecastArgs);
      pos.x = _seg.start.x;
      pos.z = _seg.start.z;
      if (!this._pushed)
        break;
    }
    if (!this.limitArea && this.areaLatch && this.world.isInsideArena?.(pos, r))
      this.limitArea = true;
    if (this.limitArea && this.world.clampToArena)
      this.world.clampToArena(pos, r);
    this.grounded = false;
    const from = pos.y + this.stepHeight + 0.05;
    const reach = this.stepHeight + 0.05 + (this.vy <= 0 && !this.noGravity ? this.snap : 0);
    const g = this.world.groundAt(pos.x, pos.z, from, reach, this._rayHit);
    if (g && g.normal.y > 0.45) {
      if (this.noGravity) {
        if (g.point.y > pos.y)
          pos.y = g.point.y;
      } else if (this.vy <= 0) {
        pos.y = g.point.y;
        this.vy = 0;
        this.grounded = true;
      }
    }
    if (pos.y < this.world.playCenter.y - 50) {
      const safe = this.world.groundAt(pos.x, pos.z, this.world.playCenter.y + 100, 400, this._rayHit);
      pos.y = safe ? safe.point.y : this.world.playCenter.y;
      this.vy = 0;
    }
    return pos;
  }
}
// packages/action-3d/Animator.js
import * as THREE4 from "three";
function sampleRM(rm, t, out) {
  const s = rm.samples, n = s.length;
  if (!n)
    return out.set(0, 0, 0, 0);
  const f = Math.max(0, t * rm.fps);
  const i = Math.min(Math.floor(f), n - 1);
  const j = Math.min(i + 1, n - 1);
  const a = Math.min(f - i, 1);
  const p = s[i], q = s[j];
  return out.set(p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a, p[2] + (q[2] - p[2]) * a, p[3] + (q[3] - p[3]) * a);
}
var _a = new THREE4.Vector4;
var _b = new THREE4.Vector4;
var _rmTmp = new THREE4.Vector4;
var _seg2 = new THREE4.Vector4;
var _ta = new THREE4.Vector4;
var _tb = new THREE4.Vector4;
var _d2 = new THREE4.Vector3;
var _local = new THREE4.Vector3;
var _q = new THREE4.Quaternion;
var _scaleVec = new THREE4.Vector3;
var _unitScale = new THREE4.Vector3(1, 1, 1);
var _lat = new THREE4.Vector3;
var _fwd = new THREE4.Vector3;
var EMPTY_EVENTS = Object.freeze([]);
var PURE = "EAMScaleType::UsePureScale";
var MOVE_SCALE_TYPES = new Set(["moveScale", "rootMotionScale", "pureScale", PURE]);
var EVENT_INDEX_CACHE = new WeakMap;
function normalizeClipMeta(meta) {
  if (!meta || meta._normalized)
    return meta;
  meta._normalized = true;
  const evs = meta.events ??= [];
  const hasSame = (type, start, end) => evs.some((e) => e.type === type && Math.abs((e.start ?? 0) - start) < 0.001 && Math.abs((e.end ?? 0) - end) < 0.001);
  let changed = false;
  for (let idx = 0;idx < (meta.notifies?.length ?? 0); idx++) {
    const n = meta.notifies[idx];
    const s = n.start ?? 0, e = n.end ?? s, p = n.props || {};
    if (n.class === "BANS_GSAttackState" && e > s) {
      const asStart = s < 0.005 ? 0 : s;
      const asEnd = meta.duration && meta.duration - e < 0.005 ? meta.duration : e;
      if (!hasSame("attackState", asStart, asEnd)) {
        evs.push({ type: "attackState", start: asStart, end: asEnd, enableMove: !!p.EnableMove, keepMMRunning: !!p.KeepMMRunning, notify: idx });
        changed = true;
      }
    } else if (n.class === "BANS_GSSwitchMovementMode" && p.MovementMode === "EMovementMode::MOVE_Flying" && e > s) {
      const hasVertRM = meta.rootMotion?.samples?.some((smp) => Math.abs(smp[1]) > 0.05);
      if (hasVertRM && !hasSame("flying", s, e)) {
        evs.push({ type: "flying", start: s, end: e, mode: "MOVE_Flying", notify: idx });
        changed = true;
      }
    } else if (n.class === "BANS_GSCloseGravity" && e > s && !hasSame("flying", s, e)) {
      evs.push({ type: "flying", start: s, end: e, mode: "CloseGravity", notify: idx });
      changed = true;
    } else if (n.class === "BANS_GSMagicWindow" && e > s && !hasSame("magicWindow", s, e)) {
      evs.push({ type: "magicWindow", start: s, end: e, whitelist: p.SkillWhiteList || null, notify: idx });
      changed = true;
    } else if (n.class === "BANS_GSAddBuffByID" && e > s && p.BuffID != null) {
      const existing = evs.find((x) => x.type === "buff" && (x.buffId ?? x.buff) === p.BuffID && Math.abs((x.start ?? 0) - s) < 0.001);
      if (existing) {
        existing.buffId ??= p.BuffID;
        existing.buff ??= p.BuffID;
      } else {
        evs.push({ type: "buff", start: s, end: e, buffId: p.BuffID, buff: p.BuffID, notify: idx });
        changed = true;
      }
    }
  }
  if (changed)
    EVENT_INDEX_CACHE.delete(meta);
  return meta;
}
function getEventIndex(meta) {
  const ev = meta?.events;
  if (!ev?.length)
    return null;
  let cached = EVENT_INDEX_CACHE.get(meta);
  if (cached && cached.ref === ev && cached.len === ev.length)
    return cached;
  const byType = new Map;
  const indexedByType = new Map;
  const rateEvents = [];
  const moveScaleEvents = [];
  const boundsSet = new Set;
  for (let i = 0;i < ev.length; i++) {
    const e = ev[i];
    const t = e.type;
    let list = byType.get(t);
    if (!list)
      byType.set(t, list = []);
    list.push(e);
    let idxList = indexedByType.get(t);
    if (!idxList)
      indexedByType.set(t, idxList = []);
    idxList.push({ event: e, key: t + i, at: e.time ?? e.start });
    if (t === "speedRate" || t === "playRate")
      rateEvents.push(e);
    if (MOVE_SCALE_TYPES.has(t)) {
      moveScaleEvents.push({ event: e, idx: i });
      if (e.start != null)
        boundsSet.add(e.start);
      if (e.end != null)
        boundsSet.add(e.end);
    }
  }
  const moveScaleBounds = Float64Array.from(boundsSet).sort();
  cached = { ref: ev, len: ev.length, byType, indexedByType, rateEvents, moveScaleEvents, moveScaleBounds };
  EVENT_INDEX_CACHE.set(meta, cached);
  return cached;
}
function targetMoveScale(animator, e, targetOrDist, fallbackClamp) {
  if (e.type === "pureScale" || e.type === PURE || e.mode === PURE || e.pureScale != null && e.type !== "moveScale" && e.type !== "rootMotionScale") {
    return e.pureScale ?? e.pure ?? 1;
  }
  if (targetOrDist == null)
    return 1;
  if (typeof targetOrDist === "number") {
    const anim = animator.forwardMotion(e.start, e.end);
    if (Math.abs(anim) < 0.001)
      return 1;
    const maxW2 = e.maxRate ?? e.max ?? 0;
    const minW2 = e.minRate ?? e.min ?? 0;
    const max2 = maxW2 > 0 ? maxW2 : fallbackClamp?.max ?? Infinity;
    const min2 = minW2 > 0 ? minW2 : fallbackClamp?.min ?? 0;
    const want = Math.max(0, targetOrDist + (e.moveOffset ?? e.offset ?? 0));
    return Math.min(max2, Math.max(min2, want / anim));
  }
  const dist = Math.max(0, Math.hypot(targetOrDist.x - animator.position.x, targetOrDist.z - animator.position.z) + (e.moveOffset ?? e.offset ?? 0));
  const travel = animator.rootTravel(e.start, e.end);
  const rate = travel > 0.001 ? dist / travel : 1;
  const maxW = e.maxRate ?? e.max ?? 0;
  const minW = e.minRate ?? e.min ?? 0;
  const max = maxW > 0 ? maxW : fallbackClamp?.max ?? Infinity;
  const min = minW > 0 ? minW : fallbackClamp?.min ?? 0;
  return Math.max(min, Math.min(max, rate));
}

class Animator {
  constructor(gltf, anims, name = "actor") {
    this.name = name;
    this.anims = anims;
    this.root = new THREE4.Group;
    this.root.name = name;
    this.model = gltf.scene;
    const f = anims?.forward || [0, 0, 1];
    this.modelYaw = -Math.atan2(f[0], f[2]);
    this.model.rotation.y = this.modelYaw;
    this.root.add(this.model);
    this.model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false;
      }
    });
    this.mixer = new THREE4.AnimationMixer(this.model);
    this.clips = new Map((gltf.animations || []).map((c) => [c.name, c]));
    this.bones = new Map;
    this.model.traverse((o) => {
      if (o.name && !this.bones.has(o.name))
        this.bones.set(o.name, o);
    });
    this._bindSockets(anims?.sockets);
    for (const m of Object.values(anims?.clips || {}))
      normalizeClipMeta(m);
    this.yaw = 0;
    this.cur = null;
    this.missing = new Set;
    this.moveScaleRate = null;
    this.landingScaleRate = null;
  }
  _bindSockets(sockets) {
    for (const s of sockets || []) {
      if (s.name && s.bone && !this.bones.has(s.name) && this.bones.has(s.bone)) {
        this.bones.set(s.name, this.bones.get(s.bone));
      }
    }
    if (this.bones.has("root") && !this.bones.has("FX_comboc_z_01_smoke")) {
      this.bones.set("FX_comboc_z_01_smoke", this.bones.get("root"));
    }
  }
  get position() {
    return this.root.position;
  }
  forward(out = new THREE4.Vector3) {
    return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
  }
  has(name) {
    return this.clips.has(name);
  }
  meta(name) {
    return this.anims.clips?.[name];
  }
  duration(name) {
    const m = this.meta(name);
    return m?.duration ?? this.clips.get(name)?.duration ?? 0;
  }
  addAnimations(gltf, doc) {
    for (const c of gltf.animations || [])
      this.clips.set(c.name, c);
    for (const m of Object.values(doc?.clips || {}))
      normalizeClipMeta(m);
    this._bindSockets(doc?.sockets);
    this.anims.clips = { ...this.anims.clips, ...doc?.clips || {} };
  }
  bone(name) {
    if (!name)
      return null;
    return this.bones.get(name) || this.bones.get(THREE4.PropertyBinding.sanitizeNodeName(name)) || null;
  }
  bonePos(name, out = new THREE4.Vector3) {
    const b = this.bone(name);
    if (!b)
      return null;
    return b.getWorldPosition(out);
  }
  socketPoint(name, local, out = new THREE4.Vector3) {
    const b = this.bone(name) || this.model;
    b.getWorldQuaternion(_q);
    return b.getWorldPosition(out).add(_local.copy(local).applyQuaternion(_q));
  }
  play(name, opts = {}) {
    const clip = this.clips.get(name);
    if (!clip) {
      if (!this.missing.has(name)) {
        this.missing.add(name);
        console.warn(`[${this.name}] missing clip ${name}`);
      }
      return false;
    }
    const meta = this.meta(name) || {};
    const loop = opts.loop ?? !!meta.loop;
    const speed = (opts.speed ?? 1) * (meta.rateScale || 1);
    const fade = opts.fade ?? 0.12;
    const action = this.mixer.clipAction(clip);
    const prevC = this.cur;
    const prev = prevC?.action;
    if (prev && prev !== action)
      prev.timeScale = prevC.speed * (prevC.rate || 1);
    action.reset();
    action.setLoop(loop ? THREE4.LoopRepeat : THREE4.LoopOnce, Infinity);
    action.clampWhenFinished = true;
    action.timeScale = 0;
    action.enabled = true;
    action.setEffectiveWeight(1);
    const sections = !loop && meta.sections?.length ? meta.sections : null;
    let secIdx = -1;
    let start = opts.start ?? 0;
    if (sections) {
      secIdx = opts.section ? sections.findIndex((s) => s.name === opts.section) : 0;
      if (secIdx < 0)
        secIdx = 0;
      if (opts.start == null)
        start = sections[secIdx].start;
    }
    action.time = start;
    if (prev && prev !== action && fade > 0)
      action.crossFadeFrom(prev, fade, false);
    else if (prev && prev !== action)
      prev.stop();
    action.play();
    this.cur = {
      name,
      action,
      meta,
      time: start,
      prev: start,
      speed,
      rate: 1,
      loop,
      duration: meta.duration ?? clip.duration,
      sections,
      secIdx,
      rm: opts.rootMotion === false ? null : meta.rootMotion || null,
      onEnd: opts.onEnd || null,
      ended: false,
      fired: new Set,
      moveRates: new Map,
      stamp: this.playCount = (this.playCount || 0) + 1
    };
    return true;
  }
  jumpToSection(name) {
    const c = this.cur;
    if (!c?.sections)
      return false;
    const i = c.sections.findIndex((s) => s.name === name);
    if (i < 0)
      return false;
    c.secIdx = i;
    c.time = c.prev = c.sections[i].start;
    return true;
  }
  isPlaying(name) {
    return this.cur?.name === name && !this.cur.ended;
  }
  get clipTime() {
    return this.cur?.time ?? 0;
  }
  get clipName() {
    return this.cur?.name ?? null;
  }
  get clipProgress() {
    return this.cur ? this.cur.time / Math.max(this.cur.duration, 0.000001) : 0;
  }
  setSpeed(s) {
    if (this.cur)
      this.cur.speed = s * (this.cur.meta.rateScale || 1);
  }
  rateAt(t) {
    const idx = getEventIndex(this.cur?.meta);
    if (!idx || !idx.rateEvents.length)
      return 1;
    let r = 1;
    const list = idx.rateEvents;
    for (let i = 0;i < list.length; i++) {
      const e = list[i];
      if (t >= e.start && t < e.end && e.rate > 0)
        r *= e.rate;
    }
    return r;
  }
  update(dt, outDelta) {
    outDelta.set(0, 0, 0, 0);
    const c = this.cur;
    if (!c) {
      this.mixer.update(dt);
      return outDelta;
    }
    c.prev = c.time;
    c.rate = this.rateAt(c.time);
    let t = c.time + dt * c.speed * c.rate;
    let jumped = null;
    let finished = false;
    if (c.sections) {
      const s = c.sections[c.secIdx];
      const segEnd = Math.min(s.end, c.duration);
      if (t >= segEnd) {
        const ni = s.next ? c.sections.findIndex((x) => x.name === s.next) : -1;
        if (ni >= 0) {
          const ns = c.sections[ni];
          if (Math.abs(ns.start - segEnd) > 0.001)
            jumped = { from: segEnd, to: ns.start, over: t - segEnd };
          c.secIdx = ni;
        } else {
          t = segEnd;
          finished = true;
        }
      }
    }
    let wrapped = false;
    if (jumped)
      t = jumped.to + jumped.over;
    else if (c.loop) {
      if (t >= c.duration) {
        t %= Math.max(c.duration, 0.000001);
        wrapped = true;
        c.fired.clear();
      }
    } else if (t >= c.duration) {
      t = c.duration;
      finished = true;
    }
    c.time = t;
    c.action.time = t;
    this.mixer.update(dt);
    if (c.rm && dt > 0) {
      if (wrapped || jumped) {
        const e1 = wrapped ? c.duration : jumped.from;
        const s2 = wrapped ? 0 : jumped.to;
        this._rmSpan(c, c.prev, e1, outDelta);
        this._rmSpan(c, s2, t, _rmTmp);
        outDelta.add(_rmTmp);
      } else {
        this._rmSpan(c, c.prev, t, outDelta);
      }
    }
    if (jumped)
      c.prev = jumped.to;
    if (!c.loop && !c.ended && finished) {
      c.ended = true;
      const cb = c.onEnd;
      c.onEnd = null;
      if (cb)
        cb(this);
    }
    return outDelta;
  }
  _rmSpan(c, t0, t1, out) {
    out.set(0, 0, 0, 0);
    if (t1 <= t0)
      return out;
    const bounds = getEventIndex(c.meta)?.moveScaleBounds;
    if (!bounds || !bounds.length) {
      const sv = this.moveScaleVecAt(c, 0.5 * (t0 + t1));
      return this._rmDelta(sampleRM(c.rm, t0, _a), sampleRM(c.rm, t1, _b), out, sv);
    }
    let cur = t0;
    for (let i = 0;i < bounds.length; i++) {
      const b = bounds[i];
      if (b <= cur + 0.000001)
        continue;
      if (b >= t1 - 0.000001)
        break;
      const sv = this.moveScaleVecAt(c, 0.5 * (cur + b));
      this._rmDelta(sampleRM(c.rm, cur, _a), sampleRM(c.rm, b, _b), _seg2, sv);
      out.add(_seg2);
      cur = b;
    }
    if (t1 - cur >= 0.000001) {
      const sv = this.moveScaleVecAt(c, 0.5 * (cur + t1));
      this._rmDelta(sampleRM(c.rm, cur, _a), sampleRM(c.rm, t1, _b), _seg2, sv);
      out.add(_seg2);
    }
    return out;
  }
  moveScaleVecAt(c, t, out = _scaleVec) {
    out.set(1, 1, 1);
    const idx = getEventIndex(c.meta);
    if (!idx || !idx.moveScaleEvents.length)
      return out;
    const list = idx.moveScaleEvents;
    for (let i = 0;i < list.length; i++) {
      const item = list[i];
      const e = item.event;
      if (t < e.start || t >= e.end)
        continue;
      const ax = e.axis || "EAMScaleRateAxis::AxisX";
      if (ax.endsWith("AxisZLanding")) {
        if (!this.landingScaleRate)
          continue;
        if (!c.moveRates.has(item.idx))
          c.moveRates.set(item.idx, this.landingScaleRate(e, c));
        out.y *= c.moveRates.get(item.idx);
        continue;
      }
      if (ax.endsWith("AxisZ"))
        continue;
      if (!c.moveRates.has(item.idx)) {
        c.moveRates.set(item.idx, this.moveScaleRate ? this.moveScaleRate(e, c) : targetMoveScale(this, e, null));
      }
      const s = c.moveRates.get(item.idx);
      if (ax.endsWith("::All") || ax.endsWith("::AllByScaleRateAxisX"))
        out.multiplyScalar(s);
      else if (ax.endsWith("::AxisX"))
        out.x *= s;
      else if (ax.endsWith("::AxisY"))
        out.z *= s;
    }
    return out;
  }
  moveScaleAt(c, t) {
    return this.moveScaleVecAt(c, t).x;
  }
  forwardMotion(t0, t1) {
    const c = this.cur;
    if (!c?.rm)
      return 0;
    sampleRM(c.rm, t0, _ta);
    sampleRM(c.rm, t1, _tb);
    const f = this.anims?.forward || [0, 0, 1];
    return (_tb.x - _ta.x) * f[0] + (_tb.y - _ta.y) * f[1] + (_tb.z - _ta.z) * f[2];
  }
  rootTravel(t0, t1) {
    const c = this.cur;
    if (!c?.rm)
      return 0;
    sampleRM(c.rm, t0, _ta);
    sampleRM(c.rm, t1, _tb);
    return Math.hypot(_tb.x - _ta.x, _tb.z - _ta.z);
  }
  rootVerticalDelta(t0, t1) {
    const c = this.cur;
    if (!c?.rm)
      return 0;
    sampleRM(c.rm, t0, _ta);
    sampleRM(c.rm, t1, _tb);
    return _tb.y - _ta.y;
  }
  _rmDelta(a, b, out, sv = _unitScale) {
    _d2.set(b.x - a.x, b.y - a.y, b.z - a.z);
    if (typeof sv === "number")
      sv = _scaleVec.set(sv, 1, 1);
    const f = this.anims?.forward || [0, 0, 1];
    _fwd.set(f[0], f[1], f[2]);
    _lat.set(-f[2], 0, f[0]);
    if (sv.x !== 1)
      _d2.addScaledVector(_fwd, _d2.dot(_fwd) * (sv.x - 1));
    if (sv.y !== 1)
      _d2.y *= sv.y;
    if (sv.z !== 1)
      _d2.addScaledVector(_lat, _d2.dot(_lat) * (sv.z - 1));
    _d2.applyAxisAngle(THREE4.Object3D.DEFAULT_UP, -a.w + this.modelYaw + this.yaw);
    return out.set(_d2.x, _d2.y, _d2.z, b.w - a.w);
  }
  rootMotionRemaining() {
    const c = this.cur;
    if (!c?.rm)
      return 0;
    sampleRM(c.rm, c.time, _a);
    sampleRM(c.rm, c.duration, _b);
    return Math.hypot(_b.x - _a.x, _b.z - _a.z);
  }
  events(type) {
    const idx = getEventIndex(this.cur?.meta);
    return idx?.byType.get(type) ?? EMPTY_EVENTS;
  }
  firstActiveEvent(type) {
    const c = this.cur;
    const list = getEventIndex(c?.meta)?.byType.get(type);
    if (!list)
      return null;
    const t = c.time;
    for (let i = 0;i < list.length; i++) {
      const e = list[i];
      if (e.start != null && t >= e.start && t < (e.end ?? e.start))
        return e;
    }
    return null;
  }
  activeEvents(type, out = null) {
    if (out)
      out.length = 0;
    const c = this.cur;
    const list = getEventIndex(c?.meta)?.byType.get(type);
    if (!list)
      return out || EMPTY_EVENTS;
    const t = c.time;
    let res = out;
    for (let i = 0;i < list.length; i++) {
      const e = list[i];
      if (e.start != null && t >= e.start && t < (e.end ?? e.start)) {
        if (!res)
          res = [];
        res.push(e);
      }
    }
    return res || EMPTY_EVENTS;
  }
  inEvent(type) {
    return this.firstActiveEvent(type) !== null;
  }
  crossed(type, out = null) {
    if (out)
      out.length = 0;
    const c = this.cur;
    const list = getEventIndex(c?.meta)?.indexedByType.get(type);
    if (!list)
      return out || EMPTY_EVENTS;
    let res = out;
    const t = c.time;
    const prev = c.prev;
    const wrapped = prev > t;
    for (let i = 0;i < list.length; i++) {
      const item = list[i];
      const at = item.at;
      if (at != null && !c.fired.has(item.key) && t >= at && (prev <= at || wrapped)) {
        c.fired.add(item.key);
        if (!res)
          res = [];
        res.push(item.event);
      }
    }
    return res || EMPTY_EVENTS;
  }
  setYaw(y) {
    this.yaw = wrapAngle(y);
    this.root.rotation.y = this.yaw;
  }
}
// packages/action-3d/LocoMatcher.js
import * as THREE5 from "three";

class LocoMatcher {
  constructor(animator, clipNames, { step = 0.1, window: window2 = 0.5, maxYawRate = 80 } = {}) {
    this.ch = animator;
    this.entries = [];
    this.window = window2;
    for (const name of clipNames || []) {
      const rm = animator.meta(name)?.rootMotion;
      if (!rm?.samples?.length || !animator.has(name))
        continue;
      const { samples: s, fps } = rm, n = s.length;
      const w = Math.max(1, Math.round(window2 * fps));
      for (let i = 0;i + w < n; i += Math.max(1, Math.round(step * fps))) {
        const a = s[i], b = s[i + w];
        const v = new THREE5.Vector3(b[0] - a[0], 0, b[2] - a[2]).applyAxisAngle(THREE5.Object3D.DEFAULT_UP, -a[3] + animator.modelYaw);
        const speed = v.length() / window2;
        const yawRate = (b[3] - a[3]) / window2 * (180 / Math.PI);
        if (Math.abs(yawRate) > maxYawRate)
          continue;
        this.entries.push({ clip: name, t: i / fps, vx: v.x / window2, vz: v.z / window2, speed, yawRate });
      }
    }
    this.cur = null;
    this.req = null;
    this._req = { vx: 0, vz: 0 };
    this.timer = 0;
  }
  match(vx, vz) {
    let best = null;
    let bestCost = Infinity;
    for (let i = 0;i < this.entries.length; i++) {
      const e = this.entries[i];
      const dx = e.vx - vx, dz = e.vz - vz;
      const cost = dx * dx + dz * dz + 0.002 * e.yawRate * e.yawRate;
      if (cost < bestCost) {
        bestCost = cost;
        best = e;
      }
    }
    return best;
  }
  update(dt, vx, vz) {
    if (!this.entries.length)
      return false;
    this.timer -= dt;
    const req = Math.hypot(vx, vz);
    const changed = !this.req || Math.hypot(this.req.vx - vx, this.req.vz - vz) > Math.max(0.6, req * 0.5);
    if (!this.cur || this.timer <= 0 || changed || this.ch.clipName !== this.cur.clip) {
      const e = this.match(vx, vz);
      if (!e)
        return false;
      const same = this.cur && this.ch.clipName === e.clip && Math.abs(this.ch.clipTime - e.t) < 0.6;
      if (!same)
        this.ch.play(e.clip, { loop: true, fade: 0.35, rootMotion: false, start: e.t });
      this.cur = e;
      this.timer = 1.2;
      this._req.vx = vx;
      this._req.vz = vz;
      this.req = this._req;
    }
    this.ch.setSpeed(THREE5.MathUtils.clamp(req / Math.max(this.cur.speed, 0.05), 0.6, 1.5));
    return true;
  }
  reset() {
    this.cur = null;
    this.req = null;
    this.timer = 0;
  }
}
// packages/action-3d/PlayerLocomotion.js
import * as THREE6 from "three";
class PlayerLocomotion {
  constructor(locoExtra, movementData, filterSec = 0.3) {
    this.vel = new THREE6.Vector3;
    this.lockedDir = new THREE6.Vector3;
    this._out = {
      vel: this.vel,
      yaw: 0,
      isSharpTurn: false,
      filteredDir: null,
      justSharpTurned: false,
      sharpTurnAngle: 0,
      sharpTurnSpeed: 0
    };
    this.configure(locoExtra, movementData, filterSec);
    this.reset(0);
  }
  configure(locoExtra, movementData, filterSec = 0.3) {
    this.gait = locoExtra?.gaitCurves || null;
    this.M = movementData;
    this.filterSec = filterSec;
  }
  reset(yaw = 0) {
    this.vel.set(0, 0, 0);
    this.priYaw = yaw;
    this.secYaw = yaw;
    this.lastInputYaw = yaw;
    this.filterTimer = 0;
    this.lockedDir.set(0, 0, 0);
    this.waitRot = false;
    this.inSharpTurn = false;
    this.sharpTurnAngle = 0;
    this.sharpTurnSpeed = 0;
  }
  step({ rawDir, gait, sideWalking, lockDir, yaw, dt }) {
    if (Math.abs(wrapAngle(yaw - this.secYaw)) > 0.0001) {
      this.priYaw = yaw;
      this.secYaw = yaw;
    }
    this.filterTimer = Math.max(0, this.filterTimer - dt);
    const speed = this.vel.length();
    let justSharpTurned = false;
    if (rawDir && this.filterTimer <= 0 && speed > 0.1) {
      const velYaw = Math.atan2(this.vel.x, this.vel.z);
      const inYaw = Math.atan2(rawDir.x, rawDir.z);
      const turnAngle = wrapAngle(inYaw - velYaw);
      const thresh = (sideWalking ? 90 : 60) * DEG;
      if (Math.abs(turnAngle) > thresh) {
        this.lockedDir.copy(rawDir);
        this.filterTimer = this.filterSec;
        this.inSharpTurn = true;
        this.sharpTurnAngle = turnAngle;
        this.sharpTurnSpeed = speed;
        justSharpTurned = true;
      }
    }
    if (!rawDir || this.filterTimer <= 0)
      this.inSharpTurn = false;
    const dir = this.filterTimer > 0 ? this.lockedDir : rawDir;
    const curves = sideWalking ? this.gait?.lock : this.gait?.free;
    const friction = curveAt(curves?.friction, gait, 6);
    const accel = curveAt(curves?.accel, Math.max(gait, 1), 18);
    const decel = curveAt(curves?.decel, gait, 40);
    let maxSpd = gait === 3 ? this.M.sprint : gait === 2 ? this.M.run : gait === 1 ? this.M.walk : 0;
    if (sideWalking && dir && Math.abs(wrapAngle(Math.atan2(dir.x, dir.z) - yaw)) > Math.PI / 2) {
      maxSpd *= this.M.backwardRate ?? 1;
    }
    if (dir && maxSpd > 0) {
      let curSpd = speed;
      if (curSpd > maxSpd) {
        const drop = (curSpd * friction + decel) * dt;
        curSpd = Math.max(maxSpd, curSpd - drop);
        this.vel.setLength(curSpd);
      }
      const k = Math.min(1, friction * dt);
      this.vel.x -= (this.vel.x - dir.x * curSpd) * k;
      this.vel.z -= (this.vel.z - dir.z * curSpd) * k;
      this.vel.addScaledVector(dir, accel * dt);
      if (this.vel.length() > maxSpd)
        this.vel.setLength(maxSpd);
    } else if (speed > 0) {
      const drop = (speed * friction + decel) * dt;
      if (speed <= drop)
        this.vel.set(0, 0, 0);
      else
        this.vel.setLength(speed - drop);
    }
    let nextYaw = yaw;
    if (sideWalking && lockDir) {
      const want = Math.atan2(lockDir.x, lockDir.z);
      const stepRad = (this.M.bigTurnSpeed ?? 540) * DEG * dt;
      const d = wrapAngle(want - yaw);
      nextYaw = wrapAngle(yaw + (Math.abs(d) <= stepRad ? d : Math.sign(d) * stepRad));
      this.priYaw = this.secYaw = nextYaw;
    } else {
      if (dir) {
        this.lastInputYaw = Math.atan2(dir.x, dir.z);
        this.waitRot = gait === 1 && this.vel.length() < 0.2;
      }
      if (dir || this.waitRot) {
        const pStep = 1000 * DEG * dt;
        const pd = wrapAngle(this.lastInputYaw - this.priYaw);
        this.priYaw = wrapAngle(this.priYaw + (Math.abs(pd) <= pStep ? pd : Math.sign(pd) * pStep));
        const interp = !dir && this.waitRot ? 15 : gait === 1 ? 4 : 6;
        this.secYaw = wrapAngle(this.secYaw + wrapAngle(this.priYaw - this.secYaw) * Math.min(1, interp * dt));
        if (Math.abs(wrapAngle(this.lastInputYaw - this.secYaw)) < 0.03)
          this.waitRot = false;
        nextYaw = this.secYaw;
      }
    }
    const out = this._out;
    out.yaw = nextYaw;
    out.isSharpTurn = this.inSharpTurn;
    out.filteredDir = dir;
    out.justSharpTurned = justSharpTurned;
    out.sharpTurnAngle = this.sharpTurnAngle;
    out.sharpTurnSpeed = this.sharpTurnSpeed;
    return out;
  }
}
// packages/action-3d/HitSweep.js
import * as THREE7 from "three";
var EPS = 0.000000001;
function segSegDist2(p1, q1, p2, q2) {
  const d1x = q1.x - p1.x, d1y = q1.y - p1.y, d1z = q1.z - p1.z;
  const d2x = q2.x - p2.x, d2y = q2.y - p2.y, d2z = q2.z - p2.z;
  const rx = p1.x - p2.x, ry = p1.y - p2.y, rz = p1.z - p2.z;
  const a = d1x * d1x + d1y * d1y + d1z * d1z;
  const e = d2x * d2x + d2y * d2y + d2z * d2z;
  const f = d2x * rx + d2y * ry + d2z * rz;
  let s, t;
  if (a <= EPS && e <= EPS) {
    s = t = 0;
  } else if (a <= EPS) {
    s = 0;
    t = Math.min(Math.max(f / e, 0), 1);
  } else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= EPS) {
      t = 0;
      s = Math.min(Math.max(-c / a, 0), 1);
    } else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z;
      const den = a * e - b * b;
      s = den > EPS ? Math.min(Math.max((b * f - c * e) / den, 0), 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = Math.min(Math.max(-c / a, 0), 1);
      } else if (t > 1) {
        t = 1;
        s = Math.min(Math.max((b - c) / a, 0), 1);
      }
    }
  }
  const x = p1.x + d1x * s - (p2.x + d2x * t);
  const y = p1.y + d1y * s - (p2.y + d2y * t);
  const z = p1.z + d1z * s - (p2.z + d2z * t);
  return x * x + y * y + z * z;
}
function hurtCapsule(animator, cap, out) {
  const r = cap.radius;
  const h = Math.max(2 * cap.halfHeight, 2 * r);
  const p = animator.position;
  out.a.set(p.x, p.y + r, p.z);
  out.b.set(p.x, p.y + h - r, p.z);
  out.r = r;
  return out;
}
function blockMove(pos, delta, other, R) {
  const px = pos.x - other.x, pz = pos.z - other.z;
  const { x: dx, z: dz } = delta;
  const a = dx * dx + dz * dz;
  if (a < 0.0000000001)
    return delta;
  const c = px * px + pz * pz - R * R;
  if (c <= 0) {
    const d = Math.sqrt(px * px + pz * pz) || 0.000001;
    const nx2 = px / d, nz2 = pz / d;
    const into2 = dx * nx2 + dz * nz2;
    if (into2 < 0) {
      delta.x -= nx2 * into2;
      delta.z -= nz2 * into2;
    }
    return delta;
  }
  const b = 2 * (px * dx + pz * dz);
  const disc = b * b - 4 * a * c;
  if (disc < 0)
    return delta;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  if (t < 0 || t > 1)
    return delta;
  const cx = px + dx * t, cz = pz + dz * t;
  const cl = Math.hypot(cx, cz) || 0.000001;
  const nx = cx / cl, nz = cz / cl;
  let rx = dx * (1 - t), rz = dz * (1 - t);
  const into = rx * nx + rz * nz;
  rx -= nx * into;
  rz -= nz * into;
  delta.x = dx * t + rx;
  delta.z = dz * t + rz;
  return delta;
}
var EMPTY_HITS = Object.freeze([]);

class HitTracker {
  constructor(animator, defaultRadius = 0.5) {
    this.ch = animator;
    this.defaultRadius = defaultRadius;
    this.prev = new Map;
    this.hitKeys = new Set;
    this.playId = null;
    this._cur = new Map;
    this._curPool = new Map;
    this._prevPool = new Map;
    this._evBuf = [];
  }
  reset() {
    this.prev.clear();
    this.hitKeys.clear();
  }
  test(cap, targetId) {
    const ch = this.ch;
    const playKey = ch.cur ? ch.cur.stamp : null;
    if (playKey !== this.playId) {
      this.playId = playKey;
      this.reset();
    }
    const active = ch.activeEvents("hit", this._evBuf);
    if (!active.length) {
      this.prev.clear();
      return EMPTY_HITS;
    }
    let res = null;
    const cur = this._cur;
    cur.clear();
    for (let i = 0;i < active.length; i++) {
      const e = active[i];
      const slot = e.group != null && e.group >= 0 ? `g${e.group}` : ch.cur.meta.events.indexOf(e);
      const key = `${slot}@${targetId}`;
      if (this.hitKeys.has(key)) {
        this.sample(e, cur);
        continue;
      }
      const point = this.overlap(e, cap, cur, this.prev, true);
      if (point) {
        this.hitKeys.add(key);
        if (!res)
          res = [];
        res.push({ event: e, point });
      }
    }
    for (const [n, p] of cur) {
      let dst = this._prevPool.get(n);
      if (!dst)
        this._prevPool.set(n, dst = new THREE7.Vector3);
      dst.copy(p);
      this.prev.set(n, dst);
    }
    return res || EMPTY_HITS;
  }
  _sampleBone(n, cur) {
    let p = cur.get(n);
    if (p)
      return p;
    let slot = this._curPool.get(n);
    if (!slot)
      this._curPool.set(n, slot = new THREE7.Vector3);
    const sampled = this.ch.bonePos(n, slot);
    if (!sampled)
      return null;
    if (sampled !== slot)
      slot.copy(sampled);
    cur.set(n, slot);
    return slot;
  }
  sample(e, cur) {
    const names = e.bones;
    if (!names)
      return;
    for (let i = 0;i < names.length; i++) {
      const n = names[i];
      if (!cur.has(n))
        this._sampleBone(n, cur);
    }
  }
  overlap(e, cap, cur, prev, clonePoint = true) {
    const names = e.bones;
    if (!names)
      return null;
    for (let i = 0;i < names.length; i++) {
      const n = names[i];
      const p = this._sampleBone(n, cur);
      if (!p)
        continue;
      const pp = prev?.get(n) || p;
      const r = (e.radii?.[i] ?? e.radius ?? this.defaultRadius) + cap.r;
      if (segSegDist2(pp, p, cap.a, cap.b) <= r * r)
        return clonePoint ? p.clone() : p;
    }
    return null;
  }
  overlapsNow(type, cap) {
    const active = this.ch.activeEvents(type, this._evBuf);
    if (!active.length)
      return null;
    this._cur.clear();
    for (let i = 0;i < active.length; i++) {
      const e = active[i];
      if (this.overlap(e, cap, this._cur, null, false))
        return e;
    }
    return null;
  }
}
// packages/action-3d/DamagePipeline.js
function computeDamage(model, attackerStats, victim, effect, rng = Math.random) {
  const p = model.params;
  const vs = victim.stats;
  const pre = (attackerStats.attack * (effect.damageMult ?? 0) + (effect.flatDamage ?? 0)) * Math.max(p.minPreMultiplier, (1 - (vs.dmgDef ?? 0) / 1e4) * (1 + (attackerStats.dmgAddition ?? 0) / 1e4));
  const T = attackerStats.trueDamageRatio ?? 0;
  const desired = victim.isPlayer ? p.playerDesiredHp : victim.maxHp;
  const trueD = pre * T * victim.maxHp / Math.max(desired, 1);
  const def = vs.defense ?? 0;
  const defMul = 1 - p.defA * def / (p.defB + p.defC * Math.abs(def));
  const isElemental = p.elementalNoCrit !== false && ((effect.element ?? 0) > 0 || (effect.damageType ?? 0) >= 3);
  const roll = isElemental ? 10001 : 1 + Math.floor(rng() * 1e4);
  const isCrit = !isElemental && roll <= (attackerStats.critRate ?? 0);
  const crit = isCrit ? Math.max(1, p.critBase + (attackerStats.critMultiplier ?? 0) / 1e4) : 1;
  const noise = isElemental ? 1 : p.noiseMin + rng() * (p.noiseMax - p.noiseMin);
  const physD = pre * (1 - T) * defMul * crit * noise;
  return { damage: Math.floor(trueD + physD), crit: isCrit, elemental: isElemental };
}
// packages/action-3d/EqsSampler.js
import * as THREE8 from "three";
var _tmp = new THREE8.Vector3;
var _fwd2 = new THREE8.Vector3;
var _rayHit = { point: new THREE8.Vector3, normal: new THREE8.Vector3, distance: 0 };
function sampleDonutPoints(world, center, {
  innerRadius = 6,
  outerRadius = 12,
  rings = 2,
  pointsPerRing = 12,
  margin = 1,
  probeUp = 6,
  probeDown = 20
} = {}) {
  const pts = [];
  for (let ring = 0;ring < rings; ring++) {
    const rad = rings > 1 ? innerRadius + (outerRadius - innerRadius) * ring / (rings - 1) : innerRadius;
    for (let i = 0;i < pointsPerRing; i++) {
      const a = i / pointsPerRing * Math.PI * 2;
      const x = center.x + Math.cos(a) * rad;
      const z = center.z + Math.sin(a) * rad;
      let y = center.y;
      if (world) {
        if (Math.hypot(x - world.playCenter.x, z - world.playCenter.z) > world.playRadius - margin)
          continue;
        const g = world.groundAt(x, z, center.y + probeUp, probeDown, _rayHit);
        if (!g)
          continue;
        y = g.point.y;
      }
      pts.push({ point: new THREE8.Vector3(x, y, z), angle: a, radius: rad });
    }
  }
  return pts;
}
function pickStrafePoint(world, selfPos, selfFwd, targetPos, generator, radiusMargin) {
  const raw = sampleDonutPoints(world, selfPos, {
    innerRadius: generator.innerRadius,
    outerRadius: generator.outerRadius,
    rings: generator.rings,
    pointsPerRing: generator.pointsPerRing,
    margin: radiusMargin
  });
  if (!raw.length)
    return null;
  let loQ = Infinity, hiQ = -Infinity;
  let loP = Infinity, hiP = -Infinity;
  let loD = Infinity, hiD = -Infinity;
  const pts = new Array(raw.length);
  for (let i = 0;i < raw.length; i++) {
    const p = raw[i].point;
    const dq = Math.hypot(p.x - selfPos.x, p.z - selfPos.z);
    const dp = Math.hypot(p.x - targetPos.x, p.z - targetPos.z);
    const dot = selfFwd.dot(_tmp.set(p.x - selfPos.x, 0, p.z - selfPos.z).normalize());
    if (dq < loQ)
      loQ = dq;
    if (dq > hiQ)
      hiQ = dq;
    if (dp < loP)
      loP = dp;
    if (dp > hiP)
      hiP = dp;
    if (dot < loD)
      loD = dot;
    if (dot > hiD)
      hiD = dot;
    pts[i] = { p, dq, dp, dot };
  }
  let best = null;
  let bestScore = -Infinity;
  for (let i = 0;i < pts.length; i++) {
    const x = pts[i];
    const nq = hiQ > loQ ? (x.dq - loQ) / (hiQ - loQ) : 1;
    const np = hiP > loP ? (x.dp - loP) / (hiP - loP) : 1;
    const nd = hiD > loD ? (x.dot - loD) / (hiD - loD) : 1;
    const s = 1 - nq + np + 2 * nd;
    if (s > bestScore) {
      bestScore = s;
      best = x.p;
    }
  }
  return best;
}
function pickCameraFrontPoint(world, camera, targetPos, { radius = 15, samples = 24, margin = 1 } = {}) {
  camera.getWorldDirection(_fwd2);
  _fwd2.y = 0;
  _fwd2.normalize();
  const pts = sampleDonutPoints(world, targetPos, {
    innerRadius: radius,
    outerRadius: radius,
    rings: 1,
    pointsPerRing: samples,
    margin,
    probeUp: 8,
    probeDown: 30
  });
  let best = null;
  let bestS = -Infinity;
  for (let i = 0;i < pts.length; i++) {
    const q = pts[i].point;
    const s = _fwd2.dot(_tmp.set(q.x - camera.position.x, 0, q.z - camera.position.z).normalize());
    if (s > bestS) {
      bestS = s;
      best = q;
    }
  }
  return best;
}
// packages/action-3d/BehaviorTree.js
import * as THREE9 from "three";
var randRange = (a, b) => a + Math.random() * (b - a);
var randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
var _dir = new THREE9.Vector3;
var _rel = { dist: Infinity, angle: 0, yawTo: 0, dz: 0 };
var _fwd3 = new THREE9.Vector3;
function sectorOf(a) {
  if (a >= 0)
    return Math.min(3, Math.floor(a / 45));
  return 4 + Math.min(3, Math.floor((a + 180) / 45));
}
function weightedLength(lw) {
  const total = lw.reduce((s, x) => s + x.weight, 0);
  let r = Math.random() * total;
  for (const x of lw) {
    r -= x.weight;
    if (r <= 0)
      return x.length;
  }
  return lw[lw.length - 1].length;
}
function findBtService(node, type) {
  if (!node)
    return null;
  for (const s of node.services || [])
    if (s.type === type)
      return s;
  for (const c of node.children || []) {
    const r = findBtService(c, type);
    if (r)
      return r;
  }
  return null;
}

class ComboTask {
  constructor(brain, node) {
    this.b = brain;
    this.n = node;
  }
  start() {
    const b = this.b, n = this.n;
    this.length = Math.min(weightedLength(n.lengthWeights), n.stages.length);
    this.stage = 0;
    this.casted = new Set;
    this.prev = null;
    this.attemptedWindow = null;
    this.ending = false;
    this.turned = false;
    this.retry = 0;
    this.chasing = false;
    this.exited = false;
    const stage0 = n.stages[0].filter((id) => b.skills[String(id)]?.ai);
    if (b.actor.state === "skill" || stage0.every((id) => b.onCooldown(id))) {
      this.exit();
      return "success";
    }
    b.log({ ev: "combo", node: n.id, length: this.length });
    return "running";
  }
  exit() {
    if (!this.exited) {
      this.exited = true;
      this.b.comboBudget -= 1;
    }
  }
  abort() {
    if (this.n.interruptReducesBudget !== false)
      this.exit();
  }
  candidates(stage) {
    const b = this.b, rel = b.relation();
    const ids = [...new Set(this.n.stages[stage] || [])].map(String);
    const first = stage === 0 || !this.prev;
    const prevAi = this.prev ? b.skills[this.prev]?.ai : null;
    const out = [];
    for (const id of ids) {
      const s = b.skills[id];
      const ai = s?.ai;
      if (!ai || !b.actor.ch.has(s.clip))
        continue;
      if (b.onCooldown(id))
        continue;
      if (b.battleTime < (s.preCooldown ?? 0))
        continue;
      if (rel.dist < ai.rangeMin || rel.dist > ai.rangeMax)
        continue;
      if (Math.abs(rel.dz) > ai.heightMax)
        continue;
      const sec = sectorOf(rel.angle);
      if (!ai.angleScores[sec])
        continue;
      if (this.casted.has(id))
        continue;
      const sc = b.aiData.scoreConfig;
      let score = ai.angleScores[sec];
      const last = b.lastCast.get(id);
      score += last == null ? ai.cooldownScoreMax : Math.min((b.battleTime - last) * ai.cooldownScorePerSec, ai.cooldownScoreMax);
      if (!ai.next?.length)
        score += stage === this.length - 1 ? sc.endSkillAddition : sc.endSkillSubtraction;
      if (first)
        score += sc.firstSkillRealComboAddition * (this.length - sc.firstSkillRealComboSkillReduceNum);
      else if (prevAi?.next?.map(String).includes(id))
        score += sc.realComboAddition * stage;
      else if (Object.values(b.skills).some((o) => o.ai?.next?.map(String).includes(id))) {
        score += sc.otherComboSkillSubtraction * stage;
      }
      if (rel.dist >= ai.optimalMin && rel.dist <= ai.optimalMax)
        score += ai.optimalScore;
      out.push({ id, score });
    }
    return out;
  }
  pick(stage) {
    const c = this.candidates(stage);
    if (!c.length)
      return null;
    c.sort((x, y) => y.score - x.score);
    const top = Math.max(1, Math.floor(c.length * this.n.topRandomPercent / 100));
    const p = c[Math.floor(Math.random() * top)].id;
    if (stage > 0 && this.prev) {
      const nx = this.b.skills[this.prev]?.ai?.next?.map(String) || [];
      if (!nx.includes(p))
        return null;
    }
    return p;
  }
  castStage(id, section) {
    this.b.cast(id, section, this.n.id);
    this.casted.add(String(id));
    this.prev = String(id);
    this.stage++;
    this.attemptedWindow = null;
    this.chasing = false;
  }
  update(dt) {
    const b = this.b, a = b.actor;
    if (a.state === "hit" || a.state === "dead") {
      this.exit();
      return "success";
    }
    if (a.state === "skill") {
      if (b.skill && b.skill.id !== this.prev && b.skill.id !== "react") {
        this.prev = b.skill.id;
        this.casted.add(b.skill.id);
      }
      if (this.ending || this.stage >= this.length)
        return "running";
      const cw = a.ch.firstActiveEvent ? a.ch.firstActiveEvent("comboWindow") : a.ch.activeEvents("comboWindow")[0];
      if (cw && this.attemptedWindow !== cw) {
        this.attemptedWindow = cw;
        const p2 = this.pick(this.stage);
        if (p2)
          this.castStage(p2, "ing");
        else if (this.n.forceComboRelation && b.skills[this.prev]?.ai?.next?.length)
          this.ending = true;
      }
      return "running";
    }
    if (this.ending || this.stage > 0 && this.stage >= this.length) {
      this.exit();
      return "success";
    }
    const p = this.pick(this.stage);
    if (p) {
      this.castStage(p, null);
      return "running";
    }
    if (this.stage > 0) {
      this.exit();
      return "success";
    }
    const rel = b.relation(_rel);
    if (!this.turned && this.n.useTurnSkills && Math.abs(rel.angle) > this.n.beginRotateAngle) {
      const ts = b.aiData.turnSkills;
      const small = Math.abs(rel.angle) <= ts.smallMaxAngle;
      const id = rel.angle < 0 ? small ? ts.leftSmall : ts.leftBig : small ? ts.rightSmall : ts.rightBig;
      this.turned = true;
      if (!b.onCooldown(id) && b.cast(id, null, this.n.id + ":turn"))
        return "running";
    }
    const usableRanges = this.n.stages[0].map((id) => String(id)).filter((id) => !b.onCooldown(id) && b.battleTime >= (b.skills[id]?.preCooldown ?? 0) && !this.casted.has(id)).map((id) => b.skills[id]?.ai?.rangeMax).filter((rm) => rm != null && rm > 0);
    const lower = usableRanges.filter((rm) => rm < rel.dist);
    const targetDist = lower.length ? Math.max(1.5, Math.max(...lower) - 0.5) : 3.5;
    this.retry -= dt;
    const arrived = rel.dist <= targetDist;
    if (arrived && this.chasing) {
      this.chasing = false;
      this.retry = 0;
    }
    if (!arrived) {
      this.chasing = true;
      _dir.set(Math.sin(rel.yawTo), 0, Math.cos(rel.yawTo));
      b.locomote(_dir, b.runSpeed(this.n.moveSpeed), "move", dt);
    } else {
      b.idle();
      b.turnTowards(rel.yawTo, a.stats.turnSpeed, dt);
    }
    if (this.retry <= 0) {
      this.retry = 2;
      this.turned = false;
    }
    return "running";
  }
}

class EqsMoveTask {
  constructor(brain, node) {
    this.b = brain;
    this.n = node;
  }
  start() {
    const b = this.b, a = b.actor, foe = b.foe;
    if (!foe)
      return "failure";
    const best = pickStrafePoint(a.world.collision, a.ch.position, a.ch.forward(_fwd3), foe.ch.position, b.aiData.eqs.generator, a.capsule.radius * 2);
    if (!best)
      return "failure";
    this.goal = best;
    this.accept = this.n.acceptRadius + 2 * a.capsule.radius;
    this.time = 0;
    b.log({ ev: "eqsMove", goal: best.toArray().map((v) => +v.toFixed(1)) });
    return "running";
  }
  update(dt) {
    const b = this.b, a = b.actor, P = a.ch.position;
    _dir.set(this.goal.x - P.x, 0, this.goal.z - P.z);
    if (_dir.length() <= this.accept || a.state === "skill") {
      b.idle();
      return "success";
    }
    this.time += dt;
    if (this.time > 15) {
      b.idle();
      return "failure";
    }
    b.locomote(_dir.normalize(), b.runSpeed("RUN"), "target", dt);
    return "running";
  }
  abort() {
    this.b.idle();
  }
}

class BehaviorTree {
  constructor(brain, tree) {
    this.b = brain;
    this.tree = tree;
    this.task = null;
    this.taskNode = null;
    this.path = null;
  }
  reset() {
    this.task = null;
    this.taskNode = null;
    this.path = null;
  }
  decoratorPass(dec) {
    const b = this.b;
    let ok;
    switch (dec.type) {
      case "fsmState":
        ok = b.fsm === dec.state || b.fsm.startsWith(dec.state + "_");
        break;
      case "hpPctAtMost":
        ok = b.actor.hpPct <= dec.value;
        break;
      case "distanceAtMost":
        ok = b.relation(_rel).dist <= dec.value;
        break;
      case "distanceAtLeast":
        ok = b.relation(_rel).dist >= dec.value;
        break;
      case "comboBudgetAtMost":
        ok = b.comboBudget <= dec.value;
        break;
      case "watchTimeRemaining":
        ok = b.watchTime > 0;
        break;
      default:
        console.warn("[3a BT] unknown decorator", dec.type);
        ok = true;
    }
    return dec.invert ? !ok : ok;
  }
  nodePass(n) {
    const decs = n.decorators;
    if (!decs?.length)
      return true;
    for (let i = 0;i < decs.length; i++) {
      if (!this.decoratorPass(decs[i]))
        return false;
    }
    return true;
  }
  tick(dt) {
    if (!this.tree)
      return;
    if (this.task) {
      if (this.checkAborts())
        this.abortTask();
      else {
        const r2 = this.task.update(dt);
        if (r2 === "running")
          return;
        this.finishTask(r2);
        return;
      }
    }
    const path = [];
    const r = this.exec(this.tree, path);
    if (r === "running")
      this.path = path;
  }
  exec(node, path) {
    if (!this.nodePass(node))
      return "failure";
    const b = this.b;
    switch (node.type) {
      case "selector":
      case "sequence":
        return this.runChildren(node, 0, path);
      case "enterAttack":
        b.comboBudget = randInt(node.comboBudget[0], node.comboBudget[1]);
        b.fsm = "BATTLE_ATTACK";
        b.log({ ev: "enterAttack", budget: b.comboBudget });
        return "success";
      case "enterWander":
        b.watchTime = randRange(node.watchTime[0], node.watchTime[1]);
        b.fsm = "BATTLE_WANDER";
        b.log({ ev: "enterWander", watch: +b.watchTime.toFixed(2) });
        return "success";
      case "combo":
        return this.startTask(new ComboTask(b, node), node, path);
      case "eqsMove":
        return this.startTask(new EqsMoveTask(b, node), node, path);
      default:
        console.warn("[3a BT] unknown node", node.type);
        return "failure";
    }
  }
  runChildren(node, from, path) {
    const kids = node.children || [];
    for (let i = from;i < kids.length; i++) {
      path.push({ node, i });
      const r = this.exec(kids[i], path);
      if (r === "running")
        return r;
      path.pop();
      if (node.type === "selector" && r === "success")
        return "success";
      if (node.type === "sequence" && r === "failure")
        return "failure";
    }
    return node.type === "selector" ? "failure" : "success";
  }
  startTask(task, node) {
    const r = task.start();
    if (r !== "running")
      return r;
    this.task = task;
    this.taskNode = node;
    return "running";
  }
  _selfAbortNode(n) {
    const decs = n?.decorators;
    if (!decs?.length)
      return false;
    for (let i = 0;i < decs.length; i++) {
      const d = decs[i];
      if ((d.abort === "Self" || d.abort === "Both") && !this.decoratorPass(d))
        return true;
    }
    return false;
  }
  checkAborts() {
    const path = this.path;
    for (let p = 0;p < path.length; p++) {
      if (this._selfAbortNode(path[p].node))
        return true;
    }
    if (this._selfAbortNode(this.taskNode))
      return true;
    for (let p = 0;p < path.length; p++) {
      const { node, i } = path[p];
      if (node.type !== "selector")
        continue;
      for (let j = 0;j < i; j++) {
        const sib = node.children[j];
        const decs = sib.decorators;
        if (!decs?.length)
          continue;
        let hasLower = false;
        for (let d = 0;d < decs.length; d++) {
          const ab = decs[d].abort;
          if (ab === "LowerPriority" || ab === "Both") {
            hasLower = true;
            break;
          }
        }
        if (!hasLower)
          continue;
        let allPass = true;
        for (let d = 0;d < decs.length; d++) {
          if (!this.decoratorPass(decs[d])) {
            allPass = false;
            break;
          }
        }
        if (allPass)
          return true;
      }
    }
    return false;
  }
  abortTask() {
    if (!this.task)
      return;
    this.b.log({ ev: "btAbort", node: this.taskNode?.id });
    this.task.abort();
    this.finishTask("failure", true);
  }
  finishTask(result, aborted = false) {
    this.task = null;
    this.taskNode = null;
    const path = this.path || [];
    this.path = null;
    if (aborted)
      return;
    let r = result;
    while (path.length) {
      const { node, i } = path.pop();
      if (node.type === "sequence" && r === "success" || node.type === "selector" && r === "failure") {
        const res = this.runChildren(node, i + 1, path);
        if (res === "running") {
          this.path = path;
          return;
        }
        r = res;
      }
    }
  }
}
// packages/action-3d/CbgRunner.js
var cmp = (op, a, b) => op === "<=" ? a <= b : op === "<" ? a < b : op === ">=" ? a >= b : op === ">" ? a > b : op === "==" ? a === b : false;

class CbgRunner {
  constructor(brain, cbgData) {
    this.b = brain;
    this.cbg = cbgData || { rules: [] };
    this.cooldown = new Map;
    this._evBuf = [];
    this._rel = { dist: Infinity, angle: 0, yawTo: 0, dz: 0 };
  }
  reset() {
    this.cooldown.clear();
  }
  tick(dt) {
    const b = this.b, a = b.actor;
    for (const [k, v] of this.cooldown)
      this.cooldown.set(k, v - dt);
    const rules = this.cbg.rules;
    if (!rules?.length)
      return;
    const crossed = a.state === "skill" ? a.ch.crossed("behavior", this._evBuf) : null;
    const hasCrossed = !!(crossed && crossed.length);
    for (let i = 0;i < rules.length; i++) {
      const rule = rules[i];
      const t = rule.trigger;
      if (t.type === "montageTag") {
        if (hasCrossed) {
          for (let j = 0;j < crossed.length; j++) {
            if (crossed[j].tag === t.tag) {
              b.log({ ev: "cbgTag", tag: t.tag, node: rule.node });
              this.runAction(rule.action);
              break;
            }
          }
        }
      } else if (t.type === "poll") {
        if ((this.cooldown.get(rule.node) ?? 0) > 0)
          continue;
        if (this.testConditions(t)) {
          this.cooldown.set(rule.node, t.cooldown ?? 0);
          this.runAction(rule.action);
        }
      }
    }
  }
  onKilledTarget() {
    for (const rule of this.cbg.rules || []) {
      if (rule.trigger.type === "killedPlayer")
        this.runAction(rule.action);
    }
  }
  _evalCondition(c, unit) {
    const b = this.b, a = b.actor, foe = b.opponent;
    let ok;
    switch (c.type) {
      case "hasBuff":
        ok = unit === "self" ? a.hasBuff(c.buff) : foe?.hasBuff?.(c.buff) ?? false;
        break;
      case "simpleState":
        ok = c.state === "Immobilizing" ? a.hasState("immobilized") : c.state === "Frozen" ? a.hasState("frozen") : a.hasState(c.state);
        break;
      case "castingSkill": {
        const curId = String(unit === "self" ? a.currentSkillId() : foe?.currentSkillId?.());
        ok = false;
        const list = c.skills;
        for (let i = 0;i < list.length; i++) {
          if (String(list[i]) === curId) {
            ok = true;
            break;
          }
        }
        break;
      }
      case "hpPct":
        ok = cmp(c.op, a.hpPct, c.value);
        break;
      case "distance":
        ok = cmp(c.op, b.relation(this._rel).dist, c.value);
        break;
      case "skillOnCooldown":
        ok = b.onCooldown(c.skill);
        break;
      default:
        console.warn("[3a CBG] unknown condition", c.type);
        ok = false;
    }
    return c.not ? !ok : ok;
  }
  testConditions(n) {
    const conds = n.conditions;
    if (!conds?.length)
      return n.match !== "any";
    const unit = n.unit === "player" ? "player" : "self";
    if (n.match === "any") {
      for (let i = 0;i < conds.length; i++) {
        if (this._evalCondition(conds[i], unit))
          return true;
      }
      return false;
    }
    for (let i = 0;i < conds.length; i++) {
      if (!this._evalCondition(conds[i], unit))
        return false;
    }
    return true;
  }
  runAction(act) {
    if (!act)
      return;
    const b = this.b;
    switch (act.do) {
      case "cast":
        if (!b.skills[String(act.skill)]) {
          b.log({ ev: "cbgCastMissing", skill: act.skill });
          return;
        }
        b.cast(act.skill, act.section ?? null, "CBG");
        return;
      case "if":
        return this.runAction(this.testConditions(act) ? act.then : act.else);
      case "random":
        return this.runAction(Math.random() < act.chance ? act.then : act.else);
      case "sequence":
        for (const s of act.steps)
          this.runAction(s);
        return;
      case "addBuff":
        b.actor.addBuff(act.buff);
        return;
      case "removeBuff":
        b.actor.removeBuff(act.buff);
        return;
      case "triggerEffect":
        b.triggerEffect(act.effect);
        return;
      case "voiceLine":
        b.log({ ev: "voiceLine", ids: act.ids });
        return;
      default:
        console.warn("[3a CBG] unknown action", act.do);
    }
  }
}
// packages/action-3d/MaterialFx.js
import * as THREE10 from "three";
var MAT_CLASSES = new Set([
  "BANS_DispLibTimedModifyMaterial",
  "BANS_GSSetCurveValueToMesh",
  "BANS_SetCurveValueToHair"
]);
var FX_CHANNELS = ["rock", "opacity", "hair", "dissolve", "glow"];
var FX_DEFAULTS = { rock: 0, opacity: 1, hair: 1, dissolve: 1, glow: 0 };
var curveName = (c) => (c?.ObjectName || "").split("'")[1] || "";
var FX_PARS = `
uniform float uFxRock, uFxOpacity, uFxDissolve, uFxGlow, uFxRockTiling;
uniform vec3 uFxRockTint, uFxEmber;
uniform sampler2D uFxRockMap;
float fxHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fxNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(fxHash(i), fxHash(i + vec2(1.0, 0.0)), f.x),
    mix(fxHash(i + vec2(0.0, 1.0)), fxHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
`;
function patchFxMaterial(mat, uniforms, { rock = false } = {}) {
  if (mat.userData.threeAFx)
    return;
  mat.userData.threeAFx = true;
  const prev = mat.onBeforeCompile;
  const prevKey = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    Object.assign(sh.uniforms, uniforms);
    let fs = sh.fragmentShader.replace("#include <common>", `#include <common>
` + FX_PARS);
    if (rock) {
      fs = fs.replace("#include <map_fragment>", `#include <map_fragment>
#ifdef USE_MAP
        if (uFxRock > 0.001) { vec3 rk = texture2D(uFxRockMap, vMapUv * uFxRockTiling).rgb; diffuseColor.rgb = mix(diffuseColor.rgb, rk * uFxRockTint, uFxRock); }
#endif`).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
 roughnessFactor = mix(roughnessFactor, 0.9, uFxRock);`).replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
 metalnessFactor *= 1.0 - uFxRock;`);
    }
    fs = fs.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      if (uFxOpacity < 0.999) { if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= uFxOpacity) discard; }
#ifdef USE_MAP
      if (uFxDissolve < 0.999) { float dn = fxNoise(vMapUv * 48.0) * 0.6 + fxNoise(vMapUv * 9.0) * 0.4; if (dn > uFxDissolve) discard;
        totalEmissiveRadiance += uFxEmber * smoothstep(uFxDissolve - 0.06, uFxDissolve, dn); }
#endif
      totalEmissiveRadiance += diffuseColor.rgb * uFxGlow;`);
    sh.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => (prevKey ? prevKey() : "") + (rock ? "+3afx-rock" : "+3afx");
  mat.needsUpdate = true;
}
function makeFxUniforms(rockMap, cfg = {}) {
  return {
    uFxRock: { value: 0 },
    uFxOpacity: { value: 1 },
    uFxDissolve: { value: 1 },
    uFxGlow: { value: 0 },
    uFxRockTiling: { value: cfg.tiling ?? 4 },
    uFxRockTint: { value: new THREE10.Color().setRGB(...cfg.albedo ?? [0.62, 0.56, 0.45]) },
    uFxEmber: { value: new THREE10.Color().setRGB(...cfg.ember ?? [3, 1.2, 0.35]) },
    uFxRockMap: { value: rockMap }
  };
}

class MaterialFx {
  constructor({ curves = {}, rockCfg = {}, rockMap = null } = {}) {
    this.curves = curves;
    this.rockCfg = rockCfg;
    this.rockMap = rockMap;
    this.entries = new Map;
  }
  setConfig({ curves, rockCfg, rockMap }) {
    if (curves)
      this.curves = curves;
    if (rockCfg)
      this.rockCfg = rockCfg;
    if (rockMap)
      this.rockMap = rockMap;
  }
  registerActor(actor, opts = {}) {
    if (this.entries.has(actor))
      return this.entries.get(actor);
    const U = makeFxUniforms(opts.rockMap ?? this.rockMap, { ...this.rockCfg, ...opts });
    const Uh = opts.separateHair ? makeFxUniforms(opts.rockMap ?? this.rockMap, { ...this.rockCfg, ...opts }) : null;
    if (opts.ember)
      U.uFxEmber.value.setRGB(...opts.ember);
    const entry = {
      actor,
      U,
      Uh,
      opts,
      vals: { rock: 0, opacity: 1, hair: 1, dissolve: 1, glow: 0 },
      notifyState: {
        stamp: null,
        active: { rock: null, opacity: null, hair: null, dissolve: null, glow: null },
        slots: {
          rock: { nf: null, e: null, v: 0, inWindow: false },
          opacity: { nf: null, e: null, v: 0, inWindow: false },
          hair: { nf: null, e: null, v: 0, inWindow: false },
          dissolve: { nf: null, e: null, v: 0, inWindow: false },
          glow: { nf: null, e: null, v: 0, inWindow: false }
        },
        tails: { rock: null, opacity: null, hair: null, dissolve: null, glow: null }
      },
      _target: { rock: undefined, opacity: undefined, hair: undefined, dissolve: undefined, glow: undefined },
      _starts: { rock: -1, opacity: -1, hair: -1, dissolve: -1, glow: -1 },
      patched: new WeakSet,
      overrides: { rock: undefined, opacity: undefined, hair: undefined, dissolve: undefined, glow: undefined }
    };
    this.entries.set(actor, entry);
    this._patchModel(actor.ch.model, entry);
    return entry;
  }
  unregisterActor(actor) {
    this.entries.delete(actor);
  }
  setOverride(actor, channel, value) {
    const e = this.entries.get(actor);
    if (!e)
      return;
    e.overrides[channel] = value == null ? undefined : value;
  }
  _patchModel(model, entry) {
    if (!model || entry.patched.has(model))
      return;
    entry.patched.add(model);
    const { U, Uh, opts } = entry;
    model.traverse((o) => {
      if (!o.isMesh)
        return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m?.isMeshStandardMaterial)
          continue;
        if (Uh) {
          const hair = /hair|fur/i.test(m.name);
          const body = opts.rockBodyPattern ? opts.rockBodyPattern.test(m.name) : /_Body$/i.test(m.name);
          patchFxMaterial(m, hair ? Uh : U, { rock: !!opts.rock && body });
        } else {
          patchFxMaterial(m, U, { rock: !!opts.rock });
        }
      }
    });
  }
  channelFor(name, hairOnly) {
    switch (name) {
      case "RockMaskIntensity":
        return "rock";
      case "Globle_Opacity":
      case "Cha_Opacity":
      case "GlobalOpacity":
        return hairOnly ? "hair" : "opacity";
      case "HairTransparency":
        return "hair";
      case "Dissolve_Intensity":
        return "dissolve";
      case "Body_brightness_Glow":
        return "glow";
      default:
        return null;
    }
  }
  notifyValue(nf, e, t) {
    const s = nf.start, end = nf.end ?? s, len = Math.max(0.0001, end - s);
    const delay = nf.props?.DelayTimeAfterStop ?? 0;
    const P = e.ProcessValue;
    const curve = this.curves?.[curveName(P ? P.Curve : e.CurveFloat)];
    const win = (tt) => {
      if (!P)
        return e.NotUseCurve ? e.TargetFloatValue : curveAt(curve, (tt - s) / len, 0);
      const mode = (P.Mode || "").split("::").pop();
      if (mode === "UCurve")
        return curve ? curveAt(curve, (tt - s) / len, 0) * (P.Scale || 1) : P.Value;
      return curve && P.Scale > 0 ? curveAt(curve, (tt - s) / len, 0) * P.Scale : P.Value;
    };
    if (t <= end)
      return win(t);
    if (!P)
      return;
    const esd = P.EndStageDuration ?? 0, v1 = win(end);
    if (esd > 0 && t <= end + esd)
      return v1 + ((P.EndValue ?? v1) - v1) * ((t - end) / esd);
    if (t <= end + Math.max(delay, esd))
      return esd > 0 ? P.EndValue : v1;
    return;
  }
  evalNotifies(ch, st, dt, out = null, starts = null) {
    const c = ch.cur;
    const res = out || { rock: undefined, opacity: undefined, hair: undefined, dissolve: undefined, glow: undefined };
    const stStarts = starts || { rock: -1, opacity: -1, hair: -1, dissolve: -1, glow: -1 };
    if (c && st.stamp !== c.stamp) {
      for (let ci = 0;ci < FX_CHANNELS.length; ci++) {
        const k = FX_CHANNELS[ci];
        const a = st.active[k];
        if (a && a.inWindow) {
          const P = a.e.ProcessValue;
          if (P) {
            st.tails[k] = {
              v0: a.v,
              t: 0,
              esd: P.EndStageDuration ?? 0,
              end: P.EndValue ?? a.v,
              hold: Math.max(a.nf.props?.DelayTimeAfterStop ?? 0, P.EndStageDuration ?? 0)
            };
          }
        }
        st.active[k] = null;
      }
      st.stamp = c.stamp;
    }
    for (let ci = 0;ci < FX_CHANNELS.length; ci++) {
      const k = FX_CHANNELS[ci];
      res[k] = undefined;
      stStarts[k] = -1;
      const tl = st.tails[k];
      if (tl) {
        tl.t += dt;
        if (tl.t > tl.hold) {
          st.tails[k] = null;
        } else {
          res[k] = tl.esd > 0 ? tl.v0 + (tl.end - tl.v0) * Math.min(1, tl.t / tl.esd) : tl.v0;
        }
      }
    }
    const notifies = c?.meta?.notifies;
    if (!notifies?.length)
      return res;
    const t = c.time;
    for (let ci = 0;ci < FX_CHANNELS.length; ci++)
      st.active[FX_CHANNELS[ci]] = null;
    for (let ni = 0;ni < notifies.length; ni++) {
      const nf = notifies[ni];
      if (!MAT_CLASSES.has(nf.class) || t < nf.start)
        continue;
      const p = nf.props;
      const compTags = p?.FilterMode?.CompTags;
      const hairOnly = (compTags ? compTags.includes("Hair") : false) || nf.class === "BANS_SetCurveValueToHair";
      const entries = p?.SetScalarParam || p?.FloatCurveParamList;
      if (!entries)
        continue;
      for (let ei = 0;ei < entries.length; ei++) {
        const e = entries[ei];
        const chName = this.channelFor(e.ParamName, hairOnly);
        if (!chName || stStarts[chName] > nf.start)
          continue;
        const v = this.notifyValue(nf, e, t);
        if (v === undefined)
          continue;
        res[chName] = v;
        stStarts[chName] = nf.start;
        const slot = st.slots[chName];
        slot.nf = nf;
        slot.e = e;
        slot.v = v;
        slot.inWindow = t <= (nf.end ?? nf.start);
        st.active[chName] = slot;
        st.tails[chName] = null;
      }
    }
    return res;
  }
  update(dt) {
    const blend = Math.min(1, dt / 0.25);
    for (const entry of this.entries.values()) {
      const { actor, U, Uh, opts, vals, notifyState, overrides, _target, _starts } = entry;
      this._patchModel(actor.ch.model, entry);
      this.evalNotifies(actor.ch, notifyState, dt, _target, _starts);
      for (let ci = 0;ci < FX_CHANNELS.length; ci++) {
        const k = FX_CHANNELS[ci];
        const ov = overrides[k];
        const tgt = ov !== undefined ? ov : _target[k];
        const goal = tgt !== undefined ? tgt : FX_DEFAULTS[k];
        const v = vals[k];
        vals[k] = tgt !== undefined ? goal : v + (goal - v) * blend;
      }
      U.uFxRock.value = vals.rock;
      U.uFxOpacity.value = vals.opacity;
      U.uFxDissolve.value = vals.dissolve;
      U.uFxGlow.value = vals.glow;
      if (Uh) {
        Uh.uFxOpacity.value = vals.opacity * vals.hair;
        Uh.uFxDissolve.value = vals.dissolve;
      }
      if (opts.driveVisibility) {
        actor.ch.model.visible = vals.opacity > 0.01 && vals.dissolve > 0.002;
      }
    }
  }
  clear() {
    for (const entry of this.entries.values()) {
      const { vals, overrides, notifyState, U, Uh } = entry;
      notifyState.stamp = null;
      for (let ci = 0;ci < FX_CHANNELS.length; ci++) {
        const k = FX_CHANNELS[ci];
        vals[k] = FX_DEFAULTS[k];
        overrides[k] = undefined;
        notifyState.active[k] = null;
        notifyState.tails[k] = null;
      }
      U.uFxRock.value = 0;
      U.uFxOpacity.value = 1;
      U.uFxDissolve.value = 1;
      U.uFxGlow.value = 0;
      if (Uh) {
        Uh.uFxRock.value = 0;
        Uh.uFxOpacity.value = 1;
        Uh.uFxDissolve.value = 1;
        Uh.uFxGlow.value = 0;
      }
    }
  }
}
// packages/action-3d/VfxExtras.js
import * as THREE11 from "three";
var _v2 = new THREE11.Vector3;
var _w = new THREE11.Vector3;
var _fwd4 = new THREE11.Vector3;
function lutAt(cv, k, c = 0) {
  const n = cv.n;
  const x = Math.min(1, Math.max(0, k)) * (n - 1);
  const j = x | 0;
  const f = x - j;
  const s = cv.stride;
  const L = cv.lut;
  return j >= n - 1 ? L[(n - 1) * s + c] : L[j * s + c] + (L[(j + 1) * s + c] - L[j * s + c]) * f;
}
var ATTENUATION = "float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {";
function installUnitlessFalloff() {
  const chunk = THREE11.ShaderChunk.lights_pars_begin;
  if (chunk.includes("UE unitless"))
    return;
  if (!chunk.includes(ATTENUATION))
    throw new Error("three lights_pars_begin changed: getDistanceAttenuation not found");
  THREE11.ShaderChunk.lights_pars_begin = chunk.replace(ATTENUATION, `${ATTENUATION}
	if ( decayExponent < 0.0 ) return pow( 1.0 - saturate( pow2( lightDistance / cutoffDistance ) ), -decayExponent ); // UE unitless`);
}

class FlashLights {
  constructor(scene, count, curves) {
    installUnitlessFalloff();
    this.curves = curves;
    this.lights = Array.from({ length: count }, () => {
      const l = new THREE11.PointLight(16777215, 0, 1, -1);
      scene.add(l);
      return l;
    });
    this.list = [];
  }
  add(p, color, radius, exponent, life, curve = -1) {
    this.list.push({ p: p.clone(), color, radius, exponent, life, curve, t: 0, now: 0 });
  }
  update(dt) {
    let w = 0;
    for (const x of this.list) {
      x.t += dt;
      if (x.t >= x.life)
        continue;
      const k = x.t / x.life;
      x.now = x.curve >= 0 ? lutAt(this.curves[x.curve], k) : 1 - k;
      this.list[w++] = x;
    }
    this.list.length = w;
    if (w > this.lights.length) {
      this.list.sort((a, b) => b.now * Math.max(...b.color) - a.now * Math.max(...a.color));
    }
    this.lights.forEach((l, i) => {
      const x = this.list[i];
      if (!x) {
        l.intensity = 0;
        return;
      }
      const top = Math.max(...x.color);
      l.position.copy(x.p);
      l.distance = x.radius;
      l.decay = -x.exponent;
      l.color.setRGB(x.color[0] / top, x.color[1] / top, x.color[2] / top);
      l.intensity = top * Math.max(0, x.now);
    });
  }
  clear() {
    this.list.length = 0;
    for (const l of this.lights)
      l.intensity = 0;
  }
}

class Ghosts {
  constructor(sceneOrHost, cfg = {}) {
    this.scene = sceneOrHost?.isScene ? sceneOrHost : sceneOrHost.r.scene;
    this.cfg = cfg;
    this.list = [];
    this.mat = new THREE11.MeshBasicMaterial({
      color: new THREE11.Color().setRGB(...cfg.color || [0.55, 0.62, 0.7]),
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE11.NormalBlending
    });
  }
  spawn(animator, setting) {
    const S = this.cfg.settings?.[setting] || this.cfg.settings?.default;
    if (!S)
      return;
    const root = new THREE11.Group;
    root.matrixAutoUpdate = false;
    const mat = this.mat.clone();
    animator.model.updateMatrixWorld(true);
    animator.model.traverse((o) => {
      if (!o.isMesh || !o.visible)
        return;
      let g;
      if (o.isSkinnedMesh) {
        const sk = o.skeleton;
        const frozen = new THREE11.Skeleton(sk.bones, sk.boneInverses);
        frozen.boneMatrices.set(sk.boneMatrices.subarray(0, frozen.boneMatrices.length));
        frozen.update = () => {};
        g = new THREE11.SkinnedMesh(o.geometry, mat);
        g.bindMode = o.bindMode;
        g.bind(frozen, o.bindMatrix);
        g.skeleton.update = frozen.update;
      } else {
        g = new THREE11.Mesh(o.geometry, mat);
      }
      g.matrixAutoUpdate = false;
      g.matrix.copy(o.matrixWorld);
      g.frustumCulled = false;
      g.renderOrder = 9;
      root.add(g);
    });
    this.scene.add(root);
    this.list.push({ root, mat, t: 0, S });
  }
  update(dt) {
    let w = 0;
    for (const gh of this.list) {
      gh.t += dt;
      const a = curveAt(gh.S.opacity, gh.t, 0);
      if (gh.t >= gh.S.opacity[gh.S.opacity.length - 1][0] || a <= 0.002) {
        this.dispose(gh);
        continue;
      }
      gh.mat.opacity = a;
      this.list[w++] = gh;
    }
    this.list.length = w;
  }
  dispose(gh) {
    this.scene.remove(gh.root);
    gh.root.traverse((o) => {
      if (o.isSkinnedMesh)
        o.skeleton.boneTexture?.dispose();
    });
    gh.mat.dispose();
  }
  clear() {
    for (const gh of this.list)
      this.dispose(gh);
    this.list.length = 0;
  }
}

class ScreenPass {
  constructor(sceneOrHost, cameraOrScreen, screenOrCfg, maybeCfg) {
    let scene, camera, screen2, cfg;
    if (cameraOrScreen?.isCamera || arguments.length >= 4) {
      scene = sceneOrHost;
      camera = cameraOrScreen;
      screen2 = screenOrCfg;
      cfg = maybeCfg || {};
    } else {
      scene = sceneOrHost.r.scene;
      camera = sceneOrHost.r.camera;
      screen2 = cameraOrScreen;
      cfg = screenOrCfg || {};
    }
    this.scene = scene;
    this.camera = camera;
    this.screen = screen2;
    this.cfg = cfg;
    this.t = -1;
    this.S = null;
    this.ch = null;
    this.uniforms = {
      uScreen: { value: null },
      uRes: { value: screen2.res },
      uBlur: { value: 0 },
      uGlitch: { value: 0 },
      uDir: { value: new THREE11.Vector2(1, 0) },
      uCenter: { value: new THREE11.Vector2(0.5, 0.5) },
      uRadius: { value: 0.2 },
      uTime: { value: 0 },
      uTiling: { value: cfg.glitchTiling ?? 10 },
      uShape: { value: cfg.shapeGlitch ?? 0.55 }
    };
    screen2.users.push(this.uniforms.uScreen);
    const mat = new THREE11.ShaderMaterial({
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      vertexShader: "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `
        uniform sampler2D uScreen; uniform vec2 uRes, uDir, uCenter; uniform float uBlur, uGlitch, uTime, uTiling, uShape, uRadius;
        float h1(float x) { return fract(sin(x * 91.17) * 43758.5453); }
        void main() {
          vec2 uv = gl_FragCoord.xy / uRes;
          vec2 d = (uv - uCenter) * vec2(uRes.x / uRes.y, 1.0);
          float mask = 1.0 - smoothstep(uRadius * 0.6, uRadius * 1.6, length(d));
          if (mask < 0.002) discard;
          float slice = floor(uv.y * uTiling * 4.0), tick = floor(uTime * 24.0);
          float g = (h1(slice + tick * 7.0) - 0.5) * step(1.0 - uShape * 0.6, h1(slice * 3.1 + tick));
          vec2 o = vec2(g * uGlitch * 0.03, 0.0) * mask;
          vec3 c = vec3(0.0);
          for (int i = 0; i < 8; i++) c += texture2D(uScreen, uv + o + uDir * uBlur * mask * (float(i) / 7.0 - 0.5) * 2.0).rgb;
          gl_FragColor = vec4(c / 8.0, mask);
        }`
    });
    this.mesh = new THREE11.Mesh(new THREE11.PlaneGeometry(2, 2), mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1000;
    this.mesh.visible = false;
    this.mesh.onBeforeRender = (r) => screen2.grab(r, true);
    scene.add(this.mesh);
  }
  trigger(setting, ch) {
    const S = this.cfg.settings?.[setting];
    if (!S)
      return;
    this.S = S;
    this.ch = ch;
    this.t = 0;
  }
  update(dt) {
    if (!this.S || this.t < 0) {
      this.mesh.visible = false;
      return;
    }
    this.t += dt;
    const blur = curveAt(this.S.blur, this.t, 0);
    const glitch = curveAt(this.S.glitch, this.t, 0);
    const end = Math.max(this.S.blur.at(-1)[0], this.S.glitch.at(-1)[0]);
    if (this.t > end || this.screen.failed) {
      this.t = -1;
      this.mesh.visible = false;
      return;
    }
    const cam = this.camera, ch = this.ch;
    _v2.copy(ch.position);
    _v2.y += 1;
    _v2.project(cam);
    _w.copy(ch.position);
    _w.y += 2;
    _w.project(cam);
    this.uniforms.uCenter.value.set(_v2.x * 0.5 + 0.5, _v2.y * 0.5 + 0.5);
    this.uniforms.uRadius.value = Math.min(0.6, Math.max(0.08, Math.abs(_w.y - _v2.y) * 0.5 * 1.4));
    const f = ch.forward ? ch.forward(_fwd4) : _fwd4.set(0, 0, 1);
    const dx = this.S.dir?.[0] ?? -1;
    _w.copy(ch.position).addScaledVector(f, dx).setY(ch.position.y + 1).project(cam);
    const sx = (_w.x - _v2.x) * cam.aspect, sy = _w.y - _v2.y, l = Math.hypot(sx, sy) || 1;
    this.uniforms.uDir.value.set(sx / l, sy / l);
    this.uniforms.uBlur.value = blur;
    this.uniforms.uGlitch.value = glitch;
    this.uniforms.uTime.value += dt;
    this.mesh.visible = blur > 0.0001 || glitch > 0.001;
  }
  clear() {
    this.t = -1;
    this.S = null;
    this.mesh.visible = false;
  }
}

class Arcs {
  constructor(sceneOrHost, tex) {
    this.scene = sceneOrHost?.isScene ? sceneOrHost : sceneOrHost.r.scene;
    this.list = [];
    const seg = 40, inner = 0.55, t0 = -Math.PI * 0.62, t1 = Math.PI * 0.62;
    const pos = [], uv = [], idx = [];
    for (let i = 0;i <= seg; i++) {
      const u = i / seg, a = t0 + (t1 - t0) * u, c = Math.cos(a), s = Math.sin(a);
      const w = Math.sin(Math.PI * Math.min(1, u * 1.25)) * (1 - inner);
      pos.push(s * (1 - w), 0, c * (1 - w), s, 0, c);
      uv.push(u, 0, u, 1);
      if (i < seg) {
        const k = i * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    this.geo = new THREE11.BufferGeometry;
    this.geo.setAttribute("position", new THREE11.Float32BufferAttribute(pos, 3));
    this.geo.setAttribute("uv", new THREE11.Float32BufferAttribute(uv, 2));
    this.geo.setIndex(idx);
    this.mat = new THREE11.ShaderMaterial({
      uniforms: { map: { value: tex }, uColor: { value: new THREE11.Color }, uAlpha: { value: 1 }, uWipe: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform sampler2D map; uniform vec3 uColor; uniform float uAlpha, uWipe; varying vec2 vUv;
        void main(){
          float m = texture2D(map, vec2(clamp(vUv.x - uWipe + 0.5, 0.0, 1.0), vUv.y)).r * smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
          gl_FragColor = vec4(uColor * m * uAlpha, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE11.DoubleSide,
      forceSinglePass: true,
      blending: THREE11.AdditiveBlending
    });
  }
  spawn(p, fwd, em, s, arcQuat = null) {
    const mesh = new THREE11.Mesh(this.geo, this.mat.clone());
    mesh.material.uniforms.map.value = this.mat.uniforms.map.value;
    mesh.material.uniforms.uColor.value.setRGB(...em.color || [1, 1, 1]);
    mesh.renderOrder = 13;
    mesh.frustumCulled = false;
    mesh.position.copy(p);
    if (arcQuat)
      mesh.quaternion.copy(arcQuat);
    else
      mesh.rotation.y = fwd ? Math.atan2(fwd.x, fwd.z) : 0;
    this.scene.add(mesh);
    const life = Array.isArray(em.life) ? em.life[0] : em.life ?? 0.35;
    this.list.push({ mesh, t: 0, life, s0: em.size[0] * s, s1: em.size[1] * s, a0: em.alpha ?? 1 });
  }
  update(dt) {
    let w = 0;
    for (const a of this.list) {
      a.t += dt;
      const k = a.t / a.life;
      if (k >= 1) {
        this.scene.remove(a.mesh);
        a.mesh.material.dispose();
        continue;
      }
      const sc = a.s0 + (a.s1 - a.s0) * Math.sqrt(k);
      a.mesh.scale.set(sc, 1, sc);
      const u = a.mesh.material.uniforms;
      u.uAlpha.value = a.a0 * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
      u.uWipe.value = k * 0.6;
      this.list[w++] = a;
    }
    this.list.length = w;
  }
  clear() {
    for (const a of this.list) {
      this.scene.remove(a.mesh);
      a.mesh.material.dispose();
    }
    this.list.length = 0;
  }
}
// packages/action-3d/VfxSystem.js
import * as THREE12 from "three";
var _a2 = new THREE12.Vector3;
var _b2 = new THREE12.Vector3;
var _c = new THREE12.Vector3;
var _d3 = new THREE12.Vector3;
var _fwd5 = new THREE12.Vector3;
var _q2 = new THREE12.Quaternion;
var _arcAlignYPi = new THREE12.Quaternion(0, 1, 0, 0);
var _arcEuler = new THREE12.Euler;
var _arcRotOff = new THREE12.Quaternion;
var _v22 = new THREE12.Vector2;
var _rayHit2 = { point: new THREE12.Vector3, normal: new THREE12.Vector3, distance: 0 };
var _evBuf = [];
var _activeBuf = [];
var ACTIVE_VFX_STATES = new Set(["action", "skill", "hit", "dead"]);
var rand = (a, b) => a + Math.random() * (b - a);
var pick = (v) => Array.isArray(v) ? rand(v[0], v[1]) : v;
var shortName = (n) => (n || "").split("/").pop().split(".").pop().replace(/'$/, "");
var assetName = (n) => (n || "").match(/'([^']+)'/)?.[1]?.split(".").pop() ?? shortName(n);
var NOTIFY_FX = new Set([
  "BAN_GSPlayNiagaraFX_WithCondition",
  "BANS_GSTimedPlayNiagaraFX_WithCondition",
  "BAN_GSGhost",
  "BAN_GSSpawnStaticMeshActor",
  "BAN_GSPlayAtkFXOnGround"
]);
var SPRITE_VS = `
attribute vec3 iPos; attribute vec3 iVel; attribute vec4 iColor; attribute vec4 iParams;
uniform vec2 uGrid; uniform float uGround;
varying vec2 vUv; varying vec4 vColor; varying vec2 vQuad;
void main() {
  vec2 corner = position.xy;
  float s = iParams.x;
  vec4 mv;
  if (uGround > 0.5) {
    float cr = cos(iParams.y), sr = sin(iParams.y);
    vec3 w = iPos + vec3(cr * corner.x - sr * corner.y, 0.0, sr * corner.x + cr * corner.y) * s;
    mv = modelViewMatrix * vec4(w, 1.0);
  } else {
    mv = modelViewMatrix * vec4(iPos, 1.0);
    vec2 c;
    if (iParams.w > 0.0) {
      vec3 vv = (modelViewMatrix * vec4(iVel, 0.0)).xyz;
      vec2 d = normalize(vv.xy + vec2(1e-5, 0.0));
      vec2 n = vec2(-d.y, d.x);
      c = d * corner.x * s * (1.0 + iParams.w) + n * corner.y * s * 0.3;
    } else {
      float cr = cos(iParams.y), sr = sin(iParams.y);
      c = vec2(cr * corner.x - sr * corner.y, sr * corner.x + cr * corner.y) * s;
    }
    mv.xy += c;
  }
  gl_Position = projectionMatrix * mv;
  float f = floor(iParams.z);
  vec2 cell = vec2(mod(f, uGrid.x), floor(f / uGrid.x));
  vUv = (uv + vec2(cell.x, uGrid.y - 1.0 - cell.y)) / uGrid;
  vColor = iColor;
  vQuad = uv;
}`;
var SPRITE_FS = `
uniform sampler2D map; uniform float uGain; uniform float uBright; uniform float uSoft;
#ifdef DISTORT
uniform sampler2D uScreen; uniform vec2 uRes; uniform float uDistort;
#endif
varying vec2 vUv; varying vec4 vColor; varying vec2 vQuad;
void main() {
  vec4 t = texture2D(map, vUv);
  float edge = uSoft > 0.5 ? 1.0 - smoothstep(0.22, 0.5, length(vQuad - 0.5)) : 1.0;
#ifdef DISTORT
  vec2 n = t.xy * 2.0 - 1.0;
  float m = clamp(vColor.a * uGain, 0.0, 1.0) * (1.0 - smoothstep(0.3, 0.5, length(vQuad - 0.5)));
  vec2 suv = gl_FragCoord.xy / uRes + n * uDistort * m;
  gl_FragColor = vec4(texture2D(uScreen, suv).rgb + vColor.rgb * uBright * m, m);
  if (m < 0.003) discard;
#else
  gl_FragColor = vec4(t.rgb * vColor.rgb * uBright, clamp(t.a * vColor.a * uGain, 0.0, 1.0) * edge);
  if (gl_FragColor.a < 0.003) discard;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
#endif
}`;

class SpriteLayer {
  constructor(scene, tex, { blend = "normal", grid = [1, 1], ground = false, max = 256, gain = 1, bright = 1, soft = false, distort = 0, curves = null, screen: screen2 = null }) {
    this.max = max;
    this.n = 0;
    this.grid = grid;
    this.curves = curves || [];
    const quad = new THREE12.PlaneGeometry(1, 1);
    const g = new THREE12.InstancedBufferGeometry;
    g.index = quad.index;
    g.attributes.position = quad.attributes.position;
    g.attributes.uv = quad.attributes.uv;
    this.pos = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.col = new Float32Array(max * 4);
    this.par = new Float32Array(max * 4);
    const ia = (arr, n) => new THREE12.InstancedBufferAttribute(arr, n).setUsage(THREE12.DynamicDrawUsage);
    g.setAttribute("iPos", this.aPos = ia(this.pos, 3));
    g.setAttribute("iVel", this.aVel = ia(this.vel, 3));
    g.setAttribute("iColor", this.aCol = ia(this.col, 4));
    g.setAttribute("iParams", this.aPar = ia(this.par, 4));
    g.instanceCount = 0;
    this.geo = g;
    const uniforms = {
      map: { value: tex },
      uGrid: { value: new THREE12.Vector2(grid[0], grid[1]) },
      uGround: { value: ground ? 1 : 0 },
      uGain: { value: gain },
      uBright: { value: bright },
      uSoft: { value: soft ? 1 : 0 }
    };
    if (distort) {
      Object.assign(uniforms, {
        uScreen: { value: screen2?.texture ?? null },
        uRes: { value: screen2?.res ?? new THREE12.Vector2(1, 1) },
        uDistort: { value: distort }
      });
    }
    const mat = new THREE12.ShaderMaterial({
      uniforms,
      vertexShader: SPRITE_VS,
      fragmentShader: SPRITE_FS,
      transparent: true,
      depthWrite: false,
      defines: distort ? { DISTORT: 1 } : {},
      blending: blend === "additive" && !distort ? THREE12.AdditiveBlending : THREE12.NormalBlending,
      side: THREE12.DoubleSide,
      forceSinglePass: true
    });
    this.mesh = new THREE12.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = distort ? 14 : blend === "additive" ? 12 : 11;
    if (distort && screen2)
      this.mesh.onBeforeRender = (r) => {
        if (this.n > 0)
          screen2.grab(r);
      };
    scene.add(this.mesh);
    this.age = new Float32Array(max);
    this.life = new Float32Array(max);
    this.s0 = new Float32Array(max);
    this.s1 = new Float32Array(max);
    this.rotV = new Float32Array(max);
    this.grav = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.a0 = new Float32Array(max);
    this.frame0 = new Float32Array(max);
    this.frames = new Float32Array(max);
    this.rgb = new Float32Array(max * 3);
    this.ac = new Int16Array(max).fill(-1);
    this.sc = new Int16Array(max).fill(-1);
    this.cc = new Int16Array(max).fill(-1);
    this.vecArrs = [[this.pos, 3], [this.vel, 3], [this.col, 4], [this.par, 4], [this.rgb, 3]];
    this.scalArrs = [this.age, this.life, this.s0, this.s1, this.rotV, this.grav, this.drag, this.a0, this.frame0, this.frames, this.ac, this.sc, this.cc];
  }
  spawn(px, py, pz, vx, vy, vz, o) {
    if (this.n >= this.max)
      return;
    const i = this.n++, i3 = i * 3, i4 = i * 4;
    this.pos[i3] = px;
    this.pos[i3 + 1] = py;
    this.pos[i3 + 2] = pz;
    this.vel[i3] = vx;
    this.vel[i3 + 1] = vy;
    this.vel[i3 + 2] = vz;
    this.age[i] = 0;
    this.life[i] = o.life;
    this.s0[i] = o.size[0];
    this.s1[i] = o.size[1];
    this.rotV[i] = o.rotSpeed ?? 0;
    this.grav[i] = o.gravity ?? 0;
    this.drag[i] = o.drag ?? 0;
    this.a0[i] = o.alpha ?? 1;
    this.frame0[i] = o.frame ?? 0;
    this.frames[i] = o.frames ?? 0;
    this.rgb[i3] = o.color[0];
    this.rgb[i3 + 1] = o.color[1];
    this.rgb[i3 + 2] = o.color[2];
    this.ac[i] = o.alphaCurve ?? -1;
    this.sc[i] = o.sizeCurve ?? -1;
    this.cc[i] = o.colorCurve ?? -1;
    this.par[i4 + 1] = o.rot ?? Math.random() * 6.283;
    this.par[i4 + 3] = o.stretch ?? 0;
  }
  curve(id, k, c = 0) {
    const cv = this.curves[id];
    const n = cv.n, x = Math.min(1, Math.max(0, k)) * (n - 1), j = x | 0, f = x - j, s = cv.stride, L = cv.lut;
    return j >= n - 1 ? L[(n - 1) * s + c] : L[j * s + c] + (L[(j + 1) * s + c] - L[j * s + c]) * f;
  }
  update(dt) {
    let n = this.n;
    for (let i = 0;i < n; i++) {
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) {
        this.copy(--n, i);
        i--;
        continue;
      }
      const i3 = i * 3, i4 = i * 4, k = this.age[i] / this.life[i];
      const dr = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i3] *= dr;
      this.vel[i3 + 1] = this.vel[i3 + 1] * dr - this.grav[i] * dt;
      this.vel[i3 + 2] *= dr;
      this.pos[i3] += this.vel[i3] * dt;
      this.pos[i3 + 1] += this.vel[i3 + 1] * dt;
      this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
      const sc = this.sc[i], ac = this.ac[i], cc = this.cc[i];
      this.par[i4] = this.s0[i] + (this.s1[i] - this.s0[i]) * (sc >= 0 ? this.curve(sc, k) : Math.sqrt(k));
      this.par[i4 + 1] += this.rotV[i] * dt;
      this.par[i4 + 2] = this.frames[i] > 0 ? this.frame0[i] + Math.min(this.frames[i] - 1, Math.floor(k * this.frames[i])) : this.frame0[i];
      let a = this.a0[i] * (ac >= 0 ? this.curve(ac, k) : k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.9);
      let r = this.rgb[i3], g = this.rgb[i3 + 1], b = this.rgb[i3 + 2];
      if (cc >= 0) {
        r *= this.curve(cc, k, 0);
        g *= this.curve(cc, k, 1);
        b *= this.curve(cc, k, 2);
        a *= this.curve(cc, k, 3);
      }
      this.col[i4] = r;
      this.col[i4 + 1] = g;
      this.col[i4 + 2] = b;
      this.col[i4 + 3] = a;
    }
    this.n = n;
    this.geo.instanceCount = n;
    this.mesh.visible = n > 0;
    if (n) {
      this.aPos.needsUpdate = this.aVel.needsUpdate = this.aCol.needsUpdate = this.aPar.needsUpdate = true;
    }
  }
  copy(from, to) {
    if (from === to)
      return;
    for (const [arr, k] of this.vecArrs)
      for (let j = 0;j < k; j++)
        arr[to * k + j] = arr[from * k + j];
    for (const arr of this.scalArrs)
      arr[to] = arr[from];
  }
}

class Ribbon {
  constructor(scene, tex, { mode, blend = "additive", tint = [1, 1, 1], life = 0.25, max = 48, gain = 1.8, tileU = 1, mask = 1, curve = null, distort = 0.02, maskTex = null, screen: screen2 = null }) {
    this.max = max;
    this.life = life;
    this.curve = curve;
    this.tA = new Float32Array(max * 3);
    this.tB = new Float32Array(max * 3);
    this.tt = new Float32Array(max);
    this.count = 0;
    this.head = 0;
    this.time = 0;
    const g = new THREE12.BufferGeometry;
    this.posArr = new Float32Array(max * 2 * 3);
    this.uvArr = new Float32Array(max * 2 * 2);
    this.alpha = new Float32Array(max * 2);
    g.setAttribute("position", new THREE12.BufferAttribute(this.posArr, 3).setUsage(THREE12.DynamicDrawUsage));
    g.setAttribute("uv", new THREE12.BufferAttribute(this.uvArr, 2).setUsage(THREE12.DynamicDrawUsage));
    g.setAttribute("aAlpha", new THREE12.BufferAttribute(this.alpha, 1).setUsage(THREE12.DynamicDrawUsage));
    const idx = [];
    for (let i = 0;i < max - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    g.setIndex(idx);
    g.setDrawRange(0, 0);
    this.geo = g;
    mode ??= blend === "additive" ? "mask" : "color";
    if (mode === "ghost" || mode === "distort") {
      tex.wrapS = THREE12.RepeatWrapping;
      tex.wrapT = THREE12.RepeatWrapping;
      tex.needsUpdate = true;
    }
    const define = { ghost: "GHOST_TRAIL", mask: "MASK_TRAIL", color: "COLOR_TRAIL", distort: "DISTORT_TRAIL" }[mode];
    const mat = new THREE12.ShaderMaterial({
      uniforms: {
        map: { value: tex },
        uTint: { value: new THREE12.Color().setRGB(...tint) },
        uGain: { value: gain },
        uTileU: { value: tileU },
        uMask: { value: mask },
        uMaskTex: { value: maskTex },
        uDistort: { value: distort },
        uScreen: { value: screen2?.texture ?? null },
        uRes: { value: screen2?.res ?? new THREE12.Vector2(1, 1) }
      },
      defines: { [define]: 1 },
      vertexShader: "attribute float aAlpha; varying vec2 vUv; varying float vA; void main(){ vUv = uv; vA = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: `uniform sampler2D map; uniform vec3 uTint; uniform float uGain; uniform float uTileU; uniform float uMask;
        uniform sampler2D uMaskTex; uniform float uDistort; uniform sampler2D uScreen; uniform vec2 uRes;
        varying vec2 vUv; varying float vA;
        void main(){
        #if defined(DISTORT_TRAIL)
          vec2 n = texture2D(map, vec2(vUv.x * uTileU, vUv.y)).xy * 2.0 - 1.0;
          float m = texture2D(uMaskTex, vec2(vUv.x, vUv.y)).r * vA * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
          vec3 c = texture2D(uScreen, gl_FragCoord.xy / uRes + n * uDistort * m).rgb;
          gl_FragColor = vec4(c + uTint * uGain * m, m);
          if (m < 0.003) discard;
        #else
        #if defined(GHOST_TRAIL)
          vec4 t = texture2D(map, vec2(vUv.x * uTileU, vUv.y));
          gl_FragColor = vec4(t.rgb * uTint * uGain, clamp(t.a * uMask, 0.0, 1.0) * vA);
        #elif defined(MASK_TRAIL)
          float m = texture2D(map, vec2(vUv.y, vUv.x)).r;
          float a = vA * (0.25 + 0.75 * m) * smoothstep(0.0, 0.45, vUv.y);
          gl_FragColor = vec4(uTint * uGain, a);
        #else
          vec4 t = texture2D(map, vUv);
          float edge = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
          gl_FragColor = vec4(t.rgb * uTint, t.a * vA * edge);
        #endif
          if (gl_FragColor.a < 0.003) discard;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #endif
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE12.DoubleSide,
      forceSinglePass: true,
      blending: mode === "mask" ? THREE12.AdditiveBlending : THREE12.NormalBlending
    });
    this.mesh = new THREE12.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = mode === "distort" ? 14 : 13;
    if (mode === "distort" && screen2)
      this.mesh.onBeforeRender = (r) => {
        if (this.count > 1)
          screen2.grab(r);
      };
    scene.add(this.mesh);
  }
  alphaAt(u) {
    const c = this.curve;
    if (!c)
      return Math.pow(1 - u, 1.3);
    const x = Math.min(1, u / c.maxTime) * (c.lut.length - 1), i = Math.floor(x), f = x - i;
    return i >= c.lut.length - 1 ? c.lut[c.lut.length - 1] : c.lut[i] + (c.lut[i + 1] - c.lut[i]) * f;
  }
  update(dt, emitting, a, b) {
    this.time += dt;
    if (emitting) {
      const i = this.head;
      this.tA[i * 3] = a.x;
      this.tA[i * 3 + 1] = a.y;
      this.tA[i * 3 + 2] = a.z;
      this.tB[i * 3] = b.x;
      this.tB[i * 3 + 1] = b.y;
      this.tB[i * 3 + 2] = b.z;
      this.tt[i] = this.time;
      this.head = (i + 1) % this.max;
      this.count = Math.min(this.max, this.count + 1);
    }
    let n = 0;
    for (let k = 0;k < this.count; k++) {
      const i = (this.head - 1 - k + this.max) % this.max;
      const age = this.time - this.tt[i];
      if (age > this.life)
        break;
      const u = age / this.life, v = n * 2;
      this.posArr[v * 3] = this.tA[i * 3];
      this.posArr[v * 3 + 1] = this.tA[i * 3 + 1];
      this.posArr[v * 3 + 2] = this.tA[i * 3 + 2];
      this.posArr[v * 3 + 3] = this.tB[i * 3];
      this.posArr[v * 3 + 4] = this.tB[i * 3 + 1];
      this.posArr[v * 3 + 5] = this.tB[i * 3 + 2];
      this.uvArr[v * 2] = u;
      this.uvArr[v * 2 + 1] = 1;
      this.uvArr[v * 2 + 2] = u;
      this.uvArr[v * 2 + 3] = 0;
      const al = this.alphaAt(u);
      this.alpha[v] = al;
      this.alpha[v + 1] = al;
      n++;
    }
    this.count = n;
    this.geo.setDrawRange(0, Math.max(0, n - 1) * 6);
    this.mesh.visible = n > 1;
    if (n > 1) {
      this.geo.attributes.position.needsUpdate = true;
      this.geo.attributes.uv.needsUpdate = true;
      this.geo.attributes.aAlpha.needsUpdate = true;
    }
  }
}

class ScreenGrab {
  constructor({ scale = null, mobile = false } = {}) {
    this.scale = ScreenGrab.clampScale(scale ?? (mobile ? 0.5 : 0.75));
    this.res = new THREE12.Vector2(1, 1);
    this.captureSize = new THREE12.Vector2(0, 0);
    this.texture = null;
    this.rt = null;
    this.frame = -1;
    this.failed = false;
    this.mode = "none";
    this.grabCount = 0;
    this.users = [];
  }
  static clampScale(s) {
    if (typeof s !== "number" || !Number.isFinite(s))
      return 0.75;
    return Math.min(1, Math.max(0.25, s));
  }
  setScale(scale) {
    const next = ScreenGrab.clampScale(scale);
    if (Math.abs(next - this.scale) < 0.0001)
      return;
    this.scale = next;
    this.frame = -1;
  }
  _bindTexture(tex) {
    this.texture = tex;
    for (let i = 0;i < this.users.length; i++)
      this.users[i].value = tex;
  }
  _releaseResources() {
    if (this.rt) {
      this.rt.dispose();
      this.rt = null;
      this.texture = null;
    } else if (this.texture) {
      this.texture.dispose();
      this.texture = null;
    }
  }
  _canHardwareBlit(renderer) {
    if (this.scale >= 0.999)
      return { ok: false, msaa: false, gl: null };
    const gl = renderer.getContext?.();
    if (!gl || typeof gl.blitFramebuffer !== "function")
      return { ok: false, msaa: false, gl: null };
    if (typeof renderer.initRenderTarget !== "function" || !renderer.properties?.get) {
      return { ok: false, msaa: false, gl: null };
    }
    const samples = typeof gl.getParameter === "function" && gl.SAMPLES != null ? gl.getParameter(gl.SAMPLES) || 0 : 0;
    if (samples > 0)
      return { ok: false, msaa: true, gl };
    return { ok: true, msaa: false, gl };
  }
  grab(renderer, force = false) {
    const f = renderer.info.render.frame;
    if (this.failed || !force && f === this.frame)
      return false;
    renderer.getDrawingBufferSize(_v22);
    const fullW = _v22.x | 0;
    const fullH = _v22.y | 0;
    if (fullW <= 0 || fullH <= 0)
      return false;
    this.frame = f;
    this.res.set(fullW, fullH);
    const blit = this._canHardwareBlit(renderer);
    if (blit.ok) {
      const dw = Math.max(1, Math.round(fullW * this.scale));
      const dh = Math.max(1, Math.round(fullH * this.scale));
      try {
        if (!this.rt || this.rt.width !== dw || this.rt.height !== dh) {
          this._releaseResources();
          this.rt = new THREE12.WebGLRenderTarget(dw, dh, {
            minFilter: THREE12.LinearFilter,
            magFilter: THREE12.LinearFilter,
            depthBuffer: false,
            stencilBuffer: false,
            generateMipmaps: false
          });
          renderer.initRenderTarget(this.rt);
          this._bindTexture(this.rt.texture);
        }
        const gl = blit.gl;
        const dstFbo = renderer.properties.get(this.rt)?.__webglFramebuffer;
        if (!dstFbo)
          throw new Error("Downsample render target framebuffer unavailable");
        const curRt = renderer.getRenderTarget?.() ?? null;
        const srcFbo = curRt ? renderer.properties.get(curRt)?.__webglFramebuffer ?? null : null;
        const scissorOn = typeof gl.isEnabled === "function" && gl.SCISSOR_TEST != null && gl.isEnabled(gl.SCISSOR_TEST);
        try {
          if (scissorOn)
            gl.disable(gl.SCISSOR_TEST);
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, srcFbo);
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dstFbo);
          gl.blitFramebuffer(0, 0, fullW, fullH, 0, 0, dw, dh, gl.COLOR_BUFFER_BIT, gl.LINEAR);
        } finally {
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, srcFbo);
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, srcFbo);
          if (scissorOn)
            gl.enable(gl.SCISSOR_TEST);
        }
        this.captureSize.set(dw, dh);
        this.mode = "blit-downsample";
        this.grabCount++;
        return true;
      } catch {
        this._releaseResources();
      }
    }
    if (this.rt)
      this._releaseResources();
    if (!this.texture || this.texture.image?.width !== fullW || this.texture.image?.height !== fullH) {
      this.texture?.dispose();
      const tex = new THREE12.FramebufferTexture(fullW, fullH);
      tex.minFilter = tex.magFilter = THREE12.LinearFilter;
      this._bindTexture(tex);
    }
    try {
      renderer.copyFramebufferToTexture(this.texture);
      this.captureSize.set(fullW, fullH);
      this.mode = blit.msaa ? "copy-full-msaa-fallback" : "copy-full";
      this.grabCount++;
      return true;
    } catch (e) {
      this.failed = true;
      this.mode = "failed";
      console.warn("[3a vfx] screen copy failed", e);
      return false;
    }
  }
  dispose() {
    this._releaseResources();
    for (let i = 0;i < this.users.length; i++)
      this.users[i].value = null;
    this.frame = -1;
    this.captureSize.set(0, 0);
    this.mode = "none";
  }
}

class VfxSystem {
  constructor(world, data, { resolveTextureUrl = null, defaultHitSystem = null, defaultLayers = null, arcTexture = null, screenScale = null } = {}) {
    this.world = world;
    this.d = data || { textures: {}, systems: {}, curves: {}, cameraShake: { levels: { default: 0.25 } } };
    this.d.curves ||= {};
    this.d.textures ||= {};
    this.d.systems ||= {};
    this.defaultHitSystem = defaultHitSystem;
    this.resolveTextureUrl = resolveTextureUrl || ((file) => world.assets.resolveUrl(`assets/vfx/${file}`));
    const scene = world.stage.scene;
    this.scene = scene;
    this.loader = new THREE12.TextureLoader;
    this.tex = {};
    this.recipes = new Map;
    this.bulletVisuals = [];
    this.customUpdaters = new Set;
    this.screen = new ScreenGrab({ scale: screenScale, mobile: !!world.stage?.mobile });
    this.curveList = [];
    this.curveIds = {};
    for (const [k, c] of Object.entries(this.d.curves))
      this.addCurve(k, c);
    this.addTextures(this.d.textures);
    this.layers = {};
    this.layerList = [];
    for (const [name, L] of Object.entries(this.d.layers || defaultLayers || {})) {
      this.addLayer(name, L.texture, L);
    }
    this.ribbons = new Map;
    this.live = [];
    this.notifyFired = new Map;
    this.trauma = 0;
    this.shakeT = 0;
    this.ghosts = new Ghosts(scene, this.d.ghost || {});
    const arcTexKey = arcTexture || this.d.arcTexture || Object.keys(this.tex).find((k) => /trail/i.test(k));
    this.arcs = new Arcs(scene, arcTexKey ? this.tex[arcTexKey] : null);
    this.post = new ScreenPass(scene, world.stage.camera, this.screen, this.d.post || {});
  }
  addTextures(textures) {
    for (const [k, t] of Object.entries(textures || {})) {
      if (this.tex[k])
        continue;
      const tx = this.loader.load(this.resolveTextureUrl(t.file));
      tx.colorSpace = t.linear ? THREE12.NoColorSpace : THREE12.SRGBColorSpace;
      this.tex[k] = tx;
      this.d.textures[k] = t;
    }
  }
  addLayer(name, texName, opts = {}) {
    const t = this.d.textures[texName];
    const layer = new SpriteLayer(this.scene, this.tex[texName], {
      grid: t?.flipbook || [1, 1],
      ...opts,
      curves: this.curveList,
      screen: this.screen
    });
    if (opts.distort)
      this.screen.users.push(layer.mesh.material.uniforms.uScreen);
    this.layers[name] = layer;
    this.layerList.push(layer);
    return layer;
  }
  addRecipe(name, fn) {
    this.recipes.set(name, fn);
  }
  addSystems(systems) {
    Object.assign(this.d.systems, systems || {});
  }
  addBulletVisualizer(fn) {
    this.bulletVisuals.push(fn);
  }
  addUpdater(fn) {
    this.customUpdaters.add(fn);
    return () => this.customUpdaters.delete(fn);
  }
  addCurve(name, c) {
    if (this.curveIds[name] != null)
      return this.curveIds[name];
    const stride = c.stride || 1;
    const lut = Float32Array.from(c.lut);
    this.curveIds[name] = this.curveList.length;
    this.curveList.push({ lut, stride, n: lut.length / stride });
    this.d.curves[name] = c;
    return this.curveIds[name];
  }
  emitLayer(name, p, s) {
    const Ly = this.layers;
    switch (name) {
      case "bloodSplash":
        for (let i = 0;i < 10 * s; i++) {
          const a = Math.random() * 6.283, v = rand(2, 5) * s;
          Ly.liquid?.spawn(p.x, p.y + 0.1, p.z, Math.cos(a) * v, rand(3, 6) * s, Math.sin(a) * v, { size: [0.5 * s, 1.3 * s], life: rand(0.45, 0.7), color: [0.45, 0.03, 0.03], alpha: 1, gravity: 14, drag: 1, frames: 64, frame: 0 });
        }
        break;
      case "groundRing":
        Ly.ring?.spawn(p.x, p.y + 0.04, p.z, 0, 0, 0, { size: [0.6 * s, 3.2 * s], life: 0.45, color: [0.5, 0.08, 0.06], alpha: 0.9 });
        break;
      case "debris":
        for (let i = 0;i < 8 * s; i++) {
          const a = Math.random() * 6.283, v = rand(2, 6) * s;
          Ly.debris?.spawn(p.x, p.y + 0.15, p.z, Math.cos(a) * v, rand(4, 8) * s, Math.sin(a) * v, { size: [0.28, 0.24], life: rand(0.8, 1.2), color: [0.55, 0.48, 0.42], gravity: 20, frame: Math.floor(Math.random() * 16), rotSpeed: rand(-8, 8) });
        }
        break;
      case "dust":
        for (let i = 0;i < 7 * s; i++) {
          const a = Math.random() * 6.283, v = rand(1, 3) * s;
          Ly.smoke?.spawn(p.x + Math.cos(a) * 0.4, p.y + 0.3, p.z + Math.sin(a) * 0.4, Math.cos(a) * v, rand(0.4, 1.4), Math.sin(a) * v, { size: [1.2 * s, 3.8 * s], life: rand(1, 1.6), color: [0.62, 0.52, 0.42], alpha: 0.55, drag: 1.8, frames: 64, rotSpeed: rand(-0.6, 0.6) });
        }
        break;
      case "glow":
        Ly.glow?.spawn(p.x, p.y + 0.5, p.z, 0, 0, 0, { size: [0.6 * s, 4.5 * s], life: 0.28, color: [1, 0.55, 0.35], alpha: 0.9 });
        break;
      case "goldSparks":
        for (let i = 0;i < 26 * s; i++) {
          _a2.set(rand(-1, 1), rand(-0.3, 1), rand(-1, 1)).normalize().multiplyScalar(rand(5, 13) * s);
          Ly.spark?.spawn(p.x, p.y, p.z, _a2.x, _a2.y, _a2.z, { size: [0.3, 0.1], life: rand(0.2, 0.45), color: [1, 0.72, 0.28], gravity: 7, drag: 2.5, stretch: 4 });
        }
        break;
      case "goldGlow":
        Ly.glow?.spawn(p.x, p.y, p.z, 0, 0, 0, { size: [0.4, 4], life: 0.35, color: [1, 0.78, 0.4], alpha: 1 });
        break;
      case "hitFlash":
        Ly.glow?.spawn(p.x, p.y, p.z, 0, 0, 0, { size: [0.3, 1.8 * s], life: 0.16, color: [1, 0.9, 0.7], alpha: 1 });
        break;
      case "impactSplash":
        for (let i = 0;i < 2; i++)
          Ly.splash?.spawn(p.x, p.y, p.z, 0, 0.5, 0, { size: [0.5, 1.8], life: 0.3, color: [0.55, 0.05, 0.05], alpha: 0.95 });
        for (let i = 0;i < 6; i++) {
          const a = Math.random() * 6.283;
          Ly.liquid?.spawn(p.x, p.y, p.z, Math.cos(a) * 2.5, rand(1, 3), Math.sin(a) * 2.5, { size: [0.25, 0.6], life: 0.45, color: [0.45, 0.03, 0.03], gravity: 10, frames: 64 });
        }
        break;
      default:
        this.recipes.get(name)?.(this, p, s);
    }
  }
  burst(sysName, p, scaleMul = 1, ctx = null) {
    const sys = this.d.systems[sysName];
    if (!sys)
      return null;
    const s = (sys.scale ?? 1) * scaleMul;
    if (Array.isArray(sys.emitters))
      return this.startFx(sysName, sys, p, s, ctx);
    for (const l of sys.layers || [])
      this.emitLayer(l, p, s);
    return null;
  }
  hit(kind, point, scale = 1) {
    const direct = this.d.systems[`hit_${kind}`] ? `hit_${kind}` : this.d.systems[kind] ? kind : this.defaultHitSystem;
    if (direct)
      this.burst(direct, point, scale);
  }
  prep(em) {
    if (em._prep)
      return em;
    em._prep = true;
    for (const k of ["alphaCurve", "sizeCurve", "colorCurve"]) {
      if (typeof em[k] === "string")
        em["_" + k] = this.curveIds[em[k]];
    }
    return em;
  }
  startFx(name, sys, p, s, ctx) {
    let needsLive = !!sys.timed;
    if (sys.offsetY)
      p = _d3.copy(p).setY(p.y + sys.offsetY * s);
    for (const em of sys.emitters) {
      this.prep(em);
      if (em.rate || em.delay)
        needsLive = true;
      if (em.count && !em.delay)
        this.emitN(em, em.count, p, s, ctx);
    }
    if (!needsLive)
      return null;
    const inst = {
      name,
      sys,
      p: p.clone(),
      s,
      ctx,
      t: 0,
      acc: new Float32Array(sys.emitters.length),
      fired: new Uint8Array(sys.emitters.length),
      dur: sys.dur ?? Math.max(0, ...sys.emitters.map((e) => (e.delay ?? 0) + (e.dur ?? (e.rate ? 0.5 : 0)))),
      alive: true,
      timed: !!sys.timed
    };
    this.live.push(inst);
    return inst;
  }
  updateLive(dt) {
    let w = 0;
    const live = this.live;
    for (let li = 0;li < live.length; li++) {
      const inst = live[li];
      const { sys, ctx } = inst;
      inst.t += dt;
      if (ctx?.ch && ctx.socket && sys.attach !== false) {
        const bp = ctx.ch.bonePos(ctx.socket, _d3);
        if (bp) {
          inst.p.copy(bp);
          if (sys.ground)
            this.toGround(inst.p, ctx.ch);
          if (sys.offsetY)
            inst.p.y += sys.offsetY * inst.s;
        }
      }
      const emitting = inst.timed ? inst.alive : inst.t <= inst.dur;
      const emitters = sys.emitters;
      for (let k = 0;k < emitters.length; k++) {
        const em = emitters[k];
        if (em.delay && !inst.fired[k] && inst.t >= em.delay) {
          inst.fired[k] = 1;
          if (em.count)
            this.emitN(em, em.count, inst.p, inst.s, ctx);
        }
        if (!em.rate || !emitting || inst.t < (em.delay ?? 0))
          continue;
        if (!inst.timed && em.dur != null && inst.t > (em.delay ?? 0) + em.dur)
          continue;
        inst.acc[k] += em.rate * dt;
        const n = inst.acc[k] | 0;
        if (n > 0) {
          inst.acc[k] -= n;
          this.emitN(em, n, inst.p, inst.s, ctx);
        }
      }
      if (emitting || inst.t < inst.dur)
        live[w++] = inst;
    }
    live.length = w;
  }
  emitN(em, n, p, s, ctx) {
    if (em.layer === "arc")
      return this.arcs.spawn(p, ctx?.fwd || ctx?.ch?.forward?.(_fwd5), em, s, ctx?.arcQuat || null);
    const L = this.layers[em.layer];
    if (!L)
      return;
    const fwd = ctx?.fwd || (ctx?.ch ? ctx.ch.forward?.(_fwd5) : null);
    const body = em.shape === "body" && ctx?.ch ? this.bodyPoints(ctx.ch) : null;
    for (let i = 0;i < n; i++) {
      const r = (em.radius ?? 0) * s;
      let ox = 0, oy = 0, oz = 0;
      switch (em.shape) {
        case "sphere": {
          _a2.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(r * Math.cbrt(Math.random()));
          ox = _a2.x;
          oy = _a2.y;
          oz = _a2.z;
          break;
        }
        case "disc": {
          const a = Math.random() * 6.283, rr = r * Math.sqrt(Math.random());
          ox = Math.cos(a) * rr;
          oz = Math.sin(a) * rr;
          oy = (em.height ?? 0) * s * Math.random();
          break;
        }
        case "ring": {
          const a = Math.random() * 6.283;
          ox = Math.cos(a) * r;
          oz = Math.sin(a) * r;
          break;
        }
        case "body":
          if (body?.length) {
            const b = body[Math.random() * body.length | 0];
            ctx.ch.bonePos(b, _b2);
            ox = _b2.x - p.x + rand(-r, r);
            oy = _b2.y - p.y + rand(-r, r);
            oz = _b2.z - p.z + rand(-r, r);
          }
          break;
      }
      const sp = pick(em.speed ?? 0) * s;
      switch (em.dir) {
        case "up":
          _a2.set(rand(-0.15, 0.15), 1, rand(-0.15, 0.15)).normalize();
          break;
        case "cone": {
          const c = THREE12.MathUtils.degToRad(em.cone ?? 45), a = Math.random() * 6.283, z = rand(Math.cos(c), 1), q = Math.sqrt(1 - z * z);
          _a2.set(Math.cos(a) * q, z, Math.sin(a) * q);
          break;
        }
        case "radial":
          _a2.set(ox, em.lift ?? 0, oz);
          if (_a2.lengthSq() < 0.000001)
            _a2.set(rand(-1, 1), 0, rand(-1, 1));
          _a2.normalize();
          break;
        case "out":
          _a2.set(ox, oy, oz);
          if (_a2.lengthSq() < 0.000001)
            _a2.set(rand(-1, 1), rand(-1, 1), rand(-1, 1));
          _a2.normalize();
          break;
        case "fwd":
          if (fwd)
            _a2.copy(fwd).addScaledVector(_b2.set(rand(-1, 1), rand(-0.5, 1), rand(-1, 1)), em.spread ?? 0.3).normalize();
          else
            _a2.set(0, 1, 0);
          break;
        case "down":
          _a2.set(rand(-0.2, 0.2), -1, rand(-0.2, 0.2)).normalize();
          break;
        case "none":
          _a2.set(0, 0, 0);
          break;
        default:
          _a2.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();
      }
      const sz = em.size ?? [0.5, 0.5];
      const s0 = (Array.isArray(sz[0]) ? pick(sz[0]) : sz[0]) * s;
      const s1 = (Array.isArray(sz[1]) ? pick(sz[1]) : sz[1]) * s;
      L.spawn(p.x + ox, p.y + oy + (em.offsetY ?? 0) * s, p.z + oz, _a2.x * sp, _a2.y * sp + (em.upBias ?? 0), _a2.z * sp, {
        size: [s0, s1],
        life: pick(em.life ?? 1),
        color: em.color ?? [1, 1, 1],
        alpha: pick(em.alpha ?? 1),
        gravity: em.gravity ?? 0,
        drag: em.drag ?? 0,
        stretch: em.stretch ?? 0,
        frames: em.frames ?? 0,
        frame: em.frameRand ? Math.floor(Math.random() * em.frameRand) : em.frame ?? 0,
        rot: em.rot,
        rotSpeed: em.rotSpeed ? pick(em.rotSpeed) : 0,
        alphaCurve: em._alphaCurve,
        sizeCurve: em._sizeCurve,
        colorCurve: em._colorCurve
      });
    }
  }
  bodyPoints(ch) {
    if (ch._fxBones)
      return ch._fxBones;
    const names = [];
    ch.model.traverse((o) => {
      if (o.isBone && !/finger|thumb|index|middle|ring_|pinky|twist|FX_|weapon|_end$|IK|root/i.test(o.name)) {
        names.push(o.name);
      }
    });
    return ch._fxBones = names;
  }
  toGround(p, ch) {
    const gnd = this.world.collision?.groundAt(p.x, p.z, p.y + 1.5, 6, _rayHit2);
    p.y = gnd ? gnd.point.y : ch?.position.y ?? p.y;
    return p;
  }
  bulletTick(h, dt) {
    for (const fn of this.bulletVisuals) {
      if (fn(this, h, dt) === true)
        return;
    }
    const Ly = this.layers;
    h.vfxAcc = (h.vfxAcc ?? 0) + dt;
    if (h.def.shape?.capsule) {
      const H = h.def.shape.capsule.halfHeight, vx = h.dir.x * h.speed, vz = h.dir.z * h.speed;
      while (h.vfxAcc > 1 / 110) {
        h.vfxAcc -= 1 / 110;
        const y = Math.random() * Math.min(H * 2, 9), a = Math.random() * 6.283, r = 0.35 + y * 0.16;
        const sw = 1.2 + y * 0.25;
        Ly.smoke?.spawn(h.pos.x + Math.cos(a) * r, h.pos.y + y, h.pos.z + Math.sin(a) * r, vx - Math.sin(a) * sw, 1.2, vz + Math.cos(a) * sw, { size: [1 + y * 0.18, 1.9 + y * 0.32], life: 0.5, color: [0.68, 0.58, 0.46], alpha: 0.75, frames: 64, rotSpeed: 3 });
        if (Math.random() < 0.18) {
          Ly.debris?.spawn(h.pos.x + Math.cos(a) * r * 1.3, h.pos.y + y * 0.7, h.pos.z + Math.sin(a) * r * 1.3, vx - Math.sin(a) * 4, 2.5, vz + Math.cos(a) * 4, { size: [0.22, 0.18], life: 0.55, color: [0.5, 0.45, 0.4], frame: Math.floor(Math.random() * 16), rotSpeed: 9 });
        }
      }
    } else if (h.def.shape?.box) {
      const bx = h.def.shape.box, f = h.dir, rx = f.z, rz = -f.x;
      while (h.vfxAcc > 1 / 40) {
        h.vfxAcc -= 1 / 40;
        const u = rand(-1, 1) * bx[0], w = rand(-1, 1) * bx[1], y = rand(-1, 1) * bx[2];
        Ly.wisp?.spawn(h.pos.x + f.x * u + rx * w, h.pos.y + y, h.pos.z + f.z * u + rz * w, f.x * 6, 0.3, f.z * 6, { size: [0.9, 1.8], life: 0.45, color: [0.5, 0.04, 0.04], alpha: 0.45, drag: 2, rotSpeed: rand(-2, 2) });
        if (Math.random() < 0.25) {
          Ly.liquid?.spawn(h.pos.x + rx * w, h.pos.y + y, h.pos.z + rz * w, f.x * 4, 1, f.z * 4, { size: [0.4, 0.9], life: 0.5, color: [0.45, 0.03, 0.03], gravity: 9, frames: 64 });
        }
      }
    }
  }
  update(dt) {
    for (const inst of this.live)
      if (inst.timed)
        inst.alive = false;
    for (const actor of this.world.actors) {
      if (!actor.ch?.cur)
        continue;
      this.pollActor(actor, dt);
    }
    for (const fn of this.customUpdaters)
      fn(this, dt);
    this.updateLive(dt);
    for (const l of this.layerList)
      l.update(dt);
    this.ghosts.update(dt);
    this.arcs.update(dt);
    this.post.update(dt);
    this.shakeT += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
  }
  pollActor(actor, dt) {
    const who = actor.id;
    const ch = actor.ch;
    const vfxCrossed = ch.crossed("vfx", _evBuf);
    for (let i = 0;i < vfxCrossed.length; i++) {
      const e = vfxCrossed[i];
      this.fireNotifySystem(shortName(e.name), e.socket, ch, actor, e);
    }
    const shakeCrossed = ch.crossed("cameraShake", _evBuf);
    for (let i = 0;i < shakeCrossed.length; i++) {
      const e = shakeCrossed[i];
      this.shake(e.shake || e.name, actor.team === "player" ? null : ch.position);
    }
    this.pollNotifies(who, ch, actor);
    const bones = actor.trailFallbackBones || ch.anims?.bones?.weapon || null;
    const active = ACTIVE_VFX_STATES.has(actor.state) ? ch.activeEvents("vfx", _activeBuf) : null;
    const prefix = who + ":";
    for (const [key, rb] of this.ribbons)
      if (key.startsWith(prefix))
        rb.seen = false;
    if (active && active.length) {
      const allEv = ch.cur.meta.events;
      for (let i = 0;i < active.length; i++) {
        const e = active[i];
        this.runInterval(who, ch, e, shortName(e.name), e.socket, bones, dt, allEv.indexOf(e));
      }
    }
    const activeNf = this._activeNotify?.[who];
    if (activeNf && activeNf.length) {
      for (let i = 0;i < activeNf.length; i++) {
        const x = activeNf[i];
        this.runInterval(who, ch, x.e, x.name, x.socket, bones, dt, "n" + x.idx);
      }
    }
    for (const [key, rb] of this.ribbons) {
      if (!key.startsWith(prefix))
        continue;
      const ends = rb.ends || bones;
      const a = rb.seen && ends ? ch.bonePos(ends[0], _a2) : null;
      const b = rb.seen && ends ? ch.bonePos(ends[1], _b2) : null;
      rb.update(dt, !!(a && b), a, b);
    }
  }
  arcQuatOf(ch, socket, pr, out = null) {
    const b = socket && ch?.bone?.(socket);
    if (!b || socket === "root")
      return null;
    ch.root?.updateMatrixWorld?.(true);
    const q = b.getWorldQuaternion(out || new THREE12.Quaternion);
    q.multiply(_arcAlignYPi);
    const ro = pr?.RotationOffset;
    if (ro && (ro.Pitch || ro.Yaw || ro.Roll)) {
      const deg = Math.PI / 180;
      _arcEuler.set(-(ro.Pitch || 0) * deg, -(ro.Yaw || 0) * deg, (ro.Roll || 0) * deg, "YXZ");
      q.multiply(_arcRotOff.setFromEuler(_arcEuler));
    }
    return q;
  }
  fireNotifySystem(name, socket, ch, actor, e) {
    const sys = this.d.systems[name];
    if (!sys || sys.kind !== "burst" && sys.kind !== "fx")
      return;
    if (sys.kind === "fx" && sys.timed)
      return;
    const p = socket && ch.bonePos(socket, _c) || _c.copy(ch.position);
    const pr = ch.anims.clips[ch.clipName]?.notifies?.[e?.notify]?.props || e?.props || {};
    const f = ch.forward?.(_fwd5);
    const arc = Array.isArray(sys.emitters) && sys.emitters.some((em) => em.layer === "arc");
    const arcQuat = arc ? this.arcQuatOf(ch, socket, pr, _q2) : null;
    if (pr.LocationOffset && f) {
      const o = pr.LocationOffset;
      p.x += (f.x * o.X - f.z * o.Y) / 100;
      p.z += (f.z * o.X + f.x * o.Y) / 100;
      p.y += o.Z / 100;
    }
    if (sys.ground)
      this.toGround(p, ch);
    this.burst(name, p, pr.Scale?.X ?? 1, { ch, socket, fwd: f, arcQuat });
  }
  runInterval(who, ch, e, name, socket, bones, dt, idx) {
    const sys = this.d.systems[name];
    if (!sys)
      return;
    if (sys.kind === "ribbon") {
      const list = sys.ribbons;
      if (list) {
        for (let i = 0;i < list.length; i++) {
          const sub = list[i];
          const rb = this.ribbonFor(who, `${name}.${sub.emitter}`, sub);
          rb.seen = true;
          rb.ends = this.trailEnds(ch, e) || bones;
        }
      } else {
        const rb = this.ribbonFor(who, name, sys);
        rb.seen = true;
        rb.ends = this.trailEnds(ch, e) || bones;
      }
    } else if (sys.kind === "spray" && bones) {
      this.spray(ch, bones, sys, dt);
    } else if (sys.kind === "fx" && sys.timed) {
      const key = `${who}:${ch.cur.stamp}:${idx}`;
      let inst = null;
      for (let i = 0;i < this.live.length; i++) {
        if (this.live[i].key === key) {
          inst = this.live[i];
          break;
        }
      }
      if (!inst) {
        const p = socket && ch.bonePos(socket, _c) || _c.copy(ch.position);
        if (sys.ground)
          this.toGround(p, ch);
        inst = this.burst(name, p, 1, { ch, socket, fwd: ch.forward?.(_fwd5) });
        if (inst)
          inst.key = key;
      }
      if (inst)
        inst.alive = true;
    }
  }
  pollNotifies(who, ch, actor) {
    const c = ch.cur;
    if (!this._activeNotify)
      this._activeNotify = {};
    let activeList = this._activeNotify[who];
    if (!activeList)
      activeList = this._activeNotify[who] = [];
    else
      activeList.length = 0;
    const notifies = c?.meta?.notifies;
    if (!notifies?.length)
      return;
    let st = this.notifyFired.get(ch);
    if (!st || st.stamp !== c.stamp) {
      st = { stamp: c.stamp, set: new Set };
      this.notifyFired.set(ch, st);
    }
    const wrapped = c.prev > c.time;
    if (wrapped)
      st.set.clear();
    for (let i = 0;i < notifies.length; i++) {
      const nf = notifies[i];
      if (!NOTIFY_FX.has(nf.class))
        continue;
      const at = nf.start ?? 0, end = nf.end ?? at;
      const crossed = !st.set.has(i) && c.time >= at && (c.prev <= at || wrapped);
      const pr = nf.props || {};
      if (nf.class === "BANS_GSTimedPlayNiagaraFX_WithCondition") {
        if (c.time >= at && c.time < end && this.condition(pr.Condition, actor, ch)) {
          activeList.push({ e: { notify: i }, name: shortName(pr.Template?.AssetPathName), socket: pr.SocketName, idx: i });
        }
        continue;
      }
      if (!crossed)
        continue;
      st.set.add(i);
      switch (nf.class) {
        case "BAN_GSPlayNiagaraFX_WithCondition":
          if (this.condition(pr.Condition, actor, ch)) {
            this.fireNotifySystem(shortName(pr.Template?.AssetPathName), pr.SocketName, ch, actor, nf);
          }
          break;
        case "BAN_GSGhost":
          this.ghosts.spawn(ch, assetName(pr.GhostSettings?.ObjectName));
          break;
        case "BAN_GSSpawnStaticMeshActor":
          this.post.trigger(assetName(pr.StaticMeshActorSetting?.ObjectName), ch);
          break;
        case "BAN_GSPlayAtkFXOnGround":
          this.groundHit(ch, pr);
          break;
      }
    }
  }
  condition(cond, actor, ch) {
    if (!cond?.Conditions?.length)
      return true;
    const or = (cond.ConditionalRelation || "").endsWith("Or");
    const res = cond.Conditions.map((x) => {
      const t = (x.DetectedElementType || "").split("::").pop();
      if (t === "HasBuff")
        return this.hasBuff(actor, ch, x.BuffID);
      return false;
    });
    const ok = or ? res.some(Boolean) : res.every(Boolean);
    return cond.IsReverseCondition ? !ok : ok;
  }
  hasBuff(actor, ch, id) {
    if (actor.hasBuff?.(String(id)))
      return true;
    const t = ch.clipTime;
    return (ch.cur?.meta?.notifies || []).some((n) => n.class === "BANS_GSAddBuffByID" && n.props?.BuffID === id && t >= n.start && t < (n.end ?? n.start));
  }
  groundHit(ch, pr) {
    const p = ch.bonePos(pr.SocketName, _c);
    if (!p)
      return;
    const gnd = this.world.collision?.groundAt(p.x, p.z, p.y + 0.5, (pr.LineTraceHeight ?? 250) / 100 + 0.5, _rayHit2);
    if (!gnd)
      return;
    p.y = gnd.point.y;
    const rMax = (pr.HitFXRadiusMax ?? 125) / 100, rMin = (pr.HitFXRadiusMin ?? 0) / 100;
    const sys = this.d.systems.groundHit;
    if (!Array.isArray(sys?.emitters))
      return;
    for (const em of sys.emitters)
      this.prep(em);
    const ring = sys.emitters.find((e) => e.emitter === "ring");
    if (ring) {
      this.layers[ring.layer]?.spawn(p.x, p.y + 0.04, p.z, 0, 0, 0, {
        size: [Math.max(0.3, rMin * 2), rMax * 2],
        life: Math.max(0.35, pr.HitFXRadiusExpandTime ?? 0.2) * (ring.lifeMul ?? 1.6),
        color: ring.color,
        alpha: ring.alpha ?? 0.7,
        alphaCurve: ring._alphaCurve
      });
    }
    const k = Math.max(0.6, rMax / 1.25) * (pr.SkillEffectID === 99 ? 0.8 : 1);
    for (const em of sys.emitters)
      if (em !== ring)
        this.emitN(em, Math.round(em.count * k), p, k, { ch });
  }
  trailEnds(ch, e) {
    if (e._ends === undefined) {
      const s = ch.anims.clips[ch.clipName]?.notifies?.[e.notify]?.props?.OverrideSKMSockets;
      e._ends = s?.length >= 2 ? [s[0], s[s.length - 1]] : null;
    }
    return e._ends;
  }
  ribbonFor(who, name, sys) {
    const key = `${who}:${name}`;
    let rb = this.ribbons.get(key);
    if (!rb) {
      rb = new Ribbon(this.scene, this.tex[sys.texture], {
        mode: sys.mode,
        blend: sys.blend,
        tint: sys.tint,
        life: sys.life,
        gain: sys.gain,
        tileU: sys.tileU,
        mask: sys.mask,
        curve: sys.alphaCurve,
        distort: sys.distort,
        maskTex: this.tex[sys.maskTexture] ?? null,
        screen: this.screen
      });
      if (sys.mode === "distort")
        this.screen.users.push(rb.mesh.material.uniforms.uScreen);
      this.ribbons.set(key, rb);
    }
    return rb;
  }
  spray(ch, bones, sys, dt) {
    const a = ch.bonePos(bones[0], _a2), b = ch.bonePos(bones[1], _b2);
    if (!a || !b)
      return;
    const n = Math.random() < (sys.rate ?? 30) * dt ? 1 : 0;
    for (let i = 0;i < n; i++) {
      _c.copy(a).lerp(b, Math.random());
      this.layers.liquid?.spawn(_c.x, _c.y, _c.z, rand(-1, 1), rand(-0.5, 1), rand(-1, 1), { size: [0.5, 1.2], life: 0.55, color: sys.tint, gravity: 8, frames: 64 });
    }
  }
  shake(cls, from) {
    const lv = this.d.cameraShake?.levels || { default: 0.25 };
    const key = Object.keys(lv).find((k) => k !== "default" && (cls || "").includes(k)) || "default";
    let amt = lv[key] ?? 0.25;
    const listenerPos = this.world.player?.ch?.position;
    if (from && listenerPos)
      amt *= Math.max(0.25, 1 - from.distanceTo(listenerPos) / 30);
    this.trauma = Math.min(1, this.trauma + amt);
  }
  applyShake(camera) {
    const t = this.trauma * this.trauma;
    if (t <= 0.0001)
      return;
    const k = this.shakeT * 38;
    const ox = (Math.sin(k * 1.13) + Math.sin(k * 2.71) * 0.5) * 0.12 * t;
    const oy = (Math.sin(k * 1.37 + 1.3) + Math.sin(k * 3.1) * 0.5) * 0.1 * t;
    camera.getWorldQuaternion(_q2);
    camera.position.add(_c.set(ox, oy, 0).applyQuaternion(_q2));
  }
  clear() {
    for (let i = 0;i < this.layerList.length; i++) {
      const l = this.layerList[i];
      l.n = 0;
      l.geo.instanceCount = 0;
      l.mesh.visible = false;
    }
    for (const rb of this.ribbons.values()) {
      rb.count = 0;
      rb.geo.setDrawRange(0, 0);
      rb.mesh.visible = false;
    }
    this.live.length = 0;
    this.ghosts.clear();
    this.post.clear();
    this.arcs.clear();
    this.trauma = 0;
  }
  getWarmUpObjects() {
    const objs = [];
    if (this.arcs?.geo && this.arcs?.mat) {
      objs.push(new THREE12.Mesh(this.arcs.geo, this.arcs.mat));
    }
    if (this.ghosts?.mat) {
      const box = new THREE12.BoxGeometry(0.1, 0.1, 0.1);
      const rigid = new THREE12.Mesh(box, this.ghosts.mat);
      rigid.userData.disposeGeometryAfterWarmUp = true;
      objs.push(rigid);
      const skinGeo = box.clone();
      const count = skinGeo.getAttribute("position").count;
      skinGeo.setAttribute("skinIndex", new THREE12.Uint16BufferAttribute(new Uint16Array(count * 4), 4));
      const weights = new Float32Array(count * 4);
      for (let i = 0;i < count; i++)
        weights[i * 4] = 1;
      skinGeo.setAttribute("skinWeight", new THREE12.Float32BufferAttribute(weights, 4));
      const bone = new THREE12.Bone;
      const skel = new THREE12.Skeleton([bone]);
      const skinned = new THREE12.SkinnedMesh(skinGeo, this.ghosts.mat);
      skinned.userData.disposeGeometryAfterWarmUp = true;
      skinned.add(bone);
      skinned.bind(skel);
      objs.push(skinned);
    }
    return objs;
  }
  dispose() {
    this.clear();
    this.screen.dispose();
  }
}
// packages/action-3d/AudioSystem.js
import * as THREE13 from "three";
var DECODE_RATE = 32000;
var MAX_VOICES = 40;
var MAKEUP = 2.5;
var LATE = 0.15;
var _p2 = new THREE13.Vector3;
var _f2 = new THREE13.Vector3;
var _u2 = new THREE13.Vector3;
function deepFind(o, key) {
  if (!o || typeof o !== "object")
    return;
  if (key in o)
    return o[key];
  for (const v of Object.values(o)) {
    const r = deepFind(v, key);
    if (r !== undefined)
      return r;
  }
  return;
}
function curveGain(pts, d) {
  if (!pts?.length)
    return 1;
  if (d <= pts[0][0])
    return pts[0][1];
  for (let i = 1;i < pts.length; i++) {
    const [x1, y1] = pts[i];
    if (d <= x1) {
      const [x0, y0] = pts[i - 1];
      return y0 + (y1 - y0) * (d - x0) / Math.max(x1 - x0, 0.000001);
    }
  }
  return pts[pts.length - 1][1];
}

class AudioSystem {
  constructor(world, manifest, { dir = "assets/audio/", defaultFootstepKey = null, muteLabels = null } = {}) {
    this.world = world;
    this.dir = dir;
    this.m = manifest || null;
    this.defaultFootstepKey = defaultFootstepKey;
    this.muteLabels = muteLabels || { muted: "Muted", unmuted: "Audio On" };
    this.events = this.m?.events || {};
    this.volume = 0.8;
    this.muted = false;
    this.ctx = null;
    this.loaded = false;
    this.loadError = null;
    this.buffers = new Map;
    this.voices = [];
    this.lastVariant = new Map;
    this.cueCache = new WeakMap;
    this.tracked = new Set;
    this.recent = [];
    this.played = 0;
    this.unmapped = new Map;
    this.bgm = { state: "off", el: {}, buf: {}, gains: {}, cur: null, timers: [] };
    world.events.on("boss:aware", () => {
      if (this.bgm.state === "off")
        this.bgmPlay();
    });
    world.events.on("fight:end", () => {
      if (this.bgm.state === "lv1" || this.bgm.state === "lv2")
        this.bgmStop();
    });
    this.ready = this.m ? this.load().catch((e) => {
      this.loadError = String(e?.message || e);
      console.warn("[3a audio]", e);
    }) : null;
  }
  async load() {
    const bgm = this.m.bgm?.pieces || {};
    const fetchBytes = (p) => this.world.assets.fetchBytes(this.dir + p);
    const [pack, ...music] = await Promise.all([
      fetchBytes(this.m.pack),
      ...Object.values(bgm).map((p) => fetchBytes(p.file))
    ]);
    this.pack = pack;
    this.decoder = new OfflineAudioContext(1, 1, DECODE_RATE);
    const decodeBgm = new OfflineAudioContext(2, 1, 48000);
    const keys = Object.keys(bgm);
    for (let i = 0;i < keys.length; i++) {
      const p = bgm[keys[i]];
      if (p.loop)
        this.bgm.el[keys[i]] = URL.createObjectURL(new Blob([music[i]], { type: "audio/ogg" }));
      else
        this.bgm.buf[keys[i]] = await decodeBgm.decodeAudioData(music[i].slice().buffer);
    }
    this.loaded = true;
    this.warm();
  }
  async warm() {
    for (const e of Object.values(this.events)) {
      for (const v of e.v)
        await this.buffer(v);
    }
  }
  buffer(v) {
    const have = this.buffers.get(v[0]);
    if (have)
      return have;
    const bytes = this.pack.slice(v[0], v[0] + v[1]);
    const p = this.decoder.decodeAudioData(bytes.buffer).then((b) => {
      this.buffers.set(v[0], b);
      return b;
    });
    this.buffers.set(v[0], p);
    return p;
  }
  unlock() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C)
        return;
      const ctx = this.ctx = new C({ latencyHint: "interactive" });
      this.master = ctx.createGain();
      this.master.connect(ctx.destination);
      this.limiter = ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -6;
      this.limiter.knee.value = 0;
      this.limiter.ratio.value = 20;
      this.limiter.attack.value = 0.003;
      this.limiter.release.value = 0.12;
      this.limiter.connect(this.master);
      this.mix = ctx.createGain();
      this.mix.gain.value = MAKEUP;
      this.mix.connect(this.limiter);
      this.sfxBus = ctx.createGain();
      this.sfxBus.connect(this.mix);
      this.bgmBus = ctx.createGain();
      this.bgmBus.connect(this.mix);
      this.bgmBus.gain.value = this.m?.bgm?.gain ?? 1;
      this.analysers = {};
      for (const [k, node] of [["master", this.master], ["sfx", this.sfxBus], ["bgm", this.bgmBus]]) {
        const a = ctx.createAnalyser();
        a.fftSize = 2048;
        node.connect(a);
        this.analysers[k] = a;
      }
      this.applyVolume();
    }
    this.ctx.resume();
  }
  applyVolume() {
    if (this.master)
      this.master.gain.value = this.muted ? 0 : this.volume;
  }
  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    this.applyVolume();
  }
  toggleMute() {
    this.muted = !this.muted;
    this.applyVolume();
    this.world.events.emit("toast", {
      text: this.muted ? this.muteLabels.muted : this.muteLabels.unmuted,
      duration: 0.8
    });
  }
  get running() {
    return this.ctx?.state === "running" && this.loaded;
  }
  post(name, at = null, who = "") {
    if (!name)
      return;
    const bgm = this.m?.bgm?.events;
    if (bgm && name === bgm.play)
      return void this.bgmPlay();
    if (bgm && name === bgm.lv2)
      return void this.bgmState("lv2");
    if (bgm && name === bgm.stop)
      return void this.bgmStop();
    const e = this.events[name];
    if (!e) {
      this.unmapped.set(name, (this.unmapped.get(name) || 0) + 1);
      return;
    }
    if (!this.running)
      return;
    const n = e.v.length;
    let k = Math.floor(Math.random() * n);
    if (n > 1 && k === this.lastVariant.get(name))
      k = (k + 1 + Math.floor(Math.random() * (n - 1))) % n;
    this.lastVariant.set(name, k);
    const c = at?.ch?.cur;
    const entry = {
      t: +this.world.simTime.toFixed(3),
      name,
      who,
      v: k,
      ...c && { clip: c.name, clipTime: +c.time.toFixed(3) }
    };
    this.recent.push(entry);
    if (this.recent.length > 300)
      this.recent.shift();
    this.played++;
    if (e.cat !== "footstep" && e.cat !== "mapped")
      this.world.log({ ev: "sfx", name, who });
    const b = this.buffers.get(e.v[k][0]);
    if (b instanceof AudioBuffer)
      this.start(name, e, b, at);
    else {
      const t0 = this.ctx.currentTime;
      this.buffer(e.v[k]).then((buf) => {
        if (this.ctx.currentTime - t0 < LATE)
          this.start(name, e, buf, at);
      });
    }
  }
  stop(name, fade = 0.2) {
    for (const v of this.voices)
      if (v.name === name)
        this.fadeOut(v, fade);
  }
  fadeOut(v, fade) {
    if (v.stopped)
      return;
    const now = this.ctx.currentTime;
    v.g.gain.setValueAtTime(v.g.gain.value, now);
    v.g.gain.linearRampToValueAtTime(0, now + fade);
    v.stopped = true;
    try {
      v.src.stop(now + fade);
    } catch {}
  }
  start(name, e, buf, at) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = !!e.loop;
    const g = ctx.createGain();
    src.connect(g);
    let pan = null, fixed = null;
    if (at && e.att) {
      pan = ctx.createPanner();
      pan.panningModel = "equalpower";
      pan.distanceModel = "linear";
      pan.rolloffFactor = 0;
      g.connect(pan);
      pan.connect(this.sfxBus);
      if (at.isVector3)
        fixed = at.clone();
    } else {
      g.connect(this.sfxBus);
    }
    const voice = { name, e, src, g, pan, at, fixed };
    this.place(voice);
    src.onended = () => {
      const i = this.voices.indexOf(voice);
      if (i >= 0)
        this.voices.splice(i, 1);
      g.disconnect();
      pan?.disconnect();
    };
    src.start();
    this.voices.push(voice);
    if (this.voices.length > MAX_VOICES) {
      const i = Math.max(0, this.voices.findIndex((x) => !x.e.loop));
      const old = this.voices.splice(i, 1)[0];
      try {
        old.src.stop();
      } catch {}
    }
  }
  emitter(v, out) {
    if (v.fixed)
      return out.copy(v.fixed);
    const a = v.at;
    const ch = a.ch || a;
    if (typeof a.bone === "string" && ch.bonePos?.(a.bone, out))
      return out;
    out.copy(ch.position);
    out.y += (ch.anims?.height || 1.8) * 0.5;
    return out;
  }
  place(v) {
    if (!v.pan) {
      v.g.gain.value = v.e.gain;
      return;
    }
    const p = this.emitter(v, _p2);
    v.pan.positionX.value = p.x;
    v.pan.positionY.value = p.y;
    v.pan.positionZ.value = p.z;
    const d = p.distanceTo(this.world.stage.camera.position);
    v.g.gain.value = v.e.gain * curveGain(v.e.att, d);
  }
  hit(attacker, victim, h, res) {
    if (!this.m)
      return;
    const isPlayerSide = attacker.team === "player";
    const id = this.hitAudioId(attacker.ch, h?.event) ?? (isPlayerSide ? 1001 : 1301);
    this.hitById(id, isPlayerSide, victim, h?.point, res);
  }
  bulletHit(bulletId, victim, point) {
    const id = this.m?.bullets?.[String(bulletId)];
    if (id)
      this.hitById(id, false, victim, point, null);
  }
  hitById(id, isPlayerSide, victim, point, res) {
    const map = isPlayerSide ? this.m.playerHitMapping : 0;
    const pre = this.m.hits[`${map}:${id}`] ?? this.m.hits[`0:${id}`];
    if (!pre) {
      this.unmapped.set(`HitChrAudioID ${id}`, (this.unmapped.get(`HitChrAudioID ${id}`) || 0) + 1);
      return;
    }
    let perform = "normal";
    let material = victim?.getHitAudioMaterial?.() || "meat";
    if (victim?.team !== "player") {
      if (res?.bounced)
        perform = "parry";
      else if (victim?.hasState?.("immobilized"))
        perform = "immobilizedhit";
      else if (victim?.superArmorWindow?.())
        perform = "skillsuperarmor";
      else if (res?.crit)
        perform = "critical";
    }
    const name = [`${pre}_${perform}_${material}`, `${pre}_${perform}_all`, `${pre}_normal_meat`].find((n) => this.events[n]);
    this.post(name || `${pre}_${perform}_${material}`, point ? point.clone() : victim?.ch || null, "hit");
  }
  hitAudioId(ch, ev) {
    const n = ev && ch?.cur?.meta?.notifies?.[ev.notify];
    if (!n)
      return null;
    const id = deepFind(n.props, "HitChrAudioID");
    return id > 0 ? id : null;
  }
  effect(id) {
    const st = this.m?.bgm?.effects?.[String(id)];
    if (st)
      this.bgmState(st.includes("lv2") ? "lv2" : "lv1");
  }
  track(ch) {
    this.tracked.add(ch);
  }
  untrack(ch) {
    this.tracked.delete(ch);
  }
  cues(meta) {
    let c = this.cueCache.get(meta);
    if (c)
      return c;
    c = [];
    (meta.notifies || []).forEach((n, i) => {
      const cls = n.class || n.name, p = n.props || {};
      const at = n.start ?? 0;
      if (cls === "AnimNotify_GSFootStep") {
        c.push({ i, at, foot: true, bone: String(p.FootStepType || "").endsWith("RightFoot") ? "foot_r" : "foot_l" });
        return;
      }
      if (cls === "BAN_GSPlayMappedSoundFX") {
        const pos = String(p.EquipPosition || "").split("::").pop();
        c.push({ i, at, name: this.m.mapped[`${pos}:${p.ActionTypeID}`] || `mapped ${pos}:${p.ActionTypeID}`, bone: p.SocketName });
        return;
      }
      const ak = p.AkEvent?.AssetPathName || p.AkEvent?.ObjectPath;
      if (ak)
        c.push({ i, at, name: ak.split("/").pop().split(".")[0], bone: p.AttachPointName || p.SocketName });
    });
    this.cueCache.set(meta, c);
    return c;
  }
  poll(who, ch) {
    const c = ch?.cur;
    if (!c?.meta?.notifies?.length)
      return;
    const footMap = this.m.footsteps || {};
    const fallbackFoot = this.defaultFootstepKey ? footMap[this.defaultFootstepKey] : Object.values(footMap)[0];
    for (const q of this.cues(c.meta)) {
      const key = "au" + q.i;
      if (c.fired.has(key) || c.time < q.at || !(c.prev <= q.at || c.prev > c.time))
        continue;
      c.fired.add(key);
      const name = q.foot ? footMap[ch.anims?.id] ?? fallbackFoot : q.name;
      this.post(name, { ch, bone: q.bone, stamp: c.stamp }, who);
    }
  }
  update() {
    if (this.world.input?.wasPressed("KeyM"))
      this.toggleMute();
    if (!this.m)
      return;
    for (const actor of this.world.actors) {
      if (actor.ch)
        this.poll(actor.id, actor.ch);
    }
    for (const ch of this.tracked)
      this.poll(ch.name || "unit", ch);
    if (!this.running)
      return;
    const cam = this.world.stage.camera;
    const L = this.ctx.listener;
    cam.getWorldDirection(_f2);
    _u2.set(0, 1, 0).applyQuaternion(cam.quaternion);
    if (L.positionX) {
      L.positionX.value = cam.position.x;
      L.positionY.value = cam.position.y;
      L.positionZ.value = cam.position.z;
      L.forwardX.value = _f2.x;
      L.forwardY.value = _f2.y;
      L.forwardZ.value = _f2.z;
      L.upX.value = _u2.x;
      L.upY.value = _u2.y;
      L.upZ.value = _u2.z;
    } else {
      L.setPosition(cam.position.x, cam.position.y, cam.position.z);
      L.setOrientation(_f2.x, _f2.y, _f2.z, _u2.x, _u2.y, _u2.z);
    }
    for (const v of this.voices) {
      if (v.stopped)
        continue;
      if (v.e.loop && v.at?.stamp != null && v.at.ch.cur?.stamp !== v.at.stamp) {
        this.fadeOut(v, 0.15);
        continue;
      }
      if (v.pan)
        this.place(v);
    }
  }
  bgmLog(what) {
    this.world.log({ ev: "bgm", what });
  }
  bgmSource(piece) {
    const ctx = this.ctx, b = this.bgm;
    const gain = ctx.createGain();
    gain.connect(this.bgmBus);
    if (b.el[piece]) {
      if (!b.nodes)
        b.nodes = {};
      let node = b.nodes[piece];
      if (!node) {
        const el = new Audio(b.el[piece]);
        el.loop = true;
        el.preload = "auto";
        node = b.nodes[piece] = { el, src: ctx.createMediaElementSource(el) };
      }
      node.src.disconnect();
      node.src.connect(gain);
      node.el.currentTime = 0;
      node.el.play().catch((e) => console.warn("[3a audio] bgm", e));
      return { piece, gain, stop: () => {
        node.el.pause();
        gain.disconnect();
      } };
    }
    const src = ctx.createBufferSource();
    src.buffer = b.buf[piece];
    src.connect(gain);
    src.start();
    return { piece, gain, src, stop: () => {
      try {
        src.stop();
      } catch {}
      gain.disconnect();
    } };
  }
  bgmSwitch(piece, fade) {
    const ctx = this.ctx, b = this.bgm, now = ctx.currentTime;
    const old = b.cur;
    if (old) {
      old.gain.gain.setValueAtTime(old.gain.gain.value, now);
      old.gain.gain.linearRampToValueAtTime(0, now + fade);
      b.timers.push(setTimeout(old.stop, fade * 1000 + 50));
    }
    const cur = b.cur = this.bgmSource(piece);
    cur.gain.gain.setValueAtTime(old && fade > 0 ? 0 : 1, now);
    if (old && fade > 0)
      cur.gain.gain.linearRampToValueAtTime(1, now + fade);
    return cur;
  }
  bgmPlay() {
    if (!this.running || !this.m?.bgm)
      return;
    this.bgmReset();
    this.bgm.state = "lv1";
    this.bgmLog("play lv1");
    const intro = this.bgmSwitch("lv1Intro", 0);
    intro.src.onended = () => {
      if (this.bgm.state === "lv1" && this.bgm.cur === intro)
        this.bgmSwitch("lv1Loop", 0);
    };
  }
  bgmState(level) {
    if (!this.running || this.bgm.state === level || this.bgm.state === "off" || this.bgm.state === "stopping")
      return;
    this.bgm.state = level;
    this.bgmLog("state " + level);
    this.bgmSwitch(level === "lv2" ? "lv2Loop" : "lv1Loop", this.m.bgm.crossfade);
  }
  bgmStop() {
    if (!this.running || this.bgm.state === "off" || this.bgm.state === "stopping")
      return;
    const bg = this.m.bgm;
    this.bgm.state = "stopping";
    this.bgmLog("stop");
    const outro = this.bgmSwitch("outro", bg.crossfade);
    const t = this.ctx.currentTime + bg.stopDelay;
    outro.gain.gain.setValueAtTime(1, t);
    outro.gain.gain.linearRampToValueAtTime(0, t + bg.stopFade);
    this.bgm.timers.push(setTimeout(() => {
      if (this.bgm.cur === outro) {
        outro.stop();
        this.bgm.cur = null;
        this.bgm.state = "off";
      }
    }, (bg.stopDelay + bg.stopFade) * 1000 + 100));
  }
  bgmReset() {
    const b = this.bgm;
    for (const t of b.timers)
      clearTimeout(t);
    b.timers = [];
    b.cur?.stop();
    b.cur = null;
    b.state = "off";
  }
  reset() {
    for (const v of this.voices.splice(0)) {
      try {
        v.src.stop();
      } catch {}
    }
    if (this.ctx)
      this.bgmReset();
  }
  rms(bus = "master") {
    const a = this.analysers?.[bus];
    if (!a)
      return 0;
    const buf = new Float32Array(a.fftSize);
    a.getFloatTimeDomainData(buf);
    let s = 0;
    for (const x of buf)
      s += x * x;
    return Math.sqrt(s / buf.length);
  }
  debugState() {
    return {
      ctx: this.ctx?.state ?? "none",
      loaded: this.loaded,
      loadError: this.loadError,
      volume: this.volume,
      muted: this.muted,
      events: Object.keys(this.events).length,
      decoded: [...this.buffers.values()].filter((b) => b instanceof AudioBuffer).length,
      voices: this.voices.length,
      played: this.played,
      bgm: { state: this.bgm.state, piece: this.bgm.cur?.piece ?? null },
      rms: {
        master: +this.rms("master").toFixed(4),
        sfx: +this.rms("sfx").toFixed(4),
        bgm: +this.rms("bgm").toFixed(4)
      },
      recent: this.recent.slice(-40),
      unmapped: Object.fromEntries(this.unmapped),
      manifestUnmapped: this.m?.unmapped ?? []
    };
  }
}
// packages/action-3d/ProjectileSystem.js
import * as THREE14 from "three";
var _q3 = new THREE14.Quaternion;
var _v3 = new THREE14.Vector3;
var _w2 = new THREE14.Vector3;
var _prev = new THREE14.Vector3;
var _best = new THREE14.Vector3;
var _rayHit3 = { point: new THREE14.Vector3, normal: new THREE14.Vector3, distance: 0 };
var _evBuf2 = [];
function nearestSocket(ch, prefix, from, out = _best) {
  let found = false, bd = Infinity;
  for (const [name, node] of ch.bones) {
    if (!name.startsWith(prefix))
      continue;
    node.getWorldPosition(_v3);
    const d = _v3.distanceToSquared(from);
    if (d < bd) {
      bd = d;
      out.copy(_v3);
      found = true;
    }
  }
  return found ? out : null;
}

class ProjectileSystem {
  constructor(world) {
    this.world = world;
    this.list = [];
    this.group = new THREE14.Group;
    world.stage.scene.add(this.group);
    this.mat = new THREE14.MeshBasicMaterial({
      color: 13624298,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE14.DoubleSide
    });
  }
  reset() {
    for (const h of this.list)
      if (h.obj)
        this.group.remove(h.obj);
    this.list = [];
  }
  rowFor(actor, clip, ev) {
    const rows = actor.d?.montages?.[clip]?.bullets || [];
    return rows.find((r) => Math.abs(r.start - ev.start) < 0.02) || null;
  }
  pollActor(actor) {
    if (!actor.alive || actor.state !== "skill" || !actor.d?.bullets)
      return;
    const ch = actor.ch;
    const spawned = ch.crossed("bullet", _evBuf2);
    for (let i = 0;i < spawned.length; i++) {
      const ev = spawned[i];
      const row = this.rowFor(actor, ch.clipName, ev);
      const id = ev.bulletId ?? row?.bullet;
      if (id == null) {
        this.world.log({ ev: "bulletNoId", actor: actor.id, clip: ch.clipName });
        continue;
      }
      this.spawnFromActor(actor, String(id), ev.socket ?? row?.socket, row?.direction ?? "LookAtTargetPos", row?.speed ?? 0);
    }
    const destroyed = ch.crossed("destroyProjectile", _evBuf2);
    for (let i = 0;i < destroyed.length; i++)
      this.destroy(destroyed[i].ids);
  }
  spawnFromActor(owner, id, socket, direction, speed) {
    const def = owner.d?.bullets?.[id];
    if (!def) {
      this.world.log({ ev: "bulletUnknown", actor: owner.id, id });
      return null;
    }
    const node = socket && owner.ch.bone(socket);
    const pos = node ? node.getWorldPosition(new THREE14.Vector3) : owner.lockPoint();
    const target = this.world.getPrimaryTarget(owner);
    let dir;
    if (direction === "UseSlotDir" && node) {
      dir = new THREE14.Vector3(1, 0, 0).applyQuaternion(node.getWorldQuaternion(_q3));
    } else if (direction === "BaseActorRot" || !target) {
      dir = owner.ch.forward();
    } else {
      dir = new THREE14.Vector3().subVectors(target.ch.position, pos);
    }
    dir.y = 0;
    if (dir.lengthSq() < 0.000001)
      dir.copy(owner.ch.forward());
    dir.normalize();
    const h = {
      id,
      def,
      owner,
      team: owner.team,
      socket: node,
      pos,
      dir,
      speed: speed || 0,
      age: 0,
      nextSweep: def.sweepDelay ?? 0,
      hits: 0,
      dead: false,
      follow: !!node && (speed || 0) === 0 && def.moveMode === "StraightMode",
      traceSocketPrefix: def.moveMode === "TraceMode" && def.moveInt?.[0] === 2 ? def.moveStr?.[0] : null,
      obj: this.visual(def)
    };
    h.obj.visible = !this.world.vfx;
    this.group.add(h.obj);
    this.place(h);
    this.list.push(h);
    this.world.log({ ev: "bullet", owner: owner.id, id, socket, speed: h.speed });
    return h;
  }
  visual(def) {
    const s = def.shape || {};
    let geo;
    if (s.box)
      geo = new THREE14.BoxGeometry(s.box[1] * 2, s.box[2] * 2, s.box[0] * 2);
    else if (s.capsule)
      geo = new THREE14.CylinderGeometry(s.capsule.radius * 2.2, s.capsule.radius * 0.6, s.capsule.halfHeight * 2, 16, 1, true);
    else
      geo = new THREE14.SphereGeometry(s.sphere ?? 1, 16, 12);
    const m = new THREE14.Mesh(geo, this.mat);
    m.renderOrder = 10;
    return m;
  }
  place(h) {
    if (!h.obj)
      return;
    h.obj.position.copy(h.pos);
    const s = h.def.shape;
    if (s?.capsule)
      h.obj.position.y += s.capsule.halfHeight * 0.5;
    h.obj.rotation.set(0, Math.atan2(h.dir.x, h.dir.z), 0);
  }
  destroy(ids) {
    const set = new Set(ids.map(String));
    for (const h of this.list)
      if (set.has(h.id))
        h.dead = true;
  }
  switchBullets(from, to) {
    for (const h of this.list) {
      if (h.id !== String(from))
        continue;
      const nextDef = h.owner.d?.bullets?.[String(to)];
      if (nextDef) {
        h.id = String(to);
        h.def = nextDef;
        h.age = 0;
      } else
        h.dead = true;
    }
    this.world.log({ ev: "switchBullet", from, to });
  }
  update(dt) {
    const actors = this.world.actors;
    for (let i = 0;i < actors.length; i++) {
      this.pollActor(actors[i]);
    }
    const list = this.list;
    let w = 0;
    for (let i = 0;i < list.length; i++) {
      const h = list[i];
      const stepDt = dt * (h.owner?.timeScale ?? 1) * this.world.timeScale.channel(h.team);
      h.age += stepDt;
      if (h.age >= h.def.lifeTime) {
        h.dead = true;
      }
      if (!h.dead) {
        _prev.copy(h.pos);
        if (h.follow && h.socket) {
          h.socket.getWorldPosition(h.pos);
        } else if (h.traceSocketPrefix) {
          const target = nearestSocket(h.owner.ch, h.traceSocketPrefix, h.pos);
          if (target)
            this.steer(h, target, stepDt);
        } else if (h.def.moveMode === "TraceMode") {
          const tgt = this.world.getPrimaryTarget(h.owner);
          if (tgt)
            this.steer(h, tgt.ch.position, stepDt);
          h.pos.addScaledVector(h.dir, h.speed * stepDt);
        } else {
          h.pos.addScaledVector(h.dir, h.speed * stepDt);
        }
        if (h.def.shape?.capsule && !h.follow && this.world.collision) {
          const g = this.world.collision.groundAt(h.pos.x, h.pos.z, h.pos.y + 4, 12, _rayHit3);
          if (g)
            h.pos.y = g.point.y;
        }
        this.place(h);
        this.world.vfx?.bulletTick(h, stepDt);
        if (h.age >= h.nextSweep && this.world.fighting) {
          for (let ai = 0;ai < actors.length; ai++) {
            const victim = actors[ai];
            if (!this.world.isHostile(h.owner, victim))
              continue;
            if (!this.overlaps(h, _prev, victim))
              continue;
            h.nextSweep = h.age + (h.def.sweepInterval ?? 99);
            const hitEffects = h.def.hitEffects;
            if (hitEffects) {
              for (let ei = 0;ei < hitEffects.length; ei++) {
                const eid = hitEffects[ei];
                const e = h.owner.d?.effects?.[String(eid)];
                if (e?.type === "damage") {
                  const dealt = victim.receiveHit(h.owner, e, h.pos.clone(), { effectId: eid, bullet: h.id });
                  if ((typeof dealt === "number" ? dealt : dealt?.damage) > 0) {
                    this.world.audio?.bulletHit(h.id, victim, h.pos);
                  }
                }
              }
            }
            break;
          }
        }
      }
      if (h.dead) {
        if (h.obj)
          this.group.remove(h.obj);
      } else {
        list[w++] = h;
      }
    }
    list.length = w;
  }
  steer(h, target, dt) {
    const want = _v3.subVectors(target, h.pos).setY(0);
    if (want.lengthSq() < 0.0001)
      return;
    want.normalize();
    const rate = h.def.moveFloat?.[0] ?? 0;
    const a = Math.atan2(h.dir.x, h.dir.z), b = Math.atan2(want.x, want.z);
    let d = b - a;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const step = Math.max(-rate * dt, Math.min(rate * dt, d));
    h.dir.set(Math.sin(a + step), 0, Math.cos(a + step));
    if (h.traceSocketPrefix)
      h.pos.lerp(target, Math.min(1, rate * dt));
  }
  overlaps(h, prev, victim) {
    const cap = victim.hurtCapsule();
    const s = h.def.shape;
    if (s.sphere != null) {
      const r = s.sphere + cap.r;
      return segSegDist2(prev, h.pos, cap.a, cap.b) <= r * r;
    }
    if (s.capsule) {
      const r = s.capsule.radius + cap.r;
      const a = _v3.copy(h.pos);
      const b = _w2.copy(h.pos).setY(h.pos.y + s.capsule.halfHeight * 2);
      return segSegDist2(a, b, cap.a, cap.b) <= r * r;
    }
    if (s.box) {
      const yaw = Math.atan2(h.dir.x, h.dir.z), c = Math.cos(-yaw), sn = Math.sin(-yaw);
      for (let i = 0;i <= 4; i++) {
        const p = _v3.copy(cap.a).lerp(cap.b, i / 4).sub(h.pos);
        const lx = p.x * c + p.z * sn, lz = -p.x * sn + p.z * c;
        if (Math.abs(lz) <= s.box[0] + cap.r && Math.abs(lx) <= s.box[1] + cap.r && Math.abs(p.y) <= s.box[2] + cap.r) {
          return true;
        }
      }
    }
    return false;
  }
}
// packages/action-3d/Actor.js
import * as THREE15 from "three";
var _tmp2 = new THREE15.Vector3;
var _buffBuf = [];

class Actor {
  constructor(world, opts) {
    this.world = world;
    this.id = opts.id;
    this.team = opts.team || "enemy";
    this.isPlayer = !!opts.isPlayer;
    this.taunt = opts.taunt ?? 0;
    this.isDecoy = !!opts.isDecoy;
    this.trailFallbackBones = opts.trailFallbackBones || null;
    this.hitVfxKind = opts.hitVfxKind || opts.id;
    this.god = false;
    this.cap = { a: new THREE15.Vector3, b: new THREE15.Vector3, r: 0 };
    this.buffs = new Map;
    this.states = new Map;
    this.armor = new Map;
    this.mods = [];
    this.brain = null;
    this.state = "idle";
    this.action = null;
    this.time = 0;
    this.timeScale = 1;
    this.invulnUntil = 0;
    this.windWalk = false;
    this.hp = 1;
    this.maxHp = 1;
    this.mp = 0;
    this.maxMp = 0;
    this.stamina = 0;
    this.maxStamina = 0;
    this.poise = 0;
    this.maxPoise = 0;
    this.setForm(opts.animator, opts.controller ?? null, opts.data, opts.form || opts.id);
    this.maxMp = this.stats.mpMax ?? 0;
    this.mp = this.maxMp;
  }
  setForm(animator, controller, data, form) {
    this.ch = animator;
    this.ctl = controller;
    this.d = data || {};
    this.form = form;
    this.stats = this.d.stats || { hpMax: this.d.stats?.hp ?? 100 };
    this.maxHp = this.stats.hpMax ?? this.stats.hp ?? 100;
    this.maxStamina = this.d.stamina?.max ?? this.stats.staminaMax ?? 100;
    this.act = animator.anims?.actions || animator.anims?.extra?.actions || {};
    this.pd = animator.anims?.extra?.perfectDodge || null;
    this.gait = animator.anims?.extra?.locomotion?.gaitCurves || null;
    this.hitter = new HitTracker(animator, 0.5);
    animator.moveScaleRate = (e) => this.moveScaleRate(e);
    this.brain?.onFormChanged?.(this);
  }
  setBrain(brain) {
    this.brain = brain;
    brain?.attach?.(this);
    return this;
  }
  use(mod) {
    this.mods.push(mod);
    mod.attach?.(this);
    return this;
  }
  modFor(name) {
    return name ? this.mods.find((m) => m.owns?.(name)) : null;
  }
  get capsule() {
    return this.ch.anims?.capsule || { radius: 0.4, halfHeight: 0.9 };
  }
  get alive() {
    return this.hp > 0 && !this._removed;
  }
  get hpPct() {
    return 100 * this.hp / Math.max(this.maxHp, 1);
  }
  lockPoint(out = null) {
    const boneName = this.ch.anims?.bones?.cameraLock || "CAMERA_LOCK";
    const b = out ? this.ch.bonePos(boneName, out) : this.ch.bonePos(boneName);
    if (b)
      return b;
    const target = out || new THREE15.Vector3;
    return target.copy(this.ch.position).setY(this.ch.position.y + (this.ch.anims?.height || 2) * 0.6);
  }
  canBeLocked() {
    if (!this.alive)
      return false;
    for (const m of this.mods) {
      const r = m.canBeLocked?.();
      if (r === false)
        return false;
    }
    return true;
  }
  passThrough() {
    if (this.windWalk)
      return true;
    if (this.ch.inEvent("noHitMove") || this.ch.inEvent("collision"))
      return true;
    for (const m of this.mods)
      if (m.passThrough?.())
        return true;
    return false;
  }
  hasBuff(id) {
    const k = String(id);
    if (this.buffs.has(k))
      return true;
    const active = this.ch.activeEvents("buff", _buffBuf);
    for (let i = 0;i < active.length; i++) {
      const e = active[i];
      if (String(e.buffId ?? e.buff) === k)
        return true;
    }
    return false;
  }
  addBuff(id, seconds) {
    const k = String(id);
    const row = this.d.buffs?.[k];
    const dur = seconds ?? row?.duration ?? Infinity;
    this.buffs.set(k, dur == null ? Infinity : dur);
  }
  removeBuff(id) {
    this.buffs.delete(String(id));
  }
  setState(name, val) {
    if (val == null || val === false)
      this.states.delete(name);
    else
      this.states.set(name, val);
  }
  getState(name) {
    return this.states.get(name) ?? null;
  }
  hasState(name) {
    return this.states.has(name);
  }
  currentSkillId() {
    return this.brain?.currentSkillId?.() ?? (this.action?.skill ?? this.action?.spec?.skill ?? null);
  }
  superArmorWindow() {
    const ev = this.ch.cur?.meta?.events;
    if (!ev || this.state !== "action" && this.state !== "skill")
      return null;
    const t = this.ch.clipTime;
    for (let i = 0;i < ev.length; i++) {
      if (ev[i].type === "superArmor" && t >= ev[i].start && t < ev[i].end)
        return { e: ev[i], i };
    }
    return null;
  }
  superArmorValue(e) {
    const own = this.d.poise?.superArmorLevels?.[String(e.level)]?.value;
    if (own != null)
      return own;
    const fallback = this.world.superArmorLevels?.[String(e.level)]?.value;
    return fallback ?? 0;
  }
  getHitAudioMaterial() {
    for (const m of this.mods) {
      const r = m.getHitAudioMaterial?.();
      if (r)
        return r;
    }
    return "meat";
  }
  stiffConfig() {
    for (const m of this.mods) {
      const r = m.getStiffConfig?.();
      if (r)
        return r;
    }
    return "normal";
  }
  invulnerable() {
    if (this.god || this.state === "dead")
      return true;
    if (this.time < this.invulnUntil)
      return true;
    return this.ch.inEvent("iframe");
  }
  dirKey(attacker) {
    const v = _tmp2.subVectors(attacker.ch.position, this.ch.position);
    const rel = wrapAngle(Math.atan2(v.x, v.z) - this.ch.yaw);
    const a = Math.abs(rel);
    return a <= Math.PI / 4 ? "f" : a >= 3 * Math.PI / 4 ? "b" : rel > 0 ? "l" : "r";
  }
  faceTowards(dir, degPerSec, dt) {
    if (!dir)
      return;
    const want = Math.atan2(dir.x, dir.z);
    const diff = wrapAngle(want - this.ch.yaw);
    const step = degPerSec * DEG * dt;
    this.ch.setYaw(this.ch.yaw + (Math.abs(diff) <= step ? diff : Math.sign(diff) * step));
  }
  turnTowardsYaw(yawTo, degPerSec, dt) {
    const diff = wrapAngle(yawTo - this.ch.yaw);
    const step = degPerSec * DEG * dt;
    this.ch.setYaw(this.ch.yaw + (Math.abs(diff) <= step ? diff : Math.sign(diff) * step));
  }
  moveScaleRate(e) {
    const target = this.brain?.getMoveScaleTarget?.() ?? null;
    if (!target)
      return e.pureScale ?? 1;
    const p = target.ch.position, q = this.ch.position, f = this.ch.forward(_tmp2);
    const surface = (p.x - q.x) * f.x + (p.z - q.z) * f.z - this.capsule.radius - target.capsule.radius;
    const clamp2 = this.brain?.getMoveScaleClamp?.() ?? null;
    return targetMoveScale(this.ch, e, surface, clamp2);
  }
  reset(pos, yaw) {
    this._removed = false;
    this.ch.position.copy(pos);
    this.ch.setYaw(yaw);
    if (this.ctl) {
      this.ctl.vy = 0;
      this.ctl.grounded = false;
      this.ctl.noGravity = false;
    }
    this.hp = this.maxHp;
    this.mp = this.maxMp;
    this.stamina = this.maxStamina;
    this.state = "idle";
    this.action = null;
    this.time = 0;
    this.timeScale = 1;
    this.invulnUntil = 0;
    this.windWalk = false;
    this.buffs.clear();
    this.states.clear();
    this.armor.clear();
    this.hitter.reset();
    this.ch.model.visible = true;
    this.ch.root.visible = true;
    this.brain?.reset?.(pos, yaw);
    for (const m of this.mods)
      m.reset?.();
  }
  tickBuffs(dt) {
    for (const [k, v] of this.buffs) {
      if (v === Infinity)
        continue;
      if (v - dt <= 0)
        this.buffs.delete(k);
      else
        this.buffs.set(k, v - dt);
    }
  }
  update(dt, active) {
    const channelScale = this.world.timeScale.channel(this.team);
    const scaledDt = dt * this.timeScale * channelScale;
    this.time += scaledDt;
    this.tickBuffs(scaledDt);
    this.brain?.update?.(scaledDt, active);
  }
  resolveHits() {
    this.brain?.resolveHits?.();
    for (const m of this.mods)
      m.resolveHits?.();
  }
  receiveHit(attacker, effect, point, info = {}) {
    if (!this.alive)
      return this.isPlayer ? 0 : null;
    for (const m of this.mods) {
      const intercepted = m.receiveHit?.(attacker, effect, point, info);
      if (intercepted !== undefined)
        return intercepted;
    }
    if (this.brain?.receiveHit) {
      return this.brain.receiveHit(attacker, effect, point, info);
    }
    const { damage, crit } = computeDamage(this.world.damageModel, attacker.stats, this, effect);
    this.hp = Math.max(0, this.hp - damage);
    this.world.events.emit("combat:damage", { attacker, victim: this, damage, crit, point: point || this.lockPoint(), info });
    if (this.hp <= 0)
      this.die(0, attacker);
    return this.isPlayer ? damage : { damage, crit };
  }
  applyDamageDirect(n, attacker = null) {
    if (!this.alive)
      return;
    this.hp = Math.max(0, this.hp - n);
    if (this.hp <= 0)
      this.die(1, attacker || this.world.getPrimaryTarget(this));
  }
  die(stiff, attacker) {
    if (this.state === "dead")
      return;
    if (this.brain?.die)
      return this.brain.die(stiff, attacker);
    this.state = "dead";
    this.world.events.emit("actor:dead", { actor: this, attacker, stiff });
  }
  hurtCapsule() {
    return hurtCapsule(this.ch, this.capsule, this.cap);
  }
}
// packages/action-3d/PlayerBrain.js
import * as THREE16 from "three";
var STICK_WALK = 0.5;
var _dv = new THREE16.Vector4;
var _mv = new THREE16.Vector3;
var _wantVel = new THREE16.Vector3;
var _diffVel = new THREE16.Vector3;
var _dirOut = new THREE16.Vector3;
var _toOut = new THREE16.Vector3;
var _basisOut = { f: new THREE16.Vector3, r: new THREE16.Vector3 };
var _evBuf3 = [];
var ACTION_BINDINGS = [
  ["Mouse0", "light"],
  ["Mouse2", "heavy"],
  ["Space", "dodge"],
  ["KeyR", "flask"]
];
var PD_EVENT_TYPES = ["hit", "warning"];
var AFTER_COMBO_KINDS = new Set(["light", "sprintLight", "heavy", "followUp", "dodge", "perfectDodge"]);
function allowed(cw, skill) {
  const s = String(skill);
  if (cw.whitelist?.length) {
    for (let i = 0;i < cw.whitelist.length; i++) {
      if (String(cw.whitelist[i]) === s)
        return true;
    }
    return false;
  }
  if (cw.blacklist?.length) {
    for (let i = 0;i < cw.blacklist.length; i++) {
      if (String(cw.blacklist[i]) === s)
        return false;
    }
  }
  return true;
}
function focusGainFor(spec, dmgId) {
  const g = spec.focusGain || [];
  if (!g.length)
    return 0;
  if (g.length === 1)
    return g[0].value;
  const d = String(dmgId).slice(-1);
  return g.find((x) => String(x.effect).slice(-1) === d)?.value ?? 0;
}

class PlayerBrain {
  constructor(opts = {}) {
    this.opts = opts;
    this.labels = {
      perfectDodge: "PERFECT DODGE",
      flaskEmpty: "Flask empty",
      ...opts.labels || {}
    };
    this.hitVfxKind = opts.hitVfxKind || "staff";
    this.hitVfxScale = opts.hitVfxScale ?? 0.6;
    this.actor = null;
    this.pdCap = { a: new THREE16.Vector3, b: new THREE16.Vector3, r: 0 };
    this.loco = new PlayerLocomotion(null, { walk: 1.6, run: 6.5, sprint: 10.8, backwardRate: 0.75, turnSpeed: 540, bigTurnSpeed: 540 });
    this.vel = this.loco.vel;
    this.lockTarget = null;
    this.lockOn = false;
    this.locoClip = null;
    this.sprinting = false;
    this.dodgeChain = 0;
    this.comboStep = -1;
    this.queued = null;
    this.queuedAt = 0;
    this.focus = 0;
    this.lastFocusGain = 0;
    this.noRegen = 0;
    this.depleted = 0;
    this.flaskCharges = 0;
    this.pdTimer = 0;
    this.pdKey = null;
    this.pdAwarded = new Set;
    this.chargeTime = 0;
    this.loopTime = 0;
    this.healed = false;
  }
  attach(actor) {
    this.actor = actor;
    this.onFormChanged(actor);
  }
  onFormChanged(actor) {
    const cfg = actor.d.focus?.configs?.[String(actor.d.focus.activeConfig)] || [{ level: 0, threshold: 0 }];
    this.focusCfg = cfg;
    this.focusLevels = cfg.filter((l) => l.level > 0);
    this.focusMax = cfg[cfg.length - 1].threshold;
    this.chargeCap = (cfg.find((l) => l.normalMax) || cfg[cfg.length - 1]).threshold;
    if (actor.d.movement) {
      this.loco.configure(actor.ch?.anims?.extra?.locomotion, actor.d.movement);
      this.vel = this.loco.vel;
    }
  }
  get focusPips() {
    let l = 0;
    for (const c of this.focusCfg)
      if (this.focus >= c.threshold)
        l = c.level;
    return l;
  }
  get focusFrac() {
    const lv = this.focusPips, cfg = this.focusCfg;
    if (lv >= cfg[cfg.length - 1].level)
      return 1;
    const a = cfg[lv].threshold, b = cfg[lv + 1].threshold;
    return (this.focus - a) / Math.max(b - a, 0.000001);
  }
  get flaskConfig() {
    return this.actor.d.flask || this.actor.d.gourd || null;
  }
  reset() {
    const a = this.actor;
    if (a.ctl)
      a.ctl.limitArea = false;
    this.focus = 0;
    this.lastFocusGain = 0;
    this.noRegen = 0;
    this.depleted = 0;
    this.flaskCharges = this.flaskConfig?.charges ?? 0;
    this.lockOn = false;
    this.lockTarget = null;
    this.loco.reset(a.ch?.yaw ?? 0);
    this.vel = this.loco.vel;
    this.locoClip = null;
    this.sprinting = false;
    this.dodgeChain = 0;
    this.comboStep = -1;
    this.queued = null;
    this.queuedAt = 0;
    this.pdTimer = 0;
    this.pdAwarded.clear();
    this.playLoco(a.act.idle, 0);
  }
  currentSkillId() {
    const a = this.actor;
    return a.state === "action" ? a.action?.skill ?? a.action?.spec?.skill ?? null : null;
  }
  getPrimaryHostile() {
    return this.lockTarget?.alive && this.lockTarget.canBeLocked() ? this.lockTarget : this.actor.world.getPrimaryTarget(this.actor);
  }
  toTarget(t = this.getPrimaryHostile(), out = null) {
    if (!t)
      return out ? this.actor.ch.forward(out) : this.actor.ch.forward();
    const dst = out || new THREE16.Vector3;
    return dst.subVectors(t.ch.position, this.actor.ch.position).setY(0).normalize();
  }
  targetDist(t = this.getPrimaryHostile()) {
    if (!t)
      return Infinity;
    const p = t.ch.position, q = this.actor.ch.position;
    return Math.hypot(p.x - q.x, p.z - q.z);
  }
  attackTarget() {
    const t = this.getPrimaryHostile();
    if (!t?.alive || !t.canBeLocked())
      return null;
    if (this.lockOn)
      return t;
    const d = this.targetDist(t);
    const v = this.toTarget(t, _toOut);
    const ang = Math.abs(wrapAngle(Math.atan2(v.x, v.z) - this.actor.ch.yaw));
    return d < 12 && ang < 75 * DEG ? t : null;
  }
  getMoveScaleTarget() {
    return this.actor.state === "action" ? this.attackTarget() : null;
  }
  playLoco(name, fade = 0.2) {
    if (!name || this.locoClip === name)
      return;
    this.locoClip = name;
    this.actor.ch.play(name, { loop: true, fade, rootMotion: false });
  }
  playAction(kind, clip, extra = {}) {
    const a = this.actor;
    if (!clip || !a.ch.has(clip)) {
      a.world.log({ ev: "missingClip", clip });
      return false;
    }
    this.locoClip = null;
    a.state = "action";
    a.action = { kind, clip, ...extra };
    a.armor.clear();
    a.hitter.reset();
    a.ch.play(clip, { fade: extra.fade ?? 0.1, loop: false, onEnd: () => this.onActionEnd(clip) });
    return true;
  }
  onActionEnd(clip) {
    const a = this.actor;
    if (a.state !== "action" || a.action?.clip !== clip)
      return;
    if (a.action.kind === "heavyStart")
      return this.enterChargeLoop();
    if (a.modFor(a.action.kind)?.onActionEnd?.(a.action))
      return;
    this.toFree();
  }
  get sideWalking() {
    return !!(this.lockOn && this.lockTarget?.alive && this.lockTarget.canBeLocked() && !this.sprinting);
  }
  isBeatback() {
    const k = this.actor?.action?.kind;
    return k === "hit" || k === "knockdown" || k === "rebound";
  }
  inAttackState() {
    const a = this.actor;
    if (a.state !== "action" || !a.action || this.isBeatback())
      return false;
    const k = a.action.kind;
    if (k === "heavyStart" || k === "heavyLoop")
      return true;
    const st = a.ch.events("attackState");
    if (!st.length)
      return !a.ch.cur?.ended;
    const t = a.ch.clipTime;
    return a.ch.inEvent("attackState") || t < st[0].start;
  }
  inAttackMoving() {
    const a = this.actor;
    if (a.state !== "action" || !a.action || this.isBeatback())
      return false;
    if (a.action.kind === "heavyLoop")
      return true;
    const active = a.ch.activeEvents("attackState", _evBuf3);
    for (let i = 0;i < active.length; i++)
      if (active[i].enableMove)
        return true;
    return false;
  }
  stepMoveVelocity(dir, dt, allowSprint = true) {
    const a = this.actor, I = a.world.input;
    const stick = Math.hypot(I.stick.x, I.stick.y);
    const walkKey = I.held("AltLeft") || stick > 0 && stick < STICK_WALK;
    this.sprinting = allowSprint && !!dir && I.held("ShiftLeft") && a.stamina > 0 && this.depleted <= 0 && !walkKey;
    const gait = !dir ? 0 : this.sprinting ? 3 : walkKey ? 1 : 2;
    this.loco.M = a.d.movement;
    const sw = this.sideWalking;
    const lockDir = sw ? this.toTarget(this.lockTarget, _toOut) : null;
    const stepRes = this.loco.step({ rawDir: dir, gait, sideWalking: sw, lockDir, yaw: a.ch.yaw, dt });
    if (this.sprinting && a.d.stamina?.sprintPerSec)
      this.spend(a.d.stamina.sprintPerSec * dt);
    a.ch.setYaw(stepRes.yaw);
    return gait;
  }
  toFree(fade = 0.2) {
    const a = this.actor;
    a.state = "idle";
    a.action = null;
    if (a.ctl)
      a.ctl.noGravity = false;
    if (!this.queued)
      this.playLoco(a.act.idle, fade);
  }
  inputDir(out = null) {
    const I = this.actor.world.input;
    let x = I.stick.x, z = I.stick.y;
    if (I.held("KeyW"))
      z += 1;
    if (I.held("KeyS"))
      z -= 1;
    if (I.held("KeyD"))
      x += 1;
    if (I.held("KeyA"))
      x -= 1;
    if (!x && !z)
      return null;
    const { f, r } = this.actor.world.camera.basis(_basisOut);
    const dst = out || new THREE16.Vector3;
    return dst.set(0, 0, 0).addScaledVector(f, z).addScaledVector(r, x).normalize();
  }
  spend(n) {
    const a = this.actor;
    if (!(n > 0))
      return;
    a.stamina = Math.max(0, a.stamina - n);
    if (a.stamina <= 0 && a.d.stamina?.depletion) {
      this.noRegen = a.d.stamina.depletion.noRegenSec;
      this.depleted = a.d.stamina.depletion.staminaDepletedStateSec;
    }
  }
  gainFocus(v) {
    if (!(v > 0))
      return;
    this.focus = Math.min(this.focusMax, this.focus + v);
    this.lastFocusGain = this.actor.time;
  }
  decayFocus(dt) {
    const a = this.actor;
    const lvl = this.focusPips, cfg = this.focusCfg, L = cfg[lvl];
    if (!L || !(L.decayPerSec > 0) || L.protectTime < 0)
      return;
    if (a.time - this.lastFocusGain < L.protectTime)
      return;
    if (a.state === "action" && a.action.kind?.startsWith("heavy"))
      return;
    const top = lvl === cfg[cfg.length - 1].level;
    const floor = top ? cfg[lvl - 1].threshold : L.threshold;
    this.focus = Math.max(floor, this.focus - L.decayPerSec * dt);
  }
  press(name) {
    const a = this.actor;
    if (a.state !== "action") {
      this.queued = name;
      this.queuedAt = a.time;
      return;
    }
    const ch = a.ch, mod = a.modFor(name);
    const buf = mod ? mod.bufferable?.(name) ?? (ch.inEvent("inputBuffer") || ch.inEvent("comboWindow")) : name === "dodge" ? ch.inEvent("dodgeInputBuffer") || ch.inEvent("dodgeWindow") || ch.inEvent("hitCancel") : name === "flask" ? ch.inEvent("itemWindow") || ch.inEvent("inputBuffer") : ch.inEvent("inputBuffer") || ch.inEvent("comboWindow");
    if (buf) {
      this.queued = name;
      this.queuedAt = a.time;
    }
  }
  update(dt, active) {
    const a = this.actor, world = a.world, I = world.input, ch = a.ch;
    world.timeScale.setChannel("enemy", 1);
    if (active && a.alive) {
      if (I.wasPressed("KeyQ") || I.wasPressed("Mouse1")) {
        if (this.lockOn) {
          this.lockOn = false;
          this.lockTarget = null;
        } else {
          const cand = world.getPrimaryTarget(a);
          if (cand?.canBeLocked()) {
            this.lockOn = true;
            this.lockTarget = cand;
          }
        }
      }
      for (let i = 0;i < ACTION_BINDINGS.length; i++) {
        if (I.wasPressed(ACTION_BINDINGS[i][0]))
          this.press(ACTION_BINDINGS[i][1]);
      }
    }
    for (let i = 0;i < a.mods.length; i++)
      a.mods[i].update?.(dt, active && a.alive);
    if (this.lockOn && (!this.lockTarget?.alive || !this.lockTarget.canBeLocked())) {
      this.lockOn = false;
      this.lockTarget = null;
    }
    this.updatePerfectWindow(dt);
    this.noRegen = Math.max(0, this.noRegen - dt);
    this.depleted = Math.max(0, this.depleted - dt);
    const blocked = this.noRegen > 0 || this.sprinting || a.d.stamina?.regenBlockedDuringCostWindows && ch.inEvent("cost");
    if (!blocked && a.d.stamina) {
      a.stamina = Math.min(a.maxStamina, a.stamina + a.d.stamina.regenPerSec * dt);
    }
    this.decayFocus(dt);
    if (a.state !== "action" || !this.inAttackState() && !this.isBeatback()) {
      this.comboStep = -1;
      this.dodgeChain = 0;
    }
    const dir = active && a.alive ? this.inputDir(_dirOut) : null;
    if (active && a.alive) {
      if (a.state !== "action")
        this.freeUpdate(dir, dt);
      else
        this.actionUpdate(dir, dt);
    } else if (a.state !== "action" && a.state !== "dead") {
      this.vel.set(0, 0, 0);
      this.sprinting = false;
      a.state = "idle";
      this.playLoco(a.act.idle);
    }
    ch.update(dt, _dv);
    if (a.state === "action") {
      const flying = ch.inEvent("flying") || ch.events("flying").length > 0 && _dv.y > 0.0001;
      if (a.ctl)
        a.ctl.noGravity = flying;
      _mv.set(_dv.x, flying ? _dv.y : 0, _dv.z);
      if (this.inAttackMoving()) {
        _mv.x += this.vel.x * dt;
        _mv.z += this.vel.z * dt;
      }
      ch.setYaw(ch.yaw + _dv.w);
    } else if (a.state === "dead") {
      if (a.ctl)
        a.ctl.noGravity = false;
      _mv.set(_dv.x, 0, _dv.z);
      ch.setYaw(ch.yaw + _dv.w);
    } else {
      if (a.ctl)
        a.ctl.noGravity = false;
      _mv.copy(this.vel).multiplyScalar(dt);
    }
    if (a.state !== "dead" && !a.passThrough()) {
      const actors = world.actors;
      for (let i = 0;i < actors.length; i++) {
        const other = actors[i];
        if (!world.isHostile(a, other) || other.passThrough())
          continue;
        blockMove(ch.position, _mv, other.ch.position, a.capsule.radius + other.capsule.radius);
      }
    }
    a.ctl?.move(ch.position, _mv, dt);
    if (a.state === "action")
      this.actionEvents();
  }
  freeUpdate(dir, dt) {
    const a = this.actor, I = a.world.input, M = a.d.movement;
    if (this.queued && a.time - this.queuedAt > 0.4)
      this.queued = null;
    const qm = a.modFor(this.queued);
    if (qm) {
      const name = this.queued;
      this.queued = null;
      if (qm.start(name, dir, "free"))
        return;
    }
    if (this.queued === "dodge" && a.stamina > 0) {
      this.queued = null;
      return this.startDodge(dir, this.dodgeChain);
    }
    if (this.queued === "light") {
      this.queued = null;
      if (this.sprinting && a.stamina >= (a.d.sprintLight?.minStaminaToStart ?? 0)) {
        return this.startAttack("sprintLight", a.d.sprintLight, dir);
      }
      return this.startLight(0, dir);
    }
    if (this.queued === "heavy") {
      this.queued = null;
      return this.startCharge();
    }
    if (this.queued === "flask") {
      this.queued = null;
      if (this.startFlask())
        return;
    }
    const gait = this.stepMoveVelocity(dir, dt, true);
    const speed = this.vel.length();
    a.state = speed > 0.1 ? "move" : "idle";
    this.chooseLocoClip(speed, gait);
  }
  chooseLocoClip(speed, gait) {
    const a = this.actor, A = a.act, M = a.d.movement;
    const th = a.ch.anims.extra?.locomotion?.footSpeedThresholds || {};
    if (speed < 0.1)
      return this.playLoco(A.idle);
    let clip, base;
    if (this.lockOn && gait !== 3 && (A.lockRun || A.lockWalk)) {
      const rel = wrapAngle(Math.atan2(this.vel.x, this.vel.z) - a.ch.yaw);
      const deg = rel / DEG;
      const set = speed > (th.run ?? 5) * 0.6 ? A.lockRun || A.lockWalk : A.lockWalk || A.lockRun;
      const key = Math.abs(deg) <= 30 ? "F" : Math.abs(deg) >= 150 ? "B" : deg > 0 ? Math.abs(deg) <= 90 ? "LF" : "LB" : Math.abs(deg) <= 90 ? "RF" : "RB";
      clip = set[key] || set.F;
      base = set === A.lockRun ? M.run : M.walk;
    } else if (gait === 3) {
      clip = A.sprint;
      base = M.sprint;
    } else if (speed > (th.walk ?? 1) * 1.6) {
      clip = A.run;
      base = M.run;
    } else {
      clip = A.walk;
      base = M.walk;
    }
    this.playLoco(clip);
    a.ch.setSpeed(THREE16.MathUtils.clamp(speed / base, 0.5, 1.3));
  }
  actionUpdate(dir, dt) {
    const a = this.actor, ch = a.ch, A = a.action;
    if (A.kind === "heavyStart" || A.kind === "heavyLoop")
      return this.chargeUpdate(dt);
    if (this.queued && a.time - this.queuedAt > 1)
      this.queued = null;
    if (!this.isBeatback() && !this.inAttackState() && (this.queued || dir)) {
      this.toFree(this.queued ? 0.12 : 0.2);
      return this.freeUpdate(dir, dt);
    }
    const qm = a.modFor(this.queued);
    if (qm?.canInterrupt?.(this.queued, A)) {
      const name = this.queued;
      this.queued = null;
      if (qm.start(name, dir, "action"))
        return;
    }
    if (this.queued === "dodge" && (ch.inEvent("dodgeWindow") || ch.inEvent("hitCancel")) && a.stamina > 0) {
      this.queued = null;
      return this.startDodge(dir, this.dodgeChain);
    }
    const cw = ch.firstActiveEvent ? ch.firstActiveEvent("comboWindow") : ch.activeEvents("comboWindow", _evBuf3)[0];
    if (cw) {
      if (this.queued === "light") {
        let next = null;
        for (const m of a.mods) {
          const n = m.lightNext?.(A);
          if (n != null) {
            next = n;
            break;
          }
        }
        next ??= A.kind === "light" ? (A.step + 1) % a.d.lightCombo.length : (A.kind === "dodge" || A.kind === "perfectDodge") && this.comboStep >= 0 && this.comboStep < a.d.lightCombo.length - 1 ? this.comboStep + 1 : 0;
        const skill = a.d.lightCombo[next].skill;
        if (allowed(cw, skill)) {
          this.queued = null;
          return this.startLight(next, dir);
        }
      }
      if (this.queued === "heavy") {
        for (const m of a.mods) {
          if (m.heavyFollowUp?.(A, cw, dir)) {
            this.queued = null;
            return;
          }
        }
        const L = a.d.heavy.levels[this.focusPips];
        if (allowed(cw, L.chargeStartSkill ?? L.skill)) {
          this.queued = null;
          return this.startCharge();
        }
      }
    }
    if (this.queued === "flask" && ch.inEvent("itemWindow")) {
      this.queued = null;
      if (this.startFlask())
        return;
    }
    if (dir && !this.queued && ch.inEvent("moveWindow")) {
      this.toFree(0.2);
      return this.freeUpdate(dir, dt);
    }
    if (this.inAttackMoving()) {
      this.stepMoveVelocity(dir, dt, false);
    } else {
      this.vel.set(0, 0, 0);
    }
    const rot = ch.firstActiveEvent ? ch.firstActiveEvent("rotate") : ch.activeEvents("rotate", _evBuf3)[0];
    if (rot && rot.speed) {
      const t = this.attackTarget();
      a.faceTowards(t ? this.toTarget(t, _toOut) : dir, rot.speed, dt);
    }
    if (A.kind === "flask")
      this.flaskUpdate();
  }
  actionEvents() {
    const a = this.actor, ch = a.ch;
    const foc = ch.crossed("focus", _evBuf3);
    for (let i = 0;i < foc.length; i++) {
      const e = foc[i];
      if (e.value === -99)
        this.focus = 0;
      else
        this.gainFocus(e.value);
    }
    const heals = ch.crossed("heal", _evBuf3);
    for (let i = 0;i < heals.length; i++)
      this.applyHeal();
    const sl = ch.firstActiveEvent ? ch.firstActiveEvent("slowTime") : ch.activeEvents("slowTime", _evBuf3)[0];
    a.world.timeScale.setChannel("enemy", sl ? sl.scale : 1);
  }
  startDodge(dir, chainIdx = this.dodgeChain) {
    const a = this.actor, D = a.d.dodge;
    const perfect = this.pdTimer > 0 && !this.pdAwarded.has(this.pdKey);
    const clips = perfect ? D.perfect.clips : D.chain[chainIdx].clips;
    const sideWalking = this.sideWalking;
    this.sprinting = false;
    let key = "F";
    if (sideWalking) {
      if (dir) {
        const rel = wrapAngle(Math.atan2(dir.x, dir.z) - a.ch.yaw), ang = Math.abs(rel);
        key = ang < Math.PI / 4 ? "F" : ang > 3 * Math.PI / 4 ? "B" : rel > 0 ? "L" : "R";
      }
    } else if (dir) {
      a.ch.setYaw(Math.atan2(dir.x, dir.z));
    }
    if (perfect) {
      this.pdAwarded.add(this.pdKey);
      a.invulnUntil = a.time + D.perfect.rewards.invulnerableSec;
      this.gainFocus(D.perfect.rewards.focusGain ?? a.d.focus.perfectDodgeGain);
      this.dodgeChain = 0;
      if (this.labels.perfectDodge)
        a.world.events.emit("toast", { text: this.labels.perfectDodge, duration: 0.8 });
      a.world.events.emit("combat:perfectDodge", { actor: a, clip: clips[key] });
      a.world.log({ ev: "perfectDodge", clip: clips[key] });
      return this.playAction("perfectDodge", clips[key], { fade: 0.05 });
    }
    this.spend(D.chain[chainIdx].staminaCost);
    this.dodgeChain = (chainIdx + 1) % D.chain.length;
    a.world.log({ ev: "dodge", chain: chainIdx, clip: clips[key] });
    return this.playAction("dodge", clips[key], { fade: 0.05, chain: chainIdx });
  }
  aimAtStart(dir) {
    const a = this.actor, t = this.attackTarget();
    if (t) {
      const v = this.toTarget(t, _toOut);
      a.ch.setYaw(Math.atan2(v.x, v.z));
    } else if (dir)
      a.ch.setYaw(Math.atan2(dir.x, dir.z));
  }
  startAttack(kind, spec, dir, extra = {}) {
    const a = this.actor;
    if (a.stamina < (spec.minStaminaToStart ?? 0) || spec.minStaminaToStart == null && a.stamina <= 0)
      return false;
    this.aimAtStart(dir);
    this.spend(spec.staminaCost);
    this.sprinting = false;
    a.world.log({ ev: "attack", kind, clip: spec.clip });
    return this.playAction(kind, spec.clip, { spec, ...extra });
  }
  startLight(step, dir) {
    const ok = this.startAttack("light", this.actor.d.lightCombo[step], dir, { step });
    if (ok)
      this.comboStep = step;
    return ok;
  }
  startCharge() {
    const a = this.actor;
    const dir = this.inputDir(_dirOut);
    for (const m of a.mods)
      if (m.startHeavy?.(dir))
        return;
    const H = a.d.heavy, lv = this.focusPips, L = H.levels[lv];
    if (a.stamina < (L.minStaminaToStart ?? 0))
      return;
    this.aimAtStart(dir);
    this.spend(L.chargeStartCost);
    this.chargeTime = 0;
    this.playAction("heavyStart", L.chargeStartClip, { fade: 0.1 });
    if (!a.world.input.held("Mouse2"))
      a.action.released = true;
  }
  enterChargeLoop() {
    const a = this.actor;
    this.playAction("heavyLoop", a.d.heavy.loopClip, { fade: 0.1 });
    a.ch.cur.loop = true;
    this.loopTime = 0;
  }
  chargeUpdate(dt) {
    const a = this.actor, H = a.d.heavy, I = a.world.input, A = a.action;
    if (!I.held("Mouse2"))
      A.released = true;
    this.chargeTime += dt;
    if (this.chargeTime >= H.charge.focusGainStartsAfter && this.focus < this.chargeCap) {
      this.focus = Math.min(this.chargeCap, this.focus + H.charge.focusGainPerSec * dt);
      this.lastFocusGain = a.time;
    }
    if (A.kind === "heavyLoop") {
      this.loopTime += dt;
      if (this.loopTime >= H.loopLength) {
        this.loopTime -= H.loopLength;
        this.spend(H.loopStaminaCost);
      }
    }
    if (this.lockOn)
      a.faceTowards(this.toTarget(undefined, _toOut), a.d.movement.turnSpeed, dt);
    else
      a.faceTowards(this.inputDir(_dirOut), a.d.movement.turnSpeed, dt);
    if (this.queued === "dodge" && a.ch.inEvent("dodgeWindow") && a.stamina > 0) {
      this.queued = null;
      return this.startDodge(this.inputDir(_dirOut), 0);
    }
    if (A.released || a.stamina <= 0)
      this.releaseHeavy();
  }
  releaseHeavy() {
    const a = this.actor, H = a.d.heavy, lv = this.focusPips, L = H.levels[lv];
    this.spend(L.staminaCost);
    this.aimAtStart(this.inputDir(_dirOut));
    a.world.log({ ev: "heavy", level: lv, clip: L.clip });
    this.playAction("heavy", L.clip, { spec: L, level: lv, fade: 0.08 });
    if (H.charge.consumesAllFocus && !a.ch.events("focus").some((e) => e.value === -99))
      this.focus = 0;
  }
  startFlask() {
    const a = this.actor, G = this.flaskConfig;
    if (!G || this.flaskCharges <= 0) {
      a.world.events.emit("toast", { text: this.labels.flaskEmpty, duration: 0.8 });
      return false;
    }
    this.healed = false;
    this.sprinting = false;
    return this.playAction("flask", G.clip, { fade: 0.15 });
  }
  flaskUpdate() {
    const a = this.actor, G = this.flaskConfig;
    if (!this.healed && !a.ch.events("heal").length && a.ch.clipTime >= G.healTime)
      this.applyHeal();
  }
  applyHeal() {
    const a = this.actor;
    if (this.healed || a.action?.kind !== "flask")
      return;
    const G = this.flaskConfig;
    this.healed = true;
    this.flaskCharges--;
    const heal = a.maxHp * G.healPctOfHpMax + G.healFlat;
    a.hp = Math.min(a.maxHp, a.hp + heal);
    a.world.log({ ev: "flask", heal, hp: a.hp, left: this.flaskCharges });
  }
  updatePerfectWindow(dt) {
    this.pdTimer = Math.max(0, this.pdTimer - dt);
    const a = this.actor, world = a.world;
    const c = a.pd?.capsule || { radius: 0.9, halfHeight: 1.6 };
    const cap = hurtCapsule(a.ch, c, this.pdCap);
    const actors = world.actors;
    for (let i = 0;i < actors.length; i++) {
      const enemy = actors[i];
      if (!world.isHostile(a, enemy) || enemy.state !== "skill" || enemy.hasState("immobilized"))
        continue;
      for (let ti = 0;ti < PD_EVENT_TYPES.length; ti++) {
        const type = PD_EVENT_TYPES[ti];
        const e = enemy.hitter.overlapsNow(type, cap);
        if (e) {
          this.pdTimer = a.pd?.tolerantTime ?? a.d.dodge.perfect.toleranceSec;
          const evs = enemy.ch.cur.meta.events;
          const hitEv = type === "hit" ? e : evs.find((x) => x.type === "hit" && x.start >= e.start) || e;
          this.pdKey = `${enemy.id}:${enemy.ch.cur.stamp}:${evs.indexOf(hitEv)}`;
          return;
        }
      }
    }
  }
  resolveHits() {
    const a = this.actor, world = a.world;
    if (!a.alive || a.state !== "action" || !a.action?.spec?.damage)
      return;
    const spec = a.action.spec;
    const actors = world.actors;
    for (let i = 0;i < actors.length; i++) {
      const enemy = actors[i];
      if (!world.isHostile(a, enemy))
        continue;
      const hits = a.hitter.test(enemy.hurtCapsule(), enemy.id);
      for (let hi = 0;hi < hits.length; hi++) {
        const h = hits[hi];
        const ids = h.event.effects || h.event.effectIds || [h.event.id];
        let dmgId = null;
        for (let di = 0;di < ids.length; di++) {
          const s = String(ids[di]);
          if (spec.damage[s]) {
            dmgId = s;
            break;
          }
        }
        if (!dmgId)
          continue;
        const res = enemy.receiveHit(a, spec.damage[dmgId], h.point, { effectId: dmgId, skill: spec.skill });
        if (!res)
          continue;
        world.audio?.hit(a, enemy, h, res);
        if (res.bounced) {
          const clip = a.d.reboundClips?.[String(spec.skill)];
          if (clip) {
            world.log({ ev: "rebound", clip });
            this.playAction("rebound", clip, { fade: 0.05 });
          }
          return;
        }
        this.gainFocus(focusGainFor(spec, dmgId));
        for (let mi = 0;mi < a.mods.length; mi++)
          a.mods[mi].onHitLanded?.(h, spec, dmgId, res, enemy);
        world.vfx?.hit(this.hitVfxKind, h.point, this.hitVfxScale);
      }
    }
  }
  receiveHit(attacker, e, point, info = {}) {
    const a = this.actor, world = a.world;
    if (a.invulnerable() && (e.damageImmuneLevel ?? 0) < 1)
      return 0;
    let { damage, crit } = computeDamage(world.damageModel, attacker.stats, a, e);
    if (a.state === "action" && (a.action.kind === "heavyStart" || a.action.kind === "heavyLoop")) {
      damage = Math.floor(damage * (1 - a.d.heavy.charge.damageReductionWhileCharging));
    }
    if (a.god)
      damage = 0;
    a.hp = Math.max(0, a.hp - damage);
    world.events.emit("combat:damage", { attacker, victim: a, damage, crit, point: point || a.ch.position, kind: "player", info });
    world.log({ ev: "playerHit", dmg: damage, crit, hp: a.hp, effect: info.effectId, clip: attacker.ch?.clipName });
    const stiff = (e.hitWeight ?? 0) - (a.stats.tenacity ?? 0);
    if (a.hp <= 0) {
      this.die(stiff, attacker);
      return damage;
    }
    const sa = a.superArmorWindow();
    if (sa) {
      if (!a.armor.has(sa.i))
        a.armor.set(sa.i, a.superArmorValue(sa.e));
      const left = a.armor.get(sa.i) - (e.armorBreak ?? 0);
      a.armor.set(sa.i, left);
      if (left > 0)
        return damage;
    }
    this.react(stiff, attacker);
    return damage;
  }
  react(stiff, attacker) {
    const a = this.actor;
    if (stiff <= 0)
      return;
    for (const m of a.mods)
      if (m.onBeforeReact?.(stiff, attacker) === true)
        return;
    const byLv = a.act.hitByStiffLevel;
    if (!byLv)
      return;
    const levels = Object.keys(byLv).map(Number).sort((x, y) => x - y);
    if (!levels.length)
      return;
    const lv = byLv[String(stiff)] ? stiff : levels.filter((l) => l <= stiff).pop() ?? levels[0];
    const list = byLv[String(lv)];
    if (!list?.length)
      return;
    const d = a.dirKey(attacker);
    const match = list.filter((c) => c.includes(`_d${d}_`));
    const pool = match.length ? match : list;
    const clip = pool[Math.floor(Math.random() * pool.length)];
    this.sprinting = false;
    this.vel.set(0, 0, 0);
    a.world.log({ ev: "playerReact", stiff, clip });
    this.playAction(lv >= 8 ? "knockdown" : "hit", clip, { fade: 0.05 });
  }
  die(stiff, attacker) {
    const a = this.actor;
    for (const m of a.mods)
      if (m.onBeforeDie?.(stiff, attacker) === true)
        return;
    this.lockOn = false;
    this.lockTarget = null;
    this.sprinting = false;
    this.vel.set(0, 0, 0);
    const D = a.act.die;
    const clip = D ? stiff >= 8 ? D.knockdown : stiff >= 3 ? D.heavy : a.dirKey(attacker) === "b" ? D.B : D.F : null;
    a.state = "dead";
    a.action = null;
    if (clip)
      a.ch.play(clip, { fade: 0.1, loop: false });
    a.world.log({ ev: "playerDeath", clip });
    a.world.events.emit("actor:dead", { actor: a, attacker, stiff });
  }
}
// packages/action-3d/AIBrain.js
import * as THREE17 from "three";
var _dv2 = new THREE17.Vector4;
var _mv2 = new THREE17.Vector3;
var _to = new THREE17.Vector3;
var _localVel = new THREE17.Vector3;
var _evBuf4 = [];
var randRange2 = (a, b) => a + Math.random() * (b - a);

class AIBrain {
  constructor(cfg = {}) {
    this.cfg = cfg;
    this.actor = null;
    this.aiEnabled = true;
    this.skill = null;
    this.prevSkill = null;
    this.fsm = "BATTLE_ATTACK";
    this.comboBudget = 0;
    this.watchTime = 0;
    this.watchTick = 0;
    this.watchNext = 1;
    this.cooldowns = new Map;
    this.lastCast = new Map;
    this.battleTime = 0;
    this.aware = false;
    this.phase = null;
    this.moveVel = new THREE17.Vector3;
    this._rel = { dist: Infinity, angle: 0, yawTo: 0, dz: 0 };
  }
  attach(actor) {
    this.actor = actor;
    this.skills = actor.d.skills || {};
    this.effects = actor.d.effects || {};
    this.aiData = actor.d.ai || {};
    this.idleClip = this.cfg.idleClip || actor.d.idleClip || actor.ch.clips.keys().next().value;
    this.locoFree = new LocoMatcher(actor.ch, this.cfg.locoFreeClips || []);
    this.locoLock = new LocoMatcher(actor.ch, this.cfg.locoLockClips || []);
    this.bt = new BehaviorTree(this, this.aiData.behaviorTree);
    this.cbg = new CbgRunner(this, this.aiData.cbg);
  }
  get foe() {
    return this.actor.world.getPrimaryTarget(this.actor);
  }
  get opponent() {
    return this.actor.world.player;
  }
  log(entry) {
    this.actor.world.log(entry);
  }
  reset() {
    const a = this.actor;
    this.skill = null;
    this.prevSkill = null;
    this.fsm = "BATTLE_ATTACK";
    this.comboBudget = 0;
    const w = this.aiData.initialWatchTime || [0, 0];
    this.watchTime = randRange2(w[0], w[1]);
    this.watchTick = 0;
    this.watchNext = 1;
    this.cooldowns.clear();
    this.lastCast.clear();
    this.battleTime = 0;
    this.aware = false;
    this.phase = null;
    this.moveVel.set(0, 0, 0);
    this.bt.reset();
    this.cbg.reset();
    this.locoFree.reset();
    this.locoLock.reset();
    if (this.idleClip)
      a.ch.play(this.idleClip, { loop: true, fade: 0, rootMotion: false });
    this.updatePhase();
  }
  currentSkillId() {
    return this.actor.state === "skill" ? this.skill?.id ?? null : null;
  }
  getMoveScaleTarget() {
    return this.actor.state === "skill" ? this.foe : null;
  }
  getMoveScaleClamp() {
    return this.skill?.data?.moveScaleClamp ?? null;
  }
  relation(out = null) {
    const foe = this.foe;
    const res = out || { dist: Infinity, angle: 0, yawTo: 0, dz: 0 };
    if (!foe) {
      res.dist = Infinity;
      res.angle = 0;
      res.yawTo = this.actor.ch.yaw;
      res.dz = 0;
      return res;
    }
    _to.subVectors(foe.ch.position, this.actor.ch.position);
    res.dist = Math.hypot(_to.x, _to.z);
    res.yawTo = Math.atan2(_to.x, _to.z);
    res.angle = -wrapAngle(res.yawTo - this.actor.ch.yaw) / DEG;
    res.dz = _to.y;
    return res;
  }
  turnTowards(yawTo, degPerSec, dt) {
    this.actor.turnTowardsYaw(yawTo, degPerSec, dt);
  }
  onCooldown(id) {
    return (this.cooldowns.get(String(id)) ?? 0) > 0;
  }
  updatePhase() {
    const a = this.actor, hp = a.hpPct;
    let cur = null;
    for (const p of a.d.phases || []) {
      if (p.hpPctAbove != null && hp > p.hpPctAbove)
        cur = p;
      if (p.hpPctAtMost != null && hp <= p.hpPctAtMost)
        cur = p;
    }
    if (cur && cur.id !== this.phase) {
      this.phase = cur.id;
      this.log({ ev: "phase", actor: a.id, phase: cur.id });
      a.world.events.emit("boss:phase", { actor: a, phase: cur.id });
    }
  }
  cast(id, section = null, source = "BT") {
    const a = this.actor, s = this.skills[String(id)];
    if (!s || !a.ch.has(s.clip)) {
      this.log({ ev: "castMissing", id, clip: s?.clip });
      return false;
    }
    const meta = a.ch.meta(s.clip);
    const sec = section && meta?.sections?.some((x) => x.name === section) ? section : null;
    this.prevSkill = this.skill ? this.skill.id : this.prevSkill;
    this.skill = { id: String(id), data: s, clip: s.clip, section: sec, source };
    this.cooldowns.set(String(id), s.cooldown ?? 0);
    for (const sid of s.sharedCooldown || []) {
      this.cooldowns.set(String(sid), this.skills[String(sid)]?.cooldown ?? 0);
    }
    this.lastCast.set(String(id), this.battleTime);
    a.state = "skill";
    a.armor.clear();
    a.hitter.reset();
    this.locoFree.reset();
    this.locoLock.reset();
    a.ch.play(s.clip, { fade: 0.15, loop: false, section: sec, onEnd: () => this.onSkillEnd(id) });
    this.log({ ev: "bossSkill", id: String(id), clip: s.clip, section: sec, source, phase: this.phase });
    a.world.events.emit("boss:skill", { actor: a, skill: this.skill });
    return true;
  }
  onSkillEnd(id) {
    const a = this.actor;
    if (a.state !== "skill" || this.skill?.id !== String(id))
      return;
    a.state = "idle";
    this.prevSkill = this.skill.id;
    this.skill = null;
    if (this.idleClip)
      a.ch.play(this.idleClip, { loop: true, fade: 0.3, rootMotion: false });
  }
  becomeAware(why) {
    if (this.aware)
      return;
    this.aware = true;
    this.battleTime = 0;
    const foe = this.foe;
    if (foe?.ctl && (why === "perception" || why === "forceFightBox" || this.actor.world.collision?.isInsideArena?.(foe.ch.position, foe.ctl.radius))) {
      foe.ctl.limitArea = true;
    }
    this.log({ ev: "aware", actor: this.actor.id, why });
    this.actor.world.events.emit("boss:aware", { actor: this.actor, why });
  }
  perceive() {
    const P = this.actor.stats.perception;
    if (!P)
      return;
    const foe = this.foe;
    const col = this.actor.world.collision;
    if (foe && col?.playBounds && !col.isInsideArena(foe.ch.position, foe.ctl?.radius ?? 0))
      return;
    const rel = this.relation(this._rel);
    if (rel.dist <= P.hear || rel.dist <= P.sight && Math.abs(rel.angle) <= P.visionAngle) {
      this.becomeAware("perception");
    }
  }
  serviceTick(dt) {
    this.watchTick += dt;
    if (this.watchTick >= this.watchNext) {
      this.watchTime -= this.watchTick;
      this.watchTick = 0;
      const svc = findBtService(this.bt.tree, "watchTimeTick") || { interval: 1, randomDeviation: 0 };
      this.watchNext = svc.interval + randRange2(-svc.randomDeviation, svc.randomDeviation);
    }
  }
  skillTick(dt) {
    const a = this.actor, ch = a.ch, rel = this.relation(this._rel);
    const rot = ch.firstActiveEvent ? ch.firstActiveEvent("rotate") : ch.activeEvents("rotate", _evBuf4)[0];
    if (rot)
      this.turnTowards(rel.yawTo, rot.speed ?? 0, dt);
    const jumps = ch.activeEvents("jumpSectionIfBuff", _evBuf4);
    for (let i = 0;i < jumps.length; i++) {
      const e = jumps[i];
      if (a.hasBuff(e.buffId) && ch.cur.sections?.[ch.cur.secIdx]?.name !== e.section) {
        ch.jumpToSection(e.section);
        this.log({ ev: "jumpSection", section: e.section, buff: e.buffId });
        break;
      }
    }
  }
  update(dt, active) {
    const a = this.actor, ch = a.ch;
    for (const [k, v] of this.cooldowns)
      this.cooldowns.set(k, v - dt);
    if (a.hasState("immobilized")) {
      this.moveVel.set(0, 0, 0);
      if (active && a.alive && this.aware && this.aiEnabled && this.foe?.alive)
        this.cbg.tick(dt);
      ch.update(0, _dv2);
      a.ctl?.move(ch.position, _mv2.set(0, 0, 0), dt);
      for (const m of a.mods)
        m.update?.(dt, active);
      return;
    }
    if (active && a.alive && this.aware)
      this.battleTime += dt;
    this.moveVel.set(0, 0, 0);
    if (active && a.alive && this.foe?.alive) {
      this.updatePhase();
      if (!this.aware)
        this.perceive();
      if (a.state === "skill")
        this.skillTick(dt);
      if (this.aiEnabled && this.aware) {
        this.serviceTick(dt);
        this.cbg.tick(dt);
        if (a.state !== "hit" && a.state !== "dead" && !this.skill?.reaction && this.skill?.source !== "intro")
          this.bt.tick(dt);
      } else if (a.state === "move") {
        this.idle();
      }
    } else if (a.alive && a.state !== "skill" && a.state !== "hit") {
      if (this.idleClip && ch.clipName !== this.idleClip) {
        ch.play(this.idleClip, { loop: true, fade: 0.3, rootMotion: false });
      }
    }
    ch.update(dt, _dv2);
    _mv2.set(_dv2.x, 0, _dv2.z);
    ch.setYaw(ch.yaw + _dv2.w);
    _mv2.addScaledVector(this.moveVel, dt);
    if (a.alive && !a.passThrough()) {
      const actors = a.world.actors;
      for (let i = 0;i < actors.length; i++) {
        const other = actors[i];
        if (!a.world.isHostile(a, other) || other.isDecoy || other.passThrough())
          continue;
        blockMove(ch.position, _mv2, other.ch.position, a.capsule.radius + other.capsule.radius);
      }
    }
    a.ctl?.move(ch.position, _mv2, dt);
    if (a.state === "skill") {
      const effs = ch.crossed("effect", _evBuf4);
      for (let i = 0;i < effs.length; i++)
        this.triggerEffect(effs[i].effectId);
    }
    for (let i = 0;i < a.mods.length; i++)
      a.mods[i].update?.(dt, active);
  }
  locomote(dir, speed, facing, dt) {
    const a = this.actor, rel = this.relation(this._rel);
    if (facing === "target")
      this.turnTowards(rel.yawTo, a.stats.turnSpeed, dt);
    else if (speed > 0)
      this.turnTowards(Math.atan2(dir.x, dir.z), a.stats.turnSpeed, dt);
    this.moveVel.copy(dir).setY(0).normalize().multiplyScalar(speed);
    _localVel.copy(this.moveVel).applyAxisAngle(THREE17.Object3D.DEFAULT_UP, -a.ch.yaw);
    const m = facing === "target" ? this.locoLock : this.locoFree;
    if (speed <= 0.05 || !m.update(dt, _localVel.x, _localVel.z))
      this.idle();
    a.state = speed > 0.05 ? "move" : "idle";
  }
  idle() {
    const a = this.actor;
    this.moveVel.set(0, 0, 0);
    if (this.idleClip && a.ch.clipName !== this.idleClip) {
      a.ch.play(this.idleClip, { loop: true, fade: 0.35, rootMotion: false });
      this.locoFree.reset();
      this.locoLock.reset();
    }
    if (a.state === "move")
      a.state = "idle";
  }
  runSpeed(kind) {
    const ms = this.actor.stats.moveSpeed;
    if (kind === "RUN")
      return ms.fast * (this.actor.stats.aiRunSpeedRate ?? 1);
    return ms[kind?.toLowerCase?.()] ?? ms.normal;
  }
  triggerEffect(id) {
    const a = this.actor;
    a.world.audio?.effect(id);
    const e = this.effects[String(id)];
    for (const m of a.mods) {
      if (m.onTriggerEffect?.(id, e) === true)
        return;
    }
    if (!e)
      return;
    switch (e.type) {
      case "AddBuff":
        a.addBuff(e.int[0], e.float?.[0] != null ? e.float[0] / 1000 : undefined);
        break;
      case "RelieveImmobilized": {
        const im = a.getState("immobilized");
        if (im)
          im.relieve("boss");
        break;
      }
      case "ForceLockTarget": {
        const target = this.foe;
        if (target) {
          _to.subVectors(target.ch.position, a.ch.position);
          a.ch.setYaw(Math.atan2(_to.x, _to.z));
        }
        break;
      }
      case "SwitchBullet":
        a.world.projectiles?.switchBullets(e.int[3], e.int[0]);
        break;
      default:
        this.log({ ev: "effect", id: String(id), type: e.type });
    }
  }
  resolveHits() {
    const a = this.actor, world = a.world;
    if (!a.alive || a.state !== "skill" || a.hasState("immobilized"))
      return;
    const actors = world.actors;
    for (let i = 0;i < actors.length; i++) {
      const target = actors[i];
      if (!world.isHostile(a, target))
        continue;
      const hits = a.hitter.test(target.hurtCapsule(), target.id);
      for (let hi = 0;hi < hits.length; hi++) {
        const h = hits[hi];
        const ids = h.event.effectIds || h.event.effects || [h.event.id];
        for (let ei = 0;ei < ids.length; ei++) {
          const id = ids[ei];
          const e = this.effects[String(id)];
          if (!e)
            continue;
          if (e.type === "damage") {
            const dealt = target.receiveHit(a, e, h.point, { effectId: id });
            if ((typeof dealt === "number" ? dealt : dealt?.damage) > 0) {
              world.vfx?.hit(a.hitVfxKind, h.point);
              world.audio?.hit(a, target, h);
            }
          } else if (e.type === "TimeScale") {
            this.log({ ev: "targetSlowTime", target: target.id });
          } else if (e.type === "AddBuff") {
            this.log({ ev: "targetBuff", target: target.id, buff: e.int?.[0] });
          }
        }
      }
    }
  }
  receiveHit(attacker, e, point, info = {}) {
    const a = this.actor, world = a.world;
    this.becomeAware("hit");
    if (this.aiData.hitResetsWatchTime)
      this.watchTime = 0;
    const stiff = (e.hitWeight ?? 0) - (a.stats.tenacity ?? 0);
    const ctx = { attacker, effect: e, point, info, stiff, dmgDefAdd: 0, handled: false, result: null };
    for (const m of a.mods) {
      m.beforeReceiveHit?.(ctx);
      if (ctx.handled)
        return ctx.result;
    }
    const im = a.getState("immobilized");
    const dmgDefAdd = ctx.dmgDefAdd + (im?.dmgDefAdd ?? 0);
    const victim = dmgDefAdd ? { stats: { ...a.stats, dmgDef: (a.stats.dmgDef ?? 0) + dmgDefAdd }, maxHp: a.maxHp, isPlayer: false } : a;
    const res = computeDamage(world.damageModel, attacker.stats, victim, e);
    a.hp = Math.max(0, a.hp - res.damage);
    world.events.emit("combat:damage", {
      attacker,
      victim: a,
      damage: res.damage,
      crit: res.crit,
      point: point || a.lockPoint(),
      kind: res.crit ? "crit" : "",
      info
    });
    this.log({
      ev: "bossHit",
      actor: a.id,
      dmg: res.damage,
      crit: res.crit,
      hp: a.hp,
      effect: info.effectId,
      clip: attacker.ch?.clipName,
      immobilized: !!im
    });
    const out = { damage: res.damage, crit: res.crit };
    if (a.hp <= 0) {
      this.die(stiff, attacker);
      return out;
    }
    if (im) {
      if (im.onHit(res.damage, stiff, attacker) === "break")
        this.breakImmobilized(stiff, attacker, im);
      return out;
    }
    const w = a.superArmorWindow();
    if (w) {
      if (!a.armor.has(w.i))
        a.armor.set(w.i, a.superArmorValue(w.e));
      const left = a.armor.get(w.i);
      if (left > 0) {
        const now = left - (e.armorBreak ?? 0);
        a.armor.set(w.i, now);
        if (now > 0 || !(e.armorBreak > 0))
          return out;
        this.log({ ev: "superArmorBroken", level: w.e.level });
        return out;
      }
    }
    this.react(stiff, attacker, a.stiffConfig());
    return out;
  }
  sectorClip(levelCfg, attacker) {
    const a = this.actor;
    const v = _to.subVectors(attacker.ch.position, a.ch.position);
    const rel = wrapAngle(Math.atan2(v.x, v.z) - a.ch.yaw);
    const c = levelCfg.clips;
    let key = "F";
    if (levelCfg.sectors === "FourDir") {
      const ang = Math.abs(rel);
      key = ang <= Math.PI / 4 ? "F" : ang >= 3 * Math.PI / 4 ? "B" : rel > 0 ? "L" : "R";
    } else if (levelCfg.sectors === "ForwardAndBackward") {
      key = Math.abs(rel) <= Math.PI / 2 ? "F" : "B";
    }
    if (levelCfg.rotateToAttacker)
      a.ch.setYaw(Math.atan2(v.x, v.z));
    return c[key] || c.F || Object.values(c)[0];
  }
  react(stiff, attacker, config = this.actor.stiffConfig()) {
    const a = this.actor;
    const lv = a.d.poise?.hitReactions?.[config]?.levels?.[String(stiff)];
    if (!lv)
      return;
    const clip = this.sectorClip(lv, attacker);
    if (!clip || !a.ch.has(clip))
      return;
    if (this.bt.task)
      this.bt.abortTask();
    a.state = "hit";
    this.skill = null;
    a.armor.clear();
    a.hitter.reset();
    this.log({ ev: "bossReact", actor: a.id, clip, stiff, config });
    this.skill = { id: "react", data: {}, clip, reaction: true, stiff };
    a.state = "skill";
    a.ch.play(clip, { fade: 0.08, loop: false, onEnd: () => this.onSkillEnd("react") });
  }
  breakImmobilized(stiff, attacker, im) {
    const a = this.actor;
    im.relieve("break");
    if (im.noBreakAnim)
      return;
    const config = a.stiffConfig();
    const lv = a.d.poise?.hitReactions?.[config]?.levels || {};
    const s = lv[String(stiff)] ? stiff : Math.min(...Object.keys(lv).map(Number));
    if (Number.isFinite(s))
      this.react(s, attacker, config);
  }
  die(stiff, attacker) {
    const a = this.actor;
    if (this.bt.task) {
      this.bt.task.abort();
      this.bt.reset();
    }
    a.getState("immobilized")?.relieve?.("dead");
    const D = a.d.poise?.death;
    if (D?.levels) {
      const lv = D.levels[String(stiff)] || D.levels[String(Math.min(...Object.keys(D.levels).map(Number)))];
      const clip = this.sectorClip(lv, attacker || this.opponent);
      a.ch.play(clip, { fade: 0.15, loop: false, rootMotion: true });
      this.log({ ev: "bossDeath", actor: a.id, clip });
    }
    a.state = "dead";
    this.skill = null;
    if (this.cfg.deathToast) {
      a.world.events.emit("toast", { text: this.cfg.deathToast, duration: 2.5 });
    }
    a.world.events.emit("actor:dead", { actor: a, attacker, stiff });
  }
  onKilledTarget() {
    this.cbg.onKilledTarget();
  }
  forceSkill(id) {
    return this.cast(id, null, "debug");
  }
}
// packages/action-3d/CombatWorld.js
import * as THREE18 from "three";
class CombatWorld {
  constructor({ engine, stage, camera, collision, arenaJson }) {
    this.engine = engine;
    this.events = engine.events;
    this.timeScale = engine.timeScale;
    this.input = engine.input;
    this.assets = engine.assets;
    this.stage = stage;
    this.camera = camera;
    this.collision = collision;
    this.arena = arenaJson;
    this.actors = [];
    this.player = null;
    this.boss = null;
    this.damageModel = null;
    this.superArmorLevels = null;
    this.projectiles = new ProjectileSystem(this);
    this.materialFx = new MaterialFx;
    this.vfx = null;
    this.audio = null;
    this.simTime = 0;
    this.fighting = false;
    this.state = "ready";
    this._stepActors = [];
    this._sepActors = [];
    this._mouse = { dx: 0, dy: 0 };
    this._lockPos = new THREE18.Vector3;
    this._hudPayload = { world: this, player: null, boss: null, lockPos: null };
  }
  log(entry) {
    this.engine.debug.record(entry);
  }
  addActor(actor, { role = null, addToScene = true } = {}) {
    if (!this.actors.includes(actor))
      this.actors.push(actor);
    if (addToScene && actor.ch?.root && !actor.ch.root.parent) {
      this.stage.scene.add(actor.ch.root);
    }
    if (role === "player" || actor.isPlayer)
      this.player = actor;
    if (role === "boss")
      this.boss = actor;
    return actor;
  }
  removeActor(actor) {
    actor._removed = true;
    const i = this.actors.indexOf(actor);
    if (i >= 0)
      this.actors.splice(i, 1);
    if (actor.ch?.root?.parent)
      actor.ch.root.parent.remove(actor.ch.root);
    this.materialFx.unregisterActor(actor);
    if (this.boss === actor)
      this.boss = this.actors.find((a) => a.team === "enemy" && a.alive) || null;
  }
  isHostile(actor, other) {
    return other !== actor && other.team !== actor.team && other.team !== "neutral" && other.alive;
  }
  getHostiles(actor, out = null) {
    const res = out || [];
    res.length = 0;
    const actors = this.actors;
    for (let i = 0;i < actors.length; i++) {
      const other = actors[i];
      if (this.isHostile(actor, other))
        res.push(other);
    }
    return res;
  }
  getPrimaryTarget(actor) {
    const actors = this.actors;
    let best = null;
    let bestTaunt = -Infinity;
    let bestDist = Infinity;
    const p = actor.ch.position;
    for (let i = 0;i < actors.length; i++) {
      const h = actors[i];
      if (!this.isHostile(actor, h))
        continue;
      const t = h.taunt ?? 0;
      const d = Math.hypot(h.ch.position.x - p.x, h.ch.position.z - p.z);
      if (t > bestTaunt || t === bestTaunt && d < bestDist) {
        best = h;
        bestTaunt = t;
        bestDist = d;
      }
    }
    return best;
  }
  _snapshotActors() {
    const snap = this._stepActors;
    const src = this.actors;
    snap.length = src.length;
    for (let i = 0;i < src.length; i++)
      snap[i] = src[i];
    return snap;
  }
  resetSubsystems() {
    this.projectiles.reset();
    this.vfx?.clear();
    this.materialFx.clear();
    this.audio?.reset();
    this.timeScale.reset();
    this.simTime = 0;
  }
  step(dt, state) {
    this.state = state;
    this.simTime += dt;
    const fighting = this.fighting = state === "fight";
    if (this.input.wasPressed("Backquote") && this.collision?.mesh) {
      this.collision.mesh.visible = !this.collision.mesh.visible;
    }
    let snap = this._snapshotActors();
    for (let i = 0;i < snap.length; i++) {
      const actor = snap[i];
      if (actor.team === "player")
        actor.update(dt, fighting);
    }
    const ff = this.arena?.markers?.forceFightBox;
    if (fighting && this.player && ff && pointInBoxMarker(ff, this.player.ch.position)) {
      const actors = this.actors;
      for (let i = 0;i < actors.length; i++) {
        const enemy = actors[i];
        if (enemy.team === "enemy" && enemy.brain && !enemy.brain.aware) {
          enemy.brain.becomeAware("forceFightBox");
        }
      }
    }
    snap = this._snapshotActors();
    for (let i = 0;i < snap.length; i++) {
      const actor = snap[i];
      if (actor.team !== "player") {
        actor.update(dt, fighting || state === "victory");
      }
    }
    this.projectiles.update(dt);
    this.vfx?.update(dt);
    this.materialFx.update(dt);
    if (fighting) {
      snap = this._snapshotActors();
      for (let i = 0;i < snap.length; i++)
        snap[i].resolveHits();
    }
    this._stepActors.length = 0;
    this.separateActors();
    const mouse = this.input.takeMouse(this._mouse);
    if (this.player) {
      const pb = this.player.brain;
      const lockActor = pb?.lockOn && pb.lockTarget?.canBeLocked() ? pb.lockTarget : null;
      const lockPos = lockActor ? lockActor.lockPoint(this._lockPos) : null;
      this.camera.update(dt, this.player.ch.position, mouse, lockPos);
      this.vfx?.applyShake(this.stage.camera);
      this.stage.followSun(this.player.ch.position);
      this._hudPayload.player = this.player;
      this._hudPayload.boss = this.boss;
      this._hudPayload.lockPos = lockPos;
      this.events.emit("frame:hud", this._hudPayload);
    }
    this.audio?.update(dt);
  }
  separateActors() {
    const list = this._sepActors;
    list.length = 0;
    const actors = this.actors;
    for (let i = 0;i < actors.length; i++) {
      const a = actors[i];
      if (a.alive && !a.isDecoy && !a.passThrough() && a.ctl)
        list.push(a);
    }
    for (let i = 0;i < list.length; i++) {
      for (let j = i + 1;j < list.length; j++) {
        const a = list[i], b = list[j];
        const pa = a.ch.position, pb = b.ch.position;
        const dx = pa.x - pb.x, dz = pa.z - pb.z;
        const d = Math.hypot(dx, dz);
        const min = a.ctl.radius + b.ctl.radius;
        if (d < min && d > 0.0001) {
          const push = min - d;
          if (a.isPlayer && !b.isPlayer) {
            pa.x += dx / d * push;
            pa.z += dz / d * push;
          } else if (b.isPlayer && !a.isPlayer) {
            pb.x -= dx / d * push;
            pb.z -= dz / d * push;
          } else {
            pa.x += dx / d * push * 0.5;
            pa.z += dz / d * push * 0.5;
            pb.x -= dx / d * push * 0.5;
            pb.z -= dz / d * push * 0.5;
          }
        }
      }
    }
    list.length = 0;
  }
}
// packages/action-3d/Action3DEngine.js
import * as THREE19 from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
class Action3DEngine {
  constructor({
    container,
    assetBaseUrl = "",
    touch = detectTouchMode(),
    touchOptions = {},
    stageOptions = {},
    inputOptions = {},
    debugAliases = []
  } = {}) {
    this.touchEnabled = !!touch;
    this.events = new EventBus;
    this.timeScale = new TimeScaleStack;
    this.catalog = new Catalog;
    this.debug = new DebugBridge({ aliases: debugAliases });
    this.debug.install();
    this.stage = new Stage(container, { mobile: this.touchEnabled, ...stageOptions });
    this.input = new Input(this.stage.dom, inputOptions);
    this.touch = this.touchEnabled ? new TouchOverlay(this.input, touchOptions) : null;
    this.gltfLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    this.assets = new AssetManager({
      baseUrl: assetBaseUrl,
      onUrlModifier: (fn) => THREE19.DefaultLoadingManager.setURLModifier(fn),
      decoders: {
        glb: async (bytes, entry) => {
          await MeshoptDecoder.ready;
          const dir = entry.path.replace(/[^/]+$/, "");
          return this.gltfLoader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), dir);
        },
        collision: async (bytes) => {
          await MeshoptDecoder.ready;
          return parseCollisionBinary(bytes, MeshoptDecoder);
        },
        texture: async (bytes, entry) => {
          if (typeof Blob === "undefined" || typeof createImageBitmap !== "function") {
            return { isTexture: true, image: bytes, userData: { path: entry.path } };
          }
          const ext = entry.path.split(".").pop()?.toLowerCase() || "";
          const mime = ext === "webp" ? "image/webp" : ext === "jpg" || ext === "jpeg" ? "image/jpeg" : "image/png";
          const bmp = await createImageBitmap(new Blob([bytes], { type: mime }), { imageOrientation: "none", premultiplyAlpha: "none" });
          const tex = new THREE19.Texture(bmp);
          tex.flipY = entry.flipY ?? false;
          tex.wrapS = entry.repeat ? THREE19.RepeatWrapping : THREE19.ClampToEdgeWrapping;
          tex.wrapT = entry.repeat ? THREE19.RepeatWrapping : THREE19.ClampToEdgeWrapping;
          if (entry.srgb)
            tex.colorSpace = THREE19.SRGBColorSpace;
          if (entry.mipmaps === false) {
            tex.generateMipmaps = false;
            tex.minFilter = THREE19.LinearFilter;
          }
          tex.needsUpdate = true;
          return tex;
        }
      }
    });
    this.world = null;
    this.camera = null;
    this.coach = null;
    this.coachOverlay = null;
    this.state = "loading";
    this.paused = false;
    if (THREE19.Timer) {
      const timer = new THREE19.Timer;
      timer.running = false;
      timer.start = () => {
        timer.reset();
        timer.running = true;
      };
      timer.stop = () => {
        timer.running = false;
      };
      this.clock = timer;
      this._useTimer = true;
    } else {
      this.clock = new THREE19.Clock(false);
      this._useTimer = false;
    }
    this._frameRing = new Float64Array(120);
    this._frameIdx = 0;
    this._frameCount = 0;
    this._frameSum = 0;
    this.lastFrame = null;
    this.fpsTick = 0;
    this._running = false;
    this._endTimers = [];
    this._fpsEvent = { fps: 0 };
    this.debug.setClock(() => this.world?.simTime ?? 0);
  }
  createWorld({
    arenaJson,
    arenaGltf,
    collisionGeometry,
    playerHeight = 1.8,
    rvtTexture = null,
    topLayerTexture = null,
    skyDomeTexture = null,
    rvtOptions = null
  }) {
    this.stage.setupEnvironment(arenaJson, { skyDomeTexture });
    const occluders = this.stage.mountArenaMesh(arenaGltf.scene, arenaJson);
    if (rvtTexture || topLayerTexture) {
      this.stage.applyArenaRvtBlending(arenaGltf.scene, arenaJson?.rvt, {
        rvtTexture,
        topLayerTexture,
        ...rvtOptions || {}
      });
    }
    const collision = new CollisionWorld(collisionGeometry, arenaJson);
    this.stage.scene.add(collision.mesh);
    this.camera = new OrbitCamera(this.stage.camera, collision, occluders);
    this.camera.height = Math.max(1.2, playerHeight * 0.85);
    this.world = new CombatWorld({
      engine: this,
      stage: this.stage,
      camera: this.camera,
      collision,
      arenaJson
    });
    this.events.on("actor:dead", ({ actor }) => {
      if (this.state !== "fight")
        return;
      if (actor === this.world.boss) {
        this.state = "victory";
        this.events.emit("fight:end", { result: "victory", actor });
        this._scheduleEnd("victory", 2500);
      } else if (actor === this.world.player) {
        this.world.boss?.brain?.onKilledTarget?.();
        this.state = "defeat";
        this.events.emit("fight:end", { result: "defeat", actor });
        this._scheduleEnd("defeat", 2200);
      }
    });
    return this.world;
  }
  _scheduleEnd(result, delayMs) {
    const id = setTimeout(() => {
      this.events.emit("fight:endscreen", { result });
      document.exitPointerLock?.();
    }, delayMs);
    this._endTimers.push(id);
  }
  clearEndTimers() {
    for (const id of this._endTimers)
      clearTimeout(id);
    this._endTimers.length = 0;
  }
  attachCoach(coach, overlay = null) {
    this.coach = coach;
    this.coachOverlay = overlay;
    this.timeScale.setProvider("coach", (rawDt) => coach.timeScale(rawDt));
    this.input.subscribe((code, isDown) => coach.onKey(code, isDown));
    return coach;
  }
  registerWarmUpVariant(variant) {
    return this.stage.registerWarmUpVariant(variant);
  }
  async warmUp(opts = {}) {
    const vfxObjects = this.world?.vfx?.getWarmUpObjects?.() || [];
    const extraObjects = opts.extraObjects?.length ? [...vfxObjects, ...opts.extraObjects] : vfxObjects;
    return this.stage.warmUp({ ...opts, extraObjects });
  }
  setState(next) {
    this.state = next;
    this.events.emit("engine:state", { state: next });
  }
  _recordFrameMs(ms) {
    const ring = this._frameRing;
    if (this._frameCount === ring.length) {
      this._frameSum -= ring[this._frameIdx];
    } else {
      this._frameCount++;
    }
    ring[this._frameIdx] = ms;
    this._frameSum += ms;
    this._frameIdx = (this._frameIdx + 1) % ring.length;
  }
  fps() {
    if (!this._frameCount || this._frameSum <= 0)
      return 0;
    return 1000 * this._frameCount / this._frameSum;
  }
  startLoop() {
    if (this._running)
      return;
    this._running = true;
    const tick = () => {
      if (!this._running)
        return;
      requestAnimationFrame(tick);
      const now = performance.now();
      if (this.lastFrame != null) {
        this._recordFrameMs(now - this.lastFrame);
      }
      this.lastFrame = now;
      if (this.state === "loading" || this.paused || this.touch?.portrait && this.state !== "ready") {
        return;
      }
      let rawDt = 1 / 60;
      if (this._useTimer) {
        this.clock.update(now);
        const d = this.clock.getDelta();
        rawDt = Math.min(d > 0 ? d : 1 / 60, 1 / 20);
      } else {
        rawDt = Math.min(this.clock.running ? this.clock.getDelta() : 1 / 60, 1 / 20);
      }
      if (this.state !== "ready" && this.world) {
        const globalScale = this.timeScale.evaluateGlobal(rawDt);
        const simDt = rawDt * globalScale;
        this.world.step(simDt, this.state);
        this.coach?.update(simDt, rawDt);
        this.coachOverlay?.render();
        this.input.endFrame();
      }
      this.stage.render();
      if ((this.fpsTick = (this.fpsTick + 1) % 30) === 0) {
        this._fpsEvent.fps = this.fps();
        this.events.emit("engine:fps", this._fpsEvent);
      }
    };
    requestAnimationFrame(tick);
  }
  stopLoop() {
    this._running = false;
  }
}
// packages/action-3d/ChunkStreamer.js
class ChunkStreamer {
  constructor({
    chunks = [],
    macroChunk = null,
    activeDist = 135,
    midDist = 205,
    hideDist = 250,
    urgentDist = 105,
    maxLoaded = 9,
    maxFetches = 2,
    checkIntervalMs = 220,
    frameBudgetMs = 3.5,
    urgentBudgetMs = 7.5,
    minBatch = 2,
    urgentMinBatch = 5,
    loadChunk,
    onChunkVisibility,
    onEvictChunk,
    onStats
  } = {}) {
    this.chunks = chunks;
    this.macroChunk = macroChunk;
    this.activeDist = activeDist;
    this.midDist = midDist;
    this.hideDist = hideDist;
    this.urgentDist = urgentDist;
    this.maxLoaded = maxLoaded;
    this.maxFetches = maxFetches;
    this.checkIntervalMs = checkIntervalMs;
    this.frameBudgetMs = frameBudgetMs;
    this.urgentBudgetMs = urgentBudgetMs;
    this.minBatch = minBatch;
    this.urgentMinBatch = urgentMinBatch;
    this.loadChunk = loadChunk || (async () => []);
    this.onChunkVisibility = onChunkVisibility || null;
    this.onEvictChunk = onEvictChunk || null;
    this.onChunkReady = null;
    this.onStats = onStats || null;
    this.loaded = new Map;
    this.commitQueue = [];
    this.activeFetches = 0;
    this.lastCheckTime = -Infinity;
    this.coreReady = false;
    this.primaryChunkId = null;
  }
  enqueueCommit(chunkId, fn, urgent = false) {
    fn.chunkId = chunkId;
    fn.urgent = !!urgent;
    if (urgent)
      this.commitQueue.unshift(fn);
    else
      this.commitQueue.push(fn);
  }
  cancelCommits(chunkId) {
    for (let i = this.commitQueue.length - 1;i >= 0; i--) {
      if (this.commitQueue[i].chunkId === chunkId) {
        this.commitQueue.splice(i, 1);
      }
    }
  }
  drainCommits(nowFn = () => performance.now()) {
    if (this.commitQueue.length === 0)
      return 0;
    const t0 = nowFn();
    const isUrgent = !this.coreReady || !!this.commitQueue[0]?.urgent;
    const minB = isUrgent ? this.urgentMinBatch : this.minBatch;
    const budget = isUrgent ? this.urgentBudgetMs : this.frameBudgetMs;
    let count = 0;
    while (this.commitQueue.length > 0 && (count < minB || nowFn() - t0 < budget)) {
      const fn = this.commitQueue.shift();
      fn?.();
      count++;
    }
    this.onStats?.(this);
    return count;
  }
  async _startChunk(meta, urgent = false) {
    if (this.loaded.has(meta.id))
      return this.loaded.get(meta.id);
    const rec = {
      id: meta.id,
      cx: meta.cx ?? 0,
      cz: meta.cz ?? 0,
      center: meta.center || [0, 0],
      file: meta.file,
      state: "loading",
      data: null,
      lastUsed: typeof performance !== "undefined" ? performance.now() : 0,
      visible: true,
      detailVisible: true
    };
    this.loaded.set(meta.id, rec);
    this.activeFetches++;
    try {
      let allDone = false;
      await this.loadChunk(rec, {
        urgent,
        enqueue: (fn, isUrg = urgent) => this.enqueueCommit(rec.id, fn, isUrg),
        markReady: () => {
          if (rec.state === "evicted" || allDone)
            return;
          allDone = true;
          rec.state = "ready";
          this._checkCoreReady();
          this.onStats?.(this);
          this.onChunkReady?.(rec);
        }
      });
    } catch (err) {
      if (rec.state !== "evicted")
        rec.state = "error";
      console.warn?.("[3a/ChunkStreamer] loadChunk error:", meta.id, err);
    } finally {
      this.activeFetches = Math.max(0, this.activeFetches - 1);
    }
    return rec;
  }
  _checkCoreReady() {
    if (this.coreReady)
      return;
    const macroOk = !this.macroChunk || this.loaded.get("macro")?.state === "ready";
    const spawnOk = this.loaded.get(this.primaryChunkId)?.state === "ready" || !this.primaryChunkId && Array.from(this.loaded.values()).some((r) => r.id !== "macro" && r.state === "ready");
    if (macroOk && spawnOk) {
      this.coreReady = true;
    }
  }
  evict(chunkId) {
    if (chunkId === "macro")
      return false;
    const rec = this.loaded.get(chunkId);
    if (!rec)
      return false;
    rec.state = "evicted";
    this.cancelCommits(chunkId);
    this.onEvictChunk?.(rec);
    this.loaded.delete(chunkId);
    this.onStats?.(this);
    return true;
  }
  async bootstrap(focusX = 0, focusZ = 0) {
    const jobs = [];
    if (this.macroChunk) {
      jobs.push(this._startChunk({ id: "macro", cx: 0, cz: 0, center: [0, 0], file: this.macroChunk }, true));
    }
    if (this.chunks.length > 0) {
      let best = this.chunks[0];
      let bestD = Infinity;
      for (let i = 0;i < this.chunks.length; i++) {
        const c = this.chunks[i];
        const d = Math.hypot(c.center[0] - focusX, c.center[1] - focusZ);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      this.primaryChunkId = best.id;
      jobs.push(this._startChunk(best, true));
    }
    await Promise.all(jobs);
  }
  update(now, focusX, focusZ, force = false) {
    if (!force && (!this.coreReady || now - this.lastCheckTime < this.checkIntervalMs))
      return;
    this.lastCheckTime = now;
    const sorted = this.chunks.map((c) => ({ c, dist: Math.hypot(c.center[0] - focusX, c.center[1] - focusZ) })).sort((a, b) => a.dist - b.dist);
    for (let i = 0;i < sorted.length; i++) {
      const { c, dist } = sorted[i];
      if (dist > this.hideDist && this.loaded.has(c.id) && this.loaded.size > 4) {
        this.evict(c.id);
      }
    }
    for (let i = 0;i < sorted.length; i++) {
      const { c, dist } = sorted[i];
      const rec = this.loaded.get(c.id);
      if (dist <= this.midDist) {
        const urgent = dist <= this.urgentDist;
        const fetchCap = urgent ? this.maxFetches + 3 : this.maxFetches;
        if (!rec && this.activeFetches < fetchCap && (urgent || this.commitQueue.length < 64)) {
          this._startChunk(c, urgent);
        } else if (rec) {
          rec.lastUsed = now;
          rec.visible = true;
          rec.detailVisible = dist <= this.activeDist;
          this.onChunkVisibility?.(rec, true, rec.detailVisible);
        }
      } else if (rec) {
        const visible = dist <= this.hideDist;
        rec.visible = visible;
        rec.detailVisible = false;
        this.onChunkVisibility?.(rec, visible, false);
      }
    }
    if (this.loaded.size > this.maxLoaded) {
      const candidates = Array.from(this.loaded.values()).filter((r) => r.id !== "macro").map((r) => ({ r, dist: Math.hypot(r.center[0] - focusX, r.center[1] - focusZ) })).filter((x) => x.dist > this.midDist).sort((a, b) => b.dist - a.dist);
      while (this.loaded.size > this.maxLoaded && candidates.length > 0) {
        this.evict(candidates.shift().r.id);
      }
    }
    this.onStats?.(this);
  }
}
// packages/action-3d/ObbSpatialGrid.js
import * as THREE20 from "three";
var _box2 = new THREE20.Box3;
var _localBox = new THREE20.Box3;
var _mat = new THREE20.Matrix4;
var _pos = new THREE20.Vector3;
var _quat = new THREE20.Quaternion;
var _scale = new THREE20.Vector3;
var _centerLocal = new THREE20.Vector3;
var _centerWorld = new THREE20.Vector3;
var _axisX = new THREE20.Vector3;
var _axisY = new THREE20.Vector3;
var _axisZ = new THREE20.Vector3;
var _push = new THREE20.Vector2;

class ObbSpatialGrid {
  constructor({ cellSize = 4 } = {}) {
    this.cellSize = cellSize;
    this.grid = new Map;
    this._seen = new Set;
  }
  get size() {
    return this.grid.size;
  }
  values() {
    return this.grid.values();
  }
  entries() {
    return this.grid.entries();
  }
  clear() {
    this.grid.clear();
  }
  evictChunk(chunkId) {
    for (const [key, list] of this.grid.entries()) {
      for (let i = list.length - 1;i >= 0; i--) {
        if (list[i].chunkId === chunkId)
          list.splice(i, 1);
      }
      if (list.length === 0)
        this.grid.delete(key);
    }
  }
  registerInstances({ bMin, bMax, items, category = "building", chunkId = "macro", maxSpan = 68, isWallFn = null }) {
    _localBox.min.set(bMin[0], bMin[1], bMin[2]);
    _localBox.max.set(bMax[0], bMax[1], bMax[2]);
    const lSizeX = bMax[0] - bMin[0];
    const lSizeZ = bMax[2] - bMin[2];
    _centerLocal.set((bMin[0] + bMax[0]) * 0.5, (bMin[1] + bMax[1]) * 0.5, (bMin[2] + bMax[2]) * 0.5);
    const cs = this.cellSize;
    for (let i = 0;i < items.length; i++) {
      const it = items[i];
      _pos.set(it.p[0], it.p[1], it.p[2]);
      _quat.set(it.q[0], it.q[1], it.q[2], it.q[3]).normalize();
      _scale.set(it.s[0], it.s[1], it.s[2]);
      _mat.compose(_pos, _quat, _scale);
      _box2.copy(_localBox).applyMatrix4(_mat);
      const sx = _box2.max.x - _box2.min.x;
      const sy = _box2.max.y - _box2.min.y;
      const sz = _box2.max.z - _box2.min.z;
      if (sx > maxSpan || sz > maxSpan)
        continue;
      _axisY.set(0, 1, 0).applyQuaternion(_quat);
      const upright = Math.abs(_axisY.y) > 0.94;
      let useObb = false;
      let ux = 1, uz = 0, vx = 0, vz = 1, hx = sx * 0.5, hz = sz * 0.5;
      _centerWorld.copy(_centerLocal).multiply(_scale).applyQuaternion(_quat).add(_pos);
      if (upright) {
        _axisX.set(1, 0, 0).applyQuaternion(_quat);
        _axisZ.set(0, 0, 1).applyQuaternion(_quat);
        const lenX = Math.hypot(_axisX.x, _axisX.z);
        const lenZ = Math.hypot(_axisZ.x, _axisZ.z);
        if (lenX > 0.92 && lenZ > 0.92) {
          useObb = true;
          ux = _axisX.x / lenX;
          uz = _axisX.z / lenX;
          vx = _axisZ.x / lenZ;
          vz = _axisZ.z / lenZ;
          hx = Math.max(0.06, Math.abs(lSizeX * it.s[0]) * 0.5);
          hz = Math.max(0.06, Math.abs(lSizeZ * it.s[2]) * 0.5);
        }
      }
      const isWall = isWallFn ? isWallFn({ category, sx, sy, sz, hx, hz }) : category === "building" && sy > 0.62 || (category === "lego_prop" || category === "scenery") && sy > 0.72 && (hx > 0.28 || hz > 0.28);
      const entry = {
        chunkId,
        minX: _box2.min.x,
        minY: _box2.min.y,
        minZ: _box2.min.z,
        maxX: _box2.max.x,
        maxY: _box2.max.y,
        maxZ: _box2.max.z,
        useObb,
        cx: _centerWorld.x,
        cz: _centerWorld.z,
        ux,
        uz,
        vx,
        vz,
        hx,
        hz,
        cat: category,
        isWall
      };
      const gx0 = Math.floor(entry.minX / cs);
      const gx1 = Math.floor(entry.maxX / cs);
      const gz0 = Math.floor(entry.minZ / cs);
      const gz1 = Math.floor(entry.maxZ / cs);
      for (let gx = gx0;gx <= gx1; gx++) {
        for (let gz = gz0;gz <= gz1; gz++) {
          const key = `${gx},${gz}`;
          let list = this.grid.get(key);
          if (!list) {
            list = [];
            this.grid.set(key, list);
          }
          list.push(entry);
        }
      }
    }
  }
  pointTouchesFootprint(b, x, z, pad = 0.14) {
    if (x < b.minX - pad || x > b.maxX + pad || z < b.minZ - pad || z > b.maxZ + pad)
      return false;
    if (!b.useObb)
      return true;
    const dx = x - b.cx;
    const dz = z - b.cz;
    const lx = Math.abs(dx * b.ux + dz * b.uz);
    const lz = Math.abs(dx * b.vx + dz * b.vz);
    return lx <= b.hx + pad && lz <= b.hz + pad;
  }
  sampleGroundHeight(x, curY, z, stepUpMax = 0.78, floorFallback = -0.05) {
    let bestY = floorFallback;
    const cs = this.cellSize;
    const gx = Math.floor(x / cs);
    const gz = Math.floor(z / cs);
    for (let ox = -1;ox <= 1; ox++) {
      for (let oz = -1;oz <= 1; oz++) {
        const list = this.grid.get(`${gx + ox},${gz + oz}`);
        if (!list)
          continue;
        for (let i = 0;i < list.length; i++) {
          const b = list[i];
          if (b.maxY <= bestY || b.maxY > curY + stepUpMax)
            continue;
          if (this.pointTouchesFootprint(b, x, z, 0.16)) {
            bestY = b.maxY;
          }
        }
      }
    }
    return bestY;
  }
  computeCirclePush(b, px, pz, r, outPush) {
    if (px + r <= b.minX || px - r >= b.maxX || pz + r <= b.minZ || pz - r >= b.maxZ)
      return false;
    if (b.useObb) {
      const dx = px - b.cx;
      const dz = pz - b.cz;
      const lx = dx * b.ux + dz * b.uz;
      const lz = dx * b.vx + dz * b.vz;
      if (Math.abs(lx) >= b.hx + r || Math.abs(lz) >= b.hz + r)
        return false;
      const clx2 = THREE20.MathUtils.clamp(lx, -b.hx, b.hx);
      const clz2 = THREE20.MathUtils.clamp(lz, -b.hz, b.hz);
      const diffX2 = lx - clx2;
      const diffZ2 = lz - clz2;
      const distSq2 = diffX2 * diffX2 + diffZ2 * diffZ2;
      if (distSq2 >= r * r)
        return false;
      let pushLx = 0, pushLz = 0;
      if (distSq2 > 0.000001) {
        const dist = Math.sqrt(distSq2);
        const pen = r - dist;
        pushLx = diffX2 / dist * pen;
        pushLz = diffZ2 / dist * pen;
      } else {
        const penX = b.hx - Math.abs(lx) + r;
        const penZ = b.hz - Math.abs(lz) + r;
        if (penX < penZ)
          pushLx = (lx >= 0 ? 1 : -1) * penX;
        else
          pushLz = (lz >= 0 ? 1 : -1) * penZ;
      }
      outPush.x = pushLx * b.ux + pushLz * b.vx;
      outPush.y = pushLx * b.uz + pushLz * b.vz;
      return true;
    }
    const clx = THREE20.MathUtils.clamp(px, b.minX, b.maxX);
    const clz = THREE20.MathUtils.clamp(pz, b.minZ, b.maxZ);
    const diffX = px - clx;
    const diffZ = pz - clz;
    const distSq = diffX * diffX + diffZ * diffZ;
    if (distSq >= r * r)
      return false;
    if (distSq > 0.000001) {
      const dist = Math.sqrt(distSq);
      const pen = r - dist;
      outPush.x = diffX / dist * pen;
      outPush.y = diffZ / dist * pen;
    } else {
      const cx = (b.minX + b.maxX) * 0.5;
      const cz = (b.minZ + b.maxZ) * 0.5;
      const hx = (b.maxX - b.minX) * 0.5;
      const hz = (b.maxZ - b.minZ) * 0.5;
      const penX = hx - Math.abs(px - cx) + r;
      const penZ = hz - Math.abs(pz - cz) + r;
      if (penX < penZ) {
        outPush.x = (px >= cx ? 1 : -1) * penX;
        outPush.y = 0;
      } else {
        outPush.x = 0;
        outPush.y = (pz >= cz ? 1 : -1) * penZ;
      }
    }
    return true;
  }
  resolveCapsule(pos, footOffset = 0.72, headOffset = 1.65, r = 0.36, maxIters = 3, outNormal = null) {
    let hitAny = false;
    const footY = pos.y + footOffset;
    const headY = pos.y + headOffset;
    const cs = this.cellSize;
    if (outNormal)
      outNormal.set(0, 0);
    for (let iter = 0;iter < maxIters; iter++) {
      let moved = false;
      this._seen.clear();
      const gx0 = Math.floor((pos.x - r - 0.5) / cs);
      const gx1 = Math.floor((pos.x + r + 0.5) / cs);
      const gz0 = Math.floor((pos.z - r - 0.5) / cs);
      const gz1 = Math.floor((pos.z + r + 0.5) / cs);
      for (let gx = gx0;gx <= gx1; gx++) {
        for (let gz = gz0;gz <= gz1; gz++) {
          const list = this.grid.get(`${gx},${gz}`);
          if (!list)
            continue;
          for (let i = 0;i < list.length; i++) {
            const b = list[i];
            if (!b.isWall || this._seen.has(b))
              continue;
            this._seen.add(b);
            if (b.maxY <= footY || b.minY >= headY)
              continue;
            if (this.computeCirclePush(b, pos.x, pos.z, r, _push)) {
              const pmag = Math.hypot(_push.x, _push.y);
              if (pmag > 0.0001 && pmag < 2.4) {
                pos.x += _push.x;
                pos.z += _push.y;
                if (outNormal) {
                  outNormal.x += _push.x / pmag;
                  outNormal.y += _push.y / pmag;
                }
                hitAny = true;
                moved = true;
              }
            }
          }
        }
      }
      if (!moved)
        break;
    }
    if (hitAny && outNormal && outNormal.lengthSq() > 0.000001)
      outNormal.normalize();
    return hitAny;
  }
  isBlocked(nx, y, nz, r = 0.36, footOffset = 0.72, headOffset = 1.65) {
    const footY = y + footOffset;
    const headY = y + headOffset;
    const cs = this.cellSize;
    const gx0 = Math.floor((nx - r) / cs);
    const gx1 = Math.floor((nx + r) / cs);
    const gz0 = Math.floor((nz - r) / cs);
    const gz1 = Math.floor((nz + r) / cs);
    for (let gx = gx0;gx <= gx1; gx++) {
      for (let gz = gz0;gz <= gz1; gz++) {
        const list = this.grid.get(`${gx},${gz}`);
        if (!list)
          continue;
        for (let i = 0;i < list.length; i++) {
          const b = list[i];
          if (!b.isWall)
            continue;
          if (b.maxY <= footY || b.minY >= headY)
            continue;
          if (this.computeCirclePush(b, nx, nz, r, _push))
            return true;
        }
      }
    }
    return false;
  }
}
// packages/action-3d/GeometryPack.js
import * as THREE21 from "three";
var GEOPACK_MAGIC = 1346847027;
function encodeGeometryPack(meshPrimMap) {
  const indexMeshes = {};
  const chunks = [];
  let cursor = 0;
  const pushAligned = (u8) => {
    const pad = (4 - cursor % 4) % 4;
    if (pad > 0) {
      chunks.push(new Uint8Array(pad));
      cursor += pad;
    }
    const offset = cursor;
    chunks.push(u8);
    cursor += u8.byteLength;
    return [offset, u8.byteLength];
  };
  for (const [meshId, prims] of Object.entries(meshPrimMap)) {
    const outPrims = [];
    for (const p of prims) {
      const geo = p.geometry;
      const posAttr = geo.getAttribute("position");
      if (!posAttr)
        continue;
      const vCount = posAttr.count;
      const posF32 = posAttr.array instanceof Float32Array && !posAttr.isInterleavedBufferAttribute ? posAttr.array : Float32Array.from({ length: vCount * 3 }, (_, k) => posAttr.getComponent(Math.floor(k / 3), k % 3));
      const posRange = pushAligned(new Uint8Array(posF32.buffer, posF32.byteOffset, posF32.byteLength));
      let nrmRange = null;
      const nrmAttr = geo.getAttribute("normal");
      if (nrmAttr) {
        const nrmF32 = nrmAttr.array instanceof Float32Array && !nrmAttr.isInterleavedBufferAttribute ? nrmAttr.array : Float32Array.from({ length: vCount * 3 }, (_, k) => nrmAttr.getComponent(Math.floor(k / 3), k % 3));
        nrmRange = pushAligned(new Uint8Array(nrmF32.buffer, nrmF32.byteOffset, nrmF32.byteLength));
      }
      let uvRange = null;
      const uvAttr = geo.getAttribute("uv");
      if (uvAttr) {
        const uvF32 = uvAttr.array instanceof Float32Array && !uvAttr.isInterleavedBufferAttribute ? uvAttr.array : Float32Array.from({ length: vCount * 2 }, (_, k) => uvAttr.getComponent(Math.floor(k / 2), k % 2));
        uvRange = pushAligned(new Uint8Array(uvF32.buffer, uvF32.byteOffset, uvF32.byteLength));
      }
      let colRange = null;
      const colAttr = geo.getAttribute("color") || geo.getAttribute("_ue_color_0");
      if (colAttr) {
        const colU8 = new Uint8Array(vCount);
        for (let vi = 0;vi < vCount; vi++) {
          const raw = colAttr.getX(vi);
          colU8[vi] = colAttr.normalized || raw <= 1 ? Math.round(raw * 255) : Math.round(raw);
        }
        colRange = pushAligned(colU8);
      }
      let idxRange = null;
      let iCount = 0;
      let i32 = false;
      const idxAttr = geo.getIndex();
      if (idxAttr) {
        iCount = idxAttr.count;
        i32 = vCount > 65535 || idxAttr.array instanceof Uint32Array;
        const idxArr = i32 ? new Uint32Array(iCount) : new Uint16Array(iCount);
        for (let k = 0;k < iCount; k++)
          idxArr[k] = idxAttr.getX(k);
        idxRange = pushAligned(new Uint8Array(idxArr.buffer, idxArr.byteOffset, idxArr.byteLength));
      }
      outPrims.push({
        v: vCount,
        i: iCount,
        i32,
        pos: posRange,
        nrm: nrmRange,
        uv: uvRange,
        col: colRange,
        idx: idxRange,
        mat: p.matName || ""
      });
    }
    indexMeshes[meshId] = outPrims;
  }
  const headerBytes = new TextEncoder().encode(JSON.stringify({ meshes: indexMeshes }));
  const headerPad = (4 - (12 + headerBytes.byteLength) % 4) % 4;
  const payloadStart = 12 + headerBytes.byteLength + headerPad;
  const totalBytes = payloadStart + cursor;
  const out = new Uint8Array(totalBytes);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, GEOPACK_MAGIC, true);
  dv.setUint32(4, 1, true);
  dv.setUint32(8, headerBytes.byteLength, true);
  out.set(headerBytes, 12);
  let writePos = payloadStart;
  for (const c of chunks) {
    out.set(c, writePos);
    writePos += c.byteLength;
  }
  return out;
}
function parseGeometryPack(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 12 || dv.getUint32(0, true) !== GEOPACK_MAGIC) {
    throw new Error("Invalid 3AGP GeometryPack magic header");
  }
  const version = dv.getUint32(4, true);
  if (version !== 1)
    throw new Error(`Unsupported 3AGP version: ${version}`);
  const headerLen = dv.getUint32(8, true);
  const headerJson = new TextDecoder().decode(bytes.subarray(12, 12 + headerLen));
  const header = JSON.parse(headerJson);
  const headerPad = (4 - (12 + headerLen) % 4) % 4;
  const baseOffset = bytes.byteOffset + 12 + headerLen + headerPad;
  const buf = bytes.buffer;
  const alignedBuf = baseOffset % 4 === 0 ? buf : bytes.slice(12 + headerLen + headerPad).buffer;
  const pBase = baseOffset % 4 === 0 ? baseOffset : 0;
  const result = {};
  const meshes = header.meshes || {};
  for (const [meshId, primSpecs] of Object.entries(meshes)) {
    const prims = [];
    for (let pi = 0;pi < primSpecs.length; pi++) {
      const s = primSpecs[pi];
      const geo = new THREE21.BufferGeometry;
      const posArr = new Float32Array(alignedBuf, pBase + s.pos[0], s.v * 3);
      geo.setAttribute("position", new THREE21.BufferAttribute(posArr, 3));
      if (s.nrm) {
        const nrmArr = new Float32Array(alignedBuf, pBase + s.nrm[0], s.v * 3);
        geo.setAttribute("normal", new THREE21.BufferAttribute(nrmArr, 3));
      }
      if (s.uv) {
        const uvArr = new Float32Array(alignedBuf, pBase + s.uv[0], s.v * 2);
        geo.setAttribute("uv", new THREE21.BufferAttribute(uvArr, 2));
      }
      if (s.col) {
        const colArr = new Uint8Array(alignedBuf, pBase + s.col[0], s.v);
        geo.setAttribute("color", new THREE21.BufferAttribute(colArr, 1, true));
      }
      if (s.idx && s.i > 0) {
        const idxArr = s.i32 ? new Uint32Array(alignedBuf, pBase + s.idx[0], s.i) : new Uint16Array(alignedBuf, pBase + s.idx[0], s.i);
        geo.setIndex(new THREE21.BufferAttribute(idxArr, 1));
      }
      prims.push({ geometry: geo, matName: s.mat || "" });
    }
    result[meshId] = prims;
  }
  return result;
}
// packages/action-3d/AsyncTexturePool.js
import * as THREE22 from "three";

class AsyncTexturePool {
  constructor({
    baseUrl = "",
    preferWebp = false,
    anisotropy = 8,
    maxConcurrent = 8,
    fetchFn = null,
    batchUploadBudget = false
  } = {}) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.preferWebp = preferWebp;
    this.anisotropy = anisotropy;
    this.maxConcurrent = maxConcurrent;
    this.fetchFn = fetchFn;
    this.batchUploadBudget = batchUploadBudget;
    this.cache = new Map;
    this._active = 0;
    this._queue = [];
    this._uploadQueue = [];
    this._fallbackLoader = new THREE22.TextureLoader;
  }
  drainUploads(maxPerFrame = 2) {
    let n = 0;
    while (n < maxPerFrame && this._uploadQueue.length > 0) {
      const item = this._uploadQueue.shift();
      item.tex.image = item.bmp;
      item.tex.flipY = item.flipY;
      item.tex.needsUpdate = true;
      n++;
    }
    return n;
  }
  _resolveUrl(relPath) {
    let p = relPath;
    if (this.preferWebp && /\.png$/i.test(p)) {
      p = p.replace(/\.png$/i, ".webp");
    }
    if (!this.baseUrl || /^https?:\/\//.test(p) || p.startsWith("/"))
      return p;
    return `${this.baseUrl}/${p}`;
  }
  load(relPath, { isColor = true, flipY = false, repeat = null } = {}) {
    if (!relPath)
      return null;
    const key = `${relPath}|${isColor}|${flipY}`;
    if (this.cache.has(key))
      return this.cache.get(key);
    const tex = new THREE22.Texture;
    tex.wrapS = THREE22.RepeatWrapping;
    tex.wrapT = THREE22.RepeatWrapping;
    tex.flipY = flipY;
    tex.anisotropy = this.anisotropy;
    if (isColor)
      tex.colorSpace = THREE22.SRGBColorSpace;
    if (repeat)
      tex.repeat.set(repeat[0], repeat[1]);
    this.cache.set(key, tex);
    this._enqueue(async () => {
      const primaryUrl = this._resolveUrl(relPath);
      const fallbackUrl = this.preferWebp && primaryUrl !== relPath ? this.baseUrl && !/^https?:\/\//.test(relPath) && !relPath.startsWith("/") ? `${this.baseUrl}/${relPath}` : relPath : null;
      const tryDecodeBitmap = async (url) => {
        let blob;
        if (this.fetchFn) {
          const raw = await this.fetchFn(url);
          blob = raw instanceof Blob ? raw : new Blob([raw]);
        } else {
          const res = await fetch(url);
          if (!res.ok)
            throw new Error(`HTTP ${res.status}`);
          blob = await res.blob();
        }
        if (typeof createImageBitmap === "function") {
          return createImageBitmap(blob, {
            imageOrientation: flipY ? "flipY" : "none",
            premultiplyAlpha: "none",
            colorSpaceConversion: "none"
          });
        }
        return null;
      };
      try {
        let bmp = null;
        try {
          bmp = await tryDecodeBitmap(primaryUrl);
        } catch (err) {
          if (fallbackUrl)
            bmp = await tryDecodeBitmap(fallbackUrl);
          else
            throw err;
        }
        if (bmp) {
          if (this.batchUploadBudget) {
            this._uploadQueue.push({ tex, bmp, flipY: false });
          } else {
            tex.image = bmp;
            tex.flipY = false;
            tex.needsUpdate = true;
          }
          return;
        }
      } catch {}
      const finalUrl = fallbackUrl || primaryUrl;
      this._fallbackLoader.load(finalUrl, (loaded) => {
        if (this.batchUploadBudget) {
          this._uploadQueue.push({ tex, bmp: loaded.image, flipY });
        } else {
          tex.image = loaded.image;
          tex.flipY = flipY;
          tex.needsUpdate = true;
        }
      });
    });
    return tex;
  }
  _enqueue(task) {
    if (this._active < this.maxConcurrent) {
      this._run(task);
    } else {
      this._queue.push(task);
    }
  }
  async _run(task) {
    this._active++;
    try {
      await task();
    } finally {
      this._active--;
      if (this._queue.length > 0) {
        const next = this._queue.shift();
        this._run(next);
      }
    }
  }
  dispose() {
    for (const tex of this.cache.values()) {
      tex.image?.close?.();
      tex.dispose();
    }
    this.cache.clear();
  }
}
// packages/action-3d/StaticBatchGroup.js
import * as THREE23 from "three";
var _pos2 = new THREE23.Vector3;
var _quat2 = new THREE23.Quaternion;
var _scale2 = new THREE23.Vector3;
var _mat4 = new THREE23.Matrix4;
var _col = new THREE23.Color;

class StaticBatchGroup {
  constructor() {
    this.buckets = new Map;
  }
  addBatch({ bucketKey, material, castShadow = false, geometry, items, meta = null, meshId = "", ueMatPath = "", cat = "building", chunkId = "", cpdColorFn = null }) {
    if (!geometry || !items || items.length === 0)
      return;
    const hasNorm = !!geometry.getAttribute("normal");
    const hasUv = !!geometry.getAttribute("uv");
    const hasCol = !!geometry.getAttribute("color");
    const isIndexed = !!geometry.getIndex();
    const attrSig = `${hasNorm ? 1 : 0}${hasUv ? 1 : 0}${hasCol ? 1 : 0}${isIndexed ? 1 : 0}`;
    const fullKey = `${bucketKey || material.uuid}|${castShadow ? 1 : 0}|${attrSig}`;
    let b = this.buckets.get(fullKey);
    if (!b) {
      b = { material, castShadow, entries: [], totalVerts: 0, totalIndices: 0, totalInstances: 0, usePerInstanceColor: false };
      this.buckets.set(fullKey, b);
    }
    const vCnt = geometry.getAttribute("position")?.count || 0;
    const iCnt = geometry.getIndex()?.count || vCnt;
    b.totalVerts += vCnt;
    b.totalIndices += iCnt;
    b.totalInstances += items.length;
    if (cpdColorFn)
      b.usePerInstanceColor = true;
    b.entries.push({ geometry, items, meta, meshId, ueMatPath, cat, chunkId, cpdColorFn });
  }
  buildNextBucket() {
    if (!this._bucketIter)
      this._bucketIter = this.buckets.values();
    const step = this._bucketIter.next();
    if (step.done)
      return null;
    const b = step.value;
    const canBatch = typeof THREE23.BatchedMesh === "function";
    if (canBatch && b.entries.length >= 2) {
      const bm = new THREE23.BatchedMesh(b.totalInstances, b.totalVerts, b.totalIndices, b.material);
      bm.perObjectFrustumCulled = true;
      bm.sortObjects = false;
      bm.castShadow = b.castShadow;
      bm.receiveShadow = true;
      const instanceLookup = new Array(b.totalInstances);
      const white = new THREE23.Color(1, 1, 1);
      for (let ei = 0;ei < b.entries.length; ei++) {
        const e2 = b.entries[ei];
        const gid = bm.addGeometry(e2.geometry);
        for (let ii = 0;ii < e2.items.length; ii++) {
          const it = e2.items[ii];
          _pos2.set(it.p[0], it.p[1], it.p[2]);
          _quat2.set(it.q[0], it.q[1], it.q[2], it.q[3]).normalize();
          _scale2.set(it.s[0], it.s[1], it.s[2]);
          _mat4.compose(_pos2, _quat2, _scale2);
          const iid = bm.addInstance(gid);
          bm.setMatrixAt(iid, _mat4);
          if (b.usePerInstanceColor) {
            const c = e2.cpdColorFn ? e2.cpdColorFn(it, _col) : null;
            bm.setColorAt(iid, c || white);
          }
          instanceLookup[iid] = {
            meshId: e2.meshId,
            meta: e2.meta,
            ueMatPath: e2.ueMatPath,
            inst: it,
            cat: e2.cat,
            chunkId: e2.chunkId
          };
        }
      }
      bm.computeBoundingBox();
      bm.computeBoundingSphere();
      bm.userData = {
        isBatchedChunkMesh: true,
        instanceLookup,
        cat: b.entries[0].cat,
        chunkId: b.entries[0].chunkId
      };
      return bm;
    }
    const e = b.entries[0];
    const im = new THREE23.InstancedMesh(e.geometry, b.material, e.items.length);
    let usedCol = false;
    for (let ii = 0;ii < e.items.length; ii++) {
      const it = e.items[ii];
      _pos2.set(it.p[0], it.p[1], it.p[2]);
      _quat2.set(it.q[0], it.q[1], it.q[2], it.q[3]).normalize();
      _scale2.set(it.s[0], it.s[1], it.s[2]);
      _mat4.compose(_pos2, _quat2, _scale2);
      im.setMatrixAt(ii, _mat4);
      if (e.cpdColorFn) {
        const c = e.cpdColorFn(it, _col);
        if (c) {
          im.setColorAt(ii, c);
          usedCol = true;
        }
      }
    }
    im.instanceMatrix.needsUpdate = true;
    if (usedCol && im.instanceColor)
      im.instanceColor.needsUpdate = true;
    im.computeBoundingBox();
    im.computeBoundingSphere();
    im.castShadow = b.castShadow;
    im.receiveShadow = true;
    im.userData = {
      meshId: e.meshId,
      meta: e.meta,
      ueMatPath: e.ueMatPath,
      items: e.items,
      cat: e.cat,
      chunkId: e.chunkId
    };
    return im;
  }
  buildMeshes() {
    this._bucketIter = null;
    const outMeshes = [];
    let m;
    while ((m = this.buildNextBucket()) !== null) {
      outMeshes.push(m);
    }
    return outMeshes;
  }
  static resolveHit(hit) {
    const ud = hit?.object?.userData;
    if (!ud)
      return null;
    if (ud.isBatchedChunkMesh && hit.batchId !== undefined) {
      return ud.instanceLookup?.[hit.batchId] || null;
    }
    if (hit.instanceId !== undefined && ud.items) {
      return {
        meshId: ud.meshId,
        meta: ud.meta,
        ueMatPath: ud.ueMatPath,
        inst: ud.items[hit.instanceId] || null,
        cat: ud.cat,
        chunkId: ud.chunkId
      };
    }
    return null;
  }
}
// packages/action-3d/CrowdLodScheduler.js
import * as THREE24 from "three";
var _frustum = new THREE24.Frustum;
var _projScreenMat = new THREE24.Matrix4;
var _sphere = new THREE24.Sphere;

class CrowdLodScheduler {
  constructor({
    fullRateDist = 28,
    halfRateDist = 56,
    quarterRateDist = 92,
    cullDist = 135,
    boundRadius = 1.6
  } = {}) {
    this.fullRateDist = fullRateDist;
    this.halfRateDist = halfRateDist;
    this.quarterRateDist = quarterRateDist;
    this.cullDist = cullDist;
    this.boundRadius = boundRadius;
    this._frameTick = 0;
  }
  beginFrame(camera) {
    this._frameTick = this._frameTick + 1 & 1073741823;
    if (camera) {
      _projScreenMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      _frustum.setFromProjectionMatrix(_projScreenMat);
    }
  }
  evaluate(position, focusPos, dt, index = 0, outState = null) {
    const dx = position.x - focusPos.x;
    const dz = position.z - focusPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > this.cullDist) {
      if (outState) {
        outState.visible = false;
        outState.animate = false;
        outState.animDt = 0;
      }
      return 0;
    }
    _sphere.center.copy(position);
    _sphere.center.y += 0.9;
    _sphere.radius = this.boundRadius;
    const inFrustum = _frustum.intersectsSphere(_sphere);
    if (!inFrustum && dist > this.fullRateDist * 0.65) {
      if (outState) {
        outState.visible = true;
        outState.animate = false;
        outState.animDt = 0;
      }
      return 0;
    }
    let stride = 1;
    if (dist > this.quarterRateDist)
      stride = 4;
    else if (dist > this.halfRateDist)
      stride = 2;
    const shouldStep = stride === 1 || (this._frameTick + index) % stride === 0;
    const animDt = shouldStep ? dt * stride : 0;
    if (outState) {
      outState.visible = true;
      outState.animate = shouldStep;
      outState.animDt = animDt;
    }
    return animDt;
  }
}
// packages/fsm-2d/assets/asset-packs.js
var PACK_MAGIC = 1397968971;
async function streamAssetPack(url, onFile) {
  try {
    const response = await fetch(url);
    if (!response.ok || !response.body)
      throw new Error(`HTTP ${response.status}`);
    const reader = response.body.getReader();
    let buf = new Uint8Array(Number(response.headers.get("Content-Length")) || 1 << 20);
    let len = 0, index = null, base = 0, next = 0;
    for (;; ) {
      const { done, value } = await reader.read();
      if (done)
        break;
      if (len + value.length > buf.length) {
        const grown = new Uint8Array(Math.max(buf.length * 2, len + value.length));
        grown.set(buf.subarray(0, len));
        buf = grown;
      }
      buf.set(value, len);
      len += value.length;
      if (!index && len >= 12) {
        const head = new DataView(buf.buffer, 0, 12);
        if (head.getUint32(0) !== PACK_MAGIC || head.getUint32(4, true) !== 1) {
          throw new Error("Invalid SSPK v1 header");
        }
        const size = head.getUint32(8, true);
        if (len >= 12 + size) {
          index = JSON.parse(new TextDecoder().decode(buf.subarray(12, 12 + size)));
          base = 12 + size;
        }
      }
      while (index && next < index.length && base + index[next][1] + index[next][2] <= len) {
        const [path, offset, size] = index[next++];
        onFile(path, buf.subarray(base + offset, base + offset + size));
      }
    }
  } catch (error) {
    console.warn(`[3a/asset-packs] Pack fetch failed, falling back to individual files: ${url}`, error);
  }
}
function openAssetPack(url) {
  const slots = new Map;
  let ended = false;
  const slot = (path) => {
    let s = slots.get(path);
    if (!s) {
      s = {};
      s.promise = new Promise((resolve) => {
        s.resolve = resolve;
      });
      slots.set(path, s);
      if (ended)
        s.resolve(null);
    }
    return s;
  };
  streamAssetPack(url, (path, bytes) => slot(path).resolve(bytes)).then(() => {
    ended = true;
    for (const s of slots.values())
      s.resolve(null);
  });
  return (path) => slot(path).promise;
}
function loadImageWithFallback(entry, urls) {
  const { img } = entry;
  let i = 0;
  let retries = 0;
  img.onload = entry.settle;
  img.onerror = () => {
    if (i < urls.length - 1) {
      img.src = urls[++i];
      return;
    }
    if (retries === 2)
      return entry.settle?.();
    retries++;
    setTimeout(() => {
      if (entry.settle)
        img.src = `${urls[i]}?retry=${retries}`;
    }, 500 * retries);
  };
  img.src = urls[0];
}
// packages/fsm-2d/render/camera-2d.js
var EASE_2D = {
  linear: (t) => t,
  outQuint: (t) => 1 - (1 - t) ** 5,
  inQuint: (t) => t ** 5,
  outCubic: (t) => 1 - (1 - t) ** 3,
  outSine: (t) => Math.sin(t * Math.PI / 2),
  inSine: (t) => 1 - Math.cos(t * Math.PI / 2)
};
function smoothDamp(current, target, velocity, smoothTime, dt) {
  const omega = 2 / Math.max(smoothTime, 0.0001);
  const x = omega * dt;
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = current - target;
  const temp = (velocity + omega * change) * dt;
  let v = (velocity - omega * temp) * decay;
  let out = target + (change + temp) * decay;
  if (target - current > 0 === out > target) {
    out = target;
    v = 0;
  }
  return [out, v];
}
function pickCameraLockArea(areas, rect, currentArea = null) {
  let best = null;
  for (const a of areas) {
    const [x0, x1, y0, y1] = a.trigger;
    if (rect.cx + rect.rx < x0 || rect.cx - rect.rx > x1 || rect.cy + rect.ry < y0 || rect.cy - rect.ry > y1)
      continue;
    if (!best || a.priority > best.priority || a.priority === best.priority && a === currentArea)
      best = a;
  }
  if (best)
    return best;
  if (currentArea && areas.includes(currentArea))
    return currentArea;
  return areas.reduce((m, a) => a.priority > m.priority ? a : m);
}
// packages/fsm-2d/render/reanim-2d.js
var DEG2RAD = Math.PI / 180;

class ReanimPlayer {
  constructor(bank, reanimNameOrDef, opts = {}) {
    this.store = bank;
    if (typeof reanimNameOrDef === "string") {
      this.reanimName = reanimNameOrDef;
      this.def = bank.getReanimDef ? bank.getReanimDef(reanimNameOrDef) : bank.reanims?.[reanimNameOrDef];
    } else {
      this.reanimName = reanimNameOrDef?.name || "__inline__";
      this.def = reanimNameOrDef;
    }
    if (!this.def) {
      throw new Error(`Unknown reanim: ${this.reanimName}`);
    }
    this.fps = opts.fps || this.def.fps || 12;
    this.rate = opts.rate || 1;
    this.loop = opts.loop !== false;
    this.hiddenTracks = new Set(opts.hideTracks || []);
    this.onlyTracks = opts.onlyTracks ? new Set(opts.onlyTracks) : null;
    this.imageOverrides = new Map;
    this.tint = null;
    this.finished = false;
    this.animName = null;
    this.startFrame = 0;
    this.endFrame = Math.max(0, this.def.numFrames - 1);
    this.frameFloat = opts.randomPhase ? this.startFrame + Math.random() * Math.max(1, this.endFrame - this.startFrame) : this.startFrame;
    if (opts.anim) {
      this.play(opts.anim, { loop: this.loop, rate: this.rate, randomPhase: opts.randomPhase });
    }
  }
  setHidden(trackName, hidden = true) {
    if (hidden)
      this.hiddenTracks.add(trackName);
    else
      this.hiddenTracks.delete(trackName);
  }
  overrideImage(trackName, imageId) {
    if (!imageId)
      this.imageOverrides.delete(trackName);
    else
      this.imageOverrides.set(trackName, imageId);
  }
  hasAnim(animName) {
    return Boolean(this.def.anims && this.def.anims[animName]);
  }
  play(animName, { loop = true, rate = 1, randomPhase = false, forceRestart = false } = {}) {
    if (this.animName === animName && !forceRestart && !this.finished) {
      this.loop = loop;
      this.rate = rate;
      return;
    }
    this.animName = animName;
    this.loop = loop;
    this.rate = rate;
    this.finished = false;
    const range = this.def.anims?.[animName];
    if (range) {
      this.startFrame = range[0];
      this.endFrame = range[1];
    } else {
      this.startFrame = 0;
      this.endFrame = Math.max(0, this.def.numFrames - 1);
    }
    const span = Math.max(1, this.endFrame - this.startFrame);
    this.frameFloat = randomPhase ? this.startFrame + Math.random() * span : this.startFrame;
  }
  setFrameRange(startFrame, endFrame, { loop = true, rate = 1, randomPhase = false } = {}) {
    this.animName = "__custom__";
    this.startFrame = startFrame;
    this.endFrame = endFrame;
    this.loop = loop;
    this.rate = rate;
    this.finished = false;
    const span = Math.max(1, endFrame - startFrame);
    this.frameFloat = randomPhase ? startFrame + Math.random() * span : startFrame;
  }
  update(dt) {
    if (this.finished)
      return;
    const span = this.endFrame - this.startFrame;
    if (span <= 0) {
      this.frameFloat = this.startFrame;
      if (!this.loop)
        this.finished = true;
      return;
    }
    this.frameFloat += dt * this.fps * this.rate;
    if (this.frameFloat > this.endFrame) {
      if (this.loop) {
        const len = span + 0.999;
        this.frameFloat = this.startFrame + (this.frameFloat - this.startFrame) % len;
      } else {
        this.frameFloat = this.endFrame;
        this.finished = true;
      }
    }
  }
  draw(ctx, worldX, worldY, { scaleX = 1, scaleY = 1, alpha = 1 } = {}) {
    const f0 = Math.max(0, Math.min(this.def.numFrames - 1, Math.floor(this.frameFloat)));
    const f1 = Math.min(this.endFrame, f0 + 1);
    const frac = this.frameFloat - f0;
    ctx.save();
    ctx.translate(worldX, worldY);
    if (scaleX !== 1 || scaleY !== 1) {
      ctx.scale(scaleX, scaleY);
    }
    for (const tr of this.def.tracks) {
      if (!tr.hasImage)
        continue;
      if (this.hiddenTracks.has(tr.name))
        continue;
      if (this.onlyTracks && !this.onlyTracks.has(tr.name))
        continue;
      const k0 = tr.frames[f0];
      if (!k0)
        continue;
      let x = k0[0];
      let y = k0[1];
      let kx = k0[2];
      let ky = k0[3];
      let sx = k0[4];
      let sy = k0[5];
      let ka = k0[6];
      const imgId = this.imageOverrides.get(tr.name) || k0[7];
      if (!imgId || imgId === "__HIDE__")
        continue;
      const k1 = tr.frames[f1];
      if (k1 && f1 !== f0 && frac > 0) {
        x += (k1[0] - x) * frac;
        y += (k1[1] - y) * frac;
        let dkx = k1[2] - kx;
        if (dkx > 180)
          dkx -= 360;
        else if (dkx < -180)
          dkx += 360;
        let dky = k1[3] - ky;
        if (dky > 180)
          dky -= 360;
        else if (dky < -180)
          dky += 360;
        kx += dkx * frac;
        ky += dky * frac;
        sx += (k1[4] - sx) * frac;
        sy += (k1[5] - sy) * frac;
        ka += (k1[6] - ka) * frac;
      }
      const img = this.store.images?.get ? this.store.images.get(imgId) : this.store.images?.[imgId];
      if (!img)
        continue;
      const rkx = kx * DEG2RAD;
      const rky = ky * DEG2RAD;
      const a = sx * Math.cos(rkx);
      const b = sx * Math.sin(rkx);
      const c = -sy * Math.sin(rky);
      const d = sy * Math.cos(rky);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha * ka));
      ctx.transform(a, b, c, d, x, y);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }
}
function renderReanimThumbnail(bank, config, width = 50, height = 56, createCanvas = null) {
  const c = createCanvas ? createCanvas(width, height) : document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");
  const player = new ReanimPlayer(bank, config.reanim, {
    anim: config.thumbAnim || "anim_idle",
    hideTracks: config.hideTracks || []
  });
  if (config.thumbFrame !== undefined) {
    player.frameFloat = config.thumbFrame;
  }
  if (config.overrides) {
    for (const [tr, im] of Object.entries(config.overrides)) {
      player.overrideImage(tr, im);
    }
  }
  player.draw(ctx, config.thumbX ?? 8, config.thumbY ?? 8, {
    scaleX: config.thumbScale ?? 0.44,
    scaleY: config.thumbScale ?? 0.44
  });
  return c;
}
// packages/fsm-2d/audio/clip-voice.js
class ClipVoice {
  constructor(source, gain) {
    this.source = source;
    this.gain = gain;
    this.paused = false;
    this.ended = false;
    this.onended = null;
    source.onended = () => {
      this.ended = true;
      if (this.onended)
        this.onended();
    };
  }
  set loop(value) {
    this.source.loop = value;
  }
  pause() {
    if (this.paused || this.ended)
      return;
    this.paused = true;
    this.source.stop();
  }
  fade(volume, duration) {
    if (this.paused || this.ended)
      return;
    const param = this.gain.gain;
    const now = this.gain.context.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(Math.max(0, Math.min(1, volume)), now + duration);
  }
  setVolume(volume) {
    if (this.paused || this.ended)
      return;
    const param = this.gain.gain;
    param.cancelScheduledValues(this.gain.context.currentTime);
    param.value = Math.max(0, Math.min(1, volume));
  }
  stopFade(duration) {
    if (this.paused || this.ended)
      return;
    const param = this.gain.gain;
    const now = this.gain.context.currentTime;
    const from = param.value;
    const curve = new Float32Array(33);
    for (let i = 0;i < curve.length; i++) {
      const k = 1 - i / (curve.length - 1);
      curve[i] = from * k * k;
    }
    param.cancelScheduledValues(now);
    param.setValueCurveAtTime(curve, now, duration);
    this.source.stop(now + duration);
  }
}

// packages/fsm-2d/index.js
var FSM2D_CORE_ORDER = [
  "core/runtime.js",
  "core/actions-core.js",
  "core/actions-data.js",
  "core/actions-object.js",
  "core/physics.js",
  "core/components.js",
  "core/actions-scene.js",
  "core/actions-motion.js",
  "core/actions-media.js",
  "core/actions-hero.js",
  "core/animator.js",
  "core/encounter.js"
];
function normalizeCatalog2D(rawCatalog, { basePath = "/" } = {}) {
  const entries = rawCatalog?.bosses || rawCatalog?.encounters || [];
  return entries.map((b) => ({
    id: b.id,
    name: b.name,
    icon: b.icon,
    runtime: "fsm-2d",
    basePath,
    arenas: b.arenas,
    modes: b.modes,
    scripts: b.scripts,
    dataDriven: (b.scripts || []).some((s) => s.includes("3a.2d.js") || s.includes("runtime.js"))
  }));
}
export {
  wrapAngle,
  targetMoveScale,
  streamAssetPack,
  smoothDamp,
  segSegDist2,
  sampleDonutPoints,
  renderReanimThumbnail,
  pointInBoxMarker,
  pickStrafePoint,
  pickCameraLockArea,
  pickCameraFrontPoint,
  patchFxMaterial,
  parseGeometryPack,
  parseCollisionBinary,
  openAssetPack,
  normalizeClipMeta,
  normalizeCatalog2D,
  mapConcurrent,
  makeFxUniforms,
  lutAt,
  loadImageWithFallback,
  installUnitlessFalloff,
  installTouchKeys2D,
  hurtCapsule,
  hFovToVFovDeg,
  gradeTiming,
  findBtService,
  fetchBytesWithRetry,
  encodeGeometryPack,
  detectTouchMode,
  defaultGlyph,
  curveAt,
  computeDamage,
  blockMove,
  arenaYawToActorYaw,
  VfxSystem,
  TouchOverlay,
  TimeScaleStack,
  TAU,
  StaticBatchGroup,
  Stage,
  SpriteLayer,
  ScreenPass,
  ScreenGrab,
  Ribbon,
  ReanimPlayer,
  ProjectileSystem,
  PlayerLocomotion,
  PlayerBrain,
  OrbitCamera,
  OrbitCamera as OrbitCam,
  ObbSpatialGrid,
  MaterialFx,
  LocoMatcher,
  Input,
  HitTracker,
  Ghosts,
  GEOPACK_MAGIC,
  FlashLights,
  FSM2D_CORE_ORDER,
  EventBus,
  EASE_2D,
  DebugBridge,
  DEG,
  DEFAULT_GLYPHS,
  DEFAULT_COACH_COLORS,
  CrowdLodScheduler,
  CombatWorld,
  CollisionWorld,
  CoachOverlay,
  CoachEngine,
  CoachCanvas2D,
  ClipVoice,
  ChunkStreamer,
  Animator as Character,
  CbgRunner,
  Catalog,
  CapsuleController,
  COACH_TIMING,
  BehaviorTree,
  AudioSystem,
  AsyncTexturePool,
  AssetManager,
  Arcs,
  Animator,
  Actor,
  Action3DEngine,
  AIBrain
};
