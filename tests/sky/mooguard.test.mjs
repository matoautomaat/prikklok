// THE HERD: the Mooguards who guard the way to 牛肉面 on the dark mountain (the gate itself: horngate.test.mjs). What they do to you, how you see it coming, how the herd takes turns, and that they are
// only a foe: nobody's friend, no page in the book, and paid once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { BY_ID, SPECIES, isFoe } from '../../web/sky/echo/rules/species.js';
import { LANDS } from '../../web/sky/echo/rules/lands.js';
import { HOMES } from '../../web/sky/echo/rules/homes.js';
import { HABITATS } from '../../web/sky/echo/rules/habitat.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { bandOf, wildsAt, WINDOW } from '../../web/sky/echo/rules/wilds.js';
import { GIANT } from '../../web/sky/echo/rules/giants.js';
import { makeCourse } from '../../web/sky/places/peak.js';
import { inside } from '../../web/sky/echo/peak_gate.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { clear } from '../../web/sky/camera.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { KITS } from '../../web/sky/combat/rt_kits.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';

const C = makeCourse(); C.late(); const T0 = 20000 * 86400000, OX = 'mooguard', HEAVY = ['cleave', 'stampede'] /* at most two red ones each since 27-12; the reap is still drawn and tried below */, HERDS = C.homes.filter(h => h.herd === OX) /* the other troops of the kingdom: bull_guard.test.mjs */, home = HERDS.find(h => h.id === 'pk_horngate'), herd = l => l.filter(w => w.species === OX);
const flat = (enemies, start = 4, stats = {}) => createCombat({ player: { x: 0, y: 0, z: start, yaw: Math.PI, vx: 0, vz: 0, ground: true }, floor: () => 0, stats: { skills: [], ...stats }, seed: 5, enemies: enemies.map((e, i) => ({ species: OX, id: 'e' + i, stage: 1, level: 11, x: 0, y: 0, z: 0, ...e })) });

test('two in the outer camp of level 37 to 39 and three before the gate of 39 to 41, always, all grown; nowhere else, and nobody else lives there', () => {
  assert.deepEqual(LANDS.peak.HOMES.filter(h => h.herd === OX).map(h => [h.id, h.slots]), [['pk_horncamp', 2], ['pk_horngate', 3]]); assert.deepEqual(bandOf('pk_horncamp').slice(0, 2), [37, 39]); assert.deepEqual(bandOf('pk_horngate').slice(0, 2), [39, 41]);
  let sum = [0, 0]; for (let n = 0; n < 300; n++) {
    const l = wildsAt(T0 + n * WINDOW / 3, LANDS.peak.HOMES); assert.equal(herd(l).filter(w => HERDS.some(h => h.id === w.home)).length, 5);
    HERDS.forEach((h, i) => { const here = l.filter(w => w.home === h.id), [lo, hi] = bandOf(h.id); assert.equal(here.length, h.slots); assert.equal(new Set(here.map(w => w.id)).size, h.slots); for (const w of here) { assert.equal(w.species, OX); assert.equal(w.stage, 1); assert.ok(w.level >= lo && w.level <= hi, 'level ' + w.level); sum[i] += w.level / h.slots; } });
  }
  assert.ok(sum[1] / 300 > sum[0] / 300 + 1, 'they do not get stronger towards the gate'); assert.ok(GIANT.ashyoke.level > 41);
  for (const list of [HOMES, ...Object.entries(LANDS).filter(([k]) => k !== 'peak').map(([, l]) => l.HOMES)]) for (let n = 0; n < 40; n++) assert.equal(herd(wildsAt(T0 + n * WINDOW, list)).length, 0);
});

test('nobody else moved house for the herd, nor for the other packs that you can only fight: without them the land is the same', () => {
  const all = LANDS.peak.HOMES, rest = all.filter(h => !h.herd);
  for (let n = 0; n < 60; n++) { const t = T0 + n * WINDOW / 2, key = l => l.map(w => [w.id, w.species, w.level, w.temper].join()).sort(); assert.deepEqual(key(wildsAt(t, all).filter(w => !isFoe(w.species))), key(wildsAt(t, rest))); }
});

