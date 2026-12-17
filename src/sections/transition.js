// Page transition (owned by v2-sections): the pour-wipe. Leaving a page, a pour of amber whisky rises from the bottom of
// the screen and fills it (a living, wavering surface); the next page opens by draining that liquid away downward.
// Each half runs under 700 ms. Reduced motion: a plain fade. Safeguards kept from v1: a safety navigation timer, a
// bfcache reset, an arriving page covered before any module starts, and never covering the age gate on a deep link.
import { gsap } from '../lib/smooth.js';
import { reducedMotion } from '../lib/env.js';
import { createStub } from '../lib/contract.js';

const KEY = 'hd-wipe';
const NS = 'http://www.w3.org/2000/svg';
const FILL_S = 0.56;
const DRAIN_S = 0.64;
const store = {
  get() { try { return sessionStorage.getItem(KEY); } catch { return null; } },
  set(v) { try { sessionStorage.setItem(KEY, v); } catch { /* private mode */ } },
  clear() { try { sessionStorage.removeItem(KEY); } catch { /* private mode */ } },
};

let overlay = null;
let paint = null; // (level 0..1, phase) -> void
let leaving = false;
let arriving = null;

const gateOpen = () => !!document.querySelector('[data-gate]:not([hidden])');

/** The liquid: one wavering surface polygon over a deep amber body, plus a bright meniscus line. */
function build() {
  overlay?.remove();
  overlay = document.createElement('div');
  overlay.className = 'wipe';
  overlay.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('class', 'wipe__svg');
  svg.innerHTML = `<defs>
    <linearGradient id="wipe-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0b45a"/><stop offset=".18" stop-color="#d8892b"/><stop offset=".7" stop-color="#9a5516"/><stop offset="1" stop-color="#4d2a0b"/></linearGradient>
    <linearGradient id="wipe-sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff0c8" stop-opacity="0"/><stop offset=".5" stop-color="#fff0c8" stop-opacity=".85"/><stop offset="1" stop-color="#fff0c8" stop-opacity="0"/></linearGradient>
  </defs>
  <path class="wipe__body" fill="url(#wipe-body)"/>
  <path class="wipe__sheen" fill="none" stroke="url(#wipe-sheen)" stroke-width=".35" vector-effect="non-scaling-stroke"/>`;
  overlay.appendChild(svg);
  const body = svg.querySelector('.wipe__body');
  const sheen = svg.querySelector('.wipe__sheen');
  paint = (level, phase) => {
    const surf = 114 - 128 * level; // below the screen at 0, above it at 1
    const amp = 4.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, level))) + 0.4;
    let top = '';
    for (let i = 0; i <= 24; i++) {
      const x = i * 4.1667;
      const y = surf + amp * Math.sin(x * 0.085 + phase) + amp * 0.45 * Math.sin(x * 0.19 - phase * 1.3);
      top += `${i ? ' L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`;
    }
    sheen.setAttribute('d', top);
    body.setAttribute('d', `${top} L100,120 L0,120 Z`);
  };
  document.body.appendChild(overlay);
  return overlay;
}

const reveal = () => document.documentElement.classList.remove('hd-arriving');

export const transition = {
  /** @param {string} href @returns {Promise<void>} */
  leave(href) {
    if (leaving) return Promise.resolve();
    leaving = true;
    build();
    return new Promise((resolve) => {
      let went = false;
      const go = () => { if (went) return; went = true; store.set('1'); location.assign(href); resolve(); };
      const safety = setTimeout(go, 2000);
      const done = () => { clearTimeout(safety); go(); };
      if (reducedMotion) {
        overlay.classList.add('wipe--fade');
        gsap.fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none', onComplete: done });
        return;
      }
      const s = { p: 0, ph: 0 };
      paint(0, 0);
      gsap.to(s, { p: 1, ph: 5, duration: FILL_S, ease: 'power2.in', onUpdate: () => paint(s.p, s.ph), onComplete: () => { paint(1, s.ph); setTimeout(done, 40); } });
    });
  },
  /** Opens the wipe on the destination page. Resolves early so the page can start under the draining liquid. @returns {Promise<void>} */
  arrive() {
    if (arriving) return arriving;
    const slug = store.get();
    store.clear();
    if (!overlay && !slug) { reveal(); return (arriving = Promise.resolve()); }
    if (gateOpen()) { overlay?.remove(); overlay = null; reveal(); return (arriving = Promise.resolve()); } // never over the age gate
    if (!overlay) build();
    const el = overlay;
    const finish = () => { el.remove(); if (overlay === el) overlay = null; arriving = null; };
    arriving = new Promise((resolve) => {
      if (reducedMotion) {
        el.classList.add('wipe--fade');
        gsap.set(el, { opacity: 1 });
        reveal();
        gsap.to(el, { opacity: 0, duration: 0.24, ease: 'none', onComplete: finish });
        setTimeout(resolve, 100);
        return;
      }
      const s = { p: 1, ph: 5 };
      paint(1, 5);
      reveal(); // the css cover gives way to the identical svg liquid
      gsap.to(s, { p: 0, ph: 9, duration: DRAIN_S, ease: 'power2.out', delay: 0.05, onUpdate: () => paint(s.p, s.ph), onComplete: finish });
      setTimeout(resolve, 280);
    });
    return arriving;
  },
};

// internal page-to-page links (home <-> brand pages) pour; same-page anchors, new tabs and modified clicks do not
function onClick(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest?.('a[href]');
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return;
  const norm = (p) => p.replace(/index\.html$/, '').replace(/\/$/, '');
  if (norm(url.pathname) === norm(location.pathname)) return;
  if (!/^\/(?:brands\/[a-z-]+\.html)?$/.test(url.pathname.replace(/index\.html$/, ''))) return; // only home and brand pages
  e.preventDefault();
  transition.leave(url.pathname + url.search + url.hash);
}

export function initTransition() {
  // coming back through the bfcache must never show a stale wipe
  const onShow = (e) => {
    if (!e.persisted) return;
    leaving = false; arriving = null;
    overlay?.remove(); overlay = null;
    store.clear(); reveal();
  };
  window.addEventListener('pageshow', onShow);
  document.addEventListener('click', onClick);

  // an arriving page is covered at once (before any module starts), then arrive() opens it
  if (store.get() && !gateOpen()) {
    build();
    paint(1, 5);
    // the home page has no arrive() call in its bootstrap: open the wipe on load
    if (!document.body.dataset.brand) window.addEventListener('load', () => transition.arrive(), { once: true });
  } else {
    store.clear(); reveal();
  }
  return createStub({ dispose() { window.removeEventListener('pageshow', onShow); document.removeEventListener('click', onClick); } });
}
