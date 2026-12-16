// myth:ice (Highlander): glacier facets catching a slow band of light.
export function ice({ w, h, lite, rng }) {
  const r = rng(61); const cell = lite ? 150 : 100;
  const cols = Math.ceil(w / cell) + 2, rows = Math.ceil(h / cell) + 2; const V = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) V.push([(i - 0.5) * cell + (r() - 0.5) * cell * 0.7, (j - 0.5) * cell + (r() - 0.5) * cell * 0.7]);
  const T = [];
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
    const a = V[j * cols + i], b = V[j * cols + i + 1], c = V[(j + 1) * cols + i], d = V[(j + 1) * cols + i + 1];
    const tri = r() < 0.5 ? [[a, b, c], [b, d, c]] : [[a, b, d], [a, d, c]];
    for (const q of tri) T.push({ q, cx: (q[0][0] + q[1][0] + q[2][0]) / 3, cy: (q[0][1] + q[1][1] + q[2][1]) / 3, base: 0.02 + r() * 0.05, tilt: r() });
  }
  return {
    still: 9,
    draw(ctx, t) {
      const k = ((t % 22) / 22) * 1.8 - 0.4;
      for (const f of T) {
        const pos = (f.cx / w) * 0.7 + (f.cy / h) * 0.3;
        const lit = Math.exp(-Math.pow(pos - (k - f.tilt * 0.15), 2) / 0.012);
        const a = f.base + lit * 0.14 * (0.4 + f.tilt);
        ctx.fillStyle = lit > 0.08 ? `rgba(150,215,245,${a})` : `rgba(60,130,175,${a})`;
        ctx.beginPath(); ctx.moveTo(f.q[0][0], f.q[0][1]); ctx.lineTo(f.q[1][0], f.q[1][1]); ctx.lineTo(f.q[2][0], f.q[2][1]); ctx.fill();
      }
      ctx.globalAlpha = 0.07; ctx.strokeStyle = '#bfe6f7'; ctx.lineWidth = 0.6; ctx.beginPath();
      for (let i = 0; i < T.length; i += 3) { const q = T[i].q; ctx.moveTo(q[0][0], q[0][1]); ctx.lineTo(q[1][0], q[1][1]); }
      ctx.stroke();
    },
  };
}
