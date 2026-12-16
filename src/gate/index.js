// The loader + age gate (owned by P1-gate-hero). gate.run() contract: resolves after "Yes", or at once
// when the answer is remembered.
//   first visit  the house emblem draws in with a progress ring while the page loads, then the
//                question appears; "Yes" opens the emblem's ring (a clip-path circle) onto the hero.
//   return       (answered "Yes" within 30 days) only a 1.2 s emblem flourish that never holds the
//                hero title: the title starts its slam at once, underneath.
//   no JS        the gate markup stays hidden and the page simply shows.
// The markup lives in index.html (#gate, hidden); this module enhances it rather than rebuilding it.
// Dev only: ?gate=off skips the gate, ?gate=reset forgets the answer.
import { gsap } from '../lib/smooth.js';
import { reducedMotion } from '../lib/env.js';
import { emblemSVG, drawEmblem } from '../art/emblems/index.js';

const KEY = 'hd-age-ok';
const TTL = 30 * 24 * 60 * 60 * 1000;
const COPY = {
  question: 'Are you 18 or older?',
  nepali: 'के तपाईं १८ वर्ष पुग्नुभएको छ?', // placeholder: needs a native speaker's review
  yes: 'Yes, I am',
  no: 'No',
  note: 'You must be of legal drinking age to enter. We remember your answer on this device for 30 days.',
  signature: 'Highland Distillery · Est. 1993',
  noTitle: 'Come back when you’re\u00a018.',
  noLine: 'Highland will keep.',
  responsible: 'Enjoy responsibly. Never drink and drive. Not for sale to persons under 18.',
  back: 'Go back',
};

const store = (() => { try { return window.localStorage; } catch { return null; } })();
function remembered() {
  try {
    const v = JSON.parse(store?.getItem(KEY) || 'null');
    return !!v && typeof v.t === 'number' && Date.now() - v.t < TTL;
  } catch { return false; }
}
function remember() { try { store?.setItem(KEY, JSON.stringify({ t: Date.now() })); } catch { /* private mode */ } }

const flag = import.meta.env.DEV ? new URLSearchParams(location.search).get('gate') : null;
if (flag === 'reset') { try { store?.removeItem(KEY); } catch { /* ignore */ } }
let gateEl = document.getElementById('gate');
/** Home has the #gate markup; brand pages (deep links) do not, so gate.run() builds it there. */
const onHome = !!gateEl;
/** 'off' | 'return' | 'ask' */
export const mode = flag === 'off' ? 'off' : remembered() ? 'return' : 'ask';
document.documentElement.dataset.gate = mode; // lifts the pre-paint ink cover (gate.css)

let openResolve;
/** Resolves when the hero should begin: as the ring opens (or at once when there is no gate). */
export const gateOpen = new Promise((r) => { openResolve = r; });
const announceOpen = () => { openResolve(); document.dispatchEvent(new CustomEvent('hd:gate-open')); };
if (mode === 'off' || (!onHome && mode === 'return')) announceOpen();

let runResolve;
const runPromise = new Promise((r) => { runResolve = r; });
let runCalled = null; // resolver: the page signalled everything is ready

export const gate = {
  mode,
  /** @returns {Promise<void>} */
  run() {
    if (mode !== 'ask') return Promise.resolve();
    if (!onHome && !gateEl) {
      // a deep link to a brand page: build the gate here, short loader, no hero hand-off
      gateEl = buildMarkup();
      runAsk(gateEl, { brand: true });
    }
    runCalled?.();
    return runPromise;
  },
};

// ------------------------------------------------------------------ shared helpers
/** The same markup index.html ships with (#gate), for pages that do not have it. */
function buildMarkup() {
  const root = document.createElement('div');
  root.id = 'gate';
  root.className = 'gate';
  root.dataset.gate = '';
  root.hidden = true;
  root.innerHTML = `<div class="gate__panel" role="dialog" aria-modal="true" aria-labelledby="gate-title" aria-describedby="gate-note">
    <div data-gate-emblem aria-hidden="true"></div><p class="label" data-gate-progress>Highland Distillery</p>
    <h2 id="gate-title">${COPY.question}</h2><p lang="ne" class="deva">${COPY.nepali}</p><p id="gate-note" class="mute">${COPY.note}</p>
    <div class="gate__actions"><button type="button" class="btn" data-gate-yes>${COPY.yes}</button><button type="button" class="btn" data-gate-no>${COPY.no}</button></div>
    <p class="mute" data-gate-denied hidden>${COPY.responsible}</p></div>`;
  document.body.prepend(root);
  return root;
}

