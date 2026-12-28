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
test('the light goes round a giant that sleeps, not through its bed; to the giant itself it does lead', async () => {
  const { createRoad } = await import('../../../web/sky/echo/quest_road.js'), { createNav } = await import('../../../web/sky/echo/nav.js'), C = await open('bellwater'), G = C.guards.find(g => g.id === 'croaker'), nav = createNav(C), S = C.start;
  const walk = (from, to, end) => { const R = createRoad(C), o = {}, me = { x: from[0], y: nav.floor(from[0], from[2], from[1] + 3), z: from[2] }; let near = 1e9, i = 0; for (; i < 4000 && hypot(me.x - to.x, me.z - to.z) > end; i++) { R.next(me, to, o, i / 12); while (R.busy) R.work(20); if (!o.found) continue; const d = hypot(o.x - me.x, o.z - me.z) || 1; me.x += (o.x - me.x) / d * .5; me.z += (o.z - me.z) / d * .5; const y = nav.floor(me.x, me.z, me.y + 1.1); if (y > -100) me.y = y; near = Math.min(near, hypot(me.x - G.x, me.z - G.z)); } return [i < 4000, near]; };
  for (const from of [[-152, 5, -105], [-198, 5.6, -88], [-165, 5, -104], [-205, 0, -50]]) { const [there, near] = walk(from, S, 6); assert.ok(there, `${from}: does not arrive`); assert.ok(near > 13, `${from}: ${near.toFixed(1)} m from its middle`); }
  assert.ok(walk([-152, 5, -105], G, 9)[0], 'to the giant');
});
test('there and back again: every home on both lands (only the ledge and the sand of the Bell Spire must be climbed)', async () => {
  const { createRoad } = await import('../../../web/sky/echo/quest_road.js'), { createNav } = await import('../../../web/sky/echo/nav.js');
  for (const k of ['bellwater', 'skerry']) { const C = await open(k), nav = createNav(C), S = C.start;
    for (const h of C.homes) if (!/^bw_spire/.test(h.id)) for (const [from, to, way] of [[S, h, 'there'], [h, S, 'back']]) {
      const R = createRoad(C), o = {}, me = { x: from.x, y: from.y, z: from.z }; let i = 0, m = 0; for (; i < 4000 && hypot(me.x - to.x, me.z - to.z) + abs(me.y - to.y) > 6; i++) { R.next(me, to, o, i / 12); while (R.busy) R.work(20); if (!o.found) continue; const d = hypot(o.x - me.x, o.z - me.z) || 1; me.x += (o.x - me.x) / d * .5; me.z += (o.z - me.z) / d * .5; m += .5; const y = nav.floor(me.x, me.z, me.y + 1.1); if (y > -100) me.y = y; }
      assert.ok(i < 4000, `${h.id} ${way}: stops at ${[me.x, me.y, me.z].map(Math.round)} after ${m} m`);
    } }
});
test('the mountain: only its valley has drawn roads, so to the other places the light goes straight there and not first round the valley', async () => {
  const { createRoad } = await import('../../../web/sky/echo/quest_road.js'), { createNav } = await import('../../../web/sky/echo/nav.js'), C = await open('peak'), nav = createNav(C), at = (x, z) => ({ x, y: nav.floor(x, z, 9), z });
  for (const [from, to, most] of [[[0, 52], [-4, -60], 200], [[0, 52], [-60, -14], 130], [[100, 20], [-4, -60], 190], [[-4, -60], [0, 52], 200], [[0, 52], [151, 7], 230], [[0, 52], [180, 42], 260]]) {
    const R = createRoad(C), o = {}, me = at(...from), end = at(...to); let i = 0, m = 0, bits = 0; for (; i < 4000 && hypot(me.x - end.x, me.z - end.z) + abs(me.y - end.y) > 6; i++) { R.next(me, end, o, i / 12); while (R.busy) { R.work(0); bits++; } if (!o.found) continue; const d = hypot(o.x - me.x, o.z - me.z) || 1; me.x += (o.x - me.x) / d * .5; me.z += (o.z - me.z) / d * .5; m += .5; const y = nav.floor(me.x, me.z, me.y + 1.1); if (y > -100) me.y = y; }
    assert.ok(i < 4000, `${from} -> ${to}: stops at ${[me.x, me.y, me.z].map(Math.round)} after ${m} m`); assert.ok(m < most, `${from} -> ${to}: ${m} m`); assert.ok(bits < 1500, `${bits} pieces of work`);
  }
});
test('no crack in the ground on any road', async () => {
  const { createNav } = await import('../../../web/sky/echo/nav.js');
  for (const k of ['bellwater', 'skerry']) { const C = await open(k), nav = createNav(C); for (const t of C.trails) for (let i = 1; i < t.pts.length; i++) { const [a, b] = [t.pts[i - 1], t.pts[i]], L = hypot(b[0] - a[0], b[2] - a[2]); let y = nav.floor(a[0], a[2], a[1] + 1.5), hole = -1; for (let d = 0; d <= L; d += .1) { const u = d / L, x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, f = nav.floor(x, z, y + 1.5); if (f < y - 3) { if (hole < 0) hole = d; if (d - hole > 2.5) { y = f; hole = -1; } } else { assert.ok(hole < 0, `${k}: ${(d - hole).toFixed(1)} m at ${[x, y, z].map(Math.round)}`); y = f; } } } }
});
test('past the end of a drawn road the way goes on to the goal: it never turns back and forth between the two', async () => {
  const { createWay } = await import('../../../web/sky/echo/guide.js'), C = await open('peak'), A = k => C.areas.find(a => a.key === k);
  const walk = (C, from, to) => { const way = createWay(C), o = {}, me = { ...from }; let i = 0; for (; i < 2500 && hypot(me.x - to.x, me.z - to.z) > 2; i++) { way.next(me, to, o); const x = o.x - me.x, z = o.z - me.z, l = hypot(x, z) || 1; me.x += x / l * .4; me.y = o.y; me.z += z / l * .4; } return i < 2500 ? '' : `${me.x.toFixed(1)},${me.z.toFixed(1)}`; };
  assert.equal(walk(C, A('e_fog'), A('east')), '', 'from the Fog Hollows to the middle of the valley it stops');
  const road = { trails: [{ pts: [[0, 0, 0], [40, 0, 0]] }] }; for (const to of [{ x: 90, y: 0, z: 0 }, { x: 60, y: 0, z: 45 }, { x: 40, y: 0, z: -30 }, { x: -50, y: 0, z: 10 }]) for (const x of [0, 20, 40]) assert.equal(walk(road, { x, y: 0, z: 3 }, to), '', `${x} -> ${to.x},${to.z}`);
});
