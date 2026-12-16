// Hero section (owned by P1-gate-hero, rebuilt by p4-hero-pour).
//
// The word: HIGHLAND on one line, real HTML text (H-I-G-H and A-N-D), with the L as a slot that holds
// a typographic L and the bottle. The h1 keeps the plain text "Highland" (visually hidden) for screen
// readers and search; the visual word is aria-hidden. It paints at its final size from the first frame
// (pure CSS sizing), so it stays the LCP element.
//
// Intro (right after the gate, or on load when the gate is remembered): the letters are already painted; only
// the L changes. A line of light wipes down the glyph and the bottle takes its place above the line (~1.8 s),
// standing on the L's own foot stroke.
// Scroll: one gesture past the top plays the whole pour as a timed timeline (~4.4 s: the bottle lifts out of
// the word, tilts, pours over ice, rights itself and fades, the glass glows). Scrolling back up reverses it.
// The hero pins for about a viewport to hold the scene while it plays; wheel/touch/keys are held meanwhile.
// The moment the bottle leaves its slot a typographic L is already there (brass outline, filling to bone),
// so the word reads HIGHLAND at every moment, both ways. The pour pin replaces The House's pin.
// Backdrop: a real night photograph of the peaks and real cloud footage (fx/pour/stage.js).
import { gsap, ScrollTrigger } from '../lib/smooth.js';
import { reducedMotion, perfTier } from '../lib/env.js';
import { createStub } from '../lib/contract.js';
import { mountHeroStage } from '../fx/pour/stage.js';
import { mountPour } from '../fx/pour/index.js';
import { wordAt, LEAN } from '../fx/pour/timeline.js';
import { canUseWebGL } from '../three/renderer.js';
import { gateOpen } from './index.js';

export const PIN = 1.1; // viewports the hero stays pinned while the pour plays
const LIFT = 1.4, POUR = 3.0; // seconds: the bottle lifting out of the word (to p = 0.3), then the rest
const P_LIFT = 0.3;
const BOTTLE_SRC = `${import.meta.env.BASE_URL}pour/bottle-l.webp`;
const roman = import.meta.env.DEV && new URLSearchParams(location.search).get('wm') === 'roman';

function buildWord(title) {
  title.innerHTML = `<span class="visually-hidden">Highland</span><span class="hw${roman ? ' hw--roman' : ''}" aria-hidden="true">`
    + '<span class="hw__clip"><i class="hw__seg">HIGH</i></span>'
    + '<span class="hw__clip hw__clip--slot"><span class="hw__slot">'
    + '<i class="hw__L">L</i><i class="hw__L hw__L--line">L</i>'
    + `<span class="hw__bottle"><span class="hw__lean"><img src="${BOTTLE_SRC}" alt="" decoding="async" draggable="false"><span class="hw__sheen"></span></span></span>`
    + '<span class="hw__foot"></span><span class="hw__wipe"></span>'
    + '</span></span>'
    + '<span class="hw__clip"><i class="hw__seg">AND</i></span>'
    + '</span>';
  return {
    word: title.querySelector('.hw'),
    segs: [...title.querySelectorAll('.hw__seg')],
    slot: title.querySelector('.hw__slot'),
    L: title.querySelector('.hw__L:not(.hw__L--line)'),
    Lline: title.querySelector('.hw__L--line'),
    bottle: title.querySelector('.hw__bottle'),
    foot: title.querySelector('.hw__foot'),
    sheen: title.querySelector('.hw__sheen'),
    wipe: title.querySelector('.hw__wipe'),
  };
}

