// WOLKENTUIN, the card castle: every card, object, friend, opponent and room, as data. Pure: no page, no 3D, no clock.
// Every text is a pair [Dutch, Chinese]. A number in a text is written as {n} and comes from the same `v` the rule uses, so a card can never
// say something else than it does (tests/sky/cards.test.mjs plays every card and compares).
import { BY_ID } from '../rules/species.js';

// A card: cost; type; rarity; discipline (else for everybody); once: once per battle; echo: may be kept as Echo; aim: needs an opponent;
// v: its numbers; up: what one tempering adds; go(b, v): what it does, with the few verbs of rules.js; found: only from an event, never offered.
const card = (id, name, cost, type, rarity, text, v, up, go, more) => ({ id, name, cost, type, rarity, text, v, up, go, echo: true, aim: true, ...more });
const DMG = ['{n} schade.', '造成{n}点伤害。'], WALL = ['{n} pantser.', '获得{n}点护甲。'], me = { aim: false }, of = discipline => ({ discipline });
export const CARDS = [
  card('slash', ['Snelle slag', '快斩'], 1, 'attack', 'common', DMG, { n: 8 }, { n: 3 }, (b, v) => b.hit(v.n)),
  card('guard', ['IJzeren schild', '铁壁'], 1, 'skill', 'common', WALL, { n: 9 }, { n: 3 }, (b, v) => b.armour(v.n), me),
  card('twin', ['Dubbele slag', '连击'], 1, 'attack', 'common', ['2 keer {n} schade.', '攻击2次，每次造成{n}点伤害。'], { n: 4 }, { n: 2 }, (b, v) => b.hit(v.n, { times: 2 })),
  card('draw', ['Frisse moed', '提神'], 0, 'skill', 'uncommon', ['Trek {n} kaarten en krijg {e} energie.', '抽{n}张牌，获得{e}点能量。'], { n: 2, e: 1 }, { n: 1 }, (b, v) => { b.energy(v.e); b.draw(v.n); }, { ...me, once: true, echo: false }),
  card('flame', ['Vlammend zwaard', '烈焰剑'], 2, 'spell', 'uncommon', ['{n} schade en {b} brand.', '造成{n}点伤害，附加{b}层灼烧。'], { n: 15, b: 3 }, { n: 4, b: 1 }, (b, v) => b.hit(v.n, { burn: v.b })),
  card('execute', ['Beslissende slag', '决胜一击'], 2, 'attack', 'rare', ['{n} schade. Heeft de ander nog een kwart leven of minder: 3 keer zoveel.', '造成{n}点伤害。对手生命不超过四分之一时，伤害变为3倍。'], { n: 14 }, { n: 4 }, (b, v) => b.hit(v.n * (b.weak() ? 3 : 1))),
  card('mirror', ['Spiegelschild', '镜盾'], 2, 'skill', 'rare', ['{n} pantser. De volgende klap raakt niet jou, maar wie hem geeft.', '获得{n}点护甲。下一次攻击不会伤到你，而是反弹给对手。'], { n: 6 }, { n: 4 }, (b, v) => { b.armour(v.n); b.mirror(); }, me),
  card('offer', ['Alles geven', '全力以赴'], 0, 'skill', 'uncommon', ['Kost {p} leven. Krijg {e} energie.', '付出{p}点生命，获得{e}点能量。'], { p: 5, e: 2 }, { p: -2 }, (b, v) => { b.pay(v.p); b.energy(v.e); }, { ...me, once: true, echo: false }),
  // the swordsman
  card('moon', ['Maansikkel', '月牙斩'], 1, 'attack', 'uncommon', ['{n} schade. Met een Echo erbij: {m} extra.', '造成{n}点伤害。有回响时，再加{m}点。'], { n: 7, m: 5 }, { n: 2, m: 1 }, (b, v) => b.hit(v.n + (b.echoed() ? v.m : 0)), of('ronin')),
  card('counter', ['Tegenzet', '见招拆招'], 1, 'skill', 'uncommon', ['{n} pantser en {k} kracht.', '获得{n}点护甲和{k}点力量。'], { n: 7, k: 1 }, { n: 2, k: 1 }, (b, v) => { b.armour(v.n); b.power(v.k); }, { ...of('ronin'), ...me }),
  card('petals', ['Duizend bloesems', '千瓣斩'], 1, 'attack', 'uncommon', ['3 keer {n} schade.', '攻击3次，每次造成{n}点伤害。'], { n: 3 }, { n: 1 }, (b, v) => b.hit(v.n, { times: 3 }), of('ronin')),
  card('dance', ['Zwaarddans', '剑舞'], 2, 'attack', 'rare', ['4 keer {n} schade.', '攻击4次，每次造成{n}点伤害。'], { n: 5 }, { n: 1 }, (b, v) => b.hit(v.n, { times: 4 }), of('ronin')),
  card('silent', ['Stille slag', '静斩'], 2, 'attack', 'rare', ['{n} schade, dwars door pantser heen.', '造成{n}点伤害，无视护甲。'], { n: 18 }, { n: 5 }, (b, v) => b.hit(v.n, { through: true }), of('ronin')),
  // the fire mage
  card('ember', ['Vonkje', '火种'], 1, 'spell', 'common', ['{n} schade en {b} brand.', '造成{n}点伤害，附加{b}层灼烧。'], { n: 6, b: 3 }, { n: 2, b: 1 }, (b, v) => b.hit(v.n, { burn: v.b }), of('pyro')),
  card('solar', ['Zonnevlam', '日炎'], 1, 'spell', 'uncommon', ['{n} schade. Brandt de ander al: {m} extra.', '造成{n}点伤害。对手已在灼烧时，再加{m}点。'], { n: 5, m: 8 }, { n: 2, m: 2 }, (b, v) => b.hit(v.n + (b.burning() ? v.m : 0)), of('pyro')),
  card('wild', ['Lopend vuur', '燎原'], 1, 'spell', 'uncommon', ['{n} schade en {b} brand bij elke tegenstander.', '对所有对手造成{n}点伤害，附加{b}层灼烧。'], { n: 4, b: 3 }, { n: 1, b: 1 }, (b, v) => b.hit(v.n, { burn: v.b, all: true }), { ...of('pyro'), ...me }),
  card('pact', ['Vuurbelofte', '火之约'], 1, 'spell', 'rare', ['Kost {p} leven. Krijg {k} kracht.', '付出{p}点生命，获得{k}点力量。'], { p: 4, k: 3 }, { k: 1 }, (b, v) => { b.pay(v.p); b.power(v.k); }, { ...of('pyro'), ...me, echo: false }),
  card('meteor', ['Sterrenregen', '流星雨'], 3, 'spell', 'rare', ['{n} schade en {b} brand bij elke tegenstander.', '对所有对手造成{n}点伤害，附加{b}层灼烧。'], { n: 20, b: 4 }, { n: 5, b: 1 }, (b, v) => b.hit(v.n, { burn: v.b, all: true }), { ...of('pyro'), ...me }),
  // the knight of the heart
  card('crimson', ['Hartslag', '心跳斩'], 1, 'attack', 'common', ['{n} schade. Krijg {h} leven terug.', '造成{n}点伤害，恢复{h}点生命。'], { n: 6, h: 2 }, { n: 2, h: 1 }, (b, v) => { b.hit(v.n); b.heal(v.h); }, of('heart')),
  card('price', ['Met hart en ziel', '全心全意'], 1, 'skill', 'uncommon', ['Kost {p} leven. Krijg {k} kracht.', '付出{p}点生命，获得{k}点力量。'], { p: 3, k: 2 }, { k: 1 }, (b, v) => { b.pay(v.p); b.power(v.k); }, { ...of('heart'), ...me, echo: false }),
  card('stand', ['Voet bij stuk', '寸步不让'], 1, 'skill', 'uncommon', ['{n} pantser. Heb je minder dan de helft van je leven: ook {m} schade.', '获得{n}点护甲。生命不到一半时，还会造成{m}点伤害。'], { n: 8, m: 8 }, { n: 2, m: 3 }, (b, v) => { b.armour(v.n); if (b.low()) b.hit(v.m); }, of('heart')),
  card('vow', ['Erewoord', '一诺千金'], 2, 'attack', 'rare', ['{n} schade. Gaf je deze beurt zelf leven: krijg {h} terug.', '造成{n}点伤害。本回合付出过生命的话，恢复{h}点。'], { n: 17, h: 6 }, { n: 4, h: 2 }, (b, v) => { b.hit(v.n); if (b.paid()) b.heal(v.h); }, of('heart')),
  // the friend of the animals
  card('pack', ['Roep je vriend', '呼唤伙伴'], 1, 'skill', 'common', ['Je vriend doet {n} schade.', '伙伴造成{n}点伤害。'], { n: 9 }, { n: 3 }, (b, v) => b.pal(v.n), of('beast')),
  card('vine', ['Rankenschild', '藤盾'], 1, 'skill', 'common', ['{n} pantser. Krijg {h} leven terug.', '获得{n}点护甲，恢复{h}点生命。'], { n: 7, h: 2 }, { n: 2, h: 1 }, (b, v) => { b.armour(v.n); b.heal(v.h); }, { ...of('beast'), ...me }),
  card('fang', ['Samen sterk', '并肩作战'], 1, 'attack', 'uncommon', ['Jij doet {n} schade, je vriend {m}.', '你造成{n}点伤害，伙伴造成{m}点。'], { n: 6, m: 4 }, { n: 2, m: 1 }, (b, v) => { b.hit(v.n); b.pal(v.m); }, of('beast')),
  card('evolve', ['Groeispurt', '茁壮成长'], 1, 'skill', 'rare', ['Elke klap van je vriend doet dit gevecht {k} meer schade.', '本场战斗中，伙伴每次攻击多造成{k}点伤害。'], { k: 3 }, { k: 1 }, (b, v) => b.grow(v.k), { ...of('beast'), ...me, echo: false }),
  // only from an event
  card('future', ['Slag van morgen', '明日之斩'], 1, 'attack', 'rare', DMG, { n: 14 }, { n: 4 }, (b, v) => b.hit(v.n), { found: true }),
  card('dumpling', ['Dumplingschild', '饺子盾'], 1, 'skill', 'common', WALL, { n: 13 }, { n: 4 }, (b, v) => b.armour(v.n), { ...me, found: true }),
];
export const CARD = Object.fromEntries(CARDS.map(c => [c.id, c])), MOST = 2; // how often one card can be tempered

