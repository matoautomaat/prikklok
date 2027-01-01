// THE NORMAL ATTACK (the owner, 29-12: "i want the normal attack to have more depth"). One button. Every kind of weapon has its own row of blows with its own rhythm and a strong last one;
// one calm tap for each blow is worth a little more than hammering the button; the button kept pressed gathers one great blow; and the first blow out of a run, out of the air or out of a dodge is another one.
// Depth, not more power: a second of blows is worth RATE with every weapon, before and after this (tests/sky/attack-chain.test.mjs measures it). No stun, no life back, nothing on the ground.
// No picture, no clock, no chance: the service plays it again. How it looks: view_chain.js. The blow itself: rt_hero.js, strike(). The wand has its own row: rt_wand.js.
import { Math } from './rt_exact.js';
import { DT } from './rt_space.js';
import { WAND, wandOf } from './rt_wand.js';

// as: what a blow counts as for everything else in the game: 1 and 2 light, 3 the strong last one. form: how the body does it (view_chain.js); none: the blow of that number in view_stance.js.
// share: its part of the row (a row that a spell or a dodge breaks off is worth what it was: no more of it in the last blow than that); time, hit: seconds until the next one, and until it lands. far: metres more reach; wide: how far round it goes, in radians. Never narrower than it was (2.55, the last one 3.5): a thrust of 1.5 was fine on a post and missed one in seven on an enemy that walks.
const row = (...l) => [null, ...l.map(([as, share, time, hit, more]) => ({ as, share, time, hit, ...more }))];
const RATE = 47; // the sword as it was gave 48.7 (14, 16.5 and 25 in 1.14 seconds); in a real fight more of these blows land, and with 47 a fight is as long as it was
const PLAIN = row([1, .25, .32, .083], [2, .30, .34, .1], [3, .45, .48, .166]); // the bear of Raging Spirit, and whoever has no weapon of these
export const CHAINS = {
  sword: row([1, .215, .34, .083], [2, .225, .34, .1], [1, .215, .32, .1, { form: 'thrust', far: .3 }], [3, .345, .52, .166]), // across, back, the point, and from above
  katana: row([1, .24, .27, .083], [2, .26, .31, .09], [3, .50, .58, .24]), // two quick ones, a breath, and the long line
  greatsword: row([1, .27, .44, .165, { wide: 3 }], [2, .28, .46, .165, { wide: 3 }], [3, .45, .64, .27]), // slow and wide
  hammer: row([1, .25, .50, .19], [2, .28, .52, .20], [3, .47, .74, .32, { far: .2 }]), // the slowest, and the hardest last one
  spear: row([1, .19, .30, .1, { far: .2 }], [2, .19, .28, .09, { far: .2 }], [2, .23, .38, .14, { form: 'sweep', wide: 3.6 }], [3, .39, .54, .2, { far: .5 }]), // in, in, all round, and right through
  dual: row([1, .18, .24, .07], [2, .18, .24, .07], [1, .215, .27, .08, { form: 'cross' }], [3, .425, .47, .17]), // right, left, both past each other, both down
  gauntlets: row([1, .165, .22, .065], [2, .185, .24, .07], [1, .235, .28, .085, { form: 'upper' }], [3, .415, .46, .16]), // fist, hook, from below, and both
  bow: row([1, .25, .35, .1], [2, .25, .35, .1], [3, .50, .56, .25]), // two, and one drawn all the way
  staff: row([1, .20, .32, .09], [2, .20, .32, .1], [1, .20, .32, .09], [3, .40, .52, .2]),
  book: row([1, .27, .40, .11], [2, .27, .40, .11], [3, .46, .58, .2]),
};
// A little less than RATE, or more. The book: its spells come between more easily than they did, with a full rate a fight was over in 8.2 seconds, it was 8.7 (realtime-kinds.test.mjs). The two heavy ones: they
// strike at full speed with two taps a second already, where a light weapon waits for your thumb. The two quickest: in a real fight their row is broken off most.
const LESS = new Map([[CHAINS.book, .95], [CHAINS.greatsword, .975], [CHAINS.hammer, .98], [CHAINS.dual, 1.03], [CHAINS.gauntlets, 1.01]]);
const EASY = new Map([[CHAINS.greatsword, .5], [CHAINS.hammer, .5]]), HELD = { sword: .974, greatsword: .903, spear: .994, hammer: .933, dual: .999, bow: .999, staff: .969, book: .965 }; // EASY: for the same reason a calm tap is worth half as much more there · HELD: and holding stays as far under it as with the others
for (const l of [PLAIN, ...Object.values(CHAINS)]) {
  const whole = l.reduce((t, b) => t + (b?.time || 0), 0), rate = RATE * (LESS.get(l) || 1);
  for (const b of l) if (b) { b.power = rate * whole * b.share; b.whole = whole; }
}
export const chainOf = F => F.hero.rage ? PLAIN : CHAINS[F.stats.family] || CHAINS.sword;
export const longOf = F => wandOf(F) ? WAND.chain : chainOf(F).length - 1;
// What a third blow does besides (a perk of your weapon): as much in a minute as when every row took this long.
export const ROUND = 1.14;

