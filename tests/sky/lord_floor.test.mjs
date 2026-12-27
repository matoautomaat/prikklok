// Nobody walks through a big one, but only on its own floor. Vesper sits right over the middle of yard dc5: it pushed you aside down there,
// the service knows no push, and a win on the phone could be no win for the service.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { createWild } from '../../web/sky/echo/bellwater/wilds.js';
import { YARDS, COURTS } from '../../web/sky/echo/rules/keep_places.js';

const g = COURTS.find(q => q.id === 'vesper'), low = YARDS.find(q => q.id === 'dc5');
function push(y) {
  const any = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : any, apply: () => any });
  const S = new Proxy({ body: true, in: 1, what: 'idle', root: { visible: true, rotation: { y: 0 }, removeFromParent() {} }, still: { update() {}, reset() {}, dispose() {} } }, { get: (o, k) => k in o ? o[k] : any, set: (o, k, v) => (o[k] = v, true) });
  const at = { x: g.x + 1, y, z: g.z }, p = { ...at }, X = { w: { scene: { add() {} }, tier: 'low' }, p, me: at, store: {}, beasts: { make: () => S, free() {} } };
  const W = createWild(X, { id: g.id, g, rest: 'idle', key: 'still', make: () => S.still }); for (let i = 0; i < 90; i++) W.update(1 / 60); return p.x - at.x;
}
test('yard dc5 lies under the hall of the last lord', () => { assert.ok(Math.hypot(g.x - low.x, g.z - low.z) < 2.2); assert.ok(g.y - low.y > 20); });
test('beside it you are put aside; in the yard below you are not', () => { assert.ok(push(g.y) > .5); assert.equal(push(low.y), 0); });
