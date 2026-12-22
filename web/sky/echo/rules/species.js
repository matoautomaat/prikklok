// ECHO ISLES: every creature there is, as data. The phone and the server read the
// same file. A new species is a new entry here, a drawing in art/sky/beasts and its
// pack in web/sky/assets/beasts: no other code has to know about it.
//
// Pure data: no three.js, no DOM, so the server can use it too.

// A family is strong against the one it `beats` (x 1.25) and weak against the one
// that beats it (x 0.8). Dusk stands outside the circle.
export const FAMILIES = {
  ember: { name: ['Vuur', '火'], beats: 'bloom', color: '#f2793a', deep: '#a63f1c' },
  bloom: { name: ['Bloei', '木'], beats: 'stone', color: '#7cc257', deep: '#3f7a35' },
  stone: { name: ['Steen', '石'], beats: 'storm', color: '#a98be0', deep: '#5d4a94' },
  storm: { name: ['Storm', '风'], beats: 'tide', color: '#f4cf57', deep: '#9a7420' },
  tide: { name: ['Water', '水'], beats: 'ember', color: '#4fb4dc', deep: '#22688f' },
  dusk: { name: ['Schemer', '暮'], beats: null, color: '#6f78d8', deep: '#33377f' },
};

export const ROLES = {
  attacker: { name: ['Aanvaller', '攻击'] },
  guardian: { name: ['Beschermer', '守护'] },
  support: { name: ['Helper', '辅助'] },
};

// how often you meet one, and how easily it trusts you
export const RARITY = {
  common: { name: ['Gewoon', '常见'], weight: 100, trust: 0.55, note: 0.15 },
  uncommon: { name: ['Bijzonder', '少见'], weight: 42, trust: 0.4, note: 0.15 },
  rare: { name: ['Zeldzaam', '稀有'], weight: 12, trust: 0.25, note: 0.15 },
  mythic: { name: ['Legendarisch', '传说'], weight: 3, trust: 0.15, note: 0.13 },
};

// A temper is a small difference in the numbers and a big one in how it behaves.
// near: how close you can come before it reacts, in metres; bold < 0 steps back, > 0 comes to look.
export const TEMPERS = {
  brave: { name: ['Dapper', '勇敢'], stat: 'power', near: 5, bold: 0.6 },
  calm: { name: ['Rustig', '沉稳'], stat: 'health', near: 4, bold: 0.1 },
  playful: { name: ['Speels', '顽皮'], stat: 'speed', near: 7, bold: 1 },
  proud: { name: ['Trots', '骄傲'], stat: 'defense', near: 6, bold: 0 },
  shy: { name: ['Verlegen', '害羞'], stat: 'speed', near: 9, bold: -0.8 },
};

// what a special does. kind: see battle.js. power: in parts of a normal hit
export const ABILITIES = {
  wickdash: { name: ['Vlamspurt', '焰冲'], kind: 'strike', power: 2.6, note: ['Schiet als een vlam door één tegenstander.', '化作火焰冲过一名对手。'] },
  steambath: { name: ['Warme thee', '暖茶'], kind: 'heal_all', power: 1.5, note: ['Warme stoom geneest het hele team.', '温热的蒸汽治疗全队。'] },
  porcelain: { name: ['Porseleinen schild', '瓷盾'], kind: 'shield_all', power: 1.4, note: ['Een blauw-wit schild voor het hele team.', '青花护盾保护全队。'] },
  silkrain: { name: ['Zijderegen', '绸雨'], kind: 'heal_one', power: 3, note: ['Geneest wie het meest gewond is en maakt vrij.', '治疗伤得最重的伙伴。'] },
  bamboostorm: { name: ['Bamboekicks', '竹影连踢'], kind: 'flurry', power: 0.8, hits: 4, note: ['Vier snelle trappen, telkens op een ander.', '四次快踢，踢向不同对手。'] },
  gardenwall: { name: ['Moswal', '苔墙'], kind: 'guard', power: 2.2, note: ['Vangt een tijd alle klappen op en herstelt.', '一段时间内替队友承受攻击并恢复。'] },
  kitedive: { name: ['Vliegerduik', '鸢坠'], kind: 'strike', power: 2.4, haste: 0.25, note: ['Duikt op één tegenstander en wordt sneller.', '俯冲攻击，然后速度提升。'] },
  chimesong: { name: ['Klokkenlied', '风铃曲'], kind: 'haste_all', power: 0.3, note: ['Het hele team slaat een tijd sneller toe.', '全队攻击速度提升。'] },
  rooftile: { name: ['Dakpannen', '玉瓦阵'], kind: 'guard', power: 2.4, thorns: 0.35, note: ['Vangt klappen op en kaatst een deel terug.', '承受攻击并反弹部分伤害。'] },
  geoderam: { name: ['Kristalstoot', '晶角冲撞'], kind: 'strike', power: 2.2, stun: 1.6, note: ['Een zware stoot die even verdooft.', '沉重一撞，令对手短暂眩晕。'] },
  lanternhop: { name: ['Lantaarnlicht', '灯火'], kind: 'charge_all', power: 26, note: ['Laadt de kracht van het hele team op.', '为全队充能。'] },
  inkstroke: { name: ['Inktstreek', '墨痕'], kind: 'wave', power: 1.25, note: ['Eén penseelstreek die alle tegenstanders raakt.', '一笔挥出，击中所有对手。'] },
};

