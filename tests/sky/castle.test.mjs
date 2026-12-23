// WOLKENTUIN, the sky castle: a walker with the real rules of sim.js plays the whole way, from the boat to the room of the princess,
// and measures every jump: how often it still works when you are a little early, a little late or a little off.
//   node tests/sky/castle.test.mjs --show       a line for every jump
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, F0, F1, F2, DZ, BEAT } from '../../web/sky/places/castle.js';
import { createRace, newRunner, floorAt, DT } from '../../web/sky/sim.js';
import { poseCourse } from '../../web/sky/kit.js';

const SHOW = process.argv.includes('--show'), C = makeCourse({ level: 1 }); C.late();
const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false };
const step = () => { W.step({ me: I }); for (const e of W.ev) seen.push(e.type); W.ev.length = 0; }, seen = [];
const keep = () => ({ p: { ...p, last: p.last && { ...p.last } }, t: W.t, clock: W.clock, trod: C.crumbles.map(c => c.trod) }), back = s => { C.crumbles.forEach((c, i) => { c.trod = s.trod[i]; c.gone = false; }); for (const k in p) delete p[k]; Object.assign(p, s.p, { last: s.p.last && { ...s.p.last } }); W.t = s.t; W.clock = s.clock; poseCourse(C, W.t - DT); poseCourse(C, W.t); };
const place = (x, y, z) => { Object.assign(p, newRunner('me')); p.x = x; p.y = y; p.z = z; Object.assign(I, { x: 0, z: 0, jump: false }); for (let i = 0; i < 30; i++) step(); };
const run = (dx, dz, m = 1) => { const l = Math.hypot(dx, dz) || 1; I.x = dx / l * m; I.z = dz / l * m; };
// the middle of what you go to; of a beam that turns: the end nearest to `to` (or to you)
const tip = (s, to = p) => { const c = Math.cos(s.cyaw), n = Math.sin(s.cyaw), u = Math.max(1 - s.hx, Math.min(s.hx - 1, (to.x - s.cx) * c - (to.z - s.cz) * n)); return [s.cx + u * c, s.cy, s.cz - u * n]; };
const mid = s => (s.turns ? tip(s) : s.ang ? (a => [s.x, s.y - Math.cos(a) * (s.L - 1) - 1, s.z - Math.sin(a) * (s.L - 1)])(s.ang(W.t)) : s.v ? [s.x, p.y, s.z] : s.kind === 'ramp' ? [s.cx, (s.y0 + s.y1) / 2, s.cz] : [s.cx, s.cy, s.cz]);

