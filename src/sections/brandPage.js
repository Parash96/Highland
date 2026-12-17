// Brand page choreography (owned by P2-brand). One shared template for all six brands, driven by
// <body data-brand> and data/brands.js. Receives the already-mounted scene and bottle from
// src/brand.js; never mounts its own. The static markup in brands/*.html stays the readable
// fallback: this module rebuilds the chapters over it.
//
// Chapters: arrival (scene behind everything) > hero > bottle reveal (hero brands: pinned, full tier
// only) > story > tasting notes > the serve > next/previous. Footer is static.
// Tiers: full = pinned 360 turn through bottle.setProgress; lite = sprite bottle, no pin, gentle
// parallax, chapters stack; reduced = everything static in its final state.
import { gsap, ScrollTrigger } from '../lib/smooth.js';
import { scrubWords } from '../lib/text.js';
import { reducedMotion, perfTier } from '../lib/env.js';
import { createStub } from '../lib/contract.js';
import { brands, bySlug } from '../data/brands.js';
import { emblemSVG, drawEmblem } from '../art/emblems/index.js';
import { transition } from './transition.js';
import { h, revealOnScroll, drawLine } from './util.js';

// One composition difference per brand: which side the bottle stands, where the emblem sits,
// the rhythm of the three reveal lines, and where the facts sit in the story chapter.
const LAYOUT = {
  bandipur:       { side: 'right', emblem: 'behind', rhythm: 'alt',   centerX: 0.5,  facts: 'right' },
  'gurkhas-guns': { side: 'left',  emblem: 'under',  rhythm: 'altR',  centerX: 0.5,  facts: 'left' },
  yeti:           { side: 'right', emblem: 'corner', rhythm: 'stair', centerX: 0.68, facts: 'right' },
  highlander:     { side: 'left',  emblem: 'above',  rhythm: 'alt',   centerX: 0.5,  facts: 'right' },
  virgin:         { side: 'right', emblem: 'under',  rhythm: 'altR',  centerX: 0.5,  facts: 'left' },
  challenger:     { side: 'left',  emblem: 'behind', rhythm: 'stair', centerX: 0.5,  facts: 'right' },
};
// [side, top as % of the viewport]
const RHYTHM = {
  alt:   [['l', 24], ['r', 45], ['l', 66]],
  altR:  [['r', 24], ['l', 45], ['r', 66]],
  stair: [['l', 22], ['l', 44], ['l', 66]],
};
const SOURCE_LABEL = { company: 'Company', retailer: 'Retailer', press: 'Press' };
const ROMAN = ['I', 'II', 'III'];
const BIG_TINT_OK = new Set(['bandipur', 'gurkhas-guns', 'virgin']); // tint may colour large display text
const spriteUrl = (slug) => `${import.meta.env.BASE_URL}media/bottles/${slug}.webp`;

/** Three short story lines: the three shortest sentences, kept in order. */
function pickLines(text) {
  const s = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (s.length <= 3) return s;
  return s.map((t, i) => ({ t, i })).sort((a, b) => a.t.length - b.t.length).slice(0, 3).sort((a, b) => a.i - b.i).map((x) => x.t);
}

function mark(el, placeholder) { if (placeholder) el.dataset.placeholder = ''; return el; }

