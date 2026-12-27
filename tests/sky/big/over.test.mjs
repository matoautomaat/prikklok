// Nobody walks over the hedge and off the world without a jump. A dune or a meadow that ends against the hedge is a ramp over it, and hedge.test.mjs does not see that: the hedge is there, only lower than the ground.
// From 6, 14 and 24 m before the hedge outwards, in three directions, all round. Next to an opening (harbour, beach, sea) the hedge runs down to the ground: there it is open anyway.
import test from 'node:test'; import assert from 'node:assert/strict';
import { moor } from '../../../web/sky/places/wharf.js'; import { rimAt } from '../../../web/sky/places/rim.js'; import { createRace, newRunner } from '../../../web/sky/sim.js';
const { sin, cos, PI, max, hypot } = Math;
for (const land of ['skerry', 'bellwater']) test(`${land}: without a jump you do not get over the hedge and off the world`, async () => {
  const { makeCourse } = await import(`../../../web/sky/places/${land}.js`), C = makeCourse({ level: 1 }); C.late?.(); moor(C); const T = C.turtle, bad = []; let n = 0;
  const wall = deg => { const a = deg * PI / 180; for (let r = 60; r < 330; r += .5) if (rimAt(C, T.x + sin(a) * r, T.z + cos(a) * r) < 0) return r; return 0; };
  for (let i = 0; i < 360; i += 1.5) { const r = wall(i), a = i * PI / 180; if (!r || !wall(i - 3) || !wall(i + 3)) continue;
    for (const back of [6, 14, 24]) for (const turn of [-.6, 0, .6]) { const x = T.x + sin(a) * (r - back), z = T.z + cos(a) * (r - back); let y = -99; for (const q of C.near(x, z)) if (q.kind === 'land' && !q.gone && !q.ridge && !q.wall && q.sd(x, z) < 0) y = max(y, q.top(x, z)); if (y < -3) continue;
      const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false }; Object.assign(p, { x, y: y + .1, z, last: { x, y, z } }); for (let k = 0; k < 20; k++) W.step({ me: I }); if (!p.ground || hypot(p.x - x, p.z - z) > 1) continue; n++; let on = ''; I.x = sin(a + turn); I.z = cos(a + turn);
      for (let k = 0; k < 420; k++) { C.tend?.(p); W.step({ me: I }); if (p.ground?.name === 'rim') on ||= `${p.x.toFixed(0)},${p.z.toFixed(0)}`; if (p.y < -4 || p.dead > 0) { const at = Math.atan2(p.x - T.x, p.z - T.z) * 180 / PI; /* past the visible end of the hedge, at a beach, a bay or the harbour, you may step off */ if ([-6, -3, 0, 3, 6].every(d => wall(at + d))) bad.push(`${i} degrees, from ${x.toFixed(0)},${z.toFixed(0)} ${on ? 'over ' + on : 'before the hedge, at ' + p.x.toFixed(0) + ',' + p.z.toFixed(0)}`); break; } } } }
  assert.ok(n > 400, `${n} tries`); assert.deepEqual(bad, []);
});
// The ground itself: between the lawn and the hedge there was a ditch of up to six metres without a floor, on Ebbstone in the south, the north and beside Coral Beach. The hedge stood there, so no other test saw it.
for (const land of ['skerry', 'bellwater']) test(`${land}: the ground goes on to the hedge`, async () => {
  const { makeCourse } = await import(`../../../web/sky/places/${land}.js`), C = makeCourse({ level: 1 }); C.late?.(); moor(C); const T = C.turtle, bad = [];
  const wall = deg => { const a = deg * PI / 180; for (let r = 60; r < 330; r += .5) if (rimAt(C, T.x + sin(a) * r, T.z + cos(a) * r) < 0) return r; return 0; };
  for (let i = 0; i < 360; i++) { const s = sin(i * PI / 180), c = cos(i * PI / 180); let r = 60; for (; r < 330 && rimAt(C, T.x + s * r, T.z + c * r) >= 0; r += .25); if (r >= 330 || !wall(i - 3) || !wall(i + 3)) continue; let gap = 0; for (let q = r - 30; q < r; q += .25) if (!C.near(T.x + s * q, T.z + c * q).some(o => o.kind === 'land' && !o.gone && !o.ridge && o.sd(T.x + s * q, T.z + c * q) < 0)) gap += .25; if (gap > 1) bad.push(`${i} degrees: ${gap} m`); }
  assert.deepEqual(bad, []);
});
test('skerry: between the lawn, the hedge and Coral Beach there is ground, down into the sea', async () => { // the hedge ends there, so the two walks above let you go; here people walk
  const { makeCourse } = await import('../../../web/sky/places/skerry.js'), C = makeCourse({ level: 1 }); C.late?.(); moor(C); const bad = [];
  for (let z = 42; z <= 71; z++) for (let x = -32; x <= -21; x++) if (!C.near(x, z).some(o => o.kind === 'land' && !o.gone && !o.ridge && o.sd(x, z) < 0)) bad.push([x, z].join());
  assert.deepEqual(bad, []);
});
test('skerry: the white frost of the Rime Flats lies on ground, and no ice drifts against that shore', async () => { // white is what you walk onto; a patch hung over the edge and you fell through it
  const { makeCourse } = await import('../../../web/sky/places/skerry.js'), { drift } = await import('../../../web/sky/echo/skerry/northsea.js'), C = makeCourse({ level: 1 }); C.late?.(); moor(C); const bad = [], holds = (x, z) => C.near(x, z).some(o => o.kind === 'land' && !o.gone && !o.ridge && o.sd(x, z) < 0);
  const camps = C.homes.filter(h => h.area === 'rime'); assert.ok(camps.length > 1);
  for (const h of camps) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 2.2 + i * .62 : 0, s = i ? 1.55 : 2.7; /* the patches of echo/skerry/build.js, part 'rime' */ for (let k = 0; k < 24; k++) { const x = h.x + sin(a) * r + sin(k * PI / 12) * s, z = h.z + cos(a) * r + cos(k * PI / 12) * s; if (!holds(x, z)) bad.push([x.toFixed(1), z.toFixed(1)].join()); } }
  assert.deepEqual(bad, []); for (let x = -40; x <= 40; x += 4) for (let z = -290; z < -240; z += 2) if (!holds(x, z) && C.solids[0].sd(x, z) < 8 /* against the lawn: the back of the hedge nobody reaches */) assert.ok(drift(C.solids[0], x, z) < .5, `ice at ${x},${z}`);
});
