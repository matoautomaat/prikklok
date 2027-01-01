// The raw blocks and the frozen wave at the foot of the palace of ice stop you (castle_ice.js): nobody stands inside the ice, nobody sticks in it, and the ways round are as wide as you need.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeCourse } from '../../web/sky/places/skerry.js';
import { newRunner, createRace, DT } from '../../web/sky/sim.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { place, solids } from '../../web/sky/echo/snow/castle_plan.js';
import { H } from '../../web/sky/echo/snow/places.js';
import { GROW, LANES, iceAt, iceComes } from '../../web/sky/echo/snow/castle_ice.js';

const { hypot, abs, sin, cos, PI, max, min } = Math, world = ice => { const C = makeCourse(); for (const s of place(H, solids().filter(s => ice || s.name !== 'ice'))) C.more(s); return C; }, NOW = world(true), OLD = world(false);
const run = (C, x, y, z) => { const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.online = true; Object.assign(p, { x: H.x + x, y: y + .03, z: H.z + z }); return { go: (u = 0, v = 0) => W.step({ me: { x: u, z: v } }), at: () => [p.x - H.x, p.y, p.z - H.z], ground: () => !!p.ground }; };
const far = (a, b) => hypot(a[0] - b[0], a[2] - b[2]), ways = LANES.flatMap(([lo, , P], i) => [1, -1].flatMap(s => [0, 1].map(back => { const q = P.map(([x, z]) => [x * s, z]); return [`${i} ${s} ${back}`, lo > 0 ? 4.2 : 0, back ? q.reverse() : q]; })));
// where you can stand on the ledge and on the shelf round the foot, before there was ice that stops you
const spots = (() => { const l = []; for (const y of [0, 4.2]) for (let x = -17.5; x <= 17.5; x += .7) for (let z = -19; z < 9; z += .7) { if (y ? abs(x) > 12.9 || z < -12.9 || z > 7.9 || abs(x) < 10.9 && z < 6.9 && z > -10.4 : hypot(x, z + 2) > 17.3 || abs(x) < 13.4 && z < 8.4 && z > -13.4) continue; const r = run(OLD, x, y, z); for (let i = 0; i < 12; i++) r.go(); if (far(r.at(), [x, y, z]) < .02 && abs(r.at()[1] - y) < .06) l.push([x, y, z]); } return l; })();
function follow(P, y, C) { const r = run(C, P[0][0], y, P[0][1]); let i = 1, n = 0, still = 0; while (i < P.length && n < 1200 && still < 60) { const a = r.at(), u = P[i][0] - a[0], v = P[i][1] - a[2], d = hypot(u, v); if (d < .4) { i++; continue; } r.go(u / d, v / d); n++; if (far(r.at(), a) < .01) still++; if (r.at()[1] < y - .5) break; } return { ok: i >= P.length, n, at: r.at() }; }

