// Last Lantern, the card game at the round table: what fits, what the signs do, that no hand is ever shown to another, and the three strengths.   node --test tests/echo/lantern.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../web/sky/echo/rules/cards.js';
import { shuffle, rng } from '../../web/sky/echo/rules/rand.js';

const C = (el, sign) => [...Array(96).keys()].find(c => { const k = G.cardOf(c); return k.el === el && k.sign === sign; });
const table = (hands, pile, more = {}) => { const S = G.start(1, hands.length), used = new Set([...hands.flat(), pile]); S.h = hands.map(h => h.slice()); S.p = [pile]; S.e = G.cardOf(pile).el; S.d = [...Array(96).keys()].filter(c => !used.has(c)); return Object.assign(S, more); };
test('ninety-six cards, every one once, seven each, a plain number to begin with', () => {
  const n = {}; for (let c = 0; c < 96; c++) { const k = G.cardOf(c), q = k.el + k.sign; n[q] = (n[q] || 0) + 1; } assert.equal(Object.keys(n).length, 46); assert.ok(Object.entries(n).every(([k, v]) => v === (k.startsWith('-1') ? 4 : 2)));
  for (let s = 0; s < 60; s++) { const S = G.start(s, 2 + s % 3); assert.ok(S.h.every(h => h.length === 7)); assert.ok(+G.cardOf(S.p[0]).sign > 0); assert.deepEqual([...S.h.flat(), ...S.d, ...S.p].sort((a, b) => a - b), [...Array(96).keys()]); }
});
test('the same element or the same sign fits, a rainbow always, and it needs an element', () => {
  const S = table([[C(0, '5'), C(1, '3'), C(1, '4'), 88], [C(2, '1')]], C(0, '3')); assert.deepEqual(G.legal(S, 0), [C(0, '5'), C(1, '3'), 188, 288, 388, 488, G.DRAW]); assert.deepEqual(G.legal(S, 1), []);
  for (const m of [C(1, '4'), 88, 588, 100 + C(0, '5'), G.KEEP, -1, 1.5, '3', null]) assert.equal(G.play(S, 0, m), false, String(m)); assert.equal(G.play(S, 1, C(2, '1')), false); assert.ok(G.play(S, 0, 388)); assert.equal(S.e, 2); assert.equal(S.t, 1);
  assert.equal(G.fits(table([[0], [1]], C(0, '3'), { p: [88], e: 1 }), C(0, '3')), false, 'on a rainbow only the chosen element');
});
test('rest, turn, gift and storm', () => {
  const few = [C(3, '1'), C(3, '2')], T = (sign, n = 3, m) => { const c = sign === 'storm' ? 92 : C(0, sign), S = table([[c, ...few], ...Array.from({ length: n - 1 }, (_, i) => [C(2, String(i + 1)), C(2, String(i + 4))])], C(0, '8')); assert.ok(G.play(S, 0, m ?? c)); return S; };
  assert.equal(T('rest').t, 2); assert.equal(T('turn').t, 2); assert.equal(T('turn').w, -1); assert.equal(T('turn', 2).t, 0); assert.equal(T('rest', 2).t, 0); let S = T('gift'); assert.equal(S.t, 2); assert.equal(S.h[1].length, 4); S = T('storm', 4, 292); assert.equal(S.t, 2); assert.equal(S.h[1].length, 5); assert.equal(S.e, 1);
});
test('taking a card: it may be laid at once or kept, and only that one', () => {
  const S = table([[C(1, '1'), C(0, '2')], [C(2, '1')]], C(0, '8')); S.d.push(C(0, '4')); assert.ok(G.play(S, 0, G.DRAW)); assert.equal(S.t, 0); assert.deepEqual(G.legal(S, 0), [C(0, '4'), G.KEEP]); assert.equal(G.play(S, 0, C(0, '2')), false); assert.ok(G.play(S, 0, G.KEEP)); assert.equal(S.t, 1); assert.equal(S.h[0].length, 3);
  S.d.push(C(3, '5')); assert.ok(G.play(S, 1, G.DRAW)); assert.equal(S.t, 0, 'it does not fit: the next one');
});
test('no card left wins; the last one may be any', () => { const S = table([[C(0, 'gift')], [1, 2]], C(0, '8')); assert.ok(G.play(S, 0, C(0, 'gift'))); assert.deepEqual(S.o, { win: 0, why: 'lantern' }); assert.equal(G.turnOf(S), -1); });
test('nobody is shown what another one holds, or what comes next', () => {
  for (let g = 0; g < 30; g++) { const S = G.start(g, 4), other = s => { const q = G.seen(S, s), txt = JSON.stringify(q); assert.ok(!('h' in q) && !('d' in q) && !('seed' in q) && !('m' in q)); if (s >= 0) assert.deepEqual(q.hand, S.h[s]); else assert.deepEqual(q.hand, []); assert.deepEqual(q.left, S.h.map(h => h.length)); if (s !== S.t) assert.ok(q.k < 0); for (const e of q.a) assert.ok(!('got' in e)); return txt; };
    for (let i = 0; i < 40 && !S.o; i++) { for (const s of [-1, 0, 1, 2, 3]) other(s); const v = G.seen(S, S.t); assert.deepEqual(G.legal(v, S.t), G.legal(S, S.t)); assert.equal(G.bot(v, S.t, 2, 7), G.bot(S, S.t, 2, 7), 'the computer does not peek'); G.play(S, S.t, G.bot(S, S.t, i % 3, 7)); } }
});
test('whole games: always an end, no card lost, and the strong one wins more', () => {
  let n = 0, most = 0; const wins = [0, 0]; for (let g = 0; g < 500; g++) { const c = 2 + g % 3, S = G.start(g * 31, c); while (!S.o) { assert.ok(G.play(S, S.t, G.bot(S, S.t, S.t === g % c ? 2 : 0, g))); if (S.n % 9 === 0) assert.equal(new Set([...S.h.flat(), ...S.d, ...S.p]).size, 96); } most = Math.max(most, S.n); n += S.n; if (c === 2) wins[S.o.win === g % c ? 0 : 1]++; }
  assert.ok(most <= G.LONG); assert.ok(n / 500 > 15 && n / 500 < 90, `${n / 500} moves`); assert.ok(wins[0] > wins[1] * 1.15, wins.join(' : ')); console.log(`# ${(n / 500).toFixed(0)} moves, strong : calm ${wins.join(' : ')}`);
});
