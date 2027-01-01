// BOARD GAMES: the tables as the service keeps them (rules/boards.js): two players, nobody is believed, nobody is punished.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb, boxBoards } from '../../web/sky/echo/rules/memory.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import * as B from '../../web/sky/echo/rules/boards.js';
import * as C from '../../web/sky/echo/rules/chess.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
const sq = s => s.charCodeAt(0) - 97 + (s.charCodeAt(1) - 49) * 8, mv = s => sq(s) + sq(s.slice(2)) * 64, T0 = 1.8e12;
async function world(...who) {
  const db = memoryDb(), core = createCore(db, { HOMES: [] }), W = { now: T0, db, core }, R = rng(7); W.do = (staff, args) => core.run({ staff, action: 'board', args, now: W.now, roll: R }); W.step = ms => { W.now += ms; };
  for (const s of who) { await core.run({ staff: s, action: 'start', args: { species: 'bambas' }, now: W.now - 1e6, roll: R }); db.S.players[s].hero = heroOf(db.S.players[s]); } return W;
}
const sit = async W => { const a = (await W.do('an', { do: 'open', g: 'chess' })).table, b = (await W.do('bo', { do: 'join', id: a.id })).table, side = b.me ? ['an', 'bo'] : ['bo', 'an']; return { id: a.id, side }; };
const play = async (W, { id, side }, l) => { let r; for (const [i, m] of l.entries()) { W.step(4000); const now = (await W.do(side[i % 2], { do: 'look', id })).table; r = await W.do(side[i % 2], { do: 'move', id, n: now.n, m: mv(m) }); assert.ok(!r.wrong, m); } return r; };
const LONG = 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 b1c3 g8f6 d2d3 d7d6 c1g5 h7h6 g5h4 g7g5 h4g3 c8g4 c3d5 c6d4 d5c7 d8c7 c2c3 d4f3'.split(' ');