export function initBrandPage({ scene, bottle, brand } = {}) {
  const slug = document.body.dataset.brand;
  const root = document.getElementById('main');
  if (!brand || !root) return createStub();

  const cfg = LAYOUT[slug] || LAYOUT.bandipur;
  const tier = reducedMotion ? 'reduced' : perfTier;
  const motion = tier !== 'reduced';
  const full = tier === 'full';
  const wide = window.matchMedia('(min-width: 821px)').matches;
  const pinned = false; // v2: the bottle is the real photo cut-out (no 360 turn), so the reveal lines simply stack
  const idx = brands.findIndex((b) => b.slug === slug);
  const triggers = [];
  const tweens = [];
  let started = false;
  let wordsIO = null;

  document.body.style.setProperty('--tint', brand.tint);
  document.body.classList.toggle('tint-display', BIG_TINT_OK.has(slug));
  root.dataset.tier = tier;

  // ---- backdrop: the scene is fixed behind every chapter; a veil deepens as you scroll past the hero ----
  const sceneHost = document.getElementById('brand-scene');
  const veil = h('div', 'brand__veil');
  veil.setAttribute('aria-hidden', 'true');
  sceneHost?.after(veil);
  if (motion) {
    triggers.push(ScrollTrigger.create({
      start: 0, end: () => window.innerHeight * 1.1,
      onUpdate: (self) => { veil.style.opacity = String(0.8 * self.progress); },
    }));
  } else {
    const deep = () => veil.classList.toggle('is-deep', window.scrollY > window.innerHeight * 0.6);
    addEventListener('scroll', deep, { passive: true });
    deep();
  }

  // ---- hero ----
  const hero = document.getElementById('brand-hero');
  const container = hero.querySelector('.container');
  const nameBlock = hero.querySelector('.brand__name-block');
  const bottleHost = hero.querySelector('[data-brand-bottle]');
  const nameEl = hero.querySelector('.brand__name');
  const kicker = nameBlock.querySelector('.label');
  const deva = nameBlock.querySelector('.deva');
  const rule = nameBlock.querySelector('.brand__rule');
  const myth = nameBlock.querySelector('.brand__myth');
  hero.dataset.side = cfg.side;
  hero.dataset.emblem = cfg.emblem;
  nameEl.dataset.len = nameEl.textContent.trim().length > 11 ? 'long' : nameEl.textContent.trim().length > 7 ? 'mid' : 'short';
  if (kicker && brand.abv == null) kicker.textContent = brand.category;
  deva?.removeAttribute('style');
  deva?.classList.add('brand__deva');
  // the name rises out of a mask
  const nameMask = h('span', 'brand__name-mask');
  nameEl.parentNode.insertBefore(nameMask, nameEl);
  nameMask.appendChild(nameEl);

  const emblemWrap = h('div', `brand__emblem brand__emblem--${cfg.emblem}`);
  emblemWrap.setAttribute('aria-hidden', 'true');
  emblemWrap.innerHTML = emblemSVG(slug, { title: false });
  const emblemSvg = emblemWrap.querySelector('svg');
  if (cfg.emblem === 'under') deva.after(emblemWrap);
  else if (cfg.emblem === 'above' || cfg.emblem === 'corner') kicker.before(emblemWrap); // in flow, so it can never overlap the copy (V1)
  else container.appendChild(emblemWrap);

  // hero entrance and the emblem drawing in, both on arrival
  let emblemTl = null;
  const entrance = gsap.timeline({ paused: true });
  if (motion) {
    emblemTl = drawEmblem(gsap, emblemSvg, { duration: 3.2 });
    gsap.set([kicker, deva, myth], { opacity: 0, y: 18 });
    gsap.set(nameEl, { yPercent: 108 });
    gsap.set(rule, { scaleX: 0, transformOrigin: cfg.side === 'left' ? '100% 50%' : '0 50%' });
    gsap.set(bottleHost, { opacity: 0, y: 40 });
    entrance
      .to(kicker, { opacity: 1, y: 0, duration: 1, ease: 'power3.out' }, 0)
      .to(nameEl, { yPercent: 0, duration: 1.5, ease: 'expo.out' }, 0.1)
      .to(deva, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out' }, 0.6)
      .to(rule, { scaleX: 1, duration: 1.4, ease: 'expo.out' }, 0.7)
      .to(myth, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out' }, 0.9)
      .to(bottleHost, { opacity: 1, y: 0, duration: 1.8, ease: 'expo.out' }, 0.25)
      .add(emblemTl, 0.4);
  }

  // a subtle pointer tilt on the photo (fine pointers only, never under reduced motion)
  if (motion && bottleHost && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const photo = bottleHost.querySelector('.brand__photo');
    const rx = gsap.quickTo(photo, 'rotationX', { duration: 0.9, ease: 'power3.out' });
    const ry = gsap.quickTo(photo, 'rotationY', { duration: 0.9, ease: 'power3.out' });
    const onMove = (e) => { ry(((e.clientX / innerWidth) - 0.5) * 9); rx(-((e.clientY / innerHeight) - 0.5) * 5); };
    addEventListener('pointermove', onMove, { passive: true });
    tweens.push({ kill: () => removeEventListener('pointermove', onMove) });
  }

  // slow idle turn on the full tier (the bottle's own idle stops once it is given a progress)
  const idle = { p: 0.5 };
  let scrubbing = false;
  let idleTween = null;
  if (full && motion && bottle) {
    idleTween = gsap.fromTo(idle, { p: 0.455 }, {
      p: 0.545, duration: 7, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true,
      onUpdate: () => { if (!scrubbing) bottle.setProgress(idle.p); },
    });
    tweens.push(idleTween);
  }
  bottle?.setActive?.(true);

  // ---- the three reveal lines (hero brands) ----
  let revealLines = [];
  let revealEl = null;
  if (brand.hero) {
    const pos = RHYTHM[cfg.rhythm];
    const lines = pickLines(brand.story.text);
    revealEl = h('ol', pinned ? 'reveal reveal--pinned' : 'reveal reveal--stack');
    revealEl.setAttribute('aria-label', `${brand.name}, in three lines`);
    revealEl.dataset.rhythm = cfg.rhythm;
    revealLines = lines.map((t, i) => {
      const li = h('li', 'reveal__line');
      li.dataset.side = pos[i][0];
      li.style.setProperty('--y', `${pos[i][1]}${window.CSS?.supports?.('height', '1svh') ? 'svh' : 'vh'}`);
      li.style.setProperty('--n', String(i));
      const no = h('span', 'reveal__no', ROMAN[i]);
      no.setAttribute('aria-hidden', 'true');
      const p = mark(h('p', 'reveal__text', t), brand.story.placeholder);
      li.append(no, h('span', 'reveal__rule'), p);
      revealEl.appendChild(li);
      return li;
    });
    if (pinned) hero.appendChild(revealEl);
    else {
      const sec = h('section', 'brand__section brand__revealsec');
      sec.id = 'brand-reveal';
      const c = h('div', 'container');
      c.appendChild(revealEl);
      sec.appendChild(c);
      hero.after(sec);
      revealOnScroll(revealLines, { start: 'top 86%', y: 32, stagger: 0.12, duration: 1.1 });
    }
  }

  // ---- hero scroll behaviour ----
  let engaged = false;
  const setEngaged = (on) => {
    if (on === engaged) return;
    engaged = on;
    scrubbing = on;
    if (on) { idleTween?.pause(); scene?.stop(); } else { if (started) { scene?.start(); idleTween?.play(); } }
  };
  if (pinned) {
    const spin = { p: 0.5 };
    const dx = () => {
      const r = bottleHost.getBoundingClientRect();
      return window.innerWidth * cfg.centerX - (r.left + r.width / 2 - gsap.getProperty(bottleHost, 'x'));
    };
    const turn = () => bottle?.setProgress(spin.p);
    const at = [0.2, 0.5, 0.8].map((f) => 2.8 + 6 * f - 0.35);
    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    tl.to(nameBlock, { opacity: 0, xPercent: cfg.side === 'right' ? -5 : 5, duration: 1.4, ease: 'power2.in' }, 0.2)
      .to(emblemWrap, { opacity: 0, duration: 1.4, ease: 'power2.in' }, 0.2)
      .to(bottleHost, { x: () => dx(), duration: 2.2, ease: 'power2.inOut' }, 0.5)
      .to(spin, { p: 0, duration: 2.2, ease: 'power2.inOut', onUpdate: turn }, 0.5) // front turns away to the back label
      .to(spin, { p: 1, duration: 6, ease: 'none', onUpdate: turn }, 2.8); // the full 360
    revealLines.forEach((li, i) => {
      tl.fromTo(li, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' }, at[i]);
      tl.fromTo(li.querySelector('.reveal__rule'), { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'expo.out' }, at[i] + 0.1);
    });
    tl.to({}, { duration: 0.6 }); // a short hold on the finished composition
    triggers.push(ScrollTrigger.create({
      trigger: hero, start: 'top top',
      end: () => `+=${Math.round(window.innerHeight * 3.4)}`,
      pin: true, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true,
      animation: tl,
      onUpdate: (self) => {
        setEngaged(self.progress > 0.025);
        scene?.setProgress(self.progress);
      },
    }));
  } else if (motion) {
    // gentle parallax: the bottle drifts up slower than the page, the emblem the other way
    tweens.push(gsap.to(bottleHost, {
      y: () => -window.innerHeight * 0.07, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 },
    }));
    tweens.push(gsap.to(nameBlock, {
      y: () => window.innerHeight * 0.05, opacity: 0.75, ease: 'none', // opacity stays readable (>= 4.5:1) as it scrolls away
      scrollTrigger: { trigger: hero, start: 'center top', end: 'bottom top', scrub: 0.6 },
    }));
    if (cfg.emblem === 'behind' || cfg.emblem === 'corner') {
      tweens.push(gsap.to(emblemWrap, {
        y: () => window.innerHeight * 0.1, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 },
      }));
    }
    triggers.push(ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom top', onUpdate: (self) => scene?.setProgress(self.progress) }));
  }

  // ---- story: words light with scroll; facts carry small source tags ----
  const storySec = document.getElementById('brand-story');
  if (storySec) {
    storySec.dataset.facts = cfg.facts;
    const c = storySec.querySelector('.container');
    c.textContent = '';
    const head = h('div', 'story__head');
    head.append(h('h2', 'label', 'The story'), h('span', 'story__rule'));
    const para = mark(h('p', 'story__text', brand.story.text), brand.story.placeholder);
    const facts = h('ul', 'facts');
    facts.setAttribute('aria-label', 'Facts');
    brand.facts.forEach((f) => {
      const li = mark(h('li', 'fact'), f.placeholder);
      li.dataset.source = f.source;
      li.dataset.sourceUrl = f.url;
      const a = h('a', 'fact__src label', SOURCE_LABEL[f.source] || f.source);
      a.href = f.url; a.target = '_blank'; a.rel = 'noopener';
      a.setAttribute('aria-label', `Source: ${SOURCE_LABEL[f.source] || f.source}, opens in a new tab`);
      li.append(h('span', 'fact__line'), h('span', 'fact__text', f.text), a);
      facts.appendChild(li);
    });
    c.append(head, para, facts);
    if (motion) {
      // per-word spans are only made when the paragraph is within 1.5 screens (not at load)
      wordsIO = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting && e.boundingClientRect.top >= 0) return;
        wordsIO.disconnect();
        scrubWords(para, { start: 'top 82%', end: 'bottom 52%', lift: true });
      }, { rootMargin: '150% 0px' });
      wordsIO.observe(para);
      revealOnScroll([...facts.children], { start: 'top 92%', y: 24, stagger: 0.12 });
      drawLine(head.querySelector('.story__rule'));
      facts.querySelectorAll('.fact__line').forEach((l) => drawLine(l, { start: 'top 96%' }));
    }
  }

  // ---- tasting notes (hidden when the brand has none) ----
  const notesSec = document.getElementById('brand-notes');
  const n = brand.notes;
  const noteItems = n ? [['Nose', n.nose], ['Palate', n.palate], ['Finish', n.finish]].filter(([, t]) => t) : [];
  if (notesSec && !noteItems.length) notesSec.remove();
  else if (notesSec) {
    const c = notesSec.querySelector('.container');
    c.textContent = '';
    c.appendChild(h('h2', 'label notes__title', 'Tasting notes'));
    const dl = mark(h('dl', 'notes'), n.placeholder);
    noteItems.forEach(([k, t], i) => {
      const d = h('div', 'note');
      const dt = h('dt', 'note__head');
      const no = h('span', 'note__no', ROMAN[i]);
      no.setAttribute('aria-hidden', 'true');
      dt.append(no, h('span', 'label note__k', k), h('span', 'note__line'));
      d.append(dt, h('dd', 'note__v', t));
      dl.appendChild(d);
    });
    c.appendChild(dl);
    if (motion) {
      const cols = [...dl.children];
      cols.forEach((d) => {
        gsap.set(d.querySelectorAll('.note__no, .note__k, .note__v'), { opacity: 0, y: 30 });
        gsap.set(d.querySelector('.note__line'), { scaleX: 0, transformOrigin: '0 50%' });
      });
      triggers.push(ScrollTrigger.create({
        trigger: dl, start: 'top 82%', once: true,
        onEnter: () => {
          cols.forEach((d, i) => {
            const tl = gsap.timeline({ delay: i * 0.28 });
            tl.to(d.querySelector('.note__line'), { scaleX: 1, duration: 1.3, ease: 'expo.out' }, 0)
              .to(d.querySelectorAll('.note__no, .note__k'), { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0.1)
              .to(d.querySelector('.note__v'), { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out' }, 0.3);
          });
        },
      }));
    }
  }

  // ---- the serve: one ritual card, same markup classes as the Rituals section ----
  const serveSec = document.getElementById('brand-serves');
  const serve = brand.serves?.[0];
  if (serveSec && !serve) serveSec.remove();
  else if (serveSec) {
    const c = serveSec.querySelector('.container');
    c.textContent = '';
    c.classList.add('serve');
    const copy = h('div', 'serve__copy');
    copy.append(
      h('h2', 'label', 'The serve'),
      mark(h('p', 'serve__name', serve.name), serve.placeholder),
      h('p', 'mute serve__hint', 'Turn the card for the method.'),
    );
    const li = h('div', 'ritual');
    li.dataset.brand = slug;
    const card = h('button', 'ritual__card');
    card.type = 'button';
    card.setAttribute('aria-pressed', 'false');
    const inner = h('span', 'ritual__inner');
    const front = h('span', 'ritual__face ritual__front');
    const mini = h('span', 'serve__emblem');
    mini.setAttribute('aria-hidden', 'true');
    mini.innerHTML = emblemSVG(slug, { title: false });
    front.append(
      h('span', 'ritual__no label', 'The serve'),
      mini,
      h('span', 'ritual__brand label', brand.name),
      h('span', 'ritual__serve', serve.name),
      h('span', 'ritual__turn label', 'The method'),
    );
    const back = h('span', 'ritual__face ritual__back');
    const how = mark(h('span', 'ritual__how', serve.how), serve.placeholder);
    const dv = h('span', 'ritual__deva deva', brand.devanagari);
    dv.lang = 'ne';
    back.append(h('span', 'ritual__no label', serve.name), how, dv);
    inner.append(front, back);
    card.appendChild(inner);
    card.addEventListener('click', () => card.setAttribute('aria-pressed', String(card.getAttribute('aria-pressed') !== 'true')));
    li.appendChild(card);
    c.append(copy, li);
    if (motion) {
      revealOnScroll([...copy.children], { start: 'top 88%', stagger: 0.12 });
      revealOnScroll(li, { start: 'top 90%', y: 48, duration: 1.2 });
    }
  }

  // ---- next and previous ----
  const nextSec = document.getElementById('brand-next');
  if (nextSec) {
    const next = brands[(idx + 1) % brands.length];
    const prev = brands[(idx - 1 + brands.length) % brands.length];
    const c = nextSec.querySelector('.container');
    c.textContent = '';
    c.className = 'container pager';
    const go = (b) => (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      transition.leave(`/brands/${b.slug}.html`);
    };
    const big = h('a', 'next');
    big.href = `/brands/${next.slug}.html`;
    big.rel = 'next';
    big.style.setProperty('--tint', next.tint);
    big.style.setProperty('--sprite', `url("${spriteUrl(next.slug)}")`);
    const bw = h('span', 'next__bottle');
    bw.setAttribute('aria-hidden', 'true');
    bw.append(h('span', 'next__shadow'), Object.assign(h('img', 'next__img'), { src: spriteUrl(next.slug), alt: '', loading: 'lazy', decoding: 'async' }));
    const nd = h('span', 'next__deva deva', next.devanagari);
    nd.lang = 'ne';
    big.append(
      h('span', 'next__glow'),
      h('span', 'label next__label', 'Next label'),
      h('span', 'next__name', next.name),
      nd,
      h('span', 'label next__cat', `${next.category}${next.abv != null ? ` · ${next.abv}% ABV` : ''}`),
      h('span', 'next__arrow'),
      bw,
    );
    big.addEventListener('click', go(next));
    const sub = h('div', 'pager__sub');
    const pa = h('a', 'pager__link');
    pa.href = `/brands/${prev.slug}.html`;
    pa.rel = 'prev';
    pa.append(h('span', 'label', 'Previous label'), h('span', 'name', prev.name));
    pa.addEventListener('click', go(prev));
    const all = h('a', 'pager__link pager__link--all');
    all.href = '/#range';
    all.append(h('span', 'label', 'All labels'), h('span', 'name', 'The Range'));
    sub.append(pa, all);
    c.append(big, sub);
    if (motion) {
      revealOnScroll([big, sub], { start: 'top 90%', y: 40, duration: 1.2, stagger: 0.15 });
      tweens.push(gsap.fromTo(bw, { yPercent: 8 }, {
        yPercent: -6, ease: 'none',
        scrollTrigger: { trigger: nextSec, start: 'top bottom', end: 'bottom bottom', scrub: 0.6 },
      }));
    }
  }

  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  const playIn = () => { if (motion) entrance.play(); };
  const failsafe = motion ? setTimeout(playIn, 9000) : 0;

  return createStub({
    ready: Promise.resolve(),
    resize() { ScrollTrigger.refresh(); },
    start() {
      started = true;
      clearTimeout(failsafe);
      playIn();
      if (!engaged) idleTween?.play();
      if (engaged) scene?.stop();
    },
    stop() { started = false; idleTween?.pause(); },
    setProgress() {},
    dispose() {
      clearTimeout(failsafe);
      wordsIO?.disconnect();
      triggers.forEach((t) => t.kill());
      tweens.forEach((t) => t.kill());
      entrance.kill();
      emblemTl?.kill();
      veil.remove();
    },
  });
}
