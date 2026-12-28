// WOLKENTUIN: riding, how you sit. The legs go round the back that ride_fit.js measured, the hands hold on in front of you, the back is upright and a little
// loose, and gliding the right hand holds the umbrella straight up, large enough for the two of you. Set on top of the pose of people.js (X.body), so every
// person sits the same way whatever they wear. Nothing is made anew while it runs.
//   const sit = createSit();  sit.fit(animal, seat)   sit.body(c, dt)  (X.body)   sit.place(B, dt) -> { x, y, z } of the hips in the world   sit.off()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { SHAFT } from '../moves.js';
import { SEAT, SOFT, WAYS, fitOf, legsFor } from './ride_fit.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const HIGH = 0.42, WIDE = 0.8; // HIGH: how far your hips are above the point where your figure is put down; WIDE: so much larger the umbrella gets for two
const STICK = new THREE.Vector3(...SHAFT.dir).normalize();
export function createSit() {
  const S = { up: 0, umb: 0, fast: 0, lean: 0, rush: 0, mean: 0, on: 1, t: 0, lift: 0, liftV: 0, fitted: null, legs: null, who: '', now: null, busy: false, down: 0, way: null, kind: '', own: null, lie: null, hold: [[0, 0, 0], [0, 0, 0]] }, p = V(), o = V(), a = V(), b = V(), q = Q(), q1 = Q(), q2 = Q(), tilt = Q(), back = Q(), rest = Q(), m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), was = Q(), q0 = Q(), trunk = Q(), face = Q(), UPY = new THREE.Vector3(0, 1, 0), UPX = new THREE.Vector3(1, 0, 0), q0b = Q(), at0 = V(), hand = V(), elbow = V(), shoulder = V();
  S.lie = trunk; // how the back lies under you, without its heading: ride_two.js
  const NEAR = { l: [0.12, -1, 0.2], r: [-0.12, -1, -0.25] }, OVER = [-1, 0.12, -0.5], to = [0, 0, 0], step = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  // getting off, in three moments: up out of the saddle, knees up beside it, down in a deep crouch. thigh, shin, hips lower, arms, trunk
  const DOWN = [{ thigh: [0.16, -1, 0.1], shin: [0.02, -1, -0.1], low: 0, arm: [0.75, -0.35, 0.3], bend: 0.1 }, { thigh: [0.2, -0.3, 0.9], shin: [0.02, -0.9, -0.5], low: 0, arm: [0.9, 0.15, 0.1], bend: 0.45 }, { thigh: [0.34, -0.42, 0.85], shin: [0.04, -0.8, -0.6], low: 0.25, arm: [0.95, -0.1, -0.15], bend: 0.6 }], KEEP = ['thigh_l', 'thigh_r', 'shin_l', 'shin_r', 'foot_l', 'foot_r', 'upperarm_l', 'upperarm_r', 'forearm_l', 'forearm_r', 'spine', 'chest'], kept = KEEP.map(Q), cut = { thigh: [0, 0, 0], shin: [0, 0, 0], arm: [0, 0, 0], low: 0, bend: 0 };
  const aim = (bone, child, x, y, z, over) => { // turn a bone so that what hangs on it points that way, in the axes of the hips (over: the turn of what it hangs on)
    a.copy(child.position).normalize(); b.set(x, y, z).normalize(); q.setFromUnitVectors(a, b); bone.quaternion.copy(over).invert().multiply(q); return q;
  };
  function legs(c) {
    if (S.who !== c.who || !S.legs) measure(c);
    const B = c.bones, k = S.air || 0, g = S.umb, w = Math.sin(S.t * 3.1) * 0.05 * g, flat = S.kind === 'cross' || S.kind === 'kneel';
    for (const n of ['l', 'r']) { const s = n === 'l' ? 1 : -1, sw = flat ? 0 : w * s, [thigh, shin] = S.legs[n]; let v = 0, j = 1;
      let x = thigh[0], y = thigh[1], z = thigh[2], x2 = shin[0], y2 = shin[1], z2 = shin[2]; if (S.on < 1) { const N = NEAR[n]; j = n === 'l' ? step(0.15, 0.6, S.on) : step(0.62, 1, S.on); v = n === 'l' ? 0 : step(0.25, 0.6, S.on) * (1 - j); for (let i = 0; i < 3; i++) to[i] = N[i] * (1 - j - v) + (n === 'l' ? 0 : OVER[i]) * v + thigh[i] * j; x = to[0]; y = to[1]; z = to[2]; x2 *= j; y2 = y2 * j - (1 - j); z2 *= j; } // getting on: one leg stays at its side, the other swings over its back
      aim(B['thigh_' + n], B['shin_' + n], x, y, z, rest); q1.copy(q); aim(B['shin_' + n], B['foot_' + n], x2, y2, z2 - (flat ? 0 : k * 0.18 - sw + S.fast * 0.06), q1); q2.copy(q);
      if (flat) { e.set(S.kind === 'kneel' ? 0.95 * j : 0.35 * j, 0, 0); B['foot_' + n].quaternion.setFromEuler(e); continue; } // the toes point away
      e.set(0.12 + k * 0.3, s * 0.3, 0); q.setFromEuler(e); B['foot_' + n].quaternion.copy(q2).invert().multiply(q); // the sole flat, the toes a little out
    }
  }
  function measure(c) { // your own legs and arms on this back
    S.who = c.who; const B = c.bones, f = S.fitted, T = S.tall, W = S.way, seat = f.seat; let L; if (W) { const h = seat.flat || 0, u = l => l.map(v => [v[0], v[1] + h, v[2]]); L = { l: u(W.l), r: u(W.r) }; } else { const g = legsFor(f, T, B), m = v => [-v[0], v[1], v[2]]; L = { l: [g.thigh, g.shin], r: [m(g.thigh), m(g.shin)] }; }
    S.legs = L; const H = S.hold, reach = seat.hold ?? 0.36, sy = f.y * T + SEAT - SOFT, knee = (n, k) => { const o = B['thigh_' + n].position, t = L[n][0], l = B['shin_' + n].position.length() * k / Math.hypot(...t); return [o.x + t[0] * l, o.y + t[1] * l + 0.1, o.z + t[2] * l]; };
    const skin = (x, z) => { const t = f.top(f.x + x / T, f.z + z / T), y = t === null ? -0.12 : t * T - sy; return [x, Math.max(-0.16, Math.min(0.17, y)) + 0.03, z]; };
    if (S.kind === 'cross' || S.kind === 'kneel' && !seat.hold) { H[0] = knee('l', 0.8); H[1] = knee('r', 0.8); } else if (S.kind === 'edge') { H[0] = [0.27, -0.03, -0.02]; H[1] = [-0.27, -0.03, -0.02]; } else if (S.kind === 'side') { H[0] = knee('l', 0.7); H[1] = skin(0.02, reach); } else { H[0] = skin(0.1, reach); H[1] = skin(-0.1, reach); }
  }
  // a hand goes to its place, in the axes of its trunk under you, whatever your back does: the elbow out and down
  function hold(c, n, at, k) {
    const B = c.bones, s = n === 'l' ? 1 : -1, U = B['upperarm_' + n], F = B['forearm_' + n], l1 = F.position.length(), l2 = B['hand_' + n].position.length(); B['shoulder_' + n].quaternion.identity(); q2.copy(B.spine.quaternion).multiply(B.chest.quaternion); // q2: the turn of the chest against the hips
    shoulder.copy(B['shoulder_' + n].position).add(U.position).applyQuaternion(B.chest.quaternion).add(B.chest.position).applyQuaternion(B.spine.quaternion).add(B.spine.position); hand.set(at[0], at[1], at[2]); if (S.way?.turn && !S.own[n]) hand.applyAxisAngle(UPY, -S.way.turn); hand.sub(shoulder); let d = hand.length(); hand.divideScalar(d || 1); d = clamp(d, 0.12, (l1 + l2) * 0.985);
    const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca); elbow.set(s * 0.85, -0.35, -0.45); elbow.addScaledVector(hand, -elbow.dot(hand)).normalize(); shoulder.copy(hand).multiplyScalar(ca * l1).addScaledVector(elbow, sa * l1); aim(U, F, shoulder.x, shoulder.y, shoulder.z, q2); q1.copy(q); hand.multiplyScalar(d).sub(shoulder); aim(F, B['hand_' + n], hand.x, hand.y, hand.z, q1); B['hand_' + n].quaternion.identity();
  }
  function arm(c, n, x, y, z, x2, y2, z2) { const B = c.bones; B['shoulder_' + n].quaternion.identity(); aim(B['upperarm_' + n], B['forearm_' + n], x, y, z, rest); q1.copy(q); aim(B['forearm_' + n], B['hand_' + n], x2, y2, z2, q1); q1.copy(q); B['hand_' + n].quaternion.identity(); }
  return Object.assign(S, {
    fit(animal, seat, big = seat.big || 1) { S.B = animal; S.tall = animal.tall * big; S.fitted = fitOf(animal.body.form, seat, S.tall); S.kind = seat.sit; S.way = WAYS[seat.sit] || null; S.own = { l: S.kind !== 'astride', r: S.kind !== 'side' }; S.up = (S.way?.up ?? SEAT) - SOFT; q0.fromArray(S.fitted.q0).invert(); S.legs = null; S.on = 1; S.mean = S.rush = S.umb = S.lift = S.liftV = S.fast = S.lean = 0; back.identity(); S.fresh = true; },
    // where your hips are now, in the world, and how the back lies there. Its own bones carry the skin under you
    place(out, dt, vy, air, soon) {
      const { B } = S, f = S.fitted, g = B.body.form.geometry, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, M = B.body.frame.boneMatrices, l = f.points; p.set(0, 0, 0);
      for (let n = 0; n < l.length; n++) for (let k = 0; k < 4; k++) { const w = W.getComponent(l[n], k); if (!w) continue; m.fromArray(M, J.getComponent(l[n], k) * 16); p.addScaledVector(o.fromBufferAttribute(P, l[n]).applyMatrix4(m), w / l.length); }
            m.fromArray(M, B.body.form.rig.by.hips * 16); q.setFromRotationMatrix(m).multiply(q0); back.slerp(q, 1 - Math.exp(-dt * 22)); // how its trunk lies: a little later than the trunk itself, that is your weight
      o.set(f.off[0], f.off[1], f.off[2]).applyQuaternion(q); p.add(o); // from the points of the skin to the middle of your seat: it goes along wherever its back goes, sideways too
      p.applyMatrix4(B.body.mesh.matrix); if (S.fresh || !(at0.lengthSq() >= 0)) at0.copy(p); else p.copy(at0.lerp(p, 1 - Math.exp(-dt * (air || S.down > 0 ? 90 : 42)))); S.fresh = false; S.down = air ? 0.3 : S.down - dt; // your weight: no small shock of the skin comes through
       q1.setFromRotationMatrix(B.body.mesh.matrix); tilt.copy(B.root.quaternion);
      const h = Math.min(dt, 1 / 30); let want = air && !soon ? clamp(-vy * 0.008 + 0.02, 0.005, 0.05) : 0; want *= S.way ? 0.72 : 1; if (!S.way) want += S.rush * 0.012; S.liftV += ((want - S.lift) * 420 - S.liftV * 38) * h; S.lift = clamp(S.lift + S.liftV * h, -0.015, 0.12); // up out of the saddle and softly back
      o.set(0, (S.up + S.lift) / B.root.scale.y, 0).applyQuaternion(back); p.add(o).multiplyScalar(B.root.scale.y).applyQuaternion(tilt).add(B.root.position); { const y = p.y - B.root.position.y; S.mean = S.mean ? S.mean + (y - S.mean) * (1 - Math.exp(-dt * 3)) : y; if (!air) p.y -= clamp(y - S.mean, -0.1, 0.1) * 0.55 * clamp(S.lift / 0.03, 0, 1) * 0.6; } /* in a sprint you stand in your knees and take up its rocking, so your head stays still */ out.x = p.x; out.y = p.y - HIGH; out.z = p.z; return out;
    },
    body(c, dt) { // after the pose, before hair and cloth
      const B = c.bones; if (!S.fitted || !B.thigh_l || !B.hips) return; S.now = c; S.t += dt; const g = c.wings && !c.wings.away ? 0 : S.umb /* PRINCESS WINGS: they carry you both, the hands stay on its neck */, h = B.hips; c.sat = S.kind === 'cross' && S.on > 0.55 ? HIGH - S.way.up + 0.01 : 0; // cross-legged: a cloak lies on what you sit on, not over the edge of it (worn_cloak.js)
      // the hips lie as the back lies: the turn of the root without its heading, then its trunk
      e.setFromQuaternion(tilt); e.y = 0; q.setFromEuler(e); trunk.copy(q).multiply(back); if (S.fitted.seat.tip) trunk.multiply(face.setFromAxisAngle(UPX, S.fitted.seat.tip * Math.PI / 180)); h.quaternion.copy(trunk); const turn = (S.way?.turn || 0) * step(0.3, 1, S.on); if (turn) h.quaternion.multiply(face.setFromAxisAngle(UPY, turn)); h.position.set(0, HIGH, 0);
      legs(c);
      // the upper body stays nearly upright, bends forward with the speed and into the turn
      e.setFromQuaternion(trunk); const x = -e.x * 0.72 + 0.06 + (S.fast * 0.17 + S.rush * 0.55) * (S.fitted.seat.lean ?? 1) + Math.sin(S.on * Math.PI) * 0.75 - g * 0.1 + clamp(S.lift, 0, 0.1) * 1.2 + Math.sin(S.t * 1.7) * 0.012, z = -e.z * 0.7 + S.lean * 0.5;
      const co = Math.cos(turn), si = Math.sin(turn), X = x * co - z * si, Z = z * co + x * si; /* sideways: the same lean, seen from hips that are turned */ e.set(X * 0.5, -turn * 0.34, Z * 0.5); B.spine.quaternion.setFromEuler(e); B.chest.quaternion.copy(B.spine.quaternion); e.set(-X * 0.45, -turn * 0.14, -Z * 0.5); B.neck.quaternion.setFromEuler(e); e.set(-X * 0.3 - 0.03, (S.head || 0) - turn * 0.14, 0); B.head.quaternion.setFromEuler(e);
      // the hands: on its back in front of you, on your knees or beside you; gliding the right one up with the umbrella
      const j = step(0.45, 1, S.on); for (const n of ['l', 'r']) { const s = n === 'l' ? 1 : -1; if (j < 1) { arm(c, n, 0.3 * s, -0.62, 0.42, -0.3 * s, -0.45, 0.85); was.copy(B['upperarm_' + n].quaternion); q0b.copy(B['forearm_' + n].quaternion); } hold(c, n, S.hold[s > 0 ? 0 : 1]); if (j < 1) { q.copy(B['upperarm_' + n].quaternion); B['upperarm_' + n].quaternion.copy(was).slerp(q, j); q.copy(B['forearm_' + n].quaternion); B['forearm_' + n].quaternion.copy(q0b).slerp(q, j); } }
      if (g > 0.01) { // up: from the reins to straight above you. The stick stands upright whatever the animal does
        const u = B.upperarm_r, f = B.forearm_r, n = B.hand_r; q2.copy(u.quaternion); was.copy(f.quaternion); arm(c, 'r', -0.42, 0.72, 0.36, 0.12, 0.96, 0.12); const y = g * g * (3 - 2 * g);
        q.copy(u.quaternion); u.quaternion.copy(q2).slerp(q, y); q.copy(f.quaternion); f.quaternion.copy(was).slerp(q, y);
        q.copy(h.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion).multiply(B.shoulder_r.quaternion).multiply(u.quaternion).multiply(f.quaternion); b.set(S.sway || 0, 1, 0.1).normalize(); q1.setFromUnitVectors(STICK, b); q2.copy(q).invert().multiply(q1); n.quaternion.identity().slerp(q2, y);
      }
      c.umb?.scale.setScalar(1 + WIDE * g);
    },
    // the way down, over the pose you would have by now: t seconds after the press, takes: how long all of it is
    leave(c, t, takes) {
      const B = c.bones; if (!B.thigh_l || !B.hips) return; const u = t / takes, w = step(0, 0.12, u) * (1 - step(0.7, 1, u)); if (w <= 0) return; const a1 = step(0.2, 0.42, u), a2 = step(0.52, 0.68, u);
      for (const k of ['thigh', 'shin', 'arm']) for (let i = 0; i < 3; i++) cut[k][i] = DOWN[0][k][i] * (1 - a1) + DOWN[1][k][i] * a1 * (1 - a2) + DOWN[2][k][i] * a2; cut.bend = DOWN[0].bend * (1 - a1) + DOWN[1].bend * a1 * (1 - a2) + DOWN[2].bend * a2; for (let i = 0; i < KEEP.length; i++) if (B[KEEP[i]]) kept[i].copy(B[KEEP[i]].quaternion);
      for (const n of ['l', 'r']) { const s = n === 'l' ? 1 : -1, back = n === 'r' ? a2 * 0.35 : 0; aim(B['thigh_' + n], B['shin_' + n], cut.thigh[0] * s, cut.thigh[1] - back, cut.thigh[2] - back, rest); q1.copy(q); aim(B['shin_' + n], B['foot_' + n], cut.shin[0] * s, cut.shin[1], cut.shin[2], q1); q2.copy(q); e.set(0.1, s * 0.2, 0); q.setFromEuler(e); B['foot_' + n].quaternion.copy(q2).invert().multiply(q); if (B['upperarm_' + n]) arm(c, n, cut.arm[0] * s, cut.arm[1], cut.arm[2], cut.arm[0] * s * 0.8, cut.arm[1] - 0.2, 0.5); }
      e.set(cut.bend * 0.5, 0, 0); if (B.spine) B.spine.quaternion.setFromEuler(e); if (B.chest) B.chest.quaternion.setFromEuler(e);
      for (let i = 0; i < KEEP.length; i++) { const b = B[KEEP[i]]; if (b) { q.copy(b.quaternion); b.quaternion.copy(kept[i]).slerp(q, w); } } B.hips.position.y -= 0.25 * a2 * w;
    },
    off() { S.now?.umb?.scale.setScalar(1); if (S.now) S.now.sat = 0; S.now = null; S.fitted = S.B = null; },
  });
}

