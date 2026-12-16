// /dev/bottles.html test page (owned by P1-bottles). Phase 0: the six static bottle stubs.
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/bottles.css';
import { mountBottle } from '../three/bottle.js';

document.querySelectorAll('[data-bottle-slot]').forEach((slot) => mountBottle(slot, slot.dataset.bottleSlot, { interactive: true }));
