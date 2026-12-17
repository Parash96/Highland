HERO_COMMIT: 37bf887 (branch fm/p6-footage): public/media/hero/{peaks-1200,peaks-2400}.webp, clouds.mp4, clouds.webm, clouds-poster.webp + public/media/LICENSES.md. The peaks photo has no moon in frame (Kanchenjunga under moonlight and stars, CC0), so p4 places or draws the moon. clouds.mp4 is greyscale mist graded dark: use mix-blend-mode: screen at about 0.5 to 0.7 opacity.

# p6-footage report

STATUS: done
Branch: fm/p6-footage (worktree .worktrees/p6-footage). Commits: 37bf887 (hero media), then loops, video scene + wiring, rituals trim. `npm run build` passes. No console errors on any page (home 1440/375, all 6 brand pages 1440/375).

## Sources (per the coordinator's approval of option 1)
- Peaks photo: Wikimedia Commons "Kanchenjunga South Peak (Unsplash)", Mukesh Jain, CC0. No attribution needed.
- All 12 videos: Mixkit Stock Video Free License (commercial use, no attribution). Coverr was not used (its pages expose only staging CDN links and no clear per-item file/licence). No CC BY or CC BY-SA item used, so no credits line is needed.
- Pexels, Pixabay and Unsplash are Cloudflare-challenged and were not touched. Full table with page URL, exact file URL, author, licence, date: `public/media/LICENSES.md`.
- Checked for labels, logos, signage, faces: none in the final clips (a hand holding a cognac bottle in house.mp4, no readable label). Rejected 17370 (partial beer-glass lettering) and 24643 (blurred bottle labels behind the bartender).

## Assets (all H.264 MP4, no audio, 960 px wide, 24 fps, loop seam crossfaded, graded dark and warm/cold, peak about 44%)
| file | role | size | duration |
|---|---|---|---|
| hero/peaks-2400.webp / peaks-1200.webp | hero photo | 181 KB / 43 KB | still |
| hero/clouds.mp4 (+ clouds.webm) | hero mist | 328 KB (164 KB) | 7.8 s |
| loops/house.mp4 | House: cognac pour into snifter | 159 KB | 10.2 s |
| loops/range.mp4 | Range: amber bokeh | 145 KB | 10.2 s |
| loops/rituals.mp4 | Rituals: ice into whisky glass | 223 KB | 10.7 s |
| loops/since.mp4 | Since: embers in a barrel | 250 KB | 10.2 s |
| loops/contact.mp4 | Contact: amber macro | 485 KB | 10.2 s |
| loops/bandipur.mp4 | amber liquid, dawn light | 936 KB | 10.2 s |
| loops/gurkhas-guns.mp4 | copper smoke | 716 KB | 10.2 s |
| loops/yeti.mp4 | ice, cold blue | 69 KB | 10.2 s |
| loops/highlander.mp4 | icy spirit, stirred | 127 KB | 10.2 s |
| loops/virgin.mp4 | honey gold | 253 KB | 10.2 s |
| loops/challenger.mp4 | green smoke over glass | 261 KB | 10.2 s |
Posters: `posters/<name>.webp`, 2 to 14 KB each (limit 60 KB). Contact sheet: `.firstmate/reports/p6-footage/posters-contact-sheet.png`.
Deviations: no oak-cask clip was available on Mixkit, so Since uses glowing embers in a barrel; WebM exists only for the hero clouds (loops are MP4 only, to keep the repo small). Encoding used `ffmpeg-static` from a scratch dir (avconvert has no grade or crossfade).

## Code
- `src/fx/video.js` (new): `mountScene(el,'video:<name>')`. Muted/playsinline/loop `<video>`, `preload="none"`, src set only when first wanted; plays only while on screen and started; a global arbiter keeps exactly one video playing (most visible wins); Ken Burns CSS drift and +-2.5% parallax from `setProgress`; ink scrim 0.62 to 0.66 plus vignette. Lite tier: poster plus CSS drift, no video request at all. Reduced motion: poster only, no drift, no parallax. play() rejection caught; dispose does removeAttribute('src') + load(). Video error drops to the old canvas scene (`FALLBACK` map: embers, ridgeParallax, smokeCandle, myth:*).
- `src/fx/index.js`: registers the 11 `video:*` names. The mistRidge loader is untouched.
- `src/styles/scenes.css`: video scene styles, Since and Contact backdrop fade masks.
- Scene-name strings only: `src/data/brands.js` (six brands now `video:<slug>`), `src/sections/range.js` (`video:range`), `src/sections/rituals.js` (`video:rituals`).
- `src/sections/since.js` and `src/sections/contact.js`: added a background host, `video:since` / `video:contact`, lifecycle and a progress trigger; they now return a real mount instead of a stub.
- Not touched: house.js, hero files, mistRidge*, pour/**.

## Verification
- Screenshots in `.firstmate/reports/p6-footage/`: `home-{d,m}-{range,rituals,since,contact}.png`, `{bandipur,gurkhas-guns,yeti,highlander,virgin,challenger}-{d,m}-{top,mid}.png`, `house-d-test*.png` (House with video:house mounted by hand), `fallback-virgin-d.png`. Text is readable everywhere; no bottle halo seen on any brand page.
- Network (headless): home first load requests no media at all (posters are lazy, videos load only when a section is reached; one video plays at a time). `?tier=lite` home: 0 media; Yeti `?tier=lite`: poster only (2.8 KB), 0 mp4. Mobile 375 viewport: no video elements.
- Broken video path (mp4 blocked): Virgin falls back to `myth:honey`, no page errors.
- Contrast: brightest of 5 frames, 99.5th-percentile pixel of the scene layer including scrim, L 0.022 to 0.037: bone text 9.9 to 12:1, bone-dim 5.7 to 6.9:1 (passes 4.5). `--mute` captions on the very brightest 0.5% of pixels would be 3.3 to 4.0:1 (Yeti, Gurkhas & Guns, Virgin, Contact worst); mute text sits on cards or ink in practice, but raise the scrim to about 0.7 if a caption ever sits straight on a bright patch.
- House scroll-lit words over video:house: the left text column sits over near-black; the unlit (floor) words read the same as over embers (see house-d-test.png). Message for p4: switch House to `mountScene(sceneHost, 'video:house')`; nothing else needed.
- Lighthouse (production build via vite preview, mobile, 3 runs, this Mac, `?gate=off`): perf 87 / 89 / 95, total transfer 356 KiB, TBT 110 to 210 ms, CLS 0.111 (0 once) = the same hero font-swap CLS p5 documented (p5: 94, CLS 0 to 0.111). Not worse than p5 within run noise; the hero.peaks/clouds are not wired in this branch yet.

## Requested frozen-file changes
None. (brands/*.html still carry old `data-scene="myth:*"` attributes; they are not read by any code.)

## Open
- p4: consume `public/media/hero/*`, switch House to `video:house`.
- Captain to eyeball the grade (Gurkhas and Yeti are the most dramatic; Range bokeh is subtle behind the bottle glow).
