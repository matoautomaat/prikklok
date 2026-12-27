// ECHO ISLES: the quests on the screen. Pure data and pure reading: a quest never keeps a state of its own and never gives anything. Which step you are at
// is read from what the story itself already keeps, so the two can never disagree. The service stays the only judge.
//   QUESTS = [{ id, sign, title, cards: { begin, <moment> }, live(c), here(c) -> 0..4, pick(c, done)?, read(c) -> { done: [true, false, ...] one for each step, all, moment }, steps: [{ id, text, sub(c)?, level(c)? }] }]
//   c = contextOf(...) = { s: the state of the store, now, told(key), areas: [keys you have been to], level: of your hero, land: where you are, area: which part of it }
//   here: how much this story belongs to the place where you stand; pick: which open step is the present one, when they may be done in any order
//   level(c): how strong the foe of that step is. HARD or more above your hero: the line shows a step of another story that he can do now, if there is one
//   lineOf(c, { hidden, first }) -> [quest, questAt] or null: the ONE quest that is on the screen now. first: the one you chose in the book
//   questAt(q, c) -> { id, n: the present step (-1 = all done), all, moment, steps: [{ id, text, sub, done, now }] } or null while it is not there yet
//   cardOf(q, v, told) -> { key, card, skip: [keys to call told as well] } or null: the one card that may be shown now, never an older one after a newer one
// A new big story: add one quest here (texts English and Chinese) and nothing else; echo/quest.js shows it and echo/book_quest.js has its page.
import { FOLLOW, fresh, isStanding } from './snow.js';
import { HIDDEN, LIGHTS, EMBERS, isHard } from './quests_more.js';
import { heroOf } from './hero.js';
import { standsAt } from './story_form.js';

export const FAR_BELOW = 6, PLAIN = 300; // levels under a foe: then we say how strong he is. Seconds of walking with her before the hint is plain
export const plain = s => s.e === 2 || s.e === 1 && s.el <= FOLLOW - PLAIN; // she remembers more now, or she went ahead
const snow = c => fresh(c.s.tales?.snow, c.now), FOE = 43, foe = c => standsAt('ashyoke', FOE, { hero: { level: c.level }, tales: c.s.tales }, c.now); // STORY FORM: how strong he is for you now

export const HOME = 'sk_rime'; // the Rime Flats, as the land calls them (places/skerry.js)
export const QUESTS = [{
  id: 'snow', sign: 'snow', title: ['A princess is lost', '走失的公主'],
  cards: { begin: ['A princess is lost', '有位公主不见了'], free: ['The princess is free', '公主自由了'], end: ['Princess Eira is home', '霜澜公主回家了'] },
  live: c => !!c.s.started,
  here(c) { const s = snow(c); return s.e === 1 || c.land === 'isles' || c.land === (s.e ? 'skerry' : 'peak') && (!s.e || c.areas.includes(HOME)) ? 4 : 0; }, // while she walks with you, always; at home it is the story to begin with. The land of her home is no hint before you found it
  read(c) {
    const s = snow(c), up = isStanding(s, c.now), all = up || s.n > 0; // done once is done, also when the ice has gone back to the sea
    const free = s.e > 0, key = free || s.key > 0, seen = key || c.told('sn.hint');
    return { all, done: [seen, key, free, s.b > 0, s.e === 2 && c.areas.includes(HOME), false].map(q => all || q), moment: all ? 'end' : free ? 'free' : 'begin' };
  },
  steps: [
    { id: 'seek', text: ['Search the Giants\' Mountain', '去巨兽山找找'], sub: c => (c.level < foe(c) - FAR_BELOW ? [`Somebody hums there, high above a bull. Strong foe: level ${foe(c)}. Friends can help.`, `牛将的头顶上，有人在哼歌。强敌：${foe(c)}级，可以叫朋友帮忙。`] : ['Somebody hums there, high above a bull.', '牛将的头顶上，高高的地方，有人在哼歌。']) },
    { id: 'foe', text: ['Defeat Warlord Ashyoke and take his key', '打败烬轭牛将，拿到他的钥匙'], sub: c => (c.level < foe(c) - FAR_BELOW ? [`Strong foe: level ${foe(c)}. Friends can help.`, `强敌：${foe(c)}级。可以叫朋友帮忙。`] : c.s.giants?.ashyoke?.n ? ['You beat him before. Now he has the key: once more.', '你打败过他。现在钥匙在他手里，再来一次吧。'] : null) },
    { id: 'cage', text: ['Open the cage', '打开笼子'], sub: () => ['Jump up over the old shields.', '踩着旧盾牌跳上去。'] },
    { id: 'pal', text: ['Find her little friend', '寻找她的小伙伴'], sub: () => ['He is lost somewhere in the Whispering Woods of the Home Isle.', '他在家园岛的低语林里走丢了。'] },
    { id: 'home', text: ['Find the princess\'s home', '找到公主的家'], sub: c => (plain(snow(c)) ? ['Black stones stand along her shore, and nets hang to dry. Try Ebbstone Coast.', '她家的岸边立着黑石头，晒着渔网。去退潮石岸看看吧。'] : ['Discover it yourself. "By the sea, where the sand turns white."', '自己去发现吧。“在海边，沙子变成白雪的地方。”']) },
    { id: 'song', text: ['Let her sing', '听她唱歌'], sub: () => ['Go to her, where the snow meets the sea.', '去雪与海相遇的地方找她。'] },
  ],
}, HIDDEN, LIGHTS, EMBERS];
export const questOf = id => QUESTS.find(q => q.id === id) || null;

export function questAt(q, c) {
  if (!q.live(c)) return null; const { done, all, moment } = q.read(c), n = all ? -1 : q.pick?.(c, done) ?? done.indexOf(false);
  return { id: q.id, n, all, moment, hard: n >= 0 && isHard(q.steps[n], c) ? q.steps[n].level(c) : 0, steps: q.steps.map((o, i) => ({ id: o.id, text: o.text, sub: i === n ? o.sub?.(c) ?? null : null, done: done[i], now: i === n, ...(i === n && o.stage ? { stage: o.stage(c) } : {}) /* how far that story is: it may go on at another place (quest_place.js) */ })) };
}
export const contextOf = ({ store, save, land, area }) => ({ s: store.state, now: store.now(), told: k => save.told(k), areas: save.areas, level: heroOf(store.state).level, land, area });
export function lineOf(c, { hidden = [], first = '' } = {}) {
  let best = null, most = -1; for (const q of QUESTS) { if (hidden.includes(q.id)) continue; const v = questAt(q, c); if (!v || v.all) continue; const k = q.id === first ? 99 : (q.here?.(c) ?? 0) + (v.hard ? 0 : 10); if (k > most) { most = k; best = [q, v]; } }
  return best;
}
export function cardOf(q, v, told) {
  const order = Object.keys(q.cards), i = order.indexOf(v.moment), key = k => `qu.${q.id}.${k}`; if (i < 0 || told(key(v.moment))) return null;
  if (v.all && !told(key('begin'))) return { key: key(v.moment), card: null, skip: order.slice(0, i).map(key) }; // it was over before the quests came: quiet
  return { key: key(v.moment), card: q.cards[v.moment], skip: order.slice(0, i).map(key) };
}
