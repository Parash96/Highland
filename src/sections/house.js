// The House (owned by P1-sections). Large Bodoni paragraphs whose words light up with scroll. Not pinned:
// the hero's pour pin replaced this one (p4-hero-pour), so the home page keeps two pins (hero, Range).
// Backdrop: mountScene('video:house') (p6-footage's real footage; until that lands, mountScene warns and stubs). Reduced motion: no pin, no scrub, all words lit, scene on its still frame.
import { gsap, ScrollTrigger } from '../lib/smooth.js';
import { splitWords, WORD_FLOOR } from '../lib/text.js';
import { reducedMotion } from '../lib/env.js';
import { createStub } from '../lib/contract.js';
import { house as copy } from '../data/copy.js';
import { mountScene } from '../fx/index.js';
import { h, lifecycle, revealOnScroll, drawLine } from './util.js';

export function initHouse(root = document.getElementById('house')) {
  if (!root) return createStub();

  // ---- rebuild: pinned stage (head + two big paragraphs on the scene) and an unpinned body ----
  const head = root.querySelector('.section__head');
  const lit = root.querySelector('.lit');
  const body = root.querySelector('.house__body');
  const container = root.querySelector('.container');
  const stage = h('div', 'house__stage');
  const sceneHost = h('div', 'scene house__scene');
  sceneHost.setAttribute('aria-hidden', 'true');
  const inner = h('div', 'container house__inner');
  const tagline = h('p', 'lit lit--2', copy.body[1]);
  lit.classList.add('lit--1');
  inner.append(head, lit, tagline);
  stage.append(sceneHost, inner);

  // the second paragraph moved into the stage, so the body keeps the heritage line and its source tag
  if (body) {
    const paras = [...body.querySelectorAll('p:not(.source)')];
    paras.slice(1).forEach((p) => p.remove());
  }
  const rule = h('hr', 'house__rule');
  rule.setAttribute('aria-hidden', 'true');
  container.replaceWith(stage);
  const bodyWrap = h('div', 'container house__rest');
  if (body) bodyWrap.append(rule, body);
  root.append(bodyWrap);

  const scene = mountScene(sceneHost, 'video:house');
  const live = lifecycle(root, [scene]);

  if (!reducedMotion) {
    const words = [...splitWords(lit), ...splitWords(tagline)];
    lit.classList.add('is-scrub');
    tagline.classList.add('is-scrub');
    // unlit words stay readable (the shared floor); lit words step up to a warmer bone, as lib/text.js does
    gsap.set(words, { opacity: WORD_FLOOR, color: '#ede8df' });
    const n = words.length;
    const tl = gsap.timeline({ defaults: { ease: 'none' } })
      .to(words, { opacity: 1, color: '#fff6e0', duration: 0.1, stagger: { each: (1 - 0.1) / Math.max(1, n - 1) } }, 0)
      .fromTo(head, { opacity: 1 }, { opacity: 0.55, duration: 1 }, 0);
    ScrollTrigger.create({
      trigger: stage,
      start: 'top 78%',
      end: 'bottom 42%',
      scrub: 0.6, invalidateOnRefresh: true,
      animation: tl,
      onUpdate: (self) => scene.setProgress(self.progress),
    });
    if (body) revealOnScroll([...body.children], { start: 'top 90%' });
    drawLine(rule);
  }
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  return createStub({
    ready: scene.ready,
    resize() { scene.resize(); },
    start() { live.start(); },
    stop() { live.stop(); },
    setProgress(p) { scene.setProgress(p); },
    dispose() { live.dispose(); scene.dispose(); },
  });
}
