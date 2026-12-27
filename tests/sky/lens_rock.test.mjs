// Walking close along the rock of the Peak: the lens keeps the angle you hold it at while there is room behind you. It used to climb over your head
// one frame in four, mostly with metres of free air straight behind you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/peak.js';
import { createRace, newRunner, DT } from '../../web/sky/sim.js';
import { createCamera } from '../../web/sky/camera.js';
import { hit } from '../../web/sky/lens.js';
import { overHills } from '../../web/sky/echo/lens_hill.js';

const C = makeCourse({ level: 1 }); C.late(); const { sin, cos, atan2, hypot, min } = Math, rock = C.walls.rock;
const starts = C.roads.up.flatMap(g => (g.walk || []).slice(0, -1).map((a, i) => [a, g.walk[i + 1]])).filter((_, i) => i % 9 === 0);
for (const [name, aspect] of [['lying', 844 / 390], ['upright', 390 / 844]]) test(`along the rock, ${name}: not over your head while there is room behind you, never in your neck and never in the rock`, () => {
  let n = 0, steep = 0, near = 9, inRock = 0; for (const [a, b] of starts) for (const off of [0, 0.45, -0.45]) {
    const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), way = atan2(b[0] - a[0], b[2] - a[2]) + off, hands = { me: { x: sin(way), z: cos(way), jump: false, slide: false } }; W.clock = 0; Object.assign(p, { x: a[0], y: a[1] + 0.1, z: a[2] });
    const lens = { position: { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } }, aspect, fov: 50, near: 0.2, lookAt() {}, updateProjectionMatrix() {} }, cam = createCamera(lens), follow = overHills(cam, lens); cam.yaw = way;
    for (let t = 0; t < 110; t++) { W.step(hands); W.ev.length = 0; if (p.dead > 0 || C.inside(p.x, p.y + 0.3, p.z)) break; cam.walls = rock.filter(s => s.cy > p.y - 2 && s.cy - s.h < p.y + 9); follow(p, DT, { C, snap: t === 0 }); if (t < 20) continue;
      const q = cam.now, e = lens.position; n++; near = min(near, hypot(e.x - p.x, e.y - p.y - 1.2, e.z - p.z)); for (const s of cam.walls) if (e.y < s.cy && e.y > s.cy - s.h && (s.face ? s.sd(e.x, e.z, e.y) : s.sd(e.x, e.z)) < 0.02) inRock++;
      if (q.pitch > 0.75) { const y = p.y + q.up; let room = 5; for (const s of cam.walls) if (s.cy > y + 0.1 && s.cy - s.h < y + 2) room = min(room, hit(s, p.x, p.z, -sin(q.yaw), -cos(q.yaw), room, 0.25, y, y + 0.6)); if (room > 2) steep++; } }
  }
  console.log(`# ${name}: ${n} pictures, over your head with room behind you ${(steep / n * 100).toFixed(1)}%, nearest ${near.toFixed(2)} m`);
  assert.ok(n > 5000, 'pictures: ' + n); assert.ok(steep / n < 0.03, `over your head with room behind you: ${(steep / n * 100).toFixed(1)}%`); assert.ok(near > 0.7, 'in your neck: ' + near.toFixed(2)); assert.equal(inRock, 0);
});
