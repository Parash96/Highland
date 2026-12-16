// Builds one 3D bottle from its profile (three/bottleProfiles.js): glass, liquid, label, collar, foil, cap,
// contact shadow and floor caustic. Used by bottle.js (live stage and sprite rendering).
//
// The profile gives the silhouette. SHAPES below adds what a lathe cannot: a superellipse cross-section
// for the square and flask bottles (Gurkhas & Guns, Highlander, Virgin), foil capsules, collars and
// the label's front-panel width. These are refinements of the reference shapes, read as shape only.
import { bottleProfiles } from './bottleProfiles.js';
import { bySlug } from '../data/brands.js';
import { drawLabel, drawCollar, drawBackLabel } from './labelTexture.js';
import { createGlass, HIGHLANDER_FROST } from './materials/glass.js';
import { createLiquid, createMeniscus } from './materials/liquid.js';
import { createClosure } from './materials/closure.js';
import { radialTexture } from './materials/maps.js';

// n: superellipse exponent (2 = round). depth: front-to-back scale. Between roundFrom and roundTo the
// section eases back to a round neck. slim narrows the body (not the neck) toward the reference proportions. labelArc overrides the profile's wrap angle for flat-faced bottles.
export const SHAPES = {
  bandipur: { n: 2, depth: 1, foil: { from: -0.1 } },
  'gurkhas-guns': { n: 9, depth: 0.72, roundFrom: 2.07, roundTo: 2.3, labelArc: 1.55 },
  yeti: { n: 2, depth: 1, lip: 0.05 },
  highlander: { n: 6, depth: 0.58, roundFrom: 2.05, roundTo: 2.34, labelArc: 1.5, collar: { y0: 2.37, y1: 2.55 } },
  virgin: { n: 3.4, depth: 0.82, roundFrom: 2.0, roundTo: 2.42, labelArc: 1.85, foil: { from: -0.12 } },
  challenger: { n: 2, depth: 1, collar: { y0: 2.33, y1: 2.46 } },
};

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function shapeAt(shape, y) {
  if (shape.n === 2 && shape.depth === 1) return { n: 2, depth: 1 };
  const t = shape.roundFrom == null ? 0 : smooth(shape.roundFrom, shape.roundTo, y);
  return { n: shape.n + (2 - shape.n) * t, depth: shape.depth + (1 - shape.depth) * t };
}
// polar form of the superellipse |x|^n + |z|^n = 1: evenly spread around the section for any n
// (the parametric form bunches all its points into the corners when n is high)
function section(theta, n) {
  const c = Math.cos(theta); const s = Math.sin(theta);
  const r = n === 2 ? 1 : (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n);
  return [r * c, r * s];
}

/** Smooth the sparse profile with a centripetal Catmull-Rom, then add a crisp lip ring at the top. */
function resample(THREE, profile, shape) {
  const pts = profile.lathe.map(([r, y]) => new THREE.Vector3(r, y, 0));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const slim = (y) => (shape.slim ? shape.slim + (1 - shape.slim) * smooth(shape.roundFrom ?? 2, shape.roundTo ?? 2.2, y) : 1);
  const out = curve.getSpacedPoints(150).map((p) => [Math.max(0, p.x) * slim(p.y), p.y]);
  out[0] = [0, 0];
  const [nr, ny] = out[out.length - 1];
  const lip = shape.lip ?? 0.028;
  out.push([nr + lip * 0.6, ny - 0.07], [nr + lip, ny - 0.045], [nr + lip, ny - 0.012], [nr + lip * 0.4, ny], [nr * 0.75, ny], [0, ny]);
  return out;
}

/** r(y) along the outside wall (ignores the flat base and the closing top). */
function radiusFn(pts) {
  const wall = pts.filter(([r, y], i) => i > 0 && y > 0.004 && r > 0.05);
  return (y) => {
    if (y <= wall[0][1]) return wall[0][0];
    for (let i = 1; i < wall.length; i++) {
      const [r1, y1] = wall[i];
      if (y1 >= y) { const [r0, y0] = wall[i - 1]; const t = (y - y0) / Math.max(1e-6, y1 - y0); return r0 + (r1 - r0) * t; }
    }
    return wall[wall.length - 1][0];
  };
}

