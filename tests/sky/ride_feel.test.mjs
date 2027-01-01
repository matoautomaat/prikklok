// WOLKENTUIN: how riding looks (echo/ride_fit.js, ride_sit.js, ride_move.js): you sit on the back and not in it, the animal jumps, glides under your umbrella and
// stands on the ground. The real animals, a figure of plain bones, no graphics card. node --test tests/sky/ride_feel.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { RIDES } from '../../web/sky/echo/rules/grow.js';
import { seatOf } from '../../web/sky/echo/ride_seat.js';
import { airOf } from '../../web/sky/echo/ride_air.js';
import { SHAFT } from '../../web/sky/moves.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
globalThis.document = { createElement: () => ({ remove() {} }), head: { append() {} } };
const { createBeasts } = await import('../../web/sky/echo/beasts.js'), { createRide } = await import('../../web/sky/echo/ride.js'), { shove } = await import('../../web/sky/echo/ride_move.js');
function toon() { const m = new T.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = toon; return m; }
const beasts = await createBeasts({ toon, tier: 'low' }), camera = new T.PerspectiveCamera(54, 2, 0.1, 500), DT = 1 / 60;
const FIVE = ['tingel', 'geodor', 'snippo', 'mosso', 'dakko'];
await Promise.all(Object.keys(RIDES).map(k => beasts.load(k)));

const PARTS = { hips: [null, 0, 0.505, -0.06], spine: ['hips', 0, 0.08, 0], chest: ['spine', 0, 0.12, 0], neck: ['chest', 0, 0.16, 0], head: ['neck', 0, 0.07, 0] };
for (const [n, s] of [['l', 1], ['r', -1]]) Object.assign(PARTS, { ['thigh_' + n]: ['hips', 0.078 * s, -0.02, 0], ['shin_' + n]: ['thigh_' + n, 0.006 * s, -0.387, 0.01], ['foot_' + n]: ['shin_' + n, 0.004 * s, -0.372, -0.028], ['shoulder_' + n]: ['chest', 0.03 * s, 0.13, 0], ['upperarm_' + n]: ['shoulder_' + n, 0.102 * s, -0.005, -0.004], ['forearm_' + n]: ['upperarm_' + n, 0.143 * s, -0.17, 0], ['hand_' + n]: ['forearm_' + n, 0.131 * s, -0.156, 0] });
function figure() { const root = new T.Group(), bones = {}; root.rotation.order = 'YXZ'; for (const [n, [up, x, y, z]] of Object.entries(PARTS)) { const b = bones[n] = new T.Bone(); b.position.set(x, y, z); (up ? bones[up] : root).add(b); } return { root, bones, who: 'test', umb: new T.Object3D() }; }
const flat = { kind: 'land', top: () => 0, sd: () => -9, h: 5, y: 0 }, slope = { kind: 'land', top: (x, z) => z * 0.3, sd: () => -9, h: 50, y: 0 };
function rig(species, ground = null) {
  const C = { near: () => (ground ? [ground] : []) }, scene = new T.Scene(), b = beasts.make(species, 1), c = figure(), p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, ground: {}, glide: false, flip: 0 }, X = {}, cr = { id: 'c1', species, stage: 1 }; scene.add(b.root, c.root);
  const ride = createRide({ store: { state: { creatures: [cr], team: { walk: ['c1'] } } }, p, X, C, pack: () => ({ at: () => b, ride: () => true }) }); let t = 0; const at = {};
  const step = (n = 1, each = null) => { for (let i = 0; i < n; i++) { t += DT; p.x += p.vx * DT; p.y += p.vy * DT; p.z += p.vz * DT; Object.assign(at, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: p.vx, vy: p.vy, vz: p.vz }); ride.pose(at, DT); c.root.position.set(at.x, at.y, at.z); c.root.rotation.y = X.yaw ?? p.yaw; if (X.body) X.body(c, DT); beasts.update(DT, t, camera); scene.updateMatrixWorld(true); each?.(i); } };
  assert.ok(ride.start(), species); step(60); return { b, c, p, X, ride, step, at, scene, done() { ride.stop(); ride.dispose(); b.dispose?.(); } };
}
const V = () => new T.Vector3(), here = (o, v = V()) => v.setFromMatrixPosition(o.matrixWorld);
// how deep the points of the leg lie in the skin of the animal: a line to each side, the first skin it meets
function skin(b) { const g = b.body.form.geometry, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, F = b.body.frame.boneMatrices, m = new T.Matrix4(), o = V(), out = []; for (let i = 0; i < P.count; i++) { const v = V(); for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w) v.addScaledVector(o.fromBufferAttribute(P, i).applyMatrix4(m.fromArray(F, J.getComponent(i, k) * 16)), w); } out.push(v.applyMatrix4(b.body.mesh.matrixWorld)); } return { out, index: g.index?.array ?? out.map((_, i) => i) }; }
function inside(S, q, dir) { let n = 0; const ray = new T.Ray(q, dir), hit = V(); for (let i = 0; i < S.index.length; i += 3) if (ray.intersectTriangle(S.out[S.index[i]], S.out[S.index[i + 1]], S.out[S.index[i + 2]], false, hit)) n++; return n % 2 === 1; }
const lost = (S, q) => [V().set(1, 0.013, 0.021), V().set(-1, 0.017, 0.011), V().set(0.02, 1, 0.014)].every(d => inside(S, q, d.normalize()));

