// The long film of 47 Sky Hand (web/sky/combat/finale_47.js) and the hand in it (sky_hand.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { build, skin, ready, createHand } from '../../web/sky/combat/sky_hand.js';
import film, { high, reach, grip, TEAR, DIVE, CLENCH, GRIP, FALL, HIT, LONG } from '../../web/sky/combat/finale_47.js';

test('the hand is one closed skin, small enough for a phone, and it is made in bites', async () => {
  const work = build(); let q, bites = 0, longest = 0; do { const t = performance.now(); q = work.next(); longest = Math.max(longest, performance.now() - t); bites++; } while (!q.done); const G = q.value, P = G.attributes.position, I = G.index.array, N = G.attributes.normal;
  assert.ok(bites > 100, 'bites: ' + bites); assert.ok(I.length / 3 < 11000, 'triangles: ' + I.length / 3);
  const edges = new Map(); for (let i = 0; i < I.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const k = I[i + a] + '>' + I[i + b]; edges.set(k, (edges.get(k) || 0) + 1); } let open = 0; for (const k of edges.keys()) { const [a, b] = k.split('>'); if (!edges.has(b + '>' + a) && P.getY(+a) > -5) open++; } assert.equal(open, 0, 'no holes, but at the end of the arm, which is in the clouds');
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3(); let out = 0; for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]); c.fromBufferAttribute(P, I[i + 2]); n.fromBufferAttribute(N, I[i]); if (b.sub(a).cross(c.sub(a)).dot(n) > 0) out++; } assert.ok(out / (I.length / 3) > .98, 'its outside is outside');
  const w = G.attributes.skinWeight; for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < 1e-5); assert.ok(skin(0, .5, 0) < 0 && skin(0, .5, 2) > 0);
});
test('its palm lies where it is put and looks where it is told; closed, its fingertips come to the palm', () => {
  ready(); const h = createHand(), at = new T.Vector3(3, 9, -2), palm = new T.Vector3(.2, -.4, 1).normalize(); h.place(at, palm, new T.Vector3(0, -1, 0), 5); const p = new T.Vector3(0, .68, .16).applyMatrix4(h.mesh.matrixWorld); assert.ok(p.distanceTo(at) < 1e-6); assert.ok(new T.Vector3(0, 0, 1).applyQuaternion(h.mesh.quaternion).distanceTo(palm) < 1e-6);
  const tip = () => { h.mesh.updateMatrixWorld(true); return h.bones[7].getWorldPosition(new T.Vector3()).distanceTo(at) / 5; }; h.curl(0); const open = tip(); h.curl(1); assert.ok(tip() < open * .75); h.dispose(); assert.equal(h.mesh.parent, null);
});
test('the giant goes up, stays up, and is back on the ground at the blow; the hand has it before it closes', () => {
  assert.equal(high(0), 0); assert.ok(high(TEAR + 1.3) > .5); for (let t = TEAR + 1.4; t < FALL; t += .05) assert.ok(high(t) > .5 && high(t) < 1.05, 'at ' + t); assert.ok(high(HIT) < 1e-6 && high(LONG) === 0); for (let t = 0; t < LONG; t += .02) assert.ok(Math.abs(high(t + .02) - high(t)) < .12, 'no jump at ' + t);
  assert.equal(reach(DIVE), 1); assert.equal(reach(CLENCH), 0); assert.ok(grip(CLENCH) < .2 && grip(GRIP + .3) > .5);
});
test('the film: shots without a gap, a start for a spell on its way, and it gives everything back', () => {
  assert.equal(film.id, 47); assert.ok(film.long >= 7 && film.long <= 12 && film.late > 0 && film.late < HIT); film.shots.forEach((s, i) => { assert.equal(s.from, i ? film.shots[i - 1].to : 0); assert.ok(s.keys[0][0] === s.from && s.keys.at(-1)[0] <= s.to); }); assert.equal(film.shots.at(-1).to, film.long);
  for (const start of [0, film.late]) for (const aspect of [2.1, .46]) for (const roof of [0, 11]) {
    const scene = new T.Scene(), space = new T.Group(), group = new T.Group(); space.position.y = 60; space.add(group); if (roof) { const m = new T.Mesh(new T.PlaneGeometry(90, 90).rotateX(Math.PI / 2)); m.position.y = roof; scene.add(m); m.updateMatrixWorld(); } const kept = scene.children.length, camera = new T.PerspectiveCamera(50, aspect), root = new T.Object3D(), you = new T.Object3D(); root.rotation.set(.01, 1, .02); const nothing = () => kit, played = []; let highest = 0;
    const kit = { you: { root: you }, beast: () => ({ root }), dye: v => v, as: nothing, style: () => kit, glow: nothing }; for (const n of ['board', 'beam', 'hoop', 'flat', 'ribbon', 'fly', 'light', 'stand']) kit[n] = (...l) => { for (const v of l.flat()) if (typeof v === 'number') assert.ok(Number.isFinite(v), n); else if (v?.isVector3) assert.ok(Number.isFinite(v.x + v.y + v.z), n); };
    const S = { kit, w: { scene, camera }, space: group, t: start, was: start, low: true, reduced: false, me: { p: { x: 0, y: 0, z: 7 }, hand: o => o.set(0, 1, 7) }, foe: { e: {}, p: new T.Vector3(), tall: 5, k: .7, mood() {}, push() {}, tint() {} }, ground: () => 0, to: (on, x, y, z, o = new T.Vector3()) => on === 'space' ? o.set(x, y + 60, z) : o.set(x * .7, y * .7, z * .7), at: s => S.was < s && S.t >= s, lin: (a, b) => Math.min(1, Math.max(0, (S.t - a) / (b - a))), span: (a, b) => S.lin(a, b), play: n => played.push(n) }; for (const n of ['glow', 'ring', 'dust', 'sparks', 'flash', 'shake', 'slow', 'wind', 'dark']) S[n] = () => {};
    const it = film.make(S); for (; S.t < LONG; S.was = S.t, S.t += .04) { root.position.set(0, 0, 0); you.position.set(0, 0, 7); it.step(S.t, .04); highest = Math.max(highest, root.position.y); film.pose(new Array(15).fill(0), S.t, () => {}, S); const s = film.shots.find(q => S.t < q.to); assert.ok(s.keys.every(k => k.flat().every(Number.isFinite))); }
    if (roof) assert.ok(highest + 5 < roof, 'under the roof'); assert.ok(played.includes('slam')); for (const n of played) assert.ok(film.sounds[n], n); it.dispose(); assert.equal(scene.children.length, kept); assert.ok(Math.abs(root.rotation.x - .01) + Math.abs(root.rotation.z - .02) < 1e-9);
  }
});