// Each species:
//   stages  young and grown: name, base numbers (what they are at level 1 grows with the level),
//           size: how high the back or the body is, in metres; r: how wide it is on the ground
//   rig     which skeleton and gait beasts.js gives it: 'quad' | 'hopper' | 'bird' | 'crab' | 'float' | 'flyer' | 'serpent'
//   homes   where it lives (areas of the world) and how gladly; times and weather in which it shows itself more
//   sure    when and where one of them is there for certain (rarity is knowing where and when, never bad luck)
//   grows   at which level it can become the grown form, and how many shards of its family that takes
const S = (id, family, role, rarity, rig, ability, stages, more) => ({ id, family, role, rarity, rig, ability, grows: { level: 10, shards: 12 }, times: {}, weather: {}, ...more, stages });
const st = (nl, zh, health, power, defense, speed, size, r) => ({ name: [nl, zh], base: { health, power, defense, speed }, size, r });

export const SPECIES = [
  S('vonkel', 'ember', 'attacker', 'common', 'quad', 'wickdash',
    [st('Vonkel', '烛鼬', 84, 62, 38, 66, 0.42, 0.3), st('Vlamaran', '焰貂', 122, 92, 54, 90, 0.85, 0.5)],
    { homes: { meadow: 1, ember: 3 }, times: { dusk: 1.6, night: 1.3 }, note: ['Zijn staart is een kaarslont. Is hij blij, dan brandt de vlam hoger.', '尾巴是一根烛芯，开心时火焰会更高。'] }),
  S('theepo', 'ember', 'support', 'uncommon', 'bird', 'steambath',
    [st('Theepo', '铜壶鹑', 92, 40, 46, 48, 0.45, 0.32), st('Theepauw', '蒸云孔雀', 136, 60, 66, 64, 1.15, 0.55)],
    { homes: { ember: 2, meadow: 0.4 }, times: { morning: 1.8 }, note: ['Fluit elke ochtend als hij warm genoeg is.', '每天早上热起来时会鸣笛。'] }),
  S('porsela', 'tide', 'guardian', 'common', 'crab', 'porcelain',
    [st('Porsela', '瓷蟹', 112, 42, 66, 34, 0.5, 0.42), st('Porselon', '塔瓷蟹', 168, 60, 98, 42, 1.2, 0.8)],
    { homes: { falls: 3, meadow: 0.5 }, weather: { rain: 1.8 }, note: ['Kiest zijn vaas met zorg en poetst hem elke dag.', '会精心挑选瓷罐，每天擦得发亮。'] }),
  S('zijdra', 'tide', 'support', 'uncommon', 'float', 'silkrain',
    [st('Zijdra', '绸鳐', 88, 42, 42, 60, 0.35, 0.45), st('Zijdewaal', '云绸鳐', 130, 62, 60, 82, 0.7, 1)],
    { homes: { falls: 2, crags: 0.6, moon: 0.8 }, weather: { rain: 2, mist: 1.4 }, note: ['Zweeft mee met wie zacht zingt.', '会跟着轻声唱歌的人飘。'] }),
  S('bambas', 'bloom', 'attacker', 'common', 'hopper', 'bamboostorm',
    [st('Bambas', '竹兔', 80, 58, 36, 74, 0.5, 0.28), st('Bambazar', '劲竹兔', 118, 86, 52, 104, 1.15, 0.45)],
    { homes: { meadow: 3, grove: 0.8 }, times: { morning: 1.5, noon: 1.2 }, note: ['Zijn oren ritselen als er iemand aankomt.', '有人靠近时，竹叶耳朵会沙沙响。'] }),
  S('mosso', 'bloom', 'guardian', 'common', 'quad', 'gardenwall',
    [st('Mosso', '苔熊', 122, 40, 60, 28, 0.55, 0.42), st('Mosberg', '山苔熊', 184, 58, 88, 34, 1.35, 0.95)],
    { homes: { meadow: 1.4, grove: 2.4 }, times: { noon: 1.4 }, note: ['Slaapt zo lang dat er bloemen op hem groeien.', '睡得太久，背上长出了花。'] }),
  S('vliero', 'storm', 'attacker', 'common', 'flyer', 'kitedive',
    [st('Vliero', '鸢燕', 74, 60, 32, 82, 0.35, 0.4), st('Vliegaard', '雷鸢', 110, 90, 46, 114, 0.75, 0.95)],
    { homes: { crags: 3, meadow: 0.8 }, weather: { breeze: 2, storm: 2.2 }, note: ['Vliegt hoger naarmate de wind harder zingt.', '风越大，飞得越高。'] }),
  S('tingel', 'storm', 'support', 'uncommon', 'quad', 'chimesong',
    [st('Tingel', '铃鹿', 90, 44, 42, 62, 0.75, 0.3), st('Tingelaar', '檐铃鹿', 134, 64, 60, 84, 1.45, 0.5)],
    { homes: { grove: 1.6, crags: 0.8, falls: 0.5 }, weather: { breeze: 1.8, mist: 1.3 }, note: ['Je hoort hem altijd voor je hem ziet.', '总是先听见铃声，才看见它。'] }),
  S('dakko', 'stone', 'guardian', 'uncommon', 'quad', 'rooftile',
    [st('Dakko', '瓦鲮', 108, 46, 72, 32, 0.5, 0.42), st('Dakkoning', '玉殿鲮', 162, 66, 106, 38, 1.1, 0.95)],
    { homes: { ember: 1.4, crags: 1 }, times: { night: 1.4 }, note: ['Rolt zich op tot een dakje als het regent.', '下雨时会卷成一个小屋顶。'] }),
  S('geodor', 'stone', 'attacker', 'uncommon', 'quad', 'geoderam',
    [st('Geodor', '晶羊', 96, 64, 52, 46, 0.65, 0.36), st('Geodram', '晶角山羊', 144, 94, 76, 58, 1.35, 0.65)],
    { homes: { crags: 2 }, times: { dusk: 1.3 }, note: ['In zijn horens groeit elk jaar een nieuwe kleur.', '角里的水晶每年长出新颜色。'] }),
  S('lumi', 'dusk', 'support', 'rare', 'hopper', 'lanternhop',
    [st('Lumi', '灯跳鼠', 78, 48, 38, 78, 0.45, 0.24), st('Lumina', '月灯鼠', 116, 72, 54, 108, 0.95, 0.4)],
    { homes: { grove: 1.6, moon: 6 }, times: { night: 3, dusk: 1.8, morning: 0.3, noon: 0.2 }, sure: [{ area: 'grove', phase: 'night' }], grows: { level: 12, shards: 16 }, note: ['Steekt haar lantaarn aan voor wie verdwaald is.', '会为迷路的人点亮小灯。'] }),
  S('inkra', 'dusk', 'attacker', 'mythic', 'serpent', 'inkstroke',
    [st('Inkra', '墨螭', 90, 70, 44, 70, 0.5, 0.35), st('Inkarion', '云墨龙', 136, 102, 64, 94, 1.1, 0.9)],
    { homes: { moon: 3, crags: 0.3, falls: 0.2 }, weather: { mist: 3 }, times: { night: 1.8 }, sure: [{ area: 'moon', weather: 'mist' }, { area: 'falls', phase: 'night', weather: 'mist' }], grows: { level: 14, shards: 20 }, note: ['Niemand weet wie hem getekend heeft.', '没有人知道是谁画了它。'] }),
];

export const BY_ID = Object.fromEntries(SPECIES.map(s => [s.id, s]));
// Colours: 'plain' as drawn; the others are only another tint of the same creature, never stronger.
export const HUES = { plain: { weight: 100 }, dawn: { name: ['Dageraad', '晨曦'], weight: 4 }, jade: { name: ['Jade', '碧玉'], weight: 3 }, moon: { name: ['Maanlicht', '月光'], weight: 1.5 } };
export const MAX_LEVEL = 30;
