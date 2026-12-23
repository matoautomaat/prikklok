// CLOUD GARDEN: your body while you stroke an animal. Kneeling, leaning over, and an arm that really reaches a point in the world with
// the palm on it, the fingers along it. It works on the bones after the clip of moves.js, so breathing and hair go on as always.
//
//   const S = createStroker(c)      c: somebody of people.js
//   S.low 0..1 kneels, S.lean radians, S.dip m, S.turn (the chest turns), S.arm -1 right, 1 left, S.on 0..1 how much of all this
//   S.reach 0..1, S.p S.n S.f: where the palm lies, which way the skin looks there, where the fingers point (world); S.bend: fingers, radians
//   S.look: a point to look at, or null
//   S.pose(c, dt)  as `extra.body` of people.pose   S.late()  after the animal is drawn up: the arm alone, so that hand and skin fit in one picture
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

const { Vector3, Quaternion, Matrix4 } = THREE, V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), Qn = () => new Quaternion();
const { sin, cos, sqrt, min, max, acos, abs, PI } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const HIPS = 0.865, KNEEL = 0.445, UP = 0.295, OUT = 0.132, ARM = 0.426, PALM = 0.055; // from the skeleton of rig.py: all three heroes have the same bones
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), DIR = [V(-0.64018, -0.76822, 0), V(0.64018, -0.76822, 0)], IN = [V(0.76822, -0.64018, 0), V(-0.76822, -0.64018, 0)]; // the right and the left hand at rest: where the fingers point, where the palm looks
const a = V(), b = V(), d = V(), e = V(), n = V(), s = V(), t = V(), q = Qn(), q2 = Qn(), q3 = Qn(), qa = Qn(), m = new Matrix4(), m2 = new Matrix4();

// how thick the hand is under its bones; measured once in the shape itself
const thick = new WeakMap();
export function palmOf(c) {
  const g = c.body.geometry; let r = thick.get(g); if (r) return r; const P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, B = c.skeleton.bones, i = B.indexOf(c.bones.hand_l), at = V(); for (let o = c.bones.hand_l; o?.isBone; o = o.parent) at.add(o.position); const l = [];
  for (let v = 0; v < P.count; v++) { let k = -1, w = 0; for (let j = 0; j < 4; j++) if (W.getComponent(v, j) > w) { w = W.getComponent(v, j); k = J.getComponent(v, j); } if (k !== i) continue; a.fromBufferAttribute(P, v); if (abs(a.x) > 40) a.divideScalar(8192); a.sub(at); const u = a.dot(DIR[1]); if (u > 0.03 && u < 0.08) l.push(a.dot(IN[1])); }
  l.sort((x, y) => x - y); r = l.length ? clamp(l[Math.floor(l.length * 0.96)], 0.012, 0.045) : 0.026; thick.set(g, r); return r;
}

