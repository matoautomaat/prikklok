// FISHING: what swims where, when it bites, and how you bring it in. Pure numbers, 30 steps a second, so that the service plays your thumb again.
//   kindOf(land, area, y)        which water this is ('pond', 'river', ...) or ''
//   swims(kind, phase, weather)  [[fish, weight], ...] who is there now
//   createBite({ seed, fish })   { step(hold), ev, phase 'wait' | 'bite' | 'play' | 'in' | 'off', tight, far, tired, n }
//   goFishing(x, no)             args.do: 'cast' { land, water } -> { ticket: { id, seed, fish, cm } }    'land' { ticket, log } -> { fish, cm, first, best }
//                                'feed' { id, fish } -> { xp, loved }      'bring' { fish? } -> { coins, n }    the cook of the restaurant takes one kind, or all of it
// Kept with the player: p.fishing = { n, run, book: { fish: { n, cm } }, bag: { fish: how many } }. Nothing is lost when a fish gets away, and there is no limit to a day.
import { BY_ID, MAX_LEVEL } from './species.js';
import { PURSE } from './house.js';
import { skyAt } from './clock.js';
import { rng } from './rand.js';

// rare: 1 often, 2 seldom, 3 a good day. pull: how strong. size: cm. form: how it looks (echo/fishing/fish.js): long, high, tail 'fork' | 'fan' | 'veil' | 'flat', back, belly, mark, dots | bands | '', whisker, sail, glow
const F = (id, en, zh, water, rare, pull, size, form, o = {}) => ({ id, name: [en, zh], water, rare, pull, size, form: { long: 1, high: .34, tail: 'fork', mark: '', ...form }, ...o });
export const FISH = [
  F('reedcarp', 'Reed Carp', '芦影鲤', ['pond', 'river', 'garden'], 1, .9, [24, 62], { high: .38, back: '#8a7a3c', belly: '#f0dfa4', tint: '#5f6b34' }, { note: ['It knows every reed by name.', '每根芦苇它都认得。'] }),
  F('minnow', 'Willow Minnow', '柳叶鱼', ['river', 'pond', 'falls'], 1, .5, [7, 14], { high: .24, back: '#5f9c8c', belly: '#eef7e6', tint: '#f0a24e', mark: 'line' }, { times: ['morning', 'noon'], note: ['Thin as a leaf, and just as light.', '细得像一片柳叶。'] }),
  F('loach', 'Lantern Loach', '灯笼鳅', ['pond', 'marsh', 'moon'], 2, .7, [12, 26], { high: .18, tail: 'fan', back: '#4a4264', belly: '#f6c667', tint: '#ffd97a', mark: 'dots', whisker: 1, glow: 1 }, { times: ['dusk', 'night'], note: ['Look for a small light under the water.', '水下的小亮光就是它。'] }),
  F('jadetrout', 'Jade Trout', '碧玉鳟', ['river', 'falls'], 1, 1, [20, 48], { high: .29, back: '#2f8d72', belly: '#e6f2d6', tint: '#e2705c', mark: 'dots' }, { note: ['Likes cold water that moves.', '喜欢清凉的流水。'] }),
  F('dawnbream', 'Sunrise Bream', '晨曦鳊', ['pond', 'river'], 2, .9, [18, 40], { high: .5, back: '#e08a5a', belly: '#ffe9c4', tint: '#d4554a' }, { times: ['morning'], note: ['As pink as the first light.', '像清晨的第一缕霞光。'] }),
  F('raindancer', 'Rain Dancer', '雨舞鱼', ['river', 'pond', 'marsh'], 2, 1, [14, 30], { high: .32, tail: 'veil', back: '#3f78b8', belly: '#d8ecfa', tint: '#7fc4ee', mark: 'bands' }, { weather: ['rain', 'storm'], note: ['Jumps for every drop.', '每一滴雨都让它跳起来。'] }),
  F('whisker', 'Old Whisker', '老胡子鲶', ['marsh', 'pond'], 1, 1.25, [40, 110], { high: .28, tail: 'fan', back: '#5d5347', belly: '#d9cbaa', tint: '#3f3a34', whisker: 2 }, { note: ['Has all the time in the world.', '它从来不着急。'] }),
  F('misteel', 'Mist Eel', '雾鳗', ['marsh', 'moon'], 2, 1.15, [45, 95], { high: .12, tail: 'flat', back: '#7d93a6', belly: '#eef3f5', tint: '#aebfcc' }, { weather: ['mist'], note: ['Only comes when you can hardly see it.', '雾浓的时候才肯出来。'] }),
  F('lotuskoi', 'Lotus Koi', '莲花锦鲤', ['garden'], 1, .9, [28, 64], { high: .36, tail: 'veil', back: '#f4efe4', belly: '#ffffff', tint: '#e2553d', mark: 'patch' }, { note: ['Two are never painted the same.', '没有两条花色相同。'] }),
  F('teapot', 'Golden Teapot', '金茶壶鱼', ['garden', 'pond'], 3, .8, [12, 22], { long: .8, high: .66, tail: 'veil', back: '#e5a92e', belly: '#ffeaa0', tint: '#c9762a' }, { times: ['noon', 'dusk'], note: ['Round, warm and a little proud.', '圆滚滚、暖洋洋，还有点骄傲。'] }),
  F('curtain', 'Curtain Salmon', '水帘鲑', ['falls'], 1, 1.3, [45, 92], { high: .3, back: '#b9475a', belly: '#f4d9cc', tint: '#7c2f45', mark: 'dots' }, { note: ['Practises every day for the big jump.', '每天都在练习那一跃。'] }),
  F('thunder', 'Thunder Pike', '雷纹梭', ['falls', 'river', 'marsh'], 3, 1.5, [60, 125], { high: .2, back: '#3c4a6e', belly: '#e7e2c0', tint: '#ffd84f', mark: 'bands', glow: 1 }, { weather: ['storm'], note: ['The stripes light up with the thunder.', '雷声一响，花纹就会发亮。'] }),
  F('cloudchar', 'Cloud Char', '云鲑', ['high'], 1, 1, [22, 50], { high: .3, back: '#7fa6cf', belly: '#ffffff', tint: '#f0a9b8', mark: 'dots' }, { note: ['Thinks the lake is a piece of sky.', '它以为湖是一片天。'] }),
  F('starcarp', 'Star Carp', '星河鲤', ['high'], 3, 1.2, [34, 78], { high: .38, tail: 'veil', back: '#2d3568', belly: '#8e9be0', tint: '#ffe58c', mark: 'dots', glow: 1 }, { times: ['night'], note: ['Wears last night’s stars.', '身上披着昨夜的星星。'] }),
  F('snowtip', 'Snowtip', '雪尖鱼', ['high', 'ice'], 2, .9, [18, 38], { high: .28, back: '#8fb6c4', belly: '#ffffff', tint: '#ffffff', sail: 1 }, { times: ['morning', 'dusk'], note: ['Its fin is the first snow of the year.', '它的背鳍是今年的第一片雪。'] }),
  F('needle', 'Silver Needle', '银针鱼', ['sea'], 1, .8, [20, 42], { high: .14, back: '#6a8fae', belly: '#f4f8fa', tint: '#3e6688', mark: 'line' }, { note: ['Sews the waves together.', '它把浪花一针一针缝起来。'] }),
  F('coralbream', 'Coral Bream', '珊瑚鲷', ['sea'], 1, 1.1, [24, 58], { high: .46, back: '#ee7a68', belly: '#ffe3d2', tint: '#c94b58', sail: .6 }, { note: ['The pride of the bay.', '海湾的骄傲。'] }),
  F('sailback', 'Paper Sail', '纸帆鱼', ['sea'], 3, 1.55, [90, 190], { high: .24, back: '#2f5f9a', belly: '#dfe9ef', tint: '#f2b04a', sail: 1.6, mark: 'bands' }, { weather: ['breeze', 'storm'], note: ['Puts up its sail when the wind is right.', '风来了，它就扬帆。'] }),
  F('moonflounder', 'Moon Flounder', '月影鲽', ['sea', 'tide'], 2, 1, [22, 46], { long: .9, high: .62, tail: 'fan', back: '#a58f74', belly: '#f7f0dc', tint: '#f4e3a0', mark: 'dots' }, { times: ['dusk', 'night'], note: ['Lies still and looks at the moon.', '静静躺着看月亮。'] }),
  F('goby', 'Pebble Goby', '卵石虾虎', ['tide'], 1, .5, [6, 13], { high: .3, tail: 'fan', back: '#98876c', belly: '#e9dcc0', tint: '#5fa3a0', mark: 'dots' }, { note: ['You were looking at it all the time.', '你其实早就看见它了。'] }),
  F('puffer', 'Painted Puffer', '彩绘河豚', ['tide', 'sea'], 2, .7, [12, 28], { long: .78, high: .72, tail: 'fan', back: '#48a79c', belly: '#fff3d0', tint: '#e87f4c', mark: 'dots' }, { times: ['noon', 'morning', 'dusk'], note: ['Holds its breath when it is happy.', '一高兴就鼓起来。'] }),
  F('glasscod', 'Glass Cod', '琉璃鳕', ['ice'], 1, 1.1, [35, 80], { high: .3, back: '#9fd0dc', belly: '#f2fcff', tint: '#5fa5bd', mark: 'line' }, { note: ['You can almost look through it.', '几乎是透明的。'] }),
  F('icelantern', 'Ice Lantern', '冰灯鱼', ['ice'], 3, 1.2, [26, 52], { long: .9, high: .48, tail: 'veil', back: '#4f7fc4', belly: '#d6f2ff', tint: '#9ff0ff', glow: 1, mark: 'bands' }, { times: ['night'], note: ['It lights the way for the others.', '它为同伴点灯引路。'] }),
  F('pumpkin', 'Pumpkin Perch', '南瓜鲈', ['moon'], 1, .9, [16, 36], { high: .5, back: '#d97a2e', belly: '#ffd792', tint: '#7a4522', mark: 'bands', sail: .6 }, { note: ['Smells faintly of soup.', '闻起来有点像南瓜汤。'] }),
  F('papermoon', 'Paper Moonfish', '纸月鱼', ['moon'], 3, .8, [18, 34], { long: .75, high: .7, tail: 'veil', back: '#cfd3ee', belly: '#ffffff', tint: '#a9a4e6', glow: 1 }, { times: ['night'], note: ['Folded by nobody knows who.', '不知是谁折出来的。'] }),
];
export const FISH_BY = Object.fromEntries(FISH.map(f => [f.id, f]));
export const WATERS = { pond: ['Pond', '池塘'], river: ['River', '溪流'], falls: ['Waterfall', '瀑布潭'], garden: ['Garden pond', '庭院水池'], marsh: ['Marsh', '沼泽'], high: ['Mountain lake', '高山湖'], sea: ['Sea', '大海'], tide: ['Rock pools', '潮池'], ice: ['Cold sea', '冰海'], moon: ['Moonlit pond', '月影塘'] };
const LANDS = { isles: ['pond', 'river', 'falls'], bellwater: ['river', 'marsh', 'pond', 'high'], skerry: ['sea', 'tide', 'ice'], castle: ['garden', 'high'], peak: ['high'], haunt: ['moon'], fair: ['pond'] };
const AREAS = { meadow: 'river', falls: 'falls', bw_marsh: 'marsh', bw_orchard: 'pond', bw_bells: 'high', sk_pools: 'tide', sk_ebb: 'tide', sk_snow: 'ice' };
export function kindOf(land, area, y = 0) { const l = Object.hasOwn(LANDS, land) ? LANDS[land] : null; if (!l) return ''; if (land === 'castle' && y > 40) return 'high'; if (area === 'sk_wharf') return y > -.45 ? 'tide' : 'sea'; const k = Object.hasOwn(AREAS, area) ? AREAS[area] : ''; return l.includes(k) ? k : l[0]; }
export const swims = (kind, phase, weather) => FISH.filter(f => f.water.includes(kind) && (!f.times || f.times.includes(phase)) && (!f.weather || f.weather.includes(weather))).map(f => [f, [0, 6, 4, 2][f.rare]]); // the ones that wait for an hour or for the weather are worth waiting for: then they really come
export function choose(kind, sky, roll) { const l = swims(kind, sky.phase, sky.weather); let u = roll() * l.reduce((s, q) => s + q[1], 0); const f = (l.find(q => (u -= q[1]) < 0) || l[0])[0], a = roll(), b = roll(); return { fish: f.id, cm: Math.round((f.size[0] + (f.size[1] - f.size[0]) * (a * .6 + b * .4)) * 10) / 10 }; }

