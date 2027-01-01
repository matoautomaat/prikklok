// WOLKENTUIN: new people to play. Asami stands, walks, sits, waves and swings like the others, is not too heavy, and is nobody's
// until you met her. Nothing here needs a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { texts } from '../../web/sky/texts.js';
import { PERSON, meetSomebody } from '../../web/sky/echo/rules/treasures.js';
import { share, LONG, createJoinFilm } from '../../web/sky/echo/joinfilm.js';
import { KING, way, placeFor, kingJoins } from '../../web/sky/echo/king.js';
import { LEFT_OUT } from '../../web/sky/echo/rules/wear.js';
import { peopleList } from '../../web/sky/echo/book_finds.js';

const A = new URL('../../web/sky/assets/', import.meta.url), size = f => fs.statSync(new URL(f, A)).size, real = globalThis.fetch;
globalThis.fetch = async u => (String(u).startsWith('file:') ? new Response(fs.readFileSync(fileURLToPath(String(u).split('?')[0]))) : real(u));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} }); globalThis.self ??= globalThis;
const { createPeople, PEOPLE, TWINS, twin } = await import('../../web/sky/people.js');
const mat = () => { const m = new THREE.MeshBasicMaterial(), c = m.clone.bind(m); m.sk = { u: { skQ: { value: new THREE.Vector4() } } }; m.clone = () => { const q = c(); q.sk = { u: { skQ: { value: new THREE.Vector4() } } }; return q; }; return m; };
const scene = new THREE.Scene(), P = await createPeople(scene, { toon: mat, tier: 'high', U: { wind: { value: new THREE.Vector3(1, 0, 0.3) } } });
const runner = o => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, speed: 0, yaw: 0, ground: true, glide: false, dead: 0, ...o });
async function stand(o = {}, sec = 1.5) {
  const f = P.make('t', { who: o.who || 'asami', palette: 0, umbrella: 0 }, { me: true }); for (let k = 0; k < 3; k++) await Promise.all(f.pics.map(p => p.ready)); if (o.clip) P.play(f, o.clip, 0); P.detail(f, !!o.far);
  for (let k = 0; k < sec * 30; k++) P.pose(f, runner(o.run || {}), 0, 0, 0, 0, 1 / 30, 1 + k / 30, {}); scene.updateMatrixWorld(true); return f;
}
function points(f, far) { const v = new THREE.Vector3(), out = []; for (const m of far ? [f.away] : [f.body, f.hair, f.head]) { m.skeleton.update(); for (let j = 0; j < m.geometry.attributes.position.count; j += 3) { m.getVertexPosition(j, v).applyMatrix4(m.matrixWorld); out.push([v.x, v.y, v.z]); } } return out; }

