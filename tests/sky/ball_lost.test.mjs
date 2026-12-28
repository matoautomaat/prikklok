// Table tennis with a friend on a bad line: a word that gets lost never stops the match. Whole matches, wired as in ball/table.js, with words that come late or not at all.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ASK, createMatch, robot } from '../../web/sky/echo/ball/pong.js';
import { agree, createDuo, deaf, first, missed } from '../../web/sky/echo/ball/duo.js';
import { createOnlook } from '../../web/sky/echo/ball/onlook.js';
import { gameWord } from '../../web/sky/echo/games/word.js';
const DT = 1 / 60, rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function play({ seed, lag = .25, lose = () => false, most = 900 }) { // two phones; lose(word, who, nth of its kind) -> true: it never arrives
  let T = 0, still = 0, longest = 0, lost = 0; const q = [], n = {};
  const P = [0, 1].map(i => {
    const id = 'aaaa' + i, o = { id, m: createMatch({ foe: 'friend', roll: rng(seed * 7 + i), first: first(i, 0) }), b: robot('normal', rng(seed + i * 31)), miss: false };
    const D = o.D = createDuo({ me: () => id, now: () => T, send(w) { const g = gameWord(JSON.parse(JSON.stringify(w))); assert.ok(g, JSON.stringify(w)); const k = w.k + i; n[k] = (n[k] || 0) + 1; if (lose(g, i, n[k])) { lost++; return; } q.push({ t: T + lag, to: 1 - i, w: g }); } });
    o.told = e => { if (e.e === 'hit' && e.who === 0 || e.e === 'again') D.hit(e.word); if (e.e === 'miss') o.miss = true; if (e.e === 'point') { D.now(0, o.m.score); if (o.miss) { o.miss = false; D.miss(); } } };
    const sync = s => { if (agree(o.m, s, 0, 0, i)) D.now(0, o.m.score); };
    D.on.hit = w => { if (o.m.heard(w)) return deaf(o.m, D); o.m.hear(w); for (const e of o.m.step(0)) o.told(e); }; D.on.miss = s => { missed(o.m, s); for (const e of o.m.step(0)) o.told(e); sync(s); }; D.on.word = w => sync(w.s); return o;
  });
  P[0].D.stand(0); P[1].D.stand(1); let was = '';
  for (let i = 0; i < 60 * most && P.some(o => o.m.phase !== 'end'); i++) {
    T += DT; for (let k = 0; k < q.length; k++) if (q[k].t <= T) { const [e] = q.splice(k--, 1); P[e.to].D.hear({ id: P[1 - e.to].id, name: 'N' }, e.w); }
    for (const o of P) { o.D.update(DT); if (!o.D.other) continue; o.b(o.m, DT); for (const e of o.m.step(DT)) o.told(e); }
    const now = P.map(o => o.m.n + o.m.phase).join(); if (now !== was) { was = now; still = T; } longest = Math.max(longest, T - still);
  }
  return { P, T, longest, lost };
}
const ends = (r, why) => { assert.ok(r.P.every(o => o.m.phase === 'end'), `${why}: ${r.P.map(o => o.m.phase + ' ' + o.m.score)}`); assert.deepEqual(r.P[0].m.score, r.P[1].m.score.slice().reverse(), why); const [a, b] = [Math.max(...r.P[0].m.score), Math.min(...r.P[0].m.score)]; assert.ok(a >= 7 && a - b >= 2 && (a === 7 || a - b === 2), `${why}: ${a}-${b}`); };

test('one stroke that gets lost, a serve or a later one: said once more, and the match goes on to its end', () => {
  for (const who of [0, 1]) for (const nth of [1, 2, 3, 5]) { const r = play({ seed: 5, lose: (w, i, n) => w.k === 'b' && i === who && n === nth }); assert.equal(r.lost, 1); ends(r, `stroke ${nth} of ${who}`); assert.ok(r.longest < 4.5, `nothing for ${r.longest.toFixed(1)} s`); }
});
test('one "I missed it" that gets lost: the point is counted once on both phones, the last one of the match too', () => {
  for (const who of [0, 1]) for (const nth of [1, 2, 3, 4, 5, 6, 7]) for (const seed of [3, 9]) { const r = play({ seed, lose: (w, i, n) => w.k === 'm' && i === who && n === nth }); ends(r, `miss ${nth} of ${who}, ${seed}`); }
});
test('a line that loses one word in fifty, one in ten and one in four: every match ends, the same on both phones', () => {
  for (const [p, lag] of [[.02, .25], [.1, .25], [.25, .4]]) for (let seed = 1; seed <= 60; seed++) { const r = rng(seed * 13), q = play({ seed, lag, lose: () => r() < p }); ends(q, `${p}, ${seed}`); }
});
test('on a good line nobody says anything twice; on a very slow one that may happen and nothing counts double', () => {
  for (const lag of [.05, .3, .5]) { const said = [], r = play({ seed: 4, lag, lose: (w, i) => { if (w.k === 'b') { const k = i + String(w.w); assert.ok(!said.includes(k), `${lag}: twice`); said.push(k); } return false; } }); ends(r, `${lag}`); } assert.ok(ASK >= .8); for (const lag of [.8, 1.2]) for (const seed of [1, 2, 3]) ends(play({ seed, lag }), `${lag}, ${seed}`);
});
test('who looks on sees a stroke once, also when it is said twice', () => {
  const O = createOnlook(), m = createMatch({ foe: 'friend', roll: () => .5 }); let w = null; for (let i = 0; i < 200 && !w; i++) { m.swing({ dir: 0, power: .5, lift: 0 }); w = m.step(DT).find(e => e.e === 'hit')?.word ?? null; } assert.ok(w); const q = { k: 'b', w, g: 0, s: [0, 0] }; O.hear(0, q, true); O.update(.2); const at = O.m.ph; O.hear(0, { ...q }, true); assert.equal(O.m.ph, at); assert.equal(O.m.n, 1);
});
test('pressed in time but run on since: the ball is struck all the same, also far from the best moment, never with a word that does not exist', () => {
  let edge = 0; for (let k = 0; k < 600; k++) {
    const r = rng(k + 1), m = createMatch({ foe: 'friend', first: 1, roll: r }), F = createMatch({ foe: 'friend', roll: r }); let w = null, done = false; for (let i = 0; i < 200 && !w; i++) { if (F.bar.p > .3 && F.bar.p < .5) F.swing({ dir: r() - .5, power: .5, lift: 0 }); w = F.step(DT).find(e => e.e === 'hit')?.word; } m.hear(w); m.step(DT); m.men[0].x = m.best?.x ?? m.reach(0).x - .3; m.men[0].f = (m.best?.f ?? -2) - .3 * r();
    const at = (r() - .5) * .34, f = r() * 2 - 1; for (let i = 0; i < 200 && m.phase === 'fly' && m.to === 0 && !done; i++) { if (m.held) m.move(0, f); else if (m.due < at) m.swing({ dir: 0, power: .5, lift: 0 }); for (const e of m.step(DT)) if (e.e === 'hit' && e.who === 0) { done = true; assert.ok(['perfect', 'good'].includes(m.last.k), m.last.k); if (Math.abs(m.last.ms) > 110) edge++; } }
  }
  assert.ok(edge > 5, `${edge}`);
});
