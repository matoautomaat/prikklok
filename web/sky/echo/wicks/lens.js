// THE HUNDRED WICKS: the lens stays between the walls. Where there is no room behind you it stops at the stone, climbs, and looks a little ahead of you,
// so you never see the nothing round the hall. It runs after the camera of the fight and changes only this picture; the way the stick points stays the same.
//   keepIn(camera, at, half, you)   every picture
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const EDGE = .5, NEAR = .62, AHEAD = 1.5, v = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
export function place(cam, at, half, you) { // -> { x, y, z, k } : where it stands, and how much was taken away (0..1)
  const L = half - EDGE, x = Math.max(at.x - L, Math.min(at.x + L, cam.x)), z = Math.max(at.z - L, Math.min(at.z + L, cam.z)), dx = cam.x - you.x, dz = cam.z - you.z, dy = cam.y - you.y, was = Math.hypot(dx, dz), now = Math.hypot(x - you.x, z - you.z), all = Math.hypot(was, dy) * NEAR;
  return { x, y: you.y + Math.max(dy, Math.sqrt(Math.max(0, all * all - now * now))), z, k: was > .01 ? Math.min(1, Math.hypot(cam.x - x, cam.z - z) / was) : 0 };
}
export function keepIn(camera, at, half, you) {
  const c = camera.position, o = place(c, at, half, you); if (!(o.k > 0)) return; const dx = you.x - c.x, dz = you.z - c.z, d = Math.hypot(dx, dz) || 1;
  c.set(o.x, o.y, o.z); v.set(you.x + dx / d * AHEAD * o.k, you.y + 1, you.z + dz / d * AHEAD * o.k); q.setFromRotationMatrix(m.lookAt(c, v, up)); const s = Math.min(1, o.k * 5); camera.quaternion.slerp(q, s * s * (3 - 2 * s)); camera.updateMatrixWorld();
}
