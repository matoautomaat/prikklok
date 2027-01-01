// Pearl Croaker, the frog of the Pearl Marsh: its throat, its beads, the blow that makes it swallow one, its rest on the bank, the ticket and what it leaves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { GIANTS, GIANT } from '../../web/sky/echo/rules/giants.js';
import { makeCourse, RAIL, ROAD } from '../../web/sky/places/bellwater.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { serverEngine as engine } from '../../web/sky/combat/profile_server.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { OPEN_GIANTS } from '../../supabase/functions/echo/server.js';
import { BEAD, BEADS, GULPS, REST, SLACK } from '../../web/sky/combat/rt_croaker.js';
import { human } from './bellhart_people.mjs';
import { load } from './tools/hunt-giants.mjs';

const R = await load();

const id = 'croaker', C = makeCourse(), g = C.guards.find(q => q.id === id), code = c => e => e.code === c, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
async function account(level = 9) {
  const db = memoryDb(), core = createCore(db, undefined, async () => ({ ...engine })); let n = 0;
  const s = { t: 1760000000000, state: emptyState(), async do(action, args = {}) {
    s.t += action === 'huntEnd' ? 241000 : 50; s.last = JSON.parse(JSON.stringify({ rid: 'toad-' + ++n, ...args }));
    const out = await core.run({ staff: 'me', action, args: s.last, now: s.t, roll: s.roll ?? .1 }); s.state = applyAnswer(s.state, out); return out;
  } };
  await s.do('start', { species: 'porsela' }); await s.do('hero', { enter: true });
  await db.tx('me', async q => { const o = await q.player(); o.hero.level = level; await q.savePlayer(o); }); return s;
}
const ask = (s, land = 'bellwater') => s.do('hunt', { ready: true, land, version: HUNT_VERSION, map: C.seed, ids: [id] });
async function begin(s, from = g.stand) {
  await s.do('lair', { id }); const a = await ask(s); s.setup = a.setup;
  return beginOpen(s, { C, player: Object.assign(newRunner('me'), { x: from.x, y: C.ground(from.x, from.z), z: from.z, yaw: g.stand.yaw, ground: true }), ticket: { hunt: a.hunt, at: a.at, setup: a.setup }, animals: [{ id, ...lairSpot(g) }], at: s.t });
}
// n steps of standing still or walking (go: a yaw, or a function of the fight)
const run = (d, n, go, see = () => {}, more = {}) => { for (let i = 0; i < n && !d.F.result; i++) { const y = typeof go === 'function' ? go(d.F) : go; d.advance({ x: y == null ? 0 : Math.sin(y), z: y == null ? 0 : Math.cos(y), ...more }); d.F.hero.hp = d.F.hero.max; if (see(d.F) === false) return; } };

