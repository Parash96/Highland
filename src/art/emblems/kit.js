// Emblem drawing kit: the shared line spec for every Highland emblem (house + six brands).
// Spec: viewBox 0 0 200 200, stroke 1.25 at 200px, round caps and joins, stroke var(--gold),
// no fills except tiny accents. Every stroked element carries pathLength="1" so a draw-in is
// just stroke-dashoffset 1 -> 0, and a data-d="0..1" delay hint so callers can stagger it.
// Pure string builders (no DOM), so they also run in Node for the emblem sheet.

const f = (n) => Math.round(n * 100) / 100;
const RAD = Math.PI / 180;

/** A stroked path. d: path data; delay: 0..1 draw order hint. */
export const path = (d, delay = 0, extra = '') => `<path d="${d}" pathLength="1" data-d="${delay}"${extra}/>`;
/** A stroked circle that starts drawing at 12 o'clock and runs clockwise. */
export const circle = (cx, cy, r, delay = 0) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" transform="rotate(-90 ${cx} ${cy})" pathLength="1" data-d="${delay}"/>`;
/** A tiny filled accent (stars, ties). Fades in rather than draws. */
export const dot = (cx, cy, r = 1, delay = 0.9) =>
  `<circle class="e-acc" cx="${cx}" cy="${cy}" r="${r}" data-d="${delay}" style="fill:var(--gold,#b39562);stroke:none"/>`;

/** Point on a circle (angles in degrees, 0 = +x, 90 = down, SVG space). */
export const onRing = (cx, cy, r, a) => [cx + r * Math.cos(a * RAD), cy + r * Math.sin(a * RAD)];

/** An almond leaf from base point b along unit direction dir. */
export function leaf([bx, by], [dx, dy], len = 9, wid = 3) {
  const nx = -dy, ny = dx;
  const mx = bx + dx * len * 0.5, my = by + dy * len * 0.5;
  const tx = bx + dx * len, ty = by + dy * len;
  return `M${f(bx)} ${f(by)}Q${f(mx + nx * wid)} ${f(my + ny * wid)} ${f(tx)} ${f(ty)}Q${f(mx - nx * wid)} ${f(my - ny * wid)} ${f(bx)} ${f(by)}`;
}

/**
 * A laurel sprig along an arc of radius r from angle a0 to a1 (degrees).
 * Leaves lean along the direction of growth; `inner` adds shorter leaves on the inside.
 */
export function sprig(cx, cy, r, a0, a1, { leaves = 5, len = 9, wid = 3, inner = true, innerLen = 6, delay = 0.7 } = {}) {
  const [sx, sy] = onRing(cx, cy, r, a0);
  const [ex, ey] = onRing(cx, cy, r, a1);
  const sweep = a1 > a0 ? 1 : 0;
  const stem = path(`M${f(sx)} ${f(sy)}A${r} ${r} 0 0 ${sweep} ${f(ex)} ${f(ey)}`, delay);
  let d = '';
  const dirSign = Math.sign(a1 - a0);
  for (let i = 0; i < leaves; i++) {
    const t = (i + 0.6) / (leaves + 0.2);
    const a = a0 + (a1 - a0) * t;
    const p = onRing(cx, cy, r, a);
    const out = [Math.cos(a * RAD), Math.sin(a * RAD)]; // outward normal
    const tan = [-Math.sin(a * RAD) * dirSign, Math.cos(a * RAD) * dirSign]; // growth direction
    const lean = (n, k) => { const x = n[0] * (1 - k) + tan[0] * k, y = n[1] * (1 - k) + tan[1] * k; const l = Math.hypot(x, y); return [x / l, y / l]; };
    const l = len * (1 - t * 0.25);
    d += leaf(p, lean(out, 0.55), l, wid);
    if (inner) d += leaf(p, lean([-out[0], -out[1]], 0.6), innerLen * (1 - t * 0.25), wid * 0.8);
  }
  return stem + path(d, delay + 0.12);
}

/** The emblem shell: svg root with the line spec. */
export function shell(body, { title = '', className = 'emblem' } = {}) {
  const a11y = title ? `role="img" aria-label="${title}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="${className}" viewBox="0 0 200 200" ${a11y} fill="none" style="stroke:var(--gold,#b39562);stroke-width:1.25;stroke-linecap:round;stroke-linejoin:round">${body}</svg>`;
}

/** The double ring every emblem shares (outer r=80, inner r=74). */
export const rings = (delay = 0) => circle(100, 100, 80, delay) + circle(100, 100, 74, delay + 0.08);