const BACKGROUND = () => [...document.body.children].filter((el) => el !== gateEl && el.tagName !== 'SCRIPT');
function setInert(on) { BACKGROUND().forEach((el) => { el.inert = on; }); }
function lockScroll(on) {
  document.documentElement.classList.toggle('gate-lock', on);
  if (on) { history.scrollRestoration = 'manual'; window.scrollTo(0, 0); }
}
const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; };

/** The ring opens: the hero shows through a growing clip-path circle with a brass line on its edge. */
function openRing(emblemBox, { duration = 1.6, onOpen } = {}) {
  const hero = document.getElementById('hero');
  const [cx, cy, size] = center(emblemBox);
  const r0 = size * 0.4; // the emblem's outer ring (r 80 of 200)
  const rMax = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) + 8;
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ring.setAttribute('class', 'gate-ring');
  ring.setAttribute('aria-hidden', 'true');
  ring.innerHTML = `<circle cx="${cx}" cy="${cy}" r="${r0}"/><circle class="gate-ring__echo" cx="${cx}" cy="${cy}" r="${r0}"/>`;
  document.body.appendChild(ring);
  const [line, echo] = ring.children;
  hero.classList.add('is-opening');
  const state = { r: r0 };
  const clip = () => { hero.style.clipPath = `circle(${state.r.toFixed(1)}px at ${cx}px ${cy}px)`; };
  clip();
  const tl = gsap.timeline({
    onComplete() {
      hero.style.clipPath = '';
      hero.classList.remove('is-opening');
      ring.remove();
    },
  });
  tl.to(state, { r: rMax, duration, ease: 'power3.inOut', onUpdate() { clip(); line.setAttribute('r', state.r); } }, 0)
    .to(echo, { attr: { r: rMax * 0.82 }, duration: duration * 1.05, ease: 'power3.inOut' }, 0.06)
    .to(line, { opacity: 0, duration: duration * 0.45, ease: 'power2.in' }, duration * 0.55)
    .to(echo, { opacity: 0, duration: duration * 0.5, ease: 'power2.in' }, duration * 0.45)
    .call(() => onOpen?.(), null, duration * 0.12);
  return tl;
}

// ------------------------------------------------------------------ return visit: a 1.2 s flourish
function runFlourish(root) {
  if (reducedMotion) { announceOpen(); return; }
  root.hidden = false;
  root.classList.add('gate--flourish');
  root.setAttribute('aria-hidden', 'true');
  const panel = root.querySelector('.gate__panel');
  panel.removeAttribute('role');
  panel.removeAttribute('aria-modal');
  const box = root.querySelector('[data-gate-emblem]');
  box.innerHTML = emblemSVG('house', { title: false });
  const svg = box.querySelector('svg');
  // the title never waits for the flourish: it starts its slam right away, under the overlay
  announceOpen();
  const tl = gsap.timeline({ onComplete: () => { root.hidden = true; root.classList.remove('gate--flourish'); root.removeAttribute('aria-hidden'); } });
  tl.add(drawEmblem(gsap, svg, { duration: 0.75, ease: 'power2.out' }), 0)
    .to(svg.querySelectorAll('[data-d]:not(circle)'), { opacity: 0, duration: 0.25, ease: 'power2.in' }, 0.72)
    .call(() => {
      root.classList.add('is-open');
      openRing(box, { duration: 0.5 });
      gsap.to(root, { '--gate-bg': 0, duration: 0.35, ease: 'power2.out' });
    }, null, 0.72)
    .to(box, { scale: 1.12, opacity: 0, duration: 0.45, ease: 'power3.in' }, 0.75);
}

