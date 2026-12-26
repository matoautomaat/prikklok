// Every kind of weapon has its own way of moving. The key times and the moment of contact stay those of view_pose.js; only how far
// the body goes with it differs, so a cut still lands on the picture in which the rules let it land.
// blade: how wide the point travels · arm: the arm · turn, lean, sink, step: the body · two: the left hand helps on the grip ·
// off: the left hand strikes along (1) or by itself in the second blow (2) · flat: the point stays towards the animal: a thrust
const MANNER = {
  sword:      { turn: 1.18, lean: 1.2, sink: 1.2, step: 1.5 }, // LOOK: the whole body goes into it, on a phone you see the lean before the blade
  katana:     { blade: 1.08, turn: 1.2, lean: .82, sink: 1.15, step: 1.1, two: .8 },
  greatsword: { blade: 1.04, arm: 1.04, turn: 1.34, lean: 1.22, sink: 1.3, step: 1.35, two: 1 },
  hammer:     { blade: .98, arm: 1.02, turn: 1.28, lean: 1.36, sink: 1.45, step: 1.2, two: 1 },
  dual:       { blade: .96, turn: 1.18, lean: .95, step: 1.15, off: 1 },
  gauntlets:  { blade: .3, arm: .62, turn: 1.45, lean: .95, step: 1.3, off: 2 },
  spear:      { blade: .34, arm: .52, turn: 1.1, lean: 1.05, step: 1.45, two: .9, flat: 1 },
};
// The heavy blow of its own for some of them; sword and hammer keep the great one from above. Same key times, same moment of contact.
// time | blade yaw, pitch | right arm yaw, pitch, reach | turn, lean, bank | shift, sink, forward | left arm yaw, pitch, reach
const HEAVY = {
  greatsword: [ // level and wide, from far behind the right hip to far left
    [.34, -2.05, .34, -1.32, .1, .5, -.8, .1, .13, .042, .1, -.06, 0, 0, 0], [.61, -1.62, .16, -1.12, .09, .7, -.62, .18, .1, .026, .11, -.01, 0, 0, 0],
    [1, .05, -.05, .18, .04, .99, .24, .34, -.07, -.04, .14, .14, 0, 0, 0], [1.68, 1.72, -.18, 1.22, .02, .84, .74, .34, -.17, -.06, .14, .14, 0, 0, 0],
    [2.42, 1.92, -.13, 1.14, -.1, .55, .58, .27, -.13, -.05, .11, .09, 0, 0, 0], [3.6, -.3, .2, -.4, -.45, .24, -.05, .17, .02, 0, .07, .01, .2, -.45, .22]],
  katana: [ // one long line from high right to low left, deep in the knees after it
    [.34, -1.35, 1.24, -1.12, .62, .52, -.72, -.05, .15, .04, .09, -.06, 0, 0, 0], [.61, -.86, 1.08, -.72, .6, .72, -.5, .04, .1, .02, .1, -.01, 0, 0, 0],
    [1, .06, -.02, .18, .08, .99, .27, .4, -.1, -.04, .16, .16, 0, 0, 0], [1.68, 1.38, -.78, 1.02, -.36, .8, .74, .52, -.2, -.06, .2, .18, 0, 0, 0],
    [2.42, 1.5, -.62, .92, -.4, .5, .56, .38, -.15, -.05, .16, .11, 0, 0, 0], [3.6, -.4, .2, -.5, -.5, .22, -.1, .18, .03, .004, .07, .01, .3, -.45, .22]],
  spear: [ // drawn far back, then the whole body behind the point
    [.34, -.3, .1, -1.02, -.26, .16, -.72, -.04, .1, .045, .11, -.11, 0, 0, 0], [.61, -.18, .06, -.84, -.2, .24, -.6, .06, .08, .03, .12, -.05, 0, 0, 0],
    [1, .03, -.01, .1, .05, .99, .4, .37, -.05, -.04, .19, .2, 0, 0, 0], [1.68, .08, -.04, .14, .04, .97, .42, .39, -.06, -.05, .19, .2, 0, 0, 0],
    [2.42, .06, .02, -.1, -.2, .5, .14, .26, 0, -.03, .13, .09, 0, 0, 0], [3.6, -.3, .16, -.46, -.5, .22, -.12, .18, .03, .004, .07, .01, .3, -.45, .22]],
  dual: [ // both arms wide open, then crossed through it
    [.34, -1.75, .52, -1.5, .34, .62, -.08, -.16, 0, 0, .07, -.05, 0, 0, 0], [.61, -1.34, .42, -1.22, .32, .76, -.04, -.06, 0, 0, .08, 0, 0, 0, 0],
    [1, .06, -.05, .12, .09, .99, .06, .42, 0, 0, .14, .15, 0, 0, 0], [1.68, 1.24, -.42, .82, -.2, .8, .08, .56, 0, 0, .18, .17, 0, 0, 0],
    [2.42, 1.3, -.36, .74, -.3, .5, .05, .4, 0, 0, .14, .1, 0, 0, 0], [3.6, -.4, .2, -.5, -.5, .2, -.1, .18, .03, .004, .07, .01, .5, -.45, .22]],
};
export const mannerOf = family => MANNER[family] || MANNER.sword;

const cache = new Map();
// The rows of one blow, as this weapon does it. Column numbers as in view_pose.js.
export function manner(family, combo, rows) {
  const key = family + combo; if (cache.has(key)) return cache.get(key);
  const m = mannerOf(family), heavy = combo === 3, big = heavy ? 1.12 : .94; // a light blow stays small, a heavy one takes the whole body
  if (heavy && HEAVY[family]) rows = HEAVY[family];
  const out = rows.map(r => {
    const o = r.slice(), t = r[0], near = Math.max(0, 1 - Math.abs(t - 1) / .9); // 1 at contact
    if (!heavy) { o[1] *= m.blade ?? 1; o[3] *= m.arm ?? 1; }
    if (m.flat && !heavy) { o[2] *= .39; o[4] *= .67; o[5] = t < 1 ? o[5] * .55 : o[5]; } // drawn back, then straight out
    o[6] *= (m.turn ?? 1) * big; o[7] *= (m.lean ?? 1) * big; o[8] *= m.turn ?? 1; o[10] *= (m.sink ?? 1) * big; o[11] *= (m.step ?? 1) * big; o[9] *= big;
    if (m.two) { // the left hand comes to the grip, just under the right one
      o[12] += (o[3] + .52 - o[12]) * m.two; o[13] += (o[4] - .1 - o[13]) * m.two; o[14] += (o[5] * .92 - o[14]) * m.two;
    }
    if (m.off === 1) { // both blades: the left one mirrors the right one, a little lower
      o[12] = -o[3] * .8 + .1; o[13] = o[4] * .8 - .16; o[14] = Math.max(.42, o[5] * .92);
    }
    if (m.off === 2) { // fists: right, left, then both down together
      const go = o[5];
      if (combo === 1) { o[3] = -.12 * (1 - near) + .02; o[4] = -.12 + .1 * near; o[5] = .22 + .78 * near; o[12] = .3; o[13] = -.2; o[14] = .3; }
      if (combo === 2) { o[3] = -.34; o[4] = -.22; o[5] = .3; o[12] = .16 * (1 - near); o[13] = -.12 + .12 * near; o[14] = .22 + .78 * near; }
      if (combo === 3) { o[12] = -o[3] * .7 + .08; o[13] = o[4]; o[14] = go; }
    }
    return o;
  });
  cache.set(key, out); return out;
}
