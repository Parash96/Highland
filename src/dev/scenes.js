// /dev/scenes.html test page (owned by P1-scenes). Phase 0: every scene name as a static gradient.
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/scenes.css';
import { mountScene } from '../fx/index.js';

document.querySelectorAll('[data-scene-demo]').forEach((el) => mountScene(el, el.dataset.sceneDemo));
