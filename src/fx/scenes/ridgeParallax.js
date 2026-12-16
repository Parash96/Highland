// ridgeParallax: four SVG ridge layers shifted by progress (Range backdrop). Pure SVG, so the same
// markup serves full and lite; reduced motion pins progress at .5 and ignores setProgress.
import { ridgePoints, clamp, resolveTier } from '../base.js';

const NS = 'http://www.w3.org/2000/svg';
const LAYERS = [
  { base: 560, amp: 150, seed: 2, fill: '#273138', op: 0.9, dx: 90, dy: 26 },
  { base: 640, amp: 130, seed: 6, fill: '#1d252b', op: 0.95, dx: 170, dy: 14 },
  { base: 730, amp: 100, seed: 12, fill: '#141a1e', op: 1, dx: 270, dy: 6 },
  { base: 820, amp: 70, seed: 19, fill: '#0b0d0f', op: 1, dx: 400, dy: 0 },
];
export function ridgeParallax(el, opts = {}) {
  const reduced = resolveTier(opts) === 'reduced';
  const root = document.createElement('div');
  root.className = 'scene'; root.dataset.scene = 'ridgeParallax'; root.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1600 900'); svg.setAttribute('preserveAspectRatio', 'xMidYMax slice'); svg.classList.add('rp-svg');
  const gs = LAYERS.map((L) => {
    const g = document.createElementNS(NS, 'g'); g.classList.add('rp-layer');
    const pts = ridgePoints(2200, L.base, L.amp, L.seed, 0.003, 10); // wider than the view so it can slide
    const d = `M${pts[0][0] - 300},900 ` + pts.map(([x, y]) => `L${x - 300},${y.toFixed(1)}`).join(' ') + ' L1900,900 Z';
    const path = document.createElementNS(NS, 'path'); path.setAttribute('d', d); path.setAttribute('fill', L.fill); path.setAttribute('fill-opacity', L.op);
    g.appendChild(path);
    if (L.dy) { const line = document.createElementNS(NS, 'path'); line.setAttribute('d', 'M' + pts.map(([x, y]) => `${x - 300},${y.toFixed(1)}`).join(' L')); line.setAttribute('fill', 'none'); line.setAttribute('stroke', 'rgba(179,149,98,.28)'); line.setAttribute('stroke-width', '1'); g.appendChild(line); }
    svg.appendChild(g); return g;
  });
  root.appendChild(svg); el.appendChild(root);
  const apply = (p) => LAYERS.forEach((L, i) => gs[i].setAttribute('transform', `translate(${((0.5 - p) * L.dx).toFixed(1)} ${((p - 0.5) * L.dy).toFixed(1)})`));
  apply(0.5);
  return {
    ready: Promise.resolve(), tier: reduced ? 'reduced' : 'svg', stats: { avg: 0, max: 0 },
    resize() {}, start() {}, stop() {},
    setProgress(p) { if (!reduced) apply(clamp(p)); },
    dispose() { root.remove(); },
  };
}