// The words on the cards, for the first explanation and for who taps on one
export const TERMS = {
  energy: { name: ['Energie', '能量'], text: ['Elke beurt krijg je er 3. Het getal op een kaart is wat hij kost.', '每回合获得3点。牌上的数字就是它的费用。'] },
  armour: { name: ['Pantser', '护甲'], text: ['Vangt klappen op, tot je volgende beurt.', '替你挡住伤害，持续到你的下一回合。'] },
  burn: { name: ['Brand', '灼烧'], text: ['Kost elke beurt zoveel leven als het getal, ook door pantser heen. Daarna 1 minder.', '每回合失去与层数相同的生命，护甲挡不住，然后减少1层。'] },
  power: { name: ['Kracht', '力量'], text: ['Elke klap van jou doet zoveel meer schade, dit hele gevecht.', '本场战斗中，你的每次攻击多造成这么多伤害。'] },
  echo: { name: ['Echo', '回响'], text: ['Betaal een kaart nu en bewaar hem. Later speel je hem gratis, wanneer jij wilt.', '现在付费把一张牌存起来，之后随时可以免费打出。'] },
  once: { name: ['Eén keer', '一次'], text: ['Deze kaart kun je één keer per gevecht spelen.', '这张牌每场战斗只能用一次。'] },
};

