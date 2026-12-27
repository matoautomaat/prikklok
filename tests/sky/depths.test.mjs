// The Lantern Deep: the rules (echo/rules/depths.js), the rooms and boons (combat/profile_depths.js) and the service that plays a room again.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import * as D from '../../web/sky/echo/rules/depths.js';
import { chargeStart, needOf, storeOf, usesNow } from '../../web/sky/combat/rt_spells.js';
import { AT, LAYOUTS, bless, courseOf, mapOf, setupOf } from '../../web/sky/combat/profile_depths.js';
import { fightPath, HUNT_VERSION } from '../../web/sky/combat/profile_path.js';
import { createTape } from '../../web/sky/combat/profile_codec.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { KITS } from '../../web/sky/combat/rt_kits.js';

const ticket = (o = {}) => { const run = { seed: 5, base: 5, floor: 1, room: 0, ...o }, room = D.roomAt(run), stats = D.strengthOf({ ...BASE, ...o.stats }, o.boons || [], run.floor); return { version: HUNT_VERSION, map: mapOf(room.layout), stats, hp: o.hp ?? stats.hp, boons: o.boons || [], room }; };
const BASE = { hp: 150, level: 5, attack: 1.2, defence: 0, crit: 0, critDamage: 1.5, attackSpeed: 1, speed: 1, cdr: 0, elemental: 0, resist: 0, leech: 0, staggerResist: 0, family: 'ember', perk: null, shield: 0, mastery: 0, ranks: {}, skills: [1, 8, 15, 16], tricks: [] };
const open = (t, C = courseOf(t.room.layout)) => { const P = fightPath(C, setupOf(t)); bless(P.F, t); return { ...P, C }; };
// somebody who fights fairly well: goes to the nearest one, strikes, and steps aside when a blow comes
export function hand(F) {
  const p = F.player, e = F.enemies.filter(e => e.hp > 0).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!e) return {};
  const d = Math.hypot(e.x - p.x, e.z - p.z), yaw = Math.atan2(e.x - p.x, e.z - p.z), w = F.warnings.some(w => w.progress > .82 && w.progress < .97), side = w ? yaw + 1.7 : yaw;
  return { x: w || d > 1.9 ? Math.sin(side) : 0, z: w || d > 1.9 ? Math.cos(side) : 0, attack: !w && d < 2.8 && F.frame % 6 === 0, dodge: w && F.frame % 3 === 0, skill: !w && F.frame % 90 === 40 ? F.stats.skills[(F.frame / 90 | 0) % F.stats.skills.length] : 0, assist: 1 };
}
export function playRoom(t, act = hand, most = 7199) { const { F, advance } = open(t), tape = createTape(); while (!F.result && F.frame < most) advance(tape.push(act(F))); return { F, tape: tape.encode() }; }

test('rooms: the same seed gives the same room; 3 to 5 of them; a small giant every fifth floor; deeper is harder', () => {
  for (let seed = 1; seed < 40; seed++) for (let floor = 1; floor <= 25; floor++) {
    const n = D.roomsOf(floor); assert.ok(n >= 3 && n <= 5);
    for (let room = 0; room < n; room++) {
      const a = D.roomAt({ seed, base: 10, floor, room }); assert.deepEqual(a, D.roomAt({ seed, base: 10, floor, room }));
      assert.equal(!!a.boss, floor % 5 === 0 && room === n - 1); assert.ok(a.foes.length >= 1 && a.foes.length <= 4); assert.equal(a.boss ? 5 : Math.min(a.layout, 4), a.layout);
      for (const f of a.foes) { assert.ok(a.boss ? D.BOSSES.includes(f.species) : KITS[f.species], f.species); const L = LAYOUTS[a.layout]; assert.ok(Math.abs(f.x) < L.half - 1 && Math.abs(f.z) < L.half - 1); for (const [x, z, r] of L.pillars) assert.ok(Math.hypot(f.x - x, f.z - z) > r + .5, `${f.species} in a pillar of ${a.layout}`); }
    }
  }
  assert.ok(D.levelOf(20, 10) > D.levelOf(5, 10) && D.toughness(20) > D.toughness(5));
  assert.equal(new Set(D.BOSSES.map((_, i) => D.roomAt({ seed: 1, base: 1, floor: 5 * i + 5, room: 2 }).boss)).size, 5);
});

