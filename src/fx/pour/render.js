// Dev only (?pourrender): renders the phones' glass sequence from the real WebGL glass (glassScene.js), so the lite
// tier shows the same crystal, vodka and ice, the ice floating up with the fill baked in frame by frame. Driven by a headless browser:
//   window.__pourFrames({ n, size, h }) -> { frames: [dataURL...], meta }   (frames.json + glass-NN.webp)
// Each frame is rendered over black and over white and the two are differenced into true alpha (clear glass keeps
// its real coverage).
import { acquireRenderer } from '../../three/renderer.js';
import { createGlassScene } from './glassScene.js';
import { T, T_HIT } from '../../hero/timeline.js';

export async function setupPourRender() {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:0;top:0;width:420px;height:420px;z-index:999;pointer-events:none;';
  document.body.appendChild(box);
  const h = await acquireRenderer('pourRender', box, { alpha: true, antialias: true });
  if (!h) { window.__pourError = 'no renderer'; return; }
  const { THREE, renderer } = h;
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;
  renderer.transmissionResolutionScale = 1;
  const s = await createGlassScene(THREE, renderer);
  const work = document.createElement('canvas');
  const wctx = work.getContext('2d', { willReadFrequently: true });
  function matte() {
    const W = h.canvas.width, H = h.canvas.height;
    work.width = W; work.height = H;
    const shots = [0x000000, 0xffffff].map((c) => {
      renderer.setClearColor(c, 1);
      renderer.render(s.scene, s.camera);
      wctx.clearRect(0, 0, W, H);
      wctx.drawImage(h.canvas, 0, 0);
      return wctx.getImageData(0, 0, W, H).data;
    });
    const [b, wt] = shots;
    const img = wctx.createImageData(W, H);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const a = 1 - ((wt[i] - b[i]) + (wt[i + 1] - b[i + 1]) + (wt[i + 2] - b[i + 2])) / (3 * 255);
      const al = Math.max(0, Math.min(1, a));
      d[i + 3] = Math.round(al * 255);
      if (al > 0.002) { d[i] = Math.min(255, b[i] / al); d[i + 1] = Math.min(255, b[i + 1] / al); d[i + 2] = Math.min(255, b[i + 2] / al); }
    }
    wctx.putImageData(img, 0, 0);
    return work.toDataURL('image/png');
  }
  window.__pourFrames = async ({ n = 30, size = 420, gh = 300 } = {}) => {
    h.setSize(size, size); renderer.setPixelRatio(1); renderer.setSize(size, size, false);
    const box = { size, cx: size / 2, base: size - 24, h: gh };
    s.resize(size, size, { cx: box.cx, base: box.base, h: gh, w: gh / 0.95, top: box.base - gh, portrait: false });
    s.parts.floor.pool.visible = false; // the light pool reaches past the frame
    const t0 = T_HIT - 0.1, t1 = T.end; // before the stream lands the glass and its ice are still: frame 0 holds them
    const frames = [];
    for (let i = 0; i < n; i++) {
      const t = t0 + ((t1 - t0) * i) / (n - 1);
      s.update(t, 1.3 + i * 0.37, null);
      s.update(Math.max(t, 1.4), 1.3 + i * 0.37, null); // the glass at full presence (the DOM fades it in)
      s.update(t, 1.3 + i * 0.37, null);
      s.parts.stream.mesh.visible = false; s.parts.drops.points.visible = false;
      s.parts.glass.glassMat.opacity = 1;
      frames.push(matte());
    }
    return { frames, meta: { n, t0, t1, box } };
  };
  window.__pourReady = true;
}