export function createStroker(c) {
  const S = { on: 0, low: 0, lean: 0, dip: 0, turn: 0, arm: -1, reach: 0, p: V(), n: V(0, 1, 0), f: V(1, 0, 0), bend: 0.2, look: null, palm: 0.026, far: 0, wrist: V(), rest: 1, air: [false, false] };
  const keep = {}, KEPT = ['forearm', 'upperarm', 'hand', 'fingers', 'thumb', 'shoulder'], hold = Object.fromEntries(['l', 'r'].flatMap(k => KEPT.map(x => [`${x}_${k}`, Qn()])));
  // where a bone is, in the axes of the figure
  const spin = (o, out) => { out.identity(); for (let k = o; k?.isBone; k = k.parent) out.premultiply(k.quaternion); return out; };
  const spot = (o, out) => { out.set(0, 0, 0); for (let k = o; k?.isBone; k = k.parent) { if (k !== o) out.applyQuaternion(k.quaternion); out.add(k.position); } return out; };
  // two bones from `from` to `to`, the joint towards `pole`: turns o1 and o2 so that they do it
  function two(o1, o2, end, from, to, pole, base) {
    const l1 = o2.position.length(), l2 = end.position.length(); d.copy(to).sub(from); const far = d.length(), l = clamp(far, abs(l1 - l2) + 0.01, (l1 + l2) * 0.998); d.divideScalar(far || 1); const k = clamp((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1), h = sqrt(1 - k * k); n.copy(pole).addScaledVector(d, -pole.dot(d)); if (n.lengthSq() < 1e-6) n.set(0, 0, 1).addScaledVector(d, -d.z); n.normalize();
    e.copy(d).multiplyScalar(k * l1).addScaledVector(n, h * l1); // the joint, from `from`
    a.copy(o2.position).normalize().applyQuaternion(base); b.copy(e).normalize(); q.setFromUnitVectors(a, b); q2.copy(q).multiply(base); o1.quaternion.copy(q3.copy(base).invert()).multiply(q2); // q2: how o1 is turned now
    a.copy(end.position).normalize().applyQuaternion(q2); b.copy(d).multiplyScalar(l).sub(e).normalize(); q.setFromUnitVectors(a, b); q3.copy(q).multiply(q2); o2.quaternion.copy(qa.copy(q2).invert()).multiply(q3); return far - l; // q3: how o2 is turned
  }
  const f0 = [V(), V()], g0 = [Qn(), Qn()], to = V(), hip = V(), pole = V();
  const w0f = [V(), V()], stood = new Matrix4(); // where the feet stood in the world when you began
  S.ahead = { x: 0, z: 0 }; S.plant = () => { c.model.updateWorldMatrix(true, false); ['r', 'l'].forEach((k, i) => { spot(c.bones[`foot_${k}`], w0f[i]).applyMatrix4(c.model.matrixWorld); }); S.planted = true; S.step = 0; };
  S.feet = (i, out) => spot(c.bones[i ? 'foot_l' : 'foot_r'], out).applyMatrix4(c.model.matrixWorld);
  function legs() { // both feet stay where they stand until they step, one after the other, and the knees come down
    const B = c.bones, H = B.hips; if (S.planted) stood.copy(c.model.matrixWorld).invert(); ['r', 'l'].forEach((k, i) => {
      const u = smooth(((S.planted ? S.step : S.low) - i * 0.34) / 0.6), low = S.planted ? u * (S.kneels ? 1 : 0) : u, th = B[`thigh_${k}`], sh = B[`shin_${k}`], fo = B[`foot_${k}`], toe = B[`toe_${k}`], sd = i ? 1 : -1;
      to.set(sd * 0.095, 0.138, -0.335); if (S.planted) { if (!S.kneels) to.copy(f0[i]); /* the foot comes down where the body will be, not where it is now */ to.applyMatrix4(c.model.matrixWorld); to.x += S.ahead.x; to.z += S.ahead.z; to.applyMatrix4(stood); hip.copy(w0f[i]).applyMatrix4(stood); to.lerpVectors(hip, to, u); } else to.lerpVectors(f0[i], to, u); S.air[i] = u > 0 && u < 1; to.y += S.air[i] ? 0.05 * sin(PI * u) : 0; hip.copy(th.position).applyQuaternion(H.quaternion).add(H.position); pole.set(sd * 0.16, -0.75 * low, 0.7);
      two(th, sh, fo, hip, to, pole, H.quaternion); spin(sh, q); q2.setFromAxisAngle(X, 1.3 * low).multiply(q3.copy(g0[i]).slerp(Qi, low)); fo.quaternion.copy(q.invert()).multiply(q2); toe.quaternion.slerp(q3.setFromAxisAngle(X, -1.3), low);
    });
  }
  const Qi = Qn();
  S.pose = () => {
    if (S.on <= 0) return; const B = c.bones, H = B.hips, k = S.on, lean = S.lean * k, low = S.low;
    ['r', 'l'].forEach((x, i) => { spot(B[`foot_${x}`], f0[i]); spin(B[`foot_${x}`], g0[i]); });
    H.position.x *= 1 - k * 0.7; H.position.y += (KNEEL - HIPS) * smooth(low * 1.15 - 0.15) - S.dip * k; H.position.z += -0.03 * low - sin(lean) * 0.10; H.quaternion.slerp(Qi, k * 0.6); H.quaternion.premultiply(q.setFromAxisAngle(X, lean * 0.5));
    B.spine.quaternion.premultiply(q.setFromAxisAngle(X, lean * 0.22)); B.chest.quaternion.premultiply(q.setFromAxisAngle(X, lean * 0.28)); q.setFromAxisAngle(Y, S.turn * k); B.chest.quaternion.premultiply(q);
    legs(); aim();
    for (const [x, sd] of [['l', 1], ['r', -1]]) if (sd !== S.arm || S.reach <= 0) { // the other hand rests on the knee
      const w = smooth(low * 1.6 - 0.6) * S.rest; if (w <= 0) continue; const up = B[`upperarm_${x}`], fo = B[`forearm_${x}`], h = B[`hand_${x}`]; q3.copy(up.quaternion); const u0 = hold[`upperarm_${x}`].copy(up.quaternion), u1 = hold[`forearm_${x}`].copy(fo.quaternion);
      spot(up, s); spin(up.parent, qa); const base = Qh.copy(qa); to.set(sd * 0.115, H.position.y + 0.035, 0.155); pole.set(sd * 0.9, -0.1, -0.7); two(up, fo, h, s, to, pole, base); up.quaternion.slerpQuaternions(u0, q3.copy(up.quaternion), w); fo.quaternion.slerpQuaternions(u1, q3.copy(fo.quaternion), w);
    }
    if (S.lift) S.lift(); for (const x of KEPT) { const y = `${x}_${S.arm > 0 ? 'l' : 'r'}`; hold[y].copy(B[y].quaternion); }
  };
  const Qh = Qn();
  const look = V(), qn = Qn(), seen = V(0, 0, 1); let had = 0;
  function aim() { // the eyes go to the animal, the neck helps
    const B = c.bones; if (!S.look) had = max(0, had - 0.06); else { had = min(1, had + 0.05); c.model.worldToLocal(look.copy(S.look)); spot(B.head, s); look.sub(s).normalize(); seen.lerp(look, 0.16).normalize(); } const w = had * S.on; if (w <= 0) return;
    spin(B.head, qa); a.copy(Z).applyQuaternion(qa); const ang = min(a.angleTo(seen), 1.05); if (ang < 0.01) return; n.crossVectors(a, seen).normalize(); if (n.lengthSq() < 0.5) return; // turn both by the same axis, in their own frames
    spin(B.neck.parent, q2); b.copy(n).applyQuaternion(q2.invert()); B.neck.quaternion.premultiply(q.setFromAxisAngle(b, ang * 0.4 * w)); spin(B.neck, q2); b.copy(n).applyQuaternion(q2.invert()); B.head.quaternion.premultiply(q.setFromAxisAngle(b, ang * 0.6 * w)); qn.setFromUnitVectors(Y, Y);
  }

  const P = V(), N = V(), F = V(), tb = V(), w0 = V(), W = V(), Bt = new Matrix4(), Br = new Matrix4(), qh = Qn(), qf = Qn(), Z0 = Qn(), T = V(), ax = V();
  // the arm. Everything in the axes of the figure
  S.late = () => {
    if (S.on <= 0 || S.reach <= 0) return; const B = c.bones, x = S.arm > 0 ? 'l' : 'r', i = S.arm > 0 ? 1 : 0, sh = B[`shoulder_${x}`], up = B[`upperarm_${x}`], fo = B[`forearm_${x}`], ha = B[`hand_${x}`], fi = B[`fingers_${x}`], th = B[`thumb_${x}`];
    for (const k of KEPT) B[`${k}_${x}`].quaternion.copy(hold[`${k}_${x}`]); c.model.updateWorldMatrix(true, false); m.copy(c.model.matrixWorld).invert(); P.copy(S.p).applyMatrix4(m); N.copy(S.n).transformDirection(m); F.copy(S.f).transformDirection(m).addScaledVector(N, -F.dot(N)); F.addScaledVector(N, -F.dot(N)).normalize();
    // the palm lies on it: the axes of the hand at rest are turned onto fingers, skin and thumb
    W.copy(N).negate(); tb.crossVectors(DIR[i], IN[i]); Br.makeBasis(DIR[i], IN[i], tb); T.crossVectors(F, W); Bt.makeBasis(F, W, T); m2.multiplyMatrices(Bt, Br.transpose()); qh.setFromRotationMatrix(m2); W.copy(P).addScaledVector(F, -PALM).addScaledVector(N, S.palm); // the wrist
    spot(ha, w0); const r = smooth(S.reach), nat = spin(ha, qf); if (r < 1) { W.lerpVectors(w0, W, r); W.y += 0.05 * sin(PI * r); qh.slerp(nat, 1 - smooth(r * 1.15)); }
    S.wrist.copy(W);
    // the shoulder comes along when it is far
    spot(up, s); d.copy(W).sub(s); const far = d.length(); S.far = far; const need = clamp((far - ARM * 0.86) / 0.12) * r; if (need > 0) { spin(sh.parent, qa); a.copy(up.position).applyQuaternion(qa).normalize(); q.setFromUnitVectors(a, b.copy(d).normalize()); q2.identity().slerp(q, 0.26 * need); sh.quaternion.premultiply(q3.copy(qa).invert().multiply(q2).multiply(qa)); spot(up, s); }
    spin(sh, qa); Z0.copy(up.quaternion); const u1 = hold1.copy(fo.quaternion); pole.set(S.arm * 0.75, -0.62, -0.35); S.miss = two(up, fo, ha, s, W, pole, Qh.copy(qa)); const k = smooth(S.reach * 3); if (k < 1) { up.quaternion.slerpQuaternions(Z0, q.copy(up.quaternion), k); fo.quaternion.slerpQuaternions(u1, q.copy(fo.quaternion), k); }
    // half of the turn of the wrist is made by the forearm, as in a real arm
    spin(fo, qa); q.copy(qa).invert().multiply(qh); ax.copy(ha.position).normalize(); const w = q.x * ax.x + q.y * ax.y + q.z * ax.z; q2.set(ax.x * w, ax.y * w, ax.z * w, q.w); if (q2.lengthSq() > 1e-6) { q2.normalize(); if (q2.w < 0) q2.set(-q2.x, -q2.y, -q2.z, -q2.w); q3.identity().slerp(q2, 0.55); fo.quaternion.multiply(q3); }
    spin(fo, qa); ha.quaternion.copy(qa.invert()).multiply(qh); ax.set(0, 0, i ? -1 : 1); fi.quaternion.slerp(q.setFromAxisAngle(ax, S.bend), r); th.quaternion.slerp(q.setFromAxisAngle(ax, clamp(S.bend * 0.45, -0.1, 0.35)), r);
    sh.updateMatrixWorld(true);
  };
  const hold1 = Qn();
  // where the palm is now, in the world (the middle of its skin)
  S.palmAt = (out = V()) => { const x = S.arm > 0 ? 'l' : 'r', i = S.arm > 0 ? 1 : 0, h = c.bones[`hand_${x}`]; h.updateWorldMatrix(true, false); return out.copy(DIR[i]).multiplyScalar(PALM).addScaledVector(IN[i], S.palm).applyMatrix4(h.matrixWorld); };
  S.palm = palmOf(c); return S;
}
