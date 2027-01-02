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
test('the round table: three friends and the lions, nobody sees another hand, and who leaves is played on by a lion', async () => {
  const K = await import('../../web/sky/echo/rules/cards.js'), W = await world('an', 'bo', 'cy', 'di'); let a = (await W.do('an', { do: 'open', g: 'cards', n: 4 })).table; const id = a.id; assert.equal(a.s, undefined);
  await assert.rejects(W.do('cy', { do: 'go', id }), e => e.code === 'not_yours'); await W.do('bo', { do: 'join', id }); a = (await W.do('an', { do: 'go', id })).table; assert.ok(a.s); assert.equal(a.seats.length, 4); assert.equal(a.seats.filter(q => q.bot !== undefined).length, 2);
  await assert.rejects(W.do('cy', { do: 'join', id }), e => e.code === 'full'); const real = () => W.db.S.boards[id] ?? W.db.S.boards.get?.(id); const T = () => { const t = real(); return t.data ?? t; };
  for (const who of ['an', 'bo', 'cy']) { const r = (await W.do(who, { do: 'look', id })).table, txt = JSON.stringify(r); assert.ok(!('h' in r.s) && !('d' in r.s) && !txt.includes('seed')); assert.deepEqual(r.s.hand, r.me < 0 ? [] : T().S.h[r.me]); assert.equal(r.me < 0, who === 'cy'); }
  const me = {}; for (const w of ['an', 'bo']) me[w] = (await W.do(w, { do: 'look', id })).table.me; let n = 0;
  while (!T().S.o && n++ < 12) { const S = T().S, w = ['an', 'bo'].find(q => me[q] === S.t); assert.ok(w, 'it is always a person who is waited for'); W.step(3000); const r = await W.do(w, { do: 'move', id, n: S.n, m: K.bot(S, S.t, 1, n) }); assert.ok(!r.wrong); }
  if (!T().S.o) { await W.do('bo', { do: 'leave', id }); while (!T().S.o) { const S = T().S; assert.equal(S.t, me.an); W.step(3000); const r = await W.do('an', { do: 'move', id, n: S.n, m: K.bot(S, S.t, 1, 5) }); assert.ok(!r.wrong); } } const o = (await W.do('an', { do: 'look', id })).table.o; assert.ok(o.win >= -1 && o.win < 4);
});
test('last lantern against the lions: played again before it counts', async () => {
  const K = await import('../../web/sky/echo/rules/cards.js'), W = await world('an'); const q = (await W.do('an', { do: 'solo', g: 'cards', lv: 2, n: 3 })).solo, S = K.start(q.seed, 3), l = []; while (!S.o) { const m = K.bot(S, S.t, S.t === q.me ? 0 : q.lv, q.seed); l.push(m); K.play(S, S.t, m); } W.step(90000);
  const R = K.start(q.seed, 3), bad = l.slice(); let at = -1; for (let i = 0; i < l.length && at < 0; i++) { if (R.t !== q.me && K.legal(R, R.t).length > 1) at = i; K.play(R, R.t, l[i]); } bad.length = l.length - 1; await assert.rejects(W.do('an', { do: 'done', id: q.id, l: bad }), e => e.code === 'bad', 'not to the end'); const r = await W.do('an', { do: 'done', id: q.id, l }); assert.deepEqual(r.o, S.o); assert.equal(r.heroXP, B.XP);
});
test('the words of the tables: every one once, in both languages, and every ending has its own', async () => {
  const { readFile } = await import('node:fs/promises'), txt = await readFile(new URL('../../web/sky/echo/tables/words.js', import.meta.url), 'utf8'), keys = [...txt.matchAll(/(?:^|[,{]) *([a-z][a-z0-9]*): \[/gmi)].map(m => m[1]), twice = keys.filter((k, i) => keys.indexOf(k) !== i);
  assert.ok(keys.length > 90); assert.deepEqual(twice, []); const M = await import('../../web/sky/echo/rules/moon.js'), L = await import('../../web/sky/echo/rules/cards.js'); for (const k of [...M.CARDS, ...L.ELEMENTS, 'found', 'riddle', 'gave', 'left', 'away', 'lantern', 'long']) assert.ok(keys.includes(k), k);
});
test('the missing moon lamp at the service: what lies under the cloth is told to nobody before the end', async () => {
  const K = await import('../../web/sky/echo/rules/moon.js'), W = await world('an', 'bo', 'cy'); const id = (await W.do('an', { do: 'open', g: 'moon', n: 5 })).table.id; await W.do('bo', { do: 'join', id }); await W.do('an', { do: 'go', id }); const T = () => { const t = W.db.S.boards[id] ?? W.db.S.boards.get?.(id); return t.data ?? t; }, me = {}; for (const w of ['an', 'bo']) me[w] = (await W.do(w, { do: 'look', id })).table.me;
  let n = 0; while (!T().S.o && n++ < 200) { const S = T().S; for (const w of ['an', 'bo', 'cy']) { const s = (await W.do(w, { do: 'look', id })).table.s; for (const k of ['x', 'h', 'seed']) assert.ok(!(k in s)); s.l.forEach((e, i) => { if (S.l[i].by >= 0 && ![S.l[i].s, S.l[i].by].includes(me[w])) assert.equal(e.c, -2); }); } const w = ['an', 'bo'].find(q => me[q] === S.t); assert.ok(w); W.step(3000); const r = await W.do(w, { do: 'move', id, n: S.n, m: K.bot(S, S.t, 2, 9) }); assert.ok(!r.wrong); }
  const r = (await W.do('cy', { do: 'look', id })).table; assert.ok(r.o); assert.deepEqual(r.s.x, T().S.x);
});
test('who looks on: the picture that is sent around fits, can be read back, and holds no secret', async () => {
  for (const g of ['cards', 'moon']) { const V = await import(`../../web/sky/echo/tables/${g}.js`), K = V.rules; for (let n = 0; n < 40; n++) { const c = K.SEATS[0] + n % (K.SEATS[1] - 1), S = K.start(n, c); while (!S.o) {
    const b = V.paint(S); assert.match(b, /^[\x20-\x7e]{1,200}$/); assert.equal(b, V.paint(K.seen(S, 0)), 'a phone can send it without knowing more'); const q = V.unpaint(b, { n: S.n }); assert.ok(q, b); assert.equal(q.t, S.t); assert.deepEqual(q.left, S.h.map(h => h.length)); assert.deepEqual(q.hand, []); assert.equal(V.paint(q), b); K.play(S, S.t, K.bot(S, S.t, 1, n)); } }
    for (const bad of ['', '9', '3zzz', 'x'.repeat(200), '2//9900+', '5400-----00000AAA99']) assert.equal(V.unpaint(bad, { n: 1 }), null, bad); }
});
test('two games against the phone at the same time: the one you go back to still counts', async () => {
  const K = await import('../../web/sky/echo/rules/cards.js'), W = await world('an'), q = (await W.do('an', { do: 'solo', g: 'cards', lv: 2, n: 3 })).solo; await W.do('an', { do: 'solo', g: 'chess', lv: 0 });
  const S = K.start(q.seed, 3), l = []; while (!S.o) { const m = K.bot(S, S.t, S.t === q.me ? 0 : q.lv, q.seed); l.push(m); K.play(S, S.t, m); } W.step(90000);
  const r = await W.do('an', { do: 'done', id: q.id, l }); assert.deepEqual(r.o, S.o); assert.equal(r.heroXP, B.XP); await assert.rejects(W.do('an', { do: 'done', id: q.id, l }), e => e.code === 'gone', 'only once');
});
