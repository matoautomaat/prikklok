// Coral Beach, the match over the net: the rules played by robots, and two or more phones that play the same match over a slow line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createVolley, judge, NET } from '../../web/sky/echo/beach/volley.js';
import { createRoster, ID, QUIET } from '../../web/sky/echo/beach/volley_net.js';
import { gameWord } from '../../web/sky/echo/games/word.js';
import { readFileSync } from 'node:fs';
import { TEXTS, sayer } from '../../web/sky/echo/beach/volley_texts.js';
const court = { x: -60, z: 52, hx: 7, hz: 3.6 }, DT = 1 / 60, make = (seed, o = {}) => createVolley({ court, seed: seed * 97 + 3, ...o });
// a robot: how sure its finger is (seconds), how often it is asleep, how often it looks where the others stand
const KIND = { good: { sd: .12, miss: .03, wise: .85 }, normal: { sd: .22, miss: .1, wise: .5 } };
function robot(kind, seed) {
  let r = seed * 7919 % 2147483647 || 1, key = '', at = 0, beat = 0; const R = () => (r = r * 16807 % 2147483647) / 2147483647, N = () => R() + R() + R() + R() - 2, S = KIND[kind];
  return (V, i) => {
    if (kind === 'careless') { if ((beat -= DT) < 0) { beat = .3; V.swing({ dir: 0, power: 0, lift: 0 }, i); } return; }
    const k = V.need(i); if (!k) { key = ''; return; } const id = k === 'block' ? (key.endsWith('block') ? key : V.n + k) : V.n + k.replace('jump', 'smash'); if (id !== key) { key = id; at = R() < S.miss ? 9 : N() * S.sd; }
    if (k === 'serve') { if (V.T > .8) V.swing({ dir: N(), power: .6, lift: 1 }, i); return; } const l = V.left(i), s = V.seats[i], f = V.flight; if (k === 'jump') { if (l < .36) V.swing({ dir: 0, power: .7, lift: 1 }, i); return; } if (l > -at) return;
    if (k === 'block') V.swing({ dir: 0, power: .7, lift: 1 }, i); else if (k === 'dive') V.swing({ dir: Math.sign(V.uOf(s.side, f.b[2]) - V.uOf(s.side, s.z)) * .8, power: .7, lift: 0 }, i);
    else if (k === 'smash') { const t = V.seats.filter(q => q.side !== s.side).map(q => V.uOf(-s.side, q.z)); let u = N() * 2; if (R() < S.wise) { let b = -1; for (let v = -2.9; v <= 2.9; v += .4) { const e = Math.min(...t.map(a => Math.abs(a - v))); if (e > b) { b = e; u = v; } } } V.swing({ dir: -u / 3.35, power: .5 + .4 * R(), lift: -1 }, i); } else V.swing({ dir: N() * .7, power: .4, lift: 0 }, i);
  };
}
function match(kind, seed, seat = 0) { const V = make(seed), bot = robot(kind, seed), c = {}, long = []; V.sit(seat, 'me'); V.on.touch = e => { const k = (e.i === seat ? 'me' : e.i === (seat ^ 1) ? 'pal' : 'foe') + '.' + e.kind; c[k] = (c[k] || 0) + 1; }; V.on.point = e => long.push(e.strokes); V.start(seed % 4); let t = 0; for (; t < 1500 && V.phase !== 'over'; t += DT) { bot(V, seat); V.update(DT); } return { V, c, long, t, win: V.score[0] > V.score[1] === seat < 2 }; }
const many = (kind, n) => Array.from({ length: n }, (_, i) => match(kind, i + 1)), share = l => l.filter(m => m.win).length / l.length;

