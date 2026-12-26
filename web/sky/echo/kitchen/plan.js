// WOK TOGETHER: everything about the kitchen game that is only a list or a number. No three.js, no page, no clock: it also runs in node.
// Places are metres of the site of Chen's Garden (places/resto_plan.js): x to the east, z to the south, y up; the floor is at 0.15.
// Who reads it: rules.js (what happens), stage.js (what you see), hud.js (cards and buttons), net.js (friends), bots.js, index.js (the round).
// A number that has to feel right stands in T. The numbers of the stars stand in SHIFTS and are tried out with bots.js.
export const VERSION = 1; // phones with another number do not play together
export const FLOOR = 0.15, TOP = 1.05, HZ = 20, DT = 1 / HZ; // TOP: how high a counter is

// ---------------------------------------------------------------- how it moves and how long it takes (seconds, metres)
export const T = {
  radius: 0.28, speed: 3.7, grip: 38, turn: 16, // grip: how fast you get up to speed (m/s2); turn: how fast you look round (rad/s)
  dash: 8.6, dashFor: 0.18, dashRest: 0.55, bump: 2.6, // bump: how fast somebody else moves when you run into them
  reach: 0.78, cone: 1.45, // from your middle to the edge of the place; how far to the side of your nose (rad)
  aimWeight: 0.42, useful: 0.35, stay: 0.12, // the magnet: what it costs to look past a place, what it saves when a press does something there, what the place you had saves
  beside: 0.12, side: 0.65, sideFrom: -0.4, // a place you nearly touch and stand right before counts as this much ahead of you, also when you look along the counter
  pick: 0.85, // something on the floor
  chop: 2.0, wash: 2.2, autoWork: 0.25, // a thing you lay on the board starts by itself when you stand still this long
  leave: 0.35, // push the stick further than this and you stop working
  throwSpeed: 9, throwFar: 5.2, throwNear: 1.2, throwCone: 0.45, catchR: 0.75, // it goes to a friend with empty hands or a place that takes it, if that lies within the cone
  warn: 4, burn: 9, fire: 14, // after it is ready: it beeps, it is burnt, the pan is on fire
  spread: 7, spreadR: 1.35, maxFires: 5, spray: 1.1, sprayFar: 1.9, sprayCone: 0.6,
  plateBack: 5, // a plate comes back this long after you served it
  soon: 4, // whoever is quick and has fewer than two orders left gets the next one this soon
  count: 3, last: 30, // the count before it begins; the last seconds, when the music goes faster
  roll: 3, rollWarn: 4, // the carts of the last shift: how long they roll, how long before that the bell sounds
};
export const POINTS = { tipMax: 8, combo: 4, miss: 10, rail: 5 }; // tip: up to 8 for speed, times 1..4 for serving in the order of the cards; never below 0 in total; rail: most cards at once

// ---------------------------------------------------------------- what stands still: [x0, z0, x1, z1]. You cannot walk there
export const ROOM = [-25, -5.1, -15.42, 1.9];
export const SOLIDS = {
  stove: [-25, -5.1, -24.05, 0.37], north: [-24.05, -5.1, -15.2, -4.44], south: [-21.82, 1.23, -16.6, 1.9], table: [-20.9, -2.05, -18.3, -0.95],
  hatch: [-15.5, -2.16, -15.2, -0.5], jar: [-16.46, 1.27, -15.9, 1.83], bin: [-22.36, 1.29, -21.88, 1.81], hook: [-25, 0.9, -24.55, 1.4], back: [-15.92, -3.2, -15.4, -2.5],
};
// a cart on wheels has two places for things. half: its half size
export const CART = { half: [0.3, 0.95], slots: [-0.46, 0.46] };