// ------------------------------------------------------------ the bite and the line
export const DT = 1 / 30, HOLD = 2, LONGEST = 180, WINDOW = 1.3, SAFE = [.18, .86]; // WINDOW: so long you may take to pull; SAFE: between these the line is right
export function createBite({ seed, fish }) {
  const D = Object.hasOwn(FISH_BY, fish) ? FISH_BY[fish] : null; if (!D) return null; const roll = rng(seed), ev = [];
  const B = { D, ev, phase: 'wait', n: 0, t: 0, next: 0, nib: 0, tight: .4, far: 1, tired: 0, rush: 0, calm: 0, side: 0, slack: 0, over: 0, tries: 0, was: false, step }, say = type => ev.push(type);
  const wait = (a, b) => { B.phase = 'wait'; B.t = 0; B.next = a + roll() * b; B.nib = roll() < .7 ? B.next - .7 - roll() * .5 : 0; }; wait(2.2, 3.6);
  function step(hold) {
    const tap = hold && !B.was; B.was = !!hold; B.n++; B.t += DT; if (B.phase === 'in' || B.phase === 'off') return;
    if (B.phase === 'wait') { if (B.nib && B.t >= B.nib) { B.nib = 0; say('nibble'); } if (tap && B.t > .5) { say('early'); return wait(1.6, 1.8); } if (B.t >= B.next) { B.phase = 'bite'; B.t = 0; say('bite'); } return; }
    if (B.phase === 'bite') { if (tap) { B.phase = 'play'; B.t = 0; B.calm = 1.2; B.tight = .45; say('hooked'); } else if (B.t > WINDOW) { say('late'); wait(1.6, 2); } return; } // it comes back: no long empty waiting
    // it swims: now and then it runs, and then you give line. Holding brings it nearer and tires it, letting go rests the line
    if (B.rush > 0) { if ((B.rush -= DT) <= 0) { B.rush = 0; B.calm = 1.3 + roll() * 1.5; } } else if ((B.calm -= DT) <= 0) { B.rush = .7 + roll() * .8; B.side = roll() < .5 ? -1 : 1; say('rush'); }
    const might = D.pull * (1 - .55 * B.tired), run = B.rush > 0 ? 1 : 0; B.tight += DT * (hold ? .34 + run * .75 * might : -.62 + run * .34 * might); if (B.tight < 0) B.tight = 0; if (B.tight > 1.08) B.tight = 1.08;
    const good = B.tight > SAFE[0] && B.tight < SAFE[1]; B.far += DT * (hold ? (run ? .02 * might : -(good ? .135 : .07) / (.72 + .36 * D.pull)) : run ? .07 * might : .012); if (B.far > 1.25) B.far = 1.25; if (good) { B.tired += DT * .075; if (B.tired > 1) B.tired = 1; }
    B.over = B.tight >= 1 ? B.over + DT : B.over > DT ? B.over - DT : 0; B.slack = B.tight <= .02 ? B.slack + DT : 0;
    if (B.over > .9 || B.slack > 2.6) { B.phase = 'off'; say('off'); } else if (B.far <= 0) { B.far = 0; B.phase = 'in'; say('in'); }
  }
  return B;
}
// a hand that plays well: for the tests, and to show how it goes
export const goodHand = B => (B.phase === 'bite' ? B.t > .25 : B.phase === 'play' ? (B.rush > 0 ? B.tight < .3 : B.tight < .7) : false);

