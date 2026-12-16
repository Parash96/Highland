// The Range section init (owned by P1-sections). Pinned horizontal road with 6 bottle slots.
// Phase 0 stub: mounts the static bottle stub into every [data-bottle-slot]. Real version: one canvas,
// live glass on the focused bottle only, sprites for the rest, vertical keyboard-friendly fallback.
import { createStub } from '../lib/contract.js';
import { mountBottle } from '../three/bottle.js';

export function initRange(root = document.getElementById('range')) {
  if (!root) return createStub();
  const bottles = [...root.querySelectorAll('[data-bottle-slot]')].map((slot) => mountBottle(slot, slot.dataset.bottleSlot, { interactive: false }));
  return createStub({
    ready: Promise.all(bottles.map((b) => b.ready)).then(() => {}),
    dispose() { bottles.forEach((b) => b.dispose()); },
  });
}
