// Bellhart, the stag of Bellwater Reach: its rules one by one, the ticket, the prize that comes once, and leaving its ground.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { GIANTS, GIANT } from '../../web/sky/echo/rules/giants.js';
import { HOIST, makeCourse, STAG } from '../../web/sky/places/bellwater.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { createLair } from '../../web/sky/combat/lair.js';
import { serverEngine as engine } from '../../web/sky/combat/profile_server.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { OPEN_GIANTS } from '../../supabase/functions/echo/server.js';
import { GONE, KNEE, SILENT, TOLL } from '../../web/sky/combat/rt_bellhart.js';
import { contains } from '../../web/sky/combat/rt_space.js';
import { load } from './tools/hunt-giants.mjs';

const id = 'bellhart', C = makeCourse(), g = C.guards.find(q => q.id === id), code = c => e => e.code === c;
const at = (away = 0) => { const s = lairSpot(g), d = Math.hypot(g.stand.x - s.x, g.stand.z - s.z), k = away ? away / d : 1; return Object.assign(newRunner('me'), { x: s.x + (g.stand.x - s.x) * k, y: g.stand.y, z: s.z + (g.stand.z - s.z) * k, yaw: g.stand.yaw, ground: true }); };
async function account({ level = GIANT[id].level, team = false } = {}) {
  const db = memoryDb(), core = createCore(db, undefined, async () => ({ ...engine })); let n = 0;
  const s = { t: 1760000000000, state: emptyState(), db, async do(action, args = {}) {
    s.t += action === 'huntEnd' ? 181000 : 50 /* three acts last longer than two minutes */; s.last = JSON.parse(JSON.stringify({ rid: 'hart-' + ++n, ...args }));
    const out = await core.run({ staff: 'me', action, args: s.last, now: s.t, roll: s.roll ?? .1 }); s.state = applyAnswer(s.state, out); return out;
  } };
  await s.do('start', { species: 'porsela' }); await s.do('hero', { enter: true });
  await db.tx('me', async q => { const o = await q.player(); o.hero.level = level; await q.savePlayer(o); });
  return s;
}
const ask = (s, land = 'bellwater', ids = [id]) => s.do('hunt', { ready: true, land, version: HUNT_VERSION, map: C.seed, ids });
async function begin(s, away = 7) { await s.do('lair', { id }); const a = await ask(s); s.setup = a.setup; return beginOpen(s, { C, player: at(away), ticket: { hunt: a.hunt, at: a.at, setup: a.setup }, animals: [{ id, ...lairSpot(g) }], at: s.t }); }
// A simple program, not a person: walks up, steps out of what comes, and cuts. see(F): looked at after every step.
export function play(d, { fight = true, careful = .86, every = 16, skills = false, see = () => {}, max = 7300 } = {}) {
  for (let i = 0; i < max && !d.F.result; i++) {
    const F = d.F, { player: p, primary: e, warnings, hero } = F, to = Math.atan2(e.x - p.x, e.z - p.z), near = warnings.filter(w => !w.started && contains(w, p)), soon = fight && !hero.dodgeCd && near.some(w => w.progress > careful);
    const side = [Math.PI / 2, -Math.PI / 2, Math.PI].map(a => to + a).find(a => { const q = { x: p.x + Math.sin(a) * 4, y: p.y, z: p.z + Math.cos(a) * 4 }; return Number.isFinite(F.floor(q.x, q.z, p.y)) && !near.some(w => contains(w, q)) && Math.hypot(q.x - e.home.x, q.z - e.home.z) < 16; }) ?? to + Math.PI / 2;
    const out = fight && near.length, way = out ? side : to, go = fight && (out || Math.hypot(p.x - e.x, p.z - e.z) > 3.1) && Number.isFinite(F.floor(p.x + Math.sin(way), p.z + Math.cos(way), p.y));
    d.advance({ x: go ? Math.sin(way) : 0, z: go ? Math.cos(way) : 0, dodge: soon, move: way, attack: fight && !out && i % every === 0, ...(skills && fight && i % 240 === 0 && F.stats.skills?.length ? { skill: F.stats.skills[(i / 240) % F.stats.skills.length | 0] } : {}) }); see(F);
  }
  return d.F;
}

