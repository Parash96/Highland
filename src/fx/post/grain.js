// One shared film-grain layer for the whole site (CSS only, no WebGL): a small monochrome noise tile painted once to a
// canvas, then tiled on a fixed overlay that jitters in coarse steps (transform only, so it costs nothing on the main thread).
// Reduced motion: the same grain, held still. Brand pages and home share it via initGrain().
import './post.css';
import { reducedMotion, lite } from '../../lib/env.js';

let el = null;

function tile(size = 160) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (Math.random() * 255) | 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 70 + ((Math.random() * 90) | 0); // sparse, soft
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

/** @returns {{ remove(): void }} */
export function initGrain() {
  if (el) return { remove() {} };
  el = document.createElement('div');
  el.className = 'hd-grain';
  el.setAttribute('aria-hidden', 'true');
  el.style.setProperty('--grain', `url(${tile(lite ? 112 : 160)})`);
  if (reducedMotion) el.dataset.still = '';
  document.body.appendChild(el);
  return { remove() { el?.remove(); el = null; } };
}
