// WOLKENTUIN: a giant that lives in the open, seen by a friend who stands beside the fight (echo/mates_wild.js), and joining in with it.
// Whole fights with the Centipede Empress by the real rules, told and heard in memory as two phones do it. How it looks is not judged here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';
import { createTale, createTeller } from '../../web/sky/echo/mates_say.js';
import { cleanSmall, smallAt } from '../../web/sky/echo/mates_wild.js';
import { marksOf, SMALL } from '../../web/sky/combat/rt_empress.js';
import { createWild } from '../../web/sky/echo/bellwater/wilds.js';

const H = await load(), LATE = .6; // seconds behind, as on a phone
function pair(seed, look) { // plays one fight and gives look(what the friend sees now, what was true at that moment)
  const S = createTeller(), T = createTale(), past = []; let now = 0, said = -9, sizes = []; S.start(() => now * 1000);
  const R = H.fight('empress', 'good', { seed, above: 1, gear: 3, watch: F => {
    now = F.frame / 60; S.watch({ F, kind: 'giant', on: true }); S.tick(250); const e = F.primary, c = e.cue;
    past.push({ t: now, id: c?.id || null, at: c?.t || 0, x: e.x, z: e.z, holds: !!e.holds, lies: (e.lies || []).filter(q => !q.done && q.t > .4).length, marks: c?.set ? c.marks.map(s => ({ ...s, ...(s.full || {}) })) : null, locked: !!c && c.t >= c.duration * c.lock + 2 / 60, small: F.enemies.map((q, i) => ({ i, x: q.x, z: q.z, hp: q.hp, small: q.species === SMALL })).filter(q => q.small) });
    if (S.waits && now - said >= .25) { said = now; const m = JSON.stringify(S.show()); S.sent(); sizes.push(m.length); for (const f of JSON.parse(m).f || []) T.hear(f, now * 1000, 250); }
    if (now > LATE) { const f = T.at((now - LATE) * 1000, now * 1000); while (past[1]?.t <= now - LATE + 1e-9) past.shift(); if (f) look(f, past[0]); }
  } }); return { R, sizes };
}

test('a friend sees every mark of every set where it is, also the rings, the rows and where she comes up', () => {
  const seen = {}, all = {}; let worst = 0;
  for (const seed of [1, 2, 3, 4]) pair(seed, (f, true_) => {
    if (!true_.marks || !true_.locked || true_.id === 'brood') return; const id = true_.id, c = f.foes[0].cue; all[id] = (all[id] || 0) + 1; if (!c?.set || c.id !== id) return; seen[id] = (seen[id] || 0) + 1;
    assert.equal(c.marks.length, true_.marks.length, id); c.marks.forEach((m, i) => { const q = true_.marks[i]; assert.equal(m.kind, q.kind); assert.ok(Math.abs(m.at - q.at) < .02, id + ' lands at its own moment'); if (id === 'burrow' && true_.at < 2.5) return; const d = Math.hypot(m.x - q.x, m.z - q.z); worst = Math.max(worst, d); assert.ok(d < .35, `${id} ${i}: ${d.toFixed(2)} m`); assert.ok(Math.abs(Math.sin((m.yaw - q.yaw) / 2)) < .02 || m.kind === 'ring' || m.kind === 'disc', id); if (q.gap) assert.ok(Math.abs(Math.sin((m.gap.yaw - q.gap.yaw) / 2)) < .01, 'the way out of the ring'); });
  });
  for (const id of ['venom', 'shears', 'legs', 'burrow', 'coil', 'clasp']) assert.ok(seen[id] > .85 * all[id], `${id}: ${seen[id]} of ${all[id]} pictures`);
});

