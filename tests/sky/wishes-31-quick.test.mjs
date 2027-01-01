// The owner's wishes of 29 December, the quick ones: wings only in the air, no circle at a basic attack, no picture signs at home.
//   node --test tests/sky/wishes-31-quick.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { showWings } from '../../web/sky/wings/page.js';
const at = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');

test('5: wings are drawn only as far as they are there, for you and for a friend alike; the page of your clothes asks for them', () => {
  assert.match(at('people.js'), /wings\.mesh\.visible = [^;]*wings\.here > 0/); assert.match(at('wings/wings.js'), /w\.here = Math\.max\(soft\(w\.show\), soft\(w\.open \/ HERE\)\)/);
  const c = {}, w = { people: { list: new Map([['me', c]]) } }; showWings(w, true); assert.ok(c.showing); showWings(w, false); assert.ok(!c.showing); showWings(null, true); showWings({ people: { list: new Map() } }, true);
  const y = at('echo/you.js'); assert.match(y, /showWings\(ctx\.w, true\)/); assert.match(y, /showWings\(ctx\.w, false\)/);
});
test('7: a basic attack draws no circle on the ground; the warnings of an enemy and the aim of a spell are still drawn', () => {
  const v = at('combat/view.js'), i = at('combat/view_impact.js'), w = at('combat/view_wand.js');
  assert.doesNotMatch(v, /0xffef93|upNext/); assert.match(v, /if \(e\.combo\) break;[^\n]*\n\s*ink\.loop/); assert.doesNotMatch(w, /ink\.loop/); assert.doesNotMatch(i, /art\.ground\('shock'/);
  for (const l of i.split('\n').filter(l => /\bring\(E, (col|GOLD)/.test(l))) assert.match(l, /!e\.combo/); assert.match(v, /marks\.paint\(s/); assert.match(at('combat/integration.js'), /options\.aim = active && F \? controller\.preview/);
});
test('13: no picture signs on the quay of the home isles and nothing to bump into there; every other land keeps its own', async () => {
  const { harbourWood, plates } = await import('../../web/sky/echo/harbour.js'); for (const key of ['isles', 'castle']) { const { makeCourse } = await import(`../../web/sky/places/${key}.js`), C = makeCourse({ level: 1 }); C.late?.();
    const n = harbourWood(C).filter(s => s.name === 'plate').length; assert.equal(n > 0, key !== 'isles', key); assert.equal(plates(C.harbour, key).length > 0, key !== 'isles', key); }
});
