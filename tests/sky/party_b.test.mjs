// Party Plaza: what is special in the rules of Golden Tofu, Cloud Hop, Picture Day, How Many? and Tile Step.
import test from 'node:test'; import assert from 'node:assert/strict';
import { advance } from '../../web/sky/echo/party/match.js';
import * as W from '../../web/sky/echo/party/rules/wok.js'; import * as C from '../../web/sky/echo/party/rules/cloud.js'; import * as P from '../../web/sky/echo/party/rules/photo.js'; import * as N from '../../web/sky/echo/party/rules/count.js'; import * as T from '../../web/sky/echo/party/rules/tiles.js';
const NO = { x: 0, y: 0, h: 0, c: -1, tap: false }, run = (G, s, k, I = () => NO, bots = []) => { while (k-- && !s.over) advance(G, s, i => ({ ...NO, ...I(s, i) }), bots); return s; }, heard = (s, w) => s.ev.filter(e => e[1] === w).map(e => e[2]);
test('tofu: a flick lays the side you flick to in the pan, four the same way bring it round, and every side can be reached', () => {
  const q = [0, 1, 2, 3, 4, 5]; assert.equal(W.over(q, 1)[0], 3); assert.equal(W.over(q, 2)[0], 2); assert.equal(W.over(q, 3)[0], 4); assert.equal(W.over(q, 4)[0], 5);
  for (const d of [1, 2, 3, 4]) { let r = q; for (let k = 0; k < 4; k++) { r = W.over(r, d); assert.equal(new Set(r).size, 6); } assert.deepEqual(r, q); } for (const [a, b] of [[1, 2], [3, 4]]) assert.deepEqual(W.over(W.over(q, a), b), q);
  const s = W.start(1, 2); run(W, s, 1, () => ({ x: 1 })); assert.equal(s.a[0][0], 1); run(W, s, W.FLY + 4, () => ({ x: 1 })); assert.equal(s.a[0][0], 0, 'one flick is one throw, also with the finger still there'); run(W, s, 1, () => ({ x: 2 })); assert.equal(s.a[0][0], 1, 'and further on in the same drag is the next');
});
test('tofu: golden counts, burnt takes it back, and a perfect one makes the tofu of the others jump', () => {
  const s = W.start(2, 2); run(W, s, W.GOLD); assert.deepEqual(s.pts, [1, 1]); run(W, s, W.BURNT); assert.deepEqual(s.pts, [0, 0]); assert.equal(heard(s, 'burn').length, 2);
  const g = W.start(3, 2); g.q[0] = [W.GOLD - 1, 30, 30, 30, 30, 30]; run(W, g, 1); assert.equal(g.pts[0], 6); assert.ok(g.a[1][0] > 0, 'it jumps'); assert.deepEqual(heard(g, 'oil'), [1]); run(W, g, W.REST + 1); assert.ok(g.q[0].slice(1).every(v => v === 0), 'a new one');
});
test('clouds: coins never lie under anybody; alone you get them, together you sink and nobody does', () => {
  for (let k = 0; k < 60; k++) { const s = C.start(k * 71, 2 + k % 3); assert.ok(s.at.every(c => s.g[c] === 0)); assert.ok(s.g.filter(Boolean).length >= 3); }
  const s = C.start(5, 3), l = s.g.map((v, k) => [v, k]).filter(q => q[0]).sort((a, b) => b[0] - a[0]).map(q => q[1]), v = s.g[l[1]], to = [l[0], l[0], l[1]]; run(C, s, C.PICK + C.AIR + 3, (q, i) => ({ tap: q.t === 5, c: to[i] })); assert.deepEqual(s.pts, [0, 0, v]); assert.deepEqual(s.no, [1, 1, 0]); assert.deepEqual(heard(s, 'sink'), [0, 1]); run(C, s, C.SEE + 3); assert.equal(new Set(s.at).size, 3, 'each back on a cloud of their own');
  const a = C.start(9, 2); run(C, a, 4, (q, i) => ({ tap: true, c: i ? 99 : 4 })); assert.deepEqual(a.to, [4, -1], 'only the nine clouds');
});
test('clouds: until they hop you may change your mind', () => { const s = C.start(4, 2); run(C, s, 60, q => ({ tap: q.t === 10 || q.t === 40, c: q.t < 30 ? 4 : 1 })); assert.equal(s.to[0], 1); });
test('picture: the closest to the middle of the light gets three, others in it one, outside nothing', () => {
  const s = P.start(8, 4); while (s.c[6] - s.t > 1) run(P, s, 1); const [, , x, z] = s.c; [[0.1, 0], [1.4, 0], [-1.4, 0], [5, 0]].forEach(([a], i) => { Object.assign(s.p[i], { x: Math.max(-5, Math.min(5, x + a)), z, vx: 0, vz: 0, h: 0 }); }); if (Math.abs(s.p[3].x - x) < P.LIGHT) s.p[3].x = -5; run(P, s, 2); assert.deepEqual(s.pts, [3, 1, 1, 0]); assert.equal(s.l[0], 1); assert.ok(heard(s, 'flash').length === 1);
  let most = 0, last = 0; for (let k = 0; k < 20; k++) { const a = run(P, P.start(k, 4), 4000, () => NO, [1, 1, 1, 1]); most = Math.max(most, a.c[7]); last += a.c[7]; assert.ok(a.p.every(p => Math.abs(p.x) <= 5.3 && Math.abs(p.z) <= 3.3)); } assert.ok(last / 20 > 9 && most < 20, `${last / 20}`);
});
test('counting: every chicken comes past in full and is counted once; right gives three, one off one', () => {
  for (let k = 0; k < 40; k++) { const s = N.start(k * 13, 4); for (let j = 0; j < 3; j++) { assert.equal(s.d.filter(q => q[0] === 0).length, s.c); for (const q of s.d) assert.ok(q[1] >= s.w && q[1] + q[2] <= s.w + N.RUN + 1, `${q} ends in time`); const w = s.k; while (!s.over && s.k === w) run(N, s, 1); } }
  const s = N.start(6, 4), c = s.c; run(N, s, 325, (q, i) => ({ tap: !q.f && q.t < [c, c + 1, c - 1, c + 3][i] })); assert.deepEqual(s.pts, [3, 1, 1, 0]); assert.ok(Math.abs(N.where([0, 10, 60, 0, 1, 0, 1], 10)[0] - N.where([0, 10, 60, 0, 1, 0, 1], 70)[0]) < 1e-9, 'who turns round goes out where it came in');
});
test('tiles: fewer right ones every time, always one; on a right one you stay, on a wrong one you fall and are back for the next', () => {
  for (let k = 0; k < 30; k++) { const s = T.start(k * 7, 4); for (let j = 0; j < T.TIMES; j++) { assert.equal(s.g.filter(v => v === s.c).length, T.RIGHT[j]); const w = s.k; while (!s.over && s.k === w) run(T, s, 1); } }
  const s = T.start(12, 2), ok = T.centre(s.g.indexOf(s.c)), no = T.centre(s.g.findIndex(v => v !== s.c)); while (s.f < 1) run(T, s, 1); [[0, ok], [1, no]].forEach(([i, [x, z]]) => Object.assign(s.p[i], { x, z, vx: 0, vz: 0 })); while (s.f < 2) run(T, s, 1); run(T, s, 3); assert.deepEqual(s.pts, [3, 0]); assert.deepEqual(s.o, [0, 1]); run(T, s, T.GONE); assert.deepEqual(s.o, [0, 0]); assert.equal(s.f, 0);
});
test('a sensible person who sees everything 0.2 s late (a program, see tools/party-people.mjs) wins sometimes, never nearly always and never nearly never', async () => { const { share, PEOPLE } = await import('./tools/party-people.mjs'); for (const g in PEOPLE) { const { won } = await share(g, 60); assert.ok(won >= 25 && won <= 75, `${g}: ${won} %`); } }); // sixty games say little: the figures of two hundred are in the coordination document
test('tofu: somebody who only swings about, without looking, still fries some sides', () => {
  let all = 0; for (let k = 0; k < 20; k++) { const s = W.start(k * 613 + 11, 4); while (!s.over) { const a = s.t * 0.35 + Math.sin(s.t * 0.05 + k) * 2; advance(W, s, () => ({ ...NO, x: Math.cos(a), y: Math.sin(a), h: 1 }), [0, 1, 1, 1]); } assert.ok(s.pts[0] > 0, `game ${k}: nothing at all`); all += s.pts[0]; } assert.ok(all / 20 > 4, `${all / 20}`);
});
test('picture: whoever presses while the button is lit jumps in, from anywhere, and scores in the very first picture', () => {
  const play = (k, late) => { const s = P.start(k * 613 + 11, 4); let lit = -1; while (!s.c[7]) { if (P.now(s) && lit < 0) lit = s.t; run(P, s, 1, (q, i) => (i ? NO : { ...NO, tap: lit >= 0 && s.t === lit + late }), [0, 1, 1, 1]); } return s.pts[0]; };
  for (const late of [8, 20, 32]) { let n = 0; for (let k = 0; k < 40; k++) n += play(k, late) > 0; assert.ok(n >= 32, `${late}: ${n} of 40`); }
  for (let k = 0; k < 20; k++) { const s = P.start(k, 4); let was = null; while (!s.over) { run(P, s, 1, () => NO, [1, 1, 1, 1]); const at = s.c[4] + ',' + s.c[5]; if (P.now(s)) { if (was) assert.equal(at, was, 'once it is lit the light stays'); was = at; } else was = null; } }
  assert.ok(P.LIGHT * 2 < 6 && P.NOW >= 36);
});
