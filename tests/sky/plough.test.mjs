// Maple Plough, the boar of the maple grove: the line it draws and then runs, the roots that stop it, its second line, the ticket and what it leaves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { GIANTS, GIANT } from '../../web/sky/echo/rules/giants.js';
import { makeCourse, OUTER, ROAD, ROOTS } from '../../web/sky/places/bellwater.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { serverEngine as engine } from '../../web/sky/combat/profile_server.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { OPEN_GIANTS } from '../../supabase/functions/echo/server.js';
import { HANG, KEEPS } from '../../web/sky/combat/rt_plough.js';
import { PEOPLE, human } from './bellhart_people.mjs';

const id = 'plough', C = makeCourse(), g = C.guards.find(q => q.id === id), code = c => e => e.code === c, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
async function account(level = 12) {
  const db = memoryDb(), core = createCore(db, undefined, async () => ({ ...engine })); let n = 0;
  const s = { t: 1760000000000, state: emptyState(), async do(action, args = {}) {
    s.t += action === 'huntEnd' ? 121000 : 50; s.last = JSON.parse(JSON.stringify({ rid: 'boar-' + ++n, ...args }));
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
  assert.ok(!GIANTS.some(q => q.id === id)); assert.equal(GIANT[id].level, 12); assert.ok(OPEN_GIANTS.includes(id));
  const s = await account(); await assert.rejects(ask(s), code('far')); await s.do('lair', { id }); await assert.rejects(ask(s, 'peak'), code('bad')); assert.deepEqual((await ask(s)).setup.companions || [], []);
});
test('who keeps to the road through the grove, or to the outer road, is left alone; no root lies on either', () => {
  for (const L of [ROAD, OUTER]) for (let i = 1; i < L.length; i++) for (let k = 0; k <= 10; k++) { const [a, b] = [L[i - 1], L[i]], q = { x: a[0] + (b[0] - a[0]) * k / 10, z: a[1] + (b[1] - a[1]) * k / 10 }; assert.ok(flat(q, g) > g.begins + .8, JSON.stringify(q)); for (const [x, z, r] of ROOTS) assert.ok(flat(q, { x, z }) > r + 1, JSON.stringify([q, x, z])); }
});
test('the line stands still early, it runs exactly there, and it stays on its own ground', async () => {
  const d = await begin(await account()); let line = null, n = 0, far = 0;
  run(d, 5400, null, F => { const e = F.primary, c = e.cue, m = c?.marks?.[0]; far = Math.max(far, flat(e, g));
    if (c?.id !== 'furrow') { line = null; return; } if (c.t > c.duration * .6 && c.t < c.duration && !line) { line = { yaw: m.yaw, x: e.x, z: e.z }; n++; }
    if (line) { assert.ok(Math.abs(c.yaw - line.yaw) < 1e-9, 'it does not turn any more'); const x = e.x - line.x, z = e.z - line.z, side = Math.abs(x * Math.cos(line.yaw) - z * Math.sin(line.yaw)); assert.ok(side < .2, 'it stays on its line: ' + side); } });
  assert.ok(n > 2, n); assert.ok(far < KEEPS + 2.5, far);
});
test('who stands before a root and steps aside: it hangs there for 1.4 seconds with its side open, and it never hangs in nothing', async () => {
  let stuck = 0, best = 0;
  for (const seed of [1, 2, 3]) { const d = await begin(await account()); human(d, { seed, see(F) { const e = F.primary; F.hero.hp = F.hero.max; for (const v of F.events) if (v.type === 'stuck') {
    stuck++; assert.equal(v.time, HANG); assert.ok(e.weak > HANG - .05 && e.open > HANG - .05, JSON.stringify([e.weak, e.open])); best = Math.max(best, e.weak);
    const q = { x: e.x + Math.sin(e.yaw) * .9, z: e.z + Math.cos(e.yaw) * .9 }, wood = C.solids.some(s => (s.name === 'root' || s.name === 'tree' || s.kind === 'cyl') && flat(q, s) < s.r + 1); assert.ok(wood, 'nothing there: ' + JSON.stringify(q)); } } }); }
  assert.ok(stuck >= 3, stuck);
});
test('a root hides nobody: it sees you over it, so no fight ends because of one', async () => {
  const d = await begin(await account()), F = d.F, y = 0; for (const [x, z, r] of ROOTS) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, p = { x: x + Math.sin(a) * (r + .8), y, z: z + Math.cos(a) * (r + .8) }, q = { x: x - Math.sin(a) * (r + .8), y, z: z - Math.cos(a) * (r + .8) }; assert.ok(F.visible(p, q), JSON.stringify([x, z, i])); }
});
test('from half its life on it draws a second line before it turns to look for you', async () => {
  const count = async part => { const d = await begin(await account()); let two = 0, was = null; run(d, 4200, null, F => { const e = F.primary; if (part > 1 && F.frame === 2) e.hp = e.max * .4; if (e.string && e.string !== was) { was = e.string; if (e.string.steps.filter(q => JSON.stringify(q).includes('furrow')).length > 1) two++; } }); return two; };
  assert.equal(await count(1), 0); assert.ok(await count(2) > 0);
});
test('a win counts once, with its tusk of dust every time; the service plays the same fight', async () => {
  const s = await account(), before = s.state.hero.dust || 0, d = await begin(s), F = human(d, { seed: 2 }); assert.equal(F.result, 'win'); const a = await d.finish(), sent = s.last;
  assert.ok(a.won && a.first, JSON.stringify(a)); assert.equal(a.core, GIANT[id].core); assert.ok(!a.trophy); assert.equal(s.state.giants[id].n, 1); assert.ok(s.state.hero.dust >= before + a.core);
  const dust = s.state.hero.dust; assert.ok((await s.do('huntEnd', { ...sent, rid: 'again-1' })).again); assert.equal(s.state.hero.dust, dust); assert.equal(s.state.giants[id].n, 1);
});
test('who runs away is let go: no win, no loss', async () => {
  const s = await account(), d = await begin(s); for (let i = 0; i < 1800 && !d.F.result; i++) { const p = d.F.player, y = Math.atan2(16 - p.x, 5 - p.z); d.advance({ x: Math.sin(y), z: Math.cos(y) }); d.F.hero.hp = d.F.hero.max; }
  assert.equal(d.F.result, 'escape');
});
// 40 seeds, not 4: any change of rounding moves the luck. Before the skill tree came in a slow player won 28, 32 and 37 of 40, an ordinary one all.
test('an ordinary player of about its level wins well within the time, a slow one too', async () => {
  for (const level of [10, 12, 15]) for (const who of ['normal', 'slow']) { let won = 0; for (let seed = 1; seed <= 40; seed++) { const F = human(await begin(await account(level)), { ...PEOPLE[who], seed }); if (F.result === 'win') { won++; assert.ok(F.frame < 100 * 60 && F.frame > 30 * 60, who + ' ' + F.frame / 60); } } assert.ok(won >= (who === 'normal' ? 39 : 27), `${level} ${who} ${won}/40`); }
});
test('its longest fight stays cheap for the service', async () => {
  const s = await account(); await s.do('lair', { id }); const a = await ask(s), setup = { ...a.setup, stats: { ...a.setup.stats, maxHP: 1e7, max: 1e7, health: 1e7, hp: 1e7, attack: .02 } }; let sent;
  const e = beginOpen({ do: async (_, q) => { sent = q.tape; return {}; } }, { C, player: Object.assign(newRunner('me'), { x: g.stand.x, y: g.stand.y, z: g.stand.z, yaw: 0, ground: true }), ticket: { hunt: a.hunt, at: a.at, setup }, animals: [{ id, ...lairSpot(g) }], at: a.at });
  for (let i = 0; i < 7199 && !e.F.result; i++) { const p = e.F.player, far = flat(p, g) > 7, y = Math.atan2(g.x - p.x, g.z - p.z); e.advance({ x: far ? Math.sin(y) : 0, z: far ? Math.cos(y) : 0 }); } await e.finish(); let least = 1e9, r; for (let k = 0; k < 3; k++) { const c = process.cpuUsage(); r = await engine.open({ ...setup, land: 'bellwater' }, e.open, sent, 7200); const u = process.cpuUsage(c); least = Math.min(least, (u.user + u.system) / 1000); }
  assert.ok(r.tick >= 7199); assert.ok(least < 1000, least + ' ms');
});
