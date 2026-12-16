# Brief: p1-gate-hero (opus, port 5181)
## Captain's intent
Use an "Are you 18+?" page like Santioni's age gate, merged with a designed loader. The first ten seconds must be stunning and classy.
## Spec
Owns: `src/gate/**`, `src/styles/gate.css`, `src/styles/hero.css`, `src/fx/mistRidge.js` (+ any `src/fx/mistRidge/*` and `src/fx/shaders/mist*`), `src/gate/hero.js` (P0 already wires initHero into main.js). The gate markup already exists in index.html (#gate, hidden), so enhance it from JS rather than rebuilding it.
1. **House emblem.** Our own fine-line SVG: two peaks inside a sun/moon ring with laurel hints, brass stroke, drawn in with stroke-dashoffset while loading. It must be distinct from the HD logo. The real HD logo sits small above the question, unaltered.
2. **Age gate.** A modal dialog: focus trap, `aria-modal`, Esc does nothing. "Are you 18 or older?" with के तपाईं १८ वर्ष पुग्नुभयो? beneath in Tiro Devanagari, and buttons "Yes, I am" / "No". "Yes" is stored in localStorage for 30 days; on a return visit, play only a 1.2s emblem flourish. "No" shows a polite exit card: "Come back when you're 18. Highland will keep." plus the responsible-drinking line. Without JS, the page simply shows (the gate is JS-only).
3. **Gate to hero.** On "Yes", the emblem's ring scales and opens (clip-path circle) onto the hero.
4. **Hero, full tier.** One WebGL canvas: layered night ridgelines (slate to ink), a star field, volumetric fbm mist rolling between the ridges, a faint moon glow, and film grain. On scroll, the camera pushes forward through the mist and the title lifts away.
5. **Hero, lite tier.** Layered SVG ridges with a CSS/canvas mist drift.
6. **Reduced motion.** A still frame.
7. **Title.** "HIGHLAND" in Bodoni Moda italic, huge, slammed in with lib/slam.js; हाइल्याण्ड glows softly in brass beneath; one line of copy from `data/copy.js`. The hero title is HTML and is the largest first paint.
## Definition of done
Screenshots: the gate (1440 and 375), the hero after "Yes" at scroll 0 and at 50% of the hero, a return visit, and reduced motion. Exceptional quality, comparable to Active Theory work, with no jank in 4× CPU throttle tracing (report the longest task).
## Assistant's advice
- Build the gate markup from JS (index.html is frozen); add the `?gate=off` dev flag.
- Mist: half-resolution render target, ≤ 5 fbm octaves, no bloom on lite. Keep shader chunks under a `mist*` prefix.
- Nepali line: use "के तपाईं १८ वर्ष पुग्नुभएको छ?" and mark it `data-placeholder` for native review.
- The return-visit flourish must never delay the hero title (LCP).
- The "No" card is keyboard-focusable and has a "Go back" control.
- ALSO OWNS the art: `src/art/emblems/**`. The house emblem plus 6 brand emblems (Bandipur hill-town roofline at dawn, G&G crossed kukris in a laurel, Yeti a footprint in a snow ring, Highlander a glacier peak with a sun, Virgin a honey drop with a V crest, Challenger pine ridge with "1995"), all under the shared line spec, with an emblem sheet screenshot.
