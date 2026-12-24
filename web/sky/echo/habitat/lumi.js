// WOLKENTUIN: the light hole of Lumi, in the quiet grass east of the haunted house. You stand still with it, a mushroom lights up, and the
// light goes from one to the next until its den shines again. What does what: ../habitat.js; what is asked and where: ../rules/homes_b.js.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { lit as glowing, maker, bench, rock, hex, blend, sheet, stone, leaf, cap, sprig, lights, bloom, ease, clamp, near } from './shapes_b.js';
const { sin, cos, PI, atan2, abs, hypot } = Math, DEN = [41.2, 13.1], R = 1.7;

export function build(X) {
  const { row, U, ground } = X, B = bench(X), way = row.steps.find(s => s.kind === 'route').points, face = atan2(way.at(-1)[0] - DEN[0], way.at(-1)[1] - DEN[1]);
  const teal = hex('#7fe8cf'), deep = hex('#3b6f86'), cream = hex('#f4f1dc'), moss = hex('#5d8a5c'), moss2 = hex('#93b574'), night = hex('#1d2536'), straw = hex('#d9bf84'), mint = '#8ff5dc';
  const live = glowing(X, B, 0.18), m = maker(), y = ground(...DEN);
  // the den: a round hill with a dark round door
  m.add(sheet(30, 12, (u, v, V) => { const a = u * PI * 2, b = v * PI / 2, r = sin(b) * R, h = cos(b) * 1.18; const door = clamp(1.6 - hypot((a > PI ? a - 2 * PI : a) * R * 0.86, h - 0.32) / 0.5); V.set(sin(a) * r * (1 - 0.5 * door * clamp(v * 1.4)), h * (1 + 0.05 * sin(a * 5 + v * 4)), cos(a) * r * (1 - 0.5 * door * clamp(v * 1.4))); }), (a, b, c, q) => { const w = atan2(q.x, q.z), door = hypot(w * R * 0.86, q.y - 0.32); return door < 0.52 ? blend(night, hex('#2f3a4c'), door) : blend(blend(moss, moss2, 0.35 + q.y * 0.5 + 0.18 * sin(w * 7 + q.y * 9)), straw, clamp(1 - abs(door - 0.62) * 8) * 0.8); }, { at: [DEN[0], y - 0.03, DEN[1]], turn: [0, face, 0] });
  const at = (f, r, up = 0) => [DEN[0] + sin(face + f) * r, y + up, DEN[1] + cos(face + f) * r]; // round the den: f 0 is its door
  for (let i = 0; i < 9; i++) { const [x, , z] = at(-0.42 + i * 0.105, 1.1 + 0.12 * abs(sin(i * 3))); m.add(leaf(0.05, 0.2), straw.getStyle(), { at: [x, y + 0.05, z], size: [0.7, 0.4, 0.5], turn: [0.1, i * 1.7, 0] }); } // straw in the door
  for (const [i, f] of [0.62, -0.66, 1.5, -1.6, 2.7].entries()) { const [x, , z] = at(f, 1.78); rock(m, ground, x, z, 0.2 + 0.09 * (i % 3), i + 3, { moss: 1 }); }
  for (let i = 0; i < 10; i++) { const f = 0.5 + i * 0.55, [x, , z] = at(f, 1.2 + 0.3 * sin(i * 2)); if (i % 2) sprig(m, x, y + 0.45 - 0.1 * (i % 3), z, face + f, 0.32, hex('#3f7a5e'), hex('#9ed3a0')); else bloom(m, x, y + 0.62 - 0.15 * (i % 3), z, 0.14, hex('#b9a8f2'), i); }
  // on its roof one big mushroom, the lamp you see from far
  { const h = 0.85; m.add(sheet(9, 5, (u, v, V) => { const a = u * PI * 2, k = 0.2 * (1 - 0.35 * v + 0.5 * (1 - v) ** 3); V.set(cos(a) * k + 0.08 * sin(v * 2.6), v * h, sin(a) * k); }), (a, b, c, q) => blend(cream, teal, q.y / h * 0.5), { at: [DEN[0], y + 1.05, DEN[1]] }); m.add(cap(0.75, 24, 8), (a, b, c, q) => { const p = sin(atan2(q.x, q.z) * 6 + 1) * sin(q.y * 10); return blend(blend(deep, teal, 0.3 + q.y * 0.9), cream, p > 0.6 ? 0.85 : 0); }, { at: [DEN[0] + 0.05, y + 1.86, DEN[1]], size: [0.72, 0.62, 0.72], turn: [0.08, 1, 0.1] }); }
  // the mushrooms along the way: three of them at every place, a little outside of where you walk
  const CAPS = [], shroom = (x, z, s, seed, main) => { const g = ground(x, z), h = (main ? 0.52 : 0.3) * (0.9 + 0.3 * abs(sin(seed * 3))), r = (main ? 0.36 : 0.2) * s; m.add(sheet(8, 4, (u, v, V) => { const a = u * PI * 2, k = r * (0.26 - 0.08 * v + 0.12 * (1 - v) * (1 - v)); V.set(cos(a) * k + 0.05 * sin(v * 3 + seed), v * h, sin(a) * k); }), (a, b, c, q) => blend(cream, teal, q.y / h * 0.6), { at: [x, g, z] }); m.add(cap(0.7, 16, 6), (a, b, c, q) => { const p = sin(atan2(q.x, q.z) * 5 + seed) * sin(q.y * 9 + seed); return blend(blend(deep, teal, 0.25 + q.y * 0.9), cream, p > 0.62 ? 0.8 : 0); }, { at: [x, g + h - 0.03, z], size: [r, r * 0.95, r], turn: [0.1 * sin(seed), seed, 0.1] }); if (main) CAPS.push([x, g + h + 0.1, z]); };
  const mid = [36.2, 9.6]; for (const [i, [x, z]] of way.entries()) { const a = atan2(x - mid[0], z - mid[1]), X0 = x + sin(a) * 0.95, Z0 = z + cos(a) * 0.95; shroom(X0, Z0, 1.15, i + 1, true); shroom(X0 + cos(a) * 0.42, Z0 - sin(a) * 0.42, 1, i + 5); shroom(X0 - cos(a) * 0.36 + sin(a) * 0.2, Z0 + sin(a) * 0.36 + cos(a) * 0.2, 0.85, i + 9); rock(m, ground, X0 - cos(a) * 0.75, Z0 + sin(a) * 0.75, 0.18, i + 21); sprig(m, X0 + cos(a) * 0.75, ground(X0, Z0), Z0 - sin(a) * 0.75, a, 0.42, hex('#3f7a5e'), hex('#9ed3a0')); }
  B.still(B.mesh(m, { mat: live, name: 'den and mushrooms' }));

  const L = lights(B, U, way.length * 2 + 2 + 12 + 5 + 2), n = way.length, on = way.map(() => 0); let den = 0;
  CAPS.forEach((p, i) => { L.set(i, { x: p[0], y: p[1], z: p[2], s: 0.95, c: mint, a: 0, kind: 0 }); L.set(n + i, { x: way[i][0], y: ground(...way[i]) + 0.05, z: way[i][1], s: 1.6, c: mint, a: 0, kind: 2 }); });
  { const [x, , z] = at(0, 1.45), q = at(0, 1.2); L.set(n * 2 + 19, { x: DEN[0] + 0.05, y: y + 2.0, z: DEN[1], s: 2.3, c: mint, a: 0, kind: 0 }); L.set(n * 2 + 20, { x: DEN[0], y: y + 0.06, z: DEN[1], s: 4.2, c: '#a8f5dc', a: 0, kind: 2 }); L.set(n * 2, { x, y: y + 0.42, z, s: 1.35, c: '#ffe3a0', a: 0, kind: 0 }); L.set(n * 2 + 1, { x: q[0], y: y + 0.05, z: q[2], s: 1.9, c: '#ffd98a', a: 0, kind: 1, yaw: face, w: 0.9 }); }
  for (let i = 0; i < 5; i++) { const [x, h, z] = at(0.75 + i * 1.2, 1.32, 0.98); L.set(n * 2 + 14 + i, { x, y: h, z, s: 0.42, c: '#ffe9b0', a: 0, kind: 0 }); }
  const pin = B.mesh(maker().add(cap(0.7, 12, 5), (a, b, c, q) => blend(deep, teal, 0.3 + q.y), { size: [0.1, 0.1, 0.1] }).add(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 7), cream.getStyle(), { at: [0, -0.05, 0] }), { shadow: false, name: 'little light' }); pin.visible = false;
  let grew = 0;
  return {
    group: B.G, pin, things: {}, time: { den: 4 }, bodies: [{ x: DEN[0], y: y + 1.1, z: DEN[1], r: 1.35, h: 1.1 }],
    keep: { den(k) { den = k; } },
    update(T, dt, { d, now, play }) { if (d > 50) return; const r = now?.kind === 'route', at_ = r ? play.state.length : -1, idx = r ? now.points.map(q => way.findIndex(p => p[0] === q[0] && p[1] === q[1])) : []; grew = near(grew, den, dt, 6);
      for (let i = 0; i < n; i++) { const j = idx.indexOf(i), to = r && j >= 0 ? j < at_ ? 0.75 : j === at_ ? 0.72 + 0.28 * sin(T * 3) : 0.06 : den > 0 ? 0.62 : now?.kind === 'still' && i === 0 ? 0.2 : 0.06; on[i] = near(on[i], to, dt, 2.5); L.set(i, { a: on[i] }); L.set(n + i, { a: on[i] * 0.5 }); }
      const k = ease(grew); L.set(n * 2, { a: k * 0.95 }); L.set(n * 2 + 1, { a: k * 0.7 }); L.set(n * 2 + 19, { a: 0.1 + k * (0.62 + 0.06 * sin(T * 1.3)) }); L.set(n * 2 + 20, { a: k * 0.4 }); for (let i = 0; i < 5; i++) L.set(n * 2 + 14 + i, { a: k * (0.6 + 0.4 * sin(T * 1.4 + i * 2)) });
      // sparks run ahead of you, from the last light to the next one
      const next = r ? way[idx[at_]] : null, from = r ? at_ ? way[idx[at_ - 1]] : row.wait : null; for (let i = 0; i < 12; i++) { const u = (T * 0.22 + i / 12) % 1; if (!next) { L.set(n * 2 + 2 + i, { a: 0 }); continue; } const x = from[0] + (next[0] - from[0]) * u, z = from[1] + (next[1] - from[1]) * u; L.set(n * 2 + 2 + i, { x: x + 0.16 * sin(i * 5 + T), y: ground(x, z) + 0.35 + 0.22 * sin(u * PI * 2 + i), z: z + 0.16 * cos(i * 3 + T), s: 0.2, c: mint, kind: 0, a: sin(u * PI) * 0.9 }); } },
    dispose: B.dispose,
  };
}
