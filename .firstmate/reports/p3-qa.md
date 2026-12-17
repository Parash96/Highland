# p3-qa report

Tested commit: `734291b` (main, "Merge fm/p2-brand"). Build passes. Tested with `vite preview` on :5190 and headless Chrome 159, puppeteer-core 24, Lighthouse (local copies; nothing added to package.json), axe-core local copy.
Environment caveat: this Mac has no real mobile GPU. Chrome runs WebGL on SwiftShader, so desktop is classed `lite` unless `?tier=full`, and timing numbers (long tasks, TBT) are pessimistic. Treat them as relative, not as phone numbers. Hero-specific findings are kept short because fm/p4-hero-pour replaces the hero.

STATUS: DONE (read-only on repo; one finding is a blocker-class risk on mobile brand pages, see F1)

## Findings

| # | Area | Sev | Finding | Evidence | Suggested fix |
|---|------|-----|---------|----------|---------------|
| F1 | sections/brand | major | On a 375px phone the brand-page nav links (Range/House/Rituals/Contact) are pushed off-screen (right edges at 624-816px) and the page scrollWidth is 836 vs 375 (also 920 at 768, 847 at 768 for Yeti). Only the logo is reachable. `body{overflow-x:hidden}` hides it but html is still 836 wide, so a phone can pan sideways or open zoomed out. Home is fine (375). | shots/*-m-*.png on every brand page; DOM probe: `HEADER.nav r=836 fixed`, `.brand-scene r=836`, `.scene r=836` | Make brand nav wrap or collapse like home; `overflow-x:clip` on html; size `.brand-scene` to 100vw/inset:0 |
| F2 | sections/scaffold | major | Lighthouse mobile perf misses 75 on the home page once the answer is remembered (59), and on Yeti remembered (74). TBT 11.1 s home, 1.5 s Yeti. Main-thread work is almost all script evaluation in `motion-*.js` (gsap/lenis + section init, about 6.5 s scripting under Lighthouse 4x) plus "unattributable". With the gate showing perf is 70 (TBT 2.8 s). | lh/ in scratchpad; see table below | Defer ScrollTrigger/section init until after first paint or idle; split heavy sections (Range, rituals, since) behind IntersectionObserver; avoid creating per-word spans for scrub text at load |
| F3 | sections | major | Scroll-lit words sit at 16% opacity (#333231 on #0f0f10, contrast 1.49:1) until scrubbed. Lighthouse and axe flag 60-66 color-contrast failures per brand page; Yeti a11y falls to 91 (<95). If JS scrub stalls or a user lands mid-page, copy is unreadable. This is also the "text set in a dark tint" cheap-look item. | axe, LH yeti-remembered `color-contrast` | Floor unlit words at about 0.45 opacity (>=4.5:1), or exclude from axe via a progressive state; keep final state readable |
| F4 | brand | major | The HD logo also appears in the footer of every page (`footer__brand`, 43x40). Plan says the real logo appears only in the nav and the gate, unaltered. | index.html:84, brands/*.html, 404.html | Replace the footer mark with a text label or a drawn emblem |
| F5 | gate-hero | major | Gate dialog loader `<p role=progressbar>` keeps `aria-valuenow` after `role` is removed; Lighthouse a11y 94 (<95) on both pages while the gate is showing (`aria-allowed-attr`). | LH home-gate, yeti-gate | Remove `aria-value*` along with the role (src/gate/index.js showQuestion removes them, but the node still carries `aria-valuenow="100"` after the tween completes via `setProg`) |
| F6 | sections/brand | minor | Brand pages: `skip-link` has no target (`#main` missing), no landmark wrapper, and an invalid `<dl>` (div > span children). | axe on all 6 brand pages | Add `<main id="main">`; fix dl markup |
| F7 | scaffold | minor | The project 404.html was NOT actually exercised: `vite preview` serves its own default 404 for unknown paths, so the 404 screenshots/axe results (no main, maximum-scale, data-URI images) are for Vite's page, not ours. 404.html source has a normal viewport meta and noindex. Needs a re-check under wrangler (`npm run cf:preview`). | sheets/nonexistent-page-sheet.png | Re-test 404.html at `/404.html` directly |
| F8 | sections | minor | Home Range links: `aria-label` does not contain the visible text ("Bandipur" etc. label-content-name-mismatch); LH a11y 100 only because of axe vs LH rule difference. | axe home (2 nodes) | Start the aria-label with the visible name |
| F9 | sections | minor | Rituals flip cards have `outline:none`; the focus cue is the card flip plus a double gold border. Works by keyboard, Enter toggles `aria-pressed`, Space toggles back (OK), but it is not the system 2px gold ring. | tab probe, shots/a11y-ritual-focus.png | Add the standard `:focus-visible` ring on the card |
| F10 | sections | minor | After a valid submit the form is hidden while focused, so focus drops to `body`. The thank-you is announced (role=status, aria-live=polite, text set on submit). Inline error spans are not themselves live; errors are reached via focus on first invalid field + `aria-describedby`. | puppeteer: active element BODY | Move focus to the "Thank you" heading/status or the "Write another" button |
| F11 | sections | minor | Nav is hidden when scrolled down; keyboard Tab lands on nav links that are off screen (logo/Range/House off-view in tab sequence at scrolled positions). | tab probe | Reveal nav on `:focus-within` |
| F12 | brand | minor | Brand pages share one layout (hero, pull quotes, story, facts, serve card, pager); only tint, scene and bottle differ. Desktop pull quotes wrap to a narrow column, one to two words per line (Yeti, G&G, Bandipur) which reads awkward and leaves large empty dark areas. | sheets/yeti-sheet.png, gurkhas-guns-sheet.png | Widen the quote measure to about 18ch+; vary one chapter per brand |
| F13 | scenes | minor | On desktop (lite or full) the mid-page "House" screen and several brand scrolls are nearly empty dark fields (one moving background at most, which matches the brief, but pacing looks thin). | sheets/home-sheet.png row 3 | Optional: a quiet still image or rule art in the House section |
| F14 | bottles | minor | WebGL context loss: both bottle canvases drop to sprites cleanly; on restore the Range stays on sprites (no re-promotion). Console clean. No sprite-to-live pop observed in the lost/restored screenshots. | shots/ctxloss2-* | Optional: retry live canvas after `webglcontextrestored` |
| F15 | gate-hero | minor | Hero canvas on context loss: the `lost` event fires but the canvas is never restored (no `preventDefault`/restore path found), and in one run killing the hero context closed the headless browser target. Hero is being replaced; check the new pour animation for the same. | probe `loss-hero`: ev=['lost'] after restore | Handle `webglcontextlost` (preventDefault) and `webglcontextrestored` in the new hero |
| F16 | bottles/scaffold | minor | No-WebGL (`--disable-webgl`): the page works; hero falls back to a still ridge frame, bottles to sprites, nothing broken (shots/nogl-*). But THREE logs 3 to 6 console warnings per page and `data-tier` still says `full` (no downgrade to lite). | nogl logs | Detect context failure once, set tier lite, silence repeated retries |
| F17 | scaffold | minor | `dev/bottles.html` and `dev/scenes.html` are in `dist/` and would ship (they are noindex). `public/_headers` sets X-Robots-Tag for all, and robots.txt is `Disallow: /`. | dist/dev | Exclude dev pages from the production build |
| F18 | sections | minor | Placeholder text is visible to visitors by design: "Retail partners will be listed here", "Partner to be announced", Instagram/Facebook rows, gate Nepali line (marked placeholder), tasting notes. OK for a pitch, but list for client review. | home contact section | Replace before client handoff |
| F19 | scaffold | minor | Gate and brand-page console: zero app errors or warnings through the real gate flow and with the remembered key, on all pages. Only SwiftShader's driver message ("GPU stall due to ReadPixels") and, with WebGL on, `KHR_parallel_shader_compile not supported` appear (library/environment). The 404 page logs the expected 404 resource error. | console capture | none |

No blockers found. Deep links to every brand page with a fresh profile show the gate (no gate bypass).

## Lighthouse (mobile emulation, headless Chrome 159, SwiftShader)
| Page / state | Perf | A11y | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| Home, gate showing | 70 | 94 | 100 | 66* | 1.6 s | 1.6 s | 2,810 ms | 0 |
| Home, remembered | 59 | 100 | 100 | 66* | 2.1 s | 2.1 s | 11,100 ms | 0 |
| Yeti, gate showing | 98 | 94 | 100 | 66* | 1.2 s | 2.4 s | 50 ms | 0.008 |
| Yeti, remembered | 74 | 91 | 100 | 66* | 1.2 s | 2.0 s | 1,460 ms | 0.008 |
*SEO 66 is the intentional noindex (is-crawlable). CLS target (<0.1) met everywhere. LCP element: home = the hero title line (`<i>` slam split of "Highland", @1.6 s); Yeti = `p.brand__myth` first (@152 ms) then the scrubbed story paragraph (@284 ms, opacity .16), so the Yeti LCP is not the title (tint scene/myth copy). Perf target (>=75) is missed on home-remembered (59) and yeti-remembered (74); a11y target (>=95) is missed on both gate-showing pages (94, F5) and on yeti-remembered (91, F3/F6).

## Long tasks over 100 ms (4x CPU throttle, scroll through page)
- Home, mobile lite (375px): 535 ms @291 ms, 820 ms @952 ms, 136 ms @1870 ms. Max 820 ms, total 1.8 s. Nothing during scroll.
- Home, desktop `?tier=full` (SwiftShader, not representative): 10 tasks over 100 ms, max 22.7 s, total 68.9 s: unusable only because of software GL; rerun on real hardware.
- Yeti, mobile: 180 ms, 183 ms, 332 ms, 2,384 ms @1381 ms, 6,121 ms @3799 ms (scroll into the pinned reveal / bottle section). Worst case for phones; investigate the 360 reveal chapter.

## Memory, contexts
- Scroll bottom-and-back x3, GC before each read: home mobile 5.3 MB to 6.4, 6.4, 6.7 MB; home desktop full 5.3 to 6.4, 6.4, 6.5 MB; Yeti desktop 4.9 to 5.0, 5.0, 5.1 MB. No leak trend (flat after first cycle).
- Live WebGL contexts: home 2 (hero + bottle stage), brand page 1. Within the "at most 2" rule.

## Checks
- Gate: first visit shows; ask appears after about 2.1 s; focus trapped in the dialog (cycles panel/Yes/No); Esc is ignored; scroll locked; background inert. Keyboard Enter on Yes opens the site; No shows "Come back when you're 18" with a "Go back" button that returns focus to Yes; answer stored as `hd-age-ok`; remembered at 29 days, asked again at 31 days and with garbage value; no-JS shows the page. 
- Reduced motion (8 pages, desktop and mobile): tier `reduced`, no pin spacers, no text hidden (0 elements under 50% opacity), canvases still across two screenshots 1.5 s apart.
- Robots: `<meta name="robots" content="noindex, nofollow">` in all built HTML including 404 and the two dev pages; `public/robots.txt` is `Disallow: /`; `public/_headers` sets `X-Robots-Tag: noindex, nofollow` (preview does not serve it).
- Legal: 18+ and "Enjoy responsibly. Never drink and drive. Not for sale to persons under 18." in every footer and the gate No card; no health or benefit wording found in index.html, brands.js, copy.js or sections. "Pure White Vodka" is a product name.
- Images: no `<img>` without an `alt` attribute on the real pages. Bottle sprites use `alt=""` (decorative).
- Range list fallback: toggle ("View as list", `aria-pressed`) gives six full-width tab-able links; works.
- Form: visible labels, required field `country` also present; errors inline; role=status thank-you.

## Screenshots
- Per page contact sheets (rows 375, 768, 1440; 5 scroll positions each): `.firstmate/reports/p3-qa/sheets/{home,bandipur,gurkhas-guns,yeti,highlander,virgin,challenger,nonexistent-page}-sheet.png`
- Full set: `.firstmate/reports/p3-qa/shots/{page}-{m|t|d}-{0..4}.png` (m=375x812 at DPR 2, t=768x1024, d=1440x900; 120 images)
- Gate: `shots/gate-*.png` (ask, no, after-yes, deep links, no-JS). A11y: `shots/a11y-*.png`. Context loss: `shots/ctxloss*`. No-WebGL: `shots/nogl-*`. Reduced-motion full pages: see `shots/rm-*` where present (reduced-motion results are in the Checks section).
- Not completed: `?tier=full` desktop screenshot set and a Slow 4G run (time ran out after a session restart wiped scratch). Highlander/Virgin/Challenger/404 sheets were generated but reviewed only at contact-sheet scale.
