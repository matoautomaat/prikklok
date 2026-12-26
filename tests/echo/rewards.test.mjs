// What a won fight gives and what dust is for: new, back, double, a level's gift, a goal you pick, things made better, five small effects.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, SLOTS, heroOf, statsOf, reward, gain, changeHero, goalOf, goalFor, improveCost, makeCost, statsOfItem, dustOf, plusOf, tricksOf, DROP, isHard } from '../../web/sky/echo/rules/hero.js';
import { STEPS, TRICKS, winDust } from '../../web/sky/echo/rules/forge.js';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { createStore } from '../../web/sky/echo/store.js';
import { beginCombat } from '../../web/sky/combat/profile_record.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { clear } from '../../web/sky/camera.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';

const copy = o => JSON.parse(JSON.stringify(o)), code = c => e => e.code === c, dice = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const win = (h, roll, more = {}) => reward(h, { level: 5, casts: [], reactions: [], ...more }, roll);
const queue = (...l) => () => l.length ? l.shift() : .5;
const all = Object.keys(ITEMS);

test('a new thing, one that comes back and a double each say what they are, and an old page never sees a double as new', () => {
  const h = heroOf({}), a = win(h, queue(.5, .9, 0)); // nothing rare, an ordinary one
  assert.equal(a.gained.length, 1); const id = a.gained[0].id;
  assert.deepEqual(a.gained[0], { id, dust: 0 }); assert.equal(a.loot, id); assert.ok(h.bag.includes(id) && h.found.includes(id)); assert.equal(h.dust, a.dust);
  changeHero(h, { salvage: id, confirm: true }); assert.ok(!h.bag.includes(id) && h.found.includes(id));
  h.bag = all.filter(k => k !== id); h.goal = id; // everything but that one: it is the only one that can be new
  let back; for (let s = 1; !back; s++) { const b = win(h, dice(s)); back = b.gained.find(g => g.id === id); if (back) { assert.equal(b.loot, id); assert.equal(b.reached, id); assert.equal(h.goal, null); } }
  assert.deepEqual(back, { id, dust: 0, back: true });
  const had = h.dust, bag = h.bag.length, d = win(h, dice(7)), g = d.gained[0];
  assert.equal(g.dust, dustOf(g.id)); assert.equal(g.dust, ITEMS[g.id].rarity + 1); assert.equal(d.loot, undefined, 'no loot: a page from before shows no new thing');
  assert.equal(h.dust - had, d.dust); assert.ok(d.dust > g.dust); assert.equal(h.bag.length, bag);
});

test('a rare thing you had, one you wear, and the cloak of a level: the sum on the card is what came in the bag', () => {
  for (let s = 1; s <= 300; s++) {
    const h = heroOf({}), r = dice(s * 77); h.level = 9; h.next = 80; h.xp = 78; h.bag = all.filter((_, i) => (i * 7 + s) % 5); h.found = h.bag.slice(); h.gear.weapon = 'sword0';
    const was = copy(h), a = win(h, r, s % 3 ? {} : { boss: 'nian', level: 20 }), fresh = h.bag.filter(id => !was.bag.includes(id));
    assert.equal(a.levels, h.level - 9); assert.equal(h.dust - was.dust, a.dust ?? 0, 'seed ' + s);
    assert.deepEqual(a.gained.filter(g => !g.dust).map(g => g.id).sort(), fresh.sort()); assert.deepEqual(a.gained.filter(g => g.level).map(g => [g.id, g.level]), [['cloak1', 10]]);
    for (const g of a.gained) if (g.dust) assert.equal(g.dust, dustOf(g.id));
    assert.equal(a.loot, a.gained.at(-1).dust ? undefined : a.gained.at(-1).id); assert.equal(new Set(h.bag).size, h.bag.length);
  }
});

