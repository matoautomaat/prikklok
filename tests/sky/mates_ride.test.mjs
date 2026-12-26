// WOLKENTUIN, playing together: a friend who rides is seen on his animal (echo/mates_say.js: rides, echo/mates_walk.js: mount, echo/mates_show.js: MOUNTS). The real animals and the
// real seat of ride.js, words as they go over the line, a pretend clock, no graphics card. How it looks is not judged here. node --test tests/sky/mates_ride.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createTeller, meet, hear, rides, RIDE, cleanDoing } from '../../web/sky/echo/mates_say.js';
import { RIDES } from '../../web/sky/echo/rules/grow.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const links = new Set(); globalThis.document = { createElement: () => { const l = { remove: () => links.delete(l) }; return l; }, head: { append: l => links.add(l) } };
const { createBeasts } = await import('../../web/sky/echo/beasts.js'), { createShow, MOUNTS } = await import('../../web/sky/echo/mates_show.js');
function toon() { const m = new T.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = toon; return m; }
const wire = o => JSON.parse(JSON.stringify(o)), walker = (species, stage = 1) => ({ hero: null, creatures: [{ id: 'c1', species, stage, hue: 'jade' }], team: { walk: ['c1'] } });
const friend = (state, what = '') => { const S = createTeller(), P = { id: 'p' + Math.random(), name: 'An', track: { when: 1e6 } }; S.wear(state); S.start(() => 1000); S.doing(what, 'sit'); meet(P, wire(S.hi())); return { S, P }; };

test('only the grown animal that walks with him, and that can carry somebody, carries him', () => {
  for (const k of Object.keys(RIDES)) { assert.ok(cleanDoing([RIDE + k, 'sit', 5]).what, k + ' fits in the word'); assert.equal(rides(friend(walker(k), RIDE + k).P), true, k); assert.equal(rides(friend(walker(k, 0), RIDE + k).P), false, k + ' is too young'); }
  assert.equal(rides(friend(walker('geodor'), '').P), false, 'he walks beside it'); assert.equal(rides(friend(walker('geodor'), RIDE + 'tingel').P), false, 'another one'); assert.equal(rides(friend(walker('vonkel', 0), RIDE + 'vonkel').P), false, 'not fully grown');
  for (const d of [RIDE + 'constructor', RIDE, 'ride', 'coaster', 7, null]) { const { P } = friend(walker('geodor')); hear(P, { d: [d, 'sit', 1] }, 1, 250); assert.equal(rides(P), false, String(d)); }
  assert.equal(rides({}), false, 'a page of before this version'); const { P } = friend(walker('geodor'), RIDE + 'geodor'); P.mates = []; assert.equal(rides(P), false);
});

async function rig(kinds, tier = 'low') {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(54, 0.5, 0.1, 500), look = { toon, tier, U: { wind: { value: new T.Vector3() } } }, beasts = await createBeasts({ toon, tier }); camera.position.set(0, 3, -9); await Promise.all(kinds.map(k => beasts.load(k)));
  const w = { scene, camera, look }, V = createShow({ w, C: { near: () => [] }, me: { x: 0, y: 1, z: 0 }, beasts: () => beasts, arms: () => false }), root = () => { const o = new T.Object3D(); o.visible = true; return o; }; let t = 0;
  const L = kinds.map((k, i) => ({ ...friend(walker(k), RIDE + k), F: { c: { root: root(), bones: {} }, p: { yaw: 0, ground: {} }, X: {}, o: { x: i * 4, y: 1, z: 0, yaw: 0.4, vx: 0, vy: 0, vz: 0 }, d: 5 + i, fight: null } })); L.forEach(q => { q.F.P = q.P; q.F.riding = true; });
  const step = (n = 1) => { for (let i = 0; i < n; i++) { t += 1 / 30; for (const { F } of L) { V.before(F, 1 / 30); F.fight = F.war || null; const at = { ...F.o }; F.on = V.mount(F, at, 1 / 30); Object.assign(F, { x: at.x, y: at.y, z: at.z }); } V.frame(1 / 30, L.map(q => q.F)); for (const { F } of L) F.fight = null; beasts.update(1 / 30, t, camera); } };
  return { V, L, step, scene, beasts, animals: () => [...V.walk.all.values()].filter(o => o.B) };
}

test('he sits on its back, it stands where he says, and he is beside it again afterwards', async () => {
  const R = await rig(['geodor']), { F } = R.L[0]; R.step(1); assert.equal(F.on, false, 'not there yet: he stands on the ground'); R.step(60); assert.equal(F.on, true); const [o] = R.animals();
  assert.deepEqual([o.B.root.position.x, o.B.root.position.y, o.B.root.position.z], [0, 1, 0]); assert.equal(o.B.root.rotation.y, 0.4); assert.ok(F.y > 1.3 && F.y < 2.4, 'on its back: ' + F.y); assert.ok(Math.hypot(F.x, F.z) < 0.8, 'over its body'); assert.equal(F.X.anim, 'sit'); assert.equal(typeof F.X.body, 'function'); assert.ok(o.B.root.visible);
  F.c.root.visible = false; R.step(); assert.equal(o.B.root.visible, false, 'too near the lens: both are gone'); F.c.root.visible = true; F.o.z = 3; R.step(); assert.equal(o.B.root.position.z, 3, 'it goes with him');
  F.riding = false; R.step(2); assert.equal(F.on, false); assert.equal(F.y, 1); assert.equal(F.X.body, null); assert.equal(links.size, 0, 'nothing stays behind in the page'); R.step(60); assert.equal(R.animals().length, 1, 'it walks along'); assert.ok(Math.hypot(o.x, o.z - 3) < 4);
  F.riding = true; R.step(20); assert.equal(F.on, true, 'and up again'); R.V.dispose(); assert.equal(R.scene.children.length, 0); assert.equal(links.size, 0);
});

test('a phone draws two of them on the lowest tier, the nearest first; the next one runs; in a fight nobody sits', async () => {
  assert.equal(MOUNTS.low, 2); const R = await rig(['geodor', 'tingel', 'snippo']); R.step(30); assert.deepEqual(R.L.map(q => q.F.on), [true, true, false]); assert.equal(R.animals().length, 2);
  R.L[0].F.riding = false; R.step(30); assert.deepEqual(R.L.map(q => q.F.on), [false, true, true]); R.L[1].F.war = { kind: 'wild', hero: {} }; R.step(3); assert.equal(R.L[1].F.on, false); R.L[1].F.war = { kind: 'wild', over: 'win', hero: {} }; R.step(3); assert.equal(R.L[1].F.on, true, 'over: up again'); R.V.dispose(); assert.equal(R.scene.children.length, 0);
});

test('the one that rides tells where its animal stands, with the word it already had: no new message', () => {
  const f = readFileSync(new URL('../../web/sky/echo/friends.js', import.meta.url), 'utf8'), m = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8');
  assert.match(f, /M \? M\.root\.position : X/); assert.match(f, /say\.doing\(M \? RIDE \+ M\.id/); assert.match(m, /mount: \(\) => \(parts\.ride\?\.on \? parts\.ride\.back : null\)/);
});
