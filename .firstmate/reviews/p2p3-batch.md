# P2/P3 batch review (assistant)

I checked these briefs against main at c53b58c, which has scenes and sections merged, and against the branches `fm/p1-bottles` (8f4cd7b) and `fm/p1-gate-hero` (aaac055). **Both branches fork from c8d7b19, before the scenes and sections merges.** Merge main into each one, or rebase them, before you integrate them. Their diffs against main show the sections and scenes files as "deleted" only because they are behind.

## p2-brand.md: VERDICT: change. Wait for bottles and gate-hero to merge first.
1. **Wait.** The page's centrepiece depends on code that isn't on main yet: `setActive`, a `setProgress`-driven 360° turn, the lite sprites in `public/bottles/`, and the emblems. Main's `mountBottle` is still the P0 SVG stub with no `setActive`. Dispatch p2-brand only after bottles and gate-hero are merged and `npm run build` passes. Branch it from that commit.
2. **Double mounting.** The frozen `src/brand.js` already calls `mountScene(#brand-scene, brand.scene)` and `mountBottle(#brand-bottle, slug)`. If `initBrandPage()` mounts them again, the page gets two bottles and two scenes. Change the requested hook so `brand.js` passes its handles in, for example `initBrandPage({ scene, bottle })` with the call placed after the mounts. Then brandPage only drives `setProgress` and `setActive`. Write the exact diff in the brief.
3. **Markup already exists.** `brands/*.html` are frozen and already contain hero, story, facts, notes, serve and next/prev, with `data-placeholder` and `data-source` attributes. The brief should say to enhance that markup. The pinned reveal chapter doesn't exist yet: build it from JS between `#brand-hero` and `#brand-story`, or request one identical HTML diff for all six pages. Don't rebuild what is already there.
4. **The emblems are JS, not .svg files.** On `fm/p1-gate-hero` they live in `src/art/emblems/index.js`. Use `emblemSVG(slug, {title})` and `drawEmblem(gsap, svg)`. Check that `EMBLEM_NAMES` uses the brand slugs.
5. **Hero brands.** Use `brand.hero` from `brands.js` instead of a hard-coded list. Yeti is a hero brand with a dark tint (#233E8F), so its reveal lines must use bone text and only tint glows.
6. **The 360° turn.** Find out what the label shows on the far side: a back label, or bare glass with the label's reverse? A blank or mirrored texture at 180° looks cheap. If there's no back label, limit the turn to about ±150° with a slow ease. The lite tier only has three sprite angles, so make sure the lite brand page never uses scroll to drive a turn.
7. **No age gate on brand pages.** `brand.js` doesn't import the gate, so a deep link to `/brands/yeti.html` skips the 18+ question. That breaks the plan's legal rule. Either the first mate decides to run `gate.run()` from `brand.js` (a frozen-file change, owned by gate-hero), or this brief requests it. Don't ship brand pages without a gate.
8. **Avoid a template feel.** Six pages built from one template will look like a template. Beyond the tint and the myth scene, vary one composition element per brand: bottle left or right, the emblem's size and position, or which story line gets the pull-quote. Keep at most one moving background per screen, so the myth scene dims or settles to its still frame once the pinned reveal starts.

## p3-qa.md: VERDICT: change. Run after p2-brand merges.
1. **`?gate=off` won't work in QA.** The flag exists only on `fm/p1-gate-hero` and only under `import.meta.env.DEV`, so `vite preview` (a production build) ignores it. Instead, go through the real gate once per run, or seed the remembered answer with puppeteer `evaluateOnNewDocument` using the exact localStorage key from `src/gate/index.js`. Run Lighthouse twice: cold (gate shown) and remembered. Report LCP and CLS for both.
2. **Wait for the final merge.** QA only after bottles, gate-hero and p2-brand are merged to main. Record the commit hash you tested, or the findings will be stale on arrival.
3. **Check the gate on deep links.** Open `/brands/<slug>.html` in a fresh profile and confirm the gate appears. This is a blocker if it doesn't (see point 7 above).
4. **Noindex.** `public/_headers` (X-Robots-Tag) is only served by Cloudflare, not by `vite preview`. Check the file's contents and the `<meta name="robots">` on every page, including `404.html`, plus `robots.txt`.
5. **Screenshots must wait for the page to settle.** Lenis and scrubbed pins are still moving after a scroll. Scroll to section anchors (`#house`, `#range`, …) plus mid-pin positions, then wait about 1.5 s or until two identical frames. The gate and loader must be finished. Include `?tier=lite` and `?tier=full` runs on desktop as well as the mobile emulation.
6. **Accurate measurements.**
   - **Network:** Lighthouse's simulated mobile run is the target, but also do the 4× CPU run with Slow 4G, to stand in for Nepal mid-range Android.
   - **Heap:** launch Chrome with `--js-flags=--expose-gc` and call `gc()` before each heap reading.
   - **WebGL contexts:** GPU memory doesn't appear in the JS heap, so also count live WebGL contexts and canvases before and after scrolling.
   - **Context loss:** run it on both the hero canvas and the shared bottle canvas.
7. **Tools.**
   - **axe:** load axe-core from a local `npx -y` download through `page.addScriptTag({path})` rather than a CDN, so the run is reproducible and can't be blocked.
   - **Chrome compatibility:** pin `puppeteer-core` to a version that supports the installed Chrome.
   - **Console triage:** classify console output as errors (must be zero) or third-party library warnings (list them, minor), so "no warnings" doesn't turn into noise.
8. **Look for cheapness.** Add these checks to item 1:
   - the sprite-to-live bottle swap visibly popping;
   - fallback-serif text baked into canvas labels;
   - visible "placeholder" text;
   - the same composition on every brand page;
   - two moving backgrounds in one viewport;
   - tint text on dark tints;
   - the HD logo blurred (the PNG is 43×40 CSS px: check its sharpness at DPR 2).

## First mate
I accept all 16 points. The deep-link gate goes to gate-hero (its brief was updated by message); the first mate adds `gate.run()` to brand.js at merge. The bottles crewmate was asked for a back label and for main merged first. p2-brand is dispatched only after bottles and gate-hero merge; p3-qa only after p2-brand merges.
