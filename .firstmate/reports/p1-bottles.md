# p1-bottles report

STATUS: done
Branch: fm/p1-bottles (worktree .worktrees/p1-bottles). main is merged in, with no conflicts. Last commit 6c41ea8.

## What was built
- **Full tier** (`src/three/bottle.js` + `src/three/bottleModel.js`):
  - **Geometry:** a lathe-style bottle built from `bottleProfiles.js`, using a superellipse cross-section (polar form). Gurkhas & Guns is square, Highlander is a flask, Virgin has a soft rectangular section. The section eases back to a round neck.
  - **Glass:** MeshPhysicalMaterial with transmission 1, IOR 1.5 and roughness 0.05. A small shader patch keeps clear glass from turning milky on the transparent canvas, so reflections and the brass rim add light over the page.
  - **Inside the glass:** an opaque liquid with a view-dependent glow (amber whiskies). The vodkas get a thin meniscus band and a faint blue body instead.
  - **Closures:** a foil capsule on Bandipur and Virgin, knurled metal caps, and a wooden stopper on Yeti.
  - **Floor:** a contact shadow and an amber caustic pool.
  - **Lighting:** a dimmed RoomEnvironment with softbox and brass strips, through PMREM (`materials/studio.js`).
  - **Condensation:** droplets, runs and mist as procedural normal and roughness maps. The `cold` option turns it on; it defaults to on for the vodkas.
  - **Motion:** a slow idle sway. `setProgress` drives the turn and the lift, pointer tilt works on desktop, and a horizontal drag turns the bottle on touch.
- **Labels** (`src/three/labelTexture.js`): all of it is our own canvas art. Bodoni Moda and Inter Tight, Devanagari, a brass fine-line border, a line emblem per brand, and ABV and volume only where they are known.
  - The art is painted three times: colour (paper grain, ink printed with multiply), ORM (the foil is metal and glossy) and bump.
  - Neck collars on Highlander and Challenger.
  - **Back labels on every bottle (your note 2):** a sourced fact as the batch note (never placeholder copy), "Highland Distillery · Nepal", and ABV and volume. Yeti's full-wrap label carries its back panel across the seam.
  - A full 360° turn reads correctly: see sheet-back.png and sheet-side.png. Brand pages can pass `turn: Math.PI * 2` to mountBottle, so setProgress sweeps a full turn. The default turn is ±0.75 rad.
- **One canvas** (`acquireRenderer('bottles')`). Only the active mount renders live glass; the others show sprites.
  - `setActive(bool)` moves the canvas between slots. The outgoing slot shows its sprite at once and the incoming canvas fades in over 700 ms. I sampled 14 frames across hand-offs on the home Range: there is no empty or flashing frame (range-handoff-frames.png).
  - The first full-tier mount on a page goes live on its own unless `active: false`.
  - The stage stops rendering when the mount is offscreen or stopped. If WebGL context is lost, every mount falls back to sprites.
- **Lite tier:** sprites at `public/bottles/<slug>-{l,front,r}.webp`, 20–61 KB each (limit 80). They are rendered from the 3D bottles by `scripts/render-sprites.mjs`, which has no dependencies: it drives Chrome over the DevTools protocol with Node's built-in WebSocket. Alpha comes from rendering each view over black and over white and differencing the two.
  - Display is 2.5D: the front sprite, plus the 3/4 views that dissolve in as the turn passes ±0.27 rad, a masked sheen and a tint glow moving in parallax.
  - There is no idle motion on lite (to save battery).
- **Reduced motion:** a single static front sprite. Reduced motion wins over any `quality` the caller passes; range.js passes `'lite'` for reduced.
- **Handle:** `{ ready, resize, start, stop, setProgress, setHover, setActive, setCold, dispose }`. `ready` resolves when the front sprite has decoded.
- **Test page:** `dev/bottles.html` (src/dev/bottles.js).
  - The grid has Tier (Auto/Full/Lite/Reduced) and Cold toggles, a progress slider and an fps readout. Click a card to make it the live bottle.
  - `?solo=<slug>&p=&turn=` shows one large bottle, `?label=<slug>` shows the label canvases, `?render=sprites` is what the sprite script uses, and `?y=` scrolls for screenshots.

