// Page transition (owned by P1-sections): a clip-path wipe in the brand tint with a shared bottle silhouette.
// Contract: transition.leave(href) / transition.arrive(). Phase 0 stub navigates immediately.
import { createStub } from '../lib/contract.js';

export const transition = {
  /** @param {string} href @returns {Promise<void>} */
  leave(href) { location.assign(href); return Promise.resolve(); },
  /** @returns {Promise<void>} */
  arrive() { return Promise.resolve(); },
};

export function initTransition() {
  return createStub();
}
