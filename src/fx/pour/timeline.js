// The pour, as pure functions of scroll progress p (0..1 over the hero pin). No simulation state:
// every value below is recomputed from p (and, for idle shimmer only, the clock), so scrubbing
// backwards replays the pour exactly in reverse. Shared by the WebGL pour (scene.js), the lite DOM
// pour (lite.js) and the hero's word and copy (gate/hero.js).
//
//   0    .06   the bottle-L lifts out of the word; a typographic L is already in the slot
//   .06  .30   the bottle travels to the glass and grows; the word rises to the top; the glass arrives
//   .30  .44   the bottle tilts to 118 degrees; the stream starts once the tilt passes 95
//   .44  .76   the pour: the level rises to two fingers, the ice lifts and bobs
//   .76  .86   the bottle rights itself; the stream breaks off and its tail falls
//   .84  .90   the clink: the ice settles against the glass, a glint runs round the rim
//   .86  .96   the bottle fades; the glass sits glowing in the moonlight

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (a, b, p) => clamp((p - a) / (b - a));
export const smooth = (a, b, p) => { const t = ramp(a, b, p); return t * t * (3 - 2 * t); };
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // power2-ish cubic
export const expoOut = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const expoInOut = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2);
const deg = Math.PI / 180;

export const TILT = 118 * deg; // full pour tilt
export const FLOW_AT = 95 * deg; // the stream only runs past this tilt
export const LEAN = -12 * deg; // the italic lean of the bottle-L (clockwise)

// key progress points
export const P = {
  lift: [0, 0.07],
  copyOut: [0, 0.06],
  fillL: [0.0, 0.12],
  travel: [0.06, 0.3],
  word: [0.07, 0.27],
  glassIn: [0.1, 0.28],
  tilt: [0.3, 0.44],
  back: [0.76, 0.86],
  clink: 0.865,
  fade: [0.87, 0.94],
};
const FALL = 0.022; // progress the stream head needs to reach the surface

/** Tilt angle (radians, counter-clockwise, neck toward the glass) at p. */
export function tiltAt(p) {
  const up = easeInOut(ramp(P.tilt[0], P.tilt[1], p));
  const down = easeInOut(ramp(P.back[0], P.back[1], p));
  return TILT * up * (1 - down);
}

// progress where the tilt crosses FLOW_AT going down (stream on) and coming back (stream off)
function solve(f, a, b) { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; } return (a + b) / 2; }
export const P_ON = solve((p) => tiltAt(p) - FLOW_AT, P.tilt[0], P.tilt[1]);
export const P_OFF = solve((p) => FLOW_AT - tiltAt(p), P.back[0], P.back[1]);
export const P_HIT = P_ON + FALL;

/** Flow strength 0..1 (how far past FLOW_AT the bottle is). */
export const flowAt = (p) => clamp((tiltAt(p) - FLOW_AT) / (TILT - FLOW_AT));

/** Fill of the glass, 0 (empty) .. 1 (two fingers). Lags the stream by the fall time, eases in and out. */
export function fillAt(p) {
  const a = P_HIT, b = P_OFF + FALL;
  const t = ramp(a, b, p);
  // flow is weaker while the tilt is still opening and closing: ease both ends
  return t * t * (3 - 2 * t) * 0.15 + t * 0.85;
}

/**
 * The stream along its ballistic path, in "exit time" coordinates: s = 0 at the lip, s = 1 at the surface.
 * head: how far the leading drop has fallen; tail: where the trailing end is (0 while still flowing).
 */
export function streamAt(p) {
  const head = clamp((p - P_ON) / FALL, 0, 1.6);
  const tail = clamp((p - P_OFF) / FALL, 0, 1.6);
  const on = p > P_ON && tail < 1.25;
  return { on, head, tail, flow: flowAt(p) };
}

/** Wave energy on the surface: builds with the pour, rings on after the stream stops, then calms. */
export function energyAt(p) {
  if (p < P_HIT) return 0;
  const build = smooth(P_HIT, P_HIT + 0.05, p);
  const calm = 1 - smooth(P_OFF + FALL, P_OFF + 0.12, p);
  const impact = Math.exp(-Math.max(0, p - P_HIT) / 0.012) * 0.8; // the first hit
  return clamp(build * calm + impact, 0, 1.4);
}

/** The bottle's pose in stage coordinates (blend 0 = in the word slot, 1 = at the glass). */
export function bottleAt(p, lean = LEAN) {
  const lift = expoOut(ramp(P.lift[0], P.lift[1], p));
  const travel = easeInOut(ramp(P.travel[0], P.travel[1], p));
  const tilt = tiltAt(p);
  const fade = smooth(P.fade[0], P.fade[1], p);
  // lean: the italic lean in the word, upright at the glass, then the pour tilt
  const rot = lerp(lean, 0, travel) + tilt;
  return { lift, travel, tilt, rot, fade, opacity: 1 - fade, rise: fade * 0.35 };
}

/** How full the bottle still is (fraction of its body), for the liquid inside it. */
export const bottleFullAt = (p) => 0.78 - fillAt(p) * 0.22;

/** Ice: bob amplitude and the clink. */
export function iceAt(p) {
  const e = energyAt(p);
  const clink = Math.exp(-Math.pow((p - P.clink) / 0.008, 2)); // a short pulse
  return { energy: e, clink, settle: smooth(P.back[0], P.clink, p) };
}

/** The word and the hero copy. */
export function wordAt(p) {
  return {
    copy: 1 - smooth(P.copyOut[0], P.copyOut[1], p), // kicker, Devanagari, line, cue
    lFill: smooth(P.fillL[0], P.fillL[1], p), // the typographic L: brass outline -> bone
    lShow: p > 0.0005 ? 1 : 0, // the L is in its slot from the first frame the bottle moves
    move: easeInOut(ramp(P.word[0], P.word[1], p)), // to the top, smaller
    glass: easeInOut(ramp(P.glassIn[0], P.glassIn[1], p)),
    glow: smooth(0.86, 1, p),
  };
}
