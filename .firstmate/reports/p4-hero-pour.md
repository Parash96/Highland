# p4-hero-pour — STATUS: done

Branch: `fm/p4-hero-pour` (worktree `.worktrees/p4-hero-pour`). 22 commits on top of main. Main is merged in, including p5-polish and the hero media from p6. Nothing has been pushed or merged to main.

## What the front page does now (captain's latest direction)
- **Backdrop: real imagery.** The shader sky is gone from the hero.
  - **Photo:** p6's CC0 Kanchenjunga night photo (`peaks-2400/1200.webp`), graded to a moonlit night (brightness .74, saturate .82), with a slow Ken Burns drift (70 s) and parallax during the pour.
  - **Moon:** the photo has no moon, so a CSS moon sits in the upper right. It is about 15.5vh across, with maria, limb shading and a three-step halo.
  - **Clouds:** `clouds.webm/mp4` play as a screen-blended layer at opacity .72 with brightness 1.35 and a 90 s horizontal drift, crossing the moon. They are clearly visible.
  - **Root cause of "no visible clouds":** the blend sat on the video inside a `will-change` layer, so it only blended with nothing. The blend now lives on the layer itself.
  - **Fallback:** a gradient night with two ridge silhouettes shows until the photo decodes, or if it is missing.
- **First screen: the L turns into the bottle**, right after the gate (or on load when the gate is remembered).
  - The letters are painted from the first frame. Only the L changes.
  - A line of light wipes down the glyph over 1.8 s. The bottle appears above the line and stands on the L's own Bodoni foot stroke.
  - The bottle has a moonlit brass rim. The real L's foot is kept, so it reads as an L at a glance.
- **One gesture plays the whole pour.** It is a timed GSAP timeline of 4.4 s:
  - lift-out: 1.4 s, sine-eased (slower, as asked)
  - then 3.0 s: tilt, a true-parabola stream, fill with bobbing ice, clink, the bottle rights itself and fades, the glass glows.
- **Scrolling back up reverses it**, at 1.35× speed.
- **The pin** is 1.1 viewports and holds the scene while the pour plays.
- **Input during playback** (wheel, touch and scroll keys) is held with a capture-phase block plus `overflow: hidden`. A safety timeout makes sure it is always released.
- **Jumps land on the end state with no lock.** This covers deep links, nav anchors and a fling straight past.
- **The word never reads HIGHAND.** When the bottle lifts, a typographic L (brass outline filling to bone) is in the slot in the same frame, both ways.
- **Reduced motion:** the final still. The full glass with ice and the bottle beside it, and the moon moved into the open sky.

## How it was verified
- **Build:** `npm run build` passes. DEV hooks (`__pourSeek`, `__heroPin`, render mode) are stripped from production.
- **Console:** no errors. The only warning is `mountScene: unknown scene video:house` until p6's `fx/index.js` lands; it falls back to a stub.
- **Production, 1440, full tier, one real wheel gesture down then up:**
  - 1×: median frame 16.7 ms, p95 16.8, max 16.8, **0 long tasks**.
  - 4× CPU throttle: median 16.7, p95 16.8, max 33.4 ms, **0 long tasks**.
  - JS heap about 37 MB.
  - One WebGL canvas (the stage); the renderer budget is unchanged.
- **Production, 375 mobile (auto → lite), 4× CPU throttle:** 60 fps, 0 long tasks, JS heap 3.9 MB after the full pour and its reverse.
- **LCP:** the wordmark `hw__seg` at about 340 ms. The photo is decoded into a 2D canvas, so it is never an LCP candidate. The clouds video loads only after "Yes"/start, with no poster.
- **CLS:** 0.03 at 1440, all from the frozen gate panel. The hero itself is font-load-stable: copy lines have reserved heights, and the intro settles with transforms only.
- **Pins:** 2 (`hero`, `range__pin`).
  - `/#house` lands at y 1890, top 0.
  - `/#range` lands at y 3280, top 0.
  - On a deep link the pour is settled at the end and the page is not locked.
  - The hero pin has `refreshPriority` 10, above the Range's.
- **Gesture test** (real wheel bursts through puppeteer): the scroll stays at y=60 while the pour plays (input held). Scrolling up reverses to p=0. Same at 375.
- **Gate hand-off and scrolling during the intro:** a gesture during the morph finishes the intro at once and plays the pour. The earlier gate-ring checks still pass; the gate is untouched.
- **WebGL context loss:** handled on the stage canvas (`preventDefault`, fall back to the DOM pour, rebuild on restore with up to 4 tries).

