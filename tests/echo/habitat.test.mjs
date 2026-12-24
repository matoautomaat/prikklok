// The homes of the visitors: the only way an animal joins you. No fight, no cost, no luck; and nothing to gain by cheating.
//   node --test tests/echo/habitat.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, MAX_CREATURES, newPlayer, emptyState, applyAnswer, ALL_REFUSALS } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import * as H from '../../web/sky/echo/rules/habitat.js';
import { DAY } from '../../web/sky/echo/rules/clock.js';
import { BY_ID, HUES, TEMPERS } from '../../web/sky/echo/rules/species.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { floorAt } from '../../web/sky/sim.js';

const T0 = DAY * 20000 + 5 * 60000, ROW = H.HABITAT.porsela;
const world = { db: memoryDb({ data: null }) };
const make = (db = memoryDb({ data: null })) => { const core = createCore(db); let now = T0; const api = { db, core, get now() { return now; }, wait(ms) { now += ms; }, state: emptyState(), staff: 'xin',
  async do(action, args = {}, staff = api.staff) { now += 900; const a = await core.run({ staff, action, args, now }); if (staff === api.staff) api.state = applyAnswer(api.state, a); return a; },
  async no(code, action, args, staff) { await assert.rejects(api.do(action, args, staff), e => { assert.equal(e.code, code); assert.ok(ALL_REFUSALS.includes(code)); return true; }); } }; return api; };
const at = s => (s.kind === 'follow' ? s.marks.at(-1) : H.spotsOf(s)[0]);
const right = s => { const p = H.createPlay(s); for (let i = 0; i < 40 && !p.over; i++) { if (s.kind === 'place') { const h = p.state.indexOf(null); p.touch(s.holes[h].takes); p.touch(h, 'hole'); } else p.touch(p.next); } assert.ok(p.over, s.kind); return p.answer(); };
const step = (P, row, n, i, more) => P.do('habitat', { id: row.id, do: 'step', visit: n, step: i, answer: right(H.stepsOf(row, n)[i]), at: at(H.stepsOf(row, n)[i]), ...more });
const help = async (P, row, n = 0) => { for (let i = 0; i < H.stepsOf(row, n).length; i++) await step(P, row, n, i); };
const join = (row, n = 0, more) => ({ id: row.id, do: 'join', visit: n, at: row.at, ...more });
const start = async P => { await P.do('hello'); await P.do('start', { species: 'bambas' }); return P; };

test('every row is a whole home: known kind, sound steps, everything near, both languages', () => {
  const pair = v => Array.isArray(v) && v.length === 2 && v.every(s => typeof s === 'string' && s.trim()) && /[一-鿿]/.test(v[1]) && !/[一-鿿]/.test(v[0]);
  assert.equal(new Set(H.HABITATS.map(h => h.id)).size, H.HABITATS.length);
  for (const h of H.HABITATS) {
    assert.ok(BY_ID[h.id], h.id); for (const k of ['name', 'line', 'find']) assert.ok(pair(h[k]), h.id + ' ' + k);
    assert.doesNotMatch(h.name.join() + h.line.join() + h.find.join(), /[—!]|vang|versla|lantaarn gooi|捕|抓/);
    for (let n = 0; n < 9; n++) for (const [i, s] of H.stepsOf(h, n).entries()) {
      const where = `${h.id} visit ${n} step ${i}`; assert.ok(H.KINDS.includes(s.kind), where); assert.ok(!s.say || pair(s.say), where);
      for (const p of s.kind === 'follow' ? [s.marks.at(-1)] : [...H.spotsOf(s), ...(s.things?.map(t => t.at) ?? [])]) { assert.ok(p.every(Number.isFinite), where); assert.ok(Math.hypot(p[0] - h.at[0], p[1] - h.at[1]) <= h.r, where + ' lies outside of the home'); }
      if (s.tune) assert.ok(s.tune.length >= 2 && s.tune.length <= 5 && s.tune.every(k => s.spots[k]), where);
      if (s.kind === 'turn') assert.ok(!H.check(s, s.parts.map(p => p.from)), where + ' is already done');
      const a = right(s); assert.ok(H.check(s, a), where); if (!['follow', 'still'].includes(s.kind)) for (const bad of [null, [], {}, 'x', [NaN], [...a, 0]]) assert.equal(H.check(s, bad), false, where);
    }
    for (let n = 0; n < 14; n++) { const g = H.guestOf(h, n); assert.ok(HUES[g.hue] && TEMPERS[g.temper] && g.level >= 1 && [0, 1].includes(g.stage)); assert.equal(g.id, `visitor.${h.id}.${n}`); }
  }
});

