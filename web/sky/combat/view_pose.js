// Combat is layered on the shipping locomotion rigs, before hair, sleeves and cloth.
// Contact is the clock for every cut, including accelerated swings. The authored
// recovery pose becomes the first key of a buffered follow-up or a dodge cancel.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { SHAFT } from '../moves.js';
import { DT } from './rt_space.js';
import { TIMING } from './rt_hero.js';
import { BY_ID } from '../echo/rules/species.js';
import { manner, mannerOf } from './view_manner.js'; // DODGE
import { POSE, BONES, LASTING } from './spell_pose.js'; // SPELLS-1
import { shoot, bowArm } from './view_shoot.js'; // SPELLS-TWO
import { createArms, twoHanded } from './view_arms.js'; // ARMS: weapons for two hands

const shieldRests = f => f === 'greatsword' || f === 'katana' || f === 'hammer' || f === 'spear' || f === 'staff' || f === 'bow'; // both hands are full: it stays on the back (view_carry.js)
const { sin, cos, exp, min, max, abs, sqrt, hypot, atan2, PI } = Math;
const V = (...a) => new T.Vector3(...a), Q = () => new T.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const q = Q(), base = Q(), goal = Q(), axis = V(), d = V(), hand = V(), grip = V(...SHAFT.dir).normalize();
const knuckles = { r: V(-.6428, -.766, 0), l: V(.6428, -.766, 0) }; // a gauntlet strikes with these
const leftGrip = V(-grip.x, grip.y, grip.z), sides = ['l','r'];
const clamp = x => min(1, max(x, 0)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const mix = (x, y, w) => x + (y - x) * w;
const turn = (bone, ax, a) => bone.quaternion.premultiply(q.setFromAxisAngle(ax, a));

// Time 1 is the hit, 3.6 the end of recovery. Angles in radians and offsets in metres.
// time | blade yaw/pitch | right arm yaw/pitch/extension | torso yaw/lean/bank |
// weight shift right-left/down/forward | free arm yaw/pitch/extension
const guard = [0, -.62, .32, -.6,-.52,.23, -.19,.14,.02, .012,.051,0, .35,-.39,.24];
const cuts = [
  null,
  [ // diagonal draw from the right, ending across the left hip
    [.37, -1.26,.62, -.99,-.16,.41, -.58,.06,.12, .029,.084,-.026, .16,-.16,.53],
    [1,    .04,-.09,  .23, .06,.99,  .21,.31,-.06, -.021,.099,.098, 1.33,-.28,.41],
    [1.96, 1.58,-.52, 1.18,-.21,.69, .78,.37,-.17, -.041,.121,.121, 1.92,-.32,.56],
    [2.67, 1.71,-.43, 1.03,-.33,.36, .55,.25,-.11, -.028,.087,.07, 1.73,-.37,.39],
    [3.6, 1.14,-.27, .73,-.21,.27, .24,.17,-.05, -.008,.066,.015, 1.26,-.32,.24],
  ],
  [ // rising backhand. Keep the point clear of the face on the way to high guard.
    [.33, 1.51,-.42, 1.04,-.24,.47, .61,.26,-.15, -.032,.105,.041, 1.62,-.28,.45],
    [1,   .10, .02,   .06,.05,.97, .04,.23,.04, -.011,.092,.102, 1.29,-.25,.48],
    [1.91,-1.47,.73,-1.14,.42,.76,-.77,.08,.19, .035,.081,.046, .11,-.23,.38],
    [2.69,-1.73,.94,-1.31,.43,.44,-.65,.03,.13, .028,.058,-.017, .03,-.16,.31],
    [3.6,-1.04,.83,-.93,.11,.34,-.39,.06,.09, .022,.062,-.026, .19,-.28,.27],
  ],
  [ // overhead finisher. Unwind the hips first, compress the knees after impact.
    [.34,-.87,1.53,-.76,.73,.47,-.6,-.13,.14, .041,.083,-.057, .32,.36,.33],
    [.61,-.3,1.76,-.18,.99,.67,-.39,-.06,.08, .027,.062,-.018, .52,.46,.54],
    [1,   .06,.01, .11,.12,.99, .25,.47,-.08, -.04,.138,.152, 1.52,-.22,.58],
    [1.68,.46,-.54,.41,-.26,.89,.53,.73,-.14, -.061,.194,.181, 2.19,-.24,.73],
    [2.42,.51,-.48,.46,-.31,.49,.43,.51,-.11, -.051,.152,.117, 1.96,-.45,.49],
    [3.6,-.51,.21,-.54,-.58,.2,-.12,.19,.04, .006,.073,.012, .54,-.46,.21],
  ],
];
const slide = [
  [.24,-1.58,.33,-1.21,-.31,.59,-.48,.43,.14, .02,.16,.056, .04,-.27,.65],
  [.54,-2.36,.1,-1.94,-.32,.82,-.67,.81,.21, .03,.266,.128, -.21,-.26,.94],
  [.78,-2.17,.03,-1.63,-.43,.68,-.56,.68,.13, .01,.23,.111, .14,-.44,.63],
  [1,  -.94,.24,-.88,-.56,.37,-.34,.27,.07, .006,.108,.037, .42,-.49,.28],
];

// Monotone cubic interpolation through uneven key times. A change of sign
// settles on a key, while a blade travelling through contact keeps its velocity.
function slope(a, b, c, i) {
  if (!a || !c) return 0;
  const u = (b[i] - a[i]) / (b[0] - a[0]), v = (c[i] - b[i]) / (c[0] - b[0]);
  return u * v > 0 ? 2 * u * v / (u + v) : 0;
}
function sample(out, from, keys, t) {
  let j = 0;
  while (j + 1 < keys.length && keys[j][0] < t) j++;
  const b = keys[j], a = keys[j-1] || from, before = j === 1 ? from : keys[j-2], after = keys[j+1];
  const span = b[0] - a[0], k = clamp((t - a[0]) / span);
  const u = k * (1 - k) * (1 - k) * span, v = k * k * (k - 1) * span, f = smooth(k);
  for (let i = 1; i < out.length; i++) {
    out[i] = mix(a[i], b[i], f) + u * slope(before,a,b,i) + v * slope(a,b,after,i);
  }
}
function blend(out, from, weight) {
  for (let i = 1; i < out.length; i++) out[i] = mix(from[i], out[i], weight);
}
function align(bone, local, direction, weight) {
  base.identity();
  for (let b = bone.parent; b?.isBone; b = b.parent) base.premultiply(b.quaternion);
  d.copy(direction).normalize().applyQuaternion(base.invert());
  axis.copy(local).normalize();
  bone.quaternion.slerp(goal.setFromUnitVectors(axis, d), weight);
}
function arm(B, side, w, theta, elevation, reach, blade, pitch, fist, punch) {
  const upper = B['upperarm_' + side], fore = B['forearm_' + side], wrist = B['hand_' + side], sign = side === 'r' ? -1 : 1;
  const x = sin(theta) * cos(elevation), y = sin(elevation), z = cos(theta) * cos(elevation);
  align(upper, fore.position, hand.set(x + sign * .22, y - .69 * (1 - reach), z - .29 * (1 - reach)), w);
  align(fore, wrist.position, hand.set(x - sign * .12, y + .55 * (1 - reach), z + .34 * (1 - reach)), w);
  if (fist) {
    align(wrist, punch ? knuckles[side] : side === 'r' ? grip : leftGrip, hand.set(sin(blade) * cos(pitch), sin(pitch), cos(blade) * cos(pitch)), w);
    turn(B['fingers_' + side], Z, -sign * 1.21 * w);
    turn(B['thumb_' + side], X, .45 * w);
  } else wrist.quaternion.slerp(goal.identity(), w);
}

// Preserve each ankle's terrain height and sole angle from moves.js while shifting
// weight between the feet. Solve the knee in the avatar's local forward plane.
// Running, sliding on the belly, jumping and climbing keep the original footwork.
const oldHip = V(), oldRot = Q(), ankle = V(), ray = V(), knee = V(), pole = V(), sole = Q();
function plant(B, side, w, slide, kneel = 0, foot_ = 0, lift = 0) { // ARMS: the front foot steps in
  const thigh = B['thigh_' + side], shin = B['shin_' + side], foot = B['foot_' + side];
  const sign = side === 'r' ? -1 : 1;
  ankle.copy(oldHip).add(ray.copy(thigh.position).applyQuaternion(oldRot));
  sole.copy(oldRot).multiply(thigh.quaternion);
  ankle.add(ray.copy(shin.position).applyQuaternion(sole));
  sole.multiply(shin.quaternion);
  ankle.add(ray.copy(foot.position).applyQuaternion(sole));
  sole.multiply(foot.quaternion);
  ankle.x += sign * (.073 + .033 * slide) * w;
  ankle.z -= sign * (.118 + .152 * slide) * w;
  if (sign > 0) ankle.y += .051 * slide * w;
  else if (foot_ || lift) { ankle.z += foot_ * w; ankle.y += lift * w; }
  if (kneel > 0) { ankle.z += (sign > 0 ? .2 : -.24) * kneel * w; if (sign < 0) ankle.y += .07 * kneel * w; } // left foot in front, right knee to the ground
  if (kneel > 0 && sign < 0) sole.multiply(q.setFromAxisAngle(X, .95 * kneel * w));
  sole.premultiply(q.setFromAxisAngle(Y, sign * (sign > 0 ? .43 : .15) * w));
  ray.copy(ankle).sub(B.hips.position).sub(pole.copy(thigh.position).applyQuaternion(B.hips.quaternion));
  const l1 = shin.position.length(), l2 = foot.position.length();
  const len = max(.13, min(l1 + l2 - .0003, ray.length()));
  ray.normalize();
  pole.set(.39 * sign, 0, 1);
  pole.addScaledVector(ray, -pole.dot(ray)).normalize();
  const along = (len * len + l1 * l1 - l2 * l2) / (2 * len);
  knee.copy(ray).multiplyScalar(along).addScaledVector(pole, sqrt(max(0, l1 * l1 - along * along)));
  align(thigh, shin.position, knee, w);
  align(shin, foot.position, ray.multiplyScalar(len).sub(knee), w);
  goal.copy(B.hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert().multiply(sole);
  foot.quaternion.slerp(goal, w);
}

// Gather at the shoulder before release. On held spells, send each repeat through
// the elbow and torso instead of oscillating the wrist at a constant frequency.
function casting(row, a, t) {
  const id = a.skill, fire = id === 7, beam = a.kind === 'channel';
  const shield = id === 23 || id === 24 || id === 26 || id === 29 || id === 35;
  const sky = id === 3 || id === 5 || id === 8 || id === 19 || id === 28 || id === 36 || id === 37;
  const hit = max(a.contact, .07), load = smooth(t / (hit * .56));
  const release = smooth((t - hit * .42) / (hit * .67));
  const delay = max(0, t - hit) % (id === 6 ? .16 : .2);
  const pulse = beam ? sin(PI * clamp(delay / .14)) * release : 0;
  const hold = beam || shield ? 1 : 1 - .63 * smooth((t - hit) / (a.duration - hit));
  row[1] = fire ? -.39 : -.69 - .52 * release;
  row[2] = fire ? .62 + .85 * load : .43 - .33 * release;
  row[3] = fire ? -.31 : -.68 - .65 * release;
  row[4] = fire ? .38 : -.51 + .24 * release;
  row[5] = .34 + .23 * release;
  row[6] = (fire ? .19 : .43 - .72 * release) * hold;
  row[7] = .09 - .19 * load + .37 * release - .068 * pulse;
  row[8] = .083 * (release - .4);
  row[9] = -.022 * load + .044 * release;
  row[10] = .078 + .026 * release - .01 * pulse;
  row[11] = -.023 * load + .095 * release;
  row[12] = .39 - (shield ? .75 : .64) * release;
  row[13] = fire ? .27 : (.81 * load + (sky ? .54 : -.84) * release) * hold + .05 * pulse;
  row[14] = .08 + (shield ? .39 : .91) * release * hold - .19 * pulse;
}

const tools = { smooth, clamp, mix, turn, align, X, Y, Z, V: V() }; // SPELLS-1
export function createPose() {
  const current = new Float64Array(guard), from = new Float64Array(guard);
  const look = [0,0,0], arms = createArms(); let stride = 0; // ARMS
  let fight, options, time = 0, yaw, drift, elapsed, mode, age;
  const stood = { x: 0, z: 0 }; let moved = 0; // DODGE: how fast the rules really move you, also in a blow
  let amount, planted, hover, rush, draw, kick, stop, recoil, gliding, dive, cover;
  let action = null, still = 0, after = 0, stoop = 0, push = 1, tilt = 0, weight = 1;
  // Stand still with the blade in it, then catch up: the length depends on the blow (view_impact.js).
  function clockOf(a) { if (stop < 0) return elapsed; const x = max(0, elapsed - stop), rest = max(.02, a.duration - stop), hold = min(still, rest * .5); return stop + x * (.05 + .95 * smooth((x - hold) / min(.1, rest - hold))); }
  const phaseOf = (a, t) => t < a.contact ? t / a.contact : 1 + 2.6 * (t - a.contact) / (a.duration - a.contact);
  function body(c, dt) {
    const B = c.bones, H = fight.hero, p = fight.player, a = action;
    const swinging = a?.kind === 'swing';
    const family = options.stats?.family, bow = family === 'bow', book = family === 'book', staff = family === 'staff';
    const dual = family === 'dual' || family === 'gauntlets', shield = options.stats?.shield;
    const sliding = !a && H.dodge > 0, state = a || (sliding ? 'slide' : null);
    const blendIn = 1 - exp(-dt * 22);
    const gait = p.ground && !p.rail && !p.glide && !p.slide && !p.belly;
    const settle = gait ? 1 - smooth((hypot(p.vx || 0, p.vz || 0) - .18) / 1.7) : 0;
    planted = mix(planted, settle, blendIn);
    hover = mix(hover, H.hover > 0 ? 1 : 0, blendIn);
    gliding = mix(gliding, H.flight === 'glide' ? 1 : 0, blendIn);
    dive = mix(dive, H.flight === 'dive' ? 1 : 0, blendIn);
    rush = mix(rush, sliding || swinging && moved > 3 ? 1 : 0, blendIn); // DODGE: a long step into the blow is a lunge, not two standing feet that glide
    const w = amount;
    if (mode !== state) {
      mode = state; age = 0; stop = -1;
      from.set(current); arms.begin(family);
    }
    age += dt; let clock = 0;
    current.set(guard);
    const breathe = sin(time * 3.71);
    current[2] += .067 * breathe;
    current[4] += .037 * breathe;
    current[6] += .041 * sin(time * 2.67);
    current[9] += .015 * sin(time * 2.67);
    current[10] += .009 * breathe;
    current[13] -= .046 * breathe;
    if (staff || bow) current[2] = 1.23 + .046 * breathe;
    if (shield && !shieldRests(family)) { current[12] = -.05; current[13] = -.15; current[14] = .45; }
    let pull = 0;
    if (a) {
      // Compress the first part of the follow-through on contact. It can only
      // advance from the last displayed frame, even when two ticks land at once.
      const t = clockOf(a);
      if (!swinging) {
        if (POSE[a.skill]) POSE[a.skill](current, a, t, tools); else casting(current, a, t); // SPELLS-1
        blend(current, from, smooth(t / min(.075, max(.046, a.contact * .68))));
      } else if (bow || book || staff) {
        pull = shoot(current, family, a, t); // SPELLS-TWO
        blend(current, from, smooth(t / (a.contact * .81)));
      } else {
        const phase = phaseOf(a, t);
        clock = phase; if (!twoHanded(family)) sample(current, from, manner(family, a.combo, cuts[a.combo] || cuts[1]), phase); // DODGE: each weapon in its own way
        // Most animals come up to your knee. Go down to it, so the edge passes through what it hits.
        const reach = twoHanded(family) ? 0 : stoop * smooth((phase - .35) / .5) * (1 - .8 * smooth((phase - 1.25) / 1.1));
        current[2] -= .4 * reach; current[4] -= .34 * reach; current[7] += .2 * reach; current[10] += .07 * reach;
      }
    } else if (sliding) {
      sample(current, from, slide, elapsed / TIMING.dodge);
      if (H.hop) { current[7] *= .3; current[11] *= -.8; current[1] = guard[1] + (current[1] - guard[1]) * .3; current[3] = guard[3] + (current[3] - guard[3]) * .35; current[6] *= .4; } // DODGE: back from it: upright, blade between you
    } else {
      blend(current, from, smooth(age / .193));
    }
    arms.step(family, a, clock, current, age, time, dt, stoop, !sliding && !(a && !swinging)); // ARMS
    for (const f of LASTING) f(fight, current, time, dt); // SPELLS-1
    draw = mix(draw, pull, 1 - exp(-dt * (pull > draw ? 69 : 32)));

    const [, blade, pitch, theta, elev, reach, spin, fold, bank, shift, drop, step, free, raise, guardReach] = current;
    // Hit response is independent of the action layer. The chest absorbs it
    // before the head and the body recovers even during a buffered attack.
    kick += dt; recoil += dt;
    const hurt = sin(PI * smooth(kick / .22)) * (options.reduced ? .55 : 1);
    const bump = sin(PI * clamp(recoil / .124)) * weight;
    const low = hover * .59 + gliding * .46;
    // Out of strength: down on one knee, the blade in the ground as a stick, head low. Read in half a second, from behind too.
    const beaten = fight?.result === 'lose' ? smooth(after / .3) : 0, sag = beaten + .06 * beaten * sin(time * 2.6);
    const lean = (fold - .11 * hover + .58 * dive - .36 * hurt * push - .072 * bump + .62 * sag) * w;
    const twist = (spin - (.15 + .3 * tilt) * hurt) * w;
    const roll = (bank - .29 * drift * rush + .059 * hover * sin(time * 3.2) + .34 * tilt * hurt) * w;
    oldHip.copy(B.hips.position); oldRot.copy(B.hips.quaternion);
    const anchor = planted * w;
    B.hips.position.x += (shift + .037 * drift * rush) * anchor;
    B.hips.position.y += .041 * hover * sin(time * 4.7) - (drop + .041 * hurt + .43 * beaten) * anchor;
    B.hips.position.z += step * anchor;
    const pelvis = twist * .32 * anchor;
    turn(B.hips, Y, pelvis);
    turn(B.spine, X, lean * .55); turn(B.chest, X, lean * .45);
    turn(B.spine, Y, (twist - pelvis) * .46); turn(B.chest, Y, (twist - pelvis) * .54);
    turn(B.spine, Z, roll * .43); turn(B.chest, Z, roll * .57);
    turn(B.neck, Y, -twist * .65); turn(B.neck, X, -lean * .66 * (1 - beaten));
    turn(B.head, Z, .19 * hurt - .45 * roll); turn(B.head, X, -.11 * hurt + .055 * bump + .42 * sag);
    if (hurt > .45 || beaten > .3) c.motion.face = 'squeeze';
    else if (a || rush > .2) c.motion.face = 'firm';
    for (const side of sides) {
      if (anchor > .001) plant(B, side, anchor, rush, beaten, arms.foot, arms.lift);
      const knee = hover * (side === 'l' ? .48 : .22);
      turn(B['thigh_' + side], X, -knee);
      turn(B['shin_' + side], X, knee * 1.92);
      turn(B['foot_' + side], X, -.83 * knee);
    }
    const trail = low * (swinging ? 0 : .9);
    turn(B.shoulder_r, Y, .19 * reach * w);
    turn(B.shoulder_l, Y, -.22 * guardReach * w);
    arm(B, 'r', w, mix(theta - trail, -.42, beaten), mix(elev + .099 * hurt, -.62, beaten),
      mix(reach, .7, beaten), mix(blade - trail, -.1, beaten), mix(pitch + .089 * bump, -1.35, beaten), !book, family === 'gauntlets');
    arm(B, 'l', w, mix(free + .68 * low, .3, beaten), mix(raise + .45 * low, -.95, beaten),
      mix(guardReach, .8, beaten), swinging && dual ? .1 - .8 * blade : .59 - .52 * spin, swinging && dual ? pitch * .8 : .32, /* DODGE: the left blade goes along */ (dual || shield && !shieldRests(family) || swinging && mannerOf(family).two) && !(a && POSE[a.skill]) || bow && draw > .01, family === 'gauntlets');
    // The shield arm: elbow forward, forearm across the body, so what is strapped to it covers the chest. A stroke
    // opens it a little; only a spell or a drawn bow needs the whole arm.
    cover = mix(cover, !shield || shieldRests(family) || beaten || H.thrown /* SPELLS-TWO */ || a && !swinging || bow && a ? 0 : swinging ? .8 : 1, 1 - exp(-dt * 19));
    if (cover > .001) {
      const k = cover * w;
      // it goes along: with the shoulders in a blow, with the legs when you run, and a breath behind the body
      const e = .035 * sin(time * 3.71 - .6), run_ = stride * .16, open_ = swinging ? .16 : 0;
      align(B.upperarm_l, B.forearm_l.position, hand.set(.52 + open_, -.60 + e, .60 - run_), k);
      align(B.forearm_l, B.hand_l.position, hand.set(-.79 + open_, .26 + e - abs(run_) * .4, .55 - run_), k);
      align(B.hand_l, knuckles.l, hand.set(-.79 + open_, .28 + e, .53 - run_), k);
    }
    const run = clamp(hypot(p.vx || 0, p.vz || 0) / 4) * (p.ground ? 1 : 0); stride = mix(stride, run * max(-1, min(1, (B.thigh_l.quaternion.x - B.thigh_r.quaternion.x) * 1.6)), 1 - exp(-dt * 24));
    arms.solve(B, w * (swinging ? 1 : 1 - .85 * low) * (1 - beaten), stride); // ARMS
    if (bow && swinging) bowArm(B, a, elapsed, w * (1 - low), align, hand); else if (bow && draw > .001) { // SPELLS-TWO
      align(B.upperarm_l, B.forearm_l.position, hand.set(.29, -.17, -.81), draw);
      align(B.forearm_l, B.hand_l.position, hand.set(-.65, .49, .81), draw);
    }
    if (a && !swinging && BONES[a.skill]) BONES[a.skill](B, a, elapsed, w, tools); // SPELLS-1
  }

  function pose(f, extra, dt, o = {}) {
    if (extra.look === look) extra.look = null;
    if (!f?.hero || extra.body && extra.body !== body) {
      if (extra.body === body) extra.body = null;
      fight = null;
      return;
    }
    const H = f.hero, p = f.player;
    if (f !== fight) after = 0;
    // The rules stop at the last blow. The arm goes on by itself, half a second in slow time, and comes to rest.
    if (f.result) after += dt * (after < .23 ? .45 : 1);
    action = f.result && H.action && H.action.t + after >= H.action.duration ? null : H.action;
    const a = action;
    const offset = f.result ? -after : (1 - clamp(o.alpha ?? 1)) * DT;
    const target = a?.yaw ?? (H.dodge ? H.hop ? H.direction + PI : H.direction : extra.yaw) ?? p.yaw ?? 0;
    if (f !== fight) {
      yaw = extra.yaw ?? p.yaw ?? target; 
      arms.clear(); amount = planted = hover = rush = draw = cover = gliding = dive = age = drift = 0;
      kick = recoil = 1; mode = null; stop = -1;
      current.set(guard); from.set(guard);
    }
    moved = f === fight && dt > 0 ? hypot(p.x - stood.x, p.z - stood.z) / dt : 0; stood.x = p.x; stood.z = p.z; // DODGE
    fight = f; options = o; time += dt;
    const foe = f.target?.hp ? f.target : f.primary, tall = foe?.boss ? 1.6 : BY_ID[foe?.species]?.stages[foe.stage ? 1 : 0].size ?? 1;
    stoop = foe ? clamp((1.15 - tall * .6 - ((foe.y || 0) + (foe.lift || 0) - p.y)) / .85) : 0;
    // A hit is already audible on the resolving picture. Do not let a
    // fractional render clock leave the blade one tick before contact.
    const impact = a?.pulses ? a.contact : 0;
    elapsed = max(impact, (a ? a.t : TIMING.dodge - (H.dodge || 0)) - offset);
    amount += (1 - amount) * (1 - exp(-dt * (a ? 54 : 21)));
    // Keep rapid turns on the short arc. Spread a dodge reversal over several
    // frames while still bringing the visual heading to the aim at contact.
    const delta = atan2(sin(target - yaw), cos(target - yaw));
    const rate = a ? min(45, max(22, abs(delta) / max(dt, a.contact - elapsed + dt))) : H.dodge ? 18 : 13;
    const adapt = a ? 1 : 1 - exp(-dt * 22);
    yaw += max(-rate * dt, min(rate * dt, adapt * delta));
    drift = mix(drift, sin(delta), 1 - exp(-dt * 35));
    extra.yaw = yaw + arms.turn(o.stats?.family, a, a?.kind === 'swing' ? phaseOf(a, mode === a ? clockOf(a) : elapsed) : 0, dt); // ARMS: round your own axis
    if (!extra.look && f.target?.hp) {
      look[0] = f.target.x; look[1] = f.target.y + (f.target.boss ? 1.55 : .74); look[2] = f.target.z;
      extra.look = look;
    }
    extra.body = body;
  }
  return { pose, hit(length = .06) {
    if (mode?.kind === 'swing' && stop < 0 && elapsed < mode.duration) { stop = elapsed; still = options?.reduced ? min(.04, length) : length; }
    recoil = 0; weight = min(1.1, .3 + length * 8);
  }, hurt(e) {
    kick = 0; push = 1; tilt = 0;
    if (!e?.from || !fight) return;
    // Away from where it came: over your heels from the front, forward from behind, aside from the side.
    const p = fight.player, h = atan2(e.from.x - p.x, e.from.z - p.z) - (yaw ?? 0);
    push = cos(h); tilt = sin(h);
  } };
}
