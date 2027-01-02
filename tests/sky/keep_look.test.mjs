// The Demon Castle, how it looks: you stand on what you see, the pieces the ground asks for exist, it stays cheap, and nothing is left behind.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { LOOKS, draw, maker } from '../../web/sky/echo/keep/pieces.js';
import { createKeep } from '../../web/sky/echo/keep/look.js';
import { lightLike, lightOf } from '../../web/sky/look.js';
import { rng } from '../../web/sky/echo/rules/rand.js';

const box = (look, o) => { const M = maker(); draw(M, { look, x: 0, y: 0, z: 0, ...o }, rng(5)); const g = M.done(); g.computeBoundingBox(); return { M, g, b: g.boundingBox }; }, near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} is not ${b}`);
const ASK = { kp_slab: { hx: 5, hz: 4, h: 1.2 }, kp_way: { hx: 2, hz: 8, h: 1 }, kp_round: { r: 1.95, h: .8 }, kp_sink: { r: 1.75, h: .9 }, kp_glide: { hx: 1.8, hz: 1.4, h: .7 }, kp_tile: { hx: 1.4, hz: 1.4, h: .4 }, kp_grate: { r: 3 }, kp_log: { hx: 4.6, r: .8 }, kp_belt: { hx: 1.8, hz: 4, h: .6 }, kp_ledge: { hx: 1.5, hz: 1, h: .5 }, kp_stair: { hx: 1.5, hz: 3, y0: 0, y1: 3 },
  kp_wall: { hx: 10, hz: 1, h: 11 }, kp_tower: { r: 3, h: 14 }, kp_chain: { to: [6, 1, 0] }, kp_spike: { r: 1, h: 5 }, kp_candles: { r: 1 }, kp_keep: { r: 14, h: 31.2 }, kp_lift: { r: 1.5, h: 17 }, kp_ring: { r: 1.2 }, kp_window: {}, kp_banner: {}, kp_brazier: {}, kp_saint: {}, kp_throne: {}, kp_gate: {}, kp_den: {}, kp_perch: {},
  // pieces_course.js: what turns, swings and comes and goes
  kp_arm: { hx: 9, hz: 1.7, h: .7 }, kp_bar: { hx: 4.7, hz: 1.25, h: .7 }, kp_crown: { arm: 9 }, kp_hub: { r: 2.5, h: .5 }, kp_pillar: { r: 1.5, h: 4 }, kp_landing: { hx: 1.2, hz: 2.2, h: 1.2 }, kp_posts: { w: 2.7 }, kp_hammer: { L: 7, r: .8 }, kp_gallows: { h: 7.95, w: 4 }, kp_crust: { r: 1.7, h: .6 }, kp_coal: { hx: 1.45, hz: 1.45, h: .7 }, kp_coalr: { r: 1.6, h: .7 }, kp_dial: { r: 3, h: 1.4 }, kp_rotor: { hx: 1.9, hz: .3, h: .3 }, kp_post: { r: .55, h: 4 }, kp_bearing: { h: 4.4 } };
const solid = (o = {}) => ({ x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, cx: 0, cy: 0, cz: 0, ...o });
const world = () => { const stone = new THREE.MeshLambertMaterial({ vertexColors: true }); stone.sk = { brush: true }; stone.clone = () => Object.assign(new THREE.MeshLambertMaterial({ vertexColors: true }), { sk: { ...stone.sk } }); const U = { fogN: { value: new THREE.Vector4(30, 300, 0, 0) }, fogCol: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) } }; return { scene: new THREE.Scene(), look: { U, toon: () => stone } }; };

test('every piece can be made, with sound numbers', () => {
  assert.deepEqual(Object.keys(ASK).sort(), [...LOOKS].sort());
  for (const look of LOOKS) for (const l of look === 'kp_keep' ? ['kp_keepin', 'kp_keepout'] : [look]) { const { g, M } = box(l, ASK[look]); assert.ok(M.size > 0, l); for (const k of ['position', 'normal', 'color']) assert.ok(g.attributes[k].array.every(Number.isFinite), l + ' ' + k); }
  assert.throws(() => draw(maker(), { look: 'kp_nothing' }, rng(1)));
});
test('what you stand on ends where the ground ends: its top is y, its edge is the edge', () => {
  for (const look of ['kp_slab', 'kp_tile', 'kp_glide', 'kp_ledge', 'kp_arm', 'kp_bar', 'kp_landing', 'kp_coal']) { const o = ASK[look], { b } = box(look, o); near(b.max.y, 0, .03, look + ' top'); near(b.max.z, o.hz, .001, look + ' z'); if (look !== 'kp_glide') near(b.max.x, o.hx, .001, look + ' x'); }
  for (const look of ['kp_round', 'kp_sink', 'kp_grate', 'kp_hub', 'kp_crust', 'kp_coalr', 'kp_dial']) { const { b } = box(look, ASK[look]); near(b.max.y, 0, .03, look + ' top'); near(b.max.x, ASK[look].r, .01, look); near(b.min.z, -ASK[look].r, .03, look); }
  { const { b } = box('kp_log', ASK.kp_log); near(b.max.y, 0, .03, 'log'); near(b.min.y, -1.6, .03, 'log'); } { const { b } = box('kp_stair', ASK.kp_stair); near(b.max.y, 3, .2, 'stair'); }
});
test('the top of a slab lies the right way up, whole: straight down you always meet stone at y', () => {
  for (const look of ['kp_slab', 'kp_round', 'kp_way', 'kp_sink', 'kp_tile', 'kp_arm', 'kp_bar', 'kp_landing', 'kp_coal', 'kp_coalr', 'kp_crust', 'kp_dial', 'kp_hub']) { const o = ASK[look], { g } = box(look, o), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()), R = rng(3), ray = new THREE.Raycaster(); // one-sided: what lies upside down is not met
    for (let i = 0; i < 60; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * .97, x = o.r ? Math.cos(a) * o.r * q : (R() * 2 - 1) * o.hx * .98, z = o.r ? Math.sin(a) * o.r * q : (R() * 2 - 1) * o.hz * .98; ray.set(new THREE.Vector3(x, 1, z), new THREE.Vector3(0, -1, 0)); const h = ray.intersectObject(m)[0]; assert.ok(h, look + ' hole'); near(h.point.y, 0, .08, look); } }
});
test('the keep: from inside you meet its wall, never its outer face, and both doors are open', () => {
  const o = ASK.kp_keep, cast = (look, from, to) => { const m = new THREE.Mesh(box(look, o).g, new THREE.MeshBasicMaterial()); return new THREE.Raycaster(new THREE.Vector3(...from), new THREE.Vector3(...to).normalize()).intersectObject(m)[0]; };
  assert.ok(cast('kp_keepin', [0, 9, 0], [1, 0, .1])); assert.equal(cast('kp_keepout', [0, 10, 0], [1, 0, .02]), undefined); assert.ok(cast('kp_keepout', [40, 10, 1], [-1, 0, 0]));
  for (const look of ['kp_keepin', 'kp_keepout']) { for (const x of [-1.8, 0, 1.8]) { assert.equal(cast(look, [x, 2, -30], [0, 0, 1])?.distance < 28 || false, false, look + ' north'); assert.equal(cast(look, [x, 25, 30], [0, 0, -1])?.distance < 28 || false, false, look + ' south'); } }
});
test('a whole castle is few strokes, follows what moves, and goes away without a trace', () => {
  const w = world(), list = [], put = (look, x, y, z, o) => list.push({ look, x, y, z, ...ASK[look], ...o }), names = LOOKS.filter(l => !['kp_keep', 'kp_gate', 'kp_wall', 'kp_tower'].includes(l)); for (let i = 0; i < 90; i++) { const look = names[i % names.length], x = -(i % 15) * 10, z = Math.floor(i / 15) * 14; put(look, x, 0, z, look === 'kp_chain' ? { to: [x + 6, 1, z] } : {}); } put('kp_keep', -170, -1, 0); put('kp_gate', 10, 0, 0); for (let i = 0; i < 6; i++) put('kp_tower', -60 - i * 20, -2, -30, { h: 30 });
  const s = solid({ px: 0, cx: 2, py: 0, cy: -1, warn: 1 }), t = solid({ show: 0 }); put('kp_sink', 0, 0, 40, { s }); put('kp_sink', 0, 0, 44, { s: t });
  const K = createKeep({ w, list, lava: [{ x: -80, y: -2.4, z: 0, hx: 90, hz: 80 }] }), me = { x: 0, y: 0, z: 0 }; let n = 0; while (!K.ready && n++ < 2000) K.update(1 / 60, n / 60, me, .5); assert.ok(K.ready); // a little every picture
  const { meshes, triangles } = K.count; assert.ok(meshes <= 40, 'strokes ' + meshes); assert.ok(triangles <= 90000, 'triangles ' + triangles);
  const q = K.root.children.find(m => m.name === 'keep-move'), m = new THREE.Matrix4(), p = new THREE.Vector3(), r = new THREE.Quaternion(), z = new THREE.Vector3(); K.update(1 / 60, 5, me, .5); q.getMatrixAt(0, m); m.decompose(p, r, z); near(p.x, 1, 1e-6, 'half way'); near(p.y, -.5, 1e-6, 'half way'); q.getMatrixAt(1, m); m.decompose(p, r, z); assert.ok(z.x < .01, 'gone'); const c = new THREE.Color(); q.getColorAt(0, c); assert.ok(c.r > 1.2, 'warns');
  const fire = w.scene.children.find(m => m.name === 'keep-fire'), lit = () => fire.geometry.instanceCount; assert.ok(lit() > 0, 'burns'); K.root.visible = false; K.update(1 / 60, 5.1, me, 1); assert.equal(lit(), 0); K.root.visible = true; K.root.position.y = -20; K.update(1 / 60, 5.2, me, 1); assert.equal(lit(), 0, 'no fire without its candle'); K.root.position.y = 0;
  assert.equal(K.stone.sk.brush, false); assert.equal(w.look.toon().sk.brush, true, 'only the stone of the castle');
  const gate = K.root.children.find(m => m.name === 'keep-gate'), y = gate.position.y; K.gate(1); K.update(1 / 60, 6, me, 1); assert.ok(gate.position.y > y + 5); const out = K.root.children.find(m => m.name === 'keep-out'); K.inside(true); assert.equal(out.visible, false); K.inside(false); assert.equal(out.visible, true);
  K.dispose(); assert.equal(w.scene.children.length, 0); K.update(1 / 60, 7, me, 1); K.dispose();
});
test('over the lava it is a red evening at every hour and in every weather', () => {
  for (const hour of [0, .1, .25, .4, .55, .7, .85, .95]) for (const wet of [{}, { mist: 1 }, { rain: 1 }, { storm: 1 }]) { const o = lightLike(), d = lightLike(); lightOf(o, d, hour, { demon: 1 }, wet); for (const k of ['fog', 'low', 'cl']) assert.ok(o[k].r > o[k].b * 1.7 && o[k].r > o[k].g * 1.7, `${k} at ${hour} ${JSON.stringify(wet)} ${o[k].getHexString()}`); }
});
test('the fires burn on when the stones are drawn together in one stroke, and wait only for what the look still holds back', () => {
  const w = world(); let waits = true; w.look.isWaiting = o => waits && o.name === 'keep';
  const K = createKeep({ w, list: [{ look: 'kp_slab', x: 0, y: 0, z: 0, hx: 5, hz: 4, h: 1.2 }, { look: 'kp_brazier', x: 2, y: 0, z: 2 }] }), fire = w.scene.getObjectByName('keep-fire'), me = { x: 0, y: 0, z: 0 }, lit = () => { for (let i = 0; i < 5; i++) K.update(.2, i * .2, me, 1); return fire.geometry.instanceCount ?? fire.count; };
  K.build?.(); assert.equal(lit(), 0, 'no fire without its bowl'); waits = false; const n = lit(); assert.ok(n > 0, 'they burn');
  K.root.traverse(o => { if (o.isMesh) o.layers.mask = 0; }); assert.equal(lit(), n, 'gather.js joined the stones');
  me.x = 200; lit(); assert.equal(lit(), 0, 'far away'); me.x = 0; K.update(.01, 2, me, 1); assert.equal(fire.geometry.instanceCount ?? fire.count, n, 'you are thrown there: they burn in the first picture'); K.dispose();
});
