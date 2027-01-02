// What you eat in The Dancing Ladle, as numbers and rules; no picture, no sound (tests/sky/hotpot.test.mjs reads along).
//   BROTHS, DISHES, SAUCES, FRUIT      names in English and Chinese
//   doneOf(dish, seconds) -> { at: 0 raw .. 1 right .. 2 gone, mark: 'raw' | 'near' | 'right' | 'soft' | 'gone' }      tasteOf(bowl) -> the name of your sauce
// from: raw until then; good: just right from then on; over: too soft from then on; gone: it has fallen apart. Seconds in the pot, a bit quicker than at home.
const { min, max } = Math;
export const BROTHS = {
  chili: { name: ['Red Ember', '红焰辣汤'], c: 0xd33a22, hot: 1 }, tomato: { name: ['Sunset Tomato', '落日番茄'], c: 0xe8703a }, mushroom: { name: ['Forest Mushroom', '林间菌汤'], c: 0xc9a06a },
  bone: { name: ['White Cloud', '白云骨汤'], c: 0xf3e6c8 }, seaweed: { name: ['Harbour Seaweed', '海港紫菜'], c: 0x7ea77c }, coconut: { name: ['Coconut Moon', '椰香月色'], c: 0xf6efdc },
};
const D = (name, from, good, over, gone, shape, raw, done, n = 3) => ({ name, from, good, over, gone, shape, raw, done, n });
export const DISHES = {
  beef: D(['Snowflake beef', '雪花牛肉'], 1.5, 3, 7, 11, 'slice', 0xd8545a, 0x9c6a50, 4), lamb: D(['Rolled lamb', '羊肉卷'], 2, 3.6, 8, 12, 'slice', 0xe07a78, 0xa97c62, 4),
  tripe: D(['Ruffled tripe', '脆毛肚'], 1.6, 2.8, 5, 8, 'leaf', 0x8d8378, 0x6e6259), shrimp: D(['River shrimp', '河虾'], 4, 6, 11, 16, 'curl', 0xa9b3b4, 0xf0825a),
  ball: D(['Hand-beaten fish balls', '手打鱼丸'], 6, 9, 20, 28, 'ball', 0xf0ebe0, 0xfff8ea), beefball: D(['Bouncy beef balls', '弹牙牛丸'], 7, 10, 22, 30, 'ball', 0xa86a58, 0x8a5a44),
  tofu: D(['Silk tofu', '嫩豆腐'], 4, 6.5, 16, 24, 'cube', 0xfaf3e2, 0xf3dfb4), cabbage: D(['Sweet cabbage', '娃娃菜'], 3, 5, 12, 18, 'leaf', 0xcfe3a0, 0xa9c878), lotus: D(['Lotus root', '莲藕片'], 6, 9, 24, 34, 'wheel', 0xf4e3d2, 0xe0c0a2),
  enoki: D(['Golden needles', '金针菇'], 3, 5, 12, 18, 'bunch', 0xf8eccc, 0xe4cf9a), corn: D(['Corn wheels', '玉米段'], 7, 10, 26, 36, 'wheel', 0xf7d257, 0xefb32e), potato: D(['Potato moons', '土豆片'], 5, 8, 15, 21, 'wheel', 0xf3dc9c, 0xe3bf66),
  dumpling: D(['Little fish dumplings', '小鱼饺'], 6, 9, 17, 24, 'moon', 0xf7eddc, 0xf0dcae), noodle: D(['The dancing noodle', '舞动长面'], 4, 6, 12, 18, 'bunch', 0xf9e6b4, 0xf2d284),
};
export const MENU = Object.keys(DISHES).filter(k => k !== 'noodle'); // the noodle comes with its show
export const PLATES = 6, SPOONS = 8, POTFUL = 6; // plates on your table at once, spoons in your bowl, pieces in the pot
export const SAUCES = [
  { id: 'sesame', name: ['Sesame', '芝麻酱'], c: 0xc99a5c, t: 'rich' }, { id: 'soy', name: ['Soy', '酱油'], c: 0x4a2a20, t: 'deep' }, { id: 'vinegar', name: ['Black vinegar', '香醋'], c: 0x3a2020, t: 'sour' }, { id: 'chilioil', name: ['Chili oil', '辣椒油'], c: 0xd1341f, t: 'hot' }, { id: 'garlic', name: ['Garlic', '蒜泥'], c: 0xf6eccd, t: 'bold' },
  { id: 'coriander', name: ['Coriander', '香菜'], c: 0x5f9a48, t: 'fresh' }, { id: 'onion', name: ['Spring onion', '葱花'], c: 0x93c25c, t: 'fresh' }, { id: 'peanut', name: ['Crushed peanut', '花生碎'], c: 0xe0b36c, t: 'rich' }, { id: 'sugar', name: ['Brown sugar', '红糖'], c: 0xa8683c, t: 'sweet' }, { id: 'lime', name: ['Lime', '青柠'], c: 0xcfe07a, t: 'sour' }, { id: 'plum', name: ['Plum jam', '梅子酱'], c: 0xb8405a, t: 'sweet' }, { id: 'mushpaste', name: ['Mushroom paste', '香菇酱'], c: 0x7a5236, t: 'deep' },
];
const NAMES = { rich: ['Velvet', '丝绒'], deep: ['Midnight', '夜色'], sour: ['Bright', '清亮'], hot: ['Ember', '火苗'], bold: ['Thunder', '惊雷'], fresh: ['Meadow', '青野'], sweet: ['Honeyed', '蜜意'] }, ENDS = { rich: ['Cloud', '云'], deep: ['Tide', '潮'], sour: ['Breeze', '风'], hot: ['Spark', '星'], bold: ['Drum', '鼓'], fresh: ['Dew', '露'], sweet: ['Dream', '梦'] };
const T_ = Object.fromEntries(SAUCES.map(s => [s.id, s.t]));
// every bowl has a name, and none is wrong: the strongest taste gives the first word, the next one the second
export function tasteOf(spoons) {
  if (!spoons.length) return null; const n = {}; for (const id of spoons) if (T_[id]) n[T_[id]] = (n[T_[id]] || 0) + 1; const l = Object.keys(n).sort((a, b) => n[b] - n[a] || (a < b ? -1 : 1)); if (!l.length) return null;
  const a = l[0], b = l[1] || l[0]; return { a, b, name: [NAMES[a][0] + ' ' + ENDS[b][0], NAMES[a][1] + '之' + ENDS[b][1]] };
}
export const colorOf = (spoons, list = SAUCES) => { if (!spoons.length) return 0xf7e7c6; let r = 0, g = 0, b = 0; for (const id of spoons) { const c = list.find(s => s.id === id).c; r += c >> 16; g += c >> 8 & 255; b += c & 255; } const n = spoons.length; return (Math.round(r / n) << 16) + (Math.round(g / n) << 8) + Math.round(b / n); };
export function doneOf(id, s) {
  const d = DISHES[id], k = (a, b) => min(1, max(0, (s - a) / (b - a))); if (s < d.from) return { at: .6 * k(0, d.from), mark: 'raw' }; if (s < d.good) return { at: .6 + .4 * k(d.from, d.good), mark: 'near' };
  if (s < d.over) return { at: 1, mark: 'right' }; if (s < d.gone) return { at: 1 + k(d.over, d.gone), mark: 'soft' }; return { at: 2, mark: 'gone' };
}
// the broths in the four parts of the pot: one fills it, two share it, three leave the first one two parts
export const partsOf = l => (!l.length ? [] : l.length === 1 ? [l[0], l[0], l[0], l[0]] : l.length === 2 ? [l[0], l[0], l[1], l[1]] : l.length === 3 ? [l[0], l[0], l[1], l[2]] : l.slice(0, 4));
export const FRUIT = [{ name: ['Watermelon', '西瓜'], c: 0xe8475a, c2: 0x4f9a50 }, { name: ['Orange', '橙子'], c: 0xf59a32, c2: 0xe07a1c }, { name: ['Dragon fruit', '火龙果'], c: 0xfbf6f2, c2: 0xd8417c }, { name: ['Grapes', '葡萄'], c: 0x7a4a9a, c2: 0x5a3478 }];

