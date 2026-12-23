// ECHO ISLES: how a creature grows. A creature is { id, species, stage, level, xp, temper, hue, at, from, hearts }.
// Nothing here changes what it is given: you get a new one back.
import { BY_ID, TEMPERS, MAX_LEVEL } from './species.js';

export const STATS = ['health', 'power', 'defense', 'speed'];
const RISE = 0.07; // every level adds this part of the base numbers (speed grows much slower)
const TEMPER = 0.07; // what a temper adds to its own number

export const stageOf = c => BY_ID[c.species].stages[c.stage ? 1 : 0];
export const nameOf = (c, zh) => stageOf(c).name[zh ? 1 : 0];

// the four numbers of a creature. `even`: a friendly battle, where young and grown count the same
export function statsOf(c) {
  const s = BY_ID[c.species], b = s.stages[c.even || c.stage ? 1 : 0].base, l = Math.max(1, Math.min(MAX_LEVEL, c.level | 0)) - 1, t = TEMPERS[c.temper], o = {};
  for (const k of STATS) o[k] = Math.round(b[k] * (1 + l * (k === 'speed' ? RISE / 7 : RISE)) * (t && t.stat === k ? 1 + TEMPER : 1));
  return o;
}

// how much experience it takes to get from this level to the next one
export const xpFor = level => (level >= MAX_LEVEL ? 0 : Math.round(20 + level * 10 + level * level * 0.6));

export function addXp(c, n) {
  let { level, xp } = c, ups = 0;
  xp = (xp | 0) + Math.max(0, Math.round(n) || 0);
  while (level < MAX_LEVEL && xp >= xpFor(level)) { xp -= xpFor(level); level++; ups++; }
  if (level >= MAX_LEVEL) xp = 0;
  return { creature: { ...c, level, xp }, ups };
}

// shards: a number, or the whole bag by family ({ ember: 4, ... })
export function canGrow(c, shards) {
  const s = BY_ID[c.species], have = typeof shards === 'number' ? shards : shards?.[s.family] | 0;
  return !c.stage && c.level >= s.grows.level && have >= s.grows.shards;
}
export const grown = c => ({ ...c, stage: 1 });

// the same creature at another level, for a friendly battle: everybody equal, how it looks stays
export const levelled = (c, level) => ({ ...c, level, xp: 0, even: true });
