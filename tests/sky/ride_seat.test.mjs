// WOLKENTUIN: everybody in its last form carries you, and you sit well on every one of them (echo/ride_seat.js). Measured, not looked at: how far your seat is from the skin,
// how deep a leg lies in the body, how low the floating ones float, and the largest jerk of your hips from one picture to the next. The real animals, a figure of plain bones,
// no graphics card. node tests/sky/ride_seat.test.mjs --show prints the table
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { RIDES, lastStage, rideOf } from '../../web/sky/echo/rules/grow.js';
import { BY_ID, SPECIES } from '../../web/sky/echo/rules/species.js';
import { SEATS, seatOf } from '../../web/sky/echo/ride_seat.js';
import { MORE } from '../../web/sky/echo/ride_dash.js';
import { P, floorAt } from '../../web/sky/sim.js';
import { makeCourse as castle } from '../../web/sky/places/castle.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
globalThis.document = { createElement: () => ({ remove() {} }), head: { append() {} } };
const { createLap } = await import('../../web/sky/echo/skirt_lap.js');
const { createBeasts } = await import('../../web/sky/echo/beasts.js'), { createRide } = await import('../../web/sky/echo/ride.js');
function toon() { const m = new T.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = toon; return m; }
const beasts = await createBeasts({ toon, tier: 'low' }), camera = new T.PerspectiveCamera(54, 2, 0.1, 500), DT = 1 / 60, ALL = SPECIES.map(s => s.id), SHOW = process.argv.includes('--show');
await Promise.all(ALL.map(k => beasts.load(k)));

