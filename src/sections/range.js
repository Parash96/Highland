// The Range (owned by P1-sections). A pinned horizontal road with six bottle slots (GNR home/live.js pattern).
// - Road mode: scroll drives the track sideways; the slot nearest the centre is "focused": its bottle gets
//   setActive(true), a brand-tint glow fades in behind it and its caption lights up. Backdrop: ridgeParallax.
// - List mode: a plain vertical, tab-able list. Used under reduced motion, or on demand ("View as list").
// - Keyboard: focusing a slot scrolls the road to it. Clicking a slot runs transition.leave(href, slug).
import { gsap, ScrollTrigger } from '../lib/smooth.js';
import { reducedMotion, lite } from '../lib/env.js';
import { createStub } from '../lib/contract.js';
import { brands } from '../data/brands.js';
import { range as copy } from '../data/copy.js';
import { mountBottle } from '../three/bottle.js';
import { mountScene } from '../fx/index.js';
import { transition } from './transition.js';
import { h, clamp, lifecycle } from './util.js';

// glows are fills, so the darker tints get a lifted twin that still reads on ink
const GLOW = { yeti: '#4a6ee0', challenger: '#2f8f5d', highlander: '#2aa8e8' };
const pad = (n) => String(n).padStart(2, '0');

export function initRange(root = document.getElementById('range')) {
  if (!root) return createStub();

  // ---------------- build ----------------
  root.textContent = '';
  root.classList.add('range--js');

  const pin = h('div', 'range__pin');
  const sceneHost = h('div', 'scene range__scene');
  sceneHost.setAttribute('aria-hidden', 'true');
  const glows = h('div', 'range__glows');
  glows.setAttribute('aria-hidden', 'true');
  const glowEls = brands.map((b) => {
    const g = h('i', 'range__glow');
    g.style.setProperty('--glow', GLOW[b.slug] || b.tint);
    glows.appendChild(g);
    return g;
  });

  const head = h('div', 'container range__head');
  const titleBox = h('div', 'range__title');
  titleBox.append(h('p', 'label', copy.label));
  const title = h('h2', '', copy.heading);
  title.id = 'range-title';
  titleBox.appendChild(title);
  const side = h('div', 'range__side');
  const toggle = h('button', 'range__toggle label', 'View as list');
  toggle.type = 'button';
  toggle.setAttribute('aria-pressed', 'false');
  side.append(h('p', 'lede', copy.intro), toggle);
  head.append(titleBox, side);

  const viewport = h('div', 'range__viewport');
  const track = h('ol', 'range__track');
  track.setAttribute('aria-label', copy.heading);

  const items = brands.map((b, i) => {
    const li = h('li', 'range__item');
    li.dataset.brand = b.slug;
    li.dataset.index = String(i);
    const a = h('a', 'range__link');
    a.href = `/brands/${b.slug}.html`;
    a.dataset.brandLink = b.slug;
    a.setAttribute('aria-label', `${b.name}, ${b.category}${b.abv ? `, ${b.abv}%` : ''}. ${copy.cta}`); // F8: starts with the visible name
    const slot = h('div', 'range__bottle');
    slot.dataset.bottleSlot = b.slug;
    const cap = h('div', 'range__caption');
    const cat = h('p', 'range__cat', `${b.category}${b.abv ? ` · ${b.abv}%` : ''}`);
    const name = h('h3', 'range__name', b.name);
    const deva = h('p', 'range__deva deva', b.devanagari);
    deva.lang = 'ne';
    const myth = h('p', 'range__myth', b.myth.line);
    if (b.myth.placeholder) myth.dataset.placeholder = '';
    const cta = h('span', 'range__cta label', copy.cta);
    cap.append(cat, name, deva, myth, cta);
    a.append(slot, cap);
    li.appendChild(a);
    track.appendChild(li);
    return li;
  });
  viewport.appendChild(track);

  const hud = h('div', 'container range__hud');
  hud.setAttribute('aria-hidden', 'true');
  const count = h('p', 'range__count');
  const cur = h('b', '', '01');
  count.append(cur, ` / ${pad(brands.length)}`);
  const bar = h('div', 'range__bar');
  const fill = h('i', 'range__fill');
  bar.appendChild(fill);
  brands.forEach((_, i) => { const t = h('span', 'range__tick'); t.style.left = `${(i / (brands.length - 1)) * 100}%`; bar.appendChild(t); });
  const hint = h('p', 'range__hint label', 'Scroll to travel');
  hud.append(count, bar, hint);

  pin.append(sceneHost, glows, head, viewport, hud);
  root.appendChild(pin);

  // ---------------- mount bottles + scene ----------------
  const handles = brands.map((b, i) => mountBottle(items[i].querySelector('[data-bottle-slot]'), b.slug, { interactive: true, quality: lite ? 'lite' : 'full' }));
  const scene = mountScene(sceneHost, 'ridgeParallax');
  const live = lifecycle(root, [scene, ...handles]);

  // ---------------- focus + progress ----------------
  let active = -1;
  let mode = 'list';
  let tween = null;
  let ctx = null;

  function setActive(i) {
    if (i === active) return;
    active = i;
    items.forEach((it, k) => {
      it.classList.toggle('is-active', k === i);
      handles[k].setActive?.(k === i);
    });
    glowEls.forEach((g, k) => gsap.to(g, { opacity: k === i ? 1 : 0, duration: 1.1, ease: 'power3.out', overwrite: true }));
    cur.textContent = pad(i + 1);
  }

  function update(p) {
    const vr = viewport.getBoundingClientRect();
    const centre = vr.left + vr.width / 2;
    const rects = items.map((it) => it.getBoundingClientRect()); // read pass
    let best = 0;
    let bestD = Infinity;
    rects.forEach((r, i) => {
      const c = r.left + r.width / 2;
      const dist = Math.abs(c - centre);
      if (dist < bestD) { bestD = dist; best = i; }
      items[i].style.setProperty('--d', clamp(dist / (r.width * 1.3)).toFixed(3)); // write pass
      handles[i].setProgress(clamp(0.5 + (c - centre) / (vr.width * 2)));
    });
    gsap.set(fill, { scaleX: p });
    setActive(best);
    scene.setProgress(p);
  }

  const dist = () => Math.max(1, track.scrollWidth - viewport.clientWidth);

  function buildRoad() {
    mode = 'road';
    root.classList.add('is-road');
    root.classList.remove('is-list');
    toggle.setAttribute('aria-pressed', 'false');
    toggle.textContent = 'View as list';
    ctx = gsap.context(() => {
      tween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        onUpdate: () => { if (tween) update(tween.progress()); },
        scrollTrigger: {
          trigger: pin, start: 'top top', end: () => `+=${Math.round(dist() * 1.1)}`,
          pin: true, scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: -1, // after the hero pin
        },
      });
    }, root);
    update(0);
  }

  function destroyRoad() {
    ctx?.revert();
    ctx = null;
    tween = null;
    gsap.set(track, { clearProps: 'transform' });
    items.forEach((it) => it.style.removeProperty('--d'));
    glowEls.forEach((g) => gsap.set(g, { opacity: 0 }));
  }

  function buildList() {
    mode = 'list';
    root.classList.add('is-list');
    root.classList.remove('is-road');
    toggle.setAttribute('aria-pressed', 'true');
    toggle.textContent = 'View as road';
    active = -1;
    handles.forEach((hd) => hd.setActive?.(false));
    items.forEach((it) => it.classList.remove('is-active'));
  }

  function switchMode() {
    const top = root.getBoundingClientRect().top + window.scrollY;
    if (mode === 'road') { destroyRoad(); buildList(); } else buildRoad();
    requestAnimationFrame(() => { ScrollTrigger.refresh(); window.scrollTo(0, top); });
  }

  if (reducedMotion) { buildList(); toggle.hidden = true; } else { buildRoad(); }
  toggle.addEventListener('click', switchMode);

  // keyboard: bring the focused slot to the centre of the road
  const goTo = (i) => {
    const st = tween?.scrollTrigger;
    if (!st) return;
    const it = items[i];
    const target = it.offsetLeft + it.offsetWidth / 2 - viewport.clientWidth / 2;
    const p = clamp(target / dist());
    window.scrollTo(0, st.start + p * (st.end - st.start));
  };
  track.addEventListener('focusin', (e) => {
    const li = e.target.closest('.range__item');
    if (!li || mode !== 'road' || !e.target.matches(':focus-visible')) return;
    goTo(items.indexOf(li));
  });
  // lists and hovered slots light their bottle too
  items.forEach((li, i) => {
    const a = li.querySelector('a');
    const on = (v) => { handles[i].setHover?.(v); if (mode === 'list') handles[i].setActive?.(v); };
    a.addEventListener('mouseenter', () => on(true));
    a.addEventListener('mouseleave', () => on(false));
    a.addEventListener('focus', () => on(true));
    a.addEventListener('blur', () => on(false));
    a.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      transition.leave(a.getAttribute('href'), brands[i].slug);
    });
  });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  return createStub({
    ready: Promise.all([scene.ready, ...handles.map((b) => b.ready)]).then(() => {}),
    resize() { scene.resize(); handles.forEach((b) => b.resize()); },
    start() { live.start(); },
    stop() { live.stop(); },
    setProgress(p) { scene.setProgress(p); },
    dispose() { live.dispose(); ctx?.revert(); handles.forEach((b) => b.dispose()); scene.dispose(); },
  });
}
