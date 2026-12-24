// WOLKENTUIN: the hollow logs of Trommo, on the green cliffs. It knocks a rhythm on three logs, you knock it after; moss grows on them again and its
// great drum stays there, and carries you up when you jump on it. What does what: ../habitat.js; where: ../rules/homes_b.js.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { out, maker, bench, rock, hex, blend, sheet, stone, hollow, lathe, lights, bloom, sprig, leaf, put, ease, pop, clamp, near } from './shapes_b.js';
const { sin, cos, PI, atan2, abs, hypot } = Math, DRUM = [63.6, -46.4], DR = 1.15, DH = 0.5, TAU = PI * 2;

export function build(X) {
  const { row, U, ground } = X, B = bench(X), logs = row.steps.find(s => s.kind === 'repeat').spots.map(s => s.at), SIZE = [[1.9, 0.5], [1.5, 0.4], [1.15, 0.31]], YAW = [0.25, 0.1, -0.5];
  const bark = hex('#94694c'), bark2 = hex('#a8916f'), bark3 = hex('#bd8655'), inside = hex('#3a2a24'), moss = hex('#7da84f'), storm = hex('#6d6bb8'), storm2 = hex('#c4c0f6'), skin = hex('#f6e4c0'), red = hex('#b8433a'), gold = hex('#eebc56'), BARK = [bark, bark2, bark3];
  const m = maker(); logs.forEach(([x, z], i) => { const [len, r] = SIZE[i], y = ground(x, z); for (const s of [-1, 1]) { const px = x + cos(YAW[i]) * s * len * 0.3, pz = z - sin(YAW[i]) * s * len * 0.3; m.add(stone(i * 2 + s + 3, 0.5), (a, b, c, q) => blend(hex('#75786f'), hex('#b8b5a6'), 0.5 + q.y), { at: [px, y + 0.03, pz], size: [0.3, 0.26, r * 1.15], turn: [0, YAW[i], 0] }); } });
  for (const [x, z, s, k] of [[62.7, -49, 0.32, 3], [65.2, -51.7, 0.4, 5], [67.6, -51, 0.26, 8], [69.8, -48, 0.34, 9], [69.3, -47.2, 0.2, 10], [62.4, -47.4, 0.24, 12]]) { rock(m, ground, x, z, s, k); sprig(m, x + s, ground(x, z), z + 0.1, k, 0.34); }
  B.still(B.mesh(m, { name: 'log stones' }));
  const things = logs.map((at, i) => { const [len, r] = SIZE[i], g = maker(); hollow(g, len, r, BARK[i], inside, { at: [0, r + 0.14, 0] }); // a band of cloth and a mark: one, two or three stripes, the big log sounds lowest
    for (let k = 0; k <= i; k++) g.add(new THREE.TorusGeometry(r * 1.05, 0.03, 5, 22), storm2.getStyle(), { at: [(k - i / 2) * 0.14, r + 0.14, 0], turn: [0, PI / 2, 0] }); g.add(out(sheet(18, 1, (u, v, V) => { const a = u * TAU; V.set((v - 0.5) * (0.24 + i * 0.14), cos(a) * r * 1.045, sin(a) * r * 1.045); })), storm.getStyle(), { at: [0, r + 0.14, 0] });
    g.add(new THREE.CapsuleGeometry(0.04, len * 0.3, 3, 6), '#2c201c', { at: [len * 0.29, r * 1.93 + 0.14, r * 0.16], turn: [0, 0, PI / 2] }); return B.mesh(g, { at, yaw: YAW[i], name: 'hollow log ' + i }); });
  // moss and flowers that come back on the logs
  const green = maker(); logs.forEach(([x, z], i) => { const [len, r] = SIZE[i], y = ground(x, z) + r * 2 + 0.12; for (let k = 0; k < 7; k++) { const s = (k / 6 - 0.5) * len * 0.86, w = 0.1 * sin(k * 5 + i), px = x + cos(YAW[i]) * s + sin(YAW[i]) * w, pz = z - sin(YAW[i]) * s + cos(YAW[i]) * w; if (abs(s) < 0.22 + 0.07 * i || abs(s - len * 0.29) < 0.2) continue; green.add(new THREE.SphereGeometry(1, 8, 5), (a, b, c, q) => blend(moss, hex('#b5d077'), 0.4 + q.y * 0.6), { at: [px, y - 0.06, pz], size: [0.17, 0.08, 0.14] }); if (k % 2) bloom(green, px, y + 0.03, pz, 0.15, [hex('#c7b8ff'), hex('#ffd36e'), hex('#ffb3c6')][(k + i) % 3], k); else sprig(green, px, y - 0.02, pz, k * 2, 0.22); } });
  const mossy = B.mesh(green, { name: 'moss', shadow: false }); mossy.visible = false; const my = ground(...logs[1]);
  // the great drum: a ring of wood with a skin; it comes out of the ground
  const dy = ground(...DRUM), dg = maker().add(out(sheet(34, 5, (u, v, V) => { const a = u * TAU, r = DR * (1 + 0.05 * sin(v * PI)); V.set(sin(a) * r, v * DH, cos(a) * r); })), (a, b, c, q) => { const w = atan2(q.x, q.z), z = abs(((w / TAU * 12 + 12) % 1) - 0.5) * 2; return q.y > DH * 0.86 || q.y < DH * 0.1 ? gold : abs(q.y / DH - 0.5 - (z - 0.5) * 0.55) < 0.1 ? skin : blend(red, storm, 0.25); });
  dg.add(sheet(34, 5, (u, v, V) => { const a = u * TAU, r = v * DR; V.set(sin(a) * r, DH + 0.015 * (1 - v * v), cos(a) * r); }), (a, b, c, q) => { const r = hypot(q.x, q.z) / DR, w = atan2(q.x, q.z); return r > 0.93 ? gold : abs(r - 0.34 - 0.05 * sin(w * 3 + r * 9)) < 0.035 || abs(r - 0.66) < 0.018 ? storm : blend(skin, hex('#e2c18a'), r * 0.6); }); for (let k = 0; k < 16; k++) dg.add(new THREE.SphereGeometry(0.04, 6, 4), gold.getStyle(), { at: [sin(k / 16 * TAU) * DR * 1.02, DH * 0.9, cos(k / 16 * TAU) * DR * 1.02] });
  const drum = B.mesh(dg, { at: DRUM, name: 'great drum' }); drum.visible = false;
  const L = lights(B, U, 3 + 1 + 10), lit = [0, 0, 0], pin = B.mesh(maker().add(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 14), red.getStyle()).add(new THREE.CylinderGeometry(0.095, 0.095, 0.012, 14), skin.getStyle(), { at: [0, 0.045, 0] }), { shadow: false, name: 'little drum' }); pin.visible = false;
  logs.forEach(([x, z], i) => L.set(i, { x, y: ground(x, z) + SIZE[i][1] + 0.3, z: z + 0.2, s: 1.15, c: ['#ff9f86', '#9fdcff', '#c6f08a'][i], a: 0, kind: 0 })); L.set(3, { x: DRUM[0], y: dy + 0.04, z: DRUM[1], s: 2.1, c: '#c6bcff', a: 0, kind: 2 });
  let grow = 0, up = 0, hop = 0, on = false;
  return {
    group: B.G, pin, things: { repeat: things }, time: { moss: 3, drum: 3 }, bodies: logs.flatMap(([x, z], i) => { const [len, r] = SIZE[i], y = ground(x, z) + r * 2 + 0.12; return [-1, 0, 1].map(s => ({ x: x + cos(YAW[i]) * s * (len / 2 - r), y, z: z - sin(YAW[i]) * s * (len / 2 - r), r: r * 0.95, h: r * 2 })); }),
    solids: { drum: [{ x: DRUM[0], y: dy + DH + 0.02, z: DRUM[1], r: DR, h: DH, bounce: 10 }] }, keep: { moss(k) { grow = k; }, drum(k) { up = k; } }, lit(i, k) { lit[i] = k; },
    update(T, dt, { d, me }) { if (d > 50) return; for (let i = 0; i < 3; i++) L.set(i, { a: lit[i] * 0.85 }); mossy.visible = grow > 0; const k = ease(grow); mossy.position.y = (1 - k) * -0.1; mossy.scale.set(1, 1, 1); if (k < 1) { mossy.position.set(0, (1 - k) * -0.2, 0); } void my;
      drum.visible = up > 0; const here = hypot(me.x - DRUM[0], me.z - DRUM[1]) < DR && me.y > dy + 0.3 && me.y < dy + 0.75; if (here && !on) hop = 1; on = here; hop = Math.max(0, hop - dt * 1.6); const s = up < 1 ? Math.max(0.01, pop(up)) : 1 - 0.14 * hop * abs(sin(hop * 14)); drum.scale.set(up < 1 ? 0.6 + 0.4 * s : 1, s, up < 1 ? 0.6 + 0.4 * s : 1); L.set(3, { a: ease(up) * (0.35 + 0.5 * hop) });
      for (let i = 0; i < 10; i++) { const u = (T * 0.12 + i / 10) % 1, a = i * 2.4; L.set(4 + i, { x: 66 + cos(a) * 3.2, y: my + 0.3 + u * 1.5, z: -49 + sin(a) * 1.6, s: 0.12, c: '#d9d2ff', kind: 0, a: k * sin(u * PI) * 0.7 }); } },
    dispose: B.dispose,
  };
}