// a figure, long or short: size 1 is the usual one
const PARTS = { hips: [null, 0, 0.505, -0.06], spine: ['hips', 0, 0.08, 0], chest: ['spine', 0, 0.12, 0], neck: ['chest', 0, 0.16, 0], head: ['neck', 0, 0.07, 0] };
for (const [n, s] of [['l', 1], ['r', -1]]) Object.assign(PARTS, { ['thigh_' + n]: ['hips', 0.078 * s, -0.02, 0], ['shin_' + n]: ['thigh_' + n, 0.006 * s, -0.387, 0.01], ['foot_' + n]: ['shin_' + n, 0.004 * s, -0.372, -0.028], ['shoulder_' + n]: ['chest', 0.03 * s, 0.13, 0], ['upperarm_' + n]: ['shoulder_' + n, 0.102 * s, -0.005, -0.004], ['forearm_' + n]: ['upperarm_' + n, 0.143 * s, -0.17, 0], ['hand_' + n]: ['forearm_' + n, 0.131 * s, -0.156, 0] });
function figure(size) { const root = new T.Group(), bones = {}; root.rotation.order = 'YXZ'; for (const [n, [up, x, y, z]] of Object.entries(PARTS)) { const b = bones[n] = new T.Bone(); b.position.set(x * size, y * size, z * size); (up ? bones[up] : root).add(b); } return { root, bones, who: 'f' + size, umb: new T.Object3D() }; }
const LENS = new T.PerspectiveCamera(54, 2, 0.1, 500);
function rig(species, size = 1, C = { near: () => FLAT }) {
  const scene = new T.Scene(), stage = lastStage(species), b = beasts.make(species, stage), c = figure(size), p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, ground: {}, glide: false, flip: 0 }, X = {}, cr = { id: 'c1', species, stage }; scene.add(b.root, c.root);
  const ride = createRide({ store: { state: { creatures: [cr], team: { walk: ['c1'] } } }, p, X, w: { camera: LENS }, C, pack: () => ({ at: () => b, ride: () => true }) }); let t = 0; const at = {};
  const step = (n = 1, each = null) => { for (let i = 0; i < n; i++) { t += DT; p.x += p.vx * DT; p.y += p.vy * DT; p.z += p.vz * DT; Object.assign(at, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: p.vx, vy: p.vy, vz: p.vz }); ride.pose(at, DT); c.root.position.set(at.x, at.y, at.z); c.root.rotation.y = X.yaw ?? p.yaw; if (X.body) X.body(c, DT); beasts.update(DT, t, camera); scene.updateMatrixWorld(true); each?.(i); } };
  assert.ok(ride.start(), species); return { b, c, p, X, ride, step, at, scene, done() { ride.stop(); ride.dispose(); beasts.free(b); } };
}
const FLAT = [{ kind: 'box', cx: 0, cz: 0, hx: 900, hz: 900, cy: 0, h: 2 }];
const V = () => new T.Vector3(), here = o => V().setFromMatrixPosition(o.matrixWorld);
function skin(b) { const g = b.body.form.geometry, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, F = b.body.frame.boneMatrices, m = new T.Matrix4(), o = V(), n = P.count >> 1, out = []; for (let i = n; i < P.count; i++) { const v = V(); for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w) v.addScaledVector(o.fromBufferAttribute(P, i).applyMatrix4(m.fromArray(F, J.getComponent(i, k) * 16)), w); } out.push(v.applyMatrix4(b.body.mesh.matrixWorld)); } const index = []; for (let i = 0, a = g.index.array; i < a.length; i += 3) if (a[i] >= n && a[i + 1] >= n && a[i + 2] >= n) index.push(a[i] - n, a[i + 1] - n, a[i + 2] - n); return { out, index }; }
const DIRS = [V().set(1, 0.013, 0.021), V().set(-1, 0.017, 0.011), V().set(0.02, 1, 0.014)].map(d => d.normalize()), hit = V();
const inside = (S, q) => DIRS.every(d => { let n = 0; const ray = new T.Ray(q, d); for (let i = 0; i < S.index.length; i += 3) if (ray.intersectTriangle(S.out[S.index[i]], S.out[S.index[i + 1]], S.out[S.index[i + 2]], false, hit)) n++; return n % 2 === 1; });
const near = (S, q) => { let d = 9; const tri = new T.Triangle(); for (let i = 0; i < S.index.length; i += 3) { const a = S.out[S.index[i]]; if (Math.abs(a.x - q.x) > 0.5 || Math.abs(a.y - q.y) > 0.5 || Math.abs(a.z - q.z) > 0.5) continue; tri.set(a, S.out[S.index[i + 1]], S.out[S.index[i + 2]]); d = Math.min(d, tri.closestPointToPoint(q, hit).distanceTo(q)); } return d; };
// your seat: straight under your hips, as far as you are thick there. Below the skin is less than 0
function measure(R) {
  const S = skin(R.b), c = R.c.bones, h = here(c.hips), up = V().set(0, 1, 0).applyQuaternion(c.hips.getWorldQuaternion(new T.Quaternion())), sole = h.clone().addScaledVector(up, -R.ride.sit.up), gap = near(S, sole) * (inside(S, sole) ? -1 : 1); let deep = 0, where = '';
  for (const n of ['l', 'r']) for (const [a, b, from, to] of [['thigh_', 'shin_', 0.45, 1], ['shin_', 'foot_', 0.1, 1]]) { const A = here(c[a + n]), B = here(c[b + n]); for (let k = from; k <= to + 0.01; k += 0.18) { const q = A.clone().lerp(B, Math.min(1, k)); if (inside(S, q)) { const d = near(S, q); if (d > deep) { deep = d; where = a + n; } } } }
  const body = ['chest', 'neck', 'head'].filter(n => inside(S, here(c[n]))), hands = ['l', 'r'].map(n => near(S, here(c['hand_' + n]))); return { gap, deep, where, body, hands, low: Math.min(...S.out.map(v => v.y)) - R.b.root.position.y, S };
}

