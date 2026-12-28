// Cooking (web/sky/echo/rules/cook.js and web/sky/echo/cook): the rules can be worked out again from the list, nothing is ever the same thing twice in a row, somebody who does nothing never loses anything, words and pictures are there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DISHES, createRun, replay, levelOf, RATE, MOST, PRESS, FREE, UP, DOWN, LEFT, RIGHT, TURN } from '../../web/sky/echo/rules/cook.js';
import { createGame, HEARD, toneAt } from '../../web/sky/echo/cook/game.js';
import { WORDS } from '../../web/sky/echo/cook/words.js';
import { PICS, DISH_PICS } from '../../web/sky/echo/cook/pics.js';
import { ACTS, THINGS } from '../../web/sky/echo/acts/rules.js';
const ALL = Object.keys(DISHES);
// somebody who does every step as it should be; off: ticks too late, skip: steps where the wrong thing (or nothing) is done
export function cook(dish, seed = 1, level = 2, { off = 0, skip = [] } = {}) {
  const R = createRun(dish, seed, level); let n = 0, at = -1, k = '';
  while (!R.done && n++ < 9000) { R.tick(); if (R.phase !== 'do') continue; const p = R.step, s = R.s, bad = skip.includes(R.i);
    if (p.k === 'way') { if (s.u % 12 === 11) R.put(bad ? UP + (s.l[s.n] - UP + 1) % 4 : s.l[s.n]); }
    else if (p.k === 'wait') { if (s.u === (bad ? 5 : s.at + off)) R.put(p.by); }
    else if (p.k === 'ring') { if (bad ? Math.abs(s.x - s.aim) > s.g + 60 : Math.abs(s.x - s.aim) < s.w * 0.6) R.put(PRESS); }
    else if (p.k === 'fast') { if (bad ? !s.on : s.u % 6 === 0) R.put(PRESS); }
    else if (p.k === 'pour') { if (!s.on) R.put(PRESS); else if (!bad && s.q + s.v > s.line) R.put(FREE); }
    else if (p.k === 'beat') { if (!s.on) R.put(PRESS); else if (!bad && s.since === s.n * p.P + off) R.put(PRESS); }
    else if (p.k === 'flare') { if (!bad && s.u === s.at + 6 + off) R.put(p.by); }
    else if (p.k === 'stir') { if (bad ? true : s.u % 2) R.put(TURN + (bad ? 16 : 1)); } }
  return R;
}