// what the thumb did: a bit for every HOLD steps, six in a letter
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function createLog() { const l = []; let v = 0, k = 0; return { put(h) { v |= (h ? 1 : 0) << k; if (++k === 6) { l.push(AZ[v]); v = k = 0; } }, get text() { return l.join('') + (k ? AZ[v] : ''); } }; }
export function replay({ seed, fish, log }) {
  if (typeof log !== 'string' || log.length > LONGEST / DT / HOLD / 6 + 1 || !/^[\w-]+$/.test(log)) return null; const B = createBite({ seed, fish }); if (!B) return null;
  for (let i = 0; i < log.length; i++) { const v = AZ.indexOf(log[i]); for (let k = 0; k < 6; k++) for (let s = 0; s < HOLD; s++) { B.step(v >> k & 1); if (B.phase === 'in') return i === log.length - 1 ? { steps: B.n } : null; if (B.phase === 'off') return null; } } return null;
}

// ------------------------------------------------------------ at the service
export const KEEPS = 10 * 60000, MOST = 99, FOOD = [0, 1, 2, 3], PAY = [0, 1, 2, 4], BITE_XP = 26; // FOOD: worth so many snacks; PAY: coins from the cook
const SLACK = 1500, whole = v => (Number.isSafeInteger(v) && v > 0 ? v : 0);
const clean = (o, f) => Object.fromEntries(FISH.filter(q => o && typeof o === 'object' && Object.hasOwn(o, q.id)).map(q => [q.id, f(o[q.id])]).filter(q => q[1]));
export const shown = p => ({ book: clean(p.fishing?.book, q => (whole(q?.n) ? { n: q.n, cm: +q.cm || 0 } : null)), bag: clean(p.fishing?.bag, whole) });
export function goFishing(x, no) {
  const { p, now, args: a } = x, was = p.fishing && typeof p.fishing === 'object' ? p.fishing : {}, o = p.fishing = { n: whole(was.n), run: was.run || null, ...shown(p) }, kind = f => typeof f === 'string' && Object.hasOwn(FISH_BY, f);
  if (a.do === 'cast') { if (typeof a.land !== 'string' || !Object.hasOwn(LANDS, a.land) || !LANDS[a.land].includes(a.water)) no('bad'); const q = choose(a.water, skyAt(now), x.roll); o.run = { id: ++o.n, ...q, seed: Math.floor(x.roll() * 2147483648), at: now }; return { ticket: { id: o.run.id, seed: o.run.seed, fish: q.fish, cm: q.cm } }; }
  if (a.do === 'land') {
    const r = o.run; if (!r || r.id !== a.ticket || now - r.at > KEEPS) no('gone'); const s = replay({ seed: r.seed, fish: r.fish, log: a.log }); if (!s || now - r.at + SLACK < s.steps * DT * 1000) no('bad');
    const had = o.book[r.fish]; o.run = null; o.book[r.fish] = { n: (had?.n || 0) + 1, cm: Math.max(had?.cm || 0, r.cm) }; o.bag[r.fish] = Math.min(MOST, (o.bag[r.fish] || 0) + 1); x.part('fishing'); return { fish: r.fish, cm: r.cm, first: !had, best: !!had && r.cm > had.cm };
  }
  if (a.do === 'feed') { if (!kind(a.fish)) no('bad'); const c = x.mine(a.id); if (!(o.bag[a.fish] > 0)) no('gone'); if (c.level >= MAX_LEVEL) no('not_ready'); take(o, a.fish, 1); x.part('fishing'); x.well([c]); const loved = BY_ID[c.species].family === 'tide', xp = x.xp([c.id], FOOD[FISH_BY[a.fish].rare] * BITE_XP * (loved ? 1.5 : 1)); x.star(c.species, 'fed'); return { id: c.id, xp, loved }; }
  if (a.do === 'bring') { if (a.fish !== undefined && !kind(a.fish)) no('bad'); const l = a.fish ? [a.fish] : Object.keys(o.bag); let n = 0, coins = 0; for (const k of l) { const m = a.fish ? Math.min(1, o.bag[k] || 0) : o.bag[k]; n += m; coins += m * PAY[FISH_BY[k].rare]; if (m) take(o, k, m); } if (!n) no('gone'); p.coins = Math.min(PURSE, (p.coins | 0) + coins); x.part('fishing', 'coins'); return { coins, n }; }
  no('bad');
}
const take = (o, k, n) => { if ((o.bag[k] -= n) <= 0) delete o.bag[k]; };
