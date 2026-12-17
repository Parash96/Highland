# Brief: p2-brand (sonnet, port 5185)

## Captain's intent
Each brand gets its own page when clicked. As attractive as possible while still classy, with animation on the product and the background.

## Spec
Owns: `src/sections/brandPage.js` (new), `src/styles/brand.css`. Requested hook: `src/brand.js` must call `initBrandPage()`. The first mate applies that one-line change before you start; check that `src/brand.js` imports it. If it doesn't, list the hook in your report.

Build the shared brand page template, driven by `<body data-brand>` and `data/brands.js`, for all 6 brands. Chapters, top to bottom:
1. **Arrival.** `transition.arrive()` is already wired. The myth scene (`mountScene(bg, 'myth:<x>')`, mapping in PLAN.md) fills the viewport behind everything.
2. **Hero.**
   - Huge brand name in Bodoni italic, with its Devanagari name in brass beneath.
   - The category and ABV line.
   - The brand's fine-line emblem from `src/art/emblems/<slug>.svg`, drawn in with stroke-dashoffset.
   - The bottle via `mountBottle(el, slug, {interactive:true})` at the right of the page, with a slow idle turn and `setActive(true)`.
3. **Hero brands only (Bandipur, gurkhas-guns, Yeti): a pinned "bottle reveal" chapter.** Scroll rotates the bottle 360° through `setProgress`, while 3 short story lines (from `brands.js` story, split) fade in on alternating sides. Other brands get a simple unpinned story block.
4. **Story.** The full story paragraph with scroll-lit words (`text.js` `splitWords` with your own timeline, as p1-sections did). Show the facts with small source tags. Placeholder facts are only marked with `data-placeholder`, never as visible text.
5. **Tasting notes.**
   - Nose, palate and finish in three columns with brass hairlines, staggered in.
   - Hide this chapter if the brand has no notes.
6. **The serve.** One ritual card, reusing the rituals card style and markup classes from `sections.css`.
7. **Next and previous.** A large next-brand link with its tint and bottle silhouette. It uses `transition.leave`.
8. **Footer.** Already present.

Tint: set `--tint` from the brand data on `<body>`. Use it only for glows, lines and fills, never for body text, except Bandipur, G&G and Virgin, which may use it for large display text (≥ 24px).

Lite tier: the 2.5D sprite bottle from `mountBottle`, with no pin (the chapters stack). Reduced motion: everything is static and in its final state.

## Assistant's advice
- Start from main AFTER bottles and gate-hero are merged (the first mate dispatches you then).
- Hook: DONE on main. `src/brand.js` mounts the scene and the bottle (with `turn: Math.PI * 2`), then calls `initBrandPage({ scene, bottle, brand })` from `src/sections/brandPage.js` (currently a stub you replace). Do NOT mount them again; drive the passed handles (`setProgress`, `setActive`, `start`/`stop`).
- Bottles have back labels, so a full 360° turn is fine on the full tier. A sibling crewmate (p2-bottle-shapes) is adjusting the bottle profiles and sprites in parallel; do not touch `src/three/**` or `public/bottles/**`.
- The brand-page markup already exists in `brands/*.html` (hero, story, facts, notes, serve, next/prev). Enhance it; build only the pinned reveal chapter from JS.
- Emblems come from `src/art/emblems/index.js` (`emblemSVG(slug)`, `drawEmblem(gsap, svg)`), not .svg files.
- Use the `brand.hero` flag in brands.js, not a hard-coded list. On Yeti (dark tint), reveal lines are bone-coloured.
- Rotation: if the bottles report says they have a back label, a 360° turn is fine; otherwise limit it to ±150°. On the lite tier (3 sprite angles), do not scroll-drive rotation; use a gentle parallax instead.
- Avoid a template look: each brand gets one composition difference (bottle left or right, emblem placement, reveal line rhythm), configured per brand in your module. While the pinned reveal is active, the myth scene settles to a still frame (scene.stop() / start()), so there is never more than one moving background.

## Definition of done
Screenshots of all 6 brand pages at 1440 and 375, at the hero, mid-reveal (hero brands only) and the notes. No console errors. `npm run build` passes. At most 1 pinned section. At most 2 live canvases (bottle plus nothing else: myth scenes are canvas 2D).

## Common rules
Follow `/Users/parash/Developer/highland-group/.firstmate/briefs/_p1-common.md` in full: worktree `.worktrees/p2-brand`, branch `fm/p2-brand`, frozen files, `?gate=off`, the screenshot method, commits and the report at `.firstmate/reports/p2-brand.md`.
