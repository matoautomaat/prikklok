// Wolkentuin: the traveller's own page. Equipment belongs here, never in the creatures' bag.
// The browser and the Echo function use these same tables for comparisons and actual combat.
import { FORCE, TWO, HEAVY, HANDS, KINDS, PLACES, holds, keep, playKit, swapKit, fits, gifts, judge, rankIn, upsOf, AFFINITY, PERSONS, setFor, startFor, WON_BY } from './spells.js'; // BAG
export { AFFINITY, PERSONS, ownerOf, mayUse, setFor } from './spells.js';
import { nextXP, worthOf, heldOf, reachOf, rebase, MARK } from './mood.js'; // LEVELS
import { SPELLS, STARTER_SETS, mayCarry, opensAt, ownsSpell, rankOf, usesOf } from './spells.js';
import { TRICKS, STEPS, improvePrice, makePrice, winDust } from './forge.js';
export const SLOTS = {
  weapon: ['Weapon', '主手'], offhand: ['Shield', '副手'], helmet: ['Helmet', '头盔'], chest: ['Armor', '胸甲'],
  gloves: ['Gloves', '手套'], boots: ['Boots', '战靴'], necklace: ['Necklace', '项链'],
  ring: ['Ring I', '戒指一'], ring2: ['Ring II', '戒指二'], artifact: ['Relic', '圣物'], cloak: ['Cloak', '披风'],
};
export const RARITY = [['Normal', '普通'], ['Uncommon', '精良'], ['Rare', '稀有'], ['Epic', '史诗'], ['Legendary', '传说'], ['Mythic', '神话'], ['Celestial', '天界'], ['Secret', '隐藏']];
export const SPECS = [
  { name: ['Sword Dance', '剑舞'], stats: { attackSpeed: 0.06 } },
  { name: ['Storm Lore', '雷法'], stats: { elemental: 0.12 } },
  { name: ['Guardian', '守卫'], stats: { hp: 14, staggerResist: 0.12 } },
  { name: ['Shadow', '暗影'], stats: { crit: 0.07 } },
  { name: ['Windrunner', '踏风'], stats: { speed: 0.08, cdr: 0.04 } },
  { name: ['Art of Life', '生息'], stats: { leech: 0.045 } },
];
const TIERS = [
  ['Bamboo', '青竹', '#afe6bd', 'hp', 2],
  ['Coral', '珊瑚', '#ff977c', 'attack', 0.012],
  ['Jade', '翠玉', '#52eedb', 'resist', 0.02],
  ['Crystal', '水晶', '#9dcdff', 'crit', 0.022],
  ['Stardust', '星尘', '#f7d787', 'elemental', 0.024],
  ['Dawn', '破晓', '#ff4168', 'critDamage', 0.06], // the owner, 27-12-2026: nothing you hold or wear gives life back for a hit
  ['Moonlight', '月辉', '#8bdeff', 'cdr', 0.024],
];
// Family determines handling, the forge determines the secondary stat. A bow is always a bow.
const BASES = {
  sword: ['Sword', '剑', { attack: 0.04 }],
  greatsword: ['Greatsword', '大剑', { attack: 0.18, attackSpeed: -0.12 }],
  dual: ['Twin Blades', '双刃', { attackSpeed: 0.12, attack: -0.04 }],
  katana: ['Katana', '太刀', { crit: 0.065, critDamage: 0.15 }],
  spear: ['Spear', '长枪', { attack: 0.05, speed: 0.04 }],
  staff: ['Staff', '法杖', { elemental: 0.1, cdr: 0.025 }],
  bow: ['Bow', '长弓', { crit: 0.07 }],
  hammer: ['Hammer', '战锤', { attack: 0.12, staggerResist: 0.1, attackSpeed: -0.06 }],
  gauntlets: ['Fists', '拳套', { attack: 0.14, crit: 0.05, attackSpeed: 0.06 }], // close by and without a shield: it held out by winning life back, now it wins sooner
  book: ['Spellbook', '魔典', { cdr: 0.08, elemental: 0.04 }],
  wand: ['Wand', '魔杖', { attack: 0.01, elemental: 0.05, attackSpeed: 0.03 }], // combat/rt_wand.js
  offhand: ['Shield', '盾', { defence: 0.05 }],
  helmet: ['Helmet', '盔', { hp: 8 }],
  chest: ['Breastplate', '铠', { defence: 0.035 }],
  gloves: ['Gloves', '手套', { attackSpeed: 0.04 }],
  boots: ['Boots', '靴', { speed: 0.04 }],
  necklace: ['Pendant', '坠', { resist: 0.04 }],
  ring: ['Ring', '戒', { critDamage: 0.09 }],
  artifact: ['Compass', '罗盘', { staggerResist: 0.05 }],
  cloak: ['Cloak', '披风', {}],
};
const HANDLING = {
  sword: ['Stay close and finish your combo with a heavy third strike.', '近身连续挥砍，以第三次重击收尾。'],
  greatsword: ['More reach and power. Wait until your opponent stands still.', '招式较慢，趁对手停步时挥出强力远斩。'],
  dual: ['Follow up your first hit right away. Each strike alone is lighter.', '出招更快，单次伤害较低。'],
  katana: ['Critical hits come more often and hit harder.', '更容易打出暴击，暴击伤害也更高。'],
  spear: ['Keep your distance with the long point and walk around an attack faster.', '长枪可拉开距离，移速提升方便绕开攻击。'],
  staff: ['Your strikes shoot lightning from far away.', '普通攻击会从远处射出雷电。'],
  bow: ['Hit several targets in one line, up to ten meters away.', '箭矢可同时击中十米内同一直线上的目标。'],
  hammer: ['A heavy blow up close. A blow against you shakes you less.', '近身重击，受击时不易失衡。'],
  gauntlets: ['Fight up close with fast strikes that often hit extra hard.', '贴身快攻，更容易打出暴击。'],
  book: ['Fire off shadows and use your powers again sooner.', '发射暗影，缩短技能冷却时间。'],
  wand: ['Three quick bolts, then a big one that tips a creature over for a blink. Its light is your own element, and your other hand can carry a shield.', '三道快击后接一记重击，只把敌人掀起一瞬。光芒随你的属性变化，另一只手还能持盾。'],
  offhand: ['Start with a shield. You also take less damage after it breaks.', '开战时获得护盾，护盾破碎后仍能减伤。'],
  helmet: ['Start the fight with more health.', '提高生命上限。'],
  chest: ['Every hit costs you less health.', '每次受击损失的生命减少。'],
  gloves: ['The time between your strikes gets shorter.', '缩短每次出招的间隔。'],
  boots: ['Step out of a red path sooner and close in faster.', '移动更快，便于躲开红色攻击范围或接近对手。'],
  necklace: ['Protects you from element damage.', '减少受到的元素伤害。'],
  ring: ['Your critical hits land harder. You can wear two different rings.', '提高暴击伤害。可同时佩戴两枚不同的戒指。'],
  artifact: ['After a blow you find your balance sooner.', '受击后更快恢复平衡。'],
  cloak: ['Makes you stronger. You do not see it on your back.', '提升属性，背上不会显示。'],
};
// BEAT: the three highest grades give something every fighter feels, not only who casts spells: a blade cuts harder, everything else gives life.
// Not for the weapons that already win fastest (staff, book, bow and most weapons with a power of their own). Nothing became weaker.
// The owner, 26-12-2026: good things matter, your level matters more. The best set there is, fully improved, makes you about a third stronger than a plain one, attack and
// life together (tests/sky/spell-force.test.mjs). CUT: the two highest grades and a weapon with a power of its own give back a part of what a plain cut lost (FORCE in spells.js).
const GROWN = .03, CUT = [0, 0, 0, 0, 0, .05, .08], EDGE = [0, 0, 0, 0, .015, .025, .035], BODY = [0, 1, 1, 1, 1, 1, 2], QUICK = ['staff', 'book', 'bow'], KEEN = ['void', 'phoenix', 'blood', 'celestial'];
const plus3 = (a, b) => Math.round(1000 * ((a || 0) + b)) / 1000;
export const ITEMS = {};
for (const [key, [nl, zh, base]] of Object.entries(BASES)) {
  const slot = SLOTS[key] ? key : 'weapon', family = key === 'offhand' ? 'shield' : key;
  TIERS.forEach(([forge, cn, tint, stat, val], rarity) => {
    const id = key + rarity, stats = {};
    if (slot !== 'cloak') {
      for (const [k, v] of Object.entries(base)) stats[k] = v < 0 ? v : Math.round(1000 * v * (1 + rarity * GROWN)) / 1000;
    }
    stats[stat] = (stats[stat] || 0) + val; // a cloak too: until 24-12-2026 the gift of every tenth level did nothing at all, whatever its text said
    if (slot !== 'weapon') { if (BODY[rarity]) stats.hp = (stats.hp || 0) + BODY[rarity]; } else if (EDGE[rarity] && !QUICK.includes(key)) stats.attack = plus3(stats.attack, EDGE[rarity]);
    if (slot === 'weapon' && CUT[rarity]) stats.cut = CUT[rarity];
    ITEMS[id] = { id, slot, family, name: [nl + ' · ' + forge, cn + zh], rarity, stats, tint, perk: null, info: HANDLING[key] };
  });
}
function special(id, family, name, info, tint, rarity = 4, extra = {}) {
  const base = ITEMS[family + 4];
  const stats = { ...base.stats, ...extra };
  if (base.slot === 'weapon') { stats.attack = plus3(stats.attack, (KEEN.includes(id) ? EDGE[rarity] : 0) - EDGE[4]); if (!stats.attack) delete stats.attack; stats.cut = plus3(CUT[rarity], .05); }
  ITEMS[id] = { ...base, id, name, info, tint, rarity, stats, perk: base.slot === 'weapon' ? id : null };
}
special('infernal', 'greatsword', ['Flame Fang', '狱炎牙'], ['Always on fire. A heavy strike sends a sea of fire forward.', '剑刃常燃，重击掀起火浪。'], '#ff7b32');
special('thunder', 'sword', ['Thunder God', '雷神之刃'], ['Every third hit makes the lightning jump over. A small jolt, never a long stun.', '每第三击触发连锁闪电，只会让敌人微微一颤。'], '#63dbff', 4, { attack: 0.07 });
special('winter', 'katana', ['Winter Silence', '凛冬之寂'], ['A critical hit chills the neighbors too: frozen for a blink, then slower. Never a giant.', '暴击让周围敌人冻住一瞬，随后变慢，巨兽除外。'], '#affaff', 4, { attack: 0.03 });
special('void', 'greatsword', ['Void Eater', '虚空收割者'], ['A beaten enemy pulls the others in.', '击败敌人时留下小型引力场。'], '#ac6cfe');
special('phoenix', 'gauntlets', ['Phoenix Claw', '凤凰爪'], ['Rise from the ashes once per fight.', '每场战斗可浴火重生一次。'], '#ff5c51', 5);
special('moon', 'sword', ['Moonbreaker', '碎月'], ['A heavy strike throws a half moon forward.', '重击释放月牙波。'], '#fffab5');
special('storm', 'dual', ['Windcaller', '唤风者'], ['Leaves a thundercloud behind when you dodge.', '闪避时留下一团雷云。'], '#7a98ff');
special('blood', 'katana', ['Blood Moon', '血月'], ['The last strike of a combo cuts twice.', '连击的最后一击会斩击两次。'], '#e64564', 5);
special('celestial', 'spear', ['Heaven\'s Spear', '天穹枪'], ['Attack from the air and call up ghost spears.', '空中攻击召唤幻影长枪。'], '#e8ffff', 6);
special('echo', 'sword', ['Echo Blade', '回响剑'], ['A phantom repeats your strike once.', '幻影会重复一次斩击。'], '#89f5dc');
special('comet', 'wand', ['Falling Star', '流星杖'], ['The big bolt breaks into two sparks that find others.', '重击会裂成两点星火，追向其他敌人。'], '#ffd27a');
special('titan', 'chest', ['Armor of the Sovereign', '君主战甲'], ['Forged from the ring of the Iron Sovereign.', '以钢铁君主的光环铸成。'], '#984eff', 7, { defence: 0.08, staggerResist: 0.12 });

