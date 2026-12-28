// The REAL way, for every land: wildsAt() -> the ticket of the service -> placeOpen -> a fight. What makes a wild animal ask more of you has to be on there,
// and off in a room of Lantern Deep and in the Hundred Wicks. (Until 26-12-2026 it was off for every real animal, and no test saw it: they all made their own animals.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { LANDS } from '../../web/sky/echo/rules/lands.js';
import { heroOf, statsOf } from '../../web/sky/echo/rules/hero.js';
import { aloneStats } from '../../web/sky/echo/rules/hunt.js';
import { partOf } from '../../web/sky/echo/rules/mood.js';
import { roomAt } from '../../web/sky/echo/rules/depths.js';
import { newRun } from '../../web/sky/echo/rules/wicks.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { moor } from '../../web/sky/places/wharf.js';
import { GIANT } from '../../web/sky/echo/rules/giants.js';
import { ACTS } from '../../web/sky/combat/rt_peril.js';
import { LIFE } from '../../web/sky/combat/rt_rhythm.js';
import { lairSpot, placeOpen } from '../../web/sky/combat/profile_open.js';
import { fightPath } from '../../web/sky/combat/profile_path.js';
import { beginCombat, beginOpen } from '../../web/sky/combat/profile_record.js';
import * as deep from '../../web/sky/combat/profile_depths.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { theirs } from '../../web/sky/combat/rt_gap.js';
import { FLINCH } from '../../web/sky/combat/rt_flinch.js';
import { HARDER, weightOf } from '../../web/sky/combat/rt_beat.js';
import { enemy } from '../../web/sky/combat/rt_threats.js';
import { KEEN, behind, forceOn, keen, mostOn } from '../../web/sky/combat/rt_keen.js';
import { stepsOf } from '../../web/sky/combat/rules.js';
import { playHall } from './tools/wicks-robot.mjs';

const T0 = 1760000000000, copy = o => JSON.parse(JSON.stringify(o)), lands = ['isles', ...Object.keys(LANDS).filter(k => LANDS[k].HOMES?.length)], made = {};
const course = async land => made[land] ||= (async () => { const C = (await import(`../../web/sky/places/${land}.js`)).makeCourse(); moor(C); C.late?.(); return C; })();
// Somewhere near its home where you both can stand.
function near(C, w, use) {
  const h = C.homes.find(q => q.id === w.home);
  for (let i = 0; i < 16; i++) {
    const a = i * .8, d = i < 8 ? 3 : 2, x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d, me = { x, y: floorAt(C, x, z, h.y + 1), z, yaw: a + Math.PI }, it = { id: w.id, species: w.species, x: h.x, y: h.y, z: h.z, yaw: 0 };
    if (Number.isFinite(me.y)) try { return use(me, it); } catch (e) { if (!['bad', 'far'].includes(e.code)) throw e; }
  }
  return null;
}
// All of it, on an animal as it stands in a running fight.
function on(F, e, say) {
  assert.equal(e.life, undefined, say); assert.ok(keen(F, e)?.k > 0, say + ' KEEN'); assert.ok(mostOn(F, e) < F.hero.max, say);
  const hp = F.hero.hp; F.hero.hp = F.hero.max * .3; assert.ok(behind(F, e) > 0, say + ' EASE'); assert.ok(forceOn(F, e) < (F.hero.hp = hp, forceOn(F, e)), say + ' EASE helps');
  const deeper = { ...e, life: 1 }, own = weightOf(F, e) / forceOn(F, e) / KEEN.mild(e, F.stats.level) /* FORCE: a little less hard, on top of the rest */, there = weightOf(F, deeper) / forceOn(F, deeper);
  if (e.level > HARDER.from) assert.ok(own > there + .001, `${say} HARDER.wild ${own} ${there}`);
  if (e.level > 14 && !e.lives) { const raw = { species: e.species, level: e.level, ...(e.pack ? { pack: e.pack } : {}) }; assert.equal(e.max, enemy(raw, 0).max, say); assert.ok(e.max > enemy({ ...raw, life: 1 }, 0).max, say + ' HIGH'); }
}
async function world(level) {
  const G = { now: T0, db: memoryDb() }, core = createCore(G.db, undefined, async () => serverEngine); let n = 0;
  G.do = async (action, args = {}) => { G.now += 300; return copy(await core.run({ staff: 'me', action, args: copy({ rid: 'live-' + ++n, ...args }), now: G.now, roll: () => .4 })); };
  await G.do('start', { species: 'porsela' }); await G.do('hero', { enter: true }); G.db.S.players.me.hero = Object.assign(heroOf({}), { level, wins: 9 }); return G;
}
function play(d) {
  const { F } = d;
  for (let i = 0; i < 6000 && !F.result; i++) { const e = F.primary, x = e.x - F.player.x, z = e.z - F.player.z, m = Math.hypot(x, z) || 1, far = m > 1.9; d.step({ attack: i % 14 === 0, x: far ? x / m : 0, z: far ? z / m : 0, dodge: i % 90 === 60 }); }
}

