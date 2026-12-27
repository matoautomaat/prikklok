// The owner's rule: your animals never battle. Only you do. What a battle of animals used to bring, a small puzzle brings now.
//   node --test tests/sky/pets-never-fight.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { createCore as serverCore } from '../../supabase/functions/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
import { ASKS, puzzleBy, solved, askerOf } from '../../web/sky/echo/rules/habitat.js';
import { TRAINERS } from '../../web/sky/echo/rules/temples.js';
import { GUARDS } from '../../web/sky/echo/rules/guards.js';
import { KEEPERS } from '../../web/sky/echo/rules/keepers.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { skillOf, SKILL_NOTE, HELP_REST } from '../../web/sky/echo/rules/grow.js';
import { ALONE } from '../../web/sky/echo/rules/hunt.js';

const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'), EVERY = [...TRAINERS, ...GUARDS, ...KEEPERS];
let serial = 0;
function game(core = createCore) {
  const db = memoryDb(), c = core(db); let now = 1760000000000; const roll = rng(5);
  return { db, run: (action, args = {}) => c.run({ staff: 'guest', action, args: { rid: 'test-' + ++serial, ...args }, now, roll }), later: ms => { now += ms; } };
}
const answer = g => (g.rounds ? g.rounds.map(q => q.right) : g.kind === 'path' ? g.way : g.stones.flatMap((v, i) => { const k = g.stones.indexOf(v, i + 1); return k > 0 ? [[i, k]] : []; }));
const pair = v => v.length === 2 && /[一-鿿]/.test(v[1]) && !/[一-鿿]/.test(v[0]) && !!v[0].trim();

test('every battle of animals is closed, on the phone and on the server, and nothing changes by asking', async () => {
  for (const core of [createCore, serverCore]) {
    const G = game(core); await G.run('start', { species: 'porsela' }); const before = JSON.stringify(G.db.dump());
    for (const [a, args] of [['spar', { with: 'other', at: { x: 0, z: 0 } }], ['duel', { vs: KEEPERS[0].id }], ['duel', { vs: TRAINERS[0].id }], ['duel', { vs: GUARDS[0].id }], ['fight', { wild: 'x' }]])
      await assert.rejects(G.run(a, args), { code: 'old' }, a);
    assert.equal(JSON.stringify(G.db.dump()).replace(/"seen":\d+/g, ''), before.replace(/"seen":\d+/g, ''));
  }
});

