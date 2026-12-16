// mountPour: the bottle-L pours a whisky over ice, scrubbed by the hero's scroll progress.
//   full     a scene drawn into the mist's own canvas (fx/mistRidge.js attach()), no extra renderer
//   lite     DOM: the bottle sprite tilts, a pre-rendered glass sequence fills, an SVG stream (lite.js)
//   reduced  the final still: the full glass with the bottle standing beside it (lite.js, still)
// The hero owns the ScrollTrigger; this module only receives progress and the slot's rect.
import { createPourLite } from './lite.js';

/**
 * @param {HTMLElement} root the hero section (the lite layers are appended to it)
 * @param {{ mist: any, still: boolean, gl: boolean }} opts
 */
export function mountPour(root, { mist, still = false, gl = true } = {}) {
  let p = 0;
  let slotRect = null;
  let view = [innerWidth, innerHeight];
  let mode = 'lite';
  let pour = null; // the WebGL scene
  let lite = null;
  const t0 = performance.now();

  const ensureLite = () => {
    if (lite) return lite;
    lite = createPourLite(root, { still });
    lite.resize(view[0], view[1]);
    if (slotRect) lite.setSlot(slotRect);
    lite.setProgress(p);
    return lite;
  };

  const ready = (async () => {
    if (!still && gl && mist?.attach) {
      const layer = await mist.attach(async (THREE, renderer) => {
        const { createPourScene } = await import('./scene.js');
        const s = await createPourScene(THREE, renderer);
        pour = s;
        if (import.meta.env.DEV) window.__pourScene = s;
        if (slotRect) s.setSlot(slotRect, view[0], view[1]);
        s.update(p, 0);
        // compile everything now, off the scroll path
        try {
          s.update(0.6, 0);
          // compile with the on-screen state (tone mapping, clipping), so the variants match the real draw
          renderer.toneMapping = THREE.NeutralToneMapping;
          renderer.localClippingEnabled = true;
          await renderer.compileAsync?.(s.scene, s.camera);
          renderer.toneMapping = THREE.NoToneMapping;
          s.update(p, 0);
        } catch { /* compiled on first draw */ }
        // scissored 1 px draws at load, across the pour's states, spaced out in idle time: the transmission
        // buffer and every program variant are linked before the gesture, not on the first pour frame
        let warmP = null;
        [0.6, 0.2, 0.86, 0.95, 0.5].forEach((wp, i) => setTimeout(() => {
          if (p > 0.0005) return;
          warmP = wp;
          (window.requestIdleCallback || setTimeout)(() => mist.redraw?.());
        }, 600 + i * 350));
        return {
          active: () => warmP != null || p > 0.0005,
          resize(w, h) { view = [w, h]; s.resize(w, h); if (slotRect) s.setSlot(slotRect, w, h); },
          render(r) {
            const warming = warmP != null && p <= 0.0005;
            const wp = warmP;
            warmP = null;
            s.update(warming ? wp : p, (performance.now() - t0) / 1000);
            if (warming) { r.setScissorTest(true); r.setScissor(0, 0, 1, 1); }
            const tm = r.toneMapping, tr = r.transmissionResolutionScale, lc = r.localClippingEnabled, ex = r.toneMappingExposure;
            r.toneMapping = THREE.NeutralToneMapping;
            r.toneMappingExposure = 1.05;
            r.transmissionResolutionScale = 0.5;
            r.localClippingEnabled = true;
            r.render(s.scene, s.camera);
            r.toneMapping = tm; r.toneMappingExposure = ex; r.transmissionResolutionScale = tr; r.localClippingEnabled = lc;
            if (warming) { r.setScissorTest(false); s.update(p, 0); }
          },
          dispose() { s.dispose(); pour = null; },
        };
      });
      if (layer) { mode = 'gl'; mist.redraw?.(); return; }
    }
    ensureLite();
    await lite.ready;
  })();

  return {
    ready,
    get mode() { return mode; },
    /** the WebGL path was lost (context loss): carry on in the DOM */
    fallBack() { pour = null; mode = 'lite'; ensureLite(); },
    /** WebGL came back: the scene was rebuilt by the mist (attach factory); drop the DOM pour */
    restored(ok) {
      if (!ok) return;
      mode = 'gl';
      lite?.dispose(); lite = null;
      mist.redraw?.();
    },
    setSlot(rect) {
      slotRect = rect;
      pour?.setSlot(rect, view[0], view[1]);
      lite?.setSlot(rect);
    },
    setProgress(v) {
      p = v;
      lite?.setProgress(v);
      if (mode === 'gl') mist.redraw?.();
    },
    resize() {
      view = [innerWidth, innerHeight];
      lite?.resize(view[0], view[1]);
    },
    start() { lite?.start?.(); },
    stop() { lite?.stop?.(); },
    dispose() { lite?.dispose(); },
  };
}