// ---------------------------------------------------------------- places where a press does something
// kind: what it is when a shift says nothing else. at: its middle [x, z]. half: half its size. y: how high things lie on it
const row = (ids, x, step, z, half, more) => Object.fromEntries(ids.map((id, i) => [id, { at: [+(x + i * step).toFixed(3), z], half, y: TOP, ...more }]));
export const SPOTS = {
  ...row(['w1', 'w2', 'w3', 'w4'], 0, 0, 0, [0.42, 0.5], { kind: 'counter' }),
  ...row(['n0'], -23.5, 0, -4.77, [0.34, 0.33], { kind: 'counter' }),
  ...row(['s1', 's2', 's3'], -22.75, 0.65, -4.77, [0.31, 0.33], { kind: 'counter' }),
  ...row(['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7', 'n8'], -20.75, 0.7, -4.77, [0.34, 0.33], { kind: 'counter' }),
  ...row(['k0', 'k1', 'k2', 'k3', 'k4', 'k5'], -21.35, 0, 1.56, [0.4, 0.33], { kind: 'counter' }),
  ...row(['t1', 't2', 't3'], -20.47, 0.87, -1.5, [0.42, 0.55], { kind: 'counter' }), // from both sides: here you hand over
  hatch: { at: [-15.35, -1.33], half: [0.15, 0.72], y: 1.15, kind: 'hatch' },
  back: { at: [-15.66, -2.85], half: [0.26, 0.35], y: 0.95, kind: 'back' }, // the dirty plates
  bin: { at: [-22.12, 1.55], half: [0.24, 0.26], y: 0.75, kind: 'bin' },
  hook: { at: [-24.78, 1.15], half: [0.22, 0.25], y: 0.95, kind: 'hook' }, // here hangs the extinguisher
};
[-3.94, -2.71, -1.49, -0.26].forEach((z, i) => { SPOTS['w' + (i + 1)].at = [-24.42, z]; });
[-21.35, -20.5, -19.7, -18.9, -18.1, -17.3].forEach((x, i) => { SPOTS['k' + i].at = [x, 1.56]; });

// ---------------------------------------------------------------- food
// steps: what has to be done, in this order: 'cut' on a board, 'steam' | 'wok' | 'pot' on the fire. n: how many steps are done; -1: burnt
// Ready for a plate when all steps are done. time: seconds on the fire. color: raw, ready (for the signs and the small shapes)
export const FOODS = {
  dough:    { steps: ['cut', 'steam'], time: 7, name: ['Dumplings', '饺子'], color: ['#f3e6cb', '#fff6e0'] },
  rice:     { steps: ['pot'], time: 8, name: ['Rice', '米饭'], color: ['#e9e2d0', '#ffffff'] },
  egg:      { steps: ['wok'], time: 5, name: ['Egg', '鸡蛋'], color: ['#e8c9a0', '#ffd23f'] },
  chicken:  { steps: ['cut', 'wok'], time: 6, name: ['Chicken', '鸡肉'], color: ['#f5b8a4', '#e8743b'] },
  pepper:   { steps: ['cut'], time: 0, name: ['Sweet pepper', '甜椒'], color: ['#e23b2e', '#f2553f'] },
  beef:     { steps: ['cut', 'wok'], time: 6, name: ['Beef', '牛肉'], color: ['#b83a3c', '#7d4024'] },
  broccoli: { steps: ['cut', 'pot'], time: 5, name: ['Broccoli', '西兰花'], color: ['#4f9a4a', '#6cc24a'] },
  fish:     { steps: ['cut', 'steam'], time: 7, name: ['Fish', '鱼'], color: ['#8fb4c4', '#f4efe2'] },
  scallion: { steps: ['cut'], time: 0, name: ['Scallion', '葱'], color: ['#5fae4e', '#8ed06c'] },
  noodle:   { steps: ['pot'], time: 6, name: ['Noodles', '面条'], color: ['#f0d58a', '#ffe28f'] },
  duck:     { steps: ['cut'], time: 0, name: ['Roast duck', '烤鸭'], color: ['#a9502a', '#c4632f'] },
  pancake:  { steps: ['steam'], time: 5, name: ['Pancakes', '薄饼'], color: ['#eadcb8', '#fff3d2'] },
  cucumber: { steps: ['cut'], time: 0, name: ['Cucumber', '黄瓜'], color: ['#3f8a48', '#a9d98a'] },
};
export const FOOD_IDS = Object.keys(FOODS), COOK = { steam: 'steamer', wok: 'wok', pot: 'pot' }; // which place does which step ('cut' is 'board')
export const BURNS = { steamer: false, wok: true, pot: true }; // steam never burns

