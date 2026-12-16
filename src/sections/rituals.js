// Rituals (owned by P1-sections): six serve cards in brass fine-line frames, one per brand.
// Each card is a <button aria-pressed> with both faces in the DOM. It turns on hover, focus, Enter/Space or tap.
// Backdrop: mountScene('smokeCandle'). Reduced motion: the card swaps instantly, no entrance.
import { createStub } from '../lib/contract.js';
import { ScrollTrigger } from '../lib/smooth.js';
import { reducedMotion } from '../lib/env.js';
import { brands } from '../data/brands.js';
import { rituals as copy } from '../data/copy.js';
import { mountScene } from '../fx/index.js';
import { h, lifecycle, revealOnScroll } from './util.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const NS = 'http://www.w3.org/2000/svg';

// one glass per serve, drawn in the house emblem line (stroke set in CSS: brass, round caps)
const GLASSES = {
  bandipur: '<path d="M24 10c-6 16-2 32 8 38 10-6 14-22 8-38"/><ellipse cx="32" cy="10" rx="8" ry="2"/><path d="M32 48v34M22 84h20"/><path d="M26 30c4 2 8 2 12 0"/>',
  'gurkhas-guns': '<path d="M16 28l4 54h24l4-54"/><ellipse cx="32" cy="28" rx="16" ry="3"/><rect x="26" y="50" width="12" height="12" rx="1"/><path d="M44 20c6-6 12-2 10 4"/>',
  yeti: '<path d="M10 20h44L32 52z"/><path d="M32 52v30M22 84h20"/><path d="M44 14c6 0 8 8 2 10"/><path d="M20 28h24"/>',
  highlander: '<path d="M20 8l3 76h18l3-76z"/><circle cx="30" cy="62" r="2"/><circle cx="35" cy="48" r="1.5"/><circle cx="31" cy="34" r="1.5"/><path d="M44 12a10 10 0 0 1 10 10"/><path d="M44 12l10 10"/>',
  virgin: '<path d="M21 10h22v72q0 4-4 4H25q-4 0-4-4z"/><path d="M36 4l6 36"/><circle cx="32" cy="22" r="7"/><path d="M26 56c4 2 8 2 12 0"/>',
  challenger: '<path d="M12 32h40l-3 50H15z"/><ellipse cx="32" cy="32" rx="20" ry="3"/><path d="M14 54h36"/><circle cx="26" cy="68" r="2"/>',
};

function glassIcon(slug) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 64 96');
  svg.setAttribute('class', 'ritual__glass');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = GLASSES[slug] || '';
  return svg;
}

export function initRituals(root = document.getElementById('rituals')) {
  if (!root) return createStub();

  const sceneHost = root.querySelector('[data-rituals-scene]') || root.insertBefore(h('div', 'scene'), root.firstChild);
  const list = root.querySelector('.rituals__list');
  const lede = root.querySelector('.section__head .lede');
  if (lede) lede.after(Object.assign(h('p', 'mute rituals__hint', copy.flipHint)));
  list.textContent = '';

  const cards = brands.map((b, i) => {
    const serve = b.serves[0];
    const li = h('li', 'ritual');
    li.dataset.brand = b.slug;
    const card = h('button', 'ritual__card');
    card.type = 'button';
    card.setAttribute('aria-pressed', 'false');

    const inner = h('span', 'ritual__inner');
    const front = h('span', 'ritual__face ritual__front');
    front.append(
      h('span', 'ritual__no label', `No. ${ROMAN[i]}`),
      glassIcon(b.slug),
      h('span', 'ritual__brand label', b.name),
      h('span', 'ritual__serve', serve.name),
      h('span', 'ritual__turn label', 'The method'),
    );
    const back = h('span', 'ritual__face ritual__back');
    const how = h('span', 'ritual__how', serve.how);
    if (serve.placeholder) how.dataset.placeholder = '';
    const deva = h('span', 'ritual__deva deva', b.devanagari);
    deva.lang = 'ne';
    back.append(h('span', 'ritual__no label', serve.name), how, deva);
    inner.append(front, back);
    card.appendChild(inner);
    card.addEventListener('click', () => card.setAttribute('aria-pressed', String(card.getAttribute('aria-pressed') !== 'true')));
    li.appendChild(card);
    list.appendChild(li);
    return li;
  });

  const scene = mountScene(sceneHost, 'video:rituals');
  const live = lifecycle(root, [scene]);
  ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onUpdate: (self) => scene.setProgress(self.progress) });
  if (!reducedMotion) {
    revealOnScroll([...root.querySelectorAll('.section__head > *')], { stagger: 0.12 });
    revealOnScroll(cards, { start: 'top 90%', stagger: 0.1 });
  }

  return createStub({
    ready: scene.ready,
    resize() { scene.resize(); },
    start() { live.start(); },
    stop() { live.stop(); },
    setProgress(p) { scene.setProgress(p); },
    dispose() { live.dispose(); scene.dispose(); },
  });
}
