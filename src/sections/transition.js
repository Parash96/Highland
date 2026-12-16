// Page transition (owned by P1-sections): a clip-path wipe in the brand tint carrying the bottle silhouette.
// leave(href, slug) wipes up from the bottom, remembers the brand, then navigates.
// arrive() reverses it on the next page (continues upward). Skipped under reduced motion.
import { gsap } from '../lib/smooth.js';
import { reducedMotion } from '../lib/env.js';
import { createStub } from '../lib/contract.js';
import { bySlug } from '../data/brands.js';
import { bottleProfiles } from '../three/bottleProfiles.js';

const KEY = 'hd-wipe';
const NS = 'http://www.w3.org/2000/svg';
const store = {
  get() { try { return sessionStorage.getItem(KEY); } catch { return null; } },
  set(v) { try { sessionStorage.setItem(KEY, v); } catch { /* private mode */ } },
  clear() { try { sessionStorage.removeItem(KEY); } catch { /* private mode */ } },
};

let overlay = null;
let silhouette = null;
let leaving = false;

const slugFromHref = (href) => (String(href).match(/\/brands\/([a-z-]+)\.html/) || [])[1];

/** The same lathe outline the bottle stub draws, as one closed path. */
function silhouetteSvg(slug) {
  const profile = bottleProfiles[slug];
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'wipe__bottle');
  svg.setAttribute('aria-hidden', 'true');
  if (!profile) return svg;
  const s = 60;
  const w = 160;
  const h = profile.height * s + 20;
  const cx = w / 2;
  const base = h - 10;
  const outline = profile.lathe.slice(1);
  const pts = [
    ...outline.map(([r, y]) => [cx + r * s, base - y * s]),
    ...[...outline].reverse().map(([r, y]) => [cx - r * s, base - y * s]),
  ];
  const d = `M${pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' L')} Z`;
  const capTop = base - (profile.neck.y1 + profile.cap.height) * s;
  const capW = profile.cap.radius * 2 * s;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = `<path d="${d}" fill="#0f0f10" fill-opacity=".88" stroke="#ede8df" stroke-opacity=".7" stroke-width="1.2" stroke-linejoin="round"/>
    <rect x="${(cx - capW / 2).toFixed(1)}" y="${capTop.toFixed(1)}" width="${capW.toFixed(1)}" height="${(profile.cap.height * s).toFixed(1)}" rx="3" fill="#0f0f10" fill-opacity=".88" stroke="#ede8df" stroke-opacity=".7" stroke-width="1.2"/>`;
  return svg;
}

function build(slug) {
  overlay?.remove();
  const brand = bySlug[slug];
  overlay = document.createElement('div');
  overlay.className = 'wipe';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.setProperty('--wipe', brand?.tint || '#B39562');
  silhouette = silhouetteSvg(slug);
  const line = document.createElement('span');
  line.className = 'wipe__line';
  overlay.append(silhouette, line);
  document.body.appendChild(overlay);
  return overlay;
}

export const transition = {
  /** @param {string} href @param {string} [slug] brand whose tint and bottle the wipe carries @returns {Promise<void>} */
  leave(href, slug) {
    const target = slug || slugFromHref(href);
    if (reducedMotion || leaving || !target || !bySlug[target]) { location.assign(href); return Promise.resolve(); }
    leaving = true;
    build(target);
    return new Promise((resolve) => {
      let went = false;
      const go = () => { if (went) return; went = true; store.set(target); location.assign(href); resolve(); };
      const safety = setTimeout(go, 2600);
      gsap.timeline({ onComplete: () => { clearTimeout(safety); go(); } })
        .fromTo(overlay, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95, ease: 'expo.inOut' })
        .fromTo(silhouette, { yPercent: 14, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: 'power3.out' }, 0.3)
        .to({}, { duration: 0.12 });
    });
  },
  /** Opens the wipe on the destination page. Resolves early so the page can start under the opening wipe. @returns {Promise<void>} */
  arrive() {
    const slug = store.get();
    store.clear();
    if (!overlay && !slug) return Promise.resolve();
    if (!overlay) build(slug);
    if (reducedMotion) { overlay.remove(); overlay = null; document.documentElement.classList.remove('hd-arriving'); return Promise.resolve(); }
    const el = overlay;
    return new Promise((resolve) => {
      gsap.timeline({ onComplete: () => { el.remove(); if (overlay === el) overlay = null; } })
        .set(el, { clipPath: 'inset(0% 0% 0% 0%)' })
        .call(() => document.documentElement.classList.remove('hd-arriving'), null, 0)
        .to(silhouette, { yPercent: -10, opacity: 0, duration: 0.55, ease: 'power3.in' }, 0.12)
        .to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.95, ease: 'expo.inOut' }, 0.25)
        .call(resolve, null, 0.6);
    });
  },
};

export function initTransition() {
  // coming back through the bfcache must never show a stale wipe
  const onShow = (e) => {
    if (!e.persisted) return;
    leaving = false;
    overlay?.remove();
    overlay = null;
    store.clear();
    document.documentElement.classList.remove('hd-arriving');
  };
  window.addEventListener('pageshow', onShow);

  // an arriving page is covered at once (before any module starts), then arrive() opens it.
  const slug = store.get();
  if (slug && bySlug[slug] && !reducedMotion) {
    build(slug);
    gsap.set(overlay, { clipPath: 'inset(0% 0% 0% 0%)' });
    // the home page has no arrive() call in its bootstrap: open the wipe on load
    if (!document.body.dataset.brand) window.addEventListener('load', () => transition.arrive(), { once: true });
  } else {
    store.clear();
  }
  return createStub({ dispose() { window.removeEventListener('pageshow', onShow); } });
}