test('everybody you can have carries you in its last form, and only then; the rule comes from the data of the animals', () => {
  assert.deepEqual(Object.keys(RIDES).sort(), ALL.slice().sort()); for (const s of SPECIES) { const last = s.stages.length - 1; assert.equal(lastStage(s.id), last); assert.equal(rideOf({ species: s.id, stage: last }), RIDES[s.id], s.id); for (let i = 0; i < last; i++) assert.equal(rideOf({ species: s.id, stage: i }), null, s.id + ' is not grown yet'); const v = RIDES[s.id].speed; assert.ok(v >= 1.15 && v <= 1.3, s.id + ' ' + v); }
  for (const c of [null, undefined, {}, { species: 'constructor', stage: 1 }, { species: 'nian', stage: 1 }]) assert.equal(rideOf(c), null);
});
test('every kind has its own seat: a new animal without one fails here', () => {
  for (const k of ALL) { const s = seatOf(k); assert.ok(s, k + ' has no line in echo/ride_seat.js: look at it from three sides, choose where you sit'); assert.ok(['astride', 'side', 'cross', 'kneel', 'edge'].includes(s.sit), k); assert.ok((s.big || 1) >= 1 && (s.big || 1) <= 1.5, k + ' stays small enough for a door'); if (['float', 'flyer', 'serpent'].includes(BY_ID[k].rig)) assert.ok(s.hover, k + ' floats'); }
  assert.deepEqual(Object.keys(SEATS).filter(k => !BY_ID[k]), []);
});

const LIMIT = { gap: [-0.05, 0.07], deep: 0.07, jerk: { walk: 0.02, turn: 0.022, sprint: 0.03, land: 0.075 } }, table = [];
for (const k of ALL) test(`${k}: you sit on it, not in it and not above it, and nothing jerks`, () => {
  const R = rig(k), { p, ride } = R, run = P.RUN * RIDES[k].speed, row = { kind: k, sit: seatOf(k).sit, big: seatOf(k).big || 1 }, bad = [], ask = (ok, what) => { if (!ok) bad.push(what); };
  const jerk = (name, n, each) => { let a = null, b = null, worst = 0; R.step(n, i => { each?.(i); const h = here(R.c.bones.hips).sub(V().set(p.x, p.y, p.z)); if (a && i > 1) worst = Math.max(worst, h.clone().add(a).addScaledVector(b, -2).length()); a = b; b = h; }); row['jerk ' + name] = +worst.toFixed(3); ask(worst < LIMIT.jerk[name], `jerk ${name} ${worst.toFixed(3)}`); };
  const look = name => { const m = measure(R); row[name] = `${m.gap.toFixed(2)}/${m.deep.toFixed(2)}`; ask(m.gap > LIMIT.gap[0] && m.gap < LIMIT.gap[1], `${name} seat ${m.gap.toFixed(3)}`); ask(m.deep < LIMIT.deep, `${name} ${m.where} ${m.deep.toFixed(3)} deep`); ask(!m.body.length, `${name} ${m.body} in its body`); const low = m.low - p.y + R.b.root.position.y; row.low = Math.min(row.low ?? 9, +low.toFixed(2)); if (seatOf(k).hover && p.ground) ask(low > 0, `${name}: something of it in the ground, ${low.toFixed(2)}`); return m; };
  R.step(70); const m = look('stand'); row.high = +(Math.max(...m.S.out.map(v => v.y))).toFixed(2); row.head = +here(R.c.bones.head).y.toFixed(2); row.hands = m.hands.map(d => d.toFixed(2)).join(' '); ask(row.head + 0.25 < 2.85, 'your head at ' + row.head);
  if (seatOf(k).hover) ask(m.low > -0.05 && m.low < 0.75, 'floats at ' + m.low.toFixed(2)); else ask(Math.abs(m.low) < 0.12, 'its feet at ' + m.low.toFixed(2)); if (seatOf(k).sit === 'astride') ask(Math.min(...m.hands) < 0.14, 'its hands hold nothing: ' + row.hands);
  p.vz = 2; R.step(20); jerk('walk', 90); look('walk'); p.vz = run; R.step(50); look('run'); jerk('turn', 80, () => { p.yaw += DT * 2.2; p.vx = Math.sin(p.yaw) * run; p.vz = Math.cos(p.yaw) * run; }); look('turn'); p.vx = 0; p.yaw = 0; p.vz = run; R.step(40);
  let v = run; jerk('sprint', 90, () => { v = Math.min(run * (1 + MORE), v + run * MORE * DT / 0.15); p.vz = v; }); look('sprint'); p.vz = run; R.step(30); p.vy = 10.3; p.ground = null; R.step(22, () => { p.vy -= 27 * DT; }); look('air'); while (p.y > 0.15) R.step(1, () => { p.vy -= 27 * DT; }); p.y = 0; p.vy = 0; p.ground = {}; { const n = []; R.step(3); { const m = measure(R); if (m.gap > 0.09) bad.push('just landed: seat ' + m.gap.toFixed(3)); if (!seatOf(k).hover && m.low > 0.12) bad.push('just landed: feet ' + m.low.toFixed(3)); } } jerk('land', 40); R.step(20); look('landed');
  const big = R.b.size; ride.toggle(); let was = big, most = 0; R.step(160, () => { most = Math.max(most, Math.abs(R.b.size - was)); was = R.b.size; }); ask(Math.abs(R.b.size - R.b.tall) < 1e-6, 'its own size again'); ask(most < 0.1, 'it shrinks softly'); ask(R.b.body.move.act.every(v => Math.abs(v) < 60), 'its own pose'); R.done(); table.push(row); assert.deepEqual(bad, [], k);
});
test('a long and a short figure sit just as well', () => {
  const bad = []; for (const size of [0.86, 1.12]) for (const k of ALL) { const R = rig(k, size); R.step(75); const m = measure(R); if (m.deep > LIMIT.deep || m.body.length || m.gap < LIMIT.gap[0] || m.gap > LIMIT.gap[1]) bad.push(`${k} ${size}: seat ${m.gap.toFixed(2)}, ${m.where} ${m.deep.toFixed(2)} ${m.body}`); R.done(); } assert.deepEqual(bad, []);
});
test('what floats goes over the ground as a walker does: never higher because it has wings', () => {
  for (const k of ALL.filter(k => seatOf(k).hover)) { const R = rig(k); R.p.vz = 6; R.step(90); const y0 = R.b.root.position.y; assert.ok(Math.abs(y0) < 0.02, k); R.p.y = 1.5; R.step(60); assert.ok(Math.abs(R.b.root.position.y - 1.5) < 0.05, k + ' stands where you stand'); R.done(); }
  const s = readFileSync(new URL('../../web/sky/echo/ride_move.js', import.meta.url), 'utf8') + readFileSync(new URL('../../web/sky/echo/ride.js', import.meta.url), 'utf8'); assert.doesNotMatch(s, /\bp\.(vx|vy|vz|x|y|z|ground) = /, 'riding never moves the runner itself');
});
if (SHOW) process.on('exit', () => console.table(table));