test('Asami is light enough and complete: one pack, her own moves, a face and clothes in every colour', () => {
  assert.ok(size('asami.pack') <= 260e3, `pack ${size('asami.pack')}`); assert.ok(size('people/asami_moves.pack') <= 40e3); assert.ok(size('people/face_asami.webp') <= 120e3);
  for (let i = 0; i < 6; i++) for (const [k, most] of [['', 60e3], ['s', 32e3], ['f', 18e3]]) assert.ok(size(`people/asami_${i}${k}.webp`) <= most, `asami_${i}${k}`);
});
test('she stands on the ground, as tall as the others, near and far', async () => {
  for (const far of [false, true]) { const f = await stand({ far }), Q = points(f, far), lo = Math.min(...Q.map(q => q[1])), hi = Math.max(...Q.map(q => q[1])); assert.ok(Math.abs(lo) < 0.03, `feet at ${lo}`); assert.ok(hi > 1.4 && hi < 1.75, `head at ${hi}`); }
});
test('every move, and nothing ever flies away: no broken number, no hair or cloth further than an arm', async () => {
  for (const o of [{}, { run: { vz: 3, speed: 3 } }, { run: { vz: 7, speed: 7 } }, { run: { ground: null, vy: -9 } }, { run: { ground: null, vy: 6 } }, { run: { glide: true, ground: null, vy: -1, vz: 5, speed: 5 } }, { clip: 'sit' }, { clip: 'wave' }, { clip: 'idle_look' }, { clip: 'climb' }]) {
    const f = await stand(o, 2.2), Q = points(f); for (const q of Q) assert.ok(q.every(Number.isFinite) && Math.hypot(q[0], q[1] - 0.8, q[2]) < 1.35, `${JSON.stringify(o)}: ${q}`);
  }
});
test('her skirt stays decent: when she stands, walks and runs both knees are under the cloth', async () => {
  for (const o of [{}, { run: { vz: 3, speed: 3 } }, { run: { vz: 7, speed: 7 } }]) { const f = await stand(o, 2.1), v = new THREE.Vector3(); let low = 9; const Q = points(f); for (const s of ['l', 'r']) { const b = f.bones[`shin_${s}`] || f.bones[`calf_${s}`] || f.bones[`leg2_${s}`]; if (!b) continue; b.getWorldPosition(v); low = Math.min(low, v.y); assert.ok(Q.some(q => q[2] > v.z + 0.02 && q[1] < v.y - 0.02 && Math.abs(q[0] - v.x) < 0.14), 'cloth before the knee'); } }
});
test('who you are is not there a second time', async () => {
  await stand({ who: 'asami' }); assert.equal(twin.away, TWINS.asami); await stand({ who: 'lan' }); assert.equal(twin.away, '');
  for (const f of ['crowd_body.js', 'village_body.js']) assert.ok(fs.readFileSync(new URL('../../web/sky/echo/' + f, import.meta.url), 'utf8').includes('twin.away'), f);
});
test('everybody has her at once; she still drinks her tea until you met her', () => { // W31: it was "nobody has her before he met her"
  const s = { cats: [], treasures: [], owned: { wear: [], people: [] } }; assert.equal(PERSON.asami.live, true); assert.equal(peopleList(s).find(q => q.id === 'asami').got, true);
  const r = meetSomebody(s, 'asami', 0); assert.equal(r.joined, true); assert.ok(r.owned.people.includes('asami'));
  for (const l of ['nl', 'zh']) assert.ok(texts(l)('who.asami').length > 1);
});
test('every person in the game who has to be found has a figure as soon as he is live', () => { for (const k in PERSON) if (PERSON[k].live) assert.ok(PEOPLE[k], k); for (const k in PEOPLE) assert.ok(['lan', 'bo', 'xin'].includes(k) || PERSON[k], k); });
test('the film when she joins: under five seconds, it starts and ends in the picture you had', () => {
  assert.ok(LONG <= 5); assert.equal(share(0), 0); assert.equal(share(LONG), 0); assert.equal(share(LONG / 2), 1);
  let f = null; const lens = { take(g) { f = g; }, release() { f = null; } }, F = createJoinFilm(lens), c = new THREE.PerspectiveCamera(50, 0.5), put = () => { c.position.set(0, 3, 8); c.lookAt(0, 1, 0); c.fov = 50; };
  assert.equal(F.play({ x: 0, y: 0, z: 0 }, { x: 0, z: 2.4 }), true); let last = null, step = 0; for (let t = 0; t < 6 && f; t += 1 / 60) { put(); f(c, 1 / 60); if (last) step = Math.max(step, last.distanceTo(c.position)); last = c.position.clone(); assert.equal(c.fov, 50); }
  assert.equal(F.playing, false); assert.ok(last.distanceTo(new THREE.Vector3(0, 3, 8)) < 0.02, 'back'); assert.ok(step < 0.35, `no jump: ${step}`); assert.equal(createJoinFilm(null).play({ x: 0, y: 0, z: 0 }, { x: 0, z: 1 }), false);
});
test('when you become somebody else you are never gone: the old figure stays until the new one is painted', async () => {
  let busy = true; const s2 = new THREE.Scene(), Q = await createPeople(s2, { toon: mat, tier: 'high', U: { wind: { value: new THREE.Vector3(1, 0, 0.3) } }, isWaiting: () => busy }), f = Q.make('me', { who: 'lan', palette: 0, umbrella: 0 }, { me: true });
  const go = (n = 8) => { for (let k = 0; k < n; k++) Q.pose(f, runner({}), 0, 0, 0, 0, 1 / 30, 1 + k / 30, {}); }, all = async () => { for (let k = 0; k < 4; k++) await Promise.all(f.pics.map(p => p.ready)); }; await all(); go(); assert.equal(f.root.userData.first, true);
  const lan = f.model; Q.dress(f, { who: 'asami', palette: 0, umbrella: 0 }); await all(); go(); assert.equal(f.who, 'asami'); assert.notEqual(f.model, lan); assert.ok(lan.parent, 'Lan still stands there'); busy = false; go(); assert.equal(lan.parent, null); assert.ok(f.model.visible && f.model.parent);
  busy = true; Q.dress(f, { who: 'bo', palette: 0, umbrella: 0 }); await all(); go(); const asami = f.before?.model; Q.dress(f, { who: 'lan', palette: 0, umbrella: 0 }); await all(); go(); assert.equal(asami?.parent ?? null, null, 'never more than one old one'); Q.remove('me'); assert.equal(f.before ?? null, null);
});

