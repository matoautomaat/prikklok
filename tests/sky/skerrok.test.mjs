// Skerrok, the oldest animal of Ebbstone Coast: its rules one by one, the ticket, the prize that comes once, and leaving its shore.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { GIANTS, GIANT } from '../../web/sky/echo/rules/giants.js';
import { makeCourse, DEN, ROCKS } from '../../web/sky/places/skerry.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { createLair } from '../../web/sky/combat/lair.js';
import { serverEngine as engine } from '../../web/sky/combat/profile_server.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { OPEN_GIANTS } from '../../supabase/functions/echo/server.js';
import { GONE } from '../../web/sky/combat/rt_bellhart.js';
import { BREATH, CHOKE, DOWN, INNER, QUIET, TIDE, onThroat } from '../../web/sky/combat/rt_skerrok.js';
import { contains } from '../../web/sky/combat/rt_space.js';

const id = 'skerrok', C = makeCourse(), g = C.guards.find(q => q.id === id), code = c => e => e.code === c;
import { load } from './tools/hunt-giants.mjs';
const R = await load();
const at = (away = 0) => { const s = lairSpot(g), d = Math.hypot(g.stand.x - s.x, g.stand.z - s.z), k = away ? away / d : 1; return Object.assign(newRunner('me'), { x: s.x + (g.stand.x - s.x) * k, y: g.stand.y, z: s.z + (g.stand.z - s.z) * k, yaw: g.stand.yaw, ground: true }); };
async function account({ level = GIANT[id].level, team = false } = {}) {
  const db = memoryDb(), core = createCore(db, undefined, async () => ({ ...engine })); let n = 0;
  const s = { t: 1760000000000, state: emptyState(), db, async do(action, args = {}) {
    s.t += action === 'huntEnd' ? 241000 : 50; s.last = JSON.parse(JSON.stringify({ rid: 'sker-' + ++n, ...args }));
    const out = await core.run({ staff: 'me', action, args: s.last, now: s.t, roll: .1 }); s.state = applyAnswer(s.state, out); return out;
  } };
  await s.do('start', { species: 'porsela' }); await s.do('hero', { enter: true });
  await db.tx('me', async q => { const o = await q.player(); o.hero.level = level; await q.savePlayer(o); });
  return s;
}
const ask = (s, land = 'skerry', ids = [id]) => s.do('hunt', { ready: true, land, version: HUNT_VERSION, map: C.seed, ids });
async function begin(s, away = 7) { await s.do('lair', { id }); const a = await ask(s); s.setup = a.setup; return beginOpen(s, { C, player: at(away), ticket: { hunt: a.hunt, at: a.at, setup: a.setup }, animals: [{ id, ...lairSpot(g) }], at: s.t }); }
// A simple program, not a person: walks up, steps out of what comes, and cuts. see(F): looked at after every step.
export function play(d, { fight = true, careful = .86, every = 16, skills = false, see = () => {}, max = 14500 } = {}) {
  for (let i = 0; i < max && !d.F.result; i++) {
    const F = d.F, { player: p, primary: e, warnings, hero } = F, to = Math.atan2(e.x - p.x, e.z - p.z), near = warnings.filter(w => !w.started && contains(w, p)), soon = fight && !hero.dodgeCd && near.some(w => w.progress > careful);
    const side = [Math.PI / 2, -Math.PI / 2, Math.PI].map(a => to + a).find(a => { const q = { x: p.x + Math.sin(a) * 4, y: p.y, z: p.z + Math.cos(a) * 4 }; return Number.isFinite(F.floor(q.x, q.z, p.y)) && !near.some(w => contains(w, q)) && Math.hypot(q.x - e.home.x, q.z - e.home.z) < 16; }) ?? to + Math.PI / 2;
    const out = fight && near.length, way = out ? side : to, go = fight && (out || Math.hypot(p.x - e.x, p.z - e.z) > 3.1) && Number.isFinite(F.floor(p.x + Math.sin(way), p.z + Math.cos(way), p.y));
    d.advance({ x: go ? Math.sin(way) : 0, z: go ? Math.cos(way) : 0, dodge: soon, move: way, attack: fight && !out && i % every === 0, ...(skills && fight && i % 240 === 0 && F.stats.skills?.length ? { skill: F.stats.skills[(i / 240) % F.stats.skills.length | 0] } : {}) }); see(F);
  }
  return d.F;
}