for (const land of lands) test(`${land}: every animal that lives there, in a fight on its own ground`, async () => {
  const C = await course(land), seen = new Set(); let n = 0, visits = 0, high = 0;
  for (const at of [T0, T0 + 4e6]) for (const w of wildsAt(at, C.homes)) {
    if (w.level < 3 || seen.has(w.species + w.level)) continue; visits += Number.isFinite(w.life);
    const stats = aloneStats(statsOf({ ...heroOf({}), level: w.level }));
    const F = near(C, w, (me, it) => { const s = placeOpen(C, { animals: [{ ...w, capturable: false }], stats, land }, { at, start: me, animals: [it] }); return fightPath(C, { version: HUNT_VERSION, map: C.seed, seed: 7, stats, companions: [], ...s }).F; });
    if (!F) continue; seen.add(w.species + w.level); n++; high += w.level > 14; on(F, F.primary, `${land} ${w.species} ${w.level}`);
  }
  assert.ok(n >= 6, `${land}: ${n} fights`); assert.ok(visits >= n, 'the land does give its animals a life'); if (['peak', 'haunt'].includes(land)) assert.ok(high > 3, `${land}: ${high} above 14`);
});

// Phone and service: the same animals, the same end to the last number; alone, beside a friend, and the older question that puts them down on the service (spawn).
for (const land of lands) test(`${land}: the service plays it again with the same rules`, async () => {
  const C = await course(land), list = wildsAt(T0 + 900, C.homes).filter(w => w.level > 8 || land === 'isles' && w.level > 4).sort((a, b) => b.level - a.level); let done = 0;
  for (const way of ['open', 'along', 'spawn']) {
    let ok = false;
    for (const w of list) {
      const G = await world(way === 'along' ? w.level + 1 : w.level), ask = { land, version: HUNT_VERSION, map: C.seed }; let d = null, ticket = null;
      if (way === 'spawn') { for (let i = 0; i < 8 && !d; i++) { const h = C.homes.find(q => q.id === w.home), a = i * .8, x = h.x + Math.sin(a) * 3, z = h.z + Math.cos(a) * 3, y = floorAt(C, x, z, h.y + 1); if (!Number.isFinite(y)) continue;
        d = await beginCombat(G, { C, W: null, land, player: Object.assign(newRunner('me'), { x, y, z, yaw: 0 }), enemies: [{ id: w.id, species: w.species, x: h.x, y: h.y, z: h.z, yaw: 0 }] }).catch(e => { if (!['bad', 'far'].includes(e.code)) throw e; return null; }); } }
      else {
        const a = await G.do('hunt', { ready: true, ...ask, ids: [w.id] }); ticket = a.setup; assert.ok(Number.isFinite(ticket.animals[0].life), 'the ticket still says which visit it is');
        d = near(C, w, (me, it) => beginOpen(G, { C, player: Object.assign(newRunner('me'), me, { ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: [it], at: G.now, along: way === 'along' }));
      }
      if (!d) continue;
      const { F } = d, e = F.primary, say = `${land} ${way} ${w.species} ${w.level}`; on(F, e, say); if (way === 'along') { assert.equal(e.level, partOf(w.level + 1, w.level)); assert.equal(e.lives, w.level); }
      const saved = structuredClone(G.db.S.players.me); let sent = null; const real = G.do; G.do = async (action, args) => { if (action === 'huntEnd') sent = copy(args); return real(action, args); };
      play(d); G.now += F.frame * 17 + 500; if (!F.result) continue; const out = await d.finish();
      assert.equal(!!out.won, F.result === 'win', say); if (ticket) { const r = await serverEngine.open({ ...ticket, charge: {} }, sent.open, sent.tape, 7200); assert.deepEqual([r.tick, r.result, r.left], [F.frame, F.result, F.primary.hp / F.primary.max], say); } assert.ok(saved);
      ok = true; done++; break;
    }
    assert.ok(ok, `${land} ${way}: nobody could be fought`);
  }
  assert.equal(done, 3);
});

test('a room of Lantern Deep keeps its own measure', () => {
  for (const floor of [3, 9, 17]) {
    const room = roomAt({ seed: 5, base: 20, floor, room: 0 }), stats = { ...aloneStats({ attack: 1, hp: 900, speed: 1, level: 20, skills: [], defence: 0, resist: 0, crit: 0, critDamage: 1.5, cdr: 0, attackSpeed: 1, elemental: 0 }) }, t = { version: HUNT_VERSION, map: deep.mapOf(room.layout), stats, room, boons: [], hp: 900 };
    const { F } = fightPath(deep.courseOf(room.layout), deep.setupOf(t)); assert.ok(F.enemies.length);
    for (const e of F.enemies) { assert.ok(e.life > 0); assert.equal(keen(F, e), null); assert.equal(forceOn(F, e), 1); assert.equal(behind(F, e), 0); assert.equal(mostOn(F, e), Infinity); const wild = { ...e, life: undefined }; if (e.level > 8) assert.ok(weightOf(F, e) < weightOf(F, wild) / forceOn(F, wild) / KEEN.mild(wild, F.stats.level) / theirs(F, wild)); }
  }
});
test('and so do the Hundred Wicks', () => {
  let n = 0; playHall(newRun(3), { look: F => { for (const e of F.enemies) { n++; assert.ok(e.demon); assert.equal(keen(F, e), null); assert.equal(forceOn(F, e), 1); assert.equal(weightOf(F, e), e.bared > 0 ? FLINCH.mild : 1); assert.equal(mostOn(F, e), Infinity); } assert.ok(!F.leaving, 'nobody walks out of a hall'); } }); assert.ok(n > 100);
});
test('a giant in its lair: every harder rule of its own is on, and the rules of small animals are not', async () => {
  let n = 0;
  for (const land of lands) { const C = await course(land); for (const g of (C.guards || []).filter(q => q.giant && GIANT[q.id])) {
    const { family, level } = GIANT[g.id], stats = aloneStats(statsOf({ ...heroOf({}), level })), k = HARDER.giant[g.id] || 1, A = ACTS[g.id];
    const lead = { id: g.id, boss: g.id, home: g.id, species: g.id, family, level, stage: 1, temper: 'brave', capturable: false }; // giantFor in echo/rules/hunt.js
    const s = placeOpen(C, { animals: [lead], stats, land }, { at: T0, start: { x: g.stand.x, y: g.stand.y, z: g.stand.z, yaw: 0 }, animals: [{ id: g.id, ...lairSpot(g) }] });
    const { F } = fightPath(C, { version: HUNT_VERSION, map: C.seed, seed: 7, stats, companions: [], ...s }), e = F.primary; n++;
    assert.equal(e.life, undefined, g.id); assert.equal(keen(F, e), null); for (const p of [1, 2, 3]) assert.equal(weightOf(F, { ...e, phase: p }), Array.isArray(k) ? k[p - 1] : k, g.id);
    const small = enemy({ ...lead, life: 1 }, 0).max; assert.ok(Math.abs(e.max / small - (A?.life || 1) * (LIFE[g.id] || 1)) < .01, `${g.id}: ${e.max} of ${small}`); if (A) { assert.equal(!!e.yard, !!A.yard, g.id); assert.ok(stepsOf(F) > stepsOf({ primary: { ...e, life: 1 } }), g.id + ' may last long'); }
  } }
  assert.ok(n >= 7, n + ' giants');
});