// one meal: your plates, what is in the pot, what you ate. Nothing is ever lost: a plate can be ordered again, and what fell apart is soup.
export function createMeal() {
  const M = { broths: [], plates: [], pot: Array(POTFUL).fill(null), eaten: 0, best: 0, sauce: [],
    pour(l) { M.broths = l.filter((k, i) => BROTHS[k] && l.indexOf(k) === i).slice(0, 4); return M.broths.length > 0; },
    order(l) { const old = M.plates.filter(p => p.left > 0), add = l.filter((k, i) => DISHES[k] && l.indexOf(k) === i); for (const id of add) { const was = old.find(p => p.id === id); if (was) was.left = DISHES[id].n; else if (old.length < PLATES) old.push({ id, left: DISHES[id].n }); } M.plates = old; return old.length; },
    put(id) { const p = M.plates.find(q => q.id === id && q.left > 0), i = M.pot.indexOf(null); if (!p || i < 0 || !M.broths.length) return -1; p.left--; M.pot[i] = { id, s: 0 }; return i; },
    step(dt) { const gone = []; M.pot.forEach((q, i) => { if (q && !q.out) { q.s += dt; if (q.s > DISHES[q.id].gone + 5) { M.pot[i] = null; gone.push(i); } } }); return gone; },
    // you fish it out. Raw: back it goes, nothing happened. Else you eat it
    take(i) { const q = M.pot[i]; if (!q) return null; const { mark } = doneOf(q.id, q.s); if (mark === 'raw') return { id: q.id, mark }; M.pot[i] = null; M.eaten++; if (mark === 'right') M.best++; return { id: q.id, mark }; },
    spoon(id) { if (M.sauce.length >= SPOONS || !T_[id]) return false; M.sauce.push(id); return true; },
    get left() { return M.plates.reduce((n, p) => n + p.left, 0) + M.pot.filter(Boolean).length; }, get full() { return !M.pot.includes(null); },
  }; return M;
}
// what a friend hears of your table: 'hp' and a letter for each broth, and one for what goes on (n: the noodle dances, y: a birthday)
const LETTER = 'abcdef', KEYS = Object.keys(BROTHS); export const codeOf = (broths, more = '') => 'hp' + broths.map(k => LETTER[KEYS.indexOf(k)]).join('') + more;
export function readCode(k) { const m = /^hp([a-f]{0,4})([ny]?)$/.exec(k || ''); return m ? { broths: [...m[1]].map(c => KEYS[LETTER.indexOf(c)]), more: m[2] } : null; }
