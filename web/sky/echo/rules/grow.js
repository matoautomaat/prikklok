// ECHO ISLES: how a creature grows. A creature is { id, species, stage, level, xp, temper, hue, at, from, hearts }.
// Nothing here changes what it is given: you get a new one back.
import { SNACK_XP } from './treasures.js';
import { BY_ID, SPECIES, TEMPERS, MAX_LEVEL } from './species.js';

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
export const snacksFor = c => (c.level >= MAX_LEVEL ? 1 : Math.max(1, Math.ceil((xpFor(c.level) - (c.xp || 0)) / SNACK_XP))); // so many snacks to the next level: the button says it and the service takes no more. At the highest level one, when it is tired

export function addXp(c, n) {
  let { level, xp } = c, ups = 0;
  xp = (xp | 0) + Math.max(0, Math.round(n) || 0);
  while (level < MAX_LEVEL && xp >= xpFor(level)) { xp -= xpFor(level); level++; ups++; }
  if (level >= MAX_LEVEL) xp = 0;
  return { creature: { ...c, level, xp }, ups };
}

// Old enough to evolve. It also takes one feast of its family (treasures.js, FOOD), which the service asks for. (The star pieces of before are out of the game: the owner, 27-12.)
export const canGrow = c => !c.stage && c.level >= BY_ID[c.species].grows.level;
export const grown = c => ({ ...c, stage: 1 });

// the same creature at another level, for a friendly battle: everybody equal, how it looks stays
export const levelled = (c, level) => ({ ...c, level, xp: 0, even: true });

// ---- PAL: the one that goes with you. One animal at a time follows you, and it never fights: when you fight it steps aside. It has one friendly
// help of its own, for outside a fight; up to five you keep at hand to change quickly. echo/pals.js shows it. (Here and not in a file of its
// own: the first picture may not ask for more scripts, tests/sky/files.test.mjs.)
export const FAVOURITES = 5;
// kind: find  shows the way to something close by · light  a warm light round you · lift  helps you up, higher than a jump · dig, warm  brings something
const K = (kind, en, zh) => ({ kind, name: [en, zh] });
export const PAL_SKILLS = {
  vonkel: K('light', 'Little Flame', '小火苗'), theepo: K('warm', 'Warm Tea', '暖茶'), porsela: K('find', 'Water Mirror', '水镜'), zijdra: K('lift', 'Silk Ribbon', '绸带托'),
  bambas: K('dig', 'Bamboo Paws', '刨笋爪'), mosso: K('dig', 'Moss Paws', '苔爪'), vliero: K('lift', 'Kite Wind', '鸢风'), tingel: K('find', 'Chime Call', '风铃指路'),
  dakko: K('warm', 'Warm Roof', '暖瓦'), geodor: K('dig', 'Crystal Horn', '晶角掘'), lumi: K('light', 'Lantern Light', '灯火'), inkra: K('find', 'Ink Trail', '墨迹寻踪'),
  kwaki: K('warm', 'Hot Soup', '热汤'), zegella: K('dig', 'Jade Shovel', '玉铲'), lotil: K('lift', 'Lily Leaf', '荷叶托'), snippo: K('find', 'Paper Nose', '纸鼻子'),
  trommo: K('lift', 'Drum Bounce', '鼓面弹'), oeli: K('lift', 'Fan Wind', '扇风'), lampio: K('light', 'Carp Lamp', '鲤鱼灯'), sleet: K('find', 'Long Look', '远望'),
};
// GROWTH: what a level brings that you can see. Every animal has the same four steps, so feeding always works towards something.
//   far: how many steps its talent has grown (further, longer, higher, sooner) · fast: times its own speed under you · lights: small lights of its family round it · trick: it shows what it can
export const STEPS = [
  { level: 6, name: ['a trick of its own', '一个自己的把戏'] }, { level: 15, name: ['a stronger talent and a small light round it', '更强的本领，身边多了一点光'] },
  { level: 20, name: ['a faster ride and more light', '跑得更快，光更多'] }, { level: 25, name: ['its talent at its best', '本领达到最强'] },
];
export const growthOf = c => { const l = c?.level | 0; return { trick: l >= 6, far: (l >= 15 ? 1 : 0) + (l >= 25 ? 1 : 0), fast: l >= 20 ? 1.08 : 1, lights: c?.stage ? (l >= 15 ? 1 : 0) + (l >= 20 ? 1 : 0) + (l >= 25 ? 1 : 0) : 0 }; };
export const nextStep = c => STEPS.find(q => q.level > (c?.level | 0)) || null;
export const stepAt = (from, to) => STEPS.find(q => q.level > from && q.level <= to) || null; // the step it has just made
const NONE = K('find', 'Good Nose', '好鼻子');
export const skillOf = species => PAL_SKILLS[species] || NONE;
export const SKILL_NOTE = { find: ['Shows you something close by.', '带你找到附近的东西。'], light: ['Lights the dark for you.', '为你照亮黑暗。'], lift: ['Lifts you up high.', '把你高高托起。'], dig: ['Digs up a stone or a crystal.', '帮你挖出石头或水晶。'], warm: ['Warms you up, and finds a small crystal.', '给你暖暖身，还会找到一颗小水晶。'] };
export const HELP_REST = 15 * 60000, helpRest = c => HELP_REST - growthOf(c).far * 3 * 60000; // dig and warm: so long until it brings something again; sooner when it has grown
// { } -> the one that walks with you digs or cooks. The others (find, light, lift) are only to see, on the phone itself
export function palHelp(x, no) {
  const { p, now } = x, c = x.list.find(o => o.id === p.team.walk[0]); if (!c) no('bad');
  const { kind } = skillOf(c.species); if (kind !== 'dig' && kind !== 'warm') no('bad');
  if (now < (p.helped ?? 0) + helpRest(c)) no('not_now');
  p.helped = now; x.part('helped'); x.star(c.species, 'shown'); // the star for its talent
  return { id: c.id, kind, got: x.give(kind === 'warm' ? { crystals: 1 } : x.roll() < 0.5 ? { crystals: 1 } : { stones: { quartz: 1 } }) };
}

// ---- RIDING: everybody who has reached its last form carries you, only to look around (echo/ride.js). Who that is comes from species.js, so nobody is forgotten;
// speed: times your own run, between 1.15 and 1.3: how quick it is itself says how much, except for the five that carried you from the start (where you sit: echo/ride_seat.js)
const FIRST = { tingel: 1.3, geodor: 1.25, snippo: 1.25, mosso: 1.2, dakko: 1.15 };
export const RIDES = Object.fromEntries(SPECIES.map(s => { const v = s.stages.at(-1).base.speed; return [s.id, { speed: FIRST[s.id] ?? Math.round(Math.max(1.15, Math.min(1.28, 1.15 + (v - 50) * 0.0026)) * 100) / 100 }]; }));
export const lastStage = id => (Object.prototype.hasOwnProperty.call(RIDES, id) ? BY_ID[id].stages.length - 1 : -1);
export const rideOf = c => { const n = lastStage(c?.species); return n >= 0 && (c.stage | 0) >= n ? RIDES[c.species] : null; };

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
