// WOLKENTUIN: riding, how you sit. The legs go round the back that ride_fit.js measured, the hands hold on in front of you, the back is upright and a little
// loose, and gliding the right hand holds the umbrella straight up, large enough for the two of you. Set on top of the pose of people.js (X.body), so every
// person sits the same way whatever they wear. Nothing is made anew while it runs.
//   const sit = createSit();  sit.fit(animal, at)   sit.body(c, dt)  (X.body)   sit.place(B, dt) -> { x, y, z } of the hips in the world   sit.off()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { SHAFT } from '../moves.js';
import { SEAT, SOFT, fitOf, legsFor } from './ride_fit.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const HIGH = 0.42, WIDE = 0.8; // HIGH: how far your hips are above the point where your figure is put down; WIDE: so much larger the umbrella gets for two
const STICK = new THREE.Vector3(...SHAFT.dir).normalize();
export function createSit() {
  const S = { up: 0, umb: 0, fast: 0, lean: 0, wave: 0, t: 0, lift: 0, liftV: 0, fitted: null, legs: null, who: '', now: null, busy: false }, p = V(), o = V(), a = V(), b = V(), q = Q(), q1 = Q(), q2 = Q(), tilt = Q(), back = Q(), rest = Q(), m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), was = Q();
  const aim = (bone, child, x, y, z, over) => { // turn a bone so that what hangs on it points that way, in the axes of the hips (over: the turn of what it hangs on)
    a.copy(child.position).normalize(); b.set(x, y, z).normalize(); q.setFromUnitVectors(a, b); bone.quaternion.copy(over).invert().multiply(q); return q;
  };
  function legs(c) {
    if (S.who !== c.who || !S.legs) { S.who = c.who; S.legs = legsFor(S.fitted, S.tall, c.bones); }
    const B = c.bones, { thigh, shin } = S.legs, k = S.air || 0, g = S.umb, w = Math.sin(S.t * 3.1) * 0.05 * g;
    for (const n of ['l', 'r']) { const s = n === 'l' ? 1 : -1, sw = w * s;
      aim(B['thigh_' + n], B['shin_' + n], thigh[0] * s, thigh[1], thigh[2], rest); q1.copy(q); aim(B['shin_' + n], B['foot_' + n], shin[0] * s, shin[1], shin[2] - k * 0.18 + sw + S.fast * -0.06, q1); q2.copy(q);
      e.set(0.12 + k * 0.3, s * 0.3, 0); q.setFromEuler(e); B['foot_' + n].quaternion.copy(q2).invert().multiply(q); // the sole flat, the toes a little out
    }
  }
  function arm(c, n, x, y, z, x2, y2, z2) { const B = c.bones; B['shoulder_' + n].quaternion.identity(); aim(B['upperarm_' + n], B['forearm_' + n], x, y, z, rest); q1.copy(q); aim(B['forearm_' + n], B['hand_' + n], x2, y2, z2, q1); q1.copy(q); B['hand_' + n].quaternion.identity(); }
  return Object.assign(S, {
    fit(animal, at) { S.B = animal; S.tall = animal.tall; S.fitted = fitOf(animal.body.form, at, animal.tall); S.legs = null; S.umb = S.lift = S.liftV = S.fast = S.lean = 0; back.identity(); },
    // where your hips are now, in the world, and how the back lies there. Its own bones carry the skin under you
    place(out, dt, vy, air) {
      const { B } = S, f = S.fitted, g = B.body.form.geometry, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, M = B.body.frame.boneMatrices, l = f.points; p.set(0, 0, 0);
      for (let n = 0; n < l.length; n++) for (let k = 0; k < 4; k++) { const w = W.getComponent(l[n], k); if (!w) continue; m.fromArray(M, J.getComponent(l[n], k) * 16); p.addScaledVector(o.fromBufferAttribute(P, l[n]).applyMatrix4(m), w / l.length); }
      p.x = 0; p.z += (f.z - p.z) * 0.5; // the middle of its back
      m.fromArray(M, B.body.form.rig.by.hips * 16); q.setFromRotationMatrix(m); back.slerp(q, 1 - Math.exp(-dt * 22)); // how its trunk lies: a little later than the trunk itself, that is your weight
      p.applyMatrix4(B.body.mesh.matrix); q1.setFromRotationMatrix(B.body.mesh.matrix); tilt.copy(B.root.quaternion);
      const h = Math.min(dt, 1 / 30), want = air ? clamp(-vy * 0.012 + 0.035, 0.01, 0.1) : 0; S.liftV += ((want - S.lift) * 190 - S.liftV * 22) * h; S.lift = clamp(S.lift + S.liftV * h, -0.015, 0.12); // up out of the saddle and softly back
      o.set(0, (SEAT - SOFT + S.lift) / B.root.scale.y, 0).applyQuaternion(back); p.add(o).multiplyScalar(B.root.scale.y).applyQuaternion(tilt).add(B.root.position); out.x = p.x; out.y = p.y - HIGH; out.z = p.z; return out;
    },
    body(c, dt) { // after the pose, before hair and cloth
      const B = c.bones; if (!S.fitted || !B.thigh_l || !B.hips) return; S.now = c; S.t += dt; const g = S.umb, h = B.hips;
      // the hips lie as the back lies: the turn of the root without its heading, then its trunk
      e.setFromQuaternion(tilt); e.y = 0; q.setFromEuler(e); h.quaternion.copy(q).multiply(back); h.position.set(0, HIGH, 0);
      legs(c);
      // the upper body stays nearly upright, bends forward with the speed and into the turn
      e.setFromQuaternion(h.quaternion); const x = -e.x * 0.72 + 0.06 + S.fast * 0.17 - g * 0.1 + clamp(S.lift, 0, 0.1) * 1.2 + Math.sin(S.t * 1.7) * 0.012, z = -e.z * 0.7 + S.lean * 0.5;
      e.set(x * 0.5, 0, z * 0.5); B.spine.quaternion.setFromEuler(e); B.chest.quaternion.copy(B.spine.quaternion); e.set(-x * 0.45, 0, -z * 0.5); B.neck.quaternion.setFromEuler(e); e.set(-x * 0.3 - 0.03, S.head || 0, 0); B.head.quaternion.setFromEuler(e);
      // the hands: both in front of you on its back; gliding the right one up with the umbrella
      const k = S.fast, low = -0.62 - k * 0.1; arm(c, 'l', 0.3, low, 0.42, -0.3, -0.45, 0.85); arm(c, 'r', -0.3, low, 0.42, 0.3, -0.45, 0.85);
      if (g > 0.01) { // up: from the reins to straight above you. The stick stands upright whatever the animal does
        const u = B.upperarm_r, f = B.forearm_r, n = B.hand_r; q2.copy(u.quaternion); was.copy(f.quaternion); arm(c, 'r', -0.42, 0.72, 0.36, 0.12, 0.96, 0.12); const y = g * g * (3 - 2 * g);
        q.copy(u.quaternion); u.quaternion.copy(q2).slerp(q, y); q.copy(f.quaternion); f.quaternion.copy(was).slerp(q, y);
        q.copy(h.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion).multiply(B.shoulder_r.quaternion).multiply(u.quaternion).multiply(f.quaternion); b.set(S.sway || 0, 1, 0.1).normalize(); q1.setFromUnitVectors(STICK, b); q2.copy(q).invert().multiply(q1); n.quaternion.identity().slerp(q2, y);
      }
      c.umb?.scale.setScalar(1 + WIDE * g);
    },
    off() { S.now?.umb?.scale.setScalar(1); S.now = null; S.fitted = S.B = null; },
  });
}

