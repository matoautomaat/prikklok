// Fights in the open world: no button, no wait. The real rules, the real store, slow and broken lines, and people who try to cheat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { worthOf, moodOf, groupOf, fallenXP, nextXP } from '../../web/sky/echo/rules/mood.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { clear } from '../../web/sky/camera.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { createTickets } from '../../web/sky/combat/tickets.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { HUNT_PART, TICKET, NEAR_MAX } from '../../web/sky/echo/rules/hunt.js';

const C = makeCourse(), code = c => e => e.code === c, copy = o => JSON.parse(JSON.stringify(o)), T0 = 1760000000000;
const nap = ms => new Promise(r => setTimeout(r, ms));
const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
async function world({ level = 9, engine = serverEngine } = {}) {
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

test('a ticket begins nothing: no hold, no fight in the ledger, and the same question gets the same ticket', async () => {
  const G = await world(), s = G.phone(), spot = spots(G.now)[0], pace = G.me().pace.d, a = await ask(s, spot);
  assert.ok(a.ready && a.hunt && a.setup.animals.length); assert.equal(G.me().fight ?? null, null); assert.equal(G.me().hold ?? null, null); assert.equal(Object.keys(G.db.S.fights).length, 0); assert.ok(G.me().pace.d >= pace);
  G.now += 9000; assert.equal((await ask(s, spot)).hunt, a.hunt); G.now += 60000; assert.notEqual((await ask(s, spot)).hunt, a.hunt); s.close();
});
test('the first blow is on the recording, the service sees the same end, and the win is paid once', async () => {
  const G = await world(), s = G.phone(), spot = spots(G.now)[0], a = await ask(s, spot), d = begin(G, s, a, spot, { startled: true });
  assert.equal(d.F.player.vz, 3, 'you do not stop'); assert.equal(fight(G, d), 'win');
  const xp = G.me().hero.wins, out = await d.finish();
  assert.ok(out.won && out.heroXP > 0 && out.dust > 0); assert.deepEqual(out.fallen.map(q => q.id), [spot.list[0].id]); assert.equal(G.me().hero.wins, xp + 1); assert.ok(G.me().gone.includes(spot.list[0].id));
  const bag = JSON.stringify(G.me().bag), again = await G.run('huntEnd', { hunt: a.hunt, open: d.open, tape: 'AAAA' }); assert.ok(again.again); assert.equal(JSON.stringify(G.me().bag), bag); s.close();
});
test('two neighbours together: both fall, both are paid, the group is not twice one alone', async () => {
  const G = await world(), s = G.phone(), spot = spots(G.now, 2)[0]; assert.ok(spot, 'somebody lives together'); const a = await ask(s, spot), d = begin(G, s, a, spot);
  assert.ok(d.F.pack && d.F.enemies.length === 2); assert.equal(fight(G, d), 'win'); const out = await d.finish();
  assert.equal(out.fallen.length, 2); for (const e of spot.list) assert.ok(G.me().gone.includes(e.id)); const lone = worthOf({ level: d.F.enemies[0].level, mine: 9 }); assert.ok(out.fallen[0].xp < lone && out.heroXP > lone, JSON.stringify(out.fallen)); s.close();
});
test('what the screen says when one of a group falls is what the service pays, also when you go up a level in between', async () => {
  for (const [many, level, xp] of [[2, 9, 0], [2, 9, -1], [3, 20, 0], [3, 20, -1]]) {
    const G = await world({ level }), s = G.phone(), spot = spots(G.now, many).find(q => groupOf(level, C.homes.find(o => o.id === q.home).area, 'isles') >= many); assert.ok(spot, 'a group of ' + many); const h = G.me().hero; h.next = nextXP(level); if (xp) h.xp = h.next + xp;
    const a = await ask(s, spot), d = begin(G, s, a, spot), said = new Map(), step = d.step; d.step = (...q) => { const r = step.apply(d, q); for (const v of d.F.events) if (v.type === 'death') said.set(v.to.id, fallenXP({ level: v.to.level, mine: d.F.stats.level, many: spot.list.length, leads: v.to.leads })); return r; }; // as in integration.js
    fight(G, d); const out = await d.finish(); assert.ok(out.fallen.length); for (const q of out.fallen) assert.equal(said.get(q.id), q.xp, `${many} ${q.id}`); if (xp) assert.ok(G.me().hero.level > level); s.close();
  }
});
test('you run off after one has fallen: that one is paid', async () => {
  const G = await world(), s = G.phone(), spot = spots(G.now, 2)[0], a = await ask(s, spot), d = begin(G, s, a, spot), { F } = d;
  for (let i = 0; i < 4000 && F.enemies.every(e => e.hp > 0) && !F.result; i++) d.step({ attack: i % 14 === 0 });
  assert.equal(F.result, null); d.step({ escape: true }); assert.equal(F.result, 'escape'); G.now += F.frame * 17 + 100;
  const out = await d.finish(); assert.equal(out.won, false); assert.equal(out.how, 'escape'); assert.equal(out.fallen.length, 1); assert.equal(G.me().gone.length, 1); s.close();
});
test('two fights after each other, both begun without a line in between: nothing lost, nothing twice', async () => {
  const G = await world(), s = G.phone(), l = spots(G.now).filter((q, i, all) => all.findIndex(o => o.home === q.home) === i), [one, two] = l, a = await ask(s, one), b = await ask(s, two); await nap(2);
  let down = true; s.line.before = () => { if (down) throw Object.assign(new Error('geen lijn'), { code: 'network' }); };
  const d1 = begin(G, s, a, one); assert.equal(fight(G, d1), 'win'); const p1 = d1.finish(); G.now += 1500;
  const d2 = begin(G, s, b, two); assert.equal(fight(G, d2), 'win'); const p2 = d2.finish(); await nap(20);
  assert.equal(s.unsettled, 2); assert.equal(G.me().gone.length, 0); G.now += 3600e3; down = false; // an hour in the lift
  const [o1, o2] = await Promise.all([p1, p2]); assert.ok(o1.won && o2.won); assert.equal(G.me().hero.wins, 11); assert.equal(s.storage.m.get('echo.hunt.me'), '[]'); s.close();
});
test('a slow line: the answer is lost, the same recording comes again and is paid once', async () => {
  const G = await world(), s = G.phone(box(), { hang: { hunt: 60, huntEnd: 40 } }), spot = spots(G.now)[0], a = await ask(s, spot), d = begin(G, s, a, spot); fight(G, d);
  let bad = 2; s.line.after = k => k === 'huntEnd' && bad-- > 0 ? new Promise(() => {}) : null; const out = await d.finish(); assert.ok(out.won); assert.equal(G.me().hero.wins, 10); s.close();
});
test('a long recording in parts', async () => {
  const G = await world(), s = G.phone(), spot = spots(G.now)[0], a = await ask(s, spot), d = begin(G, s, a, spot); fight(G, d); let tape; const keep = s.do; s.do = (k, q) => { tape = q.tape; return keep(k, q); };
  assert.ok((await d.finish()).won); assert.ok(tape.length < HUNT_PART); s.close();
  const G2 = await world(), t = await ask(G2.phone(), spot); await assert.rejects(G2.run('huntEnd', { hunt: t.hunt, part: 0, more: true, tape: 'A'.repeat(50) }), code('bad'));
  assert.equal((await G2.run('huntEnd', { hunt: t.hunt, part: 0, more: true, tape: 'A'.repeat(HUNT_PART) })).received, 1); await assert.rejects(G2.run('huntEnd', { hunt: t.hunt, part: 2, tape: 'AAAA', open: d.open }), code('old'));
});
test('who invents something gets nothing, and nothing changes', async () => {
  const G = await world({ level: 6 }), s = G.phone(), all = spots(G.now), spot = all[0], other = all.find(q => q.home !== spot.home); G.me().hero.level = 9; /* long enough that a second of slack cannot hide it */ const a = await ask(s, spot), d = begin(G, s, a, spot); fight(G, d);
  let q; const keep = s.do; s.do = (k, v) => { q = v; return Promise.reject(new Error('held')); }; await d.finish().catch(() => {}); s.do = keep; const { open, tape } = q, before = JSON.stringify([G.me().bag, G.me().gone, G.me().hero]);
  const bad = async (name, args, codes = ['bad', 'far', 'old', 'gone']) => { await assert.rejects(G.run('huntEnd', { hunt: a.hunt, open, tape, ...args }), e => codes.includes(e.code), name); assert.equal(JSON.stringify([G.me().bag, G.me().gone, G.me().hero]), before, name); };
  const beast = (i, v) => ({ open: { ...open, animals: open.animals.map((w, k) => k === i ? { ...w, ...v } : w) } });
  await bad('an animal that is not on the ticket', beast(0, { id: other.list[0].id })); await bad('nobody', beast(0, { id: 'x.0.1' }));
  await bad('before the ticket', { open: { ...open, at: open.at - 5000 } }); await bad('in the future', { open: { ...open, at: G.now + 5000 } }); await bad('three minutes later', { open: { ...open, at: open.at + TICKET + 1 } });
  await bad('played faster than the clock', { open: { ...open, at: G.now - 200 } }); await bad('the animal lies far from its home', beast(0, { x: open.animals[0].x + 17 })); await bad('you stand far away', { open: { ...open, start: { ...open.start, x: open.start.x + 15 } } });
  await bad('faster than anybody runs', { open: { ...open, start: { ...open.start, vx: 30 } } }); await bad('not a number', { open: { ...open, start: { ...open.start, vx: 'a' } } }); await bad('up in the air', { open: { ...open, start: { ...open.start, y: open.start.y + 3 } } });
  await bad('the same one twice', { open: { ...open, animals: [open.animals[0], open.animals[0]] } }); await bad('five of them', { open: { ...open, animals: Array(5).fill(open.animals[0]) } }); await bad('no beginning', { open: null }); await bad('half the recording', { tape: tape.slice(0, tape.length >> 1) });
  await bad('somebody else', { hunt: a.hunt + 'x' }); await assert.rejects(G.core.run({ staff: 'thief', action: 'huntEnd', args: { hunt: a.hunt, open, tape }, now: G.now }), e => !!e.code);
  await assert.rejects(G.run('hunt', { ready: true, land: 'isles', version: 'x', map: C.seed, ids: spot.list.map(w => w.id) }), code('old')); await assert.rejects(G.run('hunt', { ready: true, land: 'isles', version: HUNT_VERSION, map: C.seed, ids: [spot.list[0].id, other.list[0].id] }), code('bad'));
  const out = await G.run('huntEnd', { hunt: a.hunt, open, tape, won: true, heroXP: 99999, setup: { stats: { attack: 999 } } }); assert.ok(out.won && out.heroXP < 200, 'the honest one still counts'); s.close();
});
test('two tickets for the same animal pay once, also weeks of windows later; two fights at the same moment never count both', async () => {
  const G = await world(), s = G.phone(), l = spots(G.now), spot = l[0], other = l.find(q => q.home !== spot.home), a = await ask(s, spot); G.now += 61000; const b = await ask(s, spot), c = await ask(s, other); assert.notEqual(a.hunt, b.hunt);
  const take = async (d, k = s.do) => { let q; s.do = (_, v) => { q = v; return Promise.reject(new Error('held')); }; await d.finish().catch(() => {}); s.do = k; return q; };
  const at = G.now, d1 = begin(G, s, a, spot); fight(G, d1); const q1 = await take(d1); G.now = at; const d3 = begin(G, s, c, other); fight(G, d3); const q3 = await take(d3); G.now += 20000; const d2 = begin(G, s, b, spot); fight(G, d2); const q2 = await take(d2);
  assert.ok((await G.run('huntEnd', q1)).won); await assert.rejects(G.run('huntEnd', q3), code('gone'), 'at the same moment'); await assert.rejects(G.run('huntEnd', q2), code('gone')); G.now += 3 * 3600e3; await assert.rejects(G.run('huntEnd', q2), code('gone')); assert.equal(G.me().hero.wins, 10); s.close();
});
test('an old open page: its button still works, and a ticket from before an update is not lost', async () => {
  const G = await world(), s = G.phone(), spot = spots(G.now)[0], a = await ask(s, spot), d = begin(G, s, a, spot); fight(G, d); G.me().near[0].version = 'before'; const out = await d.finish(); assert.ok(out.won && out.unchecked && !out.loot); s.close();
  const G2 = await world(), h = C.homes.find(q => q.id === spot.home), old = await G2.run('hunt', { land: 'isles', version: HUNT_VERSION, map: C.seed, enemies: [spot.list[0]], player: { id: 'me', ...spot.me, yaw: 0 } }); assert.ok(old.hunt && old.setup.start && h); assert.equal(G2.me().fight, old.hunt);
});
test('tickets on the phone: asked early, once, thrown away when they are old or you became stronger', async () => {
  const G = await world(), s = G.phone(), spot = spots(G.now)[0], ids = spot.list.map(w => w.id); let me = 'a', clock = 0; const T = createTickets({ store: s, land: 'isles', map: C.seed, me: () => me, clock: () => clock });
  T.want(spot.home, ids, G.now); T.want(spot.home, ids, G.now); assert.equal(T.get(ids, G.now), null); const t = await T.soon(ids, 500, () => G.now); assert.ok(t); T.want(spot.home, ids, G.now); assert.equal(s.line.sent.filter(k => k === 'hunt+').length, 1);
  assert.equal(T.get(ids, G.now + TICKET), null); me = 'b'; assert.equal(T.get(ids, G.now), null); T.want(spot.home, ids, G.now); const u = await T.soon(ids, 500, () => G.now); assert.ok(u && u !== t, 'you grew a level: asked anew at once, not five seconds later'); T.used(u); assert.equal(T.get(ids, G.now), null); assert.equal(await T.soon(ids, 20, () => G.now), null); s.close();
});
test('a page that is older than the service knows that it is too old, also at the next home, and does not call it a lost line', async () => {
  let clock = 0, told = 0, late = true; const T = createTickets({ store: { now: () => T0, do: async () => { if (late) throw Object.assign(new Error('old'), { code: 'old' }); return { hunt: 'h', ready: true, at: T0, setup: { version: HUNT_VERSION, map: 1, animals: [{ id: 'w' }] } }; } }, land: 'isles', map: 1, me: () => 'a', old: () => told++, clock: () => clock });
  assert.equal(T.why('one'), ''); T.want('one', ['w'], T0); await nap(1); assert.equal(told, 1); assert.equal(T.why('one'), 'old'); T.want('two', ['w'], T0); assert.equal(T.why('two'), 'old');
  late = false; clock = 61000; T.want('two', ['w'], T0); await nap(1); assert.equal(T.why('two'), ''); assert.ok(T.get(['w'], T0));
});
test('red and yellow: nobody red near the start or for somebody new, and most of the world stays calm', () => {
  const start = C.start, hero = { level: 12, wins: 20 }; let red = 0, all = 0, first = 0; for (let i = 0; i < 60; i++) for (const w of wildsAt(T0 + i * 361000, C.homes)) { const h = C.homes.find(q => q.id === w.home), m = moodOf(w, h, hero, start); all++; if (m === 'red') { red++; if (Math.hypot(h.x - start.x, h.z - start.z) < 40) first++; } assert.equal(moodOf(w, h, { level: 2, wins: 9 }, start), 'yellow'); assert.equal(moodOf(w, h, { level: 30, wins: 1 }, start), 'yellow'); if (w.temper === 'shy' || w.temper === 'calm') assert.equal(m, 'yellow'); }
  console.log('red', red, 'of', all); assert.equal(first, 0); assert.ok(red / all > .1 && red / all < .5); assert.deepEqual([1, 4, 8, 12].map(l => groupOf(l, 'moon', 'isles')), [1, 2, 3, 4]); assert.equal(groupOf(60, 'meadow', 'isles'), 2); assert.equal(groupOf(60, 'crags', 'peak'), 3);
});

test('the start of a fight fits in one picture, alone and with four', async () => {
  const G = await world({ level: 12 }), s = G.phone(), ms = [];
  for (const n of [1, 2, 3, 4]) { const spot = spots(G.now, n).find(q => !['meadow', 'camp'].includes(C.homes.find(h => h.id === q.home).area)); if (!spot) continue; G.now += 61000; const a = await ask(s, { ...spot, wild: spot.wild.slice(0, n) }), t = performance.now(), d = begin(G, s, a, spot); d.step({ attack: true }); ms.push([n, +(performance.now() - t).toFixed(1)]); d.F.result = 'escape'; C.apart?.(false); }
  console.log('start in ms (animals, ms):', JSON.stringify(ms)); assert.ok(ms.length >= 2 && ms.every(q => q[1] < 50), JSON.stringify(ms)); s.close();
});

test('off the edge after one of two has fallen: that one is paid, the other stays; and a cut recording without a fallen one is refused', async () => {
  const G = await world(), s = G.phone(), spot = spots(G.now, 2)[0], a = await ask(s, spot), d = begin(G, s, a, spot); assert.equal(d.broken(), null);
  const { F } = d; for (let i = 0; i < 5000 && F.enemies.every(e => e.hp > 0); i++) { const e = F.enemies.reduce((x, y) => Math.hypot(x.x - F.player.x, x.z - F.player.z) < Math.hypot(y.x - F.player.x, y.z - F.player.z) ? x : y), h = Math.atan2(e.x - F.player.x, e.z - F.player.z), far = Math.hypot(e.x - F.player.x, e.z - F.player.z) > 2; d.step({ x: far ? Math.sin(h) : 0, z: far ? Math.cos(h) : 0, attack: i % 8 === 0 }); }
  assert.equal(F.result, null); for (let i = 0; i < 40; i++) d.step({ x: 1 }); G.now += F.frame * 17 + 300; const out = await d.broken(); C.apart?.(false);
  assert.equal(out.how, 'escape'); assert.equal(out.fallen.length, 1); assert.equal(G.me().hero.wins, 10); assert.equal(G.me().gone.length, 1); s.close();
});

test('the end of the last fight is stuck on a bad line: the next ticket does not wait behind it, and both are paid in the end', async () => {
  const G = await world(), s = G.phone(), [one, two] = spots(G.now), a = await ask(s, one), d = begin(G, s, a, one); fight(G, d); C.apart?.(false);
  let open = null; const held = new Promise(r => { open = r; }); s.line.before = async action => { if (action === 'huntEnd') await held; };
  const first = d.finish(); await nap(5); assert.equal(s.unsettled, 1);
  const b = await Promise.race([ask(s, two), nap(400)]); assert.ok(b?.ready, 'the ticket came while the end was waiting');
  const e = begin(G, s, b, two); fight(G, e); C.apart?.(false); const second = e.finish(); open(); s.line.before = null;
  assert.equal((await first).how, 'win'); assert.equal((await second).how, 'win'); assert.equal(G.me().hero.wins, 11); assert.equal(s.unsettled, 0); s.close();
});
