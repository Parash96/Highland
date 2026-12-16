// The pour's 3D pieces: the house bottle, a heavy crystal rocks glass, the whisky, the ice, the stream,
// the splash and the floor light. Glass, liquid and closure materials are the shared ones from
// three/materials (read-only reuse); everything specific to the pour is patched on top here.
//
// Units: the rocks glass is 0.95 tall and stands on y = 0 at the origin. The bottle is 3.0 tall with
// its cap; its group origin is the lip of the neck so the pour tilts about the lip.
import { createGlass } from '../../three/materials/glass.js';
import { createLiquid } from '../../three/materials/liquid.js';
import { createClosure } from '../../three/materials/closure.js';
import { condensationMaps, radialTexture, rng } from '../../three/materials/maps.js';

export const AMBER = '#C8782E';

// ---------------------------------------------------------------- the house bottle
// A slim, tall whisky bottle with a gentle shoulder and a long neck: the stem of the L.
export const BOTTLE = {
  height: 3.0,
  lip: 2.66, // top of the glass neck; the cap sits over it
  outer: [[0, 0], [0.25, 0], [0.29, 0.035], [0.305, 0.14], [0.305, 1.8], [0.295, 1.95], [0.25, 2.09], [0.165, 2.23], [0.118, 2.33], [0.11, 2.43], [0.11, 2.66]],
  cap: { radius: 0.13, y0: 2.5, y1: 3.0 },
  label: { y0: 0.5, y1: 1.42, arc: 2.3 },
};

function smoothProfile(THREE, pts, n = 120) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal');
  return curve.getSpacedPoints(n).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
}
function radiusAt(pts, y) {
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].y >= y && pts[i - 1].y <= y && pts[i].x > 0.01) {
      const t = (y - pts[i - 1].y) / Math.max(1e-6, pts[i].y - pts[i - 1].y);
      return pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t;
    }
  }
  return pts[pts.length - 1].x;
}

function drawLabel(w = 1024, h = 512) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  // ink paper with a faint warm grain
  g.fillStyle = '#121214'; g.fillRect(0, 0, w, h);
  const r = rng(5);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,240,210,${r() * 0.03})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  // brass double rule, front panel only (the label wraps 2.3 rad; the front third carries the art)
  const cx = w / 2, pw = w * 0.52, x0 = cx - pw / 2;
  g.strokeStyle = '#c8a86c'; g.lineWidth = 3; g.strokeRect(x0, 34, pw, h - 68);
  g.lineWidth = 1.2; g.strokeRect(x0 + 12, 46, pw - 24, h - 92);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#c8a86c';
  g.font = '500 22px "Inter Tight", sans-serif';
  g.letterSpacing = '6px';
  g.fillText('SINGLE BATCH · NEPAL', cx, 102);
  g.fillStyle = '#ede8df';
  g.font = 'italic 400 92px "Bodoni Moda", serif';
  g.letterSpacing = '2px';
  g.fillText('HIGHLAND', cx, 220);
  g.fillStyle = '#d8bd86';
  g.font = '400 52px "Tiro Devanagari Hindi", serif';
  g.letterSpacing = '0px';
  g.fillText('हाइल्याण्ड', cx, 318);
  g.strokeStyle = 'rgba(200,168,108,.7)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(cx - 90, 380); g.lineTo(cx + 90, 380); g.stroke();
  g.fillStyle = '#b9b2a6';
  g.font = '500 20px "Inter Tight", sans-serif';
  g.letterSpacing = '5px';
  g.fillText('EST. 1993', cx, 420);
  return c;
}

