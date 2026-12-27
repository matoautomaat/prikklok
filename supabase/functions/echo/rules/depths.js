// WOLKENTUIN, the Lantern Deep: the endless rooms behind the door in the sky castle, fought in real time. This file says what stands in which
// room, which boons there are, what a room is worth and what is kept. The service and the phone read the same file; nothing here has a clock.
// The room itself (floor, pillars) and what a boon does while you fight: combat/profile_depths.js. The picture: echo/depths/.
//
//   p.depths = { best, rooms, gifts, run }      run = { id, seed, base, floor, room, hp, boons, pick, got, fight }
//   A run stays where it is after every room: go home, come back tomorrow or next month. What a room gave is in your bag at once.
//   Losing ends the run and takes nothing. No luck in what you get: a room of a floor always gives the same, a set depth gives one fixed gift, once.
import { heroOf, statsOf, gain } from './hero.js';
import { BY_ID } from './species.js';
import { hash, rng, shuffle } from './rand.js';
import { carry, newDepths } from './hunt.js';
export { isRoom, newDepths, showDepths } from './hunt.js';

const no = code => { throw Object.assign(new Error(code), { code }); };
export const BOSSES = ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle'], EVERY = 5; // every fifth floor ends with one of them, small
export const roomsOf = floor => floor % EVERY === 0 ? 3 : 3 + (floor % 2 ? 0 : 1) + (floor > 10 ? 1 : 0); // 3 to 5
export const LAYOUTS = 6; // how the pillars stand: profile_depths.js. The last one is the big room of a boss
export const KEEP = 3 * 864e5; // so long the service waits for the end of a room: the phone keeps the recording until it has a line

// Who stands together. The first two of a line are there from the start; deeper more of the line comes along.
export const MIXES = [
  { id: 'spark', name: ['Sparks', '火花'], who: ['vonkel', 'vonkel', 'vliero', 'theepo'] },
  { id: 'moss', name: ['Moss and leaf', '苔与叶'], who: ['mosso', 'bambas', 'lotil', 'bambas'] },
  { id: 'tide', name: ['High water', '涨潮'], who: ['porsela', 'zijdra', 'kwaki', 'porsela'] },
  { id: 'kiln', name: ['The kiln', '窑火'], who: ['porsela', 'theepo', 'vonkel', 'theepo'] },
  { id: 'kites', name: ['Kites', '风筝'], who: ['vliero', 'bambas', 'vliero', 'tingel'] },
  { id: 'roof', name: ['Roof tiles', '屋瓦'], who: ['dakko', 'vliero', 'zegella', 'oeli'], from: 3 },
  { id: 'drum', name: ['Drum and bell', '鼓与铃'], who: ['trommo', 'tingel', 'trommo', 'lampio'], from: 3 },
  { id: 'paper', name: ['Paper and ink', '纸与墨'], who: ['snippo', 'inkra', 'snippo', 'oeli'], from: 4 },
  { id: 'stone', name: ['Old stone', '老石头'], who: ['geodor', 'zegella', 'dakko', 'lotil'], from: 4 },
  { id: 'dusk', name: ['Dusk', '薄暮'], who: ['lumi', 'inkra', 'oeli', 'lumi'], from: 6 },
  { id: 'pond', name: ['The pond', '池塘'], who: ['kwaki', 'lampio', 'lotil', 'zijdra'], from: 6 },
];
// Where they stand, seen from the door you come in by (that is at z = +6).
const SPOTS = [[0, -2.2], [-3.4, -3.8], [3.4, -3.8], [0, -5.8]];
const round = (v, n = 1000) => Math.round(v * n) / n;

