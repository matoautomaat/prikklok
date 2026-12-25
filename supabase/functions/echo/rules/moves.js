// ECHO ISLES: the moves of the turn-based fight (field.js), as data, and who learns what at which level.
// A new move is a new line here: field.js knows the effects below, the picture knows the looks.
//
//   power   how hard it is; 40 is a tap, 90 is heavy; 0 = it does something else
//   uses    how often before it is out of breath (camp and food bring it back)
//   wait    how long until your next turn; 100 is usual, less is sooner
//   look    a hint for the picture: strike dash throw beam rain wave guard heal lift song
//   effect  status + chance (one of STATUSES, on the other) | hits (so many blows, power is of all together)
//           push (the other waits so much longer) | drain (so much of the damage comes back as health)
//           heal, shield (part of your own health) | healAll (part, for the friends behind you) | free (your status is gone)
//           guard (what is left of a blow until your next turn), thorns (part that bounces off) | dodge (the next blow misses)
//           up (yours goes up) | down (that of the other goes down): 'power' | 'defense' | 'speed' | breath (your other moves get so much back)
//           combo [status, k] (k times as hard on who has that status) | last (as hard when the other is nearly tired)
//           pierce (goes through shield and guard) | counter (k times as hard when you were hit since your last turn) | swift (harder when you are quicker)
import { BY_ID } from './species.js';
import { GIANT_MOVES } from './giants.js';

