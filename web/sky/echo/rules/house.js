// WOLKENTUIN, your own island with a house: what there is to put in it, what it costs, where it may stand. Pure: the same file on the phone and at the service.
// Coins come from beaten animals and from guests of Chen's Garden you bring something (orders.js), and are never for sale. A rare animal and a giant each leave ONE fixed thing for the house, for ever: no chance anywhere.
//   stock(p)          { key: how many you own }: bought, the first set, and what you made or found before there were houses (lanterns, home things, lucky cats, chests)
//   lying(p)          the same, without what already stands somewhere
//   deco(p, args)     { k, x, z, r } puts a new one down, { id, x, z, r } moves it, { away: id } takes it in -> the new house, or the word of the refusal
//   buy(p, key)       -> { house, coins } or the word of the refusal
// A thing: k, the smallest cell (x, z) it covers, r: quarter turns. On a wall: r 0 the north wall (x counts), 1 the west one, 3 the east one (z counts).
import { BY_ID } from './species.js';
import { GIANTS } from './giants.js';
import { hash } from './rand.js';

export const ROOM = { x0: -6, x1: 6, z0: -11, z1: -1 }, GARDEN = { x0: -13, x1: 13, z0: 1, z1: 12 }; // cells of one metre, x1 and z1 are the first ones outside
export const DOOR = { x0: -1, x1: 1, z0: -3, z1: 1 }, PATH = { x0: -2, x1: 2, z0: 0, z1: 12 }; // these stay free: from the door inwards, and from the door to the jetty
export const MOST = 90; // so many things stand somewhere at the same time
// how much a beaten animal leaves, by how rare it is; a giant, a guard
export const COINS = { common: 3, uncommon: 4, rare: 10, mythic: 20, giant: 30, guard: 8 }, PURSE = 9999, FIRST = 30;

