// Studio lighting for the bottles: a dimmed RoomEnvironment plus tall softbox strips, baked through PMREM.
// Product-shot logic: two white strips in front give the long vertical glass highlights, two brass strips
// behind give the gold rim on every silhouette edge (Fresnel makes grazing angles mirror-like).
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const GOLD = 0xd8bd86;

function strip(THREE, w, h, color, intensity, [x, y, z]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  m.material.color.multiplyScalar(intensity);
  m.position.set(x, y, z);
  m.lookAt(0, y * 0.4, 0);
  return m;
}

/** @returns {import('three').Texture} a PMREM environment texture (caller disposes). */
export function createStudioEnvironment(THREE, renderer) {
  const room = new RoomEnvironment();
  // a night studio: walls nearly black, the room's own lamps reduced to a soft fill
  room.traverse((o) => {
    if (o.isPointLight) o.intensity *= 0.04;
    const m = o.material;
    if (!m) return;
    if (m.emissiveIntensity) m.emissiveIntensity *= 0.05;
    else if (m.color) m.color.multiplyScalar(0.06);
  });
  room.add(
    strip(THREE, 1.6, 12, 0xfff6ea, 9, [-5.5, 3, 6.5]), // key softbox, front left
    strip(THREE, 0.9, 12, 0xffffff, 5, [6.5, 3, 5]), // fill strip, front right
    strip(THREE, 0.6, 12, GOLD, 14, [-6.5, 3, -4.5]), // brass rim, behind left
    strip(THREE, 0.6, 12, GOLD, 12, [6.5, 3, -5]), // brass rim, behind right
    strip(THREE, 8, 1.2, 0xfff2e0, 3, [0, 12, 1]), // soft top
  );
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  room.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return tex;
}

/** Direct lights: a warm key for the label, brass rims for the cap and shoulders. */
export function createStudioLights(THREE) {
  const g = new THREE.Group();
  const key = new THREE.DirectionalLight(0xfff1dc, 1.6);
  key.position.set(-3, 4, 6);
  const rimL = new THREE.DirectionalLight(GOLD, 2.4);
  rimL.position.set(-5, 3, -4);
  const rimR = new THREE.DirectionalLight(GOLD, 2.0);
  rimR.position.set(5, 2.5, -4);
  const top = new THREE.DirectionalLight(0xffffff, 0.5);
  top.position.set(0, 8, 1);
  g.add(key, rimL, rimR, top, new THREE.AmbientLight(0xffffff, 0.08));
  return g;
}
