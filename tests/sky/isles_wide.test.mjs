// THE GREAT LAND round the old isles (places/isles_wide.js), tried with each of its switches and with both; the world of today is tried in isles.test.mjs.
// Every road both ways without one jump, every home and find on foot, long calm stretches, and everything that was there before still in its place.
//   node tests/sky/isles_wide.test.mjs --show      prints what was measured
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { WIDE_AREAS } from '../../web/sky/places/isles_wide.js';
import { createRace, newRunner, floorAt } from '../../web/sky/sim.js';
import { giantWay } from '../../web/sky/echo/wonders.js';
import { wildsAt, LEVELS, living } from '../../web/sky/echo/rules/wilds.js';
import { facts, before } from './_isles_before.mjs';

const SHOW = process.argv.includes('--show'), say = (...a) => SHOW && console.log(...a), WAYS = [{ south: true, west: false }, { south: false, west: true }, { south: true, west: true }], NAME = o => [o.south && 'south', o.west && 'west'].filter(Boolean).join(' + ');
const worlds = WAYS.map(o => ({ o, name: NAME(o), C: makeCourse(o), keys: [...(o.south ? WIDE_AREAS.south : []), ...(o.west ? WIDE_AREAS.west : [])].map(a => a[0]) })), both = worlds[2];
const OLD = before(), at = (x, z) => `at ${x.toFixed(1)}, ${z.toFixed(1)}`, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function probe(s, x, z) { if (s.kind === 'land') return [s.sd(x, z), s.top(x, z)]; const dx = x - s.x, dz = z - s.z; if (s.kind === 'cyl') return [Math.hypot(dx, dz) - s.r, s.y];
  const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), t = s.turns, lx = t ? dx * c - dz * n : dx, lz = t ? dx * n + dz * c : dz, ex = Math.abs(lx) - s.hx, ez = Math.abs(lz) - s.hz;
  return [ex < 0 && ez < 0 ? Math.max(ex, ez) : Math.hypot(Math.max(0, ex), Math.max(0, ez)), s.kind === 'ramp' ? s.y0 + (s.y1 - s.y0) * Math.max(0, Math.min(1, (dx * s.ux + dz * s.uz) / (2 * s.lhz) + 0.5)) : s.y]; }
const room = (C, x, z, y, r = 0.42) => !C.near(x, z).some(s => { const [d, t] = probe(s, x, z); return d < r && t > y + 0.42 && t - s.h < y + 1.35; });

