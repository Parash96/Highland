// Ported from gnr-concept (src/lib/slam.js), read-only reference. Adapted for Highland Distillery.
import { gsap, ScrollTrigger } from './smooth.js';
import { reducedMotion } from './env.js';

/** Headlines that slam in line by line (each <span> child is one line). */
export function initSlams(root = document) {
  root.querySelectorAll('[data-slam]').forEach((el) => {
    const lines = [...el.children].map((span) => {
      const i = document.createElement('i');
      i.innerHTML = span.innerHTML;
      span.textContent = '';
      span.appendChild(i);
      return i;
    });
    if (reducedMotion) return;
    gsap.set(lines, { yPercent: 115, rotate: 4, transformOrigin: '0% 100%' });
    const play = () =>
      gsap.to(lines, {
        yPercent: 0, rotate: 0, duration: 0.55, ease: 'power4.out', stagger: 0.05,
        onStart: () => gsap.fromTo(el, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, .3)', delay: 0.4 }),
      });
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: play });
  });
}
