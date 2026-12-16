// mistRidge shaders (full tier). Two passes:
//   1. mist pass, rendered into a HALF-resolution target: the density of four mist banks packed
//      into RGBA (R, G, B sit between the ridges; A is the near bank the camera pushes through).
//   2. composite pass, full resolution: night sky, stars, a faint moon, five ridgelines far to
//      near (slate to ink) with the mist banks interleaved, then film grain and a vignette.
// The fbm is baked once into a tileable texture (5 octaves of value noise, see mistRidge.js) and
// looked up twice per bank (one domain warp), so the mist costs 8 texture reads per half-res pixel.
// The ridge profile is analytic and mirrored in JS (fx/mistRidge/ridges.js) so the lite tier matches.

// Ridge layers: depth z, baseline b, amplitude a, frequency f, phase s (screen units at rest, y up,
// screen height = 1). Mist banks: depth z, top height h, softness t, drift speed v, opacity o.
export const LAYERS = [
  { z: 7.0, b: 0.0, a: 0.3, f: 1.9, s: 1.7 },
  { z: 4.6, b: -0.1, a: 0.15, f: 2.9, s: 4.2 },
  { z: 3.2, b: -0.18, a: 0.11, f: 3.6, s: 7.9 },
  { z: 2.25, b: -0.27, a: 0.085, f: 4.4, s: 2.6 },
  { z: 1.55, b: -0.38, a: 0.07, f: 5.2, s: 9.1 },
];
export const BANKS = [
  { z: 5.8, h: 0.0, t: 0.09, v: 0.006, o: 0.55 },
  { z: 3.9, h: -0.09, t: 0.08, v: 0.009, o: 0.6 },
  { z: 2.7, h: -0.17, t: 0.08, v: 0.013, o: 0.62 },
  { z: 1.9, h: -0.04, t: 0.16, v: 0.02, o: 0.4 },
];
export const VP = 0.0; // vanishing point height (screen units from centre)

/** The moon: centre in screen units from the middle (x stretched on tall screens) and radius (screen height = 1).
 *  Upper right, clear of the word at rest and of the word's place above the glass during the pour. */
export function moonAt(aspect) {
  if (aspect >= 1) return { x: Math.min(0.3 * aspect, 0.44), y: 0.27, r: 0.078 };
  return { x: 0.25 * aspect * Math.pow(1 / aspect, 0.6), y: 0.385, r: 0.058 };
}

const vec = (n) => (Number.isInteger(n) ? `${n}.0` : String(n));
const layerConsts = LAYERS.map((l, i) => `const vec4 L${i} = vec4(${vec(l.z)}, ${vec(l.b)}, ${vec(l.a)}, ${vec(l.f)}); const float S${i} = ${vec(l.s)};`).join('\n');
const bankConsts = BANKS.map((m, i) => `const vec4 M${i} = vec4(${vec(m.z)}, ${vec(m.h)}, ${vec(m.t)}, ${vec(m.v)});`).join('\n');

export const mistVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const common = /* glsl */ `
uniform float uTime;
uniform float uCam;      // camera push (world units, 0 at rest)
uniform float uAspect;
uniform vec2 uLook;      // pointer parallax, -1..1
varying vec2 vUv;
${layerConsts}
${bankConsts}
const float VP = ${vec(VP)};

// tall screens see a wider stretch of the range (mirrored in ridges.js)
float portraitX(float aspect) { return pow(max(1.0, 1.0 / aspect), 0.6); }

// screen point -> the layer's rest-frame point for a layer at depth z (pinhole push toward VP)
vec2 project(vec2 p, float z) {
  float k = max(z - uCam, 0.0001) / z;
  vec2 q = (p - vec2(0.0, VP)) * k + vec2(0.0, VP);
  q.x += uLook.x * 0.035 / z;
  q.y += uLook.y * 0.02 / z;
  return q;
}
`;

