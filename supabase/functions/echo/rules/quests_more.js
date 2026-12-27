// ECHO ISLES: three more big stories as quests (quests.js says what a quest is): the hidden princesses, the giants up to the Hollow Emperor, the road to
// the demon castle. As there: only read from what these stories already keep (tales, giants, guards), nothing kept here and nothing given. So whoever did a
// step long ago has it ticked at once. Every one of them may be done in the order you like, only the great door waits for its four lights.
import { TALES, TALE, isDone, stepOf } from './tales.js';
import { FIRST_FOUR, GIANT, GIANTS, KEEP_LORDS } from './giants.js';

const BELOW = 6; // levels under a foe: then we say that friends can help
const won = (c, id) => c.s.giants?.[id]?.n > 0, met = (c, id) => !!c.s.giants?.[id], snowed = c => c.s.tales?.snow?.n > 0, been = (c, id) => c.told(`qu.${id}.begin`);
const foe = (id, text) => c => { const l = GIANT[id].level; return c.level < l - BELOW ? [`${text[0]} Strong foe: level ${l}. Friends can help.`, `${text[1]}强敌：${l}级，可以叫朋友帮忙。`] : [`${text[0]} Level ${l}.`, `${text[1]}${l}级。`]; };

// ---- the hidden princesses: nine of them; Eira has a quest of her own. Nobody says a name before you know her.
const her = (id, text, sub) => ({ id, land: TALE[id].land, text, sub: c => { const n = stepOf(c.s.tales, id); return id === 'carpet' && n === 2 ? ['She waits where no guard climbs: on top of the Bell Spire.', '她在卫兵爬不上去的地方等你：钟石峰顶。'] : n > 0 ? ['You helped already. Go back, there is more to do.', '你已经帮过忙了。回去看看，还有事要做。'] : sub; } });
const FAIR = [
  her('frog', ['Find the frog who can cook', '找到会做菜的青蛙'], ['Something smells good among the lily pads of the Home Isle.', '家园岛的荷叶间，飘来一阵香味。']),
  her('apple', ['Who buys bread for seven?', '谁总买七份面包？'], ['Bellwater, behind the hill of the maples.', '钟水那边，枫林小山的后头。']),
  her('carpet', ['Meet the new lamp trader', '认识新来的卖灯人'], ['Near the harbour of Bellwater. She never saw a coin.', '在钟水的码头附近。她从没见过铜钱。']),
  her('sea', ['Who takes the shiny spoons?', '谁拿走了亮勺子？'], ['Ebbstone Coast. Somebody hums between two waves.', '退潮石岸。两道浪之间，有人在哼歌。']),
  her('thorn', ['Who snores in the woods?', '林子里谁在打呼噜？'], ['Far behind the Haunted House. Very politely.', '鬼屋后头很远的地方，声音很斯文。']),
  her('braid', ['Climb to the tower', '爬上高塔'], ['Somebody calls from the top of the Sky Castle. A dragon lies in the way.', '天空城堡顶上有人在呼唤，路上躺着一条龙。']),
  her('reader', ['Who keeps the books?', '谁守着那屋子书？'], ['Under the Sky Castle somebody reads by one lamp.', '天空城堡底下，有人点着一盏灯看书。']),
  her('soldier', ['Who beats the drum?', '谁在打鼓？'], ['At the foot of the Giants\' Mountain, where the sun comes up.', '巨兽山脚下，太阳升起的那一边。']),
  her('archer', ['Who shoots at the wind?', '谁对着风射箭？'], ['On the far side of the Giants\' Mountain. She talks to her bear.', '在巨兽山的背面。她在跟她的熊说话。']),
];
// The castle keeps its princess on the phone (cs.done). On another phone the service still knows that you came past the dragon
const found = (c, id) => isDone(c.s.tales, id, c.told) || id === 'braid' && !!c.s.guards?.cs_dragon && !c.told('cs.dragon');
export const HIDDEN = {
  id: 'hidden', sign: 'hidden', title: ['The hidden princesses', '藏起来的公主们'],
  cards: { begin: ['The hidden princesses', '藏起来的公主们'], end: ['Every princess is found', '公主们都找到了'] },
  live: c => !!c.s.started && (been(c, 'hidden') || snowed(c) || HIDDEN.here(c) > 0 || FAIR.some(q => found(c, q.id) || stepOf(c.s.tales, q.id) > 0)),
  here: c => (c.area !== 'demon' && c.land !== 'isles' && FAIR.some(q => q.land === c.land && !found(c, q.id)) ? 2 : c.land === 'isles' && !found(c, 'frog') && snowed(c) ? 2 : 0),
  read(c) { const done = FAIR.map(q => found(c, q.id)), all = done.every(Boolean); return { done, all, moment: all ? 'end' : 'begin' }; },
  pick(c, done) { // the one you are helping, then one in the land where you are, then the first
    const on = i => !done[i] && stepOf(c.s.tales, FAIR[i].id) > 0, near = i => !done[i] && FAIR[i].land === c.land, L = FAIR.map((_, i) => i);
    return L.find(i => on(i) && near(i)) ?? L.find(near) ?? L.find(on) ?? done.indexOf(false);
  },
  steps: FAIR,
};
export const FAIR_ONES = FAIR.map(q => q.id), REST_OF = TALES.filter(q => !FAIR_ONES.includes(q.id)).map(q => q.id); // tests: nobody is forgotten