test('De Maskerkoning is light enough and complete', () => {
  assert.ok(size('masker.pack') <= 260e3, `pack ${size('masker.pack')}`); assert.ok(size('people/masker_moves.pack') <= 40e3); assert.ok(size('people/face_masker.webp') <= 135e3);
  for (let i = 0; i < 6; i++) for (const [k, most] of [['', 62e3], ['s', 32e3], ['f', 18e3]]) assert.ok(size(`people/masker_${i}${k}.webp`) <= most, `masker_${i}${k}`); for (const l of ['nl', 'zh']) { assert.ok(texts(l)('who.masker').length > 2); assert.ok(!texts(l)('find.masker').includes('find.')); }
});
test('he stands on the ground, as tall as the others, near and far, and nothing flies away in any move', async () => {
  for (const far of [false, true]) { const f = await stand({ who: 'masker', far }), Q = points(f, far), lo = Math.min(...Q.map(q => q[1])), hi = Math.max(...Q.map(q => q[1])); assert.ok(Math.abs(lo) < 0.03, `feet at ${lo}`); assert.ok(hi > 1.4 && hi < 1.75, `head at ${hi}`); }
  for (const o of [{}, { run: { vz: 3, speed: 3 } }, { run: { vz: 7, speed: 7 } }, { run: { ground: null, vy: -9 } }, { run: { ground: null, vy: 6 } }, { run: { glide: true, ground: null, vy: -1, vz: 5, speed: 5 } }, { clip: 'sit' }, { clip: 'wave' }, { clip: 'idle_look' }, { clip: 'climb' }]) { const f = await stand({ who: 'masker', ...o }, 2.2), Q = points(f); for (const q of Q) assert.ok(q.every(Number.isFinite) && Math.hypot(q[0], q[1] - 0.8, q[2]) < 1.35, `${JSON.stringify(o)}: ${q}`); }
});
test('sitting he holds his cloak together: nothing hangs through the seat, and standing it is long again', async () => {
  const at = f => { let low = 9; const v = new THREE.Vector3(), g = f.body.geometry; f.body.skeleton.update(); for (let j = 0; j < g.attributes.position.count; j++) { f.body.getVertexPosition(j, v).applyMatrix4(f.body.matrixWorld); if (v.z < -0.16 && Math.abs(v.x) < 0.12) low = Math.min(low, v.y); } return low; };
  const s = at(await stand({ who: 'masker', clip: 'sit' }, 2)); assert.ok(s > 0.2, `behind the seat to ${s}`); const u = at(await stand({ who: 'masker' }, 2)); assert.ok(u < 0.25, `standing ${u}`);
});
test('his folded umbrella is under his cloak, open it is in his hand; a mask or something for the back is left out', async () => {
  let f = await stand({ who: 'masker' }); assert.equal(f.umb.visible, false); f = await stand({ who: 'masker', run: { glide: true, ground: null, vy: -1 } }); assert.equal(f.umb.visible, true); f = await stand({ who: 'lan' }); assert.equal(f.umb.visible, true); assert.deepEqual(LEFT_OUT.masker, ['face', 'back']);
  P.dress(f, { who: 'masker', palette: 0, umbrella: 0, face: 'fox', back: 'wings', head: '' }); for (let k = 0; k < 4; k++) await Promise.all(f.pics.map(p => p.ready)); assert.equal(f.wearKey || '', ''); assert.equal(f.aside, false);
});
test('nobody hears of him before the first giant has bowed, then only ???, and he comes with the fifth', () => {
  const him = s => peopleList(s).find(q => q.id === 'masker'); assert.equal(PERSON.masker.live, true); assert.equal(him({}).told, false); assert.equal(him({ giants: { nian: { n: 0, lost: 3 } } }).told, false); assert.deepEqual([him({ giants: { nian: { n: 1 } } }).told, him({ giants: { nian: { n: 1 } } }).got], [true, false]);
  assert.equal(meetSomebody({}, 'masker', 99), null, 'he cannot be met'); assert.equal(him({ owned: { wear: [], people: ['masker'] } }).got, true);
});
test('his scene: short, from and to the picture you had, without a jump, and on a flat place away from the giant', () => {
  assert.ok(KING <= 9); assert.equal(share(0, KING), 0); assert.equal(share(KING, KING), 0); let f = null; const F = createJoinFilm({ take(g) { f = g; }, release() { f = null; } }), c = new THREE.PerspectiveCamera(50, 0.5), put = () => { c.position.set(0, 3, 8); c.lookAt(0, 1, 0); c.fov = 50; };
  F.play({ x: 0, y: 0, z: 0 }, { x: 0, z: 2.9 }, { long: KING, way }); let last = null, step = 0, low = 9; for (let t = 0; t < 10 && f; t += 1 / 60) { put(); f(c, 1 / 60); if (last) step = Math.max(step, last.distanceTo(c.position)); last = c.position.clone(); low = Math.min(low, last.y); assert.equal(c.fov, 50); }
  assert.equal(F.playing, false); assert.ok(last.distanceTo(new THREE.Vector3(0, 3, 8)) < 0.02); assert.ok(step < 0.35, `no jump: ${step}`); assert.ok(low > 0.4, `above the floor: ${low}`);
  assert.equal(typeof placeFor, 'function');
});