// ------------------------------------------------------------------ first visit: loader + question
function enhance(root) {
  const panel = root.querySelector('.gate__panel');
  panel.setAttribute('tabindex', '-1');
  root.setAttribute('data-lenis-prevent', '');
  const emblemBox = root.querySelector('[data-gate-emblem]');
  emblemBox.classList.add('gate__emblem');
  emblemBox.innerHTML = `${emblemSVG('house', { title: false })}
    <svg class="gate__progress" viewBox="0 0 240 240" aria-hidden="true"><circle class="gate__track" cx="120" cy="120" r="116"/><circle class="gate__arc" cx="120" cy="120" r="116" pathLength="1" transform="rotate(-90 120 120)"/></svg>`;

  const signature = root.querySelector('[data-gate-progress]');
  signature.className = 'gate__signature label';
  signature.innerHTML = `<img src="/brand/hd-logo.png" width="43" height="40" alt="Highland Distillery"><span>${COPY.signature}</span>`;
  signature.setAttribute('role', 'progressbar');
  signature.setAttribute('aria-label', 'Loading');
  signature.setAttribute('aria-valuemin', '0');
  signature.setAttribute('aria-valuemax', '100');

  const title = root.querySelector('#gate-title');
  title.textContent = COPY.question;
  title.className = 'gate__question';
  const deva = root.querySelector('.gate__panel > .deva');
  deva.textContent = COPY.nepali;
  deva.setAttribute('data-placeholder', '');
  deva.classList.add('gate__deva');
  const note = root.querySelector('#gate-note');
  note.textContent = COPY.note;
  note.className = 'gate__note';
  const actions = root.querySelector('.gate__actions');
  const yes = root.querySelector('[data-gate-yes]');
  const no = root.querySelector('[data-gate-no]');
  yes.textContent = COPY.yes;
  yes.classList.add('btn--solid');
  no.textContent = COPY.no;
  // the old "remembered" line is folded into the note
  [...panel.querySelectorAll(':scope > p.mute')].forEach((p) => { if (!p.hasAttribute('data-gate-denied')) p.remove(); });

  const ask = document.createElement('div');
  ask.className = 'gate__ask';
  ask.append(title, deva, actions, note);

  const denied = root.querySelector('[data-gate-denied]');
  const card = document.createElement('div');
  card.className = 'gate__no';
  card.hidden = true;
  card.tabIndex = 0;
  card.setAttribute('role', 'group');
  card.setAttribute('aria-labelledby', 'gate-no-title');
  card.innerHTML = `<p id="gate-no-title" class="gate__no-title">${COPY.noTitle}<br><em>${COPY.noLine}</em></p>`;
  denied.hidden = false;
  denied.textContent = COPY.responsible;
  denied.className = 'gate__responsible';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'btn gate__back';
  back.textContent = COPY.back;
  card.append(denied, back);

  panel.append(signature, ask, card);
  return { panel, emblemBox, svg: emblemBox.querySelector('.emblem'), arc: emblemBox.querySelector('.gate__arc'), signature, ask, card, yes, no, back, title };
}

function trapFocus(root, panel) {
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return; } // Esc does nothing
    if (e.key !== 'Tab') return;
    const items = [...panel.querySelectorAll('button, [href], [tabindex="0"]')].filter((el) => !el.closest('[hidden]') && el.offsetParent !== null);
    if (!items.length) { e.preventDefault(); panel.focus(); return; }
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}

function runAsk(root, { brand = false } = {}) {
  root.hidden = false;
  root.classList.add('gate--ask', 'is-loading');
  lockScroll(true);
  setInert(true);
  const ui = enhance(root);
  trapFocus(root, ui.panel);
  ui.panel.focus({ preventScroll: true });

  // ---- loader: the emblem draws while the page loads; the ring is the progress stroke
  const prog = { v: 0 };
  const setProg = () => {
    ui.arc.style.strokeDashoffset = String(1 - prog.v);
    if (ui.signature.getAttribute('role') === 'progressbar') ui.signature.setAttribute('aria-valuenow', String(Math.round(prog.v * 100)));
  };
  let draw;
  if (reducedMotion) {
    prog.v = 0.2; setProg();
  } else {
    draw = drawEmblem(gsap, ui.svg, { duration: brand ? 1.4 : 2.6, ease: 'power2.inOut' });
    gsap.from(ui.signature, { opacity: 0, y: 8, duration: 1.2, ease: 'power3.out', delay: 0.6 });
    // creep toward 90% until the page says it is ready
    gsap.to(prog, { v: 0.9, duration: 4, ease: 'power2.out', onUpdate: setProg });
  }
  const minTime = new Promise((r) => setTimeout(r, reducedMotion ? 0 : brand ? 1300 : 2300));
  const pageReady = new Promise((r) => { runCalled = r; });
  const fontsReady = document.fonts?.ready ?? Promise.resolve();
  const loadCap = new Promise((r) => setTimeout(r, 9000)); // never hold the visitor longer than this

  Promise.all([minTime, Promise.race([Promise.all([pageReady, fontsReady]), loadCap])]).then(() => {
    gsap.killTweensOf(prog);
    gsap.to(prog, { v: 1, duration: reducedMotion ? 0 : 0.6, ease: 'power2.inOut', onUpdate: setProg, onComplete: setProg });
    draw?.progress(1);
    showQuestion(root, ui);
  });

  ui.yes.addEventListener('click', () => onYes(root, ui, { brand }));
  ui.no.addEventListener('click', () => showNo(ui));
  ui.back.addEventListener('click', () => hideNo(ui));
}

