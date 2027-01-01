// PACKS (the owner, 26-12-2026): one to five of one kind with a leader. The service and the phone deal the same ones, a pack is one fight with at most two that strike at
// the same moment, it is paid once, and it comes back as a whole. How they stand: tests/sky/packs-place.test.mjs. Two real phones are not tried here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { wildsAt as onServer } from '../../supabase/functions/echo/rules/wilds.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { wildsAt, wildById, packIds, PACK_MOST, LIFE } from '../../web/sky/echo/rules/wilds.js';
import { LANDS } from '../../web/sky/echo/rules/lands.js';
import { HOMES } from '../../web/sky/echo/rules/homes.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { fallenXP } from '../../web/sky/echo/rules/mood.js';
import { createStore } from '../../web/sky/echo/store.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner } from '../../web/sky/sim.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createHerds } from '../../web/sky/echo/herd.js';
import { createOff } from '../../web/sky/echo/bands_show.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { HERD, turnsOf } from '../../web/sky/combat/rt_herd.js';
import { packs } from '../sky/tools/packs.mjs';

const T0 = 1.8e12, C = makeCourse(), copy = o => JSON.parse(JSON.stringify(o)), code = c => e => e.code === c, LISTS = [['isles', HOMES], ...Object.entries(LANDS).filter(([, l]) => l.HOMES.length).map(([k, l]) => [k, l.HOMES])];
const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('one kind, one leader, one to five; the demon castle and the camp have none; the service deals the same ones', () => {
  const sizes = {}; for (const [k, H] of LISTS) for (let i = 0; i < 40; i++) {
    const now = T0 + i * 371000, l = wildsAt(now, H); assert.deepEqual(onServer(now, H), l);
    for (const w of l) if (!w.slot) sizes[w.herd || 1] = (sizes[w.herd || 1] || 0) + 1;
    for (const [home, q] of Map.groupBy(l.filter(w => w.herd), w => w.home)) {
      const w = q[0]; assert.ok(k !== 'castle' && w.area !== 'camp', home); if (w.level < 8) assert.equal(w.herd, 2, `${home}: at most two where somebody below level six comes`); assert.ok(w.herd >= 2 && w.herd <= PACK_MOST); assert.equal(q.length, w.herd); assert.deepEqual(q.map(o => o.id), packIds(w)); assert.ok(w.chief && w.stage === 1 && q.slice(1).every(o => !o.chief));
      for (const o of q.slice(1)) { assert.equal(o.species, w.species); assert.equal(o.temper, w.temper); assert.equal(o.level, q[1].level); assert.ok(w.level - o.level >= 0 && w.level - o.level <= 1); assert.equal(o.until, w.until, 'they come and go together'); assert.deepEqual(wildById(o.id, now, H), o); }
    }
  }
  for (const n of [1, 2, 3, 4, 5]) assert.ok(sizes[n] > 50, `${n}: ${sizes[n]}`);
});

