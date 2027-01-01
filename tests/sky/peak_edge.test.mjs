// The Horned Gate, its camp and the yard of Ashyoke: nobody runs off the world there. From twelve places on the ground, a runner in 72 directions with the real rules. node --test tests/sky/peak_edge.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { createRace, newRunner } from '../../web/sky/sim.js'; import { moor } from '../../web/sky/places/wharf.js'; import { makeCourse } from '../../web/sky/places/peak.js'; import { homeCourse } from './bull_home.mjs'; // in the numbers of home: the lawn beside the camp is his lower town now
const { sin, cos, hypot, PI } = Math, LAND = makeCourse({ level: 1 }); LAND.late?.(); moor(LAND); const C = homeCourse(LAND);
const run = (x, z, dx, dz, n = 300, to = null) => { const u = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [u], countdown: 0, course: C }); Object.assign(u, { x, y: .2, z, last: { x, y: 0, z } }); W.t = 10; let l = [x, z];
  for (let i = 0; i < n; i++) { if (u.y > -.5) l = [u.x, u.z]; if (to) { const d = hypot(to[0] - u.x, to[1] - u.z); if (d < .6) return { there: true }; dx = (to[0] - u.x) / d; dz = (to[1] - u.z) / d; } W.step({ me: { x: dx, z: dz, jump: false } }); if (u.y < -2.5) return { off: l.map(v => +v.toFixed(1)) }; if (!to && hypot(u.x - x, u.z - z) > 26) break; } return {}; };
test('nobody runs off the world at the camp, the gate and the yard', () => {
  const bad = []; for (const [x, z] of [[-62, 28], [-61, 12], [-60, 20], [-57.5, 3.5], [-55, 24.5], [-54.5, 19.5], [-67, -8], [-58, -10], [-66, -22], [-47, 31], [-46, 36], [-47, 14]]) for (let k = 0; k < 72; k++) { const a = k * PI / 36, { off } = run(x, z, sin(a), cos(a)); if (off && off[0] < -44) bad.push(`${x},${z} at ${k * 5}: ${off}`); }
  assert.deepEqual(bad, []);
});
test('the way into the camp stays wide', () => { for (let z = 23; z < 26.5; z += .5) assert.ok(run(-47.5, z, 0, 0, 300, [-57, z]).there, `in at ${z}`); });
// From the lawn along the whole camp, gate and yard: every 1.5 m, 24 directions. Only from where somebody can stand still on the grass; behind the low stakes (x under -48.5) you do not come without two jumps.
test('nobody runs off the lawn beside the camp, the gate and the yard', () => {
  const bad = []; let n = 0; for (let x = -48.5; x <= -44; x += 1.5) for (let z = -28; z <= 36; z += 2) { const u = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [u], countdown: 0, course: C }); Object.assign(u, { x, y: .2, z, last: { x, y: 0, z } }); W.t = 10; for (let i = 0; i < 25; i++) W.step({ me: { x: 0, z: 0, jump: false } }); if (!u.ground || hypot(u.x - x, u.z - z) > .3 || u.y > .5 || u.y < -.4) continue;
    for (let k = 0; k < 24; k++) { n++; const a = k * PI / 12, { off } = run(x, z, sin(a), cos(a)); if (off && off[0] < -42) bad.push(`${x},${z} at ${k * 15}: ${off}`); } }
  assert.ok(n > 2000, n); assert.deepEqual(bad, []);
});
