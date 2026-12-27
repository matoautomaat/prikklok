// The ground of the demon castle (web/sky/places/demon.js), with the real rules of sim.js: a walker makes every jump from the gate to the throne, at several moments of the clock;
// what it lands on is wide enough; the lava throws you back; the rings carry you; the numbers for the service are the ground you stand on.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { walk, C, W, p, I, step, place, run, seen, DT } from './castle_walker.mjs';
import { YARDS, COURTS } from '../../web/sky/echo/rules/keep_places.js';
import { floorAt, newRunner } from '../../web/sky/sim.js';
import { listOf } from '../../web/sky/echo/demon/way.js';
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
test('the lava throws you back to the slab you came from, on your feet, and you never die', () => {
  const firm = D.parts.filter(q => q.s.firm && !['throne', 'ledge', 'step'].includes(q.what)); let n = 0;
  for (const { s } of firm) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    place(s.x, s.y + .1, s.z); if (p.ground !== s) continue; seen.length = 0; let hot = 0, t = 0; const y0 = p.y; for (; t < 20; t += DT) { if (!hot) run(dx, dz); else I.x = I.z = 0; I.jump = false; step(); assert.ok(!(p.dead > 0)); assert.ok(p.y > D.LAVA - 1.5, 'under the lava: ' + p.y); if (seen.includes('lava')) hot += DT; if (hot > .3 && p.ground) break; if (!hot && p.ground && p.ground !== s) break; }
    if (hot) { n++; assert.ok(hot < 2.6, 'takes too long: ' + hot); assert.equal(p.ground, s, `not back on it from ${s.x} ${s.z} (${y0})`); }
  }
  assert.ok(n > 25, String(n));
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
    Object.assign(p, newRunner('me'), { x, y, z, breeze: null }); p.firm = { x: D.pier.x, y: D.pier.y, z: D.pier.z }; for (let i = 0; i < 600 && (!p.ground || p.breeze); i++) { I.x = I.z = 0; I.jump = false; step(); } n++; if (p.vine || p.lift) return; /* you hang on the rope: a jump lets go; the warm air carries you: steer and you are out */ if (!p.ground) return bad.push(['never down', x, y, z]); if (p.ground.blink || p.ground.crumble) { const was = p.ground; for (let i = 0; i < 1500 && (p.ground === was || !p.ground || p.breeze); i++) { I.x = I.z = 0; I.jump = false; step(); } if (!p.ground) return bad.push(['lost', x, y, z]); if (p.ground === was) return bad.push(['it never goes', x, y, z]); } /* a coal or a crust: it goes away under you, and then you stand on firm ground */ const at = [p.x, p.y, p.z]; let far = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { place(...at); if (!p.ground) { far = 9; break; } /* on the very rim of a stone that sinks: you slid off, and are on your way back to firm ground */ p.firm ||= { x: at[0], y: at[1], z: at[2] }; let hop = 0; for (let i = 0; i < 70 && !p.breeze; i++) { run(dx, dz); I.jump = i > 20 && i < 40; step(); hop = Math.max(hop, Math.hypot(p.x - at[0], p.z - at[2])); } far = Math.max(far, hop); }
    if (far < 2.5) bad.push(['stuck', ...at.map(v => +v.toFixed(1))]);
  };
  for (let x = x0; x < x1; x += 2.3) for (let z = D.LAKE.z - 55; z < D.LAKE.z + 60; z += 2.3) drop(x, 45, z);
  for (let a = 0; a < 6.28; a += .2) for (const r of [2, 6, 9, 11, 13, 14, 15, 16]) for (const y of [3, 12, 19, 27]) drop(D.KEEP.x + r * Math.sin(a), y, D.KEEP.z + r * Math.cos(a));
  assert.ok(n > 3000, String(n)); assert.deepEqual(bad.slice(0, 12), [], bad.length + ' spots');
});