function showQuestion(root, ui) {
  ui.signature.removeAttribute('role');
  ['aria-label', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow'].forEach((a) => ui.signature.removeAttribute(a));
  // FLIP the emblem from its centred loading spot into the composed panel
  const before = ui.emblemBox.getBoundingClientRect();
  root.classList.remove('is-loading');
  root.classList.add('is-asking');
  const after = ui.emblemBox.getBoundingClientRect();
  if (reducedMotion) return;
  const dy = before.top + before.height / 2 - (after.top + after.height / 2);
  const s = before.width / after.width;
  const tl = gsap.timeline();
  tl.fromTo(ui.emblemBox, { y: dy, scale: s }, { y: 0, scale: 1, duration: 1.3, ease: 'expo.inOut' }, 0)
    .fromTo(ui.signature, { y: dy * 0.6 }, { y: 0, duration: 1.3, ease: 'expo.inOut' }, 0)
    .fromTo(ui.emblemBox.querySelector('.gate__progress'), { opacity: 1 }, { opacity: 0.35, duration: 1.2, ease: 'power2.out' }, 0.5)
    .from(ui.ask.children, { opacity: 0, y: 18, duration: 1.1, ease: 'power3.out', stagger: 0.09 }, 0.55);
}

function showNo(ui) {
  const swap = () => {
    ui.ask.hidden = true;
    ui.card.hidden = false;
    ui.card.focus({ preventScroll: true });
    if (!reducedMotion) gsap.fromTo(ui.card.children, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 });
  };
  if (reducedMotion) return swap();
  gsap.to(ui.ask, { opacity: 0, y: -10, duration: 0.35, ease: 'power2.in', onComplete: () => { gsap.set(ui.ask, { clearProps: 'opacity,transform' }); swap(); } });
}

function hideNo(ui) {
  ui.card.hidden = true;
  ui.ask.hidden = false;
  ui.yes.focus({ preventScroll: true });
  if (!reducedMotion) gsap.from(ui.ask.children, { opacity: 0, y: 12, duration: 0.8, ease: 'power3.out', stagger: 0.06 });
}

function onYes(root, ui, { brand = false } = {}) {
  if (root.classList.contains('is-leaving')) return;
  remember();
  root.classList.add('is-leaving');
  setInert(false);
  ui.panel.removeAttribute('aria-modal');
  const finish = () => {
    root.hidden = true;
    root.style.opacity = '';
    root.classList.remove('gate--ask', 'is-asking', 'is-leaving', 'is-open');
    lockScroll(false);
    document.activeElement?.blur?.();
    runResolve();
  };
  if (reducedMotion) { announceOpen(); finish(); return; }
  const strokes = ui.svg.querySelectorAll('[data-d]:not(circle)');
  const tl = gsap.timeline({ onComplete: finish });
  tl.to([...ui.ask.children].reverse(), { opacity: 0, y: 12, duration: 0.45, ease: 'power2.in', stagger: 0.05 }, 0)
    .to(ui.signature, { opacity: 0, duration: 0.4, ease: 'power2.in' }, 0)
    .to(ui.emblemBox.querySelector('.gate__progress'), { opacity: 0, duration: 0.4 }, 0)
    .to(strokes, { strokeDashoffset: 1, opacity: 0, duration: 0.7, ease: 'power2.inOut', stagger: { each: 0.01, from: 'end' } }, 0.05)
    .to(ui.emblemBox, { scale: 1.06, duration: 0.8, ease: 'power3.inOut' }, 0.1);
  if (brand) {
    // brand pages: the ring swells and the gate dissolves onto the page (its own arrive transition follows)
    tl.to(ui.emblemBox, { scale: 2.4, opacity: 0, duration: 0.9, ease: 'power3.in' }, 0.6)
      .to(root, { opacity: 0, duration: 0.7, ease: 'power2.inOut' }, 0.95)
      .call(announceOpen, null, 0.95);
    return;
  }
  tl.call(() => {
      root.classList.add('is-open');
      ui.emblemBox.style.visibility = 'hidden';
      openRing(ui.emblemBox, { duration: 1.6, onOpen: announceOpen });
    }, null, 0.78)
    .to({}, { duration: 1.6 }, 0.78);
}

/** Gate module init (same contract as every module). */
export function initGate(root = gateEl) {
  const noop = () => {};
  if (!onHome && mode !== 'off') announceOpen(); // no hero to hand off to
  else if (root && mode === 'return') runFlourish(root);
  else if (root && mode === 'ask') runAsk(root);
  return { ready: Promise.resolve(), resize: noop, start: noop, stop: noop, setProgress: noop, dispose: noop };
}