## "Never reads HIGHAND": checked
HIGHLAND is legible in every frame:
- at pour progress 0, 0.1, 0.25, 0.5, 0.75 and 1 (`1440-legible-*`, `375-legible-*`)
- on the reverse at 0.75 → 0.01
- in every frame of the real gesture down and up (`*-flick-*`)
- through the lift-out frames (`1440-liftout-*`)

During the morph the slot always holds either the L glyph or the bottle standing on the L's foot.

## Screenshots (`.firstmate/reports/p4-hero-pour/`)
- **First-screen morph:**
  - `1440-morph-t400/t900/t1300/t1700/t2100/t3200.png`
  - `375-morph-t400/t1100/t1700/t3200.png`
- **Lift-out:** `1440-liftout-s0.02/0.06/0.12/0.2/0.3.png`
- **Triggered pour, real gesture:**
  - `1440-flick-down0/400/800/1200/1800/2600/3400/4800.png`
  - `375-flick-down0/1000/2000/3000/4800.png`
- **Reverse:**
  - `1440-flick-up0/700/1400/2200/3800.png`
  - `375-flick-up0/1500/3800.png`
- **Legibility set:** `1440-legible-s*.png`, `375-legible-s*.png`
- **Lite tier:** `1440-lite-s0/0.3/0.5/0.75/1.png`
- **Clouds drifting across the moon:** `1440-clouds-0/t6000/t16000.png`
- **Reduced still:** `1440-reduced-0.png`, `375-reduced-0.png`
- **Italic vs roman:** `wordmark-italic-vs-roman.png`. Chose italic: it matches the house identity, the bottle's 12° lean matches the italic slant, and the roman is wider and stiffer.

## Files changed (mine)
- **New pour modules:** `src/fx/pour/{stage,index,scene,models,layout,timeline,lite,render}.js`
- **Hero:** `src/gate/hero.js`, `src/styles/hero.css`
- **House:** `src/sections/house.js`
  - unpinned
  - scroll-lit words with the shared `WORD_FLOOR`
  - backdrop changed to `mountScene('video:house')`
- **Mist (no longer used by the hero; kept intact for `fx/index.js` and `dev/scenes.html`):** `src/fx/mistRidge.js`, `src/fx/mistRidge/lite.js`, `src/fx/shaders/mistRidge.glsl.js`
- **Lite assets:** `public/pour/*`
  - 3 bottle sprites of 11–15 KB each
  - 24 glass frames, each ≤ 18.4 KB, 388 KB total
  - `frames.json`
- **Asset script:** `scripts/render-pour.mjs`, which regenerates the lite assets through the DEV `?pourrender` mode.

## Requested frozen-file changes
None required. Two notes for other owners:
1. `src/three/materials/glass.js`: its `onBeforeCompile` patch looks for text inside `#include <transmission_fragment>`, which three.js expands only after `onBeforeCompile`. So the replace never matches, and transmissive glass goes milky white over dark backgrounds.
   - I work around it in `fx/pour/scene.js` by expanding the chunk before calling the patch.
   - The Range bottles likely have the same problem. Suggested fix in glass.js: `shader.fragmentShader = shader.fragmentShader.replace('#include <transmission_fragment>', THREE.ShaderChunk.transmission_fragment)` before its own replace.
2. `src/three/renderer.js` `release()` calls `WEBGL_lose_context`, which logs a warning after a real context loss. It is harmless.

## Left open / honest quality note
- **What works:** the full tier looks rich and classy. The graded Kanchenjunga, the moon with clouds drifting across it, the bone wordmark, the pour with its tapered stream, the ice and the glass glow all read well.
- **Moon:** it is CSS. It is believable at a glance, but a real moon plate would beat the gradient maria up close.
- **Bottle at 375:** the bottle-L is small, and at full tilt the bottle's base touches the right edge of the screen.
- **Lite tier:** a pre-rendered frame sequence plus sprites. It is good, but less glossy than the full tier.
- **House backdrop:** shows the stub until p6's `video:house` scene merges. The House copy keeps the `--word-floor` contrast either way.
- **Locking on touch:** blocking `touchmove` plus `overflow: hidden` stops iOS momentum in current Safari, but this has not been tested on a real device.
