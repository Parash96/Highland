// Split-flap label (ported from gnr-concept's lib/splitflap.js, restyled for Highland: slow, few flips, no bounce).
// Any element with .flap is wrapped letter by letter and flips ONCE per hover or keyboard focus, left to right.
// The element keeps its readable text through aria-label (the letters are aria-hidden); reduced motion never flips.
// Idempotent: calling it twice (main.js and nav.js both may) wraps each label only once.
import { gsap } from 'gsap';
import { reducedMotion } from './env.js';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function initSplitFlap(root = document) {
  root.querySelectorAll('.flap:not([data-flap-ready])').forEach((link) => {
    link.dataset.flapReady = '';
    const text = link.textContent;
    if (!link.hasAttribute('aria-label')) link.setAttribute('aria-label', text.trim());
    link.textContent = '';
    const chars = [...text].map((ch) => {
      const box = document.createElement('span');
      box.className = 'flap__ch';
      box.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span');
      inner.className = 'flap__in';
      inner.textContent = ch;
      box.appendChild(inner);
      link.appendChild(box);
      return { ch, box, inner };
    });
    if (reducedMotion) return;
    let running = false;
    let locked = false;
    // a flap letter must not change the label's width mid-flip: pin each cell to its resting width once
    const lockWidths = () => {
      if (locked) return;
      locked = true;
      chars.forEach(({ box }) => { box.style.width = `${box.getBoundingClientRect().width}px`; });
    };
    const roll = () => {
      if (running) return;
      running = true;
      lockWidths();
      chars.forEach(({ ch, inner }, i) => {
        if (!/[A-Za-z]/.test(ch)) return;
        const flips = 2 + (i % 2);
        const tl = gsap.timeline({ delay: i * 0.045 });
        for (let f = 0; f < flips; f++) {
          tl.to(inner, { rotateX: -90, duration: 0.07, ease: 'power1.in' })
            .add(() => { inner.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0]; })
            .set(inner, { rotateX: 90 })
            .to(inner, { rotateX: 0, duration: 0.07, ease: 'power1.out' });
        }
        tl.to(inner, { rotateX: -90, duration: 0.07, ease: 'power1.in' })
          .add(() => { inner.textContent = ch; })
          .set(inner, { rotateX: 90 })
          .to(inner, { rotateX: 0, duration: 0.1, ease: 'power2.out' });
      });
      gsap.delayedCall(0.045 * chars.length + 0.9, () => { running = false; });
    };
    link.addEventListener('mouseenter', roll);
    link.addEventListener('focus', roll);
  });
}
