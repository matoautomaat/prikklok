// 52 and 41 in the shape of what you hold (combat/view_long.js, view_more_long.js, view_spell_2_blades.js). No graphics card: only the points, who is seen and when. How it looks was judged in the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createLong, createCircle, FORMS, kindOf, stretch } from '../../web/sky/combat/view_long.js';
import { weapon } from '../../web/sky/combat/view_gear.js';
import { ITEMS } from '../../web/sky/echo/rules/hero.js';
import { SPELLS, NEEDS } from '../../web/sky/echo/rules/spells.js';
import { PERSONS } from '../../web/sky/echo/own_spells.js';

const arms = Object.values(ITEMS).filter(i => i.slot === 'weapon'), kinds = [...new Set(arms.map(i => i.family))];
const hand = m => { const b = new T.Bone(); b.name = m.name === 'combat-book' ? 'chest' : 'hand_r'; m.scale.setScalar(.9); b.add(m); b.updateMatrixWorld(true); return m; };
const size = g => { g.computeBoundingBox(); return g.boundingBox.getSize(new T.Vector3()); };

test('every kind of weapon there is has a long form, and every single weapon keeps its own shape in it', () => {
  assert.deepEqual(Object.keys(FORMS).sort(), kinds.slice().sort());
  const scene = new T.Scene(), L = createLong(scene), seen = new Map();
  for (const i of arms) {
    const m = hand(weapon(i.family, i.tint)); assert.equal(kindOf(m), i.family); assert.ok(L.show(m, { grow: 1 }), i.id); const g = L.parts[0].m.geometry, was = size(m.geometry), is = size(g);
    assert.ok(Math.max(is.x, is.y, is.z) > 2 * Math.max(was.x, was.y, was.z), i.id + ' is much longer'); assert.ok(is.x > was.x * 1.5, i.id + ' keeps its breadth');
    for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v)); assert.ok(g.attributes.position.count / 3 < 4500, i.id + ' ' + g.attributes.position.count / 3); seen.set(i.family, is);
    assert.equal(m.visible, false, 'the light stands in its place'); L.hide(); assert.equal(m.visible, true); assert.equal(m.userData.far, undefined); assert.equal(m.userData.horn, undefined);
  }
  assert.ok(seen.get('hammer').x > 1.3 && seen.get('sword').x < 1.3 && seen.get('spear').y > 4 && seen.get('bow').y > 2.5, 'they do not look alike'); L.dispose(); assert.equal(scene.children.length, 0);
});
test('the grip stays in the hand and it grows out of the weapon itself', () => {
  for (const k of kinds) if (!['gauntlets', 'book'].includes(k)) { const [, y] = stretch(k, 0, 0, 0); assert.ok(Math.abs(y) < .05, k + ' ' + y); let last = -9; for (let v = -.7; v < 1.3; v += .02) { const n = stretch(k, 0, v, 0)[1]; assert.ok(n > last, k + ' folds at ' + v); last = n; } }
});
test('another weapon in the hand is another form in the same picture; on the hip, on the back or put away there is none', () => {
  const L = createLong(new T.Scene()), a = hand(weapon('hammer', '#fff')), b = hand(weapon('dual', '#fff')), c = hand(weapon('dual', '#fff')); b.userData.twin = c;
  assert.ok(L.show(a, { grow: 1 })); assert.equal(L.kind, 'hammer'); assert.ok(L.show(b, { grow: 1 })); assert.equal(L.kind, 'dual'); assert.equal(L.two, true); assert.equal(a.visible, true); assert.equal(c.visible, false);
  L.hide(); assert.ok(b.visible && c.visible); const h = new T.Bone(); h.name = 'hips'; h.add(a); assert.equal(L.show(a, { grow: 1 }), false); assert.equal(a.visible, true); a.visible = false; const r = new T.Bone(); r.name = 'hand_r'; r.add(a); assert.equal(L.show(a, {}), false, 'not where nothing is seen'); assert.equal(L.show(null), false);
});
test('41: small ones of your own weapon circle you, one thing to draw', () => {
  const scene = new T.Scene(), Q = createCircle(scene), m = weapon('bow', '#fff'); assert.ok(Q.start(m, null, 0)); for (let i = 0; i < 4; i++) Q.put(new T.Vector3(i, 1, 0), new T.Vector3(0, 1, 0), 1, new T.Vector3(0, 0, 1)); Q.done();
  assert.equal(scene.children.length, 1); assert.equal(scene.children[0].count, 4); Q.clear(); Q.done(); assert.equal(scene.children[0].visible, false); Q.start(weapon('staff', '#fff'), null, 0); assert.equal(scene.children.length, 1); Q.dispose(); assert.equal(scene.children.length, 0);
});
test('everybody may take 52, 51 stays for what you hit with yourself, and no word of a blade is left', () => {
  assert.equal(NEEDS[52], undefined); assert.equal(NEEDS[51], 'melee'); const s = SPELLS[52], own = PERSONS.asami; assert.deepEqual([s.longer, s.harder.length || s.harder], [1.5, 4]);
  const said = JSON.stringify([s, own]); assert.ok(!/blade|sword|刃|剑/i.test(said), said);
});
