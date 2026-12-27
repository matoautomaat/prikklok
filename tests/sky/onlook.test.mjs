// WHO LOOKS ON sees the match too: over the net at Coral Beach and at the table tennis table, also when one player plays against the figures or the waiter.
// He only listens: he never gets a place, never leads, never says a word. And without anybody near nothing extra is said.
//   node tests/sky/onlook.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createVolley } from '../../web/sky/echo/beach/volley.js';
import { createRoster } from '../../web/sky/echo/beach/volley_net.js';
import { gameWord } from '../../web/sky/echo/games/word.js';
import { createMatch, pack, robot } from '../../web/sky/echo/ball/pong.js';
import { agree, createDuo, first } from '../../web/sky/echo/ball/duo.js';
import { createOnlook } from '../../web/sky/echo/ball/onlook.js';
const DT = 1 / 60, rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- over the net. The one on the court swings when the ball is there and walks to it
const court = { x: -60, z: 52, hx: 7, hz: 3.6 }, play = (V, i) => { const s = V.seats[i], q = V.spot(i), k = V.need(i); if (k === 'serve' ? V.T > .8 : k && V.left(i) < .03) V.swing({ dir: 0, power: .5, lift: k === 'smash' ? -1 : k === 'serve' ? 1 : 0 }, i); if (!q) return null; const x = q[0] - s.x, z = q[1] - s.z, l = Math.hypot(x, z); return l < .15 ? null : { x: x / l, z: z / l }; };
function beach(n, near) {
  let t = 1e6; const line = [], P = Array.from({ length: n }, (_, i) => { const V = createVolley({ court, seed: 97 * (20 + i) + 3 }), q = { V, me: 'phone' + i, said: 0, kinds: {} }; q.N = createRoster({ V, id: () => q.me, now: () => t, seen: () => near.on, send: m => { const g = gameWord(JSON.parse(JSON.stringify(m))); assert.ok(g, JSON.stringify(m)); q.said++; q.kinds[g.w.w] = (q.kinds[g.w.w] || 0) + 1; for (const o of P) if (o !== q) line.push([t + 150, o, q.me, JSON.stringify(g)]); } }); return q; });
  return { P, step(sec, look) { for (let k = 0; k < sec * 60; k++) { t += DT * 1000; for (let i = 0; i < line.length;) if (line[i][0] <= t) { const [l] = line.splice(i, 1); l[1].N.hear(l[2], JSON.parse(l[3]).w); } else i++; for (const q of P) { q.N.update(DT); if (q.N.live) q.V.update(DT, q.N.mine >= 0 ? play(q.V, q.N.mine) : null); if (q.N.mine >= 0 && q.V.phase === 'over' && q.V.host && q.V.T > 3) q.V.again(); } look?.(); } } };
}
const same = (A, C) => { const c = { all: 0, near: 0, score: 0, n: 0 }; return { c, look() { c.n++; if (String(A.score) === String(C.score)) c.score++; if (A.phase === 'rally' && C.phase === 'rally' && A.n === C.n) { c.all++; if (Math.hypot(A.ball.x - C.ball.x, A.ball.z - C.ball.z) < .6) c.near++; } } }; };
test('over the net, one player and an onlooker: the same ball and score, in few words, and the onlooker says and leads nothing', () => {
  const near = { on: true }, L = beach(2, near), [A, C] = L.P; A.V.start(0); A.N.sit(0); L.step(3); const { c, look } = same(A.V, C.V); A.said = 0; let most = 0; L.step(240, () => { look(); most = Math.max(most, ...C.V.score); assert.equal(C.V.host, false); assert.equal(C.N.mine, -1); });
  assert.equal(C.said, 0); assert.equal(C.V.seats[0].who, 'phone0'); assert.ok(C.V.seats.slice(1).every(s => s.who === 'bot')); assert.ok(A.V.host); assert.ok(most > 2, 'points ' + most); assert.ok(c.all > 3000 && c.near / c.all > .95, `ball ${c.near}/${c.all}`); assert.ok(c.score / c.n > .9, `score ${c.score}/${c.n}`); assert.ok(A.said / 240 < 4, 'words a second ' + A.said / 240);
});
test('over the net: who comes later sees how it stands within a second; nobody near, no words but the sign of life', () => {
  const near = { on: false }, L = beach(2, near), [A, C] = L.P; A.V.start(0); A.N.sit(0); L.step(60); assert.deepEqual(Object.keys(A.kinds), ['i']); assert.ok(A.said < 100, 'said ' + A.said); assert.notEqual(String(A.V.score), '0,0'); near.on = true; L.step(1); assert.equal(String(C.V.score), String(A.V.score)); near.on = false; L.step(1); const n = A.kinds.t | 0; L.step(20); assert.equal(A.kinds.t | 0, n, 'quiet again');
});
test('over the net, two players and an onlooker: one match on three phones, and when both go it is over', () => {
  const near = { on: true }, L = beach(3, near), [A, B, C] = L.P; A.V.start(0); A.N.sit(0); L.step(2); B.N.sit(2); L.step(3); const a = same(A.V, C.V), b = same(B.V, C.V); L.step(200, () => { a.look(); b.look(); assert.equal(C.V.host, false); });
  assert.equal(C.said, 0); assert.deepEqual([C.V.seats[0].who, C.V.seats[2].who], ['phone0', 'phone1']); for (const { c } of [a, b]) { assert.ok(c.all > 2500 && c.near / c.all > .93, `ball ${c.near}/${c.all}`); assert.ok(c.score / c.n > .88, `score ${c.score}/${c.n}`); }
  A.N.stand(); L.step(2); assert.equal(B.V.host, true); assert.equal(C.V.host, false); assert.equal(C.V.seats[0].who, 'bot'); B.N.stand(); L.step(1); assert.equal(C.N.live, false); assert.equal(C.said, 0);
});
test('over the net: an onlooker who steps in gets a free place and the match goes on; the first player keeps the lead', () => {
  const L = beach(2, { on: true }), [A, C] = L.P; A.V.start(0); A.N.sit(0); L.step(40); const s = String(A.V.score); C.N.sit(C.N.free(1)); L.step(1); assert.ok(A.V.host && !C.V.host); assert.equal(A.N.mine, 0); assert.equal(A.V.seats[C.N.mine].who, 'phone1'); assert.ok(A.V.score[0] + A.V.score[1] >= s.split(',').reduce((a, v) => a + +v, 0));
});

