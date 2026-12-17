# p2-bottle-shapes report
STATUS: done
Branch: fm/p2-bottle-shapes (worktree .worktrees/p2-bottle-shapes)

Changes
- bottleProfiles.js: G&G height 3.3, neck y0 2.4 to y1 2.75 (radius .2), cap .55 (radius .27), flatter square shoulder; Virgin height 3.2, body r .41, squarer shoulder, longer neck.
- bottleModel.js: removed `slim` from G&G and Virgin SHAPES (mechanism left in the code, unused), retuned roundFrom/roundTo; Highlander-only frost hook.
- materials/glass.js: HIGHLANDER_FROST applied via mat.userData.frost. Before: roughness map x1, normalScale .55, thickness .6. After: roughness x0.5 (mist ~.10-.13, beads ~.02), normalScale .22, thickness 1.1. Condensation stays on. Transmission was already 1; frost depth comes from thickness. Shared glass settings untouched.
- bottle.js: FRAME cy 1.5 to 1.6, half 1.68 to 1.8 so the 3.3 G&G is not clipped (all bottles are ~7% smaller in the frame/sprites).
- public/bottles: all 18 sprites re-rendered (all sha256 changed because of the frame change; G&G and Virgin visibly changed). Sizes KB: bandipur 25/25/25 (l/front/r), challenger 24/24/24, gurkhas-guns 30/24/28, highlander 31/28/38, virgin 20/19/20, yeti 55/56/55. All under 80.
Verification
- GPU: ANGLE Metal, Intel UHD Graphics 630 (real GPU, not SwiftShader), so the frost verdict is meaningful.
- npm run build passes. No CONSOLE lines logged on dev/bottles.html, home, virgin brand page.
- Screenshots in .firstmate/reports/p2-bottle-shapes/: compare.png (live, front sprite, reference for all 6), brand-gg-1440.png, brand-gg-375.png, brand-virgin-375.png, home-range-1440.png (home top; Range not scrolled to).
Open / not done
- transition.js wipe silhouette and the 360 back-label check were not screenshotted; transition.js reads profile lathe/neck/cap only, so it follows the new profiles automatically.
- Highlander frost: clear window around label is the existing bead/run pattern; no dedicated window was added. Still somewhat flat grey; judge on compare.png.
- No frozen-file changes requested.
