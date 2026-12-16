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
import { bySlug } from './data/brands.js';
import { mountScene } from './fx/index.js';
import { mountBottle } from './three/bottle.js';
import { transition, initTransition } from './sections/transition.js';
import { initNav } from './sections/nav.js';
import { gate } from './gate/index.js';

const slug = document.body.dataset.brand;
const brand = bySlug[slug];

initSmooth();

const sceneHost = document.getElementById('brand-scene');
const bottleHost = document.getElementById('brand-bottle');
const modules = [initTransition(), initNav()];
if (brand) {
  if (sceneHost) modules.push(mountScene(sceneHost, brand.scene));
  if (bottleHost) modules.push(mountBottle(bottleHost, slug, { interactive: true }));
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
