// ECHO ISLES: every creature there is, as data. The phone and the server read the
// same file. A new species is a new entry here, a drawing in art/sky/beasts and its
// pack in web/sky/assets/beasts: no other code has to know about it.
//
// Pure data: no three.js, no DOM, so the server can use it too.
import { DEMON_KINDS, FOE_KINDS, GIANT_KINDS } from './giants.js';

// A family is strong against the one it `beats` (x 1.25) and weak against the one
// that beats it (x 0.8). Dusk stands outside the circle.
export const FAMILIES = {
  ember: { name: ['Fire', '火'], beats: 'bloom', color: '#f2793a', deep: '#a63f1c' },
  bloom: { name: ['Bloom', '木'], beats: 'stone', color: '#7cc257', deep: '#3f7a35' },
  stone: { name: ['Stone', '石'], beats: 'storm', color: '#a98be0', deep: '#5d4a94' },
  storm: { name: ['Storm', '风'], beats: 'tide', color: '#f4cf57', deep: '#9a7420' },
  tide: { name: ['Water', '水'], beats: 'ember', color: '#4fb4dc', deep: '#22688f' },
  dusk: { name: ['Dusk', '暮'], beats: null, color: '#6f78d8', deep: '#33377f' },
};

export const ROLES = {
  attacker: { name: ['Attacker', '攻击'] },
  guardian: { name: ['Protector', '守护'] },
  support: { name: ['Helper', '辅助'] },
};

// how often you meet one, and how easily it trusts you
export const RARITY = {
  common: { name: ['Common', '常见'], weight: 100, trust: 0.55, note: 0.15 },
  uncommon: { name: ['Special', '少见'], weight: 42, trust: 0.4, note: 0.15 },
  rare: { name: ['Rare', '稀有'], weight: 12, trust: 0.25, note: 0.15 },
  mythic: { name: ['Legendary', '传说'], weight: 3, trust: 0.15, note: 0.13 },
};

// A temper is a small difference in the numbers and a big one in how it behaves.
// near: how close you can come before it reacts, in metres; bold < 0 steps back, > 0 comes to look.
export const TEMPERS = {
  brave: { name: ['Brave', '勇敢'], stat: 'power', near: 5, bold: 0.6 },
  calm: { name: ['Calm', '沉稳'], stat: 'health', near: 4, bold: 0.1 },
  playful: { name: ['Playful', '顽皮'], stat: 'speed', near: 7, bold: 1 },
  proud: { name: ['Proud', '骄傲'], stat: 'defense', near: 6, bold: 0 },
  shy: { name: ['Shy', '害羞'], stat: 'speed', near: 9, bold: -0.8 },
};

// what a special does. kind: see battle.js. power: in parts of a normal hit
export const ABILITIES = {
  wickdash: { name: ['Flame Dash', '焰冲'], kind: 'strike', power: 1.9, note: ['Shoots like a flame through one opponent.', '化作火焰冲过一名对手。'] },
  steambath: { name: ['Warm Tea', '暖茶'], kind: 'heal_all', power: 1.56, note: ['Warm steam heals the whole team.', '温热的蒸汽治疗全队。'] },
  porcelain: { name: ['Porcelain Shield', '瓷盾'], kind: 'shield_all', power: 1.47, note: ['A blue and white shield for the whole team.', '青花护盾保护全队。'] },
  silkrain: { name: ['Silk Rain', '绸雨'], kind: 'heal_one', power: 3.06, note: ['Heals whoever is hurt most and sets them free.', '治疗伤得最重的伙伴。'] },
  bamboostorm: { name: ['Bamboo Kicks', '竹影连踢'], kind: 'flurry', power: 0.6, hits: 4, note: ['Four fast kicks, each on another one.', '四次快踢，踢向不同对手。'] },
  gardenwall: { name: ['Wall of Moss', '苔墙'], kind: 'guard', power: 2.52, note: ['Takes all blows for a while and heals.', '一段时间内替队友承受攻击并恢复。'] },
  kitedive: { name: ['Kite Dive', '鸢坠'], kind: 'strike', power: 1.74, haste: 0.25, note: ['Dives at one opponent and gets faster.', '俯冲攻击，然后速度提升。'] },
  chimesong: { name: ['Bell Song', '风铃曲'], kind: 'haste_all', power: 0.34, note: ['The whole team strikes faster for a while.', '全队攻击速度提升。'] },
  rooftile: { name: ['Roof Tiles', '玉瓦阵'], kind: 'guard', power: 2.53, thorns: 0.35, note: ['Takes blows and bounces some of them back.', '承受攻击并反弹部分伤害。'] },
  geoderam: { name: ['Crystal Bash', '晶角冲撞'], kind: 'strike', power: 1.33, stun: 1.6, note: ['A heavy bash that stuns for a moment. It does not hold a giant.', '沉重一撞，令对手短暂眩晕，但定不住巨兽。'] },
  skydrum: { name: ['Sky Drum', '天鼓'], kind: 'strike', power: 1.45, stun: 1.2, note: ['A drum roll that speeds up and stuns for a moment. It does not hold a giant.', '鼓点越来越快，令对手短暂眩晕，但定不住巨兽。'] },
  lanternhop: { name: ['Lantern Light', '灯火'], kind: 'charge_all', power: 21, note: ['Charges the power of the whole team.', '为全队充能。'] },
  inkstroke: { name: ['Ink Stroke', '墨痕'], kind: 'wave', power: 0.89, note: ['One brush stroke that hits all opponents.', '一笔挥出，击中所有对手。'] },
};

