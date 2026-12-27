// PACKS (the owner, 26-12-2026: "some monsters come in 1, some in packs of 2, 3, 4, 5"): two to five of one kind that live together, with their leader
// (echo/rules/wilds.js: `herd`, `chief`). They take turns: never more than TURNS of them strike at the same moment, never two of them with a heavy blow; the others go
// round you. Their life and their blows are measured as a whole pack, so one more of them is a longer and busier fight, not a wall:
//   life   of each, as a share of one that is alone       blow   what a blow of each does, the same way
//   grow   and so many times by the level of each: how strong you are does not grow evenly, so without this a pack of 14 was the hardest of all
//   air    how much of the usual mercy for who is losing (EASE in rt_keen.js) is left: a pack does not wait for you. With all of it whoever only presses the button beat five of them (82 % at 14); the smaller the pack, the more of it: it helps who is losing, a good player never sees it
//   high   from a pack above your own level each blow is softer again, in five levels down to this much less: five levels up already makes every blow of all of them harder
//   mates  beside a friend (open.along): he keeps half of them busy, so with you only one strikes at a time and each of them has less left for you
//   great  one ultimate takes at most this share of the life of each of them, all its blows together: a great opening, not the end of the pack (a pack of two or three
//          was gone in two seconds by one that you had saved). Not for animals far below you (`few` in rt_gap.js): there it still fells them all
// The danger is that they press you from all sides, not a heavy blow (the owner, 27-12-2026: "a bit too hard"): no blow takes more than 40 % of your life at your own level.
// Measured with tests/sky/tools/packs.mjs in the usual gear of each level: an ordinary player wins nearly always at his own level and keeps about 70 % of his life, a careless one nine in ten against three and seven in ten or more against five, who only presses the button hardly ever; five levels up about half.
import { crowded } from './rt_slagherd.js'; // HIS HERD
import { isUltimate } from '../echo/rules/spells.js';
import { GAP } from './rt_gap.js';
export const HERD = { turns: 2, life: [1, .75, .55, .47, .4], blow: [1, 1.05, 1, 1, .98], grow: [[8, .37], [10, .71], [14, .62], [20, .84], [25, .96], [30, 1.08], [40, 1.22]], leader: 1.15, great: .5, high: .8, air: [1, .5, .5, .35, .25], mates: { turns: 1, life: .75, blow: .6 } };
// Animals that only happen to stand together (no `herd`), and the demons: as they always were.
const LOOSE = { life: [1, .66, .5, .42], blow: [1, .8, .9, .82] }; // the third and fourth were .74 and .68 before the softer animals of 27-12
const at = (l, n) => l[Math.max(1, Math.min(l.length, n)) - 1];
const along = (l, x) => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x <= l[i][0]) return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); return l.at(-1)[1]; };
export const herded = e => e.herd > 1 && e.pack > 1;
export const turnsOf = e => (herded(e) ? e.mates ? HERD.mates.turns : HERD.turns : 0); // 0: no pack, the usual rule
export function full(F, e) { const most = turnsOf(e); let n = 0; if (most) for (const q of F.enemies) if (q !== e && q.hp > 0 && (q.string || q.cue)) n++; return most > 0 && n >= most || crowded(F, e) /* HIS HERD */; } // as many of its pack as may strike are at it already: a normal attack is a turn too
export const lifeIn = e => at((herded(e) ? HERD : LOOSE).life, e.pack) * (e.mates && herded(e) ? HERD.mates.life : 1) * (e.leads ? HERD.leader : 1);
export const blowIn = e => at((herded(e) ? HERD : LOOSE).blow, e.pack) * (herded(e) ? along(HERD.grow, e.level) * (e.mates ? HERD.mates.blow : 1) : 1);
// GREAT: what one ultimate may still take from this animal, and how much it took. `casts` counts the ultimates of the hero (rt_spells.js), so the next one has its own share.
export const greatLeft = (F, e, skill, gap) => herded(e) && isUltimate(skill) && gap > -GAP.few ? Math.max(0, HERD.great * e.max - (e.took?.n === F.hero.casts ? e.took.sum : 0)) : Infinity;
export function greatTook(F, e, skill, n) { if (!herded(e) || !isUltimate(skill)) return; if (e.took?.n !== F.hero.casts) e.took = { n: F.hero.casts, sum: 0 }; e.took.sum += n; }
export const airIn = e => (herded(e) ? at(HERD.air, e.pack) : 1);
export const highIn = (e, mine) => (herded(e) ? 1 - HERD.high * Math.max(0, Math.min(1, (e.level - mine) / 5)) : 1);
