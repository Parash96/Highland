// Dev only: renders the lite-tier assets from the full-tier pour scene (scripts/render-pour.mjs drives it).
//   window.__pourSprite()          the bottle-L sprite, upright, 200x800 webp with alpha
//   window.__pourFrames(n, w, h)   the glass sequence for lite: n frames of the glass filling (no bottle, no stream)
//   window.__pourStill(w, h)       the reduced-motion still: the full glass, the bottle standing beside it
import { acquireRenderer } from '../../three/renderer.js';
import { createPourScene } from './scene.js';
import { BOTTLE, interiorSamples, levelFor } from './models.js';
import { P_HIT, P_OFF } from './timeline.js';

export async function setupPourRender() {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:800px;z-index:99;pointer-events:none;';
  document.body.appendChild(box);
  const h = await acquireRenderer('pourRender', box, { alpha: true, antialias: true });
  if (!h) { window.__pourError = 'no renderer'; return; }
  const { THREE, renderer } = h;
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;
  renderer.transmissionResolutionScale = 1;
  const s = await createPourScene(THREE, renderer);
  const { bottle, stage, stream, drops } = s.parts;
  const samples = interiorSamples();

  const out = (type = 'image/webp', q = 0.86) => h.canvas.toDataURL(type, q);
  // render over black and over white and difference the two into alpha (glass keeps its true coverage)
  const work = document.createElement('canvas');
  const wctx = work.getContext('2d', { willReadFrequently: true });
  function matte(cam, q = 0.86) {
    const W = h.canvas.width, H = h.canvas.height;
    work.width = W; work.height = H;
    const shots = [0x000000, 0xffffff].map((c) => {
      renderer.setClearColor(c, 1);
      renderer.render(s.scene, cam);
      wctx.clearRect(0, 0, W, H);
      wctx.drawImage(h.canvas, 0, 0);
      return wctx.getImageData(0, 0, W, H).data;
    });
    renderer.setClearColor(0x000000, 0);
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
    return work.toDataURL(window.__pourPng ? 'image/png' : 'image/webp', q);
  }
  const size = (w, hh) => { h.setSize(w, hh); renderer.setPixelRatio(1); renderer.setSize(w, hh, false); };

  /**
   * The bottle as a sprite, drawn upright in the image. With `tilt`, the bottle is tilted in the world (so its
   * whisky lies level for that tilt) and the camera rolls with it, so the image is upright and CSS rotates it back.
   */
  window.__pourSprite = async ({ w = 200, hgt = 800, cap = true, tilt = 0, full = 0.78 } = {}) => {
    size(w, hgt);
    s.update(0.001, 0); // makes everything visible; then pose the bottle by hand
    stage.visible = false; stream.mesh.visible = false; drops.points.visible = false;
    bottle.group.visible = true;
    const pos = new THREE.Vector3(0, BOTTLE.lip, 0);
    bottle.group.position.copy(pos);
    bottle.group.rotation.set(0, 0, tilt);
    bottle.group.scale.setScalar(1);
    bottle.glassMat.opacity = 1; bottle.glassMat.userData.bodyAlpha.value = 0.14;
    bottle.capGroup.visible = cap;
    bottle.capGroup.position.set(0, 0, 0); bottle.capGroup.rotation.set(0, 0, 0);
    bottle.group.traverse((o) => { if (o.material && o.material !== bottle.glassMat) o.material.opacity = 1; });
    bottle.group.updateMatrixWorld(true);
    bottle.setLevel(levelFor(samples, full, tilt, pos, 1));
    // the bottle's middle, in the world, and its axis
    const axis = new THREE.Vector3(-Math.sin(tilt), Math.cos(tilt), 0);
    const mid = pos.clone().addScaledVector(axis, 1.5 - BOTTLE.lip);
    const halfH = 1.53;
    const cam = new THREE.PerspectiveCamera(4, w / hgt, 1, 200);
    const dist = halfH / Math.tan((4 * Math.PI) / 360);
    cam.up.copy(axis);
    cam.position.copy(mid).addScaledVector(axis, dist * 0.05).add(new THREE.Vector3(0, 0, dist));
    cam.lookAt(mid);
    return matte(cam, 0.9);
  };

  /** frames of the glass alone, for the lite tier: progress from P_HIT to the end */
  window.__pourFrames = async ({ n = 24, w = 432, hgt = 432, q = 0.6 } = {}) => {
    size(w, hgt);
    const cam = new THREE.PerspectiveCamera(20, w / hgt, 0.5, 60);
    const halfH = 0.64, cy = 0.47;
    const dist = halfH / Math.tan((20 * Math.PI) / 360);
    cam.position.set(0, cy + dist * 0.16, dist);
    cam.lookAt(0, cy, 0);
    // no condensation in the frames: its speckle doubles the file size and reads as dirt at phone size
    const gm = s.parts.glass.glassMat;
    gm.normalMap = null; gm.roughnessMap = null; gm.roughness = 0.05; gm.needsUpdate = true;
    s.parts.floor.shadow.scale.set(1.15, 1, 0.75); // keep the contact shadow inside the frame
    s.parts.floor.pool.visible = false; // the light pool reaches past the frame
    const frames = [];
    for (let i = 0; i < n; i++) {
      const p = P_HIT - 0.01 + ((0.9 - (P_HIT - 0.01)) * i) / (n - 1);
      s.update(p, 1.3 + i * 0.37);
      bottle.group.visible = false; stream.mesh.visible = false;
      stage.position.set(0, 0, 0);
      frames.push(matte(cam, q));
    }
    return { frames, p0: P_HIT - 0.01, p1: 0.9, frame: { cy, halfH, dist }, pOff: P_OFF };
  };
  window.__pourReady = true;
}
