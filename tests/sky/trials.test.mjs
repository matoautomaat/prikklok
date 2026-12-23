// The trials: six boards with rocks to push and six roads of jumps. They hang in free sky, a figure really runs every road with
// the rules of the game, and every board is solved step by step. Run: node --test tests/sky/trials.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createRace, newRunner, floorAt } from '../../web/sky/sim.js';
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
export function runRoad(q, slow = 0) {
  const me = newRunner('me'), W = createRace({ course: C, runners: [me], level: 2, countdown: 0 }), road = [...q.pts, q.flag]; Object.assign(me, { x: q.start.x, y: q.start.y + 0.05, z: q.start.z, ground: null }); let jumps = 0, t0 = null; const passed = [];
  const go = v => { W.step({ me: { x: 0, z: 0, ...v } }); for (const e of W.ev) if (/^jump/.test(e.type)) jumps++; W.ev = []; if (t0 == null && Math.hypot(me.x - q.start.x, me.z - q.start.z) > q.start.r) t0 = W.t; };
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
