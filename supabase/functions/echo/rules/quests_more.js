// ECHO ISLES: three more big stories as quests (quests.js says what a quest is): the hidden princesses, the giants up to the Hollow Emperor, the road to
// the demon castle. As there: only read from what these stories already keep (tales, giants, guards), nothing kept here and nothing given. So whoever did a
// step long ago has it ticked at once. Every one of them may be done in the order you like, only the great door waits for its four lights.
import * as HERO from './hero.js';
import { TALES, TALE, isDone, stepOf } from './tales.js';
import { FOES } from './tale_foes.js';
import { FIRST_FOUR, GIANT, GIANTS, KEEP_LORDS } from './giants.js';

export const HARD = 5; // so many levels above your hero: then the line rather shows something else, and we say that friends can help
export const isHard = (step, c) => (step.level?.(c) ?? 0) >= c.level + HARD;
const won = (c, id) => c.s.giants?.[id]?.n > 0, met = (c, id) => !!c.s.giants?.[id], snowed = c => c.s.tales?.snow?.n > 0, been = (c, id) => c.told(`qu.${id}.begin`);
const foe = (id, text) => c => { const l = GIANT[id].level; return l >= c.level + HARD ? [`${text[0]} Strong foe: level ${l}. Friends can help.`, `${text[1]}强敌：${l}级，可以叫朋友帮忙。`] : [`${text[0]} Level ${l}.`, `${text[1]}${l}级。`]; };

// ---- the hidden princesses: eight of them; Eira and Elowen have a quest of their own. Nobody says a name before you know her.
const her = (id, text, sub) => ({ id, land: TALE[id].land, text, stage: c => stepOf(c.s.tales, id), level: c => (id === 'braid' ? 0 /* the knights and the dragon ask for a puzzle, nobody fights there */ : Math.max(0, ...Object.entries(FOES[id] || {}).filter(([i]) => +i >= stepOf(c.s.tales, id)).flatMap(([, q]) => q.who.map(w => w[1])))) /* the strongest who still stands before her */, sub: c => { const n = stepOf(c.s.tales, id); return id === 'carpet' && n === 2 ? ['She waits where no guard climbs: on top of the Bell Spire.', '她在卫兵爬不上去的地方等你：钟石峰顶。'] : n > 0 ? ['You helped already. Go back, there is more to do.', '你已经帮过忙了。回去看看，还有事要做。'] : sub; } });
const FAIR = [
  her('frog', ['Find the frog who can cook', '找到会做菜的青蛙'], ['Something smells good among the lily pads of the Home Isle.', '家园岛的荷叶间，飘来一阵香味。']),
  her('apple', ['Who buys bread for seven?', '谁总买七份面包？'], ['Bellwater, behind the hill of the maples.', '钟水那边，枫林小山的后头。']),
  her('carpet', ['Meet the new lamp trader', '认识新来的卖灯人'], TALE.carpet.clue /* her own table knows where her stall stands */),
  her('sea', ['Who takes the shiny spoons?', '谁拿走了亮勺子？'], ['Ebbstone Coast. Somebody hums between two waves.', '退潮石岸。两道浪之间，有人在哼歌。']),
  her('braid', ['Climb to the tower', '爬上高塔'], ['Somebody calls from the top of the Sky Castle. A dragon lies in the way, and he loves a puzzle.', '天空城堡顶上有人在呼唤。路上躺着一条龙，它最爱出谜题。']),
  her('reader', ['Who keeps the books?', '谁守着那屋子书？'], ['Under the Sky Castle somebody reads by one lamp.', '天空城堡底下，有人点着一盏灯看书。']),
  her('soldier', ['Who beats the drum?', '谁在打鼓？'], ['At the foot of the Giants\' Mountain, where the sun comes up.', '巨兽山脚下，太阳升起的那一边。']),
  her('archer', ['Who shoots at the wind?', '谁对着风射箭？'], ['On the far side of the Giants\' Mountain. She talks to her bear.', '在巨兽山的背面。她在跟她的熊说话。']),
];
// The castle keeps its princess on the phone (cs.done). On another phone the service still knows that you came past the dragon
const found = (c, id) => isDone(c.s.tales, id, c.told) || id === 'braid' && !!c.s.guards?.cs_dragon && !c.told('cs.dragon');
const helped = c => FAIR.filter(q => stepOf(c.s.tales, q.id) > 0 && !found(c, q.id) && !isHard(q, c)); // you are in the middle of helping her
export const HIDDEN = {
  id: 'hidden', sign: 'hidden', modest: true, title: ['The hidden princesses', '藏起来的公主们'],
  cards: { begin: ['The hidden princesses', '藏起来的公主们'], end: ['Every princess is found', '公主们都找到了'] },
  live: c => !!c.s.started && (been(c, 'hidden') || snowed(c) || HIDDEN.here(c) > 0 || FAIR.some(q => found(c, q.id) || stepOf(c.s.tales, q.id) > 0)),
  here: c => (c.land !== 'isles' && FAIR.some(q => q.land === c.land && !found(c, q.id)) ? (c.area === 'demon' ? .5 /* there the castle itself goes first */ : 2) : c.land === 'isles' && !found(c, 'frog') && snowed(c) ? 2 : 0),
  at: c => (helped(c).find(q => q.land === c.land) ?? helped(c)[0])?.land, mark: c => FAIR.map(q => +found(c, q.id) + stepOf(c.s.tales, q.id)).join(),
  read(c) { const done = FAIR.map(q => found(c, q.id)), all = done.every(Boolean); return { done, all, begun: helped(c).length > 0, started: done.some(Boolean) || FAIR.some(q => stepOf(c.s.tales, q.id) > 0), moment: all ? 'end' : 'begin' }; },
  pick(c, done) { // only what he can do now, if there is any; of those the one you are helping, then one in the land where you are, then the first
    const free = FAIR.map((_, i) => i).filter(i => !done[i]), can = free.filter(i => !isHard(FAIR[i], c)), L = can.length ? can : free, on = i => stepOf(c.s.tales, FAIR[i].id) > 0, near = i => FAIR[i].land === c.land;
    return L.find(i => on(i) && near(i)) ?? L.find(on) ?? L.find(near) ?? L[0];
  },
  steps: FAIR,
};
export const FAIR_ONES = FAIR.map(q => q.id), REST_OF = TALES.filter(q => !FAIR_ONES.includes(q.id)).map(q => q.id); // tests: nobody is forgotten

