// Ported from gnr-concept (src/home/text.js), read-only reference. Adapted for Highland Distillery.
// Text animation helpers for the home chapters: slam lines, scramble reveals,
// per-letter drops and scroll-scrubbed words. Split text keeps a plain copy for
// screen readers (the animated spans are aria-hidden). Under reduced motion,
// callers skip these and the text simply stays put.
import { gsap, ScrollTrigger } from './smooth.js';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+/<>!?';

/** Wrap an element's text so the animated copy is hidden from screen readers. */
function accessibleSplit(el, build) {
  const text = el.textContent.replace(/\s+/g, ' ').trim();
  el.textContent = '';
  const sr = document.createElement('span');
  sr.className = 'visually-hidden';
  sr.textContent = text;
  const vis = document.createElement('span');
  vis.setAttribute('aria-hidden', 'true');
  vis.className = 'split';
  build(vis, text);
  el.append(sr, vis);
  return vis;
}

/** Each letter in its own span (words kept together so lines break normally). */
export function splitChars(el) {
  const chars = [];
  accessibleSplit(el, (vis, text) => {
    text.split(' ').forEach((word, wi, arr) => {
      const w = document.createElement('span');
      w.className = 'split__w';
      for (const ch of word) {
        const c = document.createElement('span');
        c.className = 'split__c';
        c.textContent = ch;
        w.appendChild(c);
        chars.push(c);
      }
      vis.appendChild(w);
      if (wi < arr.length - 1) vis.appendChild(document.createTextNode(' '));
    });
  });
  return chars;
}

/** Each word in its own span; the text stays readable as normal words. */
export function splitWords(el) {
  const words = [];
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const s = document.createElement('span');
          s.className = 'split__word';
          s.textContent = part;
          frag.appendChild(s);
          words.push(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(el);
  return words;
}

/** Scramble an element's text into place (random glyphs settle left to right). */
export function scramble(el, { duration = 0.6, delay = 0 } = {}) {
  const final = el.dataset.final ?? (el.dataset.final = el.textContent);
  const state = { p: 0 };
  return gsap.to(state, {
    p: 1, duration, delay, ease: 'none',
    onStart: () => el.classList.add('is-scrambling'),
    onUpdate: () => {
      const n = final.length;
      const settled = Math.floor(state.p * n);
      let out = '';
      for (let i = 0; i < n; i++) {
        const ch = final[i];
        if (i < settled || ch === ' ' || ch === '.' || ch === '·') out += ch;
        else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
    },
    onComplete: () => { el.textContent = final; el.classList.remove('is-scrambling'); },
  });
}

/** Lines (child spans) slam up into place, with a small shove at the end. */
export function slamLines(el, { trigger = el, start = 'top 88%', stagger = 0.05 } = {}) {
  const lines = [...el.children].map((span) => {
    const i = document.createElement('i');
    i.innerHTML = span.innerHTML;
    span.textContent = '';
    span.appendChild(i);
    return i;
  });
  gsap.set(lines, { yPercent: 115, rotate: 4, transformOrigin: '0% 100%' });
  const tl = gsap.timeline({ paused: true })
    .to(lines, { yPercent: 0, rotate: 0, duration: 0.6, ease: 'power4.out', stagger })
    .fromTo(el, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, .3)' }, 0.45);
  if (trigger) ScrollTrigger.create({ trigger, start, once: true, onEnter: () => tl.play() });
  return { tl, lines };
}

/** Unlit scroll-lit words never drop below this opacity (bone on ink: about 5:1). Mirrors --word-floor in sections.css. */
export const WORD_FLOOR = 0.56;
const LIT = '#fff6e0'; // the lit state sits a step brighter than body bone, so the scrub still reads clearly

/**
 * Words brighten one after another as the paragraph scrolls through the viewport.
 * Unlit words keep WORD_FLOOR opacity so the copy is always readable (F3). `lift` also tweens the colour
 * from bone to a brighter, warmer bone, which keeps the lit effect legible against the higher floor.
 */
export function scrubWords(el, { start = 'top 85%', end = 'bottom 45%', lift = false } = {}) {
  const words = splitWords(el);
  el.classList.add('is-scrub');
  if (lift) {
    gsap.set(words, { opacity: WORD_FLOOR, color: '#ede8df' });
    return gsap.to(words, {
      opacity: 1, color: LIT, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: el, start, end, scrub: 0.6 },
    });
  }
  gsap.set(words, { opacity: WORD_FLOOR });
  return gsap.to(words, {
    opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: el, start, end, scrub: 0.6 },
  });
}

/** Letters drop and land one by one (for single big words). */
export function dropChars(el, { trigger = el, start = 'top 88%' } = {}) {
  const chars = splitChars(el);
  gsap.set(chars, { yPercent: -120, opacity: 0, rotate: () => gsap.utils.random(-14, 14) });
  const tl = gsap.timeline({ paused: true }).to(chars, {
    yPercent: 0, opacity: 1, rotate: 0, duration: 0.55, ease: 'bounce.out', stagger: 0.04,
  });
  if (trigger) ScrollTrigger.create({ trigger, start, once: true, onEnter: () => tl.play() });
  return { tl, chars };
}
