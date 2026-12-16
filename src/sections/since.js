// Since 1993 (owned by P1-sections): a split-flap count up to 1993 in Bodoni with brass hairlines.
// Runs once, <= 1.5 s, labelled "Since 1993" for screen readers (cells are aria-hidden). Still screen, no backdrop.
// Reduced motion: the final value is simply shown.
import { gsap, ScrollTrigger } from '../lib/smooth.js';
import { reducedMotion } from '../lib/env.js';
import { createStub } from '../lib/contract.js';
import { since as copy, house } from '../data/copy.js';
import { mountScene } from '../fx/index.js';
import { h, revealOnScroll, drawLine, lifecycle } from './util.js';

const FINAL = '1993';

function cell() {
  const c = h('span', 'fd');
  c.setAttribute('aria-hidden', 'true');
  const mk = (cls, ch) => { const s = h('span', cls); s.appendChild(h('b', '', ch)); return s; };
  const top = mk('fd__top', '0');
  const bot = mk('fd__bot', '0');
  const ft = mk('fd__flip fd__flip--top', '0');
  const fb = mk('fd__flip fd__flip--bot', '0');
  c.append(top, bot, ft, fb);
  const set = (el, v) => { el.firstChild.textContent = v; };
  gsap.set(ft, { rotateX: -90 });
  gsap.set(fb, { rotateX: 90 });
  /** one flip from `from` to `to`, `d` seconds */
  const flip = (from, to, d, tl) => {
    tl.call(() => { set(top, to); set(bot, from); set(ft, from); set(fb, to); })
      .set(ft, { rotateX: 0 })
      .to(ft, { rotateX: -90, duration: d / 2, ease: 'power1.in' })
      .to(fb, { rotateX: 0, duration: d / 2, ease: 'power1.out' })
      .call(() => set(bot, to))
      .set(fb, { rotateX: 90 });
  };
  const show = (v) => { [top, bot, ft, fb].forEach((e) => set(e, v)); };
  return { el: c, flip, show };
}

export function initSince(root = document.getElementById('since')) {
  if (!root) return createStub();
  const head = root.querySelector('.section__head');
  const stats = root.querySelector('.since__stats');
  const container = root.querySelector('.container');

  // the big flap
  const board = h('div', 'since__board');
  board.setAttribute('role', 'img');
  board.setAttribute('aria-label', 'Since 1993');
  const cells = [...FINAL].map(() => cell());
  const row = h('div', 'since__flap');
  cells.forEach((c) => row.appendChild(c.el));
  board.append(row);

  // heritage line: a company claim, tagged with its source
  const heritage = h('p', 'since__heritage', house.body[0]);
  const tag = h('p', 'since__tag mute');
  const a = h('a', '', 'Company claim · ictc.com.np');
  a.href = house.source.url;
  a.rel = 'noopener';
  tag.appendChild(a);
  const rule = h('hr', 'since__rule');
  rule.setAttribute('aria-hidden', 'true');

  // the secondary figures stay static (plain Bodoni)
  stats.querySelectorAll('[data-flap]').forEach((d) => d.removeAttribute('data-flap'));
  head.after(board, heritage, tag, rule);
  container.appendChild(stats);

  let played = false;
  const play = () => {
    if (played) return;
    played = true;
    // each cell counts up from 0 by single flips; per-cell flips and delays keep the whole run under 1.5 s
    const target = [...FINAL].map(Number);
    const flips = [1, 9, 9, 13];
    const step = 0.085;
    cells.forEach((c, i) => {
      const tl = gsap.timeline({ delay: [0.3, 0.2, 0.1, 0][i] });
      let v = 0;
      const total = flips[i];
      for (let k = 0; k < total; k++) {
        const nv = (v + 1) % 10;
        c.flip(String(v), String(nv), step, tl);
        v = nv;
      }
      if (v !== target[i]) c.show(String(target[i]));
    });
  };

  if (reducedMotion) {
    cells.forEach((c, i) => c.show(FINAL[i]));
    played = true;
  } else {
    ScrollTrigger.create({ trigger: board, start: 'top 78%', once: true, onEnter: play });
    revealOnScroll([head, heritage, tag, ...stats.children], { stagger: 0.1 });
    drawLine(rule);
  }

  // backdrop: a slow real loop behind the flap (poster only under reduced motion / lite)
  const sceneHost = h('div', 'scene since__scene');
  sceneHost.setAttribute('aria-hidden', 'true');
  root.insertBefore(sceneHost, root.firstChild);
  const scene = mountScene(sceneHost, 'video:since');
  const live = lifecycle(root, [scene]);
  ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onUpdate: (self) => scene.setProgress(self.progress) });
  return createStub({
    ready: scene.ready, resize() { scene.resize(); }, start() { live.start(); }, stop() { live.stop(); },
    setProgress(p) { scene.setProgress(p); }, dispose() { live.dispose(); scene.dispose(); },
  });
}