test('timing: perfect, good, early or late, missed', () => { assert.deepEqual([0, .06, -.15, -.25, .25, .4].map(judge), ['perfect', 'perfect', 'good', 'early', 'late', 'miss']); });
test('a normal player wins about six of ten first matches, a good one nearly all, blind tapping none', () => {
  const n = many('normal', 160), g = many('good', 60), c = many('careless', 60); assert.ok(share(n) > .48 && share(n) < .72, 'normal ' + share(n)); assert.ok(share(g) > .9, 'good ' + share(g)); assert.equal(share(c), 0);
  for (const m of [...n, ...g, ...c]) { const [a, b] = m.V.score; assert.equal(m.V.phase, 'over'); assert.ok(Math.max(a, b) >= 7 && Math.abs(a - b) >= 2 && (Math.max(a, b) === 7 || Math.abs(a - b) === 2), a + '-' + b); }
  const l = n.flatMap(m => m.long); assert.ok(l.filter(q => q >= 10).length / l.length > .35, 'long rallies'); assert.ok(n.reduce((a, m) => a + m.t, 0) / n.length < 300, 'a match takes a few minutes');
});
test('both sides of the net are equally fair', () => { for (const seat of [1, 2, 3]) { const l = share(Array.from({ length: 160 }, (_, i) => match('normal', i + 201, seat))); assert.ok(l > .44 && l < .74, seat + ' ' + l); } });
test('the good strokes are yours: digs, sets and smashes more often than your partner', () => { const l = many('normal', 40), sum = k => l.reduce((a, m) => a + (m.c[k] || 0), 0); const me = ['dig', 'dive', 'set', 'smash', 'over', 'block'].map(k => sum('me.' + k)).reduce((a, b) => a + b), pal = ['dig', 'dive', 'set', 'smash', 'over', 'block'].map(k => sum('pal.' + k)).reduce((a, b) => a + b); assert.ok(me > pal, me + ' ' + pal); assert.ok(sum('me.block') > 0 && sum('me.dive') > 0); });
test('who wins meets better players, who loses easier ones', () => { const V = make(3), a = V.level; V.sit(0, 'me'); V.start(0); const bot = robot('good', 3); for (let t = 0; t < 900 && V.phase !== 'over'; t += DT) { bot(V, 0); V.update(DT); } assert.ok(V.level > a); const W = make(4), b = W.level; W.sit(0, 'me'); W.start(0); for (let t = 0; t < 900 && W.phase !== 'over'; t += DT) W.update(DT); assert.ok(W.level < b); });
test('every ball goes over the net, nobody runs through it, and numbers stay numbers', () => {
  const V = make(8), bot = robot('normal', 8); V.sit(2, 'me'); V.start(2); let last = null; for (let t = 0; t < 200; t += DT) { bot(V, 2); V.update(DT); if (V.phase === 'over') V.again(); const x = V.ball.x, s = Math.sign(x - court.x); if (last && s !== last.s && V.phase === 'rally' && V.n === last.n && !V.flight?.net) assert.ok(V.ball.y > NET - .15, 'over at ' + V.ball.y); last = { s, n: V.n }; for (const q of V.seats) { assert.ok(Number.isFinite(q.x + q.z + q.y + q.yaw)); assert.ok((q.x - court.x) * q.side > .1); } }
});
test('sideways aims: a smash to the right lands right, seen from who smashes', () => { for (const side of [0, 2]) for (const dir of [-.8, .8]) { const V = make(5); V.sit(side, 'me'); let hit = null; V.on.touch = e => { if (e.i === side && e.kind === 'smash') hit = V.n; }; V.start(side); for (let t = 0; t < 240 && !hit; t += DT) { const k = V.need(side), l = V.left(side); if (k === 'jump' ? l < .4 : k === 'serve' || k && l <= .01) V.swing({ dir: k === 'smash' ? dir : k === 'dive' ? Math.sign(V.uOf(V.seats[side].side, V.flight.b[2]) - V.uOf(V.seats[side].side, V.seats[side].z)) : 0, power: .7, lift: k === 'jump' || k === 'block' ? 1 : -.5 }, side); V.update(DT); if (V.phase === 'over') V.again(); } assert.ok(hit); assert.equal(Math.sign(V.uOf(V.seats[side].side, V.flight.b[2])), Math.sign(dir)); } });
test('leaving gives the place back to a figure and the match goes on', () => { const V = make(6); V.sit(0, 'me'); V.start(0); for (let t = 0; t < 20; t += DT) V.update(DT); V.stand(0); const s = V.score[0] + V.score[1]; for (let t = 0; t < 120; t += DT) V.update(DT); assert.ok(V.phase === 'over' || V.score[0] + V.score[1] > s); });

