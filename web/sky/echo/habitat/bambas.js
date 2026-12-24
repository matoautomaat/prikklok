// WOLKENTUIN: the hopping wood of Bambas, by the brook east of the camp. Five stones in a dry hollow: you copy his short and long hops, the water
// comes back, and after the drums the bamboo grows again. What is asked and where: ../rules/homes_a.js; what does what: ../habitat.js.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { bench, maker, hex, blend, rock, bamboo, sprig, waters, pop, clamp, ease } from './shapes_a.js';
import { stone, leaf, pad } from './shells.js';
const { sin, cos, PI, exp, atan2, hypot } = Math, POND = [18.7, 6.7], near = (a, b) => { const d = atan2(sin(a - b), cos(a - b)); return exp(-d * d / 0.42); };
const edge = a => 1.95 + 1.25 * near(a, 0.98) + 1.35 * near(a, -2.35) + 0.55 * near(a, 0.05) + 0.12 * sin(a * 5);

export function build({ row, look, U, low, ground, step }) {
  const B = bench({ row, look, ground }), m = maker(), straw = hex('#e6cf8f'), green = hex('#5f9340'), lime = hex('#bcd96c'), grey = hex('#a9a797'), pale = hex('#d9d4bf'), wood = hex('#a9784a'), g0 = (x, z) => ground(x, z);
  // the rim of the hollow, and the five stones: wide and flat, a small leaf on each one shows where to
  for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2 + 0.07 * sin(i * 5), r = edge(a) + 0.12; rock(m, ground, POND[0] + cos(a) * r, POND[1] + sin(a) * r, 0.17 + 0.12 * Math.abs(sin(i * 2.3)), i + 1, { up: 0.02 }); }
  step('route').points.forEach(([x, z], i, l) => { const s = [0.5, 0.46, 0.62, 0.46, 0.62][i], n = l[i + 1] ?? [x + 0.4, z + 1]; m.add(stone(i + 11, 0.3), (a, b, c, raw) => blend(blend(grey, pale, 0.5 + raw.y * 1.6), green, raw.y < 0.04 ? 0.5 : 0), { at: [x, g0(x, z) + 0.0, z], size: [s, 0.36, s * 0.92], turn: [0, i * 1.3, 0] }); m.add(leaf(0.3, 0.03), blend(green, lime, 0.4).getStyle(), { at: [x - 0.12, g0(x, z) + 0.125, z - 0.1], size: [0.34, 0.34, 0.34], turn: [0, atan2(n[0] - x, n[1] - z), 0] }); });
  for (let i = 0; i < 8; i++) { const f = i / 7, x = 21.9 + 2.3 * f, z = 6.45 - 1.75 * f; for (const s of [-1, 1]) rock(m, ground, x + 0.17 * s, z + 0.36 * s, 0.12 + 0.05 * ((i * 3 + s + 1) % 3), i * 2 + s + 3); } // the little ditch from the brook
  // his bed: a mat of leaves under two bent canes
  const [hx, hz] = [row.wait[0] - 0.5, row.wait[1] + 0.5]; for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.16 + 0.036 * i; m.add(leaf(0.2, 0.07), (x, y, z, raw) => blend(straw, green, 0.25 + 0.4 * sin(i) + raw.z * 0.2), { at: [hx + cos(a) * r * 0.6, g0(hx, hz) + 0.03 + 0.004 * i, hz + sin(a) * r * 0.6], size: [0.62, 0.62, 0.62], turn: [0.05, -a + PI / 2, 0] }); }
  for (const [k, w] of [[-0.35, 0.95], [0.3, 0.8]]) m.add(new THREE.TorusGeometry(w * 0.85, 0.03, 6, 20, PI), (x, y, z, raw) => blend(green, lime, 0.4 + 0.4 * sin(raw.x * 18)), { at: [hx - 0.25 + k * 0.5, g0(hx, hz), hz + 0.25 + k], turn: [0, 0.6, 0], size: [1, 1.15, 1] });
  // cut stubs where the bamboo stood
  const GROVE = Array.from({ length: low ? 17 : 25 }, (_, i) => { const a = 0.75 + i * 0.105 + 0.06 * sin(i * 9), r = 4.2 + 0.85 * ((i * 0.618) % 1) * 1.4; return { x: 18.2 + cos(a) * r * 1.02, z: 6.6 + sin(a) * r * 0.93, h: 0.75 + 0.45 * ((i * 0.37) % 1), i }; });
  for (const q of GROVE) if (q.i % 2 === 0) bamboo(m, { h: 0.16 + 0.12 * ((q.i * 0.3) % 1), r: 0.062, at: [q.x + 0.16, g0(q.x, q.z), q.z - 0.1] });
  for (const [x, z, s, k] of [[14.1, 4.7, 0.34, 3], [22.6, 8.7, 0.4, 6], [14.0, 9.6, 0.3, 9]]) rock(m, ground, x, z, s, k);
  B.still(B.mesh(m, { name: 'hopping wood' }));

  // the drums: a short fat one that sounds low, a tall slim one that sounds high
  const drum = (h, r, c, i) => { const d = maker(); bamboo(d, { h, r, light: hex('#d3c574'), dark: hex('#a08a42'), joints: i ? 3 : 1, open: true }); d.add(new THREE.CylinderGeometry(r * 1.1, r * 1.12, 0.07, 14), c, { at: [0, h, 0] }).add(new THREE.SphereGeometry(1, 14, 6, 0, PI * 2, 0, PI / 2), '#fff0cf', { at: [0, h + 0.03, 0], size: [r * 1.0, 0.04, r * 1.0] }); for (let k = 0; k < 7; k++) { const a = k / 7 * PI * 2; d.add(new THREE.CylinderGeometry(0.01, 0.01, h * 0.42, 4), '#fff0cf', { at: [cos(a) * r * 1.09, h * 0.78, sin(a) * r * 1.09], turn: [0.0, 0, k % 2 ? 0.25 : -0.25] }); } rock(d, () => 0, r * 1.2, 0.08, 0.13, i + 2); rock(d, () => 0, -r * 1.1, -0.1, 0.15, i + 5); sprig(d, r * 0.9, h * 0.6, 0.02, 0.9, 0.34, green, lime, 3); return d; };
  const spots = step('repeat').spots.map(s => s.at), drums = [B.mesh(drum(0.52, 0.3, '#d9583b', 0), { at: spots[0], name: 'low drum' }), B.mesh(drum(0.98, 0.17, '#3f7fb5', 1), { at: spots[1], name: 'high drum' })];

  // the water in the hollow, and what grows
  const W = waters(B, U).run([[24.7, 0.0, 4.6], [23.4, 0.05, 5.2], [22.2, 0.06, 6.3], [21.2, 0.06, 7.0]], 0.42, 0, 0.3).pool(POND[0], POND[1], g0(...POND) + 0.05, edge, 0.25, 1, 40, 6).done();
  const cane = maker(); bamboo(cane, { h: 2.6, r: 0.055, light: hex('#b5d768'), dark: hex('#5d9440'), open: true }); for (const [y, a] of [[1.1, 0.4], [1.6, 2.6], [2.05, 4.5], [2.45, 1.4], [2.6, 3.7]]) sprig(cane, 0, y, 0, a, 0.62, green, lime, low ? 3 : 4);
  const canes = B.many(cane, GROVE.length, { later: true, name: 'young bamboo' }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(); let grown = 0, T = 0; canes.visible = false;
  const pads = B.many(maker().add(pad(), (x, y, z, raw) => blend(hex('#3f9a6b'), hex('#a3d97e'), hypot(raw.x, raw.z))), 5, { later: true, shadow: false, name: 'pads' }), LILY = [[18.4, 7.6, 0.26], [18.9, 5.1, 0.2], [17.4, 6.4, 0.24], [21.1, 8.0, 0.2], [16.9, 4.0, 0.17]]; pads.visible = false;
  function grow() { GROVE.forEach((q, i) => { const k = pop(clamp(grown * 2.2 - i * 0.048)), h = Math.max(0.001, k * q.h); E.set(0.05 * sin(T * 0.9 + i) + 0.05 * sin(i * 3), i * 2.1, 0.05 * cos(T * 0.8 + i * 1.7)); M.compose(P.set(q.x, g0(q.x, q.z), q.z), Q.setFromEuler(E), S.set(Math.max(0.001, Math.min(1, k * 1.4)), h, Math.max(0.001, Math.min(1, k * 1.4)))); canes.setMatrixAt(i, M); }); canes.instanceMatrix.needsUpdate = true; }
  const float = k => LILY.forEach(([x, z, s], i) => { const e = Math.max(0.001, s * ease(k * 2 - 1)); M.compose(P.set(x, g0(...POND) + 0.075, z), Q.setFromEuler(E.set(0, i * 1.7 + 0.2 * sin(T * 0.3 + i), 0)), S.set(e, e, e)); pads.setMatrixAt(i, M); pads.instanceMatrix.needsUpdate = true; });
  const pin = B.mesh(maker().add(leaf(0.24, 0.1), (x, y, z, raw) => blend(green, lime, raw.z), { size: [0.24, 0.24, 0.24], turn: [-0.6, 0, 0] }).add(leaf(0.24, 0.1), (x, y, z, raw) => blend(green, lime, raw.z), { size: [0.2, 0.2, 0.2], turn: [-0.8, 1.5, 0] }), { shadow: false, name: 'pin' }); pin.visible = false; void wood;
  return { group: B.G, pin, things: { repeat: drums }, bodies: spots.map(([x, z], i) => ({ x, z, y: g0(x, z) + [0.55, 1][i], r: [0.3, 0.2][i], h: [0.55, 1][i] })), time: { water: 4, bamboo: 5 },
    keep: { water(k) { W.set(k); B.wake(pads, k > 0.5); if (k > 0.5) float(k); }, bamboo(k) { grown = k; B.wake(canes, k > 0); grow(); } },
    update(t, dt, { near }) { T = t; if (grown >= 1 && near > 0.75 && !low) grow(); }, dispose: B.dispose };
}
