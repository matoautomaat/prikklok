// Every kind of weapon has its own way of moving. The key times and the moment of contact stay those of view_pose.js; only how far
// the body goes with it differs, so a cut still lands on the picture in which the rules let it land.
// blade: how wide the point travels · arm: the arm · turn, lean, sink, step: the body · two: the left hand helps on the grip ·
// off: the left hand strikes along (1) or by itself in the second blow (2) · flat: the point stays towards the animal: a thrust
const MANNER = {
  sword:      {},
  katana:     { blade: 1.08, turn: 1.2, lean: .82, sink: 1.15, step: 1.1, two: .8 },
  greatsword: { blade: 1.04, arm: 1.04, turn: 1.34, lean: 1.22, sink: 1.3, step: 1.35, two: 1 },
  hammer:     { blade: .98, arm: 1.02, turn: 1.28, lean: 1.36, sink: 1.45, step: 1.2, two: 1 },
  dual:       { blade: .96, turn: 1.18, lean: .95, step: 1.15, off: 1 },
  gauntlets:  { blade: .3, arm: .62, turn: 1.45, lean: .95, step: 1.3, off: 2 },
  spear:      { blade: .34, arm: .52, turn: 1.1, lean: 1.05, step: 1.45, two: .9, flat: 1 },
};
export const mannerOf = family => MANNER[family] || MANNER.sword;

const cache = new Map();
// The rows of one blow, as this weapon does it. Column numbers as in view_pose.js.
export function manner(family, combo, rows) {
  const key = family + combo; if (cache.has(key)) return cache.get(key);
  const m = mannerOf(family), heavy = combo === 3, big = heavy ? 1.12 : .94; // a light blow stays small, a heavy one takes the whole body
  const out = rows.map(r => {
    const o = r.slice(), t = r[0], near = Math.max(0, 1 - Math.abs(t - 1) / .9); // 1 at contact
    if (!heavy || !m.flat) { o[1] *= m.blade ?? 1; o[3] *= m.arm ?? 1; }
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