// Things you find. One of each, for the whole adventure
export const RELIC_V = { tenth: 10, times: 5, stand: 15, keep: 2, banner: 3, crown: 0.75, bell: 6, every: 4, poor: 20, coin: 3, mimic: 8 };
export const RELICS = [
  { id: 'heart', name: ['Drakenhart', '龙心'], text: ['Elke 10e klap van jou doet 5 keer zoveel schade.', '你的每第10次攻击造成5倍伤害。'] },
  { id: 'phoenix', name: ['Feniksveer', '凤凰羽'], text: ['Is je leven op, dan sta je één keer weer op met 15 leven.', '生命耗尽时，能带着15点生命再站起来一次。'] },
  { id: 'hourglass', name: ['Oude zandloper', '旧沙漏'], text: ['Eén keer per gevecht speel je je laatste kaart nog eens, gratis.', '每场战斗一次，免费重复你打出的上一张牌。'] },
  { id: 'pouch', name: ['Buideltje', '小布袋'], text: ['Energie die over is, bewaar je voor de volgende beurt: hoogstens 2.', '没用完的能量留到下一回合，最多2点。'] },
  { id: 'banner', name: ['Koningsvlag', '王旗'], text: ['Aan het begin van je beurt doet je vriend 3 schade.', '你的回合开始时，伙伴造成3点伤害。'] },
  { id: 'crown', name: ['Glazen kroon', '琉璃冠'], text: ['Jouw klappen doen dubbele schade, maar je hebt een kwart minder leven.', '你的攻击伤害翻倍，但生命上限减少四分之一。'] },
  { id: 'bell', name: ['Donderbel', '雷铃'], text: ['Elke 4e kaart in een gevecht roept bliksem: 6 schade bij elke tegenstander.', '每场战斗中，每第4张牌召来闪电，对所有对手造成6点伤害。'] },
  { id: 'pocket', name: ['Toverzak', '百宝袋'], text: ['Kaarten die je niet speelt, houd je in je hand.', '没打出的牌会留在手里。'] },
  { id: 'coin', name: ['Laatste munt', '最后一枚铜钱'], text: ['Heb je minder dan 20 goud, dan begin je elk gevecht met 3 kracht.', '金币少于20时，每场战斗开始就有3点力量。'] },
  { id: 'mimic', name: ['Hongerig kistje', '贪吃宝箱'], text: ['Raak je een kaart kwijt, dan krijg je er 8 leven bij, ook boven je maximum.', '每失去一张牌，生命上限和生命都增加8点。'] },
];
export const RELIC = Object.fromEntries(RELICS.map(r => [r.id, r]));

