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

// ---- PAL: the one that goes with you. One animal at a time follows you, with one skill of its own; up to five you keep at hand to change
// quickly. What it can take and how hard it hits follow from what it is and its level; combat/rt_pal.js plays it. (Here and not in a file of
// its own: the first picture may not ask for more scripts, tests/sky/files.test.mjs.)
export const FAVOURITES = 5;
// kind: strike  one hard blow · wave  everybody close to what it aims at · guard  a shield for you both · mend  you both get well · soak  a splash: wet, and a blow
// k: in parts of an ordinary bite. every: seconds between two times. Words: [English, Chinese]
const K = (kind, en, zh, k, every, element) => ({ kind, name: [en, zh], k, every, element });
export const PAL_SKILLS = {
  vonkel: K('strike', 'Flame Dash', '焰冲', 3, 7, 'fire'), theepo: K('mend', 'Warm Tea', '暖茶', 1.2, 10, 'fire'), porsela: K('soak', 'Vase Splash', '瓷瓶泼水', 1.8, 8, 'water'),
  zijdra: K('mend', 'Silk Rain', '绸雨', 1.2, 10, 'water'), bambas: K('strike', 'Bamboo Kick', '竹影踢', 2.9, 7, 'physical'), mosso: K('guard', 'Moss Wall', '苔墙', 1.4, 10, 'physical'),
  vliero: K('strike', 'Kite Dive', '鸢坠', 2.9, 6.5, 'wind'), tingel: K('wave', 'Chime Ring', '风铃环', 1.7, 8, 'wind'), dakko: K('guard', 'Roof Tiles', '玉瓦阵', 1.4, 10, 'physical'),
  geodor: K('strike', 'Crystal Ram', '晶角撞', 3.4, 8, 'physical'), lumi: K('mend', 'Lantern Light', '灯火', 1.2, 10, 'shadow'), inkra: K('wave', 'Ink Stroke', '墨痕', 2.1, 8, 'shadow'),
  kwaki: K('soak', 'Soup Splash', '汤水泼', 1.8, 8, 'water'), zegella: K('guard', 'Jade Seal', '玉印', 1.4, 10, 'physical'), lotil: K('guard', 'Lily Pond', '荷塘盾', 1.4, 10, 'water'),
  snippo: K('strike', 'Paper Pounce', '纸狮扑', 3, 7, 'fire'), trommo: K('wave', 'Sky Drum', '天鼓', 1.9, 8, 'lightning'), oeli: K('wave', 'Fan Gust', '扇风', 1.7, 8, 'wind'),
  lampio: K('soak', 'Carp Leap', '鲤跃', 1.8, 8, 'water'),
};
const NONE = K('strike', 'Big Bite', '重咬', 2.6, 7, 'physical');
export const skillOf = species => PAL_SKILLS[species] || NONE;
export const SKILL_NOTE = { strike: ['One hard blow.', '重重一击。'], wave: ['Hits everyone close by.', '击中附近所有对手。'], guard: ['A shield for you both.', '给你们俩一层护盾。'], mend: ['Heals you both.', '治疗你们俩。'], soak: ['Splashes: wet and hurt.', '泼湿并伤害对手。'] };
const BODY = { guardian: 1.45, support: 1.1, attacker: 1 }, BITE = { guardian: .8, support: .8, attacker: 1 };
// { hp, power } of a creature that goes with you: whole numbers and hundredths, the same on every phone
export function palOf(c) {
  const s = BY_ID[c.species], l = Math.max(1, c.level | 0), big = c.stage ? 1 : 0;
  return { hp: Math.round((58 + 5 * l) * (BODY[s.role] || 1) * (big ? 1.4 : 1)), power: Math.round((10 + .95 * l) * (BITE[s.role] || 1) * (big ? 1.35 : 1) * 100) / 100 };
}
// how it stands on a ticket for a fight (hunt.js): who goes with you, and nobody else
export const palsFor = x => x.p.team.walk.slice(0, 1).map(i => x.mine(i)).map(c => ({ id: c.id, species: c.species, family: BY_ID[c.species].family, level: c.level, stage: c.stage ? 1 : 0, pal: palOf(c) }));

// An old save had three that walked along. The first one stays with you, all of them are at hand; nobody goes away.
export function onePal(p, list) {
  const has = id => list.some(c => c.id === id);
  p.favs = (p.favs ?? p.team.walk).filter(has).slice(0, FAVOURITES);
  if (p.team.walk.length > 1) p.team = { ...p.team, walk: p.team.walk.slice(0, 1) };
}
// { id } follows you now (null: nobody) · { id, fav: true | false } it is at hand, or no more
export function follow(x, no) {
  const { p, args: { id, fav } } = x;
  if (id === null) { p.team = { ...p.team, walk: [] }; x.part('team'); return {}; }
  const c = x.mine(id);
  if (fav !== undefined) {
    const l = p.favs.filter(i => i !== c.id);
    if (fav && l.length >= FAVOURITES) no('full');
    p.favs = fav ? [...l, c.id] : l; x.part('favs'); return {};
  }
  p.team = { ...p.team, walk: [c.id] }; x.part('team');
  return { id: c.id };
}
// what the phone shows before the server has answered
export const followGuess = (s, a) => a.id === null ? { ...s, team: { ...s.team, walk: [] } }
  : a.fav === undefined ? { ...s, team: { ...s.team, walk: [a.id] } }
  : { ...s, favs: a.fav ? [...(s.favs || []).filter(i => i !== a.id), a.id].slice(0, FAVOURITES) : (s.favs || []).filter(i => i !== a.id) };
