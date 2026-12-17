// Nav behaviour (owned by P1-sections): hides while scrolling down, returns on scroll up (or on focus),
// and marks the section in view with aria-current. Smooth anchor scrolling lives in lib/smooth.js.
import { createStub } from '../lib/contract.js';
import { initSplitFlap } from '../lib/splitflap.js';

export function initNav(root = document.querySelector('.nav, nav')) {
  if (!root) return createStub();
  const nav = root.closest('.nav') || root;
  initSplitFlap(nav); // split-flap labels on hover and focus (idempotent: main.js may have run it already)
  let lastY = window.scrollY;
  let ticking = false;
  let acc = 0;

  const apply = () => {
    ticking = false;
    const y = window.scrollY;
    const dy = y - lastY;
    lastY = y;
    nav.classList.toggle('is-solid', y > 40);
    if (y < 80) { acc = 0; nav.classList.remove('is-hidden'); return; }
    // accumulate in one direction so jitter does not flicker the bar
    acc = Math.sign(dy) === Math.sign(acc) ? acc + dy : dy;
    if (acc > 14 && !nav.matches(':focus-within')) nav.classList.add('is-hidden');
    else if (acc < -10) nav.classList.remove('is-hidden');
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(apply); } };
  const show = () => nav.classList.remove('is-hidden');
  window.addEventListener('scroll', onScroll, { passive: true });
  nav.addEventListener('focusin', show);

  // current section marker (home page only)
  let io = null;
  const links = [...nav.querySelectorAll('a[href^="/#"], a[href^="#"]')];
  const map = new Map();
  links.forEach((a) => {
    const id = a.getAttribute('href').replace(/^\//, '').slice(1);
    const sec = id && document.getElementById(id);
    if (sec && (location.pathname === '/' || location.pathname.endsWith('index.html'))) map.set(sec, a);
  });
  if (map.size) {
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const a = map.get(e.target);
        if (!a) return;
        if (e.isIntersecting) { links.forEach((l) => l.removeAttribute('aria-current')); a.setAttribute('aria-current', 'location'); }
        else if (a.getAttribute('aria-current')) a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, sec) => io.observe(sec));
  }

  return createStub({
    dispose() { window.removeEventListener('scroll', onScroll); nav.removeEventListener('focusin', show); io?.disconnect(); },
  });
}
