// Tileable 5-octave value-noise fbm, baked row by row into a Float32Array (0..1).
// Lattice values are precomputed per octave, so a pixel costs a few table reads instead of
// 20 sin() hashes. Async: yields every `rowsPerSlice` rows so it never holds a frame.
import { yieldFrame } from '../../lib/env.js';

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

/**
 * @param {number} w width  @param {number} h height
 * @param {number} perX lattice period across  @param {number} perY lattice period down
 * @param {{ tileY?: boolean, rowsPerSlice?: number }} [opts] tileY false: no vertical wrap
 */
export async function bakeFbm(w, h, perX, perY, { tileY = true, rowsPerSlice = 24 } = {}) {
  const tables = [];
  for (let o = 0; o < 5; o++) {
    const px = perX << o, py = perY << o;
    const t = new Float32Array(px * (py + 1));
    for (let y = 0; y <= py; y++) for (let x = 0; x < px; x++) t[y * px + x] = hash(x + o * 57, (tileY ? y % py : y) + o * 113);
    tables.push({ t, px, py });
  }
  const out = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let v = 0, a = 0.5;
      for (let o = 0; o < 5; o++) {
        const { t, px, py } = tables[o];
        const x = (i / w) * px, y = (j / h) * py;
        const xi = x | 0, yi = y | 0;
        let fx = x - xi, fy = y - yi;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        const x1 = (xi + 1) % px, r0 = yi * px, r1 = (yi + 1) * px;
        v += a * ((t[r0 + xi] * (1 - fx) + t[r0 + x1] * fx) * (1 - fy) + (t[r1 + xi] * (1 - fx) + t[r1 + x1] * fx) * fy);
        a *= 0.5;
      }
      out[j * w + i] = v;
    }
    if (j % rowsPerSlice === rowsPerSlice - 1) await yieldFrame();
  }
  return out;
}