// ---------------------------------------------------------------- dishes. parts: every food, ready; the order on the plate does not matter. pay: points. wait: how patient the card is (s)
export const DISHES = {
  dumplings:  { parts: ['dough'], pay: 20, wait: 75, name: ['Steamed dumplings', '蒸饺'] },
  friedrice:  { parts: ['rice', 'egg'], pay: 28, wait: 80, name: ['Egg fried rice', '蛋炒饭'] },
  sweetsour:  { parts: ['chicken', 'pepper'], pay: 34, wait: 85, name: ['Sweet and sour chicken', '咕咾鸡'] },
  beefgreen:  { parts: ['beef', 'broccoli'], pay: 40, wait: 90, name: ['Beef with broccoli', '西兰花牛肉'] },
  soup:       { parts: ['noodle', 'scallion'], pay: 28, wait: 80, name: ['Noodle soup', '葱花汤面'] },
  fishginger: { parts: ['fish', 'scallion'], pay: 34, wait: 85, name: ['Steamed fish', '清蒸鱼'] },
  duckroll:   { parts: ['duck', 'pancake', 'cucumber'], pay: 44, wait: 95, name: ['Duck pancakes', '烤鸭卷饼'] },
};
export const DISH_IDS = Object.keys(DISHES);

// ---------------------------------------------------------------- the five shifts. Every one has ONE new thing
// put: what stands on a spot: 'board' | 'sink' | 'rack' | 'steamer' | 'wok' | 'pot' | 'crate:<food>'; a spot that is not named is a counter
// off: spots and solids that are not there. first: the first cards, always the same; after that a shuffled bag of dishes
// gap: seconds between two cards, for 1, 2, 3, 4 people. stars: points for 1, 2, 3 stars, for 1, 2, 3, 4 people.
const BASE = { s1: 'steamer', s2: 'steamer', s3: 'steamer', k0: 'counter', k1: 'rack', k3: 'board', k4: 'board' };
export const SHIFTS = [
  { id: 'learn', name: ['First dumplings', '第一笼饺子'], tip: ['Take, chop, steam, serve', '拿菜，切好，蒸熟，上菜'], long: 150, burns: false, dirty: false, plates: 4, dishes: { dumplings: 1 }, first: ['dumplings', 'dumplings'],
    put: { ...BASE, n4: 'crate:dough' }, off: ['back', 'hook', 'w1', 'w2', 'w3', 'w4'], carts: [], gap: [15, 9.5, 7.5, 6], stars: [[80, 250, 470], [140, 380, 670], [200, 520, 850], [270, 700, 1030]] },
  { id: 'fire', name: ['Hot woks', '火旺锅热'], tip: ['Take it off before it burns', '别烧糊了，快出锅'], long: 180, burns: true, dirty: false, plates: 4, dishes: { friedrice: 2, dumplings: 1 }, first: ['friedrice', 'dumplings'],
    put: { ...BASE, w1: 'pot', w2: 'pot', w3: 'wok', w4: 'wok', n0: 'crate:rice', n1: 'crate:egg', n4: 'crate:dough' }, off: ['back'], carts: [], gap: [15.5, 9, 7, 6], stars: [[80, 300, 680], [200, 560, 960], [300, 780, 1180], [370, 950, 1250]] },
  { id: 'plates', name: ['Pile of plates', '盘子山'], tip: ['Dirty plates come back. Wash them', '脏盘子回来了，洗一洗'], long: 180, burns: true, dirty: true, plates: 4, dishes: { sweetsour: 2, friedrice: 2, dumplings: 1 }, first: ['sweetsour', 'dumplings'],
    put: { ...BASE, w1: 'pot', w2: 'pot', w3: 'wok', w4: 'wok', k0: 'sink', k5: 'board', n0: 'crate:rice', n1: 'crate:egg', n4: 'crate:dough', n5: 'crate:chicken', n6: 'crate:pepper' }, off: [], carts: [], gap: [17, 10, 8, 6.6], stars: [[70, 260, 480], [160, 480, 830], [240, 680, 1080], [300, 850, 1230]] },
  { id: 'split', name: ['Two sides', '左右厨房'], tip: ['The kitchen is cut in two. Throw it across', '厨房分两边，扔过去吧'], long: 180, burns: true, dirty: true, plates: 5, dishes: { beefgreen: 2, soup: 2, fishginger: 2 }, first: ['soup', 'fishginger'],
    put: { ...BASE, w1: 'pot', w2: 'pot', w3: 'wok', w4: 'wok', k0: 'sink', k5: 'board', n4: 'crate:fish', n5: 'crate:scallion', n6: 'crate:noodle', n7: 'crate:beef', n8: 'crate:broccoli' }, off: ['n3'],
    carts: [{ from: [-19.6, -3.2] }, { from: [-19.6, 0.14] }], gap: [23, 14, 11, 8.5], stars: [[45, 170, 330], [90, 320, 560], [100, 360, 680], [200, 620, 980]] },
  { id: 'newyear', name: ['New Year rush', '年夜饭'], tip: ['Halfway the carts roll. Find the other way round', '半场推车会动，换条路走'], long: 210, burns: true, dirty: true, plates: 5, dishes: { friedrice: 2, dumplings: 2, fishginger: 2, soup: 1, duckroll: 2 }, first: ['dumplings', 'friedrice', 'duckroll'],
    put: { ...BASE, w1: 'pot', w2: 'pot', w3: 'wok', w4: 'wok', k0: 'sink', k5: 'board', n0: 'crate:rice', n1: 'crate:egg', n2: 'crate:pancake', n3: 'crate:dough', n4: 'crate:fish', n5: 'crate:scallion', n6: 'crate:noodle', n7: 'crate:duck', n8: 'crate:cucumber' }, off: [],
    carts: [{ from: [-22.5, -2.65], to: [-19.6, -3.2] }, { from: [-19.6, 0.14], to: [-22.5, -0.25] }], gap: [20, 11, 8.5, 6.6], stars: [[90, 300, 540], [170, 530, 900], [260, 780, 1240], [330, 1000, 1480]] },
];
export const CALM = [1.35, 1.1, 1, 1]; // how much longer a card waits, for 1, 2, 3, 4 people
export const MORE_PLATES = [0, 0, 1, 1];
export const PEOPLE = 4, COOKS = n => Math.max(2, Math.min(PEOPLE, n)); // alone you have two cooks
export const SPAWN = [[-17.6, 0.2, -1.571], [-21.6, 0.2, 1.571], [-17.6, -3.1, -1.571], [-21.6, -3.1, 1.571]]; // x, z, yaw. The first is in the east, the second in the west: needed in shift 4
export const opens = (i, stars) => i === 0 || (stars[SHIFTS[i - 1].id] | 0) >= 1 || (stars[SHIFTS[i].id] | 0) >= 1; // a star of your own in it counts too: you may have come there with a friend
export const starsOf = (shift, people, points) => { const l = SHIFTS[shift].stars[Math.max(1, Math.min(PEOPLE, people)) - 1]; return points >= l[2] ? 3 : points >= l[1] ? 2 : points >= l[0] ? 1 : 0; };

