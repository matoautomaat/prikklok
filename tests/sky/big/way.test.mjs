// The light that shows the way, from one region of a great land to another (land_wish.test.mjs does it from where you come in), with the real rules of moving.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPlace, placeOf } from '../../../web/sky/courses.js';
import { createRoad } from '../../../web/sky/echo/quest_road.js';
import { createNav } from '../../../web/sky/echo/nav.js';
import { createRace, newRunner, DT } from '../../../web/sky/sim.js';
import { poseCourse } from '../../../web/sky/kit.js';

for (const [land, a, b, late = 0] of [['skerry', 'sk_dunes', 'sk_pines'] /* here it once broke at the first step: near the goal while it was still on its way back to the road */, ['skerry', 'sk_lamp', 'sk_salt'], ['bellwater', 'bw_bells', 'bw_orchard'], ['bellwater', 'bw_spire', 'bw_wharf'], ['bellwater', 'bw_orchard', 'bw_bells', 6] /* a slow phone: the search gets little time, and the next stage is not there yet at the end of this one, high on the stairs */, ['skerry', 'sk_ebb', 'sk_salt', 6] /* no road yet: never straight on into the sea */]) test(`${land}: from ${a} to ${b}${late ? ', on a slow phone' : ''}`, async () => {
  const C = (await openPlace(placeOf(land))).makeCourse({ level: 0 }); C.late?.(); poseCourse(C, 0); const nav = createNav(C), from = C.areas.find(q => q.key === a), to = C.areas.find(q => q.key === b);
  let x = from.x, z = from.z, y = nav.floor(x, z, from.y + 3); for (let r = 2; !(y > from.y - 3) && r < 40; r += 2) for (let i = 0; i < 16 && !(y > from.y - 3); i++) { x = from.x + r * Math.cos(i * .3927); z = from.z + r * Math.sin(i * .3927); y = nav.floor(x, z, from.y + 3); } // the middle of a region may be water
  const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false }, R = createRoad(C), o = {}; Object.assign(p, { x, y: y + .05, z });
  let t = 0, n = 0, slow = 0, fell = false; const there = () => C.areaAt(p.x, p.z)?.key === b && Math.abs(p.y - to.y) < 9;
  for (; t < 260 && !there() && !fell; t += DT) { R.next(p, to, o, t); if (late) { if (!(n++ % late)) R.work(0); } else while (R.busy) R.work(20); const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz), l = d < .3 ? 1e9 : d; I.x = dx / l; I.z = dz / l; slow = d >= .3 && Math.hypot(p.x - x, p.z - z) < DT ? slow + DT : 0; I.jump = slow > .25 && slow < .5; if (slow > .8) slow = 0; x = p.x; z = p.z; W.step({ me: I }); W.ev.length = 0; fell = p.dead > 0 || p.y < -20; }
  assert.ok(there(), `${fell ? 'fell' : 'does not arrive'} at ${[p.x, p.y, p.z].map(Math.round)} after ${Math.round(t)} s`);
});