test('it is a small hunt of the land, no part of the five, and only the player fights', async () => {
  assert.ok(!GIANTS.some(q => q.id === id)); assert.equal(GIANT[id].level, 12) /* the giants stand higher since 26-12 (GIANT in echo/rules/giants.js) */; assert.ok(OPEN_GIANTS.includes(id));
  const s = await account(); await assert.rejects(ask(s), code('far')); await s.do('lair', { id }); await assert.rejects(ask(s, 'peak'), code('bad')); assert.deepEqual((await ask(s)).setup.companions || [], []);
});
test('it sits clear of the rail, and the road goes round it: it never begins with somebody who only walks past', () => {
  assert.ok(Math.abs(g.x - RAIL.x) > 4.5); for (let i = 1; i < ROAD.length; i++) for (let k = 0; k <= 10; k++) { const [a, b] = [ROAD[i - 1], ROAD[i]], q = { x: a[0] + (b[0] - a[0]) * k / 10, z: a[1] + (b[1] - a[1]) * k / 10 }; assert.ok(flat(q, g) > g.begins + 1, JSON.stringify(q)); }
});
test('three beads, each to where you were at that moment: who walks on is not hit, who stands still is', async () => {
  for (const walks of [false, true]) {
    const d = await begin(await account()), T = { spit: 0, hit: 0, landed: 0, swell: 0, at: [] }; let k = 1;
    const go = F => { const p = F.player, e = F.primary, y = Math.atan2(p.x - e.x, p.z - e.z); if (!Number.isFinite(F.floor(p.x + Math.sin(y + 1.57 * k) * 2, p.z + Math.cos(y + 1.57 * k) * 2, p.y))) k = -k; return walks ? y + (flat(p, e) > 6 ? 1.75 : 1.35) * k : null; };
    run(d, 3600, go, F => { const c = F.primary.cue; for (const v of F.events) { if (v.type === 'spit') { T.spit++; assert.ok(flat(v.shape, F.player) < .2); assert.ok(v.shape.at >= BEAD.least); T.at.push(F.t); } if (v.type === 'impact' && v.shape.bead) T.landed++; if (v.type === 'hurt' && v.shape?.bead) T.hit++; if (v.type === 'hurt') assert.notEqual(v.shape?.source?.cue?.id === 'beads' && v.shape.range < .2, true, 'the swelling itself hurts nobody'); } if (c?.id === 'beads') T.swell++; });
    assert.ok(T.spit >= 6 && T.swell > 60, JSON.stringify(T)); assert.ok(T.landed >= T.spit - BEADS); if (walks) assert.equal(T.hit, 0); else assert.ok(T.hit > 1);
    const gaps = T.at.slice(1).map((t, i) => t - T.at[i]).filter(q => q < 1); assert.ok(gaps.length && gaps.every(q => Math.abs(q - BEAD.every) < .03));
  }
});
test('a heavy blow while it swells: it swallows one bead, no more, and its throat hangs slack after the last', async () => {
  const d = await begin(await account(8)); let n = 0, gulped = 0, volley = null; const seen = [], slack = [];
  human(d, { seed: 3, tap: 20, see(F) { const e = F.primary; F.hero.hp = F.hero.max; for (const v of F.events) { if (v.type === 'gulp') gulped++; if (v.type === 'spit') n++; if (v.type === 'phase') { n = gulped = 0; volley = null; } } if (e.spit && !volley) volley = {}; if (!e.spit && volley) { seen.push([n, gulped]); slack.push(e.weak); n = gulped = 0; volley = null; } } });
  assert.ok(seen.length > 2, JSON.stringify(seen)); for (const [a, b] of seen) { assert.ok(b <= GULPS); assert.equal(a + b, BEADS, JSON.stringify(seen)); } assert.ok(seen.some(q => q[1] === 1)); assert.ok(slack.every(q => q >= .85) && slack.some(q => q > SLACK - .05), JSON.stringify(slack));
});
test('after its leap it lies still for two seconds, also when it hit you', async () => {
  const d = await begin(await account()); let n = 0, was = null; run(d, 5400, null, F => { const e = F.primary; if (e.cue?.id === 'pondfall') was = e.cue; else if (was) { if (!e.string) { n++; assert.ok(e.weak > REST - .05 && e.open > REST - .05, JSON.stringify([e.weak, e.open])); } was = null; } });
  assert.ok(n > 0);
});
test('it stays with its pool: who only stands there and dodges is not driven off its ground', async () => {
  for (const every of [0, 90]) { const d = await begin(await account()); let far = 0; run(d, 5400, null, F => { far = Math.max(far, flat(F.primary, g)); if (every && F.frame % every === 0) { const y = Math.atan2(F.player.x - g.x, F.player.z - g.z) + (F.frame % 180 < 90 ? 1.7 : -1.7); d.advance({ x: Math.sin(y), z: Math.cos(y), dodge: true, move: y }); } }); assert.notEqual(d.F.result, 'escape', every + ' ' + d.F.frame / 60); assert.ok(far < 12, far); }
});
test('a win counts once, with its wet pearl every time; the service plays the same fight', async () => {
  const s = await account(), before = s.state.hero.dust || 0; let d, F, i = 0; do { d = await begin(s); F = d.F; R.fight(id, 'good', { seed: ++i, given: d }); if (F.result !== 'win') await d.finish(); } while (F.result !== 'win' && i < 8); assert.equal(F.result, 'win'); const a = await d.finish(), sent = s.last;
  assert.ok(a.won && a.first, JSON.stringify(a)); assert.equal(a.core, GIANT[id].core); assert.ok(!a.trophy); assert.equal(s.state.giants[id].n, 1); assert.ok(s.state.hero.dust >= before + a.core);
  const dust = s.state.hero.dust; assert.ok((await s.do('huntEnd', { ...sent, rid: 'again-1' })).again); assert.equal(s.state.hero.dust, dust); assert.equal(s.state.giants[id].n, 1);
});
test('who runs away is let go: no win, no loss', async () => {
  const s = await account(), d = await begin(s); for (let i = 0; i < 1500 && !d.F.result; i++) { const p = d.F.player, y = p.z < 21 ? .1 : 1.45; d.advance({ x: Math.sin(y), z: Math.cos(y) }); d.F.hero.hp = d.F.hero.max; }
  assert.equal(d.F.result, 'escape');
});
// 26-12-2026, the owner: harder. Before that day an ordinary and a slow player had to win 3 of 4 between 25 and 90 s; now a fight in three acts, about 60 % at its own level (giants-target.test.mjs).
test('who is some levels above it is no worse off, and nobody needs longer than the service allows', () => {
  const share = above => { let w = 0; for (let seed = 1; seed <= 20; seed++) { const r = R.fight(id, 'normal', { seed, above, live: true }); assert.ok(r.seconds < 180, r.seconds + ' s'); if (r.result === 'win') w++; } return w / 20; };
  const own = share(0), more = share(10); assert.ok(own >= .3, 'its own level ' + own); assert.ok(more >= .5 && more >= own - .1, 'ten higher ' + more); // measured with 40 each: 53 and 68 %
});
test('its longest fight stays cheap for the service', async () => {
  const s = await account(); await s.do('lair', { id }); const a = await ask(s), setup = { ...a.setup, stats: { ...a.setup.stats, maxHP: 1e7, max: 1e7, health: 1e7, hp: 1e7, level: 60, attack: .0005 /* W31: your blows are normal now, also far below his level: with .02 he fell before the end */ } }; let sent;
  const e = beginOpen({ do: async (_, q) => { sent = q.tape; return {}; } }, { C, player: Object.assign(newRunner('me'), { x: g.stand.x, y: g.stand.y, z: g.stand.z, yaw: 0, ground: true }), ticket: { hunt: a.hunt, at: a.at, setup }, animals: [{ id, ...lairSpot(g) }], at: a.at });
  for (let i = 0; i < 7199 && !e.F.result; i++) { const p = e.F.player, far = flat(p, g) > 7, y = Math.atan2(g.x - p.x, g.z - p.z); e.advance({ x: far ? Math.sin(y) : 0, z: far ? Math.cos(y) : 0 }); } await e.finish(); let least = 1e9, r; for (let k = 0; k < 3; k++) { const c = process.cpuUsage(); r = await engine.open({ ...setup, land: 'bellwater' }, e.open, sent, 7200); const u = process.cpuUsage(c); least = Math.min(least, (u.user + u.system) / 1000); }
  assert.ok(r.tick >= 7199); assert.ok(least < 1000, least + ' ms');
});
