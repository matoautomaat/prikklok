// THE HUNDRED WICKS: the lens stays between the walls. Where there is no room behind you it stops at the stone, climbs, and looks a little ahead of you,
// so you never see the nothing round the hall. It runs after the camera of the fight and changes only this picture; the way the stick points stays the same.
//   keepIn(camera, at, half, you)   every picture
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const EDGE = .5, ALONG = 3.2, NEAR = .62, AHEAD = 1.5, LID = 6.6, /* never higher over the floor than the walls (7.2), or you look over them into the nothing: with a boss that was half the picture */ v = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
export function place(cam, at, half, you) { // -> { x, y, z, k } : where it stands, and how much was taken away (0..1)
  const dx = cam.x - you.x, dz = cam.z - you.z, dy = cam.y - you.y, was = Math.hypot(dx, dz), w = was * was || 1, Lx = half - EDGE - ALONG * dz * dz / w, Lz = half - EDGE - ALONG * dx * dx / w, /* looking along a wall it keeps off it, or that wall fills half the picture */ x = Math.max(at.x - Lx, Math.min(at.x + Lx, cam.x)), z = Math.max(at.z - Lz, Math.min(at.z + Lz, cam.z)), now = Math.hypot(x - you.x, z - you.z), all = Math.hypot(was, dy) * NEAR;
  const y = you.y + Math.max(dy, Math.sqrt(Math.max(0, all * all - now * now))), top = Math.max((at.y ?? you.y) + LID, you.y + 3);
  return { x, y: Math.min(y, top), z, k: Math.max(was > .01 ? Math.min(1, Math.hypot(cam.x - x, cam.z - z) / was) : 0, Math.min(1, Math.max(0, cam.y - top) / 3)) };
}
export function keepIn(camera, at, half, you) {
  const c = camera.position, o = place(c, at, half, you); if (!(o.k > 0)) return; const dx = you.x - c.x, dz = you.z - c.z, d = Math.hypot(dx, dz) || 1;
  c.set(o.x, o.y, o.z); v.set(you.x + dx / d * AHEAD * o.k, you.y + 1, you.z + dz / d * AHEAD * o.k); q.setFromRotationMatrix(m.lookAt(c, v, up)); const s = Math.min(1, o.k * 5); camera.quaternion.slerp(q, s * s * (3 - 2 * s)); camera.updateMatrixWorld();
}
// Once, when the doors open: the lens turns softly to them, as a finger would do it (what comes out is lookX). A finger of your own ends it at once.
export function createTurn() {
  let t = -1; const D = 2 * Math.PI, turn = a => a - D * Math.round(a / D);
  return { begin() { t = 0; }, get on() { return t >= 0; }, step(dt, yaw, to, yours, seen = .5) { /* seen: so far aside they are in the picture already, and it stays where it is */ if (t < 0) return 0; const left = turn(to - yaw); if (yours || t > 3 || Math.abs(left) < .02 || !t && Math.abs(left) < seen) /* right to the middle: upright there is little room beside two doors */ { t = -1; return 0; } t += dt; return -Math.sign(left) * Math.min(1.5, Math.abs(left) * 2.4, t * 3) * dt / .0046; } };
}