test('it is no part of the five of the dark mountain, and it only fights in real time', async () => {
  assert.ok(!GIANTS.some(q => q.id === id)); assert.equal(GIANT[id].level, 38) /* the giants stand higher since 26-12 (GIANT in echo/rules/giants.js) */; assert.ok(OPEN_GIANTS.includes(id));
  const s = await account(); await assert.rejects(ask(s), code('far')); await s.do('lair', { id });
  await assert.rejects(ask(s, 'peak'), code('bad')); await assert.rejects(s.do('fight', { giant: id })); assert.ok((await ask(s)).ready);
  assert.deepEqual((await ask(s)).setup.companions || [], []); // only you fight
});

test('a win: the service sees the same fight, the core of the tide comes with every win, the prize once', async () => {
  const s = await account(), before = s.state.hero.dust || 0, won = await (async () => { for (let i = 1; i <= 10; i++) { const d = await begin(s); R.fight(id, 'good', { seed: i, given: d }); if (d.F.result === 'win') return d; await d.finish().catch(() => {}); } })(), d = won; assert.ok(won, 'nobody won'); // since 26-12 a fight in three acts: the simple program above no longer wins it
  const a = await d.finish(), sent = s.last; assert.ok(a.won && a.first && a.loot, JSON.stringify(a)); assert.equal(a.core, GIANT[id].core); assert.ok(a.dust >= a.core); assert.equal(s.state.giants[id].n, 1); assert.ok((s.state.hero.dust || 0) >= before + a.core);
  const dust = s.state.hero.dust, again = await s.do('huntEnd', { ...sent, rid: 'once-more' }); assert.ok(again.again); assert.equal(s.state.hero.dust, dust); assert.equal(s.state.giants[id].n, 1);
});
test('its blows: out from under its weight, in to its chest for the tail, and the slide stands still before it goes', async () => {
  const s = await account({ level: 42 }), d = await begin(s), n = { flop: 0, lash: 0, slide: 0, maw: 0 }; let cue = null, yaw = null, since = 0;
  play(d, { every: 26, see(F) {
    const e = F.primary, c = e.cue, m = c?.marks[0]; if (!c) return; if (c !== cue) { cue = c; yaw = null; if (!c.light) n[c.id]++; } if (m.started) return;
    const q = (r, a = 0) => ({ x: e.x + Math.sin(m.yaw ?? e.yaw + a) * r, y: e.y, z: e.z + Math.cos(m.yaw ?? e.yaw + a) * r });
    if (c.id === 'lash') for (const a of [0, 1.5, 3, -1.5]) { assert.ok(!contains(m, q(INNER - .3, a))); assert.ok(contains(m, q(INNER + .3, a))); assert.ok(contains(m, q(9, a))); assert.ok(!contains(m, q(10, a))); }
    if (c.id === 'flop') { assert.ok(contains(m, q(4))); assert.ok(!contains(m, q(5.2))); }
    if (c.id === 'slide') { if (m.yaw !== yaw) { yaw = m.yaw; since = c.t; } if (c.t + 1 / 50 > c.duration) assert.ok(c.duration - since > .3, 'slide ' + (c.duration - since)); }
  } });
  assert.ok(n.lash && n.flop && n.slide && n.maw, JSON.stringify(n));
});
// the sea alone: the giant in one part of its fight, you at one place, doing one thing
async function sea({ phase = 2, x, z, act = () => ({}), hit = false }) {
  const d = await begin(await account()), F = d.F, e = F.primary, seen = []; e.hp = Math.floor(e.max * (phase === 2 ? .6 : .3)); e.phase = phase; e.ebb = 0; e.rest = 9;
  Object.assign(d.F.player, { x, z, y: F.floor(x, z, 2) }); const hp = F.hero.hp;
  for (let i = 0; i < 900 && !seen.some(v => v.type === 'ebb'); i++) { d.advance({ x: 0, z: 0, ...act(F, e) }); for (const v of F.events) seen.push({ ...v, t: F.t }); if (hit && e.tide && e.tide.t > 1 && !e.stun) e.stun = 2; if (hit && i > 200) break; }
  return { F, e, seen, lost: hp - F.hero.hp, types: seen.map(v => v.type) };
}
test('the sea: nothing in the first part, wet on the flat, dry on every hump, and then its throat is open', async () => {
  const flat = [DEN.x + 1, DEN.z + 12]; let r = await sea({ x: flat[0], z: flat[1] }); assert.ok(r.types.includes('tide') && r.types.includes('surge')); assert.ok(r.lost > 0, 'the wave takes who stands on the flat'); assert.equal(r.seen.filter(v => v.type === 'hurt').length, 1); assert.ok(Math.abs(r.e.weak - BREATH.wet) < .1, String(r.e.weak));
  for (const q of ROCKS) { r = await sea({ x: q.x, z: q.z }); assert.equal(r.lost, 0, JSON.stringify(q)); assert.ok(Math.abs(r.e.weak - BREATH.dry) < .1); const [a, b] = ['tide', 'surge'].map(k => r.seen.find(v => v.type === k).t); assert.ok(Math.abs(b - a - TIDE.sign) < .05); }
  for (const [name, stick] of [['into it', { z: -1 }], ['aside', { x: 1 }], ['with the stick still', {}]]) { let done = false; // one press, a tenth of a second before the front
    r = await sea({ x: flat[0], z: flat[1], act: (F, e) => { if (done || !e.tide || !(e.tide.t > TIDE.sign + (F.player.z - e.tide.shape.z) / TIDE.speed - .1)) return {}; done = true; return { dodge: true, ...stick }; } }); assert.equal(r.lost, 0, 'a roll ' + name); assert.ok(r.types.includes('perfect'), name); }
  { let done = false; r = await sea({ x: flat[0], z: flat[1], act: (F, e) => { if (done || !e.tide || !(e.tide.t > TIDE.sign)) return {}; done = true; return { dodge: true }; } }); assert.ok(r.lost > 0, 'a second too early is too early'); }
  r = await sea({ phase: 3, x: ROCKS[0].x, z: ROCKS[0].z }); assert.equal(r.types.filter(k => k === 'surge').length, 2, 'the last part: there and back'); assert.equal(r.lost, 0);
  r = await sea({ x: flat[0], z: flat[1], hit: true }); assert.ok(!r.types.includes('surge'), 'a stagger stops it'); assert.ok(!r.F.warnings.some(w => w.move === 'tide'));
  const d = await begin(await account()); for (let i = 0; i < 900; i++) { d.advance({}); assert.ok(!d.F.primary.tide); d.F.hero.hp = d.F.hero.max; }
});
test('enough blows on the open throat: it chokes, goes down and has no sea for a while', async () => {
  const d = await begin(await account()), e = d.F.primary; e.weak = 4; assert.equal(onThroat(d.F, { ...e, weak: 0 }, 1e4), false); assert.equal(onThroat(d.F, e, 1e4, true), false); assert.equal(onThroat(d.F, e, e.max * CHOKE * .6), false); assert.equal(onThroat(d.F, e, e.max * CHOKE * .6), true); assert.ok(e.bared >= DOWN && !(e.stun > 0), 'open, but never stunned (28-12)'); assert.equal(e.choked, QUIET); assert.equal(onThroat(d.F, e, 1e4), false);
});

