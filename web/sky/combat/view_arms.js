// Two hands. Where the fists are and where the blades point, blow by blow, for every weapon that needs both; the arms are then
// solved to that, so a hand is on its grip and never beside it. The body goes first: hips and shoulders turn, the blade follows.
// Only the picture. When a blow lands is decided by the rules (rt_hero.js): 1 on the clock below is always that moment.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { SHAFT } from '../moves.js';
import { pairOf } from './view_chain.js'; // CHAIN

const { sin, cos, exp, min, max, sqrt, abs, PI } = Math, V = (...a) => new T.Vector3(...a), Q = () => new T.Quaternion();
const mix = (a, b, k) => a + (b - a) * k, clamp = x => min(1, max(0, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

// The hollow of a closed hand, and how a stick runs through it (view_carry.js hangs the weapons on the same two).
const HOLD = { r: V(-.026, -.0655, -.001), l: V(.026, -.0655, -.001) }, g0 = V(...SHAFT.dir).normalize(), GRIP = { r: g0, l: V(-g0.x, g0.y, g0.z) };

// time | shoulders turn, lean, bank | weight aside, down, forward | right fist x, y, z | its blade yaw, pitch | left fist | its blade | front foot
// Fists are measured from the middle between the shoulders, metres: x to the left, y up, z ahead. Yaw 0 is straight ahead, + is left.
const DUAL = {
  guard: [0, -.22,.13,.02, .008,.055,0, -.25,-.13,.09, -.62,.78, .13,-.21,.30, -.34,.42, 0],
  1: [ // the right one, from high outside through the middle; the left one is drawn back meanwhile
    [.42, -.66,.05,.12, .034,.075,-.03, -.35,.08,-.07, -1.55,.86, .17,-.20,.28, .30,.36, .02],
    [1,    .24,.30,-.06, -.020,.105,.10, -.02,-.10,.45, .03,-.07, .31,-.14,.10, 1.10,.52, .10],
    [1.7,  .66,.33,-.15, -.036,.118,.11, .20,-.30,.28, 1.28,-.52, .36,-.02,-.02, 1.55,.80, .11],
    [2.6,  .62,.22,-.12, -.028,.09,.07, .17,-.31,.25, 1.22,-.46, .37,.05,-.07, 1.66,.92, .08],
    [3.6,  .56,.15,-.09, -.020,.07,.02, .09,-.27,.27, .86,-.14, .37,.08,-.08, 1.66,.94, .05]],
  2: [ // the left one, back the other way; the right one is drawn back
    [.38,  .70,.08,-.13, -.036,.078,-.01, .06,-.25,.28, .62,.04, .37,.10,-.08, 1.66,.92, .04],
    [1,   -.24,.29,.06, .018,.102,.10, -.29,-.17,.13, -.92,.40, .02,-.10,.45, -.03,-.07, -.02],
    [1.7, -.66,.31,.15, .036,.115,.10, -.36,-.02,0, -1.45,.72, -.20,-.30,.28, -1.28,-.50, -.04],
    [2.6, -.56,.18,.11, .028,.088,.05, -.36,.08,-.05, -1.45,.92, -.15,-.28,.28, -1.12,-.34, -.02],
    [3.6, -.18,.02,.04, .010,.06,-.01, -.33,.15,-.05, -1.22,1.02, .07,-.13,.31, -.28,.38, 0]],
  3: [ // both from above, crosswise
    [.36, -.06,-.14,0, 0,.055,-.05, -.33,.25,-.05, -1.02,1.22, .33,.25,-.05, 1.02,1.22, .03],
    [.62,  0,-.02,0, 0,.08,0, -.27,.21,.13, -.74,.92, .27,.21,.13, .74,.92, .10],
    [1,    .05,.42,0, 0,.145,.16, -.04,-.06,.46, .10,-.02, .05,-.13,.43, -.10,-.02, .17],
    [1.6,  .04,.56,0, 0,.185,.17, .19,-.32,.30, .98,-.62, -.19,-.36,.27, -.98,-.62, .18],
    [2.5,  0,.42,0, 0,.155,.12, .16,-.35,.27, .92,-.56, -.16,-.38,.24, -.92,-.56, .14],
    [3.6, -.18,.16,.02, .006,.07,.01, -.19,-.18,.15, -.50,.52, .13,-.23,.29, -.26,.32, .02]],
  4: [ // round your own axis with both arms out: the first blade lands, the second follows it round
    [.40, -.92,.10,.12, .04,.10,-.04, -.36,-.04,-.10, -1.95,.16, .02,-.16,.33, -.95,.12, .02],
    [1,    .18,.22,-.05, -.01,.12,.10, -.05,-.11,.45, .04,-.03, .28,-.10,.18, .95,.10, .10],
    [1.5,  .20,.16,-.05, 0,.11,.06, -.24,-.10,.32, -.55,-.02, .41,-.08,.05, 1.50,.02, .05],
    [2.3,  .05,.12,0, 0,.09,.03, -.40,-.08,.09, -1.40,.02, .41,-.08,.05, 1.46,.02, .02],
    [3.6, -.20,.13,.02, .006,.06,0, -.26,-.14,.10, -.66,.70, .14,-.21,.29, -.32,.40, 0]],
};
const KITS = { dual: DUAL };
export const twoHanded = family => KITS[family] || null;
// Which blade cuts in this blow: 1 the right one, 2 the left one, 3 both. For the trails.
export const cutting = combo => combo === 1 ? 1 : combo === 2 ? 2 : 3;

// Monotone through uneven times, as in view_pose.js: it settles where the direction turns and keeps its speed through the contact.
const slope = (a, b, c, i) => { if (!a || !c) return 0; const u = (b[i] - a[i]) / (b[0] - a[0]), v = (c[i] - b[i]) / (c[0] - b[0]); return u * v > 0 ? 2 * u * v / (u + v) : 0; };
function sample(out, from, keys, t) {
  let j = 0; while (j + 1 < keys.length && keys[j][0] < t) j++;
  const b = keys[j], a = keys[j - 1] || from, before = j === 1 ? from : keys[j - 2], after = keys[j + 1], span = b[0] - a[0], k = clamp((t - a[0]) / span);
  const u = k * (1 - k) * (1 - k) * span, v = k * k * (k - 1) * span, f = smooth(k);
  for (let i = 1; i < b.length; i++) out[i] = mix(a[i], b[i], f) + u * slope(before, a, b, i) + v * slope(a, b, after, i);
}

// ------------------------------------------------------------------ an arm, solved
const p = V(), h = V(), root = V(), elbow = V(), wrist = V(), ray = V(), pole = V(), d = V(), ax = V(), q = Q(), par = Q(), inv = Q(), goal = Q(), was = [Q(), Q(), Q()];
// where a bone is and how it is turned, in the axes of the whole body
function place(bone, at, rot) { at.copy(bone.position); rot.copy(bone.quaternion); for (let b = bone.parent; b?.isBone; b = b.parent) { at.applyQuaternion(b.quaternion).add(b.position); rot.premultiply(b.quaternion); } }
function aim(bone, along, to) { par.identity(); for (let b = bone.parent; b?.isBone; b = b.parent) par.premultiply(b.quaternion); d.copy(to).normalize().applyQuaternion(inv.copy(par).invert()); bone.quaternion.setFromUnitVectors(ax.copy(along).normalize(), d); }
const POLE = { r: V(-.62, -.70, -.34), l: V(.62, -.70, -.34) };
// The fist of this side goes to `at` with its stick along `dir`. Three rounds: the turn of the wrist moves the wrist.
export function reach(B, s, at, dir, w = 1) {
  const upper = B['upperarm_' + s], fore = B['forearm_' + s], hand = B['hand_' + s], L1 = fore.position.length(), L2 = hand.position.length();
  was[0].copy(upper.quaternion); was[1].copy(fore.quaternion); was[2].copy(hand.quaternion); place(upper, root, q);
  for (let i = 0; i < 4; i++) {
    place(hand, p, q); wrist.copy(at).sub(h.copy(HOLD[s]).applyQuaternion(q)); ray.copy(wrist).sub(root); const len = min(L1 + L2 - .0006, max(.09, ray.length())); ray.normalize();
    pole.copy(POLE[s]).addScaledVector(ray, -POLE[s].dot(ray)).normalize(); const along = (len * len + L1 * L1 - L2 * L2) / (2 * len);
    elbow.copy(ray).multiplyScalar(along).addScaledVector(pole, sqrt(max(0, L1 * L1 - along * along))); aim(upper, fore.position, elbow); aim(fore, hand.position, ray.multiplyScalar(len).sub(elbow)); aim(hand, GRIP[s], dir);
  }
  if (w < 1) { upper.quaternion.copy(goal.copy(was[0]).slerp(upper.quaternion, w)); fore.quaternion.copy(goal.copy(was[1]).slerp(fore.quaternion, w)); hand.quaternion.copy(goal.copy(was[2]).slerp(hand.quaternion, w)); }
}
export function fist(B, s, out) { place(B['hand_' + s], out, q); return out.add(h.copy(HOLD[s]).applyQuaternion(q)); } // where that hand really holds something

// ------------------------------------------------------------------ for one figure
export function createArms() {
  const now = new Float64Array(18), from = new Float64Array(18), mid = V(), at = V(), dir = V(), a = V(), b = V(), r = Q();
  let kit = null, own = 0, heavies = 0, last = null, spin = 0, foot = 0, lift = 0;
  const aimed = (yaw, pitch) => dir.set(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
  return {
    get spin() { return spin; }, get foot() { return foot; }, get lift() { return lift; }, get own() { return own; },
    clear() { own = spin = foot = lift = 0; last = null; if (kit) { now.set(kit.guard); from.set(kit.guard); } },
    begin(family) { const k = twoHanded(family); if (k !== kit) { kit = k; if (k) now.set(k.guard); } from.set(now); from[0] = 0; },
    // round your own axis: asked before the figure is placed. A turn that is broken off is finished quickly, never snapped back
    turn(family, act, phase, dt) {
      if (act !== last) { if (act?.kind === 'swing' && act.combo === 3 && !act.form) heavies++; last = act; }
      if (act?.kind === 'swing' && act.combo === 3 && !act.form && !(heavies % 2) && twoHanded(family)?.[4]) spin = 2 * PI * smooth((phase - .93) / 2.35);
      else if (spin) { spin += dt * 26; if (spin >= 2 * PI) spin = 0; }
      return spin;
    },
    // every picture: what is going on, and the row of the body that goes with it. `row` is the one of view_pose.js
    step(family, act, phase, row, age, time, dt, stoop, body) {
      const k = twoHanded(family); if (k !== kit) this.begin(family); if (!k) { own = 0; return false; }
      const swing = act?.kind === 'swing'; own += ((act && !swing ? 0 : 1) - own) * (1 - exp(-dt * (swing ? 60 : 24)));
      const was = foot;
      if (swing) {
        const rows = act.form && pairOf(act.form, k) || (act.combo === 3 && !(heavies % 2) && k[4] ? k[4] : k[act.combo] || k[1]); sample(now, from, rows, phase);
        const low = stoop * smooth((phase - .35) / .5) * (1 - .8 * smooth((phase - 1.25) / 1.1)); now[11] -= .4 * low; now[16] -= .4 * low; now[8] -= .05 * low; now[13] -= .05 * low; now[2] += .2 * low; now[5] += .07 * low;
      } else { const f = smooth(age / .2), e = sin(time * 3.71); for (let i = 1; i < 18; i++) now[i] = mix(from[i], k.guard[i], f); now[8] += .007 * e; now[13] += .006 * sin(time * 3.71 - .5); now[11] += .04 * e; now[16] -= .035 * e; now[2] += .012 * e; }
      foot = now[17]; lift = mix(lift, min(.07, abs(foot - was) / max(dt, 1e-3) * .035), 1 - exp(-dt * 40));
      if (body) for (let i = 1; i < 7; i++) row[i + 5] = now[i];
      return true;
    },
    // after the body has its place: both arms to their grips. stride: -1..1, the legs, so arms go along when you run
    solve(B, w, stride = 0) {
      const k = own * w; if (!kit || k < .002) return; place(B.upperarm_l, a, r); place(B.upperarm_r, b, r); mid.addVectors(a, b).multiplyScalar(.5);
      reach(B, 'r', at.set(now[7], now[8] + abs(stride) * .012, now[9] + stride * .045).add(mid), aimed(now[10], now[11] - stride * .05), k);
      reach(B, 'l', at.set(now[12], now[13] + abs(stride) * .012, now[14] - stride * .045).add(mid), aimed(now[15], now[16] + stride * .05), k);
    },
  };
}
