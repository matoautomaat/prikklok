// THE DREAM CLIMB (echo/rose/dream*.js): someone made of the real rules climbs it from its first garden to the last door with one ordinary jump at a time,
// at any moment of the clock; what moves is only a function of that clock; and the land is as it was when the dream is over.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/haunt.js';
import { createRace, newRunner, DT } from '../../web/sky/sim.js';
import { layout, hang, moveOf, spinOf, doorOf, FROM, FLOOR, SONG, TEXTS } from '../../web/sky/echo/rose/dream_plan.js';
import { PLACES } from '../../web/sky/echo/rose/places.js';
import { put } from '../../web/sky/echo/rose/dream_paint.js';
import { TUNES } from '../../web/sky/echo/music.js';
import { climber } from '../../web/sky/echo/rose/dream_climber.js';

const world = () => { const C = makeCourse({ level: 2 }), P = layout(); return { C, P, H: hang(C, P) }; };
function climb(t0, o = {}) {
  const { C, P, H } = world(), p = newRunner('me', {}), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.clock = 0; W.t = t0; p.x = P[0].x; p.z = P[0].z; p.y = P[0].y;
  for (const l of H.of) for (const s of l) if (s.dream != null && s.part === 'leaf') s.gone = true;
  const go = climber(P, H.of, o), inp = { x: 0, z: 0, jump: false, slide: false, use: false }; let n = 0, jumps = 0, second = 0, top = -1, t = 0;
  while (t < 300 && top < P.length - 1) { go(p, W.t, inp); W.step({ me: inp }); for (const e of W.ev) { if (e.type === 'jump') jumps++; if (e.type === 'jump2') second++; } W.ev.length = 0; const q = P.findIndex((_, i) => H.of[i][0] === p.ground); if (q > top) { assert.ok(q <= top + 2, `from ${top} at once to ${q}`); top = q; } if (p.y < P[Math.max(0, top)].low - 5) return { fell: top, t, W }; t += DT; n++; }
  return { top, t, jumps, second, W, H, C, P };
}
test('from the first garden to the last door with single jumps, whenever you come', () => {
  for (const t0 of [0, 3.1, 7.7, 101.3, 640.9, 1200.5]) { const r = climb(t0); assert.equal(r.fell, undefined, `from ${t0}: fell after piece ${r.fell}`); assert.equal(r.top, r.P.length - 1, `from ${t0}: stopped at ${r.top}`); assert.equal(r.second, 0, 'a second jump is never needed'); assert.ok(r.t > 40 && r.t < 150, `${r.t.toFixed(0)} s without looking round`); }
});
test('somebody who jumps early, late or a little beside it gets there too', () => { let ok = 0; for (let i = 0; i < 8; i++) { const r = climb(i * 13.7, { sloppy: i + 1 }); if (r.top === r.P.length - 1) ok++; } assert.ok(ok >= 6, `${ok} of 8`); });
test('every place is a function of the clock alone', () => {
  const A = layout(0), B = layout(0), o = {}, u = {}; for (let i = 0; i < A.length; i++) { assert.deepEqual({ ...A[i] }, { ...B[i] }); const f = moveOf(A[i]), g = moveOf(B[i]); if (!f) continue; for (const t of [0, 5.5, 1439.9]) { Object.assign(o, { x: 0, y: 0, z: 0 }); Object.assign(u, o); f(t + 7, u); Object.assign(u, { x: 0, y: 0, z: 0 }); f(t, o); g(t, u); assert.deepEqual(o, u); } assert.ok(Math.abs(1440 / A[i].period % 1) < 1e-9, 'the clock of the isles starts again after 1440 s'); }
  for (const q of A) if (spinOf(q)) assert.ok(Math.abs(1440 / q.turn % 1) < 1e-9);
});
test('no trunk, wall or roof stands in the way, and nothing hangs low over a piece', () => {
  const C = makeCourse({ level: 2 }), P = layout(); for (const q of P) for (const s of C.solids) { if (s.kind === 'land' || q.last && s.r === FLOOR.r && s.y === FLOOR.y || s.y < q.low - .8 || s.y - s.h > q.y + 3.2) continue; const d = Math.hypot(s.x - q.x, s.z - q.z), e = s.kind === 'cyl' ? s.r : Math.hypot(s.hx, s.hz); if (d < Math.max(q.hx, q.hz) + e) { const dx = Math.max(0, Math.abs(s.x - q.x) - (s.hx ?? s.r)), dz = Math.max(0, Math.abs(s.z - q.z) - (s.hz ?? s.r)); assert.ok(Math.hypot(dx, dz) > Math.max(q.hx, q.hz), `${q.i} ${q.kind} at ${q.x.toFixed(1)}, ${q.z.toFixed(1)} meets ${s.name || s.look}`); } }
  for (const a of P) for (const b of P) if (b.i > a.i + 1 && Math.hypot(a.x - b.x, a.z - b.z) < Math.max(a.hx, a.hz) + Math.max(b.hx, b.hz) && b.y > a.y) assert.ok(b.y - a.y > 6, `${b.i} hangs over ${a.i}`);
  for (const q of P) if (!q.last && Math.hypot(q.x - FLOOR.x, q.z - FLOOR.z) < FLOOR.r + 4) assert.ok(FLOOR.y - 3.4 - q.y > 6, `${q.i} hangs too close under the floor at the top`);
});
test('when the dream is over the land is as it was', () => {
  const { C, H } = world(), n = C.solids.length, m = C.movers.length; H.away(); const D = makeCourse({ level: 2 }); assert.equal(C.solids.length, D.solids.length); assert.equal(C.movers.length, D.movers.length); assert.ok(n > D.solids.length && m > D.movers.length); assert.ok(!C.near(FROM.x, FROM.z).some(s => s.name === 'dream'));
});
test('a rest at least every seven pieces, a note for each, words in English and Chinese', () => {
  const P = layout(0); let run = 0; for (const q of P) { run = q.kind === 'garden' ? 0 : run + 1; assert.ok(run <= 6, `${q.i}`); } assert.equal(SONG.length, P.length); for (const [k, v] of Object.entries(TEXTS)) assert.ok(v.length === 2 && /[a-z]/.test(v[0]) && /[\u4e00-\u9fff]/.test(v[1]), k);
  const q = P.at(-1), d = doorOf(q); assert.ok(q.last && Math.hypot(d.x - q.x, d.z - q.z) < q.r); assert.ok(q.y > 25);
});
test('it begins and ends where the story says', () => {
  const P = layout(), f = P[0], e = P.at(-1), d = doorOf(e), a = PLACES.arena; assert.deepEqual([FLOOR.x, FLOOR.y, FLOOR.z, FLOOR.r], [a.x, a.y, a.z, a.r]); assert.ok(Math.hypot(f.x - PLACES.foot.x, f.z - PLACES.foot.z) < .1 && Math.abs(f.y - PLACES.foot.y) < .01);
  assert.ok(Math.abs(e.y - a.y) < .01, 'one floor'); const k = Math.hypot(d.x - a.x, d.z - a.z), l = Math.hypot(e.x - a.x, e.z - a.z); assert.ok(l < a.r + e.r - .5 && k > a.r + .5, 'the garden touches the floor, the door stands before it'); assert.ok(Math.abs(Math.sin(d.h) * (a.x - d.x) + Math.cos(d.h) * (a.z - d.z) - k) < .01, 'the door looks to the middle');
});
test('a friend climbs and you do not: the same pieces carry you too, who falls comes back, nothing is counted or remembered', async () => {
  const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { create } = await import('../../web/sky/echo/rose/dream.js'), C = makeCourse({ level: 2 }), n0 = C.solids.length, p = newRunner('me', {}), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), hops = []; W.clock = 0;
  const look = { toon: () => new THREE.MeshBasicMaterial(), tint() {} }, w = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), look }, X = { w, look, C, W, p, parts: {}, t: Object.assign(k => k, { add() {} }), ui: { say() {} }, cam: { yaw: 0, hands: 0 } }, N = create({ X, C, w, look, me: p, places: PLACES, low: true, fight: () => false, ground: () => 0, hop: q => hops.push(q) }), D = N.climb, P = D.plan, idle = { x: 0, z: 0, jump: false };
  X.parts.rose = { stop: () => N.stop() }; const run = n => { for (let i = 0; i < n; i++) { W.step({ me: idle }); W.ev.length = 0; N.update(DT); N.late(DT); } }, put = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.ground = null; run(1); };
  let up = true; put(0, 1, 0); N.guest(() => up); run(400); assert.ok(D.on, 'it waits for you'); assert.equal(D.group.visible, false, 'from the ground nothing of it is drawn'); assert.equal(hops.length, 0, 'nobody is moved');
  for (const k of [0, 9, P.findIndex(q => q.door) + 2]) { put(P[k].x, P[k].y + .1, P[k].z); run(20); assert.equal(p.ground?.dream, k, 'piece ' + k); } assert.equal(D.group.visible, true);
  N.stop(); N.guest(() => up); const q = P[11], sway = D.solids[11][0]; put(sway.cx, q.y + .1, sway.cz); run(20); assert.equal(p.ground, sway); p.x += Math.cos(q.h) * 3.4; p.z -= Math.sin(q.h) * 3.4; p.ground = null; run(240); assert.ok(Math.hypot(p.x - P[10].x, p.z - P[10].z) < 1, 'set down on one that sways: back on the one before it');
  put(0, 74.1, -100); run(200); assert.ok(!D.solids[5][0].gone, 'your friend may still be on the way'); assert.deepEqual(mem, {}, 'not your own climb'); put(0, 1, 0); run(200); assert.ok(D.on); up = false; run(5); assert.ok(!D.on); N.dispose(); assert.equal(C.solids.length, n0);
  const M = create({ X, C, w, look, me: p, places: PLACES, low: true, fight: () => false, ground: () => 0, hop: o => hops.push(o) }); up = true; M.guest(() => up); let won = 0; M.start(() => ++won); assert.ok(M.climb.on && !M.guest_, 'your own climb goes first'); put(0, 74.1, -100); run(0); for (let i = 0; i < 60; i++) { W.step({ me: idle }); M.update(DT); } assert.equal(won, 1); M.dispose();
});
test('who falls is back on the last piece that stood still, both doors open by themselves, and at the top it is done once', async () => {
  const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { create } = await import('../../web/sky/echo/rose/dream.js'), C = makeCourse({ level: 2 }), n0 = C.solids.length, p = newRunner('me', {}), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), said = [], hops = []; W.clock = 0;
  const tint = [], look = { toon: () => new THREE.MeshBasicMaterial(), tint: k => tint.push(k) }, w = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), look }, X = { w, look, C, W, p, parts: {}, t: Object.assign(k => k, { add() {} }), ui: { say: k => said.push(k) }, cam: { yaw: 0, hands: 0 } }, N = create({ X, C, w, look, me: p, places: PLACES, low: true, fight: () => false, ground: () => 0, hop: q => hops.push(q) }), D = N.climb, P = D.plan, idle = { x: 0, z: 0, jump: false };
  X.parts.rose = { stop: () => N.stop() }; const run = n => { for (let i = 0; i < n; i++) { W.step({ me: idle }); W.ev.length = 0; N.update(DT); N.late(DT); } }, put = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.ground = null; run(1); };
  assert.equal(C.solids.length, n0, 'the land has the floor at the top already: never two in one place'); assert.ok(C.solids.includes(N.climb.floor)); let won = 0; put(P[0].x, P[0].y + .1, P[0].z); let left = 0; N.start(() => won++, () => left++); assert.equal(hops.length, 1); assert.ok(D.on); run(20); assert.equal(D.at, 0); assert.equal(tint.at(-1), 'moon'); assert.ok(w.dreaming.text); for (const k of [8, 9, 10]) { put(P[k].x, P[k].y + .1, P[k].z); run(20); assert.equal(D.at, k); }
  const q = P[11], c = P[10], sway = D.solids[11][0]; put(sway.cx, q.y + .1, sway.cz); run(20); assert.equal(p.ground, sway); assert.equal(D.at, 10, 'one that sways is no place to come back to');
  p.x += Math.cos(q.h) * 3.4; p.z -= Math.sin(q.h) * 3.4; p.ground = null; run(240); assert.ok(Math.hypot(p.x - c.x, p.z - c.z) < 1 && Math.abs(p.y - c.y) < .1, `back at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`); assert.equal(D.at, 10);
  run(400); assert.equal(N.near, null, 'the button to wake up is for the gardens'); put(P[13].x, P[13].y + .1, P[13].z); run(400); assert.equal(N.near?.id, 'dream.wake'); N.near.use(); assert.ok(!D.on && left === 1 && hops.length === 2 && Math.hypot(hops[1].x - PLACES.bed.x, hops[1].z - PLACES.bed.z) < 3); N.start(() => won++);
  put(P[0].x, P[0].y + .1, P[0].z); run(60); assert.equal(N.near?.id, 'dream.up', 'it still knows how far you were');
  const h = P.find(q => q.door), late = D.solids[h.i + 1][0], leaf = D.solids[h.i].find(s => s.part === 'leaf'); assert.ok(late.gone && !leaf.gone); put(h.x + Math.sin(h.h), h.y + .1, h.z + Math.cos(h.h)); run(20); assert.ok(!late.gone && leaf.gone); assert.ok(said.includes('dream.half'));
  const l = P.at(-1), d = D.door, last = D.solids[l.i].find(s => s.part === 'last'); put(l.x, l.y + .1, l.z - .5); run(5); assert.ok(!last.gone); put(d.x - Math.sin(d.h) * 1.5, d.y + .1, d.z - Math.cos(d.h) * 1.5); run(120); assert.ok(last.gone); assert.equal(won, 0);
  put(0, 74.1, -100); run(30); assert.equal(p.ground, D.floor); run(60); assert.equal(won, 1, 'once'); assert.ok(D.solids[5][0].gone, 'the way behind you is gone'); put(18.5, 73, -112); run(300); assert.ok(p.ground === D.floor && Math.hypot(p.x, p.z + 112) < 15, 'who walks off the edge is back on the floor');
  N.stop(); run(60); assert.equal(p.ground, D.floor, 'the floor stays'); put(0, 1, 0); run(120); assert.equal(tint.at(-1), null); assert.equal(w.dreaming, null); N.dispose(); assert.equal(C.solids.length, n0); assert.ok(!w.scene.children.length);
});

