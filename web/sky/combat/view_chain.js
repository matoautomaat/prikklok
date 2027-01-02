// THE NORMAL ATTACK, as you see it (the rules: rt_chain.js). The blows that are neither the first, the second nor the last of a kind of weapon: the point, all round, both blades
// past each other, the fist from below; the great held one and how you gather for it; and the first blow out of a run, the air or a dodge.
// Rows and clock as in view_stance.js (0 begin, 1 the contact of the rules, 3.6 the end); two blades as in view_arms.js. Numbers only, nothing on the ground, no light in the air.
import { fullOf } from './rt_chain.js';
import { manner } from './view_manner.js';

const { min, max } = Math, smooth = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
export const FORMS = ['', 'thrust', 'sweep', 'cross', 'upper', 'held', 'rush', 'fall', 'step']; // the numbers that friends are told: new ones only at the end

const ONE = r => [...r.slice(0, 15), r[15] ?? .59 - .52 * r[6], r[16] ?? .32, -.12, -.25, .28, 0];
const TWO = r => [r[0], r[1], r[2], -.5, -.32, .56, r[6], r[7], r[8], r[9], r[10], r[11], .5, -.3, .5, .4, .3, r[3], r[4], r[5], r[12]];
const POINT = [ // sword: the hand back beside the hip, the left one reaches ahead; then the whole side behind the point
  [.42, -.22,.10, -1.45,-.46,.34, -.66,.06,.08, .034,.10,-.05, .22,-.10,.82],
  [1,    .02,-.02, .06,.05,1,  .50,.34,-.07, -.034,.15,.19, 1.75,-.34,.50],
  [1.45, .03,-.03, .07,.03,.99, .54,.37,-.08, -.038,.16,.20, 1.85,-.36,.52],
  [2.5, -.25,.10, -.42,-.28,.52, .18,.25,-.02, -.014,.11,.09, 1.15,-.34,.40],
  [3.6, -.62,.30, -.62,-.52,.24, -.12,.17,.02, .008,.07,.01, .45,-.40,.26]].map(ONE);
const ROUND = [ // spear: the point goes level all round, from far right to far left
  [.44, -1.85,.04, -.27,-.17,.10, -.78,.10,.08, .036,.10,-.04, .24],
  [.74, -.95,.0,  -.21,-.16,.24, -.34,.20,.03, .012,.11,.04, .22],
  [1,    .0,-.05, -.14,-.16,.34, .06,.28,-.03, -.012,.125,.12, .20],
  [1.7,  1.5,-.06, .06,-.20,.26, .80,.26,-.12, -.036,.13,.11, .21],
  [2.6,  1.15,.02, -.08,-.20,.14, .40,.18,-.05, -.012,.10,.05, .25],
  [3.6,  .14,.06, -.24,-.20,0, -.40,.12,.02, .012,.075,0, .29]].map(TWO);
const BELOW = [ // the fist from under your own knee up past your chin
  [.44, -.12,-.55, -.52,-1.02,.42, -.58,.40,.10, .034,.20,-.01, .28,-.06,.50, -.1,.45],
  [1,    .04,.72, .05,.22,.86, .30,.08,-.06, -.022,.05,.13, .42,-.34,.32, 0,.4],
  [1.6,  .05,1.2, .07,.80,.80, .46,-.08,-.08, -.026,.01,.11, .46,-.38,.30, 0,.4],
  [2.6,  .10,.62, -.02,-.04,.5, .06,.12,-.01, -.004,.06,.04, .36,-.28,.38, -.05,.4],
  [3.6,  .12,.42, -.12,-.36,.32, -.22,.16,.02, .012,.08,0, .3,-.22,.42, -.1,.42]].map(ONE);
const PAST = [ // both blades flat past each other, and open
  [.42, 0,.02,0, 0,.07,-.04, -.38,-.04,.06, -1.75,.22, .38,-.04,.06, 1.75,.22, .02],
  [1,   .04,.32,0, 0,.125,.13, -.02,-.09,.45, .14,.02, .03,-.17,.42, -.14,.0, .13],
  [1.7, .02,.28,0, 0,.12,.12, .20,-.12,.28, 1.35,-.06, -.20,-.20,.25, -1.35,-.06, .13],
  [2.6, 0,.18,0, 0,.09,.06, .12,-.16,.28, .9,.05, -.14,-.22,.26, -.9,.05, .07],
  [3.6, -.18,.13,.02, .006,.06,.01, -.22,-.14,.12, -.56,.66, .13,-.21,.29, -.3,.38, .01]];
const OWN = { thrust: POINT, sweep: ROUND, upper: BELOW };

// An existing blow done with more or less of the body. at: where turn stands in the row, the rest follows it: lean, bank, aside, down, forward.
const more = (rows, at, k) => rows.map(r => { const o = [...r], near = max(0, 1 - Math.abs(r[0] - 1.2) / 1.2); o[at] *= k.turn; o[at + 1] = o[at + 1] * k.lean + (k.fold || 0) * near; o[at + 4] = o[at + 4] * k.down + (k.deep || 0) * near; o[at + 5] = o[at + 5] * k.on + (k.ahead || 0) * near; return o; });
const LIKE = { // which blow it is like, and how
  held: [3, { turn: 1.45, lean: 1.2, down: 1.25, on: 1.35, ahead: .05 }], // wound up further, and deep after it
  rush: [1, { turn: 1.1, lean: 1.1, fold: .14, down: 1.1, on: 1.3, ahead: .10 }], // leaning into your own speed
  fall: [3, { turn: .9, lean: 1.1, fold: .08, down: 1.2, deep: .05, on: .8 }], // down with your weight
  step: [2, { turn: 1.25, lean: 1.05, down: 1.2, on: 1.3, ahead: .07 }], // straight out of the turn of your shoulders
};
const kept = new WeakMap();
// The rows for one body (view_pose.js). S: how this kind stands; own: it has rows of its own.
export function rowsOf(form, S, family, own) {
  if (OWN[form]) return OWN[form]; const like = LIKE[form]; if (!like) return null;
  let m = kept.get(S); if (!m) kept.set(S, m = {}); const base = S.cuts[like[0]] || S.cuts[1]; return m[form + family] ||= more(own ? base : manner(family, like[0], base), 6, like[1]);
}
// The same for a blade in each hand (view_arms.js). kit: its rows.
export function pairOf(form, kit) { if (form === 'cross') return PAST; const like = LIKE[form]; if (!like) return null; let m = kept.get(kit); if (!m) kept.set(kit, m = {}); return m[form] ||= more(kit[like[0]], 1, like[1]); }

// GATHERING: the wind-up of the held blow, as far as you have it. A blow that stands still: the picture reads it like any other.
export function createGather() {
  const a = { kind: 'swing', form: 'held', still: true, skill: 0, combo: 3, bolt: 0, contact: 1, duration: 2, yaw: 0, t: 0, pulses: 0, charge: 0 }, shot = { bow: 1, book: 1, wand: 1 };
  return (F, family, time) => {
    const g = F?.hero.gather || 0; if (!(g > .07)) return null; const u = g / fullOf(F), top = shot[family] ? .74 : .42;
    a.bolt = family === 'wand' ? 4 : 0; a.t = top * (.12 + .88 * smooth(u)) - (u >= 1 ? .012 * (1 + Math.sin(time * 31)) : 0); a.yaw = F.player.yaw; return a; // full: it trembles a little
  };
}
