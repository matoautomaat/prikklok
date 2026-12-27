// The mossy hedge of a big land stands at its real edge: from the middle outwards you meet no hedge while there is still lawn, and at the edge it is there. node --test tests/sky/big/hedge.test.mjs
// Red here: the land or its shell has another size than places/rim_table.js knows. node tests/sky/tools/rim.cjs bellwater skerry, then node tests/echo/copy.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { moor } from '../../../web/sky/places/wharf.js'; import { rimAt } from '../../../web/sky/places/rim.js'; import { createRace, newRunner, DT } from '../../../web/sky/sim.js';
const { sin, cos, PI, max } = Math;
for (const [land, least] of [['bellwater', 210], ['skerry', 100]]) test(`${land}: the hedge stands at the real edge, all round`, async () => { // least: of 240 directions, how many end at the hedge (the rest: harbour, sea, ice bay)
  const { makeCourse } = await import(`../../../web/sky/places/${land}.js`), C = makeCourse({ level: 1 }); C.late?.(); moor(C); const T = C.turtle, early = [], loose = []; let hedge = 0;
  // the land without moss and without the Bell Spire, a rock of its own outside the rim (the bridge goes over the hedge: the second test). Where land lies over the hedge there is nothing to bump into
  const lawn = (x, z) => { let y = -99; for (const s of C.near(x, z)) if (s.kind === 'land' && !s.gone && !s.wall && s.name !== 'moss' && !/^spire/.test(s.name || '') && s.sd(x, z) < 0) y = max(y, s.top(x, z)); return y; };
  const hedgeTop = (x, z) => { let y = -99; for (const s of C.near(x, z)) if (s.name === 'rim' && s.sd(x, z) < 0) y = max(y, s.top(x, z)); return y; };
  for (let i = 0; i < 240; i++) { const a = (i + 0.5) * PI / 120, at = r => [T.x + sin(a) * r, T.z + cos(a) * r]; let edge = 0, wall = 0, foot = 0;
    for (let r = 0; r < 330; r += 0.5) { const [x, z] = at(r); const y = lawn(x, z), h = hedgeTop(x, z); if (y > -3 && y > h) edge = r; if (!wall && h > y && h > foot + 0.4 /* it stands up before you; from a dune you step onto it, and what is lower than 40 cm you step over, as at the bridge below */) { wall = r; assert.ok(rimAt(C, x, z) < 0.6, 'rimAt and the body agree'); } foot = max(y, h, -3); }
    if (!wall) continue; hedge++; const say = `${Math.round(a * 180 / PI)} degrees: hedge at ${wall}, lawn to ${edge}`; if (wall < edge - 3 && !(land === 'skerry' && a > 5.21 && a < 5.29) /* 299 to 303 degrees: the last bank of moss between the dunes and Coral Beach, which goes on behind it; four steps further you walk round it */) early.push(say); if (wall > edge + 14) loose.push(say); }
  assert.ok(!early.length, `a wall in the middle of the land, ${early.length} times: ${early.slice(0, 6).join('; ')}`); assert.ok(!loose.length, `a gap between land and hedge, ${loose.length} times: ${loose.slice(0, 6).join('; ')}`); assert.ok(hedge >= least, `a hedge in only ${hedge} of 240 directions`); console.log(`# ${land}: ${hedge} of 240 directions end at the hedge`);
});

test('bellwater: the bridge brings you over the hedge to the Bell Spire, and back', async () => {
  const { makeCourse } = await import('../../../web/sky/places/bellwater.js');
  for (const [from, to] of [[-33, 5], [5, -33]]) for (const x of [181, 181.8, 182.6]) { const C = makeCourse({ level: 1 }); C.late?.(); moor(C); const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false }, y = from < 0 ? 0.2 : 4.3, way = Math.sign(to - from);
    Object.assign(p, { x, y, z: from, last: { x, y, z: from } }); for (let i = 0; i < 20; i++) W.step({ me: I }); I.z = way; let t = 0, low = 99; for (; t < 12 && (p.z - to) * way < 0; t += DT) { C.tend?.(p); W.step({ me: I }); low = Math.min(low, p.y); }
    assert.ok(t < 8, `x ${x}, from ${from}: stuck at ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}`); assert.ok(low > -1, 'fell'); }
});