// Who you are. v: what happens when you play an Echo (rules.js)
export const DISCIPLINES = [
  { id: 'ronin', name: ['Zwaardvechter', '剑客'], text: ['Speel je een Echo die schade doet, dan sla je nog een keer: {n} schade.', '打出能造成伤害的回响时，再追加一击，造成{n}点伤害。'], v: { n: 4 }, hp: 72, deck: ['slash', 'slash', 'slash', 'guard', 'guard', 'guard', 'twin', 'moon', 'counter', 'draw'] },
  { id: 'pyro', name: ['Vuurmagiër', '火法师'], text: ['Speel je een Echo, dan krijgt elke tegenstander {n} brand.', '打出回响时，所有对手附加{n}层灼烧。'], v: { n: 4 }, hp: 78, deck: ['slash', 'slash', 'guard', 'guard', 'guard', 'ember', 'ember', 'solar', 'wild', 'draw'] },
  { id: 'heart', name: ['Hartridder', '赤心骑士'], text: ['Speel je een Echo, dan krijg je {n} leven terug.', '打出回响时，恢复{n}点生命。'], v: { n: 4 }, hp: 66, deck: ['slash', 'slash', 'guard', 'guard', 'guard', 'crimson', 'crimson', 'price', 'stand', 'offer'] },
  { id: 'beast', name: ['Dierenvriend', '驯兽师'], text: ['Speel je een Echo, dan slaat je vriend mee: {n} schade.', '打出回响时，伙伴一起攻击，造成{n}点伤害。'], v: { n: 7 }, hp: 80, deck: ['slash', 'slash', 'guard', 'guard', 'guard', 'pack', 'pack', 'fang', 'vine', 'draw'] },
];
export const DISCIPLINE = Object.fromEntries(DISCIPLINES.map(d => [d.id, d]));

