// Home bootstrap. FROZEN after P0: modules are wired here through their contracts; P1 crewmates
// replace module bodies, never this file. Three.js loads lazily (dynamic import) and only on the full tier.
import './styles/tokens.css';
import './styles/base.css';
import './styles/gate.css';
import './styles/hero.css';
import './styles/sections.css';
import './styles/brand.css';
import './styles/bottles.css';
import './styles/scenes.css';

import { perfTier } from './lib/env.js';
import { initSmooth } from './lib/smooth.js';
import { initSlams } from './lib/slam.js';
import { initSplitFlap } from './lib/splitflap.js';
import { gate, initGate } from './gate/index.js';
import { initHero } from './gate/hero.js';
import { initHouse } from './sections/house.js';
import { initRange } from './sections/range.js';
import { initRituals } from './sections/rituals.js';
import { initSince } from './sections/since.js';
import { initContact } from './sections/contact.js';
import { initTransition } from './sections/transition.js';
import { initNav } from './sections/nav.js';

initSmooth();
initSlams();
initSplitFlap();

const modules = [
  initGate(),
  initHero(),
  initHouse(),
  initRange(),
  initRituals(),
  initSince(),
  initContact(),
  initTransition(),
  initNav(),
];

let resizeT;
addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => modules.forEach((m) => m.resize()), 150);
});

document.documentElement.dataset.tierBoot = perfTier;

Promise.all(modules.map((m) => m.ready))
  .then(() => gate.run())
  .then(() => {
    modules.forEach((m) => m.start());
    document.documentElement.classList.add('is-ready');
  })
  .catch((err) => {
    console.warn('Startup issue, the static page stays usable:', err);
    document.documentElement.classList.add('is-ready');
  });
