// THE HUNDRED WICKS: what you can be offered in a run, and what a choice does to it. Pure: the same run and the same number give the same three
// cards, on the phone and on the service. What a gift DOES in the fight: combat/rt_gifts.js.
//   run = { seed, level, xp, offers, gifts: { id: rank }, skills: [id], ranks: { id: rank }, weapon: { family, k } }
import { rng, hash, pick, shuffle } from './rand.js';

export const MOST = 3, PLACES = 3, ROOM = 6; // the highest rank of a gift; spells you carry; gifts you carry
export const RANK = 4; // the highest rank of a spell
// Per rank: how many times the middle blow of the lamp stick.
export const GIFTS = {
  wickblade: { family: 'fire', power: [.6, 1, 1], name: ['Wick Blade', '燃芯刃'], text: [['Your third blow throws a wave of flame.', '第三击掷出一道火浪。'], ['The wave hits much harder.', '火浪威力大增。'], ['Three waves in a fan.', '三道火浪扇形飞出。']] },
  cinder: { family: 'fire', power: [.6, 1, 1], name: ['Cinder Burst', '余烬爆'], text: [['Whoever falls bursts and burns the others.', '倒下的敌人会爆开，波及旁边的。'], ['The burst hits much harder.', '爆炸威力大增。'], ['A burst can set off the next one.', '爆炸可以引发下一次爆炸。']] },
  ring: { family: 'fire', power: [.6, 1, 1], name: ['Candle Ring', '烛环'], text: [['Three candles circle round you.', '三支蜡烛环绕着你。'], ['The candles burn much harder.', '烛火威力大增。'], ['A second, wider ring.', '外面再加一圈烛环。']] },
  drum: { family: 'thunder', power: [.6, 1, 1], name: ['Third Drum', '第三鼓'], text: [['Your third blow calls lightning that jumps to three.', '第三击召来闪电，跳向三个敌人。'], ['The lightning hits much harder.', '闪电威力大增。'], ['It comes back through all of them.', '闪电会原路折返，再打一遍。']] },
  rime: { family: 'frost', power: [.4, .7, .7], name: ['Rime Edge', '霜刃'], text: [['Your third blow chills. Three chills freeze for a blink.', '第三击附寒，三层寒意会冻住敌人一瞬。'], ['Two chills are enough, and it hits harder.', '两层寒意就够了，威力也更大。'], ['The cold reaches everybody close to them too.', '寒气也会波及它身边的敌人。']] },
  hook: { family: 'bone', power: [.3, .6, .6], name: ['Grave Hook', '墓钩'], text: [['Your first blow pulls them towards you.', '第一击把前方敌人拉到身边。'], ['The pull hurts twice as much.', '拉扯伤害翻倍。'], ['It pulls from all sides.', '从四面八方拉过来。']] },
  hotstep: { family: 'fire', dodge: true, power: [.3, .5, .5], name: ['Hot Step', '火步'], text: [['Your dodge leaves a trail of fire.', '闪避时留下一道火痕。'], ['The trail burns much harder.', '火痕威力大增。'], ['The trail ends with a burst.', '火痕尽头会爆开。']] },
  furnace: { family: 'fire', power: [1, 1, 1], name: ['Furnace Heart', '炉心'], text: [['The more of them stand near, the harder you hit.', '身边敌人越多，你打得越痛。'], ['Each one near counts half as much again.', '每个敌人的加成提高一半。'], ['With six near, a ring of fire breaks out.', '身边有六个时，火环爆发。']] },
  coldring: { family: 'frost', power: [.6, 1, 1], name: ['Cold Ring', '寒环'], text: [['Every six seconds frost pushes them away.', '每六秒寒气将敌人推开。'], ['The frost hits much harder.', '寒气威力大增。'], ['A second ring follows.', '随后再来一圈。']] },
  skin: { family: 'frost', power: [.7, 1.1, 1.1], name: ['Frost Skin', '霜肤'], text: [['Whoever hits you freezes for a blink.', '打中你的敌人会被冻住一瞬。'], ['The frost bites back much harder.', '反击威力大增。'], ['Everybody near you is chilled too.', '你身边的敌人也会受寒。']] },
  boltstep: { family: 'thunder', dodge: true, power: [.8, 1.2, 1.2], name: ['Thunder Step', '雷步'], text: [['Dodge through them: lightning strikes each one.', '闪避穿过敌人时，雷电击中他们。'], ['The lightning hits much harder.', '雷电威力大增。'], ['Lightning falls where you start and end.', '起点和终点都会落雷。']] },
  lamp: { family: 'thunder', power: [.6, 1, 1], name: ['Storm Lamp', '雷灯'], text: [['A floating lamp strikes the nearest one.', '一盏浮灯雷击最近的敌人。'], ['The lamp hits much harder.', '浮灯威力大增。'], ['A second lamp.', '再多一盏浮灯。']] },
  quick: { family: 'thunder', power: [.8, 1.5, 1.5], name: ['Quick Hands', '快手'], text: [['Every fourth blow strikes twice.', '每第四击会打两次。'], ['The second strike is much harder.', '追加的一击威力大增。'], ['Every second blow strikes twice.', '每第二击就会打两次。']] },
  blight: { family: 'rot', power: [.35, .6, .6], name: ['Blight Blade', '瘴刃'], text: [['Your blows poison. The poison jumps on when they fall.', '攻击附毒，敌人倒下时毒会转移。'], ['The poison is much stronger.', '毒性大增。'], ['It jumps to three.', '毒会转移给三个敌人。']] },
  pool: { family: 'rot', power: [.3, .5, .5], name: ['Rot Pool', '腐池'], text: [['Whoever falls leaves a pool that eats at the others.', '倒下的敌人留下腐池，侵蚀旁边的。'], ['The pools bite much harder.', '腐池威力大增。'], ['The pools draw them in.', '腐池会把敌人吸进去。']] },
  shards: { family: 'bone', power: [.35, .6, .6], name: ['Bone Shards', '骨刺'], text: [['Every blow throws three splinters.', '每一击射出三根骨刺。'], ['The splinters hit much harder.', '骨刺威力大增。'], ['They fly right through.', '骨刺会贯穿敌人。']] },
  heavy: { family: 'bone', power: [1, 1.5, 1.5], name: ['Heavy Hand', '重手'], text: [['Your third blow reaches much wider.', '第三击范围大大增加。'], ['The wide blow hits much harder.', '宽幅一击威力大增。'], ['A shock wave goes all round.', '冲击波向四周扩散。']] },
  second: { family: 'bone', dodge: true, power: [1, 1, 1], name: ['Second Step', '第二步'], text: [['Dodge twice in a row.', '可以连续闪避两次。'], ['The blow after a dodge counts double.', '闪避后的一击伤害翻倍。'], ['Dodge three times in a row.', '可以连续闪避三次。']] },
  last: { family: 'free', power: [1, 1, 1], name: ['Last Candle', '残烛'], text: [['Almost out? Then you hit much harder.', '生命垂危时，你打得更痛。'], ['Then your dodge is ready at once.', '此时闪避立即就绪。'], ['Then everyone who falls heals you a little.', '此时每击倒一个敌人都会回血。']] },
  // needs: only offered when you hold one of these
  slowburn: { family: 'fire', power: [.2, .35, .35], name: ['Slow Burn', '慢燃'], text: [['Whoever you hit burns, and lights the next one.', '被你打中的敌人会燃烧，并点燃旁边的。'], ['The fire burns much harder.', '燃烧威力大增。'], ['Burning ones burst when they fall.', '燃烧的敌人倒下时会爆开。']] },
  shatter: { family: 'frost', needs: ['rime', 'coldring', 'skin', 'still'], power: [.6, 1, 1], name: ['Shatter', '碎冰'], text: [['A cold one that falls shoots splinters of ice.', '受寒的敌人倒下时射出冰片。'], ['The splinters hit much harder.', '冰片威力大增。'], ['The splinters chill as well.', '冰片也会附寒。']] },
  mirror: { family: 'frost', dodge: true, power: [1, 1.5, 1.5], name: ['Ice Double', '冰影'], text: [['Dodge at the last moment: an ice figure draws them away, then bursts.', '最后一刻闪避：冰影引开敌人，然后爆开。'], ['The burst hits much harder.', '爆炸威力大增。'], ['Two figures.', '留下两个冰影。']] },
  fork: { family: 'thunder', power: [.6, 1, 1], name: ['Fork', '分叉'], text: [['Every spell also jumps to two more.', '每个技能还会跳向另外两个敌人。'], ['The jump hits much harder.', '跳跃的威力大增。'], ['It jumps to five.', '会跳向五个敌人。']] },
  over: { family: 'thunder', power: [1, 1, 1], name: ['Overflow', '溢流'], text: [['A critical blow charges your spells faster.', '暴击让技能更快充能。'], ['Twice as fast.', '充能速度翻倍。'], ['It also strikes the one beside.', '还会击中旁边的敌人。']] },
  pull: { family: 'rot', power: [.3, .6, .6], name: ['Undertow', '暗流'], text: [['A spell first pulls them together.', '施放技能时先把敌人聚到一起。'], ['The pull hurts twice as much.', '拉扯伤害翻倍。'], ['It makes them flinch for a blink.', '还会让他们微微一颤。']] },
  cloud: { family: 'rot', power: [.3, .5, .5], name: ['Choke Cloud', '窒雾'], text: [['Where you cast hangs a cloud. In it they lose you.', '施法处升起毒雾，雾中的敌人找不到你。'], ['The cloud bites much harder.', '毒雾威力大增。'], ['The cloud follows you.', '毒雾会跟着你。']] },
  vine: { family: 'rot', needs: ['blight', 'pool', 'cloud', 'plague', 'swamp'], power: [1, 1, 1], name: ['Red Vine', '血藤'], text: [['Your poison heals you.', '你的毒会为你回血。'], ['It heals you faster.', '回血更快。'], ['What is too much becomes a shield.', '多余的治疗变成护盾。']] },
  rattle: { family: 'bone', power: [.6, 1, 1], name: ['Rattle Guard', '骨卫'], text: [['Blows and kills call a bone mask that bites.', '攻击和击倒会召来一张会咬人的骨面具。'], ['The mask bites much harder.', '骨面具威力大增。'], ['Up to three masks.', '最多三张骨面具。']] },
  // Unions: two gifts become one and free a place. union: its halves; one at rank II and the other at rank I are enough.
  crown: { family: 'fire', union: ['ring', 'wickblade'], power: [1.5], name: ['Crown of Candles', '百烛冠'], text: [['Six candles. Your third blow sends them out and back.', '六支蜡烛，第三击让它们飞出再飞回。']] },
  swamp: { family: 'rot', union: ['cinder', 'pool'], power: [2], name: ['Swamp Fire', '沼火'], text: [['Whoever falls leaves a pool, and the pools explode.', '倒下的敌人留下腐池，腐池接连爆炸。']] },
  storm: { family: 'thunder', union: ['drum', 'lamp'], power: [1.2], name: ['Black Storm', '黑雷云'], text: [['A cloud walks with you and strikes all the time.', '一朵雷云随你而行，不停落雷。']] },
  grinder: { family: 'bone', union: ['hook', 'heavy'], power: [3], name: ['The Grinder', '磨盘'], text: [['Your third blow pulls all of them in and slams them.', '第三击把所有敌人拉到一起，再重重砸下。']] },
  winterbell: { family: 'frost', union: ['rime', 'shatter'], power: [1.5], name: ['Winter Bell', '冬钟'], text: [['A cold one that falls chills everybody close to it.', '受寒的敌人倒下时，身边所有敌人都会受寒。']] },
  plague: { family: 'rot', union: ['rattle', 'blight'], power: [2], name: ['Plague Court', '瘟廷'], text: [['Four bone masks carry your poison, and burst at the end.', '四张骨面具传播你的毒，最后爆开。']] },
  needle: { family: 'bone', union: ['shards', 'fork'], power: [.8], name: ['Needle Storm', '针雨'], text: [['Splinters fly on from one to the next.', '骨刺在敌人之间不断弹跳。']] },
  still: { family: 'frost', union: ['pull', 'coldring'], power: [1.1], name: ['Still Point', '静点'], text: [['Every spell pulls them in and chills them.', '每个技能都会聚拢敌人并附上寒意。']] },
};
export const UNIONS = Object.keys(GIFTS).filter(id => GIFTS[id].union), mostOf = id => GIFTS[id].union ? 1 : MOST;
export const partOf = id => UNIONS.find(u => GIFTS[u].union.includes(id)) || null, otherOf = id => { const u = partOf(id); return u && GIFTS[u].union.find(q => q !== id); }; // the union it is a half of, and the other half
const ready = run => UNIONS.filter(u => { const [a, b] = GIFTS[u].union, x = run.gifts[a] || 0, y = run.gifts[b] || 0; return x && y && x + y > 2; });
const used = (run, id) => run.gifts[partOf(id)] > 0; // it went into a union: it does not come back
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
  const held = Object.keys(run.gifts), room = held.length < ROOM, dodge = held.some(id => GIFTS[id].dodge), one = only === 'spell' ? [] : ready(run);
  const gifts = only === 'spell' ? [] : Object.keys(GIFTS).filter(id => !GIFTS[id].union && (run.gifts[id] ? run.gifts[id] < MOST : room && !used(run, id) && !(GIFTS[id].dodge && dodge) && (!GIFTS[id].needs || GIFTS[id].needs.some(n => run.gifts[n])))).map(id => ({ kind: 'gift', id, rank: (run.gifts[id] || 0) + 1, family: GIFTS[id].family }));
  const have = new Set([...Object.keys(run.gifts).map(id => GIFTS[id].family)]);
  const add = (list, weight = () => 1) => { const c = pick(R, list.filter(c => !out.some(o => key(o) === key(c))), weight); if (c) out.push(c); };
  if (one.length) out.push({ kind: 'gift', id: one[number % one.length], rank: 1 }); // two of yours can become one: it is always there
  else if (number % 2) add(gifts.filter(c => run.gifts[otherOf(c.id)] && (c.rank === 1 || run.gifts[otherOf(c.id)] === 1 && c.rank === 2))); // what a union still needs: the missing half, or the second rank
  if (!out.length) add([...gifts, ...spells].filter(c => c.rank > 1), c => c.kind === 'gift' ? 3 : 1); // better: something you hold already
  add(gifts.filter(c => c.rank === 1 && !have.has(c.family)), c => partOf(c.id) ? 2 : 1); // new: a family you do not have
  while (out.length < 3) { const n = out.length; add([...gifts, ...spells], c => c.kind === 'gift' ? 2 : 1); if (out.length === n) break; }
  return out.map(({ kind, id, rank }) => ({ kind, id, rank }));
}
export function choose(run, card) {
  if (card.kind !== 'gift' && card.kind !== 'spell') run[card.kind] = { id: card.id, q: card.q };
  else if (card.kind === 'gift') { for (const id of GIFTS[card.id].union || []) delete run.gifts[id]; run.gifts[card.id] = card.rank; }
  else { if (!run.skills.includes(card.id)) run.skills.push(card.id); run.ranks[card.id] = card.rank; }
}
