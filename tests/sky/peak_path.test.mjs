// WOLKENTUIN, the mountain of the giants: the path to the top is for everybody. A walker with the real rules, who is never quite in the middle and never quite
// straight, walks the whole way without one jump; a wall holds it at the edge; who falls comes back; and in front of the mountain live small animals to learn on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, M, R, TAU, roundAt, rockAt } from '../../web/sky/places/peak.js';
import { createRace, newRunner, floorAt, DT } from '../../web/sky/sim.js';
import { createBack, DROP, STAY } from '../../web/sky/echo/peak_back.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { moodOf } from '../../web/sky/echo/rules/mood.js';
import { CORES, hidden } from '../../web/sky/echo/peak_veil.js';
import { LANDS } from '../../web/sky/echo/rules/lands.js';
import { tris } from '../../art/sky/peak_face.mjs';

const C = makeCourse({ level: 1 }); C.late(); const { hypot, sin, cos, min, max, abs, atan2 } = Math, way = C.plan.way, N = way.length;
const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false };
const step = () => { W.step({ me: I }); W.ev.length = 0; C.tend(p); };
const place = (x, y, z) => { Object.assign(p, newRunner('me')); p.x = x; p.y = y; p.z = z; p.last = { x, y, z }; Object.assign(I, { x: 0, z: 0, jump: false }); for (let i = 0; i < 20; i++) step(); };
const run = (dx, dz) => { const l = hypot(dx, dz) || 1; I.x = dx / l; I.z = dz / l; };
const side = i => { const a = way[max(0, i - 1)], b = way[min(N - 1, i + 1)], l = hypot(b[0] - a[0], b[2] - a[2]); return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]; };

