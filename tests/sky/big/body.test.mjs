// The big lands, walked with the real body of the game (sim.js: 42 cm wide, it slides, stands on edges, stops at rails) behind the light of the road finder. These trips once ended with
// somebody standing still for ever: at rock that narrows, right above a ramp under the bridge, and at rails thinner than the steps the road finder looks at.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPlace, placeOf } from '../../../web/sky/courses.js';
import { createRoad } from '../../../web/sky/echo/quest_road.js';
import { createRace, newRunner } from '../../../web/sky/sim.js';
const { hypot, max } = Math;
for (const [land, trips] of [['skerry', [[-86, 0, -92, 'sk_pines'], [-60, 0, 55, 'sk_snow'], [-98, 0, -56, 'sk_rime'], [-108, 0, -112, 'sk_dunes']]], ['bellwater', [[122, 20, -172, 'bw_gorge'], [122, 20, -172, 'bw_marsh'], [-20, 8, -126, 'bw_bells']]]]) test(land + ': nobody gets stuck behind the light', async () => {
  const C = (await openPlace(placeOf(land))).makeCourse({ level: 2 }); C.late?.();
  for (const [x, y, z, key] of trips) {
    const to = C.areas.find(a => a.key === key), u = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [u], countdown: 0, course: C }), R = createRoad(C), o = {}, y0 = max(...C.near(x, z).filter(s => s.kind === 'land' && s.sd(x, z, y) < 0 && s.top(x, z) < y + 2).map(s => s.top(x, z)), y > 15 ? y : -9);
    Object.assign(u, { x, y: y0 + .1, z, last: { x, y: y0, z } }); W.t = 10; let t = 0, best = 1e9, since = 0, falls = 0, dead = false;
    for (; t < 60 * 240 && C.areaAt(u.x, u.z)?.key !== key; t++) {
      if (t % 6 === 0) { R.next(u, to, o, t / 60); while (R.busy) R.work(20); } const a = o.found ? o.x - u.x : 0, b = o.found ? o.z - u.z : 0, l = hypot(a, b) || 1; W.step({ me: { x: a / l, z: b / l, jump: o.found && o.y > u.y + .8 && l < 2.2 && t % 40 < 2 } });
      if (o.far < best - .5) { best = o.far; since = t; } if (u.dead > 0 && !dead) falls++; dead = u.dead > 0; assert.ok(t - since < 60 * 25, `${land} ${[x, z]} -> ${key}: stuck at ${[u.x, u.y, u.z].map(Math.round)}, ${Math.round(o.far)} m to go`);
    }
    assert.equal(C.areaAt(u.x, u.z)?.key, key, `${land} ${[x, z]} -> ${key}: at ${[u.x, u.y, u.z].map(Math.round)}`); assert.equal(falls, 0, `${land} -> ${key}: falls`);
  }
});
