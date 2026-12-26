// WOLKENTUIN, the sky castle: the walker of castle_walker.mjs plays the whole way with the real rules of sim.js, from the boat to the green isle.
//   node tests/sky/castle.test.mjs --show       a line for every jump
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, F0, F1, F2, DZ } from '../../web/sky/places/castle.js';
import { newRunner, DT } from '../../web/sky/sim.js';
import { C, W, p, I, seen, step, place, run, walk, indoors } from './castle_walker.mjs';

const SHOW = process.argv.includes('--show');
const ONLY = process.argv.includes('--walk'); const w = walk(); if (SHOW) for (const r of w.rows) console.log(String(r.n).padStart(2), r.look.padEnd(9), r.note || `sure ${(r.ok * 100).toFixed(0)}%  of all tries ${(r.good * 100).toFixed(0)}%  ${r.t.toFixed(1)} s  dist ${r.d.toFixed(1)} up ${r.up.toFixed(1)}  ${JSON.stringify(r.q)}`);
if (SHOW) console.log('the whole way takes', w.rows.reduce((a, r) => a + (r.t || 0), 0).toFixed(0), 's'); if (ONLY) process.exit();
const side = C.side.map(o => ({ ...o, ...walk(o.way, o.from) })); if (SHOW) for (const o of side) for (const r of o.rows) console.log('side', o.name.padEnd(26), r.note || `sure ${(r.ok * 100).toFixed(0)}%  of all tries ${(r.good * 100).toFixed(0)}%  dist ${r.d.toFixed(1)} up ${r.up.toFixed(1)}  ${JSON.stringify(r.q)}`);
test('the cushions and the ways aside', () => { for (const o of side) { assert.equal(o.stop, null, o.name); for (const r of o.rows) assert.ok(r.ok >= 0.4, `${o.name}: ${r.ok}`); } assert.equal(C.cats.length, 10); assert.equal(C.treasures.length, 2); });
test('the whole climb, with the real rules', () => { assert.equal(w.stop, null, 'stuck at step ' + w.stop); for (const r of w.rows) assert.ok(r.ok >= 0.5, `step ${r.n} (${r.look}) asks for luck: ${r.ok}`); assert.ok(p && w.rows.length > 30); });
test('whenever you begin: the climb is there at other moments of the clock too', () => { for (const late of [0.9, 1.9, 2.7, 101.3]) { const q = walk(C.way, null, late, true); assert.equal(q.stop, null, `begun at ${late}: stuck at step ${q.stop}`); } });
test('everything that moves goes by the one clock, and the clock of the isles goes round without a jump', () => {
  const at = (s, t) => { const o = { x: s.x, y: s.y, z: s.z, yaw: 0 }; s.move(t, o); return o; }; for (const s of C.movers) if (s.move) { const a = at(s, 3.7), b = at(s, 1440 + 3.7), c = at(s, 3.7); assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-6); assert.deepEqual(a, c); }
});
// how far you come with run, two jumps and the umbrella, edge to edge, for so much higher or lower (measured with these same rules)
const FAR = [[-8, 38], [-4, 31.1], [-2, 27.9], [0, 20], [1, 16.2], [1.5, 14.2], [2, 11.2], [2.5, 9.2], [3, 7.3], [3.3, 6], [3.4, 0]], far = up => { if (up <= -8) return 38; for (let i = 1; i < FAR.length; i++) if (up <= FAR[i][0]) { const [a, b] = FAR[i - 1], [c, d] = FAR[i]; return b + (d - b) * (up - a) / (c - a); } return 0; };
test('the umbrella never takes you past a whole part', () => {
  const W = C.way.map(q => { const s = [].concat(q.s)[0]; return s && !q.path && !q.walls && !q.vine ? { x: s.x, y: s.y, z: s.z, r: s.r || Math.min(s.hx, s.hz) } : null; }), bad = [];
  W.forEach((a, i) => { if (a) for (let k = i + 4; k < W.length; k++) { const b = W[k]; if (b && far(b.y - a.y - 1) && Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r < far(b.y - a.y - 1) * 0.9 && !(Math.hypot(a.x - C.plan.A.x, a.z - C.plan.A.z) < 9 && b.y > C.plan.A.y - 1 && a.y < C.plan.A.y - 4)) bad.push(`${i} -> ${k}`); } }); if (SHOW) console.log('past a part:', bad.join(', ') || 'none'); assert.deepEqual(bad, []);
});
test('no resting places and no net: from everywhere you fall all the way, on your feet, and run on', () => {
  assert.equal(C.checkpoints.filter(c => c.y > 3).length, 0); assert.ok(C.fall && !C.net); const from = C.way.map(q => [].concat(q.s)[0]).filter(s => s && s.y > 6).map(s => [s.x, s.y, s.z]).concat([[0, F0, DZ - 13], [28, 108, 2 * DZ + 26], [0, F2, DZ - 24]]); let wet = 0, dry = 0;
  for (const [x, y, z] of from) for (const a of [0, 1.6, 3.2, 4.7]) {
    if (C.lifts.some(l => Math.hypot(l.x - x - Math.sin(a) * 8, l.z - z - Math.cos(a) * 8) < l.r + 1)) continue; // in the wind you do not fall
    place(x + Math.sin(a) * 8, y + 2, z + Math.cos(a) * 8); let t = 0, low = 1e9, still = 0; seen.length = 0; I.jump = false; while (t < 20 && still < 0.5) { I.x = I.z = 0; const y0 = p.y; step(); t += DT; low = Math.min(low, p.y); assert.equal(p.dead > 0, false, 'dead'); assert.ok(Math.abs(p.y - y0) < 0.8, 'a jump in the fall'); still = p.ground ? still + DT : 0; }
    assert.ok(p.ground, `still in the air from ${x} ${y} ${z}`); if (p.y < 4) (/water/.test(p.ground.look) || p.y < -0.2 ? wet++ : dry++); const at = [p.x, p.z]; let far = 0; for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0]]) { for (let i = 0; i < 30; i++) { run(dx, dz); step(); } far = Math.max(far, Math.hypot(p.x - at[0], p.z - at[1])); } assert.ok(far > 0.8, `you cannot run on at once: ${at.map(v => v.toFixed(1))}, y ${p.y.toFixed(1)}, on ${p.ground?.look}`);
  } if (SHOW) console.log('fell', wet, 'times into water,', dry, 'on the land'); assert.ok(dry > 5);
});
test('past the rim of the turtle a warm wind puts you back on the grass', () => {
  for (let a = 0; a < 6.28; a += 0.35) for (const glide of [false, true]) { let r = 20; while (C.solids[0].sd(Math.sin(a) * r, Math.cos(a) * r) < 0 && r < 150) r += 0.5; place(Math.sin(a) * (r + 6), 14, Math.cos(a) * (r + 6)); let t = 0, still = 0; while (t < 16 && still < 0.3) { run(glide ? Math.sin(a) : 0.001, glide ? Math.cos(a) : 0); I.jump = glide && t > 0.3; step(); t += DT; assert.equal(p.dead > 0, false); assert.ok(p.y > -45, 'too deep ' + p.y); still = p.ground ? still + DT : 0; if (still) I.x = I.z = 0; } assert.ok(p.ground && p.y > -3 && (p.ground.demon /* the gate of the demon castle stands out there, west */ || C.solids[0].sd(p.x, p.z) < 0.5), `not back at ${a.toFixed(1)}: ${[p.x, p.y, p.z].map(v => v.toFixed(1))} after ${t.toFixed(1)}`); }
});
test('nothing in the climb disappears, pushes or gives way', () => {
  const all = C.way.flatMap(q => [].concat(q.s || [], q.walls || [])).filter(Boolean); assert.ok(all.length > 35);
  for (const s of new Set([...all, ...C.solids.filter(s => /^sk_/.test(s.look || ''))])) for (const k of ['blink', 'crumble', 'crack', 'vis', 'push', 'crush']) assert.ok(!s[k], `${s.look} at ${[s.cx, s.cz].map(v => Math.round(v))}: ${k}`);
  for (const s of all) if (s.move) for (let t = 0; t < 60; t += 0.1) { const a = { x: s.x, y: s.y, z: s.z, yaw: 0 }, b = { ...a }; s.move(t, a); s.move(t + 0.1, b); assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.16, `${s.look} drifts too fast`); assert.ok(Math.hypot(a.x - s.x, a.y - s.y, a.z - s.z) < 3, `${s.look} drifts too far`); }
});
test('the cannon stands on the ground floor: you walk from the green isle to it, no wind and no stairs', () => {
  const K = C.cannon; assert.equal(K.y, F0); assert.equal(C.updraft, undefined); const isle = [].concat(C.way.at(-1).s)[0]; place(isle.x, isle.y, isle.z); let t = 0, top = -1e9, i = 0; const way = [[0, DZ - 4], [K.x, K.z + 2.6], [K.x, K.z + 2.2]];
  for (; t < 12 && i < way.length; t += DT) { const [x, z] = way[i]; run(x - p.x, z - p.z); I.jump = false; step(); top = Math.max(top, p.y); if (Math.hypot(x - p.x, z - p.z) < 0.5) i++; } assert.equal(i, way.length, `stuck at ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`); assert.ok(top < F0 + 0.6, 'never up: ' + top); if (SHOW) console.log('to the cannon', t.toFixed(1), 's');
});
test('inside: from the gate to every room, over the stairs, to the dragon', () => {
  const g = indoors({ x: 0, y: F0, z: DZ + 2 }, [{ name: 'hall', x: 0, y: F0, z: -29 }, { name: 'kitchen', x: -11, y: F0, z: -39 }, { name: 'armoury', x: 11, y: F0, z: -39 }, { name: 'library', x: 0, y: F1, z: -22 }, { name: 'throne', x: 0, y: F1, z: -42 }, { name: 'terrace', x: 0, y: F2, z: -30 }].map(q => ({ ...q, z: q.z + DZ })));
  if (SHOW) console.log(g.map(q => `${q.name} ${q.d.toFixed(1)}`).join('  ')); for (const q of g) assert.ok(q.d < 1.2, q.name + ' ' + q.d);
});