/**
 * A lathe-like shell with a superellipse section. Columns run left to right as seen from the front (+z).
 * @param {Array<[number,number]>} pts [[r, y]] from bottom to top
 * @param {{ th0?: number, span?: number, segs?: number, arcUV?: boolean, vMin?: number, vMax?: number }} o
 */
function shell(THREE, pts, shape, { th0 = Math.PI * 1.5, span = Math.PI * 2, segs = 128, arcUV = false, vMin = 0, vMax = 3 } = {}) {
  const cols = segs + 1;
  // theta for each column; with arcUV the columns are spaced by arc length (labels do not stretch)
  let thetas = Array.from({ length: cols }, (_, j) => th0 - (j / segs) * span);
  let arcLen = span;
  if (arcUV) {
    const mid = pts[Math.floor(pts.length / 2)][1];
    const { n, depth } = shapeAt(shape, mid);
    const N = 600; const acc = [0]; let prev = section(th0, n);
    for (let k = 1; k <= N; k++) {
      const p = section(th0 - (k / N) * span, n);
      acc.push(acc[k - 1] + Math.hypot(p[0] - prev[0], (p[1] - prev[1]) * depth));
      prev = p;
    }
    arcLen = acc[N];
    thetas = Array.from({ length: cols }, (_, j) => {
      const target = (j / segs) * arcLen;
      let k = 1; while (k < N && acc[k] < target) k++;
      const t = (target - acc[k - 1]) / Math.max(1e-9, acc[k] - acc[k - 1]);
      return th0 - ((k - 1 + t) / N) * span;
    });
  }
  const pos = new Float32Array(pts.length * cols * 3);
  const uv = new Float32Array(pts.length * cols * 2);
  pts.forEach(([r, y], i) => {
    const { n, depth } = shapeAt(shape, y);
    thetas.forEach((th, j) => {
      const [cx, cz] = section(th, n);
      const k = i * cols + j;
      pos.set([r * cx, y, r * depth * cz], k * 3);
      uv.set([j / segs, (y - vMin) / (vMax - vMin)], k * 2);
    });
  });
  const idx = [];
  for (let i = 0; i < pts.length - 1; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * cols + j; const b = a + 1; const c = a + cols; const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (span >= Math.PI * 2 - 1e-6) { // weld the seam normals
    const nrm = g.attributes.normal;
    for (let i = 0; i < pts.length; i++) {
      const a = i * cols; const b = a + segs;
      const v = new THREE.Vector3().fromBufferAttribute(nrm, a).add(new THREE.Vector3().fromBufferAttribute(nrm, b)).normalize();
      nrm.setXYZ(a, v.x, v.y, v.z); nrm.setXYZ(b, v.x, v.y, v.z);
    }
  }
  g.userData.arcLen = arcLen;
  return g;
}

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

function canvasTex(THREE, canvas, srgb, aniso) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** Shared per stage: the condensation maps and the floor textures. */
export function createShared(THREE, condensation) {
  return {
    condensation,
    shadow: radialTexture(THREE, [[0, 'rgba(0,0,0,.78)'], [0.35, 'rgba(0,0,0,.42)'], [0.7, 'rgba(0,0,0,.1)'], [1, 'rgba(0,0,0,0)']]),
    pool: radialTexture(THREE, [[0, 'rgba(255,255,255,.9)'], [0.4, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]),
  };
}

export const isClearSpirit = (slug) => /vodka/i.test(bySlug[slug]?.category || '');

/**
 * @returns {Promise<{ group: any, floor: any, glass: any, height: number, width: number, dispose(): void }>}
 */
export async function buildBottle(THREE, slug, shared, { cold = isClearSpirit(slug), anisotropy = 8 } = {}) {
  const profile = bottleProfiles[slug];
  const brand = bySlug[slug];
  const shape = SHAPES[slug] || { n: 2, depth: 1 };
  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };
  const group = new THREE.Group();
  group.name = `bottle:${slug}`;

  const pts = resample(THREE, profile, shape);
  const R = radiusFn(pts);
  const top = profile.neck.y1;
  const H = profile.height;
  const clear = isClearSpirit(slug);

  // glass
  const glassMat = keep(createGlass(THREE, { tint: profile.glass.tint, opacity: clear ? 0.16 : profile.glass.opacity, cold, condensation: shared.condensation }));
  if (slug === 'highlander') glassMat.userData.frost = HIGHLANDER_FROST; // Highlander only; the shared glass is untouched
  const glass = new THREE.Mesh(keep(shell(THREE, pts, shape, { segs: 160, vMax: H })), glassMat);
  glass.renderOrder = 2;
  group.add(glass);

  // liquid: opaque, sits inside the wall with a thick glass base under it
  const baseT = 0.16;
  const level = Math.min(profile.neck.y0 - 0.05, top * profile.liquid.level);
  const rin = (y) => Math.max(0.02, R(y) * 0.93 - 0.03);
  if (!clear) {
    const lp = [[0, baseT], [rin(baseT) * 0.92, baseT], ...range(baseT + 0.02, level, 60).map((y) => [rin(y), y]), [0, level]];
    const liquid = new THREE.Mesh(keep(shell(THREE, lp, shape, { segs: 96 })), keep(createLiquid(THREE, { color: profile.liquid.color })));
    group.add(liquid);
  } else {
    const band = [[rin(level - 0.012), level - 0.012], [rin(level), level]];
    const men = new THREE.Mesh(keep(shell(THREE, band, shape, { segs: 96 })), keep(createMeniscus(THREE, profile.liquid.color)));
    group.add(men);
  }

  // body label: front panel + side panels, drawn by us
  const arc = shape.labelArc ?? profile.label.arc;
  const ly = range(profile.label.y0, profile.label.y1, 24);
  const lpts = ly.map((y) => [R(y) * 1.004 + 0.004, y]);
  const labelGeo = keep(shell(THREE, lpts, shape, { th0: Math.PI / 2 + arc / 2, span: arc, segs: 120, arcUV: true, vMin: profile.label.y0, vMax: profile.label.y1 }));
  const midR = R((profile.label.y0 + profile.label.y1) / 2);
  const labelW = labelGeo.userData.arcLen * midR;
  const labelH = profile.label.y1 - profile.label.y0;
  const art = await drawLabel(brand, { aspect: labelW / labelH, arc, frontArc: shape.labelArc ? arc : 1.9 });
  const dark = brand.slug === 'virgin' || brand.slug === 'gurkhas-guns';
  const labelMat = keep(new THREE.MeshPhysicalMaterial({
    map: keep(canvasTex(THREE, art.color, true, anisotropy)),
    roughnessMap: keep(canvasTex(THREE, art.orm, false, anisotropy)),
    metalnessMap: keep(canvasTex(THREE, art.orm, false, anisotropy)),
    bumpMap: keep(canvasTex(THREE, art.bump, false, anisotropy)),
    bumpScale: 1.2,
    roughness: 1,
    metalness: 1,
    clearcoat: dark ? 0.35 : 0,
    clearcoatRoughness: 0.35,
    envMapIntensity: 1,
  }));
  group.add(new THREE.Mesh(labelGeo, labelMat));
  const backMat = keep(new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 0.95, side: THREE.BackSide }));
  group.add(new THREE.Mesh(labelGeo, backMat));

  // back label (so a full turn reads right): opposite the front, a little smaller
  if (arc < 4.6) {
    const shapeFlat = !!shape.labelArc;
    const arcB = shapeFlat ? arc : Math.min(1.5, Math.PI * 2 - arc - 0.5);
    const bh = labelH * 0.74;
    const b0 = profile.label.y0 + (labelH - bh) / 2;
    const bpts = range(b0, b0 + bh, 16).map((y) => [R(y) * 1.004 + 0.004, y]);
    const bgeo = keep(shell(THREE, bpts, shape, { th0: -Math.PI / 2 + arcB / 2, span: arcB, segs: 80, arcUV: true, vMin: b0, vMax: b0 + bh }));
    const bart = await drawBackLabel(brand, { aspect: (bgeo.userData.arcLen * midR) / bh });
    const bmat = keep(new THREE.MeshPhysicalMaterial({
      map: keep(canvasTex(THREE, bart.color, true, anisotropy)),
      roughnessMap: keep(canvasTex(THREE, bart.orm, false, anisotropy)),
      metalnessMap: keep(canvasTex(THREE, bart.orm, false, anisotropy)),
      bumpMap: keep(canvasTex(THREE, bart.bump, false, anisotropy)),
      bumpScale: 1.2, roughness: 1, metalness: 1, clearcoat: dark ? 0.35 : 0, clearcoatRoughness: 0.35,
    }));
    group.add(new THREE.Mesh(bgeo, bmat));
    group.add(new THREE.Mesh(bgeo, backMat));
  }

  // neck collar
  if (shape.collar) {
    const cy = range(shape.collar.y0, shape.collar.y1, 4);
    const cpts = cy.map((y) => [R(y) + 0.006, y]);
    const cg = keep(shell(THREE, cpts, shape, { segs: 96, arcUV: true, vMin: shape.collar.y0, vMax: shape.collar.y1 }));
    const cw = cg.userData.arcLen * R((shape.collar.y0 + shape.collar.y1) / 2);
    const cart = await drawCollar(brand, { aspect: cw / (shape.collar.y1 - shape.collar.y0) });
    const cmat = keep(new THREE.MeshPhysicalMaterial({
      map: keep(canvasTex(THREE, cart.color, true, anisotropy)),
      roughnessMap: keep(canvasTex(THREE, cart.orm, false, anisotropy)),
      metalnessMap: keep(canvasTex(THREE, cart.orm, false, anisotropy)),
      roughness: 1, metalness: 1,
    }));
    group.add(new THREE.Mesh(cg, cmat));
  }

  // closure: foil capsule over the neck (Bandipur, Virgin) and the cap or stopper
  const closure = createClosure(THREE, profile.cap.kind, profile.cap.color);
  closure.textures.forEach(keep);
  keep(closure.head);
  if (shape.foil && closure.foil) {
    keep(closure.foil);
    const y0 = profile.neck.y0 + shape.foil.from;
    const fy = range(y0, top + 0.002, 40);
    const fpts = [[R(y0) + 0.002, y0 - 0.004], ...fy.map((y) => [R(y) + 0.008, y]), [0, top + 0.002]];
    group.add(new THREE.Mesh(keep(shell(THREE, fpts, shape, { segs: 96, vMax: 0.6 })), closure.foil));
  }
  const cr = profile.cap.radius; const ch = profile.cap.height;
  const headPts = profile.cap.kind === 'wood'
    ? [[0, 0], [R(top) + 0.02, 0], [cr * 0.98, 0.04], [cr, 0.08], [cr, ch - 0.05], [cr - 0.025, ch - 0.008], [cr - 0.06, ch], [0, ch]]
    : [[0, 0], [cr * 0.96, 0], [cr, 0.015], [cr, ch - 0.035], [cr - 0.012, ch - 0.01], [cr - 0.035, ch], [0, ch]];
  const headGeo = keep(new THREE.LatheGeometry(headPts.map(([r, y]) => new THREE.Vector2(r, y)), 96));
  const head = new THREE.Mesh(headGeo, closure.head);
  head.position.y = top;
  head.rotation.y = Math.PI / 2;
  group.add(head);

  // floor: soft contact shadow, and for the spirits with colour, a caustic light pool in front.
  // It lives outside the bottle group so the bottle can lift and tilt while the shadow stays down.
  const floor = new THREE.Group();
  const maxR = Math.max(...pts.map(([r]) => r));
  const shadow = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ map: shared.shadow, transparent: true, depthWrite: false, toneMapped: false })));
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(maxR * 3.4, maxR * 2.4 * Math.max(0.7, shape.depth), 1);
  shadow.position.y = 0.002;
  shadow.renderOrder = 0;
  floor.add(shadow);
  if (!clear) {
    const pool = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({
      map: shared.pool, color: new THREE.Color(profile.liquid.color).multiplyScalar(0.55), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    })));
    pool.rotation.x = -Math.PI / 2;
    pool.scale.set(maxR * 2.2, maxR * 1.6, 1);
    pool.position.set(0, 0.004, maxR * 1.25);
    pool.renderOrder = 1;
    floor.add(pool);
  }

  return {
    group,
    floor,
    glass: glassMat,
    height: H,
    width: maxR * 2,
    dispose() { disposables.forEach((d) => d.dispose?.()); },
  };
}
