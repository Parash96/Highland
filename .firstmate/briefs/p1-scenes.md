# Brief: p1-scenes (sonnet, port 5183)
## Captain's intent
Animation on the backgrounds: attractive but classy.
## Spec
Owns: `src/fx/**` except `mistRidge*`, `src/styles/scenes.css`, `src/dev/scenes.js` (dev/scenes.html is frozen), and `src/art/emblems/**` (new).
1. **Scenes** via `mountScene(el, name)`:
   - `embers`: sparse rising sparks, canvas 2D, ≤ 300 sparks, used for Rituals
   - `ridgeParallax`: 4 SVG ridge layers driven by progress, used for the Range backdrop
   - `smokeCandle`: a slow shader smoke wisp plus a warm flicker. Use WebGL only if under budget; otherwise canvas.
   - one myth scene per brand:
     - `myth:dawn` (Bandipur): hill-town silhouettes with dawn light rising, amber
     - `myth:brass` (G&G): drifting smoke, brass glints and a faint kukri line motif
     - `myth:snow` (Yeti): slow snowfall over blue night with the hint of a giant footprint trail
     - `myth:ice` (Highlander): glacier facets catching light
     - `myth:honey` (Virgin): warm liquid caustics
     - `myth:forest` (Challenger): deep green pine ridges with mist
   Each scene has a full tier, a lite tier (CSS/SVG or a cheap canvas) and a reduced-motion still frame. Keep them restrained: low contrast, slow, enhancing the type, never competing with it.
2. **Brand emblems.** Six fine-line SVG emblems in `src/art/emblems/<slug>.svg`, one per brand myth, brass stroke, matching the house line weight.
3. **Test page.** `dev/scenes.html` cycles through every scene with a tier toggle.
## Definition of done
Screenshots of each scene (1440 and 375) and of the emblems sheet. Each scene uses under 4ms per frame of main-thread time on desktop.
## Assistant's advice / changes
- Emblems MOVED to gate-hero. Do not create `src/art/**`.
- Placement follows the captain's R3: `embers` behind The House (very sparse, low opacity, behind the type), `smokeCandle` behind Rituals, `ridgeParallax` behind the Range.
- One subtle element per myth. Drop the literal footprint trail and kukri motif: Yeti = slow snowfall plus a blue-night gradient; G&G = smoke plus a brass glint; Virgin = soft honey light bands, not literal caustics.
- Brand pages already run a WebGL bottle, so the myth scenes use canvas 2D or SVG only. `smokeCandle` may use WebGL only if the home page budget allows (the hero canvas is off-screen by then; release it through renderer.js).
- Report the measured per-frame cost of every scene.