// at: in (the room), out (the garden), both, wall. size: cells wide and deep. h: how high it is to bump into, 0 = you walk over it; rug: other things may stand on it
const T = (id, en, zh, price, size, h, at, o = {}) => ({ id, name: [en, zh], price, size, h, at, ...o });
export const SHOP = [
  T('bed', 'Bed', '床', 60, [2, 3], 0.6, 'in'), T('table', 'Round table', '圆桌', 25, [2, 2], 0.75, 'both'), T('tea', 'Tea table', '茶几', 20, [2, 1], 0.42, 'both'), T('stool', 'Stool', '凳子', 8, [1, 1], 0.46, 'both'), T('chair', 'Chair', '椅子', 12, [1, 1], 0.5, 'both'), T('sofa', 'Sofa', '沙发', 45, [3, 1], 0.5, 'in'),
  T('shelf', 'Bookcase', '书架', 35, [2, 1], 1.9, 'in'), T('chest', 'Drawers', '抽屉柜', 30, [2, 1], 0.9, 'in'), T('desk', 'Desk', '书桌', 28, [2, 1], 0.78, 'in'), T('screen', 'Folding screen', '屏风', 40, [3, 1], 1.7, 'in'), T('stove', 'Little stove', '小炉灶', 42, [2, 1], 0.95, 'in'),
  T('flower', 'Flower pot', '花盆', 8, [1, 1], 0.5, 'both'), T('bamboo', 'Bamboo', '竹子', 12, [1, 1], 0.5, 'both'), T('bonsai', 'Bonsai', '盆景', 18, [1, 1], 0.6, 'both'), T('orange', 'Orange tree', '金桔树', 22, [1, 1], 0.6, 'both'),
  T('floorlamp', 'Floor lamp', '落地灯', 18, [1, 1], 1.5, 'in'), T('stonelamp', 'Stone lamp', '石灯', 20, [1, 1], 1.3, 'both'), T('starlamp', 'Star lamp', '星星灯', 35, [1, 1], 0.6, 'both'),
  T('rug', 'Round rug', '圆地毯', 20, [3, 3], 0, 'in', { rug: true }), T('runner', 'Long rug', '长地毯', 24, [2, 4], 0, 'in', { rug: true }), T('carpet', 'Big rug', '大地毯', 36, [4, 3], 0, 'in', { rug: true }),
  T('painting', 'Mountain painting', '山水画', 16, [2, 1], 0, 'wall'), T('fan', 'Paper fan', '纸扇', 12, [1, 1], 0, 'wall'), T('scroll', 'Scroll', '挂轴', 12, [1, 1], 0, 'wall'), T('clock', 'Wall clock', '挂钟', 26, [1, 1], 0, 'wall'), T('mirror', 'Round mirror', '圆镜', 22, [1, 1], 0, 'wall'), T('board', 'Wall shelf', '壁架', 20, [2, 1], 0, 'wall'),
  T('fence', 'Fence', '篱笆', 6, [2, 1], 0.8, 'out'), T('bed_f', 'Flower bed', '花坛', 10, [2, 1], 0.25, 'out'), T('stone', 'Stepping stone', '踏脚石', 3, [1, 1], 0, 'out', { rug: true }), T('pond', 'Small pond', '小池塘', 50, [3, 3], 0.3, 'out'), T('bath', 'Bird bath', '鸟浴盆', 24, [1, 1], 0.9, 'out'), T('birds', 'Bird house', '鸟屋', 14, [1, 1], 1.7, 'out'),
  T('bench', 'Garden bench', '长椅', 18, [2, 1], 0.46, 'out'), T('picnic', 'Picnic cloth', '野餐布', 16, [3, 3], 0, 'out', { rug: true }), T('parasol', 'Parasol table', '伞桌', 38, [2, 2], 0.75, 'out'),
];
// one for each rare animal and each giant (of): yours from the first time you beat it
export const RARE = [
  T('r_lumi', 'Glow moon', '月光球', 0, [1, 1], 1, 'both', { of: 'lumi' }), T('r_oeli', 'Cloud nest', '云朵窝', 0, [2, 2], 0.5, 'both', { of: 'oeli' }), T('r_lampio', 'Hanging sky fish', '飞天鱼灯', 0, [1, 1], 1.6, 'both', { of: 'lampio' }), T('r_inkra', 'Ink dragon scroll', '墨龙图', 0, [2, 1], 0, 'wall', { of: 'inkra' }),
  T('r_nian', 'Red drum', '年鼓', 0, [2, 2], 1.1, 'both', { of: 'nian' }), T('r_krakel', 'Roof tile tower', '瓦片塔', 0, [1, 1], 1.5, 'both', { of: 'krakel' }), T('r_diepbek', 'Deep sea lamp', '深海灯', 0, [1, 1], 1.5, 'both', { of: 'diepbek' }), T('r_donderwiek', 'Thunder feather', '雷羽', 0, [1, 1], 0, 'wall', { of: 'donderwiek' }), T('r_holle', 'Armour of the emperor', '龙甲', 0, [1, 1], 1.7, 'both', { of: 'holle' }),
];
// what somebody has from before the houses. t_...: one of THINGS in core.js, that stood at the camp
const old = (id, en, zh, size, h, at = 'both') => T(id, en, zh, 0, size, h, at, { old: true });
export const OLD = [
  old('t_swing', 'Swing', '秋千', [3, 1], 1, 'out'), old('t_fountain', 'Fountain', '喷泉', [3, 3], 0.6, 'out'), old('t_lanterntree', 'Lantern tree', '灯笼树', [2, 2], 1.5, 'out'), old('t_mill', 'Little mill', '小风车屋', [2, 2], 1.8, 'out'), old('t_teatable', 'Tea set', '茶桌', [2, 2], 0.6), old('t_drum', 'Drum', '大鼓', [2, 2], 1), old('t_crystallamp', 'Crystal lamp', '水晶灯', [1, 1], 1.1), old('t_tent', 'Tent', '帐篷', [3, 3], 1.6, 'out'), old('t_pinwheels', 'Pinwheels', '风车', [2, 1], 0.9), old('t_koi', 'Koi pond', '锦鲤池', [3, 3], 0.34, 'out'), old('t_moonlamp', 'Moon lamp', '月亮灯', [1, 1], 1.4), old('t_kite', 'Kite', '风筝', [2, 1], 0, 'wall'),
  old('l_paper', 'Paper lantern', '纸灯笼', [1, 1], 1.2), old('l_jade', 'Jade lantern', '玉灯笼', [1, 1], 1.2), old('l_gold', 'Golden lantern', '金灯笼', [1, 1], 1.2), old('l_sky', 'Sky lantern', '天灯', [1, 1], 1.2),
  old('luckycat', 'Lucky cat', '招财猫', [1, 1], 0.5), old('trove', 'Treasure chest', '宝箱', [1, 1], 0.6),
];
export const GOODS = Object.fromEntries([...SHOP, ...RARE, ...OLD].map(q => [q.id, q]));
const START = { bed: 1, table: 1, stool: 2, flower: 2, rug: 1 }, HOMELY = [['bed', -6, -11, 0], ['rug', -2, -8, 0], ['table', -1, -7, 0], ['stool', -2, -7, 0], ['flower', 5, -2, 0], ['flower', 2, 1, 0]];
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), good = k => (typeof k === 'string' && has(GOODS, k) ? GOODS[k] : null);