// HARDER (the owner, 25-12): a win takes somebody who minds the floor too. The good player of tools/hunt-giants.mjs, on the ticket of the service.
const H = await load(), win = d => { H.fight(id, 'good', { seed: 3 /* a fight the good player wins at its raised level; of 512 it wins 359, with the old attack 360 */, given: d }); return d.F; };
test('it is no part of the five of the dark mountain, and it only fights in real time', async () => {
  assert.ok(!GIANTS.some(q => q.id === id)); assert.equal(GIANT[id].level, 32) /* the giants stand higher since 26-12 (GIANT in echo/rules/giants.js) */; assert.ok(OPEN_GIANTS.includes(id));
  const s = await account(); await assert.rejects(ask(s), code('far')); await s.do('lair', { id });
  await assert.rejects(ask(s, 'peak'), code('bad')); await assert.rejects(s.do('fight', { giant: id })); assert.ok((await ask(s)).ready);
  assert.deepEqual((await ask(s)).setup.companions || [], []); // only you fight
});

test('a win: the service sees the same fight, the core of the bell comes with every win, the prize once', async () => {
  const s = await account(), before = s.state.hero.dust || 0, d = await begin(s), F = win(d); assert.equal(F.result, 'win', JSON.stringify([F.frame, F.primary.hp, F.hero.hp, F.primary.phase]));
  const a = await d.finish(), sent = s.last; assert.ok(a.won && a.first && a.loot, JSON.stringify(a)); assert.equal(a.core, GIANT[id].core); assert.ok(a.dust >= a.core); assert.equal(s.state.giants[id].n, 1); assert.ok((s.state.hero.dust || 0) >= before + a.core);
  const dust = s.state.hero.dust, again = await s.do('huntEnd', { ...sent, rid: 'once-more' }); assert.ok(again.again); assert.equal(s.state.hero.dust, dust); assert.equal(s.state.giants[id].n, 1);
});
test('its wings: only the service gives them, once, however often the same win is sent; not for a loss', async () => {
  const s = await account(), d = await begin(s); win(d); assert.equal(d.F.result, 'win'); s.roll = .01; const a = await d.finish(), sent = s.last; assert.equal(a.trophy, 'sundown'); assert.deepEqual(s.state.owned.wear, ['sundown']);
  for (const rid of ['again-1', 'again-2', 'again-3']) assert.ok((await s.do('huntEnd', { ...sent, rid })).again); assert.deepEqual(s.state.owned.wear, ['sundown']);
  const l = await account(), e = await begin(l); play(e, { fight: false }); assert.equal(e.F.result, 'lose'); l.roll = 0; const b = await e.finish(); assert.ok(!b.won && !b.trophy); assert.ok(!l.state.owned?.wear?.length);
});
test('its blows: under the raised side you are safe, the line of the rush stands still before it goes, the bell rings where the hoof came down', async () => {
  const s = await account(), d = await begin(s), T = { gap: 0, still: [], tolls: [], early: 0, last: null, quiet: { l: -99, r: -99 }, broke: 0, after: [], ids: [] }; let yaw = null, since = 0, cue = null, max = 0;
  play(d, { every: 26, see(F) {
    const e = F.primary, c = e.cue;
    if (c && c !== cue) { cue = c; yaw = null; since = 0; if (!c.light) T.ids.push([e.phase, c.id]); }
    if (c?.id === 'antlers') { const m = c.marks[0], a = m.gap?.yaw; if (m.gap && !m.started) { const q = r => ({ x: e.x + Math.sin(a) * r, y: e.y, z: e.z + Math.cos(a) * r }); assert.ok(!contains(m, q(3))); assert.ok(contains(m, { x: e.x + Math.sin(2 * m.yaw - a) * 3, y: e.y, z: e.z + Math.cos(2 * m.yaw - a) * 3 })); T.gap++; assert.ok(Math.abs(c.duration - .8) < .1, 'sweep ' + c.duration); } }
    if (c?.id === 'gore' && c.t < c.duration) { const y = c.marks[0].yaw; if (y !== yaw) { yaw = y; since = c.t; } max = c.duration; T.still[T.ids.length] = c.duration - since; }
    if (c?.id === 'stomp') T.last = { x: c.marks[0].x, z: c.marks[0].z };
    for (const v of F.events) {
      if (v.type === 'toll') { assert.ok(e.phase >= 2, 'no ring in the first part'); T.tolls.push(v.side); if (v.side === 'l') assert.ok(Math.hypot(v.shape.x - T.last.x, v.shape.z - T.last.z) < .01); assert.ok(F.t - T.quiet[v.side] > SILENT - .1, 'a broken bell says nothing'); v.shape.born = F.t; }
      if (v.type === 'impact' && v.shape.toll) T.after.push([v.shape.toll, v.shape.at]);
      if (v.type === 'bell') { T.quiet[v.side] = F.t; T.broke++; assert.ok(e.knee >= KNEE - .05 && e.bared >= KNEE - .05 && !e.stun, 'its guard is open, but it is never stunned (28-12)'); }
    }
  } });
  assert.ok(T.gap > 5 && T.broke > 1 && T.tolls.includes('l'), JSON.stringify(T.tolls)); assert.ok(max > .95 && max <= 1.11, 'rush ' + max);
  const still = T.still.filter(Boolean); assert.ok(still.length && still.every(v => v > .27), JSON.stringify(still)); for (const [side, at] of T.after) assert.equal(at, TOLL[side]);
  const third = T.ids.filter(q => q[0] === 3).map(q => q[1]); third.forEach((k, i) => { if (k === 'gore' && third[i + 1]) assert.equal(third[i + 1], 'stomp', JSON.stringify(third)); });
});

