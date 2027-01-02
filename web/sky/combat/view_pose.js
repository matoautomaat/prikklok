// Combat is layered on the shipping locomotion rigs, before hair, sleeves and cloth.
// Contact is the clock for every cut, including accelerated swings. The authored
// recovery pose becomes the first key of a buffered follow-up or a dodge cancel.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { flick, holdWand } from './view_wand.js';
import { SHAFT } from '../moves.js';
import { DT } from './rt_space.js';
import { TIMING } from './rt_hero.js';
import { BY_ID } from '../echo/rules/species.js';
import { manner } from './view_manner.js'; // DODGE
import { POSE, BONES, LASTING, KNEEL } from './spell_pose.js'; // SPELLS-1
import { stance, WIDE } from './view_stance.js'; // ARMS: guard, running and blows of every kind
import { createHold, both } from './view_hold.js'; // ARMS: two hands on one shaft
import { shoot, bowArm } from './view_shoot.js'; // SPELLS-TWO
import { createGather, rowsOf } from './view_chain.js'; // CHAIN
import { createStance, held, salute } from './duel/stance.js'; // DUEL: your own blows in the one duel, with the whole body
import { createArms, twoHanded } from './view_arms.js'; // ARMS: a blade in each hand

const { sin, cos, exp, min, max, abs, sqrt, hypot, atan2, PI } = Math;
const V = (...a) => new T.Vector3(...a), Q = () => new T.Quaternion(), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const q = Q(), base = Q(), goal = Q(), axis = V(), d = V(), hand = V(), grip = V(...SHAFT.dir).normalize();
const knuckles = { r: V(-.6428, -.766, 0), l: V(.6428, -.766, 0) }; // a gauntlet strikes with these
const leftGrip = V(-grip.x, grip.y, grip.z), sides = ['l','r'];
const clamp = x => min(1, max(x, 0)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const mix = (x, y, w) => x + (y - x) * w;
const turn = (bone, ax, a) => bone.quaternion.premultiply(q.setFromAxisAngle(ax, a));

// Time 1 is the hit, 3.6 the end of recovery: the rows of every kind of weapon stand in view_stance.js.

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
function plant(B, side, w, slide, kneel = 0, foot_ = 0, lift = 0, deep = null /* DUEL */, planted_ = 1) { // ARMS: the front foot steps in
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
  if (deep) { if (planted_ > .97) deep.y = ankle.y; else if (deep.y !== undefined) { ankle.y += (deep.y - ankle.y) * deep.w; ankle.z += (oldHip.z - sign * .118 * w - ankle.z) * deep.w; } const z = sign > 0 ? deep.l : deep.r, h = sign > 0 ? deep.hl : deep.hr; ankle.z += (z + sign * .118 * deep.w) * w; ankle.x += (sign > 0 ? deep.xl : deep.xr) * w; ankle.y += .1 * h * w; sole.multiply(q.setFromAxisAngle(X, .8 * h * w)); } // DUEL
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
  const current = new Float64Array(WIDE), from = new Float64Array(WIDE), grasp = createHold(), arms = createArms(), lunge = createStance(); // DUEL
  const look = [0,0,0];
  let stride = 0, leg = 0; const gathering = createGather();
  let fight, options, time = 0, yaw, drift, elapsed, mode, age;
  const stood = { x: 0, z: 0 }; let moved = 0; // DODGE: how fast the rules really move you, also in a blow
  let amount, planted, hover, rush, draw, kick, stop, recoil, gliding, dive, cover, mild = 1 /* STRIKES: a plain blow is a small flinch */, cloud = 0, ridden = false, rider = null; // cloud: you stand on one (19)
  let action = null, still = 0, after = 0, stoop = 0, lofty = 0, push = 1, tilt = 0, weight = 1;
  // Stand still with the blade in it, then catch up: the length depends on the blow (view_impact.js).
  function clockOf(a) { if (stop < 0) return elapsed; const x = max(0, elapsed - stop), rest = max(.02, a.duration - stop), hold = min(still, rest * .5); return stop + x * (.05 + .95 * smooth((x - hold) / min(.1, rest - hold))); }
  const phaseOf = (a, t) => t < a.contact ? t / a.contact : 1 + 2.6 * (t - a.contact) / (a.duration - a.contact);
  function body(c, dt) {
    const B = c.bones, H = fight.hero, p = fight.player, a = action || (fight.result ? null : gathering(fight, options.stats?.family, time)) /* CHAIN */;
    const swinging = a?.kind === 'swing';
    const family = options.stats?.family, bow = family === 'bow', book = family === 'book', staff = family === 'staff';
    const dual = family === 'dual' || family === 'gauntlets', shield = options.stats?.shield, S = stance(family, shield), own = S.guard !== stance('').guard;
    const sliding = !a && H.dodge > 0, state = a || (sliding ? 'slide' : null);
    const blendIn = 1 - exp(-dt * 22);
    const gait = p.ground && !p.rail && !p.glide && !p.slide && !p.belly;
    cloud = mix(cloud, H.cloud ? 1 : 0, 1 - exp(-dt * 11)); if (cloud > .004) (rider = c).hover = cloud * (.3 + .025 * sin(time * 3.1)); else if (cloud) { c.hover = cloud = 0; rider = null; }
    const settle = gait ? H.cloud ? 1 : 1 - smooth((hypot(p.vx || 0, p.vz || 0) - .18) / 1.7) : 0;
    planted = mix(planted, fight.primary?.duel && swinging && p.ground ? 1 : settle, blendIn); // DUEL: a blow on the move is a lunge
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
    stride = mix(stride, a || sliding || !gait ? 0 : smooth((hypot(p.vx || 0, p.vz || 0) - 2.2) / 2.6), 1 - exp(-dt * 9));
    for (let i = 1; i < WIDE; i++) current[i] = mix(S.guard[i], S.run[i], stride);
    const breathe = sin(time * 3.71);
    current[2] += (S.two ? .025 : .067) * breathe; current[18] += .007 * breathe;
    current[4] += .037 * breathe;
    current[6] += .041 * sin(time * 2.67);
    current[9] += .015 * sin(time * 2.67);
    current[10] += .009 * breathe;
    current[13] -= .046 * breathe;
    if (family === 'wand') holdWand(current, breathe); else if (bow) current[2] = 1.23 + .046 * breathe;
    if (shield && !own) { current[12] = -.05; current[13] = -.15; current[14] = .45; }
    let pull = 0;
    if (a) {
      // Compress the first part of the follow-through on contact. It can only
      // advance from the last displayed frame, even when two ticks land at once.
      const t = a.still ? a.t : clockOf(a);
      if (!swinging) {
        if (POSE[a.skill]) POSE[a.skill](current, a, t, tools); else casting(current, a, t); // SPELLS-1
        if (staff || family === 'spear') if (a.skill !== 21 && a.skill !== 40) { current[1] = mix(current[1], -.5, .5); current[2] = 1.28 + .06 * sin(t * 5); } // ARMS: a long shaft stands beside you in the hand that does not cast
        blend(current, from, smooth(t / min(.075, max(.046, a.contact * .68))));
      } else if (a.bolt) {
        pull = flick(current, a, t); blend(current, from, smooth(t / (a.contact * .4))); // WAND
      } else if (bow || book) {
        pull = shoot(current, family, a, t); // SPELLS-TWO; ARMS: a staff keeps its own two-handed blows
        blend(current, from, smooth(t / (a.contact * .81)));
      } else {
        const phase = clock = fight.primary?.duel ? held(phaseOf(a, t)) : phaseOf(a, t) /* DUEL */, pair = twoHanded(family);
        if (!pair) sample(current, from, a.form && rowsOf(a.form, S, family, own) /* CHAIN */ || (own ? S.cuts[a.combo] || S.cuts[1] : manner(family, a.combo, S.cuts[a.combo] || S.cuts[1])), phase); // ARMS, DODGE: each weapon in its own way
        // Most animals come up to your knee. Go down to it, so the edge passes through what it hits.
        const reach = (staff || pair ? 0 : stoop) * smooth((phase - .35) / .5) * (1 - .8 * smooth((phase - 1.25) / 1.1));
        current[2] -= .4 * reach; current[4] -= .34 * reach; current[7] += .2 * reach; current[10] += .07 * reach; current[18] -= .13 * reach;
        const high = lofty * smooth((phase - .2) / .6) * (1 - smooth((phase - 1.3) / 1.2)); current[2] += .5 * high; current[4] += .75 * high; current[7] -= .16 * high; current[13] += .3 * high; // SKYHOLD: hands up to one that hangs in the air
      }
    } else if (sliding) {
      sample(current, from, S.slide, elapsed / TIMING.dodge);
      if (H.hop) { current[7] *= .3; current[11] *= -.8; current[1] = S.guard[1] + (current[1] - S.guard[1]) * .3; current[3] = S.guard[3] + (current[3] - S.guard[3]) * .35; current[6] *= .4; } // DODGE: back from it: upright, blade between you
    } else {
      blend(current, from, smooth(age / .193));
    }
    arms.step(family, a, clock, current, age, time, dt, stoop - lofty, !sliding && !(a && !swinging)); // ARMS
    for (const f of LASTING) f(fight, current, time, dt); // SPELLS-1
    if (fight.result === 'win' && fight.primary?.duel && !a) salute(current, after); // DUEL
    const dueling = !!fight.primary?.duel; if (!dueling && (lunge.on || lunge.hand || lunge.tossed)) lunge.reset(); // DUEL: you left it, or it is another fight
    const deep = dueling && !sliding && lunge.step(current, fight, a, clock, dt, planted, B.shin_l.position.length() + B.foot_l.position.length()) > 0 ? (lunge.feet.w = lunge.on, lunge.feet) : null; // DUEL
    draw = mix(draw, pull, 1 - exp(-dt * (pull > draw ? 69 : 32)));

    const [, blade, pitch, theta, elev, reach, spin, fold, bank, shift, drop, step, free, raise, guardReach] = current;
    // Hit response is independent of the action layer. The chest absorbs it
    // before the head and the body recovers even during a buffered attack.
    kick += dt; recoil += dt;
    const hurt = mild * sin(PI * smooth(kick / .22)) * (options.reduced ? .55 : 1);
    const bump = sin(PI * clamp(recoil / .124)) * weight;
    const low = hover * .59 + gliding * .46;
    // Out of strength: down on one knee, the blade in the ground as a stick, head low. Read in half a second, from behind too.
    const H0 = fight?.hero, knocked = dueling && lunge.tossed ? 0 /* DUEL: stance.js */ : H0?.hurled ? smooth((1 - H0.hurled.t / .36) * 2.4) : H0?.winded > 0 ? smooth(H0.winded / .34) : 0 /* WRATH: thrown back, and out of breath */, beaten = fight?.result === 'lose' ? smooth(after / .3) : .82 * knocked, sag = beaten + .06 * beaten * sin(time * 2.6);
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
      if (anchor > .001) plant(B, side, anchor, rush, max(beaten, fight && KNEEL.get(fight) || 0), arms.foot, arms.lift, deep, settle);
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
      mix(guardReach, .8, beaten), dual ? current[15] : .59 - .52 * spin, dual ? current[16] : .32, (dual || shield) && !(a && POSE[a.skill]) || bow && draw > .01, family === 'gauntlets');
    // The shield arm: elbow forward, forearm across the body, so what is strapped to it covers the chest. A stroke
    // opens it a little; only a spell or a drawn bow needs the whole arm.
    cover = mix(cover, !shield || S.two || beaten || H.thrown /* SPELLS-TWO */ || a && !swinging || bow && a ? 0 : 1, 1 - exp(-dt * 19));
    if (cover > .001) {
      const k = cover * w;
      // ARMS. shove: the whole shield goes forward (a push, or what it catches). aside: it opens for the thrust.
      const block = (kick < .3 ? sin(PI * smooth(kick / .3)) : 0) * (a ? .5 : 1), shove = min(1, max(0, current[15]) + .45 * block), aside = clamp(current[16]);
      // it goes along: with the shoulders in a blow, with the legs when you run, and a breath behind the body
      const e = .035 * sin(time * 3.71 - .6), step_ = leg * .16;
      align(B.upperarm_l, B.forearm_l.position, hand.set(.52 + .36 * aside - .3 * shove, -.60 + e + .42 * shove + .1 * block, .60 - step_ + .42 * shove - .3 * aside), k);
      align(B.forearm_l, B.hand_l.position, hand.set(-.79 + .3 * aside, .26 + e - abs(step_) * .4 + .22 * block, .55 - step_ - .1 * shove + .22 * aside), k);
      align(B.hand_l, knuckles.l, hand.set(-.79 + .3 * aside, .28 + e + .22 * block, .53 - step_ - .1 * shove + .22 * aside), k);
    }
    const run = clamp(hypot(p.vx || 0, p.vz || 0) / 4) * (p.ground ? 1 : 0); leg = mix(leg, run * max(-1, min(1, (B.thigh_l.quaternion.x - B.thigh_r.quaternion.x) * 1.6)), 1 - exp(-dt * 24));
    arms.solve(B, w * (swinging ? 1 : 1 - .85 * low) * (1 - beaten), leg); // ARMS
    if (dueling && lunge.hand > .001) { const k = lunge.hand * w; align(B.upperarm_l, B.forearm_l.position, hand.set(.80, -.58, -.02), k); align(B.forearm_l, B.hand_l.position, hand.set(.42, -.90, .02), k); } // DUEL: thrown, one hand on the floor
    if (bow && swinging) bowArm(B, a, a.still ? a.t : elapsed, w * (1 - low), align, hand); else if (bow && draw > .001) { // SPELLS-TWO
      align(B.upperarm_l, B.forearm_l.position, hand.set(.29, -.17, -.81), draw);
      align(B.forearm_l, B.hand_l.position, hand.set(-.65, .49, .81), draw);
    }
    if (a && !swinging && BONES[a.skill]) BONES[a.skill](B, a, elapsed, w, tools); // SPELLS-1
    // ARMS: last of all both fists close round the shaft. A hand that casts, a glide or a fall to the knees lets go.
    if (both(family)) {
      const blow = !a || swinging, whole = a && (a.skill === 21 || a.skill === 40);
      grasp.apply(B, current, dt, family, { on: (blow || whole) && !beaten && gliding < .3 && dive < .3 && !(c.hand > .25), own: blow, weight: w, fast: swinging, floor: p.ground ? 0 : null });
    } else grasp.reset();
  }

  function pose(f, extra, dt, o = {}) {
    if (extra.look === look) extra.look = null;
    if (!f?.hero || extra.body && extra.body !== body) {
      if (extra.body === body) extra.body = null;
      if (rider) { rider.hover = cloud = 0; rider = null; if (ridden) extra.gx = extra.gz = 0; ridden = false; } // the fight is over: back on your feet
      fight = null;
      return;
    }
    const H = f.hero, p = f.player;
    if (f !== fight) after = 0;
    // The rules stop at the last blow. The arm goes on by itself, half a second in slow time, and comes to rest.
    if (f.result) after += dt * (after < .23 ? .45 : 1);
    action = f.result && H.action && H.action.t + after >= H.action.duration ? null : H.action;
    const a = action;
    if (H.cloud) { extra.gx = p.vx || 0; extra.gz = p.vz || 0; ridden = true; } else if (ridden) { extra.gx = extra.gz = 0; ridden = false; } // what you stand on moves, not your legs
    const offset = f.result ? -after : (1 - clamp(o.alpha ?? 1)) * DT;
    const target = a?.yaw ?? (H.dodge ? H.hop ? H.direction + PI : H.direction : extra.yaw) ?? p.yaw ?? 0;
    if (f !== fight) {
      yaw = extra.yaw ?? p.yaw ?? target;
      amount = planted = hover = rush = draw = cover = gliding = dive = age = drift = 0;
      kick = recoil = 1; mode = null; stop = -1; stride = leg = 0; grasp.reset(); arms.clear(); lunge.reset(); // DUEL
      const S = stance(o.stats?.family, o.stats?.shield); current.set(S.guard); from.set(S.guard);
    }
    moved = f === fight && dt > 0 ? hypot(p.x - stood.x, p.z - stood.z) / dt : 0; stood.x = p.x; stood.z = p.z; // DODGE
    fight = f; options = o; time += dt;
    const foe = f.target?.hp ? f.target : f.primary, tall = foe?.boss ? 1.6 : BY_ID[foe?.species]?.stages[foe.stage ? 1 : 0].size ?? 1;
    lofty = foe?.aloft && !foe.aloft.brief ? clamp((foe.lift + tall * .5 + (foe.y || 0) - p.y - .9) / .8) : 0; // SKYHOLD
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
    if (e?.normal && mild === 1 && kick < .22) return; mild = e?.normal ? .42 : 1; // STRIKES
    kick = 0; push = 1; tilt = 0;
    if (!e?.from || !fight) return;
    // Away from where it came: over your heels from the front, forward from behind, aside from the side.
    const p = fight.player, h = atan2(e.from.x - p.x, e.from.z - p.z) - (yaw ?? 0);
    push = cos(h); tilt = sin(h);
  } };
}
