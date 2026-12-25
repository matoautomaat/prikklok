// WOLKENTUIN, the card castle: every card, object, friend, opponent and room, as data. Pure: no page, no 3D, no clock.
// Every text is a pair [Dutch, Chinese]. A number in a text is written as {n} and comes from the same `v` the rule uses, so a card can never
// say something else than it does (tests/sky/cards.test.mjs plays every card and compares).
import { BY_ID } from '../rules/species.js';

// A card: cost; type; rarity; discipline (else for everybody); once: once per battle; echo: may be kept as Echo; aim: needs an opponent;
// v: its numbers; up: what one tempering adds; go(b, v): what it does, with the few verbs of rules.js; found: only from an event, never offered.
const card = (id, name, cost, type, rarity, text, v, up, go, more) => ({ id, name, cost, type, rarity, text, v, up, go, echo: true, aim: true, ...more });
const DMG = ['{n} damage.', '造成{n}点伤害。'], WALL = ['{n} armor.', '获得{n}点护甲。'], me = { aim: false }, of = discipline => ({ discipline });
export const CARDS = [
  card('slash', ['Quick Strike', '快斩'], 1, 'attack', 'common', DMG, { n: 8 }, { n: 3 }, (b, v) => b.hit(v.n)),
  card('guard', ['Iron Shield', '铁壁'], 1, 'skill', 'common', WALL, { n: 9 }, { n: 3 }, (b, v) => b.armour(v.n), me),
  card('twin', ['Double Strike', '连击'], 1, 'attack', 'common', ['{n} damage, 2 times.', '攻击2次，每次造成{n}点伤害。'], { n: 4 }, { n: 2 }, (b, v) => b.hit(v.n, { times: 2 })),
  card('draw', ['Fresh Courage', '提神'], 0, 'skill', 'uncommon', ['Draw {n} cards and get {e} energy.', '抽{n}张牌，获得{e}点能量。'], { n: 2, e: 1 }, { n: 1 }, (b, v) => { b.energy(v.e); b.draw(v.n); }, { ...me, once: true, echo: false }),
  card('flame', ['Flaming Sword', '烈焰剑'], 2, 'spell', 'uncommon', ['{n} damage and {b} burn.', '造成{n}点伤害，附加{b}层灼烧。'], { n: 15, b: 3 }, { n: 4, b: 1 }, (b, v) => b.hit(v.n, { burn: v.b })),
  card('execute', ['Final Blow', '决胜一击'], 2, 'attack', 'rare', ['{n} damage. If the other has a quarter of its health or less: 3 times as much.', '造成{n}点伤害。对手生命不超过四分之一时，伤害变为3倍。'], { n: 14 }, { n: 4 }, (b, v) => b.hit(v.n * (b.weak() ? 3 : 1))),
  card('mirror', ['Mirror Shield', '镜盾'], 2, 'skill', 'rare', ['{n} armor. The next blow does not hit you, but the one who strikes.', '获得{n}点护甲。下一次攻击不会伤到你，而是反弹给对手。'], { n: 6 }, { n: 4 }, (b, v) => { b.armour(v.n); b.mirror(); }, me),
  card('offer', ['Give It All', '全力以赴'], 0, 'skill', 'uncommon', ['Costs {p} health. Get {e} energy.', '付出{p}点生命，获得{e}点能量。'], { p: 5, e: 2 }, { p: -2 }, (b, v) => { b.pay(v.p); b.energy(v.e); }, { ...me, once: true, echo: false }),
  // the swordsman
  card('moon', ['Moon Crescent', '月牙斩'], 1, 'attack', 'uncommon', ['{n} damage. With an Echo: {m} extra.', '造成{n}点伤害。有回响时，再加{m}点。'], { n: 7, m: 5 }, { n: 2, m: 1 }, (b, v) => b.hit(v.n + (b.echoed() ? v.m : 0)), of('ronin')),
  card('counter', ['Counter', '见招拆招'], 1, 'skill', 'uncommon', ['{n} armor and {k} strength.', '获得{n}点护甲和{k}点力量。'], { n: 7, k: 1 }, { n: 2, k: 1 }, (b, v) => { b.armour(v.n); b.power(v.k); }, { ...of('ronin'), ...me }),
  card('petals', ['Thousand Petals', '千瓣斩'], 1, 'attack', 'uncommon', ['{n} damage, 3 times.', '攻击3次，每次造成{n}点伤害。'], { n: 3 }, { n: 1 }, (b, v) => b.hit(v.n, { times: 3 }), of('ronin')),
  card('dance', ['Sword Dance', '剑舞'], 2, 'attack', 'rare', ['{n} damage, 4 times.', '攻击4次，每次造成{n}点伤害。'], { n: 5 }, { n: 1 }, (b, v) => b.hit(v.n, { times: 4 }), of('ronin')),
  card('silent', ['Silent Strike', '静斩'], 2, 'attack', 'rare', ['{n} damage, straight through armor.', '造成{n}点伤害，无视护甲。'], { n: 18 }, { n: 5 }, (b, v) => b.hit(v.n, { through: true }), of('ronin')),
  // the fire mage
  card('ember', ['Little Spark', '火种'], 1, 'spell', 'common', ['{n} damage and {b} burn.', '造成{n}点伤害，附加{b}层灼烧。'], { n: 6, b: 3 }, { n: 2, b: 1 }, (b, v) => b.hit(v.n, { burn: v.b }), of('pyro')),
  card('solar', ['Sun Flame', '日炎'], 1, 'spell', 'uncommon', ['{n} damage. If the other is burning: {m} extra.', '造成{n}点伤害。对手已在灼烧时，再加{m}点。'], { n: 5, m: 8 }, { n: 2, m: 2 }, (b, v) => b.hit(v.n + (b.burning() ? v.m : 0)), of('pyro')),
  card('wild', ['Wildfire', '燎原'], 1, 'spell', 'uncommon', ['{n} damage and {b} burn to every opponent.', '对所有对手造成{n}点伤害，附加{b}层灼烧。'], { n: 4, b: 3 }, { n: 1, b: 1 }, (b, v) => b.hit(v.n, { burn: v.b, all: true }), { ...of('pyro'), ...me }),
  card('pact', ['Fire Promise', '火之约'], 1, 'spell', 'rare', ['Costs {p} health. Get {k} strength.', '付出{p}点生命，获得{k}点力量。'], { p: 4, k: 3 }, { k: 1 }, (b, v) => { b.pay(v.p); b.power(v.k); }, { ...of('pyro'), ...me, echo: false }),
  card('meteor', ['Rain of Stars', '流星雨'], 3, 'spell', 'rare', ['{n} damage and {b} burn to every opponent.', '对所有对手造成{n}点伤害，附加{b}层灼烧。'], { n: 20, b: 4 }, { n: 5, b: 1 }, (b, v) => b.hit(v.n, { burn: v.b, all: true }), { ...of('pyro'), ...me }),
  // the knight of the heart
  card('crimson', ['Heartbeat', '心跳斩'], 1, 'attack', 'common', ['{n} damage. Get {h} health back.', '造成{n}点伤害，恢复{h}点生命。'], { n: 6, h: 2 }, { n: 2, h: 1 }, (b, v) => { b.hit(v.n); b.heal(v.h); }, of('heart')),
  card('price', ['Heart and Soul', '全心全意'], 1, 'skill', 'uncommon', ['Costs {p} health. Get {k} strength.', '付出{p}点生命，获得{k}点力量。'], { p: 3, k: 2 }, { k: 1 }, (b, v) => { b.pay(v.p); b.power(v.k); }, { ...of('heart'), ...me, echo: false }),
  card('stand', ['Stand Firm', '寸步不让'], 1, 'skill', 'uncommon', ['{n} armor. If you have less than half your health: {m} damage too.', '获得{n}点护甲。生命不到一半时，还会造成{m}点伤害。'], { n: 8, m: 8 }, { n: 2, m: 3 }, (b, v) => { b.armour(v.n); if (b.low()) b.hit(v.m); }, of('heart')),
  card('vow', ['Word of Honor', '一诺千金'], 2, 'attack', 'rare', ['{n} damage. If you gave health yourself this turn: get {h} back.', '造成{n}点伤害。本回合付出过生命的话，恢复{h}点。'], { n: 17, h: 6 }, { n: 4, h: 2 }, (b, v) => { b.hit(v.n); if (b.paid()) b.heal(v.h); }, of('heart')),
  // the keeper of nature: your animals stay safely at home, what they gave you strikes as an echo of light
  card('pack', ['Bright Charm', '护符之光'], 1, 'skill', 'common', ['Your charm deals {n} damage.', '护符造成{n}点伤害。'], { n: 9 }, { n: 3 }, (b, v) => b.pal(v.n), of('beast')),
  card('vine', ['Vine Shield', '藤盾'], 1, 'skill', 'common', ['{n} armor. Get {h} health back.', '获得{n}点护甲，恢复{h}点生命。'], { n: 7, h: 2 }, { n: 2, h: 1 }, (b, v) => { b.armour(v.n); b.heal(v.h); }, { ...of('beast'), ...me }),
  card('fang', ['Double Light', '双重光芒'], 1, 'attack', 'uncommon', ['You deal {n} damage, your charm {m}.', '你造成{n}点伤害，护符造成{m}点。'], { n: 6, m: 4 }, { n: 2, m: 1 }, (b, v) => { b.hit(v.n); b.pal(v.m); }, of('beast')),
  card('evolve', ['Growth Spurt', '茁壮成长'], 1, 'skill', 'rare', ['Every flash of your charm deals {k} more damage this fight.', '本场战斗中，护符每次多造成{k}点伤害。'], { k: 3 }, { k: 1 }, (b, v) => b.grow(v.k), { ...of('beast'), ...me, echo: false }),
  // only from an event
  card('future', ['Future Strike', '明日之斩'], 1, 'attack', 'rare', DMG, { n: 14 }, { n: 4 }, (b, v) => b.hit(v.n), { found: true }),
  card('dumpling', ['Dumpling Shield', '饺子盾'], 1, 'skill', 'common', WALL, { n: 13 }, { n: 4 }, (b, v) => b.armour(v.n), { ...me, found: true }),
];
export const CARD = Object.fromEntries(CARDS.map(c => [c.id, c])), MOST = 2; // how often one card can be tempered