// ---- the giants of the mountain: four in any order, and he who sleeps until they have bowed
const lord = GIANTS[4].id;
export const LIGHTS = {
  id: 'lights', sign: 'lights', modest: true, title: ['Four lights, one door', '四盏灯，一扇门'],
  cards: { begin: ['Four lights, one door', '四盏灯，一扇门'], door: ['Four lights burn', '四盏灯都亮了'], end: ['The last giant has bowed', '最后的巨兽低头了'] },
  live: c => !!c.s.started && (been(c, 'lights') || snowed(c) || c.land === 'peak' || GIANTS.some(g => met(c, g.id))),
  here: c => (c.land === 'peak' ? 3 : 0),
  read(c) { const done = GIANTS.map(g => won(c, g.id)), all = done.every(Boolean); return { done, all, started: done.some(Boolean), moment: all ? 'end' : FIRST_FOUR.every(id => won(c, id)) ? 'door' : 'begin' }; },
  steps: [
    { id: 'nian', text: ['Wake the old one in the quarry', '叫醒采石场的老兽'], level: () => GIANT.nian.level, sub: foe('nian', ['Smoke hangs over the Giants\' Mountain, where people once cut stone.', '巨兽山从前采石的地方，冒着烟。']) },
    { id: 'krakel', text: ['Follow the ticking', '跟着哒哒声走'], level: () => GIANT.krakel.level, sub: foe('krakel', ['Deep under the Giants\' Mountain.', '在巨兽山的山底下。']) },
    { id: 'diepbek', text: ['Find the lamp on black water', '找到黑水上的小灯'], level: () => GIANT.diepbek.level, sub: foe('diepbek', ['Go down inside the mountain, as deep as you can.', '往山腹里走，能走多深就走多深。']) },
    { id: 'donderwiek', text: ['Climb above the weather', '爬到云雨之上'], level: () => GIANT.donderwiek.level, sub: foe('donderwiek', ['At the very top of the Giants\' Mountain it is quiet.', '巨兽山的最高处，非常安静。']) },
    { id: lord, text: ['Open the great door', '打开那扇大门'], level: () => GIANT[lord].level, sub: foe(lord, ['In the heart of the mountain. He is awake now.', '在山的中心。他已经醒了。']) },
  ],
};

