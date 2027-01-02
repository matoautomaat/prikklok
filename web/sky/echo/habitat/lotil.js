// WOLKENTUIN: the sunny pond of Lotil, in the meadow. A bud is stuck in the reeds at the shady side; you bend the reeds away, walk round the
// water and it drifts along to the sun, where it opens. What does what: ../habitat.js; what is asked and where: ../rules/homes_b.js.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { coarser, lit as glowing, maker, bench, rock, hex, blend, sheet, pad, petal, flower, reeds, lights, pond, branch, bloom, sprig, put, ease, clamp, near } from './shapes_b.js';
const { sin, cos, PI, atan2, abs, hypot } = Math, C = [-25.5, -20.6], R = 2.75, Y = 0.1, SUN = [1.35, -0.1], TAU = PI * 2;

export function build(X) {
  const { row, U, ground, low } = X, B = bench(X), g0 = ground(...C), wy = g0 + Y, spots = row.steps.find(s => s.kind === 'light').spots.map(s => s.at);
  const jade = hex('#3f9a6b'), lime = hex('#a4d977'), deep = hex('#25694c'), pink = hex('#ff8fb8'), blush = hex('#ffd3e2'), white = hex('#fff8f2'), gold = hex('#f6cb5c'), shade = hex('#2f5d4f');
  const m = maker(), edge = a => R * (1 + 0.05 * sin(a * 3 + 1) + 0.035 * sin(a * 5));
  coarser(low, () => { // nine thousand triangles in leaves and pebbles were a fifteenth of the picture
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, r = edge(a) + 0.12 + 0.05 * sin(i * 7), x = C[0] + cos(a) * r, z = C[1] + sin(a) * r; rock(m, ground, x, z, 0.17 + 0.12 * abs(sin(i * 2.7)), i + 1, { up: 0.02, flat: 0.7 }); }
  // the shady side: big leaves on bent stems hang over the water
  for (const [a, h, s, k] of [[2.72, 1.75, 1.15, 0], [3.05, 2.2, 1.35, 1], [3.5, 1.6, 1.05, 2]]) { const x = C[0] + cos(a) * 3.45, z = C[1] + sin(a) * 3.45, y = ground(x, z), yaw = atan2(C[0] - x, C[1] - z); branch(m, [[0, 0, 0], [0, h * 0.6, 0.08], [0, h * 0.95, 0.45], [0, h, 0.95]], 0.07, deep, jade, { at: [x, y, z], yaw, thin: 0.6 });
    m.add(sheet(28, 7, (u, v, V) => { const q = u * TAU, r = v * (1 + 0.07 * sin(q * 7) * v); V.set(sin(q) * r, -0.34 * v * v + 0.06 * cos(q * 9) * v, cos(q) * r); }), (p, b, c, q) => { const w = atan2(q.x, q.z), l = hypot(q.x, q.z); return blend(blend(deep, jade, 0.3 + l * 0.6), lime, abs(sin(w * 4.5)) < 0.12 * (1.2 - l) + 0.03 ? 0.75 : l > 0.93 ? 0.4 : 0); }, { at: [x + sin(yaw) * 1.0, y + h + 0.05, z + cos(yaw) * 1.0], size: [s, s, s], turn: [0.32, yaw, 0.12 * (k - 1)] }); rock(m, ground, x + 0.25, z, 0.3, k + 40); }
  // grass, flowers and pads on the sunny side
  for (let i = 0; i < 12; i++) { const a = -1.5 + i * 0.27, r = 3.25 + 0.3 * sin(i * 4), x = C[0] + cos(a) * r, z = C[1] + sin(a) * r; if (i % 3) bloom(m, x, ground(x, z) + 0.06, z, 0.15, [hex('#ffd36e'), hex('#ff9fbd'), hex('#cdb6ff')][i % 3], i); else sprig(m, x, ground(x, z), z, a, 0.4); }
  for (const [a, r, s] of [[0.7, 1.9, 0.4], [-0.75, 2.05, 0.34], [-1.6, 1.0, 0.3], [2.0, 2.0, 0.36], [4.0, 2.05, 0.38], [1.4, 0.7, 0.26]]) m.add(pad(), (x, y, z, q) => blend(blend(deep, jade, 0.5), lime, hypot(q.x, q.z) * 0.8 - 0.1 + 0.12 * sin(atan2(q.x, q.z) * 9)), { at: [C[0] + cos(a) * r, wy + 0.012, C[1] + sin(a) * r], size: [s, s, s], turn: [0, a * 3, 0] });
  { const q = maker(); reeds(q, 8, 1.1, 5, 0.25); const x = C[0] + cos(1.35) * 3.0, z = C[1] + sin(1.35) * 3.0; m.add(q.done(), (a, b, c, w) => blend(jade, hex('#c9d873'), w.y), { at: [x, ground(x, z), z] }); }
  });
  B.still(B.mesh(m, { name: 'pond side' })); pond(B, U, [[C[0], wy, C[1], a => edge(a) + 0.06]], { sun: SUN });

  // what you push aside: three clumps that lean over the bud
  const clump = spots.map(([x, z], i) => { const o = B.mesh(reeds(maker(), low ? 9 : 14, 1.35, i * 2 + 1, 0.3), { name: 'reeds ' + i }), a = atan2(C[1] - z, C[0] - x), px = x + cos(a) * 0.55, pz = z + sin(a) * 0.55; o.position.set(px, ground(px, pz) + 0.02, pz); o.rotation.order = 'YXZ'; o.rotation.y = atan2(cos(a), sin(a)); return o; }), bend = [0, 0, 0], lit = [0, 0, 0];

  // the bud on its pad, and what it becomes
  const soft = glowing(X, B, 0.16), N = 11, BIG = 24, ink = (x, y, z, q) => blend(blend(white, blush, q.y * 1.6), pink, (q.y - 0.45) * 1.5), petals = B.many(maker().add(petal(0.27), ink), N + BIG, { mat: soft, name: 'lotus' }), raft = B.mesh(maker().add(pad(), (x, y, z, q) => blend(jade, lime, hypot(q.x, q.z)), { size: [0.42, 0.42, 0.42] }), { shadow: false, name: 'bud pad' });
  const heart = B.mesh(maker().add(new THREE.CylinderGeometry(0.17, 0.09, 0.2, 14), (x, y, z, q) => blend(hex('#b9cf5a'), gold, q.y * 4), { at: [0, 0.14, 0] }).add(pad(), (x, y, z, q) => blend(jade, lime, hypot(q.x, q.z) * 0.9), { at: [0, 0.01, 0], size: [1.0, 1, 1.0] }).add(pad(), (x, y, z, q) => blend(deep, jade, hypot(q.x, q.z)), { at: [-0.95, 0, 0.6], size: [0.5, 1, 0.5] }), { shadow: false, name: 'lotus heart' }); heart.position.set(C[0] + SUN[0], wy + 0.01, C[1] + SUN[1]); heart.scale.setScalar(0.001);
  const L = lights(B, U, 12), pin = B.mesh(maker().add(petal(0.3), ink, { size: [0.16, 0.18, 0.16], at: [0, -0.08, 0] }).add(petal(0.3), ink, { size: [0.14, 0.15, 0.14], at: [0, -0.08, 0], turn: [0.6, 2, 0] }).add(petal(0.3), ink, { size: [0.14, 0.15, 0.14], at: [0, -0.08, 0], turn: [0.6, -2, 0] }), { shadow: false, name: 'petal pin' }); pin.visible = false;
  L.set(0, { x: C[0] + SUN[0], y: wy + 0.04, z: C[1] + SUN[1], s: 1.7, c: '#ffe08a', a: 0.7, kind: 2 }); L.set(1, { x: C[0] + SUN[0], y: wy + 0.6, z: C[1] + SUN[1], s: 1.0, c: '#fff0b8', a: 0, kind: 0 });
  let ang = null, open = 0, seen = -1, gone = 0, r0 = 1.9;
  const turnOf = ([x, z]) => { const a = atan2(z - C[1], x - C[0]); return a < 0 ? a + TAU : a; }, START = 2.67;
  return {
    group: B.G, pin, things: { light: clump }, time: { bloom: 5 }, bodies: [], keep: { bloom(k) { open = k; } }, lit(i, k) { lit[i] = k; },
    update(T, dt, { d, now, play }) { if (d > 50) return; clump.forEach((o, i) => { bend[i] = near(bend[i], lit[i] > 0.4 ? 1 : 0, dt, 3); o.rotation.x = 0.16 - 1.05 * bend[i] + 0.03 * sin(T * 1.2 + i * 2); });
      const route = now?.kind === 'route', again = open >= 1; let to = START, show = !again; if (route) { const l = now.points.map(turnOf), n = play.state.length, base = again ? l[0] : START; to = n ? l[n - 1] : base; if (to < 1 && !again) to += TAU; if (again && to > 6 && n === 0) to = l[0]; show = true; }
      ang ??= to; ang = near(ang, to, dt, 0.9); gone = near(gone, show && open <= 0.02 || route && again ? 1 : 0, dt, 2.5); const k = open, s = 0.34 * gone, r = r0 + 0.05 * sin(T * 0.7), bx = C[0] + cos(ang) * r, bz = C[1] + sin(ang) * r, by = wy + 0.02 + 0.012 * sin(T * 1.6);
      raft.position.set(bx, by, bz); raft.scale.setScalar(Math.max(0.001, gone)); raft.rotation.y = ang; if (d < 32 || seen !== k) { seen = k; flower(petals, 0, N, bx, by + 0.03, bz, Math.max(0.001, s), 0.05, T); const q = ease(k); flower(petals, N, BIG, C[0] + SUN[0], wy + 0.05, C[1] + SUN[1], Math.max(0.001, 0.98 * ease(clamp(k * 2.4))), 0.06 + 0.86 * q, T, 3); heart.scale.setScalar(Math.max(0.001, ease(clamp(k * 2)))); }
      L.set(0, { a: 0.55 + 0.12 * sin(T * 0.8) }); L.set(1, { a: ease(k) * 0.35 }); soft.glow = 0.16 + 0.24 * ease(k); L.set(2, { x: bx, y: by + 0.25, z: bz, s: 0.6, c: '#ffd3e6', a: gone * 0.3 * (route ? 1 : 0.6), kind: 0 }); for (let i = 0; i < 9; i++) { const u = (T * 0.07 + i / 9) % 1; L.set(3 + i, { x: C[0] + SUN[0] + 1.3 * sin(i * 2.3 + T * 0.1), y: wy + 0.2 + u * 1.9, z: C[1] + SUN[1] + 1.2 * cos(i * 1.7), s: 0.11, c: '#fff2b0', kind: 0, a: sin(u * PI) * 0.75 }); } },
    dispose: B.dispose,
  };
}