// The words on the cards, for the first explanation and for who taps on one
export const TERMS = {
  energy: { name: ['Energy', '能量'], text: ['You get 3 every turn. The number on a card is what it costs.', '每回合获得3点。牌上的数字就是它的费用。'] },
  armour: { name: ['Armor', '护甲'], text: ['Blocks blows until your next turn.', '替你挡住伤害，持续到你的下一回合。'] },
  burn: { name: ['Burn', '灼烧'], text: ['Costs as much health each turn as the number, even through armor. Then 1 less.', '每回合失去与层数相同的生命，护甲挡不住，然后减少1层。'] },
  power: { name: ['Strength', '力量'], text: ['Every blow of yours deals this much more damage, all fight long.', '本场战斗中，你的每次攻击多造成这么多伤害。'] },
  echo: { name: ['Echo', '回响'], text: ['Pay for a card now and keep it. Later you play it for free, whenever you like.', '现在付费把一张牌存起来，之后随时可以免费打出。'] },
  once: { name: ['Once', '一次'], text: ['You can play this card once per fight.', '这张牌每场战斗只能用一次。'] },
};

// Things you find. One of each, for the whole adventure
export const RELIC_V = { tenth: 10, times: 5, stand: 15, keep: 2, banner: 3, crown: 0.75, bell: 6, every: 4, poor: 20, coin: 3, mimic: 8 };
export const RELICS = [
  { id: 'heart', name: ['Dragon Heart', '龙心'], text: ['Every 10th blow of yours deals 5 times the damage.', '你的每第10次攻击造成5倍伤害。'] },
  { id: 'phoenix', name: ['Phoenix Feather', '凤凰羽'], text: ['When your health is gone, you stand up once more with 15 health.', '生命耗尽时，能带着15点生命再站起来一次。'] },
  { id: 'hourglass', name: ['Old Hourglass', '旧沙漏'], text: ['Once per fight you play your last card again, for free.', '每场战斗一次，免费重复你打出的上一张牌。'] },
  { id: 'pouch', name: ['Little Pouch', '小布袋'], text: ['Energy you have left is kept for the next turn: 2 at most.', '没用完的能量留到下一回合，最多2点。'] },
  { id: 'banner', name: ['King\'s Flag', '王旗'], text: ['At the start of your turn your charm deals 3 damage.', '你的回合开始时，护符造成3点伤害。'] },
  { id: 'crown', name: ['Glass Crown', '琉璃冠'], text: ['Your blows deal double damage, but you have a quarter less health.', '你的攻击伤害翻倍，但生命上限减少四分之一。'] },
  { id: 'bell', name: ['Thunder Bell', '雷铃'], text: ['Every 4th card in a fight calls lightning: 6 damage to every opponent.', '每场战斗中，每第4张牌召来闪电，对所有对手造成6点伤害。'] },
  { id: 'pocket', name: ['Magic Bag', '百宝袋'], text: ['Cards you do not play stay in your hand.', '没打出的牌会留在手里。'] },
  { id: 'coin', name: ['Last Coin', '最后一枚铜钱'], text: ['With less than 20 gold you start every fight with 3 strength.', '金币少于20时，每场战斗开始就有3点力量。'] },
  { id: 'mimic', name: ['Hungry Chest', '贪吃宝箱'], text: ['When you lose a card, you get 8 health, even above your maximum.', '每失去一张牌，生命上限和生命都增加8点。'] },
];
export const RELIC = Object.fromEntries(RELICS.map(r => [r.id, r]));