// One try at a jump: wait, run, jump at the edge, perhaps once more, perhaps the umbrella; steer for the middle. q: { wait, edge, j2, glide, off }
function leap(goal, q) {
  const G = [].concat(goal.s), from = p.ground, deadline = 9 + q.wait; let t = 0, up = 0, pressed = false, floorY = p.y, on = 0, best = null; I.jump = false;
  const pick = () => { let b = null, bd = 1e9; for (const s of G) { const [x, y, z] = mid(s), d = Math.hypot(x - p.x, z - p.z) + Math.max(0, y - p.y - 2.5) * 3; if (d < bd) { bd = d; b = s; } } return b; };
  while (t < deadline) {
    if (t < q.wait) { I.x = I.z = 0; best = null; if (from?.turns) { const [x, , z] = mid(G[0]), e = tip(from, { x, z }); run(e[0] - p.x, e[2] - p.z, Math.min(1, Math.hypot(e[0] - p.x, e[2] - p.z))); } step(); t += DT; if (p.dead > 0) return false; floorY = p.y; continue; }
    best ||= pick(); const v = best.ang ? [0, (-Math.sin(best.ang(W.t + 0.05)) + Math.sin(best.ang(W.t))) * (best.L - 1) / 0.05] : best.v ? [0, 0] : [(best.cx - best.px) / DT, (best.cz - best.pz) / DT], left = up ? Math.max(0, 0.5 - up * 0.5) : 0.7; let [x, , z] = mid(best); if (goal.aim) [x, z] = goal.aim; x += v[0] * left; z += v[1] * left;
    let dx = x - p.x, dz = z - p.z; const d = Math.hypot(dx, dz), a = q.off, c = Math.cos(a), s = Math.sin(a); if (!up || up < 0.5) [dx, dz] = [dx * c + dz * s, dz * c - dx * s]; run(dx, dz, Math.min(1, up > 0.3 ? d / 0.7 : 1));
    if (goal.stroll) { step(); if (!p.ground) return false; if (d < 0.5) return true; continue; }
    if (!up) { const l = d || 1, e = q.edge + 0.12, f = floorAt(C, p.x + dx / l * e, p.z + dz / l * e, p.y); const wide = best.r || (best.turns ? 0.7 : Math.min(best.hx, best.hz)) || 0; I.jump = !(f > p.y - 0.6) || !p.ground || best.cy > p.y + 0.4 && d - wide < 1.2 + q.edge; if (I.jump) up = DT; }
    else { up += DT; if (q.j2 && !pressed && up > q.j2) { if (I.jump) I.jump = false; else { I.jump = true; pressed = true; } } else if (pressed) I.jump = q.glide || up < q.j2 + 0.3; else I.jump = up < 0.3 && !(q.j2 && up > q.j2 - 0.05); }
    step(); t += DT; if (p.dead > 0 || p.y < floorY - 9) return false;
    if (goal.vine && p.vine) return true; if (goal.lift && p.lift === goal.s) return true;
    if (goal.climb && p.climb > 0) { for (let i = 0; i < 300; i++) { const [x2, , z2] = mid(best); run(x2 - p.x, z2 - p.z); I.jump = false; step(); if (p.ground === best) return true; if (p.dead > 0) return false; } return false; }
    if (p.ground && G.includes(p.ground)) { if (++on > 12) return true; I.jump = false; } else if (up > 0.2 && p.ground && !G.includes(p.ground)) return false; else on = 0;
  }
  return false;
}
// along the path round the tower: before every stone that pushes, wait until it has just gone back
function along(goal, q) {
  const { x, z, a0, a1, r0, r1 } = goal.along, r = (r0 + r1) / 2, way = Math.sign(a1 - a0); let k = 0, still = 0;
  for (let t = 0; t < 60; t += DT) {
    let a = Math.atan2(p.x - x, p.z - z) * 180 / Math.PI; a -= 360 * Math.round((a - (a0 + a1) / 2) / 360); const ram = goal.rams[k], b = C.beats[k];
    if (ram != null && (a - ram) * way > 10) { k++; continue; } if ((a - a1) * way > -6) { I.x = I.z = 0; I.jump = false; if ((still += DT) > 0.2) return !!p.ground; step(); continue; }
    const u = (((W.t / BEAT + b?.ph) % 1) + 1) % 1 * BEAT, near = ram != null && (ram - a) * way < 24 && (ram - a) * way > 15; if (near && !(u > b.on + 0.2 + q.late && u < BEAT - 0.65 + q.late)) { I.x = I.z = 0; step(); if (!p.ground) return false; continue; }
    const c = (a + way * 9) * Math.PI / 180; run(x + Math.sin(c) * (r + q.off) - p.x, z + Math.cos(c) * (r + q.off) - p.z); I.jump = false; step(); if (!p.ground) return false;
  }
  return false;
}
// off a rope or out of the wind: at the moment `wait` let go and fly
function fly(goal, q) {
  const G = [].concat(goal.s), t0 = W.t; let up = 0, pressed = false, on = 0; const floorY = Math.min(...G.map(s => mid(s)[1]));
  for (let t = 0; t < 12; t += DT) {
    const [x, , z] = mid(G[0]), d = Math.hypot(x - p.x, z - p.z); let dx = x - p.x, dz = z - p.z; const c = Math.cos(q.off), s = Math.sin(q.off); if (up < 0.5) [dx, dz] = [dx * c + dz * s, dz * c - dx * s];
    if (!up) { if (p.vine) { run(dx, dz, 1); I.jump = W.t - t0 > q.wait; if (I.jump) up = DT; } else { const L = p.lift; if (L && p.y < L.y1 - q.edge) { run(L.x - p.x, L.z - p.z, Math.min(1, Math.hypot(L.x - p.x, L.z - p.z))); I.jump = false; } else { up = DT; run(dx, dz); } } }
    else { up += DT; run(dx, dz, Math.min(1, d / 0.8)); if (q.j2 && !pressed) { if (up > q.j2) { I.jump = true; pressed = true; } else I.jump = false; } else I.jump = pressed && q.glide && d > 1; }
    step(); if (p.dead > 0 || p.y < floorY - 9) return false; if (up && p.ground) { if (!G.includes(p.ground)) return false; if (++on > 12) return true; }
  }
  return false;
}
// up between two walls: a jump, and then every time you touch a wall one more
function shaft(goal, q) {
  const [a, b] = goal.walls, [gx, gy, gz] = mid(goal.s), zm = a.z; let side = q.first, on = 0, wait = 0; I.jump = false; for (let i = 0; i < 12; i++) { run(a.x + (b.x - a.x) / 2 - p.x, zm - p.z, 0.4); step(); }
  for (let t = 0; t < 14; t += DT) {
    const w = side ? b : a, over = p.y > gy - 0.1;
    if (p.ground === goal.s || p.ground === b) { run(gx - p.x, gz - p.z, 1); if (p.ground === goal.s && ++on > 12) return true; I.jump = false; }
    else if (over) { run(gx - p.x, gz - p.z); I.jump = false; }
    else { run(w.x - p.x, (zm - p.z) * 0.6); if (p.ground) { I.jump = !I.jump; if (I.jump) wait = 0; } else if (p.wallT > 0 && Math.abs(p.x - w.x) < 1.4) { if ((wait += DT) > q.j2 && !I.jump) { I.jump = true; wait = 0; side = side ? 0 : 1; } else I.jump = false; } else { wait = 0; if (I.jump && p.vy < 3) I.jump = false; } }
    step(); if (p.dead > 0) return false;
  }
  return false;
}
// onto a cushion, up, and to the stone up there. q: { steer: from when, j2: when the second jump }
function spring(goal, q) {
  const a = goal.pad, b = goal.s; let up = 0, on = 0; p.sprung = null; I.jump = false;
  for (let t = 0; t < 9; t += DT) {
    if (!up) { const d = Math.hypot(a.x - p.x, a.z - p.z); run(a.x - p.x, a.z - p.z, Math.min(1, d + 0.3)); I.jump = !!p.ground && p.ground !== a && d < a.r + 1; if (p.sprung === a.id && p.vy > 3) { up = DT; I.jump = false; } }
    else { up += DT; const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), c = Math.cos(q.off || 0), s = Math.sin(q.off || 0); if (up > q.steer) run(dx * c + dz * s, dz * c - dx * s, Math.min(1, d / 0.8)); else I.x = I.z = 0; I.jump = q.j2 > 0 && up > q.j2 && up < q.j2 + 0.3; }
    step(); if (p.dead > 0) return false; if (p.ground === b) { if (++on > 12) return true; } else on = 0;
  }
  return false;
}
const FLAT = { move: [0], still: [0] };
export function walk(WAY = C.way, from = null, late = 0, quick = false) {
  const rows = []; W.t = late; if (from) place(...from); else place(0, 0, 63);
  // to the foot of the climb
  for (let i = 0; !from && i < 60 * 14 && p.z > 9; i++) { run(0 - p.x, 6 - p.z); step(); }
  let S = keep(), was = null; if (process.env.FROM) { const g = WAY[+process.env.FROM - 1].s; place(g.x, g.y, g.z); S = keep(); WAY = WAY.slice(+process.env.FROM); }
  for (const [n, goal] of WAY.entries()) {
    const s0 = [].concat(goal.s)[0], moving = [].concat(goal.s).some(s => s?.move || s?.blink || s?.spin) || p.ground?.move || p.ground?.blink || p.ground?.spin || goal.vine, waits = p.vine ? Array.from({ length: 60 }, (_, i) => i * 0.08) : p.lift ? [0] : p.ground?.blink || p.ground?.look === 'sk_step' ? Array.from({ length: 28 }, (_, i) => i * 0.09) : moving ? Array.from({ length: 80 }, (_, i) => i * 0.25) : [0], hits = []; let tried = 0;
    const play = q => { back(S); return goal.along ? along(goal, q) : goal.pad ? spring(goal, q) : goal.walls ? shaft(goal, q) : S.p.vine || S.p.lift ? fly(goal, q) : leap(goal, q); };
    const list = []; if (goal.pad) for (const steer of [0, 0.15, 0.3]) for (const j2 of [0, 0.3, 0.45, 0.6]) list.push({ steer, j2 }); else if (goal.along) list.push({ late: 0, off: 0 }); else if (goal.walls) for (const first of [0, 1]) for (const j2 of [0, 0.05, 0.1, 0.16]) list.push({ first, j2 });
    else for (const wait of waits) for (const j2 of S.p.vine ? [0, 0.3] : S.p.lift ? [0.05, 0.25] : [0, 0.32, 0.5]) for (const glide of j2 ? [false, true] : [false]) list.push({ wait, j2, glide, edge: S.p.lift ? 0.8 : 0.25, off: 0 });
    for (const q of list) { tried++; if (play(q)) hits.push({ q, end: keep(), t: W.t - S.t }); if (hits.length > (quick ? 4 : 40)) break; }
    if (!hits.length) { rows.push({ n, look: s0.look || (goal.vine ? 'rope' : 'wind'), ok: 0, note: `NO WAY from ${[p.x, p.y, p.z].map(v => v.toFixed(1))}; start ${[S.p.x, S.p.y, S.p.z].map(v => v.toFixed(1))} to ${mid(s0).map(v => v?.toFixed?.(1))}` }); return { rows, stop: n }; }
    // how sure is it? the best way of doing it, but a bit early, late, crooked
    let top = null; for (const h of hits.slice(0, quick ? 5 : 14)) { let ok = 0, all = 0; const vary = quick ? [h.q] : goal.along ? [0, 0.1, 0.2].flatMap(late => [-0.3, 0, 0.3].map(off => ({ late, off }))) : goal.pad ? [-0.15, 0, 0.15].flatMap(off => [0, 0.2].flatMap(st => [-0.12, 0, 0.12].map(j => ({ steer: h.q.steer + st, off, j2: h.q.j2 ? h.q.j2 + j : 0 })))) : goal.walls ? [0, 1].flatMap(first => [0, 0.04, 0.08, 0.12, 0.18].map(j2 => ({ first, j2 }))) : [-0.12, 0, 0.12].flatMap(w => [-0.17, 0, 0.17].flatMap(off => [0.1, 0.45].flatMap(edge => (h.q.j2 ? [-0.1, 0, 0.1] : [0]).map(j => ({ ...h.q, wait: Math.max(0, h.q.wait + (moving ? w : 0)), off, edge: S.p.lift ? edge * 3 : edge, j2: h.q.j2 ? Math.max(0.05, h.q.j2 + j) : 0 })))));
      for (const q of vary) { all++; if (play(q)) ok++; } const share = ok / all; if (!top || share > top.share + 0.02) top = { share, h }; if (share > 0.97) break; }
    const good = hits.length / tried, d = was ? Math.hypot(mid(s0)[0] - was[0], mid(s0)[2] - was[2]) : 0; rows.push({ n, look: s0.look || (goal.vine ? 'rope' : 'wind'), ok: top.share, good, q: top.h.q, t: top.h.t, rest: goal.rest, d, up: mid(s0)[1] - (was?.[1] ?? 0) }); was = goal.vine || goal.lift ? null : mid(s0).slice();
    S = top.h.end; back(S); if (goal.rest) { I.jump = false; for (let i = 0; i < 90; i++) { const [x, , z] = mid(s0); run(x - p.x, z - p.z, Math.min(1, Math.hypot(x - p.x, z - p.z) / 2)); step(); } S = keep(); }
  }
  return { rows, stop: null };
}
// indoors: a small walker on a grid of points, without one jump
export function indoors(from, goals) {
  const D = 0.45, key = (x, y, z) => `${Math.round(x / D)},${Math.round(y / 0.9)},${Math.round(z / D)}`, seen = new Map(), line = [{ ...from }]; seen.set(key(from.x, from.y, from.z), 1);
  for (let i = 0; i < line.length && i < 90000; i++) { const a = line[i]; for (let k = 0; k < 8; k++) { const dx = Math.sin(k * Math.PI / 4), dz = Math.cos(k * Math.PI / 4); place0(a.x, a.y, a.z); for (let j = 0; j < 9; j++) { run(dx, dz); I.jump = false; step(); } if (!p.ground || p.dead > 0) continue; const id = key(p.x, p.y, p.z); if (seen.has(id)) continue; seen.set(id, 1); line.push({ x: p.x, y: p.y, z: p.z }); } }
  return goals.map(g => ({ ...g, d: Math.min(...line.filter(q => Math.abs(q.y - g.y) < 1).map(q => Math.hypot(q.x - g.x, q.z - g.z)), 99) }));
}
const place0 = (x, y, z) => { const l = newRunner('me'); Object.assign(p, l); p.x = x; p.y = y + 0.02; p.z = z; p.vy = 0; p.last = { x, y, z }; p.ground = null; Object.assign(I, { x: 0, z: 0, jump: false }); step(); };

