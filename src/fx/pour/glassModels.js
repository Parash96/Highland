// The pour's 3D pieces (v2): a heavy crystal rocks glass, CLEAR vodka, the ice, the stream, the splash and the
// floor light. The bottle is the real photo (DOM, src/hero), so there is no 3D bottle here. Cold light: the
// spirit is lit from behind (a cool backlight through it), the glass is frosted and the ice is clear.
// Units: the glass is 0.95 tall and stands on y = 0 at the origin.
import { createGlass } from '../../three/materials/glass.js';
import { condensationMaps, radialTexture, rng } from '../../three/materials/maps.js';

export const COLD = '#cfe3f2'; // the backlight through the vodka

/** Clear vodka seen through crystal: almost no colour of its own, dark in the middle, bright cold edges where the
 *  backlight refracts through the curved wall. Opaque on purpose (the transmission pass only sees opaque objects). */
function createVodka(THREE) {
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#05080b'), roughness: 0.12, metalness: 0, envMapIntensity: 0.4,
    transparent: true, opacity: 0.16, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const glow = { value: new THREE.Color(COLD).multiplyScalar(0.3) };
  const core = { value: new THREE.Color('#0c1218').multiplyScalar(0.3) };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.hdGlow = glow; sh.uniforms.hdCore = core;
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'uniform vec3 hdGlow; uniform vec3 hdCore;\nvoid main() {')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float hdFace = abs( dot( normal, normalize( vViewPosition ) ) );
        // the backlight: bright where the wall turns away (refraction), a clear dark core
        totalEmissiveRadiance += mix( hdGlow, hdCore, pow( hdFace, 0.45 ) );`);
  };
  mat.customProgramCacheKey = () => 'hd-vodka';
  return mat;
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
  const liquidMat = k(createVodka(THREE));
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
    color: new THREE.Color('#06090c'), roughness: 0.04, metalness: 0, envMapIntensity: 1.4,
    clearcoat: 0.8, clearcoatRoughness: 0.03, emissive: new THREE.Color(COLD).multiplyScalar(0.05),
    transparent: true, opacity: 0.3, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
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
          // the cold backlight through clear vodka: a bright silver line at the meniscus, a soft glint where it lands
          totalEmissiveRadiance *= mix(0.6, 1.4, rr * rr);
          totalEmissiveRadiance += vec3(0.82, 0.9, 1.0) * smoothstep(0.88, 0.995, rr) * 0.5;
          totalEmissiveRadiance += vec3(0.85, 0.92, 1.0) * uStream * 0.5 * exp(-pow(length(vDisc - uHit), 2.0) / 0.01);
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
    color: new THREE.Color('#c4d2dc'), roughness: 0.2, metalness: 0, transparent: true, opacity: 0.24, depthWrite: false,
    emissive: new THREE.Color('#10161b'), emissiveMap: maps.crack, envMapIntensity: 0.6,
  });
  body.onBeforeCompile = (sh) => {
    sh.uniforms.uLevel = level;
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying float vWy;\nvoid main() {')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWy = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uLevel; varying float vWy;\nvoid main() {')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float under = (1.0 - smoothstep(uLevel - 0.01, uLevel + 0.01, vWy));
        // under the surface the ice almost vanishes into the vodka (close refractive index), lit cold from behind
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.74, 0.84), under * 0.6);
        totalEmissiveRadiance += vec3(0.16, 0.22, 0.3) * under * 0.35;
        diffuseColor.a = mix(diffuseColor.a, 0.16, under);`);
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
      .replace('#include <opaque_fragment>', `float underS = (1.0 - smoothstep(uLevel - 0.01, uLevel + 0.01, vWy));
      outgoingLight *= mix(vec3(1.0), vec3(0.8, 0.88, 1.0) * 0.7, underS);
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
  // clear vodka: the stream is seen by what it bends. Bright cold edges (refraction of the backlight), a thin
  // specular line, a nearly transparent core
  float rim = smoothstep(0.55, 0.95, abs(a)) * smoothstep(1.0, 0.9, abs(a));
  vec3 col = vec3(0.78, 0.88, 1.0) * rim * (0.75 + 0.25 * flow);
  col += vec3(1.0, 0.98, 0.95) * smoothstep(0.16, 0.0, abs(a - 0.42)) * (0.6 + 0.4 * flow);
  col += vec3(0.55, 0.68, 0.8) * body * 0.12 * flow;
  float edge = smoothstep(1.0, 0.8, abs(a)) * (0.32 + 0.68 * max(rim, smoothstep(0.2, 0.0, abs(a - 0.42))));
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
  // a clear bead: a bright cold ring and one specular point
  vec3 col = vec3(0.75, 0.86, 1.0) * smoothstep(0.55, 0.95, r) * 0.9;
  col += vec3(1.0) * smoothstep(0.35, 0.0, length(q - vec2(-0.3, -0.35)));
  float a = body * vA * (0.35 + 0.65 * smoothstep(0.5, 0.95, r));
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
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, color: new THREE.Color(COLD), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 });
  const pool = new THREE.Mesh(plane, poolMat);
  pool.scale.set(1.5, 1, 1.1);
  pool.position.set(-0.12, 0.002, 0.42); // the backlight through the glass, thrown forward onto the bar
  // the clink: a star glint on the rim (additive sprite)
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(250,252,255,1)'); grad.addColorStop(0.12, 'rgba(214,232,255,.6)'); grad.addColorStop(1, 'rgba(190,215,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'lighter';
  for (const [w, h] of [[128, 3], [3, 128]]) { const lg = g.createLinearGradient(64 - w / 2, 64 - h / 2, 64 + w / 2, 64 + h / 2); lg.addColorStop(0, 'rgba(220,236,255,0)'); lg.addColorStop(0.5, 'rgba(240,248,255,.9)'); lg.addColorStop(1, 'rgba(220,236,255,0)'); g.fillStyle = lg; g.fillRect(64 - w / 2, 64 - h / 2, w, h); }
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
