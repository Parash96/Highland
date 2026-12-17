// The WebGL glass (v2): the crystal rocks glass, clear vodka, the ice and the stream, drawn into the hero stage's
// one renderer after the smoke and the light cones. The bottle is the DOM photo; this scene only needs the
// photo's neck lip on screen (px) and its tilt, so the stream leaves exactly from the lip.
// update(t, lip, tilt) is a pure function of sequence time t (src/hero/timeline.js); the clock only drives the
// idle shimmer of the surface.
import { fillAt, streamAt, energyAt, stageAt, T_HIT, clamp, lerp, ramp } from '../../hero/timeline.js';
import { glassRect } from '../../hero/layout.js';
import { iceAt } from './ice.js';
import {
  buildGlass, buildSurface, buildIce, buildStream, buildDroplets, buildFloor, innerR, GLASS, MAX_LEVEL, condensationMaps, COLD,
} from './glassModels.js';

const FOV = 20;
const MID = 0.47; // the glass's visual middle (y)

export async function createGlassScene(THREE, renderer) {
  const { createStudioEnvironment } = await import('../../three/materials/studio.js');
  const scene = new THREE.Scene();
  const env = createStudioEnvironment(THREE, renderer);
  scene.environment = env;
  scene.environmentIntensity = 0.75;
  // cold light: a strong backlight behind the glass, a soft cool key from the upper left, a faint warm fill
  // from the bar (the oak bar's amber, so the glass belongs to the room)
  const back = new THREE.DirectionalLight(0xdcecff, 1.3); back.position.set(0.4, 1.2, -4);
  const key = new THREE.DirectionalLight(0xe8f1ff, 1.1); key.position.set(-3, 4, 4);
  const warm = new THREE.DirectionalLight(0xffc68a, 0.35); warm.position.set(4, 0.5, 2);
  scene.add(back, key, warm, new THREE.AmbientLight(0xbfd4ea, 0.05));

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
  const condensation = condensationMaps(THREE, 512, 7);
  const glass = buildGlass(THREE, { condensation });
  const surface = buildSurface(THREE);
  const ice = await buildIce(THREE);
  const stream = buildStream(THREE);
  const drops = buildDroplets(THREE, 48);
  const floor = buildFloor(THREE);

  // the glass over the stage: premultiplied "over" (reflections stay additive, the body covers by its alpha)
  const gm = glass.glassMat;
  gm.transparent = true;
  gm.depthWrite = false;
  gm.blending = THREE.CustomBlending;
  gm.blendSrc = THREE.OneFactor;
  gm.blendDst = THREE.OneMinusSrcAlphaFactor;
  gm.premultipliedAlpha = false;
  gm.customProgramCacheKey = () => 'hd-pour-glass';
  gm.envMapIntensity = 0.6;
  // finer frost: smaller beads, flatter, so it reads as a chilled glass rather than rain on a window
  condensation.normalMap.repeat.set(2.2, 2.2); condensation.roughnessMap.repeat.set(2.2, 2.2);
  gm.normalScale.set(0.28, 0.28); // the studio strips read as neon rings on a black stage at full strength
  const body = new THREE.Color('#EEF2F4').multiplyScalar(0.025);
  gm.userData.body.value.copy(body);

  // the backlight halo: a soft cold disc behind the glass, so the spirit reads lit from behind
  const haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(225,238,255,.9)'); gr.addColorStop(0.35, 'rgba(190,215,245,.35)'); gr.addColorStop(1, 'rgba(160,190,230,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0,
  }));
  halo.scale.set(2.1, 1.5, 1);
  halo.position.set(0, 0.5, -0.9);
  halo.renderOrder = -2;

  const stage = new THREE.Group();
  stage.add(halo, floor.shadow, floor.pool, glass.liquid, surface.mesh, glass.glass, ...ice.cubes, floor.glint);
  scene.add(stage, stream.mesh, drops.points);
  stream.uniforms.uBreak.value = 1;

  let view = { w: 1, h: 1 };
  let g = glassRect(1, 1);
  const camDir = new THREE.Vector3();
  /** rect: where the glass stands (defaults to the hero layout's glassRect) */
  function resize(w, h, rect = null) {
    view = { w, h };
    g = rect || glassRect(w, h);
    camera.aspect = w / h;
    // the camera frames the glass so it stands at glassRect(): its height in px sets the distance, a view
    // offset moves it to its place on screen
    const visH = (GLASS.h * h) / g.h;
    const dist = visH / 2 / Math.tan((FOV * Math.PI) / 360);
    const elev = 0.14;
    camera.position.set(0, MID + dist * elev, dist);
    camera.lookAt(0, MID, 0);
    const cy = g.base - g.h * (MID / GLASS.h) * 1.02;
    camera.setViewOffset(w, h, -(g.cx - w / 2), -(cy - h / 2), w, h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    camera.getWorldDirection(camDir);
    drops.uniforms.uScale.value = h * 0.5;
  }

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.05);
  const hitV = new THREE.Vector3();
  /** screen px -> the world point on the plane z = 0.05 (where the stream runs) */
  function toWorld(px, py) {
    ndc.set((px / view.w) * 2 - 1, 1 - (py / view.h) * 2);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, hitV) ? hitV.toArray() : [0.2, 1.4, 0.05];
  }
  /** world -> screen px (for the lite frames and the tests) */
  function toScreen(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(camera);
    return [(v.x + 1) / 2 * view.w, (1 - v.y) / 2 * view.h];
  }

  let shown = false;
  /**
   * @param {number} t sequence time (s)
   * @param {number} clock wall clock (s), idle shimmer only
   * @param {{ lip: number[], tilt: number }} bottle the photo bottle's neck lip on screen (px) and its tilt
   */
  function update(t, clock, bottle) {
    const st = stageAt(t);
    shown = st.glass > 0.001;
    stage.visible = shown;
    stage.position.y = (1 - st.glass) * -0.35;
    const fade = st.glass;
    gm.userData.bodyAlpha.value = 0.09 * fade;
    gm.userData.body.value.copy(body).multiplyScalar(fade);
    gm.opacity = fade;
    floor.shadow.material.opacity = fade * 0.85;
    halo.material.opacity = fade * (0.1 + 0.08 * fillAt(t)) * (0.94 + 0.06 * Math.sin(clock * 0.7));

    // the vodka
    const fill = fillAt(t);
    const level = lerp(GLASS.base + 0.002, MAX_LEVEL, fill);
    const filled = fill > 0.002;
    glass.liquid.visible = surface.mesh.visible = filled;
    glass.liquid.scale.y = (level - GLASS.base) / (MAX_LEVEL - GLASS.base);
    glass.liquid.position.y = GLASS.base * (1 - glass.liquid.scale.y);
    const rad = innerR(level) - 0.006;
    const energy = energyAt(t);
    surface.mesh.position.y = level;
    surface.mesh.scale.set(rad, 1, rad);
    surface.uniforms.uRad.value = rad;
    surface.uniforms.uTime.value = clock;
    surface.uniforms.uEnergy.value = energy;
    floor.poolMat.opacity = fade * (0.03 + fill * 0.12);

    // the ice: settled in the empty glass (it rises in with the glass), afloat and bobbing as the vodka fills round
    // it; a pure function of t
    const cubes = iceAt(t, filled ? level : 0, energy);
    ice.level.value = filled ? level : -1;
    cubes.forEach((c, i) => {
      const m = ice.cubes[i];
      m.visible = c.visible && shown;
      m.position.set(c.p[0], c.p[1] - stage.position.y * 0, c.p[2]);
      m.rotation.set(c.r[0], c.r[1], c.r[2]);
    });

    // the stream: a ballistic arc from the photo's lip into the glass
    const s = streamAt(t);
    const lip = bottle ? toWorld(bottle.lip[0], bottle.lip[1]) : [0.2, 1.3, 0.05];
    const G = 9.8 * 1.25;
    const drop0 = Math.max(0.05, lip[1] - level);
    const vy = -0.15;
    const tHit = (vy + Math.sqrt(vy * vy + 2 * G * drop0)) / G;
    const target = clamp(lip[0] - 0.05, -0.18, 0.2); // always lands inside the glass, a little left of the lip
    const vx = (target - lip[0]) / tHit;
    const path = (sv) => { const tt = sv * tHit; return [lip[0] + vx * tt, lip[1] - vy * -tt - 0.5 * G * tt * tt, lip[2] - 0.03 * sv]; };
    const hitPt = path(1);
    surface.uniforms.uHit.value.set(hitPt[0] / rad, hitPt[2] / rad);
    const flowW = 0.016 + 0.01 * s.flow;
    const width = (sv) => flowW / Math.sqrt(1 + 5 * sv);
    const s0 = Math.min(1, s.tail), s1 = Math.min(1, s.head);
    stream.mesh.visible = s.on && s1 - s0 > 0.004;
    if (stream.mesh.visible) stream.update(path, width, s0, s1, camDir);
    stream.uniforms.uTime.value = clock;
    surface.uniforms.uStream.value = s.on && s.head >= 1 && s.tail < 1 ? 0.6 + 0.4 * s.flow : 0;

    // droplets: a small crown where the stream lands, the first splash, the tail breaking into beads
    let n = 0;
    const put = (x, y, z, size, a) => { if (n >= drops.count) return; drops.pos.set([x, y, z], n * 3); drops.size[n] = size; drops.alpha[n] = a; n++; };
    if (s.on && s.head >= 1 && s.tail < 1) {
      for (let i = 0; i < 14; i++) {
        const sd = drops.seeds[i];
        const life = (clock * (1.6 + sd[0]) + sd[1]) % 1;
        const ang = sd[2] * Math.PI * 2;
        const sp = 0.04 + sd[3] * 0.07;
        put(hitPt[0] + Math.cos(ang) * sp * life, level + (0.07 + sd[4] * 0.05) * 4 * life * (1 - life), hitPt[2] + Math.sin(ang) * sp * life * 0.6, 0.01 + sd[4] * 0.01, (1 - life) * 0.8 * s.flow);
      }
    }
    const burst = ramp(T_HIT, T_HIT + 0.22, t);
    if (burst > 0 && burst < 1) {
      for (let i = 14; i < 30; i++) {
        const sd = drops.seeds[i];
        const ang = sd[2] * Math.PI * 2;
        const sp = 0.08 + sd[3] * 0.15;
        put(hitPt[0] + Math.cos(ang) * sp * burst, level + (0.18 + sd[4] * 0.16) * 4 * burst * (1 - burst) * 0.6, hitPt[2] + Math.sin(ang) * sp * burst * 0.5, 0.013 + sd[0] * 0.012, (1 - burst) * 0.9);
      }
    }
    if (s.tail > 0 && s.tail < 1.3) {
      for (let i = 30; i < 42; i++) {
        const sd = drops.seeds[i];
        const sv = clamp(s.tail - sd[0] * 0.25, 0, 1);
        if (sv >= 1 || sv <= 0) continue;
        const q = path(sv);
        put(q[0] + (sd[1] - 0.5) * 0.015, q[1], q[2], 0.011 + sd[2] * 0.01, 0.8);
      }
    }
    for (let i = n; i < drops.count; i++) drops.alpha[i] = 0;
    drops.points.visible = shown;
    drops.commit();

    // the clink: a glint runs round the rim
    floor.glint.position.set(-0.36, 0.9, 0.3);
    floor.glint.material.opacity = st.glint * 0.95;
    floor.glint.material.rotation = clock * 0.1;
  }

  return {
    scene, camera, resize, update, toScreen, toWorld,
    get visible() { return shown; },
    parts: { glass, surface, ice, stream, drops, floor, halo },
    dispose() {
      [glass, surface, ice, stream, drops, floor].forEach((o) => o.dispose());
      halo.geometry.dispose(); halo.material.dispose(); haloTex.dispose();
      condensation.normalMap.dispose(); condensation.roughnessMap.dispose();
      env.dispose();
    },
  };
}

export { COLD };
