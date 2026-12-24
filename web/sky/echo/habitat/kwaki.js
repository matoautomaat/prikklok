// WOLKENTUIN: the leaf bridge of Kwaki, on the pond behind the sky castle. Three long leaves stand across on their stems; turn them and they lie
// down as a bridge to its little island. What does what: ../habitat.js; what is asked and where: ../rules/homes_b.js.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { out, lit as glowing, maker, bench, rock, hex, blend, sheet, stone, reeds, petal, flower, lights, branch, bloom, sprig, ease, clamp, near } from './shapes_b.js';
const { sin, cos, PI, atan2, abs, hypot } = Math, WATER = -0.3, TOP = -0.12, ISLE = [13.4, -53.7], R = 1.9;

export function build(X) {
  const { row, U, ground, step } = X, B = bench(X), at = step('turn').parts.map(p => p.at), way = atan2(at[2][0] - at[0][0], at[2][1] - at[0][1]);
  const jade = hex('#3f9a6b'), lime = hex('#a9dc7c'), deep = hex('#23694d'), rim = hex('#e4f3a8'), pink = hex('#ff9fc0'), white = hex('#fff6f0'), earth = hex('#8a7355'), moss = hex('#7fb05a'), straw = hex('#e0c480'), bark = hex('#6f523c'), wood = hex('#a98560');
  // the island: grass on a stone that comes out of the water
  const m = maker(); m.add(out(sheet(26, 9, (u, v, V) => { const a = u * PI * 2, k = R * (1 + 0.06 * sin(a * 3) + 0.04 * sin(a * 5 + 1)); if (v < 0.6) { const r = v / 0.6 * k; V.set(cos(a) * r, 0.05 - 0.05 * (v / 0.6) ** 4, sin(a) * r); } else { const w = (v - 0.6) / 0.4; V.set(cos(a) * k * (1 + 0.1 * w), -0.02 - w * 1.15, sin(a) * k * (1 + 0.1 * w)); } })), (a, b, c, q) => (q.y > -0.06 ? blend(moss, hex('#b4d272'), 0.4 + 0.3 * sin(q.x * 5) * cos(q.z * 4)) : blend(earth, hex('#5f5a50'), -q.y * 0.9 + 0.2 * sin(atan2(q.x, q.z) * 9))), { at: [ISLE[0], 0, ISLE[1]] });
  const on = (a, r) => [ISLE[0] + sin(a) * r, ISLE[1] + cos(a) * r], iso = () => 0.03; for (let i = 0; i < 12; i++) { const a = 0.75 + i * 0.4, [x, z] = on(a, 1.72 + 0.1 * sin(i * 3)); m.add(stone(i + 2, 0.6, 1), (p, q, s, w) => blend(hex('#777a70'), hex('#b2b0a0'), 0.5 + w.y * 0.7), { at: [x, 0.02, z], size: [0.2 + 0.08 * (i % 3), 0.18, 0.2], turn: [0, i, 0] }); }
  // its nest under one big leaf, and the reeds behind it
  { const [x, z] = on(PI * 0.9, 0.95); for (let k = 0; k < 3; k++) m.add(new THREE.TorusGeometry(0.42 - k * 0.03, 0.1, 6, 18), (a, b, c, q) => blend(straw, wood, 0.5 + 0.5 * sin(atan2(q.x, q.y) * 23 + k * 2)), { at: [x, 0.1 + k * 0.09, z], turn: [PI / 2, 0, k] }); m.add(new THREE.CircleGeometry(0.36, 14), '#f3e3b4', { at: [x, 0.13, z], turn: [-PI / 2, 0, 0] });
    branch(m, [[0, 0, 0], [-0.1, 0.7, -0.05], [0.05, 1.3, 0.12], [0.3, 1.55, 0.42]], 0.045, deep, jade, { at: [x - 0.35, 0, z - 0.45], thin: 0.7 }); m.add(sheet(20, 6, (u, v, V) => { const a = u * PI * 2, r = v * (1 + 0.05 * sin(a * 8)); V.set(sin(a) * r, -0.28 * v * v + 0.05 * cos(a * 8) * v, cos(a) * r); }), (a, b, c, q) => blend(blend(jade, lime, hypot(q.x, q.z) * 0.8), rim, abs(sin(atan2(q.x, q.z) * 4)) < 0.1 ? 0.6 : 0), { at: [x - 0.03, 1.6, z + 0.02], size: [0.85, 0.85, 0.85], turn: [0.16, 0, 0.1] }); }
  for (const [a, r, s] of [[2.1, 1.55, 1.2], [3.9, 1.6, 1.0], [3.35, 1.75, 1.35]]) { const [x, z] = on(a, r), q = maker(); reeds(q, 9, s, a, 0.24); m.add(q.done(), (p, y, c, w) => blend(jade, hex('#c4d874'), w.y / s), { at: [x, iso(), z] }); }
  for (let i = 0; i < 6; i++) { const [x, z] = on(1.3 + i * 0.9, 1.2 + 0.25 * sin(i * 4)); if (i % 2) bloom(m, x, 0.06, z, 0.13, i % 4 === 1 ? pink : hex('#ffe08a'), i); else sprig(m, x, 0.04, z, i, 0.3); }
  // reeds and stones on this side, so that you see where the bridge begins
  for (const [x, z, s, k] of [[11.3, -46.9, 0.26, 3], [14.6, -47, 0.3, 5], [11.8, -46.5, 0.16, 7], [14.2, -46.5, 0.18, 9]]) rock(m, ground, x, z, s, k, { up: 0.04 }); for (const [x, z, s] of [[10.9, -47.5, 1.1], [15.2, -47.4, 1.25]]) { const q = maker(); reeds(q, 10, s, x, 0.3); m.add(q.done(), (p, y, c, w) => blend(jade, hex('#c4d874'), w.y / s), { at: [x, ground(x, z), z] }); }
  B.still(B.mesh(m, { name: 'island' }));

  // the leaves: long, with a raised edge and a stem under water. They stand on one side until they lie right
  const leaf = () => { const g = maker(); g.add(sheet(16, 8, (u, v, V) => { const a = u * PI * 2, k = v, w = 0.74 + 0.05 * cos(a * 2), l = 1.02 + 0.1 * Math.pow(Math.max(0, cos(a)), 8); V.set(sin(a) * k * w, 0.09 * Math.pow(v, 7) - 0.03 * (1 - v) + 0.012 * sin(a * 9) * v * v, cos(a) * k * l); }), (a, b, c, q) => { const r = hypot(q.x / 0.74, q.z), s = abs(sin(atan2(q.x, q.z) * 5)); return r > 0.95 ? rim : abs(q.x) < 0.03 ? rim : blend(blend(jade, lime, r * 0.65 + 0.12 * sin(q.z * 7)), deep, s < 0.13 ? 0.35 : 0); }); g.add(new THREE.ConeGeometry(0.62, 0.34, 14, 1, true), deep.getStyle(), { at: [0, -0.19, 0], turn: [PI, 0, 0], size: [1, 1, 1.25] }); g.add(new THREE.CylinderGeometry(0.05, 0.07, 1, 6), deep.getStyle(), { at: [0, -0.62, 0] }); return g; };
  const things = at.map((p, i) => { const o = B.mesh(leaf(), { name: 'long leaf ' + i }); o.position.set(p[0], TOP, p[1]); o.rotation.order = 'YXZ'; o.rotation.y = way; o.rotation.x = -0.5; return o; });
  // water flowers beside the bridge, that open when it lies there
  const soft = glowing(X, B, 0.3), SIDE = [[-1.05, 0.55], [1.15, 1.2], [-1.2, 2.45], [1.0, 3.2]].map(([a, b]) => [at[0][0] + sin(way) * b + cos(way) * a, at[0][1] + cos(way) * b - sin(way) * a]), N = 11, lotus = B.many(maker().add(petal(0.28), (x, y, z, q) => blend(pink, white, q.y < 0.2 ? 1 : 0.15 + 0.5 * (1 - q.y))), N * SIDE.length, { mat: soft, name: 'water flowers', shadow: false });
  const L = lights(B, U, SIDE.length + 4), pin = B.mesh(maker().add(petal(0.3), (x, y, z, q) => blend(jade, lime, q.y), { size: [0.18, 0.2, 0.18], at: [0, -0.08, 0] }).add(new THREE.SphereGeometry(0.035, 8, 6), '#ffe08a', { at: [0, -0.02, 0.05] }), { shadow: false, name: 'leaf pin' }); pin.visible = false;
  SIDE.forEach(([x, z], i) => L.set(i, { x, y: WATER + 0.3, z, s: 0.6, c: '#ffd3e2', a: 0, kind: 0 })); let open = 0, was = -1;
  return {
    group: B.G, pin, things: { turn: things }, time: { bridge: 3 }, bodies: [{ x: ISLE[0], y: 0.05, z: ISLE[1], r: R - 0.08, h: 1.3 }],
    solids: { bridge: at.map(([x, z]) => ({ x, y: TOP + 0.02, z, r: 0.88, h: 0.3 })) }, keep: { bridge(k) { open = k; } },
    update(T, dt, { d, now, play }) { if (d > 50) return; const t = now?.kind === 'turn' ? play : null; things.forEach((o, i) => { const flat = t ? t.state[i] === now.parts[i].goal : open > 0; o.rotation.x = near(o.rotation.x, flat ? 0.012 * sin(T * 1.1 + i) : -0.52 + 0.04 * sin(T * 0.9 + i), dt, 4); o.position.y = TOP + (flat ? 0.01 * sin(T * 1.3 + i * 2) : 0.1); });
      if (d < 28 || was !== open) { was = open; SIDE.forEach(([x, z], i) => { const k = ease(clamp(open * 2.2 - i * 0.3)); flower(lotus, i * N, N, x, WATER + 0.02, z, 0.36, k * 0.9 + 0.05, T); L.set(i, { a: k * 0.35 }); }); } },
    dispose: B.dispose,
  };
}