test('whole numbers only, no clock, no dice of its own: the same in the browser and in the service', () => {
  const src = readFileSync(new URL('../../web/sky/echo/rules/cook.js', import.meta.url), 'utf8'), code = src.replace(/\/\/.*$/gm, ''); assert.doesNotMatch(code, /Math\.(random|sin|cos|atan2|pow|exp|sqrt|hypot)|Date|performance|import /);
  for (const d of ALL) for (const l of [0, 1, 2]) { const R = createRun(d, 12345, l), whole = o => { for (const k in o) if (typeof o[k] === 'number') assert.ok(Number.isInteger(o[k]), `${d} ${k} ${o[k]}`); }; for (let i = 0; i < 3000 && !R.done; i++) { R.tick(); if (R.phase === 'do') { whole(R.s); if (i % 7 === 0) R.put([PRESS, FREE, UP, TURN + 3, LEFT, RIGHT, DOWN][i % 49 / 7]); } } }
});
test('done as it should be every dish is a star, in 12 to 35 seconds, and the list gives the same again', () => {
  for (const d of ALL) for (const l of [0, 1, 2]) for (let s = 0; s < 40; s++) { const R = cook(d, s * 7919 - 90000, l); assert.ok(R.done, d); assert.equal(R.result.tier, 3, `${d} level ${l} seed ${s}: ${R.marks}`); const sec = R.now / RATE; assert.ok(sec > 12 && sec < 35, `${d} ${sec}`); assert.ok(R.log.length <= MOST * 2); assert.deepEqual(replay(d, s * 7919 - 90000, l, JSON.parse(JSON.stringify(R.log))), R.result); }
});
test('one step wrong: only OK, and it is served; two: it fails, and why is said; far too late: burnt', () => {
  for (const d of ALL) { const n = DISHES[d].steps.length; for (let i = 0; i < n; i++) { const R = cook(d, 5, 2, { skip: [i] }); assert.equal(R.marks[i], 0, `${d} ${DISHES[d].steps[i].n}: ${R.marks}`); assert.equal(R.result.tier, 1, d); assert.equal(R.marks.length, n); for (let j = i + 1; j < n; j++) { const Q = cook(d, 5, 2, { skip: [i, j] }); assert.equal(Q.result.tier, 0, d); assert.ok(Q.result.why); assert.equal(Q.marks.length, j + 1, 'it stops there'); } }
    const w = DISHES[d].steps.findIndex(s => s.k === 'wait'); if (w >= 0) { const R = createRun(d, 3, 2); const Q = cook(d, 3, 2, { off: 400 }); assert.equal(Q.result.why, 'burnt', d); assert.ok(R); } }
});
test('a list that is no true run is refused', () => {
  const R = cook('noodles', 9, 2), l = R.log, no = x => assert.equal(replay('noodles', 9, 2, x), null); no(null); no([...l, l.at(-2) + 5, PRESS]); no([1, PRESS, ...l]); no(l.map(String)); no(l.map((v, i) => (i === 2 ? l[0] - 1 : v))); no([...l.slice(0, -2), 1e9, PRESS]); no(l.map(v => v + 0.5)); no(new Array(MOST * 2 + 2).fill(1));
  const cut = replay('noodles', 9, 2, l.slice(0, -2)); assert.ok(cut === null || cut.tier <= R.result.tier && cut.marks.at(-1) < 2, 'who walks away in the middle gains nothing by it');
  assert.equal(replay('toString', 9, 2, l), null); assert.equal(replay('noodles', 0.5, 2, l), null); assert.notDeepEqual(replay('noodles', 10, 2, l), R.result, 'another seed is another dish');
});
test('never the same action twice in a row, three to five steps, every kind somewhere', () => {
  const kinds = new Set(); for (const d of ALL) { const S = DISHES[d].steps; assert.ok(S.length >= 3 && S.length <= 5, d); assert.ok(THINGS[DISHES[d].thing] !== undefined || d === 'wok', d); S.forEach((s, i) => { kinds.add(s.k); if (i) assert.notEqual(s.k, S[i - 1].k, `${d} ${s.n}`); }); } assert.deepEqual([...kinds].sort(), ['beat', 'fast', 'flare', 'pour', 'ring', 'stir', 'wait', 'way']);
  for (let s = 0; s < 200; s++) { const R = cook('noodles', s, 2); assert.ok(R.done); } const R = createRun('noodles', 4, 2); while (R.i < 4) { R.tick(); if (R.phase === 'do') { const s = R.s; if (s.k === 'way') R.put(s.l[s.n]); else if (s.k === 'stir') { if (s.u % 2) R.put(TURN + 1); } else if (s.k === 'wait') { if (s.u === s.at) R.put(UP); } else R.put(PRESS); } } for (let i = 1; i < R.s.l.length; i++) assert.notEqual(R.s.l[i], R.s.l[i - 1]);
});
test('the first dish of a kind forgives more, later a little less', () => {
  assert.deepEqual([0, 1, 4, 5, 99, -1, undefined].map(levelOf), [0, 1, 1, 2, 2, 0, 0]); const w = l => { const R = createRun('noodles', 1, l); while (R.i < 2) { R.tick(); if (R.phase === 'do') R.put(R.s.k === 'way' ? R.s.l[0] : TURN + 1); } return [R.s.w, R.s.g]; }; const a = w(0), b = w(1), c = w(2); assert.ok(a[0] > b[0] && b[0] > c[0] && a[1] > b[1] && b[1] > c[1]); assert.ok(c[0] * 2 >= RATE * 0.4, 'perfect is at least 0.4 s wide');
});
test('fingers, mouse and keys: what counts is when you did it, not when a picture came', () => {
  let T = 1000; const G = createGame({ dish: 'noodles', seed: 3, level: 2, now: () => T }), run = ms => { T += ms; return G.update(); }; run(0); while (G.R.phase !== 'do') run(40); G.down(1, 100, 100, T); G.move(1, 101, 112, T); assert.equal(G.R.phase, 'do'); G.move(1, 102, 140, T); assert.equal(G.R.phase, 'end'); assert.equal(G.R.marks[0], 2); G.move(1, 102, 240, T); G.up(1, T);
  while (G.R.i < 1 || G.R.phase !== 'do') run(40); let a = 0; G.down(1, 200, 100, T); while (G.R.phase === 'do') { T += 33; for (let i = 0; i < 2; i++) { a += Math.PI * 2 * 1.2 * 0.0165; G.move(1, 150 + 50 * Math.cos(a), 100 + 50 * Math.sin(a), T); } G.update(); } G.up(1, T); assert.equal(G.R.marks[1], 2, 'one round and a bit in a second');
  while (G.R.i < 2 || G.R.phase !== 'do') run(40); while (G.R.s.at - G.R.s.u > 11) run(16); const left = (G.R.s.at - G.R.s.u) * 20; T += 240; G.key('up', true, T - 240 + left); assert.equal(G.R.marks[2], 2, 'a slow picture: the key counts at its own moment');
});
test('a phone that was put away does not go on cooking', () => { let T = 0; const G = createGame({ dish: 'noodles', seed: 3, level: 2, now: () => T }); T = 10; G.update(); T += 60000; G.update(); assert.ok(G.R.now <= RATE * 0.26); });
test('words: at most five, English and Chinese; a picture for every step and every dish; friends hear a step that exists', () => {
  for (const k in WORDS) { const [en, zh] = WORDS[k]; assert.ok(en && zh, k); assert.match(zh, /[\u4e00-\u9fff]/); if (DISHES.noodles && ALL.some(d => DISHES[d].steps.some(s => s.n === k))) assert.ok(en.split(' ').length <= 5, en); }
  for (const d of ALL) { assert.ok(DISH_PICS[d], d); for (const s of DISHES[d].steps) { assert.ok(WORDS[s.n], s.n); assert.ok(PICS[s.n], s.n); const h = HEARD[d][s.n]; assert.ok(Number.isInteger(h), `${d} ${s.n}`); if (ACTS[d]) assert.ok(h < ACTS[d].steps.length, `${d} ${s.n}`); } }
});
test('how it looks while it cooks: pale, golden at the right moment, black at the end', () => { const s = { at: 200, g: 34, burn: 295 }, t = u => toneAt({ ...s, u }); assert.equal(t(0), 0); assert.equal(t(200), 1); assert.equal(t(295), 2); let was = -1; for (let u = 0; u <= 295; u++) { assert.ok(t(u) >= was); was = t(u); } });
// a heap that only counts and checks
import { paintCook, COOKS, FRAME } from '../../web/sky/echo/cook/paint.js';
import { thing } from '../../web/sky/echo/acts/paint.js';
const heap = () => { const H = { tris: 0, base() {}, eye() {}, put(s, ...n) { assert.ok(s?.P); assert.ok(n.every(v => v === undefined || Number.isFinite(v) || typeof v === 'string' || Array.isArray(v) && v.every(Number.isFinite)), 'put ' + n); H.tris += s.I.length / 3; }, tube(x, y, z, l, n = 18) { assert.ok([x, y, z].every(Number.isFinite) && l.every(q => Number.isFinite(q[0]) && Number.isFinite(q[1]))); H.tris += (l.length - 1) * n * 2; }, rope(l, r, c, n = 5) { assert.ok(l.flat().every(Number.isFinite)); H.tris += l.length * n * 2; }, disc(x, y, z, r) { assert.ok([x, y, z, r].every(Number.isFinite) && r >= 0, `disc ${[x, y, z, r]}`); H.tris += 12; } }; return H; };
// plays a dish through the fingers' side of it (game.js), a picture every 1/30 s, and draws all of it
function film(dish, seed, skip, off = 0, wok = null) {
  let T = 0, most = 0; const G = createGame({ dish, seed, level: 2, now: () => T }), M = {}, F = { l: [0, 0, 0], r: [0, 0, 0], top: 0.9 }; let i = -1, shown = 0;
  for (let n = 0; n < 3000 && !(G.V.tier !== undefined && G.V.over > 2.4); n++) { T += 1000 / 30; G.update(); const R = G.R, V = G.V, s = R.s, p = R.step; if (R.phase === 'do' && !R.done) { const bad = skip.includes(R.i); if (i !== R.i) { i = R.i; } if (p.k === 'way') { if (s.u > 6) G.key(['up', 'right', 'down', 'left'][(s.l[s.n] - UP + (bad ? 1 : 0)) % 4], true); } else if (p.k === 'wait') { if (s.u >= (bad ? off ? 1e9 : 4 : s.at)) G.key(p.by === UP ? 'up' : 'press', true); } else if (p.k === 'fast') { if (!bad || !s.on) { G.key('press', true); G.key('press', false); } } else if (p.k === 'pour') { if (!s.on) G.key('press', true); else if (!bad && s.q > s.line - 20) G.key('press', false); } else if (p.k === 'beat') { if (!s.on || !bad && s.since % p.P < 2) { G.key('press', true); G.key('press', false); } } else if (p.k === 'flare') { if (!bad && s.u > s.at + 3) G.key('up', true); } else if (p.k === 'ring') { if (bad ? Math.abs(s.x - s.aim) > s.g + 60 : Math.abs(s.x - s.aim) < s.g) { G.key('press', true); G.key('press', false); } } else if (p.k === 'stir') { for (let j = 0; j < 2; j++) R.put(TURN + (bad ? 16 : 1)); } }
    for (const side of [1, -1]) { const L = heap(), W = heap(); paintCook(dish, V, { L, W, F, side, t: T / 1000, M: side > 0 ? M : (M.other ||= {}), dt: 1 / 30, low: true, pot: [-side * 0.31, 0.62], sink: [0, 0.5], wok }); most = Math.max(most, L.tris + W.tris); for (const h of [F.l, F.r]) assert.ok(h.every(Number.isFinite), `${dish} ${V.n}`); shown++; } FRAME[dish].at?.(V); assert.ok((FRAME[dish].near?.(V) || 1) > 0); }
  return { G, most, shown };
}
test('every picture of every dish can be drawn, well done, burnt and in a mess, and it stays light', () => {
  assert.deepEqual(Object.keys(COOKS).sort(), [...ALL].sort()); for (const d of ALL) { assert.ok(FRAME[d], d); const n = DISHES[d].steps.length, wait = DISHES[d].steps.findIndex(s => s.k === 'wait'); for (const [skip, off] of [[[], 0], [[0, 1], 0], [[n - 2, n - 1], 0], ...(wait < 0 ? [] : [[[wait], 1]])]) { const r = film(d, 11, skip, off); assert.ok(r.G.V.tier !== undefined, d); assert.equal(r.G.V.tier === 0, skip.length > 0, `${d} without ${skip}: ${r.G.R.marks}`); assert.ok(r.most < 26000, `${d} ${r.most}`); } }
  const said = { set: 0, toss: 0 }; film('wok', 5, [], 0, { here: [0, 0.1, 0.7], toss: () => { said.toss++; return []; }, set(...a) { assert.ok(a.slice(0, 5).every(Number.isFinite)); said.set++; } }); assert.ok(said.set > 100 && said.toss >= 4);
});
test('a dish with one mistake looks it, on every plate and glass', () => { for (const n in THINGS) { const a = heap(), b = heap(), w = heap(); thing(n, a, w, 0, 0, 0, 0, 1, 1, 1, true, { tone: 1, tier: 3 }); thing(n, b, w, 0, 0, 0, 0, 1, 1, 1, true, { tone: 1, tier: 1 }); if (n === 'plates') assert.equal(a.tris, b.tris); else assert.ok(b.tris > a.tris, n); } });