// The places of one shift, always in the same order: rules.js, stage.js and net.js use the number in this list.
// -> [{ id, kind, food, x, z, y, hx, hz, cart }]   cart: which cart it is on, or -1 (then x, z move with it: cartAt)
export function stationsOf(shift) {
  const s = SHIFTS[shift], l = [];
  for (const [id, q] of Object.entries(SPOTS)) { if (s.off.includes(id)) continue; const [kind, food = ''] = (s.put[id] || q.kind).split(':'); l.push({ id, kind, food, x: q.at[0], z: q.at[1], y: q.y, hx: q.half[0], hz: q.half[1], cart: -1 }); }
  s.carts.forEach((c, i) => CART.slots.forEach((dz, j) => l.push({ id: 'c' + i + 'ab'[j], kind: 'counter', food: '', x: c.from[0], z: c.from[1] + dz, y: TOP, hx: CART.half[0], hz: 0.44, cart: i })));
  return l;
}
export const solidsOf = shift => Object.entries(SOLIDS).filter(([id]) => !SHIFTS[shift].off.includes(id)).map(([, b]) => b);
// where cart i stands when k (0..1) of the way is done
export const cartAt = (shift, i, k = 0) => { const c = SHIFTS[shift].carts[i], to = c.to || c.from, e = k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k); return [c.from[0] + (to[0] - c.from[0]) * e, c.from[1] + (to[1] - c.from[1]) * e]; };
export const rollAt = shift => (SHIFTS[shift].carts.some(c => c.to) ? SHIFTS[shift].long / 2 : 0); // seconds after the start; 0: they never roll

