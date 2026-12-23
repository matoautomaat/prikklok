// ECHO ISLES: the dragons without a screen. node --test tests/sky/dragons.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { LANES, SEA, acts, place, planner, heart, read, cranes } from '../../web/sky/echo/dragons.js';
import { giantWay } from '../../web/sky/echo/wonders.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { ROUND } from '../../web/sky/look.js';

const file = n => new URL('../../web/sky/assets/' + n, import.meta.url), C = makeCourse({}), giant = giantWay(C), plan = planner(C, giant), T0 = Date.UTC(2026, 11, 24, 9) / 1000, p = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0 };
const some = (lane, n) => Array.from({ length: n }, (_, i) => plan(lane, Math.floor(T0 / LANES[lane].every) + i));

test('the pack: light, whole, and all of them together within 25 000 triangles', () => {
  const S = read(new Uint8Array(gunzipSync(readFileSync(file('dragons.pack'))))); assert.ok(statSync(file('dragons.pack')).size + statSync(file('dragons_s.webp')).size < 120e3, 'a phone fetches less than 120 kB'); assert.ok(statSync(file('dragons.webp')).size < 200e3);
  assert.ok(S.near.f <= 7000 && S.far.f <= 1700, `${S.near.f} ${S.far.f}`); assert.ok(2 * S.near.f + 4 * S.far.f <= 25000);
  for (const k of ['near', 'far']) { const g = S[k]; assert.ok(Math.max(...g.I) === g.v - 1); for (let i = 0; i < g.v; i++) { const s = g.X[i * 4 + 3] / g.Q; assert.ok(s >= -1 && s <= S.S + 0.01, 'on the spine ' + s); assert.ok(Math.hypot(g.X[i * 4], g.X[i * 4 + 1]) / g.Q < 6); const l = Math.hypot(g.N[i * 3], g.N[i * 3 + 1], g.N[i * 3 + 2]); assert.ok(l > 118 && l < 134, 'normal ' + l); }
    let skull = 0, out = 0; for (let i = 0; i < g.v; i++) if (g.M[i * 4 + 3] === 0 && g.M[i * 4 + 2] > 200) { skull++; if (g.X[i * 4] * g.N[i * 3] + g.X[i * 4 + 1] * g.N[i * 3 + 1] > 0) out++; } assert.ok(skull > 40 && out / skull > 0.75, 'the head is lit from outside ' + out / skull); }
});

test('everybody sees the same: it only knows the clock', () => {
  const other = planner(makeCourse({}), giantWay(makeCourse({})));
  for (const lane in LANES) for (const a of some(lane, 3)) { const b = other(lane, a.n); for (let t = 0; t < a.last; t += 17) for (const i in a.bodies) { place(a, a.bodies[i], t, p); place(b, b.bodies[i], t, q); assert.deepEqual(p, q); } }
  const late = planner(C, giant), n = Math.floor(T0 / LANES.pass.every) + 5; for (let i = 0; i < 60; i++) late.early(LANES.pass.from + n * LANES.pass.every - 60 + i); assert.deepEqual(late('pass', n).way.P, plan('pass', n).way.P); // in small steps or at once: the same way
});

test('never two great ones within four minutes, and nearly always something to find in the sky', () => {
  const l = some('pass', 200); for (let i = 1; i < l.length; i++) assert.ok(l[i].t0 - (l[i - 1].t0 + l[i - 1].last) > 240, `${l[i].t0 - l[i - 1].t0 - l[i - 1].last}`);
  let none = 0, most = 0, n = 0; for (let t = 0; t < 86400; t += 7) { const k = acts((T0 + t) * 1000, plan).reduce((s, a) => s + a.bodies.length, 0); if (!k) none++; most = Math.max(most, k); n++; } assert.ok(none / n < 0.12, 'empty ' + none / n); assert.ok(most <= 5, 'at once ' + most);
});

test('they come from under the clouds and go back into them, and swim like something large', () => {
  for (const lane in LANES) for (const a of some(lane, 12)) for (const b of a.bodies) {
    const tail = b.long / (a.v || 9); for (const t of [0, -tail * 0.5, -tail, a.last - tail, a.last - tail * 0.5, a.last]) { place(a, b, t, p); assert.ok(p.y < SEA - 4, `${a.key} at ${t.toFixed(0)} of ${a.last.toFixed(0)}: y ${p.y.toFixed(1)}`); }
    let high = 0; for (let t = 0; t < a.last; t += 0.5) { place(a, b, t, p); place(a, b, t + 0.5, q); const v = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) * 2; if (p.y > SEA) assert.ok(v > 2 && v < 32, `${a.key} speed ${v} at ${t}`); high = Math.max(high, p.y); } assert.ok(high > 30 && high < 125, `${a.key} high ${high}`);
  }
});

test('they touch no isle, no hill, no house, not the giant, and never come before the lens', () => {
  for (const lane in LANES) for (const a of some(lane, lane === 'pass' ? 40 : 14)) for (const b of a.bodies) for (let t = 0; t < a.last; t += 0.6) {
    place(a, b, t, p); if (p.y < SEA) continue; const r = Math.hypot(p.x, p.z);
    for (const [x, y, z, w, , , pw, ph] of ROUND) { const l = Math.hypot(x, z), h = w * ph / pw, e = Math.hypot(Math.abs((p.x * x + p.z * z) / l - l) / 0.34, (p.x * z - p.z * x) / l); assert.ok(e > w * 0.5 + 3 || p.y > y + h * 0.5 + 2, `${a.key} through a far isle at ${t}: ${e.toFixed(0)} of ${w.toFixed(0)}`); }
    if (lane !== 'pass') { assert.ok(r > 138, `${a.key} comes to ${r.toFixed(0)} m`); continue; }
    if (r < 150) for (const s of C.near(p.x, p.z)) assert.ok(p.y - (s.kind === 'land' ? s.top(p.x, p.z) : s.cy ?? s.y) > 15, `${a.key} over ${s.look} ${p.y}`);
    giant.at(a.t0 + t, q); assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 24 || p.y - q.y > 16, a.key + ' and the giant');
  }
});

test('two that play stay round their pearl', () => {
  for (const a of some('pair', 10)) for (let t = 40; t < a.last - 50; t += 1) { const h = [...heart(a, t)]; place(a, a.bodies[0], t, p); place(a, a.bodies[1], t, q); assert.ok(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) > 22, 'they keep apart'); assert.ok(Math.hypot(p.x - h[0], p.y - h[1], p.z - h[2]) < 45 && Math.hypot(p.x - h[0], p.y - h[1], p.z - h[2]) > 12); }
});

test('the cranes: by day and dry, the same for everybody, and never low', () => {
  let n = 0, some = 0; for (let t = 0; t < 40000; t += 5) { const l = cranes((T0 + t) * 1000); n++; if (!l.length) continue; some++; assert.deepEqual(l, cranes((T0 + t) * 1000)); assert.ok(l.length <= 11); for (const c of l) assert.ok(c.y > 40 && Math.hypot(c.x, c.z) > 120 && c.show >= 0 && c.show <= 1 && Number.isFinite(c.beat)); } assert.ok(some / n > 0.1 && some / n < 0.6, 'there ' + some / n);
});