export const levelOf = (floor, base) => Math.min(60, Math.max(1, Math.round(base * .5 + floor * 1.5)));
export const toughness = floor => { const n = floor - 1; return round(Math.min(7, .72 + .055 * n + .0035 * n * n)); }; // how much life they have, next to one of the same level outside
export const fierceness = floor => { const n = floor - 1; return round(1 + .07 * n + .038 * n * n); }; // and how much harder they hit (steeper since blows charge the spells and the charges go along from room to room: who never dodges ends about floor 9). It has no end, so in the end it is too much for everybody
// Which room this is: always the same for the same seed. -> { floor, room, rooms, boss, mix, layout, seed, level, foes }
export function roomAt({ seed, base, floor, room }) {
  const s = hash(`${seed}.${floor}.${room}`), R = rng(s), rooms = roomsOf(floor), last = floor % EVERY === 0 && room === rooms - 1, level = levelOf(floor, base), life = toughness(floor);
  if (last) {
    const boss = BOSSES[(floor / EVERY - 1) % BOSSES.length];
    return { floor, room, rooms, boss, mix: null, layout: LAYOUTS - 1, seed: s, level, foes: [{ id: boss, species: boss, boss, family: BY_ID[boss].family, stage: 1, level, x: 0, z: -4.5, life: round(Math.min(3, .22 + .012 * floor + .0007 * floor * floor)) }] };
  }
  const list = MIXES.filter(m => floor >= (m.from || 1)), mix = list[Math.floor(R() * list.length)];
  const n = floor === 1 ? room === 0 ? 1 : 2 : floor < 4 ? 2 : floor < 8 ? (R() < .5 ? 2 : 3) : R() < .4 ? 3 : 4;
  const foes = mix.who.slice(0, n).map((species, i) => ({ id: `d${floor}-${room}-${i}`, species, family: BY_ID[species].family, stage: floor > 7 && i === 0 ? 1 : 0, level, x: SPOTS[i][0], z: SPOTS[i][1], life }));
  return { floor, room, rooms, boss: null, mix: mix.id, layout: Math.floor(R() * (LAYOUTS - 1)), seed: s, level, foes };
}

// ---- boons: for this run only. `most`: so often you can take it. stats: added to what you are; the others are read in combat/profile_depths.js.
export const BOONS = [
  { id: 'edge', most: 5, icon: 'duel', name: ['Whetstone', '磨刀石'], text: ['Every blow is 15% stronger.', '每次攻击威力提高15%。'], stats: { attack: .15 } },
  { id: 'haste', most: 3, icon: 'wind', name: ['Quick hands', '快手'], text: ['You strike 12% faster.', '出招速度加快12%。'], stats: { attackSpeed: .12 } },
  { id: 'eye', most: 3, icon: 'eye', name: ['Sharp eye', '锐眼'], text: ['10% more chance of a critical hit.', '暴击率提高10%。'], stats: { crit: .1 } },
  { id: 'weight', most: 3, icon: 'star', name: ['Heavy hand', '重手'], text: ['Critical hits do 40% more.', '暴击伤害提高40%。'], stats: { critDamage: .4 } },
  { id: 'spell', most: 3, icon: 'sparkle', name: ['Bright lantern', '明灯'], text: ['Your spells are 20% stronger.', '技能伤害提高20%。'], stats: { elemental: .2 } },
  { id: 'calm', most: 2, icon: 'moon', name: ['Calm mind', '静心'], text: ['Your spells charge faster.', '技能充能加快。'], stats: { cdr: .2 } },
  { id: 'hide', most: 4, icon: 'shield', name: ['Padded coat', '厚棉衣'], text: ['You take 8% less damage.', '受到的伤害减少8%。'], stats: { defence: .08 } },
  { id: 'feet', most: 2, icon: 'boot', name: ['Light feet', '轻足'], text: ['You run 7% faster.', '移动速度加快7%。'], stats: { speed: .07 } },
  { id: 'heart', most: 4, icon: 'heart', name: ['Big heart', '大心脏'], text: ['25 more life, also right now.', '生命上限增加25，立即生效。'], stats: { hp: 25 } },
  { id: 'sip', most: 2, icon: 'leaf', name: ['Dew', '露水'], text: ['Your hits give a little life back.', '命中时恢复少量生命。'], stats: { leech: .03 } },
  { id: 'soup', most: 99, icon: 'dumpling', name: ['Bowl of soup', '一碗热汤'], text: ['Get half of your life back now.', '立即恢复一半生命。'], now: .5 },
  { id: 'twice', most: 1, icon: 'wind', name: ['Second step', '第二步'], text: ['You can dodge twice in a row.', '可以连续闪避两次。'] },
  { id: 'ember', most: 2, icon: 'flame', name: ['Ember step', '余烬步'], text: ['Your dodge leaves fire behind.', '闪避后在原地留下火焰。'] },
  { id: 'thread', most: 1, icon: 'heart', name: ['Close call', '擦肩'], text: ['A dodge at the last moment gives 8 life.', '极限闪避时恢复8点生命。'] },
  { id: 'spark', most: 2, icon: 'bolt', name: ['Third drum', '第三鼓'], text: ['Every third blow calls lightning.', '每第三击召来闪电。'] },
  { id: 'frost', most: 1, icon: 'snow', name: ['Cold skin', '寒肤'], text: ['Who hurts you freezes for a moment, but never a giant.', '伤到你的对手会被短暂冻住，巨兽除外。'] },
  { id: 'burst', most: 2, icon: 'flame', name: ['Firecracker', '爆竹'], text: ['Who falls bursts and hits the others.', '倒下的对手会炸开，波及其他对手。'] },
  { id: 'lungs', most: 1, icon: 'moon', name: ['Lit wick', '点亮的灯芯'], text: ['Spells start charged, an ultimate half full.', '每个房间开始时技能已充满，终极技能充一半。'] },
  { id: 'gulp', most: 2, icon: 'leaf', name: ['Fresh oil', '新添灯油'], text: ['Every one that falls charges your spells.', '每击倒一个对手，为技能充能。'] },
  { id: 'paper', most: 3, icon: 'shield', name: ['Paper armour', '纸甲'], text: ['Begin every room with a shield of 15.', '每个房间开始时获得15点护盾。'] },
  { id: 'last', most: 1, icon: 'flame', name: ['Last candle', '残烛'], text: ['With little life left you hit 40% harder.', '生命不多时，攻击威力提高40%。'] },
  { id: 'rest', most: 2, icon: 'home', name: ['Warm cushion', '暖垫'], text: ['Rest better: 10% more life after every room.', '每个房间后多恢复10%生命。'] },
];
export const BOON = Object.fromEntries(BOONS.map(b => [b.id, b]));
const count = (boons, id) => boons.reduce((n, b) => n + (b === id), 0);
const CAP = { crit: .9, cdr: .4, speed: 1.4, leech: .18, defence: .7 };
export function strengthOf(stats, boons, floor = 1) {
  const s = { ...stats };
  for (const id of boons) for (const [k, v] of Object.entries(BOON[id]?.stats || {})) s[k] = round((s[k] || 0) + v);
  for (const k in CAP) s[k] = Math.min(CAP[k], s[k]);
  if (floor > 1) s.defence = round(1 - (1 - s.defence) * fierceness(floor));
  return s;
}
// Three different ones to choose from, never one you cannot take any more. Hurt badly: the soup is one of them.
export function choicesOf(run, hurt = false) {
  const list = shuffle(rng(hash(`${run.seed}.pick.${run.floor}.${run.room}`)), BOONS.filter(b => b.id !== 'soup' && count(run.boons, b.id) < b.most).map(b => b.id));
  return hurt || list.length < 3 ? [...list.slice(0, 2), 'soup'] : list.slice(0, 3);
}

