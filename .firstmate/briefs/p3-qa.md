# Brief: p3-qa (sonnet, read-mostly)

## Captain's intent
The site must be as attractive as possible while still classy, and it must work for real visitors, most of them on mid-range Android phones in Nepal.

## Spec
QA main at `/Users/parash/Developer/highland-group`. Build it, then run `npx vite preview --port 5190`. Drive headless Chrome through a scratch Node script using `npx -y puppeteer-core` pointed at the installed Chrome. Never add puppeteer to package.json. Do not fix anything. Produce a findings list, each finding with its owner area (gate-hero / bottles / scenes / sections / brand / scaffold), severity (blocker / major / minor), evidence and a suggested fix.

Checks:
1. **Screenshots.** Every page (`/`, the 6 brand pages, 404) at 375×812, 768×1024 and 1440×900, at 5 scroll positions. Look at every one. Flag anything that looks cheap, broken, misaligned, clipped or low-contrast.
2. **Console.** No errors or warnings on any page, either with `?gate=off` or through the real gate flow.
3. **Gate.** On first visit the gate shows. Keyboard alone gets through Yes. The No path works and has a way back. The "remembered" state holds for 30 days.
4. **Reduced motion** (emulate `prefers-reduced-motion`). Every section is readable, nothing scrubs, and the WebGL is still.
5. **Performance.**
   - Lighthouse mobile on `/` and `/brands/yeti.html`: run `npx -y lighthouse` against the installed Chrome, headless. Targets: perf ≥ 75, a11y ≥ 95, CLS < 0.1, and the hero title as LCP.
   - With a 4× CPU throttle, scroll the home page and record long tasks over 100ms.
6. **Robustness.**
   - Force WebGL context loss (`WEBGL_lose_context`) and confirm it recovers or falls back.
   - With WebGL disabled (`--disable-webgl`), confirm a graceful fallback.
   - Scroll to the bottom and back 3 times, then compare JS heap before and after.
7. **Accessibility.**
   - Tab order is sensible and focus is always visible.
   - The Range list fallback works.
   - Ritual cards work with `aria-pressed`.
   - Form errors and the thank-you message are announced.
   - Every image has alt text or is decorative.
   - Run axe-core via a CDN inject in puppeteer.
8. **Brand and legal.**
   - Every page carries noindex.
   - The HD logo is unaltered, appearing only in the nav and the gate.
   - No health or benefit claims.
   - The 18+ notice and the responsible-drinking line are present.

## Assistant's advice
- `?gate=off` is dev-only and has no effect under vite preview. Go through the real gate, or seed the remembered key in localStorage (read the key name from src/gate/). Run Lighthouse both with the gate showing and with it remembered.
- Record the main commit hash you tested.
- Deep-link test: in a fresh profile, open each brand page directly. A missing gate is a BLOCKER.
- noindex: check the robots meta tag in every built HTML file (including 404), `public/robots.txt` and `public/_headers` (preview doesn't serve the headers).
- Wait about 1.5s after each scroll before a screenshot (Lenis and the pins keep moving). On desktop, also shoot `?tier=lite` and `?tier=full` if the env supports them (check lib/env.js).
- Measure:
  - network: add a Slow 4G run
  - heap: launch with `--expose-gc` and collect garbage before each reading
  - WebGL: count live contexts
  - context loss: test it on the hero canvas and on the bottle canvas
- Tooling:
  - axe-core: download it locally and inject that copy
  - puppeteer-core: pin a version compatible with the installed Chrome
  - console: zero errors; list library warnings separately
- Cheap-look checks:
  - the bottle popping when it swaps from sprite to live 3D
  - a fallback serif baked into the canvas labels
  - placeholder text visible on the page
  - identical brand layouts
  - two moving backgrounds in one view
  - text set in a dark tint
  - a blurry HD logo on 2x screens

## Definition of done
`.firstmate/reports/p3-qa.md` holds the findings table, the Lighthouse scores, the long-task list and the paths to all screenshots (in `.firstmate/reports/p3-qa/`). Include a contact sheet image per page for quick review.

## Rules
Read-only on the repo, apart from your report folder. Scratch files go in `/private/tmp/claude-501/s/973451772920/scratchpad/p3-qa/`. Do not ask the captain. End with a STATUS block.