/** @returns {{ group, liquid, liquidMat, glassMat, dispose }} group origin = the lip. */
export function buildBottle(THREE, { condensation, anisotropy = 8 }) {
  const keep = [];
  const k = (x) => { keep.push(x); return x; };
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = -BOTTLE.lip;
  group.add(body);

  const outer = smoothProfile(THREE, BOTTLE.outer, 140);
  outer.push(new THREE.Vector2(0.125, BOTTLE.lip - 0.02), new THREE.Vector2(0.126, BOTTLE.lip), new THREE.Vector2(0.08, BOTTLE.lip), new THREE.Vector2(0, BOTTLE.lip));
  const glassMat = k(createGlass(THREE, { tint: '#E8DCC0', opacity: 0.16, cold: false, condensation }));
  const glass = new THREE.Mesh(k(new THREE.LatheGeometry(outer, 96)), glassMat);
  glass.renderOrder = 3;
  body.add(glass);

  // liquid: the full interior, cut by a world-space plane so it always lies level, whatever the tilt
  const inner = [new THREE.Vector2(0, 0.14)];
  for (let y = 0.14; y <= BOTTLE.lip - 0.05; y += 0.03) inner.push(new THREE.Vector2(Math.max(0.02, radiusAt(outer, y) * 0.92 - 0.02), y));
  inner.push(new THREE.Vector2(0, BOTTLE.lip - 0.05));
  const liquidMat = k(createLiquid(THREE, { color: '#A8561A', glow: 0.95 }));
  liquidMat.side = THREE.DoubleSide;
  liquidMat.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 10)];
  const liquid = new THREE.Mesh(k(new THREE.LatheGeometry(inner, 64)), liquidMat);
  body.add(liquid);

  // label (our own art) on a band just proud of the glass, facing the camera
  const L = BOTTLE.label;
  const lpts = [];
  for (let i = 0; i <= 16; i++) { const y = L.y0 + ((L.y1 - L.y0) * i) / 16; lpts.push(new THREE.Vector2(radiusAt(outer, y) + 0.004, y)); }
  // LatheGeometry: x = r sin(phi), z = r cos(phi); centred on phi = 0 it faces +z and reads left to right
  const labelGeo = k(new THREE.LatheGeometry(lpts, 64, -L.arc / 2, L.arc));
  const tex = new THREE.CanvasTexture(drawLabel());
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = anisotropy;
  k(tex);
  const labelMat = k(new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.55, metalness: 0.0, clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.8 }));
  body.add(new THREE.Mesh(labelGeo, labelMat));

  // brass cap with a fine collar
  const closure = createClosure(THREE, 'gold', '#B39562');
  closure.textures.forEach(k); k(closure.head); if (closure.foil) k(closure.foil);
  const C = BOTTLE.cap;
  const capPts = [[0, 0], [C.radius * 0.97, 0], [C.radius, 0.012], [C.radius, C.y1 - C.y0 - 0.03], [C.radius - 0.012, C.y1 - C.y0 - 0.006], [C.radius - 0.04, C.y1 - C.y0], [0, C.y1 - C.y0]];
  const cap = new THREE.Mesh(k(new THREE.LatheGeometry(capPts.map(([r, y]) => new THREE.Vector2(r, y)), 64)), closure.head);
  cap.position.y = C.y0;
  const collar = new THREE.Mesh(k(new THREE.TorusGeometry(C.radius + 0.004, 0.012, 10, 64)), closure.head);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = C.y0 + 0.02;
  const capGroup = new THREE.Group(); // comes off before the pour
  capGroup.add(cap, collar);
  body.add(capGroup);

  return {
    group, liquid, liquidMat, glassMat, capMats: [closure.head], labelMat, capGroup,
    /** world-space level for the liquid cut (y up) */
    setLevel(y) { liquidMat.clippingPlanes[0].constant = y; },
    dispose() { keep.forEach((d) => d.dispose?.()); },
  };
}

