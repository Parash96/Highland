// myth:dawn (Bandipur): hill-town silhouettes, dawn light rising, amber.
import { layer, ridgePoints, fillRidge, yAt, glowSprite, noise1, lerp, clamp } from '../base.js';
export function dawn({ w, h, lite, rng }) {
  const r = rng(31);
  const far = ridgePoints(w, h * 0.72, h * 0.2, 3, 0.0022), mid = ridgePoints(w, h * 0.8, h * 0.16, 8, 0.003), town = ridgePoints(w, h * 0.88, h * 0.07, 14, 0.0035);
  const wins = [];
  const bg = layer(w, h, (c) => {
    fillRidge(c, far, h, 'rgba(60,34,22,.85)'); fillRidge(c, mid, h, 'rgba(32,20,16,.95)'); fillRidge(c, town, h, 'rgba(15,13,12,1)');
    // town on the near ridge: gabled houses, one tiered pagoda roof
    c.fillStyle = 'rgb(10,9,9)'; const tx = w * 0.62;
    for (let x = w * 0.46; x < w * 0.82; x += 12 + r() * 16) {
      const bw = 10 + r() * 14, bh = 9 + r() * 11, y = yAt(town, x) + 3;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - bh); c.lineTo(x + bw / 2, y - bh - 5 - r() * 4); c.lineTo(x + bw, y - bh); c.lineTo(x + bw, y); c.fill();
      if (r() < 0.32) wins.push([x + bw * (0.3 + r() * 0.3), y - bh * 0.55, r() * 6.28]);
    }
    const y0 = yAt(town, tx) + 3; for (let i = 0; i < 3; i++) { const wd = 26 - i * 6, yy = y0 - 22 - i * 13; c.beginPath(); c.moveTo(tx - wd, yy + 6); c.lineTo(tx, yy - 6); c.lineTo(tx + wd, yy + 6); c.fill(); }
    c.fillRect(tx - 7, y0 - 40, 14, 40);
  });
  const sun = glowSprite(512, '255,176,92', 1, 0.28), win = glowSprite(32, '255,190,100', 1, 0.3);
  return {
    still: 0, stillP: 0.7,
    draw(ctx, t, dt, p) {
      const rise = clamp(0.35 + p * 0.5 + 0.05 * Math.sin(t * 0.12)); // 0..1
      const cx = w * 0.58, cy = lerp(h * 1.0, h * 0.62, rise), R = Math.max(w, h) * lerp(0.55, 0.8, rise);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = lerp(0.18, 0.36, rise);
      ctx.drawImage(sun, cx - R, cy - R, R * 2, R * 2);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.drawImage(bg, 0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const [x, y, ph] of wins) { ctx.globalAlpha = (0.35 + 0.25 * Math.sin(t * 0.5 + ph)) * (1.1 - rise * 0.5); ctx.drawImage(win, x - 8, y - 8, 16, 16); }
    },
  };
}