// How hard it is: tests/sky/autumn.test.mjs (three kinds of players, on the ticket of the service).
test('in a fight no draught carries you off, and the stag never stands in its tower', async () => {
  const s = await account(); C.risen = true; const d = await begin(s), p = d.F.player, e = d.F.primary; assert.ok(C.lifts.length > 1 && C.lifts.every(l => !l.on(0)));
  let high = 0; for (let i = 0; i < 900 && !d.F.result; i++) { const a = Math.atan2(HOIST.x - p.x, HOIST.z - p.z), far = Math.hypot(HOIST.x - p.x, HOIST.z - p.z) > .4; d.advance({ x: far ? Math.sin(a) : 0, z: far ? Math.cos(a) : 0 }); d.F.hero.hp = d.F.hero.max; high = Math.max(high, p.y); assert.ok(Math.abs(e.x - e.home.x) >= 8 || e.z >= e.home.z - 11.51); }
  assert.ok(high < STAG.y + 2, high + ''); C.still = false; assert.ok(C.lifts.every(l => l.on(0))); C.risen = false;
});

test('outside its ground for four seconds: it goes back, nothing won and nothing lost', async () => {
  const s = await account(), d = await begin(s, 9), bag = JSON.stringify([s.state.bag, s.state.hero.dust]); let left = 0, inGap = false; // out by the road, through the opening in the wall
  for (let i = 0; i < 1500 && !d.F.result; i++) { const p = d.F.player, q = (inGap ||= Math.hypot(p.x + 63.5, p.z + 207) < 1) ? { x: -56, z: -203.4 } : { x: -63.5, z: -207 }, a = Math.atan2(q.x - p.x, q.z - p.z), far = Math.hypot(p.x - STAG.x, p.z - STAG.z) > 20.5; if (far) left++; d.advance({ x: far ? 0 : Math.sin(a), z: far ? 0 : Math.cos(a) }); d.F.hero.hp = d.F.hero.max; }
  assert.equal(d.F.result, 'escape'); assert.ok(Math.abs(left / 60 - GONE) < .3, left / 60 + ' s'); assert.equal(JSON.stringify([s.state.bag, s.state.hero.dust]), bag); assert.ok(!s.state.giants?.[id]?.n);
});

