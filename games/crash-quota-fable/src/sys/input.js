// Keyboard, touch and gamepad input folded into one small state object.
//
// The game reads driving values (steer / throttle / brake / handbrake / boost) and
// edge-triggered actions (input.pressed('pause'), ...). There are two modes:
//   'menu'  - driving values read 0, the on-screen driving controls are hidden, the
//             arrows / WASD fire up / down / left / right (with key-repeat), Escape fires
//             'back' and Space also confirms;
//   'drive' - driving values are live and Escape fires 'pause'.
//
// Keyboard (event.code, so it works on every layout)
//   W / ArrowUp      throttle          S / ArrowDown    brake and reverse
//   A / ArrowLeft    steer left        D / ArrowRight   steer right
//   Space            handbrake         Shift / N        boost
//   R recover   F repair   C camera   M mute   H horn   P pause   Enter confirm
//
// Touch (attachTouch builds the buttons; style.css lays them out)
//   bottom left: steer left / right. bottom right: BRAKE and GAS with DRIFT and BOOST above.
//   top corners: pause, camera | recover, repair, mute. Every button is tracked by pointer id,
//   so any number work at once; a finger may slide between neighbours without lifting.
//   BOOST also holds the throttle down, because a thumb cannot rest on two buttons.
//
// Gamepad (standard mapping, polled only while one is connected)
//   left stick / d-pad steer, RT gas, LT brake, A handbrake, X or B boost, Y recover,
//   LB repair, RB horn, Back camera, Start pause. In menus: d-pad / stick, A confirm, B back.
//
// Nothing here touches the DOM at import time: createInput() takes an optional
// { target, doc, nav } so tests can pass stand-ins for window, document and navigator.

import { clamp, moveToward } from '../engine/math.js';

/** Every edge-triggered action input.pressed() knows. */
export const ACTIONS = Object.freeze([
  'confirm', 'back', 'pause', 'up', 'down', 'left', 'right', 'recover', 'repair', 'camera', 'mute', 'horn',
]);

const IDX = {};
for (let i = 0; i < ACTIONS.length; i++) IDX[ACTIONS[i]] = i;

/** Steering wheel rates (units per second): toward full lock, and back to centre. */
const STEER_IN = 5;
const STEER_OUT = 7;
/** Throttle and brake rate (units per second). */
const PEDAL_RATE = 6;
/** Menu key-repeat: first repeat after this long (s), then one every REPEAT_EVERY. */
const REPEAT_DELAY = 0.35;
const REPEAT_EVERY = 0.14;
const STICK_DEADZONE = 0.2;
const STICK_MENU = 0.55;
const MAX_POINTERS = 10;

/** Keys that hold a driving control down. */
const HOLD = {
  KeyW: 'gas', ArrowUp: 'gas',
  KeyS: 'brake', ArrowDown: 'brake',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'hand',
  ShiftLeft: 'boost', ShiftRight: 'boost', KeyN: 'boost',
};
/** The same keys seen as menu directions. */
const MENU_DIR = {
  KeyW: IDX.up, ArrowUp: IDX.up,
  KeyS: IDX.down, ArrowDown: IDX.down,
  KeyA: IDX.left, ArrowLeft: IDX.left,
  KeyD: IDX.right, ArrowRight: IDX.right,
};
/** Keys that fire an action once per press, in either mode. */
const EDGE = {
  KeyR: IDX.recover, KeyF: IDX.repair, KeyC: IDX.camera, KeyM: IDX.mute, KeyH: IDX.horn,
  KeyP: IDX.pause, Enter: IDX.confirm, NumpadEnter: IDX.confirm,
};
/** Keys a browser counts as a real user gesture (bare modifiers, Escape and function keys do not). */
const GESTURE_KEY = /^(Key|Digit|Arrow|Numpad)|^(Space|Enter|Tab|Backspace)$/;

