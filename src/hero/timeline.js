// The hero's pour, as pure functions of sequence time t (seconds since the scroll gesture). No simulation state:
// every pose below is recomputed from t, so the sequence can be scrubbed, skipped to its end or replayed exactly.
// Shared by the DOM (word, arc, photo bottle, backdrop), the WebGL glass (fx/pour/glassScene.js) and the lite
// glass frames (phones).
//
//   0.00  1.30  the word glides up and docks; the oak bar fades in; the arc splits 3 | 3; the bottle-L lifts out
//   0.80  1.45  the glass rises into the light, the three ice cubes already settled at the bottom of it (fx/pour/ice.js)
//   1.55  2.20  the bottle tilts (to 104 degrees); the stream starts once it passes 88
//   2.05  3.65  the pour: the level rises round the ice, which lifts, floats and bobs (it rings on a little after the stream stops)
//   3.55  4.15  the bottle rights itself, the stream breaks off
//   4.05  4.75  the bottle stands down beside the glass; a glint runs round the rim
//   then a 1 s hold, and the page glides on to The House

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (a, b, t) => clamp((t - a) / (b - a));
export const smooth = (a, b, t) => { const k = ramp(a, b, t); return k * k * (3 - 2 * k); };
export const inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const outCubic = (k) => 1 - Math.pow(1 - k, 3);
export const expoInOut = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k < 0.5 ? Math.pow(2, 20 * k - 10) / 2 : (2 - Math.pow(2, -20 * k + 10)) / 2);
const deg = Math.PI / 180;

export const TILT = 104 * deg; // full pour tilt (the photo is a flat plane: past ~110 it reads as a cut-out)
export const FLOW_AT = 88 * deg; // the stream runs past this tilt
export const T = {
  word: [0, 1.3],
  backdrop: [0.05, 1.6],
  split: [0.1, 1.35],
  copyOut: [0, 0.45],
  lift: [0.15, 1.4],
  glassIn: [0.8, 1.45],
  tilt: [1.55, 2.2],
  back: [3.55, 4.15],
  stand: [4.05, 4.75],
  glint: 4.45,
  end: 4.8,
  hold: 1.0,
};
/** Phones: the same story, shorter (every time is scaled). */
export const LITE_SCALE = 0.78;

/** Tilt angle (radians, counter-clockwise on screen, neck toward the glass) at t. */
export function tiltAt(t) {
  const up = inOut(ramp(T.tilt[0], T.tilt[1], t));
  const down = inOut(ramp(T.back[0], T.back[1], t));
  return TILT * up * (1 - down);
}
function solve(f, a, b) { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; } return (a + b) / 2; }
export const T_ON = solve((t) => tiltAt(t) - FLOW_AT, T.tilt[0], T.tilt[1]);
export const T_OFF = solve((t) => FLOW_AT - tiltAt(t), T.back[0], T.back[1]);
export const FALL = 0.16; // seconds for the stream head to reach the surface
export const T_HIT = T_ON + FALL;

export const flowAt = (t) => clamp((tiltAt(t) - FLOW_AT) / (TILT - FLOW_AT));
/** Fill 0..1 (two fingers of vodka): lags the stream by the fall time, eased at both ends. */
export function fillAt(t) {
  const k = ramp(T_HIT, T_OFF + FALL, t);
  return k * k * (3 - 2 * k) * 0.2 + k * 0.8;
}
/** The stream in "exit time" units: s = 0 at the lip, 1 at the surface. */
export function streamAt(t) {
  const head = clamp((t - T_ON) / FALL, 0, 1.6);
  const tail = clamp((t - T_OFF) / FALL, 0, 1.6);
  return { on: t > T_ON && tail < 1.25, head, tail, flow: flowAt(t) };
}
/** Surface energy: builds with the pour, rings on after it stops, then calms. */
export function energyAt(t) {
  if (t < T_HIT) return 0;
  const build = smooth(T_HIT, T_HIT + 0.25, t);
  const calm = 1 - smooth(T_OFF + FALL, T_OFF + 0.9, t);
  const impact = Math.exp(-Math.max(0, t - T_HIT) / 0.08) * 0.8;
  return clamp(build * calm + impact, 0, 1.4);
}

/** Everything the DOM needs at t (0..1 blends). */
export function stageAt(t) {
  return {
    word: expoInOut(ramp(T.word[0], T.word[1], t)),
    backdrop: smooth(T.backdrop[0], T.backdrop[1], t),
    split: inOut(ramp(T.split[0], T.split[1], t)),
    copy: 1 - smooth(T.copyOut[0], T.copyOut[1], t),
    lift: inOut(ramp(T.lift[0], T.lift[1], t)),
    glass: outCubic(ramp(T.glassIn[0], T.glassIn[1], t)),
    tilt: tiltAt(t),
    stand: inOut(ramp(T.stand[0], T.stand[1], t)),
    glint: Math.exp(-Math.pow((t - T.glint) / 0.12, 2)),
    done: t >= T.end,
  };
}