test('where they stand is free, flat ground with room to fight', () => {
  for (const h of HERDS) { let ok = 0, n = 0; for (let a = 0; a < 6.28; a += .2) for (const d of [0, 1.5, 3, 4.5]) { const x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d, y = floorAt(C, x, z, .8); n++; if (y !== null && Math.abs(y) < .1 && clear(C, h.x, 1.2, h.z, x, 1.2, z) === 1) ok++; } assert.ok(ok / n > (h.posts ? .7 : .95), `${h.id}: ${ok} of ${n}`); }
});

const blow = (id, start, walk) => { // one heavy blow against somebody who only walks: no roll, no block
  const F = flat([{ max: 90000, drill: true }], start), e = F.primary, p = F.player; e.queue = id; e.sequence = 1; let q = null, hurt = 0, open = 0, warned = 0, stumble = 0;
  for (let i = 0; i < 500; i++) {
    F.step({}); F.hero.hp = F.hero.max; if (!q && e.cue) { q = e.cue; assert.equal(q.id, id); } if (!q) continue;
    if (e.cue === q && q.t < q.duration) { warned += 1 / 60; if (walk && q.t > .35) walk(p, e, 4.2 / 60); }
    hurt += F.events.filter(v => v.type === 'hurt' && v.from === e).length; stumble += F.events.filter(v => v.type === 'stumble').length; if (e.cue !== q) { open = Math.max(open, e.open, stumble ? e.stun || 0 : 0); if (e.cue) break; }
  }
  assert.ok(q, id + ' never began'); return { hurt, open, warned, stumble, q };
};
const aside = (p, e, d) => { p.x += d; }, close = (p, e, d) => { const r = Math.hypot(p.x - e.x, p.z - e.z); if (r > 1.2) { p.x -= (p.x - e.x) / r * d; p.z -= (p.z - e.z) / r * d; } }, out = (p, e, d) => { const r = Math.hypot(p.x - e.x, p.z - e.z); p.x += (p.x - e.x) / r * d; p.z += (p.z - e.z) / r * d; };

test('its heavy blows are drawn on the ground for more than a second, hit who stays and miss who walks', () => {
  for (const k of HEAVY) assert.ok(KITS[OX].strings.some(s => s.line.includes(k + '!')), k);
  for (const [id, at, walks] of [['cleave', 3.4, [aside]], ['reap', 3.6, [close, out]], ['stampede', 7, [aside]]]) {
    const stay = blow(id, at); assert.ok(stay.warned > 1, `${id}: ${stay.warned} s`); assert.ok(stay.hurt > 0, id + ' hits nobody'); assert.ok(stay.q.marks.length > 0, id + ' shows nothing on the ground');
    for (const w of walks) { const go = blow(id, at, w); assert.equal(go.hurt, 0, `${id}: ${w.name || 'walking'} does not help`); assert.ok(go.open >= .85, `${id}: open ${go.open} s`); }
  }
});

test('a charge that hits nothing makes it stumble, one that hits does not', () => { assert.equal(blow('stampede', 7).stumble, 0); assert.equal(blow('stampede', 7, aside).stumble, 1); });

