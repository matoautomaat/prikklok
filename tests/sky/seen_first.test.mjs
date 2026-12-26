// Nobody fights what is not drawn yet (combat/seen_first.js). node --test tests/sky/seen_first.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSeen, LONG, MOST } from '../../web/sky/combat/seen_first.js';

const body = first => ({ root: { userData: first === undefined ? {} : { first } } });
const make = () => { const wait = new Set(), t = { now: 0 }; return { wait, t, seen: createSeen({ look: { isWaiting: r => wait.has(r) }, clock: () => t.now }) }; };
test('who is near goes before the scenery, the nearest first, and gives it back once drawn', () => {
  const { wait, seen } = make(), a = body(), b = body(true), c = body(); wait.add(a.root).add(b.root);
  seen.step([a, b, c]); assert.ok(a.root.userData.first > b.root.userData.first && b.root.userData.first > 1); assert.ok(!('first' in c.root.userData), 'drawn already');
  wait.delete(a.root); seen.step([a, b]); assert.ok(!('first' in a.root.userData)); seen.step([]); assert.equal(b.root.userData.first, true);
});
test('a fight that takes a body over keeps its place, and never more than a few go first', () => {
  const { wait, seen } = make(), l = Array.from({ length: MOST + 3 }, () => body()); for (const q of l) wait.add(q.root);
  seen.step(l); assert.equal(l.filter(q => q.root.userData.first).length, MOST); l[0].root.userData.first = 2; seen.dispose(); assert.equal(l[0].root.userData.first, 2); assert.ok(!l[1].root.userData.first);
});
test('not drawn: no fight, but never for ever; without a body or a look nothing waits', () => {
  const { wait, t, seen } = make(), a = body(); assert.ok(seen.shown(a)); assert.ok(seen.shown(undefined)); wait.add(a.root);
  assert.ok(!seen.shown(a)); t.now = LONG - 1; assert.ok(!seen.shown(a)); t.now = LONG + 1; assert.ok(seen.shown(a)); wait.delete(a.root); assert.ok(seen.shown(a)); assert.ok(createSeen({}).shown(a));
});
test('the game asks it at every way a fight begins', () => {
  const s = readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8');
  for (const q of ['seen.shown(n.B) && engage(n, true)', '!seen.shown(o.B)) && !disposed', 'ready: big_', 'if (big_() && lair.ticket', 'mayAttack() && seen.shown(giant())', '&& seen.shown(q.B));']) assert.ok(s.includes(q), q);
});
