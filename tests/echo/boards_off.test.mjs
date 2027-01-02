// The stone tables while the service has no place for shared games yet (supabase/echo3.sql has not been run): alone against the computer everything works, with its experience;
// "with a friend" gives a plain refusal and nothing else is touched.   node --test tests/echo/boards_off.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { createCore } from '../../web/sky/echo/rules/core.js'; import { memoryDb } from '../../web/sky/echo/rules/memory.js'; import { heroOf } from '../../web/sky/echo/rules/hero.js'; import * as B from '../../web/sky/echo/rules/boards.js'; import { rng } from '../../web/sky/echo/rules/rand.js';
import { sayNo } from '../../supabase/functions/echo/server.js';
const T0 = 1.8e12, missing = async () => { throw Object.assign(new Error('relation "public.echo_boards" does not exist'), { code: '42P01' }); };
async function world() { const db = memoryDb(), tx = db.tx; db.tx = (staff, fn) => tx(staff, t => fn(Object.assign(t, { board: missing, saveBoard: missing, sweepBoards: missing }))); const core = createCore(db, { HOMES: [] }), R = rng(7), W = { now: T0, db, run: (action, args) => core.run({ staff: 'an', action, args, now: W.now, roll: R }) }; await W.run('start', { species: 'bambas' }); db.S.players.an.hero = heroOf(db.S.players.an); return W; }

for (const g of Object.keys(B.GAMES)) test(`${g}: alone, from the first move to the experience, without the table`, async () => {
  const W = await world(); assert.equal((await W.run('board', { do: 'look' })).table, null); const { solo: q } = await W.run('board', { do: 'solo', g, lv: 0, n: B.GAMES[g].SEATS[0] }), G = B.GAMES[g], S = G.start(q.seed, q.n), l = [];
  for (let i = 0; i < 1200 && !S.o; i++) { const s = G.turnOf(S), m = G.bot(S, s, q.lv, q.seed); assert.ok(G.play(S, s, m)); l.push(m); } assert.ok(S.o, 'played to the end'); W.now += B.LEAST + 1000; const r = await W.run('board', { do: 'done', id: q.id, l }); assert.deepEqual(r.o, S.o); if (S.n >= G.ENOUGH) assert.equal(r.heroXP, B.XP);
});
test('with a friend: refused, nothing is left behind, and alone goes on working', async () => {
  const W = await world(), before = JSON.stringify(W.db.S.players.an); await assert.rejects(W.run('board', { do: 'open', g: 'chess' }), e => { assert.deepEqual(sayNo(e, () => {}), { status: 400, body: { code: 'refused', message: 'refused' } }); return e.code === '42P01'; });
  assert.equal(JSON.stringify(W.db.S.players.an), before); assert.ok((await W.run('board', { do: 'solo', g: 'four', lv: 1 })).solo.id);
});
test('the page says so in plain words and keeps its buttons', () => { const s = readFileSync(new URL('../../web/sky/echo/tables/tables.js', import.meta.url), 'utf8'); assert.ok(s.includes("e?.code === 'refused' ? 'notyet' : 'noline'")); assert.ok(readFileSync(new URL('../../web/sky/echo/tables/words.js', import.meta.url), 'utf8').includes('notyet: [')); });