// What the friend beside you does. The four that were drawn first keep their own; every other creature follows its element and what it is good at,
// so a new species has a talent without a line here.
export const TALENTS = {
  glow: { name: ['Gloed', '余烬'], v: { n: 2 }, text: ['Je eerste klap van elke beurt geeft {n} brand.', '每回合你的第一次攻击附加{n}层灼烧。'] },
  leaf: { name: ['Blad', '荷叶'], v: { n: 2 }, text: ['Aan het begin van je beurt krijg je {n} pantser.', '你的回合开始时，获得{n}点护甲。'] },
  tea: { name: ['Warme thee', '热茶'], v: { n: 2 }, text: ['Aan het begin van je beurt krijg je {n} leven terug.', '你的回合开始时，恢复{n}点生命。'] },
  ink: { name: ['Inkt', '墨迹'], v: { n: 2, a: 7 }, text: ['Bewaar je een Echo, dan trek je {n} kaarten en krijg je {a} pantser.', '存入回响时，抽{n}张牌，获得{a}点护甲。'] },
  wind: { name: ['Wind mee', '顺风'], v: { n: 2 }, text: ['In je eerste beurt heb je {n} energie en {n} kaarten extra.', '第一回合多{n}点能量和{n}张牌。'] },
  drum: { name: ['Trom', '战鼓'], v: { n: 8, k: 3 }, text: ['Elke {k}e beurt doet je vriend {n} schade.', '每第{k}回合，伙伴造成{n}点伤害。'] },
  horn: { name: ['Horens', '犄角'], v: { n: 4 }, text: ['Je eerste klap van elke beurt doet {n} meer schade.', '每回合你的第一次攻击多造成{n}点伤害。'] },
  wall: { name: ['Stenen huid', '石肤'], v: { n: 16 }, text: ['Je begint elk gevecht met {n} pantser.', '每场战斗开始时有{n}点护甲。'] },
  moss: { name: ['Zacht mos', '软苔'], v: { n: 14 }, text: ['Begin je een beurt met minder dan de helft van je leven, dan krijg je {n} terug. Eén keer per gevecht.', '回合开始时生命不到一半，就恢复{n}点。每场战斗一次。'] },
};
const OWN = { lampio: 'glow', lotil: 'leaf', kwaki: 'tea', inkra: 'ink', mosso: 'moss' };
const BY = { ember: { attacker: 'glow', guardian: 'wall', support: 'tea' }, bloom: { attacker: 'horn', guardian: 'leaf', support: 'moss' }, stone: { attacker: 'horn', guardian: 'wall', support: 'leaf' }, storm: { attacker: 'drum', guardian: 'wind', support: 'wind' }, tide: { attacker: 'drum', guardian: 'leaf', support: 'tea' }, dusk: { attacker: 'ink', guardian: 'wall', support: 'ink' } };
export const talentId = species => { const k = BY_ID[species]; return (Object.hasOwn(OWN, species) && OWN[species]) || BY[k?.family]?.[k?.role] || 'leaf'; };

