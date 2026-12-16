// myth:forest (Challenger): deep green pine ridges with drifting mist between them.
import { layer, ridgePoints, fillRidge, yAt, glowSprite } from '../base.js';
export function forest({ w, h, lite, rng }) {
  const r = rng(81);
  const defs = [
    { base: 0.66, amp: 0.14, seed: 4, fill: 'rgb(18,40,30)', tree: 14, th: 20 },
    { base: 0.78, amp: 0.12, seed: 9, fill: 'rgb(11,30,22)', tree: 18, th: 30 },
    { base: 0.92, amp: 0.08, seed: 15, fill: 'rgb(6,18,13)', tree: 24, th: 46 },
  ];
  const L = defs.map((d) => layer(w, h, (c) => {
    const pts = ridgePoints(w, h * d.base, h * d.amp, d.seed, 0.003); fillRidge(c, pts, h, d.fill); c.fillStyle = d.fill;
    for (let x = 0; x < w; x += d.tree * (0.6 + r() * 0.7)) {
      const y = yAt(pts, x) + 4, th = d.th * (0.7 + r() * 0.7), tw = th * 0.28;
      c.beginPath(); c.moveTo(x, y - th); c.lineTo(x + tw, y - th * 0.45); c.lineTo(x + tw * 0.5, y - th * 0.5); c.lineTo(x + tw * 1.2, y - th * 0.12); c.lineTo(x - tw * 1.2, y - th * 0.12); c.lineTo(x - tw * 0.5, y - th * 0.5); c.lineTo(x - tw, y - th * 0.45); c.closePath(); c.fill();
    }
  }));
  const mist = glowSprite(256, '150,190,165', 1, 0.3), nm = lite ? 3 : 5;
  const M = Array.from({ length: nm }, (_, i) => ({ y: 0.6 + (i % 3) * 0.1, x: r() * w, v: 5 + r() * 9, s: 1.5 + r() * 1.5, a: 0.06 + r() * 0.04, k: i % 3 }));
  return {
    still: 7,
    draw(ctx, t, dt) {
      const m = (k) => { ctx.globalCompositeOperation = 'lighter'; for (const q of M) { if (q.k !== k) continue; q.x += q.v * dt; if (q.x > w + 300) q.x = -300; ctx.globalAlpha = q.a; ctx.drawImage(mist, q.x - 260 * q.s, h * q.y - 60, 520 * q.s, 120 + 40 * q.s); } ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; };
      ctx.drawImage(L[0], 0, 0, w, h); m(0); ctx.drawImage(L[1], 0, 0, w, h); m(1); ctx.drawImage(L[2], 0, 0, w, h); m(2);
    },
  };
}
