// Ported from gnr-concept (src/lib/splitflap.js), read-only reference. Adapted for Highland Distillery.
import { gsap } from 'gsap';
import { reducedMotion } from './env.js';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/**
 * Split-flap "tour board" hover: each letter flips through a few random
 * characters before settling, staggered left to right.
 */
export function initSplitFlap(root = document) {
  root.querySelectorAll('.flap').forEach((link) => {
    const text = link.textContent;
    if (!link.hasAttribute('aria-label')) link.setAttribute('aria-label', text.trim());
    link.textContent = '';
    const chars = [...text].map((ch) => {
      const box = document.createElement('span');
      box.className = 'flap__ch';
      box.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span');
      inner.textContent = ch;
      box.appendChild(inner);
      link.appendChild(box);
      return { ch, inner };
    });
    if (reducedMotion) return;
    let running = false;
    const roll = () => {
      if (running) return;
      running = true;
      chars.forEach(({ ch, inner }, i) => {
        if (ch.trim() === '' || !/[A-Za-z0-9]/.test(ch)) return;
        const flips = 3 + Math.floor(Math.random() * 3);
        const tl = gsap.timeline({ delay: i * 0.028 });
        for (let f = 0; f < flips; f++) {
          tl.to(inner, { rotateX: -90, duration: 0.045, ease: 'none' })
            .add(() => { inner.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0]; })
            .set(inner, { rotateX: 90 })
            .to(inner, { rotateX: 0, duration: 0.045, ease: 'none' });
        }
        tl.to(inner, { rotateX: -90, duration: 0.045 })
          .add(() => { inner.textContent = ch; })
          .set(inner, { rotateX: 90 })
          .to(inner, { rotateX: 0, duration: 0.09, ease: 'back.out(3)' });
      });
      gsap.delayedCall(0.028 * chars.length + 0.6, () => { running = false; });
    };
    link.addEventListener('mouseenter', roll);
    link.addEventListener('focus', roll);
  });
}
