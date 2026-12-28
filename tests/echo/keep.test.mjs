// The demon castle through the real service: a ticket for a yard, the fight on the real ground, the recording played again, one reward a life.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import * as SERVER from '../../supabase/functions/echo/rules/keep.js';
import * as PAGE from '../../web/sky/echo/rules/keep.js';
import '../../web/sky/combat/rt_keep.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { clear } from '../../web/sky/camera.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';

const C = makeCourse(), copy = o => JSON.parse(JSON.stringify(o)), T0 = 1760000000000, code = c => e => e.code === c;
function flat(half) { // somewhere flat and open on the isles: the castle has no ground yet
  for (const h of C.homes) for (const [u, v] of [[0, 0], [4, 0], [0, 4], [-4, 0], [0, -4]]) {
    const at = { x: h.x + u, z: h.z + v }; at.y = floorAt(C, at.x, at.z, h.y + .6); if (!Number.isFinite(at.y) || at.y < .3) continue; let ok = true;
    for (let a = 0; a < 16 && ok; a++) for (const d of [half * .4, half * .8, half]) { const x = at.x + Math.sin(a * .3927) * d, z = at.z + Math.cos(a * .3927) * d, y = floorAt(C, x, z, at.y + .5); if (!(Math.abs(y - at.y) < .45) || clear(C, at.x, at.y + 1, at.z, x, y + 1, z) !== 1) { ok = false; break; } }
    if (ok) return at;
  } return null;
}
const spot = flat(6), YARD = { id: 'try', land: 'isles', ...spot, half: 6, level: 20 };
for (const K of [SERVER, PAGE]) K.YARDS.push(YARD);
async function world() {
  const G = { now: T0, db: memoryDb() }; G.core = createCore(G.db, undefined, async () => serverEngine);
  G.run = (action, args = {}) => G.core.run({ staff: 'me', action, args: copy(args), now: G.now, roll: () => .4 }); G.me = () => G.db.S.players.me;
  const m = G.phone = new Map(); G.store = createStore({ call: G.run, id: 'me', store: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, C, clock: () => G.now, patience: [4, 8] });
  await G.run('start', { species: 'porsela' }); await G.run('hero', { enter: true }); G.me().hero = Object.assign(heroOf({}), { level: 45, wins: 9 }); return G;
}
const ask = (G, foes) => G.store.do('hunt', { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids: foes.map(w => w.id) });
function begin(G, a, foes) {
  const me = { x: spot.x, z: spot.z + 4.5 }; me.y = floorAt(C, me.x, me.z, spot.y + .5);
  return beginOpen(G.store, { C, player: Object.assign(newRunner('me'), { ...me, yaw: Math.PI, vx: 0, vz: 0, ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: foes.map(w => ({ id: w.id, ...w.at, y: floorAt(C, w.at.x, w.at.z, spot.y + .5), yaw: 0 })), at: G.now });
}
function fight(G, d) {
  const { F } = d; for (let i = 0; i < 6000 && !F.result; i++) { const p = F.player, e = F.enemies.filter(q => q.hp > 0).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0], yaw = Math.atan2(e.x - p.x, e.z - p.z), far = Math.hypot(e.x - p.x, e.z - p.z) > 1.7; d.step({ x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, aim: yaw, attack: i % 9 === 0 }); }
  G.now += Math.ceil(F.frame / 60 * 1000) + 200; return F.result;
}
test('there is somewhere flat to try it', () => assert.ok(spot));
test('the phone and the service see the same demons, and they come back after ninety seconds', () => {
  const a = PAGE.foesAt(T0, 'isles'); assert.deepEqual(a, SERVER.foesAt(T0, 'isles')); assert.ok(a.length > 1 && a.length <= PAGE.GROUP); assert.equal(PAGE.foesAt(T0, 'peak').length, 0);
  assert.ok(PAGE.foesAt(T0 + 90000, 'isles').every(w => !a.some(q => q.id === w.id))); assert.equal(PAGE.foeById('keep.no.0.0.1', T0), null); assert.equal(PAGE.foeById({}, T0), null);
});
test('a group is fought, seen by the service and paid once', async () => {
  const G = await world(), foes = PAGE.foesAt(G.now, 'isles'), a = await ask(G, foes); assert.equal(a.setup.animals.length, foes.length);
  const d = begin(G, a, foes); assert.ok(d.F.horde.keep && d.F.enemies.every(e => e.demon)); assert.equal(fight(G, d), 'win');
  const wins = G.me().hero.wins, out = await d.finish(); assert.ok(out.won, JSON.stringify(out)); assert.equal(out.fallen.length, foes.length); assert.ok(out.heroXP > 0 && G.me().hero.wins === wins + 1);
  assert.ok(!Object.keys(G.me().spar || {}).some(k => k.startsWith('wick'))); await assert.rejects(ask(G, foes), code('gone')); G.store.close();
});
test('a group that you stand before stays 54 seconds longer (echo/wild.js): the service still takes the fight, and pays it once', async () => {
  const G = await world(), foes = PAGE.foesAt(G.now, 'isles'); G.now = foes[0].until + 53500; assert.ok(!PAGE.foesAt(G.now, 'isles').some(q => foes.some(w => w.id === q.id))); const a = await ask(G, foes); assert.equal(a.setup.animals.length, foes.length);
  const d = begin(G, a, foes); assert.equal(fight(G, d), 'win'); const out = await d.finish(); assert.ok(out.won, JSON.stringify(out)); assert.equal(out.fallen.length, foes.length); await assert.rejects(ask(G, foes)); G.store.close();
});
test('the long film ends a fight in the castle: the recording is on the phone before it begins, but never for a hall of the Hundred Wicks', async () => {
  const laid = G => [...G.phone.entries()].filter(([k]) => k.startsWith('echo.hunt.')).flatMap(([, v]) => JSON.parse(v || '[]'));
  for (const hall of [false, true]) {
    const G = await world(), foes = PAGE.foesAt(G.now, 'isles'), a = await ask(G, foes), d = begin(G, a, foes); for (let i = 0; i < 20; i++) d.step({ attack: i % 9 === 0 });
    if (hall) d.F.horde.ticket = true; assert.equal(laid(G).length, 0); d.hold(); d.hold(); const l = laid(G);
    if (hall) assert.equal(l.length, 0); else { assert.equal(l.length, 1); assert.equal(l[0].args.hunt, a.hunt); assert.ok(l[0].args.tape && l[0].args.open && l[0].args.rid); }
    G.store.close();
  }
});
test('who cheats gets nothing: a demon that is not there, from far away, or somebody added to the group', async () => {
  const G = await world(), foes = PAGE.foesAt(G.now, 'isles'); await assert.rejects(ask(G, [{ id: foes[0].id.replace(/\d+$/, '3') }]), code('gone'));
  const a = await ask(G, foes); await assert.rejects(G.run('huntEnd', { hunt: a.hunt, open: { at: G.now, start: { x: spot.x + 60, y: spot.y, z: spot.z, yaw: 0 }, animals: foes.map(w => ({ id: w.id, ...w.at, yaw: 0 })) }, tape: 'AAAA' }));
  await assert.rejects(G.run('huntEnd', { hunt: a.hunt, open: { at: G.now, start: { ...spot, yaw: 0 }, animals: [...foes.map(w => ({ id: w.id, ...w.at, yaw: 0 })), { id: 'keep.try.9.9.9', ...spot, yaw: 0 }] }, tape: 'AAAA' }), code('bad')); G.store.close();
});

// ---- the four lords. The castle has no ground yet, so their court is a flat square made here; the ticket is the real one.
import { GIANT, GIANTS, KEEP_LORDS, WILD_GIANTS } from '../../web/sky/echo/rules/giants.js';
import { giantFor } from '../../web/sky/echo/rules/hunt.js';
import { openSetup } from '../../web/sky/combat/profile_open.js';
import { fightPath } from '../../web/sky/combat/profile_path.js';
import { createKit } from '../../web/sky/kit.js';
function court(id) {
  const K = createKit({ seed: 77 }), floor = K.box(0, 20, 0, 12, 12, { h: 2, look: 'none', surf: 'normal' }); K.checkpoint(floor, 9);
  const C = K.seal({ finish: { x: 0, y: 20, z: -9999 }, sea: () => -20, wide: 60 }); C.seed = 77; C.open = true; C.key = 'court'; C.start = { x: 0, y: 20, z: 9, yaw: Math.PI }; C.homes = [];
  C.guards = [{ id, giant: true, x: 0, y: 20, z: 0, yaw: 0, stand: { x: 0, y: 20, z: 9, yaw: Math.PI }, half: 12 }]; return C;
}
test('the lords are giants of their own: in no list of the five, and only from their lair', () => {
  for (const g of KEEP_LORDS) {
    assert.equal(GIANT[g.id], g); assert.ok(![...GIANTS, ...WILD_GIANTS].some(q => q.id === g.id)); for (const l of [g.name, g.hint, g.note, ...g.hints]) assert.equal(l.length, 2);
    assert.throws(() => giantFor({ lair: null, giants: {} }, g.id, T0, {}), code('far')); const w = giantFor({ lair: { id: g.id, at: T0 }, giants: {} }, g.id, T0, {}); assert.ok(w.demon && w.boss === g.id && w.level === g.level);
  }
});
test('every lord fights in its court with an ordinary ticket, and the same again gives the same', () => {
  for (const g of KEEP_LORDS) {
    const once = () => {
      const C = court(g.id), w = giantFor({ lair: { id: g.id, at: T0 }, giants: {} }, g.id, T0, {}), ticket = { version: HUNT_VERSION, map: C.seed, seed: 5, land: 'castle', animals: [w], stats: { level: g.level, hp: 4000 /* it stands in everything */, attack: 6, crit: .1, critDamage: 1.5, skills: [1], ranks: {} } };
      const { F, advance } = fightPath(C, openSetup(C, ticket, { at: T0, start: { x: 0, y: 20, z: 6, yaw: Math.PI }, animals: [{ id: g.id, x: 0, y: 20, z: 0, yaw: 0 }] })), acts = new Set(); let far = 0;
      for (let i = 0; i < 60 * 150 && !F.result; i++) { const p = F.player, e = F.horde.boss, yaw = Math.atan2(e.x - p.x, e.z - p.z), d = Math.hypot(e.x - p.x, e.z - p.z), near = d < 2.6; advance({ x: near ? 0 : Math.sin(yaw), z: near ? 0 : Math.cos(yaw), aim: yaw, attack: i % 9 === 0, dodge: i % 80 === 0 }); for (const v of F.events) acts.add(v.type); for (const q of F.enemies) if (q.hp > 0) far = Math.max(far, Math.abs(q.x), Math.abs(q.z)); }
      return { result: F.result, t: Math.round(F.t), far, phase: F.primary.phase, acts, sum: JSON.stringify([F.frame, F.hero.hp, F.player.x, F.enemies.map(e => [e.id, e.x, e.z, e.hp])]) };
    }; const a = once(), b = once(); assert.equal(a.sum, b.sum, g.id); assert.ok(a.acts.has('phase'), g.id + ' never changed ' + a.t); assert.ok(a.far <= 12.5, g.id + ' left its court: ' + a.far); assert.ok(a.result, g.id); if (process.env.TELL) console.log(g.id, a.result, a.t, 'phase', a.phase, 'far', a.far.toFixed(1));
  }
});
test('on the real ground: every group stands whole on its slab, every lord in its court, and nobody leaves it', async () => {
  const { makeCourse } = await import('../../web/sky/places/castle.js'), { COURTS, YARDS } = await import('../../web/sky/echo/rules/keep_places.js'), C = makeCourse();
  for (const q of COURTS) { const g = C.guards.find(o => o.id === q.id); assert.ok(g?.giant && GIANT[q.id].level === q.level, q.id); assert.ok(g.begins + .5 < Math.hypot(q.stand.x - q.x, q.stand.z - q.z), q.id + ': after a loss you would stand in the next fight'); assert.ok(g.half - g.begins >= 4, q.id + ': no room to walk past'); }
  const at = (animals, start, list) => ({ version: HUNT_VERSION, map: C.seed, seed: 5, land: 'castle', animals, stats: { level: 45, hp: 4000, attack: 6, crit: .1, critDamage: 1.5, skills: [1], ranks: {} } });
  const run = (setup, half, m, id) => { const { F, advance } = fightPath(C, setup); let far = 0, low = 0; for (let i = 0; i < 60 * 40 && !F.result; i++) { const p = F.player, e = F.enemies.filter(q => q.hp > 0).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!e) break; const yaw = Math.atan2(e.x - p.x, e.z - p.z), near = Math.hypot(e.x - p.x, e.z - p.z) < 2.4; advance({ x: near ? 0 : Math.sin(yaw), z: near ? 0 : Math.cos(yaw), aim: yaw, attack: i % 9 === 0 }); for (const q of F.enemies) if (q.hp > 0) { far = Math.max(far, Math.abs(q.x - m.x), Math.abs(q.z - m.z)); low = Math.min(low, q.y - m.y); } } assert.ok(far <= half + .6, id + ' left its place: ' + far); assert.ok(low > -.5, id + ' fell: ' + low); return F; };
  for (const y of YARDS.filter(q => q.land === 'castle')) {
    const l = PAGE.foesAt(T0, 'castle').filter(w => w.home === y.id); assert.ok(l.length, y.id); if (y.role === 'guard') assert.equal(l.length, 1);
    const F = run(openSetup(C, at(l), { at: T0, start: { x: y.x + y.half - 1, y: y.y, z: y.z, yaw: -Math.PI / 2 }, animals: l.map(w => ({ id: w.id, ...w.at, yaw: 0 })) }), y.half, y, y.id); if (process.env.TELL) console.log(y.id, l.map(w => w.species).join(' '), F.result, Math.round(F.t));
  }
  for (const q of COURTS) { const w = giantFor({ lair: { id: q.id, at: T0 }, giants: {} }, q.id, T0, {}); const F = run(openSetup(C, at([w]), { at: T0, start: q.stand, animals: [{ id: q.id, x: q.x, y: q.y, z: q.z, yaw: q.yaw }] }), q.half, q, q.id); if (process.env.TELL) console.log(q.id, F.result, Math.round(F.t)); }
});
test('a lord on the real ground is paid once by the real service, and a win with a life that was refilled is not', async () => {
  const { makeCourse } = await import('../../web/sky/places/castle.js'), C = makeCourse(), { COURTS } = await import('../../web/sky/echo/rules/keep_places.js'), q = COURTS[0];
  const gear = Object.fromEntries(['helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact', 'cloak', 'offhand'].map(k => [k, k + 5])); gear.weapon = 'sword5';
  const go = async (cheat, off = false) => {
    let falls = 0; const G = { now: T0, db: memoryDb() }; G.core = createCore(G.db, undefined, async () => serverEngine); G.run = (action, args = {}) => G.core.run({ staff: 'me', action, args: copy(args), now: G.now, roll: () => .4 }); const m = new Map(), store = createStore({ call: G.run, id: 'me', store: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, C, clock: () => G.now, patience: [4, 8] });
    await store.do('start', { species: 'porsela' }); await store.do('hero', { enter: true }); const me = () => G.db.S.players.me; me().hero = Object.assign(heroOf({}), { level: cheat ? 12 : 60, wins: 99, ...(cheat ? {} : { gear, bag: Object.values(gear), found: Object.values(gear) }) });
    const ticket = ids => store.do('hunt', { ready: true, land: 'castle', version: HUNT_VERSION, map: C.seed, ids });
    await assert.rejects(ticket([q.id]), code('far')); await store.do('lair', { id: q.id }); const a = await ticket([q.id]);
    const d = beginOpen(store, { C, player: Object.assign(newRunner('me'), { ...q.stand, vx: 0, vz: 0, ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: [{ id: q.id, x: q.x, y: q.y, z: q.z, yaw: q.yaw }], at: G.now }), { F } = d;
    for (let i = 0; i < 60 * 175 && !F.result; i++) { const p = F.player, e = F.enemies.filter(o => o.hp > 0).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0], yaw = Math.atan2(e.x - p.x, e.z - p.z), far = Math.hypot(e.x - p.x, e.z - p.z) > 2; if (cheat) F.hero.hp = F.hero.max; if (off && !falls && i > 60) { if (p.hops) falls = i; const near = p.z < q.z + q.half + .6; d.step({ x: 0, z: near ? 1 : 0, aim: 0, up: near && i % 40 < 10 }); continue; } if (falls && !p.ground) { d.step({ x: 0, z: p.y > q.y + .1 ? -1 : 0, aim: yaw, up: p.vy < 0 && i % 20 < 10 }); continue; } d.step({ x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, aim: yaw, attack: i % 9 === 0, dodge: i % 52 === 0 }); }
    G.now += Math.ceil(F.frame / 60 * 1000) + 200; const xp = me().hero.xp, out = await d.finish().catch(e => ({ code: e.code })); store.close(); return { F, out, me: me(), xp, falls };
  };
  const off = await go(false, true); assert.ok(off.falls, 'nobody fell'); assert.equal(off.F.result, 'win'); assert.ok(off.out.won, 'off the court and hopped back, and the service sees the same: ' + JSON.stringify(off.out));
  const won = await go(false); assert.equal(won.F.result, 'win'); assert.ok(won.out.won && won.out.first && won.out.heroXP > 0 && won.out.core > 0, JSON.stringify(won.out)); assert.equal(won.me.giants.knell.n, 1); assert.ok(won.me.hero.wins === 100);
  const no = await go(true); assert.equal(no.F.result, 'win'); assert.equal(no.out.code, 'bad'); assert.equal(no.me.giants.knell.n, 0); assert.equal(no.me.hero.xp, no.xp);
});
test('the lava in a fight takes a third of your life, never the last bit, once until you stand again, and you hop back; the same again gives the same', async () => {
  const { makeCourse } = await import('../../web/sky/places/castle.js'), C = makeCourse(), { YARDS } = await import('../../web/sky/echo/rules/keep_places.js'), y = YARDS[0], l = PAGE.foesAt(T0, 'castle').filter(w => w.home === y.id);
  const once = low => {
    const { F, advance } = fightPath(C, openSetup(C, { version: HUNT_VERSION, map: C.seed, seed: 5, land: 'castle', animals: l, stats: { level: 45, hp: 900, attack: 1, crit: 0, critDamage: 1.5, skills: [1], ranks: {} } }, { at: T0, start: { x: y.x, y: y.y, z: y.z + 4, yaw: 0 }, animals: l.map(w => ({ id: w.id, ...w.at, yaw: 0 })) })); for (const e of F.enemies) e.rest = 99;
    for (let i = 0; i < 20; i++) advance({ x: 0, z: 0 }); if (low) F.hero.hp = 200; const was = F.hero.hp; F.player.z = y.z + 6.5; F.player.y = y.y - 1; let least = was, back = 0; for (let i = 0; i < 480; i++) { advance({ x: 0, z: F.player.y > y.y ? -.7 : 0 }); if (!least || F.hero.hp < least) least = F.hero.hp; back = Math.max(back, F.player.hops); } return { was, least, back, y: F.player.y, sum: JSON.stringify([F.frame, F.hero.hp, F.player.x, F.player.z]) };
  }; const a = once(false), b = once(true); assert.equal(a.sum, once(false).sum); assert.ok(a.back > 0 && Math.abs(a.y - y.y) < .3, JSON.stringify(a)); assert.equal(a.was - a.least, 300, JSON.stringify(a)); assert.equal(b.least, 1, JSON.stringify(b));
});
test('who falls from the highest yards in a fight, looks round for four seconds and rides the hot air up again is still in that fight; who stays down is not', async () => {
  const { makeCourse } = await import('../../web/sky/places/castle.js'), C = makeCourse(), { COURTS, YARDS } = await import('../../web/sky/echo/rules/keep_places.js');
  for (const [id, wait] of [['vhorrak', 4], ['vhorrak', 7], ['dc11', 4], ['dc12', 4], ['dc12', 7], ['dc12', 60]]) for (const a of [0, 6, 10, 15]) {
    const lord = COURTS.find(q => q.id === id), q = lord || YARDS.find(y => y.id === id), l = lord ? [giantFor({ lair: { id, at: T0 }, giants: {} }, id, T0, {})] : PAGE.foesAt(T0, 'castle').filter(w => w.home === id), sx = Math.sin(a * Math.PI / 8), sz = Math.cos(a * Math.PI / 8);
    const { F, advance } = fightPath(C, openSetup(C, { version: HUNT_VERSION, map: C.seed, seed: 5 + a, land: 'castle', animals: l, stats: { level: 60, hp: 60000, attack: 1, crit: 0, critDamage: 1.5, skills: [1], ranks: {} } }, { at: T0, start: lord ? q.stand : { x: q.x, y: q.y, z: q.z + q.half - 1, yaw: Math.PI }, animals: lord ? [{ id, x: q.x, y: q.y, z: q.z, yaw: q.yaw }] : l.map(w => ({ id: w.id, ...w.at, yaw: 0 })) })), p = F.player;
    let off = 0, low = 0, back = false; for (let i = 0; i < 60 * 45 && !F.result && !back; i++) {
      const m = Math.max(Math.abs(p.x - q.x), Math.abs(p.z - q.z)), tap = i % 30 < 8; if (!off) { if (p.y < q.y - 2) off = i; const out = m > q.half + 1; advance({ x: out ? 0 : sx, z: out ? 0 : sz, up: !out && i % 40 < 8 }); continue; }
      if (!low) { if (p.hops || p.ground) low = i; advance({ x: 0, z: 0 }); continue; } if (i - low < wait * 60) { advance({ x: 0, z: 0 }); continue; } back = !!p.ground && Math.abs(p.y - q.y) < .3 && m <= q.half + .5; const v = C.demon.vents.filter(o => o.y1 > q.y - 1).sort((o, n) => Math.hypot(o.x - p.x, o.z - p.z) - Math.hypot(n.x - p.x, n.z - p.z))[0], up = p.y < q.y + .3, to = !up ? q : p.lift && p.y < v.y1 - 1.5 ? p : v, d = Math.hypot(to.x - p.x, to.z - p.z) || 1, n = Math.min(1, d) / d;
      advance({ x: (to.x - p.x) * n, z: (to.z - p.z) * n, up: p.ground ? tap : !p.lift && p.vy < -1 && i % 30 < 15 }); }
    assert.ok(off, `${id} ${a}: nobody fell`); if (wait > 20) assert.ok(F.result === 'escape' || p.lift, `${id} ${a}: a fight that never ends`); /* or the hops ended in the hot air, up beside them */ else assert.ok(back && !F.result, `${id} ${a} after ${wait} s: ${F.result} at ${p.y.toFixed(1)}`);
  }
});
test('a fight that begins with a jump off the yard: the lava lets you hop, no wind carries you out of the castle, and the phone and the service agree', async () => {
  const { makeCourse } = await import('../../web/sky/places/castle.js'), C = makeCourse(), { YARDS } = await import('../../web/sky/echo/rules/keep_places.js'), sums = [];
  for (const known of [false, true]) for (const y of YARDS.filter(q => q.land === 'castle')) { const l = PAGE.foesAt(T0, 'castle').filter(w => w.home === y.id), me = Object.assign(newRunner('me'), known ? { firm: { x: 1, y: 1, z: 1 }, breeze: { x: -30, z: 0, over: true } } : {});
    const { F, advance } = fightPath(C, openSetup(C, { version: HUNT_VERSION, map: C.seed, seed: 5, land: 'castle', animals: l, stats: { level: 60, hp: 60000, attack: 1, crit: 0, critDamage: 1.5, skills: [1], ranks: {} } }, { at: T0, start: { x: y.x, y: y.y, z: y.z + y.half - .6, yaw: Math.PI }, animals: l.map(w => ({ id: w.id, ...w.at, yaw: 0 })) }), me);
    for (let i = 0; i < 240 && !F.result; i++) { advance({ x: 0, z: i < 40 ? 1 : 0, up: i < 12 }); assert.ok(!F.player.breeze || F.player.breeze.bow, y.id + ': the wind of the turtle'); } sums.push(y.id + JSON.stringify([F.frame, F.player.x, F.player.y, F.player.z, F.hero.hp])); }
  assert.deepEqual(sums.slice(0, sums.length / 2), sums.slice(sums.length / 2));
});
test('who tests the game with everything open fights in the castle at its level, others at their own', async () => {
  const { makeCourse } = await import('../../web/sky/places/castle.js'), C = makeCourse();
  const level = async (open, land = 'castle') => { const G = { now: T0, db: memoryDb() }; G.core = createCore(G.db, undefined, async () => serverEngine); const run = (action, args = {}) => G.core.run({ staff: 'me', tester: open !== null, action, args: copy(args), now: G.now, roll: () => .4 });
    await run('start', { species: 'porsela' }); await run('hero', { enter: true }); G.db.S.players.me.hero.level = 10; if (open) await run('hero', { open: true }); await run('lair', { id: 'knell' });
    return (await run('hunt', { ready: true, land, version: HUNT_VERSION, map: C.seed, ids: ['knell'] })).setup.stats.level; };
  assert.equal(await level(true), GIANT.knell.level); assert.equal(await level(false), 10); assert.equal(await level(null), 10);
});
