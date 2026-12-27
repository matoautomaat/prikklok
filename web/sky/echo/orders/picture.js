// CHEN'S GARDEN: a small picture of every dish and drink, for the bubble over a guest. Made from the very shapes you cook and carry (acts/paint.js), so it looks like what you bring, and a
// new dish has its picture by itself. Drawn once on a small canvas, without the graphics card: no waiting, nothing to put back.
//   dishPicture(thing) -> a canvas of SIZE dots (always the same one; copy it with drawImage), or null when there is no such thing
//   raster(name, n) -> Uint8ClampedArray of n * n * 4, for tests in node
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { thing } from '../acts/paint.js';
import { createHeap } from '../acts/pile.js';
export const SIZE = 132;
const { sin, cos, min, max, floor, ceil, sqrt } = Math, PITCH = 0.72, KEY = (() => { const v = [-0.42, 0.78, 0.46], l = Math.hypot(...v); return v.map(q => q / l); })(), kept = new Map();
export function raster(name, n = SIZE) {
  const hub = new THREE.Group(), none = new THREE.MeshBasicMaterial(), L = createHeap(hub, none, { room: 6000 }), W = createHeap(hub, none, { room: 1500, soft: true }), c = cos(PITCH), s = sin(PITCH); // seen from in front and above
  const read = H => { const g = H.mesh.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.aC.array, I = g.index.array, out = []; for (let i = 0; i < H.tris * 3; i++) { const v = I[i], x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; out.push([x, y * c - z * s, y * s + z * c, N[v * 4] / 127, N[v * 4 + 1] / 127, N[v * 4 + 2] / 127, C[v * 4], C[v * 4 + 1], C[v * 4 + 2], C[v * 4 + 3]]); } return out; };
  const draw = () => { L.start(); W.start(); thing(name, L, W, 0, 0, 0, 0.35, 1, 0, 0, true); }; draw(); L.end(); W.end(); draw(); /* the heaps grow by themselves */ const solid = read(L), soft = read(W); L.dispose(); W.dispose(); none.dispose(); if (!solid.length) return null;
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const v of [...solid, ...soft]) { x0 = min(x0, v[0]); x1 = max(x1, v[0]); y0 = min(y0, v[1]); y1 = max(y1, v[1]); } const m = n * 2, k = m * 0.94 / max(x1 - x0, y1 - y0), ox = m / 2 - (x0 + x1) / 2 * k, oy = m / 2 + (y0 + y1) / 2 * k, deep = new Float32Array(m * m).fill(-1e9), F = new Float32Array(m * m * 4);
  const fill = (l, glassy) => { for (let i = 0; i + 2 < l.length; i += 3) {
    const a = l[i], b = l[i + 1], d = l[i + 2], ax = a[0] * k + ox, ay = oy - a[1] * k, bx = b[0] * k + ox, by = oy - b[1] * k, dx = d[0] * k + ox, dy = oy - d[1] * k, area = (bx - ax) * (dy - ay) - (dx - ax) * (by - ay); if (Math.abs(area) < 1e-6) continue;
    for (let y = max(0, floor(min(ay, by, dy))); y <= min(m - 1, ceil(max(ay, by, dy))); y++) for (let x = max(0, floor(min(ax, bx, dx))); x <= min(m - 1, ceil(max(ax, bx, dx))); x++) {
      const px = x + 0.5, py = y + 0.5, v = ((px - ax) * (dy - ay) - (dx - ax) * (py - ay)) / area, w = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / area, u = 1 - v - w; if (u < 0 || v < 0 || w < 0) continue; const z = u * a[2] + v * b[2] + w * d[2], o = y * m + x; if (z < deep[o]) continue;
      let nx = u * a[3] + v * b[3] + w * d[3], ny = u * a[4] + v * b[4] + w * d[4], nz = u * a[5] + v * b[5] + w * d[5]; const h = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= h; ny /= h; nz /= h; let nv = ny * s + nz * c; if (nv < 0) { nx = -nx; ny = -ny; nz = -nz; nv = -nv; }
      const e = max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]), hx = KEY[0], hy = KEY[1] + s, hz = KEY[2] + c, hl = sqrt(hx * hx + hy * hy + hz * hz), sh = max(0, (nx * hx + ny * hy + nz * hz) / hl), q = o * 4, C = j => u * a[j] + v * b[j] + w * d[j];
      if (!glassy) { deep[o] = z; const kind = C(9), lit = 0.70 + 0.42 * e, shine = kind > 40 && kind < 230 ? 70 * sh ** 40 : 0; for (let j = 0; j < 3; j++) F[q + j] = min(255, C(6 + j) * lit + shine); F[q + 3] = 1; }
      else { const al = min(1, C(9) / 255 + 0.5 * (1 - nv) ** 2.2 * 0.6 + 0.7 * sh ** 60), was = F[q + 3], all = al + was * (1 - al); if (all > 0) for (let j = 0; j < 3; j++) F[q + j] = (min(255, C(6 + j) + 60 * sh ** 60) * al + F[q + j] * was * (1 - al)) / all; F[q + 3] = all; }
    } } };
  fill(solid, false); const far = []; for (let i = 0; i + 2 < soft.length; i += 3) far.push(soft.slice(i, i + 3)); far.sort((p, q) => p[0][2] + p[1][2] + p[2][2] - q[0][2] - q[1][2] - q[2][2]); fill(far.flat(), true);
  const out = new Uint8ClampedArray(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let al = 0; const r = [0, 0, 0]; for (const i of [0, 1, m, m + 1]) { const q = (y * 2 * m + x * 2 + i) * 4; al += F[q + 3]; for (let j = 0; j < 3; j++) r[j] += F[q + j] * F[q + 3]; } const o = (y * n + x) * 4; if (al > 0) { for (let j = 0; j < 3; j++) out[o + j] = r[j] / al; out[o + 3] = al / 4 * 255; } }
  return out;
}
export function dishPicture(name) {
  if (kept.has(name)) return kept.get(name); let e = null; try { const l = raster(name); if (l) { e = document.createElement('canvas'); e.width = e.height = SIZE; e.getContext('2d').putImageData(new ImageData(l, SIZE, SIZE), 0, 0); } } catch (q) { console.warn('sky: picture', name, q?.message); } kept.set(name, e); return e;
}
