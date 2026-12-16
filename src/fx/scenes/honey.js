// myth:honey (Virgin): soft, slow bands of honey light.
import { glowSprite } from '../base.js';
export function honey({ w, h, lite, rng }) {
  const r = rng(71); const spr = glowSprite(256, '226,160,60', 1, 0.3);
  const n = lite ? 3 : 5; const B = Array.from({ length: n }, (_, i) => ({ x: r(), y: 0.2 + i * (0.6 / n) + r() * 0.1, sx: 1.6 + r() * 1.2, sy: 0.35 + r() * 0.25, f: 0.04 + r() * 0.05, ph: r() * 6.28, a: 0.11 + r() * 0.08, rot: -0.35 + r() * 0.2 }));
  return {
    still: 5,
    draw(ctx, t) {
      ctx.globalCompositeOperation = 'lighter';
      const R = Math.max(w, h) * 0.5;
      for (const b of B) {
        const x = (0.2 + 0.6 * b.x + 0.18 * Math.sin(t * b.f + b.ph)) * w, y = (b.y + 0.05 * Math.sin(t * b.f * 1.3 + b.ph)) * h;
        ctx.globalAlpha = b.a * (0.75 + 0.25 * Math.sin(t * b.f * 2 + b.ph));
        ctx.save(); ctx.translate(x, y); ctx.rotate(b.rot); ctx.scale(b.sx, b.sy); ctx.drawImage(spr, -R, -R, R * 2, R * 2); ctx.restore();
      }
    },
  };
}