async function world(level) {
  const G = { now: T0, db: memoryDb() }; G.core = createCore(G.db, undefined, async () => serverEngine); G.me = () => G.db.S.players.me; G.run = (action, args = {}) => G.core.run({ staff: 'me', action, args: copy(args), now: G.now, roll: () => .4 });
  await G.run('start', { species: 'porsela' }); await G.run('hero', { enter: true }); G.me().hero = Object.assign(heroOf({}), { level, wins: 9 }); G.s = createStore({ call: G.run, id: 'me', store: box(), C, clock: () => G.now, patience: [4, 8] }); return G;
}
// Packs that stand on dry ground, as the phone places them, and a spot two metres in front of the first one.
function herdsNow(now) {
  const nav = createNav(C), H = createHerds({ nav, off: createOff(C, nav), sky: () => ({ phase: 'morning', weather: 'clear' }) }), out = [];
  for (const [home, l] of Map.groupBy(wildsAt(now, C.homes).filter(w => w.herd), w => w.home)) { const h = C.homes.find(q => q.id === home); if (h.kind === 'water' || h.kind === 'air') continue; const list = l.map(w => ({ id: w.id, ...H.spot({ wild: w, home: h }, now) })), c = list[0]; for (let a = 0; a < 6.2; a += .3) { const x = c.x + Math.sin(a) * 2, z = c.z + Math.cos(a) * 2; if (nav.free(x, c.y + .5, z, .4) && Math.abs(nav.F - c.y) < .4 && nav.straight({ x, y: nav.F, z, r: .3, h: 1 }, c.x, c.z)) { out.push({ wild: l, list, me: { x, y: nav.F, z } }); break; } } } return out;
}
const ticket = (G, ids) => G.s.do('hunt', { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids });
const start = (G, a, p, list) => beginOpen(G.s, { C, player: Object.assign(newRunner('me'), { ...p.me, yaw: 0, vx: 0, vz: 0, ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: list, at: G.now });
function fight(G, d) { const { F } = d; for (let i = 0; i < 9000 && !F.result; i++) { const e = F.enemies.filter(q => q.hp > 0).sort((a, b) => Math.hypot(a.x - F.player.x, a.z - F.player.z) - Math.hypot(b.x - F.player.x, b.z - F.player.z))[0], yaw = Math.atan2(e.x - F.player.x, e.z - F.player.z), far = Math.hypot(e.x - F.player.x, e.z - F.player.z) > 1.9; d.step({ attack: i === 0 || i % 14 === 0, x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, dodge: i % 97 === 50 }); } G.now += Math.ceil(F.frame / 60 * 1000) + 200; return F.result; }

test('who beats a whole pack is paid once, by its size, with one equipment; every one of them, the leader too', async t => {
  let n = 0; const sizes = new Set(), all = herdsNow(T0), two = p => p.wild.length === 2; for (const p of [...all.filter(p => !two(p)).slice(0, 8), ...all.filter(two).slice(0, 6)]) {
    const G = await world(50), a = await ticket(G, p.wild.map(w => w.id)); assert.equal(a.setup.animals.length, p.wild.length); const d = start(G, a, p, p.list); if (fight(G, d) !== 'win') { C.apart?.(false); G.s.close(); continue; }
    const had = G.me().hero.wins, out = await d.finish(), w = p.wild[0]; C.apart?.(false); assert.equal(out.fallen.length, w.herd, 'the leader called for help and is paid all the same'); assert.deepEqual(out.pack, { n: w.herd, whole: true }); sizes.add(w.herd);
    for (const f of out.fallen) { const q = p.wild.find(o => o.id === f.id); assert.equal(f.xp, fallenXP({ level: q.level, mine: 50, many: w.herd, leads: !!q.chief })); } assert.ok(G.me().hero.wins > had);
    const xp = G.me().hero.xp; assert.ok((await G.run('huntEnd', { hunt: a.hunt, open: d.open, tape: 'AAAA' })).again); assert.equal(G.me().hero.xp, xp, 'only once'); await assert.rejects(ticket(G, [w.id]), code('gone'));
    G.now = Math.max(G.now, w.until) + 100; const next = wildsAt(G.now, C.homes).filter(q => q.home === w.home); assert.equal(next.length, next[0].herd || 1, 'it is back as a whole'); assert.ok(next.every(q => !G.me().gone.includes(q.id))); G.s.close(); n++;
  }
  t.diagnostic(`${n} packs beaten, sizes ${[...sizes].sort()}`); assert.ok(n >= 6 && sizes.size >= 2);
});
test('a part of a pack: paid as a part, and no equipment before the last one has fallen', async () => {
  const p = herdsNow(T0).find(q => q.wild.length >= 3), G = await world(50), some = p.wild.slice(0, 2), rest = p.wild.slice(2); let a = await ticket(G, some.map(w => w.id)), d = start(G, a, p, p.list.slice(0, 2)); assert.equal(fight(G, d), 'win'); let out = await d.finish(); C.apart?.(false);
  assert.equal(out.pack.whole, false); assert.ok(out.loot === undefined && out.thing === undefined, 'no equipment yet'); assert.equal(out.fallen[0].xp, fallenXP({ level: some[0].level, mine: 50, many: p.wild.length, leads: true }));
  a = await ticket(G, rest.map(w => w.id)); const c = p.list[2]; d = start(G, a, { me: { ...p.me } }, p.list.slice(2)); assert.equal(fight(G, d), 'win'); out = await d.finish(); C.apart?.(false); assert.equal(out.pack.whole, true); assert.ok(c); G.s.close();
});
test('they take turns: never more than two strike at once, one beside a friend; the others go round you', async () => {
  const { load } = await import('../sky/tools/wild-lands.mjs'), R = await load(); assert.equal(turnsOf({ herd: 1, pack: 4 }), 0); assert.equal(turnsOf({ pack: 4 }), 0); assert.equal(HERD.turns, 2);
  for (const size of [3, 4, 5]) for (const mates of [false, true]) { let most = 0; for (const k of ['bambas', 'snippo', 'vliero', 'porsela']) R.fight(k, 'normal', { level: 16, group: size, herd: true, mates, seed: 5, each: F => { const n = F.enemies.filter(e => e.hp > 0 && (e.string || e.cue)).length; most = Math.max(most, n); } }); assert.ok(most >= 1 && most <= (mates ? 1 : 2), `${size}: ${most} at once`); }
});
// The bars of 27-12-2026 (the owner: "the basic monsters are a bit too hard"); they take the place of those for the plainest gear, where a careless player had to lose. Usual gear of each level.
test('a pack of your own level: an ordinary player wins it, a careless one two and half of the bigger ones, two is never harder than five, and no blow takes more than 40 % of your life', async t => {
  const run = await packs(), out = [], { load } = await import('../sky/tools/wild-lands.mjs'), R = await load(), BARS = { 2: [90, 90], 3: [85, 55], 5: [70, 30] }; for (const level of [5, 14, 22, 25, 38]) { const won = {};
    for (const size of [2, 3, 5]) { const [normal, careless] = ['normal', 'careless'].map(w => run(size, w, level, { n: 10 }).wins); won[size] = [normal, careless]; assert.ok(normal >= BARS[size][0], `ordinary ${normal}, ${size} at ${level}`); assert.ok(careless >= BARS[size][1], `careless ${careless}, ${size} at ${level}`); }
    assert.ok(won[2][0] >= won[5][0] - 2 && won[2][1] >= won[5][1] - 2, `two is harder than five at ${level}`); let most = 0; for (const k of ['bambas', 'vliero', 'trommo', 'lotil', 'oeli']) for (const size of [1, 2, 3, 5]) for (let i = 0; i < 3; i++) most = Math.max(most, R.fight(k, 'careless', { level, group: size, herd: size > 1, seed: i * 31 + size }).most); assert.ok(most <= .4, `${(most * 100).toFixed(1)} % at ${level}`);
    out.push(`${level}: ${[2, 3, 5].map(n => won[n].join('/')).join(' ')}, a blow at most ${Math.round(most * 100)} %`); }
  for (const level of [14, 20, 30]) { const two = run(4, 'normal', level, { mates: true }).wins; out.push(`${level}: with a friend ${two}`); assert.ok(two >= 90, `together ${two}`); }
  t.diagnostic(out.join('; '));
});
// Sixty fights with whoever lived in the lands gave 15 % or 20 % by chance, and a new land moved it. Now: 600 fights for each level against animals that are always the same.
// Seen on 27-12-2026: 17 % at level 14, 15 % at 20, 17 % at 30; with the animals of the lands 20, 14 and 15 %. The line was 20 %.
// Since 29-12-2026 (the owner, wish 10: your blows do normal damage, whatever the level) the leader, who is a little above you, no longer softens your blows: 17, 20 and 21 %, and with the slow breath of wish 8 19, 21 and 23 %. The line is 25 %.
test('only pressing the blow button does not beat a pack of five', async t => {
  const run = await packs(), out = []; for (const level of [14, 20, 30]) { const { wins, n } = run(5, 'press', level, { n: 60, fixed: true }); assert.equal(n, 600); out.push(`${level}: ${wins} %`); assert.ok(wins < 25, `pressing at ${level}: ${wins}`); } t.diagnostic(out.join(', '));
});
test('the normal attack of an animal in a group lands without an error, in a pack and in a loose group, for every kind that lives in packs', async () => { // the join of the packs with the normal attacks once left a name behind that nobody made: the first blow stopped the fight
  const { load } = await import('../sky/tools/wild-lands.mjs'), R = await load(), kinds = new Set(LISTS.flatMap(([, H]) => wildsAt(T0, H).filter(w => w.herd && !w.demon).map(w => w.species))); assert.ok(kinds.size >= 10, `${kinds.size}`);
  for (const k of kinds) for (const [size, herd] of [[2, true], [5, true], [2, false], [3, false]]) { let blows = 0; const f = R.fight(k, 'press', { level: 12, group: size, herd, seed: 3, most: 3600, each: F => { for (const e of F.enemies) for (const m of e.cue?.plain ? e.cue.marks : []) { assert.ok(Number.isFinite(m.damage) && m.damage > 0, `${k} ${size}`); blows++; } } }); assert.ok(blows > 0 && Number.isFinite(f.lost), `${k} ${size} ${herd}`); }
});