// The opponents. way: what they do, over and over, and you always see the next one. { k: 'hit', n, times } | { k: 'armour', n } | { k: 'burn', n: hit, burn }
const hit = (n, times = 1) => ({ k: 'hit', n, times }), wall = n => ({ k: 'armour', n }), burn = (n, b) => ({ k: 'burn', n, burn: b });
export const FOES = [
  { id: 'armour', name: ['Onrustig harnas', '不安的盔甲'], look: 'armour', hp: 52, way: [hit(11), wall(10), hit(14)] },
  { id: 'banner', name: ['Gescheurde vlag', '破旧战旗'], look: 'banner', hp: 46, way: [burn(7, 2), hit(12)] },
  { id: 'shade', name: ['Portretgeest', '画像幽灵'], look: 'ghost', hp: 30, way: [hit(8), hit(10)] },
  { id: 'sprite', name: ['Lampgeestje', '吊灯精灵'], look: 'lamp', hp: 24, way: [hit(4, 2), wall(8)] },
  { id: 'drake', name: ['Gouden draakje', '小金龙'], look: 'drake', hp: 48, way: [hit(13), hit(9)] },
  { id: 'cook', name: ['Keukengeest', '厨房小鬼'], look: 'cook', hp: 48, way: [hit(10), wall(10), hit(13)] },
  { id: 'squire', name: ['Zwijgende schildknaap', '沉默的侍从'], look: 'squire', elite: true, hp: 112, way: [hit(19), wall(14), hit(11, 2)] },
  { id: 'commander', name: ['Lege bevelhebber', '空甲统帅'], look: 'commander', boss: true, hp: 184, way: [hit(18), wall(14), hit(23)], rise: 0.4, then: [hit(11, 2), hit(24)] },
];
export const FOE = Object.fromEntries(FOES.map(f => [f.id, f]));
export const FIGHTS = [['armour'], ['banner'], ['shade', 'sprite'], ['sprite', 'sprite']];
export const LATE = { turn: 12, more: 2 }; // from this turn every hit gets harder: a battle always ends

export const KINDS = {
  gate: { name: ['Poort', '大门'], text: ['Hier begint je avontuur.', '冒险从这里开始。'] },
  fire: { name: ['Haard', '壁炉'], text: ['Rust uit, of maak één kaart sterker.', '休息一下，或强化一张牌。'] },
  event: { name: ['Verrassing', '奇遇'], text: ['Er is hier iets. Jij kiest wat je doet.', '这里有点什么，由你决定。'] },
  fight: { name: ['Gevecht', '战斗'], text: ['Een klein gevecht. Daarna kies je een kaart.', '一场小战斗，之后选一张牌。'] },
  library: { name: ['Bibliotheek', '书房'], text: ['Kies een kaart uit de boeken. Heb je nog geen voorwerp, dan ligt er hier een voor je klaar.', '从书里选一张牌。还没有宝物的话，这里有一件给你。'] },
  smith: { name: ['Smid', '铁匠'], text: ['Maak één kaart sterker, gratis.', '免费强化一张牌。'] },
  shop: { name: ['Handelaar', '商人'], text: ['Koop een kaart of een voorwerp met je goud.', '用金币买牌或宝物。'] },
  elite: { name: ['Sterke wachter', '强敌'], text: ['Een zwaar gevecht. Je wint er een voorwerp.', '一场硬仗，获胜可得宝物。'] },
  boss: { name: ['Lege bevelhebber', '空甲统帅'], text: ['Het laatste gevecht. Hij staat één keer weer op.', '最后一战，他会再站起来一次。'] },
};
export const ROADS = [null, { name: ['De rustige weg', '安静的路'], text: ['Uitrusten en ontdekken.', '休息与探索。'] }, { name: ['De dappere weg', '勇敢的路'], text: ['Meer gevechten, meer goud.', '战斗更多，金币更多。'] }];

