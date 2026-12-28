// Ebbstone Coast: the three small climbs. One jump for each step, the chest lies on the last one, nothing stands on a way, and no stretch of the round is empty for long.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/skerry.js';
import { CLIMBS } from '../../web/sky/places/skerry_climb.js';
import { ROOM } from '../../web/sky/places/discover.js';
import { WAYS, SPOKES, WALLS } from '../../web/sky/places/skerry_plan.js';
import { LANDS } from '../../web/sky/echo/rules/lands.js';
import { newRunner, createRace, DT } from '../../web/sky/sim.js';
const C = makeCourse(), { hypot, sign } = Math;

test('every climb goes up with one jump a step, and the chest stands on top', () => {
  for (const { id, steps } of CLIMBS) {
    const f = C.finds.find(q => q.id === id), [lx, lz, , lh] = steps[steps.length - 1]; assert.equal(f.kind, 'chest'); assert.ok(hypot(f.x - lx, f.z - lz) < .01 && Math.abs(f.y - C.ground(lx, lz) - lh) < .1, id); assert.ok(LANDS.skerry.FINDS.some(q => q.id === id), 'the service knows it');
    const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.online = true; const [x0, z0] = steps[0], [x1, z1] = steps[1], d0 = hypot(x1 - x0, z1 - z0), a = x0 - (x1 - x0) / d0 * 3, b = z0 - (z1 - z0) / d0 * 3; Object.assign(p, { x: a, y: C.ground(a, b) + .05, z: b });
    for (let i = 0; i < 20; i++) W.step({ me: { x: 0, z: 0 } });
    for (const [x, z, r, h] of steps) { const top = C.ground(x, z) + h; let jumps = 0, up = false, n = 0;
      for (; n < 5 / DT; n++) { const dx = x - p.x, dz = z - p.z, d = hypot(dx, dz) || 1; if (p.ground && Math.abs(p.y - top) < .1 && d < .35) break; const jump = !!p.ground && p.y < top - .3 && d < r + 1.6 && !up; if (jump) jumps++; up = jump; const m = d < .2 ? 0 : 1; W.step({ me: { x: dx / d * m, z: dz / d * m, jump } }); }
      assert.ok(n < 5 / DT, `${id}: onto ${x} ${z}, ${h} m; he is at ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)}`); assert.equal(jumps, 1, `${id} ${x}`); }
  }
});
test('no step stands on a way, by an animal home or against a ridge', () => {
  for (const { id, steps } of CLIMBS) for (const [x, z, r] of steps) {
    for (const w of [...Object.values(WAYS), ...Object.values(SPOKES)]) for (let i = 1; i < w.length; i++) for (let t = 0; t <= 1; t += .1) assert.ok(hypot(w[i - 1][0] + (w[i][0] - w[i - 1][0]) * t - x, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * t - z) > r + 2.5, id);
    for (const h of C.homes) assert.ok(hypot(h.x - x, h.z - z) > h.r + r + 6, `${id} ${h.id}`); for (const q of C.ridges) assert.ok(q.sd(x, z) > r, `${id} ${q.name}`);
  }
});
test('on the great round there is something to see or do at most every twelve seconds, within 16 m of its edge and not behind a ridge', () => {
  const T = [...C.homes, ...C.finds, ...C.discover.map(q => ({ x: q.x, z: q.z, wide: ROOM[q.kind] * .7 })), ...C.guards, { x: -60, z: 55, wide: 14 } /* the party */, { x: -83, z: -222, wide: 14 } /* the palace */, { x: 160.8, z: 28.6 }].map(q => [q.x, q.z, 16 + (q.wide || 0)]), o = (a, b, c, d, x, z) => sign((c - a) * (z - b) - (d - b) * (x - a));
  const cut = (a, b, c, d, [e, f], [g, h]) => o(a, b, c, d, e, f) !== o(a, b, c, d, g, h) && o(e, f, g, h, a, b) !== o(e, f, g, h, c, d), hidden = (x, z, a, b) => WALLS.some(w => w.pts.some((p, i) => i && cut(x, z, a, b, w.pts[i - 1], p)));
  let s = 0, last = 0, worst = [0]; for (const w of Object.values(WAYS)) for (let i = 1; i < w.length; i++) { const [a, b] = w[i - 1], [c, d] = w[i], L = hypot(c - a, d - b); for (let k = 0; k < L; k++) { const x = a + (c - a) * k / L, z = b + (d - b) * k / L; if (T.some(([e, f, r]) => hypot(e - x, f - z) < r && !hidden(x, z, e, f))) { if (s - last > worst[0]) worst = [s - last, x, z]; last = s; } s++; } }
  assert.ok(worst[0] / 7 <= 12, `${(worst[0] / 7).toFixed(1)} s with nothing, up to ${worst.slice(1).map(Math.round)}`);
});
