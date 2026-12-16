// Caps, stoppers and foil capsules.
import { knurlNormal, crinkleNormal, woodTexture } from './maps.js';

const cache = new WeakMap();
const shared = (THREE) => {
  if (!cache.has(THREE)) cache.set(THREE, { knurl: knurlNormal(THREE), crinkle: crinkleNormal(THREE) });
  return cache.get(THREE);
};

/** @returns {{ head: import('three').Material, foil: import('three').Material | null, textures: any[] }} */
export function createClosure(THREE, kind, color) {
  const { knurl, crinkle } = shared(THREE);
  const c = new THREE.Color(color);
  const textures = [];
  let head;
  let foil = null;
  if (kind === 'wood') {
    const map = woodTexture(THREE, color);
    textures.push(map);
    head = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0, envMapIntensity: 0.5 });
  } else if (kind === 'gold') {
    head = new THREE.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: 0.26, normalMap: knurl, normalScale: new THREE.Vector2(0.25, 0.25), clearcoat: 0.6, clearcoatRoughness: 0.15 });
    foil = new THREE.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: 0.34, normalMap: crinkle, normalScale: new THREE.Vector2(0.35, 0.35), clearcoat: 0.5, clearcoatRoughness: 0.2 });
  } else if (kind === 'black') {
    head = new THREE.MeshPhysicalMaterial({ color: '#0d0d0f', metalness: 0.5, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 });
    foil = new THREE.MeshPhysicalMaterial({ color: '#111113', metalness: 0.6, roughness: 0.32, normalMap: crinkle, normalScale: new THREE.Vector2(0.25, 0.25), clearcoat: 1, clearcoatRoughness: 0.1 });
  } else { // anodised screw caps: blue, green
    head = new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.85, roughness: 0.3, normalMap: knurl, normalScale: new THREE.Vector2(0.5, 0.5), clearcoat: 0.8, clearcoatRoughness: 0.12 });
  }
  return { head, foil, textures };
}
