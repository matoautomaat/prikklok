// WOLKENTUIN: whoever walks with you rides with you (echo/ride_along.js, echo/ride_two.js). Measured on the real animals: she sits on every back and not in it, behind you and
// close enough for her arms, nothing jerks, and she gets off on ground where she can stand. node tests/sky/ride_two.test.mjs --show prints the table
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { RIDES, lastStage } from '../../web/sky/echo/rules/grow.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { WAYS } from '../../web/sky/echo/ride_fit.js';
import { MORE } from '../../web/sky/echo/ride_dash.js';
import { P as RUN } from '../../web/sky/sim.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
globalThis.document = { createElement: () => ({ remove() {} }), head: { append() {} } };
const { createBeasts } = await import('../../web/sky/echo/beasts.js'), { createRide } = await import('../../web/sky/echo/ride.js'), { createAlong } = await import('../../web/sky/echo/ride_along.js'), { PLACES, placeOf } = await import('../../web/sky/echo/ride_two.js');
function toon() { const m = new T.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = toon; return m; }
const beasts = await createBeasts({ toon, tier: 'low' }), camera = new T.PerspectiveCamera(54, 2, 0.1, 500), DT = 1 / 60, ALL = SPECIES.map(s => s.id), SHOW = process.argv.includes('--show'); await Promise.all(ALL.map(k => beasts.load(k)));
const PARTS = { hips: [null, 0, 0.505, -0.06], spine: ['hips', 0, 0.08, 0], chest: ['spine', 0, 0.12, 0], neck: ['chest', 0, 0.16, 0], head: ['neck', 0, 0.07, 0] };
for (const [n, s] of [['l', 1], ['r', -1]]) Object.assign(PARTS, { ['thigh_' + n]: ['hips', 0.078 * s, -0.02, 0], ['shin_' + n]: ['thigh_' + n, 0.006 * s, -0.387, 0.01], ['foot_' + n]: ['shin_' + n, 0.004 * s, -0.372, -0.028], ['shoulder_' + n]: ['chest', 0.03 * s, 0.13, 0], ['upperarm_' + n]: ['shoulder_' + n, 0.102 * s, -0.005, -0.004], ['forearm_' + n]: ['upperarm_' + n, 0.143 * s, -0.17, 0], ['hand_' + n]: ['forearm_' + n, 0.131 * s, -0.156, 0] });
function figure() { const root = new T.Group(), bones = {}; root.rotation.order = 'YXZ'; for (const [n, [up, x, y, z]] of Object.entries(PARTS)) { const b = bones[n] = new T.Bone(); b.position.set(x, y, z); (up ? bones[up] : root).add(b); } return { root, bones, who: 'f1', open: 0, umb: new T.Object3D() }; }
// she, with only what riding asks of her
function lady(x = 1.2, z = -1) { const P = { x, y: 0, z, yaw: 0, size: 1, t: 0, kind: 'ice', K: { hip: 0.86 }, cradle: null, act: '', play(k) { this.act = k; }, set(x, y, z, yaw) { Object.assign(this, { x, y, z, yaw }); } }; return { id: 'ice', P, yaw: 0, root: new T.Group(), floats: false, float(on) { this.floats = on; } }; }
function man() { const root = new T.Group(); root.position.set(-1, 0, -1); return { root, floats: false, float(on) { this.floats = on; }, place(x, y, z, yaw) { root.position.set(x, y, z); root.rotation.y = yaw; return this; } }; }
const FLAT = [{ kind: 'box', cx: 0, cz: 0, hx: 900, hz: 900, cy: 0, h: 2 }], C = { near: () => FLAT, all: FLAT };
function rig(species) {
  const scene = new T.Scene(), stage = lastStage(species), b = beasts.make(species, stage), c = figure(), p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, ground: {}, glide: false, flip: 0 }, X = {}, cr = { id: 'c1', species, stage }; scene.add(b.root, c.root);
  const ride = createRide({ store: { state: { creatures: [cr], team: { walk: ['c1'] } } }, p, X, w: { camera }, C, pack: () => ({ at: () => b, ride: () => true }) }), A = createAlong({ ride, C, p }); let t = 0; const at = {};
  const step = (n = 1, each = null) => { for (let i = 0; i < n; i++) { t += DT; p.x += p.vx * DT; p.y += p.vy * DT; p.z += p.vz * DT; Object.assign(at, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: p.vx, vy: p.vy, vz: p.vz }); ride.pose(at, DT); c.root.position.set(at.x, at.y, at.z); c.root.rotation.y = X.yaw ?? p.yaw; if (X.body) X.body(c, DT); beasts.update(DT, t, camera); scene.updateMatrixWorld(true); A.place(DT, c); each?.(i); } };
  step(2); assert.ok(ride.start(), species); step(2); return { b, c, p, X, ride, A, step, done() { A.stop(); ride.stop(); ride.dispose(); beasts.free(b); } };
}
const V = (...a) => new T.Vector3(...a), here = o => V().setFromMatrixPosition(o.matrixWorld), hips = A => V(A.two.cradle.x, A.two.cradle.y, A.two.cradle.z);
function skin(b) { const g = b.body.form.geometry, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, F = b.body.frame.boneMatrices, m = new T.Matrix4(), o = V(), n = P.count >> 1, out = []; for (let i = n; i < P.count; i++) { const v = V(); for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w) v.addScaledVector(o.fromBufferAttribute(P, i).applyMatrix4(m.fromArray(F, J.getComponent(i, k) * 16)), w); } out.push(v.applyMatrix4(b.body.mesh.matrixWorld)); } const index = []; for (let i = 0, a = g.index.array; i < a.length; i += 3) if (a[i] >= n && a[i + 1] >= n && a[i + 2] >= n) index.push(a[i] - n, a[i + 1] - n, a[i + 2] - n); return { out, index }; }
const DIRS = [V(1, 0.013, 0.021), V(-1, 0.017, 0.011), V(0.02, 1, 0.014)].map(d => d.normalize()), hit = V();
const inside = (S, q) => DIRS.every(d => { let n = 0; const ray = new T.Ray(q, d); for (let i = 0; i < S.index.length; i += 3) if (ray.intersectTriangle(S.out[S.index[i]], S.out[S.index[i + 1]], S.out[S.index[i + 2]], false, hit)) n++; return n % 2 === 1; });
const near = (S, q) => { let d = 9; const tri = new T.Triangle(); for (let i = 0; i < S.index.length; i += 3) { tri.set(S.out[S.index[i]], S.out[S.index[i + 1]], S.out[S.index[i + 2]]); d = Math.min(d, tri.closestPointToPoint(q, hit).distanceTo(q)); } return d; };

