# STATUS: done

Branch: `fm/p1-gate-hero` (worktree `.worktrees/p1-gate-hero`). `main` is merged in with no conflicts, and `npm run build` passes after the merge. The branch has 4 commits; the last is 516d83c.

## What was built
- **House emblem + 6 brand emblems** (`src/art/emblems/`). All follow the shared line spec: viewBox 200, stroke 1.25, round caps and joins, stroke `var(--gold)`, and dots or "1995" as the only fills. The house emblem is a double moon ring around two jagged snow peaks, with a crescent moon, valley mist lines and laurel sprigs only outside the lower ring. It is deliberately unlike the HD logo, which has a wreath and solid triangles. The brand emblems are: Bandipur (a roofline with a temple, sunrise and rays), G&G (crossed kukris in a laurel), Yeti (a footprint in a ring of snowflakes), Highlander (a glacier peak with a sun), Virgin (a honey drop with a V crest and honeycomb) and Challenger (a pine ridge with 1995). `emblemSVG(name)` returns the markup; `drawEmblem(gsap, svg)` draws it in with stroke-dashoffset (every stroke has `pathLength=1`).
- **Gate** (`src/gate/index.js`). It enhances the existing `#gate` markup and does not rebuild it.
  - **First visit:**
    - An ink pre-paint cover (`@media (scripting: enabled)`, home only, with a 3 s failsafe).
    - The emblem draws in for about 2.6 s, while a brass hairline ring around it acts as the real progress stroke. It creeps toward 90% until `gate.run()` is called and fonts are ready, then completes.
    - The emblem then moves (FLIP) into the dialog: the HD logo (unaltered, 30px) with "Highland Distillery · Est. 1993", then "Are you 18 or older?" in Bodoni italic, the Nepali line in Tiro (`data-placeholder`), "Yes, I am" / "No", and a 30-day note.
  - **Dialog behaviour:**
    - The dialog has `aria-modal`, the background is `inert`, and the Tab focus trap is verified.
    - Esc does nothing (verified).
    - Scroll is locked, and Lenis is kept off with `data-lenis-prevent`.
  - **"Yes":**
    - The answer is saved in localStorage (`hd-age-ok`) for 30 days.
    - The copy falls away and the emblem un-draws.
    - The ring opens: `#hero` is raised above the gate and revealed through a growing `clip-path: circle()`, with a brass ring and an echo ring riding the edge (1.6 s, power3.inOut).
    - The hero title slams in as the ring opens.
  - **"No":** a card (focusable, `tabindex=0`) reads "Come back when you're 18. *Highland will keep.*", then the responsible-drinking line, then "Go back".
  - **Return visit:** a 1.2 s emblem flourish, then a quick ring open. The hero title starts its slam at t=0, underneath, so LCP never waits for the flourish.
  - **Without JS** the page shows normally.
  - **Dev only:** `?gate=off` skips the gate and `?gate=reset` forgets the answer. Both are gated by `import.meta.env.DEV`, so production can't bypass the age gate through the URL.
  - **Deep links to brand pages** (the review-gate requirement): when `#gate` is missing, `gate.run()` builds the same markup from JS. It runs a short loader (1.4 s draw) and asks the question. On "Yes" the emblem swells and the gate dissolves; there is no hand-off to a hero. It resolves at once if the answer is remembered. This was verified on `/brands/yeti.html` by calling `gate.run()` from the page: focus is trapped, Esc is ignored, Tab cycles, the promise resolves after "Yes", and there are no console errors.
- **Hero** (`src/gate/hero.js`, `styles/hero.css`).
  - Layout is a centred composition: kicker label, then "HIGHLAND" in Bodoni Moda italic uppercase (up to 270px), then हाइल्याण्ड with a soft brass glow, then the line from `copy.js`, then a scroll cue with a travelling brass hairline.
  - The title stays HTML. I kill lib/slam.js's ScrollTrigger for the title and replay its line structure with a slower expo.out rise plus a letter-spacing settle, triggered by the gate opening.
  - The hero owns its ScrollTrigger, mapping top→bottom to `scene.setProgress`. Scrubbed, the title lifts away, the Devanagari and the line follow at their own rates, and the scene counter-drifts by 22%. There is no pin.
  - `ready` resolves when the scene is ready, or after 4 s at most.
