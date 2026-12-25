// Wolkentuin: the traveller's own page. Equipment belongs here, never in the creatures' bag.
// The browser and the Echo function use these same tables for comparisons and actual combat.
import { TWO, HEAVY, HANDS, KINDS, PLACES, holds, keep, playKit, swapKit, fits, gifts, judge, rankIn } from './spells.js'; // BAG
import { SPELLS, STARTER_SETS, opensAt, ownsSpell, playSet, rankOf, usesOf } from './spells.js';
import { TRICKS, STEPS, improvePrice, makePrice, winDust } from './forge.js';
export const SLOTS = {
  weapon: ['Wapen', '主手'], offhand: ['Schild', '副手'], helmet: ['Helm', '头盔'], chest: ['Harnas', '胸甲'],
  gloves: ['Handschoenen', '手套'], boots: ['Laarzen', '战靴'], necklace: ['Halsketting', '项链'],
  ring: ['Ring I', '戒指一'], ring2: ['Ring II', '戒指二'], artifact: ['Reliek', '圣物'], cloak: ['Mantel', '披风'],
};
export const RARITY = [['Gewoon', '普通'], ['Ongewoon', '精良'], ['Zeldzaam', '稀有'], ['Episch', '史诗'], ['Legendarisch', '传说'], ['Mythisch', '神话'], ['Hemels', '天界'], ['Geheim', '隐藏']];
export const SPECS = [
  { name: ['Zwaarddans', '剑舞'], stats: { attackSpeed: 0.06 } },
  { name: ['Stormleer', '雷法'], stats: { elemental: 0.12 } },
  { name: ['Wachter', '守卫'], stats: { hp: 14, staggerResist: 0.12 } },
  { name: ['Schaduw', '暗影'], stats: { crit: 0.07 } },
  { name: ['Windloper', '踏风'], stats: { speed: 0.08, cdr: 0.04 } },
  { name: ['Levenskunst', '生息'], stats: { leech: 0.045 } },
];
const TIERS = [
  ['Bamboe', '青竹', '#afe6bd', 'hp', 4],
  ['Koraal', '珊瑚', '#ff977c', 'attack', 0.02],
  ['Jade', '翠玉', '#52eedb', 'resist', 0.035],
  ['Kristal', '水晶', '#9dcdff', 'crit', 0.04],
  ['Sterrenstof', '星尘', '#f7d787', 'elemental', 0.075],
  ['Dageraad', '破晓', '#ff4168', 'leech', 0.015],
  ['Maanlicht', '月辉', '#8bdeff', 'cdr', 0.05],
];
// Family determines handling, the forge determines the secondary stat. A bow is always a bow.
const BASES = {
  sword: ['Zwaard', '剑', { attack: 0.04 }],
  greatsword: ['Slagzwaard', '大剑', { attack: 0.18, attackSpeed: -0.12 }],
  dual: ['Tweelingmessen', '双刃', { attackSpeed: 0.12, attack: -0.04 }],
  katana: ['Katana', '太刀', { crit: 0.065, critDamage: 0.15 }],
  spear: ['Speer', '长枪', { attack: 0.05, speed: 0.04 }],
  staff: ['Staf', '法杖', { elemental: 0.1, cdr: 0.025 }],
  bow: ['Boog', '长弓', { crit: 0.07 }],
  hammer: ['Hamer', '战锤', { attack: 0.12, staggerResist: 0.1, attackSpeed: -0.06 }],
  gauntlets: ['Vuisten', '拳套', { leech: 0.025, attackSpeed: 0.06 }],
  book: ['Spreukenboek', '魔典', { cdr: 0.08, elemental: 0.04 }],
  offhand: ['Schild', '盾', { defence: 0.05 }],
  helmet: ['Helm', '盔', { hp: 8 }],
  chest: ['Kuras', '铠', { defence: 0.035 }],
  gloves: ['Handschoenen', '手套', { attackSpeed: 0.04 }],
  boots: ['Laarzen', '靴', { speed: 0.04 }],
  necklace: ['Hanger', '坠', { resist: 0.04 }],
  ring: ['Ring', '戒', { critDamage: 0.09 }],
  artifact: ['Kompas', '罗盘', { staggerResist: 0.05 }],
  cloak: ['Mantel', '披风', {}],
};
const HANDLING = {
  sword: ['Blijf dichtbij en maak je reeks af met een zware derde slag.', '近身连续挥砍，以第三次重击收尾。'],
  greatsword: ['Meer bereik en kracht. Wacht tot je tegenstander even stilstaat.', '招式较慢，趁对手停步时挥出强力远斩。'],
  dual: ['Volg je eerste treffer meteen op. Elke slag op zich is lichter.', '出招更快，单次伤害较低。'],
  katana: ['Kritieke treffers komen vaker en raken harder.', '更容易打出暴击，暴击伤害也更高。'],
  spear: ['Houd afstand met de lange punt en loop sneller om een aanval heen.', '长枪可拉开距离，移速提升方便绕开攻击。'],
  staff: ['Je gewone aanvallen schieten bliksem. Probeer het met een watervriend.', '普通攻击发射雷电。试试带上水系伙伴。'],
  bow: ['Raak meerdere doelen op één lijn tot tien meter ver.', '箭矢可同时击中十米内同一直线上的目标。'],
  hammer: ['Een zware klap van dichtbij. Een tegentreffer brengt je minder uit balans.', '近身重击，受击时不易失衡。'],
  gauntlets: ['Vecht van dichtbij en win leven terug met snelle slagen.', '贴身快攻，命中时回复生命。'],
  book: ['Vuur schaduwen af en gebruik je krachten sneller opnieuw.', '发射暗影，缩短技能冷却时间。'],
  offhand: ['Begin met een schild. Ook nadat het breekt krijg je minder schade.', '开战时获得护盾，护盾破碎后仍能减伤。'],
  helmet: ['Begin het gevecht met meer leven.', '提高生命上限。'],
  chest: ['Iedere treffer kost je minder leven.', '每次受击损失的生命减少。'],
  gloves: ['De tijd tussen je slagen wordt korter.', '缩短每次出招的间隔。'],
  boots: ['Stap eerder uit een rode baan en sluit sneller aan.', '移动更快，便于躲开红色攻击范围或接近对手。'],
  necklace: ['Beschermt je tegen schade van de elementen.', '减少受到的元素伤害。'],
  ring: ['Je kritieke treffers raken harder. Je kunt twee verschillende ringen dragen.', '提高暴击伤害。可同时佩戴两枚不同的戒指。'],
  artifact: ['Na een klap kom je sneller weer in balans.', '受击后更快恢复平衡。'],
  cloak: ['Maakt je sterker. Op je rug zie je hem niet.', '提升属性，背上不会显示。'],
};
// BEAT: the three highest grades give something every fighter feels, not only who casts spells: a blade cuts harder, everything else gives life.
// Not for the weapons that already win fastest (staff, book, bow and most weapons with a power of their own). Nothing became weaker.
const EDGE = [0, 0, 0, 0, .14, .21, .3], BODY = [0, 0, 0, 0, 2, 3, 5], QUICK = ['staff', 'book', 'bow'], KEEN = ['void', 'phoenix', 'blood', 'celestial'];
const plus3 = (a, b) => Math.round(1000 * ((a || 0) + b)) / 1000;
export const ITEMS = {};
for (const [key, [nl, zh, base]] of Object.entries(BASES)) {
  const slot = SLOTS[key] ? key : 'weapon', family = key === 'offhand' ? 'shield' : key;
  TIERS.forEach(([forge, cn, tint, stat, val], rarity) => {
    const id = key + rarity, stats = {};
    if (slot !== 'cloak') {
      for (const [k, v] of Object.entries(base)) stats[k] = v < 0 ? v : Math.round(1000 * v * (1 + rarity * 0.1)) / 1000;
    }
    stats[stat] = (stats[stat] || 0) + val; // a cloak too: until 24-12-2026 the gift of every tenth level did nothing at all, whatever its text said
    if (slot !== 'weapon') { if (BODY[rarity]) stats.hp = (stats.hp || 0) + BODY[rarity]; } else if (EDGE[rarity] && !QUICK.includes(key)) stats.attack = plus3(stats.attack, EDGE[rarity]);
    ITEMS[id] = { id, slot, family, name: [nl + ' · ' + forge, cn + zh], rarity, stats, tint, perk: null, info: HANDLING[key] };
  });
}
function special(id, family, name, info, tint, rarity = 4, extra = {}) {
  const base = ITEMS[family + 4];
  const stats = { ...base.stats, ...extra };
  if (base.slot === 'weapon') { stats.attack = plus3(stats.attack, (KEEN.includes(id) ? EDGE[rarity] : 0) - EDGE[4]); if (!stats.attack) delete stats.attack; }
  ITEMS[id] = { ...base, id, name, info, tint, rarity, stats, perk: base.slot === 'weapon' ? id : null };
}
special('infernal', 'greatsword', ['Vlammentand', '狱炎牙'], ['Altijd in vuur. Een zware slag stuurt een vuurzee vooruit.', '剑刃常燃，重击掀起火浪。'], '#ff7b32');
special('thunder', 'sword', ['Dondergod', '雷神之刃'], ['Elke derde treffer laat de bliksem overspringen.', '每第三击触发连锁闪电。'], '#63dbff');
special('winter', 'katana', ['Winterstilte', '凛冬之寂'], ['Een rake kritieke slag bevriest ook de buren.', '暴击在周围引发冰冻。'], '#affaff');
special('void', 'greatsword', ['Leegtevreter', '虚空收割者'], ['Een verslagen vijand trekt de rest naar zich toe.', '击败敌人时留下小型引力场。'], '#ac6cfe');
special('phoenix', 'gauntlets', ['Feniksklauw', '凤凰爪'], ['Sta één keer per gevecht op uit de as.', '每场战斗可浴火重生一次。'], '#ff5c51', 5);
special('moon', 'sword', ['Maanbreker', '碎月'], ['Een zware slag werpt een halve maan vooruit.', '重击释放月牙波。'], '#fffab5');
special('storm', 'dual', ['Stormroeper', '唤风者'], ['Laat een donderwolk achter als je ontwijkt.', '闪避时留下一团雷云。'], '#7a98ff');
special('blood', 'katana', ['Bloedmaan', '血月'], ['De laatste slag van een reeks geneest je.', '完成连击可回复生命。'], '#e64564', 5);
special('celestial', 'spear', ['Hemelspeer', '天穹枪'], ['Val vanuit de lucht aan en roep geestsperen op.', '空中攻击召唤幻影长枪。'], '#e8ffff', 6);
special('echo', 'sword', ['Echokling', '回响剑'], ['Een schim herhaalt je slag één keer.', '幻影会重复一次斩击。'], '#89f5dc');
special('titan', 'chest', ['Pantser van de Vorst', '君主战甲'], ['Gesmeed uit de ring van de IJzeren Vorst.', '以钢铁君主的光环铸成。'], '#984eff', 7, { defence: 0.08, staggerResist: 0.12 });

