// The ship passes in front of the face of the lion turtle on the way to its land (web/sky/echo/turtle_pass.js) and the forest on its back (turtle_forest.js).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { BARE, DOME, dome, fringe, rise } from '../../web/sky/echo/turtle_forest.js'; import { PASSES, passBy } from '../../web/sky/echo/turtle_pass.js';
const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('the forest is the same every time, leaves the bare places free and stands on the mountain', () => {
  const a = dome(150, BARE.bellwater), b = dome(150, BARE.bellwater); assert.deepEqual(a, b); assert.ok(a.length > 100, 'trees ' + a.length); assert.ok(dome(46, BARE.bellwater, 1.65).length <= 46);
  for (const o of a) { assert.ok(!BARE.bellwater.some(([x, z, r]) => Math.hypot(o.x - x, o.z - z) < r + o.s * 0.7)); assert.ok(Math.abs(o.y - rise(o.x, o.z) - o.s * 0.12) < 1e-9 && o.y < DOME.h + 3); }
});
test('the groves on the rim stand outside the land, never float, and leave the face and the harbour free', () => {
  const gaps = [[0, 0.35], [1.62, 0.35]]; for (const many of [70, 130]) { const l = fringe(gaps, many); assert.equal(l.length, many); for (const o of l) { const a = Math.atan2(o.z / 55, o.x / 75), away = b => Math.abs(((a - b + Math.PI * 5) % (Math.PI * 2)) - Math.PI); assert.ok(Math.hypot(o.x / 75, o.z / 55) > 1.05); const nx = Math.cos(a) / 75, nz = Math.sin(a) / 55, d = ((o.x - 75 * Math.cos(a)) * nx + (o.z - 55 * Math.sin(a)) * nz) / Math.hypot(nx, nz); assert.ok(d - o.s * 0.96 > 5.9, 'too near the lawn: ' + (d - o.s)); assert.ok(o.y + 0.77 * o.s * o.h < 0.51, 'higher than your knee'); assert.ok(o.y < 0.3 * o.s, 'you see under it'); for (const [b, w] of gaps) assert.ok(away(b) > w - 0.13, 'in the gap ' + away(b)); } }
});
function pass() {
  const said = []; let gone = 0; const V = { clone: () => ({ set(x, y, z, w) { return Object.assign(this, { x, y, z, w }); } }) };
  const G = { group: { position: { set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: {}, updateMatrixWorld() {} }, live: { glance: () => [0.2, 0], look: (...q) => said.push(['look', ...q]), close: s => said.push(['close', s]) }, dispose() { gone++; } };
  const legs = { name: 'lt_limbs', visible: true }, far = { group: { visible: true } }, P = passBy({ T: { whole: () => G }, look: {}, scene: { add() {} }, key: 'bellwater', veil: { id: 'v', value: { value: V } }, from: { x: 0, y: 5, z: 0 }, out: 0, far, own: { traverse: f => f(legs) } });
  return { P, G, said, legs, far, gone: () => gone };
}
test('it looks once, blinks once, and everything is put back afterwards', () => {
  const { P, said, legs, far, gone } = pass(); assert.equal(far.group.visible, false);
  let o; for (let u = 0; u < PASSES.bellwater; u += 1 / 30) o = P.step(1 / 30, u, { x: 0, y: 5, z: u * 20 }); assert.deepEqual(said.map(q => q[0]), ['look', 'close']); assert.equal(legs.visible, false); assert.ok(o.see === P.face && o.share > 0.6 && o.share < 0.7);
  P.dispose(); assert.equal(legs.visible, true); assert.equal(far.group.visible, true); assert.equal(gone(), 1);
});
test('the ship never flies through its head', () => {
  const { P } = pass(), dx = -Math.sin(P.bear), dz = -Math.cos(P.bear); let near = 1e9; for (let d = 0; d < 300; d++) near = Math.min(near, Math.hypot(dx * d - P.face.x, dz * d - P.face.z)); assert.ok(near > 45, 'metres ' + near);
});
test('long only the first time, a tap goes on, and without a face the trip is as it was', () => {
  const s = read('web/sky/echo/travel.js'); assert.ok(s.includes("!save?.told?.('face_' + to) ? PASSES[to] : TRIP")); assert.ok(s.includes("(u > least || skip && u > 0.5)")); assert.ok(PASSES.bellwater <= 5.5);
});
test('a second passage starts in the mist again, and the skins that were made for the first one see it', () => {
  const V = { clone: () => ({ set(x, y, z, w) { return Object.assign(this, { x, y, z, w }); } }) }, seen = [], T = { whole: (k, v) => { seen.push(v); return { group: { position: { set() {} }, rotation: {}, updateMatrixWorld() {} }, live: { glance: () => [0, 0], look() {}, close() {} }, dispose() {} }; } };
  const go = () => passBy({ T, look: {}, scene: { add() {} }, key: 'bellwater', veil: { id: 'v', value: { value: V } }, from: { x: 0, y: 5, z: 0 }, out: 0, far: { group: {} } });
  const a = go(); for (let u = 0; u < 2; u += 0.1) a.step(0.1, u, { x: 0, y: 5, z: 0 }); assert.ok(seen[0].value.value.x > 200, 'it comes out of the mist'); a.dispose(); go(); assert.equal(seen[1].value, seen[0].value); assert.equal(seen[0].value.value.x, 5);
});
test('its face is fetched on both ways to the ship: the map, and the sign of Bellwater on the quay', () => {
  const s = read('web/sky/echo/travel.js'); assert.match(s, /function choose\(\) \{[^}]*stony\(\)/); assert.ok(s.includes("near?.id === 'boat.bellwater' && by !== near.id) stony()"), 'at the sign, once for every time you come there'); assert.ok(read('web/sky/echo/berth.js').includes("id: 'boat.' + q.key"));
});
