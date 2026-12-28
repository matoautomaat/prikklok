// WOLKENTUIN, the fair: the numbers of the rides (does it feel right, does nothing hit anything) and a walker with the real rules of sim.js
// that walks from the boat to every ride and every stall.
//   node tests/sky/fair.test.mjs --show       a line for everything
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../web/sky/places/fair_rides.js';
import { makeCourse, STALLS, TEXTS } from '../../web/sky/places/fair.js';
import { createRace, newRunner, DT } from '../../web/sky/sim.js';

const SHOW = process.argv.includes('--show'), say = (...a) => SHOW && console.log(...a), { hypot, acos, max, min, abs, PI } = Math, O = R.place(), copy = o => ({ x: o.x, y: o.y, z: o.z, f: [...o.f], u: [...o.u] }), dt = 1 / 60;
const fast = R.coaster('fast'), calm = R.coaster('calm'), ghost = R.ghost(), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function feel(f, sec) { let a, b; const o = { v: 0, a: 0, turn: 0, low: 1e9, high: -1e9 }; for (let i = 0; i < sec / dt; i++) { f(1000 + i * dt); const c = copy(O); o.low = min(o.low, c.y); o.high = max(o.high, c.y); if (b) { o.v = max(o.v, hypot(c.x - b.x, c.y - b.y, c.z - b.z) / dt); o.turn = max(o.turn, acos(min(1, dot(c.f, b.f))) * 180 / PI); if (a) o.a = max(o.a, hypot(c.x - 2 * b.x + a.x, c.y - 2 * b.y + a.y, c.z - 2 * b.z + a.z) / dt / dt); } a = b; b = c; } return o; }
// most: metres a second, metres a second a second, degrees a picture
for (const [name, f, sec, V, A, D] of [['wheel', t => R.wheel(3, t, O), 96, 1.6, 0.6, 0.1], ['carousel', t => R.mount(2, t, O), 20, 2.6, 2.5, 0.6], ['swing', t => R.chair(4, t, O), 40, 11, 13, 1.3], ['tower', t => R.cabin(1, t, O), 22, 17, 24, 0.1], ['sailor', t => R.sailor(1, t, O), 60, 2, 1.5, 0.6], ['fast', t => R.car(fast, 0, 1, t, 0, O), fast.T, 25, 32, 2.1], ['calm', t => R.car(calm, 0, 1, t, 0, O), calm.T, 12, 10, 1.3], ['ghost', t => R.car(ghost, 0, 1, t, 0, O), ghost.T, 3, 8, 2.2]])
  test(`${name}: quick enough and smooth`, () => { const o = feel(f, sec); say(name, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +v.toFixed(2)]))); assert.ok(o.v < V && o.a < A && o.turn < D, JSON.stringify(o)); });

test('every ride starts within 8 seconds, a train never touches the one before it', () => {
  for (const [T, n, len] of [[fast, R.COASTER.n, 2 * R.COASTER.gap + 2.2], [ghost, R.GHOST.n, 1.6]]) {
    let wait = 0, close = 1e9; for (let t = 0; t < T.T; t += 0.05) { let q = 1e9; for (let i = 0; i < n; i++) { const u = (t + i * T.T / n) % T.T; q = min(q, u < T.stay - 0.7 ? 0 : T.T - u); } wait = max(wait, q); const s = i => { const u = (t + i * T.T / n) % T.T; return u < T.stay ? 0 : R.along(T, u - T.stay); }; const L = Array.from({ length: n }, (_, i) => s(i)).sort((a, b) => a - b); for (let i = 0; i < n; i++) close = min(close, ((L[(i + 1) % n] - L[i] + T.L) % T.L)); } say('waiting at most', wait.toFixed(1), 's, nearest', close.toFixed(1), 'm from front to front, a train is', len.toFixed(1)); assert.ok(wait < 8); assert.ok(close > len, `trains ${close} m apart`);
  }
});

