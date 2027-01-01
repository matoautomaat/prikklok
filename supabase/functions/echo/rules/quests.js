// ECHO ISLES: the quests on the screen. Pure data and pure reading: a quest never keeps a state of its own and never gives anything. Which step you are at
// is read from what the story itself already keeps, so the two can never disagree. The service stays the only judge.
//   QUESTS = [{ id, sign, title, cards: { begin, <moment> }, live(c), read(c) -> { done: [true, false, ...] one for each step, all, moment }, steps: [{ id, text, sub(c)? }] }]
//   land: whose story it is: there this quest goes first (echo/quest.js). begun: you did something of this round
//   c = { s: the state of the store, now, told(key), areas: [keys you have been to], level: of your hero, land: where you are, area: which part of it }
//   here(c)?: 0..4, how much a story belongs to where you stand (4: as much as one with that land); modest: it says that it begins only when it would be the one in the line, so nobody gets a row of cards
//   pick(c, done)?: which open step is the present one, when they may be done in any order    step.level(c)?: how strong its foe is: much above your hero, then a story he can go on with stands first
//   lineOf(l, c, { sought, last }) -> [quest, questAt] or undefined: the ONE of these open quests that belongs in the line. last: the one you moved last
//   begun: you are in the middle of it    started: you did something of it, but it has no middle (the giants)    at(c)?: the land where it goes on now    along(c)?: does somebody of it walk with you
//   truth(c)?: what really happened, for the page in the book, when you know it
//   questAt(q, c) -> { id, n: the present step (-1 = all done), all, moment, steps: [{ id, text, sub, done, now }] } or null while it is not there yet
//   cardOf(q, v, told) -> { key, card, skip: [keys to call told as well] } or null: the one card that may be shown now, never an older one after a newer one
// A new big story: add one quest here (texts English and Chinese) and nothing else; echo/quest.js shows it and echo/book_quest.js has its page.
import { FOLLOW, fresh, isStanding } from './snow.js';
import { standsAt } from './story_form.js';
import { ALL, fresh as night, isAwake } from './rose.js';
import { isDone } from './tales.js';
import { HIDDEN, LIGHTS, EMBERS, isHard } from './quests_more.js';
import { heroOf } from './hero.js';

export const FAR_BELOW = 6, PLAIN = 300; // levels under a foe: then we say how strong he is. Seconds of walking with her before the hint is plain
export const plain = s => s.e === 2 || s.e === 1 && s.el <= FOLLOW - PLAIN; // she remembers more now, or she went ahead
const snow = c => fresh(c.s.tales?.snow, c.now), FOE = 43, foe = c => standsAt('ashyoke', FOE, { hero: { level: c.level }, tales: c.s.tales }, c.now); // STORY FORM: how strong he is for you now

