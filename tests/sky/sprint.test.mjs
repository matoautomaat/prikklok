// The sprint of an open world (C.roam): by itself after a second straight on, softly in and out, and never where it hurts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createKit } from '../../web/sky/kit.js';
import { createRace, newRunner, DT, P } from '../../web/sky/sim.js';
import { makeCourse } from '../../web/sky/places/isles.js';

function field(roam = true, slope = 0) {
  const K = createKit({ seed: 3, level: 2 }), g = K.land({ x: 0, y: 0, z: 0, blobs: [[0, 0, 400]], h: 200 }); if (slope) g.top = (x, z) => slope * z;
  K.checkpoint({ x: 0, y: 0, z: 0, hx: 3, hz: 3 }); K.seal({ finish: { x: 0, y: 1e9, z: -900 }, sea: () => -300, wide: 900 }); if (roam) K.C.roam = true; return play(K.C);
}
function play(C, x = 0, y = 0, z = 0) {
  const p = newRunner('me'), W = createRace({ course: C, level: 1, runners: [p], countdown: 0 }); W.clock = 0; Object.assign(p, { x, y: y + 0.01, z }); const v = [], r = { C, W, p, v, get now() { return Math.hypot(p.vx, p.vz); }, go(s, f) { for (let n = 0; n < Math.round(s / DT); n++) { W.step({ me: { x: 0, z: 0, ...f(n * DT) } }); W.ev.length = 0; v.push(r.now); } return r; } }; return r;
}
const ahead = () => ({ z: 1 }), jerk = v => { let m = 0; for (let i = 12; i < v.length; i++) m = Math.max(m, Math.abs(v[i] - v[i - 1])); return m / DT; };