const C = makeCourse({ level: 1 }), land = C.solids[0];
test('the track is free: of the ground, the wheel, the other rides and the heads of who walks below', () => {
  const W = R.WHEEL; let low = 1e9, wheel = 1e9, street = 1e9; for (const T of [fast, calm]) for (let s = 0; s < T.L; s += 0.5) { R.rail(T, s, O); const top = land.sd(O.x, O.z) < 0 ? land.top(O.x, O.z) : -99; low = min(low, O.y - top); if (abs(O.z - W.z) < 4.2) wheel = min(wheel, hypot(O.x - W.x, O.y - W.y) - W.r - 1.7); if (abs(O.x) < 5 && O.z > 30) street = min(street, O.y); for (const [n, x, z, r, h] of [['carousel', ...R.AT.carousel, 7.4, 9.5], ['swing', ...R.AT.swing, 10.5, 12], ['tower', ...R.AT.tower, 4, 32]]) if (O.y < h) assert.ok(hypot(O.x - x, O.z - z) > r + 1, `${n} at ${s} m: ${hypot(O.x - x, O.z - z).toFixed(1)}`); }
  say('lowest above the ground', low.toFixed(2), 'm, past the wheel', wheel.toFixed(1), 'm, over the street', street.toFixed(1), 'm'); assert.ok(low > 0.2 && wheel > 1 && street > 5);
});
test('all words are there in both languages', () => { for (const [k, v] of Object.entries(TEXTS)) assert.ok(v.length === 2 && v[0] && v[1], k); });

const p = newRunner('me'), G = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false }, step = () => { G.step({ me: I }); G.ev.length = 0; };
function go(x, z, near = 0.8, jump = false) { let t = 0, still = 0; while (t < 40) { const dx = x - p.x, dz = z - p.z, d = hypot(dx, dz); if (d < near) return t; I.x = dx / d; I.z = dz / d; const ox = p.x, oz = p.z; I.jump = jump && still > 0.4 && still < 0.7; step(); t += DT; still = hypot(p.x - ox, p.z - oz) < 0.02 ? still + DT : 0; if (p.dead > 0) return -1; if (still > 2.5) return -2; } return -3; }
const from = (x, y, z) => { Object.assign(p, newRunner('me')); p.x = x; p.y = y; p.z = z; I.x = I.z = 0; I.jump = false; for (let i = 0; i < 40; i++) step(); };
const sq = [[0, 26], [0, 9]], CO = R.COASTER, dockA = Math.atan2(...R.POND.dock), WAYS = { // the way to every ride: from the boat over the paths, without a jump
  wheel: [...sq, [6.5, -1], [6, -10], [0, -14], [0, -24.6], [0, -29]], carousel: [...sq, [-8, 0], [-18, 3.4], [-21.6, 4.6]], swing: [...sq, [8, 0], [17, 2.6], [23.4, 4.6]], ghost: [...sq, [8, 0], [10, -9], [26, -10.4], [35.4, -9]], tower: [...sq, [8, 0], [18, 6], [28, 15], [36.8, 16.6]], boats: [...sq, [-8, 0], [-10, -9], [-19, -15.4], [R.POND.x + Math.sin(dockA) * (R.POND.r + 1.4), R.POND.z + Math.cos(dockA) * (R.POND.r + 1.4)]], fast: [...sq, [-8, 0], [-19, 8.6], [-31, 13], [-37.4, 17], [-42.6, 17], [CO.x + 2.9, CO.z - 4.6]], calm: [...sq, [-8, 0], [-19, 8.6], [-31, 13], [-37.4, 17], [-42.6, 17], [CO.x + 2.9, CO.z + 2.4]] };