test('the rare ones: first those you miss, a double only when you have all four', () => { // WAND: Falling Star came in between, 26-12-2026
  const h = heroOf({}); h.bag = [...h.bag, 'echo', 'blood', 'comet']; assert.equal(win(h, queue(0, 0), { hard: true }).loot, 'phoenix'); assert.equal(win(h, queue(0, 0, 0), { hard: true }).gained[0].dust, dustOf('echo'));
});
test('an ordinary animal gives now and then something green and never better, a difficult one more often and from blue up, a giant always', () => {
  const many = (o, seed) => { const h = heroOf({}), r = dice(seed), kinds = new Set(); win(h, r); let n = 0; for (let i = 0; i < 3000; i++) { const bag = h.bag.slice(); h.bag = bag.filter(id => !ITEMS[id].rarity); h.level = 5; /* as strong as the animal: far above it nothing is difficult */ const a = win(h, r, o), g = a.gained?.find(q => !q.level); assert.ok(a.heroXP > 0 && (o.boss || a.dust > 0)); if (g) { n++; kinds.add(ITEMS[g.id].rarity); } else assert.ok(!a.loot && !a.reached); } return [n / 3000, [...kinds].sort()]; };
  const [n, green] = many({}, 4711); assert.ok(Math.abs(n - DROP.normal) < .03, n); assert.deepEqual(green, [1]);
  const [m, high] = many({ hard: true }, 4712); assert.ok(Math.abs(m - DROP.hard) < .03, m); assert.ok(high.every(k => k >= 2) && high.length >= 4, high.join());
  const [all_, best] = many({ boss: 'nian', level: 20 }, 4713); assert.equal(all_, 1); assert.ok(best.every(k => k >= 4), best.join());
  const h = heroOf({}); assert.equal(ITEMS[win(h, dice(5)).gained[0].id].rarity, 1, 'the first win'); assert.ok(isHard({ level: 17 }) && isHard({ level: 3, elder: true }) && !isHard({ level: 16 }));
});
test('spells that went up and spells that opened are in the answer; without news there is nothing of it', () => {
  const h = heroOf({}); h.xp = h.next - 1; const a = win(h, dice(3), { casts: [1, 1, 16] }); // one point before the next level: how much a level asks is not what is tested here
  assert.deepEqual(a.mastery, [{ id: 1, uses: 1, rank: 1 }, { id: 16, uses: 1, rank: 1 }]); h.uses[1] = 3; h.xp = h.next - 1;
  const b = win(h, dice(4), { casts: [1] }); assert.deepEqual(b.mastery, [{ id: 1, uses: 4, rank: 2, up: true }]);
  assert.equal(a.levels, 1); assert.deepEqual(a.opened.sort((x, y) => x - y), [21, 29, 42]); assert.deepEqual(b.opened, [15]);
  h.uses[1] = 20; const c = win(h, dice(5), { casts: [1] }); assert.ok(!c.mastery); h.level = 60; h.next = 0; const d = win(h, dice(6)); assert.ok(!d.levels && !d.opened);
  assert.deepEqual(gain(heroOf({}), 3), {});
});

test('dust of a win: a little for everybody, more against your own level and for a group, not for a fight nobody could see again', () => {
  assert.equal(winDust(5, 5), 2); assert.equal(winDust(2, 30), 1); assert.equal(winDust(18, 60), 2, 'at the top the strongest animals still count'); assert.equal(winDust(5, 5, undefined, 2), 3); assert.equal(winDust(20, 20, 'nian'), 4);
  const h = heroOf({}), a = win(h, dice(1), { plain: true }); assert.ok(a.heroXP && !a.gained && !a.dust && !a.loot); assert.equal(h.dust, 0);
  const first = reward(h, { boss: 'nian', level: 20, casts: [], reactions: [] }, dice(1)); assert.equal(first.loot, 'infernal'); assert.ok(!first.dust, 'the first time its own thing is the gift');
});

