// WOLKENTUIN, the mountain of the giants: a walker with the real rules of sim.js plays both roads to the end, up to the nest and down to the
// black lake, and measures every jump: how often it still works a little early, a little late or a little off.
//   node tests/sky/peak.test.mjs --show       a line for every step
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, ROOM, GIANTS } from '/home/user/prikklok-giants/web/sky/places/peak.js';
import { createRace, newRunner, floorAt, DT } from '/home/user/prikklok-giants/web/sky/sim.js';
import { poseCourse } from '/home/user/prikklok-giants/web/sky/kit.js';
import { lensAt, clearOf } from '/home/user/prikklok-giants/web/sky/lens.js';

const SHOW = process.argv.includes('--show'), C = makeCourse({ level: 1 }); C.late(); const { hypot, sin, cos, min, max, abs, PI } = Math;
const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false };
let TR = []; const step = () => { W.step({ me: I }); W.ev.length = 0; C.tend(p); TR.push([p.x, p.y, p.z, p.vx, p.vy, p.vz, p.yaw, p.ground ? 1 : 0]); };
const keep = () => ({ TRn: TR.slice(), p: { ...p, last: p.last && { ...p.last } }, t: W.t, clock: W.clock, road: C.road, tr: C.crumbles.map(s => [s.trod, s.gone, s.show, s.warn]) });
const back = s => { TR = s.TRn.slice(); for (const k in p) delete p[k]; Object.assign(p, s.p, { last: s.p.last && { ...s.p.last } }); W.t = s.t; W.clock = s.clock; if (C.road !== s.road) { C.road = s.road; C.checkpoints.length = 0; C.checkpoints.push(...C.cps[s.road]); } C.crumbles.forEach((q, i) => { [q.trod, q.gone, q.show, q.warn] = s.tr[i]; }); poseCourse(C, W.t - DT); poseCourse(C, W.t); };
const place = (x, y, z) => { Object.assign(p, newRunner('me')); p.x = x; p.y = y; p.z = z; p.last = { x, y, z }; Object.assign(I, { x: 0, z: 0, jump: false }); C.tend(p); for (let i = 0; i < 30; i++) step(); };
const run = (dx, dz, m = 1) => { const l = hypot(dx, dz) || 1; I.x = dx / l * m; I.z = dz / l * m; };
const mid = s => (s.kind === 'land' ? null : s.kind === 'ramp' ? [s.cx, (s.y0 + s.y1) / 2, s.cz] : [s.cx, s.cy, s.cz]);

// run along points; what: 'ok', or why not
function walk(pts, { until = 1.0, first = false } = {}) {
  I.jump = false; for (let k = first ? 0 : 1; k < pts.length; k++) { let t = 0; const [x, y, z] = pts[k]; while (hypot(x - p.x, z - p.z) > (k === pts.length - 1 ? until : 1.1)) { run(x - p.x, z - p.z); step(); t += DT; if (p.dead > 0) return `fell near ${[p.x, p.y, p.z].map(v => v.toFixed(1))} on the way to ${pts[k].map(v => v.toFixed(1))}`; if (t > 14) return `stuck at ${[p.x, p.y, p.z].map(v => v.toFixed(1))} on the way to ${pts[k].map(v => v.toFixed(1))}`; } if (abs(p.y - y) > 2.6) return `wrong height ${p.y.toFixed(1)} at ${pts[k].map(v => v.toFixed(1))}`; }
  return 'ok';
}
// one jump. g: { s, aim }; q: { wait, edge, j2, glide, off }
function leap(g, q) {
  const s = g.s, goalAt = () => g.aim || mid(s); let t = 0, up = 0, pressed = false, on = 0; const floorY = p.y; I.jump = false;
  while (t < 9 + q.wait) {
    if (t < q.wait) { I.x = I.z = 0; I.jump = false; step(); t += DT; if (p.dead > 0) return false; continue; }
    let [x, , z] = goalAt(); const v = s.move ? [(s.cx - s.px) / DT, (s.cz - s.pz) / DT] : [0, 0]; x += v[0] * 0.3; z += v[1] * 0.3; let dx = x - p.x, dz = z - p.z; const d = hypot(dx, dz), a = q.off, c = cos(a), n = sin(a); if (up < 0.5) [dx, dz] = [dx * c + dz * n, dz * c - dx * n]; run(dx, dz, min(1, up > 0.3 ? d / 0.7 : 1));
    if (!up) { const e = q.edge + 0.12, f = floorAt(C, p.x + dx / (d || 1) * e, p.z + dz / (d || 1) * e, p.y); if (p.ground === s && d < 1) return true; I.jump = f < p.y - 0.6; if (I.jump) up = DT; }
    else { up += DT; if (q.j2 && !pressed && up > q.j2) { if (I.jump) I.jump = false; else { I.jump = true; pressed = true; } } else if (pressed) I.jump = q.glide || up < q.j2 + 0.3; else I.jump = up < 0.3 && !(q.j2 && up > q.j2 - 0.05); }
    step(); t += DT; if (p.dead > 0 || p.y < floorY - 7) return false;
    if (p.ground === s) { if (++on > 6) { I.jump = false; return true; } I.jump = false; } else if (up > 0.2 && p.ground && p.ground !== s) return false; else on = 0;
  }
  return false;
}
function climb(g) { let t = 0; const s = g.s; I.jump = false; while (t < 16) { const [x] = mid(s), z = g.z - 1; run((x - p.x) * 1.5, z - p.z); step(); t += DT; if (p.dead > 0) return false; if (p.ground === s && p.z < g.z - 0.5) return true; } return false; }
function slide(a, b) { let t = 0, top = 0; I.jump = false; while (t < 14) { run(b[0] - p.x, b[2] - p.z); step(); t += DT; top = max(top, hypot(p.vx, p.vz)); if (p.dead > 0) return null; if (hypot(b[0] - p.x, b[2] - p.z) < 1.2) return { t, top }; } return null; }

