// Small helpers shared by the home sections (owned by P1-sections).
import { gsap, ScrollTrigger } from '../lib/smooth.js';
import { reducedMotion } from '../lib/env.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Create an element with a class list and optional text. */
export function h(tag, cls = '', text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/** Ask IntersectionObserver whether `el` is near the viewport. Returns a disconnect function. */
export function watchVisible(el, cb, margin = '10% 0px') {
  const io = new IntersectionObserver(([e]) => cb(e.isIntersecting), { rootMargin: margin });
  io.observe(el);
  return () => io.disconnect();
}

/**
 * Runs start()/stop() on `parts` only while the section is both "started" (after the gate)
 * and near the viewport, so offscreen scenes and bottles never burn frames.
 */
export function lifecycle(root, parts) {
  let started = false;
  let visible = false;
  const sync = () => parts.forEach((p) => (started && visible ? p.start() : p.stop()));
  const off = watchVisible(root, (v) => { visible = v; sync(); }, '15% 0px');
  return {
    start() { started = true; sync(); },
    stop() { started = false; sync(); },
    dispose() { off(); },
  };
}

/** Fade-and-rise entrance, once, when the element nears the viewport. No-op under reduced motion. */
export function revealOnScroll(els, { start = 'top 88%', y = 28, stagger = 0.09, duration = 0.9 } = {}) {
  const list = [...(els.length != null ? els : [els])];
  if (reducedMotion || !list.length) return;
  gsap.set(list, { opacity: 0, y });
  ScrollTrigger.batch(list, {
    start, once: true,
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration, ease: 'power3.out', stagger, overwrite: true }),
  });
}

/** Fine brass hairline that draws in (scaleX) when it scrolls into view. */
export function drawLine(line, { start = 'top 92%' } = {}) {
  if (reducedMotion) return;
  gsap.set(line, { scaleX: 0, transformOrigin: '0 50%' });
  ScrollTrigger.create({ trigger: line, start, once: true, onEnter: () => gsap.to(line, { scaleX: 1, duration: 1.4, ease: 'expo.out' }) });
}