test('losing takes nothing and gives a hint; a made-up win is refused', async () => {
  const s = await account({ level: 1 }), bag = JSON.stringify(s.state.bag); let hint;
  for (let i = 0; i < 3; i++) { const d = await begin(s, 5); play(d, { fight: false }); assert.equal(d.F.result, 'lose'); const a = await d.finish(); assert.ok(!a.won && !a.loot && !a.core); hint = a.hint; }
  assert.ok(hint); assert.equal(JSON.stringify(s.state.bag), bag);
  const d = await begin(await account()); for (let i = 0; i < 200; i++) d.advance({ attack: true }); await assert.rejects(d.finish(), code('bad'));
});

test('it lifts its head within 14 m and only comes within 8 m; a blow of yours begins it as well', () => {
  const p = at(), said = [], L = { body: () => ({}), bowed: () => true, heard: () => true, awake: () => true, notice: () => said.push('notice'), calm: () => said.push('calm') };
  const lair = createLair({ C, p, land: () => L, tickets: { why: () => '', get: () => ({}), want() {} }, hero: () => ({ level: 3 }), sees: () => true, reach: () => 2.75, clock: () => 0 });
  const go = r => Object.assign(p, at(r)), run = t => { let r = null; for (let i = 0; i < t * 60 && !r; i++) r = lair.update(1 / 60, true); return r; };
  go(11); assert.equal(run(2), null); assert.deepEqual(said, []); go(9); assert.equal(run(4), null); assert.deepEqual(said, ['notice']); go(5.5); assert.equal(run(1).g.id, id);
  lair.rest(0); go(9); run(1); go(18); run(.2); assert.equal(said.at(-1), 'calm'); go(5); assert.ok(lair.hand());
});

test('the longest fight there can be costs the service less than a second', async () => {
  const s = await account(); await s.do('lair', { id }); const a = await ask(s), setup = { ...a.setup, stats: { ...a.setup.stats, maxHP: 1e7, max: 1e7, health: 1e7, hp: 1e7, attack: .02 }, animals: [{ ...a.setup.animals[0], max: 4000, hp: 1190 }] }; let sent;
  const e = beginOpen({ do: async (_, q) => { sent = q.tape; return {}; } }, { C, player: at(7), ticket: { hunt: a.hunt, at: a.at, setup }, animals: [{ id, ...lairSpot(g) }], at: a.at });
  play(e, { fight: false, max: 7199 }); await e.finish(); let least = 1e9, r; for (let k = 0; k < 3; k++) { const c = process.cpuUsage(); r = await engine.open({ ...setup, land: 'bellwater' }, e.open, sent, 7200); const u = process.cpuUsage(c); least = Math.min(least, (u.user + u.system) / 1000); }
  assert.ok(r.tick >= 7199, JSON.stringify(r.tick)); assert.ok(least < 1000, least + ' ms');
});

if (process.env.HART_LOOK) for (const [level, o] of [[20, {}], [25, {}], [25, { every: 20 }], [25, { every: 26, careful: .7 }], [25, { every: 40 }], [30, {}]]) test('look ' + level, async () => {
  const s = await account({ level }), d = await begin(s), n = {}; let hits = 0; const F = play(d, { ...o, see(F) { for (const e of F.events) { n[e.type] = (n[e.type] || 0) + 1; if (e.type === 'hurt') hits += e.amount; } } });
  console.log(level, JSON.stringify(o), F.result, (F.frame / 60).toFixed(0) + 's', 'phase', F.primary.phase, 'hp', F.primary.hp + '/' + F.primary.max, 'me', F.hero.hp + '/' + F.hero.max, 'lost', hits, JSON.stringify(Object.fromEntries(['bell', 'knee', 'toll', 'hurt', 'perfect', 'impact', 'weak'].map(k => [k, n[k] || 0]))), JSON.stringify([F.stats.attack, F.stats.crit]));
});
