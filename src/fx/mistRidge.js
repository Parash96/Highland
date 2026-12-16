// mistRidge: the hero scene. Layered night ridgelines (slate to ink), a star field, fbm mist rolling
// between the ridges, a faint moon and film grain. setProgress(0..1) pushes the camera forward
// through the mist (the hero section owns the ScrollTrigger and passes progress in).
//   full     one WebGL canvas through three/renderer.js: a half-res mist pass + a full-res composite
//   lite     layered SVG ridges with CSS-drifting mist strips (fx/mistRidge/lite.js)
//   reduced  the lite layers as one still frame, nothing moves
// The lite layers are always built first: they are the poster under the WebGL canvas, the fallback
// if WebGL is unavailable or its context is lost, and the still frame for reduced motion.
import { perfTier, reducedMotion, quality, tierReady } from '../lib/env.js';
import { bakeFbm } from './mistRidge/noise.js';
import { acquireRenderer, canUseWebGL } from '../three/renderer.js';
import { createLite } from './mistRidge/lite.js';
import { mistVert, mistFrag, compFrag, cloudFrag } from './shaders/mistRidge.glsl.js';

export const PUSH = 1.42;

/** The moon in screen units from the centre (x stretched on tall screens): upper right, clear of the word. */
export function moonAt(aspect) {
  if (aspect >= 1) return [Math.min(0.3 * aspect, 0.42), 0.29];
  return [0.26 * aspect * Math.pow(1 / aspect, 0.6), 0.39];
} // camera travel at progress 1 (world units; the nearest ridge sits at 1.55)

