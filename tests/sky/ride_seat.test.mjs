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
import { P } from '../../web/sky/sim.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
globalThis.document = { createElement: () => ({ remove() {} }), head: { append() {} } };
const { createBeasts } = await import('../../web/sky/echo/beasts.js'), { createRide } = await import('../../web/sky/echo/ride.js');
function toon() { const m = new T.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = toon; return m; }
const beasts = await createBeasts({ toon, tier: 'low' }), camera = new T.PerspectiveCamera(54, 2, 0.1, 500), DT = 1 / 60, ALL = SPECIES.map(s => s.id), SHOW = process.argv.includes('--show');
await Promise.all(ALL.map(k => beasts.load(k)));

// a figure, long or short: size 1 is the usual one
const PARTS = { hips: [null, 0, 0.505, -0.06], spine: ['hips', 0, 0.08, 0], chest: ['spine', 0, 0.12, 0], neck: ['chest', 0, 0.16, 0], head: ['neck', 0, 0.07, 0] };
for (const [n, s] of [['l', 1], ['r', -1]]) Object.assign(PARTS, { ['thigh_' + n]: ['hips', 0.078 * s, -0.02, 0], ['shin_' + n]: ['thigh_' + n, 0.006 * s, -0.387, 0.01], ['foot_' + n]: ['shin_' + n, 0.004 * s, -0.372, -0.028], ['shoulder_' + n]: ['chest', 0.03 * s, 0.13, 0], ['upperarm_' + n]: ['shoulder_' + n, 0.102 * s, -0.005, -0.004], ['forearm_' + n]: ['upperarm_' + n, 0.143 * s, -0.17, 0], ['hand_' + n]: ['forearm_' + n, 0.131 * s, -0.156, 0] });
function figure(size) { const root = new T.Group(), bones = {}; root.rotation.order = 'YXZ'; for (const [n, [up, x, y, z]] of Object.entries(PARTS)) { const b = bones[n] = new T.Bone(); b.position.set(x * size, y * size, z * size); (up ? bones[up] : root).add(b); } return { root, bones, who: 'f' + size, umb: new T.Object3D() }; }
function rig(species, size = 1) {
  const scene = new T.Scene(), stage = lastStage(species), b = beasts.make(species, stage), c = figure(size), p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, ground: {}, glide: false, flip: 0 }, X = {}, cr = { id: 'c1', species, stage }; scene.add(b.root, c.root);
  const ride = createRide({ store: { state: { creatures: [cr], team: { walk: ['c1'] } } }, p, X, C: { near: () => FLAT }, pack: () => ({ at: () => b, ride: () => true }) }); let t = 0; const at = {};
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
