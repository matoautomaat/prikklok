// ECHO ISLES: the lands on the other turtles, as far as the server has to know them: who lives there and what lies there.
//   node tests/sky/lands.test.mjs --write      writes web/sky/echo/rules/lands.js from places/castle.js, haunt.js, fair.js, peak.js, park.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { makeCourse as castle } from '../../web/sky/places/castle.js';
import { makeCourse as haunt } from '../../web/sky/places/haunt.js';
import { makeCourse as fair } from '../../web/sky/places/fair.js';
import { makeCourse as isles } from '../../web/sky/places/isles.js';
import { createRace, newRunner, DT } from '../../web/sky/sim.js';
import { clear } from '../../web/sky/camera.js';
import { CATS, TREASURES, MILESTONES, settle, found } from '../../web/sky/echo/rules/treasures.js';
import { HINTS, CHEST } from '../../web/sky/echo/finds_hints.js';
import { GUARDS, GUARD, GUARD_LOST, guardTeam } from '../../web/sky/echo/rules/guards.js';
import { BY_ID, SPECIES } from '../../web/sky/echo/rules/species.js';
import { movesOf } from '../../web/sky/echo/rules/moves.js';
import { createField } from '../../web/sky/echo/rules/field.js';
import { createCore, applyAnswer, emptyState, THINGS } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
import { texts } from '../../web/sky/texts.js';
import { makeCourse as peak } from '../../web/sky/places/peak.js';

import { makeCourse as park } from '../../web/sky/places/park.js';
import { makeCourse as bellwater } from '../../web/sky/places/bellwater.js';
import { makeCourse as skerry } from '../../web/sky/places/skerry.js';
import { KEEPS } from '../../web/sky/echo/rules/treasures.js';

const LANDS = { castle: castle(), haunt: haunt(), fair: fair(), peak: peak() }, FILE = new URL('../../web/sky/echo/rules/lands.js', import.meta.url);
const n2 = v => +v.toFixed(2), row = o => '    { ' + Object.entries(o).map(([k, v]) => `${k}: ${typeof v === 'string' ? `'${v}'` : n2(v)}`).join(', ') + ' },', list = l => (l.length ? `[\n${l.map(row).join('\n')}\n  ]` : '[]');
const found_ = C => (C.discover ?? []).filter(q => KEEPS.includes(q.kind)).map(({ id, kind, level }) => ({ id, kind, level })), found_row = C => (found_(C).length ? `, DISCOVER: ${list(found_(C))}` : '');
const facts = () => ['// ECHO ISLES: who lives in the lands on the other turtles and what lies there, as plain data, for the server (it cannot load a land itself).',
  '// Written by `node tests/sky/lands.test.mjs --write` from places/: change it there, never here. Every land has a list of its own: who is where',
  '// is worked out per list (wilds.js), so a new home here never changes who you meet on the isles.', 'export const LANDS = {',
  ...Object.entries({ ...LANDS, park: park(), bellwater: bellwater(), skerry: skerry() }).map(([k, C]) => `  ${k}: { HOMES: ${list(C.homes.map(({ id, area, x, y, z, r, slots, kind, busy, herd }) => ({ id, area, x, y, z, r, slots, kind, ...(busy && { busy }), ...(herd && { herd }) })))}, FINDS: ${list(C.finds.map(({ id, area, kind, x, y, z }) => ({ id, area, kind, x, y, z })))}${found_row(C)} },`), '};', ''].join('\n');
if (process.argv.includes('--write')) { writeFileSync(FILE, facts()); console.log('written', FILE.pathname); }

test('the facts for the server are those of the lands', () => { assert.equal(readFileSync(FILE, 'utf8'), facts(), 'run: node tests/sky/lands.test.mjs --write'); });

// Park discoveries are local passport stamps. No new server rewards or changes to the first hundred cats.
test('the park has no server collectibles', () => {
  const C = park();
  for (const list of [C.homes, C.finds, C.cats, C.treasures, [...CATS, ...TREASURES].filter(c => c.area === 'park')]) assert.deepEqual(list, []);
});

