// 40 Bear heart: you stay who you are, and a bear of light rises behind you, strikes with your blows and goes back into you.
// The real figure and the real fight, without a graphics card. How it looks is not judged here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { createSpirit } from '../../web/sky/combat/spirit_bear.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { createPeople } = await import('../../web/sky/people.js'), { createBeasts } = await import('../../web/sky/echo/beasts.js'), { createCombatView } = await import('../../web/sky/combat/view.js');
const toon = () => { const m = new T.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = toon; return m; };
const floor = () => 0, HOME = { x: 0, y: 0, z: 0, yaw: 0 }, blow = combo => ({ kind: 'swing', combo, contact: .2, t: 0 });

test('its paws: the first blow is the left one, the second the right one, the third both; it reaches out before you', () => {
  const scene = new T.Scene(), B = createSpirit(scene, { low: true }), l = new T.Vector3(), r = new T.Vector3(), run = combo => { const a = combo && blow(combo); for (let i = 0; i < 14; i++) { if (a) a.t = i / 60; B.step(1 / 60, HOME, { on: true, act: a }); } B.paw(l, 1); B.paw(r, -1); return [l.clone(), r.clone()]; };
  for (let i = 0; i < 90; i++) B.step(1 / 60, HOME, { on: true }); const rest = run(0); assert.ok(rest[0].x > .3 && rest[1].x < -.3, 'one on each side');
  const one = run(1); for (let i = 0; i < 40; i++) B.step(1 / 60, HOME, { on: true }); const two = run(2); for (let i = 0; i < 40; i++) B.step(1 / 60, HOME, { on: true }); const both = run(3);
  assert.ok(one[0].z > one[1].z + .3, 'left'); assert.ok(two[1].z > two[0].z + .3, 'right'); assert.ok(both.every(p => p.z > 1), 'both'); assert.ok(Math.abs(both[0].z - both[1].z) < .3);
  const head = B.joints.head.getWorldPosition(new T.Vector3()); assert.ok(head.y > 2.6 && head.y < 4.2, 'more than twice your height'); assert.ok(head.z < .8, 'over you, not over who stands before you');
  B.dispose(); assert.equal(scene.children.length, 0);
});

test('two things to draw, a small figure, and it goes back into your breast when its time is over', () => {
  const scene = new T.Scene(), B = createSpirit(scene, { low: true }), camera = new T.PerspectiveCamera(50, 390 / 844, .1, 100); camera.position.set(0, 5, -7); camera.lookAt(0, 1, 0); camera.updateMatrixWorld(); const seen = () => { let n = 0; scene.traverse(o => { if (o.isMesh && o.visible) n++; }); return n; };
  for (let i = 0; i < 4; i++) B.step(1 / 60, HOME, {}); assert.equal(seen(), 0, 'nothing without the spell'); assert.ok(B.parts[0].geometry.index.count / 3 < 9000);
  for (let i = 0; i < 60; i++) B.step(1 / 60, HOME, { on: true }); assert.equal(seen(), 2); B.look(camera, { x: 0, y: 0, z: 2, tall: 1, broad: .5 }); const U = B.parts[1].material.uniforms; for (const w of ['me', 'foe']) assert.ok(U[w].value.toArray().every(Number.isFinite) && U[w].value.z > 0, 'a window for ' + w);
  let n = 0; while (B.on && n < 60) { B.step(1 / 60, HOME, {}); n++; } assert.ok(n > 10 && n < 40, 'it takes a moment: ' + n); B.step(1 / 60, HOME, {}); assert.equal(seen(), 0); B.dispose();
});

test('in a fight: you are there the whole time, the bear only while it lasts, and nothing is left afterwards', async () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1.8, .1, 200); camera.position.set(0, 4, -6); camera.lookAt(0, 1, 1); camera.updateMatrixWorld(); const actors = await createPeople(scene, { toon }), beasts = await createBeasts({ toon, tier: 'low' }), you = actors.make('me', { who: 'bo' }, { me: true });
  await Promise.all(you.pics.map(q => q.ready)); await beasts.load('vonkel'); const beast = beasts.make('vonkel', 1); scene.add(beast.root); const v = createCombatView({ w: { scene, camera }, you, beast: () => beast, floor });
  const F = createCombat({ player: { ...HOME, ground: true, vx: 0, vy: 0, vz: 0 }, enemies: [{ species: 'vonkel', x: 0, z: 2, y: 0, level: 60 }], floor, stats: { hp: 90000, level: 60, attack: .01, skills: [40] } }), X = {}, options = { stats: F.stats, low: true }; F.hero.charge[40] = 999; let t = 0, bear = 0, last = null;
  for (let i = 0; i < 1400 && !(last && i > last + 90); i++) {
    F.step({ skill: i === 3 ? 40 : 0, attack: i < 300 && i % 20 === 0 }); if (F.hero.rage) last = i; v.pose(F, X, 1 / 60, options); actors.pose(you, F.player, F.player.x, F.player.y, F.player.z, F.player.yaw, 1 / 60, t += 1 / 60, X); v.frame(F, 1 / 60, F.events, options); scene.updateMatrixWorld(true);
    assert.ok(you.root.visible, 'you were gone at ' + i); if (i > 12 && scene.getObjectByName('spirit-bear')?.visible) { bear++; assert.ok(F.hero.rage || i < last + 40, 'it stays too long'); }
  }
  assert.ok(last > 500 && bear > 500, `${last} ${bear}`); assert.ok(!scene.getObjectByName('spirit-bear').visible); v.dispose(); beasts.free(beast); actors.remove('me'); assert.equal(scene.children.length, 0);
});
