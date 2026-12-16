# STATUS: done
Branch: fm/p1-scenes (worktree .worktrees/p1-scenes). Not merged or pushed.

## Files changed
src/fx/index.js (real mountScene), src/fx/base.js (shared canvas runner, rng/noise/ridge helpers), src/fx/scenes/{embers,smoke,smokeCandle,ridgeParallax,dawn,brass,snow,ice,honey,forest}.js, src/styles/scenes.css, src/dev/scenes.js. Screenshots in .firstmate/reports/p1-scenes/.

## Design
- All scenes are canvas 2D (smokeCandle too: no WebGL, so renderer.js is not used and the home canvas budget is untouched). ridgeParallax is 4 SVG layers moved by setProgress.
- Tiers: full = DPR <= 1.5 at display rate; lite = DPR 1, 30 fps, fewer elements; reduced = one still frame, setProgress ignored. CSS gradient per scene on `.scene[data-scene]`, so even before canvas paint the backdrop is complete.
- Offscreen scenes pause (IntersectionObserver), and ResizeObserver rebuilds. Handles expose `.stats` ({avg,max}) for dev. `mountScene(el, name, {tier})` accepts a tier override (default follows lib/env.js).
- Per brief advice: emblems skipped (moved to gate-hero). One subtle element per myth: dawn = town + rising light, brass = smoke + glint sweep, snow = snowfall on blue night, ice = facets + light band, honey = soft light bands, forest = pine ridges + mist. Placement: embers behind House, smokeCandle behind Rituals, ridgeParallax behind Range.
- mistRidge: index.js auto-loads `src/fx/mistRidge*.js` via import.meta.glob (exports `mountMistRidge`, `mount` or default, called as fn(el, opts)); falls back to a gradient stub until it exists. gate-hero should keep that export shape or edit this one branch in index.js at merge.

## Measured draw cost (main-thread ms/frame, headless Chrome on this Mac, avg / max)
embers 0.13/0.28, smokeCandle 0.10/0.23, myth:dawn 0.09/0.22, myth:brass 0.13/0.26, myth:snow 0.18/0.30, myth:ice 0.87/1.31 (heaviest, lite 0.39), myth:honey 0.12/0.27, myth:forest 0.08/0.18, ridgeParallax 0 per frame (SVG transform on progress). Lite 375px: all 0.05-0.19 (ice 0.19). All far under 4 ms. Not measured on a real phone or with CPU throttle (QA item).

## Verification
npm run build passes. Dev page /dev/scenes.html (scene buttons, full/lite/reduced toggle, auto-cycle, grid, ?scene= ?tier= ?p= ?grid=1) driven by src/dev/scenes.js with puppeteer-core in scratch. No console errors on any scene at 1440 full/lite and 375 lite.

## Screenshots
.firstmate/reports/p1-scenes/<scene>-1440.png, <scene>-375.png, <scene>-1440-lite.png (scene = embers, ridgeParallax, smokeCandle, myth-dawn, myth-brass, myth-snow, myth-ice, myth-honey, myth-forest). No emblems sheet (moved to gate-hero). Reduced-motion still frames were not screenshotted separately (same draw path at a fixed time; toggle on the dev page).

## Requested frozen-file changes
None.

## Open
- Scenes are deliberately very low contrast; sections may need to raise opacity via CSS on `.scene` if they read too faint behind real content.
- Scene root `.scene` is absolute inset 0: containers must be positioned.
