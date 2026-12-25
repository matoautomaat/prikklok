// WOLKENTUIN: the people who live on the isles. Does everybody have a place that is free, a way to get there, something to do at every hour, and words in both languages?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeCourse } from '../../web/sky/places/isles.js';
import { AT, DOORS } from '../../web/sky/places/resto_plan.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { PEOPLE, IDS, PLACES, VIEWS, ROUND, FIRESIDE, EAT, behindWall, dayOf, createRoads } from '../../web/sky/echo/village_who.js';

const C = makeCourse({ level: 2 }), nav = createNav(C), roads = createRoads(C), PHASES = ['morning', 'noon', 'dusk', 'night'];
const floor = (x, z) => { let y = 6, m = 1e9; for (const n of roads.nodes) { const d = Math.hypot(n[0] - x, n[2] - z); if (d < m) { m = d; y = n[1] + 1.5; } } return nav.floor(x, z, y); };

test('12 people of every age, each with a size and something to do at every hour', () => {
  assert.equal(IDS.length, 12); const ages = new Set(IDS.map(id => PEOPLE[id].age)); assert.ok(ages.has('kid') && ages.has('old') && ages.size >= 3);
  for (const id of IDS) for (const p of PHASES) { const l = dayOf(id, p); if (l[0] === 'with') assert.ok(IDS.includes(l[1]), `${id} walks with somebody who is not there`); }
  for (const id of IDS) for (const p of PHASES) for (const wet of [false, true]) { const l = dayOf(id, p, wet); assert.ok(l.length && l[0], `${id} ${p}`); if (['sit', 'fish', 'paint', 'read', 'nap'].includes(l[0])) assert.ok(PLACES[l[1]], `${id} ${p}: ${l.join(' ')}`); if (l[0] === 'fire') assert.ok(l[1] in FIRESIDE); if (l[0] === 'with') assert.ok(PEOPLE[l[1]]); if (l[0] === 'eat') assert.ok(l[1] === 'view' ? VIEWS[+l[2]] : PLACES[l[1]].seats[+l[2]] != null, l.join(' ')); }
});
test('nobody has the seat of somebody else', () => { for (const p of PHASES) for (const wet of [false, true]) { const seen = new Set(); for (const id of IDS) { const l = dayOf(id, p, wet); if (!['sit', 'chess', 'fire', 'slow', 'stars', 'fish', 'paint', 'read', 'nap'].includes(l[0])) continue; const k = l.join(' '); assert.ok(!seen.has(k), `${p}: twice ${k}`); seen.add(k); } } });
test('the views and the round of the runner: room to stand, on the ground', () => { for (const [x, z] of [...VIEWS, ...ROUND]) { const y = floor(x, z); assert.ok(y > -20, `ground at ${x}, ${z}`); assert.ok(nav.free(x, y, z, 0.28), `free at ${x}, ${z}`); } });
test('a road from every view to every other one, not much longer than it has to be', () => {
  for (const a of VIEWS) for (const b of VIEWS) { if (a === b) continue; const l = roads.route(a[0], a[1], b[0], b[1], floor(a[0], a[1]), floor(b[0], b[1])); assert.ok(l.length); let d = 0, x = a[0], z = a[1]; for (const q of l) { assert.ok(Number.isFinite(q[0]) && Number.isFinite(q[2])); d += Math.hypot(q[0] - x, q[2] - z); x = q[0]; z = q[2]; } const o = Math.hypot(a[0] - b[0], a[1] - b[1]); assert.ok(d < o * 3 + 40, `${a} to ${b}: ${d.toFixed(0)} for ${o.toFixed(0)} m`); }
});
test('spread over the isles: from every part you see somebody within 45 metres', () => { const at = Object.values(PLACES).filter(p => p.seats || p.r); for (const [name, x, z] of [['camp', 1, 13], ['wood', -66, 16], ['falls', -4, -62], ['ember', 60, 27], ['crags', 63, -24]]) assert.ok(at.some(p => Math.hypot(p.x - x, p.z - z) < 45), name); });
test('words in English and Chinese', () => { const s = readFileSync(new URL('../../web/sky/texts.js', import.meta.url), 'utf8'); for (const k of ['do.wave', 'do.sitby', 'do.up', 'do.tag']) assert.match(s, new RegExp(`'${k}': \\['[^']+', '[^']+'\\]`)); });

test('to the restaurant: more of them at noon and in the evening than in the morning, never everybody', () => {
  const n = p => IDS.filter(id => { const l = dayOf(id, p); return l[0] === 'eat' || l[0] === 'with' && dayOf(l[1], p)[0] === 'eat'; }).length;
  assert.ok(n('noon') > n('morning') && n('dusk') > n('morning')); for (const p of PHASES) assert.ok(n(p) >= 1 && n(p) <= 7, `${p}: ${n(p)}`);
  for (const p of ['noon', 'dusk']) { const homes = new Set(IDS.map(id => dayOf(id, p)).filter(l => l[0] === 'eat').map(l => l.slice(1).join(' '))); assert.ok(homes.size >= 4, 'from many places'); }
});
test('a road from every home to the door, and the door is where the house has it', () => {
  const [dx, dz] = [AT.x + EAT.step[0], AT.z + EAT.step[1]]; assert.ok(EAT.step[1] > DOORS.street[1] && EAT.step[1] < DOORS.street[3]);
  for (const id of IDS) for (const p of PHASES) { const l = dayOf(id, p); if (l[0] !== 'eat') continue; const q = l[1] === 'view' ? { x: VIEWS[+l[2]][0], z: VIEWS[+l[2]][1] } : PLACES[l[1]], r = roads.route(q.x, q.z, dx, dz, floor(q.x, q.z), AT.y); assert.ok(r.length > 5, `${id} ${p}`); let d = 0, x = q.x, z = q.z; for (const a of r) { d = Math.max(d, Math.hypot(a[0] - x, a[2] - z)); x = a[0]; z = a[2]; } assert.ok(d < 16, `${id} ${p}: a jump of ${d.toFixed(0)} m`); }
});
test('gone only behind the wall: seen through the open door from the street, hidden from beside it', () => {
  const p = [-3.35, 1.2, 0.75]; assert.equal(behindWall([9, 2, 1.8], p), false, 'right before the door'); assert.equal(behindWall([-2, 2, 1], p), false, 'you are inside'); assert.equal(behindWall([9, 2, 1.8], [-7, 1.2, 0]), true, 'behind the wall with the hero');
});
