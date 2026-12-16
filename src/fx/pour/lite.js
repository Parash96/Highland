// The pour without WebGL (phones, weak GPUs) and the reduced-motion still. Everything here is drawn from
// assets rendered out of the full-tier scene (scripts/render-pour.mjs), placed with the same stage camera
// (layout.js), so the two tiers match:
//   bottle   three sprites (capped, open, mid-pour with its whisky at the neck) cross-faded and rotated
//   glass    24 frames of the glass filling, scrubbed by progress; fetched after the gate, decoded ±3 frames
//   stream   an SVG ribbon along the same ballistic arc as the WebGL stream
// Reduced motion: one still, the full glass with the capped bottle standing beside it.
import { stageLayout, stageCamera, bottlePose, streamPath, BOTTLE_H, BOTTLE_LIP, BOTTLE_CENTER } from './layout.js';
import { wordAt, fillAt, streamAt, smooth, lerp, clamp } from './timeline.js';

const BASE = `${import.meta.env.BASE_URL}pour/`;
const N = 24;
const P0 = 0.4009, P1 = 0.9; // the frames' progress range (frames.json)
const FRAME = { cy: 0.47, halfH: 0.64 }; // the frames' world box around the glass
const GLASS_BASE = 0.2, MAX_LEVEL = 0.5; // mirrors models.js
const SPRITE = { w: 0.765, h: 3.06 }; // the bottle sprites' world frame (200x800 px), centred on the bottle's middle
const NS = 'http://www.w3.org/2000/svg';
const deg = Math.PI / 180;

