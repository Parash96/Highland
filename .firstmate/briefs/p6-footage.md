# Brief: p6-footage (sonnet, port 5186)

## Captain's intent (2026-12-16, in their words)
"The mountains on the back and the moon are animated and look bad right now. Change it to real images or better animation without affecting the website. Every background should be animated and the theme must be liquor. And there were no clouds in the previous demo."
Captain's decision: **real footage, liquor-led.**
- **Hero:** a real night photo of Himalayan peaks under a full moon, with real slow-moving cloud/fog footage over it.
- **Every other section and every brand page:** a real, slow, looping liquor video (whisky swirling in a glass, amber pour macro, ice, smoke over a glass, warm bar bokeh).
- Everything stays fast: compressed and lazy-loaded.

## Spec
Owns: `public/media/**` (new), `src/fx/**` except `mistRidge*` and `pour/**`, `src/styles/scenes.css`, `scripts/media/**` (new), `.firstmate/reports/p6-footage*`.

1. **Source** real, free-licensed footage and photos.
   - Use **Pexels** (Pexels License: free commercial use, no attribution required). Pixabay or Unsplash are fine only if their licence terms on the item's own page allow commercial use.
   - Never use anything that shows a real third-party brand label or logo, people's faces, or another company's bottle branding.
   - Record every item in `public/media/LICENSES.md`: file, source page URL, author, licence, and download date.
   - Pexels videos offer several renditions. Download a small one (about 960–1280 px wide) through the page's own download link or the public video file URL. If you can find one, the Pexels API needs a key, so do not use it.
2. **Asset set:**
   - `hero/peaks.(webp|avif)`: a night Himalayan or snowy-range photo with the moon, or one that grades convincingly to night. ≤ 250 KB, about 2400 px wide.
   - `hero/clouds.(mp4|webm)`: slow drifting clouds or fog on a dark background, suitable for screen-blending. It must loop.
   - Six section loops: `house` (smoke curling over a whisky glass, or a slow amber swirl), `range` (warm bar bokeh / amber lights), `rituals` (ice dropping or clinking into a glass, slow motion), `since` (an oak cask, or a barrel-room still with slow light), `contact` (an amber pour macro, very dark), plus one per brand mapped to its myth and spirit:
     - bandipur: amber dawn light through whisky
     - gurkhas-guns: smoke and copper
     - yeti: vodka over ice with cold blue light
     - highlander: icy clear spirit with condensation
     - virgin: honey-gold liquid swirl
     - challenger: deep green-amber, pine and oak warmth
   - Each loop: 6–12 s, about 960 px wide, no audio, H.264 MP4 (plus WebM if you can encode it), ≤ 1.5 MB, with a poster frame as WebP ≤ 60 KB. Grade every clip dark and warm so it matches ink #0f0f10 and brass #B39562; it is a background behind text.
   - **Encoding:** there is no ffmpeg on the machine and you must not install anything globally. Use `npx -y` with a static ffmpeg package in your scratch directory (e.g. `@ffmpeg-installer/ffmpeg` or `ffmpeg-static`) to trim, scale, grade (eq/colorbalance), strip audio and compress. If that fails, pick small renditions that already meet the size limits and say so.
3. **Video scene type.** Add `mountScene(el, 'video:<name>')` to `src/fx/index.js`, with the same contract (`{ready, resize, start, stop, setProgress, dispose}`).
   - **Element:** a muted, playsinline, loop `<video>` with `preload="none"` and its poster. Play only while on screen (IntersectionObserver); pause off-screen.
   - **Scrim:** a dark gradient so text contrast stays ≥ 4.5:1.
   - **Motion:** slow Ken Burns via a CSS transform. `setProgress` gives a light parallax.
   - **Lite tier (phones):** the poster image plus a slow CSS drift, or the video only on Wi-Fi/fast connections (`navigator.connection.saveData` and `effectiveType`). Reduced motion: the poster only.
   - **Errors:** never let a video error break the page.
