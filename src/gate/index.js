// The loader + age gate (v2-front). gate.run() contract: resolves after "Yes", or at once when the visitor
// already answered "Yes" in this browser session.
//   first visit  the official HD logo on black with a thin gold progress line while the page loads; then the logo
//                settles into the gate (Santioni layout): the question, Yes/No pills, the Nepali line, a legal note.
//   "Yes"        remembered in sessionStorage for this browser session; the gate fades onto the hero.
//   "No"         a respectful under-age message, and nothing else: no way back to "Yes" in this session.
//   return       (already answered in this session) no loader, no gate: the hero starts at once (its LCP).
//   no JS        the gate markup stays hidden and the page simply shows.
// Every page asks, deep links included: brand pages build the same markup here (buildMarkup).
// Dev only: ?gate=off skips the gate, ?gate=reset forgets the answer.
import { gsap } from '../lib/smooth.js';
import { reducedMotion } from '../lib/env.js';

/** sessionStorage key. Tests seed it with 'yes' (any value other than 'no' counts as yes). */
export const GATE_KEY = 'hd-age-ok';
const LOGO = `${import.meta.env.BASE_URL}brand/hd-logo.png`;
export const COPY = {
  question: 'Are you of legal drinking age?',
  // placeholder translation of the question above: needs a native speaker's review before going live
  nepali: 'के तपाईं मदिरा सेवन गर्न कानुनले तोकेको उमेर पुग्नुभएको छ?',
  yes: 'Yes',
  no: 'No',
  note: 'You must be 18 or over, the legal drinking age in Nepal, to enter. Please enjoy responsibly.',
  noTitle: 'Thank you for being honest.',
  noLine: 'Highland is made for adults of legal drinking age. We look forward to welcoming you when you turn 18.',
};

const store = (() => { try { return window.sessionStorage; } catch { return null; } })();
const read = () => { try { return store?.getItem(GATE_KEY); } catch { return null; } };
const write = (v) => { try { store?.setItem(GATE_KEY, v); } catch { /* private mode: asked again next page */ } };

const flag = import.meta.env.DEV ? new URLSearchParams(location.search).get('gate') : null;
if (flag === 'reset') { try { store?.removeItem(GATE_KEY); } catch { /* ignore */ } }
const answer = read();
let gateEl = document.getElementById('gate');
/** Home ships the #gate markup; brand pages (deep links) do not, so gate.run() builds it there. */
const onHome = !!gateEl;
/** 'off' | 'return' | 'ask' | 'denied' */
export const mode = flag === 'off' ? 'off' : answer === 'no' ? 'denied' : answer ? 'return' : 'ask';
document.documentElement.dataset.gate = mode; // lifts the pre-paint ink cover (gate.css)

let openResolve;
/** Resolves when the hero should begin: as the gate leaves (or at once when there is no gate). */
export const gateOpen = new Promise((r) => { openResolve = r; });
const announceOpen = () => { openResolve(); document.dispatchEvent(new CustomEvent('hd:gate-open')); };
if (mode === 'off' || mode === 'return') announceOpen();

let runResolve;
const runPromise = new Promise((r) => { runResolve = r; });
let pageReadyResolve = null;
const pageReady = new Promise((r) => { pageReadyResolve = r; });

export const gate = {
  mode,
  /** @returns {Promise<void>} */
  run() {
    if (mode === 'off' || mode === 'return') return Promise.resolve();
    if (!gateEl) { gateEl = buildMarkup(); start(gateEl); }
    pageReadyResolve();
    return runPromise; // never resolves for 'denied': the page stays behind the message
  },
};

// ------------------------------------------------------------------ markup
/** The same markup index.html ships with (#gate), for pages that do not have it. */
export function gateMarkup() {
  return `<div class="gate__panel" role="dialog" aria-modal="true" aria-labelledby="gate-title" aria-describedby="gate-note" tabindex="-1">
    <div class="gate__mark"><img class="gate__logo" src="${LOGO}" width="1396" height="1301" alt="Highland Distillery">
      <span class="gate__progress" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></span></div>
    <div class="gate__ask" data-gate-ask>
      <h2 id="gate-title" class="gate__question">${COPY.question}</h2>
      <div class="gate__actions">
        <button type="button" class="gate__pill gate__pill--yes" data-gate-yes>${COPY.yes}</button>
        <button type="button" class="gate__pill" data-gate-no>${COPY.no}</button>
      </div>
      <p class="gate__deva" lang="ne" data-placeholder>${COPY.nepali}</p>
      <p id="gate-note" class="gate__note">${COPY.note}</p>
    </div>
    <div class="gate__denied" data-gate-denied hidden tabindex="-1" role="group" aria-labelledby="gate-no-title">
      <h2 id="gate-no-title" class="gate__question">${COPY.noTitle}</h2>
      <p class="gate__line">${COPY.noLine}</p>
    </div>
  </div>`;
}
function buildMarkup() {
  const root = document.createElement('div');
  root.id = 'gate';
  root.className = 'gate';
  root.dataset.gate = '';
  root.hidden = true;
  root.innerHTML = gateMarkup();
  document.body.prepend(root);
  return root;
}

// ------------------------------------------------------------------ behaviour
const BACKGROUND = () => [...document.body.children].filter((el) => el !== gateEl && el.tagName !== 'SCRIPT');
function setInert(on) { BACKGROUND().forEach((el) => { el.inert = on; }); }
function lockScroll(on) {
  document.documentElement.classList.toggle('gate-lock', on);
  if (on) { history.scrollRestoration = 'manual'; window.scrollTo(0, 0); }
}