test('two sit down and play; the service looks at every move and tells nobody who the other is', async () => {
  const W = await world('an', 'bo', 'cy'), G = await sit(W); let r = await W.do(G.side[0], { do: 'look' }); assert.equal(r.table.id, G.id); assert.equal(r.table.me, 0); assert.ok(!JSON.stringify(r).includes('"bo"') && !JSON.stringify(r).includes('"an"'));
  r = await W.do(G.side[0], { do: 'move', id: G.id, n: 0, m: mv('e2e5') }); assert.ok(r.wrong); assert.equal(r.table.n, 0); r = await W.do(G.side[1], { do: 'move', id: G.id, n: 0, m: mv('e7e5') }); assert.ok(r.wrong, 'not your turn');
  r = await W.do(G.side[0], { do: 'move', id: G.id, n: 0, m: mv('e2e4') }); assert.equal(r.table.n, 1); r = await W.do(G.side[0], { do: 'move', id: G.id, n: 0, m: mv('d2d4') }); assert.equal(r.table.n, 1, 'the same turn twice does nothing');
  await assert.rejects(W.do('cy', { do: 'move', id: G.id, n: 1, m: mv('e7e5') }), e => e.code === 'not_yours'); await assert.rejects(W.do('cy', { do: 'join', id: G.id }), e => e.code === 'full'); r = await W.do('cy', { do: 'look', id: G.id }); assert.equal(r.table.me, -1); assert.equal(r.table.s.b[28], 'P', 'who watches sees the board');
  for (const a of [{}, { do: 'open', g: '__proto__' }, { do: 'open', g: 'chess', lv: 9 }, { do: 'join', id: 'x' }, { do: 'done', id: 1, l: [] }, { do: 'move', id: 'abcdefgh', n: 0, m: 0 }]) await assert.rejects(W.do('cy', a), e => ['bad', 'gone'].includes(e.code), JSON.stringify(a));
});
test('a finished game is worth a little, for both, once, and not more than a few times', async () => {
  const W = await world('an', 'bo'), xp = s => W.db.S.players[s].hero.xp + W.db.S.players[s].hero.level * 1e6, was = [xp('an'), xp('bo')];
  for (let i = 0; i < 5; i++) { const G = await sit(W); await play(W, G, LONG); W.step(3000); let r = await W.do(G.side[0], { do: 'move', id: G.id, n: 22, m: C.GIVE }); assert.deepEqual(r.table.o, { win: 1, why: 'gave' }); assert.equal(r.heroXP, i < B.MANY ? B.XP : undefined); r = await W.do(G.side[1], { do: 'look', id: G.id }); assert.equal(r.heroXP, i < B.MANY ? B.XP : undefined, 'the other gets his when he looks'); r = await W.do(G.side[1], { do: 'look', id: G.id }); assert.equal(r.heroXP, undefined); W.step(6e4); }
  assert.ok(xp('an') > was[0] && xp('bo') > was[1]); W.step(B.EVERY); const G = await sit(W); const r = await W.do(G.side[0], { do: 'move', id: G.id, n: 0, m: C.GIVE }); assert.equal(r.heroXP, undefined, 'giving up at once is no game');
});
test('who walks away or loses the line: it waits, then it is over and nobody lost; who comes back in time plays on', async () => {
  const W = await world('an', 'bo'); let G = await sit(W); await play(W, G, ['e2e4', 'e7e5']); W.step(B.AWAY - 20e3); let r = await W.do(G.side[0], { do: 'look', id: G.id }); assert.equal(r.table.o, null); r = await W.do(G.side[1], { do: 'look' }); assert.equal(r.table.id, G.id, 'a page that was loaded again finds its game'); assert.equal(r.table.o, null);
  W.step(B.AWAY - 10e3); await W.do(G.side[0], { do: 'look', id: G.id }); W.step(20e3); r = await W.do(G.side[0], { do: 'look', id: G.id }); assert.deepEqual(r.table.o, { win: -1, why: 'away' }); r = await W.do(G.side[1], { do: 'look' }); assert.ok(!r.table || r.table.o);
  G = await sit(W); await W.do(G.side[1], { do: 'leave', id: G.id }); r = await W.do(G.side[0], { do: 'look', id: G.id }); assert.deepEqual(r.table.o, { win: -1, why: 'left' });
  const a = (await W.do('an', { do: 'open', g: 'chess' })).table; await W.do('an', { do: 'leave', id: a.id }); await assert.rejects(W.do('bo', { do: 'join', id: a.id }), e => e.code === 'gone', 'an empty table');
});
test('once more: the other way round, and whoever asks second sits down at the same table', async () => {
  const W = await world('an', 'bo'), G = await sit(W); await W.do(G.side[0], { do: 'move', id: G.id, n: 0, m: C.GIVE }); const a = await W.do(G.side[1], { do: 'again', id: G.id }); assert.ok(a.table.open); const l = await W.do(G.side[0], { do: 'look', id: G.id }); assert.equal(l.table.next, a.table.id); const b = await W.do(G.side[0], { do: 'again', id: G.id }); assert.equal(b.table.id, a.table.id); assert.ok(!b.table.open); assert.equal(b.table.me, 1, 'who had white has black now');
});
test('against the computer: the service plays it again before it counts', async () => {
  const W = await world('an'), { solo } = await W.do('an', { do: 'solo', g: 'chess', lv: 1 }), S = C.start(), l = []; while (!S.o) { const m = S.n > 30 && S.t === solo.me ? C.GIVE : C.bot(S, S.t, 1, solo.seed); l.push(m); C.play(S, S.t, m); }
  await assert.rejects(W.do('an', { do: 'done', id: solo.id, l: l.slice(0, -1) }), e => e.code === 'bad', 'not finished'); await assert.rejects(W.do('an', { do: 'done', id: solo.id, l: [mv('e2e5'), ...l] }), e => e.code === 'bad'); W.step(2e5); assert.ok(S.n >= C.ENOUGH, 'a game of ' + S.n);
  const r = await W.do('an', { do: 'done', id: solo.id, l }); assert.equal(r.heroXP, B.XP); assert.deepEqual(r.o, S.o); await assert.rejects(W.do('an', { do: 'done', id: solo.id, l }), e => e.code === 'gone', 'a ticket counts once');
});
test('two pages of one browser share their tables', () => { const m = new Map(), box = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, a = boxBoards(box), b = boxBoards(box); a.put({ id: 'abcdefgh', at: 1 }); assert.equal(b.get('abcdefgh').at, 1); });
