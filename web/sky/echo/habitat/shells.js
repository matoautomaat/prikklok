// WOLKENTUIN: shapes for the homes of the visitors, made here out of numbers: nothing to load. All have y up and stand on y = 0.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const { sin, cos, PI, max, min, abs, floor, round, sqrt } = Math;
export const hex = h => new THREE.Color(h), blend = (a, b, k) => a.clone().lerp(b, max(0, min(1, k)));

// coarser(on, f): what f makes has fewer corners (the lightest setting; only for what stands still and is small)
let thin = false; export const coarser = (on, f) => { const was = thin; thin = !!on; try { return f(); } finally { thin = was; } };
// a surface over u, v (0..1): f(u, v, V) puts the point in V
export function sheet(nu, nv, f) {
  if (thin) { nu = max(2, round(nu * .6)); nv = max(2, round(nv * .6)); }
  const pos = [], uv = [], idx = [], V = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { f(i / nu, j / nv, V); pos.push(V.x, V.y, V.z); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a fan shell of 1 high: its hinge at the origin, opening to +y, bowl to +z. ribs: how many, deep: how hollow
export const fan = ({ ribs = 9, deep = 0.3, wide = 1.05, nu = ribs * 4, nv = 9 } = {}) => sheet(nu, nv, (u, v, V) => {
  const a = (u - 0.5) * PI * 1.06, r = 0.06 + v * (0.94 + 0.045 * cos(u * ribs * 2 * PI + PI)), rib = 0.034 * v * abs(cos(u * ribs * PI)), b = v * (1 - v * 0.42);
  V.set(sin(a) * r * 0.62 * wide, cos(a) * r * 0.86 + 0.1 * v, deep * (0.62 * b * (1 - (u - 0.5) * (u - 0.5) * 2.4)) * 2 + rib);
});
export const fanInk = (rim, body, line, ribs = 9) => (x, y, z, raw) => { const a = Math.atan2(raw.x / 0.62, raw.y / 0.86), v = sqrt(raw.x * raw.x / 0.38 + raw.y * raw.y / 0.74), rib = abs(cos((a / (PI * 1.06) + 0.5) * ribs * PI)); return blend(blend(line, body, 0.35 + rib * 0.8), rim, (v - 0.62) * 2.2); };
// a horn that winds up to a point, 1 high. turns: how often, fat: how wide
export const spiral = ({ turns = 5.2, fat = 0.3, nu = 84, nv = 9 } = {}) => sheet(nu, nv, (u, v, V) => {
  const k = 1 - u * 0.985, a = u * turns * 2 * PI, y = 1 - Math.pow(1 - u, 1.32), R = fat * Math.pow(k, 1.12), r = R * 0.62, b = v * 2 * PI, lip = u < 0.06 ? 1 + (0.06 - u) * 5 : 1;
  V.set(cos(a) * (R * 0.52 + cos(b) * r * lip), y * 0.95 + 0.14 * k + sin(b) * r * 1.02 * lip, sin(a) * (R * 0.52 + cos(b) * r * lip));
});
// a pebble or a boulder, a little flat. fine: 2 with small facets, 1 for what is smaller than your foot (80 triangles, rounded off by its normals)
export const stone = (seed = 1, flat = 0.6, fine = 2) => { if (thin) fine = min(fine, 1); const g = new THREE.IcosahedronGeometry(1, fine), P = g.attributes.position, V = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i); const n = 1 + 0.13 * sin(V.x * 2.3 + seed * 1.7) * cos(V.z * 2.1 - seed) + 0.08 * sin(V.y * 3.1 + seed * 2.3); P.setXYZ(i, V.x * n, V.y * n * flat, V.z * n); } if (fine > 1) g.computeVertexNormals(); else { const N = g.attributes.normal; for (let i = 0; i < P.count; i++) { V.set(P.getX(i), P.getY(i) / flat / flat, P.getZ(i)).normalize(); N.setXYZ(i, V.x, V.y, V.z); } } return g; };
// a leaf that lies flat, its stem at the origin and its tip at +z
export const leaf = (w = 0.34, bow = 0.1) => sheet(4, 7, (u, v, V) => { const s = (u - 0.5) * 2, half = w * sin(PI * Math.pow(v, 0.8)) * (1 - 0.15 * v); V.set(s * half, bow * sin(v * PI) - 0.05 * s * s, v); });
// a lily pad: round, one cut, a raised edge; radius 1, on y = 0
export const pad = () => sheet(26, 5, (u, v, V) => { const a = 0.12 + u * (2 * PI - 0.24), r = v * (1 + 0.025 * sin(a * 7)); V.set(sin(a) * r, 0.07 * Math.pow(v, 6) - 0.035 * sin(a * 9) * v * v * 0.5 - 0.02 * (1 - v), cos(a) * r); });