// Who you are. v: what happens when you play an Echo (rules.js)
export const DISCIPLINES = [
  { id: 'ronin', name: ['Sword Fighter', '剑客'], text: ['Play an Echo that deals damage and you strike once more: {n} damage.', '打出能造成伤害的回响时，再追加一击，造成{n}点伤害。'], v: { n: 4 }, hp: 72, deck: ['slash', 'slash', 'slash', 'guard', 'guard', 'guard', 'twin', 'moon', 'counter', 'draw'] },
  { id: 'pyro', name: ['Fire Mage', '火法师'], text: ['Play an Echo and every opponent gets {n} burn.', '打出回响时，所有对手附加{n}层灼烧。'], v: { n: 4 }, hp: 78, deck: ['slash', 'slash', 'guard', 'guard', 'guard', 'ember', 'ember', 'solar', 'wild', 'draw'] },
  { id: 'heart', name: ['Heart Knight', '赤心骑士'], text: ['Play an Echo and you get {n} health back.', '打出回响时，恢复{n}点生命。'], v: { n: 4 }, hp: 66, deck: ['slash', 'slash', 'guard', 'guard', 'guard', 'crimson', 'crimson', 'price', 'stand', 'offer'] },
  { id: 'beast', name: ['Nature Keeper', '护林人'], text: ['Play an Echo and your charm shines too: {n} damage.', '打出回响时，护符一起发光，造成{n}点伤害。'], v: { n: 7 }, hp: 80, deck: ['slash', 'slash', 'guard', 'guard', 'guard', 'pack', 'pack', 'fang', 'vine', 'draw'] },
];
export const DISCIPLINE = Object.fromEntries(DISCIPLINES.map(d => [d.id, d]));

