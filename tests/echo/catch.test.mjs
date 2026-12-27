// ECHO ISLES: everything round the fight in the field: lanterns (a light, never a way to catch), stones, elders, study pages, temples and trials,
// and what the server does with them.
//   node --test tests/echo/catch.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SPECIES, BY_ID, TEMPERS, RARITY, MAX_LEVEL } from '../../web/sky/echo/rules/species.js';
import { MIN, DAY, skyAt } from '../../web/sky/echo/rules/clock.js';
import { wildsAt, GRACE, LEVELS } from '../../web/sky/echo/rules/wilds.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
import { HOMES, FINDS } from '../../web/sky/echo/rules/homes.js';
import { createField } from '../../web/sky/echo/rules/field.js';
import { learnt, movesOf } from '../../web/sky/echo/rules/moves.js';
import { createCore, applyAnswer, emptyState, REFUSALS, REFUSALS_2, THINGS, MAX_CREATURES, LEARN } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { join } from './friends.mjs';
import * as C from '../../web/sky/echo/rules/catch.js';
import { EASE, TEMPLES, TRAINERS, TRAINER, ZONES, LOST, trainerAt, trainerTeam, givesAgain, roadsOf } from '../../web/sky/echo/rules/temples.js';
import { TRIALS, pushBoard, pushStep, pushDone, pushSolved } from '../../web/sky/echo/rules/trials.js';

const T0 = 1.76e12, HOUR = 60 * MIN;
const both = (n, where) => { assert.ok(Array.isArray(n) && n.length === 2 && n.every(x => typeof x === 'string' && x), where); assert.match(n[1], /[一-鿿…]/, where); assert.doesNotMatch(n[0], /[一-鿿]/, where); };

// ------------------------------------------------------------------------------------------------ lanterns and stones
test('stones and lanterns: both languages, a true line each, every better lantern is built round the one before', () => {
  assert.deepEqual(Object.keys(C.MATERIALS), ['reed', 'quartz', 'jade', 'amber', 'star']); { const L = Object.values(C.LANTERNS), far = L.map(l => l.lead ?? Infinity); for (let i = 1; i < L.length; i++) assert.ok(L[i].wide > L[i - 1].wide && far[i] > far[i - 1], 'a better one shines wider and leads you further'); assert.equal(far.at(-1), Infinity, 'the best one brings you all the way'); }
  for (const k in C.MATERIALS) { const m = C.MATERIALS[k]; both(m.name, k); both(m.true, k); assert.ok(m.true[0].length > 40 && m.back >= 5 * MIN && m.n >= 1); assert.ok(C.LODES.some(l => l.kind === k)); }
  for (const k in C.LANTERNS) { both(C.LANTERNS[k].name, k); both(C.LANTERNS[k].note, k); }
  assert.deepEqual(Object.keys(C.LIE), ['camp', ...ZONES]); assert.equal(new Set(C.LODES.map(l => l.id)).size, C.LODES.length); assert.ok(!C.LODES.some(l => FINDS.some(f => f.id === l.id)));
  const bag = { crystals: 1, stones: { reed: 5, quartz: 2, jade: 2, amber: 2, star: 2 }, lanterns: { paper: 0, jade: 0, gold: 0, sky: 0 } }, was = JSON.stringify(bag);
  assert.equal(C.canMake('paper', bag), 2); for (const k of ['jade', 'gold', 'sky']) assert.equal(C.canMake(k, bag), 0);
  let b = bag; for (const k of ['paper', 'jade', 'gold', 'sky']) { assert.ok(C.canMake(k, b) >= 1, k); b = C.make(k, b); }
  assert.deepEqual(b, { crystals: 1, stones: { reed: 3, quartz: 1, jade: 0, amber: 0, star: 0 }, lanterns: { paper: 0, jade: 0, gold: 0, sky: 1 } }); assert.equal(JSON.stringify(bag), was, 'the old bag is not touched');
});
test('put down, picked up, or followed: the bag and the places always add up', () => {
  const bag = { crystals: 1, stones: {}, lanterns: { paper: 7, jade: 1, gold: 0, sky: 0 } }, was = JSON.stringify(bag); let o = { bag, lamps: [] };
  for (let i = 0; i < 6; i++) o = C.setLamp(o, { lantern: 'paper', land: 'isles', at: [i * 3.14159, 1, -2] }); assert.equal(o.lamps.length, C.LAMPS); assert.equal(new Set(o.lamps.map(l => l.id)).size, 6); assert.equal(o.bag.lanterns.paper, 1); assert.deepEqual(o.lamps[1].at, [3.14, 1, -2]); assert.equal(JSON.stringify(bag), was, 'the old bag is not touched');
  o = C.setLamp(o, { lantern: 'jade', land: 'castle', at: [1, 2, 3] }); assert.equal(o.lamps.length, 6); assert.equal(o.back, 'paper', 'the oldest comes back'); assert.deepEqual([o.bag.lanterns.paper, o.bag.lanterns.jade], [2, 0]); assert.equal(o.lamps.at(-1).kind, 'jade'); assert.equal(new Set(o.lamps.map(l => l.id)).size, 6);
  const p = C.takeLamp(o, o.lamps.at(-1).id); assert.equal(p.bag.lanterns.jade, 1); assert.equal(p.lamps.length, 5); assert.equal(C.takeLamp(p, 'l99'), 'gone'); assert.equal(C.takeLamp({ bag: { lanterns: { paper: C.MOST_LAMPS } }, lamps: [{ id: 'l1', kind: 'paper' }] }, 'l1'), 'full');
  assert.equal(C.leadLamp(p, 'jade').bag.lanterns.jade, 0); assert.equal(C.leadLamp(p, 'sky'), 'no_lantern'); assert.equal(C.setLamp(p, { lantern: 'gold', land: 'isles', at: [0, 0, 0] }), 'no_lantern'); assert.equal(C.setLamp({ bag }, { lantern: 'paper', land: 'isles', at: [0, 0, 0] }).lamps.length, 1, 'a save from before has no list yet');
  for (const at of [undefined, 'x', [1, 2], [1, 2, NaN], [1, '2', 3], [1e9, 0, 0]]) assert.equal(C.setLamp(p, { lantern: 'paper', land: 'isles', at }), 'bad'); assert.equal(C.setLamp(p, { lantern: 'toString', land: 'isles', at: [0, 0, 0] }), 'bad'); assert.equal(C.leadLamp(p, '__proto__'), 'bad');
});
test('there is no way to catch anybody left in these rules', () => {
  for (const k of ['catchChance', 'catchingOf', 'oddsIn', 'noticeOf', 'noticing', 'eyeOf', 'isUnseen', 'ODDS', 'BASE']) assert.ok(!(k in C), k); for (const k in C.LANTERNS) { assert.ok(!('k' in C.LANTERNS[k])); assert.doesNotMatch(C.LANTERNS[k].note.join(), /chance|throw|\bcatch|机会|扔|收服/i, k); }
});