// SLOW. Who leaves a pause after every blow gets the blow and not the speed: a hammer gave half as much again as a sword then, two blades a sixth less. Within .08 seconds of waiting
// a heavy blow loses its swing and a light one gains a little. So at 1, 2 and 3.3 taps a second every weapon is within -8 and +13 % of the one attack there was before. At full speed nothing changes.
export const ROW = .52; // seconds: a light blow counts as this long for how long the row waits for your next tap
const MIDDLE = RATE * ROUND / 3;
const SLOW = { from: .02, in: .06, least: 1, most: 1.08 }, SHORT = new Map([[CHAINS.dual, 1.1], [CHAINS.gauntlets, 1.07]]); // SHORT: the two quickest lose most when an ordinary thumb leaves pauses: holding won 14 fights of a hundred more there than tapping
export const easyOf = l => EASY.get(l) ?? 1;
export const slowOf = l => { const own = l.reduce((t, b) => t + (b?.power || 0), 0) / (l.length - 1); return Math.min(SLOW.most * MIDDLE, Math.max(SLOW.least * MIDDLE, own)) / own * (SHORT.get(l) || 1); };
// RHYTHM. calm: one press for this blow, while the last one is in its follow-through or just over. hasty: two presses or more during one blow. Between them: as it is.
export const BEAT = { calm: 1.04, last: 1.1, hasty: 1 /* never less than before: who hammers loses nothing (was .93: fights that were won were lost) */, late: .12 }; // last: the strong one after nothing but calm ones
// What a blow takes along from the one before it. press: seconds after that one began; presses: how often you pressed meanwhile.
export function paceAt(h, strong, t) {
  const q = h.beat; h.beat = null;
  const slow = q ? 1 + (q.slow - 1) * Math.max(0, Math.min(1, (t - q.end - SLOW.from) / SLOW.in)) : 1; // SLOW
  if (!q || !h.comboTime) { h.calm = 0; return { pace: '', k: slow }; }
  if (q.presses > 1) { h.calm = 0; return { pace: 'hasty', k: BEAT.hasty }; }
  const good = q.presses === 1 ? q.at >= q.contact - 1e-8 : t - q.end <= BEAT.late + 1e-8;
  if (!good) { h.calm = 0; return { pace: '', k: slow }; }
  h.calm = (h.calm || 0) + 1; const whole = strong && h.calm > q.step; // every one after the first was calm
  return { pace: whole ? 'whole' : 'calm', k: (1 + ((whole ? BEAT.last : BEAT.calm) - 1) * (q.easy ?? 1)) * slow };
}

// THE HELD BLOW. The button kept pressed: after your first blow you gather, walking on slowly; let go and it comes. Keep holding and it comes by itself, and you gather again: who taps slowly can just hold.
export const GATHER = { least: .34, grace: .12 /* was .3: holding on is blow after blow, without a pause */, soft: .1, walk: .74, time: .48, hit: .18, calm: 1.02 }; // seconds; soft: so near to full you let go at just the right moment
const FULL = { greatsword: .92, hammer: 1, dual: .66, gauntlets: .64, katana: .7 };
export const fullOf = F => FULL[F.hero.rage ? '' : F.stats.family] || .78;
export function gather(F, input) { // -> how full, when it is time to strike
  const h = F.hero, full = fullOf(F);
  if (h.dodge && input.press) return 0; // a dodge while you hold: what you gathered stays
  if (h.dodge || h.action || h.pending || h.flight === 'dive' || h.winded > 0) { h.gather = 0; return 0; }
  if (input.press) { h.gather = (h.gather || 0) + DT; if (h.gather < full + GATHER.grace) return 0; }
  else if (!h.gather) return 0;
  const g = h.gather; h.gather = 0; return g < GATHER.least ? 0 : g;
}
// Does the held blow fall in this step? Then you may mean another animal with it (rt_target.js), as with a tap.
export const falls = (F, input) => { const g = F.hero.gather || 0; return input.press ? g + DT >= fullOf(F) + GATHER.grace : g >= GATHER.least; };
export function heldBlow(F, g) {
  const full = fullOf(F), u = Math.min(1, (g - GATHER.least) / (full - GATHER.least)), good = Math.abs(g - full) <= GATHER.soft;
  return { as: 3, form: 'held', power: RATE * (full + GATHER.time) * 1.03 * (.42 + .58 * u) * (good ? GATHER.calm : 1) * (F.hero.rage ? 1 : HELD[F.stats.family] || 1), time: GATHER.time, hit: GATHER.hit, far: .35, whole: full + GATHER.time, full: u, good };
}

// The first blow out of a run, out of the air, out of a dodge. Same worth as before for a run and the air (1.16); out of a dodge it only looks different: sooner it fell while you still slid away, further it took the place of the leap (rt_reach.js), and half of them missed.
export const OUT = { force: 1.16, hit: 1 };
export function outOf(h, air, sprint, first) { return air ? 'fall' : h.slipped > 0 && !h.answer ? 'step' : sprint && first ? 'rush' : ''; }
const WAY = { rush: { far: .35 }, fall: { wide: 3.3 } };
export const wayOfBlow = form => WAY[form] || null;