// ------------------------------------------------------------ what is hidden there
test('the cats and chests of a land are those of the rules, on the ground, each with a hint; what somebody had stays', () => {
  const t = texts('nl'); for (const [k, C] of Object.entries(LANDS)) {
    assert.deepEqual(C.cats.map(c => c.id), CATS.filter(c => c.area === k).map(c => c.id)); assert.deepEqual(C.treasures.map(c => c.id), TREASURES.filter(c => c.area === k).map(c => c.id)); assert.equal(C.cats.length, 10); assert.equal(C.treasures.length, 2);
    assert.equal(HINTS[k].length, 10); for (const c of C.treasures) assert.ok(CHEST[c.id]); assert.notEqual(t('area.' + k), 'area.' + k); const all = [...C.cats, ...C.treasures]; for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(all[i].x - all[j].x, all[i].z - all[j].z) > 1.1 || Math.abs(all[i].y - all[j].y) > 2, all[i].id);
  }
  assert.equal(CATS.length, 100); const old = { cats: CATS.slice(0, 60).map(c => c.id), treasures: ['t_meadow1'], owned: { wear: ['straw', ...MILESTONES.filter(m => m.n <= 60).map(m => m.gives)], people: ['asami'] } }, r = settle(old); assert.deepEqual(r.cats, old.cats); assert.deepEqual(r.treasures, old.treasures); assert.deepEqual(r.fresh.wear, ['flowers']); assert.deepEqual(found(old), old);
});
test('no place in a land counts as the end of a race: that would hold you still for good', () => { // the fair had its finish at z -30: who took the cat behind the ghost house could not walk any more
  for (const [k, C] of Object.entries(LANDS)) for (const q of [...C.cats, ...C.treasures, ...C.finds, ...C.homes]) { const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.online = true; Object.assign(p, { x: q.x, y: q.y + 0.1, z: q.z, cp: C.checkpoints.length - 1 }); for (let i = 0; i < 6; i++) W.step({ me: { x: 0, z: 0 } }); assert.ok(!p.done, k + ' ' + (q.id || '')); }
});
test('nothing that is hidden stands inside a wall or a building', () => { for (const [k, C] of Object.entries(LANDS)) for (const c of [...C.cats, ...C.treasures]) for (const s of C.near(c.x, c.z)) if (s.kind !== 'land' && s.hx && s.kind !== 'ramp' && !s.yaw) assert.ok(!(Math.abs(s.cx - c.x) < s.hx && Math.abs(s.cz - c.z) < s.hz && c.y + 0.4 < s.cy && c.y + 0.4 > s.cy - (s.h || 0)), `${k} ${c.id} in ${s.name || s.kind}`); });
test('the haunted house: over the mushrooms to the roof of the porch and of the gate, to the cat and the chest there', () => {
  const C = LANDS.haunt, reach = (px, pz, q) => { // drops on a mushroom, a second jump at the top, and steers to q
    const s = C.solids.find(o => o.bounce && Math.hypot(o.x - px, o.z - pz) < 0.1), p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.online = true; Object.assign(p, { x: s.x, y: s.y + 0.9, z: s.z, vy: -1, ground: null }); let up = 0, two = 0, off = 0, jump = false, best = 99;
    for (let i = 0; i < 6 / DT; i++) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, m = up ? Math.min(1, d / 0.8) : 0; if (up && !off) off = i; jump = !!(up && i > off + 20 && (!two && p.vy < 1.5 && (two = i) || i - two < 0.4 / DT)); W.step({ me: { x: dx / d * m, z: dz / d * m, jump } }); if (W.ev.some(e => e.type === 'bounce')) up++; W.ev.length = 0; best = Math.min(best, Math.hypot(d, p.y - q.y)); if (up > 1) break; }
    return best; };
  const chest = C.treasures[0], cat = C.cats[8]; assert.ok(reach(6.7, -4.2, chest) < 1.6, `chest ${reach(6.7, -4.2, chest)}`); assert.ok(reach(-5.4, 20.6, cat) < 1.2, `cat ${reach(-5.4, 20.6, cat)}`);
});

