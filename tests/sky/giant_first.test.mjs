// The first sight of a giant is short: under four seconds, also on a slow phone; a tap ends it; the giant stands on its own spot after it. node --test tests/sky/giant_first.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGiants, FILM } from '../../web/sky/echo/giants.js';

const IDS = ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle'], breath = () => new Promise(r => setImmediate(r));
function rig(id) {
  const did = [], shots = [], g = { id, x: 0, y: 0, z: 0, yaw: 0, stand: { x: 0, y: 0, z: 12 } }, root = { rotation: { z: 0 }, visible: true };
  const B = { h: 7, r: 3, veil: 1, root, body: { form: { acts: { roar: 1, dive: 1, land: 1, fly: 1, heap: 1, rise: 1, hit: 1 } } }, fade(v) { B.veil = v; return B; }, glow() { return B; }, do(a) { did.push(a); return B; }, walk() { return B; }, lookAt() { return B; }, place(x, y, z) { B.at = [x, y, z]; return B; } };
  const G = createGiants({ C: { guards: [g] }, w: { scene: { add() {} } }, me: { x: 0, y: 0, z: 12 }, crowd: () => ({ load: async () => {}, make: () => B, free() {} }), film: s => shots.push(s) }); G.show(id); return { G, B, did, shots };
}
async function play(R, id, dt, stop = 99) { let done = null, t = 0; const p = R.G.first(id).then(v => { done = v; }); for (let i = 0; i < 6; i++) await breath(); while (done === null && t < stop) { R.G.update(dt); t += dt; for (let i = 0; i < 6; i++) await breath(); } return { done, t, p }; }
test('all five: a sign, a sight and a roar in under four seconds, and then it stands where it belongs', async () => {
  for (const id of IDS) { const R = rig(id), r = await play(R, id, 1 / 30); assert.equal(r.done, true); assert.ok(r.t > 2.5 && r.t <= 4, `${id}: ${r.t.toFixed(2)} s`); assert.ok(R.did.includes('roar'), id); assert.deepEqual(R.B.at, [0, 0, 0], id); assert.equal(R.B.veil, 1, id); assert.ok(R.shots.length >= 2, id); R.G.dispose(); }
});
test('a tap ends it at once', async () => {
  for (const id of IDS) { const R = rig(id), r = await play(R, id, 1 / 30, 1); assert.equal(r.done, null); assert.equal(R.G.skip(), true); await r.p; assert.deepEqual(R.B.at, [0, 0, 0], id); assert.equal(R.B.veil, 1, id); assert.equal(R.G.busy, false); R.G.dispose(); }
});
test('on a phone that plays slower than the clock it ends by the clock', async () => {
  assert.ok(FILM <= 4); const R = rig('nian'), t0 = performance.now(), p = R.G.first('nian'), tick = setInterval(() => R.G.update(.01), 100); await p; clearInterval(tick); const s = (performance.now() - t0) / 1000; assert.ok(s < 4.3, s.toFixed(2) + ' s'); assert.deepEqual(R.B.at, [0, 0, 0]); R.G.dispose();
});