// ---------------------------------------------------------------- the lens: it stands still and sees the whole kitchen
// Lying phone and PC: from the south (screen right = east). Standing phone: from the east (screen right = north), so the long side of the kitchen goes up the screen.
export const VIEWS = {
  wide: { to: [-20.1, 0.4, -1.7], pitch: 56, dist: 14.6, yaw: 0, right: [1, 0], up: [0, -1] },
  tall: { to: [-19.4, 0.4, -1.6], pitch: 56, dist: 40, yaw: Math.PI / 2, right: [0, -1], up: [-1, 0] },
};
export const CUT = { y: 1.75, east: -15.22, south: [1.86, 0.16], tops: [[-21.9, 1.2, -16.5, 1.9, 1.06], [-21, -2.1, -18.2, -0.9, 1.06], [-24.94, -5.03, -24, 0.4, 1.02], [-24.05, -5.03, -15.2, -4.4, 1.06], [-15.75, -4.36, -14, 1.8, FLOOR + 0.03]] }; // what the real kitchen leaves out during a round: all above y, all east of east, the south wall, and everything that lies on the counters ([x0, z0, x1, z1, above y])
// These have to be on the screen, with room for the sign above them
export const MUST_SEE = [[-24.45, 1.6, -3.94], [-24.45, 1.6, -0.26], [-22.8, 1.75, -4.75], [-21.5, 1.75, -4.75], [-20.75, 1.5, -4.75], [-15.85, 1.5, -4.75], [-15.35, 1.35, -2.05], [-15.35, 1.35, -0.6], [-21.35, 1.5, 1.55], [-17.3, 1.5, 1.55], [-22.12, 1.1, 1.55], [-24.7, 1.3, 1.1], [-24.7, 0.15, 1.6], [-15.7, 0.15, 1.2]];
const cam = v => { const a = v.pitch * Math.PI / 180, h = Math.cos(a) * v.dist, from = [v.to[0] + Math.sin(v.yaw) * h, v.to[1] + Math.sin(a) * v.dist, v.to[2] + Math.cos(v.yaw) * h], f = [-Math.sin(v.yaw) * Math.cos(a), -Math.sin(a), -Math.cos(v.yaw) * Math.cos(a)], r = [Math.cos(v.yaw), 0, -Math.sin(v.yaw)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; return { from, f, r, u }; };
const flat = (c, p) => { const d = [p[0] - c.from[0], p[1] - c.from[1], p[2] - c.from[2]], dot = q => d[0] * q[0] + d[1] * q[1] + d[2] * q[2], z = dot(c.f); return [dot(c.r) / z, dot(c.u) / z]; };
// The part of the screen that is free for the kitchen: [x0, y0, x1, y1]. The cards lie above it, the thumbs beside or below it. inset: { t, r, b, l } of the phone (px)
export function freeOf(W, H, inset = {}, touch = true) {
  const { t = 0, r = 0, b = 0, l = 0 } = inset; if (W < H) return [22, t + 108, W - 22, H - b - (touch ? 200 : 30)];
  return touch ? [Math.max(l + 146, W * 0.237), Math.max(t, 6) + 44, W - Math.max(r, 40) - 84, H - Math.max(b, 6) - 24] : [W * 0.13, 84, W * 0.87, H - 40];
}
// -> { from, to, fov, offset: [x, y], scale, wide, right, up }   camera.position, lookAt(to), fov, and camera.setViewOffset(W, H, offset[0], offset[1], W, H)
export function lensOf(W, H, inset, touch) {
  const wide = W >= H, v = wide ? VIEWS.wide : VIEWS.tall, c = cam(v), [x0, y0, x1, y1] = freeOf(W, H, inset, touch); let l = 9, r = -9, d = 9, u = -9;
  for (const p of MUST_SEE) { const q = flat(c, p); l = Math.min(l, q[0]); r = Math.max(r, q[0]); d = Math.min(d, q[1]); u = Math.max(u, q[1]); }
  const s = Math.min((x1 - x0) / (r - l), (y1 - y0) / (u - d)); return { from: c.from, to: v.to, fov: Math.atan(H / 2 / s) * 360 / Math.PI, offset: [W / 2 + s * (l + r) / 2 - (x0 + x1) / 2, H / 2 - s * (d + u) / 2 - (y0 + y1) / 2], scale: s, wide, right: v.right, up: v.up };
}
// where a point of the site is on the screen (px)
export const seen = (L, W, H, p) => { const q = flat(cam(L.wide ? VIEWS.wide : VIEWS.tall), p); return [W / 2 + L.scale * q[0] - L.offset[0], H / 2 - L.scale * q[1] - L.offset[1]]; };
// How big a card is: five of them always fit beside the clock
export const cardOf = (W, H) => (W < H ? { w: Math.min(56, (W - 20 - 84) / 5 - 4), h: 66, gap: 4 } : W < 760 ? { w: 44, h: 56, gap: 3 } : W < 1100 ? { w: 46, h: 60, gap: 3 } : { w: 66, h: 80, gap: 6 });

export const say = (pair, lang) => pair[lang === 'zh' ? 1 : 0];