export const unlockAt = opensAt;
export const unlocked = ownsSpell;
export const nextXP = level => level >= 60 ? 0 : 35 + 5 * level;
export function heroOf(state) {
  if (state?.hero) return state.hero;
  const bag = ['sword0', 'staff0', 'bow0', 'offhand0', 'boots0', 'cloak0'];
  return {
    level: 1, xp: 0, next: nextXP(1), gear: { weapon: 'sword0' }, bag, found: bag.slice(), favorites: [],
    skills: STARTER_SETS[0].slice(), sets: STARTER_SETS.map(s => s.slice()), mastery: {}, uses: {},
    // catches and raijinCaught: how it went before the wild hunts, kept as they are. friends: who came along by itself since then,
    // also before there was a page like this (habitat.js).
    spec: 0, form: false, sovereign: false, quest: 0, dust: 0, wins: 0, catches: 0, friends: Object.values(state?.homes ?? {}).reduce((n, h) => n + (h?.n | 0), 0), raijinCaught: false, bosses: {}, discoveries: [], goal: null, plus: {},
    // BAG. tree: what you learned (spells.js), kits: the spells of every kind of weapon you do not hold. An older save
    // has neither: read h.tree || {} and h.kits || {}. v: the service that saved it last knows them.
    tree: {}, kits: {}, v: 2,
  };
}
const GROWS = .2; // every step makes what is good about a thing a fifth better; what is slow about it stays as it was
// ---- dust: what it is for (prices: forge.js). A save from before has no `plus` and no `goal`: that reads as nothing done, nothing chosen.
export const dustOf = id => ITEMS[id].rarity + 1; // what a double becomes, what taking apart gives and what bringing back costs
export const plusOf = (h, id) => Math.min(STEPS, h.plus?.[id] | 0);
export const statsOfItem = (h, id, plus = plusOf(h, id)) => Object.fromEntries(Object.entries(ITEMS[id].stats).map(([k, v]) =>
  [k, v > 0 && plus ? k === 'hp' ? Math.max(v + plus, Math.round(v * (1 + GROWS * plus))) : Math.round(1000 * v * (1 + GROWS * plus)) / 1000 : v]));
