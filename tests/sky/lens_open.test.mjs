// The game opens with the lens where it belongs: placed for the way you look, not for another way and then turned round.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCamera } from '../../web/sky/camera.js';
import { makeCourse } from '../../web/sky/places/isles.js';
const C = makeCourse({}), top = (x, z) => { let y = -1e9; for (const s of C.near(x, z)) if (s.kind === 'land' && s.sd(x, z) < -0.3) y = Math.max(y, s.top(x, z)); return y; };
const open = (x, z, yaw, first) => { const cam = createCamera(new T.PerspectiveCamera(50, 844 / 390, 0.2, 900)), p = { x, y: top(x, z), z, vx: 0, vy: 0, vz: 0, ground: true }; if (first) cam.yaw = yaw; cam.follow(p, 0.016, { C, snap: true }); cam.yaw = yaw; let least = cam.now.dist; for (let i = 0; i < 180; i++) { cam.follow(p, 1 / 60, { C }); least = Math.min(least, cam.now.dist); } return least; };

test('where nothing is behind you the lens is not close to you in the first seconds', () => {
  for (const [x, z, yaw] of [[-14.9, -4.6, -0.63], [28.4, 12.5, 1.6], [15.3, -11.7, -0.45]]) { assert.ok(open(x, z, yaw, true) > 6, `${x}, ${z}`); assert.ok(open(x, z, yaw, false) < 3, 'the other order was the fault'); }
});
test('main.js gives the direction before it places the lens', () => {
  const s = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'), at = s.indexOf('cam.follow({ ...at, ground: p.ground }, 0.016, { C, snap: true })'); assert.ok(at > 0); assert.match(s.slice(at - 260, at), /cam\.yaw = from\.yaw;/);
});
