// Ported from gnr-concept (src/fx/lazy.js), read-only reference. Adapted for Highland Distillery.
// Lazy lifecycle for heavy effects: init when the element nears the viewport,
// dispose when it is far away again (two observers give some hysteresis so
// an effect does not thrash at the boundary).
// Desktop keeps an effect once built (each pauses its own loop off screen): rebuilding a
// WebGL scene on every pass recompiled its shaders mid-scroll, the main source of hitches.
// Phones still dispose (weak desktop GPUs keep too: a rebuild recompiles shaders, a >100 ms task), to keep GPU memory low.
import { isMobile } from './env.js';

/**
 * @param {Element} el
 * @param {() => Promise<{dispose: () => void}> | {dispose: () => void}} init
 * @param {{ near?: string, far?: string }} [opts]
 */
export function lazyEffect(el, init, { near = '60% 0px', far = '180% 0px', keep = !isMobile, idleStart = null } = {}) {
  let inst = null;
  let pending = null;
  let wantAlive = false;

  const start = () => {
    wantAlive = true;
    if (inst || pending) return;
    pending = Promise.resolve()
      .then(init)
      .then((i) => {
        pending = null;
        inst = i;
        if (!wantAlive) stop(); // scrolled far away while loading
      })
      .catch((err) => { pending = null; console.warn('Effect unavailable:', err); });
  };
  const stop = () => {
    wantAlive = false;
    if (!inst) return;
    try { inst.dispose(); } catch (err) { console.warn(err); }
    inst = null;
  };

  const nearIO = new IntersectionObserver(([e]) => { if (e.isIntersecting) start(); }, { rootMargin: near });
  nearIO.observe(el);
  if (!keep) new IntersectionObserver(([e]) => { if (!e.isIntersecting) stop(); }, { rootMargin: far }).observe(el);
  // optional: build in idle time (not while scrolling) when idleStart() says so, e.g. a weak desktop GPU,
  // where creating a WebGL context is a ~170 ms main-thread stall that would otherwise land mid-scroll
  if (idleStart && keep) {
    const go = () => { if (idleStart()) start(); };
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 8000 }); else setTimeout(go, 5000);
  }
  return { get instance() { return inst; } };
}

/** Tracks whether an element is on screen right now (for pausing render loops). */
export function onScreen(el, margin = '0px') {
  const state = { visible: false };
  const io = new IntersectionObserver(([e]) => { state.visible = e.isIntersecting; }, { rootMargin: margin });
  io.observe(el);
  state.disconnect = () => io.disconnect();
  return state;
}

/** A smoothed page-scroll velocity tracker (px per second). Call once per frame. */
export function velocityTracker(smooth = 10) {
  let lastY = window.scrollY;
  let lastT = performance.now();
  let vel = 0;
  return () => {
    const t = performance.now();
    const dt = (t - lastT) / 1000;
    if (dt <= 0) return vel;
    const y = window.scrollY;
    const raw = (y - lastY) / dt;
    vel += (raw - vel) * (1 - Math.exp(-dt * smooth));
    lastY = y; lastT = t;
    return vel;
  };
}
