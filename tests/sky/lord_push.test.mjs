// A sleeping giant puts you aside, so nobody walks through it. Not while you fight something else beside it: the service plays that fight again
// and knows no push, so a win on the phone could be no win there. The stag, Skerrok, and the others of Bellwater Reach and the castle (bellwater/wilds.js).
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { world } from './_stage.mjs';
import { makeCourse as reach, STAG } from '../../web/sky/places/bellwater.js';
import { makeCourse as coast, DEN } from '../../web/sky/places/skerry.js';
import { COURTS } from '../../web/sky/echo/rules/keep_places.js';
const { createBellwater } = await import('../../web/sky/echo/bellwater.js'), { createSkerry } = await import('../../web/sky/echo/skerry.js'), { createWild } = await import('../../web/sky/echo/bellwater/wilds.js');

const any = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : any(), apply: () => any() });
function push(make, C, q, up, on) { // -> metres you were put aside in a second and a half
  const { w } = world(); w.tier = 'low'; w.look.glsl = { uniforms: {}, pars: '' }; w.look.U = { night: { value: 0 } }; const S = new Proxy({ body: { form: {} }, in: 1, what: 'idle', root: new (Object.getPrototypeOf(w.scene).constructor)() }, { get: (o, k) => k in o ? o[k] : any(), set: (o, k, v) => (o[k] = v, true) });
  const p = { x: q.x + 1, y: q.y + up, z: q.z, ground: null, rail: null, dead: 0 }, me = { ...p, yaw: 0, vx: 0, vz: 0 };
  const X = { C, w, p, me, root: any() /* the page: the hotpot hangs its balloon in it */, cam: {}, X: {}, same: { now: () => 0 }, t: k => k, ui: any(), save: { told: () => true, tell() {} }, store: { state: { creatures: [], team: { walk: [] } } }, beasts: { make: () => S, free() {} }, parts: { combat: { on } } };
  const L = make(X); for (let i = 0; i < 90; i++) L.update(1 / 60); L.dispose?.(); return Math.hypot(p.x - q.x - 1, p.z - q.z);
}
const lord = COURTS.find(o => o.id === 'knell'), ALL = {
  'the stag': [createBellwater, reach(), STAG], 'Skerrok': [createSkerry, coast(), DEN],
  'a lord of the castle': [X => createWild(X, { id: lord.id, g: lord, rest: 'idle', key: 'still', make: () => ({ update() {}, reset() {}, dispose() {} }) }), {}, lord],
};
for (const [name, [make, C, q]] of Object.entries(ALL)) test(`${name}: puts you aside, but not in a fight with another`, () => {
  assert.ok(push(make, C, q, 0, false) > .5, 'nobody walks through it'); assert.equal(push(make, C, q, 0, true), 0);
});
test('the stag: who is far under it is not pushed', () => assert.equal(push(createBellwater, ALL['the stag'][1], STAG, -12, false), 0));
