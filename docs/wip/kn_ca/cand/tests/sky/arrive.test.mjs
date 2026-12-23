// The little film when you come into another part of the isles (web/sky/echo/arrive.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { boom, LONG, SHORT, ZONES, createSight, createScout, createArrive } from '../../web/sky/echo/arrive.js';

const C = makeCourse(), DT = 1 / 60;
const rig = (over = {}) => {
  const camera = { fov: 50, aspect: 2, position: { x: 0, y: 5, z: 20 }, quaternion: { x: 0, y: 0, z: 0, w: 1 }, view: null, near: 0.1, rotation: { x: 0, y: 0, z: 0 }, getWorldDirection(o) { return o.set ? o.set(0, -0.1, -1) : o; } };
  const me = { x: C.start.x, y: C.start.y, z: C.start.z, yaw: Math.PI, vx: 0, vy: 0, vz: 0, ground: { look: 'grass' } }, seen = [], heard = [];
  let lens = null; const cam = { take(f) { lens = f; seen.push('take'); }, release() { lens = null; seen.push('release'); }, orbit() {} };
  const film = createArrive({ W: null, C, w: { camera, scene: null, renderer: null }, cam, audio: { play: (k, o) => heard.push([k, o?.zone]) }, me, root: null, lang: 'nl', ...over });
  return { camera, me, cam, film, seen, heard, get lens() { return lens; } };
};
const run = (r, s, each) => { let n = 0; for (let t = 0; t < s; t += DT) { const on = r.film.update(DT, t); if (on) n++; each?.(t, on); } return n * DT; };

test('the push: off like a shot, a long soft end, never back', () => {
  assert.equal(boom(0), 0); assert.equal(boom(1), 1); assert.equal(boom(-1), 0); assert.equal(boom(2), 1); let was = 0; for (let u = 0; u <= 1; u += 0.01) { assert.ok(boom(u) >= was - 1e-9); was = boom(u); } assert.ok(boom(0.3) > 0.5);
  assert.ok(LONG.in < LONG.hit && LONG.hit < LONG.out && SHORT.hit < SHORT.out); assert.ok(SHORT.out + SHORT.home < 3, 'the second time is short'); assert.ok(LONG.out + LONG.home < 6, 'and the first is no waiting');
});

test('every part of the isles has a name and a line in both languages', () => {
  for (const a of C.areas) { const z = ZONES[a.key]; assert.ok(z, a.key); assert.equal(z.name.length, 2); assert.equal(z.say.length, 2); for (const s of [z.name[1], z.say[1]]) assert.match(s, /[\u4e00-\u9fff]/, a.key); assert.ok(z.name[0] && z.say[0] && !/[—–]/.test(z.say[0]), a.key); assert.equal(z.ink.length, 3); }
});

test('there is something to look at everywhere, and the scout finds a free place for the camera', () => {
  const sight = createSight(C), scout = createScout(C, sight, () => 2); for (const a of C.areas) { const m = scout.marks(a.key); assert.ok(m.length > 0, a.key); for (const q of m) assert.ok([q.x, q.y, q.z].every(Number.isFinite), a.key); }
  assert.ok(sight.solid(C.start.x, C.start.y - 1, C.start.z, 0.1) || sight.ground(C.start.x, C.start.z, C.start.y + 2) > -1e8); assert.ok(sight.free(C.start.x, C.start.y + 40, C.start.z, 0.3));
});

test('you come into another part: the film plays once, the camera comes back, you are free before the end', () => {
  const r = rig(); run(r, 1); const far = C.areas.find(a => a.key === 'falls'); assert.equal(r.film.play('falls', { first: true }), true); assert.ok(r.film.playing); assert.equal(r.film.key, 'falls');
  const held = run(r, 8); assert.ok(!r.film.playing, 'it ends'); assert.ok(held > 1 && held < LONG.out + 0.1, `you stand still for ${held.toFixed(1)} s`); assert.deepEqual(r.seen, ['take', 'release']); assert.deepEqual(r.heard.map(q => q[0]).slice(0, 2), ['arrive_in', 'arrive']); assert.ok(far);
});

test('a tap ends it at once, and being put somewhere else too', () => {
  const r = rig(); run(r, 0.5); r.film.play('grove', { first: true }); run(r, 0.7); r.film.skip(); const t = run(r, 3); assert.ok(!r.film.playing); assert.ok(t < 0.8, `still held for ${t}`); assert.equal(r.seen.at(-1), 'release');
  r.film.play('ember', { first: false }); run(r, 0.3); r.me.x += 60; r.film.update(DT, 0); assert.ok(!r.film.playing); assert.equal(r.seen.at(-1), 'release');
});

test('no film for what you did a moment ago, none while something else plays, an unknown place does nothing', () => {
  const r = rig(); assert.equal(r.film.play('nowhere'), false); run(r, 0.5); r.film.hold(true); const a = C.areas.find(q => q.key === 'meadow'); r.me.x = a.x; r.me.y = a.y ?? 0; r.me.z = a.z; assert.equal(run(r, 1.5), 0); r.film.hold(false); r.film.dispose();
});

test('the lens is a real one all the time: no NaN, no jump that is not the push', () => {
  const r = rig(); run(r, 0.3); r.film.play('camp', { first: true }); assert.equal(typeof r.lens, 'function'); let n = 0; const p = r.camera.position; p.set = (x, y, z) => { p.x = x; p.y = y; p.z = z; }; r.camera.lookAt = () => {}; r.camera.updateProjectionMatrix = () => {}; r.camera.setViewOffset = () => {}; r.camera.clearViewOffset = () => {};
  run(r, 6, () => { if (r.lens) { r.lens(r.camera, DT); assert.ok([p.x, p.y, p.z, r.camera.fov].every(Number.isFinite)); n++; } }); assert.ok(n > 100);
});