test('from the camp to the top without a single jump, also for who walks crooked', () => {
  for (let k = 0; k < 9; k++) {
    let seed = 7 + k * 131; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, amp = k * 0.15, best = new Map(); place(0, 0.1, 52); const t0 = W.t; let off = 0, to = 0, head = 0, wait = 0;
    for (let i = 1; i < N; i++) { const [x, , z] = way[i], [nx, nz] = side(i); let t = 0; for (;;) {
      if ((wait -= DT) < 0) { wait = 0.5 + rnd(); to = (rnd() * 2 - 1) * amp; head = (rnd() - 0.5) * 0.05 * k; } off += (to - off) * DT * 2; const dx = x + nx * off - p.x, dz = z + nz * off - p.z; if (hypot(dx, dz) < 1.1) break; const c = cos(head), n = sin(head), y = p.y, air = p.ground ? 0 : 1; run(dx * c + dz * n, dz * c - dx * n); step(); t += DT;
      assert.ok(!(p.dead > 0) && t < 9, `walk ${k}: stops at ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`); if (i > 3 && !air && p.ground) assert.ok(abs(p.y - y) < 0.2, `walk ${k}: a step of ${(p.y - y).toFixed(2)} at ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`); if (i > 3) assert.ok(p.ground, `walk ${k}: loses the ground at ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`); } }
    void best; assert.ok(p.y > 125 && W.t - t0 < 110, `walk ${k}: ${p.y.toFixed(1)} high after ${(W.t - t0).toFixed(0)} s`);
  }
});
test('the path is broad, even and bends gently', () => {
  let long = 0; for (let i = 1; i < N; i++) { const a = way[i - 1], b = way[i], d = hypot(b[0] - a[0], b[2] - a[2]); long += d; assert.ok(b[3] >= 1.7, `half as wide as ${b[3]}`); assert.ok(abs(b[1] - a[1]) / d < 0.36, `too steep at ${b.map(v => v.toFixed(1))}`); if (i > 1) { const q = way[i - 2]; let t = abs(atan2(b[0] - a[0], b[2] - a[2]) - atan2(a[0] - q[0], a[2] - q[2])); if (t > 3.2) t = TAU - t; assert.ok(t < 0.62, `a sharp corner at ${b.map(v => v.toFixed(1))}`); } }
  assert.ok(long > 450 && long < 700, `${long.toFixed(0)} m`); for (const r of C.plan.rests) if (r.road === 'up' && r.y > 10 && r.key !== 'nest') { const y = [-1.4, 1.4].flatMap(d => [floorAt(C, r.x + d, r.z, r.y + 0.6), floorAt(C, r.x, r.z + d, r.y + 0.6)]); assert.ok(y.every(v => abs(v - r.y) < 0.35 || abs(v - r.y - 1.5) < 0.1), `${r.key} is not level: ${y.map(v => (v - r.y).toFixed(2))}`); }
});
test('the wall on the outside holds who walks against it, and a jump goes over it', () => {
  let held = 0, over = 0; for (let i = 12; i < N - 6; i += 5) { const [x, y, z, , a] = way[i]; if (a > 5.1 && a < 5.75 || abs(a - 2 * TAU) < 0.6) continue; const [nx, nz] = side(i); place(x, y + 0.1, z); let low = 1e9; for (let t = 0; t < 1.6; t += DT) { run(nx, nz); step(); low = min(low, p.y); } assert.ok(low > y - 1.6, `falls off at ${[x, y, z].map(v => v.toFixed(1))}: ${low.toFixed(1)}`); held++; for (let t = 0; t < 1.6; t += DT) { run(nx, nz); I.jump = t < 0.3; step(); } if (p.y < y - 3 || !p.ground) over++; }
  assert.ok(held > 50, `${held} places`); assert.ok(over > held * 0.7, `${over} of ${held} jump over it`);
});
test('the short cut: three climbing walls from the south face to the ledge above, one whole round less', () => {
  const s = C.roads.short, walk = q => { for (let t = 0; hypot(q[0] - p.x, q[2] - p.z) > 0.6; t += DT) { run(q[0] - p.x, q[2] - p.z); step(); assert.ok(t < 8, `stuck at ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`); } }; place(...s[0].walk[0].map((v, i) => v + (i === 1 ? 0.1 : 0)));
  for (const g of s) { if (g.walk) { for (const q of g.walk) walk(q); continue; } let t = 0; for (; !(p.ground === g.s.s && p.z < g.z - 0.5); t += DT) { run((g.x - p.x) * 1.5, g.z - 1 - p.z); step(); assert.ok(t < 16, `no way up at ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`); } } assert.ok(abs(p.y - 75.6) < 0.3, `ends at ${p.y.toFixed(1)}`); assert.equal(s.filter(g => g.climb).length, 3);
});
test('the table of the rock gives what the rule itself gives', () => {
  let worst = 0; for (let i = 0; i < 4000; i++) { const a = -7 + i * 0.0137, y = (i * 7.31) % 125; worst = max(worst, abs(roundAt(a, y) - R(a, y))); } assert.ok(worst < 0.06, `${worst.toFixed(3)} m`); assert.equal(roundAt(1.3, 40.2), roundAt(1.3, 40.2)); assert.ok(abs(roundAt(-0.001, 30) - roundAt(TAU - 0.001, 30)) < 1e-9);
});
test('who falls off gets a way back to the last resting place, and only then', () => {
  const b = createBack(), rest = { key: 'wind', y: 36 }, go = (y, ground, s = 0.2, room = '') => { let r = null; for (let t = 0; t < s; t += 0.05) r = b.step(0.05, { y, ground, room }); return r; };
  assert.equal(go(20, true), null); go(20, false); assert.equal(go(0, true), null, 'never rested yet'); b.at({ key: 'camp', y: 0 }); assert.equal(b.safe, null); b.at(rest); assert.equal(go(36, true), null); go(37, false); assert.equal(go(36, true), null, 'a hop is no fall'); assert.equal(go(20, true, 3), null, 'who walks down is not called back');
  go(36, false); assert.equal(go(1, true), rest); assert.equal(go(1, true, STAY - 2), rest); assert.equal(go(1, true, 3), null, 'after a while it goes away'); go(36, false); assert.equal(go(0, true, 0.2, 'crack'), null, 'not in the caves'); go(36, false); assert.equal(go(36 - DROP + 1, true), null); go(36, false); assert.equal(go(1, true), rest); b.stop(); assert.equal(go(1, true), null);
});
test('at the foot live eleven packs of one to five small animals, nearly all yellow, from level 13 on one or two packs red, and new ones come', () => {
  const H = new Map(C.homes.map(h => [h.id, h])), meadow = C.homes.filter(h => h.area === 'meadow'), hero = { level: 13, wins: 3 }, t0 = Date.UTC(2026, 11, 24), seen = new Set(); assert.deepEqual(LANDS.peak.HOMES.filter(h => h.area === 'meadow').map(h => h.id), meadow.map(h => h.id));
  for (const h of meadow) { assert.ok(h.z > 15 && h.y < 3, h.id); for (const q of meadow) if (q !== h) assert.ok(hypot(q.x - h.x, q.z - h.z) > 9, `${h.id} next to ${q.id}`); for (const q of way) assert.ok(q[1] > 4 || hypot(q[0] - h.x, q[2] - h.z) > 5, `${h.id} on the path`); for (let k = 0; k < 12; k++) { const y = floorAt(C, h.x + 3.5 * sin(k), h.z + 3.5 * cos(k), h.y + 1); assert.ok(abs(y - h.y) < 1.2, `${h.id}: no room to fight`); } }
  let n = 0, good = 0, reds = 0, few = 0; for (let k = 0; k < 240; k++) { const l = wildsAt(t0 + k * 180000, C.homes).filter(w => w.area === 'meadow'), packs = l.filter(w => !w.slot) /* PACKS: counted by pack; one temper for all of it */, red = packs.filter(w => moodOf(w, H.get(w.home), hero, C.start) === 'red').length; n++; reds += red; if (l.length >= 24 && l.length <= 40) good++; if (red >= 1 && red <= 2) few++; assert.equal(packs.length, meadow.length); assert.ok(l.length >= 20 && l.length <= 44, `${l.length} at once`); assert.ok(red <= 3 && red < packs.length / 2); for (const w of l) { seen.add(w.id); assert.ok(w.level >= 20 && w.level <= 25, `level ${w.level}`); for (const h of [{ level: 2, wins: 0 }, { level: 12, wins: 30 }]) assert.equal(moodOf(w, H.get(w.home), h, C.start), 'yellow'); /* up to level 12 they wait until you strike (LANDING) */ } }
  assert.ok(good > n * 0.9, `${good} of ${n} times 24 to 40`); assert.ok(few > n * 0.9, `${few} of ${n} times one or two red`); assert.ok(seen.size > 500);
});
test('what is left out of the picture really stands behind the mountain', () => {
  // the cores lie wholly inside the rock you see (rockAt < 0 there), at every height and on every side
  for (const [y0, y1, r0, k] of CORES) for (let y = max(8, y0); y <= y1; y += 0.5) for (let i = 0; i < 180; i++) { const a = i / 180 * TAU, r = r0 - k * y; assert.ok(rockAt(M[0] + r * sin(a), M[1] + r * cos(a), y) < 0, `core outside the rock at ${y} m, side ${a.toFixed(2)}`); }
  const box = (x, y, z, h = 2) => [x - h, y - h, z - h, x + h, y + h, z + h], eye = { x: 0, y: 4, z: 58 }; assert.ok(hidden(eye, box(0, 4, -60))); assert.ok(!hidden(eye, box(0, 4, 40))); assert.ok(!hidden(eye, box(48, 4, -30))); assert.ok(!hidden(eye, box(0, 126, -12)));
  let n = 0; for (let i = 4; i < N; i += 7) { const [x, y, z] = way[i], e = { x, y: y + 2, z }; for (const j of [-3, -1, 1, 3, 6]) if (way[i + j]) { const q = way[i + j]; assert.ok(!hidden(e, box(q[0], q[1], q[2], 1.5)), `the path beside you is gone at ${i}`); } const o = [2 * M[0] - x, y, 2 * M[1] - z]; if (hidden(e, box(...o, 1))) n++; } assert.ok(n > 30, `${n}`);
});
test('you walk on what you see: the path in the picture lies where your feet are, and no rock stands on it', () => { // the baked mountain (art/sky/peak.py) against the walking rules, from the middle to both sides
  const T = tris(/^(rock|walk)/), G = new Map(), put = (k, i) => { if (!G.has(k)) G.set(k, []); G.get(k).push(i); };
  T.forEach((t, k) => { const xs = [t[0][0], t[0][0] + t[1][0], t[0][0] + t[2][0]], zs = [t[0][2], t[0][2] + t[1][2], t[0][2] + t[2][2]]; for (let i = Math.floor(min(...xs)); i <= Math.floor(max(...xs)); i++) for (let j = Math.floor(min(...zs)); j <= Math.floor(max(...zs)); j++) put(i + ',' + j, k); });
  const drawn = (x, z, top) => { let b = -99; for (const k of G.get(Math.floor(x) + ',' + Math.floor(z)) || []) { const [o, e, f] = T[k], d = e[0] * f[2] - e[2] * f[0]; if (Math.abs(d) < 1e-9) continue; const px = x - o[0], pz = z - o[2], u = (px * f[2] - pz * f[0]) / d, v = (e[0] * pz - e[2] * px) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const h = o[1] + u * e[1] + v * f[1]; if (h < top && h > b) b = h; } return b; };
  const deck = q => C.plan.bridges.some(b => Math.abs(q[0] - b.x) < b.w + 1.5 && q[2] > min(b.z0, b.z1) - 1.5 && q[2] < max(b.z0, b.z1) + 1.5 && q[1] > min(b.y0, b.y1) - 1 && q[1] < max(b.y0, b.y1) + 1); let n = 0, hole = 0, rock = 0, off = 0;
  for (let i = 1; i < N - 1; i++) { const p = way[i - 1], q = way[i], r = way[i + 1], l = Math.hypot(r[0] - p[0], r[2] - p[2]); if (deck(q)) continue; for (let u = -q[3] + 0.4; u <= q[3] - 0.5; u += 0.25) { const x = q[0] - (r[2] - p[2]) / l * u, z = q[2] + (r[0] - p[0]) / l * u, d = drawn(x, z, q[1] + 1.8) - floorAt(C, x, z, q[1] + 0.7); n++; if (d < -0.6) hole++; else if (d > 0.3) rock++; else if (Math.abs(d) > 0.15) off++; } }
  console.log(`# points ${n}, holes ${hole}, rock on the path ${rock}, 15-30 cm off ${off}`); assert.ok(hole <= n * 0.002, `${hole} holes`); assert.ok(rock <= n * 0.01, `${rock} points under rock`); assert.ok(off <= n * 0.03, `${off} points off`);
});
