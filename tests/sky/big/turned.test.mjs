// What is drawn turned must stand turned (turns: true): else you sink through the picture in one place and bump against nothing in another. Six huts, the stalls and the long plank bridge of Ebbstone were like that.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRunner, createRace } from '../../../web/sky/sim.js';
const course = async l => { const C = (await import(`../../../web/sky/places/${l}.js`)).makeCourse({ level: 1 }); C.late?.(); return C; };

test('no box of a big land is drawn turned and stands straight', async () => {
  for (const l of ['bellwater', 'skerry']) { const C = await course(l); assert.deepEqual(C.solids.filter(s => s.kind === 'box' && s.yaw && !s.turns && (Math.abs(Math.sin(2 * s.yaw)) > 1e-3 || s.hx !== s.hz && Math.abs(Math.sin(s.yaw)) > .5)).map(s => `${s.name || s.look} ${s.cx.toFixed(1)}, ${s.cz.toFixed(1)}`), [], l); }
});
test('the plank bridge of Ebbstone carries you from end to end, both ways', async () => {
  const C = await course('skerry'), s = C.solids.find(q => q.name === 'planks'), dx = Math.sin(s.yaw), dz = Math.cos(s.yaw), L = s.hz; assert.ok(L > 20);
  for (const e of [1, -1]) {
    const u = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [u], countdown: 0, course: C }), x = s.cx - e * dx * (L - 1.5), z = s.cz - e * dz * (L - 1.5), y = s.cy + .3; Object.assign(u, { x, y, z, last: { x, y, z } }); W.t = 10;
    let low = 99, far = -99; for (let i = 0; i < 1200 && far < L - 1; i++) { W.step({ me: { x: e * dx, z: e * dz, jump: false } }); low = Math.min(low, u.y); far = ((u.x - s.cx) * dx + (u.z - s.cz) * dz) * e; }
    assert.ok(far >= L - 1, `way ${e}: came to ${far.toFixed(1)} of ${L.toFixed(1)}`); assert.ok(low > s.cy - .05, `way ${e}: sank to ${low.toFixed(2)}, the planks are at ${s.cy}`);
  }
});
