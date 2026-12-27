// TOGETHER: fighting along with a friend in the open world (web/sky/echo/mates_along.js). Your part is of your own level, pays what it was, and the service plays it again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { worthOf, partOf, PART, groupOf } from '../../web/sky/echo/rules/mood.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { clear } from '../../web/sky/camera.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { NEAR_MAX } from '../../web/sky/echo/rules/hunt.js';

const C = makeCourse(), code = c => e => e.code === c, copy = o => JSON.parse(JSON.stringify(o)), T0 = 1760000000000;
const nap = ms => new Promise(r => setTimeout(r, ms));
const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
async function world({ level = 45, engine = serverEngine } = {}) {
  const G = { now: T0, db: memoryDb(), core: null };
  G.core = createCore(G.db, undefined, async () => engine);
  G.run = (action, args = {}) => G.core.run({ staff: 'me', action, args: copy(args), now: G.now, roll: () => .4 });
  G.me = () => G.db.S.players.me;
  G.phone = (storage = box(), extra = {}) => {
    const line = { sent: [], before: null, after: null }, call = async (action, args) => { line.sent.push(action + (args.ready ? '+' : '')); if (line.before) await line.before(action, args); const a = await G.run(action, args); if (line.after) await line.after(action, args); return a; };
    return Object.assign(createStore({ call, id: 'me', store: storage, C, clock: () => G.now, patience: [4, 8], ...extra }), { line, storage });
  };
  await G.run('start', { species: 'porsela' }); await G.run('hero', { enter: true });
  G.me().hero = Object.assign(heroOf({}), { level, wins: 9 });
  return G;
}
// Who lives together, and where you can stand to fight them.
function spots(now, many = 1, area = null) {
  const by = Map.groupBy(wildsAt(now, C.homes), w => w.home), out = [];
  for (const [home, l] of by) {
    const h = C.homes.find(q => q.id === home); if (l.length < many || area && h.area !== area || h.kind === 'water' || h.kind === 'air') continue;
    const at = (a, d) => { const x = h.x + Math.sin(a) * d, z = h.z + Math.cos(a) * d; return { x, z, y: floorAt(C, x, z, h.y + .4) }; };
    const list = l.slice(0, many).map((w, i) => ({ id: w.id, ...(i ? at(i * 2.1, 1.6) : { x: h.x, y: h.y, z: h.z }), yaw: 0 })), me = at(Math.PI, 2);
    if ([...list.slice(1), me].every(q => Math.abs(q.y - h.y) < .5 && clear(C, h.x, h.y + 1, h.z, q.x, q.y + 1, q.z) === 1)) out.push({ home, list, me, wild: l });
  }
  return out;
}
const ask = (s, spot) => s.do('hunt', { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids: spot.wild.slice(0, NEAR_MAX).map(w => w.id) });
function begin(G, s, a, spot, more = {}) {
  const player = Object.assign(newRunner('me'), { ...spot.me, yaw: 0, vx: 0, vz: 3, ground: true });
  return beginOpen(s, { C, player, ticket: { hunt: a.hunt, setup: a.setup }, animals: spot.list, at: G.now, ...more });
}
function fight(G, d, max = 5000) {
  const { F } = d;
  for (let i = 0; i < max && !F.result; i++) { const e = F.enemies.filter(q => q.hp > 0).sort((a, b) => Math.hypot(a.x - F.player.x, a.z - F.player.z) - Math.hypot(b.x - F.player.x, b.z - F.player.z))[0], yaw = Math.atan2(e.x - F.player.x, e.z - F.player.z), far = Math.hypot(e.x - F.player.x, e.z - F.player.z) > 1.9; d.step({ attack: i === 0 || i % 14 === 0, x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, dodge: i % 97 === 50 }); }
  G.now += Math.ceil(F.frame / 60 * 1000) + 200;
  return F.result;
}

