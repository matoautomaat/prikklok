// 8 Meteor Rain, the movement of the body. What you see round it: view_spell_meteor.js.
import { POSE } from './spell_pose.js';

// Down on one knee, left fist into the ground, the weapon held wide behind you; then up again.
POSE[8] = (row, a, t, { smooth, mix }) => {
  const c = Math.max(.1, a.contact), down = smooth(t / (c * .42)) * (1 - smooth((t - c * .86) / (c * .34))), hit = smooth((t - c * .3) / (c * .14)) * down;
  const to = (i, v, k = down) => row[i] = mix(row[i], v, k);
  to(1, -1.5); to(2, .1); to(3, -1.35); to(4, -.5); to(5, .75); to(6, -.42); to(7, .92); to(8, -.05); to(9, .02); to(10, .43); to(11, .08); to(12, .12); to(13, mix(.5, -1.32, hit)); to(14, 1);
};