test('the first pictures of a jump: no jerk, whatever its feet were doing', () => {
  const bad = []; for (const k of ALL) for (const f of [0, 1, 1.4]) for (const wait of [0, 7, 14, 21]) {
    const R = rig(k), p = R.p, H = [], see = () => H.push(here(R.c.bones.hips).sub(V().set(p.x, p.y, p.z))); p.vz = P.RUN * RIDES[k].speed * f; R.step(90 + wait); R.step(3, see); p.vy = 10.3; p.ground = null; for (let i = 0; i < 16; i++) { R.step(1); p.vy -= 27 * DT; see(); }
    let worst = 0; for (let i = 3; i < H.length; i++) worst = Math.max(worst, H[i].clone().add(H[i - 2]).addScaledVector(H[i - 1], -2).length()); if (!(worst < 0.07)) bad.push(`${k} ${f} ${wait}: ${worst.toFixed(3)}`); R.done();
  } assert.deepEqual(bad, []);
});
test('Mosso: the little tree on its back stands beside your face, not before it, and stands up again when you are off', () => {
  const R = rig('mosso'), form = R.b.body.form, g = form.geometry, J = g.attributes.skinIndex, no = form.rig.by.x_tree, tree = () => { const o = skin(R.b).out, n = g.attributes.position.count >> 1; return o.filter((v, i) => J.getX(i + n) === no); };
  for (const v of [0, P.RUN * 1.2]) { R.p.vz = v; R.step(60); const h = here(R.c.bones.head), l = tree(); assert.ok(l.length > 40); assert.equal(l.filter(q => q.z > h.z && Math.abs(q.x - h.x) < 0.13 && q.y > h.y).length, 0, 'at ' + v); }
  R.p.vz = 0; R.step(40); const low = Math.max(...tree().map(v => v.y)); R.ride.stop(); for (let i = 0; i < 90; i++) beasts.update(DT, 9 + i * DT, camera); R.scene.updateMatrixWorld(true); assert.ok(Math.max(...tree().map(v => v.y)) > low + 0.05); R.done();
});
test('Theepo: your legs hang down along its wings, they do not stick out level', () => {
  const R = rig('theepo'); R.step(60); for (const n of ['l', 'r']) { const a = here(R.c.bones['thigh_' + n]), b = here(R.c.bones['shin_' + n]), c = here(R.c.bones['foot_' + n]), d = b.clone().sub(a).normalize(); assert.ok(d.y < -0.3, 'thigh ' + d.y.toFixed(2)); assert.ok(c.clone().sub(b).normalize().y < -0.9); } R.done();
});
test('cross-legged a cloak lies on what you sit on: it knows how high that is, and forgets it when you are off', () => {
  for (const k of ['lotil', 'kwaki']) { const R = rig(k); R.step(60); const pad = here(R.c.bones.hips).y - R.ride.sit.up; assert.ok(Math.abs(R.c.root.position.y + R.c.sat - pad) < 0.06, k); R.done(); assert.equal(R.c.sat, 0); }
  const R = rig('tingel'); R.step(60); assert.equal(R.c.sat, 0); R.done();
});
test('Tingel: its parasol is thin before your way while you glide, and whole again on the ground, off its back and for a friend', () => {
  const R = rig('tingel'), u = R.b.body.mat.eb; LENS.position.set(0, 3, -6); LENS.lookAt(0, 1.4, 3); LENS.updateMatrixWorld(true); R.step(60); assert.equal(u.ebHole.value.w, 0);
  Object.assign(R.p, { ground: null, glide: true, vy: -1 }); R.step(50); assert.ok(u.ebHole.value.w > 5 && u.ebLeft.value < 0.3); const mid = here(R.b.body.mesh).set(0, 1.8, 0.4).applyMatrix4(R.b.root.matrixWorld).project(LENS); assert.ok(Math.hypot(mid.x * LENS.aspect - u.ebHole.value.x, mid.y - u.ebHole.value.y) < u.ebHole.value.z * 0.5, 'round the parasol');
  Object.assign(R.p, { ground: {}, glide: false, y: 0, vy: 0 }); R.step(60); assert.equal(u.ebHole.value.w, 0); Object.assign(R.p, { ground: null, glide: true }); R.step(40); R.ride.stop(); assert.equal(u.ebHole.value.w + u.ebLeft.value, 0); R.done();
});
test('through the doors of the castle: you touch no wall on any of them, and neither does the animal: what is wider than the door folds its wings', () => {
  const C = castle(), { F0, DZ } = { F0: C.plan.F0, DZ: C.plan.Z0 + 17 }, IN = (q, s) => { if (q.y > s.cy || q.y < s.cy - s.h) return 0; return Math.max(0, Math.min(s.hx - Math.abs(q.x - s.cx), s.hz - Math.abs(q.z - s.cz))); }, bad = [], table = [];
  for (const k of ALL) for (const [name, x, z, yaw, w] of [['gate', 0, -17 + DZ, Math.PI, 3.4], ['hall', 0, -26 + DZ, Math.PI, 3], ['side', 7, -39 + DZ, Math.PI / 2, 2.4]]) {
    const R = rig(k, 1, C), p = R.p, sx = Math.sin(yaw), cz = Math.cos(yaw), v = P.RUN * RIDES[k].speed; let you = 0, deep = 0, part = 0, broad = 0; Object.assign(p, { x: x - sx * 3, y: F0, z: z - cz * 3, yaw }); R.step(50); p.vx = sx * v; p.vz = cz * v;
    for (let i = 0; i < 6 / v / DT; i++) { R.step(1); if (i % 3) continue; const l = C.near(p.x, p.z).filter(s => s.wall && s.kind === 'box'), S = skin(R.b).out; let n = 0; for (const q of S) { let d = 0; for (const s of l) d = Math.max(d, IN(q, s)); if (d > 0.02) n++; deep = Math.max(deep, d); } part = Math.max(part, n / S.length); for (const b of Object.values(R.c.bones)) for (const s of l) you = Math.max(you, IN(here(b), s)); const u = S.map(q => Math.abs(sx) > 0.5 ? q.z - p.z : q.x - p.x).filter(d => Math.abs(d) < 3); broad = Math.max(broad, Math.max(...u) - Math.min(...u)); }
    table.push({ k, name, door: w, broad: +broad.toFixed(2), you: +you.toFixed(2), deep: +deep.toFixed(2), part: +part.toFixed(3) }); if (you > 0) bad.push(`${k} ${name}: you are in the wall, ${you.toFixed(2)}`); if (part > 0) bad.push(`${k} ${name}: ${(part * 100).toFixed(1)}% of it in the wall, ${broad.toFixed(2)} wide`); R.done();
  } if (SHOW) console.table(table.filter(r => r.part > 0)); assert.deepEqual(bad, []);
});

