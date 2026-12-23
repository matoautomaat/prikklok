// ECHO ISLES: somebody comes along with you. The lens leaves its place behind you, looks her in the face while she greets, drifts a
// little, and is back before five seconds are over. It is nothing but a blend from and to the follow camera, so it starts and ends in it.
//   createJoinFilm(lens) -> { play({ x, y, z, yaw }, from), playing, stop() }     lens: { take(f(camera, dt)), release() }; from: where you stand
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

export const LONG = 4.6; // seconds, all of it
const IN = 1.0, OUT = 1.0, ease = k => k * k * k * (k * (k * 6 - 15) + 10), clamp = x => (x < 0 ? 0 : x > 1 ? 1 : x);
export const share = (t, long = LONG) => ease(clamp(t / IN)) * ease(clamp((long - t) / OUT)); // how much of the picture is the film's

export function createJoinFilm(lens) {
  const at = new THREE.Vector3(), eye = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); let on = false, T = 0;
  function stop() { if (!on) return; on = false; lens?.release?.(); }
  return {
    get playing() { return on; }, stop,
    play(who, from, { long = LONG, way = null } = {}) { // way(t, to, who, at, eye) -> fov: another path for the lens (king.js)
      if (!lens?.take || on) return false; on = true; T = 0; const to = Math.atan2(from.x - who.x, from.z - who.z); // her face is turned to you: the lens hangs beside that line, never behind you
      lens.take((camera, dt) => {
        T += dt; const k = share(T, long); if (T >= long) { camera.updateMatrixWorld(); return stop(); }
        const a = to + 0.80 - 0.09 * T, d = 2.15 - 0.09 * T; at.set(who.x, who.y + 1.28, who.z); eye.set(who.x + Math.sin(a) * d, who.y + 1.42, who.z + Math.cos(a) * d); q.setFromRotationMatrix(m.lookAt(eye, at, up));
        const wide = way ? way(T, to, who, at, eye) : 38; if (way) q.setFromRotationMatrix(m.lookAt(eye, at, up));
        camera.position.lerp(eye, k); camera.quaternion.slerp(q, k); const f = camera.fov; camera.fov += (wide - f) * k; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); camera.fov = f;
      });
      return true;
    },
  };
}
