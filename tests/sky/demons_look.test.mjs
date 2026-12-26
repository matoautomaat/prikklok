// The Hundred Wicks, what a player sees: a boss stays under its bar, every kind ends in its own way, short, and nothing stays on the floor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDS, FACES } from '../../web/sky/combat/view_wicks.js';
import { KINDS } from '../../web/sky/combat/rt_demons.js';
import { BOSSES } from '../../web/sky/combat/rt_demon_boss.js';
import { barOf, lift } from '../../web/sky/echo/wicks/lens_boss.js';

test('the look goes up just so far that the head is below the bar, and you never come down among the buttons', () => {
  const half = 25 * Math.PI / 180, bar = barOf(844, 390), y = a => (1 - Math.tan(a) / Math.tan(half)) / 2, a = q => Math.atan((1 - 2 * q) * Math.tan(half));
  assert.equal(lift(a(.4), a(.6), half, bar), 0); // below it already: nothing moves
  for (const q of [.02, .1, .2]) { const up = lift(a(q), a(.56), half, bar); assert.ok(up > 0 && up <= .2); assert.ok(y(a(.56) - up) <= .751, 'you: ' + y(a(.56) - up)); }
  assert.ok(y(a(.13) - lift(a(.13), a(.56), half, bar)) >= bar - .001); assert.ok(barOf(390, 844) < .17);
});
test('every kind of the horde has an end and a fall of its own, under a second', async () => {
  const falls = new Map(); for (const id of Object.keys(KINDS)) {
    assert.ok(FACES[id], id); assert.ok(ENDS[id], id); if (BOSSES[id]) continue; assert.ok(ENDS[id].go <= .9, id);
    const f = (await import(`../../web/sky/echo/beasts/${id}.js`)).default.grown.do.faint; assert.ok(f && f.hold, id); assert.ok(f.dur <= 1, id); const s = JSON.stringify(f.keys); assert.ok(!falls.has(s), id + ' falls as ' + falls.get(s)); falls.set(s, id); }
  assert.equal(falls.size, 10);
});