export const HOME = 'sk_snow'; // the snowy shore round the palace of ice, as the land calls it (places/skerry_plan.js)
export const QUESTS = [{
  id: 'snow', sign: 'snow', land: 'peak', title: ['A princess is lost', '走失的公主'],
  cards: { begin: ['A princess is lost', '有位公主不见了'], free: ['The princess is free', '公主自由了'], end: ['Princess Eira is home', '霜澜公主回家了'] },
  live: c => !!c.s.started,
  here(c) { const s = snow(c); return c.land !== 'peak' ? 0 : s.e || s.n > 0 && !s.key ? .5 /* her story begins again: first the others of this mountain */ : 4; },
  along: c => snow(c).e === 1, // she walks with you
  at(c) { const s = snow(c); return !s.e ? 'peak' : s.b > 0 ? 'skerry' : 'isles'; }, // where it goes on now: her cage, the singing stones, her home
  read(c) {
    const s = snow(c), up = isStanding(s, c.now), all = up; // when the ice has gone back to the sea she is in her cage again, and the story begins again (the owner, 27-12)
    const free = s.e > 0, key = free || s.key > 0, seen = key || c.told(s.n ? `sn.${s.n}.hint` : 'sn.hint') /* every round its own */;
    return { all, begun: !!(free || key), done: [seen, key, free, s.b > 0, s.b > 0 && (s.e === 1 || s.e === 2 && s.b === 2) /* beside you, or both at home */, s.e === 2 && c.areas.includes(HOME), false].map(q => all || q), moment: all ? 'end' : free ? 'free' : 'begin' };
  },
  steps: [
    { id: 'seek', text: ['Search the Giants\' Mountain', '去巨兽山找找'], sub: c => (c.level < foe(c) - FAR_BELOW ? [`Somebody hums there, high above a bull, far behind the Horned Gate. Strong foe: level ${foe(c)}. Friends can help.`, `牛角关后面很远的地方，牛肉面的头顶上，有人在哼歌。强敌：${foe(c)}级，可以叫朋友帮忙。`] : ['Somebody hums there, high above a bull, far behind the Horned Gate.', '牛角关后面很远的地方，牛肉面的头顶上，有人在哼歌。']) },
    { id: 'foe', text: ['Defeat 牛肉面 and take his key', '打败牛肉面，拿到他的钥匙'], sub: c => (c.level < foe(c) - FAR_BELOW ? [`Strong foe: level ${foe(c)}. Friends can help.`, `强敌：${foe(c)}级。可以叫朋友帮忙。`] : c.s.giants?.ashyoke?.n ? ['You beat him before. Now he has the key: once more.', '你打败过他。现在钥匙在他手里，再来一次吧。'] : null) },
    { id: 'cage', text: ['Open the cage', '打开笼子'], sub: () => ['Jump up over the old shields.', '踩着旧盾牌跳上去。'] },
    { id: 'pal', text: ['Play her song on the singing stones', '在会唱歌的石头上弹出她的歌'], sub: () => ['Her little friend is lost in the Whispering Woods of the Home Isle. The frost flowers lead to the stones.', '她的小伙伴在家园岛的低语林里走丢了。跟着霜花，就能找到那些石头。'] },
    { id: 'meet', text: ['Follow Tuantuan to the princess', '跟着团团去找公主'], sub: () => ['She waits by the sea, where the sand turns white.', '她在海边等着，在沙子变成白雪的地方。'] },
    { id: 'home', text: ['Find the princess\'s home', '找到公主的家'], sub: c => (plain(snow(c)) ? ['Black stones stand along her shore, and nets hang to dry. Try Ebbstone Coast.', '她家的岸边立着黑石头，晒着渔网。去退潮石岸看看吧。'] : ['Discover it yourself. "By the sea, where the sand turns white."', '自己去发现吧。“在海边，沙子变成白雪的地方。”']) },
    { id: 'song', text: ['Let her sing', '听她唱歌'], sub: () => ['Go to her, where the snow meets the sea.', '去雪与海相遇的地方找她。'] },
  ],
}, {
  id: 'rose', sign: 'rose', land: 'haunt', title: ['The Hundred-Year Night', '百年长夜'],
  cards: { begin: ['The Hundred-Year Night', '百年长夜'], end: ['The forest is awake', '森林醒了'] },
  live: c => !!c.s.started,
  day(c) { const s = night(c.s.tales?.rose, c.now); if (!isAwake(s, c.now)) return null; const m = Math.ceil((s.until - c.now) / 60000), h = Math.round(m / 60); return { text: ['The forest is awake', '森林醒了'], left: m > 90 ? [`${h} hours left`, `还有${h}小时`] : [`${m} min left`, `还有${m}分钟`] }; }, // done, and it stays in the line until the dusk
  truth: c => (night(c.s.tales?.rose, c.now).n ? ['Nobody forgot Magda. She sewed the hats, and lived on the years of her guests. One spool always rolls away: so the forest wakes for one day only.', '没有人忘记玛格达。帽子是她缝的，她靠客人们的岁月活着。总有一个线轴滚走，所以森林只醒来一天。'] : null), // only after film 3; until then everybody tells the lie
  read(c) { const s = night(c.s.tales?.rose, c.now), all = isAwake(s, c.now); return { all, begun: s.s > 0, done: [isDone(c.s.tales, 'thorn'), s.s > 0, s.s > 1, s.s > 2, s.s > 3, s.s > 4, false].map(q => all || q), moment: all ? 'end' : 'begin' }; }, // the dusk is back: it can be done again
  steps: [
    { id: 'find', text: ['Find who sleeps behind the old house', '找找谁睡在老宅后面'], sub: () => ['Far behind the haunted house somebody snores behind a hedge of thorns.', '老宅后头的林子深处，荆棘后面有人在打呼噜。'] },
    { id: 'sleep', text: ['Be with Elowen at midnight', '午夜陪着艾萝温'], sub: () => ['She stands in the wood beside the haunted house. The clocks are about to strike.', '她站在老宅旁的林子里，钟就要敲响了。'] },
    { id: 'carry', text: ['Carry Elowen to the house', '把艾萝温抱回宅子'], sub: c => (night(c.s.tales?.rose, c.now).m ? ['Pick her up and lay her down in the hall.', '抱起她，让她躺在大厅里。'] : ['Something in the wood is awake as well.', '林子里还有别的东西醒着。']) },
    { id: 'candles', text: ['Light five birthday candles', '点亮五支生日蜡烛'], sub: c => { let n = 0; for (let b = night(c.s.tales?.rose, c.now).c & ALL; b; b >>= 1) n += b & 1; return [`One in every room downstairs. ${n} of 5 burn.`, `楼下每间屋子各一支，已经点亮${n}/5。`]; } },
    { id: 'dream', text: ['Follow Elowen into her dream', '走进艾萝温的梦'], sub: () => ['Look at the chair with no name in the dining room first. Then go back to her.', '先看看餐厅里那把没有名字的椅子，再回到她身边。'] },
    { id: 'boss', text: ['Stand before the Uninvited', '面对未请之客'], sub: () => ['Poor old Magda, they say. Nobody invited her. At the top of the dream; friends can help.', '大家都说，可怜的老玛格达，没有人邀请她。她在梦的最高处，可以叫朋友帮忙。'] },
    { id: 'chair', text: ['Bring her the empty chair', '把空椅子带给她'], sub: () => ['She asks so kindly. It stands in the dining room, she sits on the lawn before the house.', '她问得那么客气。椅子在餐厅里，她坐在宅子前的草地上。'] },
  ],
}, HIDDEN, LIGHTS, EMBERS];
export const questOf = id => QUESTS.find(q => q.id === id) || null;