const M = (id, family, name, look, power, uses, wait, effect, text) => ({ id, family, name, look, power, uses, wait, effect, text });
const LIST = [
  // ---- ember: burns, and hits hard on who burns
  M('wickdash', 'ember', ['Flame Dash', '焰冲'], 'dash', 77, 6, 120, { status: 'burn', chance: 0.25 }, ['Shoots right through the other like a flame.', '化作火焰，从对手身边冲过。']),
  M('steambath', 'ember', ['Warm Tea', '暖茶'], 'heal', 0, 3, 96, { heal: 0.2, healAll: 0.12, free: true }, ['Warm steam heals you, and your friends a little.', '温热的蒸汽治疗自己，也照顾一点伙伴。']),
  M('wicktap', 'ember', ['Fuse Flick', '烛尾拍'], 'strike', 50, 18, 85, { status: 'burn', chance: 0.1 }, ['A flick with a glowing tail.', '用发亮的尾巴轻轻一拍。']),
  M('coaltoss', 'ember', ['Little Coal', '抛小炭'], 'throw', 45, 18, 75, null, ['Throws a warm little coal. Ready again fast.', '抛出一颗热炭，出手很快。']),
  M('kilnbreath', 'ember', ['Oven Breath', '窑息'], 'beam', 60, 10, 105, { status: 'burn', chance: 0.4 }, ['One long, hot sigh.', '一口又长又热的气。']),
  M('lampoil', 'ember', ['Lamp Oil', '灯油'], 'throw', 27, 8, 88, { status: 'burn', chance: 0.95 }, ['Does little, but almost always sets on fire.', '伤害很小，但几乎总会灼热。']),
  M('emberring', 'ember', ['Ring of Sparks', '火星圈'], 'guard', 18, 6, 95, { guard: 0.65, thorns: 0.35 }, ['Sparks all around you: whoever strikes gets burned.', '火星绕身，谁打谁烫手。']),
  M('hearthglow', 'ember', ['Hearth Glow', '炉暖'], 'lift', 0, 5, 62, { up: 'power' }, ['Warms you up: you hit harder for a while.', '热起身来，一段时间内攻击更强。']),
  M('cinderrain', 'ember', ['Rain of Embers', '落烬'], 'rain', 59, 9, 105, { combo: ['burn', 1.5] }, ['Much harder on those already burning.', '对灼热中的对手威力大增。']),
  M('skyrocket', 'ember', ['Skyrocket', '窜天炮'], 'throw', 95, 4, 150, null, ['One big bang. Then you need a rest.', '一声巨响，之后要歇一会儿。']),
  // ---- tide: soaks, pushes back, keeps going
  M('porcelain', 'tide', ['Porcelain Shield', '瓷盾'], 'guard', 0, 4, 82, { shield: 0.18 }, ['A blue and white shield takes the next blows.', '青花护盾挡住接下来的攻击。']),
  M('silkrain', 'tide', ['Silk Rain', '绸雨'], 'heal', 0, 3, 96, { heal: 0.24, free: true }, ['Soft rain heals you and sets you free.', '柔雨治疗自己并解除状态。']),
  M('puddletap', 'tide', ['Puddle Step', '踩水花'], 'strike', 50, 18, 85, { status: 'soak', chance: 0.12 }, ['Jumps into a puddle, right next to you.', '在对手身边踩出一大片水花。']),
  M('pearltoss', 'tide', ['Pearl Throw', '掷珠'], 'throw', 45, 18, 75, null, ['A smooth pearl, thrown fast.', '飞快掷出一颗圆珠。']),
  M('spoutbeam', 'tide', ['Spout Jet', '壶嘴流'], 'beam', 60, 10, 105, { status: 'soak', chance: 0.35 }, ['A jet as straight as from a teapot.', '像茶壶倒水一样笔直的水流。']),
  M('rainveil', 'tide', ['Curtain of Rain', '雨帘'], 'rain', 25, 8, 88, { status: 'soak', chance: 0.95 }, ['Does little, but the other almost always gets wet.', '伤害很小，但几乎总会湿透。']),
  M('undertow', 'tide', ['Undertow', '暗流'], 'wave', 46, 9, 98, { push: 40 }, ['Pulls the other back: its turn comes later.', '把对手拉回去，让它更晚行动。']),
  M('dewsip', 'tide', ['Sip of Dew', '饮露'], 'beam', 48, 8, 104, { drain: 0.5 }, ['You get half of it back as health.', '伤害的一半变成自己的体力。']),
  M('mirrorpond', 'tide', ['Mirror Pond', '镜池'], 'wave', 20, 6, 84, { down: 'power' }, ['The other is scared of itself and hits softer.', '对手被自己吓一跳，攻击变弱。']),
  M('springtide', 'tide', ['Spring Tide', '满月潮'], 'wave', 90, 4, 142, null, ['One high wave.', '一道高高的浪。']),
  // ---- bloom: holds on, grows back
  M('bamboostorm', 'bloom', ['Bamboo Kicks', '竹影连踢'], 'strike', 77, 6, 116, { hits: 4 }, ['Four fast kicks in a row.', '接连四次快踢。']),
  M('gardenwall', 'bloom', ['Wall of Moss', '苔墙'], 'guard', 0, 4, 92, { guard: 0.5, heal: 0.16 }, ['Takes the blows and heals at the same time.', '挡住攻击，同时恢复体力。']),
  M('leafbrush', 'bloom', ['Leaf Swipe', '叶拂'], 'strike', 50, 18, 85, { status: 'root', chance: 0.1 }, ['A swipe with a fresh leaf.', '用清新的叶子一拂。']),
  M('peachstone', 'bloom', ['Peach Stone', '桃核弹'], 'throw', 45, 18, 75, null, ['First eat the peach, then throw the stone.', '先吃桃子，再弹桃核。']),
  M('knotroot', 'bloom', ['Knot Root', '盘根结'], 'wave', 23, 8, 88, { status: 'root', chance: 0.95 }, ['Does little, but the other almost always gets rooted.', '伤害很小，但几乎总会缠住对手。']),
  M('pollenpuff', 'bloom', ['Pollen Cloud', '花粉团'], 'throw', 52, 10, 100, { status: 'dazzle', chance: 0.4 }, ['A cloud of yellow pollen, right on the nose.', '一团黄花粉，正中鼻子。']),
  M('springsap', 'bloom', ['Spring Sap', '春汁'], 'heal', 0, 3, 98, { heal: 0.22, up: 'defense' }, ['Fresh sap: you heal and get tougher.', '新鲜的汁液，恢复体力也更结实。']),
  M('brambles', 'bloom', ['Bramble Hedge', '刺莓篱'], 'guard', 17, 6, 95, { guard: 0.65, thorns: 0.35 }, ['Whoever goes through the hedge gets pricked.', '想穿过篱笆，就会被刺到。']),
  M('blossomfall', 'bloom', ['Blossom Fall', '落英'], 'rain', 59, 9, 105, { combo: ['root', 1.5] }, ['Much harder on those who are rooted.', '对被缠住的对手威力大增。']),
  M('oldtrunk', 'bloom', ['Old Trunk', '古木倾'], 'strike', 95, 4, 148, null, ['A whole tree, slow and right on target.', '一整棵树，慢，但很准。']),
  // ---- storm: quick, dazzles, plays with the row
  M('kitedive', 'storm', ['Kite Dive', '鸢坠'], 'dash', 61, 6, 118, { up: 'speed' }, ['Dives down and is faster after that.', '俯冲而下，之后速度更快。']),
  M('chimesong', 'storm', ['Bell Song', '风铃曲'], 'song', 0, 5, 54, { up: 'speed', breath: 1 }, ['A clear song: your turns come sooner.', '清亮的铃声，让你更快轮到。']),
  M('featherflick', 'storm', ['Feather Flick', '翎羽弹'], 'throw', 47, 18, 78, null, ['A feather, faster than you can see.', '一根羽毛，比眼睛还快。']),
  M('crackfluff', 'storm', ['Crackle Fluff', '噼啪绒'], 'wave', 23, 8, 88, { status: 'dazzle', chance: 0.95 }, ['Does little, but the other almost always sees stars.', '伤害很小，但几乎总会让对手眼花。']),
  M('ribbonspin', 'storm', ['Ribbon Whirl', '彩绸旋'], 'wave', 63, 9, 105, { hits: 3 }, ['A whirl of ribbons that hits three times.', '彩绸打着旋，连中三下。']),
  M('cloudstep', 'storm', ['Cloud Step', '踏云步'], 'guard', 10, 4, 80, { dodge: true }, ['A little tap and gone: the next blow mostly misses.', '轻点一下就走，下一击多半会落空。']),
  M('kitestring', 'storm', ['Kite String', '牵风线'], 'throw', 46, 9, 98, { push: 40 }, ['A little string around the paw: the other is later.', '线绕住脚，对手更晚行动。']),
  M('openwing', 'storm', ['Open Wing', '展翼'], 'lift', 0, 5, 46, { up: 'speed' }, ['Spreads out: your turns come sooner.', '张开翅膀，更快轮到自己。']),
  M('stormeye', 'storm', ['Eye of the Wind', '风之眼'], 'beam', 56, 9, 105, { swift: true }, ['Harder the more you outrun the other.', '比对手快得越多，威力越大。']),
  M('skydrum', 'storm', ['Sky Drum', '天鼓'], 'rain', 84, 4, 140, { status: 'dazzle', chance: 0.25 }, ['One beat on the big drum above the clouds.', '敲响云上的大鼓。']),
  // ---- stone: steady, makes stiff, breaks shields
  M('rooftile', 'stone', ['Roof Tiles', '玉瓦阵'], 'guard', 22, 5, 95, { guard: 0.55, thorns: 0.4 }, ['Takes blows and bounces half of them back.', '承受攻击，并弹回一半。']),
  M('geoderam', 'stone', ['Crystal Bash', '晶角冲撞'], 'dash', 64, 6, 120, { push: 40 }, ['A heavy bash: the other needs a moment.', '沉重一撞，对手要缓一缓。']),
  M('pebbleflick', 'stone', ['Pebble Flick', '弹石子'], 'throw', 47, 18, 78, null, ['A smooth pebble, just right.', '一颗光滑的石子，刚刚好。']),
  M('jadeseal', 'stone', ['Jade Seal', '玉印'], 'strike', 27, 8, 88, { status: 'stone', chance: 0.95 }, ['Does little, but the other almost always gets stiff.', '伤害很小，但几乎总会让对手僵硬。']),
  M('terrace', 'stone', ['Terrace Wall', '梯田垒'], 'lift', 0, 5, 72, { up: 'defense', shield: 0.12 }, ['Layer on layer: you get tougher.', '一层又一层，更加结实。']),
  M('inkstone', 'stone', ['Whetstone', '磨砚'], 'strike', 45, 9, 92, { down: 'defense' }, ['Grinds the other smooth: it can take less.', '把对手磨得光滑，防御变弱。']),
  M('quartzbeam', 'stone', ['Quartz Light', '石英光'], 'beam', 59, 10, 104, { pierce: true }, ['Goes straight through shield and cover.', '穿透护盾和防守。']),
  M('heavytread', 'stone', ['Heavy Tread', '重步'], 'wave', 57, 10, 104, { push: 28 }, ['The ground hums, the other wobbles.', '大地低鸣，对手站不稳。']),
  M('stonerest', 'stone', ['Stone Rest', '石眠'], 'heal', 0, 3, 98, { heal: 0.24, free: true }, ['All stone for a moment: that feels good.', '变成石头歇一会儿，舒服多了。']),
  M('templebell', 'stone', ['Old Bell', '古钟鸣'], 'song', 84, 4, 140, { status: 'stone', chance: 0.25 }, ['You feel it down to your toes.', '钟声一直震到脚尖。']),
  // ---- dusk: beats nobody, yields to nobody; tricks
  M('lanternhop', 'dusk', ['Lantern Light', '灯火'], 'lift', 0, 5, 66, { up: 'power', breath: 2 }, ['Lights a lantern: harder, and with fresh breath.', '点亮灯火，攻击更强，也缓过气来。']),
  M('inkstroke', 'dusk', ['Ink Stroke', '墨痕'], 'wave', 74, 6, 120, { status: 'dazzle', chance: 0.25 }, ['One brush stroke, straight across everything.', '一笔挥出，横扫而过。']),
  M('duskpaw', 'dusk', ['Dusk Paw', '暮爪'], 'strike', 51, 18, 85, null, ['A soft paw out of the dark.', '黑暗里伸出一只软软的爪子。']),
  M('fireflies', 'dusk', ['Fireflies', '流萤阵'], 'throw', 60, 12, 95, { hits: 4 }, ['Four little lights, four little taps.', '四点微光，四下轻触。']),
  M('cradlewind', 'dusk', ['Lullaby Wind', '摇篮风'], 'song', 0, 4, 78, { status: 'sleepy', chance: 0.85 }, ['The other nods off and skips a turn.', '对手打起瞌睡，跳过一回合。']),
  M('moonsip', 'dusk', ['Moon Sip', '啜月'], 'beam', 48, 8, 104, { drain: 0.5 }, ['Drinks light: half comes back as health.', '啜饮月光，一半变成体力。']),
  M('inkcloud', 'dusk', ['Ink Cloud', '墨云'], 'guard', 10, 4, 80, { dodge: true }, ['Gone in a little cloud: the next blow mostly misses.', '躲进墨云，下一击多半会落空。']),
  M('nightcoat', 'dusk', ['Night Coat', '夜衣'], 'guard', 0, 4, 82, { guard: 0.55, heal: 0.13 }, ['Collar up: blows do half as much.', '竖起衣领，受到的攻击减半。']),
  M('echoback', 'dusk', ['Resound', '回声'], 'song', 50, 9, 96, { counter: 1.4 }, ['Harder if you were just hit.', '刚被打中时，威力更大。']),
  M('fallingstar', 'dusk', ['Loose Star', '坠星'], 'rain', 82, 4, 136, { last: 1.35 }, ['Harder if the other is nearly worn out.', '对手快累倒时，威力更大。']),
];
export const MOVES = Object.fromEntries(LIST.map(m => [m.id, m]));
// Nothing left? Then it catches its breath. Always there, in no list.
MOVES.breathe = M('breathe', null, ['Catch Your Breath', '歇口气'], 'heal', 0, 99, 90, { heal: 0.06, breath: 3 }, ['Rest a moment: all moves get breath back.', '歇一会儿，所有招式恢复气息。']);

