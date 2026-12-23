// A layer on people.pose, after locomotion/foot planting and before cloth simulation.
// All motion is measured from the action's contact tick, including after attack-speed buffs.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { SHAFT } from '../moves.js';

const { sin, cos, exp, min, max, PI } = Math;
const V = (...a) => new T.Vector3(...a), Q = () => new T.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const q = Q(), base = Q(), goal = Q(), axis = V(), d = V(), hand = V(), grip = V(...SHAFT.dir).normalize();
const clamp = x => min(1, max(x, 0)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const turn = (bone, ax, a) => bone.quaternion.premultiply(q.setFromAxisAngle(ax, a));
function align(bone, local, direction, weight) {
  // Desired direction is expressed in avatar axes. Account for the chest and track the wrist as it turns.
  base.identity();
  for (let b = bone.parent; b?.isBone; b = b.parent) base.premultiply(b.quaternion);
  d.copy(direction).normalize().applyQuaternion(base.invert());
  axis.copy(local).normalize();
  bone.quaternion.slerp(goal.setFromUnitVectors(axis, d), weight);
}
function arm(B, side, w, theta, elevation, reach, blade, pitch, fist) {
  const upper = B['upperarm_' + side], fore = B['forearm_' + side], wrist = B['hand_' + side], sign = side === 'r' ? -1 : 1;
  // The elbow trails below and outside the wrist, straightening only at contact.
  const x = sin(theta) * cos(elevation), y = sin(elevation), z = cos(theta) * cos(elevation);
  align(upper, fore.position, hand.set(x + sign * .22, y - .69 * (1 - reach), z - .29 * (1 - reach)), w);
  align(fore, wrist.position, hand.set(x - sign * .12, y + .55 * (1 - reach), z + .34 * (1 - reach)), w);
  if (fist) {
    align(wrist, side === 'r' ? grip : leftGrip, hand.set(sin(blade) * cos(pitch), sin(pitch), cos(blade) * cos(pitch)), w);
    turn(B['fingers_' + side], Z, -sign * 1.21 * w);
    turn(B['thumb_' + side], X, .45 * w);
  } else wrist.quaternion.slerp(goal.identity(), w);
}
const leftGrip = V(-grip.x, grip.y, grip.z);

export function createPose() {
  let fight, options, time, strike, impact = 0, kick = 0;
  let amount = 0, dodge = 0, hover = 0, thrust = 0, tilt = 0, aim = 0;
  function body(c, dt) {
    const B = c.bones, H = fight.hero, a = H.action, swing = a?.kind === 'swing';
    const w = amount, air = H.hover > 0, flying = H.flight === 'glide', grab = H.flight === 'dive';
    const twitch = 1 - exp(-dt * 29), blend = 1 - exp(-dt * 18);
    const isCast = !!a && !swing;
    const castTime = a?.t || 0, chant = a?.kind === 'channel';
    const lift = isCast ? 1 - smooth((castTime - .03) / .16) : 0;
    aim += ((isCast ? 1 : 0) - aim) * twitch;
    hover += ((air ? 1 : 0) - hover) * blend;
    dodge += ((H.dodge > 0 ? smooth(H.dodge / .12) : 0) - dodge) * twitch;
    if (strike !== a) { strike = a; impact = 0; }
    impact = max(0, impact - dt);
    kick = max(0, kick - dt * 5);
    const heavy = a?.combo === 3, reverse = a?.combo === 2, direction = reverse ? -1 : 1;
    const hit = max(.035, a?.contact || .12), t = impact > 0 ? hit : castTime;
    const rel = (t - hit) / hit, follow = a ? smooth((t - hit - .052) / max(.05, a.duration - hit - .052)) : 1;
    const family = options.stats?.family, bow = family === 'bow', book = family === 'book', staff = family === 'staff';
    const ranged = bow || book || staff;
    const sweep = smooth((rel + .62) / 1.20), speed = sin(sweep * PI);
    // Draw back, cut through, follow through. The reverse stroke starts where the first ends.
    const yaw = (sweep - .5) * (heavy ? 1.55 : 3.17) * direction;
    const shot = swing ? (1 - follow) * smooth(t / .042) : 0;
    const force = ranged ? 0 : shot;
    thrust += (force * yaw - thrust) * (swing ? 1 : blend);
    tilt += (force * (heavy ? 1.52 - 2.22 * sweep : direction * (.49 - sweep * .91)) - tilt) * (swing ? 1 : blend);
    const lean = (.12 + (heavy ? .55 : .23) * force * sweep + .51 * dodge - .15 * hover - .31 * kick + (grab ? .45 : 0)) * w;
    const twist = (thrust * .49 - .17 + aim * .42 - dodge * .63 + (bow ? .35 * shot : 0)) * w;
    turn(B.spine, X, lean * .55); turn(B.chest, X, lean * .45);
    turn(B.spine, Y, twist * .46); turn(B.chest, Y, twist * .54);
    turn(B.neck, Y, -twist * .62); turn(B.neck, X, -lean * .62);
    turn(B.head, Z, kick * .2);
    // The base clip still owns JUMP and the feet. A small lunge is absorbed by the knees.
    const load = .17 * force + .51 * dodge + .14 * kick;
    B.hips.position.y -= .18 * load;
    B.hips.position.z += .074 * force * speed;
    for (const side of ['l', 'r']) {
      const knee = .45 * load + hover * (side === 'l' ? .48 : .22);
      turn(B['thigh_' + side], X, -knee);
      turn(B['shin_' + side], X, knee * 1.92);
      turn(B['foot_' + side], X, -.83 * knee);
    }
    const dual = family === 'dual' || family === 'gauntlets';
    const ignite = a?.skill === 7 ? aim : 0, h = force * speed, low = hover * (flying ? 1.1 : .68);
    const stance = -.62 * (1 - force) + thrust - dodge * 1.38 - low * .9;
    if (ranged) {
      const snap = shot * smooth((rel + .57) / .62);
      arm(B, 'r', w, -.52 + .73 * shot - .71 * dodge, -.47 + .56 * shot + .31 * dodge,
        .34 + .64 * (staff ? snap : shot), -.37 + .46 * shot, 1.24 - (staff ? .91 * snap : 0), !book);
    } else {
      arm(B, 'r', w, stance, -.68 * (1 - force) + tilt * .62 + .57 * ignite + .43 * dodge,
        .26 + .72 * h, -.51 * (1 - force) + thrust - 1.91 * dodge - low, .26 * (1 - force) + tilt + 1.11 * ignite, true);
    }
    const raise = aim * (chant ? .61 * lift - .04 + .041 * sin(time * 29) : .93 - .89 * smooth((castTime - .08) / .15));
    const guard = (H.counter > 0 ? 1 : 0);
    if (bow && swing) {
      // Draw to the cheek, then let the hand carry on behind the string.
      const draw = shot * smooth(t / hit);
      arm(B, 'l', w, .4 - 1.11 * shot + draw * .18, -.61 + shot * .96, .16 + .54 * shot - .68 * draw, .13, 1.4, true);
      align(B.upperarm_l, B.forearm_l.position, hand.set(.29, -.17, -.81), draw);
      align(B.forearm_l, B.hand_l.position, hand.set(-.65, .49, .81), draw);
    } else {
      arm(B, 'l', w, .4 + .68 * low + .78 * force - aim * .39 - guard * .69, -.61 * (1 - aim) + raise + .45 * low + .84 * guard, .16 + .76 * aim, .59 - thrust * .6, .32, dual || options.stats?.shield);
    }
    if (hover > .01) {
      // The robe comes up softly in the updraft. Hair and loose bones still run through people.swing.
      B.hips.position.y += .034 * sin(time * 4.7) * hover;
      turn(B.spine, Z, .047 * sin(time * 3.2) * hover);
    }
  }
  function pose(f, extra, dt, o) {
    fight = f; options = o; time = (time || 0) + dt;
    if (!f || !f.hero || extra.body && extra.body !== body) {
      if (extra.body === body) extra.body = null;
      amount = dodge = hover = aim = tilt = thrust = kick = 0; strike = null; return;
    }
    amount += (1 - amount) * (1 - exp(-dt * 24));
    extra.body = body;
    if (f.hero.action && !f.hero.dodge) extra.yaw = f.hero.action.yaw ?? extra.yaw;
  }
  return { pose, hit() { impact = .042; }, hurt() { kick = 1; } };
}
