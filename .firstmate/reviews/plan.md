VERDICT: change

The phase shape (P0 stubs, then parallel P1, merge, brand pages, QA) is right. Before you dispatch, fix file ownership, renderer and context budgeting, the missing art/asset tasks, and two model tiers.

1. **Index.html, main.js and CSS will conflict.** P1-gate-hero and P1-sections both have to edit `index.html`, `src/main.js` and the shared CSS imports. P0 has to write all of these, final in shape: every section's markup with ids and `data-*` hooks, the hero included; `main.js` calling `initGate / initHero / initHouse / initRange / initRituals / initSince / initContact` through the stubs; and a `styles/main.css` that already `@import`s one empty `sections/<name>.css` per owner. In P1, nobody touches `index.html`, `main.js`, `tokens.css`, `base.css`, `package.json` or `vite.config.js`. If a crewmate needs a change there, it goes in their report and the first mate applies it at merge. Each brief should list the files its crewmate owns, and anything outside that list is off-limits.
2. **Assign `three/renderer.js` and the WebGL context budget.** `three/renderer.js` sits under P1-bottles' folder, but P1-scenes and P1-gate-hero need it as well. Have P0 write it and freeze it. Also, GNR built one renderer per scene, whereas this plan says "one shared renderer" without saying how. With 6 Range slots × `mountBottle`, plus ridgeParallax, plus mistRidge, that's 8 or more contexts, and phones and Safari drop contexts early. Pick one approach now: either one canvas for the whole Range road with 6 bottles in one scene, or a scissor/viewport renderer that draws into slots. Put the rule in the contract: at most 2 live WebGL contexts per page, with the rest lazily disposed through `fx/lazy.js`. Only the focused Range bottle is a live transmission mesh. The others are pre-rendered sprites or low-cost material copies.
3. **The contracts need more detail.** Add these to the P0 stubs:
   - **Lifecycle:** each stub returns a `ready` Promise and has a `resize()` (or listens to `resize` itself).
   - **Tier:** each stub reads `lite`/`quality` from `env.js` at mount time and handles its own lite fallback.
   - **Reduced motion:** under reduced motion, `setProgress` snaps to a final frame and nothing animates.
   - **Scroll ownership:** sections create the ScrollTriggers and call `setProgress`, and modules never create triggers themselves.
   - **Bottle data:** the `bottleProfile` schema (lathe points, neck/shoulder, cap type, label rect, glass tint, liquid colour). It goes in `data/brands.js`, so P0 and P1-bottles must agree on it before P1 starts.
   - **Scene names:** settle the list. The architecture lists `myth/{dawn,snow,brass}`, but the contract names six myth scenes.
4. **Some work has no owner.**
   - **Transition (the main gap):** the tinted wipe with a bottle silhouette has no owner, and the ported `transition.js` is GNR's "amp flicker", which is the wrong idiom. Give it to P1-sections or P2-brand.
   - **Emblem and line art:** the house emblem SVG, a fine-line emblem per brand, and the myth motif art. These carry the "classy" look.
   - **Lite-tier assets:** layered PNGs per bottle for the 2.5D lite tier. Without them, lite has nothing to show.
   - **Stock imagery and AI stills:** sourcing, plus a licence log.
   - **Copy pass:** the voice brief has no writer.
   - **Small pieces:** favicon/OG (noindex anyway), `robots.txt` Disallow plus an `X-Robots-Tag` header in wrangler, 404, a Devanagari font subset, and the nav/footer polish owner.
5. **Data dependency.** P0 fills `brands.js` from the brand-assets report. That report has landed, but the brief didn't cover Challenger (and Junge Kaji appeared in the assets). Run a short follow-up for Challenger's facts and label tint, or let P0 put "placeholder" in Challenger's fields. Either way, the tints in MASTER should cite the report's hex for each brand.
6. **Model tiers.** Two tasks need more than sonnet.
   - **P1-bottles:** physically convincing glass (MeshPhysicalMaterial transmission/thickness/IOR, PMREM environment, liquid meniscus, a label with paper roughness) is the hardest and most visible task. Use opus, or sonnet with an opus review gate on screenshots.
   - **P1-gate-hero:** the volumetric fbm mist shader also merits opus.
   - **Unchanged:** sections and scenes are fine on sonnet. Keep QA on sonnet, because haiku will miss visual judgement. P2-merge by the first mate is fine.
