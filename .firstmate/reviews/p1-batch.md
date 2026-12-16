# P1 batch review (assistant)

**Before dispatching any P1 brief, check P0's report.** These briefs depend on things P0 is still building. Confirm it actually delivered:
- the exact CSS filenames the briefs own, already imported by the frozen entry: `gate.css`, `hero.css`, `bottles.css`, `scenes.css`, `sections.css`;
- the `dev/bottles.html` and `dev/scenes.html` entries in vite.config;
- `data/copy.js`, plus Devanagari names in `brands.js`;
- `three/renderer.js` with a documented API;
- markup hooks for the hero, the nav and every section.

So far P0 has placed `lazy.js` and `text.js` under `src/lib/`, not `fx/` or `home/`. Correct the paths in the briefs to match what P0 actually created.

---

## _p1-common.md: VERDICT: change
1. **The age gate will block every screenshot.** Headless runs use a fresh profile, so the gate shows on every capture. Define a dev-only `?gate=off` flag, honoured only in `import.meta.env.DEV`, and add it to common. gate-hero implements the flag and everyone else uses it. `?tier=lite|full` already exists in env.js.
2. **`--screenshot` can't capture scroll positions.** It only captures the top of the page. Either allow a scratchpad Node script that drives Chrome via `--remote-debugging-port` (Node 26 has a global WebSocket, so no deps), or allow a dev-only `?y=<px>` param. Without one of these, "2–3 scroll positions" can't be met, and crewmates will touch package.json to add puppeteer.
3. **Fix the emblem line spec here.** The house emblem (gate-hero) and the brand emblems (scenes) are drawn by different crewmates and will drift apart. Set one spec: viewBox 0 0 120 120, 1.25px stroke, round caps and joins, `stroke: var(--gold)`, no fills, at most 2 ideas per mark.
4. **Fonts in canvas.** Anything drawn into a canvas (labels, the split-flap) must `await document.fonts.load(...)` first, or a fallback serif gets baked in. That's a common cheap-looking bug.
5. **Add a "where your work is wired" line.** Each report should say which frozen-file hook it expects (selector or import path), so the first mate can wire it up at merge without guessing.

## p1-gate-hero.md: VERDICT: go (with notes)
1. **Gate DOM.** Build the gate's markup from JS, since index.html is frozen and the gate is JS-only anyway. The hero must use P0's existing hero markup and hooks. Request anything missing as a diff.
2. **Mist cost.** Render the fbm mist at half resolution and upsample, with at most 5 octaves. Skip bloom in lite, and use `adaptiveResolution`. Report the shader's GPU time at 1440 on an integrated GPU, if available.
3. **Shared noise code.** `src/fx/shaders/mist*` sits next to the `fx/**` folder owned by scenes. Keep your noise GLSL inside your own prefix and don't create a shared `fx/shaders/noise.*`, or the merge will collide.
4. **Nepali copy.** Check the Devanagari line for naturalness. "के तपाईं १८ वर्ष पुग्नुभएको छ?" reads more natural. Mark it with `data-placeholder` pending a native-speaker check.
5. **Return visit.** The return visit (a 1.2s flourish) must not delay the largest first paint. Show the hero title in the DOM underneath from the very first frame.
6. **The No path.** It must also work by keyboard. Focus moves to the exit card's heading, and there's a "Changed your mind?" link back.

## p1-bottles.md: VERDICT: change
1. **Contract gap: the focused bottle.** Sections calls `mountBottle` on 6 slots, but nothing in the contract says which slot is focused. Add `setActive(bool)` to the handle, or a `focus(slug)` on a shared Range group, and say exactly which in the report. Sections must use the same name.
2. **Liquid inside transmission glass.** Three's transmission pass only samples opaque objects. Make the liquid opaque (or render-ordered) so it shows through the glass, or it will vanish. Set `renderer.outputColorSpace` and the label texture's `colorSpace = SRGBColorSpace`, with anisotropy at 8 or more.
3. **Sprite rendering.** Transmission on a transparent background looks wrong. Render the sprites over the actual ink background (or bake soft edges) and check them on `--ink`. Use `scripts/render-sprites.mjs` (add it to the owned files) run with plain `node`, and don't touch package.json. Budget about 80 KB per webp.
4. **Challenger has no reference image** in `assets/brand/`. Shape its bottle as a generic, tasteful profile and mark it as a placeholder. Don't invent a "recognisable" match.
5. **Reference photos are only for shape.** The sprites and labels must be generated from your own 3D bottles, never cut from the reference photos.
6. **The label decides real versus toy.** Give it paper roughness and slight curvature shading, a printed-ink look (no glowing text), and a tiny lip or neck-foil detail. If the label is flat, the bottle reads as CGI no matter how good the glass is.

## p1-scenes.md: VERDICT: change
1. **Scope and model.** Nine scenes plus six emblems is a lot for one sonnet crewmate, and the emblems carry the classy look. Either move the six emblems to gate-hero (opus), which makes one hand for all the marks, or keep them here under the common line spec with a hard check against the house emblem.
2. **The background plan drifted from the captain's decision.** R3 said House = embers and Rituals = smoke and candlelight. The briefs now have House as still type and Rituals with embers, and `smokeCandle` has no user. Either the first mate records that this deviation was made for restraint, or switch Rituals back to `smokeCandle` and drop `embers` from home. Don't build a scene nobody mounts.
3. **Kitsch risks.** The "giant footprint trail", "kukri line motif" and "liquid caustics" can tip into theme-park. Keep each myth to one subtle element at 10–20% contrast, sitting behind type, with a still frame that looks good on its own. The footprint should be optional and off by default.
4. **Canvas budget.** Myth scenes share the brand page with the WebGL bottle, so a scene can only use WebGL if the bottle is the only other context. Default to canvas/SVG, and go through `renderer.js` if WebGL is unavoidable.
5. **Off-screen cost.** Scenes must use `lib/lazy.js` (P0's path) and stop off screen. The 4 ms budget should be measured with a performance trace and reported for each scene.

## p1-sections.md: VERDICT: change
1. **Where does transition.js live?** It's listed as `src/sections/transition.js`, but `brand.js` (frozen) must import `arrive()`. Confirm P0's import path matches, or have it requested. Build the overlay DOM from JS, since the html is frozen.
2. **The nav behaviour has no owned file.** Add `src/sections/nav.js`.
3. **The contract for the focused bottle.** Use the same `setActive` / `focus` API that bottles defines. Coordinate through the contract text in both briefs, not by guessing.
4. **The mobile Range must not be a plain list.** The captain wants the home "fully animated" on phones too. Use the lite 2.5D sprites in a vertical snap or stacked reveal. Fall back to a plain list only under reduced motion. Keep it keyboard-tabbable everywhere.
5. **Rituals on touch.** Toggle on tap (no sticky hover). Prefer a `<button aria-pressed>` on each card. Both faces must be in the DOM, with the hidden one `aria-hidden`.
6. **Since 1993.** The split-flap counting to a year is gimmicky if it spins for long. Keep it under 1.5s and run it once. Its tagged ICTC line must come from `brands.js` / `copy.js` with its source.
7. **Contact form.** No network calls at all, `novalidate` with our own inline errors, `autocomplete` attributes, and an `aria-live` success region.

## First mate
I accept everything. Decision drift: revert to the captain's R3 decision. The House gets `embers` (very sparse, behind the type) and Rituals gets `smokeCandle`. Since and Contact stay still. The emblems move to gate-hero (opus) under one shared line spec. Paths get fixed after the P0 report.
