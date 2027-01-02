// The Missing Moon Lamp, the mystery at the round table: what is dealt, who shows what to whom, that nothing leaks, and the three strengths.   node --test tests/echo/moon.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../web/sky/echo/rules/moon.js';

const set = (x, h, b = []) => Object.assign(G.start(1, h.length), { x, h, b });
test('nineteen cards: one of each kind under the cloth, the same number for everybody, the rest open', () => {
  for (let s = 0; s < 80; s++) { const c = 2 + s % 4, S = G.start(s, c); assert.deepEqual(S.x.map(G.KIND), [0, 1, 2]); assert.equal(new Set(S.h.map(h => h.length)).size, 1); assert.equal(S.b.length, 16 % c); assert.deepEqual([...S.x, ...S.b, ...S.h.flat()].sort((a, b) => a - b), [...Array(19).keys()]); }
  for (let m = 0; m < 252; m++) assert.equal(G.pack(G.unpack(m)), m);
});
test('the first who has one shows it, only to who asked, and the same one again', () => {
  const S = set([0, 6, 13], [[1, 2, 7, 8, 14], [3, 4, 9, 10, 15], [5, 11, 12, 16, 17]], [18]), ask = (...q) => G.pack(q); assert.ok(G.play(S, 0, ask(3, 9, 16))); const e = S.l[0]; assert.equal(e.by, 1); assert.ok([3, 9].includes(e.c));
  assert.equal(G.seen(S, 0).l[0].c, e.c); assert.equal(G.seen(S, 1).l[0].c, e.c); assert.equal(G.seen(S, 2).l[0].c, -2); assert.equal(G.seen(S, -1).l[0].c, -2); assert.equal(G.play(S, 1, ask(0, 6, 13)), false); assert.equal(G.play(S, 0, ask(0, 6, 13)), false, 'one ask in a turn'); assert.ok(G.play(S, 0, G.END)); assert.equal(S.t, 1);
  assert.ok(G.play(S, 1, ask(0, 6, 17))); assert.equal(S.l[1].by, 2); assert.ok(G.play(S, 1, G.END)); assert.ok(G.play(S, 2, ask(0, 6, 13))); assert.equal(S.l[2].by, -1); assert.ok(G.play(S, 2, G.END));
  assert.equal(G.play(S, 0, ask(3, 9, 16)), false, 'another room than the last time'); const again = e.c === 3 ? ask(3, 10, 15) : ask(4, 9, 15); if (e.c === 3) { assert.ok(G.play(S, 0, again)); assert.equal(S.l[3].c, 3); }
});
test('to say it: right wins, wrong asks no more but still shows; all wrong: nobody', () => {
  let S = set([0, 6, 13], [[1, 2], [3, 4]]); assert.ok(G.play(S, 0, G.SAY + G.pack([0, 6, 13]))); assert.deepEqual(S.o, { win: 0, why: 'found' }); assert.deepEqual(G.seen(S, 1).x, [0, 6, 13]);
  S = set([0, 6, 13], [[1, 2], [3, 4]]); assert.ok(G.play(S, 0, G.SAY + G.pack([1, 6, 13]))); assert.equal(S.o, null); assert.equal(S.t, 1); assert.ok(!('x' in G.seen(S, 0))); assert.ok(G.play(S, 1, G.pack([1, 6, 13]))); assert.equal(S.l[0].by, 0); assert.ok(G.play(S, 1, G.END)); assert.equal(S.t, 1); assert.ok(G.play(S, 1, G.SAY + G.pack([2, 6, 13]))); assert.equal(S.o.win, -1);
  for (const m of [-1, 252, 299, 552, 1000, 1.5, '3', null, undefined, NaN]) assert.equal(G.play(G.start(2, 3), 0, m), false, String(m)); assert.equal(G.play(G.start(2, 3), 0, G.END), false);
});
test('nothing leaks, and what is thought out is always true', () => {
  for (let g = 0; g < 60; g++) { const S = G.start(g, 2 + g % 4); while (!S.o) { for (let s = -1; s < S.c; s++) { const v = G.seen(S, s); for (const k of ['x', 'h', 'seed']) assert.ok(!(k in v), k); for (const [i, e] of v.l.entries()) if (S.l[i].by >= 0 && S.l[i].s !== s && S.l[i].by !== s) assert.equal(e.c, -2);
      if (s >= 0) for (const lv of [0, 1, 2]) { const K = G.know(v, lv); S.x.forEach((c, i) => assert.ok(K.left[i].includes(c))); S.h.forEach((h, q) => h.forEach(c => assert.ok(K.P[c] & (1 << q)))); } } const v = G.seen(S, S.t); assert.equal(G.bot(v, S.t, 2, 5), G.bot(S, S.t, 2, 5), 'the computer does not peek'); assert.ok(G.can(S, S.t, G.bot(S, S.t, g % 3, 5))); G.play(S, S.t, G.bot(S, S.t, g % 3, 5)); } }
});
test('whole games end, and every strength is better than the one before', () => {
  const duel = (hi, lo, c) => { let w = 0, l = 0, n = 0; for (let g = 0; g < 240; g++) { const S = G.start(g * 17 + 3, c), at = g % c; while (!S.o) assert.ok(G.play(S, S.t, G.bot(S, S.t, S.t === at ? hi : lo, g))); n += S.n; assert.ok(S.o.why === 'found', 'somebody finds it'); S.o.win === at ? w++ : l++; } return [w, l, Math.round(n / 240)]; };
  for (const [hi, lo] of [[1, 0], [2, 1]]) for (const c of [2, 4]) { const [w, l, n] = duel(hi, lo, c); console.log(`# ${hi} against ${lo}, ${c} at the table: ${w} of ${w + l}, ${n} moves`); assert.ok(w > (w + l) / c * 1.1, `${hi}>${lo} with ${c}: ${w}:${l}`); assert.ok(n > 8 && n < 90); }
});