7. **Worktree mechanics.** Put the worktrees in `highland-group/.worktrees/` and gitignore it. Note the home directory is itself a git repo, so never `git add` from `~`. Each worktree needs its own `npm ci`. Give each crewmate a distinct `vite --port 51xx --strictPort` so parallel dev servers don't collide. Commit `package-lock.json` in P0 with every dependency, since it's protected afterwards. Commit after each P1 task, and have the first mate merge in a fixed order (sections → scenes → bottles → gate-hero) and run `npm run build` after each merge.
8. **Performance.**
   - **three.js loading:** load three with dynamic `import()` behind `tierReady`, so the lite tier and the gate screen don't parse it before first paint.
   - **LCP:** make it the HTML hero title (Bodoni, preloaded), not a canvas.
   - **DPR:** lower the cap from MASTER's 1.75 to GNR's proven 1.5 and use `adaptiveResolution`. A full-screen volumetric mist plus transmission at 1.75 will miss 60fps on integrated GPUs.
   - **Gate:** the age gate must not count against LCP or CLS. Reserve its layout and render the hero underneath it.
   - **Phone check:** add a real mid-range Android check, or Chrome CPU throttling at 4× with `?tier=lite`. Lighthouse alone is not enough.
9. **Accessibility gaps.**
   - **Range:** the pinned horizontal Range needs a vertical stacked fallback under reduced motion, keyboard-reachable slots, and visible focus.
   - **Rituals:** the flip cards must flip on focus and Enter, not on hover only, with both faces readable by screen readers.
   - **Split-flap:** needs `aria-label` with the final value.
   - **Scroll-lit words:** must exist as real text in the DOM.
   - **Gate "No" path:** define it (a polite exit page, no trap).
   - **Contrast:** bone text on red #E34036 is about 3.4:1, which fails AA for normal text, so use ink on red or bone at large sizes only. The tints #233E8F (Yeti), #1F5A3A (Challenger) and probably #1090D0 are far below 4.5:1 on ink. Never use tints for text, only for fills, glows and lines.
10. **What would make it look cheap.**
   - **Bottles:** procedural lathe bottles with flat canvas labels read as "CGI toy". If the bottle test page doesn't pass a screenshot review by the assistant or the first mate against the reference crops, fall back to high-quality stills with 2.5D parallax. Don't ship mediocre 3D.
   - **Effect soup:** mist + embers + parallax ridge + smoke/candle + 6 myth scenes + 3D bottles everywhere is too much. Enforce MASTER's "one accent per view" and "one moving background per viewport". Let 30–40% of the screens be still type on ink.
   - **Placeholders:** visible "[placeholder]" strings and lorem in a pitch look unfinished. Write plausible copy and mark it in `data-placeholder` and in a notes file instead.
   - **Clichés:** flip cards and the split-flap counter are GNR concert idioms. Restyle them in fine brass line and Bodoni so they don't read as a template.
   - **Images:** AI-generated stills need a curation pass, with no hands, no warped text and no labels showing.
11. **The QA bar is good; make it measurable.**
   - **Results:** check in the per-page screenshots plus a pass/fail table.
   - **Frame times:** add a "no long tasks > 200 ms during scroll" check in a DevTools trace on the home page.
   - **Lifecycle:** check context loss and recovery with `WEBGL_lose_context`, and that dispose works (scroll down and back 3× with no memory growth).
   - **Fallbacks:** run `?tier=lite` and `?tier=full`, plus a no-WebGL run where every scene shows its DOM fallback.
12. **Brand and legal risks are covered.** Add one more: use the client's real logo only in the nav and the gate, at its original proportions and colours. Never recolour or animate-distort it. The bottle label art must stay clearly our own interpretation, which matches the "nothing traced" rule.

## First mate
I accept all 12 points, with these specifics:
- 5: Copy goes to P0 (`src/data/copy.js` + brands.js, plausible text, `data-placeholder` attributes). Line art: P1-gate-hero does the house emblem, P1-scenes the brand emblems. Lite-tier stills: P1-bottles renders PNG sprites from its own 3D bottles. Imagery: no stock photos; everything is procedural or illustrated, which avoids licensing. Transition: P1-sections writes a new tint wipe; GNR's amp transition is not ported.
- 6: P0 marks Challenger facts as placeholders (only "Est. 1995 · The Original Blended Malts" is verified from the label).
- 7: Opus for P1-bottles and P1-gate-hero.
- 11: One moving background per screen. The House and Contact screens are still type on ink.
- Captain decisions 2026-12-16: local merges into main are allowed; the real HD logo goes in the nav and gate, unaltered.
