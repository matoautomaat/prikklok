// The trials: six boards with rocks to push and six roads of jumps. They hang in free sky, a figure really runs every road with
// the rules of the game, and every board is solved step by step. Run: node --test tests/sky/trials.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createRace, newRunner, floorAt } from '../../web/sky/sim.js';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createTrials, clock } from '../../web/sky/echo/trials.js';
import { heading } from '../../web/sky/camera.js';
import { texts } from '../../web/sky/texts.js';
import { createFinds, trialList } from '../../web/sky/echo/book_finds.js';
import { TRIALS, pushBoard, pushStep, pushDone, pushSolved } from '../../web/sky/echo/rules/trials.js';

const C = makeCourse({ level: 2 }), ZONES = ['meadow', 'grove', 'falls', 'ember', 'crags', 'moon'], runs = C.trials.filter(q => q.kind === 'run'), boards = C.trials.filter(q => q.kind === 'push'), at = q => `${q.x.toFixed(1)}, ${q.z.toFixed(1)}`;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// the fewest steps that put every rock on its mark
export function solve(rows) {
  const first = pushBoard(rows), key = b => b.x + ',' + b.y + ':' + b.rocks.map(r => r.join()).sort().join(';'), seen = new Set([key(first)]), row = [[first, '']];
  for (let i = 0; i < row.length; i++) { const [b, way] = row[i]; if (pushDone(b)) return way; for (const s of 'udlr') { const n = { ...b, rocks: b.rocks.map(r => [...r]) }; if (!pushStep(n, s)) continue; const k = key(n); if (!seen.has(k)) { seen.add(k); row.push([n, way + s]); } } }
  return null;
}

test('two in every zone, as the rules know them', () => {
  assert.deepEqual(C.trials.map(q => q.id).sort(), ZONES.flatMap(a => ['push_' + a, 'run_' + a]).sort());
  for (const q of C.trials) { const r = TRIALS.find(e => e.id === q.id); for (const k of ['id', 'kind', 'area', 'rows', 'least', 'gives', 'again']) assert.deepEqual(q[k], r[k], q.id + ' ' + k); assert.equal(C.areaAt(q.x, q.z).key, q.area, q.id); }
});

test('they hang in free sky: nothing that was there is touched', () => {
  const mine = new Set(), own = s => runs.some(q => q.pts.some(e => flat(e, s) < 0.01) || flat(q.start, s) < 0.01 || flat(q.flag, s) < 0.01) || boards.some(q => flat(q, s) < Math.hypot(q.hx, q.hz)); for (const s of C.solids) if (own(s)) mine.add(s);
  const lands = C.solids.filter(s => s.kind === 'land' && !mine.has(s)), clear = (x, z, r, y, id) => { for (const s of lands) if (Math.abs(s.y - y) < 9) assert.ok(s.sd(x, z) > r, `${id} touches the land at ${at(s)}: ${s.sd(x, z).toFixed(1)}`); };
  for (const q of runs) { for (const e of [...q.pts, q.flag]) clear(e.x, e.z, 1.6, e.y, q.id); }
  for (const q of boards) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) clear(q.x + i * q.hx, q.z + j * q.hz, 0.4, q.y, q.id);
  for (const l of [C.homes, C.finds, C.stones, C.cats, C.treasures, C.pads, C.wonders.filter(w => w.kind !== 'giant')]) for (const o of l) for (const q of boards) assert.ok(Math.abs(o.x - q.x) > q.hx + 1.5 || Math.abs(o.z - q.z) > q.hz + 1.5, `${q.id} under ${o.id}`);
});