test('the home of Porsela can be reached on foot from the start, and no step hangs over the edge', () => {
  const C = makeCourse({ level: 2 }), floor = (x, z) => floorAt(C, x, z, 1.2);
  let p = [C.start.x, C.start.z]; // straight on, from mark to mark, with every bit of ground walkable
  for (const m of [...ROW.steps[0].marks, [-20.4, 37]]) { const n = Math.ceil(Math.hypot(m[0] - p[0], m[1] - p[1]) / 0.3); let y = floor(...p); for (let i = 1; i <= n; i++) { const x = p[0] + (m[0] - p[0]) * i / n, z = p[1] + (m[1] - p[1]) * i / n, f = floor(x, z); assert.ok(f > -2, `a hole at ${x.toFixed(1)}, ${z.toFixed(1)}`); assert.ok(Math.abs(f - y) < 0.45 || i === 1, `a step of ${(f - y).toFixed(2)} at ${x.toFixed(1)}, ${z.toFixed(1)}`); y = f; } p = m; }
  for (const s of ROW.steps) for (const q of H.spotsOf(s)) assert.ok(floor(...q) > -1.2, 'ground under ' + q);
});

test('from a new save, without one fight or one crystal: help and it comes along, once', async () => {
  const P = await start(make()), before = structuredClone(P.state);
  await P.no('not_ready', 'habitat', join(ROW)); await P.no('not_ready', 'habitat', { id: 'porsela', do: 'step', visit: 0, step: 2, answer: [0, 1], at: ROW.at });
  const kept = []; for (let i = 0; i < 3; i++) { const a = await step(P, ROW, 0, i); if (a.keeps) kept.push(a.keeps); assert.equal(P.state.homes.porsela.s, i + 1); }
  assert.deepEqual(kept, ['water', 'flower']); assert.deepEqual(H.keptOf(ROW, H.homeOf(P.state.homes, 'porsela')), ['water', 'flower']);
  const a = await P.do('habitat', join(ROW)); assert.equal(a.joined, true); assert.equal(a.creature.species, 'porsela'); assert.equal(P.state.creatures.length, 2);
  assert.equal(a.creature.left, undefined); assert.equal(a.creature.hearts, 1); // well and healthy
  assert.deepEqual(P.state.bag, before.bag, 'nothing paid, nothing won'); assert.deepEqual(P.state.spar, {}); assert.deepEqual(P.state.trust, before.trust); assert.equal(P.state.homes.porsela.n, 1);
  const st = (await P.db.tx('xin', t => t.player())); assert.equal(st.fought, 0);
  // the same visit once more, in every way: twice pressed, another phone, an answer that got lost
  const b = await P.do('habitat', join(ROW)); assert.equal(b.again, true); assert.equal(b.creature.id, a.creature.id);
  const l = await Promise.all([1, 2, 3].map(() => P.do('habitat', join(ROW)))); assert.ok(l.every(o => o.again && o.creature.id === a.creature.id)); assert.equal(P.state.creatures.length, 2);
  await P.no('gone', 'habitat', join(ROW, 1)); await P.no('bad', 'habitat', join(ROW, 2));
});

