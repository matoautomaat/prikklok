// The five giants in real time, in their own lair and without a start screen: ticket, beginning, the same outcome on the service, the same
// saved record as turn by turn, every trophy once, and how long the service needs for the longest fight there can be.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { GIANTS, GIANT, NEAR } from '../../web/sky/echo/rules/giants.js';
import { makeCourse } from '../../web/sky/places/peak.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { AGAIN, createLair, inItsPlace, SIGN, NOTICE } from '../../web/sky/combat/lair.js';
import { serverEngine as engine } from '../../web/sky/combat/profile_server.js';
import { stepsOf } from '../../web/sky/combat/rules.js';
import { load } from './tools/hunt-giants.mjs';
import { MOST } from '../../web/sky/combat/rt_beat.js';
import { ACTS } from '../../web/sky/combat/rt_peril.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { OPEN_GIANTS } from '../../supabase/functions/echo/server.js';

const C = makeCourse(), R = await load(); C.late();
const code = c => e => e.code === c, guard = id => C.guards.find(g => g.id === id);
const at = (g, away = 0) => { // on the line from the giant to where you come in
  const s = lairSpot(g), d = Math.hypot(g.stand.x - s.x, g.stand.z - s.z), k = away ? away / d : 1;
  return Object.assign(newRunner('me'), { x: s.x + (g.stand.x - s.x) * k, y: g.stand.y, z: s.z + (g.stand.z - s.z) * k, yaw: g.stand.yaw, ground: true });
};
async function account({ level = 45 /* about as high as the giants of the mountain */, bosses = undefined } = {}) {
  const db = memoryDb(), core = createCore(db, undefined, async () => ({ ...engine, bosses })); let n = 0;
  const s = { t: 1760000000000, state: emptyState(), db, async do(action, args = {}) {
    s.t += action === 'huntEnd' ? 181000 : 50; s.last = JSON.parse(JSON.stringify({ rid: 'giant-' + ++n, ...args }));
    const out = await core.run({ staff: 'me', action, args: s.last, now: s.t, roll: .1 }); s.state = applyAnswer(s.state, out); return out;
  } };
  await s.do('start', { species: 'porsela' }); await s.do('hero', { enter: true });
  await db.tx('me', async q => { const o = await q.player(); o.hero.level = level; await q.savePlayer(o); });
  return s;
}
const ask = (s, id) => s.do('hunt', { ready: true, land: 'peak', version: HUNT_VERSION, map: C.seed, ids: [id] });
async function begin(s, id, away) {
  await s.do('lair', { id }); const a = await ask(s, id), g = guard(id);
  return beginOpen(s, { C, player: at(g, away), ticket: { hunt: a.hunt, at: a.at, setup: a.setup }, animals: [{ id, ...lairSpot(g) }], at: s.t });
}
const four = (s, id) => id === 'holle' && s.db.tx('me', async q => { const o = await q.player(); for (const k of ['nian', 'krakel', 'diepbek', 'donderwiek']) o.giants[k] = { n: 1, at: 1, lost: 0 }; await q.savePlayer(o); }); // Holle only wakes after the other four
// A simple program, not a person: walks up, steps aside for what comes, and cuts.
function play(d, { fight = true } = {}) {
  for (let i = 0; i < 11000 && !d.F.result; i++) {
    const { player: p, primary: e, warnings, hero } = d.F, to = Math.atan2(e.x - p.x, e.z - p.z), soon = fight && !hero.dodgeCd && warnings.some(w => w.progress > .86 && !w.started);
    const way = soon ? to + Math.PI / 2 : to, go = fight && (soon || Math.hypot(p.x - e.x, p.z - e.z) > 2.9) && Number.isFinite(d.F.floor(p.x + Math.sin(way), p.z + Math.cos(way), p.y));
    d.advance({ x: go ? Math.sin(way) : 0, z: go ? Math.cos(way) : 0, dodge: soon, move: way, attack: fight && i % 14 === 0 });
  }
  return d.F;
}

// a turning star needs somebody who walks along with its gap: the good player of the tool
const win = (d, id) => MOST[id] ? (R.fight(id, 'good', { given: d, seed: 3 }), d.F) : play(d);
test('only who stands in the lair gets a ticket, Holle waits for the other four, and the list of the service decides', async () => {
  const s = await account({ bosses: ['donderwiek', 'holle'] });
  await assert.rejects(ask(s, 'donderwiek'), code('far'));
  await s.do('lair', { id: 'nian' }); await assert.rejects(ask(s, 'donderwiek'), code('far')); await assert.rejects(ask(s, 'nian'), code('asleep'));
  await s.do('lair', { id: 'holle' }); await assert.rejects(ask(s, 'holle'), code('asleep'));
  await s.do('lair', { id: 'donderwiek' }); const a = await ask(s, 'donderwiek');
  assert.ok(a.ready && a.setup.animals.length === 1 && a.setup.animals[0].boss === 'donderwiek' && a.setup.animals[0].level === GIANT.donderwiek.level);
  await assert.rejects(s.do('hunt', { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids: ['donderwiek'] }), code('bad'));
  await assert.rejects(s.do('hunt', { ready: true, land: 'peak', version: HUNT_VERSION, map: C.seed, ids: ['donderwiek', 'nian'] }), code('bad'));
  s.t += NEAR + 1; await assert.rejects(ask(s, 'donderwiek'), code('far'));
});

