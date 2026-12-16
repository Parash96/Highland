// Stage layout and camera math shared by the WebGL pour and the lite DOM pour (no three.js here),
// so both tiers put the bottle, the glass and the stream in exactly the same places.
import { bottleAt, TILT, smooth, lerp } from './timeline.js';

export const FOV = 20;
export const BOTTLE_H = 3.0; // with the cap
export const BOTTLE_LIP = 2.66;
export const BOTTLE_SCALE = 0.58; // at the glass
export const BOTTLE_CENTER = 1.5; // the bottle's visual middle, from its base
export const P_CAP = [0.2, 0.28, 0.86, 0.92]; // the cap comes off, and goes back on

/** Where things sit, in world units (the glass stands at the origin). */
export function stageLayout(aspect) {
  const portrait = aspect < 1;
  const visH = portrait ? Math.max(3.9, 2.7 / aspect) : 3.4; // wider stage on tall screens
  return {
    portrait,
    visH,
    target: [portrait ? 0.32 : 0.22, portrait ? visH * 0.28 : visH * 0.31, 0], // the glass sits in the lower part of the screen
    elev: 0.16, // the camera looks a little down into the glass
    stand: [portrait ? 0.78 : 0.86, 0, 0.05], // where the bottle stands beside the glass (its base)
    lip: [0.15, 1.24, 0.04], // the lip at full tilt, over the glass
  };
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A pinhole camera matching THREE.PerspectiveCamera(FOV, aspect) placed by stageLayout. */
export function stageCamera(layout, aspect) {
  const tanH = Math.tan((FOV * Math.PI) / 360);
  const dist = layout.visH / 2 / tanH;
  const [tx, ty, tz] = layout.target;
  const pos = [tx, ty + dist * layout.elev, tz + dist];
  const fwd = norm(sub(layout.target, pos));
  const right = norm(cross(fwd, [0, 1, 0]));
  const up = cross(right, fwd);
  return {
    pos, dist, tanH, aspect,
    /** world -> NDC [-1..1] */
    project([x, y, z]) {
      const d = sub([x, y, z], pos);
      const cz = dot(d, fwd);
      return [dot(d, right) / (cz * tanH * aspect), dot(d, up) / (cz * tanH)];
    },
    /** NDC -> the world point on the plane z = zPlane */
    ndcToWorld(nx, ny, zPlane) {
      const dir = norm([
        fwd[0] + right[0] * nx * tanH * aspect + up[0] * ny * tanH,
        fwd[1] + right[1] * nx * tanH * aspect + up[1] * ny * tanH,
        fwd[2] + right[2] * nx * tanH * aspect + up[2] * ny * tanH,
      ]);
      const t = (zPlane - pos[2]) / dir[2];
      return [pos[0] + dir[0] * t, pos[1] + dir[1] * t, pos[2] + dir[2] * t];
    },
    /** world units per NDC unit (vertical) at a world point */
    worldPerNdc(pt) { return Math.hypot(...sub(pt, pos)) * tanH; },
  };
}

/**
 * The bottle's pose at p: its lip (the group origin), rotation about z, scale, opacity and the cap.
 * slot: the word's L slot in NDC ({ x, y, h, lean }) or null.
 */
export function bottlePose(p, layout, cam, slot) {
  const b = bottleAt(p, slot ? slot.lean : undefined);
  const stand = layout.stand;
  const standLip = [stand[0], stand[1] + BOTTLE_LIP * BOTTLE_SCALE, stand[2]];
  let lip, scale;
  const rotTravel = b.rot - b.tilt;
  if (slot) {
    const c = cam.ndcToWorld(slot.x, slot.y + slot.h * 0.62 * b.lift, 0.05);
    const sSlot = (slot.h * cam.worldPerNdc(c)) / BOTTLE_H;
    scale = lerp(sSlot, BOTTLE_SCALE, b.travel);
    const standCenter = [standLip[0], BOTTLE_CENTER * BOTTLE_SCALE, standLip[2]];
    const center = [lerp(c[0], standCenter[0], b.travel), lerp(c[1], standCenter[1], b.travel), lerp(c[2], standCenter[2], b.travel)];
    const up = (BOTTLE_LIP - BOTTLE_CENTER) * scale;
    lip = [center[0] - Math.sin(rotTravel) * up, center[1] + Math.cos(rotTravel) * up, center[2]];
  } else {
    scale = BOTTLE_SCALE;
    lip = standLip.slice();
  }
  const k = smooth(0, 1, b.tilt / TILT);
  lip = [lerp(lip[0], layout.lip[0], k), lerp(lip[1], layout.lip[1], k) + b.rise, lerp(lip[2], layout.lip[2], k)];
  const capOff = smooth(P_CAP[0], P_CAP[1], p) * (1 - smooth(P_CAP[2], P_CAP[3], p));
  return { lip, rot: b.rot, tilt: b.tilt, scale, opacity: b.opacity, capOff };
}

/** The stream's ballistic arc from the lip to a surface at height `level`: path(s) for s in 0..1. */
export function streamPath(lip, rot, level) {
  const v0 = 0.8; // exit speed (world units / s); gravity scaled to the stage
  const G = 9.8 * 1.6;
  const vx = -Math.sin(rot) * v0, vy = Math.min(Math.cos(rot) * v0, 0);
  const drop = Math.max(0.05, lip[1] - level);
  const tHit = (vy + Math.sqrt(vy * vy + 2 * G * drop)) / G;
  return (s) => {
    const t = s * tHit;
    return [lip[0] + vx * t, lip[1] + vy * t - 0.5 * G * t * t, lip[2] - 0.02 * s];
  };
}