test('wide wings: open in the field, folded beside a wall and open again behind it, softly, never into you, and the animal keeps its size', () => {
  const wide = ALL.filter(k => seatOf(k).fold), C = castle(), bad = []; assert.deepEqual(wide.sort(), ['oeli', 'sleet', 'theepo', 'vliero', 'zijdra']);
  const half = R => Math.max(...skin(R.b).out.map(q => Math.abs(q.z - R.p.z)));
  for (const k of wide) {
    const R = rig(k, 1, C), p = R.p, v = P.RUN * RIDES[k].speed, x = 7, z = -39 + C.plan.Z0 + 17; Object.assign(p, { x: x - 3.4, y: C.plan.F0, z, yaw: Math.PI / 2 }); R.step(60); const size = R.b.size; let was = R.ride.go.wings.k, jump = 0, most = 0, body = '', deep = 0, slim = 9; p.vx = v;
    R.step(Math.round(6.8 / v / DT), i => { const f = R.ride.go.wings.k; jump = Math.max(jump, Math.abs(f - was)); was = f; most = Math.max(most, f); if (i % 4 === 0) { const m = measure(R); deep = Math.max(deep, m.deep); body ||= m.body.join(); if (f > 0.95) slim = Math.min(slim, half(R)); } });
    if (most < 0.95) bad.push(`${k} folds only ${most.toFixed(2)}`); if (jump > 0.13) bad.push(`${k} folds with a jerk, ${jump.toFixed(2)} in a picture`); if (body || deep > LIMIT.deep) bad.push(`${k} folded: ${body} ${deep.toFixed(2)} in you`); if (slim > 1.15) bad.push(`${k} is still ${slim.toFixed(2)} to a side`); if (R.b.size !== size) bad.push(k + ' changed its size');
    Object.assign(p, { vx: 0, yaw: -Math.PI / 2 }); R.step(20); p.vx = -v; R.step(Math.round(6.8 / v / DT)); p.vx = 0; was = R.ride.go.wings.k; jump = 0; R.step(100, () => { const f = R.ride.go.wings.k; jump = Math.max(jump, Math.abs(f - was)); was = f; }); if (was > 0.02) bad.push(`${k} back in the hall is still ${was.toFixed(2)} folded`); if (jump > 0.13) bad.push(`${k} opens with a jerk`); R.done();
    const F = rig(k); F.step(60); assert.equal(F.ride.go.wings.k, 0, k + ' in the field'); F.done();
  } assert.deepEqual(bad, []);
});