for (const { id } of GIANTS.filter(g => OPEN_GIANTS.includes(g.id))) {
  test(id + ': begins at once from where you stand, the service sees the same fight, and its trophy comes once', async () => {
    const s = await account({ level: GIANT[id].level + 6 }); // a giant in three acts asks more than this program can at 30 (the owner's wish, 26-12-2026); how hard it is for people: tests/sky/tools/hunt-giants.mjs
    await four(s, id);
    const d = await begin(s, id, 9); assert.equal(d.F.primary.boss, id); assert.equal(d.F.enemies.length, 1);
    const F = win(d, id); assert.equal(F.result, 'win', JSON.stringify([F.frame, F.primary.hp, F.hero.hp, F.primary.phase]));
    const a = await d.finish(), sent = s.last;
    assert.ok(a.won && a.first && a.got.thing === GIANT[id].gives.thing, JSON.stringify(a)); assert.equal(s.state.giants[id].n, 1); assert.equal(a.hero.bosses[id], 1); assert.ok(a.loot);
    const again = await s.do('huntEnd', { ...sent, rid: 'once-more' }); assert.ok(again.again); assert.equal(s.state.giants[id].n, 1); assert.equal(s.state.hero.bosses[id], 1);
    const e = await begin(s, id, 9); win(e, id); assert.equal(e.F.result, 'win'); const b = await e.finish();
    assert.ok(b.won && !b.first && !b.got?.thing); assert.equal(s.state.giants[id].n, 2);
  });
  test(id + ': losing takes nothing, counts, and gives a hint after a few times; walking away sends nothing', async () => {
    const s = await account({ level: 1 }); await four(s, id);
    let hint; const bag = JSON.stringify(s.state.bag);
    for (let i = 1; i <= 3; i++) { const d = await begin(s, id, 6); play(d, { fight: false }); assert.equal(d.F.result, 'lose', JSON.stringify([d.F.frame, d.F.hero.hp])); const a = await d.finish(); assert.ok(!a.won && !a.got && !a.loot); assert.equal(s.state.giants[id].lost, i); hint = a.hint; }
    assert.ok(hint); assert.equal(JSON.stringify(s.state.bag), bag); assert.ok(!s.state.giants[id].n);
  });
  test(id + ': a made-up beginning, a made-up win and a stranger in the lair are refused', async () => {
    const s = await account(); await four(s, id); const d = await begin(s, id, 9); for (let i = 0; i < 200; i++) d.advance({ attack: true });
    const open = d.open; await assert.rejects(d.finish(), code('bad')); const { tape } = s.last; // nobody fell yet
    for (const o of [{ ...open, animals: [{ ...open.animals[0], x: open.animals[0].x + 9 }] }, { ...open, animals: [open.animals[0], { ...open.animals[0], id: 'echo' }] }, { ...open, at: open.at + 9e6 }, { ...open, animals: [{ ...open.animals[0], id: 'nian2' }] }]) await assert.rejects(s.do('huntEnd', { hunt: d.hunt, open: o, tape }));
    assert.ok(!s.state.giants[id]?.n);
  });
  test(id + ': the longest fight there can be costs the service less than a second', async () => {
    const s = await account(); await s.do('lair', { id }); await four(s, id);
    const { setup, hunt, at: when } = await ask(s, id); setup.stats = { ...setup.stats, maxHP: 1e7, max: 1e7, health: 1e7, hp: 1e7, attack: .02 };
    let worst = 0; const g = guard(id);
    for (const part of [1, 2, 3]) {
      const life = { 1: 1, 2: .69, 3: .34 }[part]; setup.animals[0].hp = undefined; const strong = { ...setup, animals: [{ ...setup.animals[0], max: 4000, hp: 4000 * life }] };
      const d = beginOpen(s, { C, player: at(g, 7), ticket: { hunt, at: when, setup: strong }, animals: [{ id, ...lairSpot(g) }], at: when }); let tape; d.F.hero.hp = d.F.hero.max;
      const rec = { do: async (_, a) => { tape = a.tape; return {}; } }, e = beginOpen(rec, { C, player: at(g, 7), ticket: { hunt, at: when, setup: strong }, animals: [{ id, ...lairSpot(g) }], at: when });
      const all = stepsOf(e.F); for (let i = 0; i < all - 1 && !e.F.result; i++) { const p = e.F.player, q = e.F.primary, spot = lairSpot(g), out = Math.hypot(p.x - spot.x, p.z - spot.z) > 9 /* a giant walks all the time (rt_unbowed.js): round it, but back to the middle in time */, a = out ? Math.atan2(spot.x - p.x, spot.z - p.z) : Math.atan2(q.x - p.x, q.z - p.z) + (Math.hypot(q.x - p.x, q.z - p.z) > 6 ? .3 : 1.6), ok = Number.isFinite(e.F.floor(p.x + Math.sin(a), p.z + Math.cos(a), p.y)); e.advance({ x: ok ? Math.sin(a) : 0, z: ok ? Math.cos(a) : 0, attack: i % 20 === 0 }); }
      await e.finish(); let least = Infinity, r; // three times: other work on this machine only makes it longer, never shorter
      for (let k = 0; k < 3; k++) { const c = process.cpuUsage(); r = await engine.open({ ...strong, land: 'peak' }, e.open, tape, all); const u = process.cpuUsage(c); least = Math.min(least, (u.user + u.system) / 1000); }
      assert.ok(r.tick >= all - 1, JSON.stringify([part, r.tick, r.result, e.F.hero.hp])); worst = Math.max(worst, least);
    }
    console.log(id, 'longest fight', Math.round(worst), 'ms'); assert.ok(worst < 1000, worst + ' ms');
  });
}