// ------------------------------------------------------------------------------------------------ elders
test('elders: seldom, one place per zone, the same for everybody, large and strong', () => {
  const at = {}, N = 3000; let n = 0, most = 0;
  for (let k = 0; k < N; k++) { const ms = T0 + k * 5 * MIN, l = C.eldersAt(ms, HOMES); most = Math.max(most, l.length); n += l.length; for (const e of l) { (at[e.area] ??= new Set()).add(e.home); assert.ok(e.elder && e.stage === 1 && BY_ID[e.species].homes[e.area] > 0 && e.level <= LEVELS.moon[1] + C.ELDER.above && ms >= e.since && ms < e.until); assert.equal(C.elderById(e.id, e.until + GRACE - 1, HOMES).id, e.id); assert.equal(C.elderById(e.id, e.until + GRACE + 1, HOMES), null); } }
  for (const a in at) assert.equal(at[a].size, 1, a); const areas = Object.keys(at).length; assert.ok(areas >= 6 && !at.camp, Object.keys(at).join());
  assert.ok(n / N / areas > 0.08 && n / N / areas < 0.24, `${(n / N / areas * 100).toFixed(0)}% of the time in a zone`); assert.ok(most <= 4);
  for (const id of ['elder.x.1', '', null, 'elder']) assert.equal(C.elderById(id, T0, HOMES), null);
});
test('a study page: nine stars, one number', () => {
  assert.equal(C.STARS.length, 9); assert.ok(!C.STARS.some(([k]) => k === 'beaten'), 'a won fight is no part of getting to know somebody'); for (const [k, t] of C.STARS) both(t, k); let p = 0; for (const [i, [k]] of C.STARS.entries()) { assert.ok(!C.hasStar(p, k)); assert.equal(C.isFull(p), false); p = C.withStars(p, [k, k, 'nonsense']); assert.equal(C.starsOf(p), i + 1); } assert.equal(C.isFull(p), true);
  assert.equal(C.starsOf(16), 0, 'the old star of a won fight counts for nothing'); assert.equal(C.isFull(1023 & ~4), false); assert.ok(C.isFull(1023), 'who had all ten keeps a full page'); // the bits of the others have not moved
  const l = new Set(); for (let k = 0; k < 40; k++) C.meetingStars(T0 + k * 6 * MIN).forEach(s => l.add(s)); assert.deepEqual([...l].sort(), ['day', 'night', 'weather']);
});

// ------------------------------------------------------------------------------------------------ temples and trials
test('the temples: seven, three people each, a stair of levels, and the last hour of nobody is far away', () => {
  assert.deepEqual(ZONES, ['meadow', 'grove', 'falls', 'ember', 'crags', 'moon', 'crown']); assert.equal(TRAINERS.length, 21); both(LOST);
  TEMPLES.forEach((t, i) => { assert.equal(t.next, ZONES[i + 1] ?? null); both(t.name, t.id); both(t.opens, t.id); });
  const mean = t => t.team.reduce((n, c) => n + c[2], 0) / t.team.length, names = new Set();
  for (const [i, z] of ZONES.entries()) {
    const [easy, hard, rare] = ['easy', 'hard', 'rare'].map(r => TRAINER[`${z}.${r}`]); assert.ok(mean(easy) < mean(hard) && mean(hard) < mean(rare), z); if (i) assert.ok(mean(easy) > mean(TRAINER[`${ZONES[i - 1]}.easy`]) && mean(hard) > mean(TRAINER[`${ZONES[i - 1]}.hard`]));
    assert.equal(easy.team.length, 2); assert.equal(hard.team.length, i < 3 ? 3 : 4); assert.ok([3, 4].includes(rare.team.length)); assert.equal(rare.team.filter(c => c[4]).length, 1); assert.ok(rare.team.at(-1)[4], 'the elder comes last'); assert.ok(rare.hour && !easy.hour && !hard.hour);
    for (const t of [easy, hard, rare]) {
      both(t.name, t.id); both(t.before, t.id); both(t.after, t.id); names.add(t.name[0]); assert.ok(t.before[0].length < 80 && t.after[0].length < 90); assert.equal(new Set(t.team.map(c => c[0])).size, t.team.length);
      for (const [s, stage, level, temper] of t.team) { assert.ok(BY_ID[s] && TEMPERS[temper] && level <= MAX_LEVEL && (stage === 0 || stage === 1), t.id); if (stage) assert.ok(level >= BY_ID[s].grows.level, `${t.id} ${s} cannot be grown yet`); }
      for (const g of [t.gives, givesAgain(t)]) { for (const k in g.stones) assert.ok(C.MATERIALS[k]); for (const k in g.lanterns) assert.ok(C.LANTERNS[k]); if (g.thing) assert.ok(THINGS.includes(g.thing)); }
      assert.ok(trainerTeam(t, 3).every((c, i) => c.level === Math.max(1, t.team[i][2] - 3) && movesOf(c).length >= 3));
    }
  }
  assert.equal(names.size, 21);
  const won = {}, is = (id, now = T0, roads = ['meadow']) => trainerAt(TRAINER[id], now, { won, roads }); assert.deepEqual(is('meadow.easy'), { there: true, why: null, back: null }); assert.equal(is('meadow.hard').why, 'first'); assert.equal(is('grove.easy').why, 'road');
  won['meadow.easy'] = { n: 1, at: T0 }; assert.equal(is('meadow.hard').there, true); assert.deepEqual(is('meadow.easy'), { there: false, why: 'rest', back: T0 + DAY }); assert.equal(is('meadow.easy', T0 + DAY).there, true);
  won['meadow.hard'] = { n: 1, at: T0 }; for (const m of [0, 7, 13, 18.5]) { const r = is('meadow.rare', T0 + m * MIN); if (r.there) assert.equal(skyAt(T0 + m * MIN).phase, 'dusk'); else { assert.equal(r.why, 'hour'); assert.ok(r.back - T0 - m * MIN < DAY && skyAt(r.back).phase === 'dusk'); } }
  assert.deepEqual(roadsOf({}), ['meadow']); assert.deepEqual(roadsOf({ meadow1: 2, falls1: 1 }), ['meadow', 'grove', 'falls']); assert.deepEqual(roadsOf({ moon3: 1 }).length, 6);
});
test('nobody is ever stuck at a temple: every time you lost it is easier, and with one friend it can be done too', () => {
  for (const t of TRAINERS) { const n = t.team.length; assert.deepEqual([0, 1, 5, 6, EASE].map(e => trainerTeam(t, e).length), [n, n, n, Math.max(1, n - 1), Math.max(1, n - 2)]); assert.ok(trainerTeam(t, EASE).every(c => c.level >= 1 && c.level === Math.max(1, t.team[0][2] - EASE) || c.level > 1)); }
  for (const [i, t] of TRAINERS.filter(t => t.rank === 'hard').entries()) { const level = [9, 13, 18, 23, 26, 28, 30][i]; let won = 0; for (let k = 0; k < 24; k++) { const F = createField({ seed: 77 * k + i, mine: [{ id: 'a', species: SPECIES[k % 12].id, stage: level >= 12 ? 1 : 0, level, temper: 'calm', hue: 'plain' }], theirs: trainerTeam(t, EASE), kind: 'trainer', skill: t.skill }); while (!F.done) F.act(F.advice()); won += F.result.won; } assert.ok(won >= 8, `${t.id} ${won} of 24`); }
});
test('trials: the rocks only count when they really lie on their marks', () => {
  assert.equal(TRIALS.length, 14); assert.equal(new Set(TRIALS.map(t => t.id)).size, 14); for (const t of TRIALS) for (const g of [t.gives, t.again]) for (const k in g.stones) assert.ok(C.MATERIALS[k] && g.stones[k] > 0);
  const rows = ['#######', '#@.o.x#', '#.o...#', '#...x.#', '#######'], right = 'rrr' + 'dlu' /* walks round */; assert.equal(pushSolved(rows, 'rrr'), false);
  const b = pushBoard(rows); assert.equal(pushStep(b, 'u'), null); assert.equal(pushStep(b, 'r'), 'walk'); assert.equal(pushStep(b, 'r'), 'push'); assert.equal(pushStep(b, 'r'), 'push'); assert.equal(pushStep(b, 'r'), null, 'against the wall'); assert.equal(pushDone(b), false);
  assert.equal(pushSolved(rows, 'rrr' + 'lll' + 'd' + 'rr' + 'u' + 'rd'), true); for (const s of [undefined, 5, 'rrx', 'r'.repeat(2001), '']) assert.equal(pushSolved(rows, s), false); assert.ok(right);
});