// 2D slices of the bottle interior (x, y local to the lip-origin body, weight = chord through z),
// used to find where a level surface sits for a given volume at any tilt.
export function interiorSamples() {
  const out = [];
  const prof = BOTTLE.outer;
  const R = (y) => {
    for (let i = 1; i < prof.length; i++) if (prof[i][1] >= y) { const [r0, y0] = prof[i - 1]; const [r1, y1] = prof[i]; return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-6, y1 - y0); }
    return prof[prof.length - 1][0];
  };
  let total = 0;
  for (let y = 0.15; y < BOTTLE.lip - 0.06; y += 0.025) {
    const r = R(y) * 0.92 - 0.02;
    for (let i = 0; i < 12; i++) {
      const x = -r + ((i + 0.5) / 12) * 2 * r;
      const wgt = 2 * Math.sqrt(Math.max(0, r * r - x * x)) * (2 * r / 12) * 0.025;
      out.push([x, y - BOTTLE.lip, wgt]);
      total += wgt;
    }
  }
  return { pts: out, total };
}

/** World y of the level surface holding `fraction` of the interior, for a body rotated by `rot` about z at `pos`. */
export function levelFor(samples, fraction, rot, pos, scale) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const ys = samples.pts.map(([x, y, w]) => [pos.y + (x * s + y * c) * scale, w]);
  ys.sort((a, b) => a[0] - b[0]);
  let acc = 0;
  const target = fraction * samples.total;
  for (const [y, w] of ys) { acc += w; if (acc >= target) return y; }
  return ys[ys.length - 1][0];
}

// ---------------------------------------------------------------- the rocks glass
export const GLASS = { h: 0.95, rB: 0.455, rT: 0.5, base: 0.2, wall: 0.045 };
export const innerR = (y) => {
  const t = (y - GLASS.base) / (GLASS.h - GLASS.base);
  return GLASS.rB - GLASS.wall + (GLASS.rT - GLASS.rB) * t - 0.004;
};
export const MAX_LEVEL = 0.5; // two fingers (world y of the surface when full)

export function buildGlass(THREE, { condensation }) {
  const keep = [];
  const k = (x) => { keep.push(x); return x; };
  const G = GLASS;
  const V = (r, y) => new THREE.Vector2(r, y);
  const pts = [
    V(0, 0), V(G.rB - 0.03, 0), V(G.rB - 0.008, 0.006), V(G.rB, 0.03),
    ...Array.from({ length: 12 }, (_, i) => { const y = 0.05 + (i / 11) * (G.h - 0.07); return V(G.rB + (G.rT - G.rB) * (y / G.h), y); }),
    V(G.rT - 0.004, G.h - 0.004), V(G.rT - 0.018, G.h), V(G.rT - G.wall + 0.012, G.h - 0.002), V(G.rT - G.wall, G.h - 0.014),
    ...Array.from({ length: 10 }, (_, i) => { const y = G.h - 0.03 - (i / 9) * (G.h - G.base - 0.06); return V(innerR(y) + 0.004, y); }),
    V(G.rB - G.wall - 0.02, G.base + 0.004), V(G.rB - G.wall - 0.06, G.base), V(0, G.base - 0.006),
  ];
  const glassMat = k(createGlass(THREE, { tint: '#EEF2F4', opacity: 0.1, cold: true, condensation }));
  glassMat.thickness = 0.35;
  glassMat.side = THREE.FrontSide; // DoubleSide would re-render its back into the transmission buffer each frame
  const glass = new THREE.Mesh(k(new THREE.LatheGeometry(pts, 96)), glassMat);
  glass.renderOrder = 3;

  // the whisky: a side wall (opaque, so the glass refracts it) and a separate surface with waves
  const wall = [V(0, G.base), V(innerR(G.base) - 0.006, G.base)];
  for (let i = 0; i <= 8; i++) { const y = G.base + (i / 8) * (MAX_LEVEL - G.base); wall.push(V(innerR(y) - 0.006, y)); }
  const liquidMat = k(createLiquid(THREE, { color: AMBER, glow: 1.25 }));
  const liquid = new THREE.Mesh(k(new THREE.LatheGeometry(wall, 72)), liquidMat);
  return { glass, glassMat, liquid, liquidMat, dispose() { keep.forEach((d) => d.dispose?.()); } };
}

