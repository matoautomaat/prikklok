// WOLKENTUIN, the mountain of the giants: a walker with the real rules of sim.js plays both roads to the end, up to the nest and down to the
// black lake, and measures every jump: how often it still works a little early, a little late or a little off.
//   node tests/sky/peak.test.mjs --show       a line for every step
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, ROOM, GIANTS, M, R, rockAt } from '../../web/sky/places/peak.js';
import { WILD_GIANTS } from '../../web/sky/echo/rules/giants.js';
import { createRace, newRunner, floorAt, DT } from '../../web/sky/sim.js';
import { poseCourse } from '../../web/sky/kit.js';
import { lensAt, clearOf } from '../../web/sky/lens.js';

const SHOW = process.argv.includes('--show'), C = makeCourse({ level: 1 }); C.late(); const { hypot, sin, cos, min, max, abs, atan2, PI } = Math;
const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false };
const step = () => { W.step({ me: I }); W.ev.length = 0; C.tend(p); };
const keep = () => ({ p: { ...p, last: p.last && { ...p.last } }, t: W.t, clock: W.clock, road: C.road, tr: C.crumbles.map(s => [s.trod, s.gone, s.show, s.warn]) });
const back = s => { for (const k in p) delete p[k]; Object.assign(p, s.p, { last: s.p.last && { ...s.p.last } }); W.t = s.t; W.clock = s.clock; if (C.road !== s.road) { C.road = s.road; C.checkpoints.length = 0; C.checkpoints.push(...C.cps[s.road]); } C.crumbles.forEach((q, i) => { [q.trod, q.gone, q.show, q.warn] = s.tr[i]; }); poseCourse(C, W.t - DT); poseCourse(C, W.t); };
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

const up = play(C.roads.up, [0, 0, 52]), down = play(C.roads.down, [0, 0, 52]); if (SHOW || up.stop !== null || down.stop !== null) { show('up', up); show('down', down); }
test('the road up, from the camp to the nest, with the real rules', () => fair(up));
test('the road down, from the camp to the black lake', () => fair(down));
test('the hidden crack leads to the quarry', () => { const [x, y, z] = C.roads.nian[0].walk[0]; place(x, y + 0.3, z); assert.equal(walk(C.roads.nian[0].walk), 'ok'); });
test('each spring brings you onto its shelf, by hand and with room to spare', () => {
  for (const [i, q] of C.roads.pads.entries()) { let ok = 0; for (const off of [-0.25, 0, 0.25]) for (const late of [0.1, 0.3, 0.5]) { place(q.from[0], q.from[1] + 0.4, q.from[2]); let t = 0; while (t < 5 && !(p.ground === q.q)) { const dx = q.to[0] - p.x, dz = q.to[2] - p.z, c = cos(off), n = sin(off); if (t > late && p.y > q.to[1] - 1.5) run(dx * c + dz * n, dz * c - dx * n, min(1, hypot(dx, dz) / 1.2)); else I.x = I.z = 0; step(); t += DT; } if (p.ground === q.q) ok++; } assert.ok(ok >= 6, `spring ${i}: ${ok} of 9`); }
});
test('homes, finds, cats and chests lie on the ground, not in a wall', () => {
  const all = [...C.homes.map(q => [q.id, q]), ...C.finds.map(q => [q.id, q]), ...C.cats.map(q => [q.id, q]), ...C.treasures.map(q => [q.id, q]), ...C.guards.map(q => [q.id + '.stand', q.stand])]; assert.equal(C.cats.length, 10); assert.equal(C.treasures.length, 2);
  for (const [k, q] of all) { place(q.x, q.y + 0.4, q.z); const f = floorAt(C, q.x, q.z, q.y + 1); assert.ok(abs(f - q.y) < 0.75, `${k}: floor ${f.toFixed(2)} for ${q.y.toFixed(2)}`); assert.ok(hypot(p.x - q.x, p.z - q.z) < 0.35 && p.ground, `${k}: pushed to ${[p.x, p.y, p.z].map(v => v.toFixed(1))} from ${[q.x, q.y, q.z].map(v => v.toFixed(1))}`); }
});
test('the last stones to the chest in the lake can be jumped', () => { place(24, -43.6, 0.5); const l = C.plan.teeth.slice(-3).map(t => C.solids.find(s => s.id === t.i)); for (const s of l) { let ok = false; const S = keep(); for (const j2 of [0, 0.32, 0.5]) { back(S); if (leap({ s }, { wait: 0, edge: 0.25, j2, glide: false, off: 0 })) { ok = true; break; } } assert.ok(ok, 'stone at ' + s.cz); } });
test('indoors the lens stays in the room: from every place where you stand it finds room behind you', () => {
  const B = C.walls, W_ = { heart: [B.A, B.B, B.door], hall_a: [B.A, B.A2], hall_b: [B.A], holle: [B.B], krakel: [B.B], maze: [B.B, ...B.maze], bowl: [B.C], lake: [B.C], crack: [B.A, B.A2], descent: [B.A, B.B], stairs: [B.A, B.B], slide_a: [B.B, B.C] }; let n = 0, tight = 0;
  for (const c of [...C.cps.down.slice(1), ...C.guards.filter(g => g.y < 0).map(g => g.stand)]) { const r = C.inside(c.x, c.y + 0.3, c.z), w = W_[r]; assert.ok(w, `room ${r} at ` + [c.x, c.y, c.z]); for (let a = 0; a < 8; a++) { n++; const yaw = a * PI / 4, L = lensAt(w, c.x, c.y, c.z, yaw, 1.7, 4.2, {}), x = c.x - sin(yaw) * L.back, z = c.z - cos(yaw) * L.back; if (L.back < 1.1) tight++; const d = clearOf(w, x, c.y + max(1, L.rise), z, 0); assert.ok(d > 0.1, `${r}: the lens ${d.toFixed(2)} from the rock, seen from ${[c.x, c.z]} side ${a}`); } }
  assert.ok(tight / n < 0.25, `${tight} of ${n} too close`);
});
test('every area has its word in two languages and every giant its place', () => { for (const a of C.areas) assert.equal(C.texts['area.' + a.key].length, 2); const five = C.guards.filter(g => !g.wild); assert.deepEqual(five.map(g => g.id), GIANTS); for (const g of C.guards) if (g.wild) assert.ok(WILD_GIANTS.some(q => q.id === g.id) && !C.plan.lifts[g.id], g.id); /* out in the open, none of the five */ for (const g of five) { assert.ok(g.r >= 15.5, g.id); assert.ok(C.plan.lifts[g.id]); } for (const r of Object.keys(ROOM)) assert.ok(ROOM[r]); });
test('the map in the book can paint the mountain: every piece has edges', async () => { const { createMap } = await import('../../web/sky/echo/map.js'), [w, h] = createMap(C).size; assert.ok(w > 80 && w < 700 /* 677, with the last way to the bull giant: the mountain, the Daughter's Back and the Horned Kingdom; echo/map.js keeps it under four megabytes */ && h > 80 && h < 400, `${w} x ${h}`); });