// What the charm of the animal you chose does (the animal itself is never in a fight). The four that were drawn first keep their own; every other creature follows its element and what it is good at,
// so a new species has a talent without a line here.
export const TALENTS = {
  glow: { name: ['Glow', '余烬'], v: { n: 2 }, text: ['Your first blow of every turn gives {n} burn.', '每回合你的第一次攻击附加{n}层灼烧。'] },
  leaf: { name: ['Leaf', '荷叶'], v: { n: 2 }, text: ['At the start of your turn you get {n} armor.', '你的回合开始时，获得{n}点护甲。'] },
  tea: { name: ['Warm Tea', '热茶'], v: { n: 2 }, text: ['At the start of your turn you get {n} health back.', '你的回合开始时，恢复{n}点生命。'] },
  ink: { name: ['Ink', '墨迹'], v: { n: 2, a: 7 }, text: ['Keep an Echo and you draw {n} cards and get {a} armor.', '存入回响时，抽{n}张牌，获得{a}点护甲。'] },
  wind: { name: ['Tailwind', '顺风'], v: { n: 2 }, text: ['In your first turn you have {n} extra energy and {n} extra cards.', '第一回合多{n}点能量和{n}张牌。'] },
  drum: { name: ['Drum', '战鼓'], v: { n: 8, k: 3 }, text: ['Every {k} turns your charm deals {n} damage.', '每第{k}回合，护符造成{n}点伤害。'] },
  horn: { name: ['Horns', '犄角'], v: { n: 4 }, text: ['Your first blow of every turn deals {n} more damage.', '每回合你的第一次攻击多造成{n}点伤害。'] },
  wall: { name: ['Stone Skin', '石肤'], v: { n: 16 }, text: ['You start every fight with {n} armor.', '每场战斗开始时有{n}点护甲。'] },
  moss: { name: ['Soft Moss', '软苔'], v: { n: 14 }, text: ['Start a turn with less than half your health and you get {n} back. Once per fight.', '回合开始时生命不到一半，就恢复{n}点。每场战斗一次。'] },
};
const OWN = { lampio: 'glow', lotil: 'leaf', kwaki: 'tea', inkra: 'ink', mosso: 'moss' };
const BY = { ember: { attacker: 'glow', guardian: 'wall', support: 'tea' }, bloom: { attacker: 'horn', guardian: 'leaf', support: 'moss' }, stone: { attacker: 'horn', guardian: 'wall', support: 'leaf' }, storm: { attacker: 'drum', guardian: 'wind', support: 'wind' }, tide: { attacker: 'drum', guardian: 'leaf', support: 'tea' }, dusk: { attacker: 'ink', guardian: 'wall', support: 'ink' } };
export const talentId = species => { const k = BY_ID[species]; return (Object.hasOwn(OWN, species) && OWN[species]) || BY[k?.family]?.[k?.role] || 'leaf'; };

