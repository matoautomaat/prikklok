// THE LAST SCENE FOR WHO WATCHES: a friend beat it, you stand in the court, and you see its death with the same camera as your friend does (CAM.death in table.js). It only comes while you
// stand still; one step or one touch on the picture gives your own camera back, and it does not come again.
//   const L = createWatchLens({ me, cam, camera })   L.step(t, who, it)  once a picture, t: seconds of the scene, who: your friend, it: the boss   L.view  for cam.view, or null   L.stop()
import { COURT } from '../../places/skerry_court.js';
import { CAM, END } from './table.js';
const { sin, cos, atan2, hypot, min, max, sqrt } = Math, soft = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); }, KEYS = ['dist', 'side', 'up', 'pitch', 'fov', 'turn', 'look', 'on'];
const NEAR = 17, LATE = 6, WALK = 1.2; // metres from the middle of the court; not any more after so many seconds; metres a second that count as walking away
export function createWatchLens({ me, cam, camera }) {
  const o = {}, n = {}, A = { x: 0, y: 0, z: 0 }; let on = false, done = false, seen = -1;
  const stop = () => { if (on) { on = false; cam?.glide?.(.9); } done = true; }, view = { orbit: o, ease: 400, turn(l) { if (l?.lookX || l?.lookY) stop(); } };
  function shot(t, it) {
    const upright = (camera.aspect || 2) < .85, base = upright ? CAM.tall : CAM.base; for (const k of KEYS) n[k] = base[k] || 0;
    for (const s of CAM.death) { const k = soft((t - s.at) / s.time); if (k > 0) for (const q of KEYS) n[q] += ((upright ? q === 'side' ? s.side * .2 : q === 'fov' ? s.fov + 12 : q === 'dist' ? s.dist * 1.15 : s[q] : s[q]) - n[q]) * k; }
    const x = A.x + (it.x - A.x) * n.on, z = A.z + (it.z - A.z) * n.on, yaw = atan2(it.x - A.x, it.z - A.z) + n.turn, fx = sin(yaw), fz = cos(yaw), ax = x - fz * n.side - COURT.x, az = z + fx * n.side - COURT.z, R = COURT.ring - CAM.room, c = ax * ax + az * az - R * R, b = -(ax * fx + az * fz);
    const room = c < 0 ? (-b + sqrt(max(0, b * b - c))) / cos(n.pitch) : n.dist, dist = max(CAM.least, min(n.dist, room)); Object.assign(o, { x, y: A.y, z, yaw, pitch: max(.03, n.pitch) + min(.5, (n.dist - dist) * .17), dist, fov: n.fov, side: n.side, up: n.up, look: n.look, shift: 0, gaze: 0, room: 0 });
  }
  return { get view() { return on ? view : null; }, stop,
    step(t, who, it) {
      if (t < seen) done = false; if (seen < 0 || t < seen) Object.assign(A, { x: who?.x ?? me.x, y: it.y, z: who?.z ?? me.z }); seen = t; const walks = hypot(me.vx || 0, me.vz || 0) > WALK;
      if (on && (walks || t >= END.over)) return stop(); if (!on && !done && !walks && t < LATE && cam && hypot(me.x - COURT.x, me.z - COURT.z) < NEAR) { on = true; cam.glide(.5); } if (on) shot(t, it);
    },
    reset() { if (on) stop(); done = false; seen = -1; } };
}
