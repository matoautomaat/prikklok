// The five giants: node --test tests/echo/giants.test.mjs
// A fight with one must be hard in an honest way: who only hits loses, who reads the signs wins more often than not, nothing goes on
// for ever, and what the server says is what the phone played.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BY_ID, SPECIES, FAMILIES, TEMPERS } from '../../web/sky/echo/rules/species.js';
import { MOVES, learnt } from '../../web/sky/echo/rules/moves.js';
import { createField, playField, STATUSES } from '../../web/sky/echo/rules/field.js';
import { AGAIN_AFTER, ALL_FIVE, FIRST_FOUR, GIANT, GIANTS, GIANT_MOVES, GIANT_THINGS, HINT_AFTER, HINT_ORDER, NEAR, SIGNS, giantTeam, floorOf } from '../../web/sky/echo/rules/giants.js';
import { createCore, applyAnswer, emptyState, THINGS } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { MATERIALS } from '../../web/sky/echo/rules/catch.js';
import { rng, shuffle } from '../../web/sky/echo/rules/rand.js';

const both = (l, what) => { assert.equal(l?.length, 2, what); for (const s of l) assert.ok(typeof s === 'string' && s.length && !/[!]/.test(s), `${what}: ${s}`); };
const T = Object.keys(TEMPERS), ids = SPECIES.map(s => s.id), beats = f => ({ bloom: 'ember', stone: 'bloom', storm: 'stone', tide: 'storm', ember: 'tide' })[f];
const one = (species, level, more) => ({ id: species, species, stage: level >= 12 ? 1 : 0, level, temper: 'brave', hue: 'plain', ...more });
const start = (id, mine, seed = 1) => createField({ seed, mine, theirs: giantTeam(id), kind: 'trainer', skill: 'master' });
const dull = F => (F.need === 'change' ? F.choices()[0] : F.choices().filter(c => c.move && c.style !== 'strong' && !['push', 'guard', 'shield', 'dodge', 'status'].some(k => MOVES[c.move].effect?.[k])).sort((a, b) => MOVES[a.move].power - MOVES[b.move].power)[0] ?? F.choices()[0]); // does as little as it can
const until = (F, f, n = 60) => { while (!F.done && n--) { const e = F.act(dull(F)); if (e?.some(f)) return e; } return null; };
// the four moves somebody picks who knows this giant, and a team with an answer to everything
function kit(species, level, g) {
  const want = new Set(g.parts.map(p => beats(p.family))), worth = id => { const m = MOVES[id], f = m.effect ?? {}, o = g.parts.map(p => p.opens); return (m.power >= 40 ? m.power / 100 + (want.has(m.family) ? 0.5 : 0) : 0) + (f.guard || f.shield || f.dodge ? 1 : 0) + (f.push || ['stone', 'sleepy'].includes(f.status) ? 0.8 : 0) + (f.heal ? 0.5 : 0) + o.filter(q => (q.status && q.status === f.status && f.chance > 0.5) || (q.push && f.push) || (q.down && f.down) || (q.pierce && f.pierce) || (q.song && m.look === 'song')).length * 0.5; };
  const l = learnt({ species, level }).slice().sort((a, b) => worth(b) - worth(a)), hit = l.find(m => MOVES[m].power >= 40); return [hit, ...l.filter(m => m !== hit)].slice(0, 4);
}
function team(R, g, level) {
  for (let n = 0; ; n++) { const l = shuffle(R, ids).slice(0, 6).map(s => one(s, level, { temper: T[Math.floor(R() * T.length)], moves: kit(s, level, g) })), all = l.flatMap(c => c.moves).map(m => MOVES[m].effect ?? {});
    if (n > 300 || (all.filter(f => f.guard || f.shield).length > 1 && all.some(f => f.push || f.status === 'stone' || f.status === 'sleepy') && g.parts.every(p => !beats(p.family) || l.some(c => BY_ID[c.species].family === beats(p.family))))) return l; }
}
const hits = F => { const l = F.choices(); if (F.need === 'change') return l[0]; const w = c => { const p = F.preview(c.move, c.style); return (p.lo + p.hi) * p.hit; }; return l.filter(c => c.move).reduce((a, b) => (w(b) > w(a) ? b : a)); };
function many(g, level, player, N) { const R = rng(41), t = []; let won = 0; for (let k = 0; k < N; k++) { const F = start(g.id, team(R, g, level), Math.floor(R() * 4294967296)); let n = 0; while (!F.done) { if (F.need !== 'change') n++; assert.ok(F.act(player(F)), 'it could not be done'); assert.ok(n < 60, 'it goes on for ever'); } won += F.result.won; t.push(n); } t.sort((a, b) => a - b); return { won: won / N, half: t[N >> 1], max: t[N - 1] }; }