test('two phones at the same moment, and the same request twice: one companion', async () => {
  const P = await start(make()); await help(P, ROW);
  const l = await Promise.all([P.do('habitat', join(ROW, 0, { rid: 'phone-a1' })), P.do('habitat', join(ROW, 0, { rid: 'phone-b1' })), P.do('habitat', join(ROW, 0, { rid: 'phone-a1' }))]);
  assert.equal(new Set(l.map(a => a.creature.id)).size, 1); assert.equal(l.filter(a => a.joined && !a.again).length >= 1, true);
  const all = (await P.do('hello')).creatures; assert.equal(all.filter(c => c.species === 'porsela').length, 1);
});

test('a wrong answer, too far away, nonsense: a refusal, and nothing changes', async () => {
  const P = await start(make()), was = JSON.stringify(P.state.homes);
  for (const o of [null, [], 7]) await P.no('bad', 'habitat', o === null ? {} : { id: o });
  for (const id of ['__proto__', 'constructor', 'bambasje', 'visitor.porsela.0']) await P.no('bad', 'habitat', { id, do: 'step', visit: 0, step: 0, at: ROW.at });
  for (const more of [{ visit: -1 }, { visit: 1.5 }, { visit: '0' }, { step: -1 }, { step: 3 }, { step: '0' }, { do: 'steal' }]) await P.no('bad', 'habitat', { id: 'porsela', do: 'step', visit: 0, step: 0, at: at(ROW.steps[0]), ...more });
  for (const where of [undefined, null, [0, 0], [NaN, 1], [1], 'here', [{}, {}], [-4, 16.5]]) await P.no('far', 'habitat', { id: 'porsela', do: 'step', visit: 0, step: 0, at: where });
  await step(P, ROW, 0, 0); await P.no('tune', 'habitat', { id: 'porsela', do: 'step', visit: 0, step: 1, answer: [1], at: at(ROW.steps[1]) });
  await step(P, ROW, 0, 1); for (const answer of [[1, 0], [0], [0, 1, 0], undefined]) await P.no('tune', 'habitat', { id: 'porsela', do: 'step', visit: 0, step: 2, answer, at: at(ROW.steps[2]) });
  assert.equal(P.state.homes.porsela.s, 2); assert.equal(was, '{}'); // two good ones are kept, whatever went wrong
  const again = await step(P, ROW, 0, 0); assert.equal(again.again, true); assert.equal(P.state.homes.porsela.s, 2, 'an old step does not take you back');
  await step(P, ROW, 0, 2); await P.no('far', 'habitat', join(ROW, 0, { at: [0, 0] })); assert.equal(P.state.creatures.length, 1);
});

test('a full basket, leaving, staying away for a month: the invitation waits', async () => {
  const P = await start(make()); await help(P, ROW);
  for (let i = 0; Object.keys(P.db.S.creatures).length < MAX_CREATURES; i++) P.db.S.creatures['x' + i] = { ...Object.values(P.db.S.creatures)[0], id: 'x' + i };
  const bag = structuredClone(P.state.bag); await P.no('full', 'habitat', join(ROW)); P.wait(30 * 24 * 3600e3);
  await P.do('hello'); assert.deepEqual(P.state.homes.porsela, { n: 0, s: 3, c: null, at: 0 }); assert.deepEqual(P.state.bag, bag); await P.no('full', 'habitat', join(ROW));
  delete P.db.S.creatures.x0; const a = await P.do('habitat', join(ROW)); assert.equal(a.joined, true);
});