// The opponents. way: what they do, over and over, and you always see the next one. { k: 'hit', n, times } | { k: 'armour', n } | { k: 'burn', n: hit, burn }
const hit = (n, times = 1) => ({ k: 'hit', n, times }), wall = n => ({ k: 'armour', n }), burn = (n, b) => ({ k: 'burn', n, burn: b });
export const FOES = [
  { id: 'armour', name: ['Restless Armor', '不安的盔甲'], look: 'armour', hp: 52, way: [hit(11), wall(10), hit(14)] },
  { id: 'banner', name: ['Torn Flag', '破旧战旗'], look: 'banner', hp: 46, way: [burn(7, 2), hit(12)] },
  { id: 'shade', name: ['Portrait Ghost', '画像幽灵'], look: 'ghost', hp: 30, way: [hit(8), hit(10)] },
  { id: 'sprite', name: ['Little Lamp Ghost', '吊灯精灵'], look: 'lamp', hp: 24, way: [hit(4, 2), wall(8)] },
  { id: 'drake', name: ['Little Golden Dragon', '小金龙'], look: 'drake', hp: 48, way: [hit(13), hit(9)] },
  { id: 'cook', name: ['Kitchen Ghost', '厨房小鬼'], look: 'cook', hp: 48, way: [hit(10), wall(10), hit(13)] },
  { id: 'squire', name: ['Silent Squire', '沉默的侍从'], look: 'squire', elite: true, hp: 112, way: [hit(19), wall(14), hit(11, 2)] },
  { id: 'commander', name: ['Commander', '空甲统帅'], look: 'commander', boss: true, hp: 184, way: [hit(18), wall(14), hit(23)], rise: 0.4, then: [hit(11, 2), hit(24)] },
];
export const FOE = Object.fromEntries(FOES.map(f => [f.id, f]));
export const FIGHTS = [['armour'], ['banner'], ['shade', 'sprite'], ['sprite', 'sprite']];
export const LATE = { turn: 12, more: 2 }; // from this turn every hit gets harder: a battle always ends