export function createPourLite(root, { still = false } = {}) {
  const el = document.createElement('div');
  el.className = 'pl';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <canvas class="pl__glass"></canvas>
    <svg class="pl__stream" preserveAspectRatio="none">
      <defs><linearGradient id="pl-amber" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#5a2508"/><stop offset=".45" stop-color="#d27a2c"/><stop offset=".7" stop-color="#f2b46a"/><stop offset="1" stop-color="#7a3610"/>
      </linearGradient></defs>
      <path class="pl__body" fill="url(#pl-amber)"/><path class="pl__hi" fill="rgba(255,236,205,.55)"/>
    </svg>
    <div class="pl__bottle">
      <img class="pl__b pl__b--cap" alt="" src="${BASE}bottle-l.webp" decoding="async">
      <img class="pl__b pl__b--open" alt="" src="${BASE}bottle-open.webp" decoding="async" loading="lazy">
      <img class="pl__b pl__b--pour" alt="" src="${BASE}bottle-pour.webp" decoding="async" loading="lazy">
    </div>`;
  root.appendChild(el);
  if (still) el.classList.add('pl--still');
  const canvas = el.querySelector('.pl__glass');
  const ctx = canvas.getContext('2d');
  const svg = el.querySelector('.pl__stream');
  const body = el.querySelector('.pl__body');
  const hi = el.querySelector('.pl__hi');
  const bottle = el.querySelector('.pl__bottle');
  const [imgCap, imgOpen, imgPour] = el.querySelectorAll('.pl__b');

  let view = [innerWidth, innerHeight];
  let layout = stageLayout(view[0] / view[1]);
  let cam = stageCamera(layout, view[0] / view[1]);
  let slot = null;
  let p = still ? 1 : 0;
  let started = false;
  let disposed = false;

  // ---- frames: fetched once (after the gate), decoded only near the current one
  const blobs = new Array(N).fill(null);
  const bitmaps = new Map(); // index -> ImageBitmap
  const decoding = new Set();
  let shown = -1;
  let fetching = null;
  const fetchFrames = (only) => (fetching ||= (async () => {
    const list = only != null ? [only] : [...Array(N).keys()];
    for (const i of list) {
      if (disposed) return;
      try { blobs[i] = await (await fetch(`${BASE}glass-${String(i).padStart(2, '0')}.webp`)).blob(); } catch { /* offline: keep the last frame */ }
      if (i === want()) sync();
    }
  })());
  const want = () => Math.round(clamp((p - P0) / (P1 - P0)) * (N - 1));
  function sync() {
    const k = want();
    for (const [i, bm] of bitmaps) if (Math.abs(i - k) > 3) { bm.close?.(); bitmaps.delete(i); }
    for (let i = Math.max(0, k - 3); i <= Math.min(N - 1, k + 3); i++) {
      if (bitmaps.has(i) || decoding.has(i) || !blobs[i]) continue;
      decoding.add(i);
      createImageBitmap(blobs[i]).then((bm) => {
        decoding.delete(i);
        if (disposed || Math.abs(i - want()) > 3) { bm.close?.(); return; }
        bitmaps.set(i, bm);
        if (i === want() || shown < 0) draw();
      }).catch(() => decoding.delete(i));
    }
    draw();
  }
  function draw() {
    const k = want();
    let bm = bitmaps.get(k);
    let idx = k;
    if (!bm) { // nearest decoded frame while the wanted one decodes
      let best = 99;
      for (const [i, b] of bitmaps) if (Math.abs(i - k) < best) { best = Math.abs(i - k); bm = b; idx = i; }
    }
    if (!bm || idx === shown) return;
    if (canvas.width !== bm.width) { canvas.width = bm.width; canvas.height = bm.height; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bm, 0, 0);
    shown = idx;
  }

  // ---- placement
  const toPx = ([nx, ny]) => [((nx + 1) / 2) * view[0], ((1 - ny) / 2) * view[1]];
  const pxPerWorld = (pt) => view[1] / 2 / cam.worldPerNdc(pt);

  function place() {
    const st = wordAt(p);
    const g = still ? 1 : st.glass;
    // glass
    const gc = [0, FRAME.cy - (1 - g) * 0.25, 0];
    const [gx, gy] = toPx(cam.project(gc));
    const gs = 2 * FRAME.halfH * pxPerWorld(gc);
    canvas.style.cssText = `width:${gs.toFixed(1)}px;height:${gs.toFixed(1)}px;transform:translate(${(gx - gs / 2).toFixed(1)}px,${(gy - gs / 2).toFixed(1)}px);opacity:${g.toFixed(3)}`;

    // bottle
    const pose = still ? { ...bottlePose(0.3, layout, cam, null), capOff: 0, opacity: 1, rot: 0, tilt: 0 } : bottlePose(p, layout, cam, slot);
    const ax = [-Math.sin(pose.rot), Math.cos(pose.rot)];
    const back = (BOTTLE_LIP - BOTTLE_CENTER) * pose.scale;
    const mid = [pose.lip[0] - ax[0] * back, pose.lip[1] - ax[1] * back, pose.lip[2]];
    const [bx, by] = toPx(cam.project(mid));
    const k = pxPerWorld(mid) * pose.scale;
    const bw = SPRITE.w * k, bh = SPRITE.h * k;
    const show = still || p > 0.0005;
    bottle.style.cssText = `width:${bw.toFixed(1)}px;height:${bh.toFixed(1)}px;transform:translate(${(bx - bw / 2).toFixed(1)}px,${(by - bh / 2).toFixed(1)}px) rotate(${(-pose.rot / deg).toFixed(2)}deg);opacity:${show ? pose.opacity.toFixed(3) : 0}`;
    const pourMix = smooth(55 * deg, 100 * deg, pose.tilt);
    imgCap.style.opacity = String(1 - pose.capOff);
    imgOpen.style.opacity = String(pose.capOff * (1 - pourMix));
    imgPour.style.opacity = String(pose.capOff * pourMix);

    // stream: the same arc as the WebGL stream, as a tapered ribbon
    const s = streamAt(p);
    const level = lerp(GLASS_BASE + 0.002, MAX_LEVEL, fillAt(p));
    const s0 = Math.min(1, s.tail), s1 = Math.min(1, s.head);
    if (!still && s.on && s1 - s0 > 0.004) {
      const path = streamPath(pose.lip, pose.rot, level);
      const wpx = pxPerWorld(pose.lip) * (0.034 + 0.014 * s.flow);
      const L = [], R = [], H = [];
      const n = 28;
      for (let i = 0; i <= n; i++) {
        const sv = s0 + ((s1 - s0) * i) / n;
        const a = toPx(cam.project(path(sv)));
        const b2 = toPx(cam.project(path(Math.min(1.2, sv + 0.01))));
        let tx = b2[0] - a[0], ty = b2[1] - a[1];
        const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
        const endT = Math.min(1, (i / n) / 0.08, (1 - i / n) / 0.05);
        const w = (wpx / Math.sqrt(1 + 6 * sv)) * Math.sqrt(Math.max(0.05, endT));
        L.push([a[0] - ty * w, a[1] + tx * w]);
        R.push([a[0] + ty * w, a[1] - tx * w]);
        H.push([a[0] + ty * w * 0.25, a[1] - tx * w * 0.25, a[0] + ty * w * 0.55, a[1] - tx * w * 0.55]);
      }
      const pts = (arr) => arr.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' L');
      body.setAttribute('d', `M${pts(L)} L${pts(R.reverse())} Z`);
      hi.setAttribute('d', `M${pts(H.map((q) => [q[0], q[1]]))} L${pts(H.map((q) => [q[2], q[3]]).reverse())} Z`);
      svg.style.opacity = '1';
    } else {
      svg.style.opacity = '0';
    }
  }

  function resize(w, h) {
    view = [w, h];
    layout = stageLayout(w / h);
    cam = stageCamera(layout, w / h);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    if (slot) setSlotNdc(slot.rect);
    place();
  }
  function setSlotNdc(rect) {
    slot = rect ? {
      rect,
      x: ((rect.x + rect.w / 2) / view[0]) * 2 - 1,
      y: 1 - ((rect.y + rect.h / 2) / view[1]) * 2,
      h: (rect.h / view[1]) * 2,
      lean: rect.lean ?? 0,
    } : null;
  }

  const ready = still ? fetchFrames(N - 1).then(() => sync()) : Promise.resolve();
  return {
    ready,
    resize,
    setSlot(rect) { setSlotNdc(rect); place(); },
    setProgress(v) {
      p = still ? 1 : v;
      place();
      if (started || still) sync();
    },
    /** after the gate and first paint: fetch the frames in the background */
    start() {
      if (started || still) return;
      started = true;
      requestAnimationFrame(() => setTimeout(() => fetchFrames().then(sync), 300));
    },
    stop() {},
    dispose() {
      disposed = true;
      for (const bm of bitmaps.values()) bm.close?.();
      bitmaps.clear();
      el.remove();
    },
  };
}
