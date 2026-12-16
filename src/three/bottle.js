// mountBottle: the product bottles.
//
// Tiers
//   full     a live Three.js bottle (bottleModel.js) on ONE shared canvas. Only the active mount renders
//            live glass; every other mount shows its pre-rendered sprites. setActive(true) moves the canvas.
//   lite     layered 2.5D: front and 3/4 sprites cross-fade with the turn, a sheen and a glow move in
//            parallax with the tilt. No idle motion (battery), only pointer and progress.
//   reduced  one static front sprite.
// The sprites in public/bottles/ are rendered from these same 3D bottles (scripts/render-sprites.mjs),
// so the swap between live and sprite is close to invisible.
//
// Contract: { ready, resize, start, stop, setProgress, setHover, setActive, dispose }.
// Sections own the ScrollTriggers; setProgress(0..1) drives the turn and the lift.
import { perfTier, reducedMotion } from '../lib/env.js';
import { createStub } from '../lib/contract.js';
import { acquireRenderer, canUseWebGL } from './renderer.js';
import { bottleProfiles } from './bottleProfiles.js';
import { bySlug } from '../data/brands.js';

export const SPRITE = { w: 480, h: 800, yaws: { l: -0.55, front: 0, r: 0.55 } };
// camera frame shared by the live stage and the sprite renderer (so the two line up exactly)
const FRAME = { cy: 1.6, half: 1.8, dist: 11, elev: 0.075 };
const OWNER = 'bottles';

const spriteUrl = (slug, view) => `${import.meta.env.BASE_URL}bottles/${slug}-${view}.webp`;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ------------------------------------------------------------------ shared live stage (one canvas)
let stage = null; // resolved stage
let stagePromise = null;
const mounts = new Set();

async function createStage(container) {
  const handle = await acquireRenderer(OWNER, container, { alpha: true, antialias: true });
  if (!handle) return null;
  const { THREE, renderer } = handle;
  const [{ createStudioEnvironment, createStudioLights }, model, maps] = await Promise.all([
    import('./materials/studio.js'), import('./bottleModel.js'), import('./materials/maps.js'),
  ]);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.transmissionResolutionScale = 0.75;
  const scene = new THREE.Scene();
  scene.environment = createStudioEnvironment(THREE, renderer);
  scene.add(createStudioLights(THREE));
  const camera = new THREE.PerspectiveCamera(18, 1, 0.5, 40);
  camera.position.set(0, FRAME.cy + FRAME.dist * FRAME.elev, FRAME.dist);
  camera.lookAt(0, FRAME.cy, 0);
  const pivot = new THREE.Group(); // turns about the bottle's middle, not its base
  pivot.position.y = 1.5;
  scene.add(pivot);
  const shared = model.createShared(THREE, maps.condensationMaps(THREE));
  const anisotropy = renderer.capabilities.getMaxAnisotropy();

  const s = {
    THREE, handle, renderer, scene, camera, pivot, shared,
    canvas: handle.canvas,
    models: new Map(), // slug -> Promise<model>
    current: null,
    active: null,
    raf: 0,
    last: 0,
    getModel(slug) {
      if (!s.models.has(slug)) s.models.set(slug, model.buildBottle(THREE, slug, shared, { anisotropy }));
      return s.models.get(slug);
    },
    show(m) {
      if (s.current === m) return;
      if (s.current) { pivot.remove(s.current.group); scene.remove(s.current.floor); }
      s.current = m;
      if (m) { m.group.position.y = -1.5; pivot.add(m.group); scene.add(m.floor); }
    },
    size(w, h) {
      handle.setSize(w, h);
      frameCamera(camera, w, h);
    },
    pose(p) {
      pivot.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ');
      pivot.position.y = 1.5 + p.lift;
      if (s.current) {
        const k = 1 - clamp(p.lift * 3, 0, 0.45); // the shadow softens as the bottle rises
        s.current.floor.scale.setScalar(1 + (1 - k) * 0.6);
        s.current.floor.children.forEach((c) => { c.material.opacity = k; });
      }
    },
    render() { renderer.render(scene, camera); },
    kick() { if (!s.raf) s.raf = requestAnimationFrame(loop); },
    dispose() {
      cancelAnimationFrame(s.raf);
      s.models.forEach((p) => p.then((m) => m.dispose()).catch(() => {}));
      scene.environment?.dispose();
      Object.values(shared).forEach((t) => (t?.normalMap ? (t.normalMap.dispose(), t.roughnessMap.dispose()) : t?.dispose?.()));
      handle.release();
    },
  };
  function loop(now) {
    s.raf = 0;
    const m = s.active;
    if (!m || !m.running || !m.visible || !s.current) { s.last = 0; return; }
    const dt = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 60;
    s.last = now;
    s.pose(m.step(dt, now / 1000));
    s.render();
    handle.frame();
    s.raf = requestAnimationFrame(loop);
  }
  handle.canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    console.warn('Bottle stage lost its WebGL context; showing the sprites.');
    const a = s.active;
    const canvas = s.canvas;
    destroyStage();
    a?.goSprite();
    // F14: promote the focused bottle again once the context is back (or after a short wait, in case
    // dispose() already gave the old canvas up for good). At most 2 retries, so a flapping GPU cannot loop.
    if (!a || ++restoreTries > 2) return;
    let done = false;
    const retry = () => {
      if (done) return;
      done = true;
      canvas.removeEventListener('webglcontextrestored', retry);
      if (a.disposed || stage || stagePromise) return;
      a.noLive = false;
      activate(a);
    };
    canvas.addEventListener('webglcontextrestored', retry);
    setTimeout(retry, 3000);
  });
  return s;
}