export const PRICE = { start: 40, fight: 18, elite: 45, card: 40, relic: 70, cut: 30, heal: 25, healed: 20, rest: 0.6, meal: 12, fed: 18, snack: 16, steal: 35, woken: 15, find: 8, mat: 20, frame: 8 }; // 40 + 18 + 45 = 103: an object (70) and then still one card away (30) or a plate (25)
const P = PRICE;
// What you can meet. choices: id, title, text; what they do is in rules.js. {n} is filled in from PRICE
export const EVENTS = {
  dragon: { title: ['Slapend draakje', '熟睡的小龙'], text: ['Een klein draakje slaapt op een berg goud.', '一条小龙正睡在一堆金币上。'], choices: [
    { id: 'steal', title: ['Pak een handje goud', '抓一把金币'], text: [`${P.steal} goud. Maar misschien wordt het wakker: dan ${P.woken} goud en een gevecht.`, `得到${P.steal}金币。但它可能会醒：那就只有${P.woken}金币，还要打一场。`] },
    { id: 'food', title: ['Leg er iets lekkers bij', '放点好吃的'], text: [`Jullie eten samen. Krijg ${P.snack} leven terug.`, `一起吃点东西，恢复${P.snack}点生命。`] },
    { id: 'wake', title: ['Maak het wakker', '叫醒它'], text: [`Een gevecht om ${P.fight} goud en een kaart.`, `打一场，赢得${P.fight}金币和一张牌。`] },
    { id: 'leave', title: ['Loop op je tenen verder', '踮着脚走开'], text: ['Er gebeurt niets.', '什么也不会发生。'] }] },
  merchant: { title: ['Handelaar met een doosje', '拿着盒子的商人'], text: ['Hij wil drie van je kaarten. In zijn doosje zit een voorwerp, maar hij zegt niet welk.', '他想要你的三张牌。盒子里有一件宝物，但他不说是什么。'], choices: [
    { id: 'trade', title: ['Ruil deze drie kaarten', '用这三张牌交换'], text: ['Je krijgt het voorwerp uit het doosje.', '得到盒子里的宝物。'], no: ['Hiervoor heb je minstens 8 kaarten nodig.', '至少要有8张牌才能交换。'] },
    { id: 'leave', title: ['Nee, dank je', '不用了，谢谢'], text: ['Je houdt je kaarten.', '保留你的牌。'] }] },
  kitchen: { title: ['Keukentje onder de trap', '楼梯下的小厨房'], text: ['Kleine geesten maken hier dumplings. Het ruikt heerlijk.', '小精灵们正在这里包饺子，香极了。'], choices: [
    { id: 'meal', title: ['Eet een bordje mee', '来一盘饺子'], text: [`Kost ${P.meal} goud. Krijg ${P.fed} leven terug.`, `花${P.meal}金币，恢复${P.fed}点生命。`], no: ['Je hebt niet genoeg goud.', '金币不够。'] },
    { id: 'help', title: ['Leer dumplings vouwen', '学包饺子'], text: ['Je krijgt de kaart Dumplingschild.', '得到一张“饺子盾”。'] },
    { id: 'dare', title: ['Daag de keukengeest uit', '挑战厨房小鬼'], text: [`Een gevecht om ${P.fight} goud en een kaart.`, `打一场，赢得${P.fight}金币和一张牌。`] },
    { id: 'leave', title: ['Kijk onder de tafel', '看看桌子底下'], text: [`Daar liggen ${P.find} gouden muntjes.`, `那里有${P.find}枚金币。`] }] },
  portrait: { title: ['Portret van jezelf', '自己的画像'], text: ['Op het schilderij sta jij, maar dan ouder. Je oudere ik steekt een kaart naar je uit.', '画里是年老的你，正把一张牌递给你。'], choices: [
    { id: 'take', title: ['Neem de kaart aan', '接过这张牌'], text: [`Je krijgt Slag van morgen, maar je maximum aan leven wordt ${P.frame} lager.`, `得到“明日之斩”，但生命上限减少${P.frame}点。`] },
    { id: 'leave', title: ['Knik en loop verder', '点点头，继续走'], text: ['Er gebeurt niets.', '什么也不会发生。'] }] },
  door: { title: ['Deur met een raadsel', '谜语之门'], text: ['Op de deur staat: "Wie een vriend van water of schemer bij zich heeft, mag naar binnen."', '门上写着：“带着水系或暮系伙伴的人，可以进来。”'], choices: [
    { id: 'try', title: ['Klop aan', '敲门'], text: ['De deur kent je. Er ligt een voorwerp voor je klaar.', '门认得你，里面有一件宝物等着你。'], no: [`De deur blijft dicht, maar onder de mat ligt ${P.mat} goud.`, `门没有开，但垫子下面有${P.mat}金币。`] },
    { id: 'leave', title: ['Loop door', '继续走'], text: ['Er gebeurt niets.', '什么也不会发生。'] }] },
};

