// Liquid inside the glass. It is opaque on purpose: three's transmission pass only sees opaque objects,
// so an opaque liquid is what makes it appear, refracted, through the glass. A view-dependent glow fakes
// light travelling through the spirit: bright in the middle, deep and saturated at the edges.
export function createLiquid(THREE, { color = '#c8782e', glow = 1 } = {}) {
  const c = new THREE.Color(color);
  const mat = new THREE.MeshStandardMaterial({
    color: c.clone().multiplyScalar(0.22),
    roughness: 0.3,
    metalness: 0,
    envMapIntensity: 0.25,
  });
  const glowC = { value: c.clone().lerp(new THREE.Color('#ffcf7a'), 0.3).multiplyScalar(0.62 * glow) };
  const edge = { value: c.clone().lerp(new THREE.Color('#3a1404'), 0.6).multiplyScalar(0.25) };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.hdGlow = glowC;
    shader.uniforms.hdEdge = edge;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec3 hdGlow;\nuniform vec3 hdEdge;\nvoid main() {')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float hdFace = abs( dot( normal, normalize( vViewPosition ) ) );
         totalEmissiveRadiance += mix( hdEdge, hdGlow, pow( hdFace, 2.4 ) );`,
      );
  };
  mat.customProgramCacheKey = () => 'hd-liquid';
  return mat;
}

/** The waterline of a clear spirit: a thin bright band, so the fill level reads through clear glass. */
export function createMeniscus(THREE, color = '#eaf2f8') {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color).multiplyScalar(0.6),
    emissive: new THREE.Color(color).multiplyScalar(0.35),
    roughness: 0.1,
  });
}