// ------------------------------------------------------------------------------------------------ the server
const codes = new Set();
function player({ staff = 'me', db = memoryDb(), seed = 3, at = T0 } = {}) {
  const core = createCore(db, undefined, null, { turns: true }), R = rng(seed); let n = 0;
  const P = { db, staff, now: at, state: emptyState(), roll: null, core,
    async do(action, args = {}, wait = 4000) { P.now += wait; const a = await core.run({ staff, action, args: { rid: `${staff}-${seed}-${n++}`, ...args }, now: P.now, roll: () => P.roll ?? R() }); P.state = applyAnswer(P.state, a); return a; },
    async no(code, action, args, wait) { const was = JSON.stringify([db.S.players[staff], db.S.creatures, db.S.fights]); await assert.rejects(P.do(action, args, wait), e => { assert.equal(e.code, code, `${action} ${JSON.stringify(args)}: ${e.stack}`); return true; }); codes.add(code); assert.equal(JSON.stringify([db.S.players[staff], db.S.creatures, db.S.fights]), was, `${action} was refused and changed something`); },
    wild: (f = w => BY_ID[w.species].rarity === 'common') => wildsAt(P.now + 4000, HOMES).find(w => !P.state.gone.includes(w.id) && f(w)),
    set(f) { f(db.S.players[staff], Object.values(db.S.creatures).filter(c => c.staff === staff)); },
    async begin(friends = 3, level = 0) {
      await P.do('hello'); await P.do('start', { species: 'bambas' }); P.set(p => { p.bag.lanterns.paper = 50; });
      for (let n = 1; n < friends; n++) join(P);
      P.set((p, l) => { p.bag.lanterns.paper = 5; if (level) for (const c of l) c.level = level; }); await P.do('hello'); return P;
    },
    field: a => createField({ seed: a.seed, mine: a.mine, theirs: a.theirs, kind: a.kind, skill: a.skill }),
    // plays a fight to the end as a clever person would; `plan(F)` may choose something else
    async play(args, plan = () => null) { const a = await P.do('fight', args, 30000), F = P.field(a); while (!F.done) assert.ok(F.act(plan(F) ?? F.advice()), 'it could not be done'); return { a, F, choices: F.log, e: await P.do('fightEnd', { fight: a.fight, choices: F.log }, F.log.length * 4000) }; },
  };
  return P;
}