export const KINDS = {
  gate: { name: ['Gate', '大门'], text: ['Your adventure starts here.', '冒险从这里开始。'] },
  fire: { name: ['Hearth', '壁炉'], text: ['Rest, or make one card stronger.', '休息一下，或强化一张牌。'] },
  event: { name: ['Surprise', '奇遇'], text: ['There is something here. You choose what to do.', '这里有点什么，由你决定。'] },
  fight: { name: ['Fight', '战斗'], text: ['A small fight. Then you choose a card.', '一场小战斗，之后选一张牌。'] },
  library: { name: ['Library', '书房'], text: ['Choose a card from the books. If you have no item yet, one is waiting for you here.', '从书里选一张牌。还没有宝物的话，这里有一件给你。'] },
  smith: { name: ['Smith', '铁匠'], text: ['Make one card stronger, for free.', '免费强化一张牌。'] },
  shop: { name: ['Trader', '商人'], text: ['Buy a card or an item with your gold.', '用金币买牌或宝物。'] },
  elite: { name: ['Strong Guard', '强敌'], text: ['A hard fight. You win an item.', '一场硬仗，获胜可得宝物。'] },
  boss: { name: ['Commander', '空甲统帅'], text: ['The last fight. He stands up again once.', '最后一战，他会再站起来一次。'] },
};
export const ROADS = [null, { name: ['The calm road', '安静的路'], text: ['Rest and explore.', '休息与探索。'] }, { name: ['The brave road', '勇敢的路'], text: ['More fights, more gold.', '战斗更多，金币更多。'] }];

export const PRICE = { start: 40, fight: 18, elite: 45, card: 40, relic: 70, cut: 30, heal: 25, healed: 20, rest: 0.6, meal: 12, fed: 18, snack: 16, steal: 35, woken: 15, find: 8, mat: 20, frame: 8 }; // 40 + 18 + 45 = 103: an object (70) and then still one card away (30) or a plate (25)
const P = PRICE;
// What you can meet. choices: id, title, text; what they do is in rules.js. {n} is filled in from PRICE
export const EVENTS = {
  dragon: { title: ['Sleeping little dragon', '熟睡的小龙'], text: ['A little dragon is asleep on a pile of gold.', '一条小龙正睡在一堆金币上。'], choices: [
    { id: 'steal', title: ['Take a handful of gold', '抓一把金币'], text: [`${P.steal} gold. But it may wake up: then ${P.woken} gold and a fight.`, `得到${P.steal}金币。但它可能会醒：那就只有${P.woken}金币，还要打一场。`] },
    { id: 'food', title: ['Leave it something tasty', '放点好吃的'], text: [`You eat together. Get ${P.snack} health back.`, `一起吃点东西，恢复${P.snack}点生命。`] },
    { id: 'wake', title: ['Wake it up', '叫醒它'], text: [`A fight for ${P.fight} gold and a card.`, `打一场，赢得${P.fight}金币和一张牌。`] },
    { id: 'leave', title: ['Tiptoe past', '踮着脚走开'], text: ['Nothing happens.', '什么也不会发生。'] }] },
  merchant: { title: ['Trader with a little box', '拿着盒子的商人'], text: ['He wants three of your cards. There is an item in his box, but he will not say which.', '他想要你的三张牌。盒子里有一件宝物，但他不说是什么。'], choices: [
    { id: 'trade', title: ['Trade these three cards', '用这三张牌交换'], text: ['You get the item from the box.', '得到盒子里的宝物。'], no: ['You need at least 8 cards for this.', '至少要有8张牌才能交换。'] },
    { id: 'leave', title: ['No, thank you', '不用了，谢谢'], text: ['You keep your cards.', '保留你的牌。'] }] },
  kitchen: { title: ['Little kitchen under the stairs', '楼梯下的小厨房'], text: ['Little ghosts make dumplings here. It smells wonderful.', '小精灵们正在这里包饺子，香极了。'], choices: [
    { id: 'meal', title: ['Have a plate with them', '来一盘饺子'], text: [`Costs ${P.meal} gold. Get ${P.fed} health back.`, `花${P.meal}金币，恢复${P.fed}点生命。`], no: ['You do not have enough gold.', '金币不够。'] },
    { id: 'help', title: ['Learn to fold dumplings', '学包饺子'], text: ['You get the card Dumpling Shield.', '得到一张“饺子盾”。'] },
    { id: 'dare', title: ['Challenge the kitchen ghost', '挑战厨房小鬼'], text: [`A fight for ${P.fight} gold and a card.`, `打一场，赢得${P.fight}金币和一张牌。`] },
    { id: 'leave', title: ['Look under the table', '看看桌子底下'], text: [`There are ${P.find} gold coins there.`, `那里有${P.find}枚金币。`] }] },
  portrait: { title: ['Portrait of yourself', '自己的画像'], text: ['It is you in the painting, but older. Your older self holds out a card to you.', '画里是年老的你，正把一张牌递给你。'], choices: [
    { id: 'take', title: ['Take the card', '接过这张牌'], text: [`You get Future Strike, but your maximum health goes down by ${P.frame}.`, `得到“明日之斩”，但生命上限减少${P.frame}点。`] },
    { id: 'leave', title: ['Nod and walk on', '点点头，继续走'], text: ['Nothing happens.', '什么也不会发生。'] }] },
  door: { title: ['Door with a riddle', '谜语之门'], text: ['The door says: "Whoever carries a charm of water or dusk may come in."', '门上写着：“带着水系或暮系护符的人，可以进来。”'], choices: [
    { id: 'try', title: ['Knock', '敲门'], text: ['The door knows you. An item is waiting for you.', '门认得你，里面有一件宝物等着你。'], no: [`The door stays shut, but there is ${P.mat} gold under the mat.`, `门没有开，但垫子下面有${P.mat}金币。`] },
    { id: 'leave', title: ['Walk on', '继续走'], text: ['Nothing happens.', '什么也不会发生。'] }] },
};