// ---- off the road: everybody falls once
test('the rock you slide along is the rock you see: the measured outline is still that of the picture', async () => {
  const { seenAt } = await import('../../art/sky/peak_face.mjs'); let n = 0, far = 0, out = 0;
  for (let y = 9; y < 122; y += 7.3) for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI + 0.05, d = seenAt(y, a), e = rockAt(M[0] + d * sin(a), M[1] + d * cos(a), y); if (d > R(a, y) + 3) continue; n++; if (e > 0.9 || e < -0.75) far++; if (e < -1.4) out++; }
  assert.ok(n > 450, `${n} points`); assert.ok(far / n < 0.05, `${far} of ${n} points further than 0.9 m from the picture: run node art/sky/peak_face.mjs`); assert.ok(out / n < 0.01);
});
test('who runs off the road lands on something you can see, never on a step inside the rock, and never hangs', () => {
  const rock = new Set([C.walls.rock[0], C.walls.ring, C.walls.A, C.walls.A2]); let n = 0;
  for (const g of C.roads.up) if (g.walk) for (const q of g.walk) for (let k = 0; k < 6; k++) { const a = k * PI / 3 + 0.13; place(q[0], q[1] + 0.3, q[2]); if (!p.ground) continue; let t = 0, left = 0, on = 0; while (t < 16) { if (!left || t - left < 0.4) run(sin(a), cos(a)); else I.x = I.z = 0; I.jump = k % 2 === 1 && t > 0.25 && t < 0.5; step(); t += DT; if (p.dead > 0) break; if (!p.ground) { left ||= t; on = 0; } else if (left ? ++on > 20 : t > 1.6) break; } n++; const at = [p.x, p.y, p.z].map(v => v.toFixed(1)).join(' '); if (p.dead > 0) continue; assert.ok(t < 16, `still in the air after 16 s at ${at}`); assert.ok(!rock.has(p.ground), `stands inside the rock at ${at}`); }
  assert.ok(n > 300, `${n} falls`);
});
test('beside a climbing wall, under the ledge above it, nobody keeps hanging', () => {
  for (const [x, y, z, a] of [[-2.6, 66.8, 9.4, 2.75], [-6.3, 49.4, 15.5, 2.75]]) { place(x, y + 0.3, z); let t = 0, air = 0; while (t < 8) { run(sin(a), cos(a)); I.jump = t > 0.25 && t < 0.5; step(); t += DT; air = p.ground ? 0 : air + DT; } assert.ok(air < 6, `hangs ${air.toFixed(1)} s at ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`); }
});
test('with your back to the mountain the lens has the open air behind it', () => {
  const o = {}, walls = C.walls.rock; for (const g of C.roads.up) if (g.walk) for (const q of g.walk) { if (q[1] < 8 || q[1] > 120) continue; place(q[0], q[1] + 0.3, q[2]); if (!p.ground) continue; const dx = M[0] - p.x, dz = M[1] - p.z; for (let t = 0; t < 0.6; t += DT) { run(dx, dz); step(); } if (!p.ground) continue; lensAt(walls, p.x, p.y + 1.4, p.z, atan2(M[0] - p.x, M[1] - p.z), 1.5, 5, o); assert.ok(o.back > 2, `${o.back.toFixed(1)} m of room behind you at ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`); }
});
test('every rope lift and every place before a giant has a floor', () => {
  for (const [k, q] of [...Object.entries(C.plan.lifts).map(([k, q]) => [k, { x: q.x + sin(q.yaw) * 1.3, y: q.y, z: q.z + cos(q.yaw) * 1.3 }]), ...C.guards.map(g => [g.id, g.stand]), ...C.plan.rests.map(q => [q.key, q])]) { place(q.x, q.y + 0.05, q.z); assert.ok(p.ground && !(p.dead > 0) && hypot(p.x - q.x, p.z - q.z) < 0.7 && abs(p.y - q.y) < 0.6, `${k}: ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`); }
});
test('the pit between the halls has walls: nobody walks on into the rock, and you can jump out again', () => {
  const F = [C.inside(-5, -9, -5)]; assert.equal(F[0], 'gap');
  for (const [x, z] of [[-5.6, -6.2], [-8.8, -5.6], [-3, -4.8]]) for (let k = 0; k < 16; k++) { const a = k * PI / 8 + 0.13; place(x, -5.5, z); for (let t = 0; t < 5; t += DT) { run(sin(a), cos(a)); step(); if (p.ground && p.y < -12) assert.ok(p.x > -9 && p.x < 0 && p.z > -10 && p.z < 0, `under the floor of a hall, inside the rock, at ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`); } }
  let out = 0; for (let k = 0; k < 24 && !out; k++) for (const j2 of [0.35, 0.45]) { place(-4.7, -12.5, -5.3); for (let t = 0; t < 4; t += DT) { run(sin(k * PI / 12), cos(k * PI / 12)); I.jump = t > 0.3 && t < 0.58 || t > 0.3 + j2 && t < 3; step(); if (p.ground && p.y > -9.4) { out++; break; } } } assert.ok(out, 'no way out of the pit');
});
test('who runs off the edge of the turtle never stands on something nobody sees', () => {
  let n = 0, off = 0; for (let i = 0; i < 48; i++) { const a = i * PI / 24; let r = 40; while (floorAt(C, M[0] + r * sin(a), r * cos(a), 1) > -3 && r < 90) r += 0.5; place(M[0] + (r - 3) * sin(a), 1.5, (r - 3) * cos(a)); if (!p.ground || p.y < -2) continue; n++; let low = 0; for (let t = 0; t < 7; t += DT) { run(sin(a), cos(a)); step(); if (p.dead > 0) break; if (p.y < -6) low = 1; assert.ok(!(p.ground && p.y < -6), `stands at ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`); } off += low; }
  assert.ok(n > 30 && off > 15, `${off} of ${n} fell`);
});
test('beside the climbing walls the rock is closed: who walks against it stays on the ledge', () => {
  for (const [x, y, z] of [[-1.2, 66.8, 9], [-0.9, 66.8, 9], [-2.6, 66.8, 9], [-2.8, 58.2, 10.6], [2.4, 75.6, 6], ...C.plan.rests.filter(q => q.road === 'up' && q.y > 100 && q.y < 120).flatMap(q => [[q.x - 1, q.y, q.z], [q.x + 1, q.y, q.z]])]) { place(x, y + 0.3, z); let low = 1e9; for (let t = 0; t < 2.5; t += DT) { const l = hypot(M[0] - x, M[1] - z); run((M[0] - x) / l, (M[1] - z) / l); step(); low = min(low, p.y); } assert.ok(low > y - 1, `from ${[x, y, z]} down to ${low.toFixed(1)}`); }
});

