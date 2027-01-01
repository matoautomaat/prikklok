// The big lands: the wish "go and see a place you have never been" (echo/guide.js) brings you to every region from every other one, on ground all the way: never over an edge into the
// sea, never against a ridge. In a great land (C.big) the light looks for its road over the ground as it is (main.js: road); on the mountain it follows the drawn roads.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openPlace, placeOf } from '../../../web/sky/courses.js';
import { createWay } from '../../../web/sky/echo/guide.js';
import { createRoad } from '../../../web/sky/echo/quest_road.js';
import { createNav } from '../../../web/sky/echo/nav.js';
const { hypot, abs, sin, cos } = Math, HAND = ['peak', 'under', 'bw_spire']; // the giants' own ground opens step by step; the Bell Spire is climbed
for (const k of ['skerry', 'bellwater', 'peak']) test(k + ': to every region from every other one', async () => {
  const C = (await openPlace(placeOf(k))).makeCourse({ level: 2 }); C.late?.(); const nav = createNav(C), A = C.areas.filter(a => !HAND.includes(a.key)), bad = []; assert.ok(A.length > 2);
  const beside = a => { for (const up of [3, 9]) for (let r = 0; r < 60; r += 1.5) for (let q = 0; q < 12; q++) { const x = a.x + sin(q / 12 * 6.283) * r, z = a.z + cos(q / 12 * 6.283) * r, y = nav.floor(x, z, a.y + up); if (y > -2 && abs(y - a.y) < 9 && [0, 1, 2, 3, 4, 5, 6, 7].every(d => nav.free(x + sin(d * .785) * 3, y + .8, z + cos(d * .785) * 3, .3, { r: .3, h: 1.6, wet: true }))) return { ...a, x, y, z }; } return a; }; // the middle of a region can be a lighthouse, a wreck or a lake
  for (const to of A) for (const from of [{ key: 'start', ...C.start }, ...A]) { if (from.key === to.key) continue; const mid = nav.floor(to.x, to.z, to.y + 3), stand = nav.free(to.x, mid + .8, to.z, .44, { r: .44, h: 1.6, wet: true }); /* the middle of the dunes lies inside a ridge: there it is enough to come into the region, as in the game */ const R = C.big ? createRoad(C) : createWay(C), o = {}, me = beside(from); let i = 0, over = false;
    for (; i < 5000 && !(C.areaAt(me.x, me.z)?.key === to.key && (!C.big || !stand || hypot(me.x - to.x, me.z - to.z) < Math.max(4, to.r * .4) && abs(me.y - to.y) < 9)); i++) {
      R.next(me, to, o, i / 12); while (R.busy) R.work(20); if (C.big && !o.found) continue; const x = o.x - me.x, z = o.z - me.z, l = hypot(x, z) || 1; me.x += x / l * .5; me.z += z / l * .5; const y = nav.floor(me.x, me.z, me.y + 1.1); if (y < -50) { over = true; break; } me.y = y; }
    if (over || i >= 5000) bad.push(`${from.key} -> ${to.key}: ${over ? 'over an edge at' : 'does not arrive,'} ${[me.x, me.y, me.z].map(Math.round)}`); }
  assert.equal(bad.length, 0, bad.length + ' ways\n' + bad.slice(0, 40).join('\n'));
});
test('and the game asks that road for a wish, too', () => { const s = readFileSync(new URL('../../../web/sky/main.js', import.meta.url), 'utf8'); assert.match(s, /const road = L => \{ if \(L === wish && !C\.big\) return way\.next/); });