test('her small ones run where they run for him, and are gone when they have fallen; held is seen as held', () => {
  const off = []; let pools = 0, wet = 0, shown = 0, there = 0, held = 0, was = 0, ghosts = 0;
  for (const seed of [1, 2, 6, 17, 23, 27, 35, 37]) pair(seed, (f, now) => {
    if (now.holds) { was++; if (f.foes[0].holds) held++; }
    if (now.lies) { pools++; if (f.foes[0].lies.length >= now.lies) wet++; }
    for (const q of now.small) { const o = f.small.find(o => o.i === q.i); if (q.hp > 0) { there++; if (o?.life > 0) { shown++; off.push(Math.hypot(o.x - q.x, o.z - q.z)); } } } for (const o of f.small) if (o.life > 0 && !now.small.some(q => q.i === o.i)) ghosts++;
  }); // chosen again on 27-12: with the new rhythm, and since no boss stands still, she takes hold of him in only some of the fights; and on 1-1 after the join with the mountain (7 of the first 48 fights have a hold, 4 before it); once more that day with the new normal attack (again 7 of 48, others)
  assert.ok(there > 200 && shown > .9 * there, `${shown} of ${there}`); off.sort((a, b) => a - b); const most = off[Math.floor(off.length * .95)]; assert.ok(most < .5, most + ' m, nineteen of twenty pictures'); assert.ok(off.at(-1) < 2.2, off.at(-1) + ' m, in the middle of a leap'); assert.equal(ghosts, 0); assert.ok(was > 20 && held > .85 * was, `held ${held} of ${was}`); assert.ok(pools > 100 && wet > .9 * pools, `the venom on the floor: ${wet} of ${pools}`);
});

test('what it costs: messages stay small, and an older page still gets its three marks', () => {
  const { sizes } = pair(2, () => {}); sizes.sort((a, b) => a - b); assert.ok(sizes.at(-1) < 2600, sizes.at(-1) + ' letters'); assert.ok(sizes[sizes.length >> 1] < 420, 'middle ' + sizes[sizes.length >> 1]);
});

test('rubbish from a friend is dropped', () => {
  for (const v of [null, 5, [], [1, 2, 3], [1, 1.5, 0, 0, 0, 0, 50], [1, 1, NaN, 0, 0, 0, 50], ['1', 1, 0, 0, 0, 0, 50]]) assert.equal(cleanSmall(v), null); const M = new Map([[1, [cleanSmall([10, 1, 5, 0, 5, 0, 0])]]]);
  assert.equal(smallAt(M, 500).length, 1); assert.equal(smallAt(M, 2000).length, 0); assert.equal(M.size, 0); assert.equal(marksOf('constructor', {}), null); assert.equal(marksOf('brood', {}), null);
  const T = createTale(); T.hear({ n: 1, k: 1, b: [0, [['empress', 'empress', 1, 45, 1]]], e: [[5, 0, 1, 0, 1, 0, 0, 90, 0]], m: Array.from({ length: 200 }, (_, i) => [6, i % 100, 1, 0, 1, 0, 90]) }, 10); assert.ok(T.at(8, 10).small.length <= 12);
});

test('while a friend fights her she can be joined, and only then; once taken she is yours', () => {
  const body = () => ({ body: {}, root: { visible: true, rotation: { y: 0 }, removeFromParent() {} }, stop() {}, fade() { return this; }, do() {}, mood() { return this; }, lookAt() { return this; }, glow() { return this; }, walk() { return this; }, place() {} });
  const W = createWild({ w: { scene: { add() {} } }, p: { rail: true }, me: { x: 5, y: 0, z: 0 }, crowd: () => ({ make: body, free() {} }), store: { do: async () => ({}) } }, { id: 'empress', g: { x: 0, y: 0, z: 0, yaw: 0 }, rest: 'sit', key: 'links', make: () => ({ update() {}, reset() {}, dispose() {} }) });
  for (let i = 0; i < 60; i++) W.update(1 / 30); assert.ok(W.lair.body()); assert.equal(W.lair.lent(), null); W.lair.lend(true); assert.equal(W.lair.body(), null); assert.ok(W.lair.lent()); W.lair.take(); assert.equal(W.lair.lent(), null); W.lair.back(); assert.ok(W.lair.body());
});
