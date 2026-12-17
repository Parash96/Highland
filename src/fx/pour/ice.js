// Three ice cubes, already settled at the bottom of the glass before anything is poured. As the vodka rises the
// cubes lift and float with the level (about 9/10 under), bobbing with the surface energy. A pure function of time
// and of the vodka level (itself a function of time): no simulation state, so the pour can be scrubbed, skipped
// and replayed exactly, in either direction.
// Units are the glass model's (fx/pour/glassModels.js GLASS: floor at y 0.2, rim at 0.95).
import { GLASS, innerR } from './glassModels.js';

const HALF = 0.135; // half the cube's height
const EXT = 0.15; // the cube's horizontal reach (half-width, plus a little for its tilt)
const SOFT = 0.03; // softening of the rest/float hand-over, so a cube eases off the floor
const RIM = GLASS.h - 0.06; // a cube's top never rises above this
export const CUBES = [
  // rest: two on the floor, one leaning across them (the same pose buildIce() starts the cubes in)
  { rest: [-0.13, 0.335, 0.05], rr: [0.08, 0.5, 0.04] },
  { rest: [0.15, 0.335, -0.07], rr: [-0.05, -0.35, 0.06] },
  { rest: [0.02, 0.58, 0.04], rr: [0.55, 0.9, 0.35] },
];
const STACK = CUBES[2].rest[1] - CUBES[0].rest[1]; // the top cube's height above the two it leans on

/** max(a, b), rounded off over a width k (a smooth hand-over instead of a kink) */
function smax(a, b, k) {
  const d = Math.abs(a - b);
  return Math.max(a, b) + (d < k ? ((k - d) * (k - d)) / (4 * k) : 0);
}

/**
 * @param {number} t sequence time (s)
 * @param {number} level the vodka's surface height (y), or 0 when empty
 * @param {number} energy surface energy 0..1.4 (bob amplitude; decays after the pour)
 * @returns {{ p: number[], r: number[], visible: boolean }[]}
 */
export function iceAt(t, level = 0, energy = 0) {
  const out = CUBES.map((c) => ({ p: c.rest.slice(), r: c.rr.slice(), visible: true }));
  if (level <= 0) return out;
  const wet = [0, 1]; // the two cubes on the floor float on the vodka; the third rides on them
  for (const i of wet) {
    const c = CUBES[i];
    const o = out[i];
    const floatY = level - HALF * 0.82 + Math.sin(t * (1.6 + i * 0.37) + i * 2.1) * 0.012 * energy;
    o.p[1] = smax(c.rest[1], floatY, SOFT);
    const lift = Math.min(1, (o.p[1] - c.rest[1]) / 0.05);
    o.p[0] += Math.sin(t * 0.5 + i) * 0.006 * lift;
    o.r[0] += Math.sin(t * 0.9 + i) * 0.04 * energy * lift;
    o.r[2] += Math.cos(t * 1.1 + i) * 0.05 * energy * lift;
  }
  // the top cube sits across the two below, rising with them, and is never lower than the vodka would float it
  const top = out[2];
  const under = (out[0].p[1] + out[1].p[1]) / 2;
  top.p[1] = smax(CUBES[2].rest[1], under + STACK, SOFT) + Math.sin(t * 1.9 + 4.2) * 0.006 * energy;
  top.r[1] += Math.sin(t * 0.7 + 2) * 0.03 * energy;
  // keep every cube inside the glass: inside the wall at its height, and below the rim
  out.forEach((o) => {
    o.p[1] = Math.min(o.p[1], RIM - HALF);
    const reach = innerR(o.p[1] - HALF) - EXT;
    const d = Math.hypot(o.p[0], o.p[2]);
    if (d > reach && d > 0) { o.p[0] *= reach / d; o.p[2] *= reach / d; }
  });
  return out;
}
