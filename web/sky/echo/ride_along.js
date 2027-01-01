// WOLKENTUIN: who walks with you rides with you. The princess (guest.js, or Eira in her quest) gets on behind you with the same tap and gets off with you; the
// snowman sits on the neck of your animal, before you. Who asks for a place while you ride gets it; for a second princess there is none, she floats beside you.
// ride_two.js is how she sits. Nothing here is kept and nothing is sent.
//   const A = createAlong({ ride, C, p })     A.want(B, q) -> true: she sits here now, q { x, y, z, yaw } follows her; false: she is her own again, q is where
//   A.place(dt, c)  after your own figure c is drawn      A.let(B)  at once her own      A.has(B)      A.stop()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { floorAt } from '../sim.js';
import { DOWN, UP, createTwo } from './ride_two.js';

const { hypot, sin, cos, min, max, PI, exp } = Math, Y = new THREE.Vector3(0, 1, 0), LAP = 0.64, NECK = [0, 0.02, 0.4], NEAR = 9; // the snowman so much smaller while he sits there, and where: up and ahead of your seat, metres
export function createAlong({ ride, C, p }) {
  const two = createTwo(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), from = new THREE.Vector3(); let her = null, pal = null, me = null; // { B, k, down, at }
  const still = () => ride.on && ride.sit.fitted;
  function ground(side) { // a place to stand beside the animal, on her side of it
    const y0 = p.y, a = p.yaw; for (const r of [0.95, 1.25, 0.6]) for (const h of [PI / 2, PI / 2 + 0.7, -PI / 2, PI]) { const x = p.x + sin(a + h * side) * r, z = p.z + cos(a + h * side) * r, y = floorAt(C, x, z, y0 + 0.6); if (y > -1e8 && Math.abs(y - y0) < 0.8) return { x, y, z, yaw: a }; } return { x: p.x, y: y0, z: p.z, yaw: a };
  }
  const is = (o, B) => !!o && o.B === B;
  function free(o) { if (o === her) { two.off(); her = null; if (me && !me.before) me.umb.visible = true; } else { o.B.root.scale.setScalar(1); o.B.root.rotation.x = o.B.root.rotation.z = 0; pal = null; } }
  const A = {
    two, has: B => is(her, B) || is(pal, B), get her() { return her?.B ?? null; },
    want(B, to) {
      let o = is(her, B) ? her : is(pal, B) ? pal : null;
      if (!o) { if (!still() || !me) return false; const P = B.P, near = hypot(to.x - p.x, to.z - p.z) < NEAR && Math.abs(to.y - p.y) < 5; o = { B, k: near ? 0 : 1, down: false, over: false };
        if (P) { if (her || P.cradle || P.taken) return false; B.float?.(false); if (!near) P.x = p.x, P.y = p.y, P.z = p.z; two.take(me, P, ride, ride.kind); her = o; two.k = o.k; } else { if (pal) return false; B.float?.(true); from.set(to.x, to.y, to.z); pal = o; } }
      if (o.over) { const g = o.at || ground(1); to.x = g.x; to.y = g.y; to.z = g.z; to.yaw = g.yaw; free(o); if (!B.P) B.float?.(false); return false; }
      const r = B.root.position; to.x = r.x; to.y = r.y; to.z = r.z; to.yaw = B.P ? B.P.yaw : p.yaw; return true;
    },
    let(B) { const o = is(her, B) ? her : is(pal, B) ? pal : null; if (o) free(o); },
    place(dt, c) {
      me = c; if (her) {
        const o = her; if (!o.down && !still()) { o.down = true; o.at = ground(1); two.down(o.at); } o.k = o.down ? max(0, o.k - dt / DOWN) : min(1, o.k + dt / UP); two.k = o.k; two.place(dt); if (o.down && o.k <= 0) { o.over = true; o.B.P.cradle = null; }
        const P = o.B.P; o.B.root.position.set(P.x, o.over ? o.at.y : two.cradle.y - 0.86 * P.size, P.z); o.B.root.rotation.y = o.B.yaw = P.yaw; if (o.over) { P.born = P.fresh = true; P.hy = undefined; P.set(o.at.x, o.at.y, o.at.z, o.at.yaw); P.play('idle'); }
        if (!c.before) c.umb.visible = !c.mounted && (o.over || !(o.k > 0.4) || c.open > 0.02); // the closed umbrella on your back would stand between you; on an animal there is none at all
      }
      if (pal) {
        const o = pal, R = o.B.root, S = ride.sit; if (!o.down && !still()) { o.down = true; o.at = ground(-1); from.set(o.at.x, o.at.y, o.at.z); } o.k = o.down ? max(0, o.k - dt / DOWN) : min(1, o.k + dt / UP); const k = o.k * o.k * (3 - 2 * o.k), s = 1 + (LAP - 1) * k;
        if (still()) { q.setFromAxisAngle(Y, c.root.rotation.y).multiply(S.lie); v.set(NECK[0], NECK[1] - S.up - S.lift, S.kind === 'cross' || S.kind === 'side' ? 0.46 : NECK[2]).applyQuaternion(q); (o.to ||= new THREE.Vector3()).setFromMatrixPosition(c.bones.hips.matrixWorld).add(v); (o.q ||= new THREE.Quaternion()).copy(q); } else if (!o.to) { o.over = true; return; }
        v.copy(from).lerp(o.to, k); v.y += sin(PI * k) * 0.5; e.setFromQuaternion(o.q, 'YXZ'); o.B.place(v.x, v.y, v.z, c.root.rotation.y); R.scale.setScalar(s); R.rotation.x = e.x * k; R.rotation.z = e.z * k; if (o.down && o.k <= 0) o.over = true;
      }
    },
    stop() { if (her) free(her); if (pal) free(pal); },
  }; return A;
}
