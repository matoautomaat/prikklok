// Two giants on Ebbstone Coast, and the service remembers ONE lair for a player (echo/rules/hunt.js, giantFor). Going from one to the other and back must ask again every time.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { asker, both } from '../../web/sky/echo/skerry/lairs.js';
import { createCore } from '../../web/sky/echo/rules/core.js'; import { giantFor } from '../../web/sky/echo/rules/hunt.js'; import { memoryDb } from '../../web/sky/echo/rules/memory.js';
const tick = () => new Promise(r => setTimeout(r, 0));
function coast(store) { const c = { t: 100 }, clock = () => c.t, A = asker(store, clock), B = asker(store, clock), home = W => ({ heard: W.heard, forget: W.forget }), s = home(A), d = home(B); return { c, L: both(id => (id === 'sivarre' ? d : s), id => (id === 'sivarre' ? s : d)) }; }
test('Skerrok, the court, Skerrok: three questions, and the service lets you in at the last', async () => {
  const db = memoryDb(), core = createCore(db, undefined, async () => ({})), now = 1.76e12, asked = []; let n = 0; const run = (action, args = {}) => core.run({ staff: 'a', action, args: { rid: 'skerry-lairs-' + ++n, ...args }, now, roll: () => .4 });
  await run('start', { species: 'porsela' }); await run('hero', { enter: true }); const { c, L } = coast({ do: (a, q) => { asked.push(a + ' ' + q.id); return run(a, q); } });
  const near = async id => { L.heard(id); for (let i = 0; i < 20 && !L.heard(id); i++) await tick(); assert.equal(L.heard(id), true); c.t += 30; assert.ok(giantFor(db.S.players.a, id, now, {}).id === id); };
  await near('skerrok'); await near('sivarre'); await near('skerrok'); assert.deepEqual(asked, ['lair skerrok', 'lair sivarre', 'lair skerrok']);
  assert.throws(() => giantFor(db.S.players.a, 'sivarre', now, {})); c.t += 30; assert.equal(L.heard('skerrok'), true); assert.equal(asked.length, 3, 'who stays is not asked again');
});
test('a late answer says nothing about a lair that was forgotten', async () => {
  const wait = []; const { L, c } = coast({ do: () => new Promise((yes, no) => wait.push([yes, no])) }); L.heard('skerrok'); L.heard('sivarre'); L.heard('skerrok'); assert.equal(wait.length, 3);
  wait[0][0](); wait[1][0](); await tick(); assert.equal(L.heard('skerrok'), false, 'the first answer came back for the third question'); wait[2][1]('far'); await tick(); assert.equal(L.heard('skerrok'), false); assert.equal(wait.length, 3, 'not again at once'); c.t += 5; L.heard('skerrok'); assert.equal(wait.length, 4);
});
test('the coast really uses it, for both', () => { const s = f => readFileSync(new URL('../../web/sky/echo/' + f, import.meta.url), 'utf8'); for (const f of ['skerry.js', 'skerry/duel.js']) assert.match(s(f), /heard: word\.heard, forget: word\.forget/, f); assert.match(s('skerry.js'), /BOTH = both\(/); });
