// THE HUNDRED WICKS at the service: a run that waits, halls played again, what they pay, the record, and what never pays.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
import { serverEngine } from '../../web/sky/combat/profile_server.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { HUNT_PART } from '../../web/sky/echo/rules/hunt.js';
import { OLD, PRIZES, TRIES, depthOf, worthOf } from '../../web/sky/echo/rules/wicks_run.js';
import { playHall } from '../sky/tools/wicks-robot.mjs';

const V = { version: HUNT_VERSION }, choose = (w, F) => F.frame % w.cards.length;
async function world(seed = 5) {
  const roll = rng(seed), db = memoryDb(), core = createCore(db, undefined, async () => serverEngine); let now = Date.UTC(2026, 0, 5), n = 0;
  const call = (action, args = {}) => core.run({ staff: 'me', action, args: { rid: 'w' + ++n + '-000000', ...args }, now, roll });
  await call('start', { species: 'vonkel' }); await call('hero', { enter: true });
  return { call, wait: ms => { now += ms; }, saved: () => db.tx('me', t => t.player()) };
}
const send = async (w, hunt, { tape, picks }) => { let r, part = 0; for (; (part + 1) * HUNT_PART < tape.length; part++) await w.call('huntEnd', { hunt, picks, part, more: true, tape: tape.slice(part * HUNT_PART, (part + 1) * HUNT_PART) }); r = await w.call('huntEnd', { hunt, picks, part, tape: tape.slice(part * HUNT_PART) }); return r; };
async function hall(w, o = {}) { const a = await w.call('wicks', { op: 'hall', ...V }); if (!a.hunt) return a; const g = playHall(a.ticket.run, { choose, ...o }); w.wait(g.F.t * 1000 + 2000); return { a, g, r: await send(w, a.hunt, g) }; }