test('outside its ground for four seconds: it goes back, nothing won and nothing lost', async () => {
  const s = await account(), d = await begin(s, 9), bag = JSON.stringify([s.state.bag, s.state.hero.dust]); let left = 0;
  for (let i = 0; i < 1500 && !d.F.result; i++) { const p = d.F.player, q = { x: DEN.x + 27, z: DEN.z + 15 }, a = Math.atan2(q.x - p.x, q.z - p.z), far = Math.hypot(p.x - DEN.x, p.z - DEN.z) > 20.5; if (far) left++; d.advance({ x: far ? 0 : Math.sin(a), z: far ? 0 : Math.cos(a) }); d.F.hero.hp = d.F.hero.max; }
  assert.equal(d.F.result, 'escape'); assert.ok(Math.abs(left / 60 - GONE) < .3, left / 60 + ' s'); assert.equal(JSON.stringify([s.state.bag, s.state.hero.dust]), bag); assert.ok(!s.state.giants?.[id]?.n);
});

test('losing takes nothing and gives a hint; a made-up win is refused', async () => {
  const s = await account({ level: 1 }), bag = JSON.stringify(s.state.bag); let hint;
  for (let i = 0; i < 3; i++) { const d = await begin(s, 5); play(d, { fight: false }); assert.equal(d.F.result, 'lose'); const a = await d.finish(); assert.ok(!a.won && !a.loot && !a.core); hint = a.hint; }
  assert.ok(hint); assert.equal(JSON.stringify(s.state.bag), bag);
  const d = await begin(await account()); for (let i = 0; i < 200; i++) d.advance({ attack: true }); await assert.rejects(d.finish(), code('bad'));
});

