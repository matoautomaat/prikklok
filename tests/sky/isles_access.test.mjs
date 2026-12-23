import test from 'node:test';
import assert from 'node:assert/strict';
import { createRace, DT, newRunner } from '../../web/sky/sim.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { DECK, HOME } from '../../web/sky/echo/travel.js';

function walker() {
  const C = makeCourse({ level: 1 }), p = newRunner('me');
  const W = createRace({ course: C, runners: [p], countdown: 0 });
  function go(x, z, seconds, check) {
    for (let n = 0; n < seconds / DT; n++) {
      const dx = x - p.x, dz = z - p.z, r = Math.max(.6, Math.hypot(dx, dz));
      W.step({ me: { x: dx / r, z: dz / r } });
      assert(!p.dead && !p.falls);
      check?.(p);
    }
  }
  return { C, p, go };
}

test('the angled home ferry can be boarded and left on both sides of the stern light', () => {
  const { C, p, go } = walker();
  const { x, y, z, yaw } = HOME, s = Math.sin(yaw), c = Math.cos(yaw);
  const dock = C.more({ kind: 'box', x: x + s * 2.2, y, z: z + c * 2.2, hx: 1.55, hz: 2.9, h: .3, yaw, turns: true });
  const [floor] = DECK(HOME).map(q => C.more(q));
  const move = (along, side, seconds) => go(x + along * s + side * c, z + along * c - side * s, seconds);
  for (const side of [-.45, .45]) {
    Object.assign(p, newRunner('me'), { x: x + s, y: y + .1, z: z + c });
    move(4, side, 1.5);
    assert.equal(p.ground, dock);
    move(7, side, 2);
    assert.equal(p.ground, floor);
    assert(Math.abs(p.y - (y - .52)) < .01);
    move(3, side, 2);
    assert.equal(p.ground, dock);
  }
});

test('descending from the grass onto the Isles bridges and stairs keeps both feet grounded', () => {
  const { p, go } = walker();
  for (const [x, y, z, endX, endZ] of [
    [27, 1.4, -55, 22, -55],
    [66, 2.4, -9, 66, -5],
    [64, 9, -39, 64, -35],
    [57, 21, -72, 53, -72],
    [19.6, 6.6, -81, 15, -81],
  ]) {
    Object.assign(p, newRunner('me'), { x, y: y + .05, z });
    go(x, z, .25);
    assert(p.ground);
    go(endX, endZ, 1.4, q => assert(q.ground, 'airborne at ' + [q.x, q.y, q.z]));
    assert(Math.hypot(endX - p.x, endZ - p.z) < .1);
  }
});