for (const m of GIANT_MOVES) Object.defineProperty(MOVES, m.id, { value: m }); // what only the giants do: to be looked up, not in the list

// Who learns what. The third one is its signature move (`ability` in species.js); everybody has three to begin with.
export const LEARN_AT = [1, 1, 1, 3, 6, 10, 15, 21];
const LEARN = {
  vonkel: ['wicktap', 'lampoil', 'wickdash', 'featherflick', 'cinderrain', 'hearthglow', 'kilnbreath', 'skyrocket'],
  theepo: ['kilnbreath', 'emberring', 'steambath', 'coaltoss', 'crackfluff', 'cinderrain', 'ribbonspin', 'hearthglow'],
  porsela: ['puddletap', 'undertow', 'porcelain', 'pebbleflick', 'rainveil', 'spoutbeam', 'heavytread', 'springtide'],
  kwaki: ['spoutbeam', 'pearltoss', 'steambath', 'puddletap', 'rainveil', 'mirrorpond', 'dewsip', 'springtide'],
  zijdra: ['spoutbeam', 'pearltoss', 'silkrain', 'jadeseal', 'dewsip', 'quartzbeam', 'mirrorpond', 'springtide'],
  bambas: ['leafbrush', 'peachstone', 'bamboostorm', 'puddletap', 'knotroot', 'blossomfall', 'openwing', 'oldtrunk'],
  lotil: ['leafbrush', 'pollenpuff', 'gardenwall', 'puddletap', 'blossomfall', 'mirrorpond', 'springsap', 'oldtrunk'],
  lampio: ['puddletap', 'spoutbeam', 'lanternhop', 'fireflies', 'dewsip', 'wicktap', 'undertow', 'springtide'],
  mosso: ['leafbrush', 'brambles', 'gardenwall', 'heavytread', 'knotroot', 'undertow', 'blossomfall', 'oldtrunk'],
  vliero: ['featherflick', 'cloudstep', 'kitedive', 'peachstone', 'crackfluff', 'ribbonspin', 'stormeye', 'skydrum'],
  tingel: ['stormeye', 'crackfluff', 'chimesong', 'leafbrush', 'featherflick', 'kitestring', 'springsap', 'skydrum'],
  dakko: ['heavytread', 'terrace', 'rooftile', 'coaltoss', 'pebbleflick', 'jadeseal', 'stonerest', 'templebell'],
  zegella: ['heavytread', 'jadeseal', 'rooftile', 'pearltoss', 'inkstone', 'dewsip', 'stonerest', 'templebell'],
  geodor: ['pebbleflick', 'inkstone', 'geoderam', 'wicktap', 'quartzbeam', 'jadeseal', 'kilnbreath', 'templebell'],
  lumi: ['duskpaw', 'cradlewind', 'lanternhop', 'fireflies', 'kilnbreath', 'moonsip', 'nightcoat', 'fallingstar'],
  sleet: ['featherflick', 'pearltoss', 'kitedive', 'dewsip', 'openwing', 'rainveil', 'mirrorpond', 'skydrum'],
  oeli: ['fireflies', 'featherflick', 'lanternhop', 'moonsip', 'duskpaw', 'nightcoat', 'cradlewind', 'fallingstar'],
  inkra: ['duskpaw', 'inkcloud', 'inkstroke', 'spoutbeam', 'moonsip', 'cradlewind', 'echoback', 'fallingstar'],
  snippo: ['wicktap', 'coaltoss', 'wickdash', 'ribbonspin', 'lampoil', 'cinderrain', 'hearthglow', 'skyrocket'],
  trommo: ['crackfluff', 'pebbleflick', 'skydrum', 'heavytread', 'featherflick', 'stormeye', 'hearthglow', 'ribbonspin'],
};
// A kind that is not in the list above learns what its family knows.
const BY_FAMILY = {
  ember: ['wicktap', 'coaltoss', 'wickdash', 'featherflick', 'lampoil', 'cinderrain', 'hearthglow', 'skyrocket'],
  tide: ['puddletap', 'mirrorpond', 'dewsip', 'pebbleflick', 'rainveil', 'spoutbeam', 'silkrain', 'springtide'],
  bloom: ['leafbrush', 'pollenpuff', 'gardenwall', 'pearltoss', 'knotroot', 'blossomfall', 'springsap', 'oldtrunk'],
  storm: ['featherflick', 'crackfluff', 'ribbonspin', 'peachstone', 'kitestring', 'stormeye', 'openwing', 'skydrum'],
  stone: ['pebbleflick', 'terrace', 'geoderam', 'coaltoss', 'jadeseal', 'heavytread', 'inkstone', 'templebell'],
  dusk: ['duskpaw', 'inkcloud', 'fireflies', 'puddletap', 'moonsip', 'echoback', 'cradlewind', 'fallingstar'],
};
export const learnsOf = species => (LEARN[species] ?? BY_FAMILY[BY_ID[species].family]).map((move, i) => ({ level: LEARN_AT[i], move }));
export const learnt = c => learnsOf(c.species).filter(l => l.level <= c.level).map(l => l.move); // what this one may choose from

// The four it fights with: what was chosen (as far as it knows them), filled up with its first, its signature and its newest ones.
export function movesOf(c) {
  const may = learnt(c), own = (Array.isArray(c.moves) ? c.moves : []).filter((m, i, l) => may.includes(m) && l.indexOf(m) === i).slice(0, 4);
  for (const m of [may[0], may[2], ...may.slice(3).reverse(), may[1]]) if (own.length < 4 && m && !own.includes(m)) own.push(m);
  return own;
}