test('boons: about twenty, each with one short line in English and Chinese; three different ones to choose from', () => {
  assert.ok(D.BOONS.length >= 20); assert.equal(new Set(D.BOONS.map(b => b.id)).size, D.BOONS.length);
  for (const b of D.BOONS) { assert.ok(b.name[0] && /[一-鿿]/.test(b.name[1])); assert.ok(b.text[0].length <= 46, b.text[0]); assert.ok(/[一-鿿]/.test(b.text[1])); }
  const all = D.BOONS.flatMap(b => Array(Math.min(b.most, 5)).fill(b.id)).filter(b => b !== 'soup');
  for (let i = 0; i < 200; i++) for (const boons of [[], all.slice(0, i % all.length), all]) { const c = D.choicesOf({ seed: i, floor: 1, room: 0, boons }, i % 2); assert.equal(new Set(c).size, c.length); assert.ok(c.length >= 1 && c.length <= 3); for (const id of c) assert.ok(id === 'soup' || boons.filter(b => b === id).length < D.BOON[id].most); }
  const s = D.strengthOf(BASE, ['edge', 'edge', 'heart', 'hide']); assert.deepEqual([s.attack, s.hp, s.defence], [1.5, 175, .08]);
});

test('the rooms: a floor, closed walls, and nobody is pushed out', () => {
  LAYOUTS.forEach((L, i) => {
    const C = courseOf(i); assert.equal(C.seed, mapOf(i)); assert.ok(L.half <= 11, 'nobody is ever so far away that it goes home');
  });
  const { F, advance } = open(ticket({ floor: 1 })); let far = 0; // run against the door behind you, then a corner
  for (let i = 0; i < 400 && !F.result; i++) { advance({ x: i < 150 ? 0 : 1, z: 1 }); far = Math.max(far, Math.abs(F.player.x - AT.x), Math.abs(F.player.z - AT.z)); }
  assert.ok(far > 7 && far < 8.1, `stays inside: ${far}`); assert.ok(Math.abs(F.player.y - AT.y) < .1);
});

test('boons do what they say while you fight', () => {
  const near = (F, d = 1.4) => { const e = F.enemies[0]; Object.assign(F.player, { x: e.x, z: e.z + d }); return e; };
  { // second step
    const steps = boons => { const { F, advance } = open(ticket({ boons })); let n = 0; for (let i = 0; i < 45; i++) { advance({ x: 1, z: 0, dodge: i === 0 || i === 22 }); n += F.events.filter(e => e.type === 'dodge').length; } return n; };
    assert.equal(steps([]), 1); assert.equal(steps(['twice']), 2);
  }
  { // fire behind you
    const burnt = boons => { const { F, advance } = open(ticket({ boons })), e = near(F, .9), was = e.hp; advance({ x: 0, z: 1, dodge: true }); for (let i = 0; i < 30; i++) { Object.assign(e, { x: F.fields[0]?.x ?? e.x, z: F.fields[0]?.z ?? e.z }); advance({ x: 0, z: 0 }); } return was - e.hp; };
    assert.equal(burnt([]), 0); assert.ok(burnt(['ember']) > 0);
  }
  { const a = open(ticket({ boons: ['paper', 'paper'] })).F.hero; assert.equal(a.shield, 30); }
  { // begin with full lanterns: basic all its uses, medium one, an ultimate half; without the boon as every other fight
    const skills = [1, 39, 8], of = boons => open(ticket({ boons, stats: { skills } })).F, full = of(['lungs']);
    assert.deepEqual(of([]).hero.charge, chargeStart(skills)); assert.deepEqual(skills.map(id => usesNow(full, id)), [storeOf(1), 1, 0]); assert.equal(full.hero.charge[8], needOf(8) / 2);
  }
  { // little life left: harder. The life you came with counts.
    const { F, advance } = open(ticket({ boons: ['last'], hp: 20 })); assert.equal(F.hero.hp, 20); const was = F.stats.attack; advance({ x: 0, z: 0 }); assert.ok(Math.abs(F.stats.attack / was - 1.4) < .01);
  }
  { // who falls bursts, and charges your spells: more than the blows alone
    const { F, advance } = open(ticket({ floor: 9, boons: ['burst', 'gulp'], stats: { attack: 90 } })); const [a, b] = F.enemies; b.x = a.x + 1; b.z = a.z; near(F); for (const id in F.hero.charge) F.hero.charge[id] = 0; let fell = false, hits = 0;
    const was = b.hp; for (let i = 0; i < 200 && !fell; i++) { advance({ x: 0, z: 0, attack: i % 6 === 0, assist: 1 }); fell = F.events.some(e => e.type === 'death'); hits += F.events.filter(e => e.type === 'hit' && e.from === F.player).length; } assert.ok(fell); assert.ok(F.hero.charge[1] >= 4 + Math.min(hits, 1), `${F.hero.charge[1]} after ${hits}`); assert.ok(b.hp < was);
  }
});

