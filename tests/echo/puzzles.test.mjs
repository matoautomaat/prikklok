// The puzzles of the eight clever ones: always solvable, only a good answer counts, and the server is the one that says so.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import * as homes from '../../web/sky/echo/rules/homes.js';
import * as H from '../../web/sky/echo/rules/habitat.js';
import { DAY } from '../../web/sky/echo/rules/clock.js';

const answer = g => (g.rounds ? g.rounds.map(q => q.right) : g.kind === 'path' ? g.way : g.stones.flatMap((s, i) => { const j = g.stones.indexOf(s, i + 1); return j > 0 ? [[i, j]] : []; }));
const pair = v => v.length === 2 && /[一-鿿]/.test(v[1]) && !/[一-鿿]/.test(v[0]) && v[0].trim();
test('eight kinds, four sorts, and each has a way out at every visit', () => {
  assert.equal(Object.keys(H.PUZZLES).length, 8); assert.equal(new Set(Object.values(H.PUZZLES)).size, 4);
  for (const id in H.PUZZLES) { assert.ok(H.HABITAT[id], id); for (let n = 0; n < 12; n++) {
    const g = H.puzzleFor(id, n), a = answer(g); assert.deepEqual(g, H.puzzleFor(id, n), 'the same everywhere'); assert.ok(H.solved(g, a), id + n); assert.ok(pair(H.ASKS[g.kind]));
    for (const bad of [null, [], {}, 'x', a.slice(1), [...a, 0], [...a].reverse().map(v => (Number.isInteger(v) ? v + 1 : [v[0], v[0]]))]) assert.equal(H.solved(g, bad), false, id + n + JSON.stringify(bad));
    if (g.kind === 'riddle') for (const q of g.rounds) { assert.ok(pair(q.ask) && q.options.length === 4 && q.options.every(pair)); assert.ok(H.RIDDLES.some(r => r.ask === q.ask && r.options[0] === q.options[q.right])); }
    if (g.kind === 'next') for (const q of g.rounds) { assert.equal(q.options.length, 4); assert.equal(new Set(q.options.map(o => JSON.stringify(o))).size, 4); assert.ok(q.row.filter(s => s.sign === q.options[q.right].sign).length > 1 && q.row.filter(s => s.tone === q.options[q.right].tone).length > 1, 'you could see it coming'); }
    if (g.kind === 'path') assert.ok(g.stones.length >= 14, id + n + ' ' + g.stones.length);
  } }
});
const make = async () => { const db = memoryDb(), core = createCore(db, homes); let now = DAY * 20000, k = 0; const P = { db, wait: ms => { now += ms; }, run: (action, args = {}) => core.run({ staff: 'a', name: 'A', action, args: { rid: 'rid-' + ++k, ...args }, now: now += 900 }) }; await P.run('start', { species: 'bambas' }); return P; };
const no = async (code, f) => assert.rejects(f, e => { assert.equal(e.code, code); return true; });
test('the server checks: where you are, the answer, and only then somebody comes along; the next time another puzzle', async () => {
  const P = await make(); for (const id in H.PUZZLES) {
    const row = H.HABITAT[id], g = H.puzzleFor(id, 0), q = { id, do: 'step', visit: 0, step: 0, answer: answer(g), at: row.wait };
    await no('not_ready', P.run('habitat', { id, do: 'join', visit: 0, at: row.at })); await no('far', P.run('habitat', { ...q, at: [500, 500] })); await no('tune', P.run('habitat', { ...q, answer: [9] })); await no('tune', P.run('habitat', { ...q, answer: null }));
    await P.run('habitat', q); assert.equal((await P.run('habitat', q)).again, true); const a = await P.run('habitat', { id, do: 'join', visit: 0, at: row.at }); assert.equal(a.creature.species, id); assert.equal((await P.run('habitat', { id, do: 'join', visit: 0, at: row.at })).again, true);
    await no('gone', P.run('habitat', { ...q, visit: 1 })); P.wait(DAY * 2); await no('tune', P.run('habitat', { ...q, visit: 1, answer: [] })); await P.run('habitat', { ...q, visit: 1, answer: answer(H.puzzleFor(id, 1)) }); assert.ok((await P.run('habitat', { id, do: 'join', visit: 1, at: row.at })).joined);
  }
  assert.equal((await P.run('hello')).creatures.length, 17);
});
test('who was halfway the old way goes on the old way; the other homes did not change', async () => {
  const P = await make(), row = H.HABITAT.mosso; await P.db.tx('a', async t => { const p = await t.player(); p.homes.mosso = { n: 0, s: row.steps.length, c: null, at: 0 }; await t.savePlayer(p); });
  assert.equal(H.stepsOf(row, 0, H.homeOf({ mosso: { n: 0, s: 1 } }, 'mosso')), row.steps); assert.ok((await P.run('habitat', { id: 'mosso', do: 'join', visit: 0, at: row.at })).joined);
  for (const h of H.HABITATS) if (!H.PUZZLES[h.id]) assert.equal(H.stepsOf(h, 0, H.homeOf({}, h.id)), h.steps);
});
