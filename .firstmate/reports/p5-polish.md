# p5-polish report

STATUS: done
Branch: fm/p5-polish (worktree .worktrees/p5-polish). `npm run build` passes. No console errors on any page.

## Finding IDs
- F1 fixed. Cause: `.facts` (auto margin, max-content width 816px) widened the layout viewport; plus the Bandipur emblem specificity at phone width. Fixed in brand.css, plus `html{overflow-x:clip}`, `.nav__links` wrap. scrollWidth == innerWidth on home, 6 brands, 404 at 375 and 768 (probe) and at 1440.
- F2 done. Home: initGate/initHero/initHouse sync; Range/Rituals/Since/Contact built after first paint and idle via IntersectionObserver (Range margin 150%, others 100%, 12 s idle fallback), a hash target (and every lazy section above it) is built at once and the deep link is re-seated after layout settles. At idle and never mid-pin: ScrollTrigger.sort + refresh + Lenis resize. Range pin refreshPriority -1. `#range` reserves 100svh before it is built. Brand page: story words are split only within 150% of the viewport. Lighthouse (QA method, remembered key, mobile emulation, median of 3, this Mac):
  - Before: home perf 89 (a11y 100, TBT 338, CLS 0.111), Yeti perf 100 (a11y 91; 94 with the gate).
  - After: home perf 94 (a11y 100, TBT 276, CLS 0 to 0.111 varies), Yeti perf 99 (a11y 100, TBT 37, CLS 0.03). Both are above the 75 target. These numbers are not comparable to the QA numbers (59/74): this Mac is far faster than that run's throttled setup. A 4x CPU scroll through home at 375: 2 long tasks over 100 ms (162 ms, 165 ms).
- F2b done: lite tier has no pin by construction (pinned = full && wide); brand chapters are now built after `tierReady` so a probe-downgraded GPU never gets the pin. 4x CPU scroll of Yeti at 375: one 180 ms task, nothing near 2.4 s or 6.1 s.
- F3 fixed. `WORD_FLOOR = 0.56` (lib/text.js) and `--word-floor: .56` (sections.css). Story text also lifts colour bone to #fff6e0 so the lit state still reads. axe: 16 runs (8 pages x 375/1440) have 0 violations (QA: 60-66 per brand page). Also raised the hero-fade opacity on brand pages (0.35 to 0.75). **Note for p4: house.js still uses `gsap.set(words,{opacity:0.16})`; change it to `var(--word-floor)` / `WORD_FLOOR` from lib/text.js.**
- F4 fixed: all 8 footers use a text wordmark "Highland Distillery" (Bodoni italic) plus the inline static house emblem.
- F5 fixed (gate/index.js): setProg no longer rewrites aria-valuenow after the role is removed. Probed: no aria-*/role left on the signature.
- F6 fixed: brand pages now `<main id="main">` (brandPage.js reads `#main`); tasting notes `<dl>` now div > dt/dd only (numerals and rule moved into the dt). axe clean.
- F7 checked: /404.html served directly; axe 0 violations, viewport meta fine, noindex, has main#main, no overflow at 375/1440.
- F8 fixed: Range aria-label starts with the visible name ("Bandipur, Blended Malt..., 42.8%. Enter"). axe clean.
- F9 fixed: ritual cards have the standard 2px gold-hi `:focus-visible` ring (verified computed outline).
- F10 fixed: focus moves to the "Thank you." heading (tabindex -1) after a valid submit (verified).
- F11 fixed: `.nav.is-hidden:focus-within { transform:none }` (verified: focused link brings nav to top 0).
- F12 fixed: pinned reveal lines widened (30vw / max 520px; stair 34vw / 560px) with `text-wrap: balance`; checked on Yeti at 1440 (3 even lines, about 22ch).
- F13 skipped (p4 owns the House). F15 skipped (p4). F16 deferred (renderer.js/env.js untouched). F17 skipped (first mate). F18 list only, no change.
- F14 fixed (three/bottle.js): after context loss the stage is rebuilt on `webglcontextrestored` (or after 3 s), max 2 retries. Verified by loseContext/restoreContext on the Range: canvas 1 to 0 to 1.
- F19: no action (informational).
- V1 fixed: Yeti emblem ('corner') now sits in the flow above the category line (never overlaps); shots yeti-before-1440-0.png vs yeti-after-1440-0.png.
- V2 done: Highlander-only glass patch (glass.js): frosted satin shoulders/base with an icy veil, clear window at label height, cool blue glint; sprites highlander-{l,front,r}.webp re-rendered against :5188. GPU: ANGLE (Intel, ANGLE Metal Renderer: Intel(R) UHD Graphics 630). Shots: highlander-before.png / highlander-after.png (l, front, r).

## Files changed
src/main.js, src/brand.js, src/lib/text.js, src/gate/index.js, src/sections/{brandPage,range,contact}.js, src/three/bottle.js, src/three/materials/glass.js, src/styles/{base,brand,sections}.css, index.html (footer only), brands/*.html (main id, footer), 404.html (footer), public/bottles/highlander-*.webp. Never touched hero/house/mistRidge/pour/renderer/env/vite.config/package.json.

## Screenshots
.firstmate/reports/p5-polish/: {bandipur,gurkhas-guns,yeti,highlander,virgin,challenger}-375-{0,1400,3200}.png and -1440-{0,2600}.png, yeti-before/after, highlander-before/after, home-1440-*.png, home-footer-375-99999.png.

## Requested frozen-file changes
- vite.config.js (first mate): preload Inter Tight 300/500 and Tiro Devanagari woff2. Home CLS 0.111 under Lighthouse is the hero container re-flowing on web-font swap (LH cause: those 3 fonts); this is hero territory (p4) so I left it. The QA run had CLS 0, so it is environment-sensitive.

## Open
- p4: use `--word-floor` in house.js (above). Merge: I merge first; main.js now lazily builds sections, p4 should keep initHero/initHouse sync.
