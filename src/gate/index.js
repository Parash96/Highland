// gate.run() contract. FROZEN signature; P1-gate-hero replaces the body (loader, emblem draw, age gate).
// Resolves after "Yes", or immediately if remembered. Phase 0 stub resolves immediately and never shows the dialog.
import { createStub } from '../lib/contract.js';

export const gate = {
  /** @returns {Promise<void>} */
  run() { return Promise.resolve(); },
};

/** Gate module init (same contract as every module). */
export function initGate(root = document.getElementById('gate')) {
  return createStub();
}
