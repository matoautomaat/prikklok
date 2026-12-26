// THE HUNDRED WICKS: what you can be offered in a run, and what a choice does to it. Pure: the same run and the same number give the same three
// cards, on the phone and on the service. What a gift DOES in the fight: combat/rt_gifts.js.
//   run = { seed, level, xp, offers, gifts: { id: rank }, skills: [id], ranks: { id: rank }, weapon: { family, k } }
import { rng, hash, pick, shuffle } from './rand.js';

export const MOST = 3, PLACES = 3; // the highest rank of a gift; spells you carry
export const RANK = 4; // the highest rank of a spell
// Per rank: how many times the middle blow of the lamp stick.
export const GIFTS = {
  wickblade: { family: 'fire', power: [.6, 1, 1], name: ['Wick Blade', '燃芯刃'], text: [['Your third blow throws a wave of flame.', '第三击掷出一道火浪。'], ['The wave hits much harder.', '火浪威力大增。'], ['Three waves in a fan.', '三道火浪扇形飞出。']] },
  cinder: { family: 'fire', power: [.6, 1, 1], name: ['Cinder Burst', '余烬爆'], text: [['Whoever falls bursts and burns the others.', '倒下的敌人会爆开，波及旁边的。'], ['The burst hits much harder.', '爆炸威力大增。'], ['A burst can set off the next one.', '爆炸可以引发下一次爆炸。']] },
  ring: { family: 'fire', power: [.6, 1, 1], name: ['Candle Ring', '烛环'], text: [['Three candles circle round you.', '三支蜡烛环绕着你。'], ['The candles burn much harder.', '烛火威力大增。'], ['A second, wider ring.', '外面再加一圈烛环。']] },
  drum: { family: 'thunder', power: [.6, 1, 1], name: ['Third Drum', '第三鼓'], text: [['Your third blow calls lightning that jumps to three.', '第三击召来闪电，跳向三个敌人。'], ['The lightning hits much harder.', '闪电威力大增。'], ['It comes back through all of them.', '闪电会原路折返，再打一遍。']] },
  rime: { family: 'frost', power: [.3, .6, .6], name: ['Rime Edge', '霜刃'], text: [['Your third blow chills. Three chills freeze.', '第三击附寒，三层寒意即冰冻。'], ['Two chills are enough to freeze.', '两层寒意就能冰冻。'], ['It freezes everybody close to them too.', '连同身边的敌人一起冰冻。']] },
  hook: { family: 'bone', power: [.3, .6, .6], name: ['Grave Hook', '墓钩'], text: [['Your first blow pulls them towards you.', '第一击把前方敌人拉到身边。'], ['The pull hurts twice as much.', '拉扯伤害翻倍。'], ['It pulls from all sides.', '从四面八方拉过来。']] },
};
// Spells of the run. first: may be in the very first offer; deep: only from the second stage on.
export const CAST = {
  1: { text: ['Lightning runs through a whole row.', '闪电贯穿一整排敌人。'], first: true, family: 'thunder' },
  38: { text: ['A fire flower opens among them.', '火花在敌群中绽开。'], first: true, family: 'fire' },
  39: { text: ['A crown of fire breaks out all round you.', '烈焰之冠从你四周爆开。'], first: true, family: 'fire' },
  54: { text: ['Two stars sweep through the crowd.', '双星横扫敌群。'], first: true, family: 'frost' },
  16: { text: ['Two shadows strike along with you.', '两道影子随你一同出击。'], family: 'rot' },
  21: { text: ['You dash through them like a storm.', '你如疾风般穿过敌群。'], family: 'bone' },
  45: { text: ['A mist fox fights at your side.', '雾狐在你身边作战。'], family: 'rot' },
  8: { text: ['Burning stones rain down everywhere.', '燃烧的陨石从天而降。'], family: 'fire', deep: true, great: true },
  53: { text: ['A blue river sweeps them all away.', '蓝色大河冲走一切。'], family: 'frost', deep: true, great: true },
};
const ids = Object.keys(CAST).map(Number), key = c => c.kind + c.id;
const full = run => run.skills.length >= PLACES;
const great = run => run.skills.some(id => CAST[id]?.great);
export const costOf = level => level <= 1 ? 5 : 26 + 13 * (level - 2); // experience for the next level

// -> up to three cards { kind: 'spell' | 'gift', id, rank }
export function offer(run, number = run.offers, only = '') { // only: 'spell' or 'gift' (a chest)
  const R = rng(hash(run.seed, 'offer', number)), out = [];
  if (!run.skills.length && only !== 'gift') return shuffle(R, ids.filter(id => CAST[id].first)).slice(0, 3).map(id => ({ kind: 'spell', id, rank: 1 }));
  const spells = only === 'gift' ? [] : ids.filter(id => run.skills.includes(id) ? run.ranks[id] < RANK : !full(run) && !(CAST[id].deep && !(run.stage > 1)) && !(CAST[id].great && great(run))).map(id => ({ kind: 'spell', id, rank: (run.ranks[id] || 0) + 1, family: CAST[id].family }));
  const gifts = only === 'spell' ? [] : Object.keys(GIFTS).filter(id => (run.gifts[id] || 0) < MOST).map(id => ({ kind: 'gift', id, rank: (run.gifts[id] || 0) + 1, family: GIFTS[id].family }));
  const have = new Set([...Object.keys(run.gifts).map(id => GIFTS[id].family)]);
  const add = (list, weight = () => 1) => { const c = pick(R, list.filter(c => !out.some(o => key(o) === key(c))), weight); if (c) out.push(c); };
  add([...gifts, ...spells].filter(c => c.rank > 1), c => c.kind === 'gift' ? 3 : 1); // better: something you hold already
  add(gifts.filter(c => c.rank === 1 && !have.has(c.family))); // new: a family you do not have
  while (out.length < 3) { const n = out.length; add([...gifts, ...spells], c => c.kind === 'gift' ? 2 : 1); if (out.length === n) break; }
  return out.map(({ kind, id, rank }) => ({ kind, id, rank }));
}
export function choose(run, card) {
  if (card.kind !== 'gift' && card.kind !== 'spell') run[card.kind] = { id: card.id, q: card.q };
  else if (card.kind === 'gift') run.gifts[card.id] = card.rank;
  else { if (!run.skills.includes(card.id)) run.skills.push(card.id); run.ranks[card.id] = card.rank; }
}