// ---- phones: every word goes through the gate of together.js, as text, and arrives later
function phones(n, delay = .15) {
  let t = 1e6; const line = [], P = Array.from({ length: n }, (_, i) => { const V = make(20 + i), me = 'phone' + i, q = { V, me, on: true, bad: 0 }; q.N = createRoster({ V, id: () => me, now: () => t, send: m => { const g = gameWord(JSON.parse(JSON.stringify(m))); if (!g) { q.bad++; return; } if (q.on) for (const o of P) if (o !== q) line.push([t + delay * 1000, o, me, JSON.stringify(g)]); } }); return q; });
  return { P, get t() { return t; }, step(bots) { t += DT * 1000; for (let i = 0; i < line.length;) { const l = line[i]; if (l[0] <= t) { line.splice(i, 1); if (l[1].on) l[1].N.hear(l[2], JSON.parse(l[3]).w); } else i++; } P.forEach((q, i) => { if (!q.on) return; q.N.update(DT); if (q.N.mine >= 0) bots?.[i]?.(q.V, q.N.mine); if (q.N.live) q.V.update(DT); }); } };
}
for (const [name, a, b] of [['against each other', 0, 2], ['together', 0, 1]]) test('two phones, 150 ms apart, ' + name + ': the same match', () => {
  const L = phones(2), [A, B] = L.P, bots = [robot('good', 11), robot('good', 12)]; A.V.start(0); A.N.sit(a); for (let i = 0; i < 90; i++) L.step(bots); B.V.start(0); B.N.sit(b); for (let i = 0; i < 60; i++) L.step(bots);
  assert.equal(A.V.host, true); assert.equal(B.V.host, false); assert.equal(A.V.seats[b].who, 'phone1'); assert.equal(B.V.seats[a].who, 'phone0'); let same = 0, all = 0, far = 0, hits = 0; B.V.on.touch = () => hits++; let ends = 0;
  for (let i = 0; i < 60 * 240; i++) { L.step(bots); if (A.V.phase === 'over' && A.V.T > 2) { ends++; A.V.again(); } if (A.V.phase === 'rally' && B.V.phase === 'rally' && A.V.n === B.V.n) { all++; if (Math.hypot(A.V.ball.x - B.V.ball.x, A.V.ball.z - B.V.ball.z) < .5) same++; } if (String(A.V.score) !== String(B.V.score)) far++; }
  assert.equal(A.bad + B.bad, 0, 'every word is let through'); assert.ok(all > 3000 && same / all > .97, 'same ball ' + same + '/' + all); assert.ok(far / (60 * 240) < .06, 'same score ' + far); assert.ok(ends > 0 && hits > 40); 
});
test('silence of six seconds, or a goodbye: a figure plays on, and the next phone leads', () => {
  const L = phones(3), [A, B, C] = L.P; A.V.start(0); A.N.sit(0); for (let i = 0; i < 60; i++) L.step(); B.V.start(0); B.N.sit(2); for (let i = 0; i < 60; i++) L.step(); assert.ok(A.V.host && !B.V.host && !C.V.host); assert.equal(C.V.seats[0].who, 'phone0');
  A.on = false; for (let i = 0; i < 60 * (QUIET / 1000 + 1); i++) L.step(); assert.equal(B.V.host, true); assert.equal(B.V.seats[0].who, 'bot'); const n = B.V.n; for (let i = 0; i < 60 * 30; i++) L.step([, robot('good', 2)]); assert.ok(B.V.n > n); B.N.stand(); for (let i = 0; i < 30; i++) L.step(); assert.equal(C.N.live, false); assert.equal(B.N.live, false);
});
test('two who want the same place at once: both play', () => { const L = phones(2), [A, B] = L.P; A.V.start(0); B.V.start(0); A.N.sit(0); L.step(); B.N.sit(0); for (let i = 0; i < 120; i++) L.step(); assert.notEqual(A.N.mine, B.N.mine); assert.equal(A.V.seats[B.N.mine].who, 'phone1'); assert.equal(B.V.seats[A.N.mine].who, 'phone0'); });
test('only words of the match get through', () => { const ok = { k: 'v', id: ID, w: { w: 'i', i: 1, s: 5, x: 1, z: 2, at: 9, name: 'x' } }; assert.deepEqual(gameWord(ok).w, { w: 'i', at: 9, i: 1, s: 5, x: 1, z: 2 }); for (const w of [null, { w: 'i', i: 7, s: 5, x: 1, z: 2, at: 9 }, { w: 't', f: [1, 2], n: 1, st: 1, ps: 1, at: 1 }, { w: 'zz', at: 1 }, { w: 'm', win: 3, why: 'floor', sc: [1, 1], sv: 0, n: 1, at: 1 }]) assert.equal(gameWord({ k: 'v', id: ID, w }), null); });
test('every word of the match is there in English and Chinese', () => {
  const src = ['view', 'play'].map(k => readFileSync(new URL(`../../web/sky/echo/beach/volley_${k}.js`, import.meta.url), 'utf8')).join(''); for (const [, k] of src.matchAll(/'(vb\.[a-z_]+)'/g)) if (k !== 'vb.') assert.ok(TEXTS[k], k); for (const k of ['perfect', 'good', 'early', 'late', 'miss']) assert.ok(TEXTS['vb.' + k]);
  for (const [k, l] of Object.entries(TEXTS)) { assert.equal(l.length, 2, k); assert.ok(!/[\u4e00-\u9fff]/.test(l[0]) && /[\u4e00-\u9fff]/.test(l[1]), k); assert.deepEqual([...l[0].matchAll(/\{\w+\}/g)].map(String).sort(), [...l[1].matchAll(/\{\w+\}/g)].map(String).sort(), k); }
  assert.equal(sayer({ of: l => l[0] })('vb.win', { a: 7, b: 5 }), 'You win 7–5!');
});
