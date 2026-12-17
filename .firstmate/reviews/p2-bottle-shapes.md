VERDICT: change (small)

No files overlap with p2-brand. p2-brand owns `src/sections/brandPage.js` and `src/styles/brand.css`, and only drives the bottle handles. This brief owns the profiles, the model, the materials and `public/bottles/`. The changes below close the hidden dependencies.

1. **Pass the worktree's own URL to the sprite script.** `render-sprites.mjs` defaults to `http://localhost:5173`. If the main checkout's dev server is up, the script will render the **old** shapes from main. It will still write them into this worktree's `public/bottles/`, because `outDir` is resolved relative to the script. Always run `node scripts/render-sprites.mjs http://localhost:5186` from inside `.worktrees/p2-bottle-shapes`. Then confirm the G&G and Virgin sprites changed (compare sha256 or a quick diff against main).
2. **The script needs files this brief doesn't own.** It depends on `dev/bottles.html?render=sprites&tier=full`, on `src/dev/bottles.js` (which publishes `window.__sprites`) and on `renderSprites()` in `src/three/bottle.js` (framing `SPRITE 480×800`, the webp quality, and the black/white alpha differencing). Add `src/three/bottle.js` and `src/dev/bottles.js` to the owned list, read-only unless the frame must change. Otherwise a taller G&G that clips at the top of the 480×800 frame has no owner. Nobody else touches these files in P2.
3. **Profile changes reach beyond the bottle.** `src/sections/transition.js` also reads `bottleProfiles` for the wipe silhouette, so a taller G&G neck changes the transition too. Check `transition.leave()` for G&G and Virgin (on the Range, or by calling it from the console) and screenshot the wipe. The label rect (`label.y0/y1`) must still sit on the body after the neck change. Check that the back label also lines up, since p2-brand now does a full 360° turn.
4. **Headless GPU.** The script launches Chrome with `--enable-gpu`. If headless falls back to SwiftShader, transmission and roughness render differently from a real GPU, and the "frosted glass" judgement becomes meaningless. Log `gpuRenderer` from `lib/env.js` (or `WEBGL_debug_renderer_info`) during the render. If it says SwiftShader, say so in the report.
5. **Highlander frost.** Change only the Highlander material, for example through a per-slug override in `materials/`. Don't change the shared glass defaults, or every bottle shifts and all the earlier screenshots go stale. Keep `cold` on (it's a vodka) and tune the roughness of the mist and frost. Report the before and after values.
6. **Verification and merge.**
   - **Compare sheet:** for every one of the 6 bottles, not just the three changed, show the live render next to the new sprite and next to the reference.
   - **Sprite budget:** list each sprite's KB from the script output. The current largest is 62 KB, and the limit is 80 KB.
   - **Fit:** check the Range and one brand-page hero at 1440 and 375 for clipping with the taller G&G.
   - **Merge order:** merge this branch before p2-brand's final screenshots and before p3-qa, so their evidence shows the final bottles. The sprites are binary, so if both branches somehow touch `public/bottles/`, take this branch's files.

## First mate
Accepted all 6.