## Verification
- `npm run build` passes after the merge. It warns that the three chunk is 744 kB, over the 700 kB limit (see requested change).
- **Screenshots:** headless Chrome on the real GPU (ANGLE Metal, AMD), all with `?gate=off`.
  - Pages: dev grid in full, lite and reduced; solo bottles; home Range in full at two positions, lite, and 375 lite; Bandipur and Yeti brand pages at 1440; Gurkhas & Guns at 375; side and back views.
  - No console errors, and no horizontal overflow at 375.
- **Frame rate:** 60 fps median (p95 frame 16.8 ms) on the dev grid and on the home Range with 1 live and 5 sprite bottles. That was measured headless on this Mac's AMD Radeon Pro 5300M; it is not a test on a weak GPU.
- **Reference comparison** (compare-*.png, compare-all.png; ours on the left, the reference on the right):
  - Bandipur, Yeti and Highlander are clearly recognisable.
  - Gurkhas & Guns (square decanter) and Virgin (tall and slim) read as the right family, but they are shorter and stubbier than the real bottles. The frozen profiles limit this (see requested change).
  - Challenger has no reference.
  - My honest read: they read as premium product renders, not toys. I don't recommend the stills fallback.

Screenshots: /Users/parash/Developer/highland-group/.firstmate/reports/p1-bottles/ (compare-all.png, compare-<slug>-1440.png, dev-grid-1440-{full,full-scrolled,lite,reduced}.png, dev-375-{full,lite}.png, home-range-1440-{a,b,lite}.png, home-range-375-lite.png, range-handoff-frames.png, brand-*.png, sheet-back.png, sheet-side.png)

## Files changed
- New: src/three/bottleModel.js, src/three/labelTexture.js, src/three/materials/{studio,maps,glass,liquid,closure}.js, scripts/render-sprites.mjs, public/bottles/*.webp (18 files)
- Rewritten: src/three/bottle.js, src/styles/bottles.css, src/dev/bottles.js
- bottleModel.js is a new file in three/, outside the brief's exact file list. PLAN says P1-bottles owns three/.

## Requested frozen-file changes
1. vite.config.js: the three chunk grew because RoomEnvironment and PMREM land in it. It still loads lazily, on the full tier only.
```diff
-    chunkSizeWarningLimit: 700, // three.js core is ~600 kB minified; it loads lazily, full tier only
+    chunkSizeWarningLimit: 800, // three.js core + RoomEnvironment/PMREM (~745 kB); it loads lazily, full tier only
```
2. vite.config.js, dev only (optional): `server.watch.ignored` contains `'**/.worktrees/**'`, so a dev server started inside a worktree never sees file edits. I worked around it with a scratch config. A fix is to drop that pattern and rely on worktrees not being under another worktree's root, or to ignore only `path.resolve('.worktrees')` when the root is the main checkout.
3. bottleProfiles.js (optional, shape fidelity): give Gurkhas & Guns a taller neck and cap (neck y0 2.0 to 2.55, cap height 0.55) and Virgin a narrower body. Today I approximate both with `slim` in bottleModel.js SHAPES. If the profiles change, re-run `node scripts/render-sprites.mjs <devUrl>`.

## For the other crews
- Sections and P2-brand: `setActive(true)` on the focused slot (range.js already does this). Pass `turn: Math.PI * 2` for a full scroll-driven turn on brand pages. On the lite tier the turn is shown as front/3/4 views plus a slight rotateY; a full 360 only appears on the full tier.
- The bottle fills the slot (`.hd-bottle` is height 100%). The bottle base sits about 5% above the slot's bottom edge, to leave room for the shadow.

## Open
- Highlander's cold mist makes it read a little like plastic on the Range. It is tunable: set `cold: false`, or lower the mist roughness in maps.js.
- Lite sprites are 480×800. On large 2× displays in lite mode the label text is soft. That is acceptable for phones; render at 600×1000 if the brand pages use lite at large sizes.