test('the herd takes turns: never more than two attack, the others walk round; when one falls the rest get angry and faster, for a while', () => {
  let most = 0, moo = 0, ring = 0, kinds = new Set();
  for (let seed = 1; seed < 7; seed++) {
    const F = flat([{ pack: 3 }, { pack: 3, x: 2.7, z: 1 }, { pack: 3, x: -2.7, z: 1 }]), p = F.player; let fell = 0;
    for (let i = 0; i < 2400 && !F.result; i++) {
      F.hero.hp = F.hero.max; F.quiet = 0; const e = F.primary; p.yaw = Math.atan2(e.x - p.x, e.z - p.z); if (i % (60 + seed) === 0) p.x += .4; if (i === 900 && !fell) { fell = 1; F.primary.hp = 1; } F.step({ attack: i % 20 === 0 });
      const up = F.enemies.filter(q => q.hp > 0), busy = up.filter(q => q.cue || q.string); most = Math.max(most, busy.length); if (up.some(q => q.job === 'ring')) ring++; for (const q of up) if (q.cue) kinds.add(q.cue.id);
      for (const v of F.events) if (v.type === 'moo') { moo++; assert.ok(v.from.hp > 0 && v.from.spur > 0 && v.time >= 3 && v.time <= 10); }
    }
  }
  assert.equal(most, 2); assert.ok(ring > 600, 'nobody waits'); assert.ok(moo >= 6, moo + ' angry calls'); for (const k of HEAVY) assert.ok(kinds.has(k), k);
});

test('it is a foe and nothing else: not in the list, no page, no home to help, not to begin with, and nothing of it in the book after a look or a win', async () => {
  assert.ok(isFoe(OX) && BY_ID[OX].wild === 1); assert.deepEqual(BY_ID[OX].stages[0].name, ['Mooguard', '牛头卫']); assert.ok(!SPECIES.some(s => s.id === OX)); assert.ok(!JSON.stringify(HABITATS).includes(OX));
  const core = createCore(memoryDb()), run = (action, args, now) => core.run({ staff: 'me', action, args, now, roll: () => .4 }), w = herd(wildsAt(T0, LANDS.peak.HOMES))[0];
  await assert.rejects(run('start', { species: OX }, T0)); await run('start', { species: 'porsela' }, T0); await assert.rejects(run('scan', { wild: w.id }, T0 + 2000), e => e.code === 'bad');
});

