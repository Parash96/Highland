// Three ice cubes dropping into the glass, as a pure function of time (no simulation state, so the pour can be
// scrubbed, skipped and replayed exactly). Simple rigid-body maths: each cube falls under gravity, tumbles, hits
// its resting contact (the glass floor, or the two cubes below), bounces with restitution and settles; once the
// vodka reaches it, it floats (about 9/10 under) and bobs with the surface energy.
// Units are the glass model's (fx/pour/models.js GLASS: floor at y 0.2, rim at 0.95).

const G = 9.8 * 1.25; // gravity, scaled to the glass
const E = 0.32; // restitution at each contact
const HALF = 0.135; // half the cube's height
export const CUBES = [
  // rest: two on the floor, one leaning across them; from: where each enters above the rim
  { rest: [-0.13, 0.335, 0.05], rr: [0.08, 0.5, 0.04], from: [-0.05, 1.75, 0.02], spin: [2.1, 1.3, -1.7] },
  { rest: [0.15, 0.335, -0.07], rr: [-0.05, -0.35, 0.06], from: [0.08, 1.8, -0.04], spin: [-1.6, 2.4, 1.2] },
  { rest: [0.02, 0.58, 0.04], rr: [0.55, 0.9, 0.35], from: [0.0, 1.85, 0.05], spin: [1.4, -2.0, 2.2] },
];

/** Height above the rest contact at time s after release (0 once settled), plus the bounce count so far. */
function fall(s, h) {
  if (s <= 0) return { y: h, n: -1, v: 0 };
  const t1 = Math.sqrt((2 * h) / G);
  if (s < t1) return { y: h - 0.5 * G * s * s, n: -1, v: -G * s };
  let v = G * t1 * E;
  let t = s - t1;
  let n = 0;
  while (v > 0.08) {
    const flight = (2 * v) / G;
    if (t < flight) return { y: v * t - 0.5 * G * t * t, n, v: v - G * t };
    t -= flight;
    v *= E;
    n++;
  }
  return { y: 0, n: n + 1, v: 0 };
}

/** Time from release to the first contact, per cube (the clink cue). */
export const landTime = (i) => Math.sqrt((2 * (CUBES[i].from[1] - CUBES[i].rest[1])) / G);

/**
 * @param {number} t sequence time (s)
 * @param {number[]} drops release time of each cube (s)
 * @param {number} level the vodka's surface height (y), or 0 when empty
 * @param {number} energy surface energy 0..1.4 (bob amplitude)
 * @returns {{ p: number[], r: number[], visible: boolean }[]}
 */
export function iceAt(t, drops, level = 0, energy = 0) {
  return CUBES.map((c, i) => {
    const s = t - drops[i];
    if (s < 0) return { p: c.from.slice(), r: c.rr.slice(), visible: false };
    const h = c.from[1] - c.rest[1];
    const f = fall(s, h);
    const tl = landTime(i);
    // lateral drift into place during the fall, a small skid after the first contact
    const k = Math.min(1, s / tl);
    const skid = s > tl ? Math.exp(-(s - tl) * 7) * 0.035 : 0;
    let x = c.from[0] + (c.rest[0] - c.from[0]) * k + skid * (i === 1 ? 1 : -1);
    let z = c.from[2] + (c.rest[2] - c.from[2]) * k;
    let y = c.rest[1] + f.y;
    // tumble while falling, then settle onto the resting rotation
    const settle = s > tl ? 1 - Math.exp(-(s - tl) * 6) : 0;
    const spun = c.spin.map((w, a) => c.rr[a] + w * Math.min(s, tl) * 0.6);
    const r = spun.map((v, a) => v + (c.rr[a] - v) * settle);
    // afloat: the vodka lifts the cube (about 9/10 under) and the surface rocks it
    if (level > 0) {
      const floatY = level - HALF * 0.82 + (i === 2 ? 0.06 : 0);
      if (floatY > y) {
        const lift = Math.min(1, (floatY - c.rest[1]) / 0.15);
        y = floatY + Math.sin(t * (1.6 + i * 0.37) + i * 2.1) * 0.012 * energy;
        x += Math.sin(t * 0.5 + i) * 0.006 * lift;
        r[0] += Math.sin(t * 0.9 + i) * 0.04 * energy;
        r[2] += Math.cos(t * 1.1 + i) * 0.05 * energy;
      } else if (energy > 0) {
        y += Math.abs(Math.sin(t * (2.1 + i * 0.4) + i)) * 0.004 * energy;
      }
    }
    return { p: [x, y, z], r, visible: true, contact: f.n >= 0 && f.n < 3 && Math.abs(f.y) < 0.004 };
  });
}
