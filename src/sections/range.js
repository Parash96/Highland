// The Range (owned by v2-sections): a draggable 3D bottle ring (ported from gnr-concept three/ring.js and restyled for
// luxury: slow, warm, restrained). The six real bottle cut-outs stand on a ring as camera-facing billboards with depth
// fog, a floor reflection, and a warm light pool under the front bottle. Drag or swipe with inertia, it snaps to a
// bottle, arrow keys / Home / End turn it, Enter opens the front one. Each bottle links to its brand page.
// Lite tier (phones, weak GPUs, reduced motion, or no free canvas): a horizontal snap scroller of the same bottles.
// Canvas budget: one canvas, acquired through renderer.js ('range-ring'), released on dispose.
import { gsap } from '../lib/smooth.js';
import { reducedMotion, perfTier } from '../lib/env.js';
import { createStub } from '../lib/contract.js';
import { brands } from '../data/brands.js';
import { range as copy } from '../data/copy.js';
import { acquireRenderer } from '../three/renderer.js';
import { mountScene } from '../fx/index.js';
import { transition } from './transition.js';
import { h, lifecycle } from './util.js';

const BASE = `${import.meta.env.BASE_URL || '/'}media/bottles/`.replace(/\/{2,}/g, '/');
const TAU = Math.PI * 2;
const wrap = (a) => ((a % TAU) + TAU + Math.PI) % TAU - Math.PI; // to [-PI, PI)
const N = brands.length;
const STEP = TAU / N;
const pad = (n) => String(n).padStart(2, '0');
const imgSrc = (b) => `${BASE}${b.slug}.webp`;
const imgSrc1x = (b) => `${BASE}${b.slug}@1x.webp`; // phone-size cut-out (the scroller never shows a bottle above its native height)
const catLine = (b) => `${b.category}${b.abv ? ` · ${b.abv}%` : ''}`;