test('a goal: pick, see how far, make, bring back, make better; a second tap and a poor purse cost nothing', () => {
  const h = heroOf({}); h.dust = 9;
  assert.equal(goalOf(h), null); changeHero(h, { goal: 'spear4' }); assert.deepEqual(goalOf(h), { id: 'spear4', kind: 'make', have: 9, need: makeCost(h, 'spear4') });
  let was = copy(h); assert.throws(() => changeHero(h, { make: 'spear4' }), code('not_ready')); assert.deepEqual(h, was);
  const price = makeCost(h, 'spear4'); h.dust = price + 6; changeHero(h, { make: 'spear4' }); assert.ok(h.bag.includes('spear4') && h.found.includes('spear4')); assert.equal(h.goal, null); assert.equal(h.dust, 6);
  was = copy(h); assert.throws(() => changeHero(h, { make: 'spear4' }), code('locked')); assert.deepEqual(h, was);
  h.dust = 100; changeHero(h, { goal: 'boots0' }); assert.deepEqual(goalOf(h), { id: 'boots0', kind: 'improve', have: 2, need: 2, step: 1 });
  changeHero(h, { improve: 'boots0', step: 1 }); was = copy(h); assert.throws(() => changeHero(h, { improve: 'boots0', step: 1 }), code('locked'), 'the same tap again'); assert.deepEqual(h, was);
  assert.equal(goalOf(h).step, 2); changeHero(h, { improve: 'boots0' }); changeHero(h, { improve: 'boots0', step: 3 });
  assert.equal(plusOf(h, 'boots0'), STEPS); assert.equal(h.goal, null, 'done'); assert.equal(improveCost(h, 'boots0'), null); assert.throws(() => changeHero(h, { improve: 'boots0' }), code('locked'));
  changeHero(h, { salvage: 'boots0' }); const cost = h.dust; assert.equal(goalFor(h, 'boots0').kind, 'restore'); assert.equal(improveCost(h, 'boots0'), null); changeHero(h, { restore: 'boots0' });
  assert.equal(cost - h.dust, 1, 'bringing back costs what it did'); assert.equal(plusOf(h, 'boots0'), STEPS, 'and what you made of it is still there');
  assert.equal(goalFor(h, 'moon').boss, 'krakel'); assert.equal(goalFor(h, 'moon').kind, 'win'); h.dust = 999;
  for (const id of ['thunder', 'celestial', 'titan', 'cloak5', '__proto__', 'constructor', '', 7, {}]) { was = copy(h); assert.throws(() => changeHero(h, { goal: id })); assert.throws(() => changeHero(h, { make: id })); assert.deepEqual(h, was, String(id)); }
  assert.throws(() => changeHero(h, { make: 'moon' }), code('locked'), 'a giant’s own thing is only won'); assert.throws(() => changeHero(h, { improve: 'sword6' }), code('not_yours'));
  changeHero(h, { goal: 'echo' }); changeHero(h, { goal: null }); assert.equal(goalOf(h), null);
});

test('a save from before has no goal and no steps: the same numbers, no effects, and everything works from there', () => {
  for (const id of all) assert.deepEqual(statsOfItem({}, id), Object.fromEntries(Object.entries(ITEMS[id].stats)), id);
  const h = heroOf({}); delete h.goal; delete h.plus; h.gear = { weapon: 'katana4', boots: 'boots3', gloves: 'gloves2', cloak: 'cloak0' }; h.bag = ['boots3', 'katana4', 'gloves2', 'cloak0', 'sword0']; h.found = h.bag.slice();
  const s = statsOf(h); assert.ok(!('tricks' in s)); assert.equal(goalOf(h), null); assert.ok(win(copy(h), dice(9)).gained); h.dust = 5;
  changeHero(h, { improve: 'boots3' }); assert.deepEqual(h.plus, { boots3: 1 }); assert.deepEqual(statsOf(h).tricks, ['spring']); assert.ok(statsOf(h).speed > s.speed);
  h.gear.boots = 'boots0'; assert.ok(!statsOf(h).tricks, 'only what you wear');
});

test('every step helps, never hurts, and the words are there in both languages', () => {
  for (const id of all) for (let n = 1; n <= STEPS; n++) { const a = statsOfItem({}, id, n - 1), b = statsOfItem({}, id, n); assert.ok(Object.keys(b).some(k => b[k] > a[k]), id + n); for (const k in b) assert.ok(b[k] >= a[k], id + n + k); }
  assert.equal(Object.keys(TRICKS).length, 5); for (const [slot, q] of Object.entries(TRICKS)) { assert.ok(SLOTS[slot]); for (const l of [q.name, q.text]) { assert.equal(l.length, 2); assert.match(l[1], /[\u4e00-\u9fff]/); } }
  const h = heroOf({}); h.gear = Object.fromEntries(Object.keys(TRICKS).map(s => [s, s + '2'])); h.gear.weapon = 'sword0'; h.plus = Object.fromEntries(Object.values(h.gear).map(id => [id, 1])); assert.equal(tricksOf(h).length, 5);
});