test('no boon speaks of breath any more, and rooms are won with spells that charge by striking', () => {
  for (const b of D.BOONS) assert.doesNotMatch([...b.name, ...b.text].join(' '), /breath|lungs|灵息/i, b.id);
  for (const seed of [2, 3, 4]) for (const room of [0, 1, 2]) { let cast = 0; const { F } = playRoom(ticket({ seed, room, stats: { skills: [1, 38, 23] } }), F => { cast += F.events.filter(e => e.type === 'cast').length; return hand(F); }); assert.equal(F.result, 'win'); if (room) assert.ok(cast > 0, 'at least one spell was full in a room'); }
});

test('a room played again gives the same end, life and all, also with every boon', () => {
  const all = D.BOONS.map(b => b.id); let wins = 0;
  for (const [floor, boons, seed] of [[1, [], 3], [4, ['edge', 'ember', 'twice'], 4], [9, all, 5], [5, ['edge', 'edge', 'heart'], 6]]) {
    const t = ticket({ floor, room: floor === 5 ? 2 : 0, seed, boons, stats: { attack: 2.6, hp: 400 } }), { F, tape } = playRoom(t), t0 = performance.now(), r = serverEngine.endRoom(JSON.parse(JSON.stringify(t)), tape, Infinity);
    assert.deepEqual([r.result, r.hp, r.tick], [F.result, F.hero.hp, F.frame]); wins += F.result === 'win'; console.log(`  floor ${floor}: ${F.result} in ${(F.frame / 60).toFixed(0)} s, played again in ${(performance.now() - t0).toFixed(0)} ms, ${tape.length} signs`);
  }
  assert.ok(wins >= 3);
});

test('a room refuses every spell that is not in your set, 64 and 65 too; an order for your companion is no spell', () => {
  const room = skill => { const tape = createTape(); tape.push({ skill }); return serverEngine.endRoom(ticket({ stats: { skills: [1, 38, 23] } }), tape.encode(), Infinity).tick; };
  for (const id of [8, 60, 61, 64, 65]) assert.throws(() => room(id), undefined, id + ''); for (const id of [1, 62, 63]) assert.equal(room(id), 1);
});

const strong = p => { p.hero = { ...heroOf(p), level: 30, xp: 0 }; };
async function world(seed = 9, change) {
  const roll = rng(seed), db = memoryDb(), core = createCore(db, undefined, async () => serverEngine); let now = Date.UTC(2026, 0, 5), n = 0;
  const call = (action, args = {}) => core.run({ staff: 'me', action, args: { rid: 'r' + ++n + '-000000', ...args }, now, roll });
  await call('start', { species: 'bambas' }); await call('hero', { enter: true });
  if (change) await db.tx('me', async t => { const p = await t.player(); change(p); await t.savePlayer(p); });
  return { call, wait: ms => { now += ms; }, player: () => db.tx('me', t => t.player()) };
}
async function fight(w, act) {
  const s = await w.player(), run = s.depths.run, room = D.roomAt(run), a = await w.call('deep', { op: 'room', version: HUNT_VERSION, map: mapOf(room.layout) });
  const F = playRoom({ ...a.setup, room, hp: (await w.player()).depths.run.fight.hp }, act); w.wait(130000); return { a, ...F, end: () => w.call('huntEnd', { hunt: a.hunt, tape: F.tape }) };
}