export const mistFrag = /* glsl */ `
precision highp float;
uniform sampler2D uNoise;
${common}
float fbm(vec2 p) { return texture2D(uNoise, p * 0.125).r; }

float bank(vec2 p, vec4 m, float seed) {
  vec2 q = project(p, m.x);
  float d = m.x - uCam;
  vec2 u = vec2(q.x * 1.3, q.y * 3.4) * (0.55 + m.x * 0.32) + vec2(seed, seed * 1.7);
  u.x -= uTime * m.w * 9.0;
  float w = fbm(u * 0.7 + vec2(uTime * 0.011, -uTime * 0.007));
  float n = fbm(u + vec2(w * 1.6, w * 0.9));
  float profile = smoothstep(m.y + m.z, m.y - m.z * 0.6, q.y);
  float dens = smoothstep(0.32, 0.78, n) * profile;
  // a bank thickens as the camera nears it, then thins out as it passes through
  dens *= smoothstep(0.02, 0.35, d) * mix(1.0, 1.6, smoothstep(1.4, 0.4, d));
  return clamp(dens, 0.0, 1.0);
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect * portraitX(uAspect), 1.0);
  gl_FragColor = vec4(bank(p, M0, 3.1), bank(p, M1, 11.7), bank(p, M2, 23.3), bank(p, M3, 41.9));
}
`;

// Clouds: three banks of fbm cloud drifting across the sky at their own speeds, moonlit on the edges that
// face the moon, passing in front of it. Rendered at half resolution into RGBA (premultiplied colour + cover).
export const CLOUDS = [
  // y: band centre, h: half height, s: scale, v: drift (screen units / s), o: opacity, k: coverage
  { y: 0.37, h: 0.17, s: 1.0, v: 0.011, o: 0.92, k: 0.36 },
  { y: 0.23, h: 0.14, s: 1.45, v: 0.018, o: 0.88, k: 0.35 },
  { y: 0.1, h: 0.11, s: 2.1, v: 0.027, o: 0.8, k: 0.34 },
];
const cloudLayers = CLOUDS.map((c, i) => /* glsl */ `
  {
    vec4 L = vec4(${vec(c.y)}, ${vec(c.h)}, ${vec(c.s)}, ${vec(c.k)});
    vec2 pp = p + vec2(uLook.x * 0.01 * float(${i + 1}), 0.0);
    float d = dens(pp, L, ${vec(c.v)}, ${vec(3.7 + i * 17.3)});
    vec2 toMoon = normalize(uMoon - pp + 1e-4);
    float dm = length(uMoon - pp);
    float seed = ${vec(3.7 + i * 17.3)};
    float dT = dens(pp + toMoon * 0.03, L, ${vec(c.v)}, seed);  // toward the moon
    float dU = dens(pp + vec2(0.0, 0.035), L, ${vec(c.v)}, seed); // above
    float near = exp(-dm * 2.6);
    // moonlit rims: the edges facing the moon, and every upper edge a little (moonlight from above)
    float rimM = clamp((d - dT) * 3.0, 0.0, 1.0);
    float rimU = clamp((d - dU) * 2.2, 0.0, 1.0);
    // depth: thick cores darken, thin veils near the moon glow through
    float core = smoothstep(0.35, 0.95, d);
    float thin = d * (1.0 - d);
    vec3 body = mix(vec3(0.15, 0.165, 0.19), vec3(0.055, 0.062, 0.075), core) * ${vec(1 - i * 0.12)};
    vec3 col = body
      + vec3(0.72, 0.75, 0.8) * rimM * (0.18 + 1.9 * near)
      + vec3(0.42, 0.45, 0.5) * rimU * (0.22 + 0.6 * near)
      + vec3(0.62, 0.64, 0.66) * thin * near * 2.2;
    float a = d * ${vec(c.o)};
    acc = acc * (1.0 - a) + col * a;
    cover = cover * (1.0 - a) + a;
  }`).join('');