// ---- the giants of the mountain: four in any order, and he who sleeps until they have bowed
const lord = GIANTS[4].id;
export const LIGHTS = {
  id: 'lights', sign: 'lights', title: ['Four lights, one door', '四盏灯，一扇门'],
  cards: { begin: ['Four lights, one door', '四盏灯，一扇门'], door: ['Four lights burn', '四盏灯都亮了'], end: ['The last giant has bowed', '最后的巨兽低头了'] },
  live: c => !!c.s.started && (been(c, 'lights') || snowed(c) || c.land === 'peak' || GIANTS.some(g => met(c, g.id))),
  here: c => (c.land === 'peak' ? 3 : 0),
  read(c) { const done = GIANTS.map(g => won(c, g.id)), all = done.every(Boolean); return { done, all, moment: all ? 'end' : FIRST_FOUR.every(id => won(c, id)) ? 'door' : 'begin' }; },
  steps: [
    { id: 'nian', text: ['Wake the old one in the quarry', '叫醒采石场的老兽'], sub: foe('nian', ['Smoke hangs over the Giants\' Mountain, where people once cut stone.', '巨兽山从前采石的地方，冒着烟。']) },
    { id: 'krakel', text: ['Follow the ticking', '跟着哒哒声走'], sub: foe('krakel', ['Deep under the Giants\' Mountain.', '在巨兽山的山底下。']) },
    { id: 'diepbek', text: ['Find the lamp on black water', '找到黑水上的小灯'], sub: foe('diepbek', ['Go down inside the mountain, as deep as you can.', '往山腹里走，能走多深就走多深。']) },
    { id: 'donderwiek', text: ['Climb above the weather', '爬到云雨之上'], sub: foe('donderwiek', ['At the very top of the Giants\' Mountain it is quiet.', '巨兽山的最高处，非常安静。']) },
    { id: lord, text: ['Open the great door', '打开那扇大门'], sub: foe(lord, ['In the heart of the mountain. He is awake now.', '在山的中心。他已经醒了。']) },
  ],
};

// ---- the road over the lava to the demon castle
const inKeep = c => c.areas.includes('demon') || KEEP_LORDS.some(g => met(c, g.id));
export const EMBERS = {
  id: 'embers', sign: 'embers', title: ['The road of embers', '余烬之路'],
  cards: { begin: ['The road of embers', '余烬之路'], end: ['The demon castle is quiet', '魔王城安静了'] },
  live: c => !!c.s.started && (been(c, 'embers') || snowed(c) || c.land === 'castle' || inKeep(c)),
  here: c => (c.land !== 'castle' ? 0 : c.area === 'demon' ? 3 : 1),
  read(c) { const lords = KEEP_LORDS.map(g => won(c, g.id)), done = [inKeep(c), ...lords], all = lords.every(Boolean); return { done, all, moment: all ? 'end' : 'begin' }; },
  steps: [
    { id: 'gate', text: ['Find the iron gate', '找到铁门'], sub: () => ['A red glow hangs in the west of the Sky Castle.', '天空城堡的西边，天上泛着红光。'] },
    { id: 'knell', text: ['Silence the cracked bell', '让裂钟安静下来'], sub: foe('knell', ['It rings over the lava, behind the iron gate.', '铁门后面，熔岩那边传来钟声。']) },
    { id: 'ozmarel', text: ['Face the judge of ash', '面对灰烬判官'], sub: foe('ozmarel', ['In the halls of ash somebody still gives judgement.', '灰烬大厅里，还有人在宣判。']) },
    { id: 'vhorrak', text: ['Put out the walking fire', '熄灭会走的火'], sub: foe('vhorrak', ['High on the gallery that hangs on chains.', '在铁链吊着的高高悬廊上。']) },
    { id: 'vesper', text: ['Go up to the soft song', '去听最高处的歌声'], sub: foe('vesper', ['At the very top somebody sings very softly.', '最高的地方，有人在轻轻地唱。']) },
  ],
};