test('your part is never far above your own level; what is weak for you is weak beside a friend too', () => {
  for (const l of [1, 5, 20, 60]) for (let w = 1; w < 60; w++) { const p = partOf(l, w); assert.ok(p <= Math.max(l + PART.up, w - PART.under) && p >= 1); if (w <= l + PART.up) assert.equal(p, w, 'up to your level it is what it is'); }
  assert.equal(partOf(1, 13), 3, 'a beginner is helped'); assert.equal(partOf(10, 38), 26, 'level 10 does not beat level 38 because somebody stands beside him');
});
test('somebody of level 1 fights along against a strong animal and against a group: a real fight, played again by the service, and paid for what it was', async () => {
  const G = await world({ level: 1 }), s = G.phone(), spot = spots(G.now, 2, 'crags')[0] || spots(G.now, 2, 'grove')[0]; assert.ok(spot); const wild = spot.wild[0].level; assert.ok(wild > 6);
  const a = await ask(s, spot); assert.equal(groupOf(1, 'crags', 'isles'), 1); const loose = { ...a, setup: { ...a.setup, animals: a.setup.animals.map(({ herd, chief, ...w }) => w) } }; assert.throws(() => begin(G, s, loose, spot), 'alone two at once is too much for level 1'); if (a.setup.animals[0].herd) assert.equal(begin(G, s, a, spot).F.enemies.length, 2, 'PACKS: who strikes one of a pack has them all, whatever his level');
  const d = begin(G, s, a, spot, { along: true }); assert.equal(d.F.enemies.length, 2); for (const e of d.F.enemies) { assert.ok(e.level <= 1 + PART.up); assert.ok(e.lives >= wild - 6); }
  assert.equal(fight(G, d, 9000), 'win'); const out = await d.finish(); assert.equal(out.fallen.length, 2); assert.ok(out.won); const most = (a.setup.animals[0].chief ? 2.5 : 2) /* PACKS: its leader counts one and a half times */ * .7 * worthOf({ level: 1 + PART.up, mine: 1 }); assert.ok(out.heroXP <= most + 1, out.heroXP + ' of at most ' + most); assert.ok(out.heroXP > 35); for (const e of spot.list) assert.ok(G.me().gone.includes(e.id)); s.close();
});
test('somebody of level 40 beside a beginner: his own part falls at once, and is worth next to nothing', async () => {
  const G = await world({ level: 40 }), s = G.phone(), spot = spots(G.now, 1, 'meadow')[0], a = await ask(s, spot), d = begin(G, s, a, spot, { along: true }); const wild = spot.wild[0].level; assert.ok(wild <= 28); assert.equal(d.F.primary.level, wild);
  assert.equal(fight(G, d, 9000), 'win'); assert.ok(d.F.frame < 8 * 60, d.F.frame / 60 + ' s'); const out = await d.finish(); assert.ok(out.won); assert.equal(out.fallen[0].xp, worthOf({ level: wild, mine: 40 })); assert.ok(out.fallen[0].xp <= 3); s.close();
});
test('nobody can say afterwards that it was the easier or the dearer one', async () => {
  for (const [first, then] of [[true, undefined], [undefined, true]]) { // recorded so, sent so
    const G = await world({ level: 3 }), s = G.phone(), spot = spots(G.now, 1, 'grove')[0], a = await ask(s, spot), d = begin(G, s, a, spot, { along: !!first }); fight(G, d, 9000);
    const before = JSON.stringify([G.me().hero.xp, G.me().bag, G.me().gone]);
    d.open.along = then; if (!then) delete d.open.along; const out = await d.finish().catch(e => ({ refused: e.code })); if (!out.refused && out.won) assert.ok(out.heroXP <= 35 + 2 * spot.wild[0].level); else assert.equal(JSON.stringify([G.me().hero.xp, G.me().bag, G.me().gone]), before); s.close();
  }
  const G = await world({ level: 3 }), s = G.phone(), spot = spots(G.now, 1, 'grove')[0], a = await ask(s, spot), d = begin(G, s, a, spot, { along: 'yes' }); assert.equal(d.open.along, true, 'only yes or nothing is written down'); s.close();
});
test('two people beat the same animal: each is paid in full for his own level, each once', async () => {
  const G = await world({ level: 20 }), H = await world({ level: 4 }), spot = spots(G.now, 1, 'grove').find(q => !q.wild[0].herd) /* PACKS: one that is alone is paid in full */, paid = []; assert.ok(spot);
  for (const W of [G, H]) { const s = W.phone(), a = await ask(s, spot), d = begin(W, s, a, spot, { along: true }); assert.equal(fight(W, d, 9000), 'win'); const out = await d.finish(); paid.push([out.heroXP, worthOf({ level: partOf(W === G ? 20 : 4, spot.wild[0].level), mine: W === G ? 20 : 4 })]); const again = await W.run('huntEnd', { hunt: a.hunt, open: d.open, tape: 'AAAA' }); assert.ok(again.again); s.close(); }
  for (const [got, full] of paid) assert.equal(got, full); assert.ok(paid[1][0] > paid[0][0], 'the same animal is worth more to who is nearer to it');
});
