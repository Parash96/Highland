# Brief: p5-polish (sonnet, port 5188)

## Captain's intent
As attractive as possible while still classy, and working well for real visitors, most of them on mid-range Android phones.

## Spec
Fix the QA findings in `.firstmate/reports/p3-qa.md` (read it fully), plus two visual items.

**Do NOT touch** (another crewmate, p4-hero-pour, owns these right now): `src/gate/hero.js`, `src/styles/hero.css`, `src/fx/mistRidge*`, `src/fx/pour/**`, `src/sections/house.js`.

**Unfrozen for this task:** `src/main.js`, `src/brand.js`, `index.html` (footer and Range markup only, never the hero), `brands/*.html`, `404.html`, `src/styles/base.css`.

Fix list (account for every ID in your report):
- **F1 (major):** brand-page nav and width at 375 and 768. No horizontal overflow on any page (`scrollWidth == innerWidth`). The nav wraps or collapses as on home. `.brand-scene` and `.scene` are sized to the viewport.
- **F2 (major), performance:** defer the section and ScrollTrigger inits until after first paint and idle, and start the heavy sections (Range, Rituals, Since, Contact) lazily with IntersectionObserver. Avoid creating per-word spans at load for text far below the fold. Target Lighthouse mobile perf ≥ 75 on home (remembered) and Yeti (remembered). Report before and after numbers, using the QA method (`npx -y lighthouse` against the installed Chrome, with the remembered key seeded in localStorage).
- **F3 (major):** unlit scroll-lit words get an opacity floor so they reach ≥ 4.5:1 (about 0.45 or more). The lit effect must still read clearly, so raise the lit state's contrast or glow if needed.
- **F4 (major):** remove the HD logo from the footers. Use a text wordmark "Highland Distillery" plus the house fine-line emblem (`src/art/emblems`).
- **F5:** gate loader `aria-value*` cleanup in `src/gate/index.js`.
- **F6:** add `<main id="main">` and fix the `<dl>`.
- **F7:** re-test `/404.html` directly and fix anything wrong.
- **F8:** Range aria-labels start with the visible name.
- **F9:** standard `:focus-visible` ring on the ritual cards.
- **F10:** move focus to the thank-you heading after a valid submit.
- **F11:** the nav reveals on `:focus-within`.
- **F12:** widen the brand pull quotes to about 18–22ch, with no 1–2 word lines.
- **F13:** optional. Ignore it: the House is being rebuilt by p4.
- **F14:** re-promote the live bottle after `webglcontextrestored`.
- **F15:** skip (p4).
- **F16:** DEFERRED until p4 merges. Do not touch renderer.js or env.js.
- **F17:** skip (the first mate handles `vite.config`).
- **F18:** list only; no change.

Visual items:
- **V1:** on the Yeti brand page, the emblem overlaps the category line and the title (`.firstmate/reports/p2-brand/yeti-1440-0.png`). Re-place it so nothing overlaps at any width.
- **V2:** the Highlander bottle frost still reads flat grey. Make it read as frosted glass with a clear label window and a cool blue glint, through the Highlander-only override in `src/three/materials/glass.js`. Re-render the Highlander sprites (`scripts/render-sprites.mjs` against YOUR port).

## Definition of done
- Every ID is accounted for, with evidence.
- Lighthouse before and after.
- Screenshots of the brand pages at 375 and 1440 (no overflow), Yeti before and after, and Highlander before and after.
- `npm run build` passes, with no console errors.

## Assistant's advice
1. **Files you own** (in addition to the unfrozen list):
   - `src/sections/{brandPage,range,rituals,contact,nav}.js`
   - `src/styles/{sections,brand}.css`
   - `src/lib/text.js` (F3), `src/gate/index.js` (F5, minimal; never touch the gate-to-hero hand-off) and `src/three/bottle.js` (F14)
   - `src/three/materials/glass.js`, `public/bottles/highlander-*` and `scripts/render-sprites.mjs` (V2)
2. **main.js ordering.**
   - `initGate`, `initHero` and `initHouse` stay synchronous, in that order, at the top. Only Range, Rituals, Since and Contact go behind idle or an IntersectionObserver.
   - Use a rootMargin of at least 150vh for the Range, so its pin exists well before the user reaches it. Then, at idle and never while the user is inside a pin: `ScrollTrigger.sort()`, `ScrollTrigger.refresh()` and a Lenis resize.
   - If the location hash targets a lazy section (`#range`, `#rituals`, `#contact`), initialise it immediately.
   - Give the pins an explicit `refreshPriority`: hero first, Range second.
3. **Measure first.** Take a Performance trace and confirm that every render loop (scenes, bottles) stops off-screen and before `is-ready`. Fix runaway loops before restructuring init. Report the median of 3 Lighthouse runs.
4. **F2b (new).** Yeti at 375 had 2.4 s and 6.1 s long tasks scrolling into the pinned 360° reveal. The lite tier must have NO pin. Fix it in `brandPage.js`.
5. **F3.** Floor of at least 0.52 opacity (about 5:1), defined once as `--word-floor` (text.js / sections.css). Do not edit house.js; note the variable in your report for p4. Avoiding per-word spans at load applies only to brandPage.js.
6. **F16** is deferred (see the fix list).
7. **Markup.** F4: inline the house emblem as static SVG in the footers. index.html: change only the footer and Range markup. F7: check `/404.html` directly.
8. **Merge order.** You merge first. Your Lighthouse numbers are interim. For V2, render the Highlander sprites against port 5188 from your worktree and report the GPU name.

## Common rules
Follow `/Users/parash/Developer/highland-group/.firstmate/briefs/_p1-common.md` in full: worktree `.worktrees/p5-polish`, branch `fm/p5-polish`. The frozen-file exceptions listed above apply. Write the report to `.firstmate/reports/p5-polish.md`.
