// embers: sparse rising sparks (<= 300, in practice 30-70). Canvas 2D, additive glow sprites.
import { glowSprite } from '../base.js';
const MAX = 300;
export function embers({ w, h, lite, rng }) {
  const r = rng(11);
  const n = Math.min(MAX, Math.round(Math.min(70, (w * h) / 22000) * (lite ? 0.45 : 1)));
  const spr = [glowSprite(32, '227,120,60', 1, 0.3), glowSprite(32, '216,189,134', 1, 0.3)];
  const sp = [];
  const spawn = (s, init) => {
    s.x = r() * w; s.y = init ? r() * h : h + 10 + r() * 40;
    s.vy = 10 + r() * 26; s.sway = 6 + r() * 16; s.ph = r() * 6.28; s.f = 0.15 + r() * 0.3;
    s.size = 5 + r() * 9; s.a = 0.3 + r() * 0.4; s.k = r() < 0.7 ? 0 : 1; s.tw = 1 + r() * 2; return s;
  };
  for (let i = 0; i < n; i++) sp.push(spawn({}, true));
  return {
    still: 4,
    draw(ctx, t, dt) {
      ctx.globalCompositeOperation = 'lighter';
      for (const s of sp) {
        s.y -= s.vy * dt;
        if (s.y < -20) spawn(s, false);
        const x = s.x + Math.sin(t * s.f + s.ph) * s.sway;
        const fade = Math.min(1, (s.y + 20) / (h * 0.35)) * Math.min(1, (h + 30 - s.y) / 80);
        const tw = 0.7 + 0.3 * Math.sin(t * s.tw + s.ph);
        ctx.globalAlpha = s.a * fade * tw;
        ctx.drawImage(spr[s.k], x - s.size, s.y - s.size, s.size * 2, s.size * 2);
      }
    },
  };
}
