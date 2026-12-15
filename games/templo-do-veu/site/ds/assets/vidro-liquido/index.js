/**
 * Ponte Vanilla ESM do motor WebGL2 Liquid Glass (bilalgursen/liquid-glass, MIT)
 * para o Sistema de Design ViktorKav (Web, OBS 4K e módulos interativos).
 *
 * Usa o motor WebGL2 (`engine.js`), snapshot de fundo (`dom-snapshot.js`) e
 * física de atração/onda (`glass-gather.js`) compilados verbatim do kit original.
 * Sem WebGL2 ou com `prefers-reduced-motion`, degrada limpo para o CSS da casa.
 */
import {
  SPRINGS,
  clamp,
  getGlassEngine,
  lerp,
  stepSpring,
  surfaceColorOf,
} from './engine.js';
import { drawAround, drawDom } from './dom-snapshot.js';
import { GATHER, canGather, gatherPage, leanPage } from './glass-gather.js';

export { GATHER, SPRINGS, canGather, gatherPage, getGlassEngine, leanPage, stepSpring };

const DESIGN_HEIGHT = 120;
const OPTION_UNITS = 80;
const OPTICS_LENS = (OPTION_UNITS * 1.35) / 120;
const TRAVEL_W = 0.12;
const TRAVEL_H = 0.35;

const montados = new WeakMap();

function criarCanvasVidro(host, zIndex = -1) {
  const canvas = document.createElement('canvas');
  canvas.width = 0;
  canvas.height = 0;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.glassCanvas = '1';
  Object.assign(canvas.style, {
    position: 'absolute',
    pointerEvents: 'none',
    zIndex: String(zIndex),
    left: '0px',
    top: '0px',
    width: '0px',
    height: '0px',
  });
  if (zIndex < 0) host.prepend(canvas);
  else host.appendChild(canvas);
  return canvas;
}

function cantoPx(el, w, h) {
  const s = getComputedStyle(el);
  const parse = (val) => (val.endsWith('%') ? (Math.min(w, h) * parseFloat(val)) / 100 : parseFloat(val) || 0);
  const r = parse(s.borderTopLeftRadius);
  return r >= Math.min(w, h) / 2 - 0.5 ? null : r;
}

function ehModoClaro() {
  return document.documentElement.dataset.modo === 'claro';
}