test('from the zone to every trial, only walking', () => {
  const G = 0.4, older = C.solids.filter(s => s.kind === 'land' && !C.trials.some(q => flat(s, q) < 0.01 || q.flag && flat(s, q.flag) < 0.01)), fits = (x, z, y) => !C.near(x, z).some(s => { const d = s.kind === 'land' ? 9 : s.kind === 'cyl' ? Math.hypot(x - s.x, z - s.z) - s.r : Math.max(Math.abs(x - s.x) - s.hx, Math.abs(z - s.z) - s.hz); return d < 0.42 && s.y > y + 0.42 && s.y - s.h < y + 1.35; });
  for (const q of C.trials) { // a flood over the ground, steps you can walk up, from the trial to somewhere well inside the old land of the zone
    const a = q.kind === 'push' ? [q.door.x, q.door.z] : [q.start.x, q.start.z], first = [Math.round(a[0] / G), Math.round(a[1] / G), floorAt(C, a[0], a[1], q.y + 1)], seen = new Set([first[0] + ',' + first[1]]), row = [first]; let zone = false, board = q.kind === 'run';
    for (let i = 0; i < row.length && !(zone && board); i++) { const [u, v, y] = row[i]; if (older.some(s => s.sd(u * G, v * G) < -2.5)) zone = true; if (!board && Math.abs(u * G - q.x) < q.hx - 0.5 && Math.abs(v * G - q.z) < q.hz - 0.5) board = true;
      for (const [k, l] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (u + k) * G, z = (v + l) * G, f = floorAt(C, x, z, y), id = (u + k) + ',' + (v + l); if (seen.has(id) || f < y - 0.42 || Math.hypot(x - a[0], z - a[1]) > 16 || !fits(x, z, f)) continue; seen.add(id); row.push([u + k, v + l, f]); } }
    assert.ok(zone, `${q.id}: no way to walk from ${q.area}`); assert.ok(board, `${q.id}: no way onto the board`);
  }
});

// Runs a road: straight to the middle of the next one, a jump at the edge, a second one when that is needed, the umbrella for the rest
export function runRoad(q, slow = 0, join = null) {
  const me = newRunner('me'), W = createRace({ course: C, runners: [me], level: 2, countdown: 0 }), road = [...q.pts, q.flag]; Object.assign(me, { x: q.start.x, y: q.start.y + 0.05, z: q.start.z, ground: null }); let jumps = 0, t0 = null; const passed = [], also = join?.(me, W);
  const go = v => { W.step({ me: { x: 0, z: 0, ...v } }); for (const e of W.ev) if (/^jump/.test(e.type)) jumps++; W.ev = []; also?.(1 / 60); if (t0 == null && Math.hypot(me.x - q.start.x, me.z - q.start.z) > q.start.r) t0 = W.t; };
  for (let i = 0; i < 20; i++) go({});
  road.forEach((e, i) => { const T = W.t, name = `${q.id} ${i + 1}/${road.length} (${at(e)}, ${e.y.toFixed(1)})`; let press = 0, wait = 0, up = false;
    for (;;) {
      const dx = e.x - me.x, dz = e.z - me.z, d = Math.hypot(dx, dz) || 1, on = me.ground && d < 1.45 && Math.abs(me.y - e.y) < 0.5; if (on && !(e.bounce)) break; if (e.bounce && me.vy > e.bounce - 1.5 && d < 2) break; if (e.wind && me.lift && d < 1.6) break;
      if (me.dead > 0 || me.y < Math.min(e.y, q.y) - 9) throw new Error(`fell on the way to ${name}`); if (W.t - T > 9) throw new Error(`stuck on the way to ${name}: ${at(me)}, ${me.y.toFixed(1)}`);
      let k = Math.min(1, d / 0.9); if (!me.ground && d < 1.2) k *= 0.6; const a = floorAt(C, me.x + dx / d * 0.35, me.z + dz / d * 0.35, me.y), v = { x: dx / d * k, z: dz / d * k, jump: false };
      if (press > 0) { press--; v.jump = true; } else if (me.ground && !up && (a < me.y - 0.7 || (e.y > me.y + 0.45 && d < 3.4)) && !(wait-- > 0)) { v.jump = true; press = 14; up = true; }
      else if (!me.ground && me.jumps < 2 && me.vy < 1 && !me.lift && d > 1 && !me.held && (me.y < e.y + 0.6 || d > 3.6)) { v.jump = true; press = 14; } else if (!me.ground && me.vy < 1 && me.jumps >= 2 && d > 1.1) v.jump = true;
      if (me.ground && up && press <= 0) up = false; if (me.lift && me.y < e.y + 0.4) { v.x = v.z = 0; const l = me.lift; v.x = (l.x - me.x) * 0.8; v.z = (l.z - me.z) * 0.8; v.jump = false; } go(v);
    }
    if (e.gate) passed.push(e); if (slow) for (let k = 0; k < slow; k++) go({}); });
  return { s: W.t - t0, jumps, passed: passed.length };
}
for (const q of runs) test(`the road ${q.id}: can be run, in more than ${q.least} seconds`, () => {
  const r = runRoad(q); assert.ok(r.s > q.least + 0.5 && r.s < 40, `${r.s.toFixed(1)} s`); assert.equal(r.passed, q.gates.length); assert.ok(q.gates.length >= 3);
  if (process.env.SHOW) console.log(q.id, r.s.toFixed(1) + ' s', r.jumps + ' jumps', 'gap', q.gap.toFixed(2));
});

