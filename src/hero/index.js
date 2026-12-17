// The hero (v2-front).
//
// First screen: a black stage with one warm spotlight on the word. HIGHLAND (Inter 200, very wide tracking, one
// line, real HTML text) rises letter by letter from a mask; the L slot glows and the real Highlander Pure White
// photo fades up into it with a light sweep, standing exactly in the L at cap height: the bottle IS the L. The
// letters rise from t = 0 (CSS, no JS wait), so the word stays the LCP element. In the bottom half, all six
// bottles stand on a curved arc (arc.js).
//
// One scroll gesture (once per visit, sessionStorage) plays a timed sequence (timeline.js, about 4.8 s) while the
// page holds still: the word docks at the top, the oak bar fades in, the arc splits 3 | 3 on mirrored curves,
// the bottle-L lifts out (the typographic L is already back in its slot: never "HIGHAND"), tilts and pours clear
// vodka into a crystal glass that already holds its ice, which floats up as it fills. Hold 1 s, then the page glides to The House. A visible Skip button
// and Esc skip it; Tab or any in-page link releases it at once. Back at the top the hero is at rest again, and
// scrolling simply continues to The House.
// Phones: the same story, shorter and lighter (no canvas: CSS light, the pre-rendered glass, tweened frames).
// Reduced motion: still frames: the composed rest, and on the first scroll the composed pour still. No glide.
import { gsap } from '../lib/smooth.js';
import { reducedMotion, perfTier } from '../lib/env.js';
import { createStub } from '../lib/contract.js';
import { gateOpen } from '../gate/index.js';
import { loadBottles } from './bottles.js';
import { createArc } from './arc.js';
import { mountStage } from './stage.js';
import { createLiteGlass } from './liteGlass.js';
import { bottlePose, glassRect } from './layout.js';
import { T, LITE_SCALE, stageAt, lerp } from './timeline.js';

const PLAYED = 'hd-poured';
const ss = (() => { try { return window.sessionStorage; } catch { return null; } })();
const playedBefore = () => { try { return ss?.getItem(PLAYED) === '1'; } catch { return false; } };
const markPlayed = () => { try { ss?.setItem(PLAYED, '1'); } catch { /* private mode */ } };
if (import.meta.env.DEV && new URLSearchParams(location.search).get('pour') === 'reset') { try { ss?.removeItem(PLAYED); } catch { /* */ } }

