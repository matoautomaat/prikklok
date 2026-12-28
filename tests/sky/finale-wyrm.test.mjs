// The finale of Thunder Wyrm (58): only a function of time, 8 to 12 seconds, the eyes open last, its head is on its prey at HIT, nothing stays behind.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { stub } from './great-spells.test.mjs';
import { createFinale, sceneOf, lens, dark, headAt, HIT, LONG, JOIN, SKIN, EYES, ROAR, RIDE, TOP, SHOTS, CUTS, CUES, FAR, NEAR } from '../../web/sky/combat/finale_wyrm.js';
import { createWyrm } from '../../web/sky/combat/spell_wyrm.js';
import sound from '../../web/sky/combat/sound_more_thunder.js';

const V = () => new T.Vector3(), FOE = { x: 3, y: 1, z: -2, r: 2.5, h: 4.6 }, ME = { x: 3, z: 3 };
function film({ foe = FOE, me = ME, wide = 844 / 390, low = true, reduced = false } = {}) {
  const S = sceneOf({ foe, me, ground: () => foe.y }), camera = new T.PerspectiveCamera(50, wide, .1, 500), kit = stub({ camera, low, reduced }), W = createWyrm(kit), seen = []; W.load = () => {}; Object.defineProperty(W, 'ready', { value: true });
  for (const k of ['board', 'beam', 'ribbon', 'flat', 'hoop']) { const old = kit[k]; kit[k] = (...a) => { for (const v of a.flat()) if (v?.isVector3) { assert.ok(Number.isFinite(v.x + v.y + v.z), k + ' at a place that is none'); seen.push(+v.x.toFixed(4), +v.y.toFixed(4)); } return old(...a); }; }
  const f = createFinale(kit, S, W), eye = V(), to = V(), at = t => { seen.length = 0; const shake = lens(t, S, wide, eye, to); camera.position.copy(eye); camera.lookAt(to); camera.updateMatrixWorld(); f.draw(t); return { t, shake, eye: eye.clone(), to: to.clone(), marks: [...seen], head: W.at.clone(), k: W.k, eyes: W.eyes, jaw: W.jaw }; };
  return { S, W, f, at, kit };
}
test('8 to 12 seconds, in the order it was asked for', () => {
  assert.ok(LONG >= 8 && LONG <= 12); const l = [0, JOIN, SKIN, EYES, ROAR, RIDE, TOP, HIT, LONG]; assert.deepEqual(l, [...l].sort((a, b) => a - b)); assert.ok(LONG - HIT > 1.2, 'time for the ground lit from below');
  assert.equal(SHOTS[0][0], 0); assert.equal(SHOTS.at(-1)[0], LONG); for (let i = 1; i < SHOTS.length; i++) assert.ok(SHOTS[i][0] >= SHOTS[i - 1][0]); assert.ok(CUTS.length <= 5, 'a calm film'); for (const [t, name, loud] of CUES) { assert.ok(t >= 0 && t < LONG && loud > 0 && loud <= 1); assert.ok(sound.make[58][name] || sound.files[58][name], name); }
});
for (const wide of [844 / 390, 390 / 844]) for (const reduced of [false, true]) test(`every picture is whole, and the same for the same time (${wide > 1 ? 'landscape' : 'portrait'}${reduced ? ', calm' : ''})`, () => {
  const A = film({ wide, reduced }), first = []; for (let t = 0; t < LONG; t += 1 / 20) { const p = A.at(t); for (const v of [p.eye, p.to, p.head]) assert.ok(Number.isFinite(v.x + v.y + v.z)); assert.ok(p.eye.distanceTo(p.to) > 2); assert.ok(p.eye.y > FOE.y + 1, 'never in the ground'); assert.ok(p.shake >= 0 && p.shake <= 1); assert.ok(A.S.wide >= 1 && A.S.wide <= 1.8); first.push(p); }
  const B = film({ wide, reduced }); for (const i of [180, 20, 110, 75, 199, 140, 95]) { const p = B.at(first[i].t), q = first[i]; assert.deepEqual(p.marks, q.marks); if (q.k > 0) assert.ok(p.head.distanceTo(q.head) < 1e-6); assert.equal(p.k, q.k); }
});
test('first the storm, then the skin, the eyes last; its nose is on its prey at HIT, then all of it goes into the ground', () => {
  const A = film(); for (const t of [.5, JOIN, 4]) assert.equal(A.at(t).k, 0); assert.ok(A.at(EYES - .05).k > .7); assert.equal(A.at(EYES - .05).eyes, 0); assert.ok(A.at(EYES + .3).eyes > .95); assert.ok(A.at(ROAR + .3).jaw > .8);
  const round = []; for (let t = RIDE; t < TOP; t += .05) { const h = A.at(t).head; round.push(Math.atan2(h.x - FOE.x, h.z - FOE.z)); assert.ok(h.y > FOE.y + 4); } let turn = 0; for (let i = 1; i < round.length; i++) turn += Math.atan2(Math.sin(round[i] - round[i - 1]), Math.cos(round[i] - round[i - 1])); assert.ok(Math.abs(turn) > Math.PI * 1.5, 'round its prey: ' + turn);
  const h = A.at(HIT).head; assert.ok(Math.hypot(h.x - FOE.x, h.z - FOE.z) < .8 && h.y < FOE.y + 6); assert.ok(headAt(HIT + 1.2, A.S) - 56 * A.S.L > A.S.hit, 'its tail too'); let was = 0; for (let t = TOP; t < HIT; t += .05) { const v = headAt(t + .05, A.S) - headAt(t, A.S); assert.ok(v >= was - 1e-6, 'faster and faster'); was = v; }
});
test('stopped or at its end nothing stays: no dragon, no black sky, no wider lens', () => {
  const A = film(); A.at(6.5); assert.equal(A.W.k, 1); A.f.done(); assert.equal(A.W.k, 0); A.at(7); A.f.draw(LONG); assert.equal(A.W.k, 0); assert.ok(!A.kit.scene.children.some(m => m.visible)); assert.ok(dark(LONG)[0] < .001 && dark(0)[0] < .001 && dark(5)[0] === 1); assert.ok(dark(HIT + .02, true)[1] < .5 * dark(HIT + .02)[1], 'calm: soft light');
});
test('the lens takes the free side and comes nearer when there is a wall', () => {
  const free = (a, b) => { const d = b.x - FOE.x; return d * Math.sign(d) > 0 && d > 0 ? .2 : 1; }, S = sceneOf({ foe: FOE, me: ME, ground: () => FOE.y, free }); for (let i = 0; i < SHOTS.length; i++) assert.ok(S.room[i] >= NEAR && S.room[i] <= FAR); const eye = V(), to = V(); lens(1, S, 2, eye, to); assert.ok(eye.x < FOE.x, 'on the free side');
  const N = sceneOf({ foe: FOE, me: ME, ground: () => FOE.y, free: () => .3 }), O = sceneOf({ foe: FOE, me: ME, ground: () => FOE.y }); lens(7.5, N, 2, eye, to); const near = eye.distanceTo(to); lens(7.5, O, 2, eye, to); assert.ok(near < .8 * eye.distanceTo(to));
});
test('under a roof it stays under it, and a thin trunk counts as something that stands in the way', async () => {
  const { roomOf } = await import('../../web/sky/combat/finale_wyrm.js'), scene = new T.Scene(), lid = new T.Mesh(new T.BoxGeometry(80, 1, 80), new T.MeshBasicMaterial()); lid.position.set(FOE.x, FOE.y + 14.5, FOE.z); scene.add(lid); scene.updateMatrixWorld(true);
  const post = { kind: 'cyl', x: FOE.x, y: FOE.y + 3, z: FOE.z + 8, r: .5, h: 3 }, C = { near: () => [post] }, R = roomOf({ C, scene, foe: FOE }); assert.ok(Math.abs(R.roof - 14) < .01, 'roof ' + R.roof); assert.equal(roomOf({ C, foe: FOE }).roof, 99);
  const a = new T.Vector3(FOE.x, FOE.y + 2, FOE.z), u = R.free(a, a.clone().add(new T.Vector3(0, 0, 16))); assert.ok(u > .35 && u < .5, 'before the trunk: ' + u); assert.equal(R.free(a, a.clone().add(new T.Vector3(16, 0, 0))), 1);
  const S = sceneOf({ foe: FOE, me: ME, ground: () => FOE.y, ...R }), p = V(), eye = V(), to = V(); for (let t = SKIN; t < HIT; t += .1) { assert.ok(S.at(headAt(t, S), p).y < FOE.y + 13.5, 'its head in the roof at ' + t); lens(t, S, .46, eye, to); assert.ok(eye.y < FOE.y + 13, 'the lens too'); }
});
test('the director (finale.js) gets the lens exactly where the film wants it, in both shapes, whichever side it chose; a film that begins late works; it leaves nothing', async () => {
  const film = (await import('../../web/sky/combat/finale_58.js')).default; assert.equal(film.id, 58); assert.equal(film.long, LONG); assert.ok(film.long >= 7 && film.long <= 12 && film.late > 0 && film.late < HIT - 1); for (const k of Object.keys(film.files)) assert.match(film.files[k], /^file:|^http/);
  film.shots.forEach((s, i) => { assert.equal(s.from, i ? film.shots[i - 1].to : 0); assert.ok(s.to > s.from); }); assert.equal(film.shots.at(-1).to, LONG);
  for (const wide of [844 / 390, 390 / 844]) for (const sideways of [1, -1]) {
    const camera = new T.PerspectiveCamera(50, wide, .1, 500), kit = stub({ camera, low: true }), older = new T.Mesh(); older.name = 'spell-wyrm'; kit.scene.add(older); const yaw = .7, me = { x: 1, y: 0, z: 2 }, p = new T.Vector3(1 + Math.sin(yaw) * 7, 0, 2 + Math.cos(yaw) * 7), k = .8, played = [], fx = Math.sin(yaw), fz = Math.cos(yaw);
    const S = { kit, w: { scene: kit.scene, camera }, C: { near: () => [] }, t: film.late, was: film.late, low: true, reduced: false, sideways, me: { p: me, yaw }, foe: { p, k, tall: 5.6, mood() {}, push() {}, tint() {} }, ground: () => 0, dark() {}, flash() {}, dust() {}, wind() {}, play: n => played.push(n), at: s => S.was < s && S.t >= s, span: (a, b) => Math.min(1, Math.max(0, (S.t - a) / (b - a))) };
    const to = ([x, y, z]) => new T.Vector3(p.x + (fz * sideways * x - fx * z) * k, p.y + y * k, p.z + (-fx * sideways * x - fz * z) * k), it = film.make(S); assert.equal(older.layers.mask, 0, 'one dragon at a time');
    const own = sceneOf({ foe: { x: p.x, y: 0, z: p.z, r: 2.5 * 5.6 / 4.6, h: 5.6 }, me, ground: () => 0 }), eye = V(), look = V();
    for (; S.t < LONG; S.was = S.t, S.t += .1) { const K = film.shots.find(s => S.t < s.to).keys[0], a = to(K[1]), b = to(K[2]); if (wide < .85) a.sub(b).multiplyScalar(1.35).add(b); lens(S.t, own, wide, eye, look); assert.ok(a.distanceTo(eye) < 1e-6, 'beside by ' + a.distanceTo(eye)); assert.ok(b.sub(a).normalize().angleTo(look.sub(eye).normalize()) < .08); assert.ok(K[3] > 30 && K[3] < 100); camera.position.copy(a); it.step(S.t, .1); film.pose(new Array(15).fill(0), S.t, () => {}, S); }
    assert.ok(played.includes('crack') && played.includes('dive') && !played.includes('eyes')); it.dispose(); assert.equal(older.layers.mask, 1); assert.deepEqual(kit.scene.children, [older]);
  }
});
