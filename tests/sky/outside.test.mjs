// FILM WEIGHT: in the film of a great spell who stands wholly outside the picture is not drawn (web/sky/echo/outside.js, unseen.js), and nothing that is in it is ever left out
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createOutside, pointsOf } from '../../web/sky/echo/outside.js'; import { filmLight, bystanders, onlyEdge } from '../../web/sky/echo/film_light.js'; import { createUnseen } from '../../web/sky/echo/unseen.js';

const ask = (out, o, P) => { out.begin(P); return out(o); }, V = THREE.Vector3, cam = (fov = 50) => { const c = new THREE.PerspectiveCamera(fov, 2, .1, 500); c.updateMatrixWorld(); return c; }, planes = c => new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)).planes;
let seed = 7; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function body(bones = 6, scale = 1) { // a creature like a jointed snake, half a metre a joint and broad here and there: a point hangs on its own bone and a bit on the next ones, as in every figure of the game
  const n = 60 * bones, g = new THREE.BufferGeometry(), at = new Float32Array(n * 3), I = new Uint8Array(n * 4), w = new Float32Array(n * 4), wide = Array.from({ length: bones }, () => .1 + dice() * .5);
  for (let i = 0; i < n; i++) { const b = i % bones, u = dice(), a = dice() * 6.3, r = wide[b] * Math.sqrt(dice()); at.set([Math.cos(a) * r, (b + u) * .5, Math.sin(a) * r], i * 3); const up = b + 1 < bones ? Math.max(0, u - .5) : 0, down = b ? Math.max(0, .5 - u) : 0; w.set([1 - up - down, up, down, 0], i * 4); I.set([b, Math.min(b + 1, bones - 1), Math.max(b - 1, 0), 0], i * 4); }
  g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); const o = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()), l = Array.from({ length: bones }, () => new THREE.Bone()); l.forEach((b, k) => { b.position.y = k ? .5 : 0; (k ? l[k - 1] : o).add(b); }); o.scale.setScalar(scale); o.updateMatrixWorld(true); o.bind(new THREE.Skeleton(l)); return o;
}
const move = (o, x, y, z, bend = 1) => { o.position.set(x, y, z); o.rotation.set(dice() * 6, dice() * 6, dice() * 6); for (const b of o.skeleton.bones) b.rotation.set((dice() - .5) * 2 * bend, (dice() - .5) * 2 * bend, (dice() - .5) * 2 * bend); o.updateMatrixWorld(true); o.skeleton.update(); };
const points = o => { const l = [], v = new V(); for (let i = 0; i < o.geometry.attributes.position.count; i++) { v.fromBufferAttribute(o.geometry.attributes.position, i); o.applyBoneTransform(i, v); l.push(v.clone().applyMatrix4(o.matrixWorld)); } return l; };

