// The hero stage: black, one warm spotlight on the word, slow smoke that only shows where the light falls, two
// faint light cones drifting at the edges, dust in the beams, fine grain (CSS), and, behind it all, the oak bar
// footage the pour crossfades to. Ported from GnR (three/stage.js cones, fx/smoke.js and the fbm smoke shader,
// three/post.js bloom), restyled: slow, warm, restrained.
//
// Desktop (full tier): ONE WebGL renderer draws the haze + cones + dust, then (clearDepth) the pour glass
// (fx/pour/glassScene.js), then a bloom pass over both. Phones and the no-WebGL path: the same light in CSS
// (conic cones, a radial spot, drifting noise), no canvas at all. Reduced motion: the CSS light, still.
import { acquireRenderer, canUseWebGL } from '../three/renderer.js';
import { tierReady } from '../lib/env.js';
import { stageAt, lerp } from './timeline.js';
import { glassRect } from './layout.js';

const BASE = import.meta.env.BASE_URL;
const saveData = typeof navigator !== 'undefined' && navigator.connection?.saveData;

// tileable fbm baked into a texture once (GnR three/stage.js), looked up twice per pixel
const FBM_PERIOD = 8;
function fbmTexture(THREE, size = 256) {
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      let v = 0, a = 0.5;
      for (let o = 0; o < 5; o++) {
        const per = FBM_PERIOD << o;
        const x = (i / size) * per, y = (j / size) * per;
        const xi = Math.floor(x), yi = Math.floor(y);
        let fx = x - xi, fy = y - yi;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        const h = (dx, dy) => hash((xi + dx) % per + o * 57, (yi + dy) % per + o * 113);
        v += a * ((h(0, 0) * (1 - fx) + h(1, 0) * fx) * (1 - fy) + (h(0, 1) * (1 - fx) + h(1, 1) * fx) * fy);
        a *= 0.5;
      }
      const k = (j * size + i) * 4;
      data[k] = data[k + 1] = data[k + 2] = Math.round(v * 255); data[k + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// light in screen space (px, y down): three cones, each { apex, dir, half angle, colour * intensity, length }
const CONE_GLSL = /* glsl */`
uniform vec2 uApex[3]; uniform vec2 uDir[3]; uniform float uHalf[3]; uniform vec3 uCol[3]; uniform float uLen[3];
vec3 coneLight(vec2 p) {
  vec3 l = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    vec2 v = p - uApex[i];
    float d = length(v);
    float along = dot(v, uDir[i]);
    if (along <= 0.0) continue;
    float c = along / max(d, 1e-3);
    float ang = acos(clamp(c, -1.0, 1.0));
    float edge = smoothstep(uHalf[i], uHalf[i] * 0.25, ang);
    float fall = exp(-along / uLen[i]) * smoothstep(0.0, 60.0, along);
    l += uCol[i] * edge * fall;
  }
  return l;
}`;

const hazeFrag = /* glsl */`
uniform sampler2D uNoise; uniform vec2 uRes; uniform float uTime; uniform float uHaze; uniform vec2 uSpot; uniform float uSpotR; uniform vec3 uSpotCol;
varying vec2 vUv;
${CONE_GLSL}
float fbm(vec2 p) { return texture2D(uNoise, p * ${(1 / FBM_PERIOD).toFixed(4)}).r; }
void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec2 q = p / 260.0;
  float n = fbm(q + vec2(uTime * 0.018, -uTime * 0.011) + fbm(q * 0.7 + uTime * 0.025));
  float smoke = smoothstep(0.38, 0.95, n);
  vec3 light = coneLight(p);
  // the warm spot on the word: a soft pool, the smoke lit inside it
  float sd = length((p - uSpot) / vec2(uSpotR * 1.6, uSpotR));
  vec3 spot = uSpotCol * exp(-sd * sd * 1.6);
  vec3 col = light * (0.18 + 0.9 * smoke) + spot * (0.5 + 0.7 * smoke) + vec3(0.035, 0.03, 0.025) * smoke * uHaze;
  // the values above are authored as display (sRGB-like) light; the composer works in linear, so decode them
  gl_FragColor = vec4(pow(col, vec3(2.2)), 0.0); // pure light: added over the page behind (premultiplied, alpha 0)
}`;

const dustVert = /* glsl */`
attribute float aSeed; uniform float uTime; uniform vec2 uRes; uniform float uPR; varying float vA;
${CONE_GLSL}
void main() {
  vec2 p = position.xy * uRes;
  p.y = mod(p.y - uTime * (4.0 + aSeed * 9.0), uRes.y);
  p.x += sin(uTime * (0.15 + aSeed * 0.3) + aSeed * 40.0) * 26.0;
  vec3 l = coneLight(p);
  vA = clamp((l.r + l.g + l.b) * 2.6, 0.0, 1.0) * (0.35 + 0.65 * aSeed);
  gl_PointSize = (1.2 + aSeed * 2.2) * uPR;
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}`;
const dustFrag = /* glsl */`
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = (1.0 - smoothstep(0.1, 0.5, d)) * vA;
  gl_FragColor = vec4(pow(vec3(1.0, 0.86, 0.66) * a, vec3(2.2)), 0.0);
}`;

/**
 * @param {HTMLElement} host the hero's [data-hero-stage]
 * @param {{ still?: boolean, noGL?: boolean }} opts
 */
export function mountStage(host, opts = {}) {
  const still = !!opts.still;
  const root = document.createElement('div');
  root.className = 'hs' + (still ? ' is-still' : '');
  root.innerHTML = '<div class="hs__bar"><div class="hs__plate"><img class="hs__poster" alt="" decoding="async"></div><i class="hs__seam"></i></div>'
    + '<div class="hs__light"><i class="hs__spot"></i><i class="hs__cone hs__cone--a"></i><i class="hs__cone hs__cone--b"></i><i class="hs__smoke"></i></div>'
    + '<div class="hs__gl"></div><div class="hs__grain"></div>';
  host.appendChild(root);
  const bar = root.querySelector('.hs__bar');
  const poster = root.querySelector('.hs__poster');
  const plate = root.querySelector('.hs__plate');
  const glHost = root.querySelector('.hs__gl');

  let gl = null;
  let glLive = false; // the context exists AND has finished warming: only then does the DOM glass step aside
  let disposed = false;
  let running = false;
  let visible = true;
  let raf = 0;
  let video = null;
  let view = { w: innerWidth, h: innerHeight };
  let seq = { t: 0, bottle: null };
  let marks = { word: [innerWidth / 2, innerHeight * 0.34], wordW: innerWidth * 0.6, glass: [innerWidth / 2, innerHeight * 0.8] };
  const t0 = performance.now();

  // ---------------------------------------------------------------- the oak bar (the pour's backdrop)
  // preloading keeps everything out of the page (an invisible plate in the DOM would still be taken as the LCP);
  // the plate is attached only once the crossfade starts, which is after the visitor's scroll
  let warm = null;
  function warmBar() {
    if (warm) return;
    warm = new Image(); warm.decoding = 'async'; warm.src = `${BASE}media/posters/oakbar.webp`;
    if (!still && !saveData) makeVideo();
  }
  function loadBar() {
    if (bar.dataset.loaded) return;
    bar.dataset.loaded = '1';
    poster.src = `${BASE}media/posters/oakbar.webp`;
    if (still || saveData) return;
    if (!video) makeVideo();
    if (video) plate.appendChild(video);
  }
  function makeVideo() {
    video = document.createElement('video');
    video.className = 'hs__video';
    Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto', disablePictureInPicture: true });
    video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.setAttribute('aria-hidden', 'true');
    video.src = `${BASE}media/loops/oakbar.mp4`;
    video.addEventListener('playing', () => bar.classList.add('is-playing'), { once: true });
    video.addEventListener('error', () => { video?.remove(); video = null; });
  }
  // the plate is placed so the glass stands on the counter: the counter's surface (COUNTER of the frame's
  // height) meets the glass base, and the frame always reaches the bottom of the screen
  const COUNTER = 0.7, SEAM = 0.543; // the dark band between the orbs and the wood, softened in CSS
  function layoutBar() {
    const { w, h } = view;
    const g = glassRect(w, h);
    const ph = Math.max(w * 9 / 16, (h - g.base) / (1 - COUNTER), h * 0.6);
    const pw = ph * 16 / 9;
    const top = g.base - COUNTER * ph;
    root.style.setProperty('--plate-w', `${pw.toFixed(1)}px`);
    root.style.setProperty('--plate-h', `${ph.toFixed(1)}px`);
    root.style.setProperty('--plate-x', `${((w - pw) / 2).toFixed(1)}px`);
    root.style.setProperty('--plate-y', `${top.toFixed(1)}px`);
    root.style.setProperty('--seam-y', `${(top + SEAM * ph).toFixed(1)}px`);
  }
  layoutBar();
  let barOn = 0;
  function setBar(k) {
    if (k === barOn) return;
    barOn = k;
    bar.style.opacity = k.toFixed(3);
    if (k > 0) { loadBar(); if (video && video.paused && running) video.play().catch(() => {}); }
    else video?.pause();
  }

  // ---------------------------------------------------------------- WebGL
  async function createGL() {
    const h = await acquireRenderer('hero', glHost, { alpha: true, antialias: false });
    if (!h) return null;
    const { THREE, renderer, canvas } = h;
    const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }, { createGlassScene }] = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'), import('three/addons/postprocessing/OutputPass.js'),
      import('../fx/pour/glassScene.js'),
    ]);
    if (disposed) { h.release(); return null; }
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.localClippingEnabled = true;
    renderer.transmissionResolutionScale = 0.5;

    // haze + cones (one full-screen pass) and dust, in a screen-space scene
    const noise = fbmTexture(THREE);
    const cone = {
      uApex: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] },
      uDir: { value: [new THREE.Vector2(0, 1), new THREE.Vector2(0, 1), new THREE.Vector2(0, 1)] },
      uHalf: { value: [0.2, 0.12, 0.12] },
      uCol: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
      uLen: { value: [900, 900, 900] },
    };
    const res = { value: new THREE.Vector2(1, 1) };
    const time = { value: 0 };
    const hazeMat = new THREE.ShaderMaterial({
      uniforms: { ...cone, uNoise: { value: noise }, uRes: res, uTime: time, uHaze: { value: 1 }, uSpot: { value: new THREE.Vector2() }, uSpotR: { value: 300 }, uSpotCol: { value: new THREE.Vector3(0.2, 0.15, 0.1) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: hazeFrag, transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    });
    const haze = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), hazeMat);
    haze.frustumCulled = false;
    const N = 260;
    const dg = new THREE.BufferGeometry();
    const dp = new Float32Array(N * 3), ds = new Float32Array(N);
    for (let i = 0; i < N; i++) { dp[i * 3] = Math.random(); dp[i * 3 + 1] = Math.random(); ds[i] = Math.random(); }
    dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    dg.setAttribute('aSeed', new THREE.BufferAttribute(ds, 1));
    const dustMat = new THREE.ShaderMaterial({
      uniforms: { ...cone, uRes: res, uTime: time, uPR: { value: renderer.getPixelRatio() } },
      vertexShader: dustVert, fragmentShader: dustFrag, transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    });
    const dust = new THREE.Points(dg, dustMat);
    dust.frustumCulled = false;
    const light = new THREE.Scene();
    light.add(haze, dust);
    const flat = new THREE.Camera();

    const glass = await createGlassScene(THREE, renderer);
    if (import.meta.env.DEV) window.__glass = glass;
    if (disposed) { glass.dispose(); h.release(); return null; }

    const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
    const lightPass = new RenderPass(light, flat);
    lightPass.clearColor = new THREE.Color(0, 0, 0); lightPass.clearAlpha = 0;
    const glassPass = new RenderPass(glass.scene, glass.camera);
    glassPass.clear = false;
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.5, 0.86);
    composer.addPass(lightPass);
    composer.addPass(glassPass);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    function resize() {
      const w = Math.max(1, glHost.clientWidth), hh = Math.max(1, glHost.clientHeight);
      h.setSize(w, hh);
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, hh);
      res.value.set(w, hh);
      dustMat.uniforms.uPR.value = renderer.getPixelRatio();
      glass.resize(w, hh);
    }
    let pr = renderer.getPixelRatio();
    function render(clock) {
      h.frame();
      if (renderer.getPixelRatio() !== pr) { pr = renderer.getPixelRatio(); resize(); }
      time.value = clock;
      aimCones(cone, clock);
      const st = stageAt(seq.t);
      hazeMat.uniforms.uHaze.value = 1 - st.backdrop * 0.6;
      const spot = hazeMat.uniforms.uSpot.value;
      // the warm pool follows the word up as it docks, and lets the glass take the light
      spot.set(marks.word[0], marks.word[1]);
      hazeMat.uniforms.uSpotR.value = marks.wordW * lerp(0.42, 0.3, st.word);
      const k = lerp(0.2, 0.08, st.word);
      hazeMat.uniforms.uSpotCol.value.set(0.95 * k, 0.72 * k, 0.48 * k);
      const _a = performance.now();
      glass.update(seq.t, clock, seq.bottle);
      glassPass.enabled = glass.visible;
      const _b = performance.now();
      composer.render();
      const _c = performance.now();
      if (import.meta.env.DEV && _c - _a > 25) console.info('hero frame', seq.t.toFixed(2), 'update', (_b - _a).toFixed(0), 'render', (_c - _b).toFixed(0), renderer.info.programs.length);
    }
    resize();
    return {
      canvas, THREE, renderer, resize, render, glass,
      // compile everything now, off the scroll path
      // compile everything now, off the scroll path: every part shown, into the composer's own (linear) target, since
      // the program variant depends on the target; then render one hidden frame so the transmission target exists
      async warm() {
        try {
          glass.update(2.6, 0, null);
          const hidden = [];
          glass.scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
          renderer.setRenderTarget(composer.readBuffer);
          await renderer.compileAsync?.(glass.scene, glass.camera);
          renderer.render(glass.scene, glass.camera);
          renderer.setRenderTarget(null);
          hidden.forEach((o) => { o.visible = false; });
          glass.update(seq.t, 0, seq.bottle);
        } catch { /* compiled on first draw */ }
      },
      dispose() { glass.dispose(); noise.dispose(); hazeMat.dispose(); dustMat.dispose(); dg.dispose(); haze.geometry.dispose(); composer.dispose?.(); h.release(); },
    };
  }

  /** three cones: the warm key onto the word (then onto the glass), two faint ones drifting at the edges */
  function aimCones(cone, clock) {
    const { w, h } = view;
    const st = stageAt(seq.t);
    const target = [lerp(marks.word[0], marks.glass[0], st.word), lerp(marks.word[1], marks.glass[1] - h * 0.08, st.word)];
    const apexes = [[w * 0.5, -h * 0.12], [w * 0.08, -h * 0.08], [w * 0.92, -h * 0.08]];
    const sway = still ? [0, 0] : [Math.sin(clock * 0.11), Math.sin(clock * 0.083 + 2.1)];
    const aims = [target, [w * (0.26 + 0.07 * sway[0]), h], [w * (0.74 + 0.07 * sway[1]), h]];
    const cols = [[0.42, 0.335, 0.24], [0.13, 0.1, 0.07], [0.13, 0.1, 0.07]];
    for (let i = 0; i < 3; i++) {
      cone.uApex.value[i].set(apexes[i][0], apexes[i][1]);
      cone.uDir.value[i].set(aims[i][0] - apexes[i][0], aims[i][1] - apexes[i][1]).normalize();
      const breathe = still ? 1 : 0.94 + 0.06 * Math.sin(clock * 0.4 + i * 2);
      const k = (i === 0 ? lerp(1, 0.55, st.backdrop) : lerp(1, 0.2, st.backdrop)) * breathe;
      cone.uCol.value[i].set(cols[i][0] * k, cols[i][1] * k, cols[i][2] * k);
      cone.uLen.value[i] = h * (i === 0 ? 1.1 : 0.9);
    }
    cone.uHalf.value[0] = Math.atan2(marks.wordW * 0.2, Math.max(200, target[1] - apexes[0][1]));
  }

  // ---------------------------------------------------------------- loop
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { rootMargin: '0px' });
  io.observe(host);
  function loop() {
    raf = 0;
    if (!gl || !running || !visible || disposed) return;
    gl.render((performance.now() - t0) / 1000);
    raf = requestAnimationFrame(loop);
  }
  function sync() {
    const go = gl && running && visible && !disposed;
    if (go && !raf) raf = requestAnimationFrame(loop);
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    root.classList.toggle('is-paused', !(running && visible));
    if (video) { if (running && visible && barOn > 0) video.play().catch(() => {}); else video.pause(); }
  }

  const ready = (async () => {
    if (still || opts.noGL) return;
    await tierReady;
    if (!canUseWebGL() || disposed) return;
    try { gl = await createGL(); } catch (err) { console.warn('hero stage: WebGL unavailable, CSS light:', err); gl = null; }
    if (!gl) return;
    gl.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lose(); });
    await gl.warm();
    if (!gl) return; // lost while warming
    glLive = true;
    root.classList.add('has-gl');
    sync(); // start() may have come first (slow GL init: Safari compiles for seconds): start drawing now
  })();
  function lose() {
    if (!gl) return;
    const g = gl; gl = null; glLive = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    try { g.dispose(); } catch { /* context already gone */ }
    root.classList.remove('has-gl');
    opts.onFallback?.();
  }

  return {
    ready,
    root,
    get hasGL() { return !!gl && glLive; },
    resize() { view = { w: innerWidth, h: innerHeight }; layoutBar(); gl?.resize(); },
    start() { running = true; sync(); },
    stop() { running = false; sync(); },
    /** where the word and the glass sit (px), for the light */
    setMarks(m) { marks = { ...marks, ...m }; },
    /** the pour's sequence time and the photo bottle's lip/tilt (null at rest) */
    setSequence(t, bottle) {
      seq = { t, bottle };
      const st = stageAt(t);
      setBar(st.backdrop);
      root.style.setProperty('--seq-word', st.word.toFixed(4));
    },
    /** idle: preload the oak bar's poster (and video on desktop) so the crossfade never waits */
    preload() { warmBar(); },
    setProgress() {},
    dispose() {
      disposed = true; running = false;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      video?.pause();
      gl?.dispose(); gl = null;
      root.remove();
    },
  };
}