for (const [k, way] of Object.entries(WAYS)) test(`you walk from the boat to ${k}`, () => { from(0, 0.5, 42.4); let t = 0; for (const [x, z] of way) { const q = go(x, z); assert.ok(q >= 0, `${k}: stuck (${q}) on the way to ${x}, ${z}, at ${p.x.toFixed(1)}, ${p.y.toFixed(2)}, ${p.z.toFixed(1)}`); t += q; } say(k, t.toFixed(1), 's on foot, y', p.y.toFixed(2)); });
for (const [k, x, z] of STALLS) test(`you walk to the stall ${k}`, () => { from(0, 0.5, 42.4); const s = x < 0 ? 1 : -1; for (const [a, b] of [[0, z], [x + s * 1.9, z]]) { const q = go(a, b, 0.7); assert.ok(q >= 0, `${k}: ${q} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); } });

let high = 0;
// jumping: run to the edge, jump, jump again at the top, steer for the middle
function leap(x, y, z, r = 1.2, spring = false) { let t = 0, air = 0, twice = false, sprung = p.vy > 12; const y0 = p.y; while (t < 9) { const dx = x - p.x, dz = z - p.z, d = hypot(dx, dz) || 1, m = !p.ground && p.y < y + 0.05 && d < 3.1 ? (d < 2.5 ? -0.6 : 0) : min(1, d / 1.2); I.x = dx / d * m; I.z = dz / d * m; if (spring && p.vy > 12) return true; if (p.ground) { sprung = false; if (abs(p.y - y) < 1 && d < r) return true; air = 0; twice = false; const s = p.ground, nx = p.x + dx / d * 0.5, nz = p.z + dz / d * 0.5, on = s.sd ? s.sd(nx, nz) < 0 : s.r ? hypot(nx - s.x, nz - s.z) < s.r : abs(nx - s.cx) < s.hx && abs(nz - s.cz) < s.hz; I.jump = !on || t > 0.3 && hypot(p.vx, p.vz) < 0.5 && d > r; } else { air += DT; high = max(high, p.y); if (p.vy < 1.5 && !twice && air > 0.2) { I.jump = !I.jump; if (I.jump) twice = true; } else I.jump = twice || p.vy > 1.5 && !sprung; } step(); t += DT; if (p.dead > 0 || p.y < min(y, y0) - 8) return false; } return false; }
const bounce = (x, z) => { const l = C.solids.find(q => q.bounce && hypot(q.cx - x, q.cz - z) < 0.3); return leap(x, l.cy, z, 0, true); };
const via = (start, ...pts) => { from(...start); for (const q of pts) { if (q.length === 2) { assert.ok(bounce(...q), `no bounce at ${q}, ${p.y.toFixed(2)}`); continue; } high = p.y; assert.ok(leap(...q), `highest ${high.toFixed(1)} not on ${q.slice(0, 3)}: at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`); for (let i = 0; i < 12 && !p.ground?.bounce; i++) { I.x = I.z = 0; I.jump = false; step(); } } };
test('over the drum and the rafts to the isle above the falls', () => via([18, 1.2, -43], [21, -46.6], [23.6, 3.5, -51.6], [27.6, 5.3, -56.2], [27.4, 7, -61.8], [24.2, -66.6], [21, 13, -73.6, 1.6]));
test('up beside the carousel', () => via([-30, 0.5, -1], [-31.6, -5.4], [-33.6, 4.2, -9.6], [-29.4, 6, -13.2]));
test('down to the isle under the edge, and back', () => { via([74, 0.5, 3], [90, -3, 5, 2.5]); assert.ok(bounce(86.8, 3.4)); assert.ok(leap(75, 0, 2.6, 2), `back: ${p.x.toFixed(1)}, ${p.y.toFixed(1)}`); });
test('ten cats and two chests, each on the ground', () => { assert.equal(C.cats.length, 10); assert.equal(C.treasures.length, 2); for (const c of [...C.cats, ...C.treasures]) { const l = C.solids.filter(s => s.top && s.sd && s.sd(c.x, c.z) < -0.4 && abs(s.top(c.x, c.z) - c.y) < 0.5), b = C.solids.filter(s => !s.sd && abs(s.cy - c.y) < 0.2 && hypot(s.cx - c.x, s.cz - c.z) < 1.6); assert.ok(l.length + b.length, c.id); } });

test('a friend in a ride has a real place in your own fair: beside you or the nearest free one, never on your lap', async () => {
  const { places, choose, createMates } = await import('../../web/sky/echo/fair_mates.js'), THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), at = o => ({ x: o.x, y: o.y, z: o.z });
  for (const key of ['wheel', 'carousel', 'swing', 'tower', 'fast', 'calm', 'ghost']) { const l = places(R, key, null); assert.ok(l.length >= 3, key); assert.equal(new Set(l.map(q => q[0])).size, l.length, key + ': two places with one name'); }
  let T = 500; const mine = { def: { key: 'fast' }, i: 1, t0: 0 }, full = new Set(); let my = mine; R.car(fast, 0, R.COASTER.n, T, 0, O); // he is in another train on his own phone
  const q = choose(places(R, 'fast', mine), mine, 'fast', full, at(O), T, O); assert.ok(q[0].startsWith('fast.1.'), 'your own train has room: he sits with you, not in ' + q[0]);
  { const far = { x: at(O).x + 9, y: 1, z: at(O).z + 40 }, two = new Set(), l = places(R, 'fast', mine); for (let k = 0; k < 2; k++) { const s = choose(l, mine, 'fast', two, far, T, O); assert.ok(s[0].startsWith('fast.1.1.'), 'friend ' + k + ' sits right behind you, wherever he is on his own phone: ' + s[0]); two.add(s[0]); } }
  const M = createMates({ R, THREE, clock: () => T, mine: () => my, full }), friend = (id, what, x, y, z, anim = 'sit') => ({ P: { id, track: { when: 100 }, doing: { what, anim, since: 0 } }, o: { x, y, z, yaw: 0, anim }, spot: null });
  const a = friend('a', 'fast', 0, 0, 0), b = friend('b', 'calm', 0, 0, 0), V = {}; for (let i = 0; i < 60; i++) { T += 1 / 20; M.mate(a, V, 1 / 20); M.mate(b, V, 1 / 20); M.update(0.05); assert.equal(full.size, 2); }
  for (const f of [a, b]) { let d = 1e9; for (const c of [1, 2]) { R.car(fast, 1, R.COASTER.n, T, c * R.COASTER.gap, O); d = min(d, hypot(f.spot.x - O.x, f.spot.y - O.y, f.spot.z - O.z)); } assert.ok(d < 0.8, 'he sits in a car of the train, not above the rails: ' + d); } assert.ok(hypot(a.spot.x - b.spot.x, a.spot.z - b.spot.z) > 0.4 || abs(a.spot.y - b.spot.y) > 0.4, 'two friends, two places');
  my = { def: { key: 'calm' }, i: 0, t0: T - 9 }; M.mate(a, V, 0.05); assert.ok([...full].some(k => k.startsWith('calm.')), 'on the slow train the big ones are not there: he moves to yours');
  my = null; const c = friend('c', 'carousel', R.CAROUSEL.x + 3, 1, R.CAROUSEL.z); M.mate(c, V, 0.05); const n = +M.on.get('c').q[4]; my = { def: { key: 'carousel' }, i: n }; M.mate(c, V, 0.05); assert.notEqual(+M.on.get('c').q[4], n, 'you took his mount: he takes another');
  c.o.anim = ''; M.mate(c, V, 0.05); assert.equal(c.spot, null, 'he got off'); const e = friend('e', 'boats', R.POND.x, 0, R.POND.z); M.mate(e, V, 0.05); assert.equal(M.boats.length, 1); for (let i = 0; i < 20; i++) M.update(0.05); assert.equal(M.on.size + full.size, 0, 'who is gone keeps no place');
});

test('you never get off into somebody: the nearest firm ground beside it, on the lawn and not on the ride', async () => {
  const { freeGround } = await import('../../web/sky/echo/fair_mates.js'), C = makeCourse({ level: 1 }), K = R.CAROUSEL;
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, at = [K.x + Math.sin(a) * 8.2, 0, K.z + Math.cos(a) * 8.2, a]; assert.equal(freeGround(C, at, [[at[0] + 3, at[2]]]), at, 'nobody there: where you always got off'); const crowd = [[at[0], at[2]], [at[0] + 1, at[2] + 0.5]], to = freeGround(C, at, crowd);
    assert.ok(crowd.every(([x, z]) => hypot(to[0] - x, to[2] - z) >= 1), 'free at ' + i); assert.ok(hypot(to[0] - at[0], to[2] - at[2]) < 2.6 && abs(to[1] - at[1]) < 0.35, 'near, on the same ground ' + i); assert.ok(hypot(to[0] - K.x, to[2] - K.z) > 7.6, 'not back on the ride'); }
});