for (const q of boards) test(`the board ${q.id}: has a way`, () => { const way = solve(q.rows); assert.ok(way); assert.ok(pushSolved(q.rows, way)); if (process.env.SHOW) console.log(q.id, way.length + ' steps', way); });

// ---- the part that plays them (echo/trials.js), with the real world, the real rules and a make-believe screen
const nap = ms => new Promise(r => setTimeout(r, ms));
function play(p = {}, lang = 'nl') {
  const said = [], sent = [], course = { ...C, more: s => { const o = { ...s, away() { bodies.delete(o); } }; bodies.add(o); return o; } }, bodies = new Set(), scene = new THREE.Scene(), t = texts(lang), store = { state: { trials: {} }, async do(k, a) { sent.push([k, a]); const q = TRIALS.find(e => e.id === a.id), was = store.state.trials[a.id]; if (q.kind === 'push') assert.ok(pushSolved(q.rows, a.steps), 'the server would say no'); else assert.ok(a.ms >= q.least * 1000);
    store.state = { trials: { ...store.state.trials, [a.id]: { n: (was?.n || 0) + 1, best: a.ms ? Math.min(a.ms, was?.best ?? 1e9) : undefined } } }; return { id: a.id, first: !was, got: { stones: (was ? q.again : q.gives).stones } }; } };
  Object.assign(p, { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: {}, ...p }); const X = {}, cam = new THREE.PerspectiveCamera(), view = { yaw: 0, orbit: o => { view.o = { ...o }; }, glide() {} }, each = new Set(), feels = [], w = { scene, look: { U: { fogNear: { value: 1 }, fogFar: { value: 9 } }, toon: () => new THREE.MeshBasicMaterial(), outline() {} }, renderer: { getDrawingBufferSize: v => v.set(390, 844) } }; let open = null;
  const T = createTrials({ w, C: course, cam: view, me: p, p, X, W: null, fx: {}, audio: {}, ui: { say: s => said.push(s), each: f => { each.add(f); return () => each.delete(f); } }, t, store, feel: { react: k => feels.push(k) }, show: f => { open = Promise.resolve(f()).then(() => { open = null; }); return open; } });
  return { T, p, X, said, sent, store, scene, bodies, view, feels, get open() { return open; }, tick(n = 1, r = { x: 0, z: 0 }) { for (let i = 0; i < n; i++) { if (T.on) T.steer(r); for (const f of each) f(1 / 60); T.update(1 / 60, cam, 0); } } };
}
// the way on the stick that means this side of the board, as the lens stands
function lean(yaw, s) { const w = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }[s]; let best = null; for (const [x, z] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) { const o = heading(yaw, x, z, { x: 0, z: 0 }), k = o.x * w[0] + o.z * w[1]; if (!best || k > best.k) best = { x, z, k }; } assert.ok(best.k > 0.99); return best; }