// ---- what it is worth
export const HEAL = { room: .08, floor: .25, cushion: .1 };
export const worthOf = r => r.boss ? { dust: 4 + Math.min(6, Math.floor(r.floor / 5)), crystals: 5, xp: 60 + r.level * 3 } : { dust: 1 + Math.min(3, Math.floor((r.floor - 1) / 4)), crystals: 1, xp: 14 + r.level };
export const GIFTS = { // the first time you finish this floor
  3: { stones: { reed: 6 } }, 5: { lanterns: { jade: 3 } }, 8: { dust: 12 }, 10: { lanterns: { gold: 2 } }, 15: { dust: 25 }, 20: { lanterns: { sky: 1 } }, 25: { dust: 40 }, 30: { lanterns: { gold: 4 } }, 40: { dust: 60 }, 50: { lanterns: { sky: 2 } },
};
export const nextGift = d => Object.keys(GIFTS).map(Number).find(f => !d?.gifts?.includes(f)) ?? null;

// ---- the state of a player. An old save has none of it.
// newDepths, showDepths and isRoom stand in hunt.js: this file is only fetched by who goes in (the first picture has a fixed number of scripts)

// open: go in (a new run, or the one that waits) · room: the ticket of the room you stand before · boon: { id } · stop: end this run yourself
export async function goDeep(x, engine) {
  const { p, now, args: { op } } = x, d = p.depths ??= newDepths(), hero = p.hero ??= heroOf(p);
  if (!engine?.room) no('locked');
  x.part('depths');
  if (op === 'open') { d.run ??= begin(x, hero); return {}; }
  const run = d.run; if (!run) no('gone');
  if (op === 'stop') { d.run = null; return {}; }
  if (op === 'boon') {
    if (!run.pick) no('gone');
    if (typeof x.args.id !== 'string' || !run.pick.includes(x.args.id)) no('bad');
    const max = lifeOf(hero, run), b = BOON[x.args.id]; run.pick = null; run.boons.push(b.id);
    if (b.stats?.hp) run.hp += b.stats.hp;
    run.hp = Math.min(lifeOf(hero, run), Math.round(run.hp + (b.now || 0) * max));
    return {};
  }
  if (op !== 'room') no('bad');
  if (run.pick) no('bad');
  if (x.args.version !== engine.version || !Number.isSafeInteger(x.args.map)) no('old');
  const r = roomAt(run), stats = strengthOf(statsOf(hero), run.boons, run.floor), hp = Math.max(1, Math.min(run.hp, stats.hp));
  const same = JSON.stringify([engine.version, x.args.map, stats, run.boons, p.charge?.id || '']);
  if (!run.fight || run.fight.same !== same) run.fight = { id: `deep-${run.id}-${run.floor}-${run.room}-${now.toString(36)}`, at: now, same, version: engine.version, map: x.args.map, stats, hp, from: p.charge?.id || '', charge: p.charge?.v || {} };
  return { hunt: run.fight.id, setup: engine.room(ticketOf(run)) };
}
const lifeOf = (hero, run) => strengthOf(statsOf(hero), run.boons).hp;
function begin(x, hero) {
  const seed = Math.floor(x.roll() * 4294967296) >>> 0, run = { id: seed.toString(36), seed, base: hero.level, floor: 1, room: 0, boons: [], pick: null, got: { dust: 0, crystals: 0, rooms: 0 }, at: x.now, fight: null };
  run.hp = lifeOf(hero, run); return run;
}
const ticketOf = run => ({ version: run.fight.version, map: run.fight.map, stats: run.fight.stats, hp: run.fight.hp, charge: run.fight.charge, boons: run.boons, room: roomAt(run) });

