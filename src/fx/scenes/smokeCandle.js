// smokeCandle: a slow wisp of smoke over a warm candle flicker. Canvas 2D (WebGL not needed: the home
// page already spends a canvas on the hero and the Range bottle).
import { glowSprite, noise1 } from '../base.js';
import { smokeField } from './smoke.js';
export function smokeCandle(s) {
  const { w, h } = s; const flame = [w * (w > 700 ? 0.74 : 0.7), h * 0.82];
  const smoke = smokeField(s, { src: [flame[0], flame[1] - 40], count: 16, rgb: '200,190,176', alpha: 0.085, spread: 40, rise: 0.8, drift: -1.2, grow: 1.9, seed: 7, size: 110 });
  const glow = glowSprite(256, '255,170,80', 1, 0.3); const n = noise1(9);
  const R = Math.max(w, h) * 0.55;
  return {
    still: 5,
    draw(ctx, t, dt) {
      smoke.draw(ctx, t, dt);
      const fl = 0.82 + 0.18 * n(t * 3.1) + 0.08 * Math.sin(t * 9.3) * n(t * 0.7);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.22 * fl; ctx.drawImage(glow, flame[0] - R, flame[1] - R, R * 2, R * 2);
      ctx.globalAlpha = 0.28 * fl; ctx.drawImage(glow, flame[0] - 34, flame[1] - 40, 68, 80);
      ctx.globalAlpha = 0.65 * fl; ctx.drawImage(glow, flame[0] - 7, flame[1] - 14, 14, 22);
    },
  };
}
