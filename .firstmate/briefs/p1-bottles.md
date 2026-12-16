# Brief: p1-bottles (opus, port 5182)
## Captain's intent
Animation on the products. The bottles must look premium and real, never like CGI toys.
## Spec
Owns: `src/three/bottle.js`, `src/three/labelTexture.js`, `src/three/materials/**`, `src/styles/bottles.css`, `dev/bottles.html` content (P0 created the entry), `public/bottles/**` (lite sprites).
1. **`mountBottle(el, slug, {interactive, quality})`, full tier.** A LatheGeometry bottle from `bottleProfiles.js`:
   - glass: MeshPhysicalMaterial with transmission, thickness, IOR 1.5 and roughness ~0.05, lit by a generated studio env map (RoomEnvironment + PMREM)
   - an inner liquid mesh in the brand's liquid colour (amber whiskies, clear vodkas with a faint blue)
   - a cap or cork
   - the label: a canvas texture drawn by us (brand name in Bodoni/Inter Tight, brand tint, brass fine-line border and emblem motif, ABV/volume small)
   - condensation: a subtle procedural normal map, toggled by the `cold` option
   - a gold rim light and a soft floor reflection or contact shadow
   - motion: a slow idle turn; `setProgress` drives the rotation and lift; pointer tilt (and touch) when interactive
2. **Lite tier.** Pre-rendered PNG sprites (front plus 3/4 angles) generated from your own 3D bottles in headless Chrome, saved to `public/bottles/<slug>-*.webp` or png, shown as layered 2.5D with a parallax tilt.
3. **Reduced motion.** A static sprite.
4. **Canvas budget.** Respect renderer.js: one canvas for many bottles. The Range will call `mountBottle` on 6 slots; implement a shared-scene mode in which only the focused slot renders live glass and the others use sprites.
5. **Test page.** `dev/bottles.html` shows all 6 bottles in a grid, with a toggle for the tier.
## Definition of done
Screenshots of each bottle at 1440, compared side by side with `assets/brand/<slug>-bottle-1.png`: the shape must be recognisable and the label must be our own art. If after an honest effort they read as toys, say so in the report and recommend the stills fallback. Steady 60fps on desktop with 1 live plus 5 sprite bottles.
## Assistant's advice
- Add `setActive(bool)` to the handle; sections call it on the focused Range slot.
- Liquid: opaque or carefully ordered transparent (renderOrder, depthWrite), so it shows through the glass. Label texture: `colorSpace = SRGBColorSpace`, anisotropy = max.
- The label sells realism: paper grain, printed-ink feel, a neck foil or collar, subtle emboss. Wait for document.fonts before drawing.
- Sprite render script lives in `scripts/render-sprites.mjs` (not package.json). Sprites on transparent or ink, ≤ 80 KB each (webp).
- Challenger has no reference crop; its shape is a placeholder (green bottle, classic shouldered). Reference images are for shape only; nothing is cut from them.