test('along the wall on the ledge and round the foot, both sides, there and back: as quick as when the ice stopped nobody', () => {
  GROW.k = 1; for (const [name, y, P] of ways) { const a = follow(P, y, OLD), b = follow(P, y, NOW); assert.ok(a.ok && b.ok, name + JSON.stringify([a, b])); assert.ok(b.n <= a.n + 6, `${name}: ${b.n}, it was ${a.n}`); }
});
test('the ways to the stair, the gate, the sea and the slides feel no ice', () => {
  GROW.k = 1; for (let y = .6; y < 6; y += .6) for (let x = -5; x <= 5; x += .5) for (let z = y < 4.2 ? 9 : 4; z < 22; z += .5) assert.ok(iceAt(x, z, y) > .42, `stair and gate ${x} ${y} ${z}`);
  for (const s of solids().filter(s => /^chute(turn)?$/.test(s.name))) for (const u of [-.9, 0, .9]) for (let v = -1; v <= 1; v += .1) { const x = s.x + u * s.hx, z = s.z + v * s.hz, top = s.y0 === undefined ? s.y : null; if (top !== null) assert.ok(iceAt(x, z, top + .6) > .42, `${s.name} ${x} ${z}`); }
});
test('walking against it from every place to every side: never inside it, and nobody is caught', t => {
  GROW.k = 1; let n = 0, deep = 0, caught = []; for (const [i, q] of spots.entries()) { if (i % 3 || iceAt(q[0], q[2], q[1] + .6) < .42) continue; let best = 0; for (let k = 0; k < 8; k++) { const r = run(NOW, ...q), a = k * PI / 4; for (let j = 0; j < 75; j++) { r.go(sin(a), cos(a)); const p = r.at(); if (r.ground()) deep = max(deep, -iceAt(p[0], p[2], p[1] + .6)); n++; } best = max(best, far(r.at(), q)); } if (best < 1.5) caught.push(q); }
  t.diagnostic(JSON.stringify({ n, deep, caught })); assert.ok(n > 40000, 'enough walked ' + n); assert.ok(deep < .1, 'in the ice ' + deep); assert.equal(caught.length, 0);
});
test('the palace rises round you: softly to the nearest free place, and you can walk on', t => {
  let inside = 0, most = 0, quick = 0; const bad = []; for (const q of spots) { GROW.k = 1; if (iceAt(q[0], q[2], q[1] + .6) >= .3) continue; inside++; GROW.k = 0; const r = run(NOW, ...q); let v = 0; for (let i = 0; i < 300; i++) { iceComes(DT, H); const a = r.at(); r.go(); v = max(v, far(r.at(), a)); } if (v > .2) quick++; const e = r.at(); most = max(most, far(e, q)); for (let i = 0; i < 12; i++) r.go(); if (e[1] > -1 && (iceAt(e[0], e[2], e[1] + .6) < .3 || far(r.at(), e) > .02)) bad.push([q, e]); let best = 0; for (let k = 0; k < 8 && best < 1.5; k++) { const w = run(NOW, ...e); for (let i = 0; i < 100; i++) w.go(sin(k * PI / 4), cos(k * PI / 4)); best = max(best, far(w.at(), e)); } if (best < 1.5) bad.push(['caught', q, e]); }
  t.diagnostic(JSON.stringify({ spots: spots.length, inside, most, quick })); assert.ok(inside > 100); assert.deepEqual(bad, []); assert.ok(most < 3.2, 'so far ' + most); assert.ok(quick <= inside * .03, 'in one blow: ' + quick);
});
test('who walks with you: put aside as softly, and behind you along the ledge and round the foot', t => {
  const nav = createNav(NOW), stay = []; let inside = 0, quick = 0; for (const q of spots) { GROW.k = 1; if (iceAt(q[0], q[2], q[1] + .6) >= .3) continue; inside++; GROW.k = 0; const b = nav.join({ r: .3, h: 1.6, walk: 1.5, run: 8 }); nav.put(b, H.x + q[0], q[1], H.z + q[2]); for (let i = 0; i < 300; i++) { const x = b.x, z = b.z; iceComes(DT, H, [b]); nav.move(b, DT, null); quick = max(quick, hypot(b.x - x, b.z - z)); } if (iceAt(b.x - H.x, b.z - H.z, b.y + .6) < .28) stay.push([q, b.x - H.x, b.y, b.z - H.z]); nav.leave(b); }
  t.diagnostic(JSON.stringify({ inside, quick, stay: stay.length })); assert.ok(quick < .12, 'in one blow: ' + quick); assert.equal(stay.length, 0, JSON.stringify(stay.slice(0, 5)));
  // every stretch they could walk before there was ice that stops them (past the gate towers and over the edge at the back they never could: follow.js fetches them)
  const goes = (nav, a, c, y) => { const b = nav.join({ r: .3, h: 1.6, walk: 1.5, run: 8 }); nav.put(b, H.x + a[0], y, H.z + a[1]); let ok = false; for (let n = 0; n < 700 && !ok; n++) { nav.go(b, H.x + c[0], H.z + c[1], 3); nav.move(b, DT, null); ok = hypot(b.x - H.x - c[0], b.z - H.z - c[1]) < .5 && abs(b.y - y) < .6; } nav.leave(b); return ok; };
  GROW.k = 1; let could = 0; const lost = [], was = createNav(OLD); for (const [name, y, P] of ways) for (let i = 1; i < P.length; i++) if (goes(was, P[i - 1], P[i], y)) { could++; if (!goes(nav, P[i - 1], P[i], y)) lost.push([name, P[i - 1], P[i]]); }
  t.diagnostic(JSON.stringify({ could, lost })); assert.ok(could > 35, 'stretches ' + could); assert.deepEqual(lost, []);
});
test('the quest calls the ice, and nothing of its own with the same name (once it was called rise, like her song: the film began by itself)', () => {
  const f = readFileSync(new URL('../../web/sky/echo/snow/run.js', import.meta.url), 'utf8'), names = /import \{([^}]+)\} from '\.\/castle_ice\.js'/.exec(f)[1].split(',').map(s => s.trim().split(' as ').pop()); assert.ok(names.includes('iceComes'));
  for (const n of names) { assert.ok(!new RegExp(`(function|const|let|var) +${n}\\b`).test(f), n + ' is made a second time in run.js'); assert.ok(f.split(new RegExp(`\\b${n}\\b`)).length > 2, n + ' is used'); }
});
