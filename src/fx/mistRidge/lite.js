// mistRidge, lite tier (and the poster frame under the WebGL scene, and the reduced-motion still).
// Layered SVG ridges with mist banks between them. The mist is one small fbm texture baked on a
// canvas, tiled across wide strips that drift sideways with compositor-only CSS transforms.
// The camera push is a per-layer scale about the vanishing point, mirroring the WebGL projection.
import { LAYERS, BANKS, VP, moonAt } from '../shaders/mistRidge.glsl.js';
import { layerPath } from './ridges.js';
import { bakeFbm } from './noise.js';

const COLORS = ['#3c4650', '#29313a', '#1d2329', '#14181c', '#0d0f11'];
const MIST_ALPHA = [0.5, 0.55, 0.55, 0.32];

let mistURL = null;
/** A horizontally tileable fbm strip (5 octaves of value noise), baked once per page. */
async function bakeMist() {
  if (mistURL) return mistURL;
  const W = 256, H = 64;
  const v = await bakeFbm(W, H, 8, 4, { tileY: false, rowsPerSlice: 16 });
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let k = 0; k < v.length; k++) {
    const t = Math.min(1, Math.max(0, (v[k] - 0.32) / 0.46));
    img.data[k * 4] = 140; img.data[k * 4 + 1] = 152; img.data[k * 4 + 2] = 164;
    img.data[k * 4 + 3] = Math.round(t * t * (3 - 2 * t) * 255);
  }
  ctx.putImageData(img, 0, 0);
  mistURL = c.toDataURL('image/png');
  return mistURL;
}

const cloudURLs = new Map();
/** A horizontally tileable cloud strip: fbm cut by a soft band, lit silver along its upper edges. */
async function bakeCloud(seed) {
  if (cloudURLs.has(seed)) return cloudURLs.get(seed);
  const W = 384, H = 96;
  const v = await bakeFbm(W, H, 6 + seed, 3, { tileY: false, rowsPerSlice: 16 });
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const dens = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1);
    const band = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.08) / 0.84))) ** 0.8;
    for (let x = 0; x < W; x++) {
      const k = y * W + x;
      const d = Math.min(1, Math.max(0, (v[k] * (0.6 + 0.4 * band) + band * 0.14 - 0.36) / 0.3));
      dens[k] = d * d * (3 - 2 * d) * band;
    }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x;
    const d = dens[k];
    const above = y > 3 ? dens[k - 3 * W] : 0;
    const lit = Math.max(0, Math.min(1, (d - above) * 2.8));
    const core = Math.min(1, Math.max(0, (d - 0.35) / 0.6));
    img.data[k * 4] = 38 - core * 24 + lit * 150; img.data[k * 4 + 1] = 42 - core * 26 + lit * 156; img.data[k * 4 + 2] = 50 - core * 30 + lit * 165;
    img.data[k * 4 + 3] = Math.round(d * 245);
  }
  ctx.putImageData(img, 0, 0);
  // soften: the finest octave reads as speckle once the strip is stretched across a phone
  const soft = document.createElement('canvas');
  soft.width = W; soft.height = H;
  const sctx = soft.getContext('2d');
  sctx.filter = 'blur(1.6px)';
  for (const dx of [-W, 0, W]) sctx.drawImage(c, dx, 0); // wrap, so the tile still joins
  const url = soft.toDataURL('image/png');
  cloudURLs.set(seed, url);
  return url;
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
export function createLite(root, { still = false, particles = 400, lazy = false } = {}) {
  root.classList.add('mr-lite');
  if (still) root.classList.add('is-still');
  // textures and stars are baked after first paint, one per task, so mounting never blocks a frame
  let alive = true;
  let baked = !lazy; // lazy: the WebGL scene is expected, so bake only if it never arrives
  const later = (fn) => setTimeout(() => { if (alive && baked) fn(); }, 0);

  const sky = document.createElement('div');
  sky.className = 'mr-sky';
  const starsA = document.createElement('canvas');
  const starsB = document.createElement('canvas');
  starsA.className = 'mr-stars';
  starsB.className = 'mr-stars mr-stars--twinkle';
  const moon = document.createElement('div');
  moon.className = 'mr-moon';
  // three cloud banks drift across the sky at their own speeds, passing in front of the moon
  const clouds = [0, 1, 2].map((i) => {
    const c = document.createElement('div');
    c.className = `mr-cloud mr-cloud--${i}`;
    c.innerHTML = '<i></i>';
    return c;
  });
  // moonlight through the clouds: the disc and halo again above the banks, screened, so drifting cloud
  // veils the moon instead of hiding it
  const shine = document.createElement('div');
  shine.className = 'mr-moon mr-moon--shine';
  root.append(sky, starsA, starsB, moon, ...clouds, shine);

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
    // the moon where the WebGL scene puts it (mistRidge.js resize): screen units from the centre, x stretched on tall screens
    const aspect = w / h;
    const { x: mx, y: my, r: mr } = moonAt(aspect);
    const px = Math.pow(Math.max(1, 1 / aspect), 0.6);
    root.style.setProperty('--mr-mx', `${(0.5 + mx / (aspect * px)) * 100}%`);
    root.style.setProperty('--mr-my', `${(0.5 - my) * 100}%`);
    root.style.setProperty('--mr-mr', `${(mr * h).toFixed(1)}px`);
    const n = Math.min(1500, particles);
    later(() => drawStars(starsA, w, h, { count: Math.round(n * 0.7), seed: 7 }));
    later(() => drawStars(starsB, w, h, { count: Math.round(n * 0.3), seed: 131 }));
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
  const bakeAll = () => {
    later(() => bakeMist().then((u) => alive && root.style.setProperty('--mr-mist', `url(${u})`)));
    later(() => root.style.setProperty('--mr-grain', `url(${bakeGrain()})`));
    [0, 1, 2].forEach((i) => later(() => bakeCloud(i).then((u) => alive && clouds[i].style.setProperty('--mr-cloud', `url(${u})`))));
  };
  if (baked) bakeAll();
  return {
    resize,
    setCam,
    /** bake textures and stars now (the WebGL scene is not coming) */
    bake() { if (baked) return; baked = true; size = [0, 0]; resize(); bakeAll(); },
    setRunning(on) { root.classList.toggle('is-paused', !on); },
    dispose() { alive = false; root.replaceChildren(); root.classList.remove('mr-lite', 'is-still', 'is-paused'); },
  };
}