test('you sit on the back of every animal that can carry you: hips, knees, feet, chest, head and hands are outside its body', () => {
  for (const k of Object.keys(RIDES)) {
    const R = rig(k), S = skin(R.b); for (const n of ['chest', 'neck', 'head', 'shin_l', 'shin_r', 'foot_l', 'foot_r', 'hand_l', 'hand_r']) assert.equal(lost(S, here(R.c.bones[n])), false, k + ': ' + n + ' is in its body');
    const f = here(R.c.bones.foot_l), h = here(R.c.bones.hips); assert.ok(f.y > 0.05 && (f.y < h.y || seatOf(k).sit === 'cross'), k + ': the feet hang: ' + f.y); assert.ok(h.y > 0.6 && Math.abs(h.x - (seatOf(k).x || 0) * R.b.size) < 0.05, k + ' where its seat is'); const seat = Math.min(...S.out.filter(v => Math.hypot(v.x - h.x, v.z - h.z) < 0.09).map(v => Math.abs(h.y - v.y))); if (FIVE.includes(k)) assert.ok(seat < 0.2, k + ': no air under you ' + seat); /* everybody, against the triangles of the skin instead of its corners: ride_seat.test.mjs */ R.done();
  }
});

test('it jumps when you jump: at once, its feet leave the ground with you, you come a little out of the saddle and never sink into it', () => {
  for (const k of Object.keys(RIDES)) {
    const R = rig(k), { p, ride, b } = R; p.vz = 8; R.step(40); const base = R.at.y - b.root.position.y; /* running, as after the landing: an animal may run in another pose than it stands */ assert.equal(ride.go.how, 'ground'); p.vy = 10.3; p.ground = null; let most = 0, least = 9; const feet = [];
    R.step(1); assert.equal(ride.go.how, 'jump', k + ': the same picture'); R.step(42, () => { p.vy -= 27 * DT; assert.ok(Math.abs(b.root.position.y - p.y) < 0.25, k + ': it stays with you'); most = Math.max(most, ride.sit.lift); least = Math.min(least, ride.sit.lift); feet.push(Math.min(...skin(b).out.filter((_, i) => i % 9 === 0).map(v => v.y))); });
    assert.ok(Math.max(...feet) > 1, k + ': really off the ground'); assert.ok(most > 0.03 && most < 0.13, k + ': up ' + most); assert.ok(least > -0.02);
    p.vy = 8; p.flip = 0.5; R.step(1); assert.equal(ride.go.how, 'kick', k); assert.ok(ride.go.kicked); p.flip = 0; p.vy = 0; p.y = 0; p.ground = {}; R.step(1); assert.equal(ride.go.how, 'ground'); assert.ok(ride.go.landed > 0, k + ' lands'); R.step(60); assert.equal(ride.go.landed, 0); assert.ok(Math.abs(R.at.y - b.root.position.y - base) < 0.16, k + ': back in the saddle ' + (R.at.y - b.root.position.y - base)); R.done();
  }
});

test('what has wings, silk or fins flies with you: no umbrella, both hands on its neck, and its body never lies still', () => {
  const fly = Object.keys(RIDES).filter(k => airOf(k).fly); assert.ok(fly.length >= 7);
  for (const k of fly) {
    const R = rig(k), { p, ride, c, b, X } = R; assert.equal(X.fly, true); p.ground = null; p.glide = true; p.vy = -2; p.vz = 7; R.step(60); assert.equal(ride.go.how, 'glide'); assert.equal(c.umb.scale.x, 1, k); const head = here(c.bones.head); assert.ok(here(c.bones.hand_r).y < head.y, k + ': its hand is not up');
    const M = b.body.move, lo = new Float32Array(M.act.length).fill(99), hi = new Float32Array(M.act.length).fill(-99); R.step(150, () => { M.act.forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }); }); assert.ok(Math.max(...hi.map((v, i) => v - lo[i])) > 6, k + ' moves while it flies'); ride.stop(); assert.equal(X.fly, false); R.done();
  }
});