// the first time: some things to live with, and the lanterns you had
export const newHouse = p => ({ n: HOMELY.length, have: { ...START }, lanterns: Object.fromEntries(['paper', 'jade', 'gold', 'sky'].map(k => [k, (p.bag?.lanterns?.[k] | 0) + (p.lamps ?? []).filter(l => (l.lantern ?? l.kind) === k).length])), put: HOMELY.map(([k, x, z, r], i) => ({ id: i + 1, k, x, z, r })) });
export function stock(p) {
  const h = p.house, out = {}; if (!h) return out; const add = (k, n) => { if (n > 0) out[k] = (out[k] | 0) + n; };
  for (const k in h.have) if (good(k)) add(k, h.have[k] | 0);
  for (const k of p.things ?? []) if (good('t_' + k)) add('t_' + k, 1);
  for (const k in h.lanterns) if (good('l_' + k)) add('l_' + k, h.lanterns[k] | 0);
  add('luckycat', p.cats?.length | 0); add('trove', p.treasures?.length | 0);
  for (const q of RARE) if (p.giants?.[q.of]?.n > 0 || p.spar?.[q.of] > 0) add(q.id, 1);
  return out;
}
export function lying(p) { const s = stock(p); for (const q of p.house?.put ?? []) s[q.k] = (s[q.k] | 0) - 1; for (const k in s) if (s[k] <= 0) delete s[k]; return s; }