// ---- in the fight
const make = (tricks, more = {}) => { const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 5, stats: { ...statsOf(heroOf({})), crit: 0, ...(tricks && { tricks }), ...more }, enemies: [{ id: 'one', species: 'bambas', level: 9, x: 0, y: 0, z: 2, yaw: Math.PI }] }); for (const e of F.enemies) e.rest = 999; return F; };
const steps = (F, n, I = () => ({})) => { const out = []; for (let i = 0; i < n && !F.result; i++) { F.step(I(i)); out.push(...F.events.map(v => ({ ...v, frame: F.frame }))); } return out; };
const press = i => ({ attack: i % 3 === 0 });
const warn = F => { const p = F.player, e = F.enemies[0]; F.hero.protection = .16; F.events.length = 0; return { p, e }; };
test('without a step nothing of the effects runs', () => { const F = make(null); const l = steps(F, 200, press); assert.ok(l.some(v => v.type === 'hit') && !l.some(v => v.type === 'trick')); assert.equal(F.tricks, undefined); });
test('three cuts: one after a real last-moment dodge lands harder with the boots, up to the ceiling, and only one', async () => {
  const { hurt } = await import('../../web/sky/combat/rt_hits.js'), { tricks } = await import('../../web/sky/combat/rt_tricks.js'), { disc } = await import('../../web/sky/combat/rt_space.js');
  const run = names => { const F = make(names); F.step({}); const { p, e } = warn(F); assert.ok(hurt(F, { ...disc(p, 2), source: e, element: 'physical', damage: 10 })); assert.ok(F.events.some(v => v.type === 'perfect')); tricks(F); const seen = steps(F, 70, press); return { F, cuts: seen.filter(v => v.type === 'hit' && v.combo).map(v => v.amount), tricks: seen.filter(v => v.type === 'trick').map(v => v.trick), fast: F.tricks?.tail }; };
  const plain = run(null), a = run(['spring']), b = run(['tailwind']);
  // BEAT 24-12-2026: the answer itself is now twice as hard for everybody; together with the boots at most 2.2 times (DESIGN.md part 2). Was: a third on top.
  const { ANSWERED } = await import('../../web/sky/combat/rt_beat.js'), more = Math.min(ANSWERED.power * TRICKS.boots.power, ANSWERED.most) / ANSWERED.power;
  assert.ok(more > 1.09 && a.cuts[0] > plain.cuts[0]); assert.ok(Math.abs(a.cuts[0] / plain.cuts[0] - more) < .07, a.cuts + ' ' + plain.cuts); assert.ok(Math.abs(a.cuts[1] - plain.cuts[1]) <= 1, 'BAG: what rounding cut off the first goes with the second, never more than one'); assert.deepEqual(a.tricks, ['spring']);
  assert.deepEqual(b.cuts, plain.cuts); assert.deepEqual(b.tricks, ['tailwind']); assert.ok(b.fast > 0);
});
test('a friend’s hit, a reaction and a dazed animal each do their one thing', () => {
  const heavy = names => { const F = make(names); F.step({}); if (names) { F.tricks = undefined; } const e = F.enemies[0]; return { F, e }; };
  // the friend: the mark is laid by its own blow
  const friend = names => { const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 5, stats: { ...statsOf(heroOf({})), level: 20, crit: 0, ...(names && { tricks: names }) }, enemies: [{ id: 'one', species: 'bambas', level: 20, x: 0, y: 0, z: 2, yaw: Math.PI }], companions: [{ id: 'c', species: 'vonkel', family: 'ember', level: 5 }] }); F.enemies[0].rest = 999; return steps(F, 260, press); };
  const on = friend(['opening']), off = friend(null), third = l => l.filter(v => v.type === 'hit' && v.combo === 3).map(v => v.amount); assert.ok(on.some(v => v.trick === 'opening')); assert.ok(Math.max(...third(on)) > Math.max(...third(off)));
  // the reaction: wet and struck by a staff
  const wet = names => { const F = make(names, { family: 'staff' }), e = F.enemies[0]; const id = F.stats.skills[0]; F.hero.charge[id] = 0; e.wet = 5; const l = steps(F, 30, press); return [F.hero.charge[id], l.filter(v => v.type === 'reaction').length, l.filter(v => v.trick === 'inhale').length]; };
  const [more, r, n] = wet(['inhale']), [less] = wet(null); assert.ok(r >= 1 && n === 1); assert.ok(Math.abs(more - less - TRICKS.necklace.points) < 1e-6, more + ' ' + less);
  // dazed: the third cut sets off what was on it, once
  const { F, e } = heavy(['burst']); e.max = e.hp = 5000; e.stagger = 99; const l = steps(F, 170, press), t = l.filter(v => v.trick === 'burst'); assert.ok(l.some(v => v.type === 'stagger')); assert.equal(t.length, 1); assert.ok(l.filter(v => v.type === 'hit' && v.frame === t[0].frame).length === 2);
});

