// PACKS (the owner, 26-12-2026: "some monsters come in 1, some in packs of 2, 3, 4, 5"): two to five of one kind that live together, with their leader
// (echo/rules/wilds.js: `herd`, `chief`). They take turns: never more than TURNS of them strike at the same moment, never two of them with a heavy blow; the others go
// round you. Their life and their blows are measured as a whole pack, so one more of them is a longer and busier fight, not a wall:
//   life   of each, as a share of one that is alone       blow   what a blow of each does, the same way
//   air    how much of the usual mercy for who is losing (EASE in rt_keen.js) is left: a pack does not wait for you
//   mates  beside a friend (open.along): he keeps half of them busy, so with you only one strikes at a time and each of them has less left for you
// A pack of your own level is won by one careful player and lost by a careless one; two friends win it. Measured: tests/sky/tools/packs.mjs.
export const HERD = { turns: 2, life: [1, .85, .66, .56, .48], blow: [1, 1.15, 1.1, 1.02, .97], leader: 1.3, air: .2, mates: { turns: 1, life: .75, blow: .6 } };
// Animals that only happen to stand together (no `herd`), and the demons: as they always were.
const LOOSE = { life: [1, .66, .5, .42], blow: [1, .8, .74, .68] };
const at = (l, n) => l[Math.max(1, Math.min(l.length, n)) - 1];
export const herded = e => e.herd > 1 && e.pack > 1;
export const turnsOf = e => (herded(e) ? e.mates ? HERD.mates.turns : HERD.turns : 0); // 0: no pack, the usual rule
export const lifeIn = e => at((herded(e) ? HERD : LOOSE).life, e.pack) * (e.mates && herded(e) ? HERD.mates.life : 1) * (e.leads ? HERD.leader : 1);
export const blowIn = e => at((herded(e) ? HERD : LOOSE).blow, e.pack) * (e.mates && herded(e) ? HERD.mates.blow : 1);
export const airIn = e => (herded(e) ? HERD.air : 1);
