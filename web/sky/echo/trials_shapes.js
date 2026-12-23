// ECHO ISLES: the shapes of the trials (trials.js): the paved board of the pushing rocks, the rocks themselves, and the paper
// lantern that hangs over a road of jumps. Made here, out of round forms with painted points: nothing to load.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { maker } from './finds_shapes.js';

const { cos, sin, PI, max, min } = Math, HUE = new Map(), C = h => (typeof h !== 'string' ? h : HUE.get(h) || HUE.set(h, new THREE.Color(h)).get(h)).clone(), clamp = x => max(0, min(1, x)), mix = (a, b, k) => C(a).lerp(C(b), clamp(k));
// the stone of every zone: two tiles, the seam between them, the low walls, what grows on top, the rock
export const TINT = {
  meadow: ['#e9dcbb', '#dccba4', '#a89672', '#cdbb97', '#8fae62', '#b9a98c'], grove: ['#cbd0ae', '#b9c19c', '#7f8a68', '#a3aa88', '#6f9a5c', '#8f9681'],
  falls: ['#d3dfdc', '#bfd0cf', '#82989a', '#a9bcbb', '#7fae93', '#93a6a8'], ember: ['#ebc79f', '#dfb286', '#a8744f', '#cf9b70', '#b5a25a', '#b98a69'],
  crags: ['#ded3e2', '#cbbdd3', '#8f7f9c', '#b3a3c0', '#8fb0a0', '#a394b1'], moon: ['#8b97b5', '#7986a6', '#4c5776', '#66728f', '#5f8f92', '#7a86a3'],
};
const GOLD = '#eab042', RED = '#cf4a34';
const dice = n => { let a = n * 9301 + 49297; return () => ((a = (a * 9301 + 49297) % 233280) / 233280); };

// a block with a slanted edge round its top: 18 triangles, no underside
function block(w, h, d, b) {
  const pos = [], nor = [], idx = [], ring = (r, y) => [[-w / 2 + r, y, -d / 2 + r], [w / 2 - r, y, -d / 2 + r], [w / 2 - r, y, d / 2 - r], [-w / 2 + r, y, d / 2 - r]], A = ring(0, -h / 2), B = ring(0, h / 2 - b), D = ring(b, h / 2), OUT = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
  const quad = (l, n) => { const i = pos.length / 3; for (const q of l) { pos.push(...q); nor.push(...n); } idx.push(i, i + 2, i + 1, i, i + 3, i + 2); };
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, [x, , z] = OUT[i]; quad([A[i], A[j], B[j], B[i]], OUT[i]); quad([B[i], B[j], D[j], D[i]], [x * 0.7, 0.71, z * 0.7]); } quad(D, [0, 1, 0]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}

// q: a push trial of the world (rows, w, h, cell, hx, hz). y = 0 is the floor you walk on
export function boardShape(q) {
  const m = maker(), T = TINT[q.area], R = dice(q.id.length * 7 + q.w * 31 + q.h), c = q.cell, at = (i, j) => [(i - (q.w - 1) / 2) * c, (j - (q.h - 1) / 2) * c];
  m.add(new THREE.BoxGeometry(q.hx * 2, 0.24, q.hz * 2), T[2], { at: [0, -0.135, 0] }); // what you see between the tiles
  q.rows.forEach((l, j) => [...l].forEach((k, i) => { const [x, z] = at(i, j); if (!i || !j || i === q.w - 1 || j === q.h - 1) return;
    if (k === '#') { const h = 0.86 + R() * 0.06, a = R(); // a block of wall with moss on it
      m.add(block(c - 0.1, h + 0.1, c - 0.1, 0.13), (X, Y, Z) => mix(mix(T[2], T[3], Y * 1.5 + 0.1), T[4], (Y - h * 0.8) * 5 + sin(X * 3 + a * 9) * 0.28 + cos(Z * 3.4) * 0.25), { at: [x, h / 2 - 0.05, z] }); return; }
    const t = C((i + j) % 2 ? T[0] : T[1]).multiplyScalar(0.97 + R() * 0.06); m.add(block(c - 0.06, 0.1, c - 0.06, 0.035), (X, Y, Z) => t.clone().multiplyScalar(0.9 + 0.1 * clamp(1.6 - Math.hypot(X - x, Z - z) * 1.5)), { at: [x, -0.05, z] });
    if (k === 'x' || k === '*') { // a mark: two rings and a small star of gold in the stone
      const ring = (r, w) => m.add(new THREE.TorusGeometry(r, w, 4, 30), GOLD, { at: [x, 0.002, z], turn: [PI / 2, 0, 0], size: [1, 1, 0.5] }); ring(0.62, 0.05); ring(0.47, 0.022); m.add(new THREE.CylinderGeometry(0.4, 0.4, 0.012, 24), mix(T[2], RED, 0.55), { at: [x, 0.002, z] }); for (const a of [0, PI / 4]) m.add(new THREE.BoxGeometry(0.34, 0.02, 0.34), GOLD, { at: [x, 0.006, z], turn: [0, a, 0] });
    } }));
  const rim = (x, z, w, d) => m.add(block(w, 0.34, d, 0.09), (X, Y, Z) => mix(mix(T[2], T[3], Y * 3 + 0.5), T[4], (Y - 0.1) * 6 + sin(X * 1.7 + Z * 2.3) * 0.5 - 0.2), { at: [x, 0.05, z] }); // a low edge you can step over
  const n = (l, f) => { const k = Math.round(l / 1.7), s = l / k; for (let i = 0; i < k; i++) f(-l / 2 + s * (i + 0.5), s - 0.05); };
  n(q.hx * 2, (x, s) => { rim(x, -q.hz + 0.36, s, 0.62); rim(x, q.hz - 0.36, s, 0.62); }); n(q.hz * 2 - 1.36, (z, s) => { rim(-q.hx + 0.36, z, 0.62, s); rim(q.hx - 0.36, z, 0.62, s); });
  return m.done();
}

