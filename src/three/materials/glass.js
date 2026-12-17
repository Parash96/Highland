// Bottle glass: MeshPhysicalMaterial (transmission, IOR 1.5, roughness ~.05) with one shader patch.
//
// Why the patch: on a transparent canvas, three fills the transmission buffer's empty space with
// white at alpha .5, which turns clear glass milky. We detect that fill (alpha < 1) and replace it
// with the glass "body" (a faint tint at a low alpha). The fragment's alpha then says how much of the
// page the glass covers, while reflections stay in RGB: the canvas is premultiplied, so highlights and
// the brass rim add light over the page exactly like real glass in front of a dark wall.
export function createGlass(THREE, { tint = '#ffffff', opacity = 0.15, cold = false, condensation = null } = {}) {
  const tintC = new THREE.Color(tint);
  const dark = tintC.clone().multiplyScalar(0.35);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.05,
    transmission: 1,
    thickness: 0.6,
    ior: 1.5,
    attenuationColor: tintC.clone().lerp(new THREE.Color(1, 1, 1), opacity > 0.4 ? 0.1 : 0.35),
    attenuationDistance: 0.6 / Math.max(opacity, 0.05) ** 1.5,
    specularIntensity: 1,
    envMapIntensity: 1.15,
    clearcoat: 0.0,
  });
  const body = { value: dark.multiplyScalar(Math.min(1, opacity * 1.6)) };
  const bodyAlpha = { value: Math.min(0.85, opacity * 0.9) };
  mat.userData.body = body;
  mat.userData.bodyAlpha = bodyAlpha;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.hdBody = body;
    shader.uniforms.hdBodyAlpha = bodyAlpha;
    // three expands #include chunks only after onBeforeCompile, so the transmission line below lives inside
    // <transmission_fragment> and is not in the text yet: expand that chunk first, or the patch never applies
    // and clear glass goes milky white over dark backgrounds.
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <transmission_fragment>', THREE.ShaderChunk.transmission_fragment)
      .replace('void main() {', 'uniform vec3 hdBody;\nuniform float hdBodyAlpha;\nvoid main() {')
      .replace(
        'material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );',
        `float hdBg = clamp( ( 1.0 - transmitted.a ) * 2.0, 0.0, 1.0 );
         transmitted.rgb = mix( transmitted.rgb, hdBody, hdBg );
         transmitted.a = mix( 1.0, hdBodyAlpha, hdBg );
         material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );`,
      );
    mat.userData.patch(shader);
  };
  mat.userData.patch = (shader) => {
    // Highlander-only frost (set later through userData.frost): satin frosted glass with a clear window at label
    // height, an icy veil and a cool blue glint. The shared clear glass compiles without any of this.
    if (!mat.userData.frost) return;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vHdPos;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHdPos = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'varying vec3 vHdPos;\nvoid main() {')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        // clear window: the body at label height stays crisp, shoulders, base and neck are frosted
        float hdWin = smoothstep(0.34, 0.48, vHdPos.y) * ( 1.0 - smoothstep(1.66, 1.82, vHdPos.y) );
        roughnessFactor = mix( max( roughnessFactor, 0.32 ), 0.06, hdWin );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize( mix( normal, nonPerturbedNormal, hdWin ) );`)
      .replace('#include <opaque_fragment>', `float hdFrost = 1.0 - hdWin;
        float hdFres = pow( 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ), 2.2 );
        float hdSx = ( normal.x + 0.5 ) / 0.09;
        float hdStreak = exp( - hdSx * hdSx ) * ( 0.4 + 0.6 * smoothstep( 0.0, 2.2, vHdPos.y ) );
        vec3 hdIce = vec3( 0.30, 0.62, 1.0 );
        outgoingLight += hdIce * ( hdFrost * ( 0.13 + 0.42 * hdFres ) + hdStreak * 1.0 * hdFrost + hdWin * hdFres * 0.3 );
        outgoingLight = mix( outgoingLight, outgoingLight * vec3( 0.86, 0.95, 1.08 ), hdFrost );
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => ( mat.userData.frost ? 'hd-glass-frost' : 'hd-glass' );
  setCold(mat, cold, condensation);
  return mat;
}

/** Highlander-only frost: satin glass rather than speckled mist (smaller roughness spread, softer beads, more depth). */
export const HIGHLANDER_FROST = { roughness: 0.5, normalScale: 0.22, thickness: 1.1 };

/** Condensation on/off: droplet normals plus a satin mist between the beads. */
export function setCold(mat, cold, maps) {
  if (cold && maps) {
    mat.normalMap = maps.normalMap;
    const f = mat.userData.frost;
    mat.normalScale.set(f ? f.normalScale : 0.55, f ? f.normalScale : 0.55);
    mat.roughnessMap = maps.roughnessMap;
    mat.roughness = f ? f.roughness : 1; // the map carries the values
    if (f) mat.thickness = f.thickness;
  } else {
    mat.normalMap = null;
    mat.roughnessMap = null;
    mat.roughness = 0.05;
  }
  mat.needsUpdate = true;
}
