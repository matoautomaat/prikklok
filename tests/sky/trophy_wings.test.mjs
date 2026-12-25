// The trophy wings: when you get them, that the chance is honest and shown, and that they only open while you stand still with room above you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHANCE, SURE, WINGS, WINGS_OF, trophy, cleanWings, wingsOf } from '../../web/sky/echo/rules/wear.js';
import { GIANT } from '../../web/sky/echo/rules/giants.js';
import { applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { cleanLook } from '../../web/sky/echo/together.js';
import { createProfile } from '../../web/sky/profile.js';
import { floorAt } from '../../web/sky/sim.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { WAIT, FREE, geometry, roomAt, still, wingsPage, wingsLine } from '../../web/sky/own/wings.js';

test('three in a hundred, one roll for each win, and certain at the fortieth', () => {
  assert.equal(CHANCE, 0.03); assert.equal(SURE, 40);
  let rolls = 0; const p = {}, never = () => { rolls++; return 0.03; }; // just not
  for (let i = 1; i < SURE; i++) assert.deepEqual(trophy(p, 'bellhart', never, 5), { id: 'fan', n: i, got: false });
  assert.deepEqual(trophy(p, 'bellhart', never, 5), { id: 'fan', n: 40, got: true }); assert.equal(rolls, 40);
  assert.equal(trophy(p, 'bellhart', never, 6), null); assert.equal(rolls, 40, 'what you have is not rolled for again'); assert.equal(p.wings.fan.n, 40);
  assert.deepEqual(wingsOf(p, 'fan'), { n: 40, got: true }); assert.deepEqual(wingsOf({}, 'fan'), { n: 0, got: false });
  assert.equal(trophy({}, 'holle', () => 0.0299, 1).got, true);
  let won = 0; let s = 7; const roll = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 40000; i++) if (trophy({}, 'holle', roll, 1).got) won++; assert.ok(won > 1050 && won < 1350, String(won));
});
test('only the hard hunts of the list, and all of those exist', () => {
  for (const id of ['nian', 'mosso', '', 'constructor', undefined]) { const p = {}; assert.equal(trophy(p, id, () => 0, 1), null); assert.deepEqual(p, {}); }
  for (const [foe, id] of Object.entries(WINGS_OF)) { assert.ok(GIANT[foe], foe); assert.ok(WINGS[id], id); }
  assert.deepEqual([...new Set(Object.values(WINGS_OF))].sort(), Object.keys(WINGS).sort(), 'both can be won');
});
test('the server tells it, an old player without wings opens, and an old answer leaves them alone', () => {
  assert.deepEqual(emptyState().wings, {});
  const s = applyAnswer(emptyState(), { rev: 1, wings: { sail: { n: 3 } } }); assert.equal(s.wings.sail.n, 3); assert.equal(applyAnswer(s, { rev: 2 }).wings.sail.n, 3);
});
test('a look keeps only wings that exist, on your own phone and from a friend', () => {
  assert.equal(cleanWings('sail'), 'sail'); for (const v of ['x', 'toString', 3, null, {}]) assert.equal(cleanWings(v), '');
  const box = new Map(), store = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) }, a = createProfile('w', store); assert.equal('wings' in a.look, false);
  a.setLook({ wings: 'fan' }); assert.equal(createProfile('w', store).look.wings, 'fan'); a.setLook({ wings: '' }); assert.equal('wings' in createProfile('w', store).look, false); a.setLook({ wings: 'gold' }); assert.equal('wings' in a.look, false);
  assert.equal(cleanLook({ who: 'lan', wings: 'sail' }).wings, 'sail'); assert.equal('wings' in cleanLook({ who: 'lan', wings: 'x' }), false);
});
test('open after a second and a half still, and shut with the first step or when it is not allowed', () => {
  assert.equal(WAIT, 1.5); const S = { x: null, t: 0 }, dt = 1 / 30; let n = 0; while (!still(S, 0, 0, 0, dt, true)) n++; assert.ok(Math.abs(n * dt - WAIT) < 0.08, String(n));
  assert.equal(still(S, 0.1, 0, 0, dt, true), false); assert.equal(S.t, 0); for (let i = 0; i < 60; i++) still(S, 0.1, 0, 0, dt, true); assert.equal(still(S, 0.1, 0, 0, dt, true), true);
  assert.equal(still(S, 0.1, 0, 0, dt, false), false); assert.equal(S.t, 0);
});
test('not under something low or against a wall; a high roof and the floor are fine', () => {
  const box = (y0, y1, x = 0) => ({ kind: 'box', cx: x, cz: 0, hx: 1, hz: 1, cy: y1, h: y1 - y0 }), at = (...l) => roomAt({ near: () => l }, 0, 0, 0);
  assert.ok(at()); assert.ok(at(box(-1, 0))); assert.ok(at(box(FREE + 0.2, 5))); assert.ok(!at(box(2.2, 3))); assert.ok(!at(box(0, 4, 1.5))); assert.ok(at(box(0, 4, 3))); assert.ok(at({ ...box(2, 3), gone: true })); assert.ok(!at({ kind: 'cyl', cx: 1, cz: 0, r: 0.5, cy: 3, h: 3 }));
  const C = makeCourse(), roofs = C.solids.filter(s => s.kind === 'box' && s.cy - s.h > 1.5); let low = 0, open = 0; // the real map: under some of its beams there is no room, in the meadow there is
  for (const s of roofs) { const y = floorAt(C, s.cx, s.cz, s.cy - s.h - 0.6); if (y > s.cy - s.h - FREE && y < s.cy - s.h - 1) { low++; assert.ok(!roomAt(C, s.cx, y, s.cz), s.look); } } assert.ok(low > 0, 'some low roofs were tried');
  for (const [x, z] of [[-14, -60], [0, 10], [-10, 0]]) if (roomAt(C, x, floorAt(C, x, z, 9), z)) open++; assert.equal(open, 3);
});
test('two different shapes, small enough for a phone, both sides mirrored', () => {
  const T = {}; for (const id of Object.keys(WINGS)) { const [l, r] = geometry(id), a = l.attributes.position.array, b = r.attributes.position.array; assert.equal(a.length, b.length); T[id] = r.index.count / 3; assert.ok(T[id] * 2 < 1600, id + ' ' + T[id]); for (let i = 0; i < b.length; i += 3) { assert.ok(Number.isFinite(b[i] + b[i + 1] + b[i + 2])); assert.ok(Math.abs(a[i] + b[i]) < 1e-6); } }
  assert.notEqual(T.sail, T.fan);
});
test('the page and the card say the chance and how far you are, in English and Chinese', () => {
  const esc = s => String(s), page = (lang, state, look = {}) => wingsPage({ state, look, esc, lang });
  const en = page('en', { wings: { sail: { n: 7 }, fan: { n: 2, got: 1 } } }, { wings: 'fan' }); assert.match(en, /3 in 100, certain at the 40th\. You have 7/); assert.match(en, /data-wings="fan" aria-pressed="true"/); assert.match(en, /Tap to hide/); assert.doesNotMatch(en, /data-wings="sail"/);
  assert.match(page('zh', {}), /3%.*第 40 次必得/); const word = a => a; assert.match(wingsLine({ id: 'sail', n: 4, got: false }, word), /3 in 100.*certain at 40.*Now 4/); assert.match(wingsLine({ id: 'sail', n: 4, got: true }, word), /New: Teal sail/); assert.equal(wingsLine(null, word), '');
});
