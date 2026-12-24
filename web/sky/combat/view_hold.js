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
export const AT = { greatsword: .055, katana: .06, hammer: .06, staff: .24, spear: -.34 };
export const both = family => family in AT;
// How large in the hand: a sword as long as a leg, a spear as tall as who carries it. And where a shaft begins and ends.
export const HAND = { sword: .9, katana: .9, dual: .92, greatsword: .95, spear: .92, staff: .92, hammer: .92, bow: .92, gauntlets: .8 };
const ENDS = { greatsword: [-.35, 1.19], katana: [-.24, 1.02], hammer: [-.44, .86], staff: [-.6, 1.2], spear: [-.6, 1.29] };

const fist = { r: FIST, l: V(-FIST.x, FIST.y, FIST.z) }, shaft = { r: GRIP, l: V(-GRIP.x, GRIP.y, GRIP.z) };
const up = V(), dir = V(), ray = V(), pole = V(), bend = V(), at = V(), aim = V(), left = V(), wrist = V(), sl = V(), sr = V(), d = V(), n = V();
const R = Q(), base = Q(), goal = Q(), keep = [Q(), Q(), Q()], parts = ['upperarm_', 'forearm_', 'hand_'], X = V(1, 0, 0), Z = V(0, 0, 1);

// where a point of a bone is, and how the bone is turned, in the axes of the body
function spot(out, bone, p) { p ? out.copy(p) : out.set(0, 0, 0); for (let b = bone; b?.isBone; b = b.parent) out.multiply(b.scale).applyQuaternion(b.quaternion).add(b.position); return out; }
function turned(out, bone) { out.identity(); for (let b = bone; b?.isBone; b = b.parent) out.premultiply(b.quaternion); return out; }
function point(bone, local, want) { turned(base, bone.parent); d.copy(want).normalize().applyQuaternion(base.invert()); bone.quaternion.setFromUnitVectors(n.copy(local).normalize(), d); }

// one arm: the hollow of the fist on `p`, the shaft through it along `along`, the elbow down and out
function reach(B, side, p, along, k) {
  const U = B['upperarm_' + side], F = B['forearm_' + side], H = B['hand_' + side], sign = side === 'r' ? -1 : 1, l1 = F.position.length(), l2 = H.position.length();
  const from = spot(side === 'r' ? sr : sl, U); parts.forEach((q, i) => keep[i].copy(B[q + side].quaternion));
  turned(R, H);
  for (let i = 0; i < 5; i++) { // where the wrist must be depends on how the hand is turned, and that on the arm
    wrist.copy(fist[side]).applyQuaternion(R).negate().add(p); ray.copy(wrist).sub(from);
    const len = max(.09, min(l1 + l2 - .0015, ray.length())); ray.normalize();
    pole.set(.62 * sign, -1, -.24).addScaledVector(ray, -pole.dot(ray)).normalize();
    const a = (len * len + l1 * l1 - l2 * l2) / (2 * len);
    bend.copy(ray).multiplyScalar(a).addScaledVector(pole, sqrt(max(0, l1 * l1 - a * a)));
    point(U, F.position, bend); point(F, H.position, ray.multiplyScalar(len).sub(bend)); point(H, shaft[side], along); turned(R, H);
  }
  if (k < 1) parts.forEach((q, i) => { const b = B[q + side]; goal.copy(b.quaternion); b.quaternion.slerpQuaternions(keep[i], goal, k); });
}
const LONG = .222 + .204 + .058; // how far a fist can be from its shoulder with a little bend left in the elbow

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
      if (own) { dir.set(sin(row[1]) * cp, sin(row[2]), cos(row[1]) * cp); at.set(row[17], row[18], row[19]).add(up.copy(sr).add(sl).multiplyScalar(.5)); }
      else { turned(R, B.hand_r); dir.copy(GRIP).applyQuaternion(R); spot(at, B.hand_r, FIST); }
      if (floor != null) for (const end of [tip, tail]) { // a point goes to the ground, never through it
        const l = (end - AT[kind]) * size, y = at.y + dir.y * l - floor; if (y < .02) { dir.y += (.02 - y) / l; dir.normalize(); }
      }
      // both arms are short: bring the weapon as near as the farthest one asks
      for (let i = 0; i < 9; i++) {
        left.copy(at).addScaledVector(dir, row[20]).sub(sl); let e = left.length() - LONG, moved = 0; if (e > 0) { at.addScaledVector(left.normalize(), -e); moved = e; }
        aim.copy(at).sub(sr); e = aim.length() - LONG; if (e > 0) { at.addScaledVector(aim.normalize(), -e); moved += e; } if (moved < 2e-4) break;
      }
      reach(B, 'r', at, dir, k);
      // and the left one closes round what the right one really holds
      turned(R, B.hand_r); dir.copy(GRIP).applyQuaternion(R).normalize(); spot(at, B.hand_r, FIST);
      reach(B, 'l', left.copy(at).addScaledVector(dir, row[20]), dir, k);
      B.fingers_l.quaternion.premultiply(goal.setFromAxisAngle(Z, -1.21 * k)); B.thumb_l.quaternion.premultiply(goal.setFromAxisAngle(X, .45 * k));
      return k;
    },
  };
}