test('a board from beside it to solved: every step with the stick, the figure on the squares, the stones, and the rocks solid again', async () => {
  for (const q of boards) {
    const g = play({ x: q.door.x, y: q.y, z: q.z }); Object.assign(g.p, { x: q.x + q.hx + 0.6, y: q.y, z: q.z }); g.tick(2); assert.equal(g.T.near?.id, q.id); assert.equal(g.bodies.size > 0, true); const rocks = g.bodies.size; g.T.near.use(); g.tick(1); assert.equal(g.T.on, true); assert.equal(g.T.near, null); assert.equal(g.bodies.size < rocks, true); g.tick(60);
    const o = g.T.boards.find(e => e.q.id === q.id), way = solve(q.rows); let pushed = 0; for (const s of way) { const r = lean(g.view.o.yaw, s), n = o.way.length; let i = 0; while (o.way.length === n && i++ < 60) { g.tick(1, r); pushed = Math.max(pushed, g.X.push || 0); } assert.equal(o.way.at(-1), s, `${q.id} step ${n}`); for (let k = 0; k < 40; k++) { g.tick(1); pushed = Math.max(pushed, g.X.push || 0); } }
    assert.equal(o.way, way, q.id); assert.equal(pushed, 1); assert.ok(pushDone(o.b)); assert.deepEqual(g.sent, [['trial', { id: q.id, steps: way }]]); assert.ok(g.feels.includes('happy')); assert.equal(g.X.push, 0); await nap(1950); assert.equal(g.T.on, false); assert.equal(g.open, null); assert.equal(g.said.length, 1); assert.match(g.said[0], /You did it/);
    g.tick(100); assert.equal(g.bodies.size, rocks); g.T.near?.use(); g.T.leave(); g.T.push(q.id); assert.equal(o.way, '', 'a solved board begins again'); g.T.dispose(); assert.equal(g.scene.children.length, 0); assert.equal(g.bodies.size, 0);
  }
});
test('one step back, everything back, stop and come back: nothing is lost and nothing gets stuck', () => {
  const q = boards.find(b => b.area === 'meadow'), g = play(); g.T.push(q.id); g.tick(80); const o = g.T.boards.find(e => e.q.id === q.id), rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(7), dirs = [[0, -1], [0, 1], [1, 0], [-1, 0]];
  for (let i = 0; i < 60; i++) { const [x, z] = dirs[Math.floor(rnd() * 4)]; g.tick(45, { x, z }); g.tick(5); } g.tick(60); const b = pushBoard(q.rows); for (const s of o.way) assert.ok(pushStep(b, s)); assert.deepEqual([b.x, b.y, b.rocks], [o.b.x, o.b.y, o.b.rocks]); // what it says is what happened
  if (!pushDone(o.b)) { const n = o.way.length; assert.ok(n > 5); g.T.back(); assert.equal(o.way.length, n - 1); g.T.leave(); assert.equal(g.T.on, false); g.T.push(q.id); g.tick(80); assert.equal(o.way.length, n - 1, 'as you left it'); g.T.again(); assert.equal(o.way, ''); assert.deepEqual(o.b.rocks, pushBoard(q.rows).rocks); } g.T.stop(); assert.equal(g.T.on, false); g.T.dispose();
});
test('the whole board is in the picture, on a phone upright and on its side', () => {
  const old = [globalThis.innerWidth, globalThis.innerHeight]; for (const [w, h] of [[390, 844], [844, 390], [320, 568], [820, 1180]]) { globalThis.innerWidth = w; globalThis.innerHeight = h; for (const q of boards) {
    const g = play({ x: q.x, y: q.y, z: q.z }); g.T.push(q.id); g.tick(2); const o = g.view.o, c = new THREE.PerspectiveCamera(o.fov, w / h, 0.1, 500), f = Math.cos(o.pitch) * o.dist; c.position.set(q.x - Math.sin(o.yaw) * f, q.y + Math.sin(o.pitch) * o.dist, q.z - Math.cos(o.yaw) * f); c.lookAt(q.x, q.y, q.z); c.updateMatrixWorld(true);
    for (const i of [-1, 1]) for (const j of [-1, 1]) { const v = new THREE.Vector3(q.x + i * q.hx, q.y, q.z + j * q.hz).project(c); v.y += 2 * o.shift; assert.ok(Math.abs(v.x) < 0.98 && v.y < 0.9 && v.y > -0.9, `${q.id} ${w}x${h}: ${v.x.toFixed(2)} ${v.y.toFixed(2)}`); } g.T.dispose(); } }
  [globalThis.innerWidth, globalThis.innerHeight] = old;
});
for (const q of runs) test(`the clock of ${q.id}: starts when you go, every lantern in turn, the flag, and a better time later`, async () => {
  let g = null; const heard = [], r = runRoad(q, 0, me => { g = play(me); for (const k of ['go', 'flag', 'stop']) g.T.hear(k, e => heard.push([k, e.id])); let first = true; return dt => { g.T.update(dt, new THREE.PerspectiveCamera(), 0); if (first && g.T.near) { first = false; assert.equal(g.T.near.id, q.id); g.T.near.use(); assert.equal(g.T.now.id, q.id); assert.equal(g.T.now.t, 0); } }; });
  for (let i = 0; i < 40 && !g.T.last; i++) { g.p.ground = {}; g.T.update(1 / 60, new THREE.PerspectiveCamera(), 0); } assert.equal(g.T.last?.id, q.id); assert.ok(Math.abs(g.T.last.s - r.s) < 1.2, `${g.T.last.s} and ${r.s}`); await nap(5); assert.equal(g.sent.length, 1); assert.equal(g.T.now, null); assert.match(g.said[0], /^Your time: \d+\.\d$/); assert.deepEqual(heard.map(e => e[0]), ['go', 'stop', 'flag']); g.T.dispose();
});
test('a fall brings you to the last lantern, far away ends it quietly, and there is no clock that ends it', () => {
  const q = runs[0], g = play({ x: q.start.x, y: q.start.y, z: q.start.z }); g.tick(2); g.T.near.use(); g.tick(100); assert.equal(g.T.run.t, 0); const a = q.gates[0]; Object.assign(g.p, a); g.tick(2); assert.equal(g.T.run.gate, 1); g.p.y -= 9; g.p.fallsHere = 5; g.tick(1); assert.equal(g.p.dead, 0.3); assert.deepEqual(g.p.last, { x: a.x, y: a.y, z: a.z }); assert.equal(g.p.fallsHere, 0); g.p.dead = 0; Object.assign(g.p, a); g.tick(60 * 400); assert.ok(g.T.run.t > 400); assert.ok(Math.abs(g.p.yaw - Math.atan2(q.gates[1].x - a.x, q.gates[1].z - a.z)) < 0.01);
  g.p.x += 200; g.tick(1); assert.equal(g.T.run, null); assert.equal(g.sent.length, 0); assert.equal(g.said.length, 0); g.T.dispose();
});
test('for who runs along: races, now, last, and start from beside a friend', () => {
  const g = play(); assert.deepEqual(g.T.races.map(r => r.id).sort(), runs.map(r => r.id).sort()); const q = runs[1]; assert.equal(g.T.start(q.id), false); assert.equal(g.T.start('nothing'), false); Object.assign(g.p, { x: q.start.x, y: q.start.y, z: q.start.z }); assert.equal(g.T.start(q.id), true); assert.equal(g.T.now.id, q.id); g.T.stop(); assert.equal(g.T.now, null); g.tick(100); assert.equal(g.T.near?.id, q.id, 'after a stop you can go again'); g.T.dispose();
});
test('the words: short, in two languages, no exclamation marks', () => {
  const nl = texts('nl'), zh = texts('zh'); for (const k of ['push', 'run', 'how', 'back', 'again', 'stop', 'done', 'wait', 'mine', 'solved', 'got', 'stopped', 'time', 'best', 'time2', 'list', 'boards', 'runs']) { const a = nl('trial.' + k, { s: '1', b: '1' }), b = zh('trial.' + k, { s: '1', b: '1' }); assert.ok(!/^trial|!|\{/.test(a) && a.length < 56, a); assert.match(b, /[\u4e00-\u9fff]/); assert.ok(!/[!！]/.test(b)); }
  assert.equal(clock(11.26), '11.3'); assert.equal(clock(61.02), '1:01.0'); assert.equal(clock(59.97, true), '1:00.0');
});
test('the book counts them: what is done and the best time', () => {
  const l = trialList({ trials: { push_grove: { n: 1 }, run_grove: { n: 3, best: 11200 }, run_moon: { n: 1, best: 9000 } } }); assert.deepEqual(l.map(q => q.area), ZONES); assert.deepEqual(l[1], { area: 'grove', push: true, run: true, best: 11200 }); assert.deepEqual(l[5], { area: 'moon', push: false, run: true, best: 9000 }); assert.equal(trialList(null).length, 6);
  const t = texts('nl'), P = createFinds({ store: { state: { trials: { run_grove: { n: 1, best: 11200 } } } }, t, icon: k => `<svg data-i="${k}"></svg>` }); P.tap({ fd: 't.grove' }); const html = P.html(); assert.match(html, /Trials<small>1\/12/); assert.match(html, /Best time 11\.2/); assert.ok(!/trial\.|undefined/.test(html));
});
