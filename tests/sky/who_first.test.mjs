// Who your blow is for: the attacker of your story before the animal that only grazes there. node --test tests/sky/who_first.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { rank } from '../../web/sky/combat/who_first.js';
import { FOES, foesOf, foeOf } from '../../web/sky/echo/rules/tale_foes.js';
const first = l => l.map(q => [rank({ a: 0, ...q }), q]).sort((x, y) => x[0] - y[0])[0][1], REACH = 4;
const at = (d, o = {}) => ({ d, within: d <= REACH, ...o });

test('two animals within your blow: the one of your story is picked, also when the other stands a little nearer', () => {
  const his = at(3.5, { tale: true }), other = at(1); assert.equal(first([other, his]), his); assert.equal(first([his, other]), his);
});
test('of two of the same kind the nearer one, and the one you look at', () => {
  const a = at(1), b = at(3); assert.equal(first([b, a]), a); const c = at(2, { a: 1 }), d = at(2.5, { a: 0 }); assert.equal(first([c, d]), d);
  const e = at(1, { tale: true }), f = at(3, { tale: true }); assert.equal(first([f, e]), e);
});
test('who stands beside you is never passed over for one of your story that your blow does not reach', () => {
  const near = at(4), far = at(4.1, { tale: true }); assert.equal(first([far, near]), near);
});
test('who came for a story says so in the list the page shows, and the fight in the open asks exactly this', () => {
  for (const [tale, steps] of Object.entries(FOES)) for (const [step, q] of Object.entries(steps)) { const tales = { [tale]: tale === 'rose' ? { s: +step } : +step }, l = foesOf(q.land, tales); assert.ok(l.length); for (const w of l) assert.equal(foeOf(tales, w.id).tale, true); }
  assert.match(fs.readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'), /rank\(\{ d, a, within: d <= reach\(o\), chosen: training === o\.wild\.id, tale: o\.wild\.tale \}\)/);
});