test('later somebody of the same kind visits again, from the next day of the isles on, and every colour and form has its turn', async () => {
  const P = await start(make()), seen = []; await P.do('hello');
  for (let n = 0; n < 8; n++) { assert.equal(H.isHere(P.state.homes, 'porsela', P.now), true); await help(P, ROW, n); const a = await P.do('habitat', join(ROW, n)); assert.ok(a.joined); seen.push([a.creature.hue, a.creature.stage, !!a.creature.elder].join()); assert.equal(H.isHere(P.state.homes, 'porsela', P.now), false); assert.deepEqual(H.keptOf(ROW, H.homeOf(P.state.homes, 'porsela')), ['water', 'flower'], 'what you repaired stays'); P.wait(DAY); }
  for (const w of ['plain,0,false', 'dawn,0,false', 'plain,1,false', 'jade,0,false', 'moon,0,false', 'plain,1,true']) assert.ok(seen.includes(w), w);
  assert.equal(new Set(P.state.creatures.map(c => c.id)).size, 9);
});

test('an old save gets the new field, without losing anything', async () => {
  const db = memoryDb({ data: null }), P = await start(make(db)); const p = Object.values(db.S.players)[0]; delete p.homes; p.spar = { porsela: 4 }; p.pages = { porsela: 7 };
  await P.do('hello'); assert.deepEqual(P.state.homes, {}); assert.equal(P.state.spar.porsela, 4); await help(P, ROW); await P.do('habitat', join(ROW)); assert.equal(P.state.spar.porsela, 4, 'old counts stay as they were'); assert.deepEqual(newPlayer(0).homes, {});
});

test('a visitor is not one of the wild: no fight, song, scan or lantern can ever be meant for it', async () => {
  const P = await start(make()); await help(P, ROW); const id = H.visitorId('porsela', 0), was = P.state.creatures.length;
  for (const [a, x] of [['fight', { wild: id }], ['befriend', { wild: id, taps: [0, 0, 0] }], ['throw', { wild: id, lantern: 'paper' }], ['spar', { wild: id }], ['hunt', { wild: id }], ['scan', { wild: id, species: 'x' }]]) await assert.rejects(P.do(a, x), e => ALL_REFUSALS.includes(e.code) || /Unknown/.test(e.message), a);
  assert.equal(P.state.creatures.length, was);
});

test('the play of every kind of step: at your own speed, a mistake only starts again', () => {
  const s = ROW.steps[2], p = H.createPlay(s); assert.equal(p.touch(1), 'wrong'); assert.equal(p.touch(0), 'more'); assert.equal(p.touch(0), 'wrong'); assert.deepEqual(p.state, []); assert.equal(p.wrong, 2); p.touch(0); assert.equal(p.touch(1), 'done'); assert.equal(p.touch(1), 'no');
  const q = H.createPlay({ kind: 'place', things: [{ at: [0, 0] }, { at: [1, 0] }], holes: [{ at: [0, 1], takes: 1 }, { at: [1, 1], takes: 0 }] });
  assert.equal(q.touch(0, 'hole'), 'no'); assert.equal(q.touch(0), 'more'); assert.equal(q.touch(0, 'hole'), 'wrong'); assert.equal(q.held, 0, 'it stays in your hands'); assert.equal(q.touch(1, 'hole'), 'more'); assert.equal(q.touch(0), 'no'); q.touch(1); assert.equal(q.touch(0, 'hole'), 'done'); assert.deepEqual(q.answer(), [1, 0]);
  const l = H.createPlay({ kind: 'light', spots: [{ at: [0, 0] }, { at: [1, 0] }, { at: [2, 0] }], order: [2, 0, 1] }); assert.equal(l.touch(0), 'wrong'); l.touch(2); l.touch(0); assert.equal(l.touch(1), 'done');
  const r = H.createPlay({ kind: 'route', points: [[0, 0], [1, 0]], order: false }); r.touch(1); assert.equal(r.touch(0), 'done'); assert.ok(H.check(r.step, r.answer()));
  const v = H.createPlay({ kind: 'turn', parts: [{ at: [0, 0], n: 4, from: 0, goal: 2 }, { at: [1, 0], n: 3, from: 2, goal: 0 }] }); v.touch(0); v.touch(0); assert.equal(v.touch(0), 'no', 'what is right stays right'); assert.equal(v.touch(1), 'done');
});