export const improveCost = (h, id) => !h.bag.includes(id) || plusOf(h, id) >= STEPS ? null : improvePrice(ITEMS[id].rarity, plusOf(h, id) + 1);
// What a thing you never had costs. null: it is only won (a giant's own thing), or you had it already.
export const makeCost = (h, id) => h.found.includes(id) || SPOIL_OF[id] || id === 'titan' || ITEMS[id].slot === 'cloak' ? null : makePrice(ITEMS[id].rarity, !!ITEMS[id].perk);
// The one thing you work towards. have and need are dust; for `win` need is one victory over `boss`.
// The two of the last hunts (thunder, celestial) are not open to everybody, so nobody is sent after them.
export function goalFor(h, id) {
  if (typeof id !== 'string' || !Object.hasOwn(ITEMS, id)) return null;
  const goal = (kind, need) => ({ id, kind, have: Math.min(h.dust, need), need });
  if (h.bag.includes(id)) { const need = improveCost(h, id); return need ? { ...goal('improve', need), step: plusOf(h, id) + 1 } : null; }
  if (h.found.includes(id)) return goal('restore', dustOf(id));
  const boss = SPOIL_OF[id]; if (boss) return ['raijin', 'sovereign'].includes(boss) ? null : { id, kind: 'win', have: 0, need: 1, boss };
  const need = makeCost(h, id); return need ? goal('make', need) : null;
}
export const goalOf = h => goalFor(h, h.goal);
// Which small effects are awake: on what you wear, from the first step on.
export const tricksOf = h => Object.values(h.gear).filter(id => plusOf(h, id) > 0 && TRICKS[ITEMS[id].slot]).map(id => TRICKS[ITEMS[id].slot].id).sort();
// skills: what the saved set plays as now, ranks: how well you know each of them.
export function statsOf(h) {
  const held = holds(h, ITEMS), skills = playKit(h.skills, h, held); // BAG
  const blade = ITEMS[h.gear.weapon] || ITEMS.sword0;
  const stats = {
    level: h.level, hp: 100 + 3 * (h.level - 1), attack: 1 + 0.015 * (h.level - 1), defence: 0, crit: 0.05, critDamage: 1.5,
    attackSpeed: 1, speed: 1, cdr: 0, elemental: 0, resist: 0, leech: 0, staggerResist: 0,
    family: blade.family, perk: blade.perk, tint: blade.tint, shield: held.shield, hands: HANDS[held.kind], guard: 0, charge: 0, calm: 0, start: 0, wing: !!h.gear.cloak,
    shieldTint: ITEMS[h.gear.offhand]?.tint ?? null, wingTint: ITEMS[h.gear.cloak]?.tint ?? null,
    form: h.form, mastery: { ...h.mastery }, skills, ranks: Object.fromEntries(skills.map(id => [id, rankIn(h, id)])),
  };
  const tricks = tricksOf(h); if (tricks.length) stats.tricks = tricks;
  for (const bonus of [SPECS[h.spec].stats, gifts(h, held), HANDS[held.kind] === 2 ? TWO : {}, ...Object.entries(h.gear).filter(([k]) => k !== 'offhand' || held.shield).map(([, id]) => statsOfItem(h, id))]) {
    for (const [k, v] of Object.entries(bonus)) stats[k] += v;
  }
  stats.attack *= 1 - (HEAVY[held.kind] || 0); // BAG
  for (const [k, cap] of Object.entries({ defence: 0.45, crit: 0.75, cdr: 0.4, speed: 1.25, leech: 0.18, resist: 0.45, staggerResist: 0.6 })) stats[k] = Math.min(cap, stats[k]);
  stats.hp = Math.round(stats.hp);
  return stats;
}
export function titleOf(h) {
  return h.sovereign ? ['IJzeren Vorst', '钢铁君主'] : h.level === 60 ? ['Hemelmeester', '天界大师'] : h.quest ? ['Stormtemmer', '驭雷者'] : h.catches + (h.friends || 0) >= 3 ? ['Dierenvriend', '灵兽之友'] : h.wins >= 5 ? ['Zwaardmeester', '剑术师'] : ['Reiziger', '旅者'];
}
const no = (code = 'bad') => { throw Object.assign(new Error(code), { code }); };
export function changeHero(h, a) {
  const slot = s => typeof s === 'string' && Object.hasOwn(SLOTS, s);
  const own = id => { if (!h.bag.includes(id)) no('not_yours'); return ITEMS[id]; };
  const set = i => { if (!Number.isInteger(i) || i < 0 || i > 2) no(); return i; };
  const choice = l => { // BAG: three from a new page, four from an older one
    if (!Array.isArray(l) || l.length !== PLACES && l.length !== PLACES + 1 || new Set(l).size !== l.length) no();
    if (!l.every(id => unlocked(h, id))) no('locked');
  };
  if (a.tree !== undefined) { // BAG: the whole tree as you want it
    const why = judge(h, a.tree); if (why) no(why === 'bad' ? undefined : why); h.tree = { ...a.tree };
  } else if (a.kit !== undefined) {
    if (!KINDS.includes(a.kit)) no();
    choice(a.skills); if (!a.skills.slice(0, PLACES).every(id => fits(id, { kind: a.kit, shield: true }))) no('locked'); // the fourth only fills in
    if (ITEMS[h.gear.weapon].family === a.kit) h.skills = keep(a.skills, h.skills); else h.kits = { ...h.kits, [a.kit]: keep(a.skills, h.kits?.[a.kit]) };
  } else if (a.equip !== undefined) {
    const item = own(a.equip), k = a.slot ?? item.slot;
    if (!slot(k) || k !== item.slot && !(item.slot === 'ring' && k === 'ring2')) no();
    if (item.slot === 'ring') for (const s of ['ring', 'ring2']) if (h.gear[s] === item.id) delete h.gear[s];
    const was = ITEMS[h.gear.weapon].family; h.gear[k] = item.id; swapKit(h, was, ITEMS[h.gear.weapon].family); // BAG
  } else if (a.remove !== undefined) {
    if (!slot(a.remove)) no();
    if (a.remove === 'weapon') { const was = ITEMS[h.gear.weapon].family; h.gear.weapon = 'sword0'; swapKit(h, was, 'sword'); } else delete h.gear[a.remove];
  } else if (a.favorite !== undefined) {
    own(a.favorite);
    h.favorites = h.favorites.includes(a.favorite) ? h.favorites.filter(id => id !== a.favorite) : [...h.favorites, a.favorite];
  } else if (a.salvage !== undefined) {
    const item = own(a.salvage);
    if (item.rarity >= 2 && a.confirm !== true || item.rarity === 7 || item.id === 'sword0' || h.favorites.includes(item.id) || Object.values(h.gear).includes(item.id)) no('locked');
    h.bag = h.bag.filter(id => id !== item.id);
    h.dust += dustOf(item.id);
  } else if (a.skills !== undefined) {
    choice(a.skills); h.skills = keep(a.skills, h.skills); // BAG
  } else if (a.save !== undefined) h.sets[set(a.save)] = h.skills.slice();
  else if (a.load !== undefined) h.skills = h.sets[set(a.load)].slice();
  else if (a.spec !== undefined) {
    if (!Number.isInteger(a.spec) || !SPECS[a.spec]) no();
    h.spec = a.spec;
  } else if (a.form !== undefined) {
    if (!h.sovereign || typeof a.form !== 'boolean') no('locked');
    h.form = a.form;
  } else if (a.restore !== undefined) {
    if (!h.found.includes(a.restore) || h.bag.includes(a.restore)) no('not_yours');
    spend(h, dustOf(a.restore)); h.bag.push(a.restore);
  } else if (a.make !== undefined) { // a thing you never had, without waiting for luck
    if (typeof a.make !== 'string' || !Object.hasOwn(ITEMS, a.make)) no();
    const cost = makeCost(h, a.make); if (!cost || h.bag.includes(a.make)) no('locked');
    spend(h, cost); h.bag.push(a.make); h.found.push(a.make);
    if (h.goal === a.make) h.goal = null;
  } else if (a.improve !== undefined) { // step: the one you saw, so a second tap or a late copy never pays twice
    const item = own(a.improve), cost = improveCost(h, item.id);
    if (!cost || a.step !== undefined && a.step !== plusOf(h, item.id) + 1) no('locked');
    spend(h, cost); h.plus = { ...h.plus, [item.id]: plusOf(h, item.id) + 1 };
    if (h.goal === item.id && plusOf(h, item.id) >= STEPS) h.goal = null;
  } else if (a.goal !== undefined) {
    if (a.goal !== null && !goalFor(h, a.goal)) no('locked');
    h.goal = a.goal;
  } else no();
}
const spend = (h, cost) => { if (h.dust < cost) no('not_ready'); h.dust -= cost; };
// -> what really happened. dust 0: it is in your bag now (back: you had it once before). More: you had it, and it became that much dust.
function give(h, id) {
  if (h.bag.includes(id)) { const dust = dustOf(id); h.dust += dust; return { id, dust }; }
  const back = h.found.includes(id);
  h.bag.push(id); if (!back) h.found.push(id);
  if (h.goal === id) h.goal = null; // it came by itself
  return { id, dust: 0, ...(back && { back }) };
}
// -> what the new levels brought: { levels, gained, opened }, only what there is.
export function gain(h, n) {
  const was = h.level, gained = [], out = {};
  h.xp += n;
  while (h.next && h.xp >= h.next) {
    h.xp -= h.next; h.next = nextXP(++h.level);
    if (h.level % 10 === 0) gained.push({ ...give(h, 'cloak' + h.level / 10), level: h.level });
  }
  if (!h.next) h.xp = 0;
  const opened = Object.keys(SPELLS).map(Number).filter(id => opensAt(id) > was && opensAt(id) <= h.level && !h.sovereign);
  if (h.level > was) out.levels = h.level - was;
  if (gained.length) out.gained = gained;
  if (opened.length) out.opened = opened;
  return out;
}
const SPOILS = { raijin: 'thunder', nian: 'infernal', krakel: 'moon', diepbek: 'winter', donderwiek: 'storm', holle: 'void', sovereign: 'celestial' };
const SPOIL_OF = Object.fromEntries(Object.entries(SPOILS).map(([boss, id]) => [id, boss]));
const RARE = ['echo', 'blood', 'phoenix'];
const pools = TIERS.map((_, i) => Object.keys(ITEMS).filter(id => ITEMS[id].rarity === i && !ITEMS[id].perk && ITEMS[id].slot !== 'cloak'));
function loot(h, boss, roll) {
  const pick = list => list[Math.floor(roll() * list.length)];
  if (boss && !h.bosses[boss]) return SPOILS[boss];
  const fresh = list => { const l = list.filter(id => !h.bag.includes(id)); return l.length ? l : list; };
  const wish = list => list.includes(h.goal) && !h.bag.includes(h.goal) ? (roll(), h.goal) : null; // what you work towards goes first in its own kind
  if (roll() < (boss ? 0.35 : 0.045)) return wish(RARE) ?? pick(fresh(RARE)); // a rare one you miss before one you have, as with all others
  const r = roll(), grade = r < 0.01 ? 6 : r < 0.03 ? 5 : r < 0.1 ? 4 : r < 0.26 ? 3 : r < 0.52 ? 2 : r < 0.82 ? 1 : 0;
  const pool = pools[Math.max(grade, boss ? 4 : 0)];
  return wish(pool) ?? pick(fresh(pool));
}
// Called once, only after the outcome and casts have been recomputed from the fight.
// plain: a fight from before an update that nobody can recompute: experience, no equipment.
export function reward(h, { boss, level, casts, reactions, plain, share = 1, more = 0 }, roll) {
  const out = { heroXP: Math.round(((boss ? 115 : 35) + level * (boss ? 4 : 2)) * share) }; // OPEN: share, one of several beaten together
  const was = h.level; // before this win
  Object.assign(out, gain(h, out.heroXP));
  const mastery = [];
  for (const skill of new Set(casts)) {
    const knew = usesOf(h, skill);
    h.uses[skill] = Math.min(20, (h.uses[skill] || 0) + 1);
    h.mastery[skill] = Math.min(5, Math.floor(h.uses[skill] / 2));
    const uses = usesOf(h, skill), rank = rankOf(uses);
    if (uses > knew) mastery.push({ id: skill, uses, rank, ...(rank > rankOf(knew) && { up: true }) });
  }
  for (const name of reactions) if (!h.discoveries.includes(name)) h.discoveries.push(name);
  h.wins++;
  if (mastery.length) out.mastery = mastery;
  let dust = 0; // all of this win together
  if (!plain) {
    const wish = h.goal, thing = give(h, loot(h, boss, roll));
    h.dust += dust = boss && !h.bosses[boss] ? 0 : winDust(level, was, boss, more); // the first time a giant gives its own thing, that is the gift
    out.gained = [...(out.gained || []), thing];
    // loot is what a page from before shows as a new thing. A double is no new thing, so that page hears nothing of it.
    if (!thing.dust) out.loot = thing.id;
    if (wish === thing.id) out.reached = wish;
  }
  for (const g of out.gained || []) dust += g.dust;
  if (dust) out.dust = dust;
  if (boss) h.bosses[boss] = (h.bosses[boss] || 0) + 1;
  if (boss === 'raijin' && !h.quest) h.quest = 1;
  if (boss === 'sovereign' && h.quest > 0 && h.quest < 3) { crown(h); out.crown = true; }
  return out;
}
// The end of the hero's story: the shape of the Iron Sovereign, his armour and every spell. Whoever has or had the
// armour gets no second one and no dust for it.
function crown(h) {
  h.quest = 3; h.sovereign = true;
  // Worn is owned. Found but nowhere to be seen: used up, and it stays so (`restore` brings it back).
  if (!h.bag.includes('titan') && (!h.found.includes('titan') || Object.values(h.gear).includes('titan'))) h.bag.push('titan');
  if (!h.found.includes('titan')) h.found.push('titan');
}
// Until 24-12-2026 the last step (stage 2 to 3) asked for a caught animal. Whoever stood there has beaten the Sovereign already.
// A Raijin caught in those days is no victory: stage 0 stays stage 0. -> true when something changed
export function mendHero(h) {
  if (!h || h.quest >= 3 || !(h.quest === 2 || h.quest === 1 && h.bosses?.sovereign > 0)) return false;
  crown(h);
  return true;
}
// Somebody came along by itself. It has nothing to do with the hero's story.
export function befriended(h) { h.friends = (h.friends || 0) + 1; }
