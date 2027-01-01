// BOARD GAMES: chess by the real rules, and the three strengths of the computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../../web/sky/echo/rules/chess.js';
const fen = f => { const [b, t, c, e, h] = f.split(' '); return C.read(b.split('/').reverse().map(r => r.replace(/\d/g, n => '.'.repeat(n))).join(''), t === 'b' ? 1 : 0, [...'KQkq'].reduce((s, k, i) => s | (c.includes(k) ? 1 << i : 0), 0), e === '-' ? -1 : sq(e), +h || 0); };
const sq = s => s.charCodeAt(0) - 97 + (s.charCodeAt(1) - 49) * 8, mv = s => sq(s) + sq(s.slice(2)) * 64 + (s[4] ? { n: 2, b: 3, r: 4, q: 5 }[s[4]] * 4096 : 0);
const run = (S, l) => { for (const m of l.split(' ')) assert.ok(C.play(S, S.t, mv(m)), m); return S; };

test('exactly as many moves as chess has, in six well known positions', () => {
  for (const [f, l] of [['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', [20, 400, 8902]], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', [48, 2039, 97862]], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', [14, 191, 2812, 43238]],
    ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -', [6, 264, 9467]], ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -', [44, 1486, 62379]], ['r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - -', [46, 2079, 89890]]]) l.forEach((n, i) => assert.equal(C.count(fen(f), i + 1), n, f + ' ' + (i + 1)));
});
test('mate, stalemate, castling, en passant, promotion', () => {
  let S = run(C.start(), 'f2f3 e7e5 g2g4 d8h4'); assert.deepEqual(S.o, { win: 1, why: 'mate' }); assert.equal(C.legal(S).length, 0); assert.equal(C.turnOf(S), -1); assert.equal(C.checked(S), sq('e1'));
  S = fen('7k/5Q2/6K1/8/8/8/8/8 b - -'); assert.deepEqual(S.o, { win: -1, why: 'stalemate' });
  S = run(C.start(), 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 e1g1'); assert.equal(S.b.slice(4, 8), '.RK.'); S = run(C.start(), 'e2e4 a7a6 e4e5 d7d5 e5d6'); assert.equal(S.b[sq('d5')], '.'); assert.equal(S.b[sq('d6')], 'P');
  S = fen('8/P6k/8/8/8/8/8/K7 w - -'); assert.ok(!C.play(S, 0, mv('a7a8')), 'to what?'); assert.ok(C.play(S, 0, mv('a7a8n'))); assert.equal(S.b[sq('a8')], 'N');
  S = fen('4k3/8/8/8/8/5r2/8/4K2R w K -'); assert.ok(!C.legal(S).includes(mv('e1g1')), 'not through a square that is under attack');
});
test('the draws: three times the same, fifty moves, nothing left to mate with, agreed', () => {
  let S = run(C.start(), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1'); assert.equal(S.o, null); run(S, 'f6g8'); assert.deepEqual(S.o, { win: -1, why: 'three' });
  S = fen('4k3/8/8/8/8/8/R7/4K3 w - - 99'); run(S, 'a2a3'); assert.equal(S.o.why, 'fifty'); S = fen('4k3/8/8/8/8/8/3r4/4K3 w - -'); run(S, 'e1d2'); assert.equal(S.o.why, 'bare');
  S = C.start(); assert.ok(C.play(S, 0, C.DRAW)); assert.ok(!C.play(S, 0, C.DRAW), 'asked once'); assert.ok(C.play(S, 1, C.DRAW)); assert.equal(S.o.why, 'agreed');
  S = C.start(); C.play(S, 0, C.DRAW); C.play(S, 0, mv('e2e4')); assert.equal(S.d, 0, 'my own move leaves my question there'); C.play(S, 1, mv('e7e5')); assert.equal(S.d, -1, 'playing on is a no');
  S = C.start(); assert.ok(C.play(S, 1, C.GIVE)); assert.deepEqual(S.o, { win: 0, why: 'gave' });
});
test('nobody plays what is not a move', () => { const S = C.start(), was = JSON.stringify(S); for (const m of [0, -1, 1e9, 1.5, NaN, null, 'e2e4', mv('e2e5'), mv('e7e5')]) assert.ok(!C.play(S, 0, m)); assert.ok(!C.play(S, 1, mv('e7e5'))); assert.ok(!C.play(S, 7, mv('e2e4'))); assert.equal(JSON.stringify(S), was); });
test('the computer: always a real move, the same for the same seed, sees a mate, and the strong one beats the calm one', () => {
  assert.equal(C.bot(fen('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - -'), 0, 2), mv('d1d8')); assert.equal(C.bot(fen('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - -'), 0, 1), mv('d1d8'));
  const game = (a, b, seed) => { const S = C.start(); while (!S.o && S.n < 240) { const m = C.bot(S, S.t, S.t ? b : a, seed); assert.ok(C.play(S, S.t, m), 'move ' + m); } return S; };
  const S = game(1, 0, 5); assert.equal(JSON.stringify(S), JSON.stringify(game(1, 0, 5)));
  let w = 0; for (let i = 0; i < 4; i++) { const q = game(...(i & 1 ? [0, 2] : [2, 0]), i); if (q.o?.win === (i & 1)) w++; assert.ok(!q.o || q.o.win !== 1 - (i & 1), 'the calm one never beats the strong one here'); } assert.ok(w >= 3, 'the strong one won ' + w + ' of 4');
});