test('of three thousand bodies in every pose none that has a point in the picture is left out, and most of who is far beside it are', () => {
  const out = createOutside(); let gone = 0, away = 0; for (let k = 0; k < 3000; k++) { const c = cam(30 + dice() * 50), P = planes(c), o = k % 40 ? body.last : body.last = body(3 + k % 9, .5 + dice() * 2); move(o, (dice() - .5) * 40, (dice() - .5) * 20, -dice() * 25 + 6, dice() * 1.2);
    const l = points(o), inside = l.some(p => P.slice(0, 4).every(q => q.distanceToPoint(p) >= 0)), left = ask(out, o, P); if (left) { gone++; assert.ok(!inside, 'body ' + k + ' was in the picture'); } const far = P.slice(0, 4).some(q => l.every(p => q.distanceToPoint(p) < -4)); if (far) { away++; assert.ok(left, 'body ' + k + ' is four metres beside it'); } } assert.ok(gone > 750, 'left out ' + gone); assert.ok(away > 300);
});
test('of every bone the outermost points are kept, and one new shape a picture is enough', () => {
  const o = body(5), S = pointsOf(o.geometry), p = o.geometry.attributes.position; assert.ok(S.list.length >= 30 && S.list.length <= 130, 'points ' + S.list.length); for (let k = 0; k < 3; k++) { const all = Array.from({ length: p.count }, (_, i) => p.getComponent(i, k)), few = S.list.map(i => p.getComponent(i, k)); assert.equal(Math.max(...few), Math.max(...all)); assert.equal(Math.min(...few), Math.min(...all)); }
  const out = createOutside(), P = planes(cam()), a = body(), b = body(); move(a, 90, 0, -5); move(b, 90, 0, -5); out.begin(P); assert.deepEqual([out(a), out(b), out(a)], [true, false, true], 'the second new one waits a picture'); out.begin(P); assert.ok(out(b));
});
test('who stands behind the lens is left out, however broad', () => {
  const out = createOutside(), P = planes(cam()), o = body(8, 5); move(o, 0, 0, 16); assert.equal(ask(out, o, P), true); move(o, 0, 0, 1); assert.equal(ask(out, o, P), false, 'it reaches past the lens');
});
test('who passes a corner of the picture without being in it is left out', () => {
  const out = createOutside(), P = planes(cam()), o = body(6, .5); o.position.set(0, 0, 0); const at = new V(1, 1, .5).unproject(cam()).normalize().multiplyScalar(12), side = new V(1, 1, 0).normalize(); move(o, at.x + side.x * 2.2, at.y + side.y * 2.2, at.z, .1); const l = points(o); assert.ok(P.slice(0, 4).every(q => l.some(p => q.distanceToPoint(p) > -.2)) || ask(out, o, P)); assert.equal(ask(out, o, P), true);
});
test('what it cannot read it lets be drawn', () => {
  const out = createOutside(), P = planes(cam()), o = body(); move(o, 90, 0, -5); assert.equal(ask(out, o, P), true); o.skeleton.boneMatrices = null; assert.equal(ask(out, o, P), false); const g = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); assert.equal(ask(out, g, P), false);
});
test('only in a film: in the game itself and in a shadow every body is drawn as before', () => {
  let drawn = 0; const gl = { createQuery: () => ({}), beginQuery() {}, endQuery() {}, deleteQuery() {}, getQueryParameter: () => 0 }, r = { getContext: () => gl, renderBufferDirect() { drawn++; }, setOpaqueSort() {} }, N = createUnseen(r), c = cam(), o = body(); move(o, 90, 0, -5);
  const look = (film, by = c) => { drawn = 0; N.begin(c, 390, false, film); r.renderBufferDirect(by, null, o.geometry, o.material, o, null); N.end(); return drawn; }; assert.equal(look(false), 1); assert.equal(look(true), 0); assert.equal(N.left, 1); assert.equal(look(true, cam()), 1, 'the lens of a shadow sees other things'); move(o, 0, 0, -6); assert.equal(look(true), 1); move(o, 90, 0, -5); N.whole = true; assert.equal(look(true), 1); N.dispose();
});
test('a friend behind who casts is light when he is small; nearer to the lens, or large, he keeps every hair', () => {
  const c = cam(50), at = (z, x = 0, isFar = false) => ({ root: { position: new V(x, 0, z) }, isFar }), hero = at(-3), f = bystanders(hero, c), ask = b => f(b, c.position.distanceTo(b.root.position)); assert.equal(ask(hero), false); assert.equal(ask(at(-3.6)), true); assert.equal(ask(at(-2.8)), false, 'before the hero'); const far = at(-6), g = bystanders(far, c); assert.equal(g(at(-5.3), 5.3), false, 'small, but clearly before the hero'); assert.equal(g(at(-5.7), 5.7), true, 'beside');
  const near = bystanders(at(-1.5), c), one = (z, far) => { const b = at(z, 0, far); return near(b, -z); }; assert.equal(one(-2, false), false, 'he fills the picture'); assert.equal(one(-6, false), true); const d = -1.7 / (2 * Math.tan(25 * Math.PI / 180) * .6); assert.equal(one(d, false), false); assert.equal(one(d, true), true, 'at the border he stays as he is'); assert.equal(bystanders(true, c)(at(-9), 9), false, 'whose film it is is not known: as before');
});
test('of an animal only an edge is in the picture when its middle is not', () => {
  const c = cam(50), b = (x, z) => ({ root: { position: new V(x, -2, z) }, h: 4, size: 1 }); assert.equal(onlyEdge(b(0, -8), c), false); assert.equal(onlyEdge(b(6, -8), c), false); assert.equal(onlyEdge(b(12, -8), c), true); assert.equal(onlyEdge(b(0, 6), c), true, 'behind the lens'); assert.equal(onlyEdge(b(0, 0), c), false); assert.equal(onlyEdge(b(9, 9), null), false);
});
test('the film brings it along itself: only on the lightest setting, only while it is on, and nothing of it is fetched before', () => {
  const L = filmLight(true); { const wide = cam(); wide.fov = 64; const long = cam(); long.fov = 44; assert.ok(Math.abs(L.face(wide) - 2.64) < .02 && Math.abs(L.face(long) - 4.08) < .02, 'a princess: from half the height of the picture up'); } assert.equal(L.behind(cam())({ root: { position: new V(0, 0, -9) } }, 9), false); assert.equal(L.edge, onlyEdge);
  const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'), w = read('world.js'); assert.match(w, /o\.visible && o\.name === 'combat-finale-space'\)\?\.userData\.light \|\| null/); assert.match(w, /look\.film = movie/); assert.match(w, /name === 'low' \? movie\.behind\(camera\) : null/); assert.match(w, /unseen\?\.begin\(camera, H0, brawl < \.5, look\.film\)/); assert.match(read('combat/finale.js'), /space\.userData\.light = filmLight\(o\.me\)/); assert.match(read('echo/folk_draw.js'), /look\.film \? look\.film\.face\(w\.camera\) : 99/); for (const f of ['world.js', 'echo/beasts.js', 'echo/folk_draw.js']) assert.doesNotMatch(read(f), /from '[^']*film_light/);
});
