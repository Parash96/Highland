// Hero section (owned by P1-gate-hero, rebuilt by p4-hero-pour).
//
// The word: HIGHLAND on one line, real HTML text (H-I-G-H and A-N-D), with the L as a slot that holds
// a typographic L and the bottle. The h1 keeps the plain text "Highland" (visually hidden) for screen
// readers and search; the visual word is aria-hidden. It paints at its final size from the first frame
// (pure CSS sizing), so it stays the LCP element.
//
// Intro (as the gate ring opens): the letters slam in, then the L turns into the bottle under a light sweep.
// Scroll: the hero pins for ~2.4 viewports and the bottle-L pours a whisky over ice (fx/pour). The moment the
// bottle leaves its slot a typographic L is already there (brass outline, filling to bone), so the word
// reads HIGHLAND at every scroll position, both ways. The pour pin replaces The House's pin.
import { gsap, ScrollTrigger } from '../lib/smooth.js';
import { reducedMotion, perfTier } from '../lib/env.js';
import { createStub } from '../lib/contract.js';
import { mountMistRidge } from '../fx/mistRidge.js';
import { mountPour } from '../fx/pour/index.js';
import { wordAt, LEAN } from '../fx/pour/timeline.js';
import { canUseWebGL } from '../three/renderer.js';
import { gateOpen } from './index.js';

export const PIN = 2.4; // viewports of scroll the pour takes
const BOTTLE_SRC = `${import.meta.env.BASE_URL}pour/bottle-l.webp`;
const roman = import.meta.env.DEV && new URLSearchParams(location.search).get('wm') === 'roman';

function buildWord(title) {
  title.innerHTML = `<span class="visually-hidden">Highland</span><span class="hw${roman ? ' hw--roman' : ''}" aria-hidden="true">`
    + '<span class="hw__clip"><i class="hw__seg">HIGH</i></span>'
    + '<span class="hw__clip hw__clip--slot"><span class="hw__slot">'
    + '<i class="hw__L">L</i><i class="hw__L hw__L--line">L</i>'
    + `<span class="hw__bottle"><span class="hw__lean"><img src="${BOTTLE_SRC}" alt="" decoding="async" draggable="false"><span class="hw__sheen"></span></span></span>`
    + '<span class="hw__foot"></span>'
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
  const scene = host ? mountMistRidge(host, { onFallback: () => pour?.fallBack(), onRestore: (ok) => pour?.restored(ok), noGL: rendering }) : createStub({ reveal() {} });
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
    const tl = gsap.timeline({ delay: 0.15, onComplete: () => { last = -1; if (pin) apply(pin.progress); } });
    introTl = tl;
    tl.fromTo([w.segs[0], w.L, w.segs[1]], { yPercent: 118, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 1.5, ease: 'expo.out', stagger: 0.06 }, 0)
      .fromTo(title, { scale: 1.035 }, { scale: 1, duration: 2.2, ease: 'expo.out', transformOrigin: '50% 50%' }, 0)
      .fromTo(kicker, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out' }, 0.35)
      // the L becomes the bottle: a light sweep crosses it as the glyph gives way
      .call(() => root.classList.add('is-bottle'), null, 1.45)
      .fromTo(deva, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.6, ease: 'power3.out' }, 1.2)
      .fromTo(line, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out' }, 1.5)
      .fromTo(cue, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power2.out' }, 2.0);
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
    if (p > 0.0005 && introTl?.isActive()) { introTl.progress(1); root.classList.add('is-bottle'); }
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
    scene.setProgress(p * 0.35); // a slow push through the mist while the whisky pours
  }

  const triggers = [];
  let pin = null;
  if (!still) {
    pin = ScrollTrigger.create({
      trigger: root, start: 'top top', end: () => `+=${Math.round(innerHeight * PIN)}`,
      pin: true, pinSpacing: true, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 10,
      onUpdate: (self) => apply(self.progress),
      onRefresh: (self) => { measureWord(); measureSlot(); last = -1; apply(self.progress); },
    });
    triggers.push(pin);
    // after the pin, the hero drifts away like any section
    if (import.meta.env.DEV) { window.__heroPin = (f) => pin.start + (pin.end - pin.start) * f; window.__pour = pour; }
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
    dispose() { triggers.forEach((t) => t?.kill()); pour.dispose(); scene.dispose(); },
  };
}
