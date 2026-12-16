// myth:snow (Yeti): slow snowfall over a blue night. Two depth layers, faint far ridge.
import { layer, ridgePoints, fillRidge } from '../base.js';
export function snow({ w, h, lite, rng }) {
  const r = rng(51);
  const bg = layer(w, h, (c) => { fillRidge(c, ridgePoints(w, h * 0.82, h * 0.2, 21, 0.0026), h, 'rgba(10,16,40,.55)'); fillRidge(c, ridgePoints(w, h * 0.92, h * 0.1, 27, 0.004), h, 'rgba(6,9,24,.8)'); });
  const n = lite ? 45 : 130; const F = [];
  for (let i = 0; i < n; i++) { const z = r(); F.push({ x: r() * w, y: r() * h, z, v: 8 + z * 22, ph: r() * 6.28, f: 0.2 + r() * 0.4, rad: 0.5 + z * 1.4 }); }
  return {
    still: 8,
    draw(ctx, t, dt) {
      ctx.drawImage(bg, 0, 0, w, h); ctx.fillStyle = '#dfe8ff';
      for (const f of F) {
        f.y += f.v * dt; f.x += (3 + f.z * 6) * dt; if (f.y > h + 4) { f.y = -4; f.x = r() * w; } if (f.x > w + 4) f.x = -4;
        const x = f.x + Math.sin(t * f.f + f.ph) * 10 * f.z;
        ctx.globalAlpha = 0.14 + f.z * 0.36; ctx.beginPath(); ctx.arc(x, f.y, f.rad, 0, 6.2832); ctx.fill();
      }
    },
  };
}
