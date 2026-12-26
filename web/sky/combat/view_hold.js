// Two hands on one weapon. After view_pose.js has put the body and the right arm where the blow wants them, this closes both
// fists round the same shaft: the right arm bends to the place of the row (view_stance.js), the left one reaches for the
// weapon as it lies in the right hand, not for a number. So there is nothing between palm and grip, in every picture.
// Only the bones of the arms; the rules know nothing of it. Axes: +X your left, +Y up, +Z forward, metres.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { SHAFT } from '../moves.js';

const { sin, cos, sqrt, max, min, exp } = Math, V = (...a) => new T.Vector3(...a), Q = () => new T.Quaternion();
// The hollow of the closed right hand: the middle between palm and curled fingers. The left hand is its mirror.
export const FIST = V(-.026, -.0655, -.001);
export const GRIP = V(...SHAFT.dir).normalize();
// Where the right fist sits on the weapon, in the measure of view_gear.js. The left one follows from the row (its `gap`).
export const AT = { greatsword: .055, katana: .06, hammer: .06, staff: .18, spear: -.34 };
export const both = family => family in AT;
// How large in the hand: a sword as long as a leg, a spear as tall as who carries it. And where a shaft begins and ends.
export const HAND = { sword: .9, katana: .9, dual: .92, greatsword: .95, spear: .92, staff: .92, hammer: .92, bow: .92, gauntlets: .8, wand: .9 };
const ENDS = { greatsword: [-.24, 1.19], katana: [-.18, 1.02], hammer: [-.26, .86], staff: [-.5, 1.2], spear: [-.6, 1.29] };

const fist = { r: FIST, l: V(-FIST.x, FIST.y, FIST.z) }, shaft = { r: GRIP, l: V(-GRIP.x, GRIP.y, GRIP.z) };
const up = V(), dir = V(), ray = V(), pole = V(), bend = V(), at = V(), aim = V(), left = V(), wrist = V(), sl = V(), sr = V(), d = V(), n = V();
const R = Q(), base = Q(), goal = Q(), keep = [Q(), Q(), Q(), Q(), Q(), Q()], parts = ['upperarm_', 'forearm_', 'hand_'], X = V(1, 0, 0), Z = V(0, 0, 1);

// where a point of a bone is, and how the bone is turned, in the axes of the body
function spot(out, bone, p) { p ? out.copy(p) : out.set(0, 0, 0); for (let b = bone; b?.isBone; b = b.parent) out.multiply(b.scale).applyQuaternion(b.quaternion).add(b.position); return out; }
function turned(out, bone) { out.identity(); for (let b = bone; b?.isBone; b = b.parent) out.premultiply(b.quaternion); return out; }
function point(bone, local, want) { turned(base, bone.parent); d.copy(want).normalize().applyQuaternion(base.invert()); bone.quaternion.setFromUnitVectors(n.copy(local).normalize(), d); }

// one arm: the hollow of the fist on `p`, the shaft through it along `along`, the elbow down and out
function save(B, i) { for (const q of parts) { keep[i].copy(B[q + (i < 3 ? 'r' : 'l')].quaternion); i++; } }
function back(B, side, i, k) { for (const q of parts) { const b = B[q + side].quaternion; goal.copy(b); b.slerpQuaternions(keep[i++], goal, k); } }
function reach(B, side, p, along) {
  const U = B['upperarm_' + side], F = B['forearm_' + side], H = B['hand_' + side], sign = side === 'r' ? -1 : 1, l1 = F.position.length(), l2 = H.position.length();
  const from = spot(side === 'r' ? sr : sl, U);
  turned(R, H);
  for (let i = 0; i < 5; i++) { // where the wrist must be depends on how the hand is turned, and that on the arm
    wrist.copy(fist[side]).applyQuaternion(R).negate().add(p); ray.copy(wrist).sub(from);
    const len = max(.09, min(l1 + l2 - .0015, ray.length())); ray.normalize();
    pole.set(.62 * sign, -1, -.24).addScaledVector(ray, -pole.dot(ray)).normalize();
    const a = (len * len + l1 * l1 - l2 * l2) / (2 * len);
    bend.copy(ray).multiplyScalar(a).addScaledVector(pole, sqrt(max(0, l1 * l1 - a * a)));
    point(U, F.position, bend); point(F, H.position, ray.multiplyScalar(len).sub(bend)); point(H, shaft[side], along); turned(R, H);
  }
}

// The turn round the length of the arm is shared: half of it in the forearm, as bones do, so the wrist does not wring.
function share(B, side, k) {
  const F = B['forearm_' + side].quaternion, H = B['hand_' + side], q = H.quaternion; d.copy(H.position).normalize();
  const along = q.x * d.x + q.y * d.y + q.z * d.z, turn = 2 * Math.atan2(along, q.w), half = Math.atan2(sin(turn), cos(turn)) * .5 * k;
  F.multiply(goal.setFromAxisAngle(d, half)); q.premultiply(goal.setFromAxisAngle(d, -half));
}

