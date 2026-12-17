// v2: home-wide extras owned by v2-sections (brand marquee, shared grain overlay, etc.).
// main.js calls initExtras() once; v2-sections fills this in. Contract: {ready, resize, start, stop, setProgress, dispose}.
export function initExtras() {
  return { ready: Promise.resolve(), resize() {}, start() {}, stop() {}, setProgress() {}, dispose() {} };
}
