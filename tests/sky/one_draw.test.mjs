// What stands or hangs still is one thing to draw, and comes apart the moment it is used: the straw figures and a weapon in its scabbard.   node --test tests/sky/one_draw.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { armory } from '../../web/sky/combat/view_carry.js';
import { createPractice, SPOTS } from '../../web/sky/combat/practice.js';

const seen = root => { const l = []; root.updateMatrixWorld(true); root.traverseVisible(o => { if (o.isMesh && o.layers.test(LENS)) l.push(o); }); return l; }, LENS = new T.Layers();
const spots = l => l.flatMap(o => { const P = o.geometry.attributes.position, v = new T.Vector3(), m = new T.Matrix4(), out = []; for (let n = 0; n < (o.isInstancedMesh ? o.count : 1); n++) { m.copy(o.matrixWorld); if (o.isInstancedMesh) { const q = new T.Matrix4(); o.getMatrixAt(n, q); m.multiply(q); } for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); out.push([v.x, v.y, v.z].map(x => Math.round(x * 1e4) + 0).join()); } } return out; }).sort();

test('a weapon at rest is one drawing with what it rests in, and nothing of it is lost', () => {
  for (const [kind, still, busy] of [['sword', 1, 2], ['katana', 1, 2], ['dual', 2, 4], ['greatsword', 1, 1], ['spear', 1, 1], ['staff', 1, 1], ['hammer', 1, 1], ['bow', 1, 1], ['wand', 1, 1]]) {
    const root = new T.Group(), bones = Object.fromEntries(['hips', 'chest', 'hand_r', 'hand_l', 'forearm_l', 'forearm_r', 'upperarm_l', 'upperarm_r'].map(k => [k, new T.Bone()])); root.add(...Object.values(bones));
    const G = armory({ root, bones, who: 'lan' }), o = { stats: { family: kind } }, main = G.update(null, o, 0), rest = seen(root); assert.equal(rest.length, still, kind);
    const whole = main.geometry.attributes.position.count, holder = [...bones.hips.children, ...main.children].find(m => /scabbard|sling/.test(m.name));
    G.update({ hero: {} }, o, .1); assert.equal(seen(root).length, busy, kind + ' in a fight'); if (holder) assert.equal(main.geometry.attributes.position.count + holder.geometry.attributes.position.count, whole, kind);
    G.update(null, o, .2); assert.equal(seen(root).length, still, kind + ' after it'); assert.equal(G.update(null, o, .3).geometry.attributes.position.count, whole);
    if (holder?.parent === bones.hips) { const one = spots([main]), g = main.geometry; G.update({ hero: {} }, o, .3); main.removeFromParent(); bones.hips.add(main); main.position.copy(holder.position); main.quaternion.copy(holder.quaternion); main.scale.copy(holder.scale); root.updateMatrixWorld(true); assert.notEqual(main.geometry, g); assert.deepEqual(spots([main, holder]), one, kind + ': the same corners on the same spots'); }
    G.dispose(); assert.equal(seen(root).length, 0, kind + ' leaves nothing');
  }
});

test('the straw figures: one drawing until you hit one, then three, and one again when it is quiet', () => {
  const scene = new T.Scene(), Y = createPractice({ C: {}, w: { scene }, floor: () => 3, settings: {} }), p = { x: 4, z: 9 }, wait = s => { for (let i = 0; i < s * 60; i++) Y.frame(1 / 60, [], p); }, straw = () => seen(Y.group).filter(o => o.geometry === Y.crowd.geometry);
  wait(.1); assert.deepEqual(straw(), [Y.crowd]); assert.equal(Y.crowd.count, SPOTS.length); const still = spots(straw());
  Y.body('straw-1'); assert.equal(straw().length, 3); assert.deepEqual(spots(straw()), still, 'they stand where they stood');
  Y.frame(1 / 60, [{ type: 'hit', to: { id: 'straw-2', dummy: true }, from: { x: 0, z: 0 }, heavy: true }], p); wait(.1); assert.equal(straw().length, 3); assert.notDeepEqual(spots(straw()), still, 'it swings');
  wait(1); assert.equal(straw().length, 3, 'not while it still moves'); wait(20); assert.deepEqual(straw(), [Y.crowd]); assert.deepEqual(spots(straw()), still);
  Y.dispose(); assert.equal(scene.children.length, 0);
});

test('the ribbons of a blade are not drawn while there are none', async () => {
  const { createInk } = await import('../../web/sky/combat/view_ink.js'), scene = new T.Scene(), I = createInk(scene, new T.PerspectiveCamera()), m = scene.children[0]; assert.equal(m.visible, false);
  I.start(true); I.burst(new T.Vector3(), 0xffffff, 9); I.finish(1 / 60); assert.equal(m.visible, true); for (let i = 0; i < 90; i++) { I.start(true); I.finish(1 / 60); } assert.equal(m.visible, false); I.dispose(); assert.equal(scene.children.length, 0);
});

test('what is made out of a shape that has simpler forms behind it, is made of the shape alone', async () => {
  const { whole } = await import('../../web/sky/look.js'), { simplify } = await import('../../web/sky/echo/lighter.js'), g = new T.TorusKnotGeometry(1, .3, 120, 12), before = Array.from(g.index.array); assert.equal(whole(g), g.index);
  for (const _ of simplify(g)); assert.ok(g.userData.lite.forms.length && g.index.count > before.length, 'it has simpler forms now'); assert.deepEqual(Array.from(whole(g).array), before); assert.equal(whole(g), whole(g)); assert.equal(whole(new T.BufferGeometry()), null);
});
