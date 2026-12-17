# STATUS: done

Branch: fm/p2-brand (worktree .worktrees/p2-brand). main (including p2-bottle-shapes) is merged in; build passes.

## Files changed
src/sections/brandPage.js (replaces the stub), src/styles/brand.css. Nothing else. Hook was already in src/brand.js. No frozen-file changes needed.

## What was built
- Backdrop: myth scene made `position: fixed` (full viewport) with an ink veil that deepens over the first screen. --tint is set on body from brands.js.
- Hero: Bodoni italic name rising from a mask, Devanagari in brass, category and ABV line, emblem drawn in with stroke-dashoffset, bottle with slow idle sway through setProgress (the bottle's own idle stops once it gets a progress) and setActive(true).
- Per-brand composition (LAYOUT in brandPage.js): bottle side, emblem placement (behind, under name, above, corner), reveal-line rhythm, which side the facts sit.
- Pinned bottle reveal for brand.hero brands (Bandipur, G&G, Yeti): the hero itself is the single pin (3.4 viewports). The name fades, the bottle glides to centre (0.68 on Yeti), turns to the back label, then sweeps a full 0..1 (360 deg) through setProgress while three lines (the 3 shortest story sentences) fade in on alternating sides (stair rhythm on Yeti). The myth scene is stop()ed once the reveal engages (progress > 0.025) and start()ed when back at the top, so hero keeps the live scene.
- Story: words light on scroll via scrubWords (not pinned); facts with small source tags (Company, Retailer, Press) linking to the source. Placeholder text only gets data-placeholder.
- Tasting notes: three columns, roman numeral, brass hairline drawing in, staggered. Section is removed if no notes.
- The serve: ritual card using the sections.css classes (front: brand emblem; back: how + Devanagari).
- Next/previous: big next-brand panel with its own tint glow and sprite silhouette, hover lift; click goes through transition.leave. Prev and All labels below.
- Lite tier (and any width <= 820): sprite bottle, no pin, no scroll-driven rotation, gentle parallax, reveal lines stack as a section. Reduced motion: no tweens, no pin, all final state (veil toggles by a class).

## Deviation to know about
The 360 starts from the front but bottle.setProgress maps 0..1 to a turn centred on the front, so a one-direction loop from the front would need a 1 -> 0 wrap, which the bottle's pose smoothing would unwind visibly. Instead: front turns away to the back (p .5 -> 0), pauses at the back label as line I appears, then sweeps p 0 -> 1 (a full 360). The sequence ends on the back label.

## Verification
- npm run build passes. Pinned sections: 1. Live canvases: 1 (the bottle); scenes are canvas 2D.
- Headless Chrome (puppeteer-core, scratch only) with ?gate=off, 6 brands at 1440x900 (full tier) and 375x812 (lite): no console errors or warnings; no horizontal overflow at 375 (checked G&G, Virgin).
- Checked after merging p2-bottle-shapes: bottle placement and the 360 reveal with the new G&G, Virgin shapes look right.
- Screenshots in .firstmate/reports/p2-brand/: <slug>-1440-0 (hero), -1700 (mid reveal, hero brands; for others scroll 1700 is the story), -notes; <slug>-375-0, -reveal (stacked lines or story), -notes.

## Open
- Mid-reveal at 375 is the stacked version (no pin on lite) by design.
- Scroll-to screenshot of line II and III mid-reveal not saved separately; Bandipur shows all three at the end of the pin in my working shots.
