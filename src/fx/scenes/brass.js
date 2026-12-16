// myth:brass (Gurkhas & Guns): drifting smoke with one slow brass glint sweeping across.
import { smokeField } from './smoke.js';
import { glowSprite } from '../base.js';
export function brass(s) {
  const { w, h, rng } = s; const r = rng(41);
  const smoke = smokeField(s, { src: [w * 0.22, h * 1.02], count: 14, rgb: '190,160,110', alpha: 0.11, spread: w * 0.4, rise: 0.9, drift: 2, grow: 2.2, seed: 3, size: 170 });
  const star = glowSprite(64, '231,201,140', 1, 0.2);
  const g = Array.from({ length: s.lite ? 5 : 9 }, () => ({ x: w * (0.1 + r() * 0.8), y: h * (0.15 + r() * 0.7), s: 14 + r() * 22 }));
  const SW = 12; // seconds per sweep
  return {
    still: 6.5,
    draw(ctx, t, dt) {
      smoke.draw(ctx, t, dt);
      const ph = (t % SW) / SW, k = ph * 1.6 - 0.3; // sweep position 0..1 across
      const band = (x, y) => Math.exp(-Math.pow(((x / w) * 0.8 + (y / h) * 0.2) - k, 2) / 0.006);
      ctx.globalCompositeOperation = 'lighter';
      for (const q of g) {
        const a = band(q.x, q.y); if (a < 0.02) continue;
        ctx.globalAlpha = a * 0.7; ctx.drawImage(star, q.x - q.s, q.y - q.s, q.s * 2, q.s * 2);
        ctx.globalAlpha = a * 0.55; ctx.fillStyle = '#e7c98c'; ctx.fillRect(q.x - q.s * 1.1, q.y - 0.5, q.s * 2.2, 1); ctx.fillRect(q.x - 0.5, q.y - q.s * 0.7, 1, q.s * 1.4);
      }
      // faint sweep band
      const x = k * w * 1.25, gr = ctx.createLinearGradient(x - 120, 0, x + 120, h * 0.3);
      gr.addColorStop(0, 'rgba(216,189,134,0)'); gr.addColorStop(0.5, 'rgba(216,189,134,.05)'); gr.addColorStop(1, 'rgba(216,189,134,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(x - 120, 0, 240, h);
    },
  };
}
