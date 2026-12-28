// After the song she walks home: over the bridge of feathers and up the stairs to her door, on the real ground, never through a wall, never a jump, and never through you.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createHomeWalk, PACE, FAST } from '../../web/sky/echo/snow/home_walk.js'; import { place, POINTS } from '../../web/sky/echo/snow/castle_plan.js'; import { PLACES, H } from '../../web/sky/echo/snow/places.js'; import { makeCourse } from '../../web/sky/places/skerry.js';
const TO = { x: H.x + POINTS.eira[0], y: POINTS.eira[1], z: H.z + POINTS.eira[2], yaw: 0 }, FROM = [PLACES.player.x + 1.25, 0, PLACES.player.z - .5];
function walk({ me = { x: PLACES.player.x, y: 0, z: PLACES.player.z }, each, sec = 40, camera = null } = {}) {
  const C = makeCourse(); C.more && place(H).map(o => C.more(o)); const root = { position: { x: FROM[0], y: FROM[1], z: FROM[2] }, rotation: { y: -1.2 } }, B = { root, h: 1.6, place(x, y, z, yaw) { Object.assign(root.position, { x, y, z }); root.rotation.y = yaw; } };
  const who = { vx: 0, vz: 0, yaw: 0, ...me }, W = createHomeWalk({ C, me: who, w: { camera }, places: PLACES }, B, TO), r = { t: 0, end: false, step: 0, fast: 0, near: 9, B, W, who }; let q = { ...root.position };
  for (; r.t < sec && !r.end; r.t += 1 / 30) { each?.(r); r.end = W.update(1 / 30, r.wait); const p = root.position; r.step = Math.max(r.step, Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) * 30); r.near = Math.min(r.near, Math.abs(p.y - who.y) < 1.5 ? Math.hypot(p.x - who.x, p.z - who.z) : 9); q = { ...p }; }
  W.dispose(); r.off = Math.hypot(q.x - TO.x, q.y - TO.y, q.z - TO.z); return r;
}
test('by herself, in her own pace, to her place at the door, and she turns round to you', () => { const r = walk(); assert.ok(r.end, 'she arrives'); assert.ok(r.off < .3, 'at her place: ' + r.off); assert.ok(r.t > 10 && r.t < 25, 'seconds: ' + r.t); assert.ok(r.step < PACE * 1.9, 'no jump: ' + r.step); assert.ok(Math.abs(r.B.root.rotation.y) < .1); });
test('you go there too: she keeps up, and never runs', () => { const r = walk({ each(r) { const m = r.who, z = H.z + 8.5; m.vz = m.z > z ? -4 : 0; m.z += m.vz / 30; m.y = Math.max(0, Math.min(4.2, (H.z + 15 - m.z) * .6)); } }); assert.ok(r.end && r.off < .3); assert.ok(r.t < 13, 'seconds: ' + r.t); assert.ok(r.step < FAST * 1.8, 'speed ' + r.step); });
test('wherever you stand on her way, on the snow, the bridge, the stairs or before the door: she goes round you', () => {
  let n = 0; const bad = []; for (let z = 6.4; z < 24; z += .45) for (const x of [-1, 0, .7, 1.4, 1.8, 2, 2.3, 2.7, 3.2]) { const y = z < 8 ? 4.2 : z < 15 ? (15 - z) * .6 : z < 20.5 ? .2 : 0; if (z < 20.5 && z > 15 && x > 2.6 || Math.hypot(H.x + x - FROM[0], H.z + z - FROM[2]) < .9) continue; n++; const r = walk({ me: { x: H.x + x, y, z: H.z + z } }); if (!r.end || r.off > 1.6 || r.near < .3 || r.step > PACE * 3.4) bad.push([x, z.toFixed(2), r.end, r.off.toFixed(2), r.near.toFixed(2), r.step.toFixed(1)].join(' ')); }
  assert.ok(n > 250); assert.deepEqual(bad, []);
});
test('while she speaks to you she stands still', () => { let a; const r = walk({ sec: 4, each(r) { r.wait = r.t > 2; if (r.t > 3 && !a) a = { ...r.B.root.position }; } }), p = r.B.root.position; assert.ok(!r.end && Math.hypot(p.x - a.x, p.z - a.z) < .05); });
test('you stand on her place at the door: she stops beside you', () => { const r = walk({ me: { x: TO.x, y: TO.y, z: TO.z } }); assert.ok(r.end && r.off < 1.4 && r.near > .4, `${r.t} ${r.off} ${r.near}`); });
