// The treasure rocks of the home island hang so low that you walk under them: the lens stays under the rock with you. It used to climb through it, and you saw the lid of the chest and not yourself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { floorAt, newRunner } from '../../web/sky/sim.js';
import { createHillCamera } from '../../web/sky/echo/lens_hill.js';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';

const C = makeCourse({ level: 1 }), DT = 1 / 30, rocks = C.solids.filter(s => s.kind === 'land' && !s.face && s.h < 6 && s.x1 - s.x0 < 20);
const hidden = (p, q) => { for (let u = .05; u <= 1; u += .05) { const x = p.x + (q.x - p.x) * u, y = p.y + 1.1 + (q.y - p.y - 1.1) * u, z = p.z + (q.z - p.z) * u; for (const s of C.near(x, z)) if (!s.gone && s.kind === 'land') { const t = s.top(x, z); if (y < t && y > t - s.h && (s.face ? s.sd(x, z, y) : s.sd(x, z)) < 0) return true; } } return false; };
const make = (aspect, x, y, z, yaw) => { const eye = new THREE.PerspectiveCamera(64, aspect, .2, 500), cam = createHillCamera(eye), p = Object.assign(newRunner('me'), { x, y, z, vx: 0, vy: 0, vz: 0 }); p.ground = {}; cam.yaw = yaw; cam.follow(p, DT, { C, snap: true }); return { eye, cam, p }; };
for (const [name, aspect] of [['upright', 390 / 844], ['lying', 844 / 390]]) {
  test(`standing anywhere under a low rock, ${name}: you see yourself`, () => {
    let n = 0; for (const s of rocks) for (let x = s.x0 + .4; x < s.x1; x += .9) for (let z = s.z0 + .4; z < s.z1; z += .9) {
      if (s.sd(x, z) > -.2) continue; const roof = s.top(x, z) - s.h, y = floorAt(C, x, z, roof - 1); if (y < -900 || roof - y > 3.5 || roof - y < 1.2) continue;
      for (let a = 0; a < 4; a++) { const q = make(aspect, x, y, z, a * Math.PI / 2); for (let i = 0; i < 60; i++) q.cam.follow(q.p, DT, { C }); n++; assert.ok(!hidden(q.p, q.eye.position), `at ${x.toFixed(1)}, ${z.toFixed(1)} looking ${a * 90}`); }
    }
    assert.ok(n > 100, String(n));
  });
  test(`walking under the first treasure rock and back out, ${name}: no leap and never out of sight`, () => {
    const at = x => floorAt(C, x, 16, 1.5), q = make(aspect, 24, at(24), 16, Math.PI / 2), was = q.eye.position.clone(); let most = 0, lost = 0; // as far as the game lets you: at 30.3 the rock is on your head
    for (const [vx, end] of [[6, 30.2], [0, 1], [-6, 22]]) for (let i = 0; vx ? (end - q.p.x) * vx > 0 : i < 30; i++) { q.p.vx = vx; q.p.x += vx * DT; q.p.y = at(q.p.x); q.cam.follow(q.p, DT, { C }); most = Math.max(most, was.distanceTo(q.eye.position)); was.copy(q.eye.position); if (hidden(q.p, was)) lost++; }
    assert.ok(most < .8, `a leap of ${most.toFixed(2)} m in one picture`); assert.ok(lost <= 4, `${lost} pictures without you`);
  });
}
