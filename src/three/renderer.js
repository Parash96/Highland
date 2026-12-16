// Shared WebGL renderer manager. FROZEN after P0.
// Rules: at most MAX_CANVASES live canvases per page, DPR capped at 1.5, adaptive resolution,
// three.js loaded lazily (dynamic import) and only on the full tier.
import { perfTier, quality, DPR_CAP, webglAvailable, tuneRenderer, probeGpu, adaptiveResolution } from '../lib/env.js';

export const MAX_CANVASES = 2;
const live = new Map(); // owner -> handle

let threePromise = null;
/** Lazy three.js. Never import 'three' statically outside src/three and src/fx. */
export const loadThree = () => (threePromise ||= import('three'));

export const canUseWebGL = () => perfTier === 'full' && webglAvailable();
export const liveCanvasCount = () => live.size;

/**
 * Acquire a canvas + WebGLRenderer for `owner` (a unique string) inside `container`.
 * Resolves to null when WebGL is unavailable, the tier is not 'full', or 2 canvases are already live:
 * the caller then uses its lite/static path.
 * @returns {Promise<null | { THREE: any, renderer: any, canvas: HTMLCanvasElement, setSize(w:number,h:number): void,
 *   frame(): void, release(): void }>}
 */
export async function acquireRenderer(owner, container, { alpha = true, antialias = false } = {}) {
  if (!canUseWebGL() || live.has(owner) || live.size >= MAX_CANVASES) return null;
  live.set(owner, null); // reserve the slot before the async import
  try {
    const THREE = await loadThree();
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'gl-canvas';
    const renderer = tuneRenderer(new THREE.WebGLRenderer({ canvas, alpha, antialias, powerPreference: 'high-performance' }));
    probeGpu(renderer);
    if (perfTier !== 'full') { renderer.dispose(); live.delete(owner); return null; } // the probe found a weak GPU
    let pr = Math.min(quality.pixelRatio, DPR_CAP);
    let size = [container.clientWidth || 1, container.clientHeight || 1];
    const apply = (v) => { pr = v; renderer.setPixelRatio(v); renderer.setSize(size[0], size[1], false); };
    renderer.setPixelRatio(pr);
    container.appendChild(canvas);
    const tick = adaptiveResolution({ max: pr, min: 1, apply });
    const handle = {
      THREE, renderer, canvas,
      setSize(w, h) { size = [w, h]; renderer.setSize(w, h, false); },
      frame: tick,
      release() {
        if (live.get(owner) !== handle) return;
        live.delete(owner);
        renderer.dispose();
        renderer.forceContextLoss?.();
        canvas.remove();
      },
    };
    live.set(owner, handle);
    return handle;
  } catch (err) {
    live.delete(owner);
    console.warn('WebGL unavailable, using the static path:', err);
    return null;
  }
}
