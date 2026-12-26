// The four lords of the demon castle, as people meet them: on the ground of the castle itself and with the list of giants the live service uses.
// (tests/echo/keep.test.mjs plays them on a flat floor with every giant open; so nobody saw that they were missing in that list.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { GIANT } from '../../web/sky/echo/rules/giants.js';
import { COURTS } from '../../web/sky/echo/rules/keep_places.js';
import '../../web/sky/combat/rt_keep.js';
import { makeCourse } from '../../web/sky/places/castle.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { stepsOf } from '../../web/sky/combat/rules.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { OPEN_GIANTS, verifiedHunts } from '../../supabase/functions/echo/server.js';

const C = makeCourse(); C.late?.();
async function account(level) {
  const db = memoryDb(), core = createCore(db, undefined, verifiedHunts); let n = 0;
  const s = { t: 1760000000000, state: emptyState(), async do(action, args = {}) {
    s.t += action === 'huntEnd' ? 260000 : 50; s.last = JSON.parse(JSON.stringify({ rid: 'lord-' + ++n, ...args }));
    const out = await core.run({ staff: 'me', action, args: s.last, now: s.t, roll: .1 }); s.state = applyAnswer(s.state, out); return out;
  } };
  await s.do('start', { species: 'porsela' }); await s.do('hero', { enter: true });
  await db.tx('me', async q => { const o = await q.player(); o.hero.level = level; await q.savePlayer(o); }); return s;
}
const at = g => Object.assign(newRunner('me'), { ...g.stand, ground: true }), guard = id => C.guards.find(g => g.id === id);
async function ticket(s, id) { await s.do('lair', { id }); return s.do('hunt', { ready: true, land: 'castle', version: HUNT_VERSION, map: C.seed, ids: [id] }); }
const open = (s, id, a, when = s.t) => beginOpen(s, { C, player: at(guard(id)), ticket: { hunt: a.hunt, at: a.at, setup: a.setup }, animals: [{ id, ...lairSpot(guard(id)) }], at: when });
const press = (F, i) => { const p = F.player, e = F.primary, yaw = Math.atan2(e.x - p.x, e.z - p.z), go = Math.hypot(e.x - p.x, e.z - p.z) > 2.4; return { x: go ? Math.sin(yaw) : 0, z: go ? Math.cos(yaw) : 0, aim: yaw, attack: i % 9 === 0, dodge: i % 52 === 0 }; };

test('every giant that stands somewhere is in the list of the live service', () => { for (const id of Object.keys(GIANT)) assert.ok(OPEN_GIANTS.includes(id), id); });
for (const { id } of COURTS) {
  test(id + ': the live service gives a ticket, the win counts and is paid once', async () => {
    const s = await account(60), a = await ticket(s, id); assert.ok(a.ready); assert.equal(a.setup.animals[0].boss, id);
    a.setup.stats = { ...a.setup.stats }; const d = open(s, id, a); for (let i = 0; i < 14000 && !d.F.result; i++) d.advance(press(d.F, i));
    assert.ok(d.F.result === 'win' || d.F.result === 'lose', String(d.F.result)); const out = await d.finish(), sent = s.last; assert.equal(!!out.won, d.F.result === 'win');
    if (out.won) { assert.equal(s.state.giants[id].n, 1); const again = await s.do('huntEnd', { ...sent, rid: 'once-more' }); assert.ok(again.again); assert.equal(s.state.giants[id].n, 1); }
    console.log(id, d.F.result, Math.round(d.F.t), 's');
  });
  test(id + ': the longest fight there can be costs the service less than a second', async () => {
    const s = await account(60), a = await ticket(s, id), engine = await verifiedHunts(); let worst = 0; const told = [];
    for (const attack of [.0001, .12, .5]) { // hardly a scratch: the first act all the time; stronger: also the later acts
      const setup = { ...a.setup, stats: { ...a.setup.stats, maxHP: 1e7, max: 1e7, health: 1e7, hp: 1e7, attack } }; let tape;
      const e = open({ do: async (_, x) => { tape = x.tape; return {}; } }, id, { ...a, setup }, s.t), all = stepsOf(e.F); e.F.hero.hp = e.F.hero.max;
      let i = 0; for (; i < all - 1 && !e.F.result; i++) e.advance(press(e.F, i));
      await e.finish(); let least = Infinity, r;
      for (let k = 0; k < 2; k++) { const c = process.cpuUsage(); r = await engine.open({ ...setup, land: 'castle' }, e.open, tape, all); const u = process.cpuUsage(c); least = Math.min(least, (u.user + u.system) / 1000); }
      assert.ok(r.tick >= i, JSON.stringify([r.tick, i])); worst = Math.max(worst, least); told.push(`${Math.round(i / 60)} s to ${Math.round(100 * Math.max(0, e.F.primary.hp) / e.F.primary.max)}%`);
    }
    console.log(id, 'longest', Math.round(worst), 'ms', told.join(', ')); assert.ok(worst < 1000, worst + ' ms');
  });
}

test('a giant has one level: the place where it lives says the same as the list of giants', async () => {
  const { GIANT } = await import('../../web/sky/echo/rules/giants.js');
  for (const k of ['peak', 'bellwater', 'skerry', 'castle']) for (const g of (await import(`../../web/sky/places/${k}.js`)).makeCourse().guards.filter(q => q.giant)) assert.equal(g.team[0][1], GIANT[g.id].level, g.id);
});