function montarCamada(host, opcoes = {}) {
  if (!host || typeof window === 'undefined') return () => {};
  if (montados.has(host)) return montados.get(host);
  // Guardrail anti-vidro-sobre-vidro
  if (host.parentElement?.closest('[data-glass-host]')) return () => {};

  const engine = getGlassEngine();
  if (!engine) return () => {};

  const isBotao = opcoes.tipo === 'botao';
  const material = opcoes.material || (isBotao ? 'clear' : 'clear');
  const clear = material === 'clear';
  const swell = opcoes.swell ?? isBotao;
  const pull = opcoes.pull ?? isBotao;
  const live = opcoes.live ?? false;
  const blur = opcoes.blur ?? (isBotao ? 0.6 : 3);

  host.dataset.glassHost = '';
  const canvas = criarCanvasVidro(host, -1);
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let w = host.offsetWidth || 1;
  let h = host.offsetHeight || 1;
  let corner = cantoPx(host, w, h);
  let surface = [0.04, 0.05, 0.08];
  let color = [0.07, 0.09, 0.14];
  let border = [0.49, 0.84, 1.0];
  let borderAlpha = 0.42;
  let darkGlass = !ehModoClaro();
  let ready = false;
  let hovered = false;
  let pressed = false;
  let lastPaint = 0;

  // Molas exatas do bilalgursen/liquid-glass (hoverX e hoverY fora de fase = wobble líquido!)
  const pressS = { x: 0, v: 0 };
  const growX = { x: 0, v: 0 };
  const growY = { x: 0, v: 0 };
  const scaleS = { x: 1, v: 0 };

  const lerCores = () => {
    w = Math.max(1, host.offsetWidth);
    h = Math.max(1, host.offsetHeight);
    corner = cantoPx(host, w, h);
    const s = engine.resolveColor(surfaceColorOf(host.parentElement));
    surface = [s[0], s[1], s[2]];
    const modoLocal = host.closest('[data-modo]')?.dataset?.modo;
    const claro = modoLocal ? modoLocal === 'claro' : ehModoClaro();
    darkGlass = !claro;

    if (clear) {
      const customTint = opcoes.tintColor || getComputedStyle(host).getPropertyValue('--glass-tint').trim();
      if (customTint) {
        const tc = engine.resolveColor(customTint);
        color = [tc[0], tc[1], tc[2]];
      } else {
        color = claro ? [0.97, 0.985, 1.0] : [0.06, 0.09, 0.14];
      }
      if (opcoes.borderColor) {
        const bc = engine.resolveColor(opcoes.borderColor);
        border = [bc[0], bc[1], bc[2]];
      } else {
        border = claro ? [0.0, 0.58, 0.78] : [0.48, 0.86, 1.0];
      }
      borderAlpha = opcoes.borderAlpha ?? (claro ? 0.28 : 0.44);
    } else {
      const had = 'glassReady' in host.dataset;
      if (had) delete host.dataset.glassReady;
      const st = getComputedStyle(host);
      const fill = engine.resolveColor(st.backgroundColor);
      if (had) host.dataset.glassReady = '';
      color = fill[3] > 0.05 ? [fill[0], fill[1], fill[2]] : claro ? [0.05, 0.07, 0.11] : [0.95, 0.965, 0.99];
      border = claro ? [0.16, 0.22, 0.34] : [0.92, 0.97, 1.0];
      borderAlpha = opcoes.borderAlpha ?? 0.16;
    }
  };

  lerCores();

  const view = {
    canvas,
    ctx,
    dirty: true,
    visible: true,
    pull,
    button: isBotao,
    grow: 1,
    step: (dt, reduced) => {
      if (reduced) {
        pressS.x = pressed ? 1 : 0;
        growX.x = growY.x = 0;
        scaleS.x = 1;
        pressS.v = growX.v = growY.v = scaleS.v = 0;
        view.grow = 1;
        return false;
      }
      const alvoPress = pressed ? 1 : 0;
      const alvoGrow = swell && (hovered || pressed) ? 1 : 0;
      const alvoScale = swell ? (pressed ? 1.045 : hovered ? 1.022 : 1) : 1;

      const a = stepSpring(pressS, alvoPress, SPRINGS.press, dt);
      const b = stepSpring(growX, alvoGrow, SPRINGS.hoverX, dt);
      const c = stepSpring(growY, alvoGrow, SPRINGS.hoverY, dt);
      const d = stepSpring(scaleS, alvoScale, SPRINGS.press, dt);
      view.grow = scaleS.x;

      if (clear && live && view.visible) {
        const agora = performance.now();
        if (agora - lastPaint > 48) {
          lastPaint = agora;
          view.repaint = true;
        }
        return true;
      }
      return a || b || c || d;
    },
    lens: (refresh) => {
      if (refresh) lerCores();
      if (w < 4 || h < 4) return null;
      const rect = host.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return null;

      const pc = clamp(pressS.x);
      const gx = swell ? growX.x : 0;
      const gy = swell ? growY.x : 0;
      const hx = (w / 2) * (1 + 0.032 * gx);
      const hy = (h / 2) * (1 + 0.048 * gy);
      const unit = Math.max(h / DESIGN_HEIGHT, 0.2);
      const radius = corner === null ? Math.min(hx, hy) : Math.min(corner * (1 + 0.06 * gx), hx, hy);
      const bevelBase = isBotao ? lerp(38, 54, pc) : 46;
      const bevel = corner === null ? bevelBase : Math.min(bevelBase, (radius / unit) * 1.25);

      const padX = isBotao ? 18 : 14;
      const padTop = isBotao ? 16 : 12;
      const padBottom = isBotao ? 26 : 18;
      const tint = opcoes.tint ?? (isBotao ? (darkGlass ? 0.56 : 0.72) : (darkGlass ? 0.68 : 0.80));
      const px = view.pulled?.sx ?? 1;

      return {
        left: -padX,
        top: -padTop,
        width: Math.ceil(w + padX * 2),
        height: Math.ceil(h + padTop + padBottom),
        unit,
        cx: padX + w / 2,
        cy: padTop + h / 2,
        hx,
        hy,
        radius,
        bodyX: 0,
        bevel,
        band: corner === null ? undefined : bevel * 0.35,
        shadow: isBotao ? 0.14 * lerp(0.65, 1, pc) : 0.08,
        shadowSoftness: isBotao ? 32 : 24,
        shadowOffset: isBotao ? 18 : 12,
        shadowFlush: !isBotao,
        strength: clear ? 1 : 0.92,
        color,
        border,
        borderAlpha: clear ? borderAlpha : 0.32,
        borderWidth: isBotao ? 1.15 : 1.0,
        surface,
        edgeClear: clear ? 0.18 : 0.24,
        cursorLight: opcoes.cursorLight ?? true,
        pointerLight: true,
        tune: isBotao
          ? {
              rim: 1.15,
              fresnel: 1.1,
              reflection: 1.05,
              caustic: 0.9,
              saturation: 1.45,
              bendCurve: 1.6,
              bendDepth: 1.0,
            }
          : {
              rim: 0.95,
              fresnel: 0.75,
              reflection: 0.65,
              caustic: 0.45,
              saturation: 1.5,
              bendCurve: 10,
              bendDepth: 0.75,
              frostEdge: 1.0,
            },
        refraction: clear
          ? {
              paint: (back) => {
                const lx = rect.left - padX;
                const ly = rect.top - padTop;
                const region = {
                  left: lx,
                  top: ly,
                  right: lx + w + padX * 2,
                  bottom: ly + h + padTop + padBottom,
                };
                drawDom(back, document.body, {
                  origin: { left: lx, top: ly },
                  region,
                  pinnedIn: region,
                  skip: (el) => el === host || el === canvas || el.hasAttribute('data-glass-skip'),
                  onStale: () => {
                    view.dirty = true;
                    engine.wake();
                  },
                });
                return true;
              },
              refract: isBotao ? lerp(42, 34, pc) : 28,
              magnify: isBotao ? 0.06 * pc : 0,
              dispersion: isBotao ? 0.14 : 0.06,
              blurCenter: isBotao ? 0.45 : 1.2,
              blurEdge: isBotao ? 2.1 : 2.6,
              frost: clamp(tint),
              blur,
              blurMix: 1,
              radial: isBotao ? undefined : 0.055,
            }
          : undefined,
        reflection: clear
          ? {
              height: h,
              paint: (around, reach) => {
                drawAround(
                  around,
                  document.body,
                  {
                    left: rect.left - padX,
                    top: rect.top - padTop,
                    width: w + padX * 2,
                    height: h + padTop + padBottom,
                  },
                  reach,
                  {
                    skip: (el) => el === host || el === canvas || el.hasAttribute('data-glass-skip'),
                    onStale: () => {
                      view.dirty = true;
                      engine.wake();
                    },
                  }
                );
              },
            }
          : undefined,
        screenX: rect.left + rect.width / 2,
        screenY: rect.top + rect.height / 2,
        scale: rect.width / Math.max(w * px, 1e-3),
      };
    },
    drawn: () => {
      if (ready) return;
      ready = true;
      host.dataset.glassReady = '';
    },
    lost: () => {
      delete host.dataset.glassReady;
      view.grow = 1;
    },
  };

  const dirty = () => {
    view.dirty = true;
    engine.wake();
  };
  const onDown = () => {
    if (host.matches(':disabled,[aria-disabled="true"]')) return;
    pressed = true;
    engine.light(view);
    dirty();
  };
  const onUp = () => {
    pressed = false;
    dirty();
  };
  const onEnter = (e) => {
    if (e.pointerType !== 'mouse' || host.matches(':disabled,[aria-disabled="true"]')) return;
    hovered = true;
    dirty();
  };
  const onLeave = () => {
    pressed = false;
    hovered = false;
    dirty();
  };

  if (swell) {
    host.addEventListener('pointerdown', onDown);
    host.addEventListener('pointerup', onUp);
    host.addEventListener('pointercancel', onUp);
    host.addEventListener('pointerenter', onEnter);
    host.addEventListener('pointerleave', onLeave);
  }

  const io = new IntersectionObserver(([entry]) => {
    view.visible = entry.isIntersecting;
    dirty();
  });
  io.observe(host);

  const ro = new ResizeObserver(dirty);
  ro.observe(host);

  const mo = new MutationObserver(dirty);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-modo'] });

  const onScroll = () => {
    if (clear && view.visible) {
      view.repaint = true;
      engine.wake();
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  const unreg = engine.add(view);

  const limpar = () => {
    unreg();
    io.disconnect();
    ro.disconnect();
    mo.disconnect();
    window.removeEventListener('scroll', onScroll);
    if (swell) {
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointercancel', onUp);
      host.removeEventListener('pointerenter', onEnter);
      host.removeEventListener('pointerleave', onLeave);
    }
    delete host.dataset.glassReady;
    canvas.remove();
    montados.delete(host);
  };

  montados.set(host, limpar);
  return limpar;
}

export function montarBotaoVidro(el, opcoes = {}) {
  return montarCamada(el, { tipo: 'botao', material: 'clear', pull: true, swell: true, ...opcoes });
}

export function montarCartaoVidro(el, opcoes = {}) {
  return montarCamada(el, { tipo: 'cartao', material: 'clear', pull: false, swell: false, ...opcoes });
}

/**
 * Monta a lente viajante (Travel · GlassLens do bilalgursen/liquid-glass) em qualquer controle segmentado.
 * Funciona com clique, teclado e arraste por dedo no celular!
 */
export function montarLenteSegmentada(root) {
  if (!root || typeof window === 'undefined') return () => {};
  if (montados.has(root)) return montados.get(root);
  const engine = getGlassEngine();
  if (!engine) return () => {};

  const canvas = criarCanvasVidro(root, 4);
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const getBotoes = () => Array.from(root.querySelectorAll('button, [role="radio"], [role="tab"]'));
  const getAtivo = () =>
    getBotoes().find(
      (b) =>
        b.getAttribute('aria-pressed') === 'true' ||
        b.getAttribute('aria-checked') === 'true' ||
        b.getAttribute('aria-selected') === 'true'
    ) || getBotoes()[0];

  const boxDe = (el) => {
    const a = root.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    const r = cantoPx(el, b.width, b.height);
    return {
      el,
      x: b.left - a.left + b.width / 2,
      y: b.top - a.top + b.height / 2,
      w: b.width,
      h: b.height,
      r,
    };
  };

  let active = false;
  let pressed = false;
  let dragX = null;
  let target = null;
  let ultimoAtivo = getAtivo();
  let surface = [0.07, 0.09, 0.14];
  let color = [0.14, 0.22, 0.34];

  const mx = { x: 0, v: 0 };
  const my = { x: 0, v: 0 };
  const mw = { x: 0, v: 0 };
  const mh = { x: 0, v: 0 };
  const mr = { x: 8, v: 0 };
  const press = { x: 0, v: 0 };

  const place = (b) => {
    mx.x = b.x;
    my.x = b.y;
    mw.x = b.w;
    mh.x = b.h;
    mr.x = b.r ?? Math.min(b.w, b.h) / 2;
    mx.v = my.v = mw.v = mh.v = mr.v = 0;
  };

  const lerCores = () => {
    const s = engine.resolveColor(surfaceColorOf(root));
    surface = [s[0], s[1], s[2]];
    color = ehModoClaro() ? [0.96, 0.99, 1.0] : [0.06, 0.10, 0.16];
  };

  const stop = () => {
    active = false;
    press.x = press.v = 0;
    delete root.dataset.glassMoving;
    delete root.dataset.glassTraveling;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.width = 0;
    canvas.height = 0;
    canvas.style.width = '0px';
    canvas.style.height = '0px';
  };

  const paintOptions = (back, front) => {
    const rb = root.getBoundingClientRect();
    const claro = ehModoClaro();
    const corSel = claro ? '#00759e' : '#88f0ff';
    const corNormal = claro ? '#4a566b' : '#9aa7bf';
    back.fillStyle = claro ? '#eef3fa' : '#0b1019';
    back.fillRect(0, 0, rb.width, rb.height);
    for (const btn of getBotoes()) {
      const b = btn.getBoundingClientRect();
      const x = b.left - rb.left + b.width / 2;
      const y = b.top - rb.top + b.height / 2;
      const st = getComputedStyle(btn);
      const font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      const texto = btn.textContent.trim();
      for (const [c, fill] of [[back, corNormal], [front, corSel]]) {
        c.save();
        c.font = font;
        c.fillStyle = fill;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(texto, x, y);
        c.restore();
      }
    }
  };

  const view = {
    canvas,
    ctx,
    dirty: false,
    visible: true,
    step: (dt, reduced) => {
      if (!active || !target) return false;
      if (reduced) {
        stop();
        return false;
      }
      const goal = dragX !== null ? { ...target, x: dragX } : target;
      const springPos = dragX !== null ? SPRINGS.drag : SPRINGS.slide;
      const a = stepSpring(mx, goal.x, springPos, dt);
      const b = stepSpring(my, goal.y, springPos, dt);
      const c = stepSpring(mw, goal.w, SPRINGS.slide, dt);
      const d = stepSpring(mh, goal.h, SPRINGS.slide, dt);
      const f = stepSpring(mr, goal.r ?? Math.min(goal.w, goal.h) / 2, SPRINGS.slide, dt);

      const dist = Math.hypot(mx.x - target.x, my.x - target.y);
      const traveling = dist > 2.5 || Math.abs(mx.v) > 12;
      const open = pressed || traveling;
      const e = stepSpring(press, open ? 1 : 0, SPRINGS.press, dt);

      if (!open) delete root.dataset.glassTraveling;
      else if ('glassMoving' in root.dataset) root.dataset.glassTraveling = '';

      const moving = a || b || c || d || e || f;
      if (!moving && !pressed) stop();
      return moving;
    },
    lens: () => {
      if (!active || !target) return null;
      const p = clamp(press.x, -0.12, 1.15);
      const pc = clamp(press.x);
      const frost = 1 - pc;
      const padX = 16;
      const tall = Math.max(target.h, mh.x, 24);
      const padTop = Math.round(tall * 0.35 + 6);
      const padBottom = Math.round(tall * 0.95 + 8);
      const box = root.getBoundingClientRect();
      const unit = Math.max(mh.x / OPTION_UNITS, 0.25);
      const swell = 1 + TRAVEL_H * p;
      const hx = (mw.x / 2) * (1 + TRAVEL_W * p);
      const hy = (mh.x / 2) * swell;
      const bevel = lerp(OPTION_UNITS * 0.42, 62 * OPTICS_LENS, pc);
      const pill = target.r === null;
      const radius = pill ? 999 : Math.min(mr.x * swell, hx, hy);

      return {
        left: -padX,
        top: -padTop,
        width: Math.ceil(root.offsetWidth + 2 * padX),
        height: Math.ceil(root.offsetHeight + padTop + padBottom),
        unit,
        cx: padX + mx.x,
        cy: padTop + my.x,
        hx,
        hy,
        radius,
        bodyX: 0,
        bevel: pill ? bevel : Math.min(bevel, (radius / unit) * 1.2),
        band: pill ? undefined : bevel * 0.35,
        shadow: 0.14 * lerp(0.55, 1, pc),
        shadowSoftness: 32 * OPTICS_LENS * lerp(0.6, 1, pc),
        shadowOffset: 18 * OPTICS_LENS * lerp(0.5, 1, pc),
        strength: pc,
        color,
        border: ehModoClaro() ? [0.0, 0.62, 0.84] : [0.46, 0.88, 1.0],
        borderAlpha: 0.52 * pc,
        borderWidth: 1.15,
        surface,
        edgeClear: 0,
        refraction: {
          paint: (back, front) => {
            back.translate(padX, padTop);
            front.translate(padX, padTop);
            paintOptions(back, front);
          },
          refract: lerp(6, 37, pc) * OPTICS_LENS * lerp(0.06, 1, pc),
          magnify: 0.14 * pc,
          dispersion: 0.14 * pc,
          blurCenter: lerp(0.3, 2.4, frost),
          blurEdge: lerp(1.8, 3.0, frost),
          frost: frost * 0.22,
        },
        cursorLight: true,
        pointerLight: true,
        reflection: {
          height: tall,
          paint: (around, reach) => {
            drawAround(
              around,
              document.body,
              {
                left: box.left - padX,
                top: box.top - padTop,
                width: root.offsetWidth + 2 * padX,
                height: root.offsetHeight + padTop + padBottom,
              },
              reach,
              {
                skip: (el) => el === canvas || el.hasAttribute('data-glass-skip'),
                onStale: () => {
                  view.dirty = true;
                  engine.wake();
                },
              }
            );
          },
        },
        screenX: box.left + mx.x,
        screenY: box.top + my.x,
      };
    },
    drawn: () => {
      if (!active || 'glassMoving' in root.dataset) return;
      root.dataset.glassMoving = '';
      root.dataset.glassTraveling = '';
    },
    lost: () => {
      pressed = false;
      dragX = null;
      stop();
    },
  };

  const iniciarViagem = (origemEl, destinoEl) => {
    if (!destinoEl) return;
    lerCores();
    const bOrig = origemEl ? boxDe(origemEl) : boxDe(destinoEl);
    const bDest = boxDe(destinoEl);
    if (!active) place(bOrig);
    target = bDest;
    active = true;
    view.dirty = true;
    engine.light(view, { brief: true });
    engine.wake();
  };

  // Observa mudanças de aria-pressed / aria-checked / aria-selected nos botões filhos
  const mo = new MutationObserver(() => {
    const novo = getAtivo();
    if (novo && novo !== ultimoAtivo) {
      iniciarViagem(ultimoAtivo, novo);
      ultimoAtivo = novo;
    }
  });
  mo.observe(root, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-checked', 'aria-selected'] });

  // Arraste tátil da lente (funciona com dedo no celular e mouse no desktop!)
  const onDown = (e) => {
    const btn = e.target.closest('button, [role="radio"], [role="tab"]');
    if (!btn || !root.contains(btn)) return;
    pressed = true;
    lerCores();
    const cur = getAtivo() || btn;
    if (!active) place(boxDe(cur));
    target = boxDe(btn);
    active = true;
    view.dirty = true;
    engine.wake();
  };

  const onMove = (e) => {
    if (!pressed) return;
    const rb = root.getBoundingClientRect();
    const x = e.clientX - rb.left;
    const list = getBotoes().map(boxDe);
    if (!list.length) return;
    const minX = Math.min(...list.map((o) => o.x));
    const maxX = Math.max(...list.map((o) => o.x));
    dragX = clamp(x, minX, maxX);
    let maisPerto = list[0];
    let best = Infinity;
    for (const o of list) {
      const d = Math.abs(o.x - dragX);
      if (d < best) {
        best = d;
        maisPerto = o;
      }
    }
    target = maisPerto;
    view.dirty = true;
    engine.wake();
  };

  const onUp = () => {
    if (!pressed) return;
    pressed = false;
    const eraArraste = dragX !== null;
    dragX = null;
    if (eraArraste && target?.el && target.el !== getAtivo()) {
      target.el.click();
    }
    view.dirty = true;
    engine.wake();
  };

  root.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  const unreg = engine.add(view);
  const limpar = () => {
    unreg();
    mo.disconnect();
    root.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    stop();
    canvas.remove();
    montados.delete(root);
  };
  montados.set(root, limpar);
  return limpar;
}

/**
 * Efeito Arrive (`glass-gather`): a página se inclina sutilmente em direção ao ponto de pouso,
 * libera com uma crista óptica e o elemento entra nítido de um micro-blur.
 */
export function dispararChegadaVidro(el, opcoes = {}) {
  if (!el || typeof window === 'undefined') return () => {};
  const rect = el.getBoundingClientRect();
  const x = opcoes.x ?? rect.left + rect.width / 2;
  const y = opcoes.y ?? rect.top + rect.height / 2;
  let stopGather = null;
  const zAnterior = el.style.zIndex;
  const posAnterior = el.style.position;
  if (canGather() && rect.width > 0 && rect.height > 0) {
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.style.zIndex = '2147483000';
    stopGather = gatherPage({ x, y, span: opcoes.span ?? 380, haze: opcoes.haze ?? 14 });
    window.setTimeout(() => {
      el.style.zIndex = zAnterior;
      el.style.position = posAnterior;
    }, 1500);
  }
  el.classList.remove('vk-glass-in');
  void el.offsetWidth;
  el.classList.add('vk-glass-in');
  return () => {
    stopGather?.();
    el.style.zIndex = zAnterior;
    el.style.position = posAnterior;
  };
}

/**
 * Troca de rótulo letra a letra saindo de um micro-blur (GlassSwap do bilalgursen/liquid-glass).
 */
export function trocarTextoVidro(el, novoTexto) {
  if (!el) return;
  const reduzido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduzido) {
    el.textContent = novoTexto;
    return;
  }
  el.textContent = '';
  const frag = document.createDocumentFragment();
  Array.from(String(novoTexto)).forEach((ch, idx) => {
    const sp = document.createElement('span');
    sp.className = 'vk-glass-letter';
    sp.style.setProperty('--glass-c', String(idx));
    sp.textContent = ch;
    frag.appendChild(sp);
  });
  el.appendChild(frag);
}

/**
 * Monta automaticamente todos os controles e cartões marcados com atributos declarativos:
 *  - `[data-vidro-lente]`  -> lente viajante óptica em controles segmentados
 *  - `[data-vidro-botao]`  -> botão de vidro líquido (wobble, pull, glow)
 *  - `[data-vidro-cartao]` -> cartão/overlay de vidro com refração de borda (`data-vidro-vivo` para live)
 */
export function iniciarVidroLiquido(raiz = document) {
  const limpezas = [];
  raiz.querySelectorAll('[data-vidro-lente]').forEach((el) => {
    limpezas.push(montarLenteSegmentada(el));
  });
  raiz.querySelectorAll('[data-vidro-botao]').forEach((el) => {
    const material = el.dataset.vidroMaterial === 'tinted' ? 'tinted' : 'clear';
    const pull = el.dataset.vidroPull !== 'nao';
    limpezas.push(montarBotaoVidro(el, { material, pull }));
  });
  raiz.querySelectorAll('[data-vidro-cartao]').forEach((el) => {
    const live = el.hasAttribute('data-vidro-vivo');
    const blur = el.dataset.vidroBlur ? Number(el.dataset.vidroBlur) : 3;
    const tint = el.dataset.vidroTint ? Number(el.dataset.vidroTint) : undefined;
    limpezas.push(montarCartaoVidro(el, { live, blur, tint }));
  });
  return () => limpezas.forEach((fn) => fn());
}
