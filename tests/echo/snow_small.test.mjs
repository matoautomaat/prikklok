// Who was in the middle of the snow quest on the small Ebbstone Coast goes on on the great one: nothing is lost, nothing is paid twice, and nobody wakes up in the sea.
import test from 'node:test'; import assert from 'node:assert/strict';
import { goSnow, fresh, isStanding, AT, SMALL, DAY, FIRST, LATER, FOLLOW } from '../../web/sky/echo/rules/snow.js';
import { makeCourse } from '../../web/sky/places/skerry.js'; import { SHORE, PLACES } from '../../web/sky/echo/snow/places.js';

const T0 = 86400000 * 20000, no = c => { throw Object.assign(new Error(c), { code: c }); };
const old = more => ({ n: 0, key: 0, e: 0, b: 0, el: 0, bl: 0, ea: 0, ba: 0, t0: T0 - 600000, until: 0, base: 0, ...more }); // as the small coast wrote them
const world = snow => { const p = { tales: { snow, ...(snow.n ? { ice: 5 } : {}) } }, W = { p, now: T0, gave: [], go: (d, more = {}) => goSnow({ p, now: W.now, args: { do: d, ...more }, part() {}, give: g => (W.gave.push(g), g) }, no), get s() { return fresh(p.tales.snow, W.now); } }; return W; };
const rest = (W, at) => { if (!W.s.e) W.go('open', { at: AT.cage }); if (!W.s.b) W.go('pal', { at: AT.hide }); for (const who of ['e', 'b']) if (W.s[who] === 1) W.go('home', { who, at }); W.now += 70000; return W.go('rise', { at }); };

for (const [name, snow] of Object.entries({
  'the key in hand': old({ key: 1, t0: 0 }), 'the girl beside you': old({ e: 1, el: 300, ea: T0 - 1000 }), 'the snowman beside you': old({ key: 1, b: 1, bl: 200, ba: T0 - 1000 }), 'one of them at home': old({ e: 2, b: 1, bl: FOLLOW, ba: T0 }), 'both at home': old({ e: 2, b: 2 }), 'both at home, the second round': old({ n: 1, e: 2, b: 2 }),
})) for (const [page, at] of [['great', AT.open], ['small', SMALL]]) test(name + ', then on the page of the ' + page + ' coast', () => {
  const W = world({ ...snow }), was = W.s; W.now += 1000; for (const k of ['e', 'b']) assert.ok(W.s[k] >= was[k]); const r = rest(W, at); assert.equal(r.first, !snow.n); assert.deepEqual(W.gave, [snow.n ? LATER : FIRST]); assert.equal(W.s.n, snow.n + 1); assert.ok(isStanding(W.p.tales.snow, W.now));
  assert.equal(W.go('rise', { at }).again, true); assert.equal(W.gave.length, 1, 'paid once');
});
test('a palace that stands goes on standing until its own hour, and pays nothing again', () => {
  const until = T0 + DAY / 2, W = world(old({ n: 1, e: 2, b: 2, until, base: until - DAY })); assert.equal(W.go('rise', { at: AT.open }).again, true); assert.equal(W.gave.length, 0); assert.equal(W.s.until, until); W.now = until - 1; assert.ok(isStanding(W.p.tales.snow, W.now)); W.now = until; assert.ok(!isStanding(W.p.tales.snow, W.now)); assert.equal(W.s.n, 1);
});
test('who saved round the old palace stands at the same place of the new one, on something', () => {
  const C = makeCourse(), q = C.moved.find(m => m.key === 'snow'), by = [q.to[0] - q.from[0], q.to[1] - q.from[1]]; assert.deepEqual([-54 + by[0], -43 + by[1]], [SHORE.x, SHORE.z]); assert.deepEqual([SMALL[0] + by[0], SMALL[1] + by[1]], AT.open);
  for (const [x, z] of [[-54, -22], [-52.2, -18.5], [-58.5, -22]]) { assert.ok(Math.hypot(x - q.from[0], z - q.from[1]) <= q.r, 'it goes along'); assert.ok(C.ground(x + by[0], z + by[1]) > -.6, `${x}, ${z}`); } assert.ok(PLACES.player.x);
});
