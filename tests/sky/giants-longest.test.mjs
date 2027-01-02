// How long the service needs to play the longest fight there can be (stepsOf: five minutes) again, for all thirteen giants in every act.
// Measured on the service's own copy of the rules (supabase/functions/echo). Its limit is two seconds; this test asks for one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { reached } from '../../web/sky/combat/rt_evade.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { GIANT_STEPS, stepsOf } from '../../web/sky/combat/rules.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { serverEngine as engine } from '../../supabase/functions/echo/sky/combat/profile_server.js';

const LAND = { uninvited: 'haunt', bellhart: 'bellwater', croaker: 'bellwater', plough: 'bellwater', skerrok: 'skerry', sivarre: 'skerry' }, courses = {};
const course = async land => { if (!courses[land]) { courses[land] = (await import(`../../web/sky/places/${land}.js`)).makeCourse(); courses[land].late?.(); } return courses[land]; };

for (const id of ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle', 'bellhart', 'croaker', 'plough', 'skerrok', 'sivarre', 'empress', 'ashyoke', 'uninvited']) test(id + ': five minutes in every act cost the service less than a second', async () => {
  const land = LAND[id] || 'peak', C = await course(land), g = C.guards.find(q => q.id === id), spot = lairSpot(g), db = memoryDb(), core = createCore(db, undefined, async () => engine); let n = 0, now = 1760000000000, state = emptyState();
  const run = async (action, args = {}) => { now += 50; const out = await core.run({ staff: 'me', action, args: { rid: 'long-' + ++n, ...args }, now, roll: .1 }); state = applyAnswer(state, out); return out; };
  await run('start', { species: 'porsela' }); await run('hero', { enter: true });
  await db.tx('me', async q => { const o = await q.player(); o.hero.level = 30; o.giants ||= {}; for (const k of ['nian', 'krakel', 'diepbek', 'donderwiek']) o.giants[k] = { n: 1, at: 1, lost: 0 }; await q.savePlayer(o); });
  await run('lair', { id }); const a = await run('hunt', { ready: true, land, version: HUNT_VERSION, map: C.seed, ids: [id] });
  const d = Math.hypot(g.stand.x - spot.x, g.stand.z - spot.z), k = Math.min(1, 7 / d), said = [];
  for (const [act, part, herd] of [[1, 1], [2, .54], [3, .19], ...(id === 'ashyoke' ? [[2, .5, true]] : [])]) { // herd: nobody touches his guards, so all three walk with him to the end: the dearest fight there is
    const setup = { ...a.setup, stats: { ...a.setup.stats, level: 60 /* W31: above every giant, an ability of one above you takes a share of your life, however much that is */, maxHP: 1e7, max: 1e7, health: 1e7, hp: 1e7, attack: .001 }, animals: [{ ...a.setup.animals[0], max: 40000, hp: Math.round(40000 * part) }] }; let tape;
    const player = Object.assign(newRunner('me'), { x: spot.x + (g.stand.x - spot.x) * k, y: g.stand.y, z: spot.z + (g.stand.z - spot.z) * k, yaw: g.stand.yaw, ground: true });
    const e = beginOpen({ do: async (_, q) => { tape = q.tape; return {}; } }, { C, player, ticket: { hunt: a.hunt, at: a.at, setup }, animals: [{ id, ...spot }], at: a.at }), all = stepsOf(e.F);
    for (let i = 0; i < all - 1 && !e.F.result; i++) { const p = e.F.player, q = e.F.primary, far = Math.hypot(q.x - p.x, q.z - p.z), out = Math.hypot(p.x - spot.x, p.z - spot.z) > 7, to = out ? Math.atan2(spot.x - p.x, spot.z - p.z) : Math.atan2(q.x - p.x, q.z - p.z) + (far > 5 ? .2 : 1.7) /* round it, and never far from the middle of its ground */, go = Number.isFinite(e.F.floor(p.x + Math.sin(to), p.z + Math.cos(to), p.y)); e.advance({ x: go ? Math.sin(to) : 0, z: go ? Math.cos(to) : 0, attack: !herd && i % 20 === 0, dodge: id === 'ashyoke' && e.F.warnings.some(s => { const left = s.at - (s.source?.cue?.t ?? 0); return !s.lies && !s.done && s.range > .2 && left < .2 && left > -.05 && reached(s, p, .3); }) /* WRATH: his specials take a share of any life, so this one rolls away from what would hit it, or it would lie down long before the five minutes are over */ }); }
    await e.finish(); let least = Infinity, r; // three times: other work on this machine only makes it longer, never shorter
    for (let t = 0; t < 3; t++) { const c = process.cpuUsage(); r = await engine.open({ ...setup, land }, e.open, tape, all); const u = process.cpuUsage(c); least = Math.min(least, (u.user + u.system) / 1000); }
    said.push(`act ${e.F.primary.phase}${herd ? ' with his herd' : ''}: ${Math.round(least)} ms for ${Math.round(r.tick / 60)} s`); if (herd) assert.equal(e.F.enemies.filter(q => q.hp > 0).length, 4); assert.ok(r.tick >= all - 1, JSON.stringify([act, r.tick, r.result])); assert.equal(all, GIANT_STEPS); assert.ok(least < 1000, `${least} ms`);
  }
  console.log(id, 'REPLAY', said.join(', '));
});
