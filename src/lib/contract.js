// The module contract every mount/init returns (PLAN.md, "Revisions after the assistant review").
// Sections own ScrollTriggers; modules only receive progress via setProgress(0..1).
// Each real implementation must also define its lite-tier and reduced-motion behaviour.
/** @typedef {{ ready: Promise<void>, resize(): void, start(): void, stop(): void, setProgress(p: number): void, dispose(): void }} Mount */

/** @param {object} [extra] extra methods merged onto the contract (e.g. setHover)
 *  @returns {Mount} */
export function createStub(extra = {}) {
  return {
    ready: Promise.resolve(),
    resize() {},
    start() {},
    stop() {},
    setProgress() {},
    dispose() {},
    ...extra,
  };
}
