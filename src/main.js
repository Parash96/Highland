// Home bootstrap (unfrozen for p5-polish: lazy sections). Modules are wired here through their contracts. Three.js loads lazily (dynamic import) and only on the full tier.
import './styles/tokens.css';
import './styles/base.css';
import './styles/gate.css';
import './styles/hero.css';
import './styles/sections.css';
import './styles/brand.css';
import './styles/bottles.css';
import './styles/scenes.css';

import { perfTier } from './lib/env.js';
import { initSmooth, ScrollTrigger } from './lib/smooth.js';
import { initSlams } from './lib/slam.js';
import { initSplitFlap } from './lib/splitflap.js';
import { gate, initGate } from './gate/index.js';
import { initHero } from './hero/index.js';
import { initHouse } from './sections/house.js';
import { initRange } from './sections/range.js';
import { initRituals } from './sections/rituals.js';
import { initSince } from './sections/since.js';
import { initContact } from './sections/contact.js';
import { initTransition } from './sections/transition.js';
import { initNav } from './sections/nav.js';
import { initExtras } from './sections/extras.js'; // v2-sections owns extras.js

const lenis = initSmooth();
initSlams();
initSplitFlap();

// Gate, hero and house stay synchronous and in this order (the gate-to-hero hand-off depends on it).
// v2-front: the hero (src/hero) holds the page for its one-gesture pour and glides to The House through Lenis.
const hero = initHero({ lenis });
const modules = [
  initGate(),
  hero,
  initHouse(),
  initTransition(),
  initNav(),
  initExtras(),
];

// F2: the heavy sections (Range, Rituals, Since, Contact) are built lazily. Each one is initialised
// after first paint and idle, once it is within reach of the viewport (a generous margin, so the Range
// pin exists well before the visitor arrives), or at once when the URL hash targets it.
let started = false;
const LAZY = [
  { id: 'range', init: initRange, margin: '150%' },
  { id: 'rituals', init: initRituals, margin: '100%' },
  { id: 'since', init: initSince, margin: '100%' },
  { id: 'contact', init: initContact, margin: '100%' },
];
const pending = new Set(LAZY.map((l) => l.id));
let refreshT = 0;
let userMoved = false;
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((ev) => addEventListener(ev, () => { userMoved = true; }, { passive: true, once: true }));

/** Re-measure all triggers once the visitor is not inside a pin (never mid-pin, it would jump). */
function settleLayout() {
  clearTimeout(refreshT);
  refreshT = setTimeout(() => {
    const busy = ScrollTrigger.getAll().some((st) => st.pin && st.isActive);
    if (busy) { settleLayout(); return; }
    const run = () => {
      ScrollTrigger.sort(); ScrollTrigger.refresh(); lenis?.resize();
      // a deep link lands where the target sat before the sections above were built: put it back
      const target = hashTarget() && document.getElementById(hashTarget());
      if (target && !userMoved) { if (lenis) lenis.scrollTo(target, { immediate: true, force: true }); else target.scrollIntoView(); }
    };
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 1500 }); else run();
  }, 350);
}

function build(spec) {
  if (!pending.has(spec.id)) return;
  // v2-front: never inside the hero's pour or its glide to The House (the Range ring's WebGL context costs a long task)
  if (hero.busy?.()) { hero.calm().then(() => buildNow(spec)); return; }
  buildNow(spec);
}
function buildNow(spec) {
  if (!pending.delete(spec.id)) return;
  const root = document.getElementById(spec.id);
  if (!root) return;
  let m;
  try { m = spec.init(root); } catch (err) { console.warn(`Section ${spec.id} unavailable:`, err); return; }
  modules.push(m);
  if (started) Promise.resolve(m.ready).then(() => m.start());
  settleLayout();
}

const idle = (fn) => {
  const go = () => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 200));
  requestAnimationFrame(() => requestAnimationFrame(go)); // after the first paint
};

const hashTarget = () => (location.hash ? location.hash.slice(1) : '');
function watchLazy() {
  const byEl = new Map();
  const ios = LAZY.map((spec) => {
    const el = document.getElementById(spec.id);
    if (!el) { pending.delete(spec.id); return null; }
    const io = new IntersectionObserver((entries) => {
      // near the viewport, or already scrolled past (restored scroll position)
      if (entries.some((e) => e.isIntersecting || e.boundingClientRect.top < 0)) { io.disconnect(); build(spec); }
    }, { rootMargin: `${spec.margin} 0px` });
    io.observe(el);
    byEl.set(spec.id, io);
    return io;
  });
  // anything still pending once the visitor has been idle for a while is built in the background
  setTimeout(() => idle(() => LAZY.forEach((s) => { byEl.get(s.id)?.disconnect(); build(s); })), 12000);
}

// a hash that targets a lazy section is initialised immediately (its position must exist before the jump)
{
  const at = LAZY.findIndex((l) => l.id === hashTarget());
  if (at >= 0) LAZY.slice(0, at + 1).forEach(build); // the target and every lazy section above it, so offsets are final
}
addEventListener('hashchange', () => { const l = LAZY.find((s) => s.id === hashTarget()); if (l) build(l); });
idle(watchLazy);

let resizeT;
addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => modules.forEach((m) => m.resize()), 150);
});

document.documentElement.dataset.tierBoot = perfTier;

Promise.all(modules.map((m) => m.ready))
  .then(() => gate.run())
  .then(() => {
    started = true;
    modules.forEach((m) => m.start());
    document.documentElement.classList.add('is-ready');
  })
  .catch((err) => {
    console.warn('Startup issue, the static page stays usable:', err);
    document.documentElement.classList.add('is-ready');
  });
