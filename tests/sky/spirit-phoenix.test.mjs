// 9 Phoenix Dive: you become a bird of fire, rise, dive, and stand up out of the flames as yourself again.
// The real figure and the real fight, without a graphics card. How it looks is not judged here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { createPhoenix, RISE, DIVE, SPAN } from '../../web/sky/combat/spirit_phoenix.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { createPeople } = await import('../../web/sky/people.js'), { createBeasts } = await import('../../web/sky/echo/beasts.js'), { createCombatView } = await import('../../web/sky/combat/view.js'), { rose } = await import('../../web/sky/combat/view_more_air.js');
const toon = () => { const m = new T.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = toon; return m; };
const HOME = { x: 0, y: 0, z: 0, yaw: 0 }, floor = () => 0;

test('one bird, one thing to draw: about three metres wide with its wings open, narrow in the dive, head first', () => {
  const scene = new T.Scene(), B = createPhoenix(scene), box = new T.Box3(), p = new T.Vector3(), size = o => { B.step(1 / 60, HOME, o); B.mesh.skeleton.update(); box.makeEmpty(); for (let i = 0; i < B.mesh.geometry.attributes.position.count; i += 3) box.expandByPoint(B.mesh.getVertexPosition(i, p)); return box.max.x - box.min.x; };
  let wide = 0; for (let t = .14; t < RISE; t += .01) wide = Math.max(wide, size({ age: t, left: RISE + DIVE - t })); assert.ok(Math.abs(wide - SPAN) < .7, 'wide ' + wide); assert.ok(size({ age: .55, left: .05 }) < wide * .55, 'folded');
  const head = B.joints.head.getWorldPosition(new T.Vector3()), tail = B.tail(new T.Vector3()); assert.ok(head.y < tail.y - .6, 'head first'); assert.ok(B.mesh.geometry.index.count / 3 < 6000); let n = 0; scene.traverse(o => { if (o.isMesh) n++; }); assert.equal(n, 1);
  B.step(1 / 60, HOME, { left: 0, gone: 1 }); assert.ok(!B.mesh.visible); B.dispose(); assert.equal(scene.children.length, 0);
});

test('in a fight: while you fly there is only the bird, then you again, on one knee and up; the rules keep their times', async () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1.8, .1, 200); camera.position.set(0, 4, -6); camera.lookAt(0, 1, 1); camera.updateMatrixWorld(); const actors = await createPeople(scene, { toon }), beasts = await createBeasts({ toon, tier: 'low' }), you = actors.make('me', { who: 'bo' }, { me: true });
  await Promise.all(you.pics.map(q => q.ready)); await beasts.load('vonkel'); const beast = beasts.make('vonkel', 1); scene.add(beast.root); const v = createCombatView({ w: { scene, camera }, you, beast: () => beast, floor });
  const F = createCombat({ player: { ...HOME, ground: true, vx: 0, vy: 0, vz: 0 }, enemies: [{ species: 'vonkel', x: 0, z: 5, y: 0, level: 60 }], floor, stats: { hp: 90000, attack: .01, skills: [9] } }), X = {}, options = { stats: F.stats, low: true }; F.hero.charge[9] = 999; let t = 0, flew = 0, low = 9, hips = 0; const bird = () => scene.getObjectByName('spirit-phoenix'), at = new T.Vector3();
  for (let i = 0; i < 160; i++) {
    F.step({ skill: i === 20 ? 9 : 0 }); if (!F.hero.flight) F.player.ground = true; v.pose(F, X, 1 / 60, options); actors.pose(you, F.player, F.player.x, F.player.y, F.player.z, F.player.yaw, 1 / 60, t += 1 / 60, X); v.frame(F, 1 / 60, F.events, options); scene.updateMatrixWorld(true); const y = you.bones.hips.getWorldPosition(at).y - F.player.y;
    if (F.hero.flight) { flew++; assert.ok(!you.root.visible && bird().visible, 'only the bird at ' + i); } else { assert.ok(you.root.visible, 'you are gone at ' + i); if (i < 20) hips = y; else if (flew) low = Math.min(low, y); if (i > 100) assert.ok(!bird().visible, 'it stays too long'); }
  }
  assert.ok(Math.abs(flew / 60 - RISE - DIVE) < .08, 'flew ' + flew); assert.ok(low < hips - .25, `on one knee: ${low} of ${hips}`); assert.ok(you.bones.hips.getWorldPosition(at).y > hips - .1, 'and up again'); assert.ok(rose.get(F) > .5);
  v.dispose(); beasts.free(beast); actors.remove('me'); assert.equal(scene.children.length, 0);
});
