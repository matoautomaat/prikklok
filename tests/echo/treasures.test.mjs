// ECHO ISLES: lucky cats, treasure chests, clothes and people to find: the rules, played with a db in memory, and offline.
//   node --test tests/echo/treasures.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/sky/echo/rules/treasures.js';
import { TROPHIES } from '../../web/sky/echo/rules/wear.js';
import { WEAR, WEAR_ID } from '../../web/sky/echo/rules/wear.js';
import { createCore, applyAnswer, emptyState, newPlayer } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { stale } from './copy.mjs';

const T0 = 1.76e12, S = '00000000-0000-4000-8000-000000000001';
async function world() { let now = T0, st = emptyState(); const db = memoryDb(), core = createCore(db), go = async (action, args = {}, rid) => { now += 4000; const a = await core.run({ staff: S, action, args: rid ? { ...args, rid } : args, now, roll: () => 0.4 }); st = applyAnswer(st, a); return a; }; await go('hello'); await go('start', { species: 'bambas' }); return { go, db, get s() { return st; } }; }

test('the lists: every id once, everything has a place, every thing to wear is somewhere exactly once', () => {
  const all = T.LANDS.flatMap(l => l.chests), gives = [...all.map(c => c.gives), ...T.MILESTONES.map(m => m.gives), ...T.PEOPLE_FOUND.map(p => p.gives), ...TROPHIES.map(q => q.id)].filter(Boolean);
  assert.equal(new Set(all.map(c => c.id)).size, all.length); assert.equal(new Set(T.CATS.map(c => c.id)).size, T.CATS.length);
  for (const g of gives) assert.ok(WEAR_ID[g], g); assert.equal(new Set(gives).size, gives.length, 'a thing twice'); assert.deepEqual(WEAR.map(w => w.id).filter(id => !gives.includes(id)), [], 'to be found nowhere');
  for (const c of all) if (c.people) assert.ok(T.PERSON[c.people].by === 'chest'); for (const p of T.PEOPLE_FOUND) { assert.match(p.name[1], /[\u4e00-\u9fff]/); if (p.by === 'chest') assert.equal(all.filter(c => c.people === p.id).length, 1, p.id); }
  assert.equal(T.LANDS.find(l => l.id === 'home').chests.length, 8); assert.equal(T.LANDS.reduce((n, l) => n + Object.values(l.cats).reduce((a, b) => a + b, 0), 0), 100, 'with every land there are a hundred');
  assert.equal(T.CATS.length, T.LANDS.filter(l => l.live).reduce((n, l) => n + Object.values(l.cats).reduce((a, b) => a + b, 0), 0)); assert.ok(T.milestones().every(m => m.n <= T.CATS.length), 'never a number nobody can reach');
  assert.ok(!T.PEOPLE_FOUND.some(p => ['C06', 'C08'].includes(p.id)));
});
test('a cat counts once, and what belongs to a number of them comes by itself', async () => {
  const w = await world(); let a = await w.go('cat', { id: T.CATS[0].id }); assert.equal(a.n, 1); assert.equal(a.of, T.CATS.length); assert.deepEqual(w.s.cats, [T.CATS[0].id]);
  a = await w.go('cat', { id: T.CATS[0].id }); assert.equal(a.again, true); assert.equal(a.n, 1); assert.equal(w.s.cats.length, 1);
  for (const c of T.CATS.slice(1)) { a = await w.go('cat', { id: c.id }); const m = T.MILESTONES.find(q => q.n === a.n); assert.deepEqual(a.fresh?.wear ?? [], m ? [m.gives] : [], `at ${a.n}`); }
  assert.equal(w.s.cats.length, T.CATS.length); assert.deepEqual(w.s.owned.wear, T.milestones().map(m => m.gives));
  for (const id of ['k_temple1', 'k_meadow99', 'x', 5, null, '__proto__', 'constructor']) await assert.rejects(w.go('cat', { id }), { code: 'bad' }, String(id));
});
test('a chest holds the same for everybody and only once; a call that comes twice does nothing twice', async () => {
  const w = await world(); for (const c of T.TREASURES) { const a = await w.go('chest', { id: c.id }, 'rid-' + c.id), b = await w.go('chest', { id: c.id }, 'rid-' + c.id), d = await w.go('chest', { id: c.id }); assert.deepEqual(a.fresh.wear, [c.gives]); assert.deepEqual(b.fresh, a.fresh); assert.equal(d.again, true); assert.equal(d.fresh, undefined); }
  assert.equal(w.s.treasures.length, T.TREASURES.length); assert.equal(new Set(w.s.owned.wear).size, w.s.owned.wear.length); await assert.rejects(w.go('chest', { id: 't_temple1' }), { code: 'bad' });
});
test('somebody from a chest who is not there yet comes later, by itself, also when the chest is open already', () => {
  const c = T.TREASURES.find(q => q.people === 'noor'), had = T.openChest({}, c.id), was = T.PERSON.noor.live; T.PERSON.noor.live = false; assert.deepEqual(T.openChest({}, c.id).owned.people, []);
  T.PERSON.noor.live = true; const s = T.settle(T.openChest({}, c.id)); assert.deepEqual(s.owned.people, ['noor']); assert.deepEqual(T.settle({ ...had, owned: { wear: had.owned.wear, people: [] } }).fresh, { wear: [], people: ['noor'] }); assert.deepEqual(T.settle(s).fresh, { wear: [], people: [] }); T.PERSON.noor.live = was;
});
test('Asami: kindly not yet, and from level 15 she comes along, with her present, once', async () => {
  const w = await world(); let a = await w.go('meet', { id: 'asami' }); assert.equal(a.joined, false); assert.equal(a.need, 15); assert.equal(a.best, 3); assert.deepEqual(w.s.owned.people, []);
  assert.ok(T.meetSomebody({}, 'asami', 15).joined); assert.ok(!T.meetSomebody({}, 'asami', 14).joined);
  await w.db.tx(S, async t => { const c = (await t.creatures())[0]; await t.saveCreature({ ...c, level: 15 }); });
  a = await w.go('meet', { id: 'asami' }); assert.equal(a.joined, true); assert.deepEqual(a.fresh, { wear: ['flowers'], people: ['asami'] }); a = await w.go('meet', { id: 'asami' }); assert.equal(a.again, true); assert.equal(a.fresh, undefined); assert.deepEqual(w.s.owned.people, ['asami']);
  for (const id of ['masker', 'noor', 'lan', 7]) await assert.rejects(w.go('meet', { id }), { code: 'bad' }); // not to be met, or not there yet
});
test('a save from before keeps all it had and gets the new lists', async () => {
  const w = await world(); await w.db.tx(S, async t => { const p = await t.player(); delete p.cats; delete p.treasures; delete p.owned; await t.savePlayer(p); }); const a = await w.go('hello'); assert.deepEqual([a.cats, a.treasures, a.owned], [[], [], { wear: [], people: [] }]); assert.equal(a.started, true); assert.equal(a.creatures.length, 1); assert.equal((await w.go('cat', { id: 'k_camp1' })).n, 1);
  const v1 = newPlayer(T0); for (const k of ['v', 'party', 'pages', 'temples', 'roads', 'trials', 'cats', 'treasures', 'owned']) delete v1[k]; await w.db.tx(S, async t => { await t.savePlayer({ ...v1, started: true }); }); assert.deepEqual((await w.go('hello')).cats, []);
});
test('without a connection: found is found, it waits, survives a reload and is sent later', async () => {
  const w = await world(), box = new Map(), store = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) }; let on = true; const call = async (action, args) => { if (!on) throw Object.assign(new Error('network'), { code: 'network' }); return w.go(action, args); };
  let s = createStore({ call, id: 'a', store, patience: [5] }); await s.open(); on = false; for (const c of T.CATS.slice(0, 11)) s.do('cat', { id: c.id }).catch(() => {}); s.do('chest', { id: 't_grove1' }).catch(() => {});
  assert.equal(s.state.cats.length, 11); assert.deepEqual(s.state.owned.wear, ['panda', 'fox']); assert.equal((await w.go('hello')).cats.length, 0); s.close();
  s = createStore({ call, id: 'a', store, patience: [5] }); assert.equal(s.waiting, 12); on = true; await s.open(); for (let i = 0; i < 200 && s.waiting; i++) await new Promise(r => setTimeout(r, 5)); const a = await w.go('hello'); assert.equal(a.cats.length, 11); assert.deepEqual(a.owned.wear, ['panda', 'fox']); assert.deepEqual(s.state.cats, a.cats); s.close();
});
test('the copies for the server are the same', () => assert.deepEqual(stale(), []));