// ---- the service: one win is paid once, whatever is sent again
const C = makeCourse(), T0 = 1760000000000;
const target = () => { for (const w of wildsAt(T0, C.homes)) { const h = C.homes.find(q => q.id === w.home); if (h.kind === 'water' || h.kind === 'air') continue; const z = h.z - 2, y = floorAt(C, h.x, z, h.y + .4); if (Math.abs(y - h.y) < .5 && clear(C, h.x, h.y + 1, h.z, h.x, y + 1, z) === 1) return { e: { id: w.id, x: h.x, y: h.y, z: h.z, yaw: 0 }, p: Object.assign(newRunner('me'), { x: h.x, y, z, yaw: 0 }) }; } };
test('with things made better the phone and the service see the same fight, and a double sent again, late and from elsewhere is paid once', async () => {
  const G = { now: T0, db: memoryDb() }; G.core = createCore(G.db, undefined, async () => serverEngine);
  const run = (action, args = {}) => G.core.run({ staff: 'me', action, args: copy(args), now: G.now, roll: () => .4 }), m = new Map(); let sent;
  await run('start', { species: 'porsela' }); await run('hero', { enter: true });
  const h = G.db.S.players.me.hero; Object.assign(h, { level: 45, next: 260, bag: all.filter(id => id !== 'titan'), found: all.filter(id => id !== 'titan') }); h.gear = { weapon: 'sword4', boots: 'boots4', gloves: 'gloves4', necklace: 'necklace4', artifact: 'artifact4', cloak: 'cloak4' }; h.plus = Object.fromEntries(Object.values(h.gear).map(id => [id, 3]));
  const store = createStore({ call: async (action, args) => { if (action === 'huntEnd') sent = copy(args); return run(action, args); }, id: 'me', store: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, C, clock: () => G.now }); await store.do('hello');
  const { e, p } = target(), d = await beginCombat(store, { C, player: p, enemies: [e] }), F = d.F; assert.equal(F.stats.tricks.length, 5);
  for (let i = 0; i < 5000 && !F.result; i++) { const q = F.primary, yaw = Math.atan2(q.x - F.player.x, q.z - F.player.z), far = Math.hypot(q.x - F.player.x, q.z - F.player.z); d.step({ x: far > 2 ? Math.sin(yaw) : 0, z: far > 2 ? Math.cos(yaw) : 0, aim: yaw, attack: i % 9 === 0, assist: 1 }); }
  assert.equal(F.result, 'win'); G.now += Math.ceil(F.frame / 60 * 1000) + 300; const before = copy(G.db.S.players.me.hero), a = await d.finish();
  assert.ok(a.won && !a.unchecked); assert.ok(a.gained[0].dust > 0 && !a.loot); assert.equal(a.hero.dust - before.dust, a.dust); const once = copy(G.db.S.players.me);
  for (const [rid, later] of [['again-1', 0], ['again-2', 60000], ['again-3', 864e5]]) { G.now += later; const b = await run('huntEnd', { ...sent, rid }); assert.ok(b.again); assert.deepEqual(b.gained, a.gained); assert.equal(b.dust, a.dust); assert.deepEqual(G.db.S.players.me.hero, once.hero); }
  assert.deepEqual((await run('huntEnd', sent)).hero, once.hero);
  // the same tap twice on a slow line: one step
  Object.assign(G.db.S.players.me.hero, { dust: 100 });
  const one = await run('hero', { improve: 'ring0', step: 1, rid: 'tap-1' }), two = await run('hero', { improve: 'ring0', step: 1, rid: 'tap-1' }); assert.equal(one.hero.dust, 98); assert.equal(two.hero.dust, 98); await assert.rejects(run('hero', { improve: 'ring0', step: 1, rid: 'tap-2' }), code('locked')); assert.equal(G.db.S.players.me.hero.plus.ring0, 1);
  store.close();
});