function frameCamera(camera, w, h) {
  const aspect = w / Math.max(1, h);
  const fa = SPRITE.w / SPRITE.h;
  let tan = FRAME.half / FRAME.dist;
  if (aspect < fa) tan *= fa / aspect; // object-fit: contain, like the sprite <img>
  camera.fov = (2 * Math.atan(tan) * 180) / Math.PI;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}

function ensureStage(container) {
  if (!stagePromise) {
    stagePromise = createStage(container).then((s) => (stage = s)).catch((err) => {
      console.warn('Bottle stage unavailable, using sprites:', err);
      return null;
    });
  }
  return stagePromise;
}

function destroyStage() {
  const s = stage;
  stage = null;
  stagePromise = null;
  if (!s) return;
  s.active = null;
  s.dispose();
}

let activeToken = 0;
let restoreTries = 0;
async function activate(mount) {
  const token = ++activeToken;
  const s = await ensureStage(mount.root);
  if (token !== activeToken || mount.disposed) return;
  if (!s) { mount.noLive = true; return; }
  if (s.active === mount) return;
  const prev = s.active;
  s.active = mount;
  if (prev && prev !== mount) prev.goSprite();
  s.show(null);
  mount.root.appendChild(s.canvas);
  s.canvas.classList.remove('is-on');
  s.size(mount.root.clientWidth || 1, mount.root.clientHeight || 1);
  let m;
  try { m = await s.getModel(mount.slug); } catch (err) { console.warn('Bottle model failed, using sprites:', err); s.active = null; return; }
  if (s.active !== mount || mount.disposed) return;
  setGlassCold(s, m, mount.cold);
  s.show(m);
  s.pose(mount.step(0, performance.now() / 1000));
  s.render();
  requestAnimationFrame(() => {
    if (s.active !== mount) return;
    s.canvas.classList.add('is-on');
    mount.goLive();
    s.kick();
  });
}

function setGlassCold(s, m, cold) {
  import('./materials/glass.js').then(({ setCold }) => setCold(m.glass, cold, s.shared.condensation));
}

function deactivate(mount) {
  if (!stage || stage.active !== mount) return;
  activeToken++;
  stage.active = null;
  stage.show(null);
  stage.canvas.classList.remove('is-on');
  stage.canvas.remove();
  mount.goSprite();
}

