// WOLKENTUIN: a dance on a body. Takes what dances.js says (where hips, hands and feet are) and turns the bones so that they are there: the feet stay on the floor
// where the dance puts them, the elbows and knees follow. It works after the clip of moves.js, as touch_body.js does, so hair, clothes and eyes go on as always.
//   const B = createDancer()     B.set('sunny' | '')     B.now(ms) the shared clock     B.on 0..1     B.body(c, dt)  as `extra.body` of people.pose
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { DANCES, beatOf, fresh, poseOf, follow, LAG } from './dances.js';
const { Vector3, Quaternion, Euler } = THREE, V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), Q = () => new Quaternion(), HIPS = 0.865;
const X = V(1), Y = V(0, 1), a = V(), b = V(), d = V(), e = V(), n = V(), s = V(), g = V(), pole = V(), q = Q(), q1 = Q(), q2 = Q(), up = Q(), base = Q(), spin = Q(), E = new Euler(0, 0, 0, 'YXZ');
const BONES = ['hips', 'spine', 'chest', 'neck', 'head', ...['l', 'r'].flatMap(k => ['shoulder', 'upperarm', 'forearm', 'hand', 'thigh', 'shin', 'foot', 'toe'].map(x => `${x}_${k}`))], was = BONES.map(Q), at0 = V();
const turn = (o, x, y, z) => o.quaternion.setFromEuler(E.set(x, y, z));
// where a bone is and how it is turned, in the axes of the figure
function frame(o, at, rot) { at.set(0, 0, 0); rot.identity(); for (let k = o; k?.isBone; k = k.parent) { at.applyQuaternion(k.quaternion).add(k.position); rot.premultiply(k.quaternion); } }
// two bones from where they hang to `goal`, the joint towards `pole`
function reach(o1, o2, end, goal) {
  frame(o1.parent, s, base); s.add(a.copy(o1.position).applyQuaternion(base)); const l1 = o2.position.length(), l2 = end.position.length(); d.copy(goal).sub(s); const far = d.length() || 1, l = Math.min((l1 + l2) * 0.995, Math.max(Math.abs(l1 - l2) + 0.02, far)); d.divideScalar(far);
  const k = Math.min(1, Math.max(-1, (l1 * l1 + l * l - l2 * l2) / (2 * l1 * l))); n.copy(pole).addScaledVector(d, -pole.dot(d)); if (n.lengthSq() < 1e-6) n.set(0, 0, 1).addScaledVector(d, -d.z); n.normalize(); e.copy(d).multiplyScalar(k * l1).addScaledVector(n, Math.sqrt(1 - k * k) * l1);
  a.copy(o2.position).normalize().applyQuaternion(base); q.setFromUnitVectors(a, b.copy(e).normalize()); q1.copy(q).multiply(base); o1.quaternion.copy(base).invert().multiply(q1);
  a.copy(end.position).normalize().applyQuaternion(q1); q.setFromUnitVectors(a, b.copy(d).multiplyScalar(l).sub(e).normalize()); q2.copy(q).multiply(q1); o2.quaternion.copy(q1).invert().multiply(q2); // q2: how o2 is turned in the axes of the figure
}
const ease = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); }, Z = V(0, 0, 1), tw = Q();
// only for a dance with P.own: a shoulder that lifts and goes forward, and fingers that close (the clip opens them again every picture, so they are not in BONES)
function own(B, P, x, sd, w) {
  const i = sd > 0 ? 0 : 1; turn(B[`shoulder_${x}`], 0, -sd * P.sh[i + 2], sd * P.sh[i]); const f = B[`fingers_${x}`], t = B[`thumb_${x}`]; if (f) f.quaternion.slerp(tw.setFromAxisAngle(Z, -sd * (0.12 + 1.35 * P.grip[i])), w); if (t) t.quaternion.slerp(tw.setFromAxisAngle(Z, -sd * 0.5 * P.grip[i]), w);
}
// a wrist: turned round the arm, then bent (plus: towards the palm) and to the side (plus: towards the thumb). The bones are drawn with the thumb in front and the palm to the body
function wrist(o, W, sd) { a.copy(o.position).normalize(); o.quaternion.setFromAxisAngle(a, -sd * W[2]).multiply(q.setFromAxisAngle(Z, -sd * W[0])).multiply(q.setFromAxisAngle(b.crossVectors(a, Z), sd * W[1])); }
export function pose(c, k, beat, w = 1, P = poseOf(k, beat)) { // w 0..1: how much of it, so it flows in and out of standing
  const B = c.bones, H = B.hips; for (let i = 0; i < BONES.length; i++) if (B[BONES[i]]) was[i].copy(B[BONES[i]].quaternion); at0.copy(H.position); spin.setFromAxisAngle(Y, P.spin);
  H.position.set(P.x, HIPS + P.y, P.z).applyQuaternion(spin); turn(H, P.tip, P.turn, P.lean); H.quaternion.premultiply(spin); turn(B.spine, P.chest[0] * 0.4, P.chest[1] * 0.4, P.chest[2] * 0.4); turn(B.chest, P.chest[0] * 0.6, P.chest[1] * 0.6, P.chest[2] * 0.6); turn(B.neck, P.head[0] * 0.4, P.head[1] * 0.4, P.head[2] * 0.4); turn(B.head, P.head[0] * 0.6, P.head[1] * 0.6, P.head[2] * 0.6);
  for (const [x, sd, hand, foot] of [['l', 1, P.L, P.l], ['r', -1, P.R, P.r]]) {
    if (P.own) own(B, P, x, sd, w); else B[`shoulder_${x}`].quaternion.identity(); g.set(hand[0] + P.x * 0.8, hand[1] + P.y, hand[2] + P.z).applyQuaternion(spin); pole.set(sd * 0.9, P.own ? -0.8 + 0.9 * ease((hand[1] - 1.15) / 0.45) : P.elbow ?? (hand[1] > 1.4 ? 0.1 : -0.8), -0.45).applyQuaternion(spin); reach(B[`upperarm_${x}`], B[`forearm_${x}`], B[`hand_${x}`], g); if (P.own) wrist(B[`hand_${x}`], x === 'l' ? P.wl : P.wr, sd); else B[`hand_${x}`].quaternion.identity();
    g.set(foot[0], foot[1], foot[2]).applyQuaternion(spin); pole.set(sd * 0.18 + 0.8 * Math.sin(foot[4]), P.knee || 0, 1).applyQuaternion(spin); reach(B[`thigh_${x}`], B[`shin_${x}`], B[`foot_${x}`], g); B[`foot_${x}`].quaternion.copy(q2.invert()).multiply(spin).multiply(up.setFromEuler(E.set(foot[3], foot[4], 0))); B[`toe_${x}`].quaternion.setFromAxisAngle(X, -Math.max(0, foot[3]) * (P.own ? 1 : 0.5));
  }
  if (w < 1) { H.position.lerpVectors(at0, H.position, w); for (let i = 0; i < BONES.length; i++) { const o = B[BONES[i]]; if (o) o.quaternion.slerpQuaternions(was[i], q.copy(o.quaternion), w); } }
}
// one arm goes to `goal` (metres of the figure, as in a dance), over whatever the rest of the body does: something in your hand (echo/beach/play.js)
export function hold(c, x, goal, w = 1) {
  const B = c.bones, l = [B[`upperarm_${x}`], B[`forearm_${x}`], B[`hand_${x}`]]; l.forEach((o, i) => was[i].copy(o.quaternion)); g.set(goal[0], goal[1], goal[2]); pole.set(x === 'l' ? 0.7 : -0.7, -1, -0.35); reach(l[0], l[1], l[2], g); l[2].quaternion.identity(); if (w < 1) l.forEach((o, i) => o.quaternion.slerpQuaternions(was[i], q.copy(o.quaternion), w));
}
export function createDancer(clock) {
  const P = fresh(); let cold = true, G; const D = { on: 0, P, part: undefined, /* his place in the pose they make together (DANCES.*.group) */ name: '', want: '', beat: 0, set(k) { D.want = k; }, get face() { return D.on > 0.5 && D.name ? DANCES[D.name].face(D.beat) : undefined; },
    // where the eyes go, as a place in the world: seen from somebody who stands at x y z and looks to yaw
    look(x, y, z, yaw, o = D.eyes) { const f = D.on > 0.5 && DANCES[D.name]?.gaze; if (!f) return undefined; const [s, u] = f(D.beat), c = Math.cos(yaw + P.spin), n = Math.sin(yaw + P.spin); o[0] = x + 4 * n + s * c; o[1] = y + 1.45 + u; o[2] = z + 4 * c - s * n; return o; }, eyes: [0, 0, 0],
    body(c, dt) { // to another dance it goes through standing, quickly
      if (D.want !== D.name) { D.on = Math.max(0, D.on - dt * 4.5); if (!D.on) D.name = D.want; } else if (D.name) D.on = Math.min(1, D.on + dt * 4.5); if (!D.name || !D.on) { cold = true; return; }
      const d = DANCES[D.name], k = D.on; D.beat = beatOf(d, clock()); if (D.beat < 26.5) G = D.part; else if (cold) G = undefined; /* nobody changes places in the middle of it */ follow(P, d.whole ? poseOf(D.name, D.beat, undefined, G) : poseOf(D.name, beatOf(d, clock() + LAG * 1000)), cold || d.whole ? Infinity : dt); cold = false; pose(c, D.name, D.beat, k * k * (3 - 2 * k), P); } };
  return D;
}
