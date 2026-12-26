// What a won fight was worth, and what a thing would do for you: sums and sentences, without a page.
// It only repeats what the service has said (hunt.js, hero.js). Nothing is guessed: what is not in the answer is not shown.
import { ITEMS, SLOTS, statsOf, goalOf, goalFor, improveCost, makeCost, plusOf, statsOfItem, dustOf } from '../echo/rules/hero.js';
import { TRICKS, STEPS } from '../echo/rules/forge.js';
import { RANKS, rankOf } from '../echo/rules/spells.js';
import { SKILLS } from './rt_skills.js';

export const JEWEL = ['#fffefa', '#94ef83', '#79bfff', '#d2a7ff', '#ffd776', '#ff526e', '#97ffff', '#eed4ff'];
export const LABELS = {
  hp: ['Health', '生命'], attack: ['Attack', '攻击'], defence: ['Defense', '防御'], crit: ['Critical chance', '暴击率'], critDamage: ['Critical damage', '暴击伤害'],
  attackSpeed: ['Attack speed', '攻击速度'], speed: ['Walking speed', '移动速度'], cdr: ['Spells charge sooner', '技能充能更快'], elemental: ['Element damage', '元素伤害'],
  resist: ['Element resistance', '元素抗性'], leech: ['Life steal', '吸血'], staggerResist: ['Steadiness', '韧性'], cut: ['Weapon strikes', '普通攻击'],
};
// How much of each is worth about the same: only to put the biggest difference first.
const UNIT = { hp: 5, attack: .03, defence: .03, crit: .04, critDamage: .1, attackSpeed: .04, speed: .03, cdr: .04, elemental: .05, resist: .04, leech: .015, staggerResist: .05, cut: .05 };
export const amount = (k, n, zh = false) => { const v = k === 'hp' ? Math.round(n) : Math.round(n * 1000) / 10; return String(v) + (k === 'hp' ? '' : '%'); };
export const signed = (k, n, zh) => (n > 0 ? '+' : '−') + amount(k, Math.abs(n), zh);

// Where it would go. A second ring goes to the free hand, or takes the place of the plainer one.
export function placeFor(h, id) {
  const item = ITEMS[id]; if (!item) return null;
  if (item.slot !== 'ring') return item.slot;
  if (h.gear.ring === id || !h.gear.ring) return 'ring';
  if (h.gear.ring2 === id || !h.gear.ring2) return 'ring2';
  return ITEMS[h.gear.ring2].rarity < ITEMS[h.gear.ring].rarity ? 'ring2' : 'ring';
}
// Against what you wear in that place, with everything else you wear counted in, as the fight itself counts it.
// verdict: worn · empty (nothing there yet) · up (nowhere less) · down (nowhere more) · more, fewer (the one outweighs the other) · same · mixed (your choice)
export function compare(h, id, slot = placeFor(h, id)) {
  const item = ITEMS[id]; if (!item || !slot) return null;
  const was = h.gear[slot] || null;
  if (Object.values(h.gear).includes(id)) return { slot: Object.keys(h.gear).find(k => h.gear[k] === id), was: id, diffs: [], verdict: 'worn', kind: false };
  const a = statsOf(h), b = statsOf({ ...h, gear: { ...h.gear, [slot]: id } });
  const diffs = Object.keys(LABELS).map(k => ({ k, d: Math.round((b[k] - a[k]) * 1000) / 1000 })).filter(q => q.d).sort((x, y) => Math.abs(y.d) / UNIT[y.k] - Math.abs(x.d) / UNIT[x.k]);
  const more = diffs.some(q => q.d > 0), less = diffs.some(q => q.d < 0), kind = item.slot === 'weapon' && !!was && ITEMS[was].family !== item.family;
  // Another kind of weapon, or one with a power of its own, fights differently: numbers alone do not say that it is better.
  const own = kind || !!item.perk !== !!ITEMS[was]?.perk || !!item.perk && item.perk !== ITEMS[was]?.perk;
  // Same kind, some more and some less: weighed against each other; about even stays your choice.
  const all = diffs.reduce((n, q) => n + Math.abs(q.d) / UNIT[q.k], 0), net = diffs.reduce((n, q) => n + q.d / UNIT[q.k], 0) / (all || 1);
  return { slot, was, diffs, kind, verdict: more && less && !own && Math.abs(net) > .3 ? net > 0 ? 'more' : 'fewer' : more && less || own ? 'mixed' : more ? was ? 'up' : 'empty' : less ? 'down' : 'same' };
}

// The answer of the service -> what may be shown.
export function readReward(a, before = null) {
  if (!a || !(a.won || a.fallen?.length)) return null;
  const known = Array.isArray(a.gained);
  // Without `gained` the service is an older one: then nobody has said whether the thing is new.
  const gained = known ? a.gained.filter(q => ITEMS[q?.id]).map(q => ({ id: q.id, dust: Math.max(0, q.dust | 0), back: !!q.back, sure: true })) : ITEMS[a.loot] ? [{ id: a.loot, dust: 0, sure: false }] : [];
  const h = a.hero || null, levels = Number.isInteger(a.levels) ? a.levels : h && before ? Math.max(0, h.level - before) : 0;
  // dust: everything of this win together, doubles too (hero.js reward()).
  return { hunt: a.hunt, xp: a.heroXP || 0, dust: Math.max(0, a.dust | 0), reached: ITEMS[a.reached] ? a.reached : null, gained, mastery: (a.mastery || []).filter(q => SKILLS[q?.id]), levels, opened: (a.opened || []).filter(id => SKILLS[id]), hero: h };
}
// Two fights right after each other become one small list.
export function together(a, b) {
  if (!a) return b; if (!b) return a;
  const spells = new Map(); for (const q of [...a.mastery, ...b.mastery]) spells.set(q.id, { ...q, up: q.up || !!spells.get(q.id)?.up });
  const stuff = new Map(); for (const m of [...a.materials || [], ...b.materials || []]) stuff.set(m.id, { ...m, n: m.n + (stuff.get(m.id)?.n || 0) });
  return { ...b, xp: a.xp + b.xp, dust: a.dust + b.dust, reached: b.reached || a.reached, gained: [...a.gained, ...b.gained], levels: a.levels + b.levels, opened: [...a.opened, ...b.opened], mastery: [...spells.values()], materials: [...stuff.values()], hero: b.hero || a.hero,
    names: [a.names, b.names].filter(Boolean).join(' + '), late: a.late && b.late, lost: a.lost && b.lost };
}
// The one spell worth a line: a new rank first, else the one that is nearest to its next rank.
export function nearestSkill(list) {
  const rows = (list || []).map(q => { const rank = q.rank || rankOf(q.uses); return { ...q, rank, left: rank < 4 ? RANKS[rank] - q.uses : 0 }; });
  return rows.find(q => q.up) || rows.filter(q => q.left > 0).sort((a, b) => a.left - b.left)[0] || null;
}
// The things first that ask for a choice: new before double, rarer before plainer.
export const inOrder = l => [...l].sort((a, b) => !!a.dust - !!b.dust || ITEMS[b.id].rarity - ITEMS[a.id].rarity);
export const trickOf = id => TRICKS[ITEMS[id].slot] || null; // the small effect that wakes with the first step
export { ITEMS, SLOTS, STEPS, goalOf, goalFor, improveCost, makeCost, plusOf, statsOfItem, dustOf };