const CAP = 0.727; // Inter's cap height (em)
const SCROLL_KEYS = new Set([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End']);

export function initHero({ lenis = null } = {}) {
  const root = document.getElementById('hero');
  if (!root) return createStub();
  const still = reducedMotion || perfTier === 'reduced';
  const liteTier = perfTier !== 'full';
  const scale = liteTier ? LITE_SCALE : 1;
  root.classList.add('hero--v2');
  if (still) root.classList.add('hero--still');

  const head = root.querySelector('[data-hero-head]');
  const word = root.querySelector('.hw');
  const row = root.querySelector('.hw__row');
  const slotEl = root.querySelector('.hw__m--l');
  const deva = root.querySelector('[data-hero-deva]');
  const cue = root.querySelector('[data-hero-cue]');
  const arcHost = root.querySelector('[data-hero-arc]');
  arcHost.setAttribute('aria-label', 'The range');
  arcHost.setAttribute('role', 'group');

  // the L slot: a glow behind it, and a baseline marker (to stand the bottle on the baseline at cap height)
  row.insertAdjacentHTML('afterbegin', '<span class="hw__glow" aria-hidden="true"></span>'); // placed on the L by measure()
  const glow = row.querySelector('.hw__glow');
  row.insertAdjacentHTML('beforeend', '<span class="hw__foot" aria-hidden="true"></span>'); // the bottle-L's foot
  const foot = row.querySelector('.hw__foot');
  // ink metrics of the L (relative to its pen position) and the stem weight, measured in the live font
  const inkCanvas = document.createElement('canvas').getContext('2d');
  function inkOf(cs, fs) {
    inkCanvas.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    const L = inkCanvas.measureText('L'), I = inkCanvas.measureText('I');
    const stroke = Math.max(1, (I.actualBoundingBoxRight + I.actualBoundingBoxLeft) || fs * 0.05);
    return { l: -L.actualBoundingBoxLeft, r: L.actualBoundingBoxRight, stroke };
  }
  slotEl.insertAdjacentHTML('beforeend', '<b class="hw__base" aria-hidden="true"></b>');
  const base = slotEl.querySelector('.hw__base');
  const Lglyph = slotEl.querySelector('i');

  // the photo bottle: the L at rest, the pouring bottle in the sequence (one element, so the hand-off is exact)
  const pb = document.createElement('div');
  pb.className = 'pb';
  pb.setAttribute('aria-hidden', 'true');
  pb.innerHTML = '<span class="pb__shadow"></span><span class="pb__in"><img class="pb__img" alt="" decoding="async" draggable="false"><span class="pb__rim"></span><span class="pb__sweep"></span></span>';
  root.appendChild(pb);
  const pbIn = pb.querySelector('.pb__in');
  const pbImg = pb.querySelector('.pb__img');

  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'hero__skip';
  skip.textContent = 'Skip';
  skip.setAttribute('aria-label', 'Skip the pour and go to The House');
  skip.hidden = true;
  root.appendChild(skip);

  const stage = mountStage(root.querySelector('[data-hero-stage]'), { still });
  let lite = null; // the DOM glass (phones, no WebGL, reduced motion)
  const needLite = () => still || liteTier || !stage.hasGL;
  const ensureLite = () => { if (!lite) { lite = createLiteGlass(root, { still }); lite.resize(innerWidth, innerHeight); } return lite; };

  let bottles = null;
  let arc = null;
  let Lb = null; // the highlander-L photo
  let slot = { x: 0, y: 0, w: 0, h: 0 };
  let view = { w: innerWidth, h: innerHeight };
  let wordBox = { cx: 0, cy: 0, w: 0 };
  let dock = { y: 0, s: 1 };
  let t = 0; // sequence time
  let introDone = still;

  // ---------------------------------------------------------------- measure (at rest, untransformed)
  function measure() {
    view = { w: innerWidth, h: innerHeight };
    const prev = word.style.transform;
    word.style.transform = 'none';
    const hr = root.getBoundingClientRect();
    const wr = row.getBoundingClientRect();
    const lr = Lglyph.getBoundingClientRect();
    const by = base.getBoundingClientRect().top - hr.top;
    word.style.transform = prev;
    const fs = parseFloat(getComputedStyle(row).fontSize) || 100;
    const capH = fs * CAP;
    // the L's ink, from the font itself: where its stem stands, where its foot ends, and Inter 200's stroke weight
    const ink = inkOf(getComputedStyle(row), fs);
    const stemL = lr.left - hr.left + ink.l; // the stem's left edge, in hero px
    if (Lb) {
      // the bottle IS the L's stem: base on the baseline, body to cap height (the neck may rise a touch above),
      // standing over the stem; a drawn foot runs from it to the L's own width, so the word reads HIGHLAND
      const h = capH * 1.06;
      const w = h * (Lb.w / Lb.h);
      const cx = stemL + ink.stroke / 2;
      slot = { x: cx - w / 2, y: by - h, w, h };
      const fx = cx, fw = lr.left - hr.left + ink.r - fx;
      foot.style.setProperty('--fx', `${(fx - (wr.left - hr.left)).toFixed(1)}px`);
      foot.style.setProperty('--fy', `${(by - (wr.top - hr.top) - ink.stroke).toFixed(1)}px`);
      foot.style.setProperty('--fw', `${Math.max(0, fw).toFixed(1)}px`);
      foot.style.setProperty('--fh', `${ink.stroke.toFixed(2)}px`);
    }
    glow.style.setProperty('--gx', `${(lr.left - wr.left + lr.width / 2).toFixed(1)}px`);
    glow.style.setProperty('--gy', `${(lr.top - wr.top + lr.height * 0.46).toFixed(1)}px`);
    wordBox = { cx: wr.left - hr.left + wr.width / 2, cy: wr.top - hr.top + wr.height / 2, w: wr.width };
    const portrait = view.w / view.h < 0.9;
    // docked: the word sits small at the top, under the nav, like the name over a serve
    const s = Math.min(portrait ? 0.62 : 0.42, (view.w * (portrait ? 0.78 : 0.4)) / Math.max(1, wr.width));
    const ty = Math.max(84, view.h * (portrait ? 0.15 : 0.13));
    dock = { y: ty - wordBox.cy, s };
    arc?.resize(view.w, view.h);
    lite?.resize(view.w, view.h);
    stage.resize();
    apply(t, true);
  }

  // ---------------------------------------------------------------- the state at sequence time t
  let lastT = -1;
  function apply(tt, force = false) {
    if (!force && tt === lastT) return;
    lastT = tt;
    t = tt;
    const st = stageAt(tt);
    const seq = tt > 0;
    root.classList.toggle('is-seq', seq && st.stand < 1);
    root.classList.toggle('is-home', seq && st.stand >= 1);
    // the word glides up and docks; the Devanagari and the cue fade
    word.style.transform = st.word ? `translate3d(0, ${(dock.y * st.word).toFixed(2)}px, 0) scale(${lerp(1, dock.s, st.word).toFixed(4)})` : '';
    if (introDone) {
      deva.style.opacity = st.copy.toFixed(3);
      cue.style.opacity = st.copy.toFixed(3);
    }
    arc?.set(st.split);
    // the photo bottle
    let pose = null;
    if (Lb) {
      // the slot once the word has docked (the word scales about its centre)
      const s = dock.s, sx = slot.x + slot.w / 2, sy = slot.y + slot.h / 2;
      const home = { w: slot.w * s, h: slot.h * s, x: wordBox.cx + (sx - wordBox.cx) * s - slot.w * s / 2, y: wordBox.cy + dock.y + (sy - wordBox.cy) * s - slot.h * s / 2 };
      pose = bottlePose(tt, slot, Lb, view.w, view.h, home);
      const k = pose.h / pose.H;
      const W = pose.H * (Lb.w / Lb.h);
      pb.style.width = `${W.toFixed(1)}px`;
      pb.style.height = `${pose.H.toFixed(1)}px`;
      pb.style.transform = `translate3d(${(pose.cx - W / 2).toFixed(2)}px, ${(pose.cy - pose.H / 2).toFixed(2)}px, 0) rotate(${pose.rot.toFixed(4)}rad) scale(${k.toFixed(4)})`;
      pb.style.setProperty('--cool', st.lift.toFixed(3));
      pb.style.setProperty('--stand', st.stand.toFixed(3));
    }
    const bottle = pose ? { lip: pose.lip, tilt: -pose.rot } : null;
    stage.setSequence(tt, bottle);
    const wordY = wordBox.cy + dock.y * st.word;
    stage.setMarks({ word: [wordBox.cx, wordY], wordW: wordBox.w * lerp(1, dock.s, st.word), glass: (() => { const g = glassRect(view.w, view.h); return [g.cx, g.base - g.h / 2]; })() });
    // the DOM glass: only while it is the glass in use (a slow WebGL start must never leave it over the real one)
    if (lite || (seq && needLite())) { const l = ensureLite(); l.show(needLite()); if (needLite()) l.set(tt, pose); }
  }

  // ---------------------------------------------------------------- intro: letters rise, the L glows, the bottle fades up
  let introTl = null;
  function intro() {
    document.documentElement.classList.add('hero-go'); // starts the CSS letter rise (if the gate had held it)
    stage.start();
    if (still) { root.classList.add('is-bottle', 'is-in', 'is-lset'); return; }
    const tl = gsap.timeline({ onComplete: () => { introDone = true; idlePreload(); } });
    introTl = tl;
    const items = arc ? arc.items.map((it) => it.a) : [];
    // centre outward
    const order = [2, 3, 1, 4, 0, 5].map((i) => items[i]).filter(Boolean);
    tl.add(() => root.classList.add('is-in'), 0)
      .fromTo(order, { opacity: 0, '--rise': '16px' }, { opacity: 1, '--rise': '0px', duration: 1.4, ease: 'power3.out', stagger: 0.09 }, 0.35)
      .fromTo(glow, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.9, ease: 'power2.out' }, 1.15)
      .add(() => root.classList.add('is-bottle'), 1.7) // the photo fades up with a light sweep (CSS)
      .to(glow, { opacity: 0.4, duration: 1.4, ease: 'power2.inOut' }, 2.4)
      .fromTo(deva, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out', clearProps: 'y' }, 1.5)
      .fromTo(cue, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power2.out' }, 2.6)
      .add(() => root.classList.add('is-lset'), 2.7); // the typographic L hands the slot to the bottle (after it is fully in)
  }
  function finishIntro() {
    if (introTl && introTl.progress() < 1) introTl.progress(1);
    introDone = true;
  }
  let preloaded = false;
  function idlePreload() {
    if (preloaded) return;
    preloaded = true;
    const go = () => { stage.preload(); if (needLite()) ensureLite().preload(); };
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 600);
  }

  // ---------------------------------------------------------------- the sequence (one gesture, once per visit)
  let state = playedBefore() ? 'played' : 'rest'; // rest | playing | holding | gliding | played
  let tween = null;
  let holdTimer = 0;
  const block = (e) => { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); };
  const blockKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); finish(true); return; }
    if (e.key === 'Tab') { finish(false); return; } // never trap focus: Tab releases the page at once
    if (SCROLL_KEYS.has(e.key)) block(e);
  };
  const onLink = (e) => {
    const a = e.target.closest?.('a[href]');
    if (a && a !== skip) finish(false); // nav and hash links: release, let the link do its work
  };
  let locked = false;
  function lock(on) {
    if (on === locked) return;
    locked = on;
    const m = on ? addEventListener : removeEventListener;
    m('wheel', block, { capture: true, passive: false });
    m('touchmove', block, { capture: true, passive: false });
    m('keydown', blockKey, { capture: true });
    m('click', onLink, { capture: true });
    document.documentElement.classList.toggle('hero-hold', on);
    if (on) lenis?.stop(); else lenis?.start();
  }

  function play() {
    if (state !== 'rest') return;
    finishIntro();
    state = 'playing';
    markPlayed();
    if (still) { // reduced motion: the composed still of the pour, no glide
      root.classList.add('is-still-pour');
      apply(T.end);
      state = 'played';
      restWhenAway(); // back at the top later: the bottle-L at rest, no pour still
      return;
    }
    lock(true);
    skip.hidden = false;
    gsap.fromTo(skip, { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 0.6 });
    const p = { t: 0 };
    tween = gsap.to(p, {
      t: T.end, duration: T.end * scale, ease: 'none',
      onUpdate: () => apply(p.t),
      onComplete: () => { state = 'holding'; holdTimer = setTimeout(() => glide(), T.hold * 1000 * scale); },
    });
  }
  /** skip (Esc, the Skip button): jump to the composed end; glide on unless released (Tab, links) */
  function finish(andGlide) {
    if (state !== 'playing' && state !== 'holding') return;
    tween?.kill(); tween = null;
    clearTimeout(holdTimer);
    apply(T.end);
    if (andGlide) glide();
    else release();
  }
  function glide() {
    if (state === 'gliding') return;
    state = 'gliding';
    skip.hidden = true;
    const target = document.getElementById('house');
    const done = () => release();
    if (scrollY > 0) { if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); else scrollTo(0, 0); } // the glide always starts from the top
    if (lenis && target) {
      lenis.start();
      lenis.scrollTo(target, { duration: 1.5, easing: (x) => 1 - Math.pow(1 - x, 4), lock: true, force: true, onComplete: done });
      setTimeout(done, 2400); // safety: never hold the page
    } else {
      target?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(done, 900);
    }
  }
  // calm(): resolves when no sequence is running, so heavy work elsewhere (a lazy section's WebGL context) never lands
  // inside the pour or the glide
  let calmWaiters = [];
  const busy = () => state === 'playing' || state === 'holding' || state === 'gliding';
  const calm = () => (busy() ? new Promise((r) => calmWaiters.push(r)) : Promise.resolve());
  function release() {
    if (state === 'played') return;
    state = 'played';
    const w = calmWaiters; calmWaiters = [];
    setTimeout(() => w.forEach((r) => r()), 400); // let the landing frames run first
    skip.hidden = true;
    lock(false);
    if (document.activeElement === skip) document.getElementById('house')?.focus?.({ preventScroll: true });
    restWhenAway();
  }
  // back at the top later, the hero is at rest again (the bottle-L, no pour)
  function restWhenAway() {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.intersectionRatio > 0.05) return; // (the glide lands with the hero's edge touching the top)
      io.disconnect();
      root.classList.remove('is-still-pour');
      apply(0, true);
    }, { threshold: [0, 0.05, 0.2] });
    io.observe(root);
  }
  skip.addEventListener('click', () => finish(true));

  // the gesture: a downward wheel, swipe or scroll key while the page is at the top
  const atTop = () => (lenis ? lenis.scroll : scrollY) < 4;
  const armed = () => state === 'rest' && atTop() && !document.documentElement.classList.contains('gate-lock');
  const onWheel = (e) => { if (armed() && e.deltaY > 0) { block(e); play(); } };
  let touchY = null;
  const onTouchStart = (e) => { touchY = e.touches.length === 1 ? e.touches[0].clientY : null; };
  const onTouchMove = (e) => {
    if (touchY == null || !armed() || e.touches.length > 1) return;
    // iOS stops letting the page cancel a touch once it has begun to scroll, so the FIRST move is cancelled while
    // the hero is armed (at the top, nothing is lost: the swipe is the gesture); the pour starts after 8 px
    block(e);
    if (touchY - (e.touches[0]?.clientY ?? touchY) > 8) { touchY = null; play(); }
  };
  const onKey = (e) => {
    if (!armed() || e.defaultPrevented || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.target.closest?.('button, a'))) { block(e); play(); }
  };
  // a scrollbar drag or anything else that moves the page first: no pour this time (never fight the visitor)
  const onScroll = () => { if (state === 'rest' && !atTop() && scrollY > innerHeight * 0.5) state = 'played'; };
  if (state === 'rest') {
    addEventListener('wheel', onWheel, { capture: true, passive: false });
    addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
    addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
    addEventListener('keydown', onKey, { capture: true });
    addEventListener('scroll', onScroll, { passive: true });
  }

  // ---------------------------------------------------------------- assets
  const assets = loadBottles().then((b) => {
    bottles = b;
    Lb = b['highlander-L'];
    pbImg.src = Lb.src;
    pbImg.width = Lb.w; pbImg.height = Lb.h;
    pb.style.setProperty('--mask', `url("${Lb.src}")`);
    arc = createArc(arcHost, b);
    if (!still) arc.items.forEach((it) => { it.a.style.opacity = '0'; });
    measure();
  });

  const onResize = () => measure();
  addEventListener('resize', onResize);
  document.fonts?.ready.then(() => measure());

  if (import.meta.env.DEV && new URLSearchParams(location.search).has('pourrender')) import('../fx/pour/render.js').then((m) => m.setupPourRender());
  if (import.meta.env.DEV) {
    window.__hero = { apply, play, seek(tt) { tween?.kill(); tween = null; clearTimeout(holdTimer); apply(tt); }, finish, get t() { return t; }, get state() { return state; }, stage, T, scale };
  }

  const timeout = new Promise((r) => setTimeout(r, 3500));
  // the letters start rising the moment the gate lets the hero through (CSS, no wait for the bottles)
  gateOpen.then(() => { document.documentElement.classList.add('hero-go'); assets.then(intro); });
  stage.ready.then(() => { if (needLite() && !lite) ensureLite(); lite?.show(needLite()); }); // WebGL settled without a context: the DOM glass takes over
  return {
    ready: Promise.race([Promise.all([assets, stage.ready]), timeout]).then(() => { if (liteTier || still) ensureLite(); }),
    resize() { measure(); },
    start() { stage.start(); },
    stop() { stage.stop(); },
    setProgress() {},
    calm,
    busy,
    dispose() {
      lock(false); tween?.kill(); clearTimeout(holdTimer);
      removeEventListener('wheel', onWheel, { capture: true });
      removeEventListener('touchstart', onTouchStart, { capture: true });
      removeEventListener('touchmove', onTouchMove, { capture: true });
      removeEventListener('keydown', onKey, { capture: true });
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onResize);
      stage.dispose(); lite?.dispose(); pb.remove(); skip.remove();
    },
  };
}