test('beaten together: every one is paid once, gone until its next life, and leaves no friend and no page behind', async () => {
  const db = memoryDb(), core = createCore(db, undefined, async () => serverEngine), G = { now: T0 }, run = (action, args = {}) => core.run({ staff: 'me', action, args: JSON.parse(JSON.stringify(args)), now: G.now, roll: () => .4 }), m = new Map();
  await run('start', { species: 'porsela' }); await run('hero', { enter: true }); const me = () => db.S.players.me; me().hero = Object.assign(heroOf({}), { level: 60, wins: 9 });
  const s = createStore({ call: run, id: 'me', store: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, C, clock: () => G.now, patience: [4, 8] }), l = herd(wildsAt(G.now, C.homes)).filter(w => w.home === home.id), at = (x, z) => ({ x, z, y: floorAt(C, x, z, home.y + .6) });
  const a = await s.do('hunt', { ready: true, land: 'peak', version: HUNT_VERSION, map: C.seed, ids: l.map(w => w.id) }), list = l.map((w, i) => ({ id: w.id, ...at(home.x + [0, 2.6, -2.6][i], home.z + (i ? 1 : 0)), yaw: 0 }));
  const player = Object.assign(newRunner('me'), { ...at(home.x, home.z + 3), yaw: Math.PI, vx: 0, vz: 0, ground: true }), d = beginOpen(s, { C, player, ticket: { hunt: a.hunt, setup: a.setup }, animals: list, at: G.now }), F = d.F, friends = (await run('hello')).creatures?.length ?? me().party.length;
  assert.equal(F.enemies.length, 3, 'all three, and no Echo beside them');
  for (let i = 0; i < 6000 && !F.result; i++) { const p = F.player, e = F.enemies.filter(q => q.hp > 0).sort((x, y) => Math.hypot(x.x - p.x, x.z - p.z) - Math.hypot(y.x - p.x, y.z - p.z))[0], yaw = Math.atan2(e.x - p.x, e.z - p.z), far = Math.hypot(e.x - p.x, e.z - p.z) > 1.9; d.step({ attack: i % 14 === 0, dodge: i % 90 === 45, yaw, x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0 }); }
  assert.equal(F.result, 'win'); G.now += Math.ceil(F.frame / 60 * 1000) + 200; const paid = await d.finish(); assert.deepEqual(paid.fallen.map(q => q.id).sort(), l.map(w => w.id).sort()); assert.ok(paid.heroXP > 0);
  for (const w of l) assert.ok(me().gone.includes(w.id)); const bag = JSON.stringify([me().bag, me().hero.wins, me().hero.xp]), again = await run('huntEnd', { hunt: a.hunt, open: d.open, tape: 'AAAA' }); assert.ok(again.again); assert.equal(JSON.stringify([me().bag, me().hero.wins, me().hero.xp]), bag);
  assert.equal(me().spar?.[OX], undefined); assert.equal(me().pages?.[OX], undefined); assert.equal(me().book?.[OX], undefined); assert.equal((await run('hello')).creatures?.length ?? me().party.length, friends); s.close();
});
test('against the shut gate the service sees the same fight as the phone, and the leader who called the others is paid too', async () => {
  for (const g of [...C.horn.leaves, C.horn.wicket]) g.gone = false; // as echo/peak_gate.js shuts it; the service starts from a course where it stands open
  const db = memoryDb(), core = createCore(db, undefined, async () => serverEngine), G = { now: T0 }, run = (action, args = {}) => core.run({ staff: 'me', action, args: JSON.parse(JSON.stringify(args)), now: G.now, roll: () => .4 }), m = new Map();
  await run('start', { species: 'porsela' }); await run('hero', { enter: true }); const me = () => db.S.players.me; me().hero = Object.assign(heroOf({}), { level: 41, wins: 9 });
  const s = createStore({ call: run, id: 'me', store: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, C, clock: () => G.now, patience: [4, 8] }), l = herd(wildsAt(G.now, C.homes)).filter(w => w.home === home.id), at = (x, z) => ({ x, z, y: floorAt(C, x, z, home.y + .6) });
  const a = await s.do('hunt', { ready: true, land: 'peak', version: HUNT_VERSION, map: C.seed, ids: l.map(w => w.id) }), list = l.map((w, i) => ({ id: w.id, ...at(home.x + [0, 2.6, -2.6][i], home.z + (i ? 1 : 0)), yaw: 0 }));
  const player = Object.assign(newRunner('me'), { ...at(home.x, home.z + 3), yaw: Math.PI, vx: 0, vz: 0, ground: true }), d = beginOpen(s, { C, player, ticket: { hunt: a.hunt, setup: a.setup }, animals: list, at: G.now }), F = d.F, friends = (await run('hello')).creatures?.length ?? me().party.length;
  assert.equal(F.enemies.length, 3, 'all three, and no Echo beside them');
  assert.equal(d.open.shut, true); for (let i = 0; i < 90; i++) d.step({ x: C.horn.leaves[0].x - F.player.x > 0 ? .5 : -.5, z: -1 }); assert.ok(!inside(F.player), 'it went through the gate'); let called = false;
  for (let i = 0; i < 9000 && !F.result; i++) { called ||= F.enemies.some(e => e.leads && e.called); const p = F.player, e = F.enemies.filter(q => q.hp > 0).sort((x, y) => Math.hypot(x.x - p.x, x.z - p.z) - Math.hypot(y.x - p.x, y.z - p.z))[0], yaw = Math.atan2(e.x - p.x, e.z - p.z), far = Math.hypot(e.x - p.x, e.z - p.z) > 1.9; d.step({ attack: i % 14 === 0, dodge: i % 90 === 45, yaw, x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0 }); }
  assert.equal(F.result, 'win'); G.now += Math.ceil(F.frame / 60 * 1000) + 200; const paid = await d.finish(); assert.deepEqual(paid.fallen.map(q => q.id).sort(), l.map(w => w.id).sort()); assert.ok(paid.heroXP > 0);
  assert.ok(called, 'nobody called, so this says nothing'); for (const g of [...C.horn.leaves, C.horn.wicket]) g.gone = true; s.close();
});
