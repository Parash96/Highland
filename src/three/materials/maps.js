// Procedural texture maps for the bottles. Everything is generated at runtime (no image downloads):
// condensation droplets, cap knurling, foil crinkle, wood grain, the contact shadow and the floor caustic.

/** Small deterministic RNG so every bottle looks the same on every load. */
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Height field (Float32, wraps) -> tangent-space normal map RGBA bytes. */
function heightToNormal(h, size, strength) {
  const out = new Uint8Array(size * size * 4);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      out[i] = (-dx / l * 0.5 + 0.5) * 255;
      out[i + 1] = (dy / l * 0.5 + 0.5) * 255;
      out[i + 2] = (1 / l * 0.5 + 0.5) * 255;
      out[i + 3] = 255;
    }
  }
  return out;
}

function dataTex(THREE, bytes, size, { colorSpace = THREE.NoColorSpace, repeat = [1, 1] } = {}) {
  const t = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.colorSpace = colorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/**
 * Condensation: a fine mist with beads of water and the odd run. Returns a normal map and a roughness map
 * (G channel): the mist is satin, the beads are clear glass.
 */
export function condensationMaps(THREE, size = 512, seed = 7) {
  const r = rng(seed);
  const h = new Float32Array(size * size);
  const wet = new Float32Array(size * size); // 1 where a bead or a run cleared the mist
  const dome = (cx, cy, rad, amp, sx = 1, sy = 1) => {
    const R = Math.ceil(rad * Math.max(sx, sy)) + 1;
    for (let y = -R; y <= R; y++) {
      for (let x = -R; x <= R; x++) {
        const d = (x / sx) ** 2 + (y / sy) ** 2;
        if (d > rad * rad) continue;
        const px = ((Math.round(cx) + x) % size + size) % size;
        const py = ((Math.round(cy) + y) % size + size) % size;
        const v = Math.sqrt(1 - d / (rad * rad)) * amp;
        const i = py * size + px;
        if (v > h[i]) h[i] = v;
        wet[i] = 1;
      }
    }
  };
  for (let i = 0; i < 2600; i++) dome(r() * size, r() * size, 0.8 + r() ** 3 * 2.2, 0.9); // mist specks
  for (let i = 0; i < 420; i++) dome(r() * size, r() * size, 2 + r() ** 2.5 * 7, 2.6, 1, 1.08); // beads
  for (let i = 0; i < 9; i++) { // runs: a bead that slid, leaving a clear trail
    const x = r() * size; let y = r() * size; const len = 40 + r() * 120; const w = 1.6 + r() * 1.6;
    for (let k = 0; k < len; k += 1) { dome(x + Math.sin(k * 0.05) * 1.5, y + k, w, 1.4); }
    dome(x, y + len, w * 2.1, 3, 1, 1.25);
  }
  const normal = heightToNormal(h, size, 0.9);
  const rough = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const g = wet[i] ? 0.04 : 0.32 + r() * 0.06; // mist is satin, water is clear
    rough[i * 4] = 255; rough[i * 4 + 1] = g * 255; rough[i * 4 + 2] = 0; rough[i * 4 + 3] = 255;
  }
  return {
    normalMap: dataTex(THREE, normal, size, { repeat: [3, 2] }),
    roughnessMap: dataTex(THREE, rough, size, { repeat: [3, 2] }),
  };
}

/** Vertical knurling for screw caps and the fine flutes of a metal cap. */
export function knurlNormal(THREE, ridges = 90, size = 256) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = Math.abs(Math.sin((x / size) * Math.PI * ridges)) * 1.5;
  return dataTex(THREE, heightToNormal(h, size, 1), size);
}

/** Foil crinkle: a soft, low-frequency wrinkle field for capsules. */
export function crinkleNormal(THREE, size = 256, seed = 3) {
  const r = rng(seed);
  const h = new Float32Array(size * size);
  const waves = Array.from({ length: 14 }, () => [r() * 6.28, (r() - 0.5) * 18, (r() - 0.5) * 6, r() * 0.6 + 0.2]);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = 0;
      for (const [p, fx, fy, a] of waves) v += Math.sin(p + (x / size) * fx * 6.28 * 0.5 + (y / size) * fy * 6.28 * 0.5) * a;
      h[y * size + x] = v + (r() - 0.5) * 0.08;
    }
  }
  return dataTex(THREE, heightToNormal(h, size, 2.2), size);
}

/** Wood end-grain/side-grain for the Yeti stopper. */
export function woodTexture(THREE, base = '#b88a5a') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  const r = rng(11);
  for (let i = 0; i < 140; i++) {
    const x = r() * 512; const a = 0.05 + r() * 0.12; const w = 0.6 + r() * 2.4;
    g.strokeStyle = r() > 0.5 ? `rgba(70,40,20,${a})` : `rgba(255,230,190,${a * 0.6})`;
    g.lineWidth = w;
    g.beginPath();
    for (let y = 0; y <= 256; y += 8) g.lineTo(x + Math.sin(y * 0.03 + i) * 3 + (r() - 0.5) * 0.8, y);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** Radial alpha texture: soft contact shadow, or a light pool when used additively. */
export function radialTexture(THREE, stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
