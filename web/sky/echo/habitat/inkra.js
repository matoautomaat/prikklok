// WOLKENTUIN: the star bowls of Inkra, on the grass of the mountain. A bronze mirror sends the light of the stars into three bowls of water;
// one, two and three stars float in them, and the figure you draw stays in the air. What does what: ../habitat.js; where: ../rules/homes_b.js.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker, bench, rock, hex, blend, sheet, lathe, lights, thread, pond, ease, clamp, near, bloom } from './shapes_b.js';
const { sin, cos, PI, atan2, hypot, abs } = Math;
const SPOTS = [[[-0.16, 0.05], [0.18, -0.08]], [[0, 0]], [[-0.2, 0.1], [0.05, -0.16], [0.22, 0.12]]]; // the stars in the bowls
const SKY = [[-2.7, 2.5, 0.3], [-1.7, 3.3, 0], [-0.7, 2.7, -0.2], [0.2, 3.5, -0.2], [1.2, 3.0, 0], [2.0, 3.8, 0.2], [2.8, 3.4, 0.5]]; // the figure: a snake of seven stars, over the bowls

export function build(X) {
  const { row, U, ground, step } = X, B = bench(X), bowls = step('light').spots.map(s => s.at), [mx, mz] = step('turn').parts[0].at, H = 0.62, C0 = bowls[1], gy = ground(...C0);
  const slate = hex('#4a4f63'), pale = hex('#8b90a6'), ink = hex('#1b1d33'), gold = hex('#e6be62'), bronze = hex('#b9824a'), silver = hex('#eef2ff'), violet = hex('#6d63b8');
  const m = maker(), ring = (x, y, z, r, t, c, turn = [PI / 2, 0, 0]) => m.add(new THREE.TorusGeometry(r, t, 6, 28), c.getStyle(), { at: [x, y, z], turn });
  for (const [i, [x, z]] of bowls.entries()) { const y = ground(x, z); m.add(lathe([[0, 0], [0.36, 0], [0.38, 0.05], [0.22, 0.12], [0.17, 0.26], [0.24, 0.34], [0.5, 0.42], [0.64, 0.56], [0.66, H], [0.61, H], [0.58, 0.55], [0.3, 0.45], [0, 0.44]], 26), (a, b, c, q) => (q.y > H - 0.03 ? gold : blend(ink, blend(slate, violet, 0.35), 0.25 + 0.35 * sin(atan2(q.x, q.z) * 6 + q.y * 14) + q.y * 0.4)), { at: [x, y, z] }); for (let k = 0; k <= SPOTS[i].length - 1; k++) m.add(new THREE.SphereGeometry(0.05, 8, 6), gold.getStyle(), { at: [x + (k - (SPOTS[i].length - 1) / 2) * 0.16, y + 0.5, z + 0.6] }); for (let k = 0; k < 4; k++) { const a = k * 1.7 + i; rock(m, ground, x + cos(a) * 0.62, z + sin(a) * 0.55, 0.12 + 0.05 * (k % 3), k + i * 5, { light: pale, dark: slate, moss: 0.2 }); } }
  // spilled ink on the ground round the bowls, dry, with a shine: a trail of drops
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 1.1 + (i % 5) * 0.62, x = 25 + cos(a) * r * 1.25, z = 29.6 + sin(a) * r * 0.8; m.add(new THREE.CircleGeometry(1, 12), (p, q, s, w) => blend(ink, violet, 0.3 * hypot(w.x, w.y)), { at: [x, ground(x, z) + 0.012, z], size: [0.05 + 0.05 * (i % 4), 0.04 + 0.05 * (i % 3), 1], turn: [-PI / 2, 0, a] }); }
  // tall thin stones behind the bowls, with the seven stars cut in them
  const tall = [[21.4, 26.4, 1.5], [23.5, 25, 2.0], [26.6, 25, 2.2], [28.7, 26.5, 1.4]]; for (const [i, [x, z, h]] of tall.entries()) { const y = ground(x, z); m.add(sheet(9, 6, (u, v, V) => { const a = u * PI * 2, k = (0.34 - 0.13 * v * v) * (1 + 0.1 * sin(a * 3 + i)); V.set(cos(a) * k, v * h * (1 - 0.04 * cos(a)), sin(a) * k * 0.6); }), (a, b, c, q) => blend(blend(slate, pale, q.y / h * 0.7 + 0.15 * sin(q.x * 14 + q.y * 5)), hex('#7f9a63'), clamp(0.7 - q.y * 3)), { at: [x, y - 0.05, z], turn: [0, i * 0.7, 0.05 * (i - 1.5)] }).add(new THREE.ConeGeometry(0.21, 0.22, 9), pale.getStyle(), { at: [x, y + h + 0.03, z], size: [1, 1, 0.62], turn: [0, i * 0.7, 0] }); m.add(new THREE.OctahedronGeometry(0.09), silver.getStyle(), { at: [x + sin(0) * 0.2, y + h * 0.72, z + 0.2], size: [1, 1, 0.5] }); }
  for (let i = 0; i < 7; i++) bloom(m, 21.6 + i * 1.1, gy + 0.03, 29.9 + 0.9 * sin(i * 2.2) + 1.2 * (i % 2), 0.13, hex('#b8b4f0'), i);
  B.still(B.mesh(m, { name: 'bowls and stones' }));
  pond(B, U, bowls.map(([x, z]) => [x, ground(x, z) + H - 0.05, z, 0.6]), { dark: 1, rim: 0.01 });

  // the mirror: a moon of bronze on a foot; it is right when it looks at the bowls
  const y = ground(mx, mz), yaw = atan2(C0[0] - mx, C0[1] + 0.9 - mz), g = maker(); g.add(lathe([[0, 0], [0.34, 0], [0.36, 0.06], [0.14, 0.14], [0.07, 0.3], [0.07, 0.62], [0, 0.64]], 14), (a, b, c, q) => blend(slate, bronze, q.y * 1.5)).add(new THREE.TorusGeometry(0.44, 0.06, 7, 30), (a, b, c, q) => blend(bronze, gold, 0.5 + 0.5 * sin(atan2(q.x, q.y) * 8)), { at: [0, 1.06, 0], turn: [0.12, 0, 0] }).add(new THREE.SphereGeometry(0.42, 22, 8), (a, b, c, q) => blend(silver, hex('#9fb0e8'), hypot(q.x, q.y) * 1.6), { at: [0, 1.06, 0], size: [1, 1, 0.14], turn: [0.12, 0, 0] });
  g.add(new THREE.SphereGeometry(0.4, 16, 6, 0, PI * 2), bronze.getStyle(), { at: [0, 1.06, -0.04], size: [1.02, 1.02, 0.14], turn: [0.12, 0, 0] }); for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(0.035, 0.05, 0.62, 7), bronze.getStyle(), { at: [s * 0.3, 0.78, -0.02], turn: [0, 0, s * -0.62] });
  const mirror = B.mesh(g, { at: [mx, mz], name: 'star mirror' }); mirror.rotation.y = yaw;

  const L = lights(B, U, 3 + 6 + 3 + SKY.length + 6), S = 3, G0 = 9, K0 = 12, F0 = 12 + SKY.length; let sky = 0, water = 0; const lit = [0, 0, 0], star = SKY.map(([a, b, c]) => [C0[0] + a, gy + b, C0[1] - 0.9 + c]);
  L.set(0, { kind: 1, s: 4.6, w: 1.5, c: '#c9d6ff', a: 0 }); L.set(1, { x: mx, y: y + 1.06, z: mz, s: 0.75, c: '#dfe6ff', a: 0.4, kind: 0 }); L.set(2, { x: mx, y: y + 3.4, z: mz, s: 0.4, c: '#ffffff', a: 0.8, kind: 0 });
  { let i = S; for (const [b, l] of SPOTS.entries()) for (const [u, v] of l) L.set(i++, { x: bowls[b][0] + u, y: ground(...bowls[b]) + H + 0.02, z: bowls[b][1] + v, s: 0.25, c: '#fff3c4', a: 0, kind: 0 }); }
  bowls.forEach(([x, z], i) => L.set(G0 + i, { x, y: ground(x, z) + H + 0.12, z, s: 0.95, c: '#9aa6ff', a: 0, kind: 0 })); star.forEach((p, i) => L.set(K0 + i, { x: p[0], y: p[1], z: p[2], s: 0.55, c: i % 2 ? '#dfe6ff' : '#fff0c0', a: 0, kind: 0 }));
  const fig = thread(B, U, star, 0.024, '#cdd8ff', 48), ray = thread(B, U, [[mx, y + 3.4, mz], [mx, y + 2.2, mz], [mx, y + 1.1, mz]], 0.012, '#e6ecff', 8), rows = [];
  const top = i => [bowls[i][0], ground(...bowls[i]) + H + 0.1, bowls[i][1]], arc = (a, b) => { const p = top(a), q = top(b); return thread(B, U, [p, [(p[0] + q[0]) / 2, p[1] + 0.75, (p[2] + q[2]) / 2], q], 0.02, '#ffe9a8', 20); }; const arcs = [[0, 1], [1, 2], [0, 2]].map(([a, b]) => ({ a, b, t: arc(a, b), k: 0 })); void rows;
  const pin = B.mesh(maker().add(new THREE.OctahedronGeometry(0.1), gold.getStyle(), { size: [1, 1.2, 0.5] }).add(new THREE.OctahedronGeometry(0.07), silver.getStyle(), { size: [1.5, 0.6, 0.5] }), { shadow: false, name: 'star pin' }); pin.visible = false;
  return {
    group: B.G, pin, things: { turn: [mirror], light: bowls.map(() => new THREE.Object3D()) }, time: { light: 2.5, stars: 6 },
    bodies: [...bowls.map(([x, z]) => ({ x, y: ground(x, z) + H, z, r: 0.55, h: H })), { x: mx, y: y + 1.1, z: mz, r: 0.3, h: 1.1 }, ...tall.map(([x, z, h]) => ({ x, y: ground(x, z) + h, z, r: 0.28, h: h + 0.2 }))],
    keep: { light(k) { water = k; }, stars(k) { sky = k; } }, lit(i, k) { lit[i] = k; },
    update(T, dt, { d, now, play }) { if (d > 50) return; const a = mirror.rotation.y; ray.set(1, 0.4 + 0.15 * sin(T * 2)); L.set(0, { x: mx + sin(a) * 0.3, y: y + 0.06, z: mz + cos(a) * 0.3, yaw: a, a: 0.75 }); const w = ease(water), l = now?.kind === 'light' ? play.state : null;
      let i = S; for (const [b, q] of SPOTS.entries()) { for (const _ of q) { L.set(i, { a: w * (0.75 + 0.25 * sin(T * 2 + i)), s: 0.2 + 0.16 * lit[b] }); i++; } L.set(G0 + b, { a: w * (0.16 + 0.7 * lit[b]) }); }
      for (const c of arcs) { const i1 = l ? l.indexOf(c.a) : -1, i2 = l ? l.indexOf(c.b) : -1, on = l && i1 >= 0 && i2 >= 0 && abs(i1 - i2) === 1; c.k = near(c.k, on ? 1 : 0, dt, on ? 2 : 5); c.t.set(c.k < 0.02 ? 0 : c.k); }
      const k = ease(sky); fig.set(k, 0.45 + 0.1 * sin(T)); for (let j = 0; j < star.length; j++) L.set(K0 + j, { a: clamp(sky * (star.length + 1) - j) * (0.8 + 0.2 * sin(T * 1.7 + j * 2)) });
      for (let j = 0; j < 6; j++) { const u = (T * 0.16 + j / 6) % 1; L.set(F0 + j, { x: 25 + 3 * sin(j * 2.1), y: gy + 0.5 + u * 2.2, z: 28.2 + 1.2 * cos(j * 1.7), s: 0.12, c: '#cdd8ff', kind: 0, a: k * sin(u * PI) * 0.8 }); } },
    dispose: B.dispose,
  };
}
