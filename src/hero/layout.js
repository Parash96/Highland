// Hero geometry in viewport px, as pure functions (no DOM reads): the bottle arc at rest and split, the glass,
// and the photo bottle's pose through the pour. Bottles are never sized above their native photo height.
import { lerp, inOut, ramp, TILT, T, tiltAt } from './timeline.js';

/** Glass placement on screen (its base centre and height), shared by the WebGL glass and the lite frames. */
export function glassRect(vw, vh) {
  const portrait = vw / vh < 0.9;
  const h = portrait ? Math.min(vh * 0.18, vw * 0.36) : Math.min(vh * 0.27, 300);
  const cx = vw * (portrait ? 0.44 : 0.47);
  const base = vh * (portrait ? 0.76 : 0.86);
  return { cx, base, h, w: h * (1.0 / 0.95), top: base - h, portrait };
}

/**
 * Six slots on a smile-shaped arc (centre nearest and lowest, the ends further back and higher), or split
 * into two mirrored curved groups of three that frame the glass. Returns, per slot, the base centre (x, y),
 * a depth scale and a stacking order.
 */
export function arcSlots(vw, vh, split = 0) {
  const portrait = vw / vh < 0.9;
  const n = 6;
  const out = [];
  const spread = portrait ? vw * 0.42 : Math.min(vw * 0.3, 480);
  const floor = vh * (portrait ? 0.97 : 0.95);
  const g = glassRect(vw, vh);
  for (let i = 0; i < n; i++) {
    // at rest: a smile across the bottom half
    const u = (i - (n - 1) / 2) / ((n - 1) / 2); // -1..1
    // rank 0 = the centre pair (nearest: lowest, largest), 1, 2 = the ends; each step outward climbs and recedes
    const rank = Math.round(Math.abs(u) * 2.5 - 0.5);
    const restRise = portrait ? [0, 0.04, 0.095] : [0, 0.06, 0.14];
    const restS = [1, 0.91, 0.82];
    const rest = { x: vw / 2 + u * spread * (1 - 0.06 * rank), y: floor - vh * restRise[rank], s: restS[rank], z: 10 - rank * 3 };
    // split: three left, three right, each on a curve that climbs outward (an amphitheatre around the glass)
    const left = i < 3;
    const j = left ? 2 - i : i - 3; // 0 = nearest the glass
    const side = left ? -1 : 1;
    const inner = portrait ? g.w * 0.5 + vw * 0.05 : g.w * 0.95 + vw * 0.05;
    const step = portrait ? vw * 0.088 : Math.min(vw * 0.085, 135);
    const k = j / 2; // 0..1 outward
    const sx = (portrait ? g.cx : g.cx) + side * (inner + j * step + k * k * step * 0.35);
    // concave toward the glass: the nearest bottle lowest and largest, each step out higher and smaller
    const splitRise = portrait ? [0, 0.045, 0.1] : [0, 0.065, 0.14];
    const s0 = portrait ? 0.66 : 0.9;
    const splitP = { x: sx, y: (portrait ? vh * 0.955 : vh * 0.93) - vh * splitRise[j], s: s0 * restS[j], z: 10 - j * 3 };
    out.push({
      x: lerp(rest.x, splitP.x, split),
      // the bottles lift a touch as they travel, so the move reads as carried, not slid
      y: lerp(rest.y, splitP.y, split) - Math.sin(Math.PI * split) * vh * 0.018,
      s: lerp(rest.s, splitP.s, split),
      z: split < 0.5 ? rest.z : splitP.z,
    });
  }
  return out;
}

/** The arc bottles' display height in px (before the per-slot depth scale), within the native ceiling. */
export function arcHeight(vw, vh, native) {
  const portrait = vw / vh < 0.9;
  // phones: the bottles stay smaller than the word (the word is the LCP)
  const want = portrait ? Math.min(vh * 0.18, vw * 0.42) : Math.min(vh * 0.33, 320);
  return Math.min(want, native);
}

const rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

/**
 * The photo bottle's pose (its centre, display height, rotation in radians clockwise as CSS rotates) at t.
 * slot: the L slot's bottle rect at rest ({x, y, w, h} in px); home: the same slot once the word has docked (the
 * bottle goes back to being the L at the end). b: the bottle image ({w, h, native, lip: [x, y]}).
 */
export function bottlePose(t, slot, b, vw, vh, home = slot) {
  const g = glassRect(vw, vh);
  const H = Math.min(b.native, g.portrait ? Math.min(vh * 0.25, vw * 0.52) : Math.min(vh * 0.44, 420));
  const W = H * (b.w / b.h);
  // the lip, relative to the bottle's centre, at display size
  const lip0 = [(b.lip[0] / b.w - 0.5) * W, (b.lip[1] / b.h - 0.5) * H];
  // where the lip must be at full tilt: over the glass, a little right of centre
  const lipT = [g.cx + g.w * (g.portrait ? 0.04 : 0.16), g.top - g.h * (g.portrait ? 0.45 : 0.62)];
  const full = -TILT; // counter-clockwise (CSS rotate is clockwise-positive)
  const rl = rot(lip0, full);
  const ready = [lipT[0] - rl[0], lipT[1] - rl[1]]; // centre that puts the lip there at full tilt

  const lift = inOut(ramp(T.lift[0], T.lift[1], t));
  const a = -tiltAt(t);
  const standK = inOut(ramp(T.stand[0], T.stand[1], t));
  const sc = [slot.x + slot.w / 2, slot.y + slot.h / 2];
  // lift-out: first straight up out of the word, then a carried arc to the ready point
  const up = Math.min(1, lift * 2.2);
  const lifted = [sc[0], sc[1] - slot.h * 0.7 * inOut(up)];
  const travel = ramp(0.25, 1, lift);
  const tk = inOut(travel);
  let c = [lerp(lifted[0], ready[0], tk), lerp(lifted[1], ready[1], tk) - Math.sin(Math.PI * tk) * vh * 0.05];
  let h = lerp(slot.h, H, inOut(travel));
  if (standK > 0) {
    // home: back up into the docked word, as its L
    const hc = [home.x + home.w / 2, home.y + home.h / 2];
    const k = standK;
    c = [lerp(c[0], hc[0], k), lerp(c[1], hc[1], k) - Math.sin(Math.PI * k) * vh * 0.04];
    h = lerp(H, home.h, inOut(k));
  }
  return { cx: c[0], cy: c[1], h, w: h * (b.w / b.h), rot: a, H, lipT, lip: lipAt(c, h / H, lip0, a) };
}
function lipAt(c, k, lip0, a) { const r = rot([lip0[0] * k, lip0[1] * k], a); return [c[0] + r[0], c[1] + r[1]]; }

