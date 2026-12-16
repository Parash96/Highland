// mountScene contract (FROZEN signature). P1-scenes owns this file; mistRidge belongs to P1-gate-hero and is
// picked up automatically from src/fx/mistRidge*.js (export `mountMistRidge`, `mount` or default) once it exists.
// Every scene: full tier (canvas 2D, <= dpr 1.5), lite tier (dpr 1, 30 fps, fewer elements), reduced motion (one still frame).
import { createStub } from '../lib/contract.js';
import { canvasScene } from './base.js';
import { embers } from './scenes/embers.js';
import { smokeCandle } from './scenes/smokeCandle.js';
import { ridgeParallax } from './scenes/ridgeParallax.js';
import { dawn } from './scenes/dawn.js';
import { brass } from './scenes/brass.js';
import { snow } from './scenes/snow.js';
import { ice } from './scenes/ice.js';
import { honey } from './scenes/honey.js';
import { forest } from './scenes/forest.js';
import { videoScene, VIDEO_NAMES } from './video.js';

export const SCENE_NAMES = [
  'mistRidge', 'embers', 'ridgeParallax', 'smokeCandle',
  'myth:dawn', 'myth:brass', 'myth:snow', 'myth:ice', 'myth:honey', 'myth:forest',
  ...VIDEO_NAMES.map((n) => `video:${n}`),
];
const PAINTERS = { embers, smokeCandle, 'myth:dawn': dawn, 'myth:brass': brass, 'myth:snow': snow, 'myth:ice': ice, 'myth:honey': honey, 'myth:forest': forest };
const mistLoaders = import.meta.glob('./mistRidge*.js');

function mountMist(el, opts) {
  const load = Object.values(mistLoaders)[0];
  if (!load) { // until gate-hero lands: a static gradient
    const layer = document.createElement('div');
    layer.className = 'scene'; layer.dataset.scene = 'mistRidge'; layer.setAttribute('aria-hidden', 'true'); el.appendChild(layer);
    return createStub({ dispose() { layer.remove(); } });
  }
  let inner = null, dead = false, started = false, prog = 0;
  const ready = load().then((m) => {
    const fn = m.mountMistRidge || m.mount || m.default; if (!fn || dead) return;
    inner = fn(el, opts); inner.setProgress?.(prog); if (started) inner.start?.(); return inner.ready;
  });
  return {
    ready, resize() { inner?.resize(); }, start() { started = true; inner?.start(); }, stop() { started = false; inner?.stop(); },
    setProgress(p) { prog = p; inner?.setProgress(p); }, dispose() { dead = true; inner?.dispose(); },
  };
}

/**
 * @param {HTMLElement} el container (should be position:relative or absolute)
 * @param {string} name one of SCENE_NAMES
 * @param {{tier?: 'full'|'lite'|'reduced'}} [opts] tier override (dev page); default follows lib/env.js
 */
export function mountScene(el, name, opts = {}) {
  if (!SCENE_NAMES.includes(name)) { console.warn('mountScene: unknown scene', name); return createStub(); }
  if (name === 'mistRidge') return mountMist(el, opts);
  if (name === 'ridgeParallax') return ridgeParallax(el, opts);
  if (name.startsWith('video:')) return videoScene(el, name.slice(6), { ...opts, mountFallback: mountScene });
  return canvasScene(el, name, PAINTERS[name], opts);
}