// ------------------------------------------------------------------ the mount
/**
 * @param {HTMLElement} el container (a [data-bottle-slot])
 * @param {string} slug brand slug
 * @param {{ interactive?: boolean, quality?: 'full'|'lite'|'reduced', cold?: boolean, active?: boolean, turn?: number }} [opts]
 *   turn: radians of rotation that setProgress(0..1) sweeps, centred on the front (default 1.5; pass
 *   Math.PI * 2 for a full scroll-driven turn: every bottle has a back label). The lite tier shows
 *   at most the 3/4 sprites, so it clamps the visible turn to about +-0.55 rad.
 *   quality defaults to the page tier (lib/env.js). cold (condensation) defaults to on for the vodkas.
 *   active (full tier): whether this mount may take the live canvas on its own; the first full mount
 *   on a page does unless active === false. Sections call setActive(true) on the focused slot.
 */
export function mountBottle(el, slug, opts = {}) {
  const profile = bottleProfiles[slug];
  const brand = bySlug[slug];
  if (!el || !profile || !brand) { console.warn('mountBottle: unknown brand', slug); return createStub({ setHover() {}, setActive() {} }); }

  // prefers-reduced-motion always wins: a still front sprite, whatever quality the caller asked for
  const tier = reducedMotion ? 'reduced' : (opts.quality || perfTier);
  const interactive = !!opts.interactive && tier !== 'reduced';
  const turn = Number(opts.turn) || 1.5;
  const root = document.createElement('div');
  root.className = 'hd-bottle';
  root.dataset.tier = tier;
  root.dataset.view = 'sprite';
  root.style.setProperty('--tint', brand.tint);
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', `${brand.name}, ${brand.category.toLowerCase()} bottle`);
  root.innerHTML = `
    <div class="hd-bottle__glow" aria-hidden="true"></div>
    <div class="hd-bottle__rig" aria-hidden="true">
      <img class="hd-bottle__img hd-bottle__img--front" alt="" draggable="false" decoding="async" src="${spriteUrl(slug, 'front')}">
      ${tier === 'reduced' ? '' : `<img class="hd-bottle__img hd-bottle__img--l" alt="" draggable="false" decoding="async" loading="lazy" src="${spriteUrl(slug, 'l')}">
      <img class="hd-bottle__img hd-bottle__img--r" alt="" draggable="false" decoding="async" loading="lazy" src="${spriteUrl(slug, 'r')}">
      <span class="hd-bottle__sheen"></span>`}
    </div>`;
  el.appendChild(root);
  el.classList.add('has-bottle');
  const rig = root.querySelector('.hd-bottle__rig');
  const imgL = root.querySelector('.hd-bottle__img--l');
  const imgR = root.querySelector('.hd-bottle__img--r');
  const front = root.querySelector('.hd-bottle__img--front');
  const sheen = root.querySelector('.hd-bottle__sheen');
  if (sheen) sheen.style.setProperty('--mask', `url("${spriteUrl(slug, 'front')}")`);

  // pose state: the live stage and the sprite rig read the same numbers
  const target = { yaw: 0, pitch: 0, roll: 0, lift: 0 };
  const pose = { yaw: 0, pitch: 0, roll: 0, lift: 0 };
  const input = { progress: null, hover: false, px: 0, py: 0, drag: 0 };
  let liteRaf = 0;
  let shownView = 'front';
  let lastLite = 0;

  const m = {
    slug, root,
    cold: opts.cold ?? /vodka/i.test(brand.category),
    running: false,
    visible: true,
    disposed: false,
    noLive: false,
    live: false,
    /** advance the pose; returns it */
    step(dt, t) {
      const idle = m.live && input.progress == null ? Math.sin((t * Math.PI * 2) / 16) * 0.42 + Math.sin(t * 0.23) * 0.06 : 0;
      const prog = input.progress == null ? 0 : (input.progress - 0.5) * turn;
      target.yaw = idle + prog + input.px * 0.38 + input.drag;
      target.pitch = input.py * 0.07;
      target.roll = -input.px * 0.035;
      const float = m.live && input.progress == null ? Math.sin(t * 0.9) * 0.012 : 0;
      target.lift = float + (input.progress == null ? 0 : Math.sin(input.progress * Math.PI) * 0.1) + (input.hover ? 0.05 : 0);
      const k = dt ? 1 - Math.exp(-dt * 3.2) : 1; // slow, settled easing (no bounce)
      for (const key in pose) pose[key] += (target[key] - pose[key]) * k;
      applyRig();
      return pose;
    },
    goLive() { m.live = true; root.dataset.view = 'live'; },
    goSprite() {
      // the canvas has already left: show the sprite at once (a fade here would flash an empty slot)
      m.live = false;
      rig.style.transition = 'none';
      root.dataset.view = 'sprite';
      void rig.offsetWidth;
      rig.style.transition = '';
      kickLite();
    },
  };

  function applyRig() {
    if (tier === 'reduced' || !imgL) return;
    // snap to the nearest rendered view (a partial blend of two labels reads as a double image);
    // the CSS opacity transition makes the change a short dissolve, the rig's rotateY carries the turn
    const a = pose.yaw / SPRITE.yaws.r;
    const view = a < -0.5 ? 'l' : a > 0.5 ? 'r' : 'front';
    if (view !== shownView) {
      shownView = view;
      imgL.classList.toggle('is-on', view === 'l');
      imgR.classList.toggle('is-on', view === 'r');
    }
    rig.style.transform = `translate3d(${(pose.yaw * 6).toFixed(2)}px, ${(-pose.lift * 60).toFixed(2)}px, 0) rotateX(${(-pose.pitch).toFixed(4)}rad) rotateY(${((pose.yaw - (shownView === 'l' ? SPRITE.yaws.l : shownView === 'r' ? SPRITE.yaws.r : 0)) * 0.3).toFixed(4)}rad)`;
    root.style.setProperty('--sheen-x', `${(50 + pose.yaw * 70 + input.px * 18).toFixed(1)}%`);
    root.style.setProperty('--glow-x', `${(-pose.yaw * 10).toFixed(1)}px`);
  }

  function liteLoop(now) {
    liteRaf = 0;
    if (m.live || !m.running || !m.visible || tier === 'reduced') { lastLite = 0; return; }
    const dt = lastLite ? Math.min(0.05, (now - lastLite) / 1000) : 1 / 60;
    lastLite = now;
    m.step(dt, now / 1000);
    const settled = Object.keys(pose).every((k) => Math.abs(target[k] - pose[k]) < 0.0005);
    if (!settled) liteRaf = requestAnimationFrame(liteLoop);
    else lastLite = 0;
  }
  function kickLite() { if (!liteRaf && !m.live) liteRaf = requestAnimationFrame(liteLoop); }
  const kick = () => (m.live ? stage?.kick() : kickLite());

  // pointer: hover tilt with a mouse; a horizontal drag turns the bottle on touch
  let dragX = null;
  const onMove = (e) => {
    const r = root.getBoundingClientRect();
    if (e.pointerType === 'touch') {
      if (dragX != null) { input.drag = clamp(input.drag + ((e.clientX - dragX) / r.width) * 2.4, -1.1, 1.1); dragX = e.clientX; }
    } else {
      input.px = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      input.py = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    }
    kick();
  };
  const onDown = (e) => { if (e.pointerType === 'touch') dragX = e.clientX; };
  const onUp = () => { dragX = null; input.drag *= 0.4; kick(); };
  const onLeave = () => { input.px = 0; input.py = 0; dragX = null; kick(); };
  if (interactive) {
    root.classList.add('is-interactive');
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);
    root.addEventListener('pointerleave', onLeave);
  }

  const io = new IntersectionObserver(([entry]) => { m.visible = entry.isIntersecting; if (m.visible) kick(); }, { rootMargin: '120px' });
  io.observe(root);
  const ro = new ResizeObserver(() => resize());
  ro.observe(root);

  function resize() {
    if (m.disposed) return;
    if (stage?.active === m) { stage.size(root.clientWidth || 1, root.clientHeight || 1); if (!m.running) stage.render(); }
  }

  const ready = (front.decode ? front.decode() : Promise.resolve()).catch(() => {}).then(() => { root.classList.add('is-ready'); });

  mounts.add(m);
  const canLive = tier === 'full' && canUseWebGL();
  const wantLive = (on) => {
    if (!canLive || m.noLive) return;
    if (on) activate(m); else deactivate(m);
  };
  if (canLive && opts.active !== false && !stagePromise) wantLive(true);

  const handle = {
    ready,
    resize,
    start() { m.running = true; kick(); },
    stop() { m.running = false; },
    setProgress(p) {
      if (tier === 'reduced') return;
      input.progress = clamp(Number(p) || 0, 0, 1);
      kick();
    },
    setHover(on) { input.hover = !!on && tier !== 'reduced'; root.classList.toggle('is-hover', input.hover); kick(); },
    /** Full tier: take (true) or hand back (false) the one live canvas. Other tiers: no-op. */
    setActive(on) { wantLive(!!on); },
    /** Condensation on/off (full tier, live glass). */
    setCold(on) {
      m.cold = !!on;
      if (stage?.active === m && stage.current) setGlassCold(stage, stage.current, m.cold);
    },
    dispose() {
      if (m.disposed) return;
      m.disposed = true;
      cancelAnimationFrame(liteRaf);
      deactivate(m);
      io.disconnect(); ro.disconnect();
      root.remove();
      el.classList.remove('has-bottle');
      mounts.delete(m);
      if (!mounts.size) destroyStage();
    },
  };
  return handle;
}