test('the walls of the caves are closed up to the lawn: nobody jumps over them onto a black floor inside the rock', () => {
  const roads = [[[0, -12, -53], [0, -24, -77]], [[-53, -19, -70], [-53, -20, -76]]], bad = []; let n = 0;
  const was = C.door.s.gone; C.door.s.gone = true; // the stone door is open
  for (const [a, b] of roads) for (let k = 0; k <= 1.001; k += 0.125) for (let r = 0; r < 12; r++) for (const wait of [6, 14]) {
    const at = [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k), w = r / 12 * PI * 2; place(at[0], at[1] + 0.4, at[2]); n++;
    for (let i = 0; i < 110; i++) { run(sin(w), cos(w)); I.jump = i % 24 >= wait && i % 24 < wait + 9; step(); }
    I.jump = false; run(0, 0, 0); for (let i = 0; i < 50; i++) step();
    if (p.ground?.name === 'high') bad.push([p.x, p.y, p.z].map(v => v.toFixed(1)).join(' '));
  }
  C.door.s.gone = was; assert.ok(n > 400); assert.deepEqual(bad, []);
});
// ------------------------------------------------------------ the food for the animals: up to each dish and back to the camp, by the real rules
function net(from, { jump = false, to = null, n = 30000, G = 0.9 } = {}) { // everywhere you come from here, on foot or also with jumps; stops when it is at `to`
  const key = () => `${Math.round(p.x / G)},${Math.round(p.y / 1.2)},${Math.round(p.z / G)}`, put = a => { Object.assign(p, newRunner('me')); p.x = a.x; p.y = a.y + 0.05; p.z = a.z; p.last = { x: a.x, y: a.y, z: a.z }; Object.assign(I, { x: 0, z: 0, jump: false }); step(); step(); }; put(from);
  const seen = new Set([key()]), line = [{ x: p.x, y: p.y, z: p.z }], far = () => (to ? hypot(p.x - to.x, p.y - to.y, p.z - to.z) : 9);
  for (let i = 0; i < line.length && i < n; i++) for (let k = 0; k < 8; k++) for (const J of jump ? [0, 1] : [0]) {
    put(line[i]); for (let j = 0; j < (J ? 90 : 14); j++) { run(sin(k * PI / 4), cos(k * PI / 4)); I.jump = !!J && (j < 18 || j > 26 && j < 44); step(); if (p.dead > 0 || J && j > 6 && p.ground) break; }
    if (!p.ground || p.dead > 0 || p.x > 56 /* the young turtle beside it: no dish needs it, and it would eat the whole search */) continue; if (far() < 1.4) return true; const id = key(); if (!seen.has(id)) { seen.add(id); line.push({ x: p.x, y: p.y, z: p.z }); } }
  return to ? false : line;
}
test('every dish of the mountain can be reached, and from each you come back to the camp', () => {
  const D = Object.fromEntries(C.finds.filter(f => f.kind === 'dish').map(f => [f.id, f])), camp = { x: 0, y: 0, z: 52 }, by = (l, q) => Math.min(...l.map(a => hypot(a.x - q.x, a.y - q.y, a.z - q.z))), track = f => { const l = [], real = W.step; W.step = a => { real.call(W, a); if (p.ground && !(p.dead > 0)) l.push({ x: p.x, y: p.y, z: p.z }); }; try { f(); } finally { W.step = real; } return l; };
  assert.equal(Object.keys(D).length, 5); const lawn = net(camp, { G: 1 }); for (const id of ['pk_dish1', 'pk_dish3']) { assert.ok(by(lawn, D[id]) < 1.2, id + ' on foot'); assert.ok(net(D[id], { to: camp, G: 1 }), id + ' and back'); }
  const [x, y, z] = C.roads.short[0].walk[0], short = track(() => assert.equal(play(C.roads.short, [x, y, z]).stop, null)); assert.ok(by(lawn, { x, y, z }) < 1.2); assert.ok(by(short, D.pk_dish4) < 1.4, 'on the short cut'); assert.ok(net(short.at(-1), { to: camp, G: 1 }), 'and back over the path');
  const down = track(() => play(C.roads.down, [0, 0, 52])); for (const id of ['pk_dish2', 'pk_dish5']) { const l = net(D[id]), i = down.findIndex(q => by(l, q) < 0.8); assert.ok(i > 0, id + ' beside the road down'); assert.ok(net(down[i], { to: D[id] }), id); assert.ok(net(D[id], { to: { x: 0, y: 0, z: 40 }, jump: true, G: 1.8 }), id + ': out of the caves again'); }
});