const ONLY = process.argv.includes('--walk'); const w = walk(); if (SHOW) for (const r of w.rows) console.log(String(r.n).padStart(2), r.look.padEnd(9), r.note || `sure ${(r.ok * 100).toFixed(0)}%  of all tries ${(r.good * 100).toFixed(0)}%  ${r.t.toFixed(1)} s  dist ${r.d.toFixed(1)} up ${r.up.toFixed(1)}  ${JSON.stringify(r.q)}`);
if (SHOW) console.log('the whole way takes', w.rows.reduce((a, r) => a + (r.t || 0), 0).toFixed(0), 's'); if (ONLY) process.exit();
const side = C.side.map(o => ({ ...o, ...walk(o.way, o.from) })); if (SHOW) for (const o of side) for (const r of o.rows) console.log('side', o.name.padEnd(26), r.note || `sure ${(r.ok * 100).toFixed(0)}%  of all tries ${(r.good * 100).toFixed(0)}%  dist ${r.d.toFixed(1)} up ${r.up.toFixed(1)}  ${JSON.stringify(r.q)}`);
test('the cushions and the ways aside', () => { for (const o of side) { assert.equal(o.stop, null, o.name); for (const r of o.rows) assert.ok(r.ok >= 0.4, `${o.name}: ${r.ok}`); } assert.equal(C.cats.length, 10); assert.equal(C.treasures.length, 2); });
test('the whole climb, with the real rules', () => { assert.equal(w.stop, null, 'stuck at step ' + w.stop); for (const r of w.rows) assert.ok(r.ok >= 0.5, `step ${r.n} (${r.look}) asks for luck: ${r.ok}`); assert.ok(p && w.rows.length > 30); });
test('whenever you begin: the climb is there at other moments of the clock too', () => { for (const late of [0.9, 1.9, 2.7, 101.3]) { const q = walk(C.way, null, late, true); assert.equal(q.stop, null, `begun at ${late}: stuck at step ${q.stop}`); } });
test('everything that moves goes by the one clock, and the clock of the isles goes round without a jump', () => {
  const at = (s, t) => { const o = { x: s.x, y: s.y, z: s.z, yaw: 0 }; s.move(t, o); return o; }; for (const s of C.movers) if (s.move) { const a = at(s, 3.7), b = at(s, 1440 + 3.7), c = at(s, 3.7); assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-6); assert.deepEqual(a, c); }
  for (const s of C.beats) assert.ok(1440 % BEAT < 1e-9 || BEAT - 1440 % BEAT < 1e-9, s.ph);
});
// how far you come with run, two jumps and the umbrella, edge to edge, for so much higher or lower (measured with these same rules)
const FAR = [[-8, 38], [-4, 31.1], [-2, 27.9], [0, 20], [1, 16.2], [1.5, 14.2], [2, 11.2], [2.5, 9.2], [3, 7.3], [3.3, 6], [3.4, 0]], far = up => { if (up <= -8) return 38; for (let i = 1; i < FAR.length; i++) if (up <= FAR[i][0]) { const [a, b] = FAR[i - 1], [c, d] = FAR[i]; return b + (d - b) * (up - a) / (c - a); } return 0; };
test('the umbrella never takes you past a whole part', () => {
  const W = C.way.map(q => { const s = [].concat(q.s)[0]; return s && !q.path && !q.walls && !q.vine ? { x: s.x, y: s.y, z: s.z, r: s.r || Math.min(s.hx, s.hz) } : null; }), bad = [];
  W.forEach((a, i) => { if (a) for (let k = i + 4; k < W.length; k++) { const b = W[k]; if (b && far(b.y - a.y - 1) && Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r < far(b.y - a.y - 1) * 0.9 && !(Math.hypot(a.x - C.plan.A.x, a.z - C.plan.A.z) < 9 && b.y > C.plan.A.y - 1 && a.y < C.plan.A.y - 4)) bad.push(`${i} -> ${k}`); } }); if (SHOW) console.log('past a part:', bad.join(', ') || 'none'); assert.deepEqual(bad, []);
});
test('no resting places and no net: from everywhere you fall all the way, on your feet, and run on', () => {
  assert.equal(C.checkpoints.filter(c => c.y > 3).length, 0); assert.ok(C.fall && !C.net); const from = C.way.map(q => [].concat(q.s)[0]).filter(s => s && s.y > 6).map(s => [s.x, s.y, s.z]).concat([[0, F0, DZ - 13], [28, 108, 2 * DZ + 26], [0, F2, DZ - 24]]); let wet = 0, dry = 0;
  for (const [x, y, z] of from) for (const a of [0, 1.6, 3.2, 4.7]) {
    if (C.lifts.some(l => Math.hypot(l.x - x - Math.sin(a) * 8, l.z - z - Math.cos(a) * 8) < l.r + 1)) continue; // in the wind you do not fall
    place(x + Math.sin(a) * 8, y + 2, z + Math.cos(a) * 8); let t = 0, low = 1e9, still = 0; seen.length = 0; I.jump = false; while (t < 20 && still < 0.5) { I.x = I.z = 0; const y0 = p.y; step(); t += DT; low = Math.min(low, p.y); assert.equal(p.dead > 0, false, 'dead'); assert.ok(Math.abs(p.y - y0) < 0.8, 'a jump in the fall'); still = p.ground ? still + DT : 0; }
    assert.ok(p.ground, `still in the air from ${x} ${y} ${z}`); if (p.y < 4) (/water/.test(p.ground.look) || p.y < -0.2 ? wet++ : dry++); const at = [p.x, p.z]; let far = 0; for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0]]) { for (let i = 0; i < 30; i++) { run(dx, dz); step(); } far = Math.max(far, Math.hypot(p.x - at[0], p.z - at[1])); } assert.ok(far > 0.8, `you cannot run on at once: ${at.map(v => v.toFixed(1))}, y ${p.y.toFixed(1)}, on ${p.ground?.look}`);
  } if (SHOW) console.log('fell', wet, 'times into water,', dry, 'on the land'); assert.ok(dry > 5);
});
test('past the rim of the turtle a warm wind puts you back on the grass', () => {
  for (let a = 0; a < 6.28; a += 0.35) for (const glide of [false, true]) { let r = 20; while (C.solids[0].sd(Math.sin(a) * r, Math.cos(a) * r) < 0 && r < 150) r += 0.5; place(Math.sin(a) * (r + 6), 14, Math.cos(a) * (r + 6)); let t = 0, still = 0; while (t < 16 && still < 0.3) { run(glide ? Math.sin(a) : 0.001, glide ? Math.cos(a) : 0); I.jump = glide && t > 0.3; step(); t += DT; assert.equal(p.dead > 0, false); assert.ok(p.y > -45, 'too deep ' + p.y); still = p.ground ? still + DT : 0; if (still) I.x = I.z = 0; } assert.ok(p.ground && p.y > -3 && C.solids[0].sd(p.x, p.z) < 0.5, `not back at ${a.toFixed(1)}: ${[p.x, p.y, p.z].map(v => v.toFixed(1))} after ${t.toFixed(1)}`); }
});
test('to the cannon: the wind beside the great tower brings you to its roof', () => {
  const L = C.updraft, K = C.cannon; place(L.x - 3, F0, L.z); let on = 0; for (let t = 0; t < 14 && on < 0.3; t += DT) { if (p.y < K.y + 1.2) run(L.x - p.x, L.z - p.z, Math.min(1, Math.hypot(L.x - p.x, L.z - p.z))); else run(K.x - p.x, K.z - p.z); I.jump = false; step(); on = p.ground && Math.abs(p.y - K.y) < 0.2 ? on + DT : 0; } assert.ok(on >= 0.3, `not on the roof: ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`);
});
test('inside: from the gate to every room, over the stairs, to the dragon', () => {
  const g = indoors({ x: 0, y: F0, z: DZ + 2 }, [{ name: 'hall', x: 0, y: F0, z: -29 }, { name: 'kitchen', x: -11, y: F0, z: -39 }, { name: 'armoury', x: 11, y: F0, z: -39 }, { name: 'library', x: 0, y: F1, z: -22 }, { name: 'throne', x: 0, y: F1, z: -42 }, { name: 'terrace', x: 0, y: F2, z: -30 }].map(q => ({ ...q, z: q.z + DZ })));
  if (SHOW) console.log(g.map(q => `${q.name} ${q.d.toFixed(1)}`).join('  ')); for (const q of g) assert.ok(q.d < 1.2, q.name + ' ' + q.d);
});