4. **Switch the scene names.** Change the scene name constants in `src/fx/index.js` (or the mapping in `src/data/brands.js` and the section callers, which you may edit for the scene-name strings only) so that House, Range, Rituals, Since and Contact plus the 6 brand pages use the new video scenes. Since and Contact currently have no background; give them one (the captain: "every background should be animated"). Keep the old canvas scenes as the fallback when video fails.
5. **Do not touch** the hero files (`src/gate/hero.js`, `src/styles/hero.css`, `src/fx/mistRidge*`, `src/fx/pour/**`): p4-hero-pour owns them and will consume `public/media/hero/*`. Deliver the hero assets first, commit, and say so in your report.

## Definition of done
- `public/media/` holds every asset within its size limits, plus LICENSES.md complete.
- A contact sheet of the poster frames.
- Screenshots at 1440 and 375 of every section and brand page with its video background (the text stays readable).
- No console errors. `npm run build` passes.
- Total media for the home page at first load ≤ 600 KB (videos load lazily).

## Assistant's advice
1. **Scope.**
   - Do NOT edit `house.js` (p4 owns it). p4 switches the House to `video:house`; just provide the scene.
   - You MAY add a background host element plus the mount and lifecycle in `src/sections/since.js` and `src/sections/contact.js`.
   - Keep the `mistRidge*` loader in `fx/index.js` untouched.
2. **Hero handover.**
   - Fixed filenames: `public/media/hero/peaks-1200.webp` (≤ 90 KB), `peaks-2400.webp` (≤ 250 KB), `clouds.mp4` (plus `clouds.webm` if you can), and `clouds-poster.webp`.
   - Commit these FIRST, in their own commit with the message starting "hero media:". Then message nothing; just put the commit hash at the top of your report file immediately (`.firstmate/reports/p6-footage.md`, a line "HERO_COMMIT: <hash>"), so the first mate can cherry-pick it early.
3. **Licensing.**
   - Check each item's own page. Reject any visible label, etched logo, signage or face, even blurred.
   - `LICENSES.md`: page URL, author, licence, date, and the exact file URL fetched.
   - No hotlinking. If a Cloudflare or bot challenge appears, stop and return BLOCKED.
4. **Encoding.**
   - Use macOS `/usr/bin/avconvert` first for trimming, scaling and H.264. `npx ffmpeg-static` is a fallback only.
   - Grade in CSS (filter: brightness, saturate, sepia, plus a tinted scrim), shared across clips.
   - Make posters by drawing a frame to a canvas in headless Chrome and exporting WebP.
   - Each clip has no audio and lasts 6–12 s. Hide loop seams with a short fade if needed.
5. **Phone weight.**
   - Phones and the lite tier get the poster plus a slow CSS drift by default. No reliance on `navigator.connection`.
   - Full tier: video with `preload="none"`, and only one video playing at a time.
   - Set the muted and playsInline flags before `play()`, and catch its rejection.
   - On dispose: `removeAttribute('src')` and `load()`.
   - Measure home first-load media against ≤ 600 KB in a network log.
6. **Contrast.**
   - Cap the clip's peak brightness at about 35% and put an ink scrim of 0.55–0.7 under the text.
   - Check the brightest of about 5 frames behind each text block.
   - Recheck the House scroll-lit words (`--word-floor`) over video and report the result for p4.
   - Reduced motion: no Ken Burns or parallax.
7. **Avoiding a cheap look.**
   - Crop tight, play at 0.6–0.8×, use one shared grade (ink blacks, brass highlights), and never reuse a clip.
   - One moving background per viewport.
   - Check brand-page bottle edges for a halo over bright footage.
8. **Verification.**
   - An asset table (file, type, size, duration, audio = none) and the poster contact sheet.
   - Screenshots of every section and brand page at 1440 and 375.
   - `?tier=lite` requests no `.mp4`.
   - A broken video path falls back with no console errors.
   - Lighthouse compared against p5's numbers.

## Common rules
Follow `/Users/parash/Developer/highland-group/.firstmate/briefs/_p1-common.md` in full: worktree `.worktrees/p6-footage`, branch `fm/p6-footage`, report at `.firstmate/reports/p6-footage.md`. Exception: you may edit scene-name strings in `src/data/brands.js` and in `src/sections/*.js`/`src/sections/brandPage.js`, but nothing else in those files.
