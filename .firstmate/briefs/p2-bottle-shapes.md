# Brief: p2-bottle-shapes (sonnet, port 5186)
## Captain's intent
The bottles must look premium and real.
## Spec
Owns: `src/three/bottleProfiles.js` (unfrozen for this task only; keep the schema unchanged), `src/three/bottleModel.js`, `src/three/materials/**`, `public/bottles/**`.
1. **Gurkhas & Guns:** taller neck and cap (neck y0 about 2.0 → 2.55, cap height about 0.55), with the square shoulders kept, matching `assets/brand/gurkhas-and-guns-bottle-1.png`.
2. **Virgin:** a narrower, taller body with a squarer shoulder, matching `assets/brand/virgin-bottle-1.png`.
3. Once the profiles carry the shape, remove the `slim` approximations for both in bottleModel.js SHAPES.
4. **Highlander:** its frost looks slightly plastic. Make the frosting read as glass: lower the roughness spread, add a little transmission, and keep the clear "window" around the label.
5. Re-render every sprite with `node scripts/render-sprites.mjs <devUrl>` (read the script first), keeping each sprite ≤ 80 KB.
## Context
The previous crewmate's report is at `.firstmate/reports/p1-bottles.md` (see "Requested frozen-file changes" item 3 and the open items). The dev server now watches inside worktrees.
## Definition of done
- A new compare sheet, `.firstmate/reports/p2-bottle-shapes/compare.png`, in the same layout as `p1-bottles/compare-all.png`. G&G and Virgin are visibly closer to their references, and Highlander reads as frosted glass.
- `/dev/bottles.html` and the home Range have no console errors.
- `npm run build` passes.
## Common rules
Follow `_p1-common.md` in full (worktree `.worktrees/p2-bottle-shapes`, branch `fm/p2-bottle-shapes`), except that `bottleProfiles.js` is yours for this task.

## Assistant's advice
1. Run the sprite script against YOUR server: `node scripts/render-sprites.mjs http://localhost:5186` from inside your worktree. Confirm the G&G and Virgin sprites actually changed (diff the sha256 values).
2. You may also edit `src/three/bottle.js` (renderSprites frame) and `src/dev/bottles.js`, but only if the taller G&G gets clipped in the 480×800 frame.
3. `src/sections/transition.js` reads the profiles for the wipe silhouette. Screenshot the wipe for G&G and Virgin, and check that the front and back labels still sit on the body through a full 360°.
4. Log the GPU name during rendering. If it is SwiftShader, say so; the frost verdict is then not meaningful.
5. Change Highlander only, through a Highlander-specific override. Do not change the shared glass settings. Keep the condensation on and report the before and after values.
6. The compare sheet shows all 6 bottles (live, sprite, reference). List each sprite's size. Check the Range and a brand hero at 1440 and 375 for clipping.
