// mountScene contract. FROZEN signature; P1-gate-hero (mistRidge) and P1-scenes (the rest) replace the stubs.
// Phase 0 stub: a static gradient per scene. Real scenes need a lite tier (CSS/canvas, particles <= 1500)
// and a reduced-motion still frame; modules receive progress only (sections own ScrollTriggers).
import { createStub } from '../lib/contract.js';

export const SCENE_NAMES = [
  'mistRidge', 'embers', 'ridgeParallax', 'smokeCandle',
  'myth:dawn', 'myth:brass', 'myth:snow', 'myth:ice', 'myth:honey', 'myth:forest',
];

// brand scene -> [top, bottom] stops, over ink
const GRADIENTS = {
  mistRidge: ['#0f0f10', '#1d2328'],
  embers: ['#0f0f10', '#2a1510'],
  ridgeParallax: ['#17171a', '#222a30'],
  smokeCandle: ['#0f0f10', '#2b2116'],
  'myth:dawn': ['#0f0f10', '#4a2a14'],
  'myth:brass': ['#0f0f10', '#4a3012'],
  'myth:snow': ['#0f0f10', '#14214a'],
  'myth:ice': ['#0f0f10', '#0f3550'],
  'myth:honey': ['#0f0f10', '#4a3410'],
  'myth:forest': ['#0f0f10', '#123222'],
};

/**
 * @param {HTMLElement} el container
 * @param {string} name one of SCENE_NAMES
 * @param {object} [opts]
 * @returns {{ ready: Promise<void>, resize(): void, start(): void, stop(): void, setProgress(p:number): void, dispose(): void }}
 */
export function mountScene(el, name, opts = {}) {
  if (!SCENE_NAMES.includes(name)) { console.warn('mountScene: unknown scene', name); return createStub(); }
  const [a, b] = GRADIENTS[name];
  const layer = document.createElement('div');
  layer.className = 'scene-stub';
  layer.dataset.scene = name;
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = `position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,${a} 0%,${b} 100%)`;
  el.appendChild(layer);
  return createStub({ dispose() { layer.remove(); } });
}