const SVG_OPEN = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" focusable="false">';
/** Inline SVG glyphs for the touch buttons (markup strings). The menus reuse them in the controls legend. */
export const TOUCH_ICONS = {
  left: SVG_OPEN + '<path stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" d="M15.5 5 7 12l8.5 7V5z"/></svg>',
  right: SVG_OPEN + '<path stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" d="M8.5 5 17 12l-8.5 7V5z"/></svg>',
  pause: SVG_OPEN + '<path d="M6 4.5h4.4v15H6zM13.6 4.5H18v15h-4.4z"/></svg>',
  camera: SVG_OPEN + '<path fill-rule="evenodd" d="M8.6 5.2 10 3.4h4l1.4 1.8H19a2 2 0 0 1 2 2v10.3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7.2a2 2 0 0 1 2-2h3.6zM12 8.6a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z"/></svg>',
  recover: SVG_OPEN + '<path d="M12 5.4V2L6.6 6.6 12 11.2V7.8a4.7 4.7 0 1 1-4.7 4.7H4.9A7.1 7.1 0 1 0 12 5.4z"/></svg>',
  repair: SVG_OPEN + '<path d="M20.9 6.4 17.6 9.7l-2.6-.7-.7-2.6 3.3-3.3a5.5 5.5 0 0 0-7.1 7l-7 7a2.2 2.2 0 0 0 3.1 3.1l7-7a5.5 5.5 0 0 0 7.3-6.8z"/></svg>',
  mute: SVG_OPEN + '<path d="M3.4 9.2v5.6h3.9l5 4.3V4.9l-5 4.3H3.4z"/>'
    + '<path class="snd-on" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M15.7 8.7a4.7 4.7 0 0 1 0 6.6M18.4 6a8.5 8.5 0 0 1 0 12"/>'
    + '<path class="snd-off" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="m15.9 9.3 5.2 5.4m0-5.4-5.2 5.4"/></svg>',
};
const ICON = TOUCH_ICONS;

/** Is the event aimed at something the player types into? */
function isEditable(el) {
  if (!el || typeof el.tagName !== 'string') return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
}

/**
 * Create the input system and start listening.
 *
 * @param {object} [opts]
 * @param {EventTarget|null} [opts.target]  stands in for `window` (key, pointer, blur, gamepad events)
 * @param {Document|object|null} [opts.doc] stands in for `document` (visibilitychange, createElement)
 * @param {Navigator|object|null} [opts.nav] stands in for `navigator` (getGamepads)
 * @param {boolean} [opts.forceTouch]       true / false pins the on-screen controls on / off (dev pages)
 * @returns {object} input
 *   input.update(dt)                 once per frame, before reading anything
 *   input.steer                      -1..1, +1 = right
 *   input.throttle, input.brake      0..1
 *   input.handbrake, input.boost     booleans
 *   input.pressed(action) -> bool    true only during the frame after the action fired; see ACTIONS
 *   input.consume(action)            clear a pressed action for the rest of this frame
 *   input.onFirstGesture(fn)         fn runs once, synchronously inside the first real user gesture
 *                                    (a key press, a mouse press, or the release of a first touch)
 *   input.setMode('menu' | 'drive')  switching also drops pending actions and releases touch buttons
 *   input.attachTouch(rootEl)        builds the on-screen controls inside rootEl
 *   input.usingTouch                 true once the player has touched the screen
 *   input.touchLayout                true when the on-screen controls are in use (touched, touch-only
 *                                    device, or forced): the HUD uses it to make room for them
 *   input.usingGamepad               true once a gamepad has been used
 *   input.mode, input.frame          current mode; number of update() calls so far
 *   input.forceTouch(on)             true / false pins the controls, null goes back to automatic
 *   input.releaseAll()               let go of everything (also done on blur and when the tab hides)
 *   input.destroy()                  remove every listener and the touch controls
 */
