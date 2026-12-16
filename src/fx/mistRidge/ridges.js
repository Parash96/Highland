// The ridge profile in JS, mirroring ridge() in fx/shaders/mistRidge.glsl.js, so the lite tier,
// the reduced-motion still and the WebGL scene all draw the same mountains.
import { LAYERS, VP } from '../shaders/mistRidge.glsl.js';

export function ridge(x, f, s) {
  let h = 0, a = 0.5, fr = f;
  for (let o = 0; o < 4; o++) {
    const r = 1 - Math.abs(Math.sin(x * fr + s * (1 + o * 1.618)));
    h += a * r * r;
    fr *= 2.13; a *= 0.47;
  }
  return h;
}

/**
 * SVG path data for layer i, in a viewBox of `w` x `h` px (screen height = 1 unit, y up from the centre).
 * The silhouette is closed down to the bottom edge. `cam` pushes the layer toward the camera.
 */
export function layerPath(i, w, h, { cam = 0, step = 3 } = {}) {
  const L = LAYERS[i];
  const k = Math.max(L.z - cam, 0.0001) / L.z;
  const aspect = w / h;
  let d = `M0 ${h}`;
  for (let x = 0; x <= w + step; x += step) {
    const px = Math.min(x, w);
    const sx = (px / w - 0.5) * aspect; // screen units
    const qx = sx * k;
    const r = L.b + L.a * ridge(qx, L.f, L.s);
    const sy = (r - VP) / k + VP; // back to screen units
    const y = (0.5 - sy) * h;
    d += `L${px.toFixed(1)} ${Math.max(-h, y).toFixed(1)}`;
  }
  return `${d}L${w} ${h}Z`;
}
