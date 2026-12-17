// Ported from gnr-concept (src/lib/env.js), read-only reference. Adapted for Highland Distillery.
// Tiers follow design-system/MASTER.md:
//   'full'    WebGL bottles + scenes (desktop, decent GPU)
//   'lite'    phones / weak GPUs: 2.5D layered images, CSS/canvas scenes, particles <= 1500
//   'reduced' prefers-reduced-motion: no scrub or parallax, WebGL paused on a still frame
// DPR is capped at 1.5 everywhere. Override with ?tier=full|lite|auto (remembered).
const mq = (q) => window.matchMedia(q).matches;
const LS = (() => { try { return window.localStorage; } catch { return null; } })();
const lsGet = (k) => { try { return LS?.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { v == null ? LS?.removeItem(k) : LS?.setItem(k, v); } catch { /* private mode */ } };

export const DPR_CAP = 1.5;
export const reducedMotion = mq('(prefers-reduced-motion: reduce)');
export const isMobile = mq('(max-width: 820px)') || mq('(pointer: coarse)');

{
  const q = new URLSearchParams(location.search).get('tier');
  if (q === 'full' || q === 'lite') lsSet('hd-tier-override', q);
  else if (q === 'auto') lsSet('hd-tier-override', null);
}
const override = lsGet('hd-tier-override');

/** integrated / mobile / software renderers */
const WEAK_GPU = /intel(?!.*\barc\b)|\bmali\b|adreno|powervr|swiftshader|llvmpipe|softpipe|software|microsoft basic|virgl|vmware|mesa offscreen|\bsgx\b|videocore/i;
const touchApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
export function isWeakGpu(renderer) {
  if (!renderer) return false;
  if (/apple (m\d|gpu)/i.test(renderer) && !/intel|amd|radeon/i.test(renderer)) return /apple gpu/i.test(renderer) && touchApple;
  return WEAK_GPU.test(renderer);
}
const cores = navigator.hardwareConcurrency || 8;
const mem = navigator.deviceMemory || 8;
const cached = (() => { try { return JSON.parse(lsGet('hd-gpu') || 'null'); } catch { return null; } })();

/** Live bindings: read at use time. */
export let perfTier = 'full'; // 'full' | 'lite' | 'reduced'
export let lite = false; // true for 'lite' AND 'reduced' (no live WebGL motion)
export let tierSource = 'default';
export let gpuRenderer = cached?.r || null;
/** Particle caps and pixel ratios per tier (a mutated object). */
export const quality = { pixelRatio: DPR_CAP, particles: 1500, shadows: true, glass: true, floor: 0.85 };

function setTier(t, source) {
  perfTier = t; tierSource = source;
  lite = t !== 'full';
  const dpr = window.devicePixelRatio || 1;
  if (t === 'full') Object.assign(quality, { pixelRatio: Math.min(dpr, DPR_CAP), particles: 1500, shadows: true, glass: true, floor: 0.85 });
  else if (t === 'reduced') Object.assign(quality, { pixelRatio: 1, particles: 0, shadows: false, glass: false, floor: 1 });
  else Object.assign(quality, { pixelRatio: Math.min(dpr, isMobile ? 1.25 : 1), particles: isMobile ? 400 : 800, shadows: false, glass: false, floor: 0.7 });
  const root = document.documentElement;
  root.classList.toggle('perf-lite', lite);
  root.dataset.tier = t;
}
const decide = () => {
  if (reducedMotion) return setTier('reduced', 'prefers-reduced-motion');
  if (override === 'full' || override === 'lite') return setTier(override, 'override');
  if (isMobile) return setTier('lite', 'phone');
  if (cached?.tier) return setTier(cached.tier, 'cached');
  if (cores <= 4 || mem <= 4) return setTier('lite', 'cpu');
  setTier('full', 'unknown');
};
decide();

let probed = false;
let readyResolve;
const known = !!cached || !!override || isMobile || reducedMotion;
/** Resolves once the tier is trustworthy (known up front, or after the first renderer probed its context). */
export const tierReady = known ? Promise.resolve(perfTier) : new Promise((r) => { readyResolve = r; setTimeout(() => r(perfTier), 6000); });

/** Call right after `new THREE.WebGLRenderer(...)`. Reads the GPU name once, caches the verdict. */
export function probeGpu(renderer) {
  if (!probed) {
    probed = true;
    try {
      const gl = renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const r = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
      const weak = isWeakGpu(r) || cores <= 4 || mem <= 4;
      if (r !== cached?.r) lsSet('hd-gpu', JSON.stringify({ r, tier: weak ? 'lite' : 'full' }));
      gpuRenderer = r;
      if (!override && !isMobile && !reducedMotion && weak !== lite) setTier(weak ? 'lite' : 'full', 'probe');
    } catch { /* unknown GPU: stay on the default */ }
    readyResolve?.(perfTier);
  }
  return perfTier;
}

/** WebGL check: the API exists AND a context can really be made (blocklisted GPUs, disabled hardware acceleration
 *  and policy-disabled WebGL all expose the API but refuse a context, which made three log console errors). Probed
 *  once with a throwaway canvas, released at once. */
let glProbe;
export function webglAvailable() {
  if (glProbe !== undefined) return glProbe;
  if (typeof window.WebGLRenderingContext === 'undefined' && typeof window.WebGL2RenderingContext === 'undefined') return (glProbe = false);
  try {
    const c = document.createElement('canvas');
    const g = c.getContext('webgl2') || c.getContext('webgl');
    glProbe = !!g;
    g?.getExtension?.('WEBGL_lose_context')?.loseContext();
  } catch { glProbe = false; }
  return glProbe;
}

/** Skip three's synchronous shader-error check in production. */
export function tuneRenderer(renderer) {
  renderer.debug.checkShaderErrors = !import.meta.env.PROD;
  return renderer;
}

/** Yield to the browser so a long build does not block input or paint. */
export const yieldFrame = () => new Promise((r) => (globalThis.scheduler?.yield ? scheduler.yield().then(r) : setTimeout(r, 0)));

/** Dynamic resolution: call the returned function once per rendered frame. If the median of a
 *  40-frame window is over ~20 ms, apply(pr) lowers the ratio (never below `min`); if still slow
 *  at the floor, atFloor() runs once. Strong GPUs never see a change. */
let gpuScale = 1;
export function adaptiveResolution({ max = DPR_CAP, min = 1, apply, atFloor }) {
  const top = max;
  let pr = Math.max(min, Math.floor(max * gpuScale * 20) / 20);
  if (pr < max) apply(pr);
  const win = [];
  let last = 0;
  return () => {
    const now = performance.now();
    const dt = last ? now - last : 0;
    last = now;
    if (!dt || dt > 120 || (pr <= min && !atFloor)) return;
    win.push(dt);
    if (win.length < 40) return;
    win.sort((a, b) => a - b);
    const med = win[20];
    win.length = 0;
    if (med > 20 && pr <= min) { atFloor?.(); atFloor = null; last = 0; return; }
    if (med > 20) {
      const next = Math.floor(pr * Math.sqrt(16.7 / med) * 20) / 20;
      pr = Math.max(min, Math.min(pr - 0.1, next));
      gpuScale = Math.min(gpuScale, pr / top);
      apply(pr); last = 0;
    }
  };
}
