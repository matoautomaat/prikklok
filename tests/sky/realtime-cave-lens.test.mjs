// The lens in the caves of the giants: with your back to the rock it stays low behind you and the giant stays in the picture.
// It used to climb until it looked down on your crown. node --test tests/sky/realtime-cave-lens.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse } from '../../web/sky/places/peak.js';
import { createCamera } from '../../web/sky/camera.js';
import { floorAt } from '../../web/sky/sim.js';
import { giantLens } from '../../web/sky/combat/view_giant_cam.js';
import { combatFraming, steer } from '../../web/sky/combat/framing.js';

const C = makeCourse({ level: 2 }); C.late?.(); const DT = 1 / 60, { sin, cos, atan2, hypot, PI, max, min, abs, exp } = Math;
function stand(id, a, aspect, through) {
  const g = C.guards.find(q => q.id === id), wall = C.walls.B; let at = null;
  for (let r = 3; r < 30; r += .5) { const x = g.x + sin(a) * r, z = g.z + cos(a) * r; if (wall.sd(x, z, g.y + 1) < .9 || abs(floorAt(C, x, z, g.y + 1.5) - g.y) > 1.5) break; at = { x, z, r }; }
  if (!at) return null;
  const near = min(5, at.r), e = { boss: true, x: at.x - sin(a) * near, y: g.y, z: at.z - cos(a) * near }, me = { x: at.x, y: floorAt(C, at.x, at.z, g.y + 1.5), z: at.z, vx: 0, vy: 0, vz: 0, ground: {}, yaw: 0 };
  const camera = new PerspectiveCamera(50, aspect, .2, 900), cam = createCamera(camera), lens = giantLens(camera, cam), view = combatFraming(), to = atan2(e.x - me.x, e.z - me.z); let spin = 0;
  cam.walls = [wall]; cam.yaw = to; cam.pitch = .3; cam.follow(me, DT, { C, snap: true, still: true }); cam.yaw = to;
  for (let i = 0; i < 240; i++) {
    const turn = steer({ e, me, yaw: cam.yaw, now: cam.now, fov: camera.fov, aspect, tight: true }); spin += (max(-3, min(3, turn * 4)) - spin) * (1 - exp(-8 * DT)); cam.yaw += spin * DT;
    lens.aim(view, DT, hypot(e.x - me.x, e.z - me.z), 5, false); view.through = through; cam.view = view; cam.follow(me, DT, { C, still: true });
  }
  camera.updateMatrixWorld(true); const v = new Vector3(e.x, e.y + 2.5, e.z).project(camera), m = new Vector3(me.x, me.y + 1, me.z).project(camera), inside = q => abs(q.x) < 1 && abs(q.y) < 1 && q.z < 1;
  return { pitch: cam.now.pitch, giant: inside(v), you: inside(m) };
}
for (const id of ['krakel', 'holle']) for (const [name, aspect] of [['upright', 390 / 844], ['lying', 844 / 390]]) test(`${id}, phone ${name}: all along the wall you and the giant are both in the picture`, () => {
  let n = 0; for (let k = 0; k < 24; k++) { const q = stand(id, k / 24 * PI * 2, aspect, true); if (!q) continue; n++; assert.ok(q.pitch < .9, `place ${k}: looks down from ${q.pitch.toFixed(2)}`); assert.ok(q.giant && q.you, 'place ' + k); }
  assert.ok(n > 15, n + ' places');
});
test('outside a giant fight the walls count as before', () => { assert.ok(stand('krakel', PI / 4, 390 / 844, false).pitch > 1); });
