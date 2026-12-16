# Architecture

Vite multi-page app, vanilla JS, GSAP + ScrollTrigger, Lenis, Three.js (dynamic import, full tier only). Static output in `dist/`.

## Contracts
Every mount/init returns `{ ready: Promise, resize(), start(), stop(), setProgress(0..1), dispose() }` (see `src/lib/contract.js`, `createStub`). Sections own the ScrollTriggers; modules only receive progress. Each real module defines a lite-tier and a reduced-motion path.

| Contract | Signature |
|---|---|
| bottle | `mountBottle(el, slug, { interactive, quality }) -> contract + setHover(bool)` |
| scene | `mountScene(el, name, opts) -> contract`; names: mistRidge, embers, ridgeParallax, smokeCandle, myth:dawn (Bandipur), myth:brass (G&G), myth:snow (Yeti), myth:ice (Highlander), myth:honey (Virgin), myth:forest (Challenger) |
| gate | `gate.run() -> Promise<void>` (resolves after "Yes" or at once if remembered) |
| sections | `initHouse/Range/Rituals/Since/Contact(root) -> contract` |
| transition | `transition.leave(href)`, `transition.arrive()`; `initTransition() -> contract` |
| renderer | `acquireRenderer(owner, container, opts) -> handle | null` (max 2 live canvases, DPR <= 1.5, adaptive resolution) |
| profiles | `bottleProfiles[slug]`: lathe points, height, neck, cap, glass, liquid, label (schema in file header) |

Phase 0 bodies are static stubs. Home bootstrap order: init all modules, await `ready`, `gate.run()`, then `start()` on all.

## Tiers (`src/lib/env.js`)
`full` WebGL bottles and scenes. `lite` (phone or weak GPU): 2.5D layered images, CSS/canvas scenes, particles <= 1500. `reduced` (prefers-reduced-motion): no scrub or parallax, WebGL paused on a still frame, final readable state. DPR capped at 1.5. Read `perfTier`, `lite`, `quality` at use time (live bindings). One moving background per screen; the hero title is the largest first paint and is plain HTML.

## File ownership
| Owner | Files |
|---|---|
| P0 (frozen after) | index.html, brands/*.html, 404.html, src/main.js, src/brand.js, styles/tokens.css, styles/base.css, package.json, package-lock.json, vite.config.js, wrangler.jsonc, three/renderer.js, three/bottleProfiles.js (schema), data/copy.js, data/brands.js, lib/*, README.md, ARCHITECTURE.md |
| P1-gate-hero | gate/*, fx/mistRidge.js, styles/gate.css, styles/hero.css |
| P1-bottles | three/bottle.js, three/labelTexture.js, lite sprites, dev/bottles.*, src/dev/bottles.js, styles/bottles.css |
| P1-scenes | fx/index.js and the other fx/* scenes, brand emblems, dev/scenes.*, src/dev/scenes.js, styles/scenes.css |
| P1-sections | sections/*, tint-wipe transition, styles/sections.css |
| P2-brand | brand-page behaviour and styles/brand.css |

Needing a change to a frozen file: list it in your report; the first mate applies it. Note: index.html and brand pages were generated once from copy.js and brands.js; edit them by hand afterward.
