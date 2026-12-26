// THE HUNDRED WICKS: the run. Who you are when you begin, what stands in which hall, what a level gives. Read by the phone and by the service;
// no clock, and no chance outside the seed of the run. The crowd: combat/rt_horde.js. The floor: combat/profile_wicks.js.
import { heroOf, statsOf } from './hero.js';
import { hash } from './rand.js';

export const KEY = 'wicks';
const round = v => Math.round(v * 1000) / 1000, at = (list, i) => list[Math.min(i, list.length) - 1];
export const newRun = seed => ({ seed, stage: 1, hall: 1, level: 1, xp: 0, offers: 0, gifts: {}, skills: [], ranks: {}, weapon: { family: 'sword', k: 1 }, hp: 100, charge: {} });

// Everything a fight reads about you. Nothing of your own hero comes in here: a run begins with empty hands.
export function strengthOf(run) {
  const s = statsOf(heroOf({})), n = run.level - 1;
  return { ...s, level: run.level, hp: 100 + 5 * n, attack: round(run.weapon.k * (1 + .05 * n)), crit: round(Math.min(.75, .05 + .005 * n)), defence: 0, family: run.weapon.family, perk: null, shield: false, skills: run.skills.slice(), ranks: { ...run.ranks }, up: {} };
}

// How many come: small ones in hall 1, 2, 3 of a stage, and others. alive: at once (at most `busy` when a clump stands up).
const SMALL = [[28, 38, 44], [40, 50, 56], [50, 60, 66], [56, 66, 72], [60, 70, 78]], OTHER = [[1, 3, 4], [3, 5, 6], [5, 7, 8], [7, 8, 9], [8, 10, 10]];
export const LIFE = [22, 24, 27, 30, 34], EXPECT = [110, 128, 142, 155, 165];
export const LOADS = { safe: { first: 8, alive: 8, busy: 10, share: .75, most: 75, helpers: 6 }, planned: { first: 10, alive: 12, busy: 12, share: 1, most: 100, helpers: 8 }, big: { first: 12, alive: 16, busy: 16, share: 1.5, most: 110, helpers: 8 } };
const PLANS = 6;
export function hallOf(run, load = 'safe') {
  const { stage, hall } = run, L = LOADS[load], seed = hash(run.seed, stage, hall), small = Math.round(at(SMALL, stage)[hall - 1] * L.share), other = Math.max(1, Math.round(at(OTHER, stage)[hall - 1] * L.share)), first = stage === 1 && hall === 1;
  return {
    seed, kind: 'arena', stage, hall, plan: first ? 0 : seed % PLANS, load: { alive: first ? L.first : L.alive, busy: first ? L.first : L.busy, total: L.most, helpers: L.helpers },
    waves: [{ at: 0, chamber: 0, small: Math.min(L.most - other, small), other, kinds: [['wickimp', 1], ['wickblister', 1]] }],
    life: { small: at(LIFE, stage), other: round(1 + .15 * (stage - 1)), elite: round(1 + .15 * (stage - 1)), boss: 0 }, expect: at(EXPECT, stage),
  };
}
export const XP = { small: 1, other: 2, elite: 8, boss: 15 };
