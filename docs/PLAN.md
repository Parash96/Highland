# Highland Distillery: Build Plan

Spec: `.firstmate/crew.md` (decisions). Design: `design-system/MASTER.md`. Reference code: `~/Developer/gnr-concept/src` (read-only).
Repo: `~/Developer/highland-group` (its own git repo, nested inside the home repo; never push). Dev: `npm run dev`. Deploy: only on the captain's word.

## Architecture
```
index.html                    one long home page
brands/{bandipur,gurkhas-guns,yeti,highlander,virgin,challenger}.html   thin entries → src/brand.js
src/
  main.js        home bootstrap      brand.js   brand-page bootstrap
  data/brands.js single source for the 6 brands (name, slug, tint, category, abv, facts+source tag, myth, tasting notes, serves, bottle profile)
  styles/        tokens.css (from MASTER), base.css, sections/*.css
  lib/           ported from GNR: smooth.js, text.js, slam.js, splitflap.js, env.js, lazy.js, transition.js
  gate/          loader + emblem draw + age gate
  three/         renderer.js (one shared renderer), bottle.js, bottleProfiles.js, labelTexture.js
  fx/            scenes: mistRidge.js, embers.js, ridgeParallax.js, smokeCandle.js, myth/{dawn,snow,brass}.js
  sections/      house.js, range.js, rituals.js, since.js, contact.js
public/brand/    the HD logo (pitch use, see Risks) · public/img/ licensed stock or generated stills
```

### Interface contracts (stubbed in Phase 0, so Phase 1 runs in parallel)
- `mountBottle(el, slug, {interactive, quality}) → { setProgress(0..1), setHover(bool), dispose() }`. Full tier: a Three.js lathe bottle (glass = MeshPhysicalMaterial transmission, inner liquid mesh, canvas label texture drawn in our own type with the brand name and tint, gold rim light, condensation normal map), idle turn, scroll-driven rotation, cursor tilt. Lite tier: layered PNG/canvas 2.5D with a parallax tilt.
- `mountScene(el, name, opts) → { start(), stop(), setProgress(0..1), dispose() }`, where name ∈ mistRidge | embers | ridgeParallax | smokeCandle | myth:dawn | myth:snow | myth:brass | myth:ice | myth:honey | myth:forest.
- `gate.run() → Promise<void>` resolves after "Yes" (or immediately if remembered); hero sequence starts after it.
- Page transition: `transition.leave(href)` / `arrive()`, a clip-path wipe in brand tint with a shared bottle silhouette.

## Phases and tasks
**Phase 0: Scaffold** (sonnet, 1 crewmate). git init; Vite MPA with 7 entries; deps gsap, lenis, three, @fontsource (bodoni-moda, inter-tight, tiro-devanagari-hindi); port the GNR lib modules with attribution comments; tokens.css; base layout (nav, footer, noindex meta, skip link); `data/brands.js` filled from the brand-assets report (facts tagged with source and "placeholder" where unknown); stubs for every contract above, rendering a static placeholder; home section shells with ids; README + ARCHITECTURE. Done when `npm run build` passes, all 7 pages load with no console errors, and it is committed.

**Phase 1: in parallel, each crewmate on its own git worktree branch off the scaffold**
- **P1-gate-hero** (sonnet): loader (fine-line house emblem SVG draws in with a progress stroke) → age gate dialog → the emblem ring opens (clip-path) onto the hero: `mistRidge` WebGL (layered ridges plus volumetric fbm mist and stars), HIGHLAND slam plus हाइल्याण्ड glow, scroll pushes the camera through the clouds. Owns gate/, fx/mistRidge.js, the hero section.
- **P1-bottles** (sonnet): three/ and the 6 bottle profiles shaped after the reference crops (shape only, our own label art). Owns three/. Provides a `/dev/bottles.html` test page.
- **P1-scenes** (sonnet): every other `mountScene` in fx/ (embers, ridgeParallax, smokeCandle, six myth scenes), with lite versions. Provides `/dev/scenes.html`.
- **P1-sections** (sonnet): sections/: The House (pinned, scroll-lit words via text.js scrub), Range (pinned horizontal road with 6 bottle slots calling mountBottle, captions, click → transition), Rituals (6 flip cards, one serve per brand), since-1993 split-flap, Contact (form with visible labels, inline validation, a "pitch: not sent" success state, where-to-buy placeholders, socials), footer copy. Uses the stubs only.