test('a new player has five paper lanterns, an empty bag of stones and empty pages, and nothing put down; friends fill the party', async () => {
  const P = player(); await P.do('hello'); assert.deepEqual(P.state.bag.lanterns, { paper: 5, jade: 0, gold: 0, sky: 0 }); assert.deepEqual(P.state.bag.stones, { reed: 0, quartz: 0, jade: 0, amber: 0, star: 0 }); assert.deepEqual([P.state.pages, P.state.party, P.state.roads], [{}, [], ['meadow']]);
  for (const a of ['fight', 'fightEnd', 'light', 'craft', 'scan', 'trial', 'rest', 'team']) await P.no('not_started', a, {});
  await P.do('start', { species: 'vonkel' }); join(P); join(P); assert.deepEqual((await P.do('hello')).lamps, []); assert.deepEqual(P.state.party, P.state.creatures.map(c => c.id)); assert.deepEqual(P.state.team.fight, P.state.party); assert.equal((await P.do('hello')).present, undefined);
});
test('a save from before: everything stays, five lanterns as a present, the first six are the party, the stones of before still open the roads', async () => {
  const P = await player({ seed: 21 }).begin(8); await P.do('team', { fight: P.state.creatures.slice(2, 5).map(c => c.id) });
  const D = P.db.dump(), old = D.players.me; delete D.fights; for (const k of ['v', 'party', 'pages', 'temples', 'roads', 'trials', 'beat', 'woke']) delete old[k]; delete old.bag.stones; delete old.bag.lanterns; old.keepers = { meadow1: 2, meadow2: 1, grove1: 1 }; old.things = ['swing', 'lanterntree']; old.bag.crystals = 17;
  const Q = player({ db: memoryDb({ data: D }), seed: 22, at: P.now }), h = await Q.do('hello'), s = Q.state; assert.deepEqual(h.present, { lanterns: { paper: 5 } }); assert.equal(s.bag.crystals, 17); assert.deepEqual(s.bag.lanterns.paper, 5); assert.equal(s.bag.stones.jade, 0); assert.equal(s.creatures.length, 8); assert.deepEqual(s.keepers, old.keepers);
  assert.equal(s.party.length, 6); assert.deepEqual(s.party.slice(0, 3), old.team.fight); assert.equal(new Set(s.party).size, 6); assert.deepEqual(s.pages, {}); assert.deepEqual(s.roads, ['meadow', 'grove']); assert.deepEqual(s.things, old.things);
  assert.equal((await Q.do('hello')).present, undefined, 'once'); for (let i = 0; i < 2; i++) { const d = await Q.do('duel', { vs: 'meadow1' }, 30000); assert.ok('won' in await Q.do('duelEnd', { duel: d.duel, acts: [] }, 60000)); } // the old battles still work
  const one = s.creatures[0]; await Q.do('scan', { id: one.id }); assert.ok(C.hasStar(Q.state.pages[one.species], 'caught'), 'a look at your own friend fills in what you know already');
});
test('stones: they lie at their places, come back, and a companion you send may bring one more', async () => {
  const P = await player({ seed: 4 }).begin(), all = C.LODES.filter(l => l.area === 'meadow').map(l => l.id), b = () => P.state.bag.stones; let g = await P.do('gather', { ids: [...all, all[0]] }); assert.equal(g.found.length, all.length); assert.deepEqual(b(), { reed: 10, quartz: 4, jade: 0, amber: 0, star: 0 });
  assert.deepEqual((await P.do('gather', { ids: all })).found, []); assert.equal(P.state.back[all[0]], P.now - 4000 + C.MATERIALS.reed.back); g = await P.do('gather', { ids: all }, 7 * MIN); assert.equal(g.found.length, all.length);
  const bloom = P.state.creatures.find(c => BY_ID[c.species].family === 'bloom'), was = b().reed; await P.do('gather', { ids: ['s_grove_reed1'], by: bloom.id }); assert.equal(b().reed, was + 3); await P.no('not_yours', 'gather', { ids: ['s_grove_reed2'], by: 'c999' }); P.set(p => { p.bag.stones.reed = 298; }); await P.do('gather', { ids: ['s_grove_reed2', 's_grove_reed3'] }); assert.equal(b().reed, 299);
});
test('a tired team is never stuck: after a few minutes it can go again, also without the camp', async () => {
  const P = await player({ seed: 23 }).begin(2); P.set((p, l) => { for (const c of l) c.left = 0; p.fought = P.now; }); await P.no('tired', 'fight', { wild: P.wild().id });
  P.now += 4 * MIN; const f = await P.do('fight', { wild: P.wild().id }); assert.ok(f.mine.every(c => c.left === undefined)); assert.ok(P.state.creatures.every(c => c.left === undefined), 'the phone knows it too');
  const Q = await player({ seed: 24 }).begin(1), was = Q.now; await Q.play({ wild: Q.wild().id }, () => ({ leave: true })); assert.ok(Q.db.S.players.me.fought > was);
});
test('nobody is ever without a lantern: a crystal you find lights a new one, up to five; a chest has two', async () => {
  const P = await player({ seed: 19 }).begin(3), of = k => FINDS.filter(f => f.kind === k).map(f => f.id); P.set(p => { p.bag.lanterns.paper = 3; }); const g = await P.do('gather', { ids: of('crystal').slice(0, 4) });
  assert.deepEqual(g.found.map(f => f.lanterns?.paper | 0), [1, 1, 0, 0]); assert.equal(P.state.bag.lanterns.paper, 5); await P.do('gather', { ids: of('chest').slice(0, 1) }); assert.equal(P.state.bag.lanterns.paper, 7);
});
test('craft: only with the right stones, and the bag never goes below nothing', async () => {
  const P = await player({ seed: 5 }).begin(1); P.set(p => { p.bag.stones = { reed: 20, quartz: 6, jade: 4, amber: 2, star: 2 }; p.bag.lanterns.paper = 0; p.bag.crystals = 1; });
  assert.deepEqual(C.needs('paper', P.db.S.players.me.bag), [{ bag: 'stones', kind: 'reed', need: 2, have: 20 }, { bag: 'stones', kind: 'quartz', need: 1, have: 6 }]);
  const a = await P.do('craft', { make: 'paper', n: 6 }); assert.deepEqual([a.made, a.n], ['paper', 6]); assert.deepEqual([P.state.bag.lanterns.paper, P.state.bag.stones.reed, P.state.bag.stones.quartz, P.state.bag.crystals], [6, 8, 0, 1]); await P.no('no_stones', 'craft', { make: 'paper' }); await P.do('craft', { make: 'jade', n: 2 }); await P.do('craft', { make: 'gold' }); await P.do('craft', { make: 'sky' });
  assert.deepEqual(P.state.bag.lanterns, { paper: 4, jade: 1, gold: 0, sky: 1 }); assert.deepEqual(P.state.bag.stones, { reed: 8, quartz: 0, jade: 0, amber: 0, star: 0 }); for (const x of [{}, { make: 'constructor' }, { make: 'wood' }, { make: ['paper'] }, { make: 'paper', n: 0 }, { make: 'paper', n: -3 }, { make: 'paper', n: 1.5 }, { make: 'paper', n: 21 }]) await P.no('bad', 'craft', x);
  // what you hold already stays at its most, and the stones stay in your bag
  P.set(p => { p.bag.stones = { reed: 9, quartz: 9, jade: 0, amber: 0, star: 0 }; p.bag.lanterns.paper = 98; }); await P.no('full', 'craft', { make: 'paper', n: 2 }); await P.do('craft', { make: 'paper' }); assert.equal(P.state.bag.lanterns.paper, 99); assert.equal(P.state.bag.stones.reed, 7);
});
test('crystals of before are lantern light too: two of them for one of paper, when the reed or the quartz is gone', async () => {
  const P = await player({ seed: 25 }).begin(1); P.set(p => { p.bag.stones = { reed: 5, quartz: 1, jade: 0, amber: 0, star: 0 }; p.bag.lanterns.paper = 0; p.bag.crystals = 5; });
  assert.equal(C.canMake('paper', P.db.S.players.me.bag), 3); await P.do('craft', { make: 'paper', n: 2 }); assert.deepEqual([P.state.bag.stones.reed, P.state.bag.stones.quartz, P.state.bag.crystals, P.state.bag.lanterns.paper], [3, 0, 3, 2], 'first the stones, then the crystals');
  assert.deepEqual(C.needs('paper', P.state.bag), [{ bag: 'crystals', kind: 'crystals', need: 2, have: 3 }]); await P.do('craft', { make: 'paper' }); assert.equal(P.state.bag.crystals, 1); await P.no('no_stones', 'craft', { make: 'paper' }); assert.deepEqual(C.needs('paper', P.state.bag).map(n => n.kind), ['reed', 'quartz'], 'and then it asks for the ordinary things again');
  for (const [k, l] of Object.entries(C.LANTERNS)) if (k !== 'paper') assert.equal(l.or, undefined, 'the better ones cannot be bought with them');
});
test('nobody is caught, by nobody, with nothing: refused before anything is looked at or taken', async () => {
  const P = await player({ seed: 6 }).begin(4); P.set(p => { p.bag.lanterns = { paper: 9, jade: 9, gold: 9, sky: 9 }; p.trust = { mosso: 1 }; p.pages = { mosso: 1023 }; }); P.roll = 0; let elder = 0;
  for (let n = 0; n < 60; n++) { // everybody who walks about, with every lantern, from behind or not, from an old page
    P.now += 11 * MIN; for (const w of [...wildsAt(P.now, HOMES).slice(0, 3), ...C.eldersAt(P.now, HOMES)]) { elder += w.elder ? 1 : 0; for (const lantern of ['paper', 'sky']) await P.no('gone', 'catch', { wild: w.id, lantern, unseen: true }, 700); await P.no('gone', 'befriend', { wild: w.id, taps: [0, 0, 0] }, 700); }
  }
  assert.ok(elder > 5); for (const x of [{}, { wild: 'x' }, { wild: 7, lantern: 'paper' }, { wild: 'x', lantern: 'toString' }]) await P.no('gone', 'catch', x); assert.equal(P.state.creatures.length, 4);
  const a = await P.do('fight', { wild: P.wild().id }, 30000); await P.no('gone', 'catch', { wild: a.vs, lantern: 'sky' }); await P.no('gone', 'befriend', { wild: a.vs, taps: [] }); // nor in the middle of a fight
});
test('a lantern is a light: put down it stays, picked up it is yours again, followed it is gone', async () => {
  const P = await player({ seed: 27 }).begin(1); P.set(p => { p.bag.lanterns = { paper: 8, jade: 1, gold: 0, sky: 1 }; }); const set = (lantern, x, land = 'isles') => P.do('light', { lantern, use: 'set', land, at: [x, 0.25, 3] });
  const a = await set('jade', 1); assert.equal(a.id, 'l1'); assert.deepEqual(P.state.lamps, [{ id: 'l1', kind: 'jade', land: 'isles', at: [1, 0.25, 3] }]); assert.equal(P.state.bag.lanterns.jade, 0); const b = await P.do('light', { take: 'l1' }); assert.equal(b.back, 'jade'); assert.deepEqual([P.state.lamps, P.state.bag.lanterns.jade], [[], 1]); await P.no('gone', 'light', { take: 'l1' });
  await set('jade', 1); for (let i = 0; i < 5; i++) await set('paper', 5 + i, i % 2 ? 'castle' : 'isles'); assert.equal(P.state.lamps.length, 6); const c = await set('paper', 40); assert.equal(c.back, 'jade'); assert.equal(P.state.lamps.length, 6); assert.deepEqual([P.state.bag.lanterns.jade, P.state.bag.lanterns.paper], [1, 2]);
  const d = await P.do('light', { lantern: 'sky', use: 'lead' }); assert.equal(d.lit, 'sky'); assert.equal(P.state.bag.lanterns.sky, 0); assert.equal(P.state.lamps.length, 6); await P.no('no_lantern', 'light', { lantern: 'sky', use: 'lead' }); await P.no('no_lantern', 'light', { lantern: 'gold', use: 'set', land: 'isles', at: [0, 0, 0] });
  for (const x of [{}, { lantern: 'paper' }, { lantern: 'paper', use: 'throw' }, { lantern: 'paper', use: 'set' }, { lantern: 'paper', use: 'set', land: 'isles', at: [1, 2] }, { lantern: 'paper', use: 'set', land: 'constructor', at: [1, 2, 3] }, { lantern: 'paper', use: 'set', land: 'isles', at: [1, 2, 1e9] }, { lantern: 'constructor', use: 'lead' }, { lantern: ['paper'], use: 'lead' }]) await P.no('bad', 'light', x); for (const take of [null, 5, 'x', {}, '__proto__']) await P.no('gone', 'light', { take });
  P.set(p => { p.bag.lanterns.paper = 99; }); await P.no('full', 'light', { take: P.state.lamps.at(-1).id }); const s = JSON.stringify(P.state.lamps); await P.do('hello'); assert.equal(JSON.stringify(P.state.lamps), s, 'they stay'); assert.equal(P.state.creatures.length, 1, 'and nobody came along with any of it');
});
test('a fight with a wild one: the server plays your choices again and decides; beaten, it goes home', async () => {
  const P = await player({ seed: 7 }).begin(3, 8), w = P.wild(), { a, F, choices, e } = await P.play({ wild: w.id }); assert.deepEqual(a.theirs.map(c => c.species), [w.species]); assert.equal(e.won, true); assert.equal(e.how, 'beaten'); assert.equal(e.turns, choices.length); assert.deepEqual(e.xp.map(x => x.n), F.result.xp.map(x => Math.round(x.n * LEARN)), 'an animal learns half of it: food is how it grows'); assert.ok(e.xp.every(x => x.n > 0)); assert.equal(e.got.shards, undefined); assert.equal(e.got.dumplings, undefined, 'no food from a fight'); { const l = Object.entries(e.got.stones), n = l.reduce((s, [, k]) => s + k, 0); assert.ok(n >= 1 && n <= 2 && l.every(([k]) => C.LIE[w.area][k]), 'something to make a lantern of'); } assert.ok(!P.state.trust[w.species], 'nothing of a won fight helps to make a friend');
  for (const r of F.result.team) { const c = P.state.creatures.find(o => o.id === r.id); assert.ok(Math.abs((c.left ?? 1) - r.left) < 0.001); assert.deepEqual(c.used ?? {}, r.used); } assert.ok(P.state.creatures.some(c => c.used), 'breath is used');
  assert.equal(P.state.beat, null); assert.ok(P.state.gone.includes(w.id)); await P.no('gone', 'fight', { wild: w.id }); assert.ok(!((P.state.pages[w.species] | 0) & 16), 'no star for beating somebody');
  const was = JSON.stringify([P.state.creatures, P.state.bag]), twice = await P.do('fightEnd', { fight: a.fight, choices }); assert.equal(twice.again, true); assert.equal(twice.won, true); assert.equal(JSON.stringify([P.state.creatures, P.state.bag]), was, 'nothing twice');
  // a save from before, with one that still sat there: it has gone home, nothing else changes
  const bag = JSON.stringify(P.state.bag); P.set(p => { p.beat = { ...w, until: P.now + 90000 }; }); await P.do('hello'); assert.equal(P.state.beat ?? null, null); assert.equal(JSON.stringify(P.state.bag), bag);
  const x = P.wild(), y = await P.play({ wild: x.id }); assert.equal(y.e.how, 'beaten');
});
test('a fight is only a fight: no lantern in it, whatever the phone says, and none is lost', async () => {
  const P = await player({ seed: 8 }).begin(3, 6); P.set(p => { p.bag.lanterns.paper = 9; });
  for (let n = 0; n < 3; n++) {
    await P.do('rest'); const w = P.wild(), friends = P.state.creatures.length, a = await P.do('fight', { wild: w.id }, 30000), F = P.field(a); assert.equal(a.luck, null); assert.equal(F.act({ lantern: 'paper' }), null, 'nothing to throw');
    await P.no('bad', 'fightEnd', { fight: a.fight, choices: [{ lantern: 'paper' }] }); while (!F.done) assert.ok(F.act(F.advice())); assert.ok(F.log.every(c => !c.lantern)); const e = await P.do('fightEnd', { fight: a.fight, choices: F.log }); assert.notEqual(e.how, 'caught'); assert.equal(e.creature, undefined); assert.equal(P.state.creatures.length, friends); assert.equal(P.state.bag.lanterns.paper, 9);
  }
});
test('a fight that began when you could still throw closes quietly: nothing lost, nobody caught, and the next one begins', async () => {
  const P = await player({ seed: 26 }).begin(3, 8), w = P.wild(), a = await P.do('fight', { wild: w.id }, 30000); P.db.S.fights[a.fight].luck = { species: w.species, best: 8, trust: 0 }; const was = JSON.stringify([P.state.bag, P.state.creatures]);
  const e = await P.do('fightEnd', { fight: a.fight, choices: [{ move: 'leafbrush' }, { lantern: 'paper' }] }); assert.deepEqual([e.won, e.how, e.creature], [false, 'old', undefined]); assert.equal(JSON.stringify([P.state.bag, P.state.creatures]), was); assert.equal((await P.do('fightEnd', { fight: a.fight, choices: [] })).again, true); assert.ok(!P.state.gone.includes(w.id)); assert.ok(await P.do('fight', { wild: w.id }));
});
test('losing costs nothing but breath; tired friends are well again at the camp, with food, or after a while', async () => {
  const P = await player({ seed: 9 }).begin(3, 1), w = P.wild(), before = P.state.creatures.map(c => [c.level, c.xp]); P.set(p => { p.bag.dumplings = 9; }); let r;
  for (let n = 0; n < 6; n++) { r = await P.play({ wild: P.wild(x => x.level >= 9)?.id ?? w.id }, F => (F.need === 'choice' ? F.choices().find(c => c.move) : null)); if (r.e.how === 'lost') break; }
  assert.equal(r.e.how, 'lost'); assert.equal(r.e.won, false); assert.equal(P.state.creatures.length, 3); assert.ok(P.state.creatures.every((c, i) => c.level >= before[i][0])); assert.ok(P.state.creatures.every(c => c.left === 0)); await P.no('tired', 'fight', { wild: P.wild().id });
  const [a, b] = P.state.creatures; const f = await P.do('feed', { id: a.id, n: 1 }); assert.equal(f.creatures[0].left, undefined); assert.equal(P.state.creatures.find(c => c.id === b.id).left, 0); assert.ok(await P.do('fight', { wild: P.wild().id })); assert.deepEqual((await P.do('rest')).well.length, 2); assert.ok(P.state.creatures.every(c => c.left === undefined && c.used === undefined)); assert.deepEqual((await P.do('rest')).well, []);
  P.set((p, l) => { for (const c of l) { c.left = 0; c.used = { leafbrush: 3 }; } }); await P.do('hello'); assert.equal(P.state.creatures[0].left, 0); await P.do('hello', {}, 11 * MIN); assert.ok(P.state.creatures.every(c => c.left === undefined && c.used === undefined), 'they slept');
  P.set((p, l) => { l[0].level = MAX_LEVEL; l[0].left = 0.2; p.bag.dumplings = 5; }); await P.do('feed', { id: a.id }); await P.no('not_ready', 'feed', { id: a.id }); // the highest level: only when it is tired
});
test('what the phone says is not believed', async () => {
  const P = await player({ seed: 10 }).begin(3, 5), a = await P.do('fight', { wild: P.wild().id }), end = choices => ({ fight: a.fight, choices }), F = P.field(a), first = F.advice();
  for (const c of ['x', null, undefined, [null], [5], [{ move: 'skydrum2' }], [{ move: '__proto__' }], [{ lantern: 'constructor' }], [{ lantern: 'wood' }], [{ lantern: 5 }], [first], [], Array(401).fill(first), [{ leave: true }, { leave: true }], [{ change: 9 }], [{ change: '1' }], [{ move: first.move, style: 'toString' }]]) await P.no('bad', 'fightEnd', end(c));
  await P.no('bad', 'fightEnd', { choices: [] }); await P.no('gone', 'fightEnd', { fight: 'f999', choices: [] }); for (const x of [{}, { wild: 5 }, { trainer: 'nobody' }, { trainer: 'constructor' }, { trainer: 7 }]) await P.no('bad', 'fight', x); for (const wild of ['x', '__proto__', 'elder.meadow1.5']) await P.no('gone', 'fight', { wild });
  const Q = player({ staff: 'you', db: P.db, seed: 11, at: P.now }); await Q.do('hello'); await Q.do('start', { species: 'vonkel' }); await assert.rejects(Q.do('fightEnd', end([{ leave: true }])), e => e.code === 'gone'); // that fight is not yours
  const e = await P.do('fightEnd', end([{ leave: true }])); assert.equal(e.how, 'left'); assert.equal(e.got, undefined); assert.equal(P.state.beat ?? null, null); assert.ok(await P.do('fight', { wild: a.vs })); // it waits: you may try again
  const b = await P.do('fight', { wild: P.wild().id }); await P.no('old', 'fightEnd', { fight: b.fight, choices: [{ leave: true }] }, 3 * HOUR + 1000);
  P.set(p => { p.bag.crystals = 1; }); const many = await Promise.all(Array.from({ length: 5 }, async (_, i) => P.core.run({ staff: 'me', action: 'craft', args: { make: 'paper', rid: 'same-craft' }, now: P.now + i }).catch(e => e.code))); assert.ok(many.every(x => x === 'no_stones'));
});
test('the party: six at most, the first one walks along, and moves are chosen from what somebody knows', async () => {
  const P = await player({ seed: 12 }).begin(7, 12), ids = P.state.creatures.map(c => c.id); assert.equal(P.state.party.length, 6); const party = [ids[6], ids[2], ids[0], ids[1]]; await P.do('team', { party }); assert.deepEqual(P.state.party, party); assert.deepEqual(P.state.team, { fight: party.slice(0, 3), walk: party.slice(0, 1) });
  await P.do('team', { fight: [ids[4], ids[0], ids[5]] }); assert.deepEqual(P.state.party, [ids[4], ids[0], ids[5], ids[6], ids[2], ids[1]], 'an old phone changes its three: they come to the front'); for (const p of [[], ids, [ids[0], ids[0]], 'x', ['c999'], [null], 5]) await P.no('bad', 'team', { party: p });
  const c = P.state.creatures[0], may = learnt(c), four = may.slice(-3); await P.do('team', { moves: { [c.id]: four } }); assert.deepEqual(P.state.creatures.find(o => o.id === c.id).moves, four); await P.do('team', { party: [c.id] }); const a = await P.do('fight', { wild: P.wild().id }, 30000); assert.deepEqual(P.field(a).me.moves.slice(0, 3).map(m => m.id), four);
  for (const m of [{ [c.id]: ['nothing'] }, { [c.id]: [] }, { [c.id]: [may[0], may[0]] }, { [c.id]: [...may, 'x'] }, { [c.id]: 'x' }, 'x', [1], null]) await P.no('bad', 'team', { moves: m }); await P.no('not_yours', 'team', { moves: { c999: ['leafbrush'] } }); await P.do('release', { id: c.id }); assert.ok(P.state.party.length > 0 && !P.state.party.includes(c.id));
});
test('temples: easy, then hard, then the rare one at his hour; the hard one opens the road', async () => {
  const P = await player({ seed: 13 }).begin(6, 30); await P.no('locked', 'fight', { trainer: 'meadow.hard' }); await P.no('locked', 'fight', { trainer: 'grove.easy' });
  const one = await P.play({ trainer: 'meadow.easy' }); assert.equal(one.a.luck, null); assert.equal(one.a.theirs.length, 2); assert.equal(P.field(one.a).act({ lantern: 'paper' }), null, 'not his friends'); assert.equal(one.e.first, true); assert.equal(one.e.got.lanterns.paper, 3); assert.equal(one.e.road, undefined); await P.no('not_now', 'fight', { trainer: 'meadow.easy' });
  await P.do('rest'); const two = await P.play({ trainer: 'meadow.hard' }); assert.equal(two.e.won, true); assert.equal(two.e.road, 'grove'); assert.deepEqual(P.state.roads, ['meadow', 'grove']); assert.ok(P.state.things.includes('swing')); assert.equal(P.state.temples['meadow.hard'].n, 1);
  P.now += DAY; await P.do('rest'); const again = await P.play({ trainer: 'meadow.easy' }); assert.equal(again.e.first, false); assert.deepEqual(again.e.got, givesAgain(TRAINER['meadow.easy']));
  while (skyAt(P.now + 4000).phase === 'dusk') P.now += MIN; await P.no('not_now', 'fight', { trainer: 'meadow.rare' }); P.now = trainerAt(TRAINER['meadow.rare'], P.now, { won: P.state.temples, roads: P.state.roads }).back; await P.do('rest', {}, 0); const rare = await P.play({ trainer: 'meadow.rare' }); assert.ok(rare.a.theirs.at(-1).elder); assert.equal(rare.e.got?.lanterns.gold, 1);
  // lost: he takes it easier next time, and nothing is gone
  P.set((p, l) => { for (const c of l) c.level = 1; }); await P.do('team', { party: P.state.party.slice(0, 2) }); await P.do('rest'); const lost = await P.play({ trainer: 'grove.easy' }); assert.equal(lost.e.how, 'lost'); assert.equal(lost.e.got, undefined); await P.do('rest'); const next = await P.do('fight', { trainer: 'grove.easy' }, 30000); assert.equal(next.theirs[0].level, TRAINER['grove.easy'].team[0][2] - 1);
});
test('an elder can be fought; one that lives with you from before stays large, but not too strong for his new friends', async () => {
  const P = await player({ seed: 14 }).begin(6, 30); let e; const next = () => { for (let n = 0; !(e = C.eldersAt(P.now + 4000, HOMES).find(x => x.until > P.now + 10 * MIN && !P.state.gone?.includes(x.id))); n++) { assert.ok(n < 300); P.now += 5 * MIN; } }; next();
  const y = P.wild(x => x.species !== e.species && !x.stage); if (y) { await P.do('scan', { wild: y.id }); assert.ok(!C.hasStar(P.state.pages[y.species], 'big'), 'a young one is no grown one'); }
  await P.do('scan', { wild: e.id }); assert.ok(C.starsOf(P.state.pages[e.species]) >= 2); assert.ok(C.hasStar(P.state.pages[e.species], 'big'), 'the book knows the grown one from here on'); const r = await P.play({ wild: e.id }); assert.equal(r.a.theirs[0].elder, true); assert.ok(r.F.foe.max > 1.6 * createField({ seed: 1, mine: r.a.mine, theirs: [{ ...r.a.theirs[0], elder: false }] }).foe.max); assert.equal(r.e.how, 'beaten'); assert.equal(r.e.got.stones.star, 1);
  await P.no('gone', 'catch', { wild: e.id, lantern: 'gold' }); const c = join(P, e.species, { elder: true, stage: 1, level: 20 }); await P.do('hello'); await P.do('team', { party: [c.id] }); assert.equal((await P.do('fight', { wild: P.wild().id }, 30000)).mine[0].elder, undefined, 'large, but not too strong for his new friends');
});
test('study pages: nine stars and a present once', async () => {
  const P = await player({ seed: 15 }).begin(3, 9), c = P.state.creatures[0], k = c.species; P.set((p, l) => { p.pages[k] = C.withStars(0, C.STARS.map(q => q[0]).filter(q => q !== 'fed')); p.bag.dumplings = 3; }); const f = await P.do('feed', { id: c.id }); assert.deepEqual(f.stars, [{ species: k, fresh: ['fed'], n: 9, full: true, got: { lanterns: { gold: 1 } } }]); assert.equal(P.state.bag.lanterns.gold, 1); assert.equal((await P.do('feed', { id: c.id })).stars, undefined);
  await P.no('bad', 'scan', {}); await P.no('gone', 'scan', { wild: 'x' }); await P.no('not_yours', 'scan', { id: 'x' });
  P.set((p, l) => { l[1].hearts = 5; l[1].stage = 1; p.pages = {}; }); const o = P.state.creatures[1]; await P.do('scan', { id: o.id }); assert.deepEqual(C.STARS.map(s => s[0]).filter(s => C.hasStar(P.state.pages[o.species], s)), ['seen', 'caught', 'friend', 'grown']);
});
test('the rocks of every zone can be solved, and only by really pushing them', async () => {
  const P = await player({ seed: 17 }).begin(1), way = { meadow: 'uulurr', grove: 'uruulddrdll', falls: 'ululurrrrlldddldrr', ember: 'rrruurrddllllulddrdrulurrrdruu', crags: 'drurdlldurrdulldrrllldrurrdulldrdrluurddurd', moon: 'uruulllllddrrrrdruurulllrrdddllddlluulurrrrdruurullrdddllddruulur', crown: 'lddrrurrrruullddlldlluuuurrrdduulllddddrrurrrlllddrullluuuurrdrdrdrdlllrruuldldldluuuudddrrurrdllldluuu' };
  for (const z of ZONES) { const id = 'push_' + z; for (const steps of [undefined, '', way[z].slice(0, -1), 'u'.repeat(50)]) await P.no('bad', 'trial', { id, steps }); assert.equal((await P.do('trial', { id, steps: way[z] })).first, true, z); }
});
test('one fight at a time: what you began before it does not count any more', async () => {
  const P = await player({ seed: 18 }).begin(3, 9), w = P.wild(), a = await P.do('fight', { wild: w.id }), b = await P.do('fight', { wild: w.id }), won = f => { const F = P.field(f); while (!F.done) F.act(F.advice()); return { fight: f.fight, choices: F.log }; };
  await P.no('gone', 'fightEnd', won(a)); assert.equal((await P.do('fightEnd', won(b))).won, true); assert.equal(P.state.creatures.length, 3);
  const t = await P.do('fight', { trainer: 'meadow.easy' }, 30000), u = await P.do('fight', { trainer: 'meadow.easy' }, 30000); assert.equal((await P.do('fightEnd', won(u))).first, true); await P.no('gone', 'fightEnd', won(t)); assert.equal((await P.do('fightEnd', { fight: u.fight, choices: [] })).again, true);
});
test('trials: the first time counts most, then something small once a day of the isles', async () => {
  const P = await player({ seed: 16 }).begin(1); for (const x of [{}, { id: 'constructor' }, { id: 'run_meadow' }, { id: 'run_meadow', ms: 3000 }, { id: 'run_meadow', ms: '9000' }, { id: 'run_meadow', ms: Infinity }]) await P.no('bad', 'trial', x);
  const a = await P.do('trial', { id: 'run_meadow', ms: 41000 }); assert.deepEqual([a.first, a.best, a.got], [true, 41000, { stones: { quartz: 3, jade: 1 } }]); const b = await P.do('trial', { id: 'run_meadow', ms: 38000 }); assert.deepEqual([b.first, b.record, b.best, b.got], [false, true, 38000, undefined]); assert.ok((await P.do('trial', { id: 'run_meadow', ms: 50000 }, DAY)).got);
  const core = createCore(P.db, { HOMES, FINDS, TRIALS: [{ id: 'push_x', kind: 'push', rows: ['@ox'.padStart(4, '#')], gives: { stones: { star: 1 } }, again: {} }] }), go = steps => core.run({ staff: 'me', action: 'trial', args: { id: 'push_x', steps }, now: P.now }); for (const s of [undefined, 'l', 'rx']) await assert.rejects(go(s), e => e.code === 'bad'); assert.equal((await go('r')).first, true);
});
test('all refusals that came with this have been met, and the state stays small', async () => {
  assert.deepEqual(REFUSALS_2.filter(c => !codes.has(c)), []); assert.ok(!REFUSALS_2.some(c => REFUSALS.includes(c)));
  const sql = readFileSync(new URL('../../supabase/echo2.sql', import.meta.url), 'utf8').replace(/--.*$/gm, '').toLowerCase(); assert.doesNotMatch(sql, /\bdrop\b|\btruncate\b|\bdelete\s+from\b|\bupdate\b|\bgrant\b/); assert.match(sql, /enable row level security/);
});