// Each species:
//   stages  young and grown: name, base numbers (what they are at level 1 grows with the level),
//           size: how high the back or the body is, in metres; r: how wide it is on the ground
//   rig     which skeleton and gait beasts.js gives it: 'quad' | 'hopper' | 'bird' | 'crab' | 'float' | 'flyer' | 'serpent' | 'slide'
//   homes   where it lives (areas of the world) and how gladly; times and weather in which it shows itself more
//   sure    when and where one of them is there for certain (rarity is knowing where and when, never bad luck)
//   wild    1: whoever walks about in the wild is a grown one
//   grows   at which level it can become the grown form, and how many shards of its family that takes
const S = (id, family, role, rarity, rig, ability, stages, more) => ({ id, family, role, rarity, rig, ability, grows: { level: 10, shards: 18 }, times: {}, weather: {}, ...more, stages });
const st = (nl, zh, health, power, defense, speed, size, r) => ({ name: [nl, zh], base: { health, power, defense, speed }, size, r });

export const SPECIES = [
  S('vonkel', 'ember', 'attacker', 'common', 'quad', 'wickdash',
    [st('Vonkel', '烛鼬', 81, 51, 41, 63, 0.42, 0.3), st('Vlamaran', '焰貂', 118, 75, 59, 85, 0.85, 0.5)],
    { homes: { meadow: 1, ember: 3 }, times: { dusk: 1.6, night: 1.3 }, note: ['Its tail is a candle wick. When it is happy, the flame burns higher.', '尾巴是一根烛芯，开心时火焰会更高。'] }),
  S('theepo', 'ember', 'support', 'uncommon', 'bird', 'steambath',
    [st('Theepo', '铜壶鹑', 97, 48, 48, 51, 0.45, 0.32), st('Theepauw', '蒸云孔雀', 144, 72, 69, 68, 1.15, 0.55)],
    { homes: { ember: 2, meadow: 0.4 }, times: { morning: 1.8 }, note: ['Whistles every morning when it is warm enough.', '每天早上热起来时会鸣笛。'] }),
  S('porsela', 'tide', 'guardian', 'common', 'crab', 'porcelain',
    [st('Porsela', '瓷蟹', 106, 49, 57, 41, 0.5, 0.42), st('Porselon', '塔瓷蟹', 161, 73, 84, 53, 1.2, 0.8)],
    { homes: { falls: 3, meadow: 0.5 }, weather: { rain: 1.8 }, note: ['Picks its vase with care and polishes it every day.', '会精心挑选瓷罐，每天擦得发亮。'] }),
  S('zijdra', 'tide', 'support', 'uncommon', 'float', 'silkrain',
    [st('Zijdra', '绸鳐', 93, 49, 46, 59, 0.35, 0.45), st('Zijdewaal', '云绸鳐', 137, 70, 65, 80, 0.7, 1)],
    { homes: { falls: 2, crags: 0.6, moon: 0.8 }, weather: { rain: 2, mist: 1.4 }, note: ['Floats along with whoever sings softly.', '会跟着轻声唱歌的人飘。'] }),
  S('bambas', 'bloom', 'attacker', 'common', 'hopper', 'bamboostorm',
    [st('Bambas', '竹兔', 82, 51, 41, 68, 0.5, 0.28), st('Bambazar', '劲竹兔', 119, 73, 59, 95, 1.15, 0.45)],
    { homes: { meadow: 3, grove: 0.8 }, times: { morning: 1.5, noon: 1.2 }, note: ['Its ears rustle when someone comes near.', '有人靠近时，竹叶耳朵会沙沙响。'] }),
  S('mosso', 'bloom', 'guardian', 'common', 'quad', 'gardenwall',
    [st('Mosso', '苔熊', 123, 54, 57, 37, 0.55, 0.42), st('Mosberg', '山苔熊', 186, 79, 84, 48, 1.35, 0.95)],
    { homes: { meadow: 1.4, grove: 2.4 }, times: { noon: 1.4 }, note: ['Sleeps so long that flowers grow on it.', '睡得太久，背上长出了花。'] }),
  S('vliero', 'storm', 'attacker', 'common', 'flyer', 'kitedive',
    [st('Vliero', '鸢燕', 75, 49, 38, 73, 0.35, 0.4), st('Vliegaard', '雷鸢', 111, 72, 55, 101, 0.75, 0.95)],
    { homes: { crags: 3, meadow: 0.8 }, weather: { breeze: 2, storm: 2.2 }, note: ['Flies higher when the wind sings louder.', '风越大，飞得越高。'] }),
  S('tingel', 'storm', 'support', 'uncommon', 'quad', 'chimesong',
    [st('Tingel', '铃鹿', 104, 54, 48, 60, 0.75, 0.3), st('Tingelaar', '檐铃鹿', 154, 79, 69, 81, 1.45, 0.5)],
    { homes: { grove: 1.6, crags: 0.8, falls: 0.5 }, weather: { breeze: 1.8, mist: 1.3 }, note: ['You always hear it before you see it.', '总是先听见铃声，才看见它。'] }),
  S('dakko', 'stone', 'guardian', 'uncommon', 'quad', 'rooftile',
    [st('Dakko', '瓦鲮', 104, 51, 60, 40, 0.5, 0.42), st('Dakkoning', '玉殿鲮', 159, 76, 88, 51, 1.1, 0.95)],
    { homes: { ember: 1.4, crags: 1 }, times: { night: 1.4 }, note: ['Rolls up into a little roof when it rains.', '下雨时会卷成一个小屋顶。'] }),
  S('geodor', 'stone', 'attacker', 'uncommon', 'quad', 'geoderam',
    [st('Geodor', '晶羊', 92, 55, 49, 50, 0.65, 0.36), st('Geodram', '晶角山羊', 138, 82, 71, 64, 1.35, 0.65)],
    { homes: { crags: 2 }, times: { dusk: 1.3 }, note: ['Every year a new color grows in its horns.', '角里的水晶每年长出新颜色。'] }),
  S('lumi', 'dusk', 'support', 'rare', 'hopper', 'lanternhop',
    [st('Lumi', '灯跳鼠', 92, 53, 45, 71, 0.45, 0.24), st('Lumina', '月灯鼠', 136, 78, 64, 97, 0.95, 0.4)],
    { homes: { grove: 1.6, moon: 6 }, times: { night: 3, dusk: 1.8, morning: 0.3, noon: 0.2 }, sure: [{ area: 'grove', phase: 'night' }], grows: { level: 12, shards: 22 }, note: ['Lights her lantern for whoever is lost.', '会为迷路的人点亮小灯。'] }),
  S('inkra', 'dusk', 'attacker', 'mythic', 'serpent', 'inkstroke',
    [st('Inkra', '墨螭', 80, 52, 43, 66, 0.5, 0.35), st('Inkarion', '云墨龙', 119, 76, 61, 87, 1.1, 0.9)],
    { homes: { moon: 3, crags: 0.3, falls: 0.2 }, weather: { mist: 3 }, times: { night: 1.8 }, sure: [{ area: 'moon', weather: 'mist' }, { area: 'falls', phase: 'night', weather: 'mist' }], grows: { level: 14, shards: 26 }, note: ['Nobody knows who drew it.', '没有人知道是谁画了它。'] }),
  // made here, from nothing: art/sky/beasts/_raw.py
  S('kwaki', 'tide', 'support', 'uncommon', 'quad', 'steambath',
    [st('Kwaki', '碗蛙', 95, 50, 47, 50, 0.5, 0.32), st('Kwakketel', '壶蛙', 141, 74, 68, 66, 1.05, 0.68)],
    { homes: { falls: 2, meadow: 1, grove: 0.6 }, weather: { rain: 2.2, mist: 1.3 }, note: ['There is always a little warm tea left in its bowl.', '他的碗里总还有一点热茶。'] }),
  S('zegella', 'stone', 'guardian', 'uncommon', 'slide', 'rooftile',
    [st('Zegella', '玉印蜗', 107, 51, 58, 40, 0.5, 0.36), st('Pagodella', '玉塔蜗', 164, 76, 85, 51, 1.15, 0.72)],
    { homes: { grove: 1.4, crags: 1, ember: 0.5 }, times: { morning: 1.6 }, weather: { rain: 2, mist: 1.6 }, note: ['Where she has been, there is a little red stamp.', '她走过的地方，会留下一枚小红印。'] }),
  S('lotil', 'bloom', 'guardian', 'uncommon', 'quad', 'gardenwall',
    [st('Lotil', '荷叶龟', 124, 55, 58, 38, 0.55, 0.36), st('Vijveron', '荷塘龟', 184, 80, 86, 49, 0.95, 0.95)],
    { homes: { meadow: 1, falls: 1.6, grove: 1.2 }, times: { morning: 1.6, noon: 1.2 }, weather: { rain: 1.8 }, note: ['In the rain it stays dry under its own leaf.', '下雨时，躲在自己的荷叶下就不会湿。'] }),
  S('snippo', 'ember', 'attacker', 'uncommon', 'quad', 'wickdash',
    [st('Snippo', '纸狮', 82, 52, 43, 60, 0.5, 0.34), st('Snipperleeuw', '焰狮', 120, 76, 62, 81, 1.05, 0.62)],
    { homes: { ember: 1.6, meadow: 0.7, crags: 0.5 }, times: { dusk: 1.6, morning: 1.3 }, weather: { breeze: 1.4, rain: 0.3 }, note: ['Folded from red paper. At the first drum it starts to dance.', '用红纸折成，鼓声一响就会跳舞。'] }),
  S('trommo', 'storm', 'attacker', 'uncommon', 'quad', 'skydrum',
    [st('Trommo', '鼓獾', 90, 53, 46, 55, 0.6, 0.3), st('Trommelgrom', '雷鼓獾', 134, 79, 67, 73, 1.4, 0.72)],
    { homes: { crags: 1.6, grove: 1, moon: 0.5 }, times: { dusk: 1.5, night: 1.3 }, weather: { storm: 2.4, rain: 1.3 }, note: ['When it thunders far away, it drums back.', '远处打雷时，他会敲鼓回应。'] }),
  S('oeli', 'dusk', 'support', 'rare', 'bird', 'lanternhop',
    [st('Oeli', '扇鸮', 95, 54, 47, 67, 0.5, 0.3), st('Waaieroel', '月扇鸮', 140, 78, 65, 92, 1.15, 0.48)],
    { homes: { grove: 1.6, moon: 4, crags: 0.6 }, times: { night: 3.4, dusk: 2, morning: 0.2, noon: 0.1 }, grows: { level: 12, shards: 22 }, note: ['Opens her wings, and it is night.', '翅膀一展开，夜色就来了。'] }),
  S('lampio', 'tide', 'support', 'rare', 'serpent', 'lanternhop',
    [st('Lampio', '灯笼鲤', 96, 54, 47, 65, 0.55, 0.36), st('Karpion', '鱼灯鲤', 141, 79, 67, 88, 1.0, 0.8)],
    { homes: { falls: 1.6, moon: 1, meadow: 0.5 }, times: { dusk: 2, night: 1.8, noon: 0.4 }, note: ['It swims through the air. Its little light never goes out.', '它在空中游来游去，肚子里的灯从不熄灭。'] }),
  // Only on the Rime Flats of Ebbstone Coast, and there always grown (`wild`): one of the difficult ones (hero.js isHard).
  S('sleet', 'storm', 'attacker', 'uncommon', 'bird', 'kitedive',
    [st('Rimelet', '霜雏', 83, 51, 42, 60, 0.86, 0.3), st('Sleet Crane', '霰鹤', 120, 75, 60, 82, 2.3, 0.6)],
    { homes: { rime: 3 }, wild: 1, times: { morning: 1.3 }, weather: { mist: 1.4 }, note: ['Its wings are ice. When they open, you hear a hundred little windows.', '翅膀是冰做的，一张开，就像一百扇小窗在响。'] }),
];

export const BY_ID = Object.fromEntries(SPECIES.map(s => [s.id, s]));
for (const g of [...GIANT_KINDS, ...DEMON_KINDS, ...FOE_KINDS]) Object.defineProperty(BY_ID, g.id, { value: g }); // the giants can be looked up here too, but whoever goes through the list does not meet them
export const isFoe = id => !!BY_ID[id]?.foe; // THE HERD: only to fight, never a friend, never in the book
// Colours: 'plain' as drawn; the others are only another tint of the same creature, never stronger.
export const HUES = { plain: { weight: 100 }, dawn: { name: ['Dawn', '晨曦'], weight: 4 }, jade: { name: ['Jade', '碧玉'], weight: 3 }, moon: { name: ['Moonlight', '月光'], weight: 1.5 } };
export const MAX_LEVEL = 30;
