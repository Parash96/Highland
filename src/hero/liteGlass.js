// The glass on phones, without WebGL (and the reduced-motion still): a pre-rendered sequence of the same 3D glass
// (fx/pour/render.js renders it from glassScene.js), the ice settled, then lifting and floating as the vodka fills, baked in, shown frame
// by frame for the sequence time; the stream is an SVG ribbon from the photo's lip to the surface.
// Frames: public/pour/v2/glass-NN.webp + frames.json { n, t0, t1, box: { size, cx, base, h } }.
import { glassRect } from './layout.js';
import { streamAt, fillAt, stageAt, lerp, clamp } from './timeline.js';

const DIR = `${import.meta.env.BASE_URL}pour/v2/`;

export function createLiteGlass(root, { still = false } = {}) {
  const el = document.createElement('div');
  el.className = 'lg';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<img class="lg__frame" alt="" decoding="async">'
    + '<svg class="lg__stream" width="100%" height="100%"><defs><linearGradient id="lg-s" x1="0" x2="1" y1="0" y2="0">'
    + '<stop offset="0" stop-color="#cfe3f2" stop-opacity=".85"/><stop offset=".3" stop-color="#cfe3f2" stop-opacity=".12"/>'
    + '<stop offset=".62" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".78" stop-color="#cfe3f2" stop-opacity=".1"/>'
    + '<stop offset="1" stop-color="#cfe3f2" stop-opacity=".8"/></linearGradient></defs><path fill="url(#lg-s)"/></svg>';
  root.appendChild(el);
  const img = el.querySelector('.lg__frame');
  const path = el.querySelector('path');
  let meta = null;
  let frames = [];
  let view = { w: innerWidth, h: innerHeight };
  let cur = -1;

  const ready = fetch(`${DIR}frames.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((m) => {
    if (!m) return;
    meta = m;
    frames = Array.from({ length: m.n }, (_, i) => `${DIR}glass-${String(i).padStart(2, '0')}.webp`);
    place();
  });
  /** fetch every frame ahead of the gesture (idle, after the hero has settled) */
  function preload() {
    ready.then(() => frames.forEach((src) => { const i = new Image(); i.decoding = 'async'; i.src = src; }));
  }
  function place() {
    if (!meta) return;
    const g = glassRect(view.w, view.h);
    const k = g.h / meta.box.h;
    const size = meta.box.size * k;
    el.style.setProperty('--lg-size', `${size.toFixed(1)}px`);
    img.style.transform = `translate3d(${(g.cx - meta.box.cx * k).toFixed(1)}px, ${(g.base - meta.box.base * k).toFixed(1)}px, 0)`;
  }
  function frameAt(t) {
    if (!meta) return -1;
    if (t < meta.t0) return 0;
    return Math.round(clamp((t - meta.t0) / (meta.t1 - meta.t0)) * (meta.n - 1));
  }

  return {
    ready, preload,
    show(on) { el.style.display = on ? '' : 'none'; },
    resize(w, h) { view = { w, h }; place(); },
    /** t: sequence time; pose: the photo bottle's pose (layout.js bottlePose) */
    set(t, pose) {
      const st = stageAt(t);
      el.style.setProperty('--lg-in', st.glass.toFixed(3));
      el.style.setProperty('--lg-y', `${((1 - st.glass) * 40).toFixed(1)}px`);
      const f = frameAt(t);
      if (f >= 0 && f !== cur) { cur = f; img.src = frames[f]; }
      // the stream: a tapered ribbon on a parabola from the lip to the surface
      const s = streamAt(t);
      if (!s.on || !pose || still) { path.setAttribute('d', ''); return; }
      const g = glassRect(view.w, view.h);
      const level = g.base - g.h * lerp(0.22, 0.5, fillAt(t));
      const [x0, y0] = pose.lip;
      const x1 = clamp(x0 - g.w * 0.05, g.cx - g.w * 0.2, g.cx + g.w * 0.22);
      const pt = (u) => [lerp(x0, x1, u), y0 + (level - y0) * u * u];
      const a = Math.min(1, s.tail), b = Math.min(1, s.head);
      const N = 16, L = [], R = [];
      for (let i = 0; i <= N; i++) {
        const u = lerp(a, b, i / N);
        const [x, y] = pt(u);
        const w = (2.2 + 1.4 * s.flow) / Math.sqrt(1 + 4 * u);
        L.push(`${(x - w).toFixed(1)},${y.toFixed(1)}`);
        R.unshift(`${(x + w).toFixed(1)},${y.toFixed(1)}`);
      }
      path.setAttribute('d', `M${L.join('L')}L${R.join('L')}Z`);
    },
    dispose() { el.remove(); },
  };
}