test('the signs of the one nobody speaks of: only after the door halfway, and one false note near the last door', async () => {
  const P = layout(), half = P.findIndex(q => q.door), odd = P.filter(q => q.thirteen || q.guest); assert.deepEqual(odd.map(q => q.kind), ['clock', 'bed']); for (const q of odd) assert.ok(q.i > half);
  const SH = await import('../../web/sky/echo/rose/dream_shapes.js'), { g } = SH.thread(P), at = g.attributes.at.array, pos = g.attributes.position.array, red = P.map(() => 0); let n = 0;
  for (let i = 0; i < at.length; i++) if (at[i] < -15) { n++; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], q = P.find(q => Math.hypot(q.x - x, q.z - z) < Math.hypot(q.hx, q.hz) + .6 && y >= q.low - .1 && y < q.y + 14); assert.ok(q && q.i > half, 'no red thread before the door'); red[q.i]++; } assert.ok(n > 40);
  const notes = []; TUNES.note((what, midi) => notes.push(midi), 60, { n: 7, on: 'bl' }); TUNES.note((what, midi) => notes.push(midi), 60, { n: 7, on: 'bl', off: -1 }); assert.equal(notes[0] - notes[1], 1);
});
test('the painted pieces: every point lies on the sheet, and all of them together stay small', async () => {
  const SH = await import('../../web/sky/echo/rose/dream_shapes.js'), P = layout(); let tri = 0; for (const c of ['dial', 'hat', 'white']) for (const u of [-1, 0, .5, 2]) { const [x, y] = put(c, u, u); assert.ok(x > 0 && x < 1 && y > 0 && y < 1); }
  const all = [...P.map(q => SH[q.kind](q)), ...P.filter(q => q.kind === 'garden').map(q => SH.hedge(q)), SH.arena(FLOOR.r), SH.ring(FLOOR.r)]; for (const g of all) { for (const k of ['position', 'normal', 'uv', 'color']) for (const v of g.attributes[k].array) assert.ok(Number.isFinite(v), k); for (const v of g.attributes.uv.array) assert.ok(v > 0 && v < 1); tri += g.index.count / 3; } assert.ok(tri < 42000, `${tri} triangles`);
});
test('the hedge of the arena is open where the last door opens, and nowhere else', async () => {
  const { makeCourse } = await import('../../web/sky/places/haunt.js'), C = makeCourse({ level: 2 }), P = layout(), d = doorOf(P.at(-1)), bars = (x, z) => C.solids.some(s => s.kind === 'cyl' && s.r < 2 && s.y > FLOOR.y + 1 && Math.hypot(s.x - x, s.z - z) < s.r + .5);
  for (let k = 0; k <= 1; k += .05) for (const side of [-1.2, 0, 1.2]) assert.ok(!bars(d.x + side, d.z + (FLOOR.z + 8 - d.z) * k), `free to walk in at ${side}, ${k.toFixed(2)}`);
  for (let a = .35; a < 2 * Math.PI - .35; a += .05) assert.ok(bars(FLOOR.x + Math.sin(a) * (FLOOR.r - .3), FLOOR.z + Math.cos(a) * (FLOOR.r - .3)), `closed at ${a.toFixed(2)}`);
});