export const cloudFrag = /* glsl */ `
precision highp float;
uniform sampler2D uNoise;
uniform vec2 uMoon;
${common}
float fbm(vec2 p) { return texture2D(uNoise, p * 0.125).r; }
float dens(vec2 p, vec4 L, float v, float seed) {
  vec2 q = p * L.z + vec2(seed, seed * 0.37);
  q.x -= uTime * v * L.z;
  float w = fbm(q * 0.55 + vec2(uTime * 0.004, seed));
  float n = fbm(vec2(q.x * 0.8, q.y * 1.6) + vec2(w * 1.4, w * 0.7));
  float band = smoothstep(L.x - L.y, L.x, p.y) * smoothstep(L.x + L.y * 1.6, L.x + L.y * 0.2, p.y);
  return smoothstep(L.w, L.w + 0.3, n * (0.55 + 0.45 * band) + band * 0.12 - 0.06) * band;
}
void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect * portraitX(uAspect), 1.0);
  vec3 acc = vec3(0.0);
  float cover = 0.0;
  ${cloudLayers}
  gl_FragColor = vec4(acc, cover);
}
`;

export const compFrag = /* glsl */ `
precision highp float;
uniform sampler2D uMist;
uniform vec2 uRes;
uniform float uReveal;
uniform float uGrain;
uniform vec2 uMoon;
uniform float uMoonR;
uniform sampler2D uClouds;
uniform sampler2D uNoise;
${common}

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// ridged sine fbm: identical in fx/mistRidge/ridges.js
float ridge(float x, float f, float s) {
  float h = 0.0, a = 0.5, fr = f;
  for (int o = 0; o < 4; o++) {
    float r = 1.0 - abs(sin(x * fr + s * (1.0 + float(o) * 1.618)));
    h += a * r * r;
    fr *= 2.13; a *= 0.47;
  }
  // a slow envelope so the range rises and falls instead of repeating
  float env = 0.5 + 0.5 * sin(x * f * 0.29 + s * 2.3);
  return h * (0.42 + 0.58 * env);
}

vec3 sky(vec2 p) {
  float t = smoothstep(-0.2, 0.5, p.y);
  vec3 c = mix(vec3(0.105, 0.13, 0.155), vec3(0.04, 0.043, 0.05), t);
  // stars: one candidate per cell, twinkling slowly
  vec2 g = p * 150.0;
  vec2 id = floor(g);
  float h = hash(id);
  if (h > 0.9) {
    vec2 o = vec2(hash(id + 7.1), hash(id + 3.3)) * 0.8 + 0.1;
    float r = length(g - id - o);
    float px = 150.0 / uRes.y;
    float size = mix(0.6, 1.5, hash(id + 1.9)) * px;
    float tw = 0.65 + 0.35 * sin(uTime * (0.6 + h * 1.4) + h * 40.0);
    float star = smoothstep(size, 0.0, r) * tw * smoothstep(-0.05, 0.25, p.y);
    c += vec3(0.86, 0.88, 0.95) * star * (h - 0.9) * 9.0;
  }
  // the moon: a large, bright disc with a soft surface, a halo and a wide glow (kept dimmer than the word)
  float dm = length(p - uMoon);
  float MR = uMoonR;
  float out_ = max(dm - MR, 0.0);
  // halo and bloom-like glow from the shader (no post pass), always dimmer than the bone word
  c += vec3(0.62, 0.66, 0.72) * (exp(-dm * 3.0) * 0.12 + exp(-out_ * 9.0) * 0.2 + exp(-out_ * 34.0) * 0.22);
  vec2 mq = (p - uMoon) / MR;
  float surf = texture2D(uNoise, mq * 0.18 + vec2(0.31, 0.77)).r * 0.6 + texture2D(uNoise, mq * 0.5 + vec2(0.1, 0.4)).r * 0.4;
  float limb = sqrt(max(0.0, 1.0 - dot(mq, mq)));
  vec3 disc = vec3(0.97, 0.96, 0.92) * (0.84 + 0.16 * limb) * (1.0 - smoothstep(0.42, 0.68, surf) * 0.22);
  c = mix(c, disc, smoothstep(MR, MR * 0.965, dm));
  return c;
}

vec3 layerColor(int i, vec2 q, float r, float b, float a, float f, float s, float edge) {
  vec3 cols[5];
  cols[0] = vec3(0.235, 0.275, 0.315);
  cols[1] = vec3(0.16, 0.19, 0.22);
  cols[2] = vec3(0.115, 0.135, 0.155);
  cols[3] = vec3(0.08, 0.09, 0.103);
  cols[4] = vec3(0.05, 0.053, 0.06);
  vec3 c = cols[0];
  for (int k = 0; k < 5; k++) if (k == i) c = cols[k];
  if (i < 2) {
    // moonlit faces and snow on the far peaks
    float e = 0.004;
    float slope = (ridge(q.x + e, f, s) - ridge(q.x - e, f, s)) * a / (2.0 * e);
    float lit = smoothstep(0.1, -0.5, slope * sign(uMoon.x - q.x + 0.0001));
    float high = smoothstep(b + a * 0.42, b + a * 0.78, q.y);
    vec3 snow = i == 0 ? vec3(0.62, 0.66, 0.7) : vec3(0.36, 0.4, 0.44);
    c = mix(c, snow, high * mix(0.25, 0.85, lit) * smoothstep(0.0, 0.05, r - q.y + 0.01));
    // a thin silver rim along the crest
    c += vec3(0.3, 0.33, 0.36) * exp(-max(r - q.y, 0.0) * edge) * (i == 0 ? 0.55 : 0.3);
  }
  return c;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect * portraitX(uAspect), 1.0);
  vec3 col = sky(p);
  vec4 cl = texture2D(uClouds, vUv);
  col = col * (1.0 - cl.a) + cl.rgb;
  vec4 mist = texture2D(uMist, vUv);
  float px = 1.0 / uRes.y;
  vec3 mistTint = vec3(0.47, 0.52, 0.57);

  ${LAYERS.map((_, i) => /* glsl */ `
  {
    vec4 L = L${i};
    vec2 q = project(p, L.x);
    float k = max(L.x - uCam, 0.0001) / L.x;
    float r = L.y + L.z * ridge(q.x, L.w, S${i});
    float w = px * k * 1.2;
    float inside = smoothstep(-w, w, r - q.y);
    col = mix(col, layerColor(${i}, q, r, L.y, L.z, L.w, S${i}, 1.0 / (w * 3.0)), inside);
  }
  ${i < 3 ? `col = mix(col, mistTint * ${(0.95 - i * 0.12).toFixed(2)} + col * 0.25, mist[${i}] * ${BANKS[i].o});` : ''}
  ${i === 3 ? `col = mix(col, mistTint * 0.72 + col * 0.2, mist.a * ${BANKS[3].o});` : ''}`).join('')}

  // mist glows a touch toward the moon
  col += vec3(0.05, 0.055, 0.06) * (mist.r + mist.g) * exp(-length(p - uMoon) * 2.5);
  // grade: fade to ink at the bottom so the hero melts into the page
  col = mix(col, vec3(0.059, 0.059, 0.063), smoothstep(-0.3, -0.5, p.y));
  float v = length((vUv - 0.5) * vec2(1.0, 0.8));
  col *= 1.0 - smoothstep(0.35, 0.95, v) * 0.55;
  col = mix(vec3(0.059, 0.059, 0.063), col, uReveal);
  col += (hash(gl_FragCoord.xy + fract(uTime * 7.31) * 97.0) - 0.5) * uGrain;
  gl_FragColor = vec4(col, 1.0);
}
`;