export function initHero(root = document.getElementById('hero')) {
  if (!root) return createStub();
  root.classList.add('hero--mist', 'hero--pour');
  const host = root.querySelector('[data-hero-scene]');
  const content = root.querySelector('.container');
  const title = root.querySelector('[data-hero-title]');
  const deva = root.querySelector('[data-hero-deva]');
  const line = root.querySelector('[data-hero-line]');
  const kicker = content?.querySelector(':scope > .label:not(.hero__scroll)');
  const cue = root.querySelector('.hero__scroll');
  if (cue && !cue.querySelector('.hero__cue')) {
    cue.insertAdjacentHTML('beforeend', '<span class="hero__cue" aria-hidden="true"></span>');
    root.appendChild(cue); // anchor the cue to the section's bottom edge, not the centred column
  }

  // take the title over from lib/slam.js (it queued a scroll trigger that would fire at load)
  ScrollTrigger.getAll().filter((st) => st.trigger === title).forEach((st) => st.kill());
  if (title) gsap.killTweensOf(title.querySelectorAll('i'));
  const w = title ? buildWord(title) : null;
  const still = reducedMotion || perfTier === 'reduced';
  if (still) root.classList.add('hero--still');

  const rendering = import.meta.env.DEV && new URLSearchParams(location.search).has('pourrender');
  const scene = host ? mountHeroStage(host, { still, onFallback: () => pour?.fallBack(), onRestore: (ok) => pour?.restored(ok), noGL: rendering }) : createStub({ reveal() {} });
  const pour = mountPour(root, { mist: scene, still, gl: !still && canUseWebGL() });
  const rest = [kicker, deva, line, cue].filter(Boolean);

  // ---------------------------------------------------------------- intro
  let introduced = false;
  let introTl = null;
  function intro() {
    if (introduced) return;
    introduced = true;
    scene.reveal?.();
    root.classList.add('is-in');
    if (!w) return;
    // reduced motion: the final still. The bottle stands beside the glass, so the word keeps its typographic L.
    if (still) return;
    const tl = gsap.timeline({ delay: 0.1, onComplete: () => { last = -1; apply(prog.p); } });
    introTl = tl;
    tl.fromTo(kicker, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out' }, 0.1)
      .add(morph(), 0.45)
      .fromTo(deva, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.6, ease: 'power3.out' }, 1.5)
      .fromTo(line, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out' }, 1.8)
      .fromTo(cue, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power2.out' }, 2.3);
  }

  // the L becomes the bottle: a line of light wipes down the glyph; above it the bottle, below it the L.
  // At the foot the glyph keeps its own foot stroke, which the bottle stands on (the CSS is-bottle state).
  function morph() {
    const k = { t: 0 };
    let g = null;
    const set = () => {
      if (!g) return;
      const y = g.y0 + (g.y1 - g.y0) * k.t;
      const footY = g.L.top + g.L.height * 0.78;
      const lt = Math.min(y, footY) - g.L.top;
      w.L.style.clipPath = `inset(${lt.toFixed(1)}px -0.2em -0.2em ${y >= footY ? '36%' : '-0.2em'})`;
      w.bottle.style.clipPath = `inset(-60% -120% ${Math.max(0, g.B.bottom - y).toFixed(1)}px -120%)`;
      w.wipe.style.top = `${(y - g.S.top).toFixed(1)}px`;
      w.wipe.style.opacity = String(Math.sin(Math.PI * Math.min(1, k.t * 1.08)) * 0.95);
    };
    return gsap.timeline()
      .call(() => {
        const prev = w.word.style.transform;
        w.word.style.transform = 'none';
        const L = w.L.getBoundingClientRect(), B = w.bottle.getBoundingClientRect(), S = w.slot.getBoundingClientRect();
        w.word.style.transform = prev;
        g = { L, B, S, y0: Math.min(L.top + L.height * 0.12, B.top) - 2, y1: B.bottom };
        w.L.style.transition = w.bottle.style.transition = 'none';
        w.bottle.style.opacity = '1';
        set();
      })
      .to(k, { t: 1, duration: 1.8, ease: 'power2.inOut', onUpdate: set })
      .call(() => {
        root.classList.add('is-bottle');
        for (const el of [w.L, w.bottle]) { el.style.clipPath = ''; el.style.transition = ''; }
        w.bottle.style.opacity = '';
        w.wipe.style.opacity = '0';
        g = null;
      });
  }
  if (!still) gsap.set(rest, { opacity: 0 });
  gateOpen.then(intro);

  // ---------------------------------------------------------------- the slot, for the 3D hand-off
  function measureSlot() {
    if (!w) return;
    const prev = w.word.style.transform;
    w.word.style.transform = 'none';
    const hr = root.getBoundingClientRect();
    const r = w.bottle.getBoundingClientRect();
    w.word.style.transform = prev;
    // the sprite leans about its foot: the bottle's middle sits sin(lean) * h/2 to the right of the box's
    const lean = roman ? 0 : LEAN;
    const dx = -Math.sin(lean) * r.height / 2, dy = (1 - Math.cos(lean)) * r.height / 2;
    pour.setSlot({ x: r.left - hr.left + dx, y: r.top - hr.top + dy, w: r.width, h: r.height, lean });
  }

  // ---------------------------------------------------------------- scroll: the pour
  let wordTarget = { y: 0, s: 1 };
  function measureWord() {
    if (!w) return;
    const prev = w.word.style.transform;
    w.word.style.transform = 'none';
    const r = w.word.getBoundingClientRect();
    const hr = root.getBoundingClientRect();
    w.word.style.transform = prev;
    const vw = innerWidth, vh = innerHeight;
    const portrait = vw / vh < 1;
    // the word settles above the glass, like the name over a serve
    const s = Math.min(portrait ? 0.62 : 0.4, (vw * (portrait ? 0.84 : 0.5)) / r.width);
    const cy = r.top - hr.top + r.height / 2;
    const ty = (portrait ? 0.17 : 0.12) * vh + 18;
    wordTarget = { y: ty - cy, s };
  }

  let last = -1;
  function apply(p) {
    if (!w || p === last) return;
    last = p;
    // scrolling during the intro: the intro lands at once, then the scroll owns the word and the copy
    if (p > 0.0005 && introTl && introTl.progress() < 1) { introTl.progress(1); root.classList.add('is-bottle'); }
    const st = wordAt(p);
    // the bottle leaves the slot: the typographic L is there in the same frame
    root.classList.toggle('is-pouring', st.lShow > 0);
    w.Lline.style.opacity = String(st.lShow * (1 - st.lFill * 0.85));
    w.L.style.opacity = String(st.lShow ? st.lFill : '');
    if (!st.lShow) w.L.style.opacity = '';
    gsap.set(w.word, { y: wordTarget.y * st.move, scale: 1 + (wordTarget.s - 1) * st.move, transformOrigin: '50% 50%' });
    const c = st.copy;
    if (introduced) {
      gsap.set(kicker, { opacity: c, y: (1 - c) * -24 });
      gsap.set(deva, { opacity: c, y: (1 - c) * -18 });
      gsap.set(line, { opacity: c, y: (1 - c) * -14 });
      gsap.set(cue, { opacity: c });
    }
    pour.setProgress(p);
    scene.setProgress(p);
  }

  // ---------------------------------------------------------------- the pour: one gesture plays it all
  const prog = { p: 0 };
  let want = 0;
  let locked = false;
  let lockTimer = 0;
  const pourTl = gsap.timeline({
    paused: true,
    onUpdate: () => apply(prog.p),
    onComplete: unlock,
    onReverseComplete: unlock,
  })
    .to(prog, { p: P_LIFT, duration: LIFT, ease: 'sine.inOut' })
    .to(prog, { p: 1, duration: POUR, ease: 'none' });

  // scroll input waits while the pour plays: nothing jumps, and Lenis only finishes the glide it had
  const SCROLL_KEYS = new Set([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End']);
  const block = (e) => { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); };
  const blockKey = (e) => { if (SCROLL_KEYS.has(e.key)) block(e); };
  function lock() {
    if (locked) return;
    locked = true;
    addEventListener('wheel', block, { capture: true, passive: false });
    addEventListener('touchmove', block, { capture: true, passive: false });
    addEventListener('keydown', blockKey, { capture: true });
    document.documentElement.style.overflow = 'hidden';
    clearTimeout(lockTimer);
    lockTimer = setTimeout(unlock, (LIFT + POUR) * 1000 + 1200); // never hold the page longer than the pour
  }
  function unlock() {
    clearTimeout(lockTimer);
    if (!locked) return;
    locked = false;
    removeEventListener('wheel', block, { capture: true });
    removeEventListener('touchmove', block, { capture: true });
    removeEventListener('keydown', blockKey, { capture: true });
    document.documentElement.style.overflow = '';
  }
  function go(dir) {
    if (want === dir) return;
    want = dir;
    if (introTl && introTl.progress() < 1) introTl.progress(1);
    lock();
    if (dir) pourTl.timeScale(1).play();
    else pourTl.timeScale(1.35).reverse();
  }
  // jumps (deep links, nav anchors, a fling straight past): land on the end state, no lock
  function settle(v) {
    want = v;
    unlock();
    pourTl.pause().progress(v);
    apply(v);
  }

  const triggers = [];
  let pin = null;
  if (!still) {
    pin = ScrollTrigger.create({
      trigger: root, start: 'top top', end: () => `+=${Math.round(innerHeight * PIN)}`,
      pin: true, pinSpacing: true, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 10,
      onUpdate: (self) => {
        if (self.progress >= 1) return;
        const into = self.scroll() - self.start; // px past the top (the start can sit a hair below 0)
        if (self.direction > 0 && into > 6) go(1);
        else if (self.direction < 0 && self.progress < 0.97) go(0);
      },
      onLeave: () => { if (want !== 1 || locked) settle(1); },
      onLeaveBack: () => { if (want !== 0) settle(0); }, // a reverse already playing finishes on its own
      onRefresh: (self) => {
        measureWord(); measureSlot(); last = -1;
        if (!locked && self.progress >= 1) settle(1);
        else apply(prog.p);
      },
    });
    triggers.push(pin);
    if (import.meta.env.DEV) {
      window.__heroPin = (f) => pin.start + (pin.end - pin.start) * f;
      window.__pour = pour;
      // stills for screenshots: seek the pour to p without the gesture
      window.__pourSeek = (p) => { want = p > 0 ? 1 : 0; unlock(); pourTl.pause(); prog.p = p; last = -1; apply(p); };
      window.__pourTl = pourTl;
    }
  } else {
    pour.setProgress(1);
  }
  addEventListener('resize', () => { measureWord(); measureSlot(); });
  document.fonts?.ready.then(() => { measureWord(); measureSlot(); ScrollTrigger.refresh(); });

  if (rendering) {
    import('../fx/pour/render.js').then((m) => m.setupPourRender());
  }

  const timeout = new Promise((r) => setTimeout(r, 4000));
  return {
    ready: Promise.race([Promise.all([scene.ready, pour.ready]), timeout]).then(() => { measureSlot(); }),
    resize() { scene.resize(); pour.resize(); measureWord(); measureSlot(); },
    start() { scene.start(); pour.start(); intro(); },
    stop() { scene.stop(); pour.stop(); },
    setProgress(p) { apply(p); },
    dispose() { unlock(); pourTl.kill(); triggers.forEach((t) => t?.kill()); pour.dispose(); scene.dispose(); },
  };
}