// ------------------------------------------------------------ the guards
const T0 = 1.76e12; function player({ friends = 4, level = 9 } = {}) { const db = memoryDb(), core = createCore(db, undefined, null, { turns: true }), R = rng(5); let n = 0; const P = { db, now: T0, state: emptyState(), async do(action, args = {}, wait = 4000) { P.now += wait; const a = await core.run({ staff: 'me', action, args: { rid: 'lands-' + n++, ...args }, now: P.now, roll: R }); P.state = applyAnswer(P.state, a); return a; },
  async play(guard, how) { const a = await P.do('fight', guard, 30000), F = createField({ seed: a.seed, mine: a.mine, theirs: a.theirs, kind: a.kind, skill: a.skill }); while (!F.done) assert.ok(F.act(how(F)), 'could not be done'); return { a, F, e: await P.do('fightEnd', { fight: a.fight, choices: F.log }, 60000) }; } };
  return P.do('hello').then(() => P.do('start', { species: 'bambas' })).then(async () => { const S = db.S, c = Object.values(S.creatures)[0]; ['bambas', 'vonkel', 'porsela', 'tingel', 'mosso', 'dakko'].slice(0, friends).forEach((species, i) => { const id = i ? 'x' + i : c.id; S.creatures[id] = { ...c, id, species, level }; if (i) S.players.me.party.push(id); }); await P.do('hello'); return P; }); }
const thinks = F => F.advice(), weak = F => { const l = F.choices().filter(c => !c.leave && !c.lantern); return F.need === 'change' ? l[0] : l.find(c => c.move === 'breathe') || l.at(-1); };

