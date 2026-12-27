// The big lands: the light that shows the way (echo/quest_road.js) knows the road, also over the narrow ledges of the gorge and the hanging bridge, and right across Ebbstone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPlace, placeOf } from '../../../web/sky/courses.js';
import { seek } from '../../../web/sky/echo/quest_road.js';

const { hypot, abs } = Math;
const open = async k => (await openPlace(placeOf(k))).makeCourse({ level: 2 }), find = (C, a, b) => { const j = seek(C, { x: a[0], y: a[1], z: a[2] }, { x: b[0], y: b[1], z: b[2] }); let r; while (!(r = j.next()).done); return r.value; };
test('Bellwater: up the two ledges, onto the shelf, over the hanging bridge', async () => {
  const C = await open('bellwater'), W = [[133.4, 8, -153], [133.4, 14, -184], [137.8, 20, -156], [148, 20, -170], [100, 20, -172]];
  for (let i = 1; i < W.length; i++) { const r = find(C, W[i - 1], W[i]); assert.ok(r.there, `${W[i - 1]} -> ${W[i]}: ends at ${r.path.at(-1)}`); assert.ok(r.cells < 2000, `${r.cells} cells`); }
});
test('Ebbstone: from the ship to every second home of its animals', async () => {
  const C = await open('skerry'), S = C.start; for (const h of C.homes.filter((q, i) => i % 2 === 0)) { const r = find(C, [S.x, S.y, S.z], [h.x, h.y, h.z]); assert.ok(r.there, `${h.id}: ends at ${r.path.at(-1)} after ${r.cells}`); }
});
test('the light brings you there over the roads, in stages, with little work for a phone', async () => {
  const { createRoad } = await import('../../../web/sky/echo/quest_road.js'), { createNav } = await import('../../../web/sky/echo/nav.js');
  for (const [k, ids] of [['bellwater', ['bw_far', 'bw_shelf', 'bw_maple', 'bw_row', 'bw_marsh']], ['skerry', ['sk_pine2', 'sk_rime2', 'sk_cliff2', 'sk_dune3', 'sk_stones3']]]) for (const id of ids) {
    const C = await open(k), nav = createNav(C), to = C.homes.find(h => h.id === id), R = createRoad(C), o = {}, me = { ...C.start }; let i = 0, bits = 0, falls = 0, blind = 0;
    for (; i < 4000 && hypot(me.x - to.x, me.z - to.z) + abs(me.y - to.y) > 6; i++) {
      R.next(me, to, o, i / 12); while (R.busy) { R.work(0); bits++; } if (!o.found) { blind++; continue; }
      const d = hypot(o.x - me.x, o.z - me.z) || 1; me.x += (o.x - me.x) / d * .5; me.z += (o.z - me.z) / d * .5; const y = nav.floor(me.x, me.z, me.y + 1.1 /* a hop, as in quest_mark.test.mjs */); if (y < me.y - 3) falls++; if (y > -100) me.y = y;
    }
    assert.ok(i < 4000, `${id}: stops at ${[me.x, me.y, me.z].map(Math.round)}`); assert.equal(falls, 0, `${id}: over an edge`); assert.ok(blind < 40, `${id}: ${blind} steps without a road`); assert.ok(bits < 1500, `${id}: ${bits} pieces of work`);
  }
});
