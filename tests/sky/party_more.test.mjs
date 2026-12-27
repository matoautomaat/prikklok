// Party Plaza: Duck!, Last Seat and Dizzy Cups, and the last ten seconds of the games that got a new end.
import test from 'node:test'; import assert from 'node:assert/strict';
import { advance } from '../../web/sky/echo/party/match.js'; import { share } from './tools/party-people.mjs';
const NO = { x: 0, y: 0, h: 0, c: -1, tap: false }, get = g => import(`../../web/sky/echo/party/rules/${g}.js`), D = await get('duck'), T = await get('train'), C = await get('cups'), S = await get('steamer'), W = await get('wok'), H = await get('count'), F = await get('fizz');
const none = [0, 0, 0, 0], run = (G, s, I, until) => { let k = 0; const seen = []; while (!s.over && !until?.(s) && k++ < 4000) { const n = s.t; advance(G, s, i => ({ ...NO, ...I?.(s, i) }), none); for (const e of s.ev) if (e[0] >= n && !seen.some(q => q[0] === e[0] && q[1] === e[1] && q[2] === e[2])) seen.push([...e]); } return seen; };

test('duck: who sits up at a beam hears the bell; who ducks in time does not, and later is worth more', () => {
  const at = back => { const s = D.start(12, 4); run(D, s, null, s => s.o.some(o => o[0] === 0 && D.what(o, 0) !== 2 && o[1] - s.t === back)); const seen = run(D, s, (q, i) => ({ tap: i === 0 && q.t === s.t, c: D.time(q) }), q => q.ev.some(e => e[1] === 'bong' && e[2] === 1)); return [s.pts[0], seen.some(e => e[1] === 'bong' && e[2] === 0)]; };
  const late = at(3), soon = at(14); assert.equal(late[1], false); assert.equal(soon[1], false); assert.ok(late[0] > soon[0] && soon[0] >= 1, `${late} ${soon}`);
});
test('duck: a tap that comes late over the line counts from the moment it was made', () => { const s = D.start(12, 4); run(D, s, null, q => q.o.some(o => o[0] === 0 && o[1] - q.t === 2)); const c = (s.t - 5 + 100) % 100; run(D, s, (q, i) => (i === 0 ? { tap: true, c } : {}), q => q.t > s.t + 1 || q.ev.some(e => e[1] === 'down' && e[2] === 0)); assert.ok(s.ev.some(e => e[1] === 'down' && e[2] === 0)); });
test('last seat: fewer doors than people, every door takes one, and nobody is lost when the train goes', () => {
  for (let k = 0; k < 6; k++) { const s = T.start(k * 31 + 2, 4); let trains = 0; while (!s.over) { advance(T, s, () => NO, [1, 1, 1, 1]); const inside = s.i.filter(v => v >= 0); assert.equal(new Set(inside).size, inside.length, 'one in every seat'); if (s.ev.some(e => e[0] >= s.t - 1 && e[1] === 'open')) { trains++; assert.ok(s.g.filter(v => v === 1).length < 4); } } assert.ok(trains >= 6); assert.ok(Math.max(...s.pts) > 0); }
});
test('dizzy cups: a round is a point, the wrong way is nothing, too wild for too long makes you sick', () => {
  const spin = (v, long = 6) => { const s = C.start(5, 4); const seen = run(C, s, (q, i) => (i ? {} : { x: v / 3 }), q => q.t > long * 30); return [s.pts[0], seen.some(e => e[1] === 'sick'), s.z[0]]; };
  const [calm, ill] = spin(1.5), [back] = spin(-1.5), [, wild] = spin(3.1); assert.ok(calm >= 6 && calm <= 9, `${calm}`); assert.equal(ill, false); assert.equal(back, 0); assert.equal(wild, true);
});
test('dizzy cups: the phone feels how fast and which way a finger goes, small rounds, big rounds, few moves a second, and a change of way', () => {
  for (const [r, hz, v] of [[0.4, 60, 1.6], [1.6, 60, 2.8], [1, 15, 1.8], [1, 120, -2]]) { const f = C.feel(); let a = 0; for (let k = 0; k < hz; k++) { a += v * Math.PI * 2 / hz; f.move(Math.cos(a) * r, Math.sin(a) * r, 1000 + k * 1000 / hz); } const q = f.speed(2000) * 3; assert.ok(Math.abs(q - v) < 0.45, `${r} ${hz}: ${q} for ${v}`); for (let k = 0; k < hz / 2; k++) { a -= v * Math.PI * 2 / hz; f.move(Math.cos(a) * r, Math.sin(a) * r, 2000 + k * 1000 / hz); } assert.ok(f.speed(2500) * v < 0, 'turned round'); f.move(0, 0, 2600); assert.equal(f.speed(2600), 0); }
});
test('dizzy cups: after the arrow turns, the computer players turn along', () => { for (let q = 1; q < 6; q++) { const s = C.start(q, 4); let was = 1, at = 0, seen = 0; while (!s.over) { advance(C, s, () => NO, [1, 1, 1, 1]); if (s.g !== was) { was = s.g; at = s.t; } if (at && s.t === at + 75) { seen++; assert.ok(s.w.filter((w, i) => w * s.g > 0.5 || s.p[i].h).length >= 3, `${s.t}: ${s.w}`); } } assert.ok(seen >= 2); } });
test('dumpling rain: the giant goes to who stands closest to its middle, the others under it are flat and get up again', () => {
  const s = S.start(3, 4); run(S, s, null, q => q.d.some(d => d[3] === 2)); const q = s.d.find(d => d[3] === 2); s.d = [q]; run(S, s, null, x => { [[0.2, 0], [1.6, 0], [-1.7, 0], [5, 5]].forEach(([a, b], i) => Object.assign(x.p[i], { x: q[0] + a, z: q[1] + b, vx: 0, vz: 0 })); x.d = x.d.filter(d => d[3] === 2); return x.t >= q[2] - 1; });
  const was = [...s.pts]; advance(S, s, () => NO, none); assert.equal(s.g, 0); assert.ok(s.pts[0] - was[0] >= S.WORTH); assert.ok(s.f[1] > 0 && s.f[2] > 0 && !s.f[0] && !s.f[3]); run(S, s, null, x => x.t > q[2] + S.FLAT + 2); assert.ok(s.f.every(v => !v) && s.p.every(p => !p.h));
});
test('golden tofu: with the high fire at the end everything counts double', () => { const s = W.start(1, 4); s.t = s.end - 8 * 30; s.q[0] = [W.GOLD - 1, 0, 0, 0, 0, 0]; advance(W, s, () => NO, none); assert.equal(s.pts[0], 2); });
test('how many: the last time there is one giant chicken, it is counted as one, and lying down does not stop your thumb', () => {
  const s = H.start(9, 4); run(H, s, null, q => q.k === 2); assert.equal(s.d.filter(q => q[4] === 3).length, 1); assert.equal(s.d.filter(q => !q[0]).length, s.c); const seen = run(H, s, null, q => q.p[0].h > 10); assert.ok(seen.some(e => e[1] === 'over')); const m = s.m[0]; advance(H, s, i => ({ ...NO, tap: i === 0 }), none); assert.equal(s.m[0], m + 1);
});
test('hot lantern: the big one at the end costs two hearts, and nobody falls below nothing', () => { for (const [back, cost] of [[20, 1], [4, 2]]) { const s = F.start(2, 4); s.t = s.end - back * 30; s.w = 1; s.f = 1; s.q = 5; advance(F, s, () => NO, none); assert.equal(s.pts[1], 5 - cost); } const s = F.start(2, 4); s.t = s.end - 60; s.w = 0; s.f = 1; s.q = 5; s.pts[0] = 1; advance(F, s, () => NO, none); assert.equal(s.pts[0], 0); });
for (const g of ['steamer', 'duck', 'train', 'cups', 'wok', 'count']) test(`${g}: a sensible person who reacts late wins sometimes, not always`, async () => { const q = await share(g, 60); assert.ok(q.won >= 20 && q.won <= 80, JSON.stringify(q)); });