test('the castle: monsters on every floor, stronger the higher you come; files small enough', async () => {
  const { LEVELS } = await import('../../web/sky/echo/rules/wilds.js'), { statSync } = await import('node:fs'), C = makeCourse({ level: 1 }), at = y => C.homes.filter(h => Math.abs(h.y - y) < 0.5), low = y => Math.min(...at(y).map(h => LEVELS[h.area][0])), high = y => Math.max(...at(y).map(h => LEVELS[h.area][1])), { F0, F1, F2 } = C.plan;
  for (const y of [F0, F1, F2]) assert.ok(at(y).length >= 2, 'monsters at ' + y);
  assert.ok(high(F0) < low(F1) && high(F1) < low(F2)); assert.equal(C.guards.length, 3);
  const size = f => statSync(new URL('../../web/sky/assets/' + f, import.meta.url)).size; assert.ok(size('castle.pack') <= 450e3, 'pack ' + size('castle.pack')); assert.ok(size('castle.webp') <= 300e3); assert.ok(size('castle_s.webp') <= 150e3);
});

test('the castle: in the rooms the lens is never in a wall', async () => {
  const { lensAt, clearOf } = await import('../../web/sky/lens.js'), C = makeCourse({ level: 1 }), { F0, F1 } = C.plan, walls = C.solids.filter(s => s.wall); let bad = 0, n = 0;
  for (const [x0, x1, z0, z1, y] of [[-7, 7, -26, -17, F0], [-5, 5, -33, -26, F0], [7, 14.7, -33, -25.6, F0], [-6, 6, -24, -18, F1], [-8, 8, -42, -26, F1], [-14.7, -8, -35, -26, F1]].map(q => [q[0], q[1], q[2] + DZ, q[3] + DZ, q[4]])) for (let x = x0 + 0.8; x < x1 - 0.7; x += 1.1) for (let z = z0 + 0.8; z < z1 - 0.7; z += 1.1) for (let a = 0; a < 12; a++) {
    const near = walls.filter(s => Math.abs(s.cx - x) < (s.r || s.hx) + 5 && Math.abs(s.cz - z) < (s.r || s.hz) + 5), yaw = a * Math.PI / 6, o = lensAt(near, x, y + 1.32, z, yaw, 0.57, 3.35); n++; if (clearOf(near, x - Math.sin(yaw) * o.back, y + 1.32 + o.rise, z - Math.cos(yaw) * o.back) < -0.12) bad++; }
  assert.ok(n > 1500 && bad / n < 0.01, bad + ' of ' + n);
});
