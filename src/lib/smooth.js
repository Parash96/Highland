// Ported from gnr-concept (src/lib/smooth.js), read-only reference. Adapted for Highland Distillery.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reducedMotion } from './env.js';

gsap.registerPlugin(ScrollTrigger);
// iOS: the collapsing address bar resizes the viewport while scrolling; never refresh the triggers for that
// (normalizeScroll stays off: it fights Lenis and native momentum)
ScrollTrigger.config({ ignoreMobileResize: true });

/** Lenis smooth scrolling wired into GSAP's ticker. Off for reduced motion. */
export function initSmooth() {
  if (reducedMotion) return null;
  const lenis = new Lenis({ lerp: 0.12, smoothWheel: true }); // 0.12: follows the wheel a touch closer, so scrolling never feels laggy
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  // in-page anchors go through Lenis
  document.querySelectorAll('a[href^="#"], a[href^="/#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const hash = a.getAttribute('href').replace(/^\//, '');
      if (location.pathname !== '/' && a.getAttribute('href').startsWith('/#')) return;
      const el = document.querySelector(hash);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: 0, duration: 1.0 });
    });
  });
  return lenis;
}

export { gsap, ScrollTrigger };