test('switches off: the world of today, to the last stone', () => { const C = makeCourse(), a = facts(C); for (const k in OLD) assert.deepEqual(a[k], OLD[k], k); assert.ok(!C.tiled && !C.roam && !C.gates && !C.life); });
for (const { name, C, keys } of worlds) test(`${name}: what stood there before stands there still, with the same id, and what is new comes after it`, () => {
  const most = {}; for (const k in OLD) if (Array.isArray(OLD[k])) most[k] = OLD[k].length; const a = facts(C, most); for (const k in OLD) assert.deepEqual(a[k], OLD[k], k);
  assert.deepEqual(C.areas.slice(8).map(q => q.key), keys); for (const l of [C.homes, C.finds]) { assert.equal(new Set(l.map(q => q.id)).size, l.length); }
});
for (const { name, C, keys } of worlds) test(`${name}: the numbers stay within their bounds`, () => {
  assert.ok(C.lanterns.length <= 64, C.lanterns.length + ' lanterns'); assert.ok(C.checkpoints.length <= 64, C.checkpoints.length + ' safe places'); say(name, { solids: C.solids.length, trees: C.decor.filter(d => d.wood).length, lanterns: C.lanterns.length, safe: C.checkpoints.length });
  const n = k => [C.homes.filter(h => h.area === k).length, C.finds.filter(f => f.area === k).length], want = { fields: [5, 2], coast: [3, 3], woods: [5, 4], range: [3, 3], vale: [1, 2] }; for (const k of keys) assert.deepEqual(n(k), want[k], k);
  const W = C.solids.find(s => s.wide); for (const l of C.solids) if (l.kind === 'land' && l.id < OLD.solids.length) assert.ok(W.sd(l.x, l.z) > 0, `an old isle under the new land ${at(l.x, l.z)}`);
  for (const s of C.solids) if (s.id < OLD.solids.length && s.kind !== 'land') assert.ok(W.sd(s.x, s.z) > 0.5, `an old thing in the new land ${s.look} ${at(s.x, s.z)}`);
});
for (const { name, C } of worlds) test(`${name}: every road and bridge, there and back, without one jump`, () => {
  const l = C.trails.slice(11); assert.ok(l.length > 2); let far = 0;
  for (const t of l) for (const back of [0, 1]) { const p = back ? t.pts.slice().reverse() : t.pts, me = newRunner('me'), W = createRace({ course: C, runners: [me], level: 2, countdown: 0 }); W.online = true; Object.assign(me, { x: p[0][0], y: floorAt(C, p[0][0], p[0][2], p[0][1] + 3) + 0.05, z: p[0][2], ground: null }); let jumps = 0;
    for (const [x, , z] of p.slice(1)) { const t0 = W.t; while (Math.hypot(me.x - x, me.z - z) > 1) { const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); W.step({ me: { x: dx / d, z: dz / d } }); for (const e of W.ev) if (e.type.startsWith('jump')) jumps++; W.ev = []; assert.ok(!(me.dead > 0), `${t.from}-${t.to}: fell ${at(me.x, me.z)}`); assert.ok(W.t - t0 < 12, `${t.from}-${t.to}${back ? ' back' : ''}: stuck ${at(me.x, me.z)}, ${me.y.toFixed(1)} high, on the way to ${at(x, z)}`); } }
    assert.equal(jumps, 0); if (!back) { far += W.t; say(`  ${name}: ${t.from} to ${t.to}: ${W.t.toFixed(0)} s`); } }
});
for (const { name, C, keys } of worlds) test(`${name}: every home, find and lantern on foot, and room to stand`, () => {
  const G = 0.8, seen = new Map(), key = (i, j) => i * 100003 + j, q = []; const from = C.trails.at(-1).pts[1], add = (i, j, y) => { const l = seen.get(key(i, j)) || seen.set(key(i, j), []).get(key(i, j)); if (!l.some(v => Math.abs(v - y) < 0.35)) { l.push(y); q.push([i, j, y]); } };
  const step = (x, y, z, x2, z2) => { for (let k = 1; k <= 4; k++) { const a = x + (x2 - x) * k / 4, b = z + (z2 - z) * k / 4, f = floorAt(C, a, b, y); if (f < y - 0.6 || !room(C, a, b, f)) return null; y = f; } return y; };
  const s = C.trails[11].pts[0]; add(Math.round(s[0] / G), Math.round(s[2] / G), floorAt(C, s[0], s[2], s[1] + 1));
  for (let k = 0; k < q.length; k++) { const [i, j, y] = q[k]; for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const f = step(i * G, y, j * G, (i + a) * G, (j + b) * G); if (f != null) add(i + a, j + b, f); } }
  say(`  ${name}: ${q.length} places on foot`); const can = (x, y, z, r) => { for (let i = Math.floor((x - r) / G); i <= Math.ceil((x + r) / G); i++) for (let j = Math.floor((z - r) / G); j <= Math.ceil((z + r) / G); j++) if (Math.hypot(i * G - x, j * G - z) <= r && (seen.get(key(i, j)) || []).some(v => Math.abs(v - y) < 1.3)) return true; return false; };
  const bad = []; for (const l of [C.homes, C.finds]) for (const h of l) if (keys.includes(h.area)) { if (!can(h.x, h.y, h.z, 1.2)) bad.push(h.id); if (h.r) for (let a = 0; a < 6.2; a += 1.05) { const x = h.x + Math.cos(a) * h.r * 0.8, z = h.z + Math.sin(a) * h.r * 0.8; if (!room(C, x, z, floorAt(C, x, z, h.y + 1.5))) bad.push(h.id + ' is not open'); } }
  for (const l of C.lanterns.slice(48)) if (!can(l.x, l.y, l.z, 1.6)) bad.push('lantern ' + at(l.x, l.z)); for (const g of C.gates) if (!room(C, g.x, g.z, g.y) || (keys.includes(g.area) && !can(g.x, g.y, g.z, 1))) bad.push('gate ' + g.area); assert.deepEqual(bad, []);
});
for (const { name, C, keys } of worlds) test(`${name}: homes lie level, and nothing floats or is buried`, () => { // the rules of isles.test.mjs, for the new land
  const bad = [], W = C.solids.find(s => s.wide), FREE = /islet_far|kite|lantern_float|lotus/; for (const h of C.homes) if (keys.includes(h.area)) for (let i = 0; i < 16; i++) for (const k of [0.5, 1]) { const x = h.x + Math.cos(i / 8 * Math.PI) * h.r * k, z = h.z + Math.sin(i / 8 * Math.PI) * h.r * k, y = floorAt(C, x, z, h.y + 0.8); if (!(Math.abs(y - h.y) < 0.95 * k + 0.1) || !room(C, x, z, y, 0.3)) bad.push(`${h.id} ${at(x, z)} ${y.toFixed(1)}`); }
  for (const d of C.decor) if (!FREE.test(d.name) && !d.free && W.sd(d.x, d.z) < 6) { const f = Math.max(...[[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].map(([a, b]) => floorAt(C, d.x + a, d.z + b, d.y + 0.2))); if (Math.abs(f - d.y) > 0.75) bad.push(`${d.name} ${at(d.x, d.z)} ${d.y.toFixed(1)} on ${f.toFixed(1)}`); }
  for (const l of [...C.lanterns.slice(48), ...C.checkpoints.slice(24)]) if (Math.abs(floorAt(C, l.x, l.z, l.y) - l.y) > 0.3) bad.push('lantern or rest ' + at(l.x, l.z)); assert.deepEqual(bad, []);
});
// the rhythm rule: on a road you go a long way with nothing to press within 25 m, and then you come to a place where there are a few things together
const press = C => [...C.homes, ...C.finds, ...C.stones, ...C.spots.filter(s => s.x != null)];
function calm(C, pts) { const P = []; for (let i = 1; i < pts.length; i++) { const [a, , b] = pts[i - 1], [c, , d] = pts[i], n = Math.ceil(Math.hypot(c - a, d - b)); for (let k = 0; k < n; k++) P.push({ x: a + (c - a) * k / n, z: b + (d - b) * k / n }); } let run = 0, best = 0, end = null, last = 0; const l = press(C), runs = []; for (const p of P) { if (l.some(h => flat(h, p) < 25)) { if (run > 40) runs.push(run); run = 0; } else if (++run > best) { best = run; end = p; } } if (run > 40) runs.push(run); return { best, end, runs, all: P.length }; }
test('long calm stretches, and places that are worth the walk', () => {
  const { C } = both, way = (a, b) => C.trails.slice(11).find(t => t.from === a && t.to === b).pts, S = { forest: calm(C, way('woods', 'vale')), cars: calm(C, way('resto', 'fields')), sea: calm(C, way('fields', 'coast')), between: calm(C, way('woods', 'fields')) }; for (const k in S) say(`  ${k}: ${S[k].all} m of road, calm: ${S[k].runs.join(', ')} m`);
  assert.ok(S.forest.best >= 200, `forest ${S.forest.best}`); assert.ok(S.cars.best >= 90, `cars ${S.cars.best}`); assert.ok(S.sea.best >= 120, `sea ${S.sea.best}`);
  const mine = C.homes.filter(h => both.keys.includes(h.area)); for (const h of mine) assert.ok(!mine.some(o => o !== h && flat(o, h) < 5.5), `${h.id} stands on another home`);
});
test('the mountains hide the hamlet until you are in the pass', () => {
  const { C } = both, W = C.solids.find(s => s.wide), H = [[-215.4, -107.4], [-203, -110], [-222, -119], [-209, -118], [-200, -92]].map(([x, z]) => [x, W.top(x, z) + 3.4, z]), road = C.trails.find(t => t.from === 'woods' && t.to === 'vale').pts, seen = []; const sees = (x, y, z, [a, b, c]) => { for (let k = 0.02; k < 0.97; k += 0.01) { const u = x + (a - x) * k, w = z + (c - z) * k; if (W.sd(u, w) < 0 && W.top(u, w) > y + (b - y) * k) return false; } return true; };
  road.forEach(([x, y, z], i) => { const n = H.filter(h => sees(x, y + 2.6, z, h)).length; if (n) seen.push([+x.toFixed(0), +z.toFixed(0), n]); }); say('  the hamlet is seen from', JSON.stringify(seen)); assert.ok(seen.length, 'you never see it'); for (const [x, z] of seen) assert.ok(z < -44, `seen from ${x}, ${z}`);
});
for (const { name, C } of worlds) test(`${name}: the great turtle swims round it`, () => {
  const way = giantWay(C), o = {}, W = C.solids.find(s => s.wide); let least = 1e9, p = null; for (let i = 0; i < 1440; i += 2) { way.at(i, o); const d = W.sd(o.x, o.z); if (d < least) { least = d; p = { ...o }; } } say(`  ${name}: ${way.length.toFixed(0)} m, never nearer than ${least.toFixed(1)} m ${at(p.x, p.z)}`); assert.ok(least > 14, `${least.toFixed(1)} m ${at(p.x, p.z)}`);
  for (let i = 0; i < 1440; i += 2) { way.at(i, o); for (const l of C.lifts) assert.ok(o.y < l.y0 - 3 || o.y > l.y1 || Math.hypot(o.x - l.x, o.z - l.z) > l.r + 3.4, `the wind takes you off its back ${at(l.x, l.z)}`); }
});
test('who lives where: the old places keep the same visitors, the new ones have their own', () => {
  const old = makeCourse().homes, now = both.C.homes, t0 = Date.UTC(2026, 5, 3, 7), seen = {}; for (let i = 0; i < 160; i++) { const ms = t0 + i * 11 * 60000 + i * 977, a = wildsAt(ms, old), b = wildsAt(ms, now), was = b.filter(w => !both.keys.includes(w.area));
    assert.deepEqual(was, a); for (const w of b) if (both.keys.includes(w.area)) { (seen[w.area] ||= new Set()).add(w.species); const [lo, hi] = LEVELS[w.area]; assert.ok(w.level >= lo && w.level <= hi + 1, `${w.area} level ${w.level}`); } }
  for (const k of both.keys) { say(`  ${k}: ${seen[k]?.size} kinds in ${160 * 11 / 60 | 0} h, ${living(k)}`); assert.ok(seen[k]?.size >= 3, `${k}: hardly anybody`); }
});
test('it is quick, and quickly made', () => {
  const t0 = performance.now(), C = makeCourse({ south: true, west: true }), made = performance.now() - t0, s = C.solids.find(q => q.wide), X = [], Z = []; for (let i = 0; X.length < 30000; i++) { const x = s.x0 + (i * 0.618034 % 1) * (s.x1 - s.x0), z = s.z0 + (i * 0.754877 % 1) * (s.z1 - s.z0); if (s.sd(x, z) < 1) { X.push(x); Z.push(z); } }
  const time = f => { let best = 1e9, k = 0; for (let n = 0; n < 30; n++) { const t = performance.now(); for (let i = 0; i < X.length; i++) k += f(X[i], Z[i]); best = Math.min(best, (performance.now() - t) / X.length * 1e6); } return k === k ? best : 0; };
  const a = time(s.sd), b = time(s.top), c = time(C.solids[0].sd); say(`  made in ${made.toFixed(0)} ms, sd ${a.toFixed(0)} ns, top ${b.toFixed(0)} ns, the isle of the camp ${c.toFixed(0)} ns`); assert.ok(a < c * 0.6 && b < c * 1.2, `sd ${a.toFixed(0)}, top ${b.toFixed(0)}, camp ${c.toFixed(0)} ns`); // next to each other: a busy machine does not matter
});