test('it sees you when you come near and gives a clear sign first; one that bowed or is far too strong leaves the first blow to you', () => {
  const g = guard('donderwiek'), p = at(g), said = []; let bows = false, level = GIANT.donderwiek.level - 3, has = true, no = '';
  const L = { body: () => ({}), bowed: () => bows, heard: () => true, awake: () => true, notice: () => said.push('notice'), calm: () => said.push('calm') };
  const lair = createLair({ C, p, land: () => L, tickets: { why: () => no, get: () => has ? {} : null, want() {} }, hero: () => ({ level }), sees: () => true, reach: () => 2.75, clock: () => 0 });
  const go = d => Object.assign(p, at(g, d)), run = s => { let r = null; for (let i = 0; i < s * 60 && !r; i++) r = lair.update(1 / 60, true); return r; };
  go(NOTICE + 1); assert.equal(run(3), null); assert.deepEqual(said, []);
  go(NOTICE - 1); assert.equal(run(SIGN - .1), null); assert.deepEqual(said, ['notice']); assert.equal(run(.3).g.id, 'donderwiek');
  lair.rest(0); go(7); run(.2); go(16); assert.equal(run(2), null); assert.equal(said.at(-1), 'calm'); // walked away in time
  lair.rest(3); go(7); assert.equal(run(2.8), null); assert.ok(run(3)); lair.rest(0); // after losing you get a breath
  bows = true; assert.equal(run(3), null); assert.equal(lair.mood('donderwiek'), 'yellow'); assert.ok(lair.hand()); bows = false;
  level = 5; assert.equal(run(3), null); assert.equal(lair.hand(), null); go(4); assert.ok(lair.hand()); level = GIANT.donderwiek.level - 3; go(7);
  has = false; assert.equal(run(3), null); has = true; no = 'asleep'; assert.equal(lair.mood('donderwiek'), null); assert.equal(lair.hand(), null);
});

test('a beaten one does not fight again at once: ten minutes of peace, except beside a friend who fights it', () => {
  const g = guard('donderwiek'), p = at(g, 4), B = {}; let friend = false;
  const L = { body: () => (friend ? null : B), lent: () => (friend ? B : null), bowed: () => false, heard: () => true, awake: () => true, notice() {}, calm() {} };
  const lair = createLair({ C, p, land: () => L, tickets: { why: () => '', get: () => ({}), want() {} }, hero: () => ({ level: GIANT.donderwiek.level - 3 }), sees: () => true, reach: () => 2.75, clock: () => 0 });
  const run = s => { let r = null; for (let i = 0; i < s * 10 && !r; i++) r = lair.update(.1, true); return r; };
  assert.ok(lair.hand()); lair.won('donderwiek'); assert.equal(lair.hand(), null); assert.equal(run(AGAIN - 5), null); assert.equal(lair.hand(), null);
  friend = true; assert.ok(lair.hand(), 'beside a friend you may always join in'); friend = false; assert.ok(run(10), 'and then it is there again');
});

test('won again: whoever stands where the giant lies down is set a few steps back, whoever stands clear stays', () => {
  for (const g of C.guards) {
    const on = k => ({ x: g.x + (g.stand.x - g.x) * k, z: g.z + (g.stand.z - g.z) * k });
    assert.equal(inItsPlace(g, on(0)), true, g.id); assert.equal(inItsPlace(g, on(.5)), true, g.id);
    assert.equal(inItsPlace(g, g.stand), false, g.id); assert.equal(inItsPlace(g, on(1.5)), false, g.id);
  }
});
