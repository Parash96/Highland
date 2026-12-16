# Brief: P0 scaffold

## Captain's intent
A website for Highland Distillery (Nepal). It is a pitch piece that should be "as attractive as possible while still classy", with animation on both the products and the backgrounds. There is one long animated home page, and each brand has its own page that opens on click. Inspiration: santionispirits.com. Animation reference: the captain's own gnr-concept.

## Spec
Build the foundation of `/Users/parash/Developer/highland-group` so that four crewmates can work in parallel afterwards without touching shared files. Read these first, all of them: `docs/PLAN.md`, especially "Revisions after the assistant review", `design-system/MASTER.md` and `.firstmate/crew.md`.

1. **Repo.** Run `git init` inside `/Users/parash/Developer/highland-group`. The home folder `~` is itself a git repo, so always run git with `-C /Users/parash/Developer/highland-group` and never from `~`. Add a `.gitignore` covering node_modules, dist, .worktrees/, .lavish/, .firstmate/archive/, assets/brand/ (reference-only) and .DS_Store.
2. **Vite MPA.** Use Vite (match gnr-concept's version) with entries for `index.html`, `brands/{bandipur,gurkhas-guns,yeti,highlander,virgin,challenger}.html`, `404.html`, and dev pages `dev/bottles.html` and `dev/scenes.html`. Install every dependency now: gsap, lenis, three, and @fontsource/bodoni-moda, @fontsource/inter-tight, @fontsource/tiro-devanagari-hindi (subset or limit the weights). Copy the chunk-split and wrangler setup from gnr-concept: `wrangler.jsonc` with assets ./dist and a name of `highland-distillery`. Do not deploy. Add `public/robots.txt` (Disallow: /), a noindex meta tag on every page, and `public/_headers` with `X-Robots-Tag: noindex`.
3. **Port from `~/Developer/gnr-concept/src`** (read-only) into `src/lib/`, with a header comment naming the source: smooth.js, text.js, slam.js, splitflap.js, env.js, lazy.js. Do not port transition.js. Adapt `env.js` tiers to MASTER: `full` / `lite` / reduced-motion, with DPR capped at 1.5.
4. **Styles.** `src/styles/tokens.css` takes its values exactly from MASTER. `base.css` covers reset, type, focus ring, skip link, container, nav and footer. Create one empty owner CSS file per module, already imported: `styles/gate.css`, `hero.css`, `sections.css`, `brand.css`, `bottles.css`, `scenes.css`.
5. **Markup in final shape.**
   - `index.html` holds every home section with stable ids and hook attributes: `#gate`, `#hero`, `#house`, `#range` (with 6 `[data-bottle-slot="<slug>"]` + links to brand pages), `#rituals`, `#since`, `#contact`, plus the footer. Real semantic HTML: headings and copy so the page reads fine with JS off.
   - `brands/*.html` are thin pages with `<body data-brand="slug">`, the shared nav and footer, and `<main id="brand">` hooks for scene, hero, bottle, story, notes, serves and next.
   - The nav uses `public/brand/hd-logo.png`, copied unaltered from `assets/brand/highland-distillery-logo.png` and given width/height attributes.
6. **Bootstraps.** `src/main.js` (home) and `src/brand.js` call every module's init through the contracts. `src/three/renderer.js` is a shared renderer manager that enforces at most 2 live canvases and adaptive DPR.
7. **Contracts as working stubs, signatures exactly as in PLAN.md revisions:**
   - `three/bottle.js` `mountBottle` draws a static SVG/CSS bottle silhouette in the brand tint.
   - `three/bottleProfiles.js` defines the schema plus 6 entries: lathe points, height, neck, cap colour, glass tint, liquid colour, label area. Shape them roughly from the reference crops in `assets/brand/*-bottle-1.png`; look at the images.
   - `fx/index.js` `mountScene(el, name)` for the fixed scene names. Each stub is a static gradient.
   - `gate/index.js` `gate.run()` stub resolves immediately.
   - `sections/*.js`: house, range, rituals, since, contact, transition. Each is an init stub.
   Every stub returns `{ready, resize, start, stop, setProgress, dispose}`.
8. **Content.**
   - `src/data/brands.js` holds the 6 brands with name, slug, Devanagari name, tint (MASTER), category, ABV where known, and facts. Each fact carries a `source` tag (company / press / retailer + URL) taken from `.firstmate/reports/brand-assets.md`. It also holds a myth line, story (60–90 words), tasting notes (nose/palate/finish) and 1 serve. Write plausible, classy copy; mark anything invented with `placeholder: true` (it will render as a `data-placeholder` attribute, never as visible text). Challenger: only "Est. 1995 · The Original Blended Malts" is verified. Mirnov and the "AD" brands are excluded.
   - `src/data/copy.js` holds all home copy. Voice: short, confident, nocturnal-poetic, e.g. "Distilled where the air runs thin." It includes the footer's responsible-drinking line and the 18+ notice, and makes no health or benefit claims.
9. **Docs.** `README.md` (run, build, structure, the "pitch, unlisted" note) and `ARCHITECTURE.md` (contracts, file ownership table from PLAN, tiering).

Out of scope: any real animation, WebGL or visual polish beyond clean static styling.

## Assistant's advice (from the plan review)
- Shared files are frozen after this phase. Get index.html, main.js, the CSS imports and package.json into their final shape now, and install all dependencies now.
- Every contract has `ready` plus resize and lite / reduced-motion paths, even as a stub.
- The largest first paint must be the HTML hero title, not a canvas. Load three.js lazily (dynamic import) only on the full tier.
- Text contrast: bone on red only at 18px bold or larger; the yeti, challenger and highlander tints are for fills and lines only.
- Use the HD logo unaltered: never recoloured, never distorted.

## Definition of done
- `npm run build` passes. `npx vite preview` serves all pages. Headless Chrome screenshots of `/`, `/brands/yeti.html` and `/404.html` at 1440 and 375 show readable static pages with no console errors. Check with `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --screenshot=... --window-size=...` and use `--user-data-dir` in the scratchpad.
- Everything is committed on `main` in the new repo, with the message ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Rules
- Do not merge, push, publish, deploy, or delete anything outside `/Users/parash/Developer/highland-group`. Never modify `~/Developer/gnr-concept`.
- Never edit `.firstmate/` except your report. Never touch `.firstmate/guard/`.
- Do not ask the captain. If you're blocked on a real decision, stop and return BLOCKED: <decision, options, recommendation>.
- Scratch files go in `/private/tmp/claude-501/s/973451772920/scratchpad/`.
- End with STATUS (done|blocked|failed), what changed, how you verified it, anything left open, and a list of the frozen files. Write it to `/Users/parash/Developer/highland-group/.firstmate/reports/p0-scaffold.md` too.
