// The hero stage: a real night photograph of the peaks under the moon (slow Ken Burns, a touch of parallax),
// real cloud footage drifting over it (screen-blended video), and one transparent WebGL canvas that only
// draws the pour (attach()). Same contract as the mist it replaces, so fx/pour/index.js plugs straight in.
//
// LCP: the wordmark stays the largest contentful paint. The photo is decoded off the main thread and drawn
// into a 2D canvas (canvases are not LCP candidates), then faded in; the clouds video loads only once the
// gate has been passed (start()), without a poster. Until public/media/hero/ lands, a night gradient with a
// moon glow stands in (any missing file simply leaves the gradient).
import { acquireRenderer, canUseWebGL } from '../../three/renderer.js';
import { tierReady } from '../../lib/env.js';

const BASE = `${import.meta.env.BASE_URL}media/hero/`;
const saveData = typeof navigator !== 'undefined' && navigator.connection?.saveData;

async function loadPhoto(canvas) {
  const big = Math.max(screen.width, screen.height) * Math.min(devicePixelRatio || 1, 2) > 1400;
  for (const name of big ? ['peaks-2400.webp', 'peaks-1200.webp'] : ['peaks-1200.webp']) {
    try {
      const res = await fetch(BASE + name);
      if (!res.ok) continue;
      const bmp = await createImageBitmap(await res.blob());
      canvas.width = bmp.width;
      canvas.height = bmp.height;
      canvas.getContext('2d').drawImage(bmp, 0, 0);
      bmp.close?.();
      return true;
    } catch { /* next */ }
  }
  return false;
}

async function createGL(root, overlay) {
  const h = await acquireRenderer('mistRidge', root, { alpha: true, antialias: true });
  if (!h) return null;
  const { THREE, renderer, canvas } = h;
  canvas.classList.add('hs__gl');
  renderer.setClearColor(0x000000, 0);
  let size = [1, 1];
  let pr = renderer.getPixelRatio();
  function resize() {
    size = [Math.max(1, root.clientWidth), Math.max(1, root.clientHeight)];
    h.setSize(size[0], size[1]);
    overlay.layer?.resize(size[0], size[1]);
    pr = renderer.getPixelRatio();
  }
  function render() {
    h.frame();
    if (renderer.getPixelRatio() !== pr) resize();
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    if (overlay.layer?.active()) {
      const ac = renderer.autoClear;
      renderer.autoClear = false;
      overlay.layer.render(renderer);
      renderer.autoClear = ac;
    }
  }
  resize();
  return { canvas, THREE, renderer, resize, render, dispose() { h.release(); } };
}

/**
 * @param {HTMLElement} el the hero's [data-hero-scene]
 * @param {{ still?: boolean, noGL?: boolean, onFallback?: () => void, onRestore?: (ok: boolean) => void }} [opts]
 */
export function mountHeroStage(el, opts = {}) {
  const still = !!opts.still;
  const root = document.createElement('div');
  root.className = 'hs' + (still ? ' is-still' : '');
  root.setAttribute('aria-hidden', 'true');
  // photo (dimmed at the edges by the shade), then the moon above the shade, then the clouds over the moon,
  // then the floor that hands the section to ink, then the pour canvas
  root.innerHTML = '<div class="hs__sky"></div>'
    + '<div class="hs__drift"><canvas class="hs__photo"></canvas></div>'
    + '<div class="hs__shade"></div>'
    + '<div class="hs__sky2"><div class="hs__moon"><i></i></div></div>'
    + '<div class="hs__fog"></div>'
    + '<div class="hs__floor"></div>';
  el.appendChild(root);
  const drift = root.querySelector('.hs__drift');
  const photo = root.querySelector('.hs__photo');
  const fog = root.querySelector('.hs__fog');

  let gl = null;
  let disposed = false;
  let running = false;
  let visible = true;
  let raf = 0;
  let video = null;
  const overlay = { layer: null, factory: null };

  loadPhoto(photo).then((ok) => { if (ok && !disposed) root.classList.add('has-photo'); });

  function loadClouds() {
    if (video || still || saveData || disposed) return;
    video = document.createElement('video');
    video.className = 'hs__clouds';
    Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto', disablePictureInPicture: true });
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    for (const [src, type] of [['clouds.webm', 'video/webm'], ['clouds.mp4', 'video/mp4']]) {
      if (!video.canPlayType(type)) continue;
      const s = document.createElement('source');
      s.src = BASE + src;
      s.type = type;
      video.appendChild(s);
    }
    video.addEventListener('playing', () => root.classList.add('has-clouds'), { once: true });
    video.addEventListener('error', () => { video?.remove(); }, true);
    fog.appendChild(video);
    syncVideo();
  }
  function syncVideo() {
    if (!video) return;
    if (running && visible) video.play().catch(() => {});
    else video.pause();
  }

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { rootMargin: '10% 0px' });
  io.observe(el);

  function loop() {
    raf = 0;
    if (!gl || !running || !visible || disposed) return;
    gl.render();
    if (overlay.layer?.active()) raf = requestAnimationFrame(loop); // idle: nothing in the canvas moves
  }
  function sync() {
    const go = gl && running && visible && !disposed && overlay.layer?.active();
    if (go && !raf) raf = requestAnimationFrame(loop);
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    root.classList.toggle('is-paused', !(running && visible));
    syncVideo();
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
    opts.onFallback?.();
    restoreTries = 0;
    setTimeout(restore, 1500);
  }
  let restoreTries = 0;
  async function restore() {
    if (disposed || gl || restoreTries++ > 3) return;
    let g = null;
    try { g = await createGL(root, overlay); } catch { g = null; }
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
  }

  const ready = (async () => {
    if (still) return;
    await tierReady;
    if (!canUseWebGL() || disposed || opts.noGL) return;
    try { gl = await createGL(root, overlay); } catch (err) { console.warn('hero stage: WebGL unavailable, DOM pour:', err); gl = null; }
    if (gl && disposed) { gl.dispose(); gl = null; }
    if (gl) wire();
  })();

  return {
    ready,
    resize() { gl?.resize(); if (gl && !raf) gl.render(); },
    start() { running = true; loadClouds(); sync(); },
    stop() { running = false; sync(); },
    /** the pour's progress: the photo and the clouds ease back a little (parallax) */
    setProgress(p) {
      if (still) return;
      const q = Math.max(0, Math.min(1, p));
      drift.style.transform = `translate3d(0, ${(-1.6 * q).toFixed(3)}%, 0) scale(${(1 + 0.04 * q).toFixed(4)})`;
      fog.style.transform = `translate3d(0, ${(-3.2 * q).toFixed(3)}%, 0)`;
      sync();
    },
    async attach(factory) {
      await ready;
      if (!gl) return null;
      overlay.factory = factory;
      const layer = await factory(gl.THREE, gl.renderer);
      if (!gl || disposed) { layer?.dispose?.(); return null; }
      overlay.layer = layer;
      gl.resize();
      gl.render();
      sync();
      return layer;
    },
    redraw() { if (gl && !raf) { gl.render(); sync(); } },
    get hasGL() { return !!gl; },
    reveal() { root.classList.add('is-revealed'); },
    dispose() {
      disposed = true;
      running = false;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      overlay.layer?.dispose?.();
      overlay.layer = null;
      video?.pause();
      gl?.dispose();
      gl = null;
      root.remove();
    },
  };
}