function trapFocus(root, panel) {
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return; } // the question cannot be dismissed
    if (e.key !== 'Tab') return;
    const items = [...panel.querySelectorAll('button')].filter((el) => !el.closest('[hidden]'));
    if (!items.length) { e.preventDefault(); return; }
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement) || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}

function ui(root) {
  const q = (s) => root.querySelector(s);
  return {
    panel: q('.gate__panel'), mark: q('.gate__mark'), logo: q('.gate__logo'), progress: q('.gate__progress'), bar: q('.gate__progress i'),
    ask: q('[data-gate-ask]'), denied: q('[data-gate-denied]'), yes: q('[data-gate-yes]'), no: q('[data-gate-no]'),
  };
}

function start(root) {
  root.hidden = false;
  root.classList.add('gate--on');
  root.setAttribute('data-lenis-prevent', '');
  lockScroll(true);
  setInert(true);
  const u = ui(root);
  trapFocus(root, u.panel);
  u.panel.focus({ preventScroll: true });
  if (mode === 'denied') { showDenied(root, u, true); return; }

  root.classList.add('is-loading');
  // ---- loader: the logo on black, a thin gold line that fills while the page loads
  const prog = { v: 0 };
  const setProg = () => {
    u.bar.style.transform = `scaleX(${prog.v.toFixed(4)})`;
    u.progress.setAttribute('aria-valuenow', String(Math.round(prog.v * 100)));
  };
  if (!reducedMotion) {
    gsap.fromTo(u.logo, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 1.2, ease: 'power2.out' });
    gsap.to(prog, { v: 0.86, duration: 3.2, ease: 'power2.out', onUpdate: setProg });
  } else { prog.v = 0.3; setProg(); }
  const minTime = new Promise((r) => setTimeout(r, reducedMotion ? 0 : onHome ? 1600 : 1000));
  const fontsReady = document.fonts?.ready ?? Promise.resolve();
  const loadCap = new Promise((r) => setTimeout(r, 8000)); // never hold the visitor longer than this
  Promise.all([minTime, Promise.race([Promise.all([pageReady, fontsReady]), loadCap])]).then(() => {
    gsap.killTweensOf(prog);
    gsap.to(prog, {
      v: 1, duration: reducedMotion ? 0 : 0.5, ease: 'power2.inOut', onUpdate: setProg,
      onComplete: () => { setProg(); showQuestion(root, u); },
    });
  });

  u.yes.addEventListener('click', () => onYes(root, u));
  u.no.addEventListener('click', () => { write('no'); showDenied(root, u); });
}

function showQuestion(root, u) {
  // FLIP: the logo moves from its centred loading spot up into the composed gate
  const before = u.mark.getBoundingClientRect();
  root.classList.remove('is-loading');
  root.classList.add('is-asking');
  u.progress.removeAttribute('role');
  ['aria-label', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow'].forEach((a) => u.progress.removeAttribute(a));
  const after = u.mark.getBoundingClientRect();
  if (reducedMotion) return;
  const dy = before.top + before.height / 2 - (after.top + after.height / 2);
  const s = before.width / Math.max(1, after.width);
  gsap.timeline()
    .fromTo(u.mark, { y: dy, scale: s }, { y: 0, scale: 1, duration: 1.2, ease: 'expo.inOut' }, 0)
    .to(u.progress, { opacity: 0, duration: 0.5, ease: 'power2.out' }, 0)
    .from(u.ask.children, { opacity: 0, y: 14, duration: 1, ease: 'power3.out', stagger: 0.08 }, 0.6);
}

function showDenied(root, u, instant = false) {
  root.classList.remove('is-loading');
  root.classList.add('is-asking', 'is-denied');
  const swap = () => {
    u.ask.remove(); // no way back to "Yes" in this session
    u.denied.hidden = false;
    u.denied.focus({ preventScroll: true });
    if (!reducedMotion && !instant) gsap.from(u.denied.children, { opacity: 0, y: 12, duration: 0.9, ease: 'power3.out', stagger: 0.1 });
  };
  if (reducedMotion || instant) { swap(); return; }
  gsap.to(u.ask, { opacity: 0, duration: 0.35, ease: 'power2.in', onComplete: swap });
}

function onYes(root, u) {
  if (root.classList.contains('is-leaving')) return;
  write('yes');
  root.classList.add('is-leaving');
  document.documentElement.classList.add('gate-passed'); // lifts the ink cover under the gate (gate.css)
  setInert(false);
  u.panel.removeAttribute('aria-modal');
  const finish = () => {
    root.hidden = true;
    root.classList.remove('gate--on', 'is-asking', 'is-leaving');
    root.style.opacity = '';
    lockScroll(false);
    document.activeElement?.blur?.();
    runResolve();
  };
  if (reducedMotion) { announceOpen(); finish(); return; }
  gsap.timeline({ onComplete: finish })
    .to([...u.ask.children].reverse(), { opacity: 0, y: -8, duration: 0.4, ease: 'power2.in', stagger: 0.04 }, 0)
    .to(u.mark, { opacity: 0, scale: 0.96, duration: 0.6, ease: 'power2.in' }, 0.1)
    .call(announceOpen, null, 0.45) // the hero's letters start rising under the fading black
    .to(root, { opacity: 0, duration: 0.8, ease: 'power2.inOut' }, 0.5);
}

/** Gate module init (same contract as every module). */
export function initGate(root = gateEl) {
  const noop = () => {};
  if (root && (mode === 'ask' || mode === 'denied')) start(root);
  return { ready: Promise.resolve(), resize: noop, start: noop, stop: noop, setProgress: noop, dispose: noop };
}