export function initRange(root = document.getElementById('range')) {
  if (!root) return createStub();

  // ---------------- build the stage ----------------
  root.textContent = '';
  root.classList.add('range--js');

  const stage = h('div', 'range__stage');
  const sceneHost = h('div', 'scene range__scene');
  sceneHost.setAttribute('aria-hidden', 'true');

  const head = h('div', 'container range__head');
  const label = h('p', 'label', copy.label);
  const title = h('h2', '', copy.heading);
  title.id = 'range-title';
  head.append(label, title, h('p', 'lede', copy.intro));

  const body = h('div', 'range__body'); // holds either the ring or the scroller
  stage.append(sceneHost, head, body);
  root.appendChild(stage);
  root.setAttribute('aria-labelledby', 'range-title');

  const scene = mountScene(sceneHost, 'video:range');
  const live = lifecycle(root, [scene]);

  // the caption block (shared by the ring): the front bottle's name, line and link
  const caption = h('div', 'range__caption');
  const capLink = h('a', 'range__open');
  capLink.href = `/brands/${brands[0].slug}.html`;
  const capCat = h('span', 'range__cat');
  const capName = h('span', 'range__name');
  const capDeva = h('span', 'range__deva deva');
  capDeva.lang = 'ne';
  const capCta = h('span', 'range__cta label', `${copy.cta}`);
  capLink.append(capCat, capName, capDeva, capCta);
  caption.appendChild(capLink);

  let ring = null; // the live ring controller, if any
  let scroller = null;
  let disposed = false;
  let scrollerCleanup = null;

  // ---------------- lite tier: snap scroller ----------------
  function buildScroller() {
    body.textContent = '';
    root.classList.add('range--scroller');
    const wrapEl = h('div', 'range__scroller');
    wrapEl.tabIndex = 0;
    wrapEl.setAttribute('role', 'group');
    wrapEl.setAttribute('aria-label', 'The Range. Scroll sideways for more labels.');
    const list = h('ol', 'range__strip');
    brands.forEach((b, i) => {
      const li = h('li', 'range__tile');
      li.dataset.brand = b.slug;
      const a = h('a', 'range__link');
      a.href = `/brands/${b.slug}.html`;
      a.setAttribute('aria-label', `${b.name}, ${catLine(b)}. ${copy.cta}`);
      const fig = h('span', 'range__fig');
      const img = new Image();
      img.alt = ''; img.decoding = 'async'; img.loading = i < 2 ? 'eager' : 'lazy'; img.draggable = false;
      img.src = imgSrc1x(b);
      fig.appendChild(img);
      const cat = h('span', 'range__cat', catLine(b));
      const name = h('span', 'range__name', b.name);
      const deva = h('span', 'range__deva deva', b.devanagari);
      deva.lang = 'ne';
      a.append(fig, cat, name, deva, h('span', 'range__cta label', copy.cta));
      li.appendChild(a);
      list.appendChild(li);
    });
    const count = h('p', 'range__count mute');
    count.setAttribute('aria-hidden', 'true');
    const upd = () => {
      const w = list.firstElementChild?.getBoundingClientRect().width || 1;
      const i = Math.max(0, Math.min(N - 1, Math.round(wrapEl.scrollLeft / w)));
      count.textContent = `${pad(i + 1)} / ${pad(N)}`;
    };
    wrapEl.addEventListener('scroll', upd, { passive: true });
    upd();
    wrapEl.appendChild(list);
    body.append(wrapEl, count);
    scroller = wrapEl;
    scrollerCleanup = () => wrapEl.removeEventListener('scroll', upd);
  }

  // clicking a link inside the scroller is handled by the global pour-wipe (transition.js)

  // ---------------- full tier: the ring ----------------
  async function buildRing() {
    const handle = await acquireRenderer('range-ring', body, { alpha: true, antialias: true });
    if (!handle) return false;
    if (disposed) { handle.release(); return true; }
    const { THREE, renderer, canvas } = handle;

    body.classList.add('range__ringbox');
    body.textContent = '';
    const box = h('div', 'range__ring');
    box.tabIndex = 0;
    box.setAttribute('role', 'group');
    box.setAttribute('aria-roledescription', 'carousel');
    box.setAttribute('aria-label', 'The Range. Use the left and right arrow keys to turn the ring, Enter to open a label.');
    box.append(canvas);
    body.appendChild(box);
    box.appendChild(h('p', 'range__hint label', 'Drag to turn')).setAttribute('aria-hidden', 'true');
    root.classList.add('range--ring');

    // overlays: caption, previous/next, the index of labels, drag hint
    const ui = h('div', 'range__ui');
    const prev = h('button', 'range__arrow range__arrow--prev');
    prev.type = 'button'; prev.setAttribute('aria-label', 'Previous label');
    const next = h('button', 'range__arrow range__arrow--next');
    next.type = 'button'; next.setAttribute('aria-label', 'Next label');
    const index = h('ol', 'range__index');
    const idxBtns = brands.map((b, i) => {
      const li = h('li');
      const btn = h('button', 'range__idx');
      btn.type = 'button';
      btn.append(h('span', 'range__idx-no', pad(i + 1)), h('span', 'range__idx-name', b.name));
      btn.addEventListener('click', () => goTo(i));
      li.appendChild(btn);
      index.appendChild(li);
      return btn;
    });
    ui.append(caption, prev, next, index);
    body.appendChild(ui);
    prev.addEventListener('click', () => goTo(state.front - 1));
    next.addEventListener('click', () => goTo(state.front + 1));

    // ---- scene ----
    const R = 3.7;
    const BH = 2.85; // bottle height in world units
    const scene3 = new THREE.Scene();
    scene3.fog = new THREE.Fog(0x0b0a09, 10.5, 19);
    const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 60);
    const camHome = new THREE.Vector3(0, 1.9, R + 9.2);
    const look = new THREE.Vector3(0, 1.3, R * 0.1);
    renderer.setClearColor(0x000000, 0);

    const loader = new THREE.TextureLoader();
    const tex = (src, onLoad) => {
      const t = loader.load(src, onLoad);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    const radial = (stops, size = 256) => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(([o, col]) => gr.addColorStop(o, col));
      g.fillStyle = gr; g.fillRect(0, 0, size, size);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };

    // floor: a warm pool of light on the stage and a thin brass groove where the bottles stand
    const poolTex = radial([[0, 'rgba(216,137,43,0.34)'], [0.45, 'rgba(216,137,43,0.1)'], [1, 'rgba(216,137,43,0)']]);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.004, R + 0.3);
    scene3.add(pool);
    const groove = new THREE.Mesh(new THREE.RingGeometry(R - 0.015, R + 0.015, 160), new THREE.MeshBasicMaterial({ color: 0xb39562, transparent: true, opacity: 0.5, depthWrite: false }));
    groove.rotation.x = -Math.PI / 2;
    groove.position.y = 0.006;
    scene3.add(groove);
    const groove2 = new THREE.Mesh(new THREE.RingGeometry(R + 0.55 - 0.01, R + 0.55 + 0.01, 160), new THREE.MeshBasicMaterial({ color: 0xb39562, transparent: true, opacity: 0.16, depthWrite: false }));
    groove2.rotation.x = -Math.PI / 2;
    groove2.position.y = 0.006;
    scene3.add(groove2);

    // a soft backlight behind the front bottle (additive sprite) and slow dust motes in the light
    const haloTex = radial([[0, 'rgba(255,196,120,0.5)'], [0.4, 'rgba(216,137,43,0.16)'], [1, 'rgba(216,137,43,0)']]);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.8 }));
    halo.scale.set(5.2, 5.2, 1);
    halo.position.set(0, BH * 0.55, R - 0.9);
    scene3.add(halo);

    const MOTES = 70;
    const moteGeo = new THREE.BufferGeometry();
    const motePos = new Float32Array(MOTES * 3);
    const moteSeed = new Float32Array(MOTES);
    for (let i = 0; i < MOTES; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 11;
      motePos[i * 3 + 1] = Math.random() * 5;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 9 + 1;
      moteSeed[i] = Math.random() * 100;
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({ map: radial([[0, 'rgba(255,214,150,1)'], [1, 'rgba(255,214,150,0)']], 64), size: 0.07, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene3.add(motes);

    // bottles: a standing billboard (turns about the vertical axis only, never edge-on) and its floor reflection
    const planeGeo = new THREE.PlaneGeometry(1, 1);
    const reflectMat = (t) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { map: { value: t }, dim: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D map; uniform float dim; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); float f = pow(max(0.0, 1.0 - vUv.y * 1.6), 2.0); gl_FragColor = vec4(c.rgb * dim, c.a * f * 0.34 * dim); }',
    });
    const slots = brands.map((b, i) => {
      const slot = { aspect: 0.6 };
      const t = tex(imgSrc(b), (tx) => { if (tx.image?.width) slot.aspect = tx.image.width / tx.image.height; }); // width follows the real photo
      const group = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.04, depthWrite: true, fog: true });
      const mesh = new THREE.Mesh(planeGeo, mat);
      const rmat = reflectMat(t);
      const refl = new THREE.Mesh(planeGeo, rmat);
      refl.scale.y = -1;
      group.add(mesh, refl);
      mesh.userData.slot = i;
      scene3.add(group);
      return Object.assign(slot, { b, group, mesh, refl, mat, rmat, t });
    });
    // ---- state ----
    const state = { angle: 0, vel: 0, dragging: false, tween: null, front: 0, lastInput: performance.now() };
    const frontFromAngle = (a) => (((Math.round(-a / STEP)) % N) + N) % N;
    const angleFor = (i) => {
      const base = -i * STEP;
      return base + Math.round((state.angle - base) / TAU) * TAU;
    };
    const showFront = (i) => {
      if (i === state.front && caption.dataset.i === String(i)) return;
      state.front = i;
      const b = brands[i];
      const swap = () => {
        capLink.href = `/brands/${b.slug}.html`;
        capLink.setAttribute('aria-label', `${b.name}, ${catLine(b)}. ${copy.cta}`);
        capCat.textContent = catLine(b);
        capName.textContent = b.name;
        capDeva.textContent = b.devanagari;
        caption.dataset.i = String(i);
        caption.style.setProperty('--tint', b.tint);
        root.dataset.front = b.slug;
        idxBtns.forEach((btn, k) => { if (k === i) btn.setAttribute('aria-current', 'true'); else btn.removeAttribute('aria-current'); });
      };
      if (reducedMotion || caption.dataset.i == null) { swap(); return; }
      gsap.killTweensOf(capLink);
      gsap.to(capLink, { opacity: 0, y: 8, duration: 0.18, ease: 'power1.in', onComplete: () => { swap(); gsap.to(capLink, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }); } });
    };
    function goTo(i, { duration = 1.05 } = {}) {
      i = ((i % N) + N) % N;
      state.vel = 0;
      state.tween?.kill();
      const target = angleFor(i);
      state.lastInput = performance.now();
      if (reducedMotion || duration === 0) { state.angle = target; showFront(i); return; }
      state.tween = gsap.to(state, { angle: target, duration, ease: 'power3.inOut', onComplete: () => { state.tween = null; } });
    }
    const interrupt = () => { state.lastInput = performance.now(); state.tween?.kill(); state.tween = null; };

    // ---- input: drag / swipe with inertia ----
    let down = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      interrupt();
      down = { x: e.clientX, y: e.clientY, t: performance.now(), lastX: e.clientX, lastT: performance.now(), moved: 0, id: e.pointerId, captured: false };
      state.dragging = true;
      state.vel = 0;
      body.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', onMove);
    function onMove(e) {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.lastX;
      down.moved = Math.max(down.moved, Math.hypot(e.clientX - down.x, e.clientY - down.y));
      if (down.moved > 6 && !down.captured) { canvas.setPointerCapture?.(e.pointerId); down.captured = true; }
      const now = performance.now();
      const dA = (dx / box.clientWidth) * Math.PI * 1.5;
      state.angle += dA;
      const dt = Math.max(1, now - down.lastT) / 1000;
      state.vel = state.vel * 0.6 + (dA / dt) * 0.4;
      down.lastX = e.clientX; down.lastT = now;
      state.lastInput = now;
    }
    const up = (e) => {
      if (!down || e.pointerId !== down.id) return;
      const wasClick = down.moved < 6 && performance.now() - down.t < 600;
      state.dragging = false;
      body.classList.remove('is-dragging');
      if (performance.now() - down.lastT > 80) state.vel = 0;
      state.vel = Math.max(-5, Math.min(5, state.vel));
      down = null;
      if (wasClick) click(e);
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // vertical wheel scrolls the page
      e.preventDefault();
      interrupt();
      state.vel = Math.max(-4, Math.min(4, state.vel - e.deltaX * 0.006));
    }, { passive: false });

    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const pick = (e) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(slots.map((s) => s.mesh), false);
      return hits.length ? hits[0].object.userData.slot : -1;
    };
    function click(e) {
      const i = pick(e);
      if (i < 0) return;
      if (i === state.front && !state.tween && Math.abs(state.vel) < 0.3) open(i);
      else goTo(i);
    }
    canvas.addEventListener('pointermove', (e) => { if (!down) canvas.style.cursor = pick(e) >= 0 ? 'pointer' : ''; });
    function open(i = state.front) {
      transition.leave(`/brands/${brands[i].slug}.html`);
    }

    box.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { interrupt(); goTo(state.front + 1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { interrupt(); goTo(state.front - 1); e.preventDefault(); }
      else if (e.key === 'Home') { interrupt(); goTo(0); e.preventDefault(); }
      else if (e.key === 'End') { interrupt(); goTo(N - 1); e.preventDefault(); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });

    // ---- sizing: the camera backs off on narrow stages so the ring always fits ----
    const resize = () => {
      const w = box.clientWidth || 1;
      const hgt = box.clientHeight || 1;
      handle.setSize(w, hgt);
      camera.aspect = w / hgt;
      const fit = Math.max(1, 1.5 / camera.aspect);
      camHome.set(0, 1.8 + (fit - 1) * 0.5, R + 9.2 * fit);
      camera.position.copy(camHome);
      camera.fov = camera.aspect < 1 ? 36 : 27;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(box);
    resize();

    // ---- loop ----
    let running = false;
    let raf = 0;
    let last = 0;
    const camPos = new THREE.Vector3();
    const frame = (nowMs) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((nowMs - (last || nowMs)) / 1000, 0.05);
      last = nowMs;
      const t = nowMs / 1000;
      if (!state.dragging && !state.tween) {
        if (Math.abs(state.vel) > 0.18) {
          state.angle += state.vel * dt;
          state.vel *= Math.exp(-2.4 * dt);
        } else {
          state.vel = 0;
          const i = frontFromAngle(state.angle);
          const target = angleFor(i);
          const d = target - state.angle;
          state.angle += d * (1 - Math.exp(-6 * dt)); // spring into the nearest bottle
          if (Math.abs(d) < 0.0006) state.angle = target;
        }
      }
      const nearest = frontFromAngle(state.angle);
      if (nearest !== state.front || caption.dataset.i == null) showFront(nearest);

      camPos.copy(camera.position);
      for (let i = 0; i < N; i++) {
        const s = slots[i];
        const theta = i * STEP + state.angle; // 0 = front
        const world = wrap(theta);
        const front = Math.pow(Math.max(0, Math.cos(world)), 6);
        const px = Math.sin(theta) * R;
        const pz = Math.cos(theta) * R;
        const sc = 1 + 0.2 * front;
        const hgt = BH * sc;
        const wid = hgt * s.aspect;
        const bob = reducedMotion ? 0 : Math.sin(t * 0.8 + i * 1.7) * 0.02 * (0.4 + front);
        s.group.position.set(px, bob, pz);
        s.group.rotation.y = Math.atan2(camPos.x - px, camPos.z - pz); // face the camera, stay upright
        s.mesh.scale.set(wid, hgt, 1);
        s.mesh.position.set(0, hgt / 2, 0);
        s.refl.scale.set(wid, -hgt, 1);
        s.refl.position.set(0, -hgt / 2 - 0.002, 0);
        const lit = 0.22 + 0.78 * Math.pow(Math.max(0, (Math.cos(world) + 1) / 2), 1.6);
        const k = Math.min(1, lit + front * 0.2);
        s.mat.color.setScalar(k);
        s.rmat.uniforms.dim.value = k;
      }
      halo.material.opacity = 0.55 + 0.25 * Math.sin(t * 0.6) * (reducedMotion ? 0 : 1);
      if (!reducedMotion) {
        const a = moteGeo.attributes.position;
        for (let i = 0; i < MOTES; i++) {
          a.array[i * 3 + 1] += dt * 0.08;
          a.array[i * 3] += Math.sin(t * 0.3 + moteSeed[i]) * dt * 0.05;
          if (a.array[i * 3 + 1] > 5.2) a.array[i * 3 + 1] = 0;
        }
        a.needsUpdate = true;
      }
      camera.lookAt(look);
      renderer.render(scene3, camera);
      handle.frame();
    };
    const run = () => { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); };
    const halt = () => { running = false; cancelAnimationFrame(raf); };

    goTo(0, { duration: 0 });
    camera.lookAt(look);
    renderer.render(scene3, camera); // a first frame (the final still frame under reduced motion)

    ring = {
      goTo, open, resize,
      start: run, stop: halt,
      dispose() {
        halt(); ro.disconnect();
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        slots.forEach((s) => { s.t.dispose(); s.mat.dispose(); s.rmat.dispose(); });
        planeGeo.dispose(); moteGeo.dispose(); moteMat.dispose(); poolTex.dispose(); haloTex.dispose();
        handle.release();
      },
    };
    return true;
  }

  // ---------------- decide the tier ----------------
  let started = false;
  let visible = false;
  const syncRing = () => { if (ring) (started && visible && !reducedMotion ? ring.start() : ring.stop()); };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; syncRing(); }, { rootMargin: '5% 0px' });
  io.observe(root);

  // phones, weak GPUs and reduced motion never create a canvas
  const ringReady = (perfTier === 'full' ? buildRing() : Promise.resolve(false)).then((ok) => {
    if (disposed) return;
    if (!ok) buildScroller();
    else { syncRing(); }
  }).catch((err) => {
    console.warn('Range ring unavailable, using the scroller:', err);
    if (!disposed) { body.textContent = ''; root.classList.remove('range--ring'); buildScroller(); }
  });

  return createStub({
    ready: scene.ready,
    resize() { scene.resize(); ring?.resize(); },
    start() { started = true; live.start(); syncRing(); },
    stop() { started = false; live.stop(); syncRing(); },
    setProgress(p) { scene.setProgress(p); },
    dispose() {
      disposed = true; io.disconnect(); live.dispose(); scene.dispose(); ring?.dispose(); scrollerCleanup?.();
      void ringReady; void scroller;
    },
  });
}