async function sceneOf({ loads = true, holds = 0, leave = Infinity } = {}) {
  const L = { said: 0, plays: [], removed: 0, lens: null, taken: 0, bursts: 0 }; let f = null, T = 0; const c = { look: { who: 'masker' }, model: { visible: loads }, root: null };
  const done = kingJoins({ w: { people: { make: () => c, play: (_, k) => L.plays.push(k), pose() {}, remove() { L.removed++; } } }, C: FLAT, me: LAIR, fx: { burst() { L.bursts++; } }, audio: null, t: k => k, lens: { take(g) { L.lens = g; L.taken++; }, release() { L.lens = null; } }, ui: { say() { assert.ok(!L.quiet, 'his line can be read'); L.said++; }, quiet(v) { L.quiet = v; }, each(g) { f = g; return () => { f = null; }; } }, hold: () => T < holds, stopped: () => T > leave });
  const cam = new THREE.PerspectiveCamera(50, 0.5); cam.position.set(0, 3, 6); let from = null; for (let i = 0; i < 60 * 40 && f; i++) { T += 1 / 60; f(1 / 60); L.lens?.(cam, 1 / 60); if (L.taken && from === null) from = T; } const ok = await done; return { ...L, ok, from, T };
}
const FLAT = (await import('../../web/sky/places/peak.js')).makeCourse({ level: 1 }), LAIR = FLAT.guards.find(g => g.id === 'holle').stand;
test('at every giant there is a flat place for him, not inside the giant', () => {
  for (const g of FLAT.guards) { const q = placeFor(FLAT, g.stand, g); assert.ok(q, g.id); assert.ok(Math.abs(q.y - g.stand.y) < 0.35 && Math.hypot(q.x - g.x, q.z - g.z) > 8, g.id); }
});
test('the scene waits for the picture, bows once, says it once and cleans up; it also ends well when he cannot be fetched or you leave', async () => {
  let r = await sceneOf(); assert.deepEqual([r.ok, r.said, r.removed, r.lens, r.taken, r.plays.filter(k => k === 'wave').length > 0], [true, 1, 1, null, 1, true]);
  r = await sceneOf({ holds: 14 }); assert.ok(r.ok && r.from >= 14, `began at ${r.from}`); assert.equal(r.said, 1);
  r = await sceneOf({ loads: false }); assert.deepEqual([r.ok, r.said, r.removed, r.taken], [false, 1, 1, 0]);
  assert.ok(!r.quiet); r = await sceneOf({ leave: 3 }); assert.deepEqual([r.ok, r.said, r.removed, r.lens, r.quiet], [false, 0, 1, null, false], 'the buttons are back too');
});
