import * as THREE from 'three';

/** Rejilla para el foco: franjas duras que cortan la luz. */
export function stripeTexture(size = 256, bars = 7) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  // disco suave de luz
  const rg = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  rg.addColorStop(0, '#fff');
  rg.addColorStop(0.75, '#ddd');
  rg.addColorStop(1, '#000');
  g.fillStyle = rg;
  g.fillRect(0, 0, size, size);
  // franjas de sombra (ligeramente desiguales)
  g.fillStyle = '#000';
  const step = size / bars;
  for (let i = 0; i < bars; i++) {
    const w = step * (0.28 + 0.12 * Math.sin(i * 2.3));
    g.fillRect(i * step + step * 0.5, 0, w, size);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* Ruido de valor fractal sencillo (sin dependencias). */
function makeNoise(size, octaves, seed = 1) {
  const rand = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const out = new Float32Array(size * size);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++) {
    const cells = 4 << o;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * cells, fy = (y / size) * cells;
        const x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = fx - x0, ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const w = (a, b) => rand(((a % cells) + cells) % cells, ((b % cells) + cells) % cells);
        const v = (w(x0, y0) * (1 - sx) + w(x0 + 1, y0) * sx) * (1 - sy) + (w(x0, y0 + 1) * (1 - sx) + w(x0 + 1, y0 + 1) * sx) * sy;
        out[y * size + x] += v * amp;
      }
    }
    total += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

/**
 * Textura de ruido. Con `puff` = true produce una bocanada de humo
 * (ruido recortado por un disco suave) en el canal alfa.
 */
export function noiseTexture(size = 256, octaves = 5, puff = false) {
  const n = makeNoise(size, octaves, puff ? 3 : 1);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      let v = n[i];
      if (puff) {
        const dx = x / size - 0.5, dy = y / size - 0.5;
        const r = Math.sqrt(dx * dx + dy * dy) * 2;
        const disk = Math.max(0, 1 - r);
        const a = Math.max(0, Math.min(1, (v * 1.6 - 0.35) * disk * disk * 2.2));
        data.set([255, 255, 255, a * 255], i * 4);
      } else {
        // contraste: zonas de charco (bajas) y zonas rugosas (altas)
        v = Math.max(0, Math.min(1, (v - 0.5) * 2.2 + 0.5));
        const b = v * 255;
        data.set([b, b, b, 255], i * 4);
      }
    }
  }
  const t = new THREE.DataTexture(data, size, size);
  t.needsUpdate = true;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  return t;
}
