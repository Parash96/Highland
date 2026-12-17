// Video scene type: mountScene(el, 'video:<name>'). A real, graded liquor loop behind the type.
// Full tier: a muted/playsinline/loop <video> (preload none, src set only when first wanted), played while on
//   screen, and only one video plays at a time (the most visible one). Slow Ken Burns via CSS, light parallax.
// Lite tier (phones, weak GPUs) and any tier the page is not sure about: poster + slow CSS drift, no video request.
// Reduced motion: the poster only (no Ken Burns, no parallax).
// Errors: a failed video or poster drops back to the old canvas scene (the FALLBACK map), never to a broken page.
import { perfTier } from '../lib/env.js';
import './post/post.css'; // the shared grade and bloom layers

const BASE = `${import.meta.env.BASE_URL || '/'}media/`.replace(/\/{2,}/g, '/');
export const VIDEO_NAMES = ['house', 'range', 'rituals', 'since', 'contact', 'bandipur', 'gurkhas-guns', 'yeti', 'highlander', 'virgin', 'challenger'];

/** The canvas scene each video falls back to when it cannot play. */
export const FALLBACK = {
  house: 'embers', range: 'ridgeParallax', rituals: 'smokeCandle', since: 'embers', contact: 'smokeCandle',
  bandipur: 'myth:dawn', 'gurkhas-guns': 'myth:brass', yeti: 'myth:snow', highlander: 'myth:ice', virgin: 'myth:honey', challenger: 'myth:forest',
};

// ---- one video at a time: the most visible requester wins ----
const live = new Map(); // handle -> { ratio, want }
let playing = null;
function arbitrate() {
  let best = null, bestRatio = 0;
  for (const [h, s] of live) if (s.want && s.ratio > bestRatio) { best = h; bestRatio = s.ratio; }
  if (best === playing) return;
  playing?.pause();
  playing = best;
  playing?.play();
}

/**
 * @param {HTMLElement} el
 * @param {string} name a VIDEO_NAMES entry
 * @param {{tier?: 'full'|'lite'|'reduced', mountFallback: (el: HTMLElement, scene: string, opts: object) => object}} opts
 */
export function videoScene(el, name, opts = {}) {
  const tierOf = () => opts.tier || perfTier;
  const root = document.createElement('div');
  root.className = 'scene scene--video'; root.dataset.scene = `video:${name}`; root.setAttribute('aria-hidden', 'true');
  const media = document.createElement('div'); media.className = 'vs-media';
  const poster = new Image();
  poster.className = 'vs-poster'; poster.alt = ''; poster.decoding = 'async'; poster.loading = 'lazy'; poster.draggable = false;
  poster.src = `${BASE}posters/${name}.webp`;
  media.appendChild(poster);
  root.appendChild(media);
  // the shared dark grade: a warm ink scrim over the footage and (desktop only, via CSS) a soft amber bloom
  const grade = document.createElement('i'); grade.className = 'vs-grade';
  const bloom = document.createElement('i'); bloom.className = 'vs-bloom';
  root.append(grade, bloom);
  el.appendChild(root);

  let video = null, started = false, inView = false, failed = false, disposed = false, fb = null, prog = 0;
  const handle = { play: () => playVideo(), pause: () => video?.pause() };

  const setMotion = () => {
    const t = tierOf();
    root.dataset.tier = t;
    root.dataset.drift = t === 'reduced' ? 'off' : 'on'; // lite and full both drift; reduced is still
  };
  setMotion();

  const fail = () => {
    if (failed || disposed) return;
    failed = true;
    live.delete(handle); if (playing === handle) { playing = null; arbitrate(); }
    killVideo();
    if (opts.mountFallback) {
      root.remove();
      fb = opts.mountFallback(el, FALLBACK[name], { tier: opts.tier });
      fb.setProgress?.(prog); if (started) fb.start?.();
    }
  };
  poster.addEventListener('error', () => { /* a missing poster is just ink; the video may still run */ });

  const killVideo = () => {
    if (!video) return;
    try { video.pause(); video.removeAttribute('src'); video.load(); } catch { /* ignore */ }
    video.remove(); video = null;
  };
  const ensureVideo = () => {
    if (video || failed) return;
    video = document.createElement('video');
    video.className = 'vs-video';
    video.muted = true; video.defaultMuted = true; video.loop = true; video.playsInline = true;
    video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.setAttribute('aria-hidden', 'true');
    video.disablePictureInPicture = true; video.tabIndex = -1;
    video.preload = 'none'; video.poster = poster.src;
    video.playbackRate = 0.8; // the clips are already slowed; this keeps the drift calm
    video.addEventListener('error', fail);
    video.addEventListener('playing', () => root.classList.add('is-playing'));
    video.addEventListener('pause', () => root.classList.remove('is-playing'));
    video.src = `${BASE}loops/${name}.mp4`;
    media.appendChild(video);
  };
  function playVideo() {
    if (failed || disposed) return;
    if (tierOf() !== 'full') return;
    ensureVideo();
    if (!video) return;
    video.muted = true; video.playsInline = true;
    const p = video.play();
    p?.catch?.(() => { /* autoplay refused or interrupted: the poster stays */ });
  }

  const sync = () => {
    const s = live.get(handle) || (live.set(handle, { ratio: 0, want: false }), live.get(handle));
    s.want = started && inView && tierOf() === 'full' && !document.hidden && !failed;
    arbitrate();
  };
  const io = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    const s = live.get(handle) || (live.set(handle, { ratio: 0, want: false }), live.get(handle));
    s.ratio = e.intersectionRatio;
    sync();
  }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1], rootMargin: '5% 0px' });
  io.observe(el);
  const onVis = () => sync();
  document.addEventListener('visibilitychange', onVis);

  return {
    ready: Promise.resolve(), tier: tierOf(),
    resize() { fb?.resize?.(); },
    start() { started = true; setMotion(); fb ? fb.start?.() : sync(); },
    stop() { started = false; fb ? fb.stop?.() : sync(); },
    setProgress(p) {
      prog = Math.max(0, Math.min(1, p));
      if (fb) { fb.setProgress?.(prog); return; }
      if (tierOf() === 'reduced') return;
      media.style.setProperty('--vs-par', `${((0.5 - prog) * 5).toFixed(2)}%`); // light parallax, +-2.5%
    },
    dispose() {
      disposed = true; io.disconnect(); document.removeEventListener('visibilitychange', onVis);
      live.delete(handle); if (playing === handle) { playing = null; arbitrate(); }
      killVideo(); fb?.dispose?.(); root.remove();
    },
  };
}