- **mistRidge scene** (`src/fx/mistRidge.js`, `src/fx/mistRidge/*`, `src/fx/shaders/mistRidge.glsl.js`).
  - **Full tier:** one canvas through `acquireRenderer`.
    - A mist pass renders into a half-resolution target, packing 4 fbm mist banks into RGBA. The fbm is a baked tileable 5-octave value-noise texture, read twice per bank (one domain warp).
    - A full-resolution composite draws the sky gradient, twinkling stars, a faint moon with its glow, and 5 analytic ridgelines from slate to ink. The far peaks get moonlit faces, snow and a silver rim. The mist banks sit between the ridges, followed by a bottom fade to ink, a vignette and film grain.
    - The camera push is a pinhole projection per layer, so near ridges drop out and the near mist bank thickens and then parts. There is slight pointer parallax.
    - Shaders are compiled with `compileAsync`. The scene adapts its resolution, stops off screen (IntersectionObserver), and falls back to the lite layers if the WebGL context is lost.
  - **Lite tier:** the same ridge function in JS (`ridges.js`) drives layered SVGs. Mist strips are baked fbm on a canvas, drifting with compositor-only transforms. Stars are drawn once on two canvases, one of them twinkling, plus a CSS moon and grain. The push becomes per-layer scales.
  - **Reduced motion:** the lite layers as one still frame. On full tier the lite layers act as the poster under the canvas, and their textures are baked only if WebGL never arrives.
  - `fx/index.js` (owned by scenes) already auto-loads `mistRidge*.js`, but the hero imports `mountMistRidge` directly.

## Verification
- `npm run build` passes, including after `git merge main`.
- Headless Chrome screenshots, taken with puppeteer-core from the npx cache (not added to `package.json`) against the build preview and dev, show **no console errors or warnings** in any flow: desktop full tier on Metal (WebGL confirmed live), 375×812 lite on mobile emulation, reduced motion, and desktop lite.
- **4× CPU throttle trace** (production build, full tier; load → gate → Yes → wheel through the hero and back):
  - **Longest task: 554 ms.** This is the initial evaluation of the home bundle (every section's init). Of it, `initGate` + `initHero` take about 35 + 36 ms at 4×. I measured them by instrumenting `main.js` temporarily; that change was reverted and not committed.
  - After boot, the longest task is 103 ms (layout from the sections' ScrollTrigger refresh). The click on "Yes" costs 60 ms (style recalc from removing `inert`). Scroll and scene frames stayed under about 55 ms, with 5 tasks over 50 ms in the whole run.
  - Runs varied with machine load; one noisy run showed more 100–200 ms frames.
  - The lite textures and stars now bake after first paint, one per task, through a table-driven fbm. That cut `initHero` from 183 ms to 36 ms at 4×.

### Screenshots (`.firstmate/reports/p1-gate-hero/`)
- **Gate:** `d1440-gate.png`, `m375-gate.png`, `reduced1440-gate.png`
- **"No" card:** `d1440-no.png`
- **Ring opening mid-way:** `d1440-opening.png`
- **Hero after "Yes", at scroll 0 and at 50%:** `d1440-hero0.png`, `d1440-hero50.png`, `m375-hero0.png`, `m375-hero50.png`
- **Return visit:** `d1440-return-mid.png` (flourish), `d1440-return.png`, `m375-return.png`
- **Reduced motion:** `reduced1440-hero0.png`
- **Lite tier:** `lite1440-hero0.png`, `lite1440-hero50.png`
- **Brand deep link:** `brand-gate.png`
- **Emblem sheet:** `emblem-sheet.png`

## Requested frozen-file changes
1. `src/brand.js`: protect deep links with the gate (review-gate requirement).
```diff
@@ imports
 import { transition, initTransition } from './sections/transition.js';
 import { initNav } from './sections/nav.js';
+import { gate } from './gate/index.js';
@@ bootstrap
 Promise.all(modules.map((m) => m.ready))
+  .then(() => gate.run())
   .then(() => transition.arrive())
```
   Optionally, to stop brand content flashing before the gate on a first deep link, extend the pre-paint cover in `gate.css` (my file) to `body[data-page='brand']`. **Only do this together with the diff above**, because without the gate import the cover would hold for its 3 s failsafe.
2. `src/data/copy.js` (optional, for consistency): `gate.question` → `'Are you 18 or older?'`, `gate.nepali` → `'के तपाईं १८ वर्ष पुग्नुभएको छ?'`, `gate.yes` → `'Yes, I am'`. The gate sets these at runtime from its own constants, so nothing breaks if this is skipped.
3. None needed in `index.html`, `main.js` or `vite.config.js`.

## Open
- The Nepali line is marked `data-placeholder` and needs a native speaker's review.
- Brand emblems: ARCHITECTURE.md lists brand emblems under P1-scenes, but this brief gave them to me. They live in `src/art/emblems/`, and nothing on main uses them yet.
- Vite's watcher ignores `**/.worktrees/**` (frozen `vite.config.js`), so a dev server running inside a worktree never sees edits; I restarted it with `--force` after each change. This is worth telling other crewmates.
- The `three` chunk is 742 kB and trips the 700 kB warning. It loads lazily on the full tier only, and the limit lives in frozen `vite.config.js`.
- On the 375 lite tier the far range sits behind the title; it is fine, but it is less dramatic than desktop.
