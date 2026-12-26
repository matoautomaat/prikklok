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