// ------------------------------------------------------------ where something may stand
export const span = q => { const [w, d] = GOODS[q.k].size, t = q.r % 2; return GOODS[q.k].at === 'wall' ? { x: q.x, z: q.z, w: t ? 0 : w, d: t ? w : 0 } : { x: q.x, z: q.z, w: t ? d : w, d: t ? w : d }; };
const inside = (s, a) => s.x >= a.x0 && s.z >= a.z0 && s.x + s.w <= a.x1 && s.z + s.d <= a.z1, cuts = (s, a) => s.x < a.x1 && s.x + s.w > a.x0 && s.z < a.z1 && s.z + s.d > a.z0;
const layer = g => (g.at === 'wall' ? 'wall' : g.rug ? 'rug' : 'floor');
export function fits(put, q) { // may q stand there, next to all the others (itself not counted)
  const g = good(q?.k); if (!g || ![q.x, q.z, q.r].every(Number.isSafeInteger) || q.r < 0 || q.r > 3) return false;
  const s = span(q), L = layer(g), others = put.filter(o => o.id !== q.id && layer(GOODS[o.k]) === L);
  if (L === 'wall') {
    if (q.r === 2 || (q.r ? q.x !== 0 || q.z < ROOM.z0 || q.z + s.d > ROOM.z1 : q.z !== 0 || q.x < ROOM.x0 || q.x + s.w > ROOM.x1)) return false;
    return !others.some(o => { const b = span(o); return o.r === q.r && (q.r ? s.z < b.z + b.d && s.z + s.d > b.z : s.x < b.x + b.w && s.x + s.w > b.x); });
  }
  if (!(g.at !== 'out' && inside(s, ROOM) || g.at !== 'in' && inside(s, GARDEN))) return false;
  if (g.h > 0 && (cuts(s, DOOR) || cuts(s, PATH))) return false; // nothing in the way of the door; what you walk over may lie there
  return !others.some(o => { const b = span(o); return cuts(s, { x0: b.x, x1: b.x + b.w, z0: b.z, z1: b.z + b.d }); });
}
export function deco(p, a) {
  const h = p.house; if (!h || !a || typeof a !== 'object') return 'bad';
  if (a.away !== undefined) return h.put.some(q => q.id === a.away) ? { ...h, put: h.put.filter(q => q.id !== a.away) } : 'gone';
  const was = a.id === undefined ? null : h.put.find(q => q.id === a.id); if (a.id !== undefined && !was) return 'gone';
  const q = { id: was ? was.id : h.n + 1, k: was ? was.k : a.k, x: a.x, z: a.z, r: a.r };
  if (!was) { if (!good(q.k)) return 'bad'; if (!(lying(p)[q.k] > 0)) return 'not_yours'; if (h.put.length >= MOST) return 'full'; }
  if (!fits(h.put, q)) return 'no_room';
  return was ? { ...h, put: h.put.map(o => (o === was ? q : o)) } : { ...h, n: q.id, put: [...h.put, q] };
}
export function buy(p, k) {
  const g = good(k); if (!p.house || !g || !(g.price > 0)) return 'bad';
  if ((p.house.have[k] | 0) >= 20) return 'full';
  if ((p.coins | 0) < g.price) return 'no_coins';
  return { coins: p.coins - g.price, house: { ...p.house, have: { ...p.house.have, [k]: (p.house.have[k] | 0) + 1 } } };
}

// ------------------------------------------------------------ coins: counted from what is really beaten, whichever way you fought
const N = o => Object.values(o ?? {}).reduce((n, g) => n + (g?.n | 0), 0);
export const tally = p => ({ spar: { ...p.spar }, giants: N(p.giants), guards: N(p.guards), rare: RARE.filter(q => p.giants?.[q.of]?.n > 0 || p.spar?.[q.of] > 0).map(q => q.id) });
export function earned(p, was, beat = null) { // beat: somebody beaten in turns; that way of fighting keeps no count
  const now = tally(p); let coins = Math.max(0, now.giants - was.giants) * COINS.giant + Math.max(0, now.guards - was.guards) * COINS.guard;
  for (const k in now.spar) coins += Math.max(0, now.spar[k] - (was.spar[k] | 0)) * (COINS[BY_ID[k]?.rarity] ?? 0);
  if (beat && !(now.spar[beat] > (was.spar[beat] | 0))) coins += COINS[BY_ID[beat]?.rarity] ?? 0;
  return { coins, rare: now.rare.filter(k => !was.rare.includes(k)) };
}
// a house as somebody else may see it: what stands there and nothing more
export const shown = h => ({ put: (h?.put ?? []).filter(q => good(q?.k)).map(({ id, k, x, z, r }) => ({ id, k, x, z, r })) });
// where you hear who else is in this house (together.js): letters only, made from the number of who lives there
export const roomOf = id => { let n = hash('house', String(id)), s = 'house'; for (let i = 0; i < 7; i++) { s += String.fromCharCode(97 + n % 26); n = Math.floor(n / 26); } return s; };
