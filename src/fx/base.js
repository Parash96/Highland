// Shared canvas-2D scene runner for P1-scenes. Every painter is cheap: static layers are cached to
// offscreen canvases at build time, per-frame work is a handful of drawImage/gradient calls.
// Tiers: full = dpr<=1.5 @ display rate; lite = dpr 1 @ 30 fps with fewer elements; reduced = one still frame.
import { perfTier, DPR_CAP } from '../lib/env.js';

export const resolveTier = (opts) => (opts && opts.tier) || perfTier;

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function noise1(seed) {
  const r = rng(seed); const T = new Float32Array(256); for (let i = 0; i < 256; i++) T[i] = r();
  return (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return T[i & 255] + (T[(i + 1) & 255] - T[i & 255]) * u; };
}
export function fbm(n, x, oct = 4) { let s = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < oct; i++) { s += n(x * f) * a; t += a; a *= 0.5; f *= 2; } return s / t; }
/** Ridge polyline: y(x) = base + (fbm - .5) * amp */
export function ridgePoints(w, base, amp, seed, freq = 0.004, step = 6, oct = 4) {
  const n = noise1(seed); const pts = [];
  for (let x = -step; x <= w + step; x += step) pts.push([x, base + (fbm(n, x * freq + seed, oct) - 0.5) * amp]);
  return pts;
}
export function fillRidge(ctx, pts, h, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], h);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(pts[pts.length - 1][0], h); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
export const yAt = (pts, x) => { const i = Math.max(0, Math.min(pts.length - 2, Math.floor((x - pts[0][0]) / (pts[1][0] - pts[0][0])))); const a = pts[i], b = pts[i + 1]; return a[1] + (b[1] - a[1]) * ((x - a[0]) / (b[0] - a[0] || 1)); };
export function layer(w, h, draw) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); draw(c.getContext('2d'), w, h); return c; }
/** Soft radial sprite, `rgb` like '216,189,134'. */
export function glowSprite(size, rgb, peak = 1, falloff = 0.4) {
  return layer(size, size, (c) => { const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, `rgba(${rgb},${peak})`); g.addColorStop(falloff, `rgba(${rgb},${peak * 0.35})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(0, 0, size, size); });
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/**
 * @param {HTMLElement} el
 * @param {string} name scene id (sets the CSS background)
 * @param {(s:{w:number,h:number,lite:boolean,reduced:boolean,rng:Function})=>{draw:(ctx:CanvasRenderingContext2D,t:number,dt:number,p:number)=>void, still?:number}} factory
 */
export function canvasScene(el, name, factory, opts = {}) {
  const tier = resolveTier(opts);
  const lite = tier !== 'full', reduced = tier === 'reduced';
  const root = document.createElement('div');
  root.className = 'scene'; root.dataset.scene = name; root.dataset.tier = tier; root.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas'); root.appendChild(canvas);
  el.appendChild(root);
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, painter = null, raf = 0, running = false, visible = true, t = 0, last = 0, acc = 0, p = 0, disposed = false;
  const stats = { avg: 0, max: 0, frames: 0, tier };

  const build = () => {
    w = el.clientWidth || 1; h = el.clientHeight || 1;
    dpr = lite ? 1 : Math.min(window.devicePixelRatio || 1, DPR_CAP);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    painter = factory({ w, h, lite, reduced, rng });
    if (reduced) t = painter.still ?? 6;
    paint(0);
  };
  const paint = (dt) => {
    if (!painter) return;
    const t0 = performance.now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    painter.draw(ctx, t, dt, reduced ? (painter.stillP ?? 0.6) : p);
    const ms = performance.now() - t0; stats.frames++;
    stats.avg += (ms - stats.avg) * 0.05; if (stats.frames > 10) stats.max = Math.max(stats.max * 0.995, ms);
  };
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) { last = 0; return; }
    if (!last) last = now;
    acc += now - last; last = now;
    const step = lite ? 33 : 0; // lite: ~30 fps
    if (acc < step) return;
    const dt = Math.min(acc / 1000, 0.1); acc = 0; t += dt; paint(dt);
  };
  let rt = 0;
  const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (!disposed && (el.clientWidth !== w || el.clientHeight !== h)) build(); }, 120); });
  ro.observe(el);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '10% 0px' });
  io.observe(el);
  build();

  return {
    ready: Promise.resolve(), stats, tier,
    resize() { build(); },
    start() { if (reduced || running || disposed) return; running = true; last = 0; raf = requestAnimationFrame(loop); },
    stop() { running = false; cancelAnimationFrame(raf); },
    setProgress(v) { p = clamp(v); if (reduced) return; if (!running) paint(0); },
    dispose() { disposed = true; running = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); clearTimeout(rt); root.remove(); },
  };
}