test('the castle: monsters on every floor, stronger the higher you come; files small enough', async () => {
  const { LEVELS } = await import('../../web/sky/echo/rules/wilds.js'), { statSync } = await import('node:fs'), C = makeCourse({ level: 1 }), at = y => C.homes.filter(h => Math.abs(h.y - y) < 0.5), low = y => Math.min(...at(y).map(h => LEVELS[h.area][0])), high = y => Math.max(...at(y).map(h => LEVELS[h.area][1])), { F0, F1, F2 } = C.plan;
  for (const y of [F0, F1, F2]) assert.ok(at(y).length >= 2, 'monsters at ' + y);
  assert.ok(high(F0) < low(F1) && high(F1) < low(F2)); assert.equal(C.guards.filter(g => !g.giant).length, 3);
  const size = f => statSync(new URL('../../web/sky/assets/' + f, import.meta.url)).size; assert.ok(size('castle.pack') <= 450e3, 'pack ' + size('castle.pack')); assert.ok(size('castle.webp') <= 300e3); assert.ok(size('castle_s.webp') <= 150e3);
});

test('the castle: in the rooms the lens is never in a wall', async () => {
  const { lensAt, clearOf } = await import('../../web/sky/lens.js'), C = makeCourse({ level: 1 }), { F0, F1 } = C.plan, walls = C.solids.filter(s => s.wall); let bad = 0, n = 0;
  for (const [x0, x1, z0, z1, y] of [[-7, 7, -26, -17, F0], [-5, 5, -33, -26, F0], [7, 14.7, -33, -25.6, F0], [-6, 6, -24, -18, F1], [-8, 8, -42, -26, F1], [-14.7, -8, -35, -26, F1]].map(q => [q[0], q[1], q[2] + DZ, q[3] + DZ, q[4]])) for (let x = x0 + 0.8; x < x1 - 0.7; x += 1.1) for (let z = z0 + 0.8; z < z1 - 0.7; z += 1.1) for (let a = 0; a < 12; a++) {
    const near = walls.filter(s => Math.abs(s.cx - x) < (s.r || s.hx) + 5 && Math.abs(s.cz - z) < (s.r || s.hz) + 5), yaw = a * Math.PI / 6, o = lensAt(near, x, y + 1.32, z, yaw, 0.57, 3.35); n++; if (clearOf(near, x - Math.sin(yaw) * o.back, y + 1.32 + o.rise, z - Math.cos(yaw) * o.back) < -0.12) bad++; }
  assert.ok(n > 1500 && bad / n < 0.01, bad + ' of ' + n);
});

