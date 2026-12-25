// Upright on a phone, with your back to a bank or a hill of the home island: the glass is never filled with the land, and the lens is never in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { floorAt, newRunner } from '../../web/sky/sim.js';
import { createHillCamera as createCamera } from '../../web/sky/echo/lens_hill.js';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';

const C = makeCourse({ level: 1 }), DT = 1 / 30;
const land = (x, y, z) => C.near(x, z).some(s => { if (s.gone || s.kind !== 'land') return false; const t = s.top(x, z); return y < t && y > t - s.h && (s.face ? s.sd(x, z, y) : s.sd(x, z)) < 0; });
function glass(cam3) { // which part of it is land within 1.2 m
  let hit = 0, n = 0; const q = cam3.position; for (let u = -0.9; u <= 0.91; u += 0.3) for (let v = -0.9; v <= 0.91; v += 0.3) { n++; const d = new THREE.Vector3(u, v, 0.5).unproject(cam3).sub(q).normalize(); for (let k = 0.1; k <= 1.2; k += 0.1) if (land(q.x + d.x * k, q.y + d.y * k, q.z + d.z * k)) { hit++; break; } } return hit / n;
}
function stand(x, z, yaw, aspect) {
  const cam3 = new THREE.PerspectiveCamera(64, aspect, 0.2, 500), cam = createCamera(cam3), y = floorAt(C, x, z, 4), p = Object.assign(newRunner('me'), { x, y, z, vx: 0, vy: 0, vz: 0 }); p.ground = {}; cam.yaw = yaw;
  cam.follow(p, DT, { C, snap: true }); return { cam, cam3, p, run(s) { for (let i = 0; i < s / DT; i++) cam.follow(p, DT, { C }); cam3.updateMatrixWorld(); } };
}
for (const [name, aspect] of [['upright', 390 / 844], ['lying', 844 / 390]]) test(`standing anywhere on the home island, ${name}: no lens in the hill`, () => {
  const spots = [[12.1, 14.6]]; for (let x = -30; x <= 30; x += 5) for (let z = -10; z <= 45; z += 5) if (floorAt(C, x + 0.3, z + 0.4, 4) > -3) spots.push([x + 0.3, z + 0.4]);
  for (const [x, z] of spots) for (let a = 0; a < 8; a++) { const s = stand(x, z, a * Math.PI / 4, aspect), at = `at ${x}, ${z} looking ${a * 45}`, q = s.cam3.position; s.run(3); assert.ok(!land(q.x, q.y, q.z), 'the lens is in the land ' + at); assert.ok(glass(s.cam3) < 0.3, `${Math.round(glass(s.cam3) * 100)}% of the glass is land ${at}`); }
});
test('while your thumb turns the view it stays yours: it only eases round afterwards', () => {
  const s = stand(12.1, 14.6, Math.PI / 2, 390 / 844); s.cam.follow(s.p, DT, { C, lookX: 1 }); const yaw = s.cam.yaw; s.run(0.9); assert.equal(s.cam.yaw, yaw); s.run(3); assert.notEqual(s.cam.yaw, yaw);
  const free = stand(1, 13, 0, 390 / 844); free.run(3); assert.equal(free.cam.yaw, 0, 'with room behind you nothing turns');
});