/** The surface: a disc with rings (for the dimple and meniscus), wave normals in the fragment shader. */
export function buildSurface(THREE) {
  const geo = new THREE.RingGeometry(0.0001, 1, 96, 18);
  geo.rotateX(-Math.PI / 2);
  const u = {
    uTime: { value: 0 }, uEnergy: { value: 0 }, uHit: { value: new THREE.Vector2(0, 0) }, uStream: { value: 0 }, uRad: { value: 0.4 },
  };
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(AMBER).multiplyScalar(0.16), roughness: 0.06, metalness: 0, envMapIntensity: 1.3,
    clearcoat: 0.6, clearcoatRoughness: 0.05, emissive: new THREE.Color(AMBER).multiplyScalar(0.18),
  });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'uniform float uTime; uniform float uEnergy; uniform vec2 uHit; uniform float uStream; uniform float uRad;\nvarying vec2 vDisc;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vDisc = position.xz;
        float rr = length(position.xz);
        // meniscus: the edge climbs the wall a hair; the stream presses a small dimple where it lands
        transformed.y += smoothstep(0.86, 1.0, rr) * 0.012 / max(uRad, 0.1);
        float dh = length(position.xz - uHit);
        transformed.y -= uStream * 0.05 * exp(-dh * dh / 0.012) / max(uRad, 0.1);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'uniform float uTime; uniform float uEnergy; uniform vec2 uHit; uniform float uStream; uniform float uRad;\nvarying vec2 vDisc;\nvoid main() {')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          // waves as a height field h(x, z) in disc units: rings from the stream, a slow slosh, fine chop
          vec2 q = vDisc;
          float d = length(q - uHit);
          float t = uTime;
          vec2 g = vec2(0.0);
          // rings radiating from the impact (derivative of sin(k d - w t) * falloff)
          float k1 = 34.0, w1 = 9.0;
          float amp = 0.006 * uEnergy * exp(-d * 2.2);
          g += (q - uHit) / max(d, 1e-3) * cos(k1 * d - w1 * t) * k1 * amp;
          // slosh
          g += vec2(cos(q.x * 5.0 + t * 1.7), cos(q.y * 4.0 - t * 1.3)) * 0.01 * (0.25 + uEnergy);
          // chop
          g += vec2(sin(q.y * 23.0 + t * 3.1 + q.x * 7.0), sin(q.x * 19.0 - t * 2.7)) * 0.006 * uEnergy;
          vec3 nW = normalize(vec3(-g.x, 1.0, -g.y));
          normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          float rr = length(vDisc);
          // light through the whisky: brighter toward the middle, a warm bright line at the meniscus
          totalEmissiveRadiance *= mix(1.25, 0.55, rr * rr);
          totalEmissiveRadiance += vec3(1.0, 0.72, 0.4) * smoothstep(0.9, 0.995, rr) * 0.35;
          totalEmissiveRadiance += vec3(1.0, 0.85, 0.6) * uStream * 0.6 * exp(-pow(length(vDisc - uHit), 2.0) / 0.01);
        }`);
  };
  mat.customProgramCacheKey = () => 'hd-pour-surface';
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, uniforms: u, dispose() { geo.dispose(); mat.dispose(); } };
}

// ---------------------------------------------------------------- ice
/** A crack and bubble normal map for the ice (procedural). */
function crackMaps(THREE, size = 256) {
  const r = rng(19);
  const h = new Float32Array(size * size);
  const lines = [];
  for (let i = 0; i < 9; i++) {
    let x = r() * size, y = r() * size, a = r() * Math.PI * 2;
    const len = 40 + r() * 120;
    for (let s = 0; s < len; s++) { x += Math.cos(a); y += Math.sin(a); a += (r() - 0.5) * 0.25; lines.push([x, y]); }
  }
  for (const [x, y] of lines) {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const px = ((Math.round(x) + dx) % size + size) % size, py = ((Math.round(y) + dy) % size + size) % size;
      h[py * size + px] = Math.max(h[py * size + px], 1 - Math.hypot(dx, dy) / 2.6);
    }
  }
  for (let i = 0; i < 160; i++) { // tiny trapped bubbles
    const cx = r() * size, cy = r() * size, rad = 1 + r() * 2.2;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.hypot(dx, dy) / rad; if (d > 1) continue;
      const px = ((Math.round(cx) + dx) % size + size) % size, py = ((Math.round(cy) + dy) % size + size) % size;
      h[py * size + px] = Math.max(h[py * size + px], Math.sqrt(1 - d * d) * 0.6);
    }
  }
  const nrm = new Uint8Array(size * size * 4), crack = new Uint8Array(size * size * 4);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 2.2, dy = (at(x, y + 1) - at(x, y - 1)) * 2.2;
    const l = Math.hypot(dx, dy, 1); const i = (y * size + x) * 4;
    nrm[i] = (-dx / l * 0.5 + 0.5) * 255; nrm[i + 1] = (dy / l * 0.5 + 0.5) * 255; nrm[i + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[i + 3] = 255;
    const v = at(x, y) * 255; crack[i] = crack[i + 1] = crack[i + 2] = v; crack[i + 3] = 255;
  }
  const mk = (d) => { const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
  return { normal: mk(nrm), crack: mk(crack) };
}

/**
 * Ice, without transmission (nested transmission renders flat): a faint tinted body drawn after the glass,
 * plus an additive layer that carries only reflections, the crack glints and the bright bevel edges.
 */
export async function buildIce(THREE) {
  const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');
  const maps = crackMaps(THREE);
  const geo = new RoundedBoxGeometry(0.29, 0.27, 0.28, 3, 0.05);
  const level = { value: 0 };
  const body = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#93a6b3'), roughness: 0.2, metalness: 0, transparent: true, opacity: 0.11, depthWrite: false,
    emissive: new THREE.Color('#10161b'), emissiveMap: maps.crack, envMapIntensity: 0.6,
  });
  body.onBeforeCompile = (sh) => {
    sh.uniforms.uLevel = level;
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying float vWy;\nvoid main() {')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWy = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uLevel; varying float vWy;\nvoid main() {')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float under = smoothstep(uLevel + 0.01, uLevel - 0.01, vWy);
        // under the surface the ice is lit from inside by the whisky
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.42, 0.15), under * 0.75);
        totalEmissiveRadiance += vec3(0.55, 0.28, 0.08) * under * 0.35;
        diffuseColor.a = mix(diffuseColor.a, 0.42, under);`);
  };
  body.customProgramCacheKey = () => 'hd-ice-body';
  const shine = new THREE.MeshPhysicalMaterial({
    color: 0x000000, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02,
    normalMap: maps.normal, normalScale: new THREE.Vector2(0.6, 0.6), envMapIntensity: 0.95,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, emissiveMap: maps.crack, emissive: new THREE.Color('#3a464f'),
  });
  shine.onBeforeCompile = (sh) => {
    sh.uniforms.uLevel = level;
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying float vWy;\nvoid main() {')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWy = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uLevel; varying float vWy;\nvoid main() {')
      .replace('#include <opaque_fragment>', `float underS = smoothstep(uLevel + 0.01, uLevel - 0.01, vWy);
      outgoingLight *= mix(vec3(1.0), vec3(0.85, 0.5, 0.22) * 0.55, underS);
      #include <opaque_fragment>`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float face = abs(dot(normal, normalize(vViewPosition)));
      totalEmissiveRadiance *= 0.6;
      totalEmissiveRadiance += vec3(0.36, 0.42, 0.46) * pow(1.0 - face, 3.5);`);
  };
  shine.customProgramCacheKey = () => 'hd-ice-shine';
  const cubes = [];
  const rest = [ // resting in the empty glass: two on the floor, one leaning across them
    { p: [-0.13, 0.335, 0.05], r: [0.08, 0.5, 0.04] },
    { p: [0.15, 0.335, -0.07], r: [-0.05, -0.35, 0.06] },
    { p: [0.02, 0.58, 0.04], r: [0.55, 0.9, 0.35] },
  ];
  rest.forEach((c, i) => {
    const g = new THREE.Group();
    const a = new THREE.Mesh(geo, body); a.renderOrder = 4;
    const b = new THREE.Mesh(geo, shine); b.renderOrder = 5;
    g.add(a, b);
    g.userData = { ...c, i };
    cubes.push(g);
  });
  return {
    cubes, level,
    dispose() { geo.dispose(); body.dispose(); shine.dispose(); maps.normal.dispose(); maps.crack.dispose(); },
  };
}

// ---------------------------------------------------------------- the stream
const streamVert = /* glsl */ `
attribute float aAcross; attribute float aS; attribute float aW;
varying float vAcross; varying float vS; varying float vW;
void main() { vAcross = aAcross; vS = aS; vW = aW; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const streamFrag = /* glsl */ `
uniform float uTime; uniform float uBreak; uniform float uAlpha;
varying float vAcross; varying float vS; varying float vW;
float h1(float n) { return fract(sin(n) * 43758.5453); }
float n1(float x) { float i = floor(x); float f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
void main() {
  float a = vAcross; // -1..1 across the ribbon
  float body = sqrt(max(0.0, 1.0 - a * a)); // a cylinder's cross-section
  // flowing streaks along the stream (they travel down with the liquid)
  float flow = n1(vS * 38.0 - uTime * 16.0 + a * 3.0) * 0.55 + n1(vS * 91.0 - uTime * 31.0 - a * 5.0) * 0.45;
  vec3 deep = vec3(0.42, 0.16, 0.03);
  vec3 mid = vec3(0.95, 0.52, 0.17);
  vec3 col = mix(deep, mid, body * (0.65 + 0.35 * flow));
  // two highlights: the moon on the near side and a soft core
  col += vec3(1.0, 0.92, 0.78) * smoothstep(0.22, 0.0, abs(a - 0.38)) * (0.55 + 0.45 * flow);
  col += vec3(1.0, 0.7, 0.35) * smoothstep(0.5, 0.0, abs(a + 0.1)) * 0.18;
  float edge = smoothstep(1.0, 0.72, abs(a));
  // near the surface the stream breaks into beads
  float beads = smoothstep(0.35, 0.65, n1(vS * 70.0 - uTime * 24.0));
  float br = smoothstep(uBreak - 0.18, uBreak, vS);
  float alpha = edge * mix(1.0, beads, br) * uAlpha * vW;
  gl_FragColor = vec4(col * alpha, alpha);
}`;

export function buildStream(THREE, segs = 64) {
  const n = (segs + 1) * 2;
  const pos = new Float32Array(n * 3);
  const across = new Float32Array(n), sAttr = new Float32Array(n), wAttr = new Float32Array(n);
  for (let i = 0; i <= segs; i++) { across[i * 2] = -1; across[i * 2 + 1] = 1; }
  const idx = [];
  for (let i = 0; i < segs; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aAcross', new THREE.BufferAttribute(across, 1));
  geo.setAttribute('aS', new THREE.BufferAttribute(sAttr, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aW', new THREE.BufferAttribute(wAttr, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setIndex(idx);
  const u = { uTime: { value: 0 }, uBreak: { value: 1 }, uAlpha: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    vertexShader: streamVert, fragmentShader: streamFrag, uniforms: u, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return {
    mesh, uniforms: u, segs,
    /** path(s) -> [x, y, z] for s in 0..1 along the full arc; width(s) in world units; s0..s1 the visible span */
    update(path, width, s0, s1, camDir) {
      const P = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const s = s0 + ((s1 - s0) * i) / segs;
        const a = path(s), b = path(Math.min(1.6, s + 0.01));
        P.set(a[0], a[1], a[2]);
        T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
        N.crossVectors(T, camDir).normalize();
        // round off both ends like a falling bead
        const endT = Math.min(1, (i / segs) / 0.06, (1 - i / segs) / 0.04);
        const w = width(s) * Math.sqrt(Math.max(0.05, endT));
        pos.set([P.x - N.x * w, P.y - N.y * w, P.z - N.z * w], i * 6);
        pos.set([P.x + N.x * w, P.y + N.y * w, P.z + N.z * w], i * 6 + 3);
        sAttr[i * 2] = sAttr[i * 2 + 1] = s;
        wAttr[i * 2] = wAttr[i * 2 + 1] = 1;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aS.needsUpdate = true;
      geo.attributes.aW.needsUpdate = true;
      geo.computeBoundingSphere();
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

// ---------------------------------------------------------------- droplets (splash and the breaking stream)
const dropVert = /* glsl */ `
attribute float aSize; attribute float aA;
varying float vA;
uniform float uScale;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uScale / -mv.z;
  vA = aA;
}`;
const dropFrag = /* glsl */ `
varying float vA;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r = length(q);
  if (r > 1.0) discard;
  float body = smoothstep(1.0, 0.7, r);
  vec3 col = mix(vec3(0.55, 0.24, 0.05), vec3(1.0, 0.68, 0.3), smoothstep(1.0, 0.0, r));
  col += vec3(1.0, 0.95, 0.85) * smoothstep(0.35, 0.0, length(q - vec2(-0.3, -0.35)));
  float a = body * vA;
  gl_FragColor = vec4(col * a, a);
}`;

export function buildDroplets(THREE, count = 48) {
  const pos = new Float32Array(count * 3), size = new Float32Array(count), alpha = new Float32Array(count);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aA', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  const u = { uScale: { value: 400 } };
  const mat = new THREE.ShaderMaterial({
    vertexShader: dropVert, fragmentShader: dropFrag, uniforms: u, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 7;
  const seeds = Array.from({ length: count }, (_, i) => { const r = rng(101 + i * 7); return [r(), r(), r(), r(), r()]; });
  return {
    points, uniforms: u, count, pos, size, alpha, seeds,
    commit() { geo.attributes.position.needsUpdate = true; geo.attributes.aSize.needsUpdate = true; geo.attributes.aA.needsUpdate = true; },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

// ---------------------------------------------------------------- floor light and the clink glint
export function buildFloor(THREE) {
  const shadowTex = radialTexture(THREE, [[0, 'rgba(0,0,0,.85)'], [0.4, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']]);
  const poolTex = radialTexture(THREE, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,.55)'], [0.6, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]);
  const plane = new THREE.PlaneGeometry(1, 1);
  plane.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false }));
  shadow.scale.set(1.9, 1, 1.25);
  shadow.position.y = 0.001;
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, color: new THREE.Color(AMBER), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 });
  const pool = new THREE.Mesh(plane, poolMat);
  pool.scale.set(1.5, 1, 1.1);
  pool.position.set(-0.32, 0.002, 0.55);
  // the clink: a star glint on the rim (additive sprite)
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,250,240,1)'); grad.addColorStop(0.12, 'rgba(255,236,200,.6)'); grad.addColorStop(1, 'rgba(255,220,170,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'lighter';
  for (const [w, h] of [[128, 3], [3, 128]]) { const lg = g.createLinearGradient(64 - w / 2, 64 - h / 2, 64 + w / 2, 64 + h / 2); lg.addColorStop(0, 'rgba(255,240,210,0)'); lg.addColorStop(0.5, 'rgba(255,245,230,.9)'); lg.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = lg; g.fillRect(64 - w / 2, 64 - h / 2, w, h); }
  const glintTex = new THREE.CanvasTexture(c);
  glintTex.colorSpace = THREE.SRGBColorSpace;
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false, opacity: 0 }));
  glint.scale.set(0.34, 0.34, 1);
  glint.renderOrder = 9;
  return {
    shadow, pool, poolMat, glint,
    dispose() { plane.dispose(); shadowTex.dispose(); poolTex.dispose(); glintTex.dispose(); shadow.material.dispose(); poolMat.dispose(); glint.material.dispose(); },
  };
}

export { condensationMaps };