// A round boulder with a flat foot, moss on its head and the same gold ring as the marks. White is painted with the tint of its zone (instance colour)
export function rockShape() {
  const m = maker(), g = new THREE.IcosahedronGeometry(1, 3), P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const s = 1 / Math.pow(Math.abs(v.x) ** 3.4 + Math.abs(v.y) ** 3.4 + Math.abs(v.z) ** 3.4, 1 / 3.4), b = 1 + 0.035 * sin(v.x * 5.1 + 1) * cos(v.z * 4.3) + 0.03 * sin(v.y * 6 + v.x * 3); P.setXYZ(i, v.x * s * b * 0.7, max(-0.56, v.y * s * b * 0.6), v.z * s * b * 0.7); }
  g.computeVertexNormals(); smooth(g);
  m.add(g, (x, y, z) => mix(mix('#a9a49a', '#ffffff', y * 1.1 + 0.25), '#a7cf86', (y - 0.98) * 7 + sin(x * 6 + 1) * 0.5 + cos(z * 7) * 0.45), { at: [0, 0.58, 0] });
  m.add(new THREE.TorusGeometry(0.4, 0.045, 5, 26), '#ffd070', { at: [0, 1.165, 0], turn: [PI / 2, 0, 0] }); for (const a of [0, PI / 4]) m.add(new THREE.BoxGeometry(0.24, 0.05, 0.24), '#ffd070', { at: [0, 1.175, 0], turn: [0, a, 0] });
  return m.done();
}
function smooth(g) { // an icosahedron comes in loose triangles: the same normal for points in the same place
  const P = g.attributes.position, N = g.attributes.normal, by = new Map(), k = i => [P.getX(i), P.getY(i), P.getZ(i)].map(q => Math.round(q * 500)).join(); for (let i = 0; i < P.count; i++) { const q = k(i), s = by.get(q) || by.set(q, new THREE.Vector3()).get(q); s.x += N.getX(i); s.y += N.getY(i); s.z += N.getZ(i); }
  for (let i = 0; i < P.count; i++) { const s = by.get(k(i)).clone().normalize(); N.setXYZ(i, s.x, s.y, s.z); }
}

// The paper lantern of a road: 0.8 high, hangs with its middle at y = 0
export function lanternShape() {
  const m = maker(), l = [[0.13, -0.3], [0.27, -0.22], [0.34, -0.08], [0.35, 0.06], [0.28, 0.21], [0.13, 0.3]];
  m.add(new THREE.LatheGeometry(l.map(([r, y]) => new THREE.Vector2(r, y)), 14), (x, y, z) => C('#ffffff').multiplyScalar(0.86 + 0.14 * Math.abs(cos(Math.atan2(x, z) * 7)))); for (const s of [-1, 1]) m.add(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 12), '#7a4a34', { at: [0, s * 0.32, 0] });
  m.add(new THREE.TorusGeometry(0.06, 0.014, 4, 10), '#7a4a34', { at: [0, 0.41, 0] }); for (const [x, h] of [[-0.05, 0.2], [0, 0.26], [0.05, 0.2]]) m.add(new THREE.CylinderGeometry(0.014, 0.018, h, 4), RED, { at: [x, -0.35 - h / 2, 0] });
  return m.done();
}