// The end of a room: played again from the recording, then paid.
export async function endRoom(x, engine, { gather }) {
  const { p, now, args: { hunt } } = x, d = p.depths, run = d?.run, f = run?.fight;
  if (!engine?.room) no('locked');
  if (!f || f.id !== hunt) no('gone');
  x.part('depths');
  if (x.args.retreat === true) return { hunt, won: false, how: 'left' };
  if (f.version !== engine.version) { run.fight = null; return { hunt, won: false, how: 'old' }; } // begun before an update: the same room once more, nothing lost
  if (now - f.at > KEEP) no('gone');
  const tape = gather(f, x.args, now); if (typeof tape !== 'string') return { hunt, ...tape };
  const r = roomAt(run), was = await engine.endRoom(ticketOf(run), tape, engine.practice ? Infinity : 60 + Math.floor((now - f.at) * .06));
  delete f.parts; delete f.sent; if (was.result) carry(x, hunt, f.from ?? '', was.charge); // the charges go along to the next room, and out of the door
  if (was.result === 'escape' || !was.result) return { hunt, won: false, how: 'left' };
  const out = { hunt, won: was.result === 'win', how: was.result, floor: run.floor, room: run.room };
  if (!out.won) { out.end = { ...run.got, floor: run.floor, best: d.best }; d.run = null; return out; }
  const hero = p.hero ??= heroOf(p), w = worthOf(r);
  Object.assign(out, gain(hero, w.xp)); out.heroXP = w.xp; hero.dust += w.dust; x.part('hero');
  out.got = { ...x.give({ crystals: w.crystals }), dust: w.dust };
  d.rooms++; run.got.rooms++; run.got.dust += w.dust; run.got.crystals += w.crystals;
  const max = lifeOf(hero, run), done = run.room + 1 >= r.rooms;
  run.hp = Math.min(max, Math.round(was.hp + max * ((done ? HEAL.floor : HEAL.room) + HEAL.cushion * count(run.boons, 'rest'))));
  run.pick = choicesOf(run, run.hp < max * .5); run.fight = null;
  if (done) {
    out.done = run.floor;
    if (run.floor > d.best) d.best = run.floor;
    const gift = GIFTS[run.floor];
    if (gift && !d.gifts.includes(run.floor)) { d.gifts.push(run.floor); if (gift.dust) hero.dust += gift.dust; out.gift = { floor: run.floor, ...x.give(gift), ...(gift.dust ? { dust: gift.dust } : {}) }; }
    run.floor++; run.room = 0;
  } else run.room++;
  return out;
}