test('gliding your umbrella stands above the two of you, upright and larger, and is its own size again afterwards', () => {
  for (const k of Object.keys(RIDES).filter(k => !airOf(k).fly)) {
    const R = rig(k), { p, ride, c, b } = R; p.ground = null; p.glide = true; p.vy = -2; p.vz = 7; R.step(60); assert.equal(ride.go.how, 'glide'); const hand = c.bones.hand_r, up = V().set(...SHAFT.dir).applyQuaternion(hand.getWorldQuaternion(new T.Quaternion())), h = here(hand), head = here(c.bones.head);
    assert.ok(up.normalize().y > 0.93, k + ' upright: ' + up.y); assert.ok(h.y > head.y, k + ': the hand is above the head'); assert.ok(c.umb.scale.x > 1.6); const roof = h.y + 0.6 * c.umb.scale.x, top = Math.max(...skin(b).out.map(v => v.y)); assert.ok(roof > top, `${k}: above the animal too (${roof.toFixed(2)} over ${top.toFixed(2)})`);
    p.glide = false; p.ground = {}; p.vy = 0; R.step(40); assert.ok(c.umb.scale.x < 1.05); R.done(); assert.equal(c.umb.scale.x, 1);
  }
});

test('on a hill it stands as the hill lies, its feet on the ground, and running it does not hop up and down', () => {
  for (const k of ['geodor', 'dakko', 'tingel']) {
    const R = rig(k, slope), { p, b } = R; R.step(60); assert.ok(b.root.rotation.x < -0.18 && b.root.rotation.x > -0.4, k + ': nose up the hill ' + b.root.rotation.x);
    const low = skin(b).out.map(v => v.y - v.z * 0.3), least = Math.min(...low); assert.ok(least > -0.14 && least < 0.08, k + ': feet ' + least); p.vz = 7; let was = NaN, worst = 0; R.step(50, i => { p.y = p.z * 0.3; const d = b.root.position.y - p.y; if (i > 12) worst = Math.max(worst, Math.abs(d - was)); was = d; }); assert.ok(worst < 0.03, k + ': smooth ' + worst); R.done();
  }
});

test('it answers at once and keeps out of what is solid', () => {
  const R = rig('geodor', flat), { p, b } = R; p.vz = 9.8; R.step(20); assert.ok(b.body.move.v > 5, 'it runs within a third of a second'); p.vz = 0; R.step(20); assert.ok(b.body.move.v < 0.6, 'and stands as soon'); p.yaw = Math.PI / 2; R.step(24); assert.ok(Math.abs(b.root.rotation.y - p.yaw) < 0.25, 'and turns'); R.done();
  const tree = { kind: 'cyl', cx: 0, cz: 1, cy: 3, h: 3, r: 0.4 }, C = { near: () => [tree] }, o = { ...shove(C, 0, 0.4, 0, 0.4) }; assert.ok(o.z < -0.15 && Math.abs(o.x) < 1e-6, 'out of the tree, the short way'); assert.deepEqual({ ...shove(C, 0, -2, 0, 0.4) }, { x: 0, z: 0 });
});

test('down again: you are free at once, and come down beside it in a short hop', () => {
  const R = rig('geodor', flat), { ride, X, at, p } = R, high = at.y; ride.toggle(); assert.equal(ride.on, false); assert.equal(X.anim, null); R.step(1); assert.ok(at.y > high - 0.5, 'no fall in one picture'); R.step(40); assert.equal(X.body, null, 'on your own feet'); R.step(40); assert.ok(Math.abs(at.y - p.y) < 1e-6); assert.ok(Math.hypot(R.b.root.position.x, R.b.root.position.z) > 0.9, 'it stepped aside'); R.done();
});
test('down at full speed: you keep running, never more than an arm from where you are, and the animal runs on, slows down and is let go', () => {
  const R = rig('geodor', flat), { ride, at, p, b } = R; p.vz = 9.8; R.step(40); ride.toggle(); assert.equal(ride.on, false); let most = 0; const z0 = b.root.position.z; R.step(45, () => { most = Math.max(most, Math.hypot(at.x - p.x, at.z - p.z)); }); assert.ok(most < 0.6, 'close to where the rules have you: ' + most);
  assert.ok(Math.abs(at.x - p.x) + Math.abs(at.y - p.y) + Math.abs(at.z - p.z) < 1e-6, 'and on your feet'); const ran = b.root.position.z - z0; assert.ok(ran > 2 && ran < 7, 'it ran on: ' + ran); const v = b.body.move.v; R.step(20); assert.ok(b.body.move.v < v, 'and slows down'); R.done();
});
