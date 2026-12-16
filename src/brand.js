// Brand-page bootstrap. FROZEN after P0. Reads <body data-brand="slug">.
import './styles/tokens.css';
import './styles/base.css';
import './styles/gate.css';
import './styles/hero.css';
import './styles/sections.css';
import './styles/brand.css';
import './styles/bottles.css';
import './styles/scenes.css';

import { initSmooth } from './lib/smooth.js';
import { tierReady } from './lib/env.js';
import { bySlug } from './data/brands.js';
import { mountScene } from './fx/index.js';
import { mountBottle } from './three/bottle.js';
import { transition, initTransition } from './sections/transition.js';
import { initNav } from './sections/nav.js';
import { gate } from './gate/index.js';
import { initBrandPage } from './sections/brandPage.js';

const slug = document.body.dataset.brand;
const brand = bySlug[slug];

initSmooth();

const sceneHost = document.getElementById('brand-scene');
const bottleHost = document.getElementById('brand-bottle');
const modules = [initTransition(), initNav()];
if (brand) {
  const scene = sceneHost ? mountScene(sceneHost, brand.scene) : null;
  const bottle = bottleHost ? mountBottle(bottleHost, slug, { interactive: true, turn: Math.PI * 2 }) : null;
  if (scene) modules.push(scene);
  if (bottle) modules.push(bottle);
  // F2b: the chapter choreography (and its pin) is built only once the tier is trustworthy, so a weak GPU that
  // the first renderer probe downgrades to lite never gets a pinned 360 reveal.
  let page = null;
  modules.push({
    ready: tierReady.then(() => { page = initBrandPage({ scene, bottle, brand }); return page.ready; }),
    resize: () => page?.resize(),
    start: () => page?.start(),
    stop: () => page?.stop(),
    setProgress: () => {},
    dispose: () => page?.dispose(),
  });
} else if (slug) {
  console.warn('brand.js: unknown brand', slug);
}

let resizeT;
addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => modules.forEach((m) => m.resize()), 150);
});

Promise.all(modules.map((m) => m.ready))
  .then(() => gate.run())
  .then(() => transition.arrive())
  .then(() => {
    modules.forEach((m) => m.start());
    document.documentElement.classList.add('is-ready');
  })
  .catch((err) => {
    console.warn('Startup issue, the static page stays usable:', err);
    document.documentElement.classList.add('is-ready');
  });