// ---- the table, as ball/table.js does it: who plays says his strokes, and alone also those of the waiter
function table(n, near, seed) {
  let T = 0; const q = [], P = Array.from({ length: n }, (_, i) => { const id = 'aaaa' + i, r = rng(seed * 9 + i), o = { id, said: 0, look: createOnlook(), m: null, b: robot('normal', r) }, D = o.D = createDuo({ me: () => id, now: () => T, watched: () => near.on, send: m => { const w = gameWord(JSON.parse(JSON.stringify(m))); assert.ok(w, JSON.stringify(m)); o.said++; for (const x of P) if (x !== o) q.push([T + .15, x, o, w]); } });
    D.on.here = () => { o.m = createMatch({ foe: 'friend', roll: r, first: first(D.mine, 0) }); D.now(0, o.m.score); }; D.on.hit = (w, s) => { o.m.hear(w); agree(o.m, s, 0, 0, D.mine); }; D.on.miss = s => { o.m.miss(); agree(o.m, s, 0, 0, D.mine); }; D.on.look = (e, w) => o.look.hear(e, w, !!(D.ends[0] && D.ends[1]));
    o.sit = e => { o.m = createMatch({ foe: 'good', roll: r }); D.stand(e, 0, o.m.score); }; return o; });
  return { P, step(sec, f) { for (let k = 0; k < sec * 60; k++) { T += DT; for (let i = 0; i < q.length;) if (q[i][0] <= T) { const [[, x, o, w]] = q.splice(i, 1); x.D.hear({ id: o.id, name: 'N' }, w); } else i++; for (const o of P) { o.D.update(DT); if (o.D.mine === null) { o.ev = o.look.update(DT); continue; } o.b(o.m, DT); const friend = !!o.D.other; for (const e of o.m.step(DT)) { if (e.e === 'hit') { if (!friend) o.D.show(pack(o.m.s, o.m.n), 2, e.who === 1); else if (!e.who) { o.D.now(0, o.m.score); o.D.hit(e.word); } } if (e.e === 'miss') o.missed = true; if (e.e === 'point') { o.D.now(0, o.m.score); if (friend && o.missed) o.D.miss(); if (!friend && (e.why === 'miss' || e.why === 'far')) o.D.show(null, 2, e.who === 0); o.missed = false; } } } f?.(); } } };
}
// what the onlooker sees next to what this player saw somewhere in the last 170 ms (a word takes 150; a stroke of the other one reaches both at once)
const flat = (A, W) => { const c = { all: 0, near: 0, serve: 0, held: 0 }, old = []; return { c, look() { old.push({ phase: A.m.phase, server: A.m.server, striker: A.m.striker, x: A.m.ball.x, f: A.m.ball.f }); if (old.length > 11) old.shift(); const m = W.look.m; if (!m) return; const l = old.filter(o => o.phase === m.phase); if (!l.length) return; if (m.phase === 'serve') { c.serve++; if (l.some(o => o.server === m.server)) c.held++; } else if (m.phase === 'fly') { const k = l.filter(o => o.striker === m.striker); if (!k.length) return; c.all++; if (k.some(o => Math.hypot(m.ball.x - o.x, m.ball.f - o.f) < .5)) c.near++; } } }; };
test('the table, one player against the waiter and an onlooker: the ball flies, both strike, the right one serves, and he says nothing', () => {
  for (const end of [0, 1]) { const L = table(2, { on: true }, 3 + end), [A, C] = L.P; A.sit(end); L.step(2.2); if (C.look.m) assert.equal(C.look.foe, 2, 'from the first stroke he knows who stands there'); L.step(1.8); const { c, look } = flat(A, C); A.said = 0; let hits = [0, 0], far = 0; L.step(90, () => { look(); if (A.m.phase === 'end' && A.m.ph !== null) A.m.again(); for (const e of C.ev || []) if (e.e === 'hit') hits[e.who]++; const M = C.look.m; for (const p of M.men) far = Math.max(far, Math.abs(p.x)); assert.ok(Number.isFinite(M.ball.x + M.ball.f + M.ball.h)); });
    assert.equal(C.said, 0); assert.equal(C.look.end, end); assert.equal(C.look.foe, 2); assert.equal(C.D.mine, null); assert.ok(hits[0] > 10 && hits[1] > 10, 'strokes ' + hits); assert.ok(c.all > 1000 && c.near / c.all > .95, `ball ${c.near}/${c.all}`); assert.ok(c.held / c.serve > .85, `serve ${c.held}/${c.serve}`); assert.ok(far > .5, 'they run'); assert.ok(A.said / 90 < 3.5, 'words ' + A.said / 90);
    A.D.stand(null); L.step(1); assert.ok(!C.D.ends[0] && !C.D.ends[1]); }
});
test('the table: nobody near, no strokes said; a lost word puts the ball back', () => {
  const near = { on: false }, L = table(2, near, 5), [A, C] = L.P; A.sit(0); L.step(30); assert.equal(C.look.m, null); assert.ok(A.said < 30); near.on = true; L.step(6); assert.ok(C.look.m); near.on = false; L.step(9); assert.notEqual(C.look.m.phase, 'fly');
});
test('the table, two players and an onlooker: one match, the score of both, and nothing of the waiter is left', () => {
  const L = table(3, { on: true }, 8), [A, B, C] = L.P; A.sit(0); L.step(12); assert.equal(C.look.foe, 2); B.sit(1); L.step(6); assert.equal(A.D.other?.id, 'aaaa1'); assert.ok(C.look.two); assert.equal(C.look.foe, 0); const { c, look } = flat(A, C), hits = [0, 0]; let ok = 0, n = 0; L.step(50, () => { look(); if (A.m.phase === 'end') return; n++; if (String(C.look.m.score) === String(A.m.score)) ok++; for (const e of C.ev || []) if (e.e === 'hit') hits[e.who]++; });
  assert.equal(C.said, 0); assert.ok(hits[0] > 5 && hits[1] > 5, 'strokes ' + hits); assert.ok(c.all > 500 && c.near / c.all > .9, `ball ${c.near}/${c.all}`); assert.ok(ok / n > .85, `score ${ok}/${n}`);
});
