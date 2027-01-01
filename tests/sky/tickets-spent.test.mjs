// One ticket is one fight, also when the page asked twice and the service gave the same one twice (combat/tickets.js). node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTickets } from '../../web/sky/combat/tickets.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
const rest = () => new Promise(r => setTimeout(r, 0));
test('the answer that comes after the fight began does not bring the used ticket back', async () => {
  let hunt = 'one', me = 'a', T = 0; const asked = []; const store = { now: () => 1000, do: () => new Promise(done => asked.push(() => done({ ready: true, hunt, at: 1000, setup: { version: HUNT_VERSION, map: 1, animals: [{ id: 'knell' }] } }))) };
  const L = createTickets({ store, land: 'castle', map: 1, me: () => me, clock: () => T }), want = home => L.want(home, ['knell'], 1000);
  want('knell'); asked.shift()(); await rest(); const t = L.get(['knell'], 1000); assert.equal(t.hunt, 'one');
  want('other'); assert.equal(asked.length, 1, 'a second question on its way'); L.used(t); assert.equal(L.get(['knell'], 1000), null);
  asked.shift()(); await rest(); assert.equal(L.get(['knell'], 1000), null, 'the same ticket again is no ticket');
  hunt = 'two'; T += 2000; want('other'); asked.shift()(); await rest(); assert.equal(L.get(['knell'], 1000).hunt, 'two', 'and the next one is good');
});
test('JOIN: who broke off a fight with a pack beside a friend is in it again at once: the rules give the same ticket for a minute, but not for the pack in another order', async () => {
  const { createCore } = await import('../../web/sky/echo/rules/core.js'), { memoryDb } = await import('../../web/sky/echo/rules/memory.js'), { serverEngine } = await import('../../web/sky/combat/profile_server.js'), { wildsAt } = await import('../../web/sky/echo/rules/wilds.js') ;
  let now = 1798359600000, T = 0; const db = memoryDb(), core = createCore(db, undefined, async () => serverEngine), run = (action, args) => core.run({ staff: 'a', action, args, now, roll: .37 });
  await run('start', { species: 'porsela', rid: 'spent-start-1' }); await run('hero', { enter: true, rid: 'spent-hero-01' });
  const { HOMES } = await import('../../web/sky/echo/rules/homes.js'), chief = wildsAt(now, HOMES).find(w => w.chief && w.herd >= 3 && w.until - now > 60000), ids = wildsAt(now, HOMES).filter(w => w.home === chief.home).map(w => w.id); assert.ok(ids.length >= 3);
  const { HUNT_MAP } = await import('../../web/sky/combat/profile_version.js'); let n = 0; const store = { now: () => now, do: async (action, args) => { n++; const a = await run(action, args); return a?.result ?? a; } };
  const L = createTickets({ store, land: 'isles', map: HUNT_MAP ?? 1, me: () => 'a', clock: () => T }), ask = async () => { for (let i = 0; i < 20; i++) { L.want(chief.home, ids, now); await new Promise(r => setTimeout(r, 5)); const t = L.get(ids, now); if (t) return t; T += 100; now += 100; } return null; };
  const seen = new Set(); for (let i = 0; i < 3; i++) { const from = now, t = await ask(); assert.ok(t, `time ${i + 1}: there is a ticket`); assert.ok(!seen.has(t.hunt), 'and it is a new one'); assert.ok(now - from < 1000, `within a second (${now - from} ms)`); seen.add(t.hunt); L.used(t); }
  assert.ok(n <= 8, `few questions (${n})`);
});
test('a slow answer is no lost line: a first blow waits long enough for an answer that takes 1.8 seconds, before it says "no connection"', async () => {
  const { readFileSync } = await import('node:fs'), code = readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'), waits = [...code.matchAll(/tickets\.soon\([^,]+, (\d+)\)/g)].map(m => +m[1]); assert.equal(waits.length, 2);
  for (const ms of waits) {
    const store = { now: () => 1000, do: () => new Promise(done => setTimeout(() => done({ ready: true, hunt: 'slow', at: 1000, setup: { version: HUNT_VERSION, map: 1, animals: [{ id: 'knell' }] } }), 1800)) };
    const L = createTickets({ store, land: 'isles', map: 1, me: () => 'a' }); L.want('knell', ['knell'], 1000); assert.equal((await L.soon(['knell'], ms))?.hunt, 'slow', `waits ${ms} ms`);
  }
});
