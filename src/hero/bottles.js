// The real bottle photos (v2-assets: public/media/bottles/manifest.json). Sizes, native heights and the neck lip
// come from the manifest, never hard-coded: a bottle is never displayed above its native photo height.
const DIR = `${import.meta.env.BASE_URL}media/bottles/`;
/** Arc order, left to right (the split sends the first three left and the last three right). */
export const ORDER = ['bandipur', 'gurkhas-guns', 'yeti', 'highlander', 'virgin', 'challenger'];
export const NAMES = { bandipur: 'Bandipur', 'gurkhas-guns': 'Gurkhas & Guns', yeti: 'Yeti', highlander: 'Highlander', virgin: 'Virgin', challenger: 'Challenger' };

const num = (...v) => { for (const x of v) { const n = Number(x); if (Number.isFinite(n) && n > 0) return n; } return 0; };
function normalise(e) {
  const w = num(e.width, e.w), h = num(e.height, e.h);
  const native = Math.min(h || Infinity, num(e.native_bottle_px_height, e.nativeHeight, e.native_height, e.native, h));
  const lip = Array.isArray(e.lip) ? e.lip : e.lip ? [e.lip.x, e.lip.y] : [w / 2, h * 0.01];
  return {
    slug: e.slug, w, h, native: native || h, lip: [num(lip[0]) || w / 2, Number(lip[1]) || 0],
    src: DIR + (e.file || `${e.slug}.webp`),
    src1x: e.file_1x ? DIR + e.file_1x : null,
    w1x: num(e.width_1x),
  };
}

let cache = null;
/** @returns {Promise<Record<string, ReturnType<typeof normalise>>>} */
export function loadBottles() {
  cache ||= fetch(`${DIR}manifest.json`)
    .then((r) => (r.ok ? r.json() : { bottles: [] }))
    .catch(() => ({ bottles: [] }))
    .then((m) => {
      const list = Array.isArray(m) ? m : Array.isArray(m.bottles) ? m.bottles : Object.values(m.bottles || m);
      const out = {};
      for (const e of list) if (e && e.slug) out[e.slug] = normalise(e);
      // a missing entry still shows the file, at a modest size
      for (const s of [...ORDER, 'highlander-L']) out[s] ||= { slug: s, w: 230, h: 700, native: 420, lip: [115, 6], src: `${DIR}${s}.webp`, src1x: null, w1x: 0 };
      return out;
    });
  return cache;
}