test('it opens its eyes within 15 m and only comes within 10.5 m; a blow of yours begins it as well', () => {
  const p = at(), said = [], L = { body: () => ({}), bowed: () => true, heard: () => true, awake: () => true, notice: () => said.push('notice'), calm: () => said.push('calm') };
  const lair = createLair({ C, p, land: () => L, tickets: { why: () => '', get: () => ({}), want() {} }, hero: () => ({ level: 3 }), sees: () => true, reach: () => 2.75, clock: () => 0 });
  const go = r => Object.assign(p, at(r)), run = t => { let r = null; for (let i = 0; i < t * 60 && !r; i++) r = lair.update(1 / 60, true); return r; };
  go(16); assert.equal(run(2), null); assert.deepEqual(said, []); go(12); assert.equal(run(4), null); assert.deepEqual(said, ['notice']); go(8.5); assert.equal(run(1).g.id, id);
  lair.rest(0); go(12); run(1); go(19); run(.2); assert.equal(said.at(-1), 'calm'); go(5); assert.ok(lair.hand());
});

test('the longest fight there can be costs the service less than a second', async () => {
  const s = await account(); await s.do('lair', { id }); const a = await ask(s), setup = { ...a.setup, stats: { ...a.setup.stats, maxHP: 1e7, max: 1e7, health: 1e7, hp: 1e7, attack: .02 }, animals: [{ ...a.setup.animals[0], max: 4000, hp: 1190 }] }; let sent;
  const e = beginOpen({ do: async (_, q) => { sent = q.tape; return {}; } }, { C, player: at(7), ticket: { hunt: a.hunt, at: a.at, setup }, animals: [{ id, ...lairSpot(g) }], at: a.at });
  play(e, { fight: false, max: 7199 }); await e.finish(); let least = 1e9, r; for (let k = 0; k < 3; k++) { const c = process.cpuUsage(); r = await engine.open({ ...setup, land: 'skerry' }, e.open, sent, 7200); const u = process.cpuUsage(c); least = Math.min(least, (u.user + u.system) / 1000); }
  assert.ok(r.tick >= 7199, JSON.stringify(r.tick)); assert.ok(least < 1000, least + ' ms');
});

if (process.env.SKER_LOOK) for (const [level, o] of [[22, {}], [28, {}], [28, { every: 20 }], [28, { every: 26, careful: .7 }], [28, { every: 40 }], [33, {}]]) test('look ' + level, async () => {
  const s = await account({ level }), d = await begin(s), n = {}; let hits = 0; const F = play(d, { ...o, see(F) { for (const e of F.events) { n[e.type] = (n[e.type] || 0) + 1; if (e.type === 'hurt') hits += e.amount; } } });
  console.log(level, JSON.stringify(o), F.result, (F.frame / 60).toFixed(0) + 's', 'phase', F.primary.phase, 'hp', F.primary.hp + '/' + F.primary.max, 'me', F.hero.hp + '/' + F.hero.max, 'lost', hits, JSON.stringify(Object.fromEntries(['tide', 'surge', 'ebb', 'choke', 'stagger', 'hurt', 'perfect', 'impact', 'weak'].map(k => [k, n[k] || 0]))), JSON.stringify([F.stats.attack, F.stats.crit]));
});
