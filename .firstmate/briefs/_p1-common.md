## Common to all Phase 1 crewmates
- **Read first:** `docs/PLAN.md` (including the revisions), `design-system/MASTER.md`, `ARCHITECTURE.md`, `.firstmate/crew.md` and `.firstmate/reports/p0-scaffold.md`.
- **Worktree:** `git -C /Users/parash/Developer/highland-group worktree add .worktrees/<slug> -b fm/<slug>`. Then `cd` into it and run `npm ci`. Use your dev port: `npx vite --port <port> --strictPort`. The home folder `~` is a git repo, so always use `git -C <your worktree>`.
- **Frozen files, never edited:** index.html, brands/*.html, src/main.js, src/brand.js, src/styles/tokens.css, src/styles/base.css, package.json, package-lock.json, vite.config.js, wrangler.jsonc, src/three/renderer.js, src/three/bottleProfiles.js (the schema), src/data/*.js, src/lib/*, public/* (except your own public subfolder), dev/*.html, README.md, ARCHITECTURE.md. If you need a change in one, describe it as an exact diff under "## Requested frozen-file changes" in your report.
- **Contracts:** each mount returns `{ready, resize, start, stop, setProgress, dispose}` and implements the full tier, the lite tier, and reduced motion (a still final frame). Sections own the ScrollTriggers; modules only receive progress. At most 2 live WebGL canvases per page, through renderer.js. DPR is capped at 1.5.
- **Taste:** classy over flashy. One moving background per screen. Slow expo/power3 easing. Brass fine line and Bodoni. No emoji icons.
- **Gnr-concept:** `~/Developer/gnr-concept/src` is read-only reference: study its techniques (three/stage.js mist and light cones, post.js grain/bloom, home/live.js pinned road, home/text.js, lib/splitflap.js).
- **Verify:** `npm run build` passes. Take headless Chrome screenshots of your dev or test page at 1440×900 and 375×812, at 2–3 scroll positions, with no console errors. Use `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir=<scratch dir> --virtual-time-budget=8000 --screenshot=... --window-size=...`. Look at your screenshots and iterate until they look premium. Save the final screenshots to `.firstmate/reports/<slug>/`.
- **Commit** on your branch, with messages ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Rules:** never merge, push, deploy, or delete outside your worktree. Never edit `.firstmate/` except your report and screenshots. Never touch `.firstmate/guard/`. Do not ask the captain; if you're blocked on a real decision, return BLOCKED: <decision, options, recommendation>. Scratch files go in `/private/tmp/claude-501/s/973451772920/scratchpad/<slug>/`.
- **Report:** end with STATUS (done|blocked|failed), branch, files changed, how you verified, screenshot paths, requested frozen-file changes, and anything left open. Write it to `/Users/parash/Developer/highland-group/.firstmate/reports/<slug>.md`.

## Assistant's advice (common)
- `?gate=off` is a dev-only URL flag (gate-hero implements it in gate/index.js; until then the P0 stub already resolves immediately). Use it for every screenshot.
- Scroll-position screenshots: use a small Node script in your scratch dir that drives Chrome over the DevTools protocol (e.g. `npx -y puppeteer-core` pointed at the installed Chrome), or a dev-only `?y=<px>` param. Never add puppeteer to package.json.
- Emblem line spec: viewBox 0 0 200 200, stroke 1.25 at 200px, round caps and joins, stroke `var(--gold)`, no fills except tiny accents.
- Canvas-drawn text: `await document.fonts.ready` (and load the specific faces) before drawing.
- Focused-bottle API (bottles provide, sections use): `setActive(bool)` on each mount handle.
- Your report names every frozen-file hook you need (imports, markup, config) as an exact diff.