test('every guard has a place, words and a team that is right, and a round where the eye stays in the room', () => {
  const here = Object.values(LANDS).flatMap(C => C.guards.filter(g => !g.giant)); assert.deepEqual(here.map(g => g.id).sort(), GUARDS.map(g => g.id).sort()); for (const w of [GUARD_LOST, ...GUARDS.flatMap(g => [g.name, g.before, g.after])]) { assert.equal(w.length, 2); assert.ok(w[0].length < 62); assert.match(w[1], /[\u4e00-\u9fff]/); }
  for (const g of GUARDS) { const C = LANDS[g.land], q = C.guards.find(o => o.id === g.id), r = q.ring; assert.deepEqual(q.name, g.name); for (const [s, stage, level] of g.team) assert.ok(BY_ID[s] && level >= 7 && level <= 14 && (!stage || level >= BY_ID[s].grows.level)); for (const c of guardTeam(g, 9)) assert.ok(movesOf(c).length >= 3); assert.ok(!g.gives.thing || THINGS.includes(g.gives.thing));
    const eye = r.a + 0.38, k = clear(C, r.x, r.y + 1, r.z, r.x - Math.sin(eye) * 5.4, r.y + 2.6, r.z - Math.cos(eye) * 5.4); assert.ok(k > 0.9, `${g.id}: only ${k.toFixed(2)} of the way to the eye is free`); }
});
test('the server decides: won once with a present, lost costs nothing and makes it two levels gentler, and nothing twice', async () => {
  const P = await player({ friends: 3, level: 8 }); await assert.rejects(P.do('fight', { guard: 'nobody' }), { code: 'bad' }); await assert.rejects(P.do('fight', { guard: '__proto__' }), { code: 'bad' });
  const had = JSON.stringify([P.state.bag, P.state.creatures.map(c => [c.id, c.level])]), levels = []; for (let i = 0; i < 4; i++) { const { a, e } = await P.play({ guard: 'cs_dragon' }, weak); levels.push(a.theirs.map(c => c.level)); assert.equal(e.how, 'lost'); assert.equal(e.won, false); assert.equal(e.got, undefined); assert.ok(P.state.creatures.every(c => c.left === undefined), 'everybody is well again'); }
  assert.deepEqual(levels.map(l => l[0]), [11, 9, 7, 5]); assert.ok(levels[3].length < levels[0].length || levels[0].length === 3 && levels[3].length <= 3); assert.equal(JSON.parse(had)[0].lanterns.paper, P.state.bag.lanterns.paper); assert.deepEqual(P.state.guards, {});
  const w = await P.play({ guard: 'cs_dragon' }, thinks); assert.equal(w.e.won, true); assert.equal(w.e.first, true); assert.equal(P.state.guards.cs_dragon.n, 1); assert.equal(P.state.bag.lanterns.gold, GUARD.cs_dragon.gives.lanterns.gold);
  const again = await P.do('fightEnd', { fight: w.a.fight, choices: w.F.log }); assert.equal(again.again, true); assert.equal(P.state.guards.cs_dragon.n, 1); assert.equal(P.state.bag.lanterns.gold, 1);
  const cheat = await P.do('fight', { guard: 'cs_hall' }, 30000); await assert.rejects(P.do('fightEnd', { fight: cheat.fight, choices: [] }), { code: 'bad' }); assert.equal(P.state.guards.cs_hall, undefined); assert.deepEqual(P.state.temples, {}); assert.deepEqual(P.state.roads, ['meadow']);
});
test('the present of a guard is not lost when the phone was locked for a whole shift; who plays him all day gets the small one once a day', async () => {
  const P = await player({ friends: 4, level: 11 }), won = async (id, wait) => { const a = await P.do('fight', { guard: id }, 30000), F = createField({ seed: a.seed, mine: a.mine, theirs: a.theirs, kind: a.kind, skill: a.skill }); while (!F.done) F.act(thinks(F)); assert.ok(F.result.won); return P.do('fightEnd', { fight: a.fight, choices: F.log }, wait); };
  const late = await won('haunt_butler', 9 * 3600e3); assert.equal(late.first, true); assert.equal(P.state.bag.lanterns.jade, 1); let small = 0; for (let i = 0; i < 9; i++) { const g = (await won('haunt_butler', 9 * 60e3)).got || {}; small += g.crystals || 0; assert.ok(!g.dumplings && !g.dishes, 'food never comes from the same fight again'); } assert.ok(small >= 2 && small <= 5, 'small ones: ' + small);
  const a = await P.do('fight', { guard: 'haunt_butler' }, 30000); await assert.rejects(P.do('fightEnd', { fight: a.fight, choices: [{ move: 'x' }] }, 8 * 24 * 3600e3), { code: 'old' });
});
test('what this phone remembers: a story is never pushed out by rare animals that pass by', async () => {
  const { createProfile } = await import('../../web/sky/profile.js'), m = {}, store = { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; let P = createProfile('a', store); P.tell('boat'); for (let i = 0; i < 900; i++) P.tell('rare.moon_3.2.' + i); P.tell('cs.dragon');
  P = createProfile('a', store); assert.ok(P.told('boat') && P.told('cs.dragon') && P.told('rare.moon_3.2.899') && !P.told('rare.moon_3.2.0')); assert.equal(P.who, 'a'); assert.ok(!createProfile('b', store).told('cs.dragon'));
});
test('a save from before the lands gets the new list and keeps everything', async () => { const P = await player(); await P.db.tx('me', async t => { const p = await t.player(); delete p.guards; await t.savePlayer(p); }); const a = await P.do('hello'); assert.deepEqual(a.guards, {}); assert.equal(a.creatures.length, 4); assert.equal((await P.play({ guard: 'cs_hall' }, thinks)).e.won, true); });
test('the balance: friends of 8 to 11 beat the first knight and the butler easily, have to think at the dragon, and never stay stuck', () => {
  const rate = (g, n, lost, how, N = 60) => { let won = 0; for (let i = 0; i < N; i++) { const R = rng(i * 31 + n), l = SPECIES.filter(s => s.rarity !== 'mythic').map(s => [R(), s.id]).sort((a, b) => a[0] - b[0]).slice(0, n), mine = l.map(([, species], k) => { const level = 8 + Math.floor(R() * 4); return { id: 'm' + k, species, stage: level >= BY_ID[species].grows.level ? 1 : 0, level, temper: 'calm', hue: 'plain' }; }), F = createField({ seed: i * 77 + 5, mine, theirs: guardTeam(GUARD[g], lost, n), kind: 'trainer', skill: GUARD[g].skill }); while (!F.done) F.act(how(F, R)); won += F.result.won; } return won / N; };
  const any = (F, R) => { const l = F.choices().filter(c => !c.leave && !c.lantern); return l[Math.floor(R() * l.length)]; };
  assert.ok(rate('cs_hall', 3, 0, thinks) > 0.9); assert.ok(rate('cs_hall', 3, 0, any) > 0.7); assert.ok(rate('haunt_butler', 3, 0, any) > 0.7); assert.ok(rate('cs_throne', 3, 0, thinks) > 0.85);
  const d = [0, 1, 2, 3].map(l => rate('cs_dragon', 4, l, thinks)), r = rate('cs_dragon', 4, 0, any); assert.ok(d[0] > 0.3 && d[0] < 0.75, `dragon ${d}`); assert.ok(r < 0.2, `without thinking ${r}`); assert.ok(d[1] > d[0] && d[2] > 0.8 && d[3] > 0.95, `dragon ${d}`);
});
test('the wild ones of the castle: the server knows them, you can fight them, nobody is caught, and on the isles nothing has changed', async () => {
  const P = await player({ level: 14 }), H = LANDS.castle.homes; await P.do('hello'); P.db.S.players.me.bag.lanterns.gold = 40; const team = JSON.stringify(P.state.creatures.map(c => c.id)); let won = 0; for (let i = 0; i < 12 && won < 3; i++) { const l = wildsAt(P.now + 30000, H).filter(w => !P.state.gone.includes(w.id)); assert.ok(l.length > 3); const w = l[i % l.length], a = await P.do('fight', { wild: w.id }, 30000); assert.equal(a.theirs[0].species, w.species); assert.equal(a.theirs[0].level, w.level);
    const F = createField({ seed: a.seed, mine: a.mine, theirs: a.theirs, kind: 'wild', skill: a.skill }); while (!F.done) F.act(F.advice()); const e = await P.do('fightEnd', { fight: a.fight, choices: F.log }, 40000); await P.do('rest').catch(() => {}); won += e.how === 'beaten' ? 1 : 0; for (const id of [w.id, wildsAt(P.now + 9000, H).find(q => !P.state.gone.includes(q.id)).id]) await assert.rejects(P.do('catch', { wild: id, lantern: 'gold' }), { code: 'gone' }); }
  assert.ok(won > 0, 'none beaten'); await P.do('hello'); assert.equal(P.state.bag.lanterns.gold, 40, 'nothing is taken'); assert.equal(JSON.stringify(P.state.creatures.map(c => c.id)), team); const g = await P.do('gather', { ids: ['cs_f_castle1'] }).catch(e => e); assert.ok(!(g instanceof Error), g?.message);
  const I = isles().homes, one = wildsAt(P.now + 4000, I).find(w => !P.state.gone.includes(w.id)); assert.equal((await P.do('fight', { wild: one.id }, 4000)).theirs[0].species, one.species);
});
// every land you can fly to is known by the server: without its line there, everything that lives or lies in it is refused
test('no land you can fly to is missing', async () => { const { LANDS: ALL } = await import('../../web/sky/courses.js'); const { LANDS: registered } = await import('../../web/sky/echo/rules/lands.js'); assert.deepEqual(ALL.filter(k => k !== 'isles' && !registered[k]), []); });
