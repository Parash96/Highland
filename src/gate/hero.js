// Hero section init (owned by P1-gate-hero). Starts after gate.run() resolves.
// Phase 0 stub: the HTML hero title is the largest first paint; the scene is a static gradient.
import { createStub } from '../lib/contract.js';
import { mountScene } from '../fx/index.js';

export function initHero(root = document.getElementById('hero')) {
  if (!root) return createStub();
  const host = root.querySelector('[data-hero-scene]');
  const scene = host ? mountScene(host, 'mistRidge') : createStub();
  return { ...scene, ready: scene.ready };
}