export const NO = { // why something cannot be done now
  energy: ['Not enough energy.', '能量不够。'], gone: ['You do not have that card now.', '你现在没有这张牌。'], turn: ['That is not possible now.', '现在还不行。'], echo: ['You cannot keep this card.', '这张牌不能存为回响。'], full: ['An Echo is already waiting. Play that one first.', '已经有一张回响了，请先打出它。'],
  empty: ['No Echo is waiting.', '没有等待中的回响。'], again: ['There is nothing to repeat.', '没有可以重复的牌。'], gold: ['Not enough gold.', '金币不够。'], best: ['This card is as strong as it can be.', '这张牌已经强化到顶了。'], few: ['You still need this card.', '这张牌你还用得着。'], well: ['You are fully rested already.', '你的生命已经满了。'],
};
export const NOTES = { // one line about what just happened. {n}: a number, {a}: a name
  start: ['The stairs are open. Choose your way.', '楼梯开了，选一条路吧。'], rest: ['You are rested: {n} more health.', '休息好了，恢复{n}点生命。'], temper: ['{a} got stronger.', '{a}变强了。'], won: ['You won! You find {n} gold. Choose a card, or take nothing.', '赢了！找到{n}金币。选一张牌，也可以不选。'], elite: ['You won! You find {n} gold. Choose an item.', '赢了！找到{n}金币。选一件宝物吧。'],
  books: ['Which card will you learn?', '想学哪张牌？'], shelf: ['Something old lies between the books. What do you take?', '书堆里有几件旧宝物，带走哪一件？'], card: ['{a} is now with your cards.', '{a}加入了你的牌组。'], relic: ['You now have: {a}.', '你得到了{a}。'], skip: ['You walk on.', '你继续往前走。'], gold: ['You find {n} gold.', '找到了{n}金币。'], heal: ['You get {n} health back.', '恢复了{n}点生命。'], woke: ['Oh no, the little dragon is awake!', '糟糕，小龙醒了！'], cut: ['{a} is gone.', '{a}已移除。'], none: ['The box is empty. You get your cards back.', '盒子是空的，牌还给你了。'],
  win: ['The commander bows. The castle is quiet again.', '统帅向你鞠躬，城堡又安静了。'], lose: ['You are tired and sit down for a while. The castle waits for you.', '你累了，先歇一会儿。城堡会等你。'],
};
export const fill = (pair, v) => pair.map((s, i) => s.replace(/\{(\w+)\}/g, (_, k) => (Array.isArray(v?.[k]) ? v[k][i] : v?.[k] ?? '')));
