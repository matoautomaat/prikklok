// The ground of the demon castle (web/sky/places/demon.js), with the real rules of sim.js: a walker makes every jump from the gate to the throne, at several moments of the clock;
// what it lands on is wide enough; the lava bounces you; the rings carry you; the numbers for the service are the ground you stand on.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { walk, C, W, p, I, step, place, run, seen, DT } from './castle_walker.mjs';
import { YARDS, COURTS } from '../../web/sky/echo/rules/keep_places.js';
import { floorAt, newRunner } from '../../web/sky/sim.js';
import { listOf } from '../../web/sky/echo/demon/way.js';
const inside = q => Math.abs(q.x - D.LAKE.x) < D.LAKE.hx && Math.abs(q.z - D.LAKE.z) < D.LAKE.hz;
const D = C.demon, gate = [D.foot.x, 3.5, D.foot.z], SHOW = process.argv.includes('--show');

test('from the gate to the throne: every jump works, and is not a matter of luck', () => {
  for (const late of [0, 1.7, 4.3, 7.1, 101.3]) { const r = walk(D.way, gate, late, late > 0); if (SHOW) for (const q of r.rows) console.log(late, q.n, D.way[q.n].part, q.ok); assert.equal(r.stop, null, `begun at ${late}: stuck at ${r.stop} (${D.way[r.stop]?.part}) ${r.rows.at(-1)?.note || ''}`); if (!late) for (const q of r.rows) assert.ok(q.ok >= .6, `step ${q.n}, ${D.way[q.n].part}: ${q.ok}`); }
});
test('the ways aside: over the rope, and the floor of tiles to the chest', () => { for (const s of D.side) { const r = walk(s.way, s.from); assert.equal(r.stop, null, `${s.name}: ${r.rows.at(-1)?.note}`); for (const q of r.rows) assert.ok(q.ok >= .4, `${s.name} ${q.n}: ${q.ok}`); } });
test('a phone thumb: what you land on is 2.4 m or more across, and nothing on the main way moves faster than 1.6 m a second', () => {
  for (const g of D.way) for (const s of [].concat(g.s)) { if (s.v) continue; const w = s.r ? s.r * 2 : Math.min(s.hx, s.hz) * 2; assert.ok(w >= (s === D.parts.find(q => q.what === 'log').s ? 1.6 : 2.4), `${g.part}: ${w}`); if (s.move) for (let t = 0; t < 40; t += .1) { const a = { x: 0, y: 0, z: 0 }, b = { x: 0, y: 0, z: 0 }; s.move(t, a); s.move(t + .1, b); assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < .16, g.part); } }
});
test('the places in keep_places.js are the ground: flat and free over the whole square, and open above', () => {
  assert.equal(COURTS.length, 4); for (const q of [...YARDS, ...COURTS]) { assert.match(q.id, /^[a-z0-9]+$/); assert.ok(q.half >= (q.stand ? 12 : q.role === 'guard' ? 4 : 5)); for (let a = -1; a <= 1; a += .125) for (let b = -1; b <= 1; b += .125) { const x = q.x + a * q.half, z = q.z + b * q.half; assert.ok(Math.abs(floorAt(C, x, z, q.y + .1) - q.y) < .02, `${q.id} at ${a} ${b}`); for (const s of C.near(x, z)) if (Math.abs(x - s.x) < (s.r || s.hx || 0) && Math.abs(z - s.z) < (s.r || s.hz || 0)) assert.ok(s.kind === 'land' || s.y <= q.y + .02 || s.y - s.h > q.y + 2.4, `${q.id}: something stands in it at ${x} ${z}`); } }
  for (const q of COURTS) { const s = q.stand; assert.ok(Math.hypot(s.x - q.x, s.z - q.z) <= 8.1 && s.y === q.y); assert.ok(Math.sin(q.yaw) * (s.x - q.x) + Math.cos(q.yaw) * (s.z - q.z) > 7.9, q.id + ' looks at you'); }
  assert.ok(!/^\s*import/m.test(readFileSync(new URL('../../web/sky/echo/rules/keep_places.js', import.meta.url), 'utf8')));
});
test('the lava bounces you up where you fell: no flight back, you steer, and you never die', () => {
  const firm = D.parts.filter(q => q.s.firm && q.s.y < 5 && !['throne', 'ledge', 'step', 'hall', 'post'].includes(q.what)), thrown = D.throwTo; let n = 0, put = 0; D.throwTo = (...a) => { put++; thrown(...a); };
  try { for (const { s } of firm) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    place(s.x, s.y + .1, s.z); if (p.ground !== s) continue; seen.length = 0; put = 0; let hot = 0, at = null, top = -99;
    for (let t = 0; t < 20; t += DT) { run(dx, dz); I.jump = false; step(); assert.ok(!(p.dead > 0)); assert.ok(p.y > D.LAVA - .6, 'under the lava: ' + p.y); if (!hot && p.ground && p.ground !== s) break; if (seen.includes('lava')) { at ||= [p.x, p.z]; hot += DT; top = Math.max(top, p.y); if (hot > 3 || p.ground || !inside(p)) break; } }
    if (hot) { n++; assert.equal(put, 0, `carried off at ${at}`); if (hot > 3) assert.ok(top > D.LAVA + 3, `${at}: only up to ${top}`); }
  } } finally { D.throwTo = thrown; }
  assert.ok(n > 25, String(n));
});
test('hundreds of falls, from every yard, bridge and stone, with a hand and without: always on firm ground again, and put back only from off the world or when nobody steers', () => {
  const thrown = D.throwTo, bad = [], off = []; let put = null, n = 0; D.throwTo = (q, ...a) => { put = [q.x, q.z, q.hops]; thrown(q, ...a); };
  try { for (const { what, s } of D.parts) { if (/rock|post|rotor/.test(what)) continue; for (let k = 0; k < 8; k++) for (const steer of [0, 1]) {
    const dx = Math.sin(k * Math.PI / 4), dz = Math.cos(k * Math.PI / 4), r = (s.r || Math.max(s.hx, s.hz)) + 1; W.t = k * 1.7; put = null; let still = 0, t = 0, hand = steer; Object.assign(p, newRunner('me'), { x: s.x + dx * r, y: s.y + .5, z: s.z + dz * r, vx: dx * 6, vz: dz * 6, breeze: null, lift: null, vine: null, firm: { x: s.x, y: s.y, z: s.z } });
    for (; t < 40 && still < 1 && !p.vine; t += DT) { if (p.ground || put) hand = 0; I.x = hand * dx; I.z = hand * dz; I.jump = false; step(); still = p.ground ? still + DT : p.lift && t > 8 ? 1 : 0; }
    n++; if (t >= 40) bad.push([what, s.x, s.z, k, steer]); if (put && put[2] < 9 && inside({ x: put[0], z: put[1] })) off.push([what, ...put]);
  } } } finally { D.throwTo = thrown; }
  assert.ok(n > 900, String(n)); assert.deepEqual(bad, []); assert.deepEqual(off, []);
});
test('the wind of the turtle lets go of you on the stone: the next jump is your own, down here too', () => { for (const q of [...YARDS, ...COURTS]) { place(q.x, q.y + .1, q.z); p.breeze = { x: -30, z: 0, over: false }; for (let i = 0; i < 90; i++) { I.x = I.z = 0; I.jump = i > 5 && i < 20; step(); } assert.equal(p.breeze, null, q.id); assert.ok(p.ground && Math.hypot(p.x - q.x, p.z - q.z) < .5, q.id); } });
test('high up nothing carries you back: from the edge of every place you fall until you land', () => { const thrown = D.throwTo; let put = 0, n = 0; D.throwTo = (...a) => { put++; thrown(...a); }; try { for (const { s } of D.parts) if (s.firm && s.y > 12) { place(s.x, s.y + .1, s.z); for (let i = 0; i < 400 && p.y > D.LAVA + .5 && !(i > 60 && p.ground && p.y < s.y - 3) && !p.vine; i++) { run(1, .3); I.jump = false; step(); } n++; } } finally { D.throwTo = thrown; } assert.ok(n > 15); assert.equal(put, 0); });
test('the way up again: from low in the lake, all round, a vent brings you onto the yard above within a quarter of a minute; in the keep one lifts you past the yard half way', () => {
  const [east, right, left, keep] = D.vents, q = D.YARDS.find(y => y.id === 'dc12'), g = D.COURTS[2], K = D.KEEP;
  const up = (v, goal, x, z) => { Object.assign(p, newRunner('me'), { x, y: -6, z, breeze: null, lift: null, vine: null, firm: { x, y: 0, z } }); for (let t = 0; t < 20; t += DT) { const top = p.lift === v && p.y > goal.y + 1 || p.y > goal.y + .3, to = top ? goal : v, dx = to.x - p.x, dz = to.z - p.z; run(dx, dz, Math.min(1, Math.hypot(dx, dz))); I.jump = false; step(); if (p.ground && Math.abs(p.y - goal.y) < .1) return t; } return 99; };
  for (const [v, goal] of [[east, q], [right, g], [left, g]]) for (const [a, b] of [[8, 0], [-8, 0], [0, 8], [0, -8], [6, 6], [-6, -6]]) { const t = up(v, goal, v.x + a, v.z + b); assert.ok(t < 15, `${goal.id} from ${a} ${b}: ${t}`); }
  place(K.x, K.floor + .1, K.z); const half = D.YARDS.find(y => y.id === 'dc11'); let t = 0; for (; t < 15 && !(p.ground && p.y > half.y - .1); t += DT) { const to = p.y > half.y + .8 ? half : keep; run(to.x - p.x, to.z - p.z, Math.min(1, Math.hypot(to.x - p.x, to.z - p.z))); I.jump = false; step(); } assert.ok(t < 15, 'keep: ' + [p.x, p.y, p.z]);
  assert.ok(D.vents.every(v => !v.on), 'always on');
});
test('after the lava you can go on at once, and on the grass nothing of it is left', () => { place(D.pier.x, D.pier.y + .1, D.pier.z); step(); assert.ok(p.firm); for (let i = 0; i < 180; i++) { run(1, 0); I.jump = false; step(); } assert.equal(p.firm, null); assert.ok(p.ground && !p.ground.demon); });
test('every ring carries you to firm ground, and never onto another ring', () => {
  for (const r of D.rings) { place(r.x, r.y + .1, r.z); assert.ok(p.ground?.demon, 'ring ' + r.id); D.throwTo(p, r.to, 2.4, D.arc(p, r.to, Math.hypot(r.to.x - p.x, r.to.z - p.z))); I.x = I.z = 0; for (let i = 0; i < 260 && (p.breeze || !p.ground); i++) { step(); if (Math.abs(p.x - D.gate.x) < 1.2 && Math.abs(p.z - D.gate.z) < 6) assert.ok(p.y > D.gate.y + 10, `ring ${r.id} goes through the gate: ${p.y}`); } assert.ok(p.ground?.firm, 'ring ' + r.id); assert.ok(Math.hypot(p.x - r.to.x, p.z - r.to.z) < .6 && Math.abs(p.y - r.to.y) < .1, `ring ${r.id}: ${p.x} ${p.y} ${p.z}`); assert.ok(D.rings.every(q => Math.hypot(q.x - p.x, q.z - p.z) > 1.5 || Math.abs(q.y - p.y) > 2)); }
  assert.equal(D.rings.filter(r => r.open).length, 7); for (const q of COURTS) assert.ok(D.rings.some(r => r.open === q.n && Math.hypot(r.x - q.x, r.z - q.z) < 17));
});
test('two courses are the same to the last digit, and the texts are English and Chinese', async () => {
  const { makeCourse } = await import('../../web/sky/places/castle.js'), E = makeCourse({ level: 1 }), o = () => ({ x: 0, y: 0, z: 0 }); D.parts.forEach(({ s }, i) => { const q = E.demon.parts[i].s; assert.deepEqual([q.x, q.y, q.z], [s.x, s.y, s.z]); if (s.move) { const a = o(), b = o(); s.move(77.7, a); q.move(77.7, b); assert.deepEqual(a, b); } });
  for (const k of ['area.demon', 'dc.lava', 'dc.short']) { assert.match(C.texts[k][0], /^[A-Z]/); assert.match(C.texts[k][1], /[\u4e00-\u9fff]/); }
  assert.ok(listOf(D).length > 60); assert.ok(C.finds.some(f => f.id === 'dc_f1' && f.kind === 'chest'));
});
test('nowhere you get stuck: dropped anywhere over the place you come down, and from there you can walk on', () => {
  const bad = [], x0 = D.LAKE.x - 60, x1 = D.pier.x + 8; let n = 0; const drop = (x, y, z) => {
    Object.assign(p, newRunner('me'), { x, y, z, breeze: null }); p.firm = { x: D.pier.x, y: D.pier.y, z: D.pier.z }; for (let i = 0; i < 1500 /* nobody steers: a few hops, and then it leans to a rock */ && (!p.ground || p.breeze); i++) { I.x = I.z = 0; I.jump = false; step(); } n++; if (p.vine || p.lift) return; /* you hang on the rope: a jump lets go; the warm air carries you: steer and you are out */ if (!p.ground) return bad.push(['never down', x, y, z]); if (p.ground.blink || p.ground.crumble) { const was = p.ground; for (let i = 0; i < 1500 && (p.ground === was || !p.ground || p.breeze); i++) { I.x = I.z = 0; I.jump = false; step(); } if (p.lift) return; /* into a vent: the same */ if (!p.ground) return bad.push(['lost', x, y, z]); if (p.ground === was) return bad.push(['it never goes', x, y, z]); } /* a coal or a crust: it goes away under you, and then you stand on firm ground */ const at = [p.x, p.y, p.z]; let far = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { place(...at); if (!p.ground) { far = 9; break; } /* on the very rim of a stone that sinks: you slid off, and are on your way back to firm ground */ p.firm ||= { x: at[0], y: at[1], z: at[2] }; let hop = 0; for (let i = 0; i < 70 && !p.breeze; i++) { run(dx, dz); I.jump = i > 20 && i < 40; step(); hop = Math.max(hop, Math.hypot(p.x - at[0], p.z - at[2])); } far = Math.max(far, hop); }
    if (far < 2.5) bad.push(['stuck', ...at.map(v => +v.toFixed(1))]);
  };
  for (let x = x0; x < x1; x += 2.3) for (let z = D.LAKE.z - 55; z < D.LAKE.z + 60; z += 2.3) drop(x, 45, z);
  for (let a = 0; a < 6.28; a += .2) for (const r of [2, 6, 9, 11, 13, 14, 15, 16]) for (const y of [3, 12, 19, 27]) drop(D.KEEP.x + r * Math.sin(a), y, D.KEEP.z + r * Math.cos(a));
  assert.ok(n > 3000, String(n)); assert.deepEqual(bad.slice(0, 12), [], bad.length + ' spots');
});