export const NO = { // why something cannot be done now
  energy: ['Niet genoeg energie.', '能量不够。'], gone: ['Die kaart heb je nu niet.', '你现在没有这张牌。'], turn: ['Dat kan nu niet.', '现在还不行。'], echo: ['Deze kaart kun je niet bewaren.', '这张牌不能存为回响。'], full: ['Er wacht al een Echo. Speel die eerst.', '已经有一张回响了，请先打出它。'],
  empty: ['Er wacht geen Echo.', '没有等待中的回响。'], again: ['Er is niets om te herhalen.', '没有可以重复的牌。'], gold: ['Niet genoeg goud.', '金币不够。'], best: ['Deze kaart is al zo sterk als hij kan zijn.', '这张牌已经强化到顶了。'], few: ['Je hebt deze kaart nog nodig.', '这张牌你还用得着。'], well: ['Je bent al helemaal uitgerust.', '你的生命已经满了。'],
};
export const NOTES = { // one line about what just happened. {n}: a number, {a}: a name
  start: ['De trap is open. Kies je weg.', '楼梯开了，选一条路吧。'], rest: ['Je bent uitgerust: {n} leven erbij.', '休息好了，恢复{n}点生命。'], temper: ['{a} is sterker geworden.', '{a}变强了。'], won: ['Gewonnen! Je vindt {n} goud. Kies een kaart, of neem niets.', '赢了！找到{n}金币。选一张牌，也可以不选。'], elite: ['Gewonnen! Je vindt {n} goud. Kies een voorwerp.', '赢了！找到{n}金币。选一件宝物吧。'],
  books: ['Welke kaart leer je?', '想学哪张牌？'], shelf: ['Tussen de boeken ligt iets ouds. Wat neem je mee?', '书堆里有几件旧宝物，带走哪一件？'], card: ['{a} zit nu bij je kaarten.', '{a}加入了你的牌组。'], relic: ['Je hebt nu: {a}.', '你得到了{a}。'], skip: ['Je loopt verder.', '你继续往前走。'], gold: ['Je vindt {n} goud.', '找到了{n}金币。'], heal: ['Je krijgt {n} leven terug.', '恢复了{n}点生命。'], woke: ['Oei, het draakje is wakker!', '糟糕，小龙醒了！'], cut: ['{a} is weg.', '{a}已移除。'], none: ['Het doosje is leeg. Je krijgt je kaarten terug.', '盒子是空的，牌还给你了。'],
  win: ['De bevelhebber buigt. Het kasteel is weer stil.', '统帅向你鞠躬，城堡又安静了。'], lose: ['Je bent moe en gaat even zitten. Het kasteel wacht op je.', '你累了，先歇一会儿。城堡会等你。'],
};
export const fill = (pair, v) => pair.map((s, i) => s.replace(/\{(\w+)\}/g, (_, k) => (Array.isArray(v?.[k]) ? v[k][i] : v?.[k] ?? '')));