export function createInput(opts = {}) {
  const g = globalThis;
  const target = opts.target !== undefined ? opts.target : (typeof g.window !== 'undefined' ? g.window : null);
  const doc = opts.doc !== undefined ? opts.doc : (typeof g.document !== 'undefined' ? g.document : null);
  const nav = opts.nav !== undefined ? opts.nav : (typeof g.navigator !== 'undefined' ? g.navigator : null);

  let mode = 'menu';
  let frame = 0;
  let forced = typeof opts.forceTouch === 'boolean' ? opts.forceTouch : null;
  let coarse = false;
  try {
    coarse = !!(target && typeof target.matchMedia === 'function' && target.matchMedia('(pointer: coarse)').matches);
  } catch (err) {
    coarse = false;
  }

  // Actions fired by events wait in `queued`; update() promotes them to `now`, where they
  // live for exactly one frame. Reading them straight from the events would lose every
  // press that lands between a frame's update() and the next one.
  const queued = new Uint8Array(ACTIONS.length);
  const now = new Uint8Array(ACTIONS.length);

  const down = Object.create(null); // event.code -> true while the key is held
  const keys = { gas: 0, brake: 0, left: 0, right: 0, hand: 0, boost: 0 }; // held keys per control
  let steerRamp = 0;
  let gasRamp = 0;
  let brakeRamp = 0;

  let repDir = -1; // menu direction being repeated (an index into ACTIONS) or -1
  let repT = 0;
  let repFresh = false;

  const gestureFns = [];
  const offs = [];

  // ---- gamepad
  let padCount = 0;
  let padBroken = false;
  const padPrev = new Uint8Array(17);
  let padSteer = 0;
  let padGas = 0;
  let padBrake = 0;
  let padHand = false;
  let padBoost = false;
  let padLeft = false;
  let padRight = false;
  let padDir = -1;
  let padDirPrev = -1;

  // ---- touch
  const touch = { el: null, mid: 0 };
  /** Held buttons. group 0 = steering pair, 1 = pedal cluster. l/t/r/b = cached screen rectangle. */
  const tb = {
    left: { name: 'left', group: 0, el: null, count: 0, l: 0, t: 0, r: 0, b: 0 },
    right: { name: 'right', group: 0, el: null, count: 0, l: 0, t: 0, r: 0, b: 0 },
    gas: { name: 'gas', group: 1, el: null, count: 0, l: 0, t: 0, r: 0, b: 0 },
    brake: { name: 'brake', group: 1, el: null, count: 0, l: 0, t: 0, r: 0, b: 0 },
    boost: { name: 'boost', group: 1, el: null, count: 0, l: 0, t: 0, r: 0, b: 0 },
    hand: { name: 'hand', group: 1, el: null, count: 0, l: 0, t: 0, r: 0, b: 0 },
  };
  const tbList = [tb.left, tb.right, tb.gas, tb.brake, tb.boost, tb.hand];
  const slots = [];
  for (let i = 0; i < MAX_POINTERS; i++) slots.push({ id: -1, btn: null });

  const input = {
    steer: 0,
    throttle: 0,
    brake: 0,
    handbrake: false,
    boost: false,
    usingTouch: false,
    touchLayout: forced === null ? coarse : forced,
    usingGamepad: false,
    mode,
    frame: 0,
    update,
    pressed,
    consume,
    onFirstGesture,
    setMode,
    attachTouch,
    forceTouch,
    releaseAll,
    destroy,
  };

  // ------------------------------------------------------------------ helpers
  function listen(t, type, fn, options) {
    if (!t || typeof t.addEventListener !== 'function') return;
    t.addEventListener(type, fn, options);
    offs.push(() => t.removeEventListener(type, fn, options));
  }

  function fire(index) {
    queued[index] = 1;
  }

  /** Run the first-gesture callbacks. Only ever called from inside an event handler. */
  function gesture() {
    if (gestureFns.length === 0) return;
    const list = gestureFns.splice(0, gestureFns.length);
    for (let i = 0; i < list.length; i++) {
      try {
        list[i]();
      } catch (err) {
        if (typeof console !== 'undefined') console.error(err);
      }
    }
  }

  function refreshTouch() {
    input.touchLayout = forced === null ? (input.usingTouch || coarse) : forced;
    if (touch.el) touch.el.classList.toggle('is-on', mode === 'drive' && input.touchLayout);
  }

  function markTouch() {
    if (input.usingTouch) return;
    input.usingTouch = true;
    refreshTouch();
  }

  function zeroDriving() {
    steerRamp = 0;
    gasRamp = 0;
    brakeRamp = 0;
    input.steer = 0;
    input.throttle = 0;
    input.brake = 0;
    input.handbrake = false;
    input.boost = false;
  }

  // ------------------------------------------------------------------ keyboard
  function onKeyDown(e) {
    // Leave browser and system shortcuts alone (reload, find, close tab ...).
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const code = e.code;
    if (typeof code !== 'string') return;
    if (e.isTrusted !== false && GESTURE_KEY.test(code)) gesture();
    const control = HOLD[code];
    const edge = EDGE[code];
    if (control === undefined && edge === undefined && code !== 'Escape') return;
    if (isEditable(e.target)) return;
    // The page must never scroll, and a focused button must not also "click" itself:
    // the menus act on the confirm action instead.
    if (typeof e.preventDefault === 'function') e.preventDefault();
    if (e.repeat || down[code]) return;
    down[code] = true;
    if (control !== undefined) keys[control]++;
    if (mode === 'menu') {
      const dir = MENU_DIR[code];
      if (dir !== undefined) {
        fire(dir);
        repDir = dir;
        repT = REPEAT_DELAY;
        repFresh = true;
      }
      if (code === 'Space') fire(IDX.confirm);
      if (code === 'Escape') fire(IDX.back);
    } else if (code === 'Escape') {
      fire(IDX.pause);
    }
    if (edge !== undefined) fire(edge);
  }

  function onKeyUp(e) {
    const code = e.code;
    if (typeof code !== 'string' || !down[code]) return;
    down[code] = false;
    const control = HOLD[code];
    if (control !== undefined && keys[control] > 0) keys[control]--;
    // Firefox activates a focused button on the keyup of Space.
    if (typeof e.preventDefault === 'function' && !(e.ctrlKey || e.metaKey || e.altKey)) e.preventDefault();
  }

  // ------------------------------------------------------------------ pointer bookkeeping
  function onPointerDownAny(e) {
    const type = e.pointerType;
    if (type === 'touch' || type === 'pen') markTouch();
    else if (e.isTrusted !== false) gesture(); // a mouse press is a gesture; a touch only becomes one when it lifts
  }
  function onTouchStartAny() {
    markTouch();
  }
  function onGestureEvent(e) {
    // Script-made events (a menu activating a button for the keyboard) are not gestures.
    if (!e || e.isTrusted !== false) gesture();
  }
  function onPadConnected() {
    padCount++;
  }
  function onPadDisconnected() {
    if (padCount > 0) padCount--;
  }
  function onVisibility() {
    if (doc && (doc.hidden === true || doc.visibilityState === 'hidden')) releaseAll();
  }
  function prevent(e) {
    if (e && e.cancelable !== false && typeof e.preventDefault === 'function') e.preventDefault();
  }

  // ------------------------------------------------------------------ touch buttons
  function slotOf(id) {
    for (let i = 0; i < slots.length; i++) if (slots[i].id === id) return slots[i];
    return null;
  }

  function pressBtn(btn) {
    btn.count++;
    if (btn.count === 1 && btn.el) btn.el.classList.add('is-down');
  }

  function releaseBtn(btn) {
    if (btn.count > 0) btn.count--;
    if (btn.count === 0 && btn.el) btn.el.classList.remove('is-down');
  }

  /** Cache where a group's buttons are, so sliding fingers need no layout reads. */
  function measure(group) {
    for (let i = 0; i < tbList.length; i++) {
      const b = tbList[i];
      if (b.group !== group || !b.el || typeof b.el.getBoundingClientRect !== 'function') continue;
      const r = b.el.getBoundingClientRect();
      b.l = r.left;
      b.t = r.top;
      b.r = r.right;
      b.b = r.bottom;
    }
    if (group === 0) touch.mid = (tb.left.r + tb.right.l) / 2;
  }

  /** Which button of `cur`'s group is under (x, y)? Off the buttons the finger keeps the one it had. */
  function hit(cur, x, y) {
    if (cur.group === 0) {
      if (!(tb.right.r > tb.left.l)) return cur; // not laid out
      return x < touch.mid ? tb.left : tb.right;
    }
    for (let i = 0; i < tbList.length; i++) {
      const b = tbList[i];
      if (b.group === 1 && b.r > b.l && x >= b.l && x <= b.r && y >= b.t && y <= b.b) return b;
    }
    return cur;
  }

  function holdDown(btn, e) {
    if (e.pointerType === 'mouse' && e.button > 0) return;
    prevent(e);
    if (e.pointerType === 'touch' || e.pointerType === 'pen') markTouch();
    let slot = slotOf(e.pointerId);
    if (slot) releaseBtn(slot.btn); // a press we never saw end
    else slot = slotOf(-1);
    if (!slot) return;
    slot.id = e.pointerId;
    slot.btn = btn;
    pressBtn(btn);
    // Capture keeps the moves and the release coming to this button wherever the finger wanders.
    try {
      if (btn.el && typeof btn.el.setPointerCapture === 'function') btn.el.setPointerCapture(e.pointerId);
    } catch (err) { /* pointer already gone */ }
    measure(btn.group);
  }

  function holdMove(e) {
    const slot = slotOf(e.pointerId);
    if (!slot) return;
    const next = hit(slot.btn, e.clientX, e.clientY);
    if (next !== slot.btn) {
      releaseBtn(slot.btn);
      slot.btn = next;
      pressBtn(next);
    }
  }

  function holdUp(e) {
    const slot = slotOf(e.pointerId);
    if (!slot) return;
    releaseBtn(slot.btn);
    slot.id = -1;
    slot.btn = null;
  }

  function releaseTouch() {
    for (let i = 0; i < slots.length; i++) {
      slots[i].id = -1;
      slots[i].btn = null;
    }
    for (let i = 0; i < tbList.length; i++) {
      tbList[i].count = 0;
      if (tbList[i].el) tbList[i].el.classList.remove('is-down');
    }
  }

  /**
   * Build the on-screen controls inside rootEl. They show only in drive mode and only when
   * input.touchLayout is true. Calling it again does nothing.
   * @param {Element} rootEl
   */
  function attachTouch(rootEl) {
    if (touch.el || !rootEl || !doc || typeof doc.createElement !== 'function') return;

    const make = (cls, parent) => {
      const n = doc.createElement('div');
      n.className = cls;
      if (parent) parent.appendChild(n);
      return n;
    };
    const button = (parent, cls, name, label, html) => {
      const n = make('tbtn ' + cls, parent);
      n.setAttribute('role', 'button');
      n.setAttribute('aria-label', label);
      n.setAttribute('data-btn', name);
      n.innerHTML = html;
      return n;
    };
    const hold = (parent, cls, btn, label, html) => {
      const n = button(parent, cls, btn.name, label, html);
      btn.el = n;
      n.addEventListener('pointerdown', (e) => holdDown(btn, e));
      n.addEventListener('pointermove', holdMove);
      n.addEventListener('pointerup', holdUp);
      n.addEventListener('pointercancel', holdUp);
      n.addEventListener('lostpointercapture', holdUp);
      return n;
    };
    const util = (parent, action, label, html) => {
      const n = button(parent, 'tbtn-util', action, label, html);
      const lift = () => n.classList.remove('is-down');
      n.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button > 0) return;
        prevent(e);
        if (e.pointerType === 'touch' || e.pointerType === 'pen') markTouch();
        n.classList.add('is-down');
        fire(IDX[action]);
        // Captured so the release cannot turn into a click on whatever menu opens underneath.
        try {
          if (typeof n.setPointerCapture === 'function') n.setPointerCapture(e.pointerId);
        } catch (err) { /* pointer already gone */ }
      });
      n.addEventListener('pointerup', lift);
      n.addEventListener('pointercancel', lift);
      n.addEventListener('lostpointercapture', lift);
      return n;
    };
    const word = (text) => '<span class="tbtn-word">' + text + '</span>';

    const wrap = make('touch', null);
    wrap.setAttribute('data-touch-controls', '');

    const utilL = make('touch-utils touch-utils-l', wrap);
    util(utilL, 'pause', 'Pause', ICON.pause);
    util(utilL, 'camera', 'Change camera', ICON.camera);
    const utilR = make('touch-utils touch-utils-r', wrap);
    util(utilR, 'recover', 'Recover the car', ICON.recover);
    util(utilR, 'repair', 'Repair', ICON.repair);
    util(utilR, 'mute', 'Sound on or off', ICON.mute);

    const steer = make('touch-steer', wrap);
    hold(steer, 'tbtn-steer', tb.left, 'Steer left', ICON.left);
    hold(steer, 'tbtn-steer', tb.right, 'Steer right', ICON.right);

    const pedals = make('touch-pedals', wrap);
    hold(pedals, 'tbtn-mod tbtn-drift', tb.hand, 'Handbrake', word('DRIFT'));
    hold(pedals, 'tbtn-mod tbtn-boost', tb.boost, 'Boost', word('BOOST'));
    hold(pedals, 'tbtn-pedal tbtn-brake', tb.brake, 'Brake', word('BRAKE'));
    hold(pedals, 'tbtn-pedal tbtn-gas', tb.gas, 'Gas', word('GAS'));

    // A long press must not open a context menu or start a text selection.
    wrap.addEventListener('contextmenu', prevent);

    rootEl.appendChild(wrap);
    touch.el = wrap;
    refreshTouch();
  }

  // ------------------------------------------------------------------ gamepad
  function padBtn(buttons, i) {
    const b = buttons && buttons[i];
    return !!b && (b.pressed === true || b.value > 0.5);
  }
  function padVal(buttons, i) {
    const b = buttons && buttons[i];
    if (!b) return 0;
    return typeof b.value === 'number' ? clamp(b.value, 0, 1) : (b.pressed ? 1 : 0);
  }
  /** True on the frame button `i` goes down. */
  function padEdge(buttons, i) {
    const p = padBtn(buttons, i) ? 1 : 0;
    const edge = p === 1 && padPrev[i] === 0;
    padPrev[i] = p;
    return edge;
  }

  function pollPad() {
    padSteer = 0;
    padGas = 0;
    padBrake = 0;
    padHand = false;
    padBoost = false;
    padLeft = false;
    padRight = false;
    padDir = -1;
    // Polling allocates inside the browser, so it only happens while a pad is plugged in.
    if (padBroken || padCount <= 0 || !nav || typeof nav.getGamepads !== 'function') return;
    let pads = null;
    try {
      pads = nav.getGamepads();
    } catch (err) {
      padBroken = true; // blocked by a permissions policy (framed page): never ask again
      return;
    }
    let pad = null;
    for (let i = 0; pads && i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected !== false && p.mapping === 'standard') {
        pad = p;
        break;
      }
    }
    if (!pad) return;
    const b = pad.buttons;
    const x = pad.axes && pad.axes.length > 0 ? pad.axes[0] : 0;
    const y = pad.axes && pad.axes.length > 1 ? pad.axes[1] : 0;
    padLeft = padBtn(b, 14);
    padRight = padBtn(b, 15);
    const up = padBtn(b, 12) || y < -STICK_MENU;
    const dn = padBtn(b, 13) || y > STICK_MENU;
    if (up) padDir = IDX.up;
    else if (dn) padDir = IDX.down;
    else if (padLeft || x < -STICK_MENU) padDir = IDX.left;
    else if (padRight || x > STICK_MENU) padDir = IDX.right;

    const a = padEdge(b, 0);
    const bb = padEdge(b, 1);
    const yy = padEdge(b, 3);
    const lb = padEdge(b, 4);
    const rb = padEdge(b, 5);
    const back = padEdge(b, 8);
    if (padEdge(b, 9)) now[IDX.pause] = 1;
    if (mode === 'menu') {
      if (a) now[IDX.confirm] = 1;
      if (bb) now[IDX.back] = 1;
    } else {
      const ax = Math.abs(x);
      padSteer = ax > STICK_DEADZONE ? Math.sign(x) * (ax - STICK_DEADZONE) / (1 - STICK_DEADZONE) : 0;
      padGas = padVal(b, 7);
      padBrake = padVal(b, 6);
      padHand = padBtn(b, 0);
      padBoost = padBtn(b, 1) || padBtn(b, 2);
      if (yy) now[IDX.recover] = 1;
      if (lb) now[IDX.repair] = 1;
      if (rb) now[IDX.horn] = 1;
      if (back) now[IDX.camera] = 1;
    }
    if (!input.usingGamepad && (padDir >= 0 || a || bb || padGas > 0.1 || padBrake > 0.1 || padSteer !== 0)) {
      input.usingGamepad = true;
    }
  }

  // ------------------------------------------------------------------ per frame
  function dirHeld(dir) {
    if (padDir === dir) return true;
    if (dir === IDX.up) return keys.gas > 0;
    if (dir === IDX.down) return keys.brake > 0;
    if (dir === IDX.left) return keys.left > 0;
    return keys.right > 0;
  }

  /**
   * Advance the input state by one frame: promote the actions that fired since the last
   * call, poll the gamepad, run the menu key-repeat and ramp the driving values.
   * @param {number} dt seconds since the last call
   */
  function update(dt) {
    if (!(dt > 0)) dt = 0;
    else if (dt > 0.1) dt = 0.1;
    input.frame = ++frame;
    for (let i = 0; i < now.length; i++) {
      now[i] = queued[i];
      queued[i] = 0;
    }
    pollPad();

    if (mode === 'menu') {
      if (padDir !== padDirPrev) {
        if (padDir >= 0) {
          now[padDir] = 1;
          repDir = padDir;
          repT = REPEAT_DELAY;
          repFresh = true;
        }
        padDirPrev = padDir;
      }
      if (repDir >= 0) {
        if (!dirHeld(repDir)) {
          repDir = -1;
        } else if (repFresh) {
          repFresh = false;
        } else {
          repT -= dt;
          while (repT <= 0) {
            now[repDir] = 1;
            repT += REPEAT_EVERY;
          }
        }
      }
      zeroDriving();
      return;
    }
    padDirPrev = padDir;

    const left = keys.left > 0 || tb.left.count > 0 || padLeft;
    const right = keys.right > 0 || tb.right.count > 0 || padRight;
    // BOOST on the touch pad holds the gas too: one thumb cannot press both.
    const gas = keys.gas > 0 || tb.gas.count > 0 || tb.boost.count > 0;
    const brake = keys.brake > 0 || tb.brake.count > 0;

    const aim = (right ? 1 : 0) - (left ? 1 : 0);
    if (aim === 0) steerRamp = moveToward(steerRamp, 0, STEER_OUT * dt);
    else steerRamp = moveToward(steerRamp, aim, (steerRamp * aim < 0 ? STEER_OUT : STEER_IN) * dt);
    gasRamp = moveToward(gasRamp, gas ? 1 : 0, PEDAL_RATE * dt);
    brakeRamp = moveToward(brakeRamp, brake ? 1 : 0, PEDAL_RATE * dt);

    input.steer = clamp(steerRamp + padSteer, -1, 1);
    input.throttle = gasRamp > padGas ? gasRamp : padGas;
    input.brake = brakeRamp > padBrake ? brakeRamp : padBrake;
    input.handbrake = keys.hand > 0 || tb.hand.count > 0 || padHand;
    input.boost = keys.boost > 0 || tb.boost.count > 0 || padBoost;
  }

  /**
   * @param {string} action one of ACTIONS
   * @returns {boolean} true only during the frame after the action fired
   */
  function pressed(action) {
    const i = IDX[action];
    return i !== undefined && now[i] === 1;
  }

  /** Mark an action as handled so nothing else reacts to it this frame. */
  function consume(action) {
    const i = IDX[action];
    if (i !== undefined) now[i] = 0;
  }

  /**
   * Register fn to run once, synchronously inside the first user gesture: a key press, a
   * mouse press, or the moment a first touch lifts (browsers only treat the release of a
   * touch as a gesture, so that is when sound may start).
   * @param {() => void} fn
   */
  function onFirstGesture(fn) {
    if (typeof fn === 'function') gestureFns.push(fn);
  }

  /** @param {'menu' | 'drive'} next */
  function setMode(next) {
    next = next === 'drive' ? 'drive' : 'menu';
    if (next === mode) return;
    mode = next;
    input.mode = next;
    // A press that opened or closed a screen must not also act on the next one.
    now.fill(0);
    queued.fill(0);
    repDir = -1;
    padDirPrev = padDir;
    zeroDriving();
    releaseTouch();
    refreshTouch();
  }

  /** @param {boolean | null} on true / false pins the on-screen controls, null = automatic */
  function forceTouch(on) {
    forced = typeof on === 'boolean' ? on : null;
    refreshTouch();
  }

  /** Let go of every key, button and pending action (focus was lost). */
  function releaseAll() {
    for (const code in down) down[code] = false;
    keys.gas = 0;
    keys.brake = 0;
    keys.left = 0;
    keys.right = 0;
    keys.hand = 0;
    keys.boost = 0;
    now.fill(0);
    queued.fill(0);
    padPrev.fill(0);
    repDir = -1;
    padDirPrev = -1;
    releaseTouch();
    zeroDriving();
  }

  /** Stop listening and remove the on-screen controls. */
  function destroy() {
    for (let i = 0; i < offs.length; i++) offs[i]();
    offs.length = 0;
    gestureFns.length = 0;
    releaseAll();
    if (touch.el && touch.el.parentNode && typeof touch.el.parentNode.removeChild === 'function') {
      touch.el.parentNode.removeChild(touch.el);
    }
    touch.el = null;
    for (let i = 0; i < tbList.length; i++) tbList[i].el = null;
  }

  // ------------------------------------------------------------------ wiring
  const CAPTURE = { capture: true };
  const WATCH = { capture: true, passive: true };
  const ACTIVE = { passive: false };
  listen(target, 'keydown', onKeyDown, CAPTURE);
  listen(target, 'keyup', onKeyUp, CAPTURE);
  listen(target, 'blur', releaseAll);
  listen(target, 'pointerdown', onPointerDownAny, WATCH);
  listen(target, 'touchstart', onTouchStartAny, WATCH);
  listen(target, 'touchend', onGestureEvent, WATCH);
  listen(target, 'mousedown', onGestureEvent, WATCH);
  listen(target, 'click', onGestureEvent, WATCH);
  listen(target, 'gamepadconnected', onPadConnected);
  listen(target, 'gamepaddisconnected', onPadDisconnected);
  listen(doc, 'visibilitychange', onVisibility);
  // The page is the game surface: it never scrolls, bounces or pinch-zooms.
  listen(doc, 'touchmove', prevent, ACTIVE);
  listen(doc, 'gesturestart', prevent, ACTIVE);

  return input;
}
