// Hero section (owned by P1-gate-hero). The hero owns its ScrollTrigger and passes progress to the
// mistRidge scene: scrolling pushes the camera through the mist while the title lifts away.
// The title is plain HTML and the largest first paint. lib/slam.js splits it (initSlams in main.js);
// this module takes over the slam's trigger so it plays when the gate opens, never later:
// on a return visit that is immediately, under the emblem flourish.
import { gsap, ScrollTrigger } from '../lib/smooth.js';
import { reducedMotion } from '../lib/env.js';
import { createStub } from '../lib/contract.js';
import { mountMistRidge } from '../fx/mistRidge.js';
import { gateOpen } from './index.js';

export function initHero(root = document.getElementById('hero')) {
  if (!root) return createStub();
  root.classList.add('hero--mist');
  const host = root.querySelector('[data-hero-scene]');
  const scene = host ? mountMistRidge(host) : createStub({ reveal() {} });
  const content = root.querySelector('.container');
  const title = root.querySelector('[data-hero-title]');
  const deva = root.querySelector('[data-hero-deva]');
  const line = root.querySelector('[data-hero-line]');
  const kicker = content?.querySelector(':scope > .label:not(.hero__scroll)');
  const cue = root.querySelector('.hero__scroll');
  if (cue && !cue.querySelector('.hero__cue')) {
    cue.insertAdjacentHTML('beforeend', '<span class="hero__cue" aria-hidden="true"></span>');
    root.appendChild(cue); // anchor the cue to the section's bottom edge, not the centred column
  }

  // take the title's slam over from lib/slam.js (it queued a scroll trigger that would fire at load)
  ScrollTrigger.getAll().filter((st) => st.trigger === title).forEach((st) => st.kill());
  const lines = title ? [...title.querySelectorAll(':scope > span > i')] : [];
  const rest = [kicker, deva, line, cue].filter(Boolean);

  let introduced = false;
  function intro() {
    if (introduced) return;
    introduced = true;
    scene.reveal?.();
    root.classList.add('is-in');
    if (reducedMotion) return;
    const tl = gsap.timeline({ delay: 0.15 });
    tl.fromTo(lines, { yPercent: 115, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 1.5, ease: 'expo.out', stagger: 0.05 }, 0)
      .fromTo(title, { letterSpacing: '0.12em' }, { letterSpacing: '0.02em', duration: 2.2, ease: 'expo.out', clearProps: 'letterSpacing' }, 0)
      .fromTo(kicker, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out' }, 0.35)
      .fromTo(deva, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.6, ease: 'power3.out' }, 0.55)
      .fromTo(line, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out' }, 0.8)
      .fromTo(cue, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power2.out' }, 1.4);
  }
  if (!reducedMotion) gsap.set(rest, { opacity: 0 });
  gateOpen.then(intro);

  // scroll: camera push + the title lifting away (no pin; the scene counter-drifts so it lingers)
  const triggers = [];
  if (!reducedMotion) {
    triggers.push(ScrollTrigger.create({
      trigger: root, start: 'top top', end: 'bottom top',
      onUpdate: (self) => scene.setProgress(self.progress),
    }));
    const scrub = { trigger: root, start: 'top top', end: 'bottom top', scrub: true };
    const lift = gsap.timeline({ scrollTrigger: scrub });
    if (host) lift.to(host, { yPercent: 22, ease: 'none' }, 0);
    if (title) lift.to(title, { yPercent: -55, opacity: 0, ease: 'power1.in' }, 0);
    if (kicker) lift.to(kicker, { yPercent: -260, opacity: 0, ease: 'power1.in' }, 0);
    if (deva) lift.to(deva, { yPercent: -70, opacity: 0, ease: 'power1.in' }, 0.04);
    if (line) lift.to(line, { yPercent: -60, opacity: 0, ease: 'power1.in' }, 0.08);
    if (cue) lift.to(cue, { opacity: 0, duration: 0.3, ease: 'none' }, 0);
    triggers.push(lift.scrollTrigger);
  }

  const timeout = new Promise((r) => setTimeout(r, 4000));
  return {
    ready: Promise.race([scene.ready, timeout]).then(() => {}),
    resize() { scene.resize(); },
    start() { scene.start(); intro(); },
    stop() { scene.stop(); },
    setProgress(p) { scene.setProgress(p); },
    dispose() { triggers.forEach((t) => t?.kill()); scene.dispose(); },
  };
}