export function questAt(q, c) {
  if (!q.live(c)) return null; const { done, all, moment, begun = false, started = begun } = q.read(c), n = all ? -1 : q.pick?.(c, done) ?? done.indexOf(false);
  return { id: q.id, n, all, moment, truth: q.truth?.(c) ?? null, day: q.day?.(c) ?? null, begun: !!begun && !all, started: !!started, mark: q.mark?.(c) ?? done.join() /* it changes when you did something of it, not when you go to another land */, hard: n >= 0 && isHard(q.steps[n], c) ? q.steps[n].level(c) : 0, steps: q.steps.map((o, i) => ({ id: o.id, text: o.text, sub: i === n ? o.sub?.(c) ?? null : null, done: done[i], now: i === n, ...(i === n && o.stage ? { stage: o.stage(c) } : {}) /* how far that story is: it may go on at another place (quest_place.js) */ })) };
}
export const contextOf = ({ store, save, land, area }) => ({ s: store.state, now: store.now(), told: k => save.told(k), areas: save.areas, level: heroOf(store.state).level, land, area });
// The one you chose in the book > whoever of a story half done walks with you > the one you are in the middle of (of two: the one that goes on in this land, else the one you moved last) > the one of this land > the day
// that still lasts > the rest. A modest one goes before that day only when you did something of it. Whose foe is much too strong comes last.
const worth = (q, v, c, sought, last) => { const here = q.here ? q.here(c) : q.land === c.land ? 4 : 0, mine = !q.modest || v.started; return q.id === sought ? 1e6 : (v.hard ? -1e5 : 0)
  + (v.begun ? 5e3 + (q.along?.(c) ? 1e4 : 0) + ((q.at?.(c) ?? q.land) === c.land ? 1e3 : 0) + (q.id === last ? 100 : 0) : v.day ? (q.land === c.land ? 2e3 : 500) : here >= 1 && mine ? 1e3 + here * 100 : here * 10); };
export const lineOf = (l, c, { sought = null, last = null } = {}) => { let best, most = -Infinity; for (const o of l) { if (o[1].all && !o[1].day) continue; const k = worth(o[0], o[1], c, sought, last); if (k > most) { most = k; best = o; } } return best; };
export function cardOf(q, v, told) {
  const order = Object.keys(q.cards), i = order.indexOf(v.moment), key = k => `qu.${q.id}.${k}`; if (i < 0 || told(key(v.moment))) return null;
  if (v.all && !told(key('begin'))) return { key: key(v.moment), card: null, skip: order.slice(0, i).map(key) }; // it was over before the quests came: quiet
  return { key: key(v.moment), card: q.cards[v.moment], skip: order.slice(0, i).map(key) };
}
