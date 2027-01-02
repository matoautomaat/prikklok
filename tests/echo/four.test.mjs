// Four in a row at the stone tables: what wins, what may not be, and whether the computer is as strong as it says.   node --test tests/echo/four.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../web/sky/echo/rules/four.js';

const go = (...l) => { const S = G.start(); for (const m of l) assert.ok(G.play(S, S.t, m), `move ${m}`); return S; };
test('a line lying, standing and both slopes', () => {
  assert.deepEqual(go(0, 0, 1, 1, 2, 2, 3).o, { win: 0, why: 'four' }); assert.deepEqual(go(0, 1, 0, 1, 0, 1, 0).w.sort((a, b) => a - b), [0, 7, 14, 21]);
  assert.equal(go(0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3).o.win, 0); assert.equal(go(6, 5, 5, 4, 4, 3, 4, 3, 3, 0, 3).o.win, 0); assert.equal(go(6, 0, 6, 1, 5, 2, 5, 3).o.win, 1);
  const S = go(4, 0, 5, 0, 6, 0); assert.equal(S.o, null); assert.ok(G.play(S, 0, 1)); assert.equal(S.o, null, 'a line does not run on round the edge');
});
test('what may not be: a full column, out of turn, after the end, nonsense', () => {
  const S = go(0, 0, 0, 0, 0, 0); for (const m of [0, 7, -1, 1.5, '1', null, undefined, NaN]) assert.equal(G.play(S, 0, m), false); assert.equal(G.play(S, 1, 1), false); assert.equal(G.play(S, 2, 1), false); assert.deepEqual(G.legal(S), [1, 2, 3, 4, 5, 6]);
  assert.ok(G.play(S, 1, G.GIVE)); assert.deepEqual(S.o, { win: 0, why: 'gave' }); assert.equal(G.play(S, 0, 1), false); assert.equal(G.turnOf(S), -1);
});
test('a full board is a draw', () => {
  const S = G.start(); let n = 0; const fill = () => { if (S.n === 42) return true; if (++n > 2e5) return false; for (const m of G.legal(S)) { const was = structuredClone(S); G.play(S, S.t, m); if ((!S.o || S.o.win < 0) && fill()) return true; Object.assign(S, was); } return false; };
  assert.ok(fill()); assert.deepEqual(S.o, { win: -1, why: 'full' });
});
test('the computer takes the four, and keeps yours away', () => {
  for (const lv of [1, 2]) { assert.equal(G.bot(go(0, 6, 1, 6, 2, 5), 0, lv, 3), 3); assert.equal(G.bot(go(0, 6, 1, 6, 2), 1, lv, 3), 3); } assert.equal(G.bot(go(0, 6, 1, 6, 2, 5), 0, 0, 3), 3);
});
test('three strengths, each really stronger, and quick enough for a phone', () => {
  const match = (a, b, games) => { let w = 0; for (let g = 0; g < games; g++) { const S = G.start(), A = g & 1; while (!S.o) { const t = S.t; assert.ok(G.play(S, t, G.bot(S, t, t === A ? a : b, g * 97 + 5))); } w += S.o.win === A ? 1 : S.o.win < 0 ? .5 : 0; } return w / games; };
  const x = match(1, 0, 20), y = match(2, 1, 8); assert.ok(x >= .75, `clever against calm ${x}`); assert.ok(y >= .6, `strong against clever ${y}`);
  const t = performance.now(); G.bot(go(3, 3, 2, 4), 0, 2, 1); assert.ok(performance.now() - t < 1500, `${performance.now() - t} ms`);
});