// ------------------------------------------------------------------ sprite rendering (dev tool)
/**
 * Render the lite-tier sprites of one bottle with the live stage: each view is drawn once over black and
 * once over white and the two are differenced into straight alpha (so glass, highlights and the soft
 * shadow keep their true transparency). Returns { view: dataURL(webp) }. Used by dev/bottles.html?render.
 */
export async function renderSprites(slug, { scale = 2, quality = 0.86, cold } = {}) {
  const host = document.createElement('div');
  host.style.cssText = `position:fixed;left:0;top:0;width:${SPRITE.w * scale}px;height:${SPRITE.h * scale}px;pointer-events:none;`;
  document.body.appendChild(host);
  const s = await ensureStage(host);
  if (!s) throw new Error('renderSprites needs the full tier (?tier=full) and WebGL');
  s.active = null;
  host.appendChild(s.canvas);
  s.canvas.classList.add('is-on');
  s.renderer.setPixelRatio(1);
  s.size(SPRITE.w * scale, SPRITE.h * scale);
  const m = await s.getModel(slug);
  const { setCold } = await import('./materials/glass.js');
  setCold(m.glass, cold ?? /vodka/i.test(bySlug[slug].category), s.shared.condensation);
  s.show(m);
  const out = {};
  const mk = () => { const c = document.createElement('canvas'); c.width = SPRITE.w; c.height = SPRITE.h; return c.getContext('2d', { willReadFrequently: true }); };
  const black = mk(); const white = mk(); const res = mk();
  for (const [view, yaw] of Object.entries(SPRITE.yaws)) {
    s.pose({ yaw, pitch: 0, roll: 0, lift: 0 });
    for (let i = 0; i < 3; i++) s.render(); // let the transmission mips settle
    for (const [ctx, bg] of [[black, '#000'], [white, '#fff']]) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = bg; ctx.fillRect(0, 0, SPRITE.w, SPRITE.h);
      ctx.imageSmoothingQuality = 'high';
      s.render();
      ctx.drawImage(s.canvas, 0, 0, SPRITE.w, SPRITE.h);
    }
    const B = black.getImageData(0, 0, SPRITE.w, SPRITE.h).data;
    const Wd = white.getImageData(0, 0, SPRITE.w, SPRITE.h).data;
    const img = res.createImageData(SPRITE.w, SPRITE.h);
    const o = img.data;
    for (let i = 0; i < B.length; i += 4) {
      const d = ((Wd[i] - B[i]) + (Wd[i + 1] - B[i + 1]) + (Wd[i + 2] - B[i + 2])) / 765;
      const a = clamp(1 - d, 0, 1);
      if (a < 0.004) { o[i + 3] = 0; continue; }
      o[i] = Math.min(255, B[i] / a); o[i + 1] = Math.min(255, B[i + 1] / a); o[i + 2] = Math.min(255, B[i + 2] / a);
      o[i + 3] = a * 255;
    }
    res.putImageData(img, 0, 0);
    out[view] = res.canvas.toDataURL('image/webp', quality);
  }
  s.show(null);
  s.canvas.remove();
  host.remove();
  return out;
}