export const unlockAt = opensAt;
export const unlocked = ownsSpell; // yours to choose: open at your level, whoever you are
export { nextXP }; // what a level costs: mood.js
export function heroOf(state) {
  if (state?.hero) return state.hero;
  const bag = ['sword0', 'staff0', 'bow0', 'offhand0', 'boots0', 'cloak0', 'wand0'];
  return {
    level: 1, xp: 0, next: nextXP(1), gear: { weapon: 'sword0' }, bag, found: bag.slice(), favorites: [],
    skills: STARTER_SETS[0].slice(), sets: STARTER_SETS.map(s => s.slice()), mastery: {}, uses: {},
    // catches and raijinCaught: how it went before the wild hunts, kept as they are. friends: who came along by itself since then,
    // also before there was a page like this (habitat.js).
    spec: 0, form: false, sovereign: false, quest: 0, dust: 0, wins: 0, catches: 0, friends: Object.values(state?.homes ?? {}).reduce((n, h) => n + (h?.n | 0), 0), raijinCaught: false, bosses: {}, discoveries: [], goal: null, plus: {},
    // BAG. tree: what you learned (spells.js), kits: the spells of every kind of weapon you do not hold. An older save
    // has neither: read h.tree || {} and h.kits || {}. v: the service that saved it last knows them.
    tree: {}, kits: {}, v: 2, lv: MARK, // LEVELS: began after the great levelling, so it is never set back
  };
}
const GROWS = .08; // every step makes what is good about a thing a twelfth better; what is slow about it stays as it was
// ---- dust: what it is for (prices: forge.js). A save from before has no `plus` and no `goal`: that reads as nothing done, nothing chosen.
export const dustOf = id => ITEMS[id].rarity + 1; // what a double becomes, what taking apart gives and what bringing back costs
export const plusOf = (h, id) => Math.min(STEPS, h.plus?.[id] | 0);
export const statsOfItem = (h, id, plus = plusOf(h, id)) => Object.fromEntries(Object.entries(ITEMS[id].stats).map(([k, v]) =>
  [k, v > 0 && plus ? k === 'hp' ? Math.max(v + plus * .5, Math.round(2 * v * (1 + GROWS * plus)) / 2) : Math.round(1000 * v * (1 + GROWS * plus)) / 1000 : v]));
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
// Everybody keeps the spells he had (h.per), so going back gives your old bar back. The first time he takes over yours, with his own three in it (startFor).
// How well you know a spell stays with you, whoever you are.
// So do your sets for the other weapons and what you learned.
function become(h, who) {
  if (h.who === who) return;
  const kind = ITEMS[h.gear.weapon]?.family || 'sword', mine = h.per?.[who], per = { ...h.per }; delete per[who];
  if (h.who) per[h.who] = { skills: h.skills, sets: h.sets, kind, ...(h.kits && { kits: h.kits }), ...(h.tree && { tree: h.tree }) };
  h.per = per; h.who = who;
  const next = mine || { skills: startFor(h), sets: h.sets.map(s => startFor(h, s)) }, kits = mine ? mine.kits : h.kits && Object.fromEntries(Object.entries(h.kits).map(([k, s]) => [k, startFor(h, s)])), tree = mine?.tree || h.tree;
  h.skills = next.skills.slice(); h.sets = next.sets.map(s => s.slice());
  if (kits) h.kits = { ...kits }; else delete h.kits;
  if (tree) h.tree = { ...tree };
  if (mine?.kind) swapKit(h, mine.kind, kind);
}
// What everything you wear gives together.
const wornOf = (h, shield) => { const sum = {}; for (const [k, id] of Object.entries(h.gear)) if (k !== 'offhand' || shield) for (const [q, v] of Object.entries(statsOfItem(h, id))) if (v > 0) sum[q] = (sum[q] || 0) + v; return sum; };
export const fullFrom = h => { const sum = wornOf(h, holds(h, ITEMS).shield); let l = h.level; while (Object.keys(heldOf(l, sum)).length) l++; return l; }; // the level from which all of it counts
// skills: what the saved set plays as now, ranks: how well you know each of them.
export function statsOf(h) {
  const held = holds(h, ITEMS), skills = playKit(h.skills, h, held); // BAG
  const blade = ITEMS[h.gear.weapon] || ITEMS.sword0;
  const stats = {
    level: h.level, hp: 100 + 3 * (h.level - 1), attack: 1 + 0.015 * (h.level - 1), defence: 0, crit: 0.05, critDamage: 1.5,
    attackSpeed: 1, cut: FORCE.cut, speed: 1, cdr: 0, elemental: 0, resist: 0, leech: 0, staggerResist: 0,
    family: blade.family, perk: blade.perk, tint: blade.tint, shield: held.shield, hands: HANDS[held.kind], guard: 0, charge: 0, calm: 0, start: 0, wing: !!h.gear.cloak,
    shieldTint: ITEMS[h.gear.offhand]?.tint ?? null, wingTint: ITEMS[h.gear.cloak]?.tint ?? null,
    form: h.form, mastery: { ...h.mastery }, skills, ranks: Object.fromEntries(skills.map(id => [id, rankIn(h, id)])), up: upsOf(h, skills),
  };
  if (h.who) stats.who = h.who;
  const worn = Object.fromEntries(['helmet', 'chest', 'gloves', 'boots'].filter(k => h.gear[k]).map(k => [k, h.gear[k]])); if (Object.keys(worn).length) stats.worn = worn; // WORN: only to look at
  if (PERSONS[h.who]) stats.affinity = { of: PERSONS[h.who].of, more: AFFINITY, own: Object.fromEntries(PERSONS[h.who].spells.map(id => [id, PERSONS[h.who].force?.[id] ?? 1])) }; // combat/rt_hits.js
  const tricks = tricksOf(h); if (tricks.length) stats.tricks = tricks;
  for (const bonus of [SPECS[h.spec].stats, gifts(h, held), HANDS[held.kind] === 2 ? TWO : {}, ...Object.entries(h.gear).filter(([k]) => k !== 'offhand' || held.shield).map(([, id]) => statsOfItem(h, id))]) {
    for (const [k, v] of Object.entries(bonus)) stats[k] += v;
  }
  for (const [k, v] of Object.entries(heldOf(h.level, wornOf(h, held.shield)))) stats[k] -= v; // LEVELS: what is worn above your level works partly
  stats.attack *= 1 - (HEAVY[held.kind] || 0); // BAG
  for (const [k, cap] of Object.entries({ defence: 0.45, crit: 0.75, cdr: 0.4, speed: 1.25, leech: 0.18, resist: 0.45, staggerResist: 0.6 })) stats[k] = Math.min(cap, stats[k]);
  stats.hp = Math.round(stats.hp);
  return stats;
}
export function titleOf(h) {
  return h.sovereign ? ['Iron Sovereign', '钢铁君主'] : reachOf(h) === 60 ? ['Sky Master', '天界大师'] : h.quest ? ['Storm Tamer', '驭雷者'] : h.catches + (h.friends || 0) >= 3 ? ['Animal Friend', '灵兽之友'] : h.wins >= 5 ? ['Sword Master', '剑术师'] : ['Traveler', '旅者'];
}
const no = (code = 'bad') => { throw Object.assign(new Error(code), { code }); };
export function changeHero(h, a) {
  const slot = s => typeof s === 'string' && Object.hasOwn(SLOTS, s);
  const own = id => { if (!h.bag.includes(id)) no('not_yours'); return ITEMS[id]; };
  const set = i => { if (!Number.isInteger(i) || i < 0 || i > 2) no(); return i; };
  const choice = l => { // BAG: three from a new page, four from an older one
    if (!Array.isArray(l) || l.length !== PLACES && l.length !== PLACES + 1 || new Set(l).size !== l.length) no();
    if (!l.every(id => unlocked(h, id))) no('locked');
    if (!mayCarry(l)) no();
  };
  if (a.who !== undefined) { // whether he came along already is asked in core.js
    if (a.who !== 'own' && !(typeof a.who === 'string' && Object.hasOwn(PERSONS, a.who))) no();
    become(h, a.who);
  } else if (a.tree !== undefined) { // BAG: the whole tree as you want it
    const why = judge(h, a.tree); if (why) no(why === 'bad' ? undefined : why); h.tree = { ...a.tree };
  } else if (a.kit !== undefined) {
    if (!KINDS.includes(a.kit)) no();
    choice(a.skills); if (!a.skills.slice(0, PLACES).every(id => fits(id, { ...holds(h, ITEMS), kind: a.kit, shield: true }))) no('locked'); // the fourth only fills in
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
  } else if (a.open !== undefined) { // every spell open, to try them out. Who may is asked in core.js. Off: what your level does not have goes out of every set
    if (typeof a.open !== 'boolean') no();
    if (a.open) h.open = true; else {
      delete h.open; const mine = l => { const used = new Set(l.filter(id => unlocked(h, id))), rest = STARTER_SETS.flat().filter(id => unlocked(h, id)); return l.map(id => { if (unlocked(h, id)) return id; const k = rest.find(q => !used.has(q)); used.add(k); return k; }); };
      h.skills = mine(h.skills); h.sets = h.sets.map(mine); h.kits = Object.fromEntries(Object.entries(h.kits || {}).map(([k, l]) => [k, mine(l)]));
    }
  } else if (a.prize !== undefined) takePrize(h, a.prize); // VESPER
  else if (a.form !== undefined) {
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
  const was = h.level, had = reachOf(h), gained = [], out = {};
  h.xp += n;
  while (h.next && h.xp >= h.next) {
    h.xp -= h.next; h.next = nextXP(++h.level);
    if (h.level % 10 === 0 && h.level > had) gained.push({ ...give(h, 'cloak' + h.level / 10), level: h.level });
  }
  if (!h.next) h.xp = 0;
  const opened = Object.keys(SPELLS).map(Number).filter(id => opensAt(id) > had && opensAt(id) <= h.level && !h.sovereign);
  if (h.level > was) out.levels = h.level - was;
  if (gained.length) out.gained = gained;
  if (opened.length) out.opened = opened;
  return out;
}
const SPOILS = { raijin: 'thunder', nian: 'infernal', krakel: 'moon', diepbek: 'winter', donderwiek: 'storm', holle: 'void', sovereign: 'celestial' };
const SPOIL_OF = Object.fromEntries(Object.entries(SPOILS).map(([boss, id]) => [id, boss]));
const RARE = ['echo', 'blood', 'phoenix', 'comet'];
const pools = TIERS.map((_, i) => Object.keys(ITEMS).filter(id => ITEMS[id].rarity === i && !ITEMS[id].perk && ITEMS[id].slot !== 'cloak'));
// Who drops what (the owner, 25-12). An ordinary animal: now and then something green, never better. A difficult one: more often, and from blue up.
// A giant: always, from the high kinds. Your very first win gives something green for certain.
export const DROP = { normal: 1 / 6, hard: 1 / 3 };
export const EASY = 12; // so far below you nothing is difficult: green at the best, and one dust
export const HARD = 17; // from this level, and every old one (elder), an animal is difficult
export const isHard = w => !!w && (!!w.elder || w.level >= HARD);
const drops = (h, boss, hard, roll) => !!boss || h.wins <= 1 || roll() < (hard ? DROP.hard : DROP.normal);
function loot(h, boss, hard, roll) {
  const pick = list => list[Math.floor(roll() * list.length)];
  if (SPOILS[boss] && !h.bosses[boss]) return SPOILS[boss];
  const miss = list => list.filter(id => !h.bag.includes(id)), fresh = list => { const l = miss(list); return l.length ? l : list; };
  const wish = list => list.includes(h.goal) && !h.bag.includes(h.goal) ? (roll(), h.goal) : null; // what you work towards goes first in its own kind
  if (!boss && !hard) return wish(pools[1]) ?? pick(miss(pools[1]).length || !miss(pools[0]).length ? fresh(pools[1]) : fresh(pools[0])); // everything green you have already: then the plain ones you miss
  if (roll() < (boss ? 0.35 : 0.045)) return wish(RARE) ?? pick(fresh(RARE)); // a rare one you miss before one you have, as with all others
  const r = roll(), grade = r < 0.01 ? 6 : r < 0.03 ? 5 : r < 0.1 ? 4 : r < 0.35 ? 3 : 2;
  const pool = pools[Math.max(grade, boss ? 4 : 0)];
  return wish(pool) ?? pick(fresh(pool));
}
// Called once, only after the outcome and casts have been recomputed from the fight.
// plain: a fight from before an update that nobody can recompute: experience, no equipment.
export function reward(h, { boss, level, hard = false, casts, reactions, plain, xp, more = 0 }, roll) { // xp: counted already, one of several beaten together (fallenXP)
  const far = !boss && h.level - level >= EASY; if (far) hard = false;
  const out = { heroXP: xp ?? worthOf({ level, boss, mine: h.level }) };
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
    const wish = h.goal, thing = drops(h, boss, hard, roll) ? give(h, loot(h, boss, hard, roll)) : null;
    h.dust += dust = SPOILS[boss] && !h.bosses[boss] ? 0 : far ? 1 : winDust(level, was, boss, more); // the first time a giant gives its own thing, that is the gift
    if (thing) out.gained = [...(out.gained || []), thing];
    // loot is what a page from before shows as a new thing. A double is no new thing, so that page hears nothing of it.
    if (thing && !thing.dust) out.loot = thing.id;
    if (thing && wish === thing.id) out.reached = wish;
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
export function mendHero(h, shown = false) {
  const eased = rebase(h, shown); // LEVELS: once
  if (h && h.next !== nextXP(h.level)) h.next = nextXP(h.level); // a level asks more than it did before 25-12-2026: you keep every level and every point
  const wand = !!h && !h.found.includes('wand0'); if (wand) { h.found.push('wand0'); if (!h.bag.includes('wand0')) h.bag.push('wand0'); } // since 26-12-2026 everybody has a first wand, also who began before; once: taken apart it stays so
  if (!h || h.quest >= 3 || !(h.quest === 2 || h.quest === 1 && h.bosses?.sovereign > 0)) return wand || eased ? 'more' : false;
  crown(h);
  return true;
}
// VESPER: the two skills that no level opens. Whoever beats Pale Vesper, at the top of the Demon Castle, chooses one of them; who beats
// her again takes the other. Pure: the phone reads it, the service decides (hero.js, changeHero: { prize: id }).
//   hero.bosses.vesper   how often the service saw you beat her (hero.js reward), wins of before this too
//   hero.won             [ids] what you chose. One choice for each win, never the same one twice
export const PRIZES = Object.keys(WON_BY).map(Number);
export const leftOf = h => PRIZES.filter(id => !h?.won?.includes(id)); // what you can still choose
export function waiting(h) { // how many choices wait for you now
  let n = 0; for (const by of new Set(Object.values(WON_BY))) { const all = PRIZES.filter(id => WON_BY[id] === by), had = all.filter(id => h?.won?.includes(id)).length; n += Math.max(0, Math.min(all.length, h?.bosses?.[by] | 0) - had); }
  return n;
}
export const mayTake = (h, id) => Number.isInteger(id) && Object.hasOwn(WON_BY, id) && !h?.won?.includes(id) && waiting({ ...h, bosses: { [WON_BY[id]]: h?.bosses?.[WON_BY[id]] } }) > 0;
export function takePrize(h, id) {
  if (!Number.isInteger(id) || !Object.hasOwn(WON_BY, id)) no();
  if (!mayTake(h, id)) no('locked'); // no win that is still free, or you have it already
  h.won = [...(h.won || []), id];
}
// Somebody came along by itself. It has nothing to do with the hero's story.
export function befriended(h) { h.friends = (h.friends || 0) + 1; }