test('astride your legs hang down on everybody: arms, wings and a cape are no back', () => {
  const bad = []; for (const k of ALL.filter(k => seatOf(k).sit === 'astride')) { const R = rig(k); for (const v of [0, 8]) { R.p.vz = v; R.step(75); for (const n of ['l', 'r']) { const a = here(R.c.bones['thigh_' + n]), d = here(R.c.bones['shin_' + n]).sub(a).normalize().y; if (d > -0.2) bad.push(`${k} ${v} ${n}: ${d.toFixed(2)}`); } } const m = measure(R); if (m.deep > LIMIT.deep) bad.push(`${k} ${m.where} ${m.deep.toFixed(2)}`); R.done(); } assert.deepEqual(bad, []);
});

test('the head of Inkra, Vonkel, Lumi and Oeli stays under your face, standing and running', () => {
  const bad = []; for (const k of ['inkra', 'vonkel', 'lumi', 'oeli']) { const R = rig(k); for (const v of [0, 9]) { R.p.vz = v; R.step(75); const l = []; for (let i = 0; i < 11; i++) { R.step(16); const h = here(R.c.bones.head); l.push(Math.max(-9, ...skin(R.b).out.filter(q => q.z > h.z + 0.05 && Math.abs(q.x - h.x) < 0.09).map(q => q.y)) - h.y); } const top = l.sort((a, b) => a - b)[5]; /* the middle one: now and then it looks up or round */ if (process.env.TOP) console.log(k, v, l.map(q => q.toFixed(2)).join(' ')); if (top > 0.1) bad.push(`${k} ${v}: ${top.toFixed(2)} over your chin`); } R.done(); } assert.deepEqual(bad, []);
});
test('no foot in the shell of Dakko and Mosso, no shin in the fur of Trommo while it stands', () => {
  const bad = []; for (const [k, names] of [['dakko', ['foot_l', 'foot_r']], ['mosso', ['foot_l', 'foot_r']], ['trommo', ['shin_l', 'shin_r', 'foot_l', 'foot_r']]]) { const R = rig(k); R.step(75); const s = skin(R.b); for (const n of names) if (inside(s, here(R.c.bones[n]))) bad.push(`${k} ${n}`); R.done(); } assert.deepEqual(bad, []);
});
const touch = (R, r, names) => { const l = names.map(n => here(R.c.bones[n])); return skin(R.b).out.filter(q => l.some(h => h.distanceTo(q) < r)).length; }; // r: how thick you are there
test('the flower of Lotil opens behind your back, not through it', () => {
  const L = rig('lotil'); L.step(75); const flower = touch(L, 0.095, ['spine', 'chest']); L.done(); assert.ok(flower < 4, flower + ' points of it in your trunk');
});
test('the neck of Theepo stays out of your face in a jump', () => {
  const T_ = rig('theepo'), { p } = T_; p.vz = 11; T_.step(80); p.vy = 10.3; p.ground = null; let most = 0; for (let i = 0; i < 6; i++) { T_.step(4, () => { p.vy -= 27 * DT; }); most = Math.max(most, touch(T_, 0.1, ['neck', 'head'])); } T_.done(); assert.ok(most < 4, most + ' points of its neck in your face');
});
test('who sits in a long dress: it lies on the thighs, narrow, and falls over the knees; it does not stand there as a box', () => {
  const s = readFileSync(new URL('../../web/sky/people.js', import.meta.url), 'utf8'), G = new Function('return ' + s.match(/GATHER = (\{.*?\} \});/)[1])(), lap = new Function('return ' + s.match(/LAP = (\{.*?\} \})/)[1])(); assert.match(s, /createLap\(by, LAP\[who\]\)/); assert.match(s, /c\.lap\.set\(/);
  for (const k of ['x_k0', 'x_k1', 'x_k5', 'x_m0', 'x_m1', 'x_m5']) assert.ok(G.masker[k].length === 3 && G.masker[k][1] <= 0.8, k + ': the robe of the Mask King ends on his thighs and is no box');
  const { root, bones: B } = figure(1), ring = 6, bone = (k, up, x, y, z) => { const b = B[k] = new T.Bone(); b.position.set(x, y, z); B[up].add(b); }; for (let i = 0; i < ring; i++) { const a = i * Math.PI / 3, x = Math.sin(a), z = Math.cos(a); bone('x_k' + i, 'hips', 0.1 * x, 0.05, 0.08 * z); bone('x_m' + i, 'x_k' + i, 0.06 * x, -0.435, 0.05 * z); } // as in the dress of Asami
  const L = createLap(B, lap.asami), at = (k, y = 0) => { root.updateMatrixWorld(true); return V().set(0, y, 0).applyMatrix4(B[k].matrixWorld); }, was = [...Array(ring).keys()].map(i => at('x_m' + i));
  const pose = (thigh, out, shin) => { for (const [n, q] of [['l', 1], ['r', -1]]) { B['thigh_' + n].rotation.set(thigh, 0, out * q); B['shin_' + n].rotation.set(shin, 0, 0); } L.set(thigh ? 1 : 0); };
  for (const [name, a, b, c] of [['on a seat', -1.45, 0, 1.45], ['knees a little apart', -1.3, 0.35, 1.2], ['cross-legged', -1.35, 0.9, 2.2]]) { pose(a, b, c);
    for (let i = 0; i < ring; i++) { const m = at('x_m' + i), knees = ['l', 'r'].map(n => at('shin_' + n)), near = i % 3 ? knees[i < 3 ? 0 : 1] : knees[0].clone().lerp(knees[1], 0.5); assert.ok(m.distanceTo(near) < 0.12, `${name}: panel ${i} is ${(m.distanceTo(near) * 100).toFixed(0)} cm from the knee`); }
    if (name !== 'cross-legged') for (let i = 0; i < ring; i++) assert.ok(at('x_m' + i).y - at('x_m' + i, -0.15).y > 0.12, `${name}: panel ${i} falls`); }
  pose(0, 0, 0); was.forEach((v, i) => assert.ok(at('x_m' + i).distanceTo(v) < 1e-6, 'standing nothing changes'));
});
test('people see who rides Snippo and Bambas: from the front your face is not behind the mane or the ears', () => {
  const bad = []; for (const k of ['snippo', 'bambas']) { const R = rig(k), { p } = R; for (const v of [0, P.RUN * RIDES[k].speed]) { p.vz = v; R.step(75); let free = 0, all = 0; for (let i = 0; i < 6; i++) { R.step(7); const S = skin(R.b), h = here(R.c.bones.head), e = V().set(p.x + 0.43, h.y - 0.05, p.z + 3.57);
    for (const dx of [-0.09, 0, 0.09]) for (const dy of [0.03, 0.11, 0.19]) { const d = V().set(h.x + dx, h.y + dy, h.z + 0.1).sub(e), far = d.length(), ray = new T.Ray(e, d.normalize()); let open = true; for (let j = 0; j < S.index.length && open; j += 3) { const q = ray.intersectTriangle(S.out[S.index[j]], S.out[S.index[j + 1]], S.out[S.index[j + 2]], false, hit); if (q && q.distanceTo(e) < far - 0.02) open = false; } all++; if (open) free++; } }
    if (free / all < 0.7) bad.push(`${k} ${v.toFixed(0)} m/s: ${Math.round(free / all * 100)}% to be seen`); } R.done(); } assert.deepEqual(bad, []);
});
test('Kwaki stays on the ground, running straight, in a bend and over the hills: no toe, no leg and no belly goes through it', () => {
  const bad = [], land = castle(); for (const [name, om, C] of [['straight', 0], ['bend', 2.2], ['hills', 0, land]]) { const R = rig('kwaki', 1, ...(C ? [C] : [])), { p } = R, run = P.RUN * RIDES.kwaki.speed, floor = (x, z) => C ? floorAt(C, x, z, p.y + 0.6) : 0; if (C) { p.x = -6; p.z = -8; p.y = 1; p.yaw = Math.PI / 2; } const go = () => { p.yaw += DT * om; p.vx = Math.sin(p.yaw) * run; p.vz = Math.cos(p.yaw) * run; p.y = floor(p.x, p.z); }; let low = 0;
    go(); R.step(60, go); for (let i = 0; i < 24; i++) { R.step(3, go); for (const v of skin(R.b).out) if (v.y < p.y + 0.35) { const y = floor(v.x, v.z); if (Math.abs(y - p.y) < 0.6) low = Math.min(low, v.y - y); } } if (process.env.TOP) console.log(name, low.toFixed(3)); if (low < -0.09) bad.push(`${name}: ${(low * 100).toFixed(0)} cm`); R.done(); } assert.deepEqual(bad, []);
});