export function play(road, from) {
  const rows = []; place(...from); let t0 = W.t, since = W.t, worst = 0, need = null;
  for (const [n, g] of road.entries()) {
    const say = o => rows.push({ n, ...o }), at = [p.x, p.y, p.z].map(v => v.toFixed(1)).join(' ');
    if (g.rest !== undefined) { walk([[p.x, p.y, p.z], [g.x, g.y, g.z]], { until: 0.5 }); for (let i = 0; i < 20; i++) { I.x = I.z = 0; step(); } const gap = W.t - since; worst = max(worst, gap); since = W.t; say({ k: 'rest', note: `${C.checkpoints[p.cp]?.key} after ${gap.toFixed(1)} s`, cp: p.cp, want: g.rest, bad: p.cp !== g.rest }); continue; }
    if (g.slide) { const r = slide(...g.slide); say({ k: 'slide', note: r ? `${r.t.toFixed(1)} s, ${r.top.toFixed(1)} m/s` : 'NO WAY ' + at, bad: !r }); if (!r) return { rows, stop: n }; continue; }
    if (g.climb) { const s = keep(), ok = climb({ ...g, s: g.s.s }); say({ k: 'climb', note: ok ? `${(W.t - s.t).toFixed(1)} s` : 'NO WAY ' + at + ' now ' + [p.x, p.y, p.z].map(v => v.toFixed(1)), bad: !ok }); if (!ok) return { rows, stop: n }; continue; }
    if (g.walk && !g.jump) { const e = walk(g.walk, { first: hypot(g.walk[0][0] - p.x, g.walk[0][2] - p.z) > 1.5 }); say({ k: 'walk', note: e, bad: e !== 'ok' }); if (e !== 'ok') return { rows, stop: n }; continue; }
    // a jump, onto a stone or onto the next piece of path. Wait for the wind and for what moves; then the same a bit early, late and crooked
    const s = g.s.s || g.s, aim = g.walk ? g.walk[Math.min(1, g.walk.length - 1)] : null, G = { s, aim }, moving = s.move || p.ground?.move || C.windy || p.ground?.crumble, waits = p.ground?.crumble ? [0, 0.2, 0.4] : moving ? Array.from({ length: 32 }, (_, i) => i * 0.2) : [0], S = keep(), hits = []; let tried = 0;
    const list = waits.flatMap(wait => [0, 0.32, 0.5].flatMap(j2 => (j2 ? [false, true] : [false]).map(glide => ({ wait, j2, glide, edge: 0.25, off: 0 }))));
    for (const q of list) { back(S); tried++; if (leap(G, q)) hits.push({ q, end: keep() }); if (hits.length > 30) break; }
    if (!hits.length) { say({ k: 'jump', note: `NO WAY from ${at} to ${(aim || mid(s)).map(v => v.toFixed(1))}`, bad: true }); return { rows, stop: n }; }
    let best = null; for (const h of hits.slice(0, 12)) { let ok = 0, all = 0; for (const w of moving ? [-0.12, 0, 0.12] : [0]) for (const off of [-0.17, 0, 0.17]) for (const edge of [0.1, 0.45]) for (const j of h.q.j2 ? [-0.1, 0, 0.1] : [0]) { back(S); all++; if (leap(G, { ...h.q, wait: max(0, h.q.wait + w), off, edge, j2: h.q.j2 ? h.q.j2 + j : 0 })) ok++; } if (!best || ok / all > best.share + 0.02) best = { share: ok / all, h }; if (ok === all) break; }
    const single = hits.some(h => !h.q.j2), m = aim || mid(s); say({ k: 'jump', share: best.share, single, bad: best.share < 0.5, note: `sure ${(best.share * 100).toFixed(0)}% of tries ${(hits.length / tried * 100).toFixed(0)}% ${single ? 'one jump' : 'two jumps'} far ${hypot(m[0] - S.p.x, m[2] - S.p.z).toFixed(1)} up ${(m[1] - S.p.y).toFixed(1)}` });
    back(best.h.end); if (g.walk) { const e = walk(g.walk.slice(1), { first: true }); say({ k: 'walk', note: e, bad: e !== 'ok' }); if (e !== 'ok') return { rows, stop: n }; }
  }
  return { rows, stop: null, t: W.t - t0, worst };
}
const show = (name, r) => { console.log('--- ' + name, r.stop === null ? `whole way in ${r.t.toFixed(0)} s, longest between two resting places ${r.worst.toFixed(0)} s` : 'STOPS at ' + r.stop); for (const q of r.rows) if (SHOW || q.bad) console.log(String(q.n).padStart(3), q.k.padEnd(6), q.note, q.bad ? ' <<<' : ''); };
const fair = r => { assert.equal(r.stop, null, 'stops at step ' + r.stop + ': ' + r.rows.at(-1)?.note); for (const q of r.rows) assert.ok(!q.bad, `step ${q.n} ${q.k}: ${q.note}`); assert.ok(r.worst <= 40, 'longest between resting places ' + r.worst); };

import { writeFileSync } from 'node:fs'; for (const r of ['up','down']) { TR = []; const q = play(C.roads[r], [0,0,52]); writeFileSync('/tmp/claude-0/s/315604982439/scratchpad/gi_check/track_'+r+'.json', JSON.stringify(TR.map(a=>a.map(v=>+v.toFixed(3))))); console.log(r, q.stop, TR.length, 'steps of', DT); }
