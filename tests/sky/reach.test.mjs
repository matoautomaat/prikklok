// WOLKENTUIN: a simple phone sees further while there is room, and company does not pull the lens closer. node --test tests/sky/reach.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createReach, far, ROOM } from '../../web/sky/echo/reach.js';
import { createCamera, turn } from '../../web/sky/camera.js';
import { beside } from '../../web/sky/echo/reach.js';
import { DT } from '../../web/sky/sim.js';

const LOW = { dpr: 1.6, tiny: .022, far: .8, near: 0, sees: 150 }, light = { calls: 55, triangles: 80000 }, run = (R, s, o, dt = 1 / 30) => { let k = 0; for (let i = 0; i < s / dt; i++) k = R.step(dt, typeof o === 'function' ? o(R.k) : o); return k; };
test('with room it goes all the way in some seconds, softly', () => {
  const R = createReach(); let last = 0; for (let i = 0; i < 300; i++) { const k = R.step(1 / 30, light); assert.ok(k - last < .01); last = k; } assert.equal(last, 1);
  assert.equal(far(LOW, 0), LOW); const f = far(LOW, 1); assert.ok(f.tiny < LOW.tiny * .6 && f.sees >= 200 && f.far === LOW.far, 'further off, in the same light form');
});
test('over either budget it steps back softly, and in between it stays', () => {
  for (const o of [{ calls: 95, triangles: 80000 }, { calls: 50, triangles: 140000 }]) { const R = createReach(); run(R, 10, light); const k = R.step(1 / 30, o); assert.ok(k < 1 && k > .95); assert.equal(run(R, 3, o), 0); }
  const R = createReach(); run(R, 3, light); const k = R.k; assert.equal(run(R, 20, { calls: 87, triangles: 115000 }), k);
});
test('it does not sway when what it brings is itself too much', () => {
  const R = createReach(); let turns = 0, up = true, last = 0; for (let i = 0; i < 30 * 120; i++) { const k = R.step(1 / 30, { calls: 60 + 40 * R.k, triangles: 80000 }); if (k !== last && k > last !== up) { up = k > last; turns++; } last = k; assert.ok(60 + 40 * k < ROOM.calls[1] + 2); } assert.ok(turns <= 14, 'turned ' + turns);
});
test('a fight, a film and a phone that has trouble get the room back', () => {
  const R = createReach(); run(R, 10, light); assert.equal(run(R, 1, { ...light, on: false }), 0); run(R, 10, light); R.strain(.88); assert.ok(R.k <= .5); const k = R.k; assert.equal(run(R, 50, light), k, 'left alone for a while'); assert.ok(run(R, 20, light) > k);
  R.strain(.72); assert.equal(run(R, 100, light), 0, 'nothing for a phone that is on its last step'); R.ease(.82); assert.equal(run(R, 100, light), 1);
});
test('company beside you: the lens stays as far off as without', () => {
  const lens = () => ({ position: { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } }, aspect: 844 / 390, fov: 50, near: .2, lookAt() {}, updateProjectionMatrix() {} }), C = { open: true, near: () => [] };
  const off = (near, zoom = 1) => { const c = lens(), k = createCamera(c), p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: {} }; k.zoom = zoom; k.follow(p, DT, { snap: true, C }); for (let i = 0; i < 600; i++) { beside(k, p, DT, near, { C }); k.follow(p, DT, { C }); } if (near) { const b = Math.abs(turn(Math.atan2(near.x, near.z) - k.yaw)); assert.ok(b > .6 && b < 1.6, 'next to you, in sight: ' + b); } return Math.hypot(c.position.x, c.position.y - 1.2, c.position.z); };
  for (const zoom of [1, 1.3]) { const alone = off(null, zoom); for (const a of [0, 1.5, 3]) { const d = off({ x: 1.6 * Math.sin(a), z: 1.6 * Math.cos(a) }, zoom); assert.ok(Math.abs(d - alone) < .15, `${d.toFixed(2)} beside, ${alone.toFixed(2)} alone`); } }
});
