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
  M('wickdash', 'ember', ['Vlamspurt', '焰冲'], 'dash', 77, 6, 120, { status: 'burn', chance: 0.25 }, ['Schiet als een vlam door de ander heen.', '化作火焰，从对手身边冲过。']),
  M('steambath', 'ember', ['Warme thee', '暖茶'], 'heal', 0, 3, 96, { heal: 0.2, healAll: 0.12, free: true }, ['Warme stoom geneest jou, en je vrienden een beetje.', '温热的蒸汽治疗自己，也照顾一点伙伴。']),
  M('wicktap', 'ember', ['Lonttik', '烛尾拍'], 'strike', 50, 18, 85, { status: 'burn', chance: 0.1 }, ['Een tik met een gloeiende staart.', '用发亮的尾巴轻轻一拍。']),
  M('coaltoss', 'ember', ['Kooltje', '抛小炭'], 'throw', 45, 18, 75, null, ['Gooit een warm kooltje. Snel klaar.', '抛出一颗热炭，出手很快。']),
  M('kilnbreath', 'ember', ['Ovenadem', '窑息'], 'beam', 60, 10, 105, { status: 'burn', chance: 0.4 }, ['Een lange, hete zucht.', '一口又长又热的气。']),
  M('lampoil', 'ember', ['Lampolie', '灯油'], 'throw', 27, 8, 88, { status: 'burn', chance: 0.95 }, ['Doet weinig, maar zet bijna altijd in brand.', '伤害很小，但几乎总会灼热。']),
  M('emberring', 'ember', ['Vonkenkring', '火星圈'], 'guard', 18, 6, 95, { guard: 0.65, thorns: 0.35 }, ['Vonken om je heen: wie slaat, brandt zich.', '火星绕身，谁打谁烫手。']),
  M('hearthglow', 'ember', ['Haardgloed', '炉暖'], 'lift', 0, 5, 62, { up: 'power' }, ['Warmt je op: je slaat een tijd harder.', '热起身来，一段时间内攻击更强。']),
  M('cinderrain', 'ember', ['Sintelregen', '落烬'], 'rain', 59, 9, 105, { combo: ['burn', 1.5] }, ['Veel harder op wie al brandt.', '对灼热中的对手威力大增。']),
  M('skyrocket', 'ember', ['Vuurpijl', '窜天炮'], 'throw', 95, 4, 150, null, ['Een grote knal. Daarna even bijkomen.', '一声巨响，之后要歇一会儿。']),
  // ---- tide: soaks, pushes back, keeps going
  M('porcelain', 'tide', ['Porseleinen schild', '瓷盾'], 'guard', 0, 4, 82, { shield: 0.18 }, ['Een blauw-wit schild vangt de volgende klappen op.', '青花护盾挡住接下来的攻击。']),
  M('silkrain', 'tide', ['Zijderegen', '绸雨'], 'heal', 0, 3, 96, { heal: 0.24, free: true }, ['Zachte regen geneest en maakt je vrij.', '柔雨治疗自己并解除状态。']),
  M('puddletap', 'tide', ['Plasstap', '踩水花'], 'strike', 50, 18, 85, { status: 'soak', chance: 0.12 }, ['Springt in een plas, vlak naast je.', '在对手身边踩出一大片水花。']),
  M('pearltoss', 'tide', ['Parelworp', '掷珠'], 'throw', 45, 18, 75, null, ['Een gladde parel, snel gegooid.', '飞快掷出一颗圆珠。']),
  M('spoutbeam', 'tide', ['Tuitstraal', '壶嘴流'], 'beam', 60, 10, 105, { status: 'soak', chance: 0.35 }, ['Een straal zo recht als uit een theepot.', '像茶壶倒水一样笔直的水流。']),
  M('rainveil', 'tide', ['Regengordijn', '雨帘'], 'rain', 25, 8, 88, { status: 'soak', chance: 0.95 }, ['Doet weinig, maar bijna altijd is de ander nat.', '伤害很小，但几乎总会湿透。']),
  M('undertow', 'tide', ['Onderstroom', '暗流'], 'wave', 46, 9, 98, { push: 40 }, ['Trekt de ander terug: zijn beurt komt later.', '把对手拉回去，让它更晚行动。']),
  M('dewsip', 'tide', ['Dauwslok', '饮露'], 'beam', 48, 8, 104, { drain: 0.5 }, ['Je krijgt de helft terug als gezondheid.', '伤害的一半变成自己的体力。']),
  M('mirrorpond', 'tide', ['Spiegelvijver', '镜池'], 'wave', 20, 6, 84, { down: 'power' }, ['De ander schrikt van zichzelf en slaat zachter.', '对手被自己吓一跳，攻击变弱。']),
  M('springtide', 'tide', ['Springvloed', '满月潮'], 'wave', 90, 4, 142, null, ['Eén hoge golf.', '一道高高的浪。']),
  // ---- bloom: holds on, grows back
  M('bamboostorm', 'bloom', ['Bamboekicks', '竹影连踢'], 'strike', 77, 6, 116, { hits: 4 }, ['Vier snelle trappen achter elkaar.', '接连四次快踢。']),
  M('gardenwall', 'bloom', ['Moswal', '苔墙'], 'guard', 0, 4, 92, { guard: 0.5, heal: 0.16 }, ['Vangt de klappen op en herstelt ondertussen.', '挡住攻击，同时恢复体力。']),
  M('leafbrush', 'bloom', ['Bladveeg', '叶拂'], 'strike', 50, 18, 85, { status: 'root', chance: 0.1 }, ['Een veeg met een fris blad.', '用清新的叶子一拂。']),
  M('peachstone', 'bloom', ['Perzikpit', '桃核弹'], 'throw', 45, 18, 75, null, ['Eerst de perzik op, dan de pit.', '先吃桃子，再弹桃核。']),
  M('knotroot', 'bloom', ['Knoopwortel', '盘根结'], 'wave', 23, 8, 88, { status: 'root', chance: 0.95 }, ['Doet weinig, maar bijna altijd zit de ander vast.', '伤害很小，但几乎总会缠住对手。']),
  M('pollenpuff', 'bloom', ['Stuifwolk', '花粉团'], 'throw', 52, 10, 100, { status: 'dazzle', chance: 0.4 }, ['Een wolk geel stuif, recht op de neus.', '一团黄花粉，正中鼻子。']),
  M('springsap', 'bloom', ['Voorjaarssap', '春汁'], 'heal', 0, 3, 98, { heal: 0.22, up: 'defense' }, ['Vers sap: je herstelt en wordt steviger.', '新鲜的汁液，恢复体力也更结实。']),
  M('brambles', 'bloom', ['Bramenhaag', '刺莓篱'], 'guard', 17, 6, 95, { guard: 0.65, thorns: 0.35 }, ['Wie door de haag wil, prikt zich.', '想穿过篱笆，就会被刺到。']),
  M('blossomfall', 'bloom', ['Bloesemval', '落英'], 'rain', 59, 9, 105, { combo: ['root', 1.5] }, ['Veel harder op wie vastzit.', '对被缠住的对手威力大增。']),
  M('oldtrunk', 'bloom', ['Oude stam', '古木倾'], 'strike', 95, 4, 148, null, ['Een hele boom, langzaam en raak.', '一整棵树，慢，但很准。']),
  // ---- storm: quick, dazzles, plays with the row
  M('kitedive', 'storm', ['Vliegerduik', '鸢坠'], 'dash', 61, 6, 118, { up: 'speed' }, ['Duikt omlaag en is daarna sneller.', '俯冲而下，之后速度更快。']),
  M('chimesong', 'storm', ['Klokkenlied', '风铃曲'], 'song', 0, 5, 54, { up: 'speed', breath: 1 }, ['Een helder lied: jouw beurten komen sneller.', '清亮的铃声，让你更快轮到。']),
  M('featherflick', 'storm', ['Veertik', '翎羽弹'], 'throw', 47, 18, 78, null, ['Een veer, sneller dan je kijkt.', '一根羽毛，比眼睛还快。']),
  M('crackfluff', 'storm', ['Knetterpluis', '噼啪绒'], 'wave', 23, 8, 88, { status: 'dazzle', chance: 0.95 }, ['Doet weinig, maar bijna altijd ziet de ander sterretjes.', '伤害很小，但几乎总会让对手眼花。']),
  M('ribbonspin', 'storm', ['Lintwervel', '彩绸旋'], 'wave', 63, 9, 105, { hits: 3 }, ['Een draaikolk van linten, drie keer raak.', '彩绸打着旋，连中三下。']),
  M('cloudstep', 'storm', ['Wolkenstap', '踏云步'], 'guard', 10, 4, 80, { dodge: true }, ['Een klein tikje en weg: de volgende klap mist meestal.', '轻点一下就走，下一击多半会落空。']),
  M('kitestring', 'storm', ['Vliegertouw', '牵风线'], 'throw', 46, 9, 98, { push: 40 }, ['Een touwtje om de poot: de ander is later.', '线绕住脚，对手更晚行动。']),
  M('openwing', 'storm', ['Open vleugel', '展翼'], 'lift', 0, 5, 46, { up: 'speed' }, ['Spreidt zich uit: jouw beurten komen sneller.', '张开翅膀，更快轮到自己。']),
  M('stormeye', 'storm', ['Oog van de wind', '风之眼'], 'beam', 56, 9, 105, { swift: true }, ['Harder naarmate je sneller bent dan de ander.', '比对手快得越多，威力越大。']),
  M('skydrum', 'storm', ['Hemeltrom', '天鼓'], 'rain', 84, 4, 140, { status: 'dazzle', chance: 0.25 }, ['Eén slag op de grote trom boven de wolken.', '敲响云上的大鼓。']),
  // ---- stone: steady, makes stiff, breaks shields
  M('rooftile', 'stone', ['Dakpannen', '玉瓦阵'], 'guard', 22, 5, 95, { guard: 0.55, thorns: 0.4 }, ['Vangt klappen op en kaatst de helft terug.', '承受攻击，并弹回一半。']),
  M('geoderam', 'stone', ['Kristalstoot', '晶角冲撞'], 'dash', 64, 6, 120, { push: 40 }, ['Een zware stoot: de ander moet even bijkomen.', '沉重一撞，对手要缓一缓。']),
  M('pebbleflick', 'stone', ['Kiezeltik', '弹石子'], 'throw', 47, 18, 78, null, ['Een gladde kiezel, precies goed.', '一颗光滑的石子，刚刚好。']),
  M('jadeseal', 'stone', ['Jadezegel', '玉印'], 'strike', 27, 8, 88, { status: 'stone', chance: 0.95 }, ['Doet weinig, maar bijna altijd wordt de ander stijf.', '伤害很小，但几乎总会让对手僵硬。']),
  M('terrace', 'stone', ['Terrasmuur', '梯田垒'], 'lift', 0, 5, 72, { up: 'defense', shield: 0.12 }, ['Laag op laag: je wordt steviger.', '一层又一层，更加结实。']),
  M('inkstone', 'stone', ['Wrijfsteen', '磨砚'], 'strike', 45, 9, 92, { down: 'defense' }, ['Schuurt de ander glad: hij kan minder hebben.', '把对手磨得光滑，防御变弱。']),
  M('quartzbeam', 'stone', ['Kwartslicht', '石英光'], 'beam', 59, 10, 104, { pierce: true }, ['Gaat dwars door schild en dekking.', '穿透护盾和防守。']),
  M('heavytread', 'stone', ['Zware tred', '重步'], 'wave', 57, 10, 104, { push: 28 }, ['De grond bromt, de ander wankelt.', '大地低鸣，对手站不稳。']),
  M('stonerest', 'stone', ['Steenrust', '石眠'], 'heal', 0, 3, 98, { heal: 0.24, free: true }, ['Even helemaal steen: dat doet goed.', '变成石头歇一会儿，舒服多了。']),
  M('templebell', 'stone', ['Oude klok', '古钟鸣'], 'song', 84, 4, 140, { status: 'stone', chance: 0.25 }, ['Je voelt hem tot in je tenen.', '钟声一直震到脚尖。']),
  // ---- dusk: beats nobody, yields to nobody; tricks
  M('lanternhop', 'dusk', ['Lantaarnlicht', '灯火'], 'lift', 0, 5, 66, { up: 'power', breath: 2 }, ['Steekt een licht aan: harder, en weer op adem.', '点亮灯火，攻击更强，也缓过气来。']),
  M('inkstroke', 'dusk', ['Inktstreek', '墨痕'], 'wave', 74, 6, 120, { status: 'dazzle', chance: 0.25 }, ['Eén penseelstreek, dwars over alles heen.', '一笔挥出，横扫而过。']),
  M('duskpaw', 'dusk', ['Schemerpoot', '暮爪'], 'strike', 51, 18, 85, null, ['Een zachte poot uit het donker.', '黑暗里伸出一只软软的爪子。']),
  M('fireflies', 'dusk', ['Vuurvliegjes', '流萤阵'], 'throw', 60, 12, 95, { hits: 4 }, ['Vier lichtjes, vier tikjes.', '四点微光，四下轻触。']),
  M('cradlewind', 'dusk', ['Wiegewind', '摇篮风'], 'song', 0, 4, 78, { status: 'sleepy', chance: 0.85 }, ['De ander knikkebolt en slaat een beurt over.', '对手打起瞌睡，跳过一回合。']),
  M('moonsip', 'dusk', ['Maanslok', '啜月'], 'beam', 48, 8, 104, { drain: 0.5 }, ['Drinkt licht: de helft komt terug als gezondheid.', '啜饮月光，一半变成体力。']),
  M('inkcloud', 'dusk', ['Inktwolk', '墨云'], 'guard', 10, 4, 80, { dodge: true }, ['Weg in een wolkje: de volgende klap mist meestal.', '躲进墨云，下一击多半会落空。']),
  M('nightcoat', 'dusk', ['Nachtjas', '夜衣'], 'guard', 0, 4, 82, { guard: 0.55, heal: 0.13 }, ['Kraag omhoog: klappen doen half zo veel.', '竖起衣领，受到的攻击减半。']),
  M('echoback', 'dusk', ['Weergalm', '回声'], 'song', 50, 9, 96, { counter: 1.4 }, ['Harder als je net geraakt bent.', '刚被打中时，威力更大。']),
  M('fallingstar', 'dusk', ['Losse ster', '坠星'], 'rain', 82, 4, 136, { last: 1.35 }, ['Harder als de ander bijna moe is.', '对手快累倒时，威力更大。']),
];
export const MOVES = Object.fromEntries(LIST.map(m => [m.id, m]));
// Nothing left? Then it catches its breath. Always there, in no list.
MOVES.breathe = M('breathe', null, ['Op adem komen', '歇口气'], 'heal', 0, 99, 90, { heal: 0.06, breath: 3 }, ['Rust even: alle moves krijgen adem terug.', '歇一会儿，所有招式恢复气息。']);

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
