// The WebGL pour: one scene drawn into the hero's existing mist canvas, after the mist
// (mist quad -> clearDepth -> this scene, autoClear off). It never acquires a renderer of its own,
// except for the dev-only frame renderer (render.js), which passes in its own.
//
// update(p, t, view) is a pure function of scroll progress p (and the clock for idle shimmer only).
import {
  bottleAt, fillAt, streamAt, energyAt, iceAt, wordAt, bottleFullAt, TILT, P_HIT, P_OFF, smooth, lerp, clamp, ramp,
} from './timeline.js';
import {
  buildBottle, buildGlass, buildSurface, buildIce, buildStream, buildDroplets, buildFloor,
  interiorSamples, levelFor, innerR, GLASS, MAX_LEVEL, BOTTLE, condensationMaps,
} from './models.js';

import { FOV, stageLayout, stageCamera, bottlePose, streamPath } from './layout.js';

export { stageLayout };

export async function createPourScene(THREE, renderer, { dev = false } = {}) {
  const { createStudioEnvironment, createStudioLights } = await import('../../three/materials/studio.js');
  const scene = new THREE.Scene();
  const env = createStudioEnvironment(THREE, renderer);
  scene.environment = env;
  scene.environmentIntensity = 0.9;
  const lights = createStudioLights(THREE);
  scene.add(lights);
  // the moon: a cool key from the upper right, and a soft warm kicker from below-left (the whisky's own glow)
  const moon = new THREE.DirectionalLight(0xcfd8e6, 1.4);
  moon.position.set(4, 6, 3);
  scene.add(moon);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
  const condensation = condensationMaps(THREE, 512, 7);
  // the label is drawn in our faces: load them before painting it
  try {
    await Promise.all([
      document.fonts.load('italic 400 92px "Bodoni Moda"'), document.fonts.load('500 22px "Inter Tight"'),
      document.fonts.load('400 52px "Tiro Devanagari Hindi"', 'हाइल्याण्ड'),
    ]);
  } catch { /* system fallback faces */ }
  const aniso = renderer.capabilities.getMaxAnisotropy();

  const bottle = buildBottle(THREE, { condensation, anisotropy: aniso });
  const glass = buildGlass(THREE, { condensation });
  const surface = buildSurface(THREE);
  const ice = await buildIce(THREE);
  const stream = buildStream(THREE);
  const drops = buildDroplets(THREE, 56);
  const floor = buildFloor(THREE);
  const samples = interiorSamples();

  // glass over the mist: premultiplied "over" (reflections stay additive, the body covers by its alpha)
  for (const m of [bottle.glassMat, glass.glassMat]) {
    m.transparent = true;
    m.depthWrite = false;
    m.blending = THREE.CustomBlending;
    m.blendSrc = THREE.OneFactor;
    m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.premultipliedAlpha = false;
    // three expands #include chunks after onBeforeCompile, so glass.js's patch (which edits text inside
    // <transmission_fragment>) never finds its target. Expand that chunk first so the patch applies.
    const patch = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <transmission_fragment>', THREE.ShaderChunk.transmission_fragment);
      patch.call(m, sh, r);
    };
    m.customProgramCacheKey = () => 'hd-pour-glass';
  }
  // the glass "body" is drawn premultiplied over the mist: it must be tint x alpha, or it adds a grey film
  const bodyOf = (m, tint, k) => { const c = new THREE.Color(tint).multiplyScalar(k); m.userData.bodyBase = c; m.userData.body.value.copy(c); };
  bodyOf(bottle.glassMat, '#E8DCC0', 0.035);
  bodyOf(glass.glassMat, '#EEF2F4', 0.025);

  // the bottle fades with hashed alpha: its liquid must stay in the opaque pass (the glass refracts it)
  [bottle.liquidMat, bottle.labelMat, ...bottle.capMats].forEach((m) => { m.alphaHash = true; m.needsUpdate = true; });
  const stage = new THREE.Group(); // glass, whisky, ice, floor
  stage.add(floor.shadow, floor.pool, glass.liquid, surface.mesh, glass.glass, ...ice.cubes, floor.glint);
  scene.add(stage, bottle.group, stream.mesh, drops.points);

  const fades = [ // materials that fade with the glass's arrival
    glass.glassMat, glass.liquidMat, surface.mesh.material, floor.shadow.material,
  ];
  fades.forEach((m) => { m.userData.baseOpacity = m.opacity; });

  let layout = stageLayout(16 / 9);
  let aspect = 16 / 9;
  const camDir = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const slot = { x: 0, y: 0, h: 0.2, ok: false }; // the bottle-L's slot, in NDC (centre) and NDC height

  function resize(w, h) {
    aspect = w / h;
    layout = stageLayout(aspect);
    camera.aspect = aspect;
    const dist = layout.visH / 2 / Math.tan((FOV * Math.PI) / 360);
    const [tx, ty, tz] = layout.target;
    camera.position.set(tx, ty + dist * layout.elev, tz + dist);
    camera.lookAt(tx, ty, tz);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    camera.getWorldDirection(camDir);
    drops.uniforms.uScale.value = h * 0.5;
  }

  /** Slot centre/height in viewport px (the word's L), so the bottle can lift out of it exactly. */
  function setSlot(rect, vw, vh) {
    if (!rect) { slot.ok = false; return; }
    slot.x = ((rect.x + rect.w / 2) / vw) * 2 - 1;
    slot.y = 1 - ((rect.y + rect.h / 2) / vh) * 2;
    slot.h = (rect.h / vh) * 2;
    slot.lean = rect.lean ?? 0;
    slot.ok = true;
  }

  let visible = false;
  const state = { p: 0, level: GLASS.base, fill: 0, hit: [0, 0] };

  function update(p, t) {
    const b = bottleAt(p, slot.ok ? slot.lean : undefined);
    const w = wordAt(p);
    const s = streamAt(p);
    const fill = fillAt(p);
    const energy = energyAt(p);
    const ic = iceAt(p);
    visible = p > 0.0005;

    // ---- the bottle: from the slot (lift) -> standing beside the glass -> the pour -> back -> fade
    const pose = bottlePose(p, layout, stageCamera(layout, aspect), slot.ok ? slot : null);
    const lipPos = new THREE.Vector3(...pose.lip);
    const scale = pose.scale;
    bottle.group.position.copy(lipPos);
    bottle.group.rotation.set(0, 0, b.rot);
    bottle.group.scale.setScalar(scale);
    bottle.group.visible = visible && b.opacity > 0.01;
    const op = b.opacity;
    bottle.glassMat.userData.bodyAlpha.value = 0.14 * op;
    bottle.glassMat.userData.body.value.copy(bottle.glassMat.userData.bodyBase).multiplyScalar(op);
    bottle.glassMat.opacity = op;
    [bottle.liquidMat, bottle.labelMat].forEach((m) => { m.opacity = op; });
    const capOff = pose.capOff;
    bottle.capGroup.position.y = capOff * 0.9;
    bottle.capGroup.rotation.z = capOff * 0.5;
    const capOp = op * (1 - capOff);
    bottle.capGroup.visible = capOp > 0.01;
    bottle.capMats.forEach((m) => { m.opacity = capOp; });
    bottle.group.updateMatrixWorld(true);
    // whisky in the bottle stays level whatever the tilt
    const full = bottleFullAt(p);
    bottle.setLevel(levelFor(samples, full, b.rot, lipPos, scale));

    // ---- the glass arrives out of the mist
    const g = w.glass;
    stage.visible = visible && g > 0.001;
    stage.position.set(0, (1 - g) * -0.25, 0);
    glass.glassMat.userData.bodyAlpha.value = 0.09 * g;
    glass.glassMat.userData.body.value.copy(glass.glassMat.userData.bodyBase).multiplyScalar(g);
    glass.glassMat.opacity = g;
    glass.glassMat.transparent = true;
    floor.shadow.material.opacity = g * 0.9;

    // ---- the whisky in the glass
    const level = lerp(GLASS.base + 0.002, MAX_LEVEL, fill);
    state.level = level;
    const filled = fill > 0.002;
    glass.liquid.visible = surface.mesh.visible = filled;
    glass.liquid.scale.y = (level - GLASS.base) / (MAX_LEVEL - GLASS.base);
    glass.liquid.position.y = GLASS.base * (1 - glass.liquid.scale.y);
    const rad = innerR(level) - 0.006;
    surface.mesh.position.y = level;
    surface.mesh.scale.set(rad, 1, rad);
    surface.uniforms.uRad.value = rad;
    surface.uniforms.uTime.value = t;
    surface.uniforms.uEnergy.value = energy;
    floor.poolMat.opacity = g * (0.06 + fill * 0.32 + w.glow * 0.12);

    // ---- the stream: a ballistic arc from the lip to the surface
    const path = streamPath(pose.lip, b.rot, level);
    const hitPt = path(1);
    state.hit = [hitPt[0], hitPt[2]];
    surface.uniforms.uHit.value.set(hitPt[0] / rad, hitPt[2] / rad);
    const flowW = 0.034 + 0.014 * s.flow;
    const width = (sv) => flowW / Math.sqrt(1 + 6 * sv); // faster lower down, so thinner
    const s0 = Math.min(1, s.tail), s1 = Math.min(1, s.head);
    stream.mesh.visible = s.on && s1 - s0 > 0.004 && visible;
    if (stream.mesh.visible) stream.update(path, width, s0, s1, camDir);
    stream.uniforms.uTime.value = t;
    stream.uniforms.uBreak.value = 1;
    surface.uniforms.uStream.value = s.on && s.head >= 1 && s.tail < 1 ? 0.6 + 0.4 * s.flow : 0;

    // ---- ice: rests on the floor, lifts as the level rises (it floats ~85% under), bobs with the waves
    ice.level.value = level;
    for (const cube of ice.cubes) {
      const { p: rp, r: rr, i } = cube.userData;
      const floatY = level - 0.135 * 0.7 + (i === 2 ? 0.06 : 0) + (i === 1 ? -0.015 : 0);
      const lifted = Math.max(rp[1], floatY);
      const k = clamp((lifted - rp[1]) / 0.2);
      const bob = Math.sin(t * (1.6 + i * 0.37) + i * 2.1) * 0.012 * ic.energy + Math.sin(t * 0.7 + i) * 0.004 * k;
      const clinkNudge = i === 2 ? ic.clink * 0.03 : i === 0 ? -ic.clink * 0.012 : 0;
      cube.position.set(rp[0] + clinkNudge + Math.sin(t * 0.5 + i) * 0.006 * k, lifted + bob, rp[2]);
      cube.rotation.set(rr[0] * (1 - k * 0.5) + Math.sin(t * 0.9 + i) * 0.04 * ic.energy, rr[1] + k * 0.25 * (i - 1), rr[2] * (1 - k * 0.6) + Math.cos(t * 1.1 + i) * 0.05 * ic.energy);
    }
    // the clink: a glint where the top cube meets the rim
    floor.glint.position.set(-0.36, 0.86, 0.3);
    floor.glint.material.opacity = ic.clink * 0.9 + w.glow * 0.15 * (0.6 + 0.4 * Math.sin(t * 1.3));
    floor.glint.material.rotation = p * 3 + t * 0.05;

    // ---- droplets: the stream's beads near the surface, a small crown at the impact, and the first splash
    let n = 0;
    const put = (x, y, z, size, a) => { if (n >= drops.count) return; drops.pos.set([x, y, z], n * 3); drops.size[n] = size; drops.alpha[n] = a; n++; };
    const pouring = s.on && s.head >= 1 && s.tail < 1;
    if (pouring) {
      for (let i = 0; i < 18; i++) { // the crown: little arcs thrown off the impact, cycling with time
        const sd = drops.seeds[i];
        const life = (t * (1.6 + sd[0]) + sd[1]) % 1;
        const ang = sd[2] * Math.PI * 2;
        const sp = 0.05 + sd[3] * 0.08;
        const x = hitPt[0] + Math.cos(ang) * sp * life;
        const z = hitPt[2] + Math.sin(ang) * sp * life * 0.6;
        const y = level + (0.09 + sd[4] * 0.06) * 4 * life * (1 - life);
        put(x, y, z, 0.012 + sd[4] * 0.012, (1 - life) * 0.9 * s.flow);
      }
    }
    // the first impact: one small burst, scrubbable
    const burst = ramp(P_HIT, P_HIT + 0.03, p);
    if (burst > 0 && burst < 1) {
      for (let i = 18; i < 34; i++) {
        const sd = drops.seeds[i];
        const ang = sd[2] * Math.PI * 2;
        const sp = 0.1 + sd[3] * 0.18;
        const tt = burst;
        put(hitPt[0] + Math.cos(ang) * sp * tt, level + (0.22 + sd[4] * 0.2) * 4 * tt * (1 - tt) * 0.6, hitPt[2] + Math.sin(ang) * sp * tt * 0.5, 0.016 + sd[0] * 0.014, (1 - tt) * 0.95);
      }
    }
    // the tail breaking into drops when the stream stops
    if (s.tail > 0 && s.tail < 1.3) {
      for (let i = 34; i < 46; i++) {
        const sd = drops.seeds[i];
        const sv = clamp(s.tail - sd[0] * 0.25, 0, 1);
        if (sv >= 1 || sv <= 0) continue;
        const q = path(sv);
        put(q[0] + (sd[1] - 0.5) * 0.02, q[1], q[2], 0.014 + sd[2] * 0.012, 0.85);
      }
    }
    for (let i = n; i < drops.count; i++) drops.alpha[i] = 0;
    drops.points.visible = visible;
    drops.commit();

    state.p = p;
    state.fill = fill;
  }

  return {
    scene, camera, state, parts: { bottle, glass, stage, stream, drops, floor, ice, surface, lights, moon },
    get visible() { return visible; },
    resize, setSlot, update,
    /** the screen-space box of the glass (for the lite frames and the hero layout) */
    project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return [v.x, v.y]; },
    dispose() {
      [bottle, glass, surface, ice, stream, drops, floor].forEach((o) => o.dispose());
      condensation.normalMap.dispose(); condensation.roughnessMap.dispose();
      env.dispose();
    },
  };
}
