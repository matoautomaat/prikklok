// A blow on a giant that comes too early is kept (combat/kept_blow.js), with the real lair and tickets. node --test tests/sky/kept_blow.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createKept, SLACK, TICKET } from '../../web/sky/combat/kept_blow.js';
import { createLair } from '../../web/sky/combat/lair.js';
import { createTickets } from '../../web/sky/combat/tickets.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { makeCourse as peak } from '../../web/sky/places/peak.js';
import { makeCourse as bellwater } from '../../web/sky/places/bellwater.js';

function rig(id = 'nian', make = peak) {
  const C = make({ level: 1 }), g = C.guards.find(q => q.id === id), q = { now: 1000, world: true, free: true, answers: [], began: [], said: [], fail: false }, p = { x: 0, y: g.y, z: 0, ground: {} };
  const store = { now: () => q.now, do: () => new Promise((ok, no) => q.answers.push(() => q.fail ? no(Object.assign(new Error('x'), { code: 'network' })) : ok({ ready: true, hunt: 'h', at: q.now, charge: 0, setup: { version: HUNT_VERSION, map: 'm', animals: [{ id }] } }))) };
  const tickets = createTickets({ store, land: 'x', map: 'm', me: () => 'me', clock: () => q.now });
  const land = { body: () => ({}), bowed: () => false, heard: () => true, awake: () => true, notice() {}, calm() {} };
  const lair = createLair({ C, p, land: () => land, tickets, hero: () => ({ level: 1 }), sees: () => true, reach: () => 2.75, clock: () => q.now });
  const kept = createKept({ near: () => lair.near(true), reach: lair.arm, free: () => q.free, ready: () => q.world, ticket: lair.ticket, begin: n => q.began.push(n.g.id), early: () => q.said.push('early'), none: () => q.said.push('none'), sign: () => q.said.push('sign'), calm: () => q.said.push('calm'), clock: () => q.now });
  const at = lair.all.find(o => o.id === id).at, go = d => { p.x = at.x + d; p.y = at.y; p.z = at.z; };
  const run = async s => { for (let i = 0; i < s * 30; i++) { q.now += 1000 / 30; lair.update(1 / 30, q.world); kept.step(); if (i % 10 === 0) await null; } await new Promise(r => setImmediate(r)); };
  const press = () => { const n = lair.hand(); if (n) kept.press(n); return !!n; }, answer = async () => { for (const f of q.answers.splice(0)) f(); await new Promise(r => setImmediate(r)); };
  go(4); return { q, kept, go, run, press, answer, lair };
}

test('the world is not there yet: one press, one line, and the fight begins as soon as it is', async () => {
  for (const [id, make] of [['nian', peak], ['croaker', bellwater]]) {
    const r = rig(id, make); r.q.world = false; await r.run(.5); await r.answer(); assert.ok(r.press(), id); await r.run(20); assert.deepEqual(r.q.began, [], 'not before'); assert.deepEqual(r.q.said, ['sign', 'early']);
    r.q.world = true; await r.run(.1); assert.deepEqual(r.q.began, [id]); await r.run(2); assert.equal(r.q.began.length, 1); assert.equal(r.kept.on, false);
  }
});
test('the ticket is late: it begins with the same blow when it comes, also after pressing many times', async () => {
  const r = rig(); await r.run(.5); for (let i = 0; i < 6; i++) { r.press(); await r.run(.4); } assert.deepEqual(r.q.began, []); assert.deepEqual(r.q.said, ['sign', 'early'], 'after a second one line, once');
  await r.answer(); await r.run(.1); assert.deepEqual(r.q.began, ['nian']); await r.run(1); assert.equal(r.q.began.length, 1);
});
test('you walked away, or something else came between: it does not begin, not even when you come back', async () => {
  for (const what of ['walk', 'busy']) {
    const r = rig(); r.q.world = false; await r.run(.5); await r.answer(); r.press(); await r.run(1); if (what === 'walk') r.go(r.lair.arm(r.lair.all.find(g => g.id === 'nian')) + SLACK + .2); else r.q.free = false;
    await r.run(.1); assert.equal(r.kept.on, false); assert.equal(r.q.said.at(-1), 'calm'); r.go(4); r.q.free = r.q.world = true; await r.run(.5); assert.deepEqual(r.q.began, [], what);
  }
});
test('a small step back is not walking away', async () => { const r = rig(); r.q.world = false; await r.run(.5); await r.answer(); r.press(); r.go(r.lair.arm(r.lair.all.find(g => g.id === 'nian')) + SLACK - .2); await r.run(.5); r.q.world = true; await r.run(.1); assert.equal(r.q.began.length, 1); });
test('no ticket at all: after a while it says so, once, and the next blow is kept again', async () => {
  const r = rig(); r.q.fail = true; await r.run(.5); r.press(); await r.run(TICKET / 1000 - .5); assert.equal(r.kept.on, true); await r.run(1); assert.equal(r.kept.on, false); assert.deepEqual(r.q.said, ['sign', 'early', 'calm', 'none']);
  r.press(); assert.equal(r.kept.on, true); r.q.fail = false; await r.answer(); await r.run(6); await r.answer(); await r.run(.1); assert.deepEqual(r.q.began, ['nian']);
});
test('the game uses it, and how long the world may hold a fight back is counted by the clock', () => {
  const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'), a = read('combat/integration.js'), m = read('main.js');
  assert.match(a, /kept\.press\(big\)/); assert.match(a, /kept\.step\(\)/); assert.match(m, /performance\.now\(\) - G\.playAt > 60000/); assert.match(m, /G\.armed \|\|= performance\.now\(\)/); assert.match(m, /G\.playAt = performance\.now\(\)/);
});