/** The mist's fbm texture (5 octaves, lattice period 8, tileable), baked in slices. */
async function fbmTexture(THREE, size = 256) {
  const v = await bakeFbm(size, size, 8, 8);
  const data = new Uint8Array(size * size * 4);
  for (let k = 0; k < v.length; k++) { const c = Math.round(v[k] * 255); data[k * 4] = data[k * 4 + 1] = data[k * 4 + 2] = c; data[k * 4 + 3] = 255; }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

async function createGL(host, root, overlay) {
  const h = await acquireRenderer('mistRidge', root, { alpha: false, antialias: false });
  if (!h) return null;
  const { THREE, renderer, canvas } = h;
  canvas.classList.add('mr-gl');
  renderer.setClearColor(0x0f0f10, 1);
  const noise = await fbmTexture(THREE);

  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.PlaneGeometry(2, 2);
  const shared = {
    uTime: { value: 0 }, uCam: { value: 0 }, uAspect: { value: 1 }, uLook: { value: new THREE.Vector2() },
  };
  const rt = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false, stencilBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
  const rtC = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false, stencilBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
  const moon = { value: new THREE.Vector2(0.3, 0.3) };
  const cloudMat = new THREE.ShaderMaterial({
    vertexShader: mistVert, fragmentShader: cloudFrag, depthTest: false, depthWrite: false,
    uniforms: { ...shared, uNoise: { value: noise }, uMoon: moon },
  });
  const mistMat = new THREE.ShaderMaterial({
    vertexShader: mistVert, fragmentShader: mistFrag, depthTest: false, depthWrite: false,
    uniforms: { ...shared, uNoise: { value: noise } },
  });
  const compMat = new THREE.ShaderMaterial({
    vertexShader: mistVert, fragmentShader: compFrag, depthTest: false, depthWrite: false,
    uniforms: {
      ...shared, uMist: { value: rt.texture }, uRes: { value: new THREE.Vector2(1, 1) },
      uReveal: { value: 1 }, uGrain: { value: 0.045 }, uMoon: moon, uClouds: { value: rtC.texture }, uNoise: { value: noise },
    },
  });
  const mistScene = new THREE.Scene();
  mistScene.add(new THREE.Mesh(quad, mistMat));
  const cloudScene = new THREE.Scene();
  cloudScene.add(new THREE.Mesh(quad, cloudMat));
  const compScene = new THREE.Scene();
  compScene.add(new THREE.Mesh(quad, compMat));

  const buf = new THREE.Vector2();
  let pr = renderer.getPixelRatio();
  function resize() {
    const w = Math.max(1, root.clientWidth), hh = Math.max(1, root.clientHeight);
    h.setSize(w, hh);
    renderer.getDrawingBufferSize(buf);
    rt.setSize(Math.max(1, Math.round(buf.x / 2)), Math.max(1, Math.round(buf.y / 2)));
    rtC.setSize(Math.max(1, Math.round(buf.x / 2)), Math.max(1, Math.round(buf.y / 2)));
    overlay.layer?.resize(w, hh);
    const aspect = w / hh;
    shared.uAspect.value = aspect;
    compMat.uniforms.uRes.value.copy(buf);
    // the moon sits upper right, pulled inward on tall screens
    compMat.uniforms.uMoon.value.set(...moonAt(aspect));
    pr = renderer.getPixelRatio();
  }
  function render() {
    h.frame(); // adaptive resolution; may change the pixel ratio
    if (renderer.getPixelRatio() !== pr) resize();
    renderer.setRenderTarget(rt);
    renderer.render(mistScene, cam);
    renderer.setRenderTarget(rtC);
    renderer.render(cloudScene, cam);
    renderer.setRenderTarget(null);
    renderer.render(compScene, cam);
    // an overlay scene drawn into this same canvas (the hero's pour): no extra renderer slot
    if (overlay.layer?.active()) {
      const ac = renderer.autoClear;
      const cc = renderer.getClearAlpha();
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.setClearColor(0x000000, 0); // transmission buffers then mark empty space (see materials/glass.js)
      overlay.layer.render(renderer);
      renderer.setClearColor(0x0f0f10, cc);
      renderer.autoClear = ac;
    }
  }
  resize();
  // compile both programs off the main thread where the driver allows it, then draw once
  try { await renderer.compileAsync?.(compScene, cam); await renderer.compileAsync?.(mistScene, cam); await renderer.compileAsync?.(cloudScene, cam); } catch { /* compiled on first draw */ }
  render();
  return {
    canvas, shared, compMat, resize, render, THREE, renderer,
    dispose() {
      rt.dispose(); rtC.dispose(); cloudMat.dispose(); mistMat.dispose(); compMat.dispose(); quad.dispose(); noise.dispose();
      h.release();
    },
  };
}

/**
 * @param {HTMLElement} el container (the hero's [data-hero-scene])
 * @param {{ onFallback?: () => void }} [opts]
 * @returns the module contract plus reveal(duration)
 */
export function mountMistRidge(el, opts = {}) {
  const root = document.createElement('div');
  root.className = 'mr';
  root.setAttribute('aria-hidden', 'true');
  el.appendChild(root);

  const still = reducedMotion || perfTier === 'reduced';
  // on the full tier the layered scene is only a poster: its textures wait until it is really needed
const lite = createLite(root, { still, particles: quality.particles || 400, lazy: canUseWebGL() && !still });
  lite.setRunning(false);
  if (still) root.classList.add('is-revealed');

  let gl = null;
  let disposed = false;
  let running = false;
  let visible = true;
  let raf = 0;
  let time = 0;
  let last = 0;
  let camTarget = 0, camNow = 0;
  const overlay = { layer: null, factory: null };
  const look = { x: 0, y: 0, tx: 0, ty: 0 };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    sync();
  }, { rootMargin: '10% 0px' });
  io.observe(el);

  const onPointer = (e) => {
    look.tx = (e.clientX / innerWidth) * 2 - 1;
    look.ty = (e.clientY / innerHeight) * 2 - 1;
  };

  function loop(now) {
    raf = 0;
    if (!gl || !running || !visible || disposed) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    time += dt;
    camNow += (camTarget - camNow) * (1 - Math.exp(-dt * 6));
    look.x += (look.tx - look.x) * (1 - Math.exp(-dt * 2.2));
    look.y += (look.ty - look.y) * (1 - Math.exp(-dt * 2.2));
    gl.shared.uTime.value = time;
    gl.shared.uCam.value = camNow;
    gl.shared.uLook.value.set(look.x, -look.y);
    gl.render();
    raf = requestAnimationFrame(loop);
  }
  function sync() {
    const go = gl && running && visible && !disposed;
    if (go && !raf) { last = 0; raf = requestAnimationFrame(loop); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    lite.setRunning(!gl && running && visible && !still);
  }

  function fallBack() {
    if (!gl) return;
    const g = gl;
    gl = null;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    try { overlay.layer?.dispose?.(); } catch { /* context already gone */ }
    overlay.layer = null;
    try { g.dispose(); } catch { /* context already gone */ }
    root.classList.remove('has-gl');
    lite.bake();
    opts.onFallback?.();
    sync();
    // the GPU usually comes back (tab restore, driver reset): rebuild on a fresh context, a few tries
    restoreTries = 0;
    setTimeout(restore, 1500);
  }

  let restoreTries = 0;
  async function restore() {
    if (disposed || gl || restoreTries++ > 3) return;
    let g = null;
    try { g = await createGL(el, root, overlay); } catch { g = null; }
    if (disposed) { g?.dispose(); return; }
    if (!g) { setTimeout(restore, 3000); return; }
    gl = g;
    wire();
    if (overlay.factory) {
      try { overlay.layer = await overlay.factory(gl.THREE, gl.renderer); gl.resize(); } catch { overlay.layer = null; }
    }
    opts.onRestore?.(!!overlay.layer);
    gl.render();
    sync();
  }
  function wire() {
    gl.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fallBack(); });
    gl.canvas.addEventListener('webglcontextrestored', () => { if (!gl) restore(); });
    gl.shared.uCam.value = camNow;
    root.classList.add('has-gl');
  }

  const ready = (async () => {
    if (still) return;
    await tierReady;
    if (!canUseWebGL() || disposed || opts.noGL) return;
    try {
      gl = await createGL(el, root, overlay);
    } catch (err) {
      console.warn('mistRidge: WebGL path failed, using the layered scene:', err);
      gl = null;
    }
    if (!gl) { lite.bake(); return; }
    if (disposed) { gl.dispose(); gl = null; return; }
    wire();
    gl.render();
    addEventListener('pointermove', onPointer, { passive: true });
    sync();
  })();

  return {
    ready,
    resize() { lite.resize(); gl?.resize(); if (gl && !raf) gl.render(); },
    start() { running = true; sync(); },
    stop() { running = false; sync(); },
    setProgress(p) {
      const c = Math.max(0, Math.min(1, p)) * PUSH;
      camTarget = c;
      if (still) return;
      lite.setCam(c);
      if (gl && !raf) { camNow = c; gl.shared.uCam.value = c; }
    },
    /**
     * Draw another scene into this canvas after the mist. `factory(THREE, renderer)` resolves to
     * { active(), resize(w, h), render(renderer) }. Resolves to the layer, or null without WebGL.
     */
    async attach(factory) {
      await ready;
      if (!gl) return null;
      overlay.factory = factory;
      const layer = await factory(gl.THREE, gl.renderer);
      if (!gl || disposed) { layer?.dispose?.(); return null; }
      overlay.layer = layer;
      gl.resize();
      return layer;
    },
    /** draw a frame now (the overlay changed while the loop is idle) */
    redraw() { if (gl && !raf) gl.render(); },
    get hasGL() { return !!gl; },
    /** fade the scene up from ink (CSS; the hero calls this as the gate ring opens) */
    reveal() { root.classList.add('is-revealed'); },
    dispose() {
      disposed = true;
      running = false;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      overlay.layer?.dispose?.();
      overlay.layer = null;
      removeEventListener('pointermove', onPointer);
      gl?.dispose();
      gl = null;
      lite.dispose();
      root.remove();
    },
  };
}