**Phase 2: Integrate and brand pages**
- **P2-merge** (first mate): merge the P1 branches locally into main and resolve conflicts.
- **P2-brand** (sonnet): `src/brand.js` template: a myth scene backdrop, a big tinted name with Devanagari, the bottle hero (rotates with scroll), the story, tasting notes (nose/palate/finish, marked as placeholders), serves, next/prev brand, and the arrive transition. Hero brands (Bandipur, G&G, Yeti) get a pinned "bottle reveal" chapter.

**Phase 3: QA** (a sonnet crewmate, plus an assistant result review)
Headless-Chrome screenshots at 375/768/1440 for every page; reduced-motion pass; keyboard pass for the gate and form; Lighthouse performance and accessibility (target: perf ≥ 75 on mobile lite tier, a11y ≥ 95); no console errors; CLS < 0.1. Fix list goes back to the owners.

## Watch and gates
Every brief passes the assistant review gate. A 30-minute watch runs from the first dispatch. Protected files: README.md, ARCHITECTURE.md, package.json, package-lock.json, vite.config.js, wrangler.jsonc (once created).

## Risks
1. **Brand marks:** the HD logo and brand names are used in an unlisted pitch. Label art is our own drawing; nothing is traced. Before going public we need the client's assets and approval.
2. **Alcohol advertising law (Nepal):** the site stays noindex, the 18+ gate stays, and there are no health or benefit claims ("platinum filtered" appears as a fact, not a benefit).
3. **Phone performance:** the lite tier is mandatory and is checked in QA.
4. **Facts:** prices and specs come from retailers and are dated. Unknowns stay marked as placeholders.

## Revisions after the assistant review (2026-12-16)
- **Ownership:** P0 writes the final shape of index.html, brands/*.html, main.js, brand.js, tokens.css, base.css, package.json, vite.config.js and three/renderer.js. These are frozen in P1; a crewmate lists the changes it needs in its report and the first mate applies them. Each brief lists the files that crewmate owns.
- **Canvases:** at most 2 live WebGL canvases per page. The Range uses one canvas, with live glass only on the focused bottle and pre-rendered sprites for the rest. Pixel ratio is capped at 1.5, with adaptive resolution.
- **Contracts:** every mount returns `{ ready: Promise, resize(), start(), stop(), setProgress(), dispose() }`. Sections own the ScrollTriggers; modules only receive progress. Lite tier and reduced motion are defined per module. The bottle-profile schema lives in `three/bottleProfiles.js` (P0). Myth scene names are fixed: myth:dawn (Bandipur), myth:brass (G&G), myth:snow (Yeti), myth:ice (Highlander), myth:honey (Virgin), myth:forest (Challenger).
- **Owners added:** copy (P0), the house emblem (gate-hero), brand emblems (scenes), lite-tier sprites (bottles), the tint wipe transition (sections), robots.txt + noindex + 404 + Devanagari subset (P0).
- **Models:** P1-bottles and P1-gate-hero run on opus. The bottle test page gets a screenshot review; if the bottles read as toys, we fall back to stills with parallax.
- **Restraint:** one moving background per screen, and 30–40% of screens are still type on ink. Flip cards and the split-flap are restyled in fine brass line and Bodoni.
- **Worktrees:** in `.worktrees/` (gitignored), with `npm ci` per worktree and dev ports 5181–5184. Merge order: scenes → bottles → gate-hero → sections, with `npm run build` after each merge.
- **QA additions:** long-task check during scroll, WebGL context loss, memory after scrolling down and back, no-WebGL fallback, a 4× CPU throttle, contrast (bone on red is ≥ 18px bold only; the Yeti/Challenger/Highlander tints are fills and lines only), a vertical keyboard-friendly fallback for the Range, flip cards that work with keyboard focus and Enter, and a labelled split-flap.
- **Brand:** the real HD logo appears only in the nav and the gate, unaltered (captain approved).
