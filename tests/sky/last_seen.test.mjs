// When somebody was last in the game (the owner, 29-12-2026: "i want to see last online of players"): the words, who is in the list, and that only who plays together is in it.
//   node --test tests/sky/last_seen.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { agoWords, away, createSeen } from '../../web/sky/echo/last_seen.js';
import { createCore, rough } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR, NOON = new Date(2026, 11, 29, 12, 0).getTime(), tick = () => new Promise(r => setTimeout(r, 0));

test('the words, in English and Chinese, with yesterday by the clock of the phone', () => {
  const at = (ms, zh) => agoWords(ms, zh, NOON); assert.deepEqual([0, -5, 5 * MIN, HOUR, 3 * HOUR, 11 * HOUR, 13 * HOUR, 30 * HOUR, 3 * DAY, 31 * DAY, 60 * DAY].map(ms => at(ms)), ['just now', 'just now', '5 min ago', '1 hour ago', '3 hours ago', '11 hours ago', 'yesterday', 'yesterday', '3 days ago', '31 days ago', 'more than a month ago']);
  assert.equal(agoWords(2 * HOUR, false, new Date(2026, 11, 29, 1, 0).getTime()), '2 hours ago', 'not yesterday when it was just before midnight'); for (const ms of [0, 5 * MIN, HOUR, 5 * HOUR, DAY, 3 * DAY, 90 * DAY]) assert.match(at(ms, true), /[\u4e00-\u9fff]/); assert.equal(at(5 * MIN, true), '5分钟前');
});
test('who is online is not in the list of who went; of two with one first name only one goes', () => {
  const seen = [{ name: 'Bo', at: NOON - 3 * DAY }, { name: 'An', at: NOON - MIN * 5 }, { name: 'Bo', at: NOON - MIN }]; assert.deepEqual(away(seen, ['Bo'], false, NOON), [{ name: 'An', text: '5 min ago' }, { name: 'Bo', text: '3 days ago' }]); assert.equal(away(seen, ['Bo', 'Bo', 'An'], false, NOON).length, 0);
});
test('asked at once when you turn it on, every five minutes after that, not in a storm when the line is gone, and told once when you turn it off', async () => {
  let t = 1e6, bad = false; const said = [], S = createSeen({ clock: () => t, ask: async a => { said.push(a.off ? 'off' : 'on'); if (bad) throw new Error('network'); return { seen: [{ name: 'An', ago: 5 * MIN }] }; } }), run = async (v, s) => { for (let i = 0; i < s * 2; i++) { S.tell(v); await tick(); t += 500; } };
  await run(false, 5); assert.deepEqual(said, []); await run(true, 200); assert.deepEqual(said, ['on']); assert.equal(S.list[0].at, 1e6 + 5000 - 5 * MIN); await run(true, 120); assert.equal(said.length, 2); S.look(); await tick(); assert.equal(said.length, 2, 'not twice in a moment'); await run(false, 100); assert.deepEqual(said, ['on', 'on', 'off']); assert.deepEqual(S.list, []);
  bad = true; await run(true, 100); assert.ok(said.length <= 7, said.join()); S.dispose(); S.tell(true); await tick();
});
test('the service: only who plays together is in it and only a first name and a rough time; off is off, and an old saved game is not in it', async () => {
  assert.deepEqual([-9, 4 * MIN, 59 * MIN, 61 * MIN, 47.9 * HOUR, 3.7 * DAY].map(rough), [0, 0, 55 * MIN, HOUR, 47 * HOUR, 3 * DAY]);
  const db = memoryDb({ people: { a: 'An', b: 'Bo', c: 'Cy' } }), core = createCore(db); let now = 1790000000000, n = 0; const go = (staff, action, args = {}) => core.run({ staff, action, args: { rid: 'seen-' + ++n + '-x', ...args }, now, roll: .5 });
  for (const s of ['a', 'b', 'c']) { await go(s, 'start', { species: 'porsela' }); await go(s, 'hello'); } assert.deepEqual((await go('a', 'seen')).seen, []); now += 7 * MIN + 1234; assert.deepEqual((await go('b', 'seen')).seen, [{ name: 'An', ago: 5 * MIN }]); assert.deepEqual((await go('a', 'seen')).seen.map(q => Object.keys(q).join()), ['name,ago']);
  assert.deepEqual((await go('a', 'seen', { off: true })).seen, []); assert.deepEqual((await go('b', 'seen')).seen, []); const all = readFileSync(new URL('../../supabase/functions/echo/db.js', import.meta.url), 'utf8'), q = all.match(/seen: async[\s\S]*?\}\)\),/)[0]; assert.match(q, /'together' = 'true'::jsonb/); assert.match(q, /from \$\{T\.players\} p \$\{here\}\s/); assert.match(all, /const here = guests \? q`join echo_guest\.guests s on s\.id = p\.staff_id and s\.active` : q`join public\.staff s on s\.id = p\.staff_id and s\.active and not s\.view_only`;/); /* GUESTS: who of both is asked about */ assert.doesNotMatch(q, /shift|hour|clock|pay/);
});
test('the service: only true takes you out and only nothing puts you in; any other value is refused and changes nothing', async () => {
  const db = memoryDb({ people: { a: 'An', b: 'Bo' } }), core = createCore(db); let now = 1790000000000, n = 0; const go = (staff, action, args = {}) => core.run({ staff, action, args: { rid: 'off-' + ++n + '-x', ...args }, now: now += 1000, roll: .5 }), listed = async () => (await go('b', 'seen')).seen.map(q => q.name);
  for (const s of ['a', 'b']) await go(s, 'start', { species: 'porsela' }); const odd = [null, false, 0, 1, 'true', '', {}, [], [true]];
  for (const off of odd) await assert.rejects(go('a', 'seen', { off }), e => e.code === 'bad', JSON.stringify(off)); assert.deepEqual(await listed(), [], 'who was out stays out');
  await go('a', 'seen'); for (const off of odd) await assert.rejects(go('a', 'seen', { off }), e => e.code === 'bad'); assert.deepEqual(await listed(), ['An'], 'who was in stays in'); await go('a', 'seen', { off: true }); assert.deepEqual(await listed(), []);
});
test('turned off without a line and the game closed: the next visit takes you out of the list, once; who never had it on says nothing', async () => {
  let t = 1e6, bad = false, kept = false; const said = [], open = () => createSeen({ clock: () => t, was: kept, keep: v => { kept = v; }, ask: async a => { said.push(a.off ? 'off' : 'on'); if (bad) throw new Error('network'); return { seen: [] }; } }), run = async (S, v, s) => { for (let i = 0; i < s * 2; i++) { S.tell(v); await tick(); t += 500; } };
  let S = open(); await run(S, true, 5); assert.equal(kept, true); bad = true; await run(S, false, 5); S.dispose(); assert.equal(kept, true); bad = false; said.length = 0;
  S = open(); await run(S, false, 5); assert.deepEqual(said, ['off']); assert.equal(kept, false); await run(S, false, 400); S.dispose(); S = open(); await run(S, false, 400); assert.deepEqual(said, ['off'], 'and then it is quiet');
});