test('a run at the service: every hall pays its fixed worth, and the run goes on as the rules say', async () => {
  const w = await world(); let p = (await w.call('wicks', { op: 'open', ...V })).wicks; assert.deepEqual([p.run.stage, p.run.hall, p.run.level], [1, 1, 1]);
  let last, won = 0; for (let i = 0; i < 4; i++) {
    const was = (await w.saved()), at = was.wicks.run, h = await hall(w); last = h; assert.equal(h.r.how, h.g.F.result); if (!h.r.won) break; won++;
    const now = (await w.saved()), g = worthOf(at), prize = h.r.prize?.dust || 0; assert.equal(h.r.heroXP, g.xp); assert.equal(h.r.got.dust, g.dust); assert.equal(now.hero.dust - was.hero.dust, g.dust + prize); assert.equal(now.wicks.run.fight, null); assert.equal(now.wicks.best.depth, won);
    assert.equal(depthOf(now.wicks.run), won);
  }
  assert.ok(won > 0); if (won === 4) { assert.deepEqual(last.r.prize, { stage: 1, ...PRIZES[1] }); assert.deepEqual((await w.saved()).wicks.prizes, [1]); }
  assert.ok(JSON.stringify((await w.saved()).wicks).length < 2048, 'a small saved form');
});
test('the ticket stays at the service, and the run waits for months', async () => {
  const w = await world(); await w.call('wicks', { op: 'open', ...V }); await w.call('wicks', { op: 'hall', ...V }); w.wait(60 * 864e5);
  const a = await w.call('wicks', { op: 'open', ...V }); assert.equal(a.wicks.run.fight, undefined); assert.equal(a.wicks.run.hall, 1);
});
test('falling ends the run and takes nothing that was won', async () => {
  const w = await world(); await w.call('wicks', { op: 'open', ...V }); await hall(w); const was = (await w.saved());
  const { r } = await hall(w, { act: () => ({}) }); assert.equal(r.how, 'lose');
  const now = (await w.saved()); assert.equal(now.wicks.run, null); assert.equal(now.hero.dust, was.hero.dust); assert.equal(now.wicks.best.depth, 1); assert.equal(r.end.depth, 1); assert.ok(r.end.kills > 0);
});
test('leaving and beginning again pays nothing and ends after a few times', async () => {
  const w = await world(); await w.call('wicks', { op: 'open', ...V }); const was = (await w.saved()); let a = await w.call('wicks', { op: 'hall', ...V });
  for (let i = 0; i < TRIES; i++) { const r = await w.call('huntEnd', { hunt: a.hunt, retreat: true }); assert.deepEqual([r.won, r.how], [false, 'left']); w.wait(1000); const b = await w.call('wicks', { op: 'hall', ...V }); assert.notEqual(b.hunt, a.hunt); assert.deepEqual(b.ticket.run, a.ticket.run, 'the very same hall'); a = b; }
  const end = await w.call('wicks', { op: 'hall', ...V }); assert.ok(end.end && !end.hunt); assert.equal((await w.saved()).wicks.run, null); assert.equal((await w.saved()).hero.dust, was.hero.dust); assert.equal(end.end.record, false);
});
test('what is not played does not count: another choice, too fast, twice, an old ticket, an old page', async () => {
  const w = await world(); await assert.rejects(w.call('wicks', { op: 'hall', ...V }), /gone/); await assert.rejects(w.call('wicks', { op: 'open', version: 'other' }), /old/); await w.call('wicks', { op: 'open', ...V }); await assert.rejects(w.call('wicks', { op: 'fly', ...V }), /bad/);
  const was = (await w.saved()), a = await w.call('wicks', { op: 'hall', ...V }), g = playHall(a.ticket.run, { choose });
  const fast = await send(w, a.hunt, g); assert.equal(fast.won, false); assert.equal((await w.saved()).hero.dust, was.hero.dust, 'a hall of half a minute in no time');
  await assert.rejects(send(w, a.hunt, g), /gone/); w.wait(1000); const b = await w.call('wicks', { op: 'hall', ...V }); w.wait(g.F.t * 1000 + 2000);
  const bad = await send(w, b.hunt, { tape: g.tape, picks: g.picks + '0' }); assert.equal(bad.how, 'again'); assert.deepEqual((await w.saved()).wicks.run.gifts, was.wicks.run.gifts); assert.equal((await w.saved()).wicks.run.hall, 1);
  w.wait(1000); const c = await w.call('wicks', { op: 'hall', ...V }); w.wait(g.F.t * 1000 + 2000); const good = await send(w, c.hunt, g); assert.equal(good.won, g.F.result === 'win'); await assert.rejects(send(w, c.hunt, g), /gone/, 'paid once');
});
test('the real character and its charges know nothing of the run', async () => {
  const w = await world(); await w.call('wicks', { op: 'open', ...V }); const was = (await w.saved()); await hall(w); const now = (await w.saved()); assert.deepEqual(now.charge, was.charge); for (const k of ['skills', 'gear', 'worn', 'equipped']) assert.deepEqual(now.hero[k], was.hero[k]);
});
test('an open run of the Lantern Deep closes once with its dust, and its record and gifts stay', async () => {
  const w = await world(); await w.call('deep', { op: 'open' }); await w.call('wicks', { op: 'open', version: 'other' }).catch(() => {}); assert.ok((await w.saved()).depths.run, 'a refused question closes nothing');
  const was = await w.saved(), a = await w.call('wicks', { op: 'open', ...V }), now = await w.saved(); assert.deepEqual(a.before, { floor: was.depths.best, dust: OLD }); assert.equal(now.depths.run, null); assert.equal(now.hero.dust, was.hero.dust + OLD); assert.deepEqual([now.depths.best, now.depths.gifts, now.depths.rooms], [was.depths.best, was.depths.gifts, was.depths.rooms]);
  await w.call('deep', { op: 'open' }); const b = await w.call('wicks', { op: 'open', ...V }), then = await w.saved(); assert.equal(b.before, undefined); assert.equal(then.hero.dust, now.hero.dust, 'never twice'); assert.ok(then.depths.run, 'an old page keeps what it has');
  const n = await world(); assert.equal((await n.call('wicks', { op: 'open', ...V })).before, undefined, 'who was never there hears nothing');
});