// ---------- the body in the way: a few round bars from bone to bone, and the shaft keeps clear of them and of the ground
// [from bone, to bone, how thick] or [bone, how thick, from, to] in the axes of that bone: hair, umbrella, hem, long skirt, gourd, cloak
const BARS = [['hips', 'chest', .18], ['hips', .2, [0, -.2, 0], [0, 0, 0]], ['chest', 'neck', .15], ['thigh_l', 'shin_l', .125], ['thigh_r', 'shin_r', .125], ['shin_l', 'foot_l', .075], ['shin_r', 'foot_r', .075], ['head', .20, [0, .02, 0], [0, .2, 0]], ['chest', .085, [-.24, .22, -.165], [.28, -.4, -.17]],
  ['x_k0', .085, [-.01, -.06, .025], [-.01, -.14, .025]], ['x_k1', .085, [.03, -.06, .025], [.03, -.14, .025]], ['x_k5', .085, [-.01, -.06, .02], [-.01, -.14, .02]],
  ['x_m0', .09, [0, .16, .01], [-.02, -.16, -.01]], ['x_m1', .09, [0, .16, .03], [-.01, -.16, .03]], ['x_m5', .09, [.01, .16, 0], [.03, -.16, -.02]],
  ['x_gourd', .115, [-.025, -.03, .01], [-.025, -.12, .01]], ['x_cr1', .1, [.03, -.04, 0], [.03, -.25, 0]]];
const bars = BARS.map(b => ({ a: V(), ab: V(), l: 1, r: 0 })), s = V(), c = V();
function shape(B, broad, wide) { BARS.forEach(([a, b, r, to], i) => {
  const o = bars[i], own = typeof b === 'number'; o.r = !B[a] ? 0 : (own ? b : r) + (!B.x_m0 ? 0 : a[2] === 'k' ? .05 : a[0] === 't' ? .025 : 0) + (broad && (a === 'x_cr1' || a === 'hips' || a === 'chest' && !own) ? .06 : 0); if (!o.r) return; if (wide && a === 'head') o.r = .29;
  spot(o.a, B[a], own ? c.set(...r) : null); if (own) { c.set(...to); if (B.x_m0 && a[2] === 'k') c.y = -.38; spot(o.ab, B[a], c); } // a long skirt reaches to the knee
  else spot(o.ab, B[b]); o.ab.sub(o.a); o.l = o.ab.lengthSq() || 1;
}); }
function free(lo, hi, floor) {
  for (let j = 0; j <= 13; j++) {
    const l = lo + (hi - lo) * j / 13;
    for (const o of bars) {
      if (!o.r) continue;
      s.copy(at).addScaledVector(dir, l); const u = max(0, min(1, c.copy(s).sub(o.a).dot(o.ab) / o.l)); c.copy(o.a).addScaledVector(o.ab, u); s.sub(c);
      const e = s.length(), in_ = o.r - e; if (in_ <= 0) continue; s.multiplyScalar(in_ / max(e, .01));
      if (Math.abs(l) < .3) at.addScaledVector(s, .8); else dir.addScaledVector(s, .8 / l).normalize(); // near the hands it moves aside, further off it turns away
    }
  }
  if (floor != null) for (const l of [lo, hi]) { const y = at.y + dir.y * l - floor; if (y < .025) { const side = sqrt(max(1e-4, 1 - dir.y * dir.y)); dir.y = max(-.98, min(.98, dir.y + (.025 - y) / l)); const k = sqrt(1 - dir.y * dir.y) / side; dir.x *= k; dir.z *= k; } }
}

export function createHold() {
  let two = 0;
  return {
    get weight() { return two; },
    reset() { two = 0; },
    // row: the present numbers. on: both hands belong on it now. own: the right hand goes where the row says (else where the
    // arm already is, for a spell that swings the weapon). floor: height of the ground under the feet, in the axes of the body
    apply(B, row, dt, kind, { on, own, weight, fast, floor }) {
      two += ((on ? 1 : 0) - two) * (1 - exp(-dt * (fast ? 40 : 22))); if (two < .004) { if (!on) two = 0; return 0; }
      const k = two * weight, cp = cos(row[2]), size = HAND[kind], [tail, tip] = ENDS[kind];
      spot(sr, B.upperarm_r); spot(sl, B.upperarm_l);
      if (own) { dir.set(sin(row[1]) * cp, sin(row[2]), cos(row[1]) * cp); at.set(row[17] - (B.x_cr1 && kind === 'spear' ? .08 : 0), row[18], row[19]).add(up.copy(sr).add(sl).multiplyScalar(.5)); }
      else { turned(R, B.hand_r); dir.copy(GRIP).applyQuaternion(R); spot(at, B.hand_r, FIST); }
      const lo = (tail - AT[kind]) * size, hi = (tip - AT[kind]) * size; shape(B, B.x_cr1 && kind === 'staff', kind === 'greatsword'); for (let i = 0; i < 4; i++) free(lo, hi, floor);
      // Both arms are short. Solve them whole, and bring the weapon nearer by what the left hand is still short of
      save(B, 0); save(B, 3);
      for (let i = 0; i < 14; i++) {
        reach(B, 'r', at, dir); spot(at, B.hand_r, FIST); reach(B, 'l', left.copy(at).addScaledVector(dir, row[20]), dir);
        if (left.sub(spot(aim, B.hand_l, fist.l)).lengthSq() < 4e-6) break; at.addScaledVector(left, -1.05); if (i < 12) { free(lo, hi, floor); free(lo, hi, floor); } // the hands have the last word
      }
      if (k < 1) { // on its way there or back: the right one goes halfway, the left one to where the weapon then is
        back(B, 'r', 0, k); turned(R, B.hand_r); dir.copy(GRIP).applyQuaternion(R).normalize(); spot(at, B.hand_r, FIST);
        reach(B, 'l', left.copy(at).addScaledVector(dir, row[20]), dir); back(B, 'l', 3, k);
      }
      share(B, 'r', k); share(B, 'l', k);
      B.fingers_l.quaternion.premultiply(goal.setFromAxisAngle(Z, -1.21 * k)); B.thumb_l.quaternion.premultiply(goal.setFromAxisAngle(X, .45 * k));
      return k;
    },
  };
}
