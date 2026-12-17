// v2 home-wide extras (owned by v2-sections): the shared film grain and the slow brand-name marquees that sit between sections.
// main.js calls initExtras() once. Contract: {ready, resize, start, stop, setProgress, dispose}.
import { createStub } from '../lib/contract.js';
import { brands } from '../data/brands.js';
import { initGrain } from '../fx/post/grain.js';
import { h } from './util.js';

const LOOP = '96s'; // one loop; the brief asks for 60 s or more

function marquee(reverse) {
  const wrap = h('div', `marquee${reverse ? ' marquee--rev' : ''}`);
  wrap.setAttribute('aria-hidden', 'true'); // decorative: the brands are named in the Range itself
  const track = h('div', 'marquee__track');
  const set = () => {
    const g = h('div', 'marquee__set');
    brands.forEach((b) => { g.append(h('span', 'marquee__name', b.name), h('i', 'marquee__dot')); });
    return g;
  };
  // two identical halves; the track slides exactly one half so the loop is seamless (halves repeat the six names twice each)
  const half = () => { const f = document.createDocumentFragment(); f.append(set(), set()); return f; };
  track.append(half(), half());
  track.style.setProperty('--loop', LOOP);
  wrap.appendChild(track);
  return wrap;
}

export function initExtras() {
  const grain = initGrain();

  const marquees = [];
  const place = (afterId, reverse) => {
    const anchor = document.getElementById(afterId);
    if (!anchor) return;
    const m = marquee(reverse);
    anchor.after(m);
    marquees.push(m);
  };
  place('house', false);
  place('rituals', true);

  // run only while on screen
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('is-on', e.isIntersecting));
  }, { rootMargin: '10% 0px' });
  marquees.forEach((m) => io.observe(m));

  return createStub({
    dispose() { io.disconnect(); marquees.forEach((m) => m.remove()); grain.remove(); },
  });
}