test('the list: five of them, in two languages, with everything the others build on', () => {
  assert.deepEqual(GIANTS.map(g => g.id), ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle']); assert.deepEqual(GIANTS.map(g => g.level), [34, 36, 38, 40, 42]); assert.equal(FIRST_FOUR.length, 4);
  for (const g of GIANTS) {
    both(g.name, g.id); both(g.hint, g.id); both(g.note, g.id); assert.ok(FAMILIES[g.family] && g.size >= 5 && g.size <= 12 && g.r > 1 && SPECIES.some(s => s.id === g.like)); assert.equal(g.parts.length, 3); assert.equal(g.hints.length, 3); for (const h of g.hints) both(h, g.id);
    for (const p of g.parts) { assert.ok(FAMILIES[p.family] && p.open > 0); const l = p.dance.map(m => m.replace('!', '')); for (const m of l) { assert.ok(g.moves.includes(m), m); assert.equal(!!MOVES[m].great, p.dance.includes('!' + m)); } assert.ok(p.dance.some(m => m[0] === '!') && p.dance.some(m => m[0] !== '!')); if (p.opens.status) assert.ok(STATUSES[p.opens.status]); }
    assert.ok(new Set(g.parts.map(p => p.family)).size > 1, 'one strong friend is not enough'); for (const k in g.gives.stones) assert.ok(MATERIALS[k]);
    assert.equal(BY_ID[g.id].name ?? BY_ID[g.id].stages[1].name, g.name); assert.ok(!SPECIES.includes(BY_ID[g.id]) && !Object.keys(BY_ID).includes(g.id), 'not among the animals');
  }
  for (const m of GIANT_MOVES) { both(m.name, m.id); both(m.text, m.id); assert.equal(MOVES[m.id], m); assert.ok(!Object.keys(MOVES).includes(m.id)); assert.ok(FAMILIES[m.family]); if (m.great) assert.ok(SIGNS[m.great]); }
  for (const s of Object.values(SIGNS)) { both(s.name); both(s.text); } assert.equal(new Set(GIANT_THINGS).size, 5); for (const t of GIANT_THINGS) assert.ok(!THINGS.includes(t));
});
test('a great blow is told a turn ahead, you always have a turn, and it does the same every time', () => {
  for (const g of GIANTS) for (let seed = 1; seed < 7; seed++) { const F = start(g.id, team(rng(seed), g, g.level), seed), dance = []; let sign = null, part = 0;
    const eat = (l, mine) => { for (const e of l) { if (e.k === 'part') { part = e.part; sign = null; dance.length = 0; } else if (e.k === 'broken') sign = null; else if (e.k === 'sign') { assert.ok(!sign); sign = { ...e, turns: 0 }; dance.push('!' + e.move); } else if (e.k === 'move' && e.s === 1) { if (MOVES[e.move].great) { assert.equal(sign?.move, e.move); assert.ok(sign.turns > 0, 'no turn of yours in between'); sign = null; } else { assert.ok(!sign, 'it said something else'); dance.push(e.move); } const l = g.parts[part].dance; dance.forEach((m, i) => assert.equal(m, l[i % l.length])); } } void mine; };
    eat(F.opening); while (!F.done) { if (sign && F.need !== 'change') { sign.turns++; assert.equal(F.order.find(o => o.s === 1).great, sign.shape); } eat(F.act(F.advice())); } }
});
test('the three signs, each with its own answer; the right one opens the weak place', () => {
  // the same team; what is left of a great blow by what you did in the turn before it
  const blow = (id, part, shape, mine, answer) => { for (let seed = 1; seed < 60; seed++) { const F = start(id, mine, seed), foe = F.foe; foe.giant.part = part; foe.hp = floorOf(foe) + Math.round(foe.max / 3); foe.family = GIANT[id].parts[part].family; for (const u of F.sides[0]) { u.max *= 9; u.hp = u.max; }
      if (!until(F, e => e.k === 'sign' && e.shape === shape, 12) || F.need !== 'choice' || foe.giant.open || foe.giant.part !== part) continue; const c = answer(F); if (!c) continue; const l = F.act(c); let e = l; for (let n = 0; n < 3 && !F.done && !e.some(q => (q.k === 'move' && MOVES[q.move].great) || q.k === 'broken'); n++) { const m = F.act(dull(F)); if (!m) break; e = [...e, ...m]; }
      const i = e.findIndex(q => q.k === 'move' && MOVES[q.move].great), h = i < 0 ? null : e.slice(i).find(q => q.k === 'hit' && q.s === 0); return { n: h ? h.n / F.me.max : 0, open: e.some(q => q.k === 'open'), broken: e.some(q => q.k === 'broken'), miss: e.some(q => q.k === 'miss' && q.s === 0) }; } return null; };
  const has = (F, f) => { for (const m of F.me.moves) if (m.left > 1 && f(MOVES[m.id].effect ?? {}, MOVES[m.id])) return { move: m.id, style: 'quick' }; return null; }, idle = dull;
  const l = ['mosso', 'theepo', 'porsela', 'inkra', 'dakko', 'vliero'], mk = (g, first) => [...l].sort((a, b) => (b === first) - (a === first)).map(s => one(s, g.level, { moves: kit(s, g.level, g) }));
  const wide = blow('nian', 0, 'wide', mk(GIANT.nian), idle), kept = blow('nian', 0, 'wide', mk(GIANT.nian), F => has(F, f => f.guard || f.shield)); assert.ok(kept.n < wide.n * 0.45 && kept.open && !wide.open, JSON.stringify([wide, kept]));
  const heavy = blow('krakel', 1, 'heavy', mk(GIANT.krakel), idle), broken = blow('krakel', 1, 'heavy', mk(GIANT.krakel), F => has(F, f => f.push)); assert.ok(heavy.n > 0 && !heavy.broken && broken.broken && broken.open && broken.n === 0, JSON.stringify([heavy, broken]));
  const aim = blow('nian', 1, 'aim', mk(GIANT.nian), idle), other = blow('nian', 1, 'aim', mk(GIANT.nian), F => F.choices().find(c => c.change !== undefined)); assert.ok(aim.n > 0 && other.n < aim.n * 0.6 && other.open && !aim.open, JSON.stringify([aim, other]));
  const dodge = blow('nian', 1, 'aim', mk(GIANT.nian, 'inkra'), F => has(F, f => f.dodge)); assert.ok(dodge.miss && dodge.n === 0 && dodge.open, JSON.stringify(dodge));
});
test('three parts: no blow goes through the border, and everybody new is somebody else', () => {
  for (const g of GIANTS) { const F = start(g.id, team(rng(5), g, 30), 9), seen = []; const foe = F.foe; let was = foe.hp; while (!F.done) { const part = foe.giant.part, floor = part < 2 ? floorOf(foe) : 0, l = F.act(F.advice()); if (l.some(e => e.k === 'part')) { assert.equal(foe.giant.part, part + 1); const to = l.slice(0, l.findIndex(e => e.k === 'part')).filter(e => e.s === 1 && e.left !== undefined).at(-1); assert.ok(!to || to.left * foe.max > floor - 1); /* what comes after it in the same turn (thorns, a burn) is the new part's */ assert.equal(foe.family, g.parts[part + 1].family); assert.ok(!foe.giant.open || l.some(e => e.k === 'open')); seen.push(part + 1); } else assert.ok(foe.hp > floor || F.done); was = foe.hp; } void was; assert.ok(seen.length > 0); }
});
test('how hard they are: thinking wins more often than not, only hitting does not, a third too young never', () => {
  for (const g of GIANTS) { const good = many(g, g.level, F => F.advice(), 60), rough = many(g, g.level, hits, 40), young = many(g, Math.round(g.level * 2 / 3) /* was ten below 20 to 30; the giants stand higher now */, F => F.advice(), 24);
    assert.ok(good.won > 0.42 && good.won < 0.88, `${g.id} played well: ${good.won}`); assert.ok(rough.won < 0.2, `${g.id} only hitting: ${rough.won}`); assert.ok(young.won < 0.17, `${g.id} a third too young: ${young.won}`); assert.ok(good.half >= 8 && good.half <= 20 && good.max < 45, `${g.id} turns: ${good.half} ${good.max}`); }
});
test('the server plays the same fight again', () => { for (const g of GIANTS) { const mine = team(rng(8), g, g.level), F = start(g.id, mine, 77); while (!F.done) F.act(F.advice()); const r = playField({ seed: 77, mine, theirs: giantTeam(g.id), kind: 'trainer', skill: 'master', choices: F.log }); assert.ok(r.ok && r.done); assert.deepEqual(r.result, F.result); } });

const T0 = Date.UTC(2027, 0, 4, 9);
async function player(more = {}) {
  const db = memoryDb(more), core = createCore(db, undefined, null, { turns: true }), R = rng(5); let n = 0; const P = { db, now: T0, state: emptyState(), core, async do(action, args = {}, wait = 4000) { P.now += wait; const a = await core.run({ staff: 'me', action, args: { rid: 'giants-' + n++, ...args }, now: P.now, roll: R }); P.state = applyAnswer(P.state, a); return a; }, no: (code, action, args, wait) => assert.rejects(P.do(action, args, wait), e => { assert.equal(e.code, code, `${action}: ${e.stack}`); return true; }) };
  await P.do('hello'); await P.do('start', { species: 'bambas' });
  const me = db.S.players.me, base = Object.values(db.S.creatures).find(c => c.staff === 'me'); void me; P.team = (g, level = 30, who = 3) => { const l = team(rng(who), g, level); for (const id of Object.keys(db.S.creatures)) if (db.S.creatures[id].staff === 'me') delete db.S.creatures[id]; l.forEach((c, i) => { db.S.creatures['c' + i] = { ...base, ...c, id: 'c' + i, staff: 'me' }; }); db.S.players.me.party = l.map((_, i) => 'c' + i); db.S.players.me.team = { fight: ['c0', 'c1', 'c2'], walk: [] }; };
  P.play = async (id, plan) => { await P.do('lair', { id }); const a = await P.do('fight', { giant: id }, 30000), F = createField(a); while (!F.done) assert.ok(F.act(plan(F))); return { F, a, e: await P.do('fightEnd', { fight: a.fight, choices: F.log }, 90000) }; };
  P.beat = async id => { for (let n = 0; n < 30; n++) { P.team(GIANT[id], GIANT[id].level, 3 + Math.floor(n / 6)); const l = P.db.S.players.me.team.fight, o = P.db.S.players.me.party; o.unshift(...o.splice(n % 6, 1)); l.splice(0, 3, ...o.slice(0, 3)); /* another one in front each time, as the hint says, and after six times other friends */ const q = await P.play(id, F => F.advice()); if (q.e.won) return q; } throw new Error('never won from ' + id); };
  return P;
}
test('you have to be there, and the last one sleeps until the others have bowed', async () => {
  const P = await player(); P.team(GIANT.nian); assert.deepEqual(P.state.giants, {}); await P.no('far', 'fight', { giant: 'nian' }); await P.no('bad', 'fight', { giant: 'draak' }); await P.no('bad', 'fight', { giant: 'constructor' }); await P.no('bad', 'lair', { id: 'bambas' });
  assert.equal((await P.do('lair', { id: 'nian' })).first, true); assert.equal((await P.do('lair', { id: 'nian' })).first, false); await P.no('far', 'fight', { giant: 'krakel' }); const a = await P.do('fight', { giant: 'nian' }); assert.equal(a.vs, 'giant.nian'); assert.equal(a.kind, 'trainer', 'the table knows no other kind'); assert.deepEqual(a.theirs, giantTeam('nian'));
  await P.do('lair', { id: 'nian' }); await P.no('far', 'fight', { giant: 'nian' }, NEAR + 60000); await P.do('lair', { id: 'holle' }); await P.no('asleep', 'fight', { giant: 'holle' });
});
test('losing costs nothing and gives a hint after a while; winning is for ever', async () => {
  const P = await player(); P.team(GIANT.nian, 20); const bag = JSON.stringify(P.db.S.players.me.bag);
  for (let k = 1; k <= HINT_AFTER; k++) { const { e, F } = await P.play('nian', dull); assert.equal(e.won, false); assert.equal(e.how, 'lost'); assert.equal(e.giant, 'nian'); assert.deepEqual(e.hint, k < HINT_AFTER ? undefined : GIANT.nian.hints[F.foe.giant.part]); assert.ok(P.state.creatures.every(c => c.left === undefined), 'everybody is well'); assert.equal(P.state.giants.nian.lost, k); }
  assert.equal(JSON.stringify(P.db.S.players.me.bag), bag);
  assert.deepEqual((await P.play('nian', dull)).e.hint, HINT_ORDER, 'the next time: somebody else in front'); both(HINT_ORDER); assert.equal(JSON.stringify(P.db.S.players.me.bag), bag);
  const w = await P.beat('nian'), was = P.state.bag.stones.amber; assert.equal(w.e.first, true); assert.equal(w.e.got.thing, 'nianbell'); assert.ok(P.state.things.includes('nianbell')); assert.equal(P.state.giants.nian.n, 1); assert.equal(P.state.giants.nian.lost, 0);
  const again = await P.beat('nian'); assert.equal(again.e.first, false); assert.deepEqual(again.e.got, {}, 'not twice on one day'); assert.equal(P.state.bag.stones.amber, was); P.now += AGAIN_AFTER; const later = await P.beat('nian'); assert.deepEqual(later.e.got, { stones: { amber: 2, jade: 2 }, feasts: { ember: 1 } }, 'and one more feast of its family'); assert.equal((await P.do('fightEnd', { fight: later.a.fight, choices: later.F.log })).again, true, 'the same end twice does nothing');
});
test('all five: somebody comes to you, once; and an old save has none of it and works', async () => {
  const P = await player(); for (const g of GIANTS) { const { e } = await P.beat(g.id); assert.equal(e.people, g.id === 'holle' ? ALL_FIVE.people : undefined); } assert.deepEqual(P.db.S.players.me.owned.people, [ALL_FIVE.people]); assert.deepEqual(P.state.owned.people, [ALL_FIVE.people], 'and the phone hears it at once'); assert.equal((await P.beat('holle')).e.people, undefined);
  const Q = await player(); delete Q.db.S.players.me.giants; delete Q.db.S.players.me.lair; const h = await Q.do('hello'); assert.deepEqual(h.giants, {}); await Q.no('far', 'fight', { giant: 'nian' }); await Q.do('lair', { id: 'nian' }); assert.equal(Q.state.giants.nian.n, 0);
});
