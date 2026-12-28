// Is the whole demon castle still there? Git can take it away without a word: when a release left it out in a commit of its own, joining that release here removes
// it again. So this counts. Did you change the castle on purpose? Then change the number here in the same commit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { makeCourse } from '../../web/sky/places/castle.js';
import { YARDS, COURTS } from '../../web/sky/echo/rules/keep_places.js';
import { BLOWS } from '../../web/sky/combat/rt_demons.js';
import '../../web/sky/combat/rt_castle.js'; // puts its blows with the others

const D = makeCourse().demon, web = f => new URL('../../web/sky/' + f, import.meta.url);

test('twelve yards, four courts, and every piece of the road between them', () => {
  assert.deepEqual(YARDS.map(q => q.id).sort(), Array.from({ length: 12 }, (_, i) => 'dc' + (i + 1)).sort()); assert.deepEqual(COURTS.map(q => q.id), ['knell', 'ozmarel', 'vhorrak', 'vesper']);
  assert.ok(D, 'the castle is on the land'); assert.equal(D.YARDS.length, 12); assert.equal(D.COURTS.length, 4);
  assert.deepEqual({ way: D.way.length, parts: D.parts.length, side: D.side.length, rings: D.rings.length, hammers: D.hammers.length, walls: D.walls.length }, { way: 78, parts: 128, side: 4, rings: 8, hammers: 3, walls: 25 });
  for (const k of ['pier', 'gate', 'wheel', 'rope', 'lift', 'jet', 'throne', 'chest']) assert.ok(D[k], k); assert.deepEqual([...new Set(D.way.map(q => q.part[0]))], ['1', '2', '3', '4', '5', '6', '7', '8'], 'eight parts, in order');
});
test('every file of the castle is there and has something in it, for the page and for the service', () => {
  const l = [...['dens', 'eruption', 'gate', 'scenery', 'tiles', 'way'].map(n => 'echo/demon/' + n), ...['flow', 'foes', 'lava', 'look', 'pieces', 'pieces_course', 'pieces_den', 'stones'].map(n => 'echo/keep/' + n), ...['keep', 'keep_groups', 'keep_places', 'keepers'].map(n => 'echo/rules/' + n), ...['rt_castle', 'rt_demons', 'rt_keep', 'rt_plain'].map(n => 'combat/' + n), 'places/demon'];
  for (const n of l) assert.ok(existsSync(web(n + '.js')) && readFileSync(web(n + '.js'), 'utf8').length > 400, n);
  for (const n of ['rt_castle', 'rt_demons', 'rt_keep', 'rt_plain']) assert.ok(existsSync(new URL('../../supabase/functions/echo/sky/combat/' + n + '.js', import.meta.url)), 'the service: ' + n);
  for (const n of ['thrust', 'hew', 'reap', 'rake', 'pounce', 'gob', 'stab', 'swing', 'drip']) assert.ok(BLOWS[n], 'the blow ' + n);
});
test('the end of the road: the service keeps a win over Pale Vesper as giants.vesper.n, her court has its lane of lights, every court two fires where you go on', async () => {
  const { makeCourse } = await import('../../web/sky/places/castle.js'), { listOf } = await import('../../web/sky/echo/demon/way.js'), { GIANT } = await import('../../web/sky/echo/rules/giants.js'), D = makeCourse().demon, L = listOf(D);
  assert.equal(GIANT.vesper.id, 'vesper'); assert.equal(D.COURTS.at(-1).id, 'vesper'); const { lane } = await import('../../web/sky/echo/demon/scenery.js'), q = D.COURTS[3], l = lane(D); assert.equal(l.length, 8); for (const o of l) assert.ok(Math.abs(o.x - q.x) < q.half && Math.abs(o.z - q.z) < q.half && o.y === q.y); assert.equal(L.filter(q => q.road).length, 6);
});