test('no screen of the game opens a battle of animals any more', () => {
  const main = read('main.js');
  assert.doesNotMatch(main, /echo\/arena\.js|echo\/duel\.js|createArena|trainerFight|guardFight/);
  for (const f of ['echo/castle.js', 'echo/haunt.js', 'echo/temples.js', 'echo/book.js', 'echo/book_dex.js', 'echo/pals.js', 'echo/wild.js', 'echo/friends.js']) assert.doesNotMatch(read(f), /X\.duel|do\.duel'|slots\('fight'|chipsOf|bar\.power/, f);
});

test('the card game of the castle: you strike, no animal of yours stands on the stage or is said to fight', () => {
  assert.doesNotMatch(read('echo/cards/table.js'), /stage\.friend/); assert.match(read('echo/cards/table.js'), /w === 'pal' \? 'me'/);
  assert.doesNotMatch(read('echo/cards/data.js'), /[Yy]our friend|伙伴/);
});

test('a ticket for a fight never carries an animal of yours, and an old one is opened without', async () => {
  assert.match(read('echo/rules/hunt.js'), /companions = NOBODY/); assert.doesNotMatch(read('echo/rules/hunt.js'), /palsFor/);
  assert.match(read('combat/profile_open.js'), /companions: \[\]/);
  assert.ok(ALONE.attack > 1 && ALONE.hp > 1, 'you are a little stronger, so a fight is not harder without them');
});

test('whoever used to battle has a puzzle: every one can be solved, and a wrong answer is no answer', () => {
  assert.ok(EVERY.length > 10);
  for (const q of EVERY) for (let n = 0; n < 8; n++) {
    const g = puzzleBy(q.id, n), a = answer(g); assert.ok(solved(g, a), q.id + n); assert.ok(pair(ASKS[g.kind])); assert.deepEqual(g, puzzleBy(q.id, n), 'the same everywhere');
    for (const bad of [null, [], {}, 'x', a.slice(1), [...a, 0]]) assert.equal(solved(g, bad), false, q.id + n + JSON.stringify(bad));
  }
  for (const id of ['nobody', '__proto__', 'constructor', null, {}]) assert.equal(askerOf(id), null);
});

test('with one animal, or a very young one, everybody is within reach: all temples, all roads, all doors, all stones', async () => {
  for (const core of [createCore, serverCore]) {
    const G = game(core); await G.run('start', { species: 'porsela' }); let s = await G.run('hello');
    const solve = async (who, n = 0) => { await assert.rejects(G.run('puzzle', { who, visit: n, answer: [9] }), e => ['tune', 'locked', 'not_now'].includes(e.code)); return G.run('puzzle', { who, visit: n, answer: answer(puzzleBy(who, n)) }); };
    for (const g of GUARDS) { const r = await solve(g.id); assert.ok(r.won && r.first && r.got, g.id); assert.equal((await G.run('puzzle', { who: g.id, visit: 0, answer: [] })).again, true, 'an answer that got lost brings nothing twice'); }
    let left = KEEPERS.map(k => k.id); for (let t = 0; t < 4 && left.length; t++) { const no = []; for (const id of left) await solve(id).then(r => assert.ok(r.got, id), e => { assert.equal(e.code, 'locked'); no.push(id); }); left = no; }
    assert.deepEqual(left, []);
    left = TRAINERS.map(q => q.id); for (let t = 0; t < 400 && left.length; t++) { const no = []; for (const id of left) await solve(id).then(r => assert.ok(r.got, id), e => { assert.match(e.code, /locked|not_now/); no.push(id); }); left = no; G.later(30 * 60000); }
    assert.deepEqual(left, [], 'nobody is stuck before a temple');
    s = await G.run('hello'); assert.ok(s.roads.length >= 5, 'every road is open: ' + s.roads); assert.equal(Object.keys(s.keepers).length, KEEPERS.length); assert.equal(Object.keys(s.guards).length, GUARDS.length);
  }
});

test('who was in the middle of an old battle, or won some, keeps everything', async () => {
  const db = memoryDb(), old = createCore(db, undefined, null, { turns: true }), now = 1760000000000, at = (c, action, args = {}, t = now) => c.run({ staff: 'guest', action, args: { rid: 'old-' + ++serial, ...args }, now: t, roll: rng(5) });
  await at(old, 'start', { species: 'porsela' }); await db.tx('guest', async t => { const [c] = await t.creatures(); for (const id of ['z1', 'z2']) await t.saveCreature({ ...c, id }); const p = await t.player(); p.team = { ...p.team, fight: [c.id, 'z1', 'z2'] }; await t.savePlayer(p); });
  const d = await at(old, 'duel', { vs: KEEPERS[0].id });
  await db.tx('guest', async t => { const p = await t.player(); p.keepers = { [KEEPERS[0].id]: 3 }; p.temples = { [TRAINERS[0].id]: { n: 1, at: now - 9e8 } }; p.roads = [...p.roads, 'x']; await t.savePlayer(p); });
  const was = await at(old, 'hello'), core = createCore(db), is = await at(core, 'hello');
  for (const k of ['creatures', 'bag', 'keepers', 'temples', 'roads', 'guards', 'book', 'pages', 'things']) assert.deepEqual(is[k], was[k], k);
  const end = await at(core, 'duelEnd', { duel: d.duel, acts: [] }, now + 60000); assert.equal(typeof end.won, 'boolean', 'the battle that was open is still settled'); assert.ok((await at(core, 'puzzle', { who: KEEPERS[0].id, visit: 3, answer: answer(puzzleBy(KEEPERS[0].id, 3)) })).won, 'and goes on where he was');
});

test('every kind of animal has one peaceful talent, and digging or warming rests a while', async () => {
  for (const k of SPECIES) { const a = skillOf(k.id); assert.ok(pair(a.name), k.id); assert.ok(pair(SKILL_NOTE[a.kind]), a.kind); assert.match(a.kind, /^(find|light|lift|dig|warm)$/); }
  const some = SPECIES.find(k => skillOf(k.id).kind === 'warm'), G = game(); await G.run('start', { species: 'porsela' });
  const id = (await G.run('hello')).creatures[0].id; await G.db.tx('guest', async t => { const l = await t.creatures(); await t.saveCreature({ ...l[0], species: some.id }); });
  await G.run('follow', { id }).catch(() => {}); const a = (await G.run('hello')).bag.crystals, r = await G.run('help'); assert.ok(r.got.crystals === 1 && r.got.dumplings === undefined, 'no food without end'); assert.equal((await G.run('hello')).bag.crystals, a + 1);
  await assert.rejects(G.run('help'), { code: 'not_now' }); G.later(HELP_REST + 1); assert.ok((await G.run('help')).got);
});