test('without C.roam nothing is different: 7 m/s for ever', () => { const r = field(false).go(8, ahead); assert.ok(Math.max(...r.v) < P.RUN + 0.01); assert.equal(r.p.rush, 0); });
test('after a second straight on it comes by itself, softly, to 9.6 and never more', () => {
  const r = field().go(1, ahead); assert.ok(r.now < 7.02, `after 1 s ${r.now}`); r.go(1.3, ahead); assert.ok(r.now > 9.55, `after 2.3 s ${r.now}`); r.go(5, ahead); assert.ok(Math.max(...r.v) < P.FAST + 0.01); assert.ok(jerk(r.v) < 5.5, `${jerk(r.v).toFixed(1)} m/s2`);
});
test('half a stick walks, a wobbling thumb still sprints', () => {
  const a = field().go(4, () => ({ z: 0.6 })); assert.ok(a.now < 4.3); const b = field().go(4, t => ({ x: Math.sin(t * 9) * 0.2, z: 0.98 })); assert.ok(b.now > 9.4, String(b.now));
});
test('a wide bend keeps it, a sharp turn gives it back without a jolt', () => {
  const a = field().go(3, ahead).go(5, t => ({ x: Math.sin(t * 0.8), z: Math.cos(t * 0.8) })); assert.ok(a.now > 9.5, `bend ${a.now}`);
  const b = field().go(3, ahead); b.v.length = 0; b.go(0.85, () => ({ x: 1 })); assert.ok(b.now < 7.05, `turn ${b.now}`); assert.ok(jerk(b.v) < 70);
});
test('a jump takes the speed along, and it is still there after the landing', () => { const r = field().go(3, ahead).go(1.2, t => ({ z: 1, jump: t < 0.3 })); assert.ok(r.p.ground && r.now > 9.5, String(r.now)); });
test('a stop is soft and short', () => {
  for (const [s, most] of [[0.8, 0.75], [3, 1.15]]) { const r = field().go(s, ahead), z = r.p.z; r.v.length = 0; r.go(0.5, () => ({})); assert.equal(r.now, 0); assert.ok(r.p.z - z < most, `${(r.p.z - z).toFixed(2)} m`); let last = 0; for (const v of r.v) if (v > 0) last = v; assert.ok(last < 0.35, `the last step from ${last.toFixed(2)}`); }
});
test('a short tap is a small hop, a long press a high jump, and the cut has no kink', () => {
  const high = s => { const r = field(); r.go(0.2, () => ({})); let y = 0, last = 0, kink = 0; for (let n = 0; n < 60; n++) { last = r.p.vy; r.go(DT, () => ({ jump: n * DT < s })); y = Math.max(y, r.p.y); if (n > 1 && !r.p.ground) kink = Math.max(kink, last - r.p.vy); } return [y, kink]; };
  const [low, k] = high(0.05), [top] = high(0.5); assert.ok(low > 0.5 && low < 1.15, `hop ${low}`); assert.ok(top > 1.9, `jump ${top}`); assert.ok(k < 2.4, `kink ${k}`);
});
test('up a steep hill you keep your running speed, on a gentle one the sprint', () => {
  const a = field(true, 0.1).go(4, ahead); assert.ok(a.now > 9.5); const b = field(true, 0.55).go(4, ahead); assert.ok(b.now < 7.05); const c = field(true, -0.5).go(4, ahead); assert.ok(c.now > 9.5 && c.p.ground, 'down');
});
test('off while somebody asks for it, and softly back to running', () => {
  const r = field().go(3, ahead); r.W.steady.add('fight'); r.v.length = 0; r.go(1, ahead); assert.ok(r.now < 7.02); assert.ok(jerk(r.v) < 12, String(jerk(r.v))); r.go(2, ahead); assert.ok(r.now < 7.02); r.W.steady.delete('fight'); r.go(2.2, ahead); assert.ok(r.now > 9.5);
});
test('on the isles: never within 15 m of a run, and faster on the road to the restaurant', () => {
  const C = makeCourse({ level: 2 }); C.roam = true; const runs = C.trials.filter(q => q.kind === 'run'); assert.equal(runs.length, 6);
  for (const q of runs) { const s = q.start, r = play(C, s.x, s.y, s.z), at = q.pts[0], l = Math.hypot(at.x - s.x, at.z - s.z); r.go(2.5, () => ({ x: (at.x - s.x) / l, z: (at.z - s.z) / l })); assert.equal(r.p.rush, 0, q.id); }
  const time = roam => { C.roam = roam; const r = play(C, 1, 2.2, 12), t = C.trails.find(q => q.from === 'camp' && q.to === 'resto'), way = [[1, 22], ...t.pts.map(q => [q[0], q[2]])]; let k = 0, s = 0; while (k < way.length && s < 60) { const dx = way[k][0] - r.p.x, dz = way[k][1] - r.p.z, l = Math.hypot(dx, dz); if (l < 1.2) { k++; continue; } r.go(DT, () => ({ x: dx / l, z: dz / l })); s += DT; assert.equal(r.p.falls, 0); } return s; };
  const a = time(false), b = time(true); assert.ok(b < a - 0.5 && b < 20, `${a.toFixed(1)} s, now ${b.toFixed(1)} s`);
});
test('the camera follows a sprint as calmly as a run: no jolt, you stay in the middle, a little wider', async () => {
  const { createCamera } = await import('../../web/sky/camera.js'), THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js');
  const film = (roam, aspect) => {
    const r = field(roam), p = r.p, lens = new THREE.PerspectiveCamera(50, aspect, 0.1, 500), cam = createCamera(lens), v = new THREE.Vector3(), eye = []; r.C.open = true; cam.yaw = 0; cam.follow(p, DT, { C: r.C, snap: true }); const o = { jolt: 0, x: 0, swing: 0, fov: 0 };
    for (const [s, a, b, jump] of [[4, 0, 1], [3, 0.5, 0.86], [1.5, -1, 0], [3, 0, 1], [1, 0, 1, true], [1.5, 0, 0]]) for (let n = 0; n < s / DT; n++) { // the stick as you hold it: against the picture
      const c = Math.cos(cam.yaw), d = Math.sin(cam.yaw), was = cam.yaw; r.go(DT, () => ({ x: d * b - c * a, z: c * b + d * a, jump: jump && n < 15 })); cam.follow(p, DT, { C: r.C }); lens.updateMatrixWorld(true);
      eye.push(lens.position.clone()); const m = eye.length; if (m > 3) o.jolt = Math.max(o.jolt, eye[m - 1].clone().add(eye[m - 3]).addScaledVector(eye[m - 2], -2).length() / DT / DT); o.swing = Math.max(o.swing, Math.abs(cam.yaw - was) / DT % 6.28); o.x = Math.max(o.x, Math.abs(v.set(p.x, p.y + 1, p.z).project(lens).x)); o.fov = Math.max(o.fov, lens.fov);
    } return o;
  };
  for (const aspect of [0.46, 1.78]) { const a = film(false, aspect), b = film(true, aspect); assert.ok(b.jolt < a.jolt * 1.05, `${b.jolt} was ${a.jolt}`); assert.ok(b.x < Math.max(0.2, a.x + 0.03), `${b.x} was ${a.x}`); assert.ok(b.swing < 1); assert.ok(b.fov > a.fov + 1 && b.fov < a.fov + 4); }
});