test('no short cut at the end: from none of the whales before the last two you glide to the castle', () => {
  const l = C.whales.slice(3, -2); let tries = 0; assert.ok(l.length >= 4);
  for (const s of l) for (const ph of [0, 3, 6, 9]) for (let a = Math.PI / 2; a < Math.PI * 1.5; a += 0.2) for (const j2 of [0.4, 0.7]) { // to the north half: there is the castle
    W.t = 120 + ph; step(); place(s.cx, s.cy + 0.2, s.cz); const dx = Math.sin(a), dz = Math.cos(a), c = Math.cos(s.cyaw), i = Math.sin(s.cyaw); let up = 0; tries++;
    for (let t = 0; t < 14; t += DT) { run(dx, dz); if (!up) { const x = p.x + dx * 0.35 - s.cx, z = p.z + dz * 0.35 - s.cz; I.jump = Math.abs(x * c - z * i) > s.hx || Math.abs(x * i + z * c) > s.hz; if (I.jump) up = DT; } else { up += DT; I.jump = up < 0.3 || up > j2; } step(); if (up > 0.3 && p.ground || p.y < 60) break; }
    assert.ok(!(p.ground && p.y > F0 - 1 && p.z < -38 && !C.whales.includes(p.ground)), `from ${[s.x, s.y, s.z]} to ${[p.x, p.y, p.z].map(v => v.toFixed(0))}`);
  } if (SHOW) console.log('no short cut in', tries, 'glides');
});
