// Every weapon and shield looks like itself: another outline than the others of its kind, in the hand and in the bag alike.   node --test tests/sky/weapon_looks.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../../web/sky/echo/rules/hero.js';
import { weapon, BLADE } from '../../web/sky/combat/view_gear.js';
import { lookOf, shaped } from '../../web/sky/combat/weapon_looks.js';
import { meshOf } from '../../web/sky/echo/item_art.js';
import { statsFor } from '../../web/sky/echo/mates_say.js';

const arms = Object.values(ITEMS).filter(i => i.slot === 'weapon' || i.family === 'shield'), of = m => Array.from(m.geometry.attributes.position.array, v => Math.round(v * 1000)).join(), dye = m => Array.from(m.geometry.attributes.color.array, v => Math.round(v * 200)).join();
test('every level and every named weapon has a shape and colours of its own, and stays light', () => {
  assert.ok(arms.length >= 95); const seen = new Map();
  for (const i of arms) {
    const m = weapon(i.family, i.tint), P = m.geometry.attributes.position; assert.equal(lookOf(i.family, i.tint)?.id, i.id); assert.ok(P.array.every(Number.isFinite), i.id); assert.ok(P.count / 3 < 1600, `${i.id} ${P.count / 3}`);
    for (const [k, [shape, colour]] of seen) if (ITEMS[k].family === i.family) { assert.notEqual(of(m), shape, `${i.id} has the outline of ${k}`); assert.notEqual(dye(m), colour, `${i.id} has the colours of ${k}`); } seen.set(i.id, [of(m), dye(m)]);
  }
});
test('the one in the bag is the one in the hand, and a friend has the same one', () => {
  for (const i of arms) { assert.equal(of(meshOf(i)), of(weapon(i.family, i.tint)), i.id); const s = statsFor(i.slot === 'weapon' ? { weapon: i.id } : { weapon: 'sword0', offhand: i.id }); assert.equal(lookOf(i.slot === 'weapon' ? s.family : 'shield', i.slot === 'weapon' ? s.tint : s.shieldTint)?.id, i.id); }
});
test('a blade is never wider than its scabbard, and a bow still ends with its string', () => {
  for (const i of arms) {
    const B = BLADE[i.family], L = lookOf(i.family, i.tint);
    if (B) { const rows = shaped(L, [[B.root, B.w, .02], [B.top - .1, B.w * .8, .015], [B.top, .002, .002]], B.w, i.family === 'katana'); for (let n = 1; n < rows.length; n++) assert.ok(rows[n][0] > rows[n - 1][0], i.id); for (const [, w, , x = 0] of rows) assert.ok(w <= B.w && w + Math.abs(x) <= B.w * 1.05, `${i.id} ${w} ${x}`); }
    if (i.family === 'bow') { const P = weapon('bow', i.tint).geometry.attributes.position; for (let n = P.count - 18; n < P.count; n++) assert.ok(Math.abs(P.getZ(n) + .19) < .02 && Math.abs(P.getX(n)) < .02, 'string'); }
  }
  assert.equal(lookOf('sword', '#45c7e0'), null, 'a colour of no item: the plain shape');
});
