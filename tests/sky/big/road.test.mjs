// The big lands: the light that shows the way (echo/quest_road.js) knows the road, also over the narrow ledges of the gorge and the hanging bridge, and right across Ebbstone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPlace, placeOf } from '../../../web/sky/courses.js';
import { seek } from '../../../web/sky/echo/quest_road.js';

const open = async k => (await openPlace(placeOf(k))).makeCourse({ level: 2 }), find = (C, a, b) => { const j = seek(C, { x: a[0], y: a[1], z: a[2] }, { x: b[0], y: b[1], z: b[2] }); let r; while (!(r = j.next()).done); return r.value; };
test('Bellwater: up the two ledges, onto the shelf, over the hanging bridge', async () => {
  const C = await open('bellwater'), W = [[133.4, 8, -153], [133.4, 14, -184], [137.8, 20, -156], [148, 20, -170], [100, 20, -172]];
  for (let i = 1; i < W.length; i++) { const r = find(C, W[i - 1], W[i]); assert.ok(r.there, `${W[i - 1]} -> ${W[i]}: ends at ${r.path.at(-1)}`); assert.ok(r.cells < 2000, `${r.cells} cells`); }
});
test('Ebbstone: from the ship to every second home of its animals', async () => {
  const C = await open('skerry'), S = C.start; for (const h of C.homes.filter((q, i) => i % 2 === 0)) { const r = find(C, [S.x, S.y, S.z], [h.x, h.y, h.z]); assert.ok(r.there, `${h.id}: ends at ${r.path.at(-1)} after ${r.cells}`); }
});