const table = [];
for (const k of ALL) test(`${k}: she sits behind you, on it and not in it, and nothing jerks`, () => {
  const R = rig(k), { A, p, c } = R, B = lady(), q = { ...B.P }, bad = [], row = { kind: k }, run = RUN.RUN * RIDES[k].speed, ask = (ok, what) => { if (!ok) bad.push(what); }; assert.equal(A.want(B, q), true); R.step(80); assert.equal(A.two.k, 1);
  const look = name => {
    const S = skin(R.b), h = hips(A), r = A.two.cradle.r, sole = h.clone().addScaledVector(V(r[3], r[4], r[5]), -WAYS.side.up), gap = near(S, sole) * (inside(S, sole) ? -1 : 1), mine = here(c.bones.hips), back = V(0, 0, 1).applyQuaternion(c.root.getWorldQuaternion(new T.Quaternion())).dot(mine.clone().sub(h)); row[name] = `${gap.toFixed(2)} ${back.toFixed(2)}`;
    ask(gap > -0.2 && gap < 0.24, `${name}: ${gap.toFixed(3)} from its skin`); ask(back > 0.22 && back < 0.5, `${name}: ${back.toFixed(2)} behind you`); ask(!inside(S, h.clone().addScaledVector(V(r[3], r[4], r[5]), 0.35)), name + ': her breast in its body'); for (const g of A.two.cradle.grab) ask(V(g.x, g.y, g.z).distanceTo(here(c.bones.spine)) < 0.32, name + ': her hand is not at your waist'); };
  const jerk = (name, limit, n, each) => { let a = null, b = null, worst = 0; R.step(n, i => { each?.(i); const h = hips(A).sub(V(p.x, p.y, p.z)); if (a && i > 1) worst = Math.max(worst, h.clone().add(a).addScaledVector(b, -2).length()); a = b; b = h; }); row['jerk ' + name] = +worst.toFixed(3); ask(worst < limit, `jerk ${name} ${worst.toFixed(3)}`); };
  look('stand'); p.vz = run; R.step(50); look('run'); jerk('turn', 0.03, 80, () => { p.yaw += DT * 2.2; p.vx = Math.sin(p.yaw) * run; p.vz = Math.cos(p.yaw) * run; }); p.vx = 0; p.yaw = 0; p.vz = run; R.step(40);
  let v = run; jerk('sprint', 0.04, 90, () => { v = Math.min(run * (1 + MORE), v + run * MORE * DT / 0.15); p.vz = v; }); look('sprint'); p.vz = run; R.step(30); p.vy = 10.3; p.ground = null; R.step(22, () => { p.vy -= 27 * DT; }); look('air'); while (p.y > 0.15) R.step(1, () => { p.vy -= 27 * DT; }); p.y = p.vy = 0; p.ground = {}; jerk('land', 0.09, 40); look('landed');
  for (const n of ['x', 'y', 'z']) ask(Number.isFinite(B.root.position[n]), 'she is nowhere'); R.done(); table.push(row); assert.deepEqual(bad, [], k);
});
test('every kind that asks for its own place is an animal of the game, and the place is behind you', () => { assert.deepEqual(Object.keys(PLACES).filter(k => !ALL.includes(k)), []); for (const k of [...ALL, 'constructor', undefined]) { const a = placeOf(k); assert.ok(a.back > 0.25 && a.back < 0.5 && Math.abs(a.left) < 0.12 && Math.abs(a.high) < 0.25, String(k)); } });
test('on and off together: she climbs up in under a second, gets off on free ground, and is her own again', () => {
  const R = rig('tingel'), { A, c } = R, B = lady(), q = { ...B.P }; assert.equal(A.want(B, q), true); R.step(8); assert.ok(A.two.k > 0 && A.two.k < 1); R.step(50); assert.equal(A.two.k, 1); assert.equal(B.P.cradle, A.two.cradle); assert.equal(c.umb.visible, false, 'your closed umbrella does not stand between you'); assert.equal(c.behind, 1, 'your cloak stays out of her face'); c.open = 1; R.step(); assert.equal(c.umb.visible, false, 'on an animal there is none, open neither'); c.open = 0;
  R.ride.toggle(); let n = 0; while (A.want(B, q) && n++ < 90) R.step(); assert.ok(n > 10 && n < 60, n + ' pictures'); assert.equal(A.has(B), false); assert.equal(B.P.cradle, null); assert.equal(c.umb.visible, true); assert.equal(B.P.act, 'idle', 'she stands again'); assert.equal(c.behind, 0); const d = Math.hypot(q.x - R.p.x, q.z - R.p.z); assert.ok(d > 0.5 && d < 1.5 && Math.abs(q.y) < 0.01, 'beside it, on the ground'); assert.equal(A.want(B, q), false, 'nobody rides: no place'); R.done();
});
test('one place behind you: a second princess is told no, and so is one you carry or one in a film', () => { const R = rig('dakko'), { A } = R, B = lady(), D = lady(-1), q = { ...B.P }; assert.equal(A.want(B, q), true); R.step(60); assert.equal(A.want(D, { ...D.P }), false); assert.equal(A.want(B, q), true); A.let(B); assert.equal(B.P.cradle, null); assert.equal(B.P.act, 'idle', 'let go at once she stands too'); D.P.taken = true; assert.equal(A.want(D, { ...D.P }), false); D.P.taken = false; assert.equal(A.want(D, { ...D.P }), true); R.done(); assert.equal(D.P.cradle, null); });
test('somebody far away is not pulled through the land: she is there at once', () => { const R = rig('dakko'), B = lady(60, 60), q = { ...B.P }; assert.equal(R.A.want(B, q), true); assert.equal(R.A.two.k, 1); R.step(3); assert.ok(Math.hypot(B.root.position.x, B.root.position.z) < 1.5); R.done(); });
test('the snowman sits before you, smaller, together with her; and he has his own size again on the ground', () => { const R = rig('tingel'), { A } = R, B = lady(), M = man(), q = { ...B.P }, m = { x: -1, y: 0, z: -1, yaw: 0 }; assert.ok(A.want(B, q) && A.want(M, m)); R.step(60); assert.ok(M.root.scale.x < 0.8); assert.ok(M.root.position.z > here(R.c.bones.hips).z + 0.2, 'before you'); assert.ok(M.root.position.y > 0.5); R.ride.toggle(); let n = 0; while (A.want(M, m) && n++ < 90) { A.want(B, q); R.step(); } A.want(B, q); assert.equal(M.root.scale.x, 1); assert.ok(Math.abs(m.y) < 0.01); assert.ok(Math.hypot(m.x - q.x, m.z - q.z) > 0.8, 'not in one place'); R.done(); });
if (SHOW) test('table', () => console.table(table));
test('wings open on your back: she floats further beside you, and without them as before', async () => {
  const { wide } = await import('../../web/sky/echo/tales/beside.js'), w = open => ({ people: { list: new Map([['me', { wings: open === null ? null : { open } }]]) } });
  assert.equal(wide(w(null), false), 1.6); assert.equal(wide(w(0), true), 2.1); assert.equal(wide(w(1), false), 3.5); assert.equal(wide(w(1), true), 3.5); assert.equal(wide(undefined, false), 1.6); const { ahead } = await import('../../web/sky/echo/tales/beside.js'), up = open => ({ ...w(open), camera: { aspect: 390 / 844 } });
  assert.equal(ahead(w(1)), .7); assert.equal(ahead(up(0)), .7); assert.equal(wide(up(0), false), 1.6); /* upright she stays inside the narrow picture (8.4 m from the lens, 64 degrees high), and clear of the wings */ const z = ahead(up(1)), x = wide(up(1), false); assert.ok(x + .4 < (8.4 + z) * Math.tan(32 * Math.PI / 180) * 390 / 844); assert.ok(Math.hypot(x, z) > 3);
});