test('a whole floor at the service: paid per room, a boon after each, life goes along, best depth, a fixed gift once', async () => {
  const w = await world(9, strong); await w.call('deep', { op: 'open' }); let p = await w.player(); const dust = p.hero.dust; assert.equal(p.depths.run.floor, 1);
  for (let floor = 1; floor <= 3; floor++) for (let room = 0; room < D.roomsOf(floor); room++) {
    await assert.rejects(w.call('deep', { op: 'boon', id: 'edge' }), /gone/);
    const f = await fight(w); assert.equal(f.F.result, 'win'); const out = await f.end(); assert.ok(out.won); assert.equal(out.got.dust, D.worthOf({ floor, level: 1 }).dust);
    p = await w.player(); assert.equal(p.depths.run.pick.length, 3); assert.equal(!!out.done, room === D.roomsOf(floor) - 1); assert.equal(!!out.gift, floor === 3 && !!out.done);
    await assert.rejects(w.call('deep', { op: 'room', version: HUNT_VERSION, map: mapOf(0) }), /bad/); // first choose
    await assert.rejects(w.call('deep', { op: 'boon', id: D.BOONS.find(b => !p.depths.run.pick.includes(b.id)).id }), /bad/);
    await assert.rejects(f.end(), /gone/); // a room is paid once
    await w.call('deep', { op: 'boon', id: p.depths.run.pick[0] });
  }
  p = await w.player(); assert.equal(p.depths.best, 3); assert.deepEqual(p.depths.gifts, [3]); assert.ok(p.hero.dust > dust); assert.equal(p.depths.run.boons.length, 10); assert.deepEqual([p.depths.run.floor, p.depths.run.room], [4, 0]);
  // put down and picked up a month later
  w.wait(30 * 864e5); const a = await w.call('deep', { op: 'open' }); assert.equal(a.depths.run.floor, 4); assert.equal(a.depths.run.fight, undefined, 'the ticket stays at the service');
});

test('losing ends the run and takes nothing; walking out of a room leaves it as it was', async () => {
  const w = await world(); await w.call('deep', { op: 'open' }); const p0 = await w.player();
  const a = await w.call('deep', { op: 'room', version: HUNT_VERSION, map: mapOf(D.roomAt(p0.depths.run).layout) }); const left = await w.call('huntEnd', { hunt: a.hunt, retreat: true }); assert.equal(left.how, 'left');
  assert.equal((await w.call('deep', { op: 'room', version: HUNT_VERSION, map: mapOf(D.roomAt(p0.depths.run).layout) })).hunt, a.hunt, 'the same room, the same ticket');
  await w.call('deep', { op: 'stop' }); await w.call('deep', { op: 'open' });
  const weak = await world(3, p => { p.depths = { best: 4, rooms: 12, gifts: [3], run: { id: 'x', seed: 11, base: 40, floor: 30, room: 0, hp: 5, boons: ['edge'], pick: null, got: { dust: 8, crystals: 2, rooms: 2 }, fight: null } }; }), was = await weak.player();
  const f = await fight(weak, () => ({})); assert.equal(f.F.result, 'lose'); const out = await f.end(); assert.equal(out.won, false); assert.equal(out.end.dust, 8);
  const p = await weak.player(); assert.equal(p.depths.run, null); assert.equal(p.depths.best, 4); assert.deepEqual(p.bag, was.bag); assert.equal(p.hero.dust, was.hero.dust); assert.equal(p.hero.xp, was.hero.xp);
});

test('nobody can send what did not happen', async () => {
  const w = await world(9, strong); await w.call('deep', { op: 'open' }); const f = await fight(w);
  await assert.rejects(w.call('huntEnd', { hunt: 'deep-nope', tape: f.tape }), /gone/); await assert.rejects(w.call('huntEnd', { hunt: f.a.hunt, tape: 'AAAA' }));
  await assert.rejects(w.call('deep', { op: 'room', version: 'other', map: mapOf(0) }), /old/); await assert.rejects(w.call('deep', { op: 'room', version: HUNT_VERSION, map: 5 }), /old/); await assert.rejects(w.call('deep', { op: 'fly' }), /bad/);
  const quick = await world(9, strong); await quick.call('deep', { op: 'open' }); const run = (await quick.player()).depths.run, room = D.roomAt(run), a = await quick.call('deep', { op: 'room', version: HUNT_VERSION, map: mapOf(room.layout) });
  await assert.rejects(quick.call('huntEnd', { hunt: a.hunt, tape: f.tape }), 'faster than the clock');
});

test('an old save opens, and the old cards stay in it', async () => {
  const w = await world(9, p => { delete p.depths; p.cards = { any: 'thing' }; }), a = await w.call('hello'); assert.deepEqual(a.depths, D.newDepths()); assert.deepEqual((await w.player()).cards, { any: 'thing' });
});
