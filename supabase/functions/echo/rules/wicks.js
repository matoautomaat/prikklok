// THE HUNDRED WICKS: the run. Who you are when you begin, what stands in which hall, what a level gives. Read by the phone and by the service;
// no clock, and no chance outside the seed of the run. The crowd: combat/rt_horde.js. The floor: combat/profile_wicks.js.
import { heroOf, statsOf } from './hero.js';
import { hash, pick, rng } from './rand.js';
import { QUALITY, WEAPONS } from './wicks_loot.js';

export const KEY = 'wicks';
const round = v => Math.round(v * 1000) / 1000, at = (list, i) => list[Math.min(i, list.length) - 1];
export const newRun = seed => ({ seed, stage: 1, hall: 1, level: 1, xp: 0, offers: 0, gifts: {}, skills: [], ranks: {}, weapon: { id: 'stick', q: 0 }, coat: null, charm: null, coins: 0, fallen: 0, rolls: 1, sign: 'sword', hp: 100, charge: {} });

// Everything a fight reads about you. Nothing of your own hero comes in here: a run begins with empty hands.
export function strengthOf(run) {
  const s = statsOf(heroOf({})), n = run.level - 1, own = run.weapon.id !== 'stick', family = WEAPONS[run.weapon.id].family;
  let k = own ? 1.6 * QUALITY[run.weapon.q] : 1; for (let i = 1; i < run.stage; i++) k *= 1.16; // every boss you beat lifts whatever you hold
  return { ...s, level: run.level, hp: 100 + 5 * n, attack: round(k * (1 + .05 * n)), crit: round(Math.min(.75, .05 + .005 * n)), defence: run.coat?.id === 'wax' ? .1 + .05 * run.coat.q : 0, family, perk: null, shield: false, skills: run.skills.slice(), ranks: { ...run.ranks }, up: {} };
}

// How many come: small ones in hall 1, 2, 3 of a stage, and others. alive: at once (at most `busy` when a clump stands up).
const SMALL = [[28, 38, 44], [40, 50, 56], [50, 60, 66], [56, 66, 72], [60, 70, 78]], OTHER = [[1, 3, 4], [3, 5, 6], [5, 7, 8], [7, 8, 9], [8, 10, 10]];
export const LIFE = [22, 27, 36, 48, 62], EXPECT = [110, 145, 190, 235, 280], ELITE = [400, 1000, 2300, 4200, 6500], BOSS = [3600, 8500, 17000, 28000, 42000];
export const LOADS = { safe: { first: 8, alive: 8, busy: 10, share: .75, most: 75, helpers: 6 }, planned: { first: 10, alive: 12, busy: 12, share: 1, most: 100, helpers: 8 }, big: { first: 12, alive: 16, busy: 16, share: 2, most: 140, helpers: 8 } };
const PLANS = 6, PROPS = ['smoulder', 'dome', 'toll'];
export const BOSSES = ['knell', 'vesper', 'ozmarel', 'vhorrak']; // one a stage, then round again
const COMPANY = [['wickblister'], ['wickblister', 'wickcantor'], ['wickcantor', 'wickslag'], ['wickblister', 'wickslag'], ['wickslag', 'wicktoller'], ['wickcantor', 'wickblister'], ['wicklamp', 'wickslag'], ['wicktoller', 'wickblister'], ['wicklamp', 'wickcantor']]; // stage 1 has the first three in order, later ones are thrown
const LATER = [['wickwarden', 'wickcantor'], ['wickwarden', 'wickblister'], ['wicktwin', 'wickslag'], ['wickkite', 'wickwarden'], ['wickkite', 'wickblister'], ['wicktwin', 'wickcantor']]; // the first two from stage 2, all from stage 3
export function hallOf(run, load = 'big') {
  const { stage, hall } = run, L = LOADS[load], seed = hash(run.seed, stage, hall), R = rng(hash(seed, 'hall')), boss = hall === 4, n = boss ? 2 : hall - 1, first = stage === 1 && hall === 1, less = run.sign === 'drop' ? .7 : 1;
  const small = Math.round(at(SMALL, stage)[n] * L.share * less), other = boss ? 0 : Math.max(1, Math.round(at(OTHER, stage)[n] * L.share * less)), kinds = stage === 1 ? COMPANY[n] : pick(R, [...COMPANY.slice(stage === 2 ? 1 : 2, stage === 2 ? 6 : 9), ...LATER.slice(0, stage === 2 ? 2 : 6)], () => 1);
  const many = boss ? 0 : (hall === 3 || hall === 2 && stage > 1 ? 1 : 0) + (run.sign === 'skull' ? 1 : 0), elite = Array.from({ length: many }, () => ({ id: stage === 1 ? 'wickslag' : kinds.at(-1), props: [PROPS[Math.floor(R() * 3)]] }));
  let more = 1; for (let i = 5; i < stage; i++) more *= 1.25;
  return {
    seed, kind: boss ? 'boss' : 'arena', stage, hall, plan: first || boss ? 0 : seed % PLANS, load: { alive: boss ? 6 : first ? L.first : L.alive, busy: boss ? 8 : first ? L.first : L.busy, total: L.most, helpers: L.helpers },
    waves: [{ at: 0, chamber: 0, small: Math.min(L.most - other, small), other, kinds: [['wickimp', 1], ...kinds.map(id => [id, 1])], elite }], boss: boss ? { id: BOSSES[(stage - 1) % BOSSES.length], props: null } : null,
    life: { small: Math.round(at(LIFE, stage) * more), other: round((1 + .15 * (stage - 1)) * more), elite: Math.round(at(ELITE, stage) * more), boss: Math.round(at(BOSS, stage) * more) }, expect: Math.round(at(EXPECT, stage) * more),
  };
}
export const XP = { small: 1, other: 2, elite: 8, boss: 15 };
