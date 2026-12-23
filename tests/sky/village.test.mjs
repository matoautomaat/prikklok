// WOLKENTUIN: the people who live on the isles. Does everybody have a place that is free, a way to get there, something to do at every hour, and words in both languages?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { PEOPLE, IDS, PLACES, VIEWS, ROUND, FIRESIDE, dayOf, createRoads } from '../../web/sky/echo/village_who.js';

const C = makeCourse({ level: 2 }), nav = createNav(C), roads = createRoads(C), PHASES = ['morning', 'noon', 'dusk', 'night'];
const floor = (x, z) => { let y = 6, m = 1e9; for (const n of roads.nodes) { const d = Math.hypot(n[0] - x, n[2] - z); if (d < m) { m = d; y = n[1] + 1.5; } } return nav.floor(x, z, y); };

test('24 people of every age, each with a size and something to do at every hour', () => {
  assert.equal(IDS.length, 24); const ages = new Set(IDS.map(id => PEOPLE[id].age)); assert.ok(ages.has('kid') && ages.has('old') && ages.size >= 3);
  for (const id of IDS) for (const p of PHASES) for (const wet of [false, true]) { const l = dayOf(id, p, wet); assert.ok(l.length && l[0], `${id} ${p}`); if (['sit', 'fish', 'paint', 'read', 'nap'].includes(l[0])) assert.ok(PLACES[l[1]], `${id} ${p}: ${l.join(' ')}`); if (l[0] === 'fire') assert.ok(l[1] in FIRESIDE); if (l[0] === 'with') assert.ok(PEOPLE[l[1]]); }
});
test('nobody has the seat of somebody else', () => { for (const p of PHASES) for (const wet of [false, true]) { const seen = new Set(); for (const id of IDS) { const l = dayOf(id, p, wet); if (!['sit', 'chess', 'fire', 'slow', 'stars', 'fish', 'paint', 'read', 'nap'].includes(l[0])) continue; const k = l.join(' '); assert.ok(!seen.has(k), `${p}: twice ${k}`); seen.add(k); } } });
test('the views and the round of the runner: room to stand, on the ground', () => { for (const [x, z] of [...VIEWS, ...ROUND]) { const y = floor(x, z); assert.ok(y > -20, `ground at ${x}, ${z}`); assert.ok(nav.free(x, y, z, 0.28), `free at ${x}, ${z}`); } });
test('a road from every view to every other one, not much longer than it has to be', () => {
  for (const a of VIEWS) for (const b of VIEWS) { if (a === b) continue; const l = roads.route(a[0], a[1], b[0], b[1], floor(a[0], a[1]), floor(b[0], b[1])); assert.ok(l.length); let d = 0, x = a[0], z = a[1]; for (const q of l) { assert.ok(Number.isFinite(q[0]) && Number.isFinite(q[2])); d += Math.hypot(q[0] - x, q[2] - z); x = q[0]; z = q[2]; } const o = Math.hypot(a[0] - b[0], a[1] - b[1]); assert.ok(d < o * 3 + 40, `${a} to ${b}: ${d.toFixed(0)} for ${o.toFixed(0)} m`); }
});
test('spread over the isles: from every part you see somebody within 45 metres', () => { const at = Object.values(PLACES).filter(p => p.seats || p.r); for (const [name, x, z] of [['camp', 1, 13], ['wood', -66, 16], ['falls', -4, -62], ['ember', 60, 27], ['crags', 63, -24]]) assert.ok(at.some(p => Math.hypot(p.x - x, p.z - z) < 45), name); });
test('words in Dutch and Chinese', () => { const s = readFileSync(new URL('../../web/sky/texts.js', import.meta.url), 'utf8'); for (const k of ['do.wave', 'do.sitby', 'do.up', 'do.tag']) assert.match(s, new RegExp(`'${k}': \\['[^']+', '[^']+'\\]`)); });
