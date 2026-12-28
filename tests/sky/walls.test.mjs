// What stands behind the walls of the restaurant (web/sky/echo/walls.js). It may never leave out what you can see: from many places lines go out in every direction, not the ones walls.js uses itself, and whatever such a line reaches has to count as seen.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js'; import * as plan from '../../web/sky/places/resto_plan.js';
import { createWalls } from '../../web/sky/echo/walls.js'; import { roomsOf } from '../../web/sky/echo/resto_rooms.js'; import { createHoles } from '../../web/sky/echo/lighter.js';
const rooms = roomsOf(plan, plan.AT); let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, box = (p, r) => new THREE.Box3(new THREE.Vector3(...p).subScalar(r), new THREE.Vector3(...p).addScalar(r)), inside = (b, p) => [0, 1, 2].every(i => p[i] > b[i] && p[i] < b[i + 3]);
const spot = room => { const b = room.box; return [b[0] + .15 + rnd() * (b[3] - b[0] - .3), b[1] + 1.6 + rnd() * 2.6, b[2] + .15 + rnd() * (b[5] - b[2] - .3)]; };
test('what a straight line reaches is never left out, however small it is', () => {
  const L = createWalls(); let own = 0, out = 0, deep = 0;
  for (const room of rooms) for (let i = 0; i < 80; i++) { const e = spot(room); if (rooms.find(r => inside(r.box, e)) !== room) continue; assert.ok(L.look(rooms, new THREE.Vector3(...e)), room.name);
    for (let j = 0; j < 300; j++) { const a = rnd() * Math.PI * 2, u = rnd() * 1.6 - .8, d = [Math.sin(a) * Math.cos(u), Math.sin(u), Math.cos(a) * Math.cos(u)], P = s => e.map((v, k) => v + d[k] * s); let r = room, n = 0;
      for (;;) { const T = [0, 1, 2].map(k => ((d[k] > 0 ? r.box[k + 3] : r.box[k]) - e[k]) / d[k]), t = Math.min(...T); for (const f of [.3, .9]) { const from = n ? 0 : 0, s = from + (t - from) * f; if (s > .4 && inside(r.box, P(s))) { assert.ok(!L.hides(box(P(s), .03)), `${room.name}: ${P(s).map(v => v.toFixed(2))} seen from ${e.map(v => v.toFixed(2))} after ${n} holes`); own++; } }
        const h = r.holes.find(h => { const k = [0, 1, 2].find(k => h[k] === h[k + 3]), s = (h[k] - e[k]) / d[k]; if (!(s > 0) || Math.abs(s - t) > .02) return false; const w = P(s); return [0, 1, 2].every(q => q === k || w[q] > Math.min(h[q], h[q + 3]) && w[q] < Math.max(h[q], h[q + 3])); }); if (!h) break; n++; const to = rooms.find(q => q !== r && q.holes.includes(h)); if (!to) { for (const s of [t + 1, t + 12, t + 40]) assert.ok(!L.hides(box(P(s), .03)), `${room.name}: outside at ${P(s).map(v => v.toFixed(2))} from ${e.map(v => v.toFixed(2))}`); out++; break; } r = to; if (n > 1) deep++; if (n > 4) break; } } }
  assert.ok(own > 20000 && out > 3000 && deep > 100, `${own} ${out} ${deep}`);
});
test('it is worth it: far more goes than with the sight through each hole by itself, and wide things too', () => {
  const L = createWalls(), H = createHoles(); let mine = 0, old = 0, both = 0, all = 0; for (const room of rooms) for (let i = 0; i < 20; i++) { const e = new THREE.Vector3(...spot(room)); if (!L.look(rooms, e) || !H.look(rooms, e)) continue; for (let j = 0; j < 40; j++) { const b = box([rooms[0].box[0] - 6 + rnd() * 40, 2, 78 + rnd() * 34], 1.5); all++; const a = L.hides(b), c = !H.sees(b); mine += a; old += c; both += a || c; } }
  assert.ok(mine > old * 1.15 && both > old * 1.2, `${mine} against ${old}, together ${both} of ${all}`);
});
test('in the room you are in, right round you, or outside: everything counts', () => {
  const L = createWalls(), r = rooms[2].box, m = [0, 1, 2].map(k => (r[k] + r[k + 3]) / 2), e = new THREE.Vector3(...m); assert.ok(L.look(rooms, e)); assert.ok(!L.hides(box(m, .5))); assert.ok(!L.hides(new THREE.Box3(new THREE.Vector3(-60, -3, 40), new THREE.Vector3(60, 9, 140)))); assert.equal(L.look(rooms, new THREE.Vector3(60, 2, 0)), false); assert.ok(!L.hides(box(m, .5))); assert.equal(L.look(null, e), false);
});