// ---- the road over the lava to the demon castle
const inKeep = c => c.areas.includes('demon') || KEEP_LORDS.some(g => met(c, g.id));
// Who beats Pale Vesper chooses one of two ultimates (hero.js: PRIZES, kept in hero.won); here it is only read. Without them there is no
// step and no promise, so nobody climbs up for something that does not come.
export const choiceIn = H => (Array.isArray(H.PRIZES) ? { chosen: s => H.PRIZES.some(id => s.hero?.won?.includes(id)) || !!H.waiting && !H.waiting(s.hero) /* a win from long ago that gives no choice: never a step nobody can do */ } : null), CHOICE = choiceIn(HERO);
export const embersWith = choice => ({
  id: 'embers', sign: 'embers', modest: true, title: ['The road of embers', '余烬之路'],
  cards: { begin: ['The road of embers', '余烬之路'], end: ['The demon castle is quiet', '魔王城安静了'] },
  live: c => !!c.s.started && (been(c, 'embers') || snowed(c) || c.land === 'castle' || inKeep(c)),
  here: c => (c.land !== 'castle' ? 0 : c.area === 'demon' ? 3 : 1),
  read(c) { const lords = KEEP_LORDS.map(g => won(c, g.id)), done = [inKeep(c), ...lords, ...(choice ? [lords[3] && choice.chosen(c.s)] : [])], all = done.every(Boolean); return { done, all, started: done[0], moment: all ? 'end' : 'begin' }; },
  steps: [
    { id: 'gate', text: ['Find the iron gate', '找到铁门'], sub: () => ['A red glow hangs in the west of the Sky Castle.', '天空城堡的西边，天上泛着红光。'] },
    { id: 'knell', text: ['Silence the cracked bell', '让裂钟安静下来'], level: () => GIANT.knell.level, sub: foe('knell', ['It rings over the lava, behind the iron gate.', '铁门后面，熔岩那边传来钟声。']) },
    { id: 'ozmarel', text: ['Face the judge of ash', '面对灰烬判官'], level: () => GIANT.ozmarel.level, sub: foe('ozmarel', ['In the halls of ash somebody still gives judgement.', '灰烬大厅里，还有人在宣判。']) },
    { id: 'vhorrak', text: ['Put out the walking fire', '熄灭会走的火'], level: () => GIANT.vhorrak.level, sub: foe('vhorrak', ['High on the gallery that hangs on chains.', '在铁链吊着的高高悬廊上。']) },
    { id: 'vesper', text: ['Go up to the soft song', '去听最高处的歌声'], level: () => GIANT.vesper.level, sub: foe('vesper', choice ? ['A new ultimate waits at the top.', '顶层有新的绝技在等你。'] : ['At the very top somebody sings very softly.', '最高的地方，有人在轻轻地唱。']) },
    ...(choice ? [{ id: 'choose', text: ['Choose your ultimate', '选择你的绝技'], sub: () => ['Two friends stand in his hall now. Go to one of them and learn his power.', '他的大厅里现在站着两位朋友。走到其中一位身边，学会他的绝技。'] }] : []),
  ],
});
export const EMBERS = embersWith(CHOICE);
