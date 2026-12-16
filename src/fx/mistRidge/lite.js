// mistRidge, lite tier (and the poster frame under the WebGL scene, and the reduced-motion still).
// Layered SVG ridges with mist banks between them. The mist is one small fbm texture baked on a
// canvas, tiled across wide strips that drift sideways with compositor-only CSS transforms.
// The camera push is a per-layer scale about the vanishing point, mirroring the WebGL projection.
import { LAYERS, BANKS, VP } from '../shaders/mistRidge.glsl.js';
import { layerPath } from './ridges.js';

const COLORS = ['#3c4650', '#29313a', '#1d2329', '#14181c', '#0d0f11'];
const MIST_ALPHA = [0.5, 0.55, 0.55, 0.32];

let mistURL = null;
/** A horizontally tileable fbm strip (5 octaves of value noise), baked once per page. */
function bakeMist() {
  if (mistURL) return mistURL;
  const W = 256, H = 64, PER = 8;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      let v = 0, a = 0.5;
      for (let o = 0; o < 5; o++) {
        const perX = PER << o;
        const x = (i / W) * perX, y = (j / H) * (PER / 2 << o);
        const xi = Math.floor(x), yi = Math.floor(y);
        let fx = x - xi, fy = y - yi;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        const h = (dx, dy) => hash(((xi + dx) % perX) + o * 57, yi + dy + o * 113);
        v += a * ((h(0, 0) * (1 - fx) + h(1, 0) * fx) * (1 - fy) + (h(0, 1) * (1 - fx) + h(1, 1) * fx) * fy);
        a *= 0.5;
      }
      const t = Math.min(1, Math.max(0, (v - 0.32) / 0.46));
      const k = (j * W + i) * 4;
      img.data[k] = 140; img.data[k + 1] = 152; img.data[k + 2] = 164;
      img.data[k + 3] = Math.round(t * t * (3 - 2 * t) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  mistURL = c.toDataURL('image/png');
  return mistURL;
}

let grainURL = null;
function bakeGrain() {
  if (grainURL) return grainURL;
  const S = 128;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  for (let k = 0; k < img.data.length; k += 4) {
    const v = Math.random() * 255;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = v;
    img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grainURL = c.toDataURL('image/png');
  return grainURL;
}

function drawStars(canvas, w, h, { count, seed }) {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < count; i++) {
    const x = rnd() * w, y = Math.pow(rnd(), 1.6) * h * 0.62;
    const r = 0.35 + rnd() * 0.75;
    ctx.globalAlpha = (0.25 + rnd() * 0.65) * (1 - y / (h * 0.7));
    ctx.fillStyle = '#e4e6ee';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Build the layered scene inside `root`.
 * @param {HTMLElement} root
 * @param {{ still?: boolean, particles?: number }} opts
 */
export function createLite(root, { still = false, particles = 400 } = {}) {
  root.classList.add('mr-lite');
  if (still) root.classList.add('is-still');
  const mist = bakeMist();
  root.style.setProperty('--mr-mist', `url(${mist})`);
  root.style.setProperty('--mr-grain', `url(${bakeGrain()})`);

  const sky = document.createElement('div');
  sky.className = 'mr-sky';
  const starsA = document.createElement('canvas');
  const starsB = document.createElement('canvas');
  starsA.className = 'mr-stars';
  starsB.className = 'mr-stars mr-stars--twinkle';
  const moon = document.createElement('div');
  moon.className = 'mr-moon';
  root.append(sky, starsA, starsB, moon);

  const layers = LAYERS.map((L, i) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', `mr-layer mr-layer--${i}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('preserveAspectRatio', 'none');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('fill', COLORS[i]);
    svg.appendChild(p);
    if (i === 0) {
      // moonlit crest on the far range
      const rim = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      rim.setAttribute('fill', 'none');
      rim.setAttribute('stroke', 'rgba(170,184,198,.35)');
      rim.setAttribute('stroke-width', '1');
      rim.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.appendChild(rim);
    }
    root.appendChild(svg);
    let bank = null;
    if (i < 4) {
      bank = document.createElement('div');
      bank.className = `mr-bank mr-bank--${i}`;
      const B = BANKS[i];
      bank.style.setProperty('--mr-top', `${((0.5 - (B.h + B.t)) * 100).toFixed(2)}%`);
      bank.style.setProperty('--mr-a', MIST_ALPHA[i]);
      bank.style.setProperty('--mr-dur', `${Math.round(2.2 / B.v)}s`);
      bank.innerHTML = '<i></i>';
      root.appendChild(bank);
    }
    return { svg, path: p, rim: svg.children[1] || null, bank, L };
  });

  const grain = document.createElement('div');
  grain.className = 'mr-grain';
  root.appendChild(grain);

  let size = [0, 0];
  function resize() {
    const w = Math.max(1, root.clientWidth), h = Math.max(1, root.clientHeight);
    if (w === size[0] && h === size[1]) return;
    size = [w, h];
    layers.forEach(({ svg, path, rim }, i) => {
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const d = layerPath(i, w, h, { step: Math.max(2, Math.round(w / 480)) });
      path.setAttribute('d', d);
      if (rim) rim.setAttribute('d', d.replace(/^M0 [\d.]+L/, 'M').replace(/L[\d.]+ [\d.]+Z$/, ''));
    });
    const n = Math.min(1500, particles);
    drawStars(starsA, w, h, { count: Math.round(n * 0.7), seed: 7 });
    drawStars(starsB, w, h, { count: Math.round(n * 0.3), seed: 131 });
  }

  /** cam: the same push as the WebGL uniform (0 at rest). */
  function setCam(cam) {
    const vpY = (0.5 - VP) * 100;
    layers.forEach(({ svg, bank, L }, i) => {
      const s = L.z / Math.max(L.z - cam, 0.05);
      svg.style.transformOrigin = `50% ${vpY}%`;
      svg.style.transform = cam ? `scale(${s.toFixed(4)})` : '';
      if (bank) {
        const B = BANKS[i];
        const sb = B.z / Math.max(B.z - cam, 0.05);
        const d = B.z - cam;
        bank.style.transformOrigin = `50% ${vpY}%`;
        bank.style.transform = cam ? `scale(${sb.toFixed(4)})` : '';
        bank.style.opacity = String(Math.max(0, Math.min(1, (d - 0.05) / 0.35)) * (i === 3 ? 1 + Math.min(1, cam * 0.8) : 1));
      }
    });
  }

  resize();
  return {
    resize,
    setCam,
    setRunning(on) { root.classList.toggle('is-paused', !on); },
    dispose() { root.replaceChildren(); root.classList.remove('mr-lite', 'is-still', 'is-paused'); },
  };
}
