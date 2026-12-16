// Shared soft-smoke painter used by smokeCandle and myth:brass.
import { glowSprite } from '../base.js';
export function smokeField({ w, h, lite, rng }, { src, count, rgb, alpha, spread, rise, drift = 0, grow = 1.6, seed = 5, size = 140 }) {
  const r = rng(seed); const spr = glowSprite(128, rgb, 1, 0.25);
  const n = lite ? Math.ceil(count * 0.5) : count; const P = [];
  const reset = (p, init) => { p.age = init ? r() * p.life : 0; p.ph = r() * 6.28; p.sx = (r() - 0.5) * spread * 0.3; p.r0 = size * (0.5 + r() * 0.6); p.life = 14 + r() * 10; p.amp = 20 + r() * 40; return p; };
  for (let i = 0; i < n; i++) P.push(reset({ life: 16 }, true));
  return {
    draw(ctx, t, dt) {
      for (const p of P) {
        p.age += dt; if (p.age > p.life) reset(p, false);
        const k = p.age / p.life, e = 1 - (1 - k) * (1 - k);
        const x = src[0] + p.sx + Math.sin(p.age * 0.45 + p.ph) * p.amp * (0.3 + k) + drift * p.age * 8;
        const y = src[1] - rise * e * h;
        const rad = p.r0 * (1 + grow * k);
        ctx.globalAlpha = alpha * Math.sin(Math.PI * k) * (1 - 0.4 * k);
        ctx.drawImage(spr, x - rad, y - rad * 0.8, rad * 2, rad * 1.6);
      }
    },
  };
}
