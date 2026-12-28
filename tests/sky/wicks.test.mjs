// THE HUNDRED WICKS: the rules of a run. A robot plays (tests/sky/tools/wicks-robot.mjs); the same recording has to give the same run again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hand, playHall } from './tools/wicks-robot.mjs';
import { after, endHall } from '../../web/sky/combat/profile_wicks.js';
import { hallOf, newRun, strengthOf } from '../../web/sky/echo/rules/wicks.js';
import { CAST, GIFTS, MOST, PLACES, ROOM, UNIONS, choose, mostOf, offer } from '../../web/sky/echo/rules/wicks_gifts.js';
import { chestOf, doorsOf, dropOf, onward, TABLE } from '../../web/sky/echo/rules/wicks_loot.js';

const choice = s => (w, F) => (F.frame + s) % w.cards.length;
test('a run begins with nothing', () => { const r = newRun(7), s = strengthOf(r); assert.deepEqual(s.skills, []); assert.equal(s.attack, 1); assert.equal(s.hp, 100); assert.equal(s.family, 'sword'); assert.deepEqual([r.gifts, r.coat, r.charm], [{}, null, null]); });
test('a stage of four halls, played again: the same life, the same things, the same next hall', () => {
  for (const s of [1, 2, 3]) {
    let run = newRun(s); const way = [];
    for (let i = 0; i < 4; i++) {
      const { T, F, tape, picks } = playHall(run, { choose: choice(s) }), R = endHall(T, tape, picks, 7200); way.push(run.hall);
      assert.equal(R.result, F.result); assert.equal(R.hp, F.hero.hp); assert.deepEqual(R.run, after(F)); if (F.result !== 'win') break; assert.equal(F.warnings.length, 0, 'no red is left on the floor'); run = after(F);
    }
    assert.deepEqual(way, [1, 2, 3, 4].slice(0, way.length)); if (way.length === 4 && run.hall === 1) assert.equal(run.stage, 2);
  }
});
test('a recording with another choice, or one too many, does not count', () => {
  const { T, tape, picks } = playHall(newRun(5), { choose: () => 0 }); assert.throws(() => endHall(T, tape, picks + '0', 7200)); assert.throws(() => endHall(T, tape, picks.slice(1), 7200)); assert.throws(() => endHall(T, tape, '9' + picks.slice(1), 7200));
});
test('who stands still falls', () => { let run = { ...newRun(3), stage: 3, hp: 100 }; const { F } = playHall(run, { act: () => ({}) }); assert.equal(F.result, 'lose'); });
test('while a choice lies open nothing moves', () => { let seen = 0; playHall(newRun(1), { act: F => { assert.ok(!F.wait); return hand(F); }, choose: (w, F) => { seen++; const t = F.frame; assert.equal(F.wait, w); assert.equal(F.frame, t); return 0; } }); assert.ok(seen > 1); });
test('offers: three different cards, never more spells than there are places, no rank above the highest', () => {
  for (let s = 1; s < 60; s++) { const run = { ...newRun(s), stage: 1 + s % 4 }; for (let i = 0; i < 24; i++) { const l = offer(run, i); assert.equal(new Set(l.map(c => c.kind + c.id)).size, l.length); if (i < 20) assert.ok(l.length > 0); if (!l.length) break; for (const c of l) { assert.ok(c.kind === 'gift' ? GIFTS[c.id] && c.rank <= MOST : CAST[c.id]); } choose(run, l[(s + i) % l.length]); assert.ok(run.skills.length <= PLACES); } }
});
test('chests, drops and doors', () => {
  for (let s = 1; s < 80; s++) for (const sign of ['sword', 'coat', 'book', 'flame', 'skull', 'drop']) for (const hall of [1, 2, 3, 4]) {
    const run = { ...newRun(s), sign, hall, stage: 1 + s % 5 }, l = chestOf(run); assert.ok(l.length > 1); for (const c of l) assert.ok(TABLE[c.kind]?.[c.id] || GIFTS[c.id] || CAST[c.id]); if (sign === 'skull') assert.ok(l.every(c => c.q > 0));
    const d = doorsOf(run, true); assert.equal(d.length, hall < 3 ? 2 : 1); if (hall < 3) assert.ok(d.includes('drop')); const n = onward(run, d[0]); assert.deepEqual([n.stage, n.hall], hall < 4 ? [run.stage, hall + 1] : [run.stage + 1, 1]); assert.ok(dropOf(run, 3, 'elite').q > 0);
  }
});
test('it grows with every stage, also far down', () => { let was = 0; for (let stage = 1; stage < 30; stage++) { const T = hallOf({ ...newRun(4), stage, hall: 2 }); assert.ok(T.life.small >= was && T.expect > 0 && T.waves[0].small + T.waves[0].other <= T.load.total); was = T.life.small; } });
test('no clock, no chance and no power sign in the rules', () => { for (const f of ['echo/rules/wicks.js', 'echo/rules/wicks_gifts.js', 'echo/rules/wicks_loot.js', 'combat/rt_horde.js', 'combat/rt_gifts.js', 'combat/rt_gifts_two.js', 'combat/profile_wicks.js']) { const s = readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''); assert.doesNotMatch(s, /Math\.random|Date\.|performance|\*\*/, f); } });
test('the book keeps the record of before beside the new one, and says nothing to who has neither', async () => {
  const { createFinds } = await import('../../web/sky/echo/book_finds.js'); const page = (state, lang) => createFinds({ store: { state, now: () => 0 }, t: Object.assign(k => k, { lang, of: q => q[0] }), icon: () => '' }).html();
  const both = { wicks: { best: { depth: 5 } }, depths: { best: 12 } }; assert.match(page(both, 'en'), /Best: stage 2, hall 2.*Before, Lantern Deep: floor 12/s); assert.match(page(both, 'zh'), /第2层第2厅.*从前，灯笼深境: 第12层/s); assert.doesNotMatch(page({}, 'en'), /Hundred Wicks/);
});
test('the lens stays between the walls, climbs where there is no room, and jumps nowhere', async () => {
  const { place } = await import('../../web/sky/echo/wicks/lens.js'), at = { x: 100, z: -50 }, H = 12; let last = null;
  for (let x = -11.4; x <= 11.4; x += .6) for (let z = -11.4; z <= 11.4; z += .6) for (let a = 0; a < 6.28; a += .4) { const you = { x: at.x + x, y: 3, z: at.z + z }, c = { x: you.x + Math.sin(a) * 8, y: 8, z: you.z + Math.cos(a) * 8 }, o = place(c, at, H, you); assert.ok(Math.abs(o.x - at.x) < H && Math.abs(o.z - at.z) < H); assert.ok(Math.hypot(o.x - you.x, o.y - you.y, o.z - you.z) > 4.5, 'never in your neck'); }
  for (let z = 0; z <= 11.4; z += .05) { const you = { x: at.x, y: 3, z: at.z + z }, o = place({ x: at.x, y: 8, z: you.z + 8 }, at, H, you); if (last) assert.ok(Math.hypot(o.y - last.y, o.z - last.z) < .3); last = o; }
});
test('every door has a word, and every card a picture of the game', async () => {
  const { WORDS } = await import('../../web/sky/echo/wicks/words.js'), { artOf } = await import('../../web/sky/echo/wicks/cards.js'), { GIFTS, CAST } = await import('../../web/sky/echo/rules/wicks_gifts.js'), { TABLE } = await import('../../web/sky/echo/rules/wicks_loot.js');
  for (const k of ['sword', 'coat', 'skull', 'drop', 'book', 'flame', 'bell', 'down']) assert.equal(WORDS['wk.door.' + k].length, 2);
  for (const c of [...Object.keys(CAST).map(id => ({ kind: 'spell', id: +id })), ...Object.keys(GIFTS).map(id => ({ kind: 'gift', id })), ...Object.entries(TABLE).flatMap(([kind, l]) => Object.keys(l).map(id => ({ kind, id, q: 1 })))]) assert.match(artOf(c), /^<svg/, c.id);
});
test('new demons come from their own stage on; the second boss is Pale Vesper, the fifth Old Knell again', () => {
  const FROM = { wickwarden: 2, wicktwin: 3, wickkite: 3 }, first = {}, boss = {};
  for (let seed = 1; seed < 60; seed++) for (let stage = 1; stage < 6; stage++) for (let hall = 1; hall < 5; hall++) { const H = hallOf({ ...newRun(seed), stage, hall }); if (H.boss) boss[stage] = H.boss.id; for (const w of H.waves) for (const [id] of w.kinds) if (FROM[id]) first[id] = Math.min(first[id] || 9, stage); }
  assert.deepEqual(first, FROM); assert.deepEqual(boss, { 1: 'knell', 2: 'vesper', 3: 'ozmarel', 4: 'vhorrak', 5: 'knell' });
});
test('beside a long wall the lens keeps off it; and it turns to the doors once, never against your finger', async () => {
  const { place, createTurn } = await import('../../web/sky/echo/wicks/lens.js'), at = { x: 0, z: 0 }, you = { x: 11.4, y: 0, z: -2 }, o = place({ x: 11.4, y: 5, z: 6 }, at, 12, you); assert.ok(o.x < 9.9);
  const T = createTurn(); let yaw = 0, last = 0; T.begin(); for (let i = 0; i < 240; i++) { const d = -T.step(1 / 60, yaw, 2, 0) * .0046; assert.ok(Math.abs(d - last) < .03, 'soft'); last = d; yaw += d; } assert.ok(Math.abs(yaw - 2) < .15); assert.equal(T.on, false); assert.equal(T.step(1 / 60, 0, 2, 0), 0);
  T.begin(); assert.equal(T.step(1 / 60, 0, .3, 0), 0, 'they are in the picture'); T.begin(); T.step(1 / 60, 0, 2, 0); assert.equal(T.step(1 / 60, 0, 2, 5), 0); assert.equal(T.on, false);
});
test('every gift and every union works in a hall, at every rank, and the same recording gives the same again', () => {
  for (const id of Object.keys(GIFTS)) for (let r = 1; r <= GIFTS[id].power.length; r++) {
    const run = { ...newRun(11), stage: 2, hall: 2, hp: 90, gifts: { [id]: r, ...(GIFTS[id].needs && { [GIFTS[id].needs[0]]: 1 }) }, skills: [1], ranks: { 1: 1 } }; let did = 0, dodged = 0;
    const { T, F, tape, picks } = playHall(run, { load: 'safe', act: F => { const h = hand(F); if (GIFTS[id].dodge && (F.frame % 40 === 0 || F.enemies.some(e => e.cue && e.cue.duration - e.cue.t < .1))) h.dodge = true; /* also at the last moment, as the gift asks */ if (id === 'last') F.hero.hp = Math.min(F.hero.hp, 30); return h; }, choose: w => w.cards.length - 1, look: F => { for (const v of F.events) { if (v.gift === id || v.type === 'gift' && v.id === id) did++; if (v.type === 'dodge') dodged++; } } });
    if (id === 'last') { assert.ok(F.gifts); continue; } // the robot was held low by hand: no recording to compare
    if (id === 'furnace' && r < 3) assert.ok(F.gifts.heat >= 1); else assert.ok(did > 0, `${id} ${r} did nothing (${dodged} dodges, ${F.t} s)`);
    const R = endHall(T, tape, picks, 7200); assert.equal(R.result, F.result, id + r); assert.equal(R.hp, F.hero.hp, id + r); assert.deepEqual(R.run, after(F), id + r);
  }
});
test('unions: ready ones are offered for certain, the halves go, the place is free, and they do not come back', () => {
  for (const u of UNIONS) for (let n = 0; n < 12; n++) {
    const [a, b] = GIFTS[u].union, run = { ...newRun(n + 5), stage: 2, gifts: { [a]: 2, [b]: 1 }, skills: [1] }; const l = offer(run, n); assert.equal(l[0].id, u); choose(run, l[0]); assert.deepEqual(run.gifts, { [u]: 1 });
    for (let i = 0; i < 20; i++) for (const c of offer(run, i)) assert.ok(c.id !== a && c.id !== b && c.id !== u);
    assert.ok(offer({ ...run, gifts: { [a]: 1, [b]: 1 } }, n).every(c => c.id !== u));
  }
});
test('never more than six gifts and one for the dodge; the missing half comes at every second offer', () => {
  for (let s = 1; s < 80; s++) { const run = { ...newRun(s), stage: 2 }; for (let i = 0; i < 40; i++) { const l = offer(run, i); if (!l.length) break; choose(run, l[(s + i) % l.length]); const h = Object.keys(run.gifts); assert.ok(h.length <= ROOM); assert.ok(h.filter(id => GIFTS[id].dodge).length < 2); for (const id of h) assert.ok(run.gifts[id] <= mostOf(id)); } }
  for (let s = 1; s < 30; s++) assert.ok(offer({ ...newRun(s), skills: [1], gifts: { ring: 1 } }, 3).some(c => c.id === 'wickblade'));
});
test('upright the lens turns right to the middle of the doors, also from a little aside', async () => {
  const { createTurn } = await import('../../web/sky/echo/wicks/lens.js'), T = createTurn(); let yaw = 0; T.begin(); for (let i = 0; i < 240; i++) yaw -= T.step(1 / 60, yaw, .3, 0, .04) * .0046; assert.ok(Math.abs(yaw - .3) < .03); assert.equal(T.on, false);
});
test('the lens never climbs over the walls, and both doors fit in an upright picture', async () => {
  const { place } = await import('../../web/sky/echo/wicks/lens.js'), at = { x: 0, y: 2, z: 0 };
  for (let x = -11.4; x <= 11.4; x += 1.9) for (let z = -11.4; z <= 11.4; z += 1.9) for (let a = 0; a < 6.28; a += .3) for (const d of [8, 14, 19]) { const o = place({ x: x + Math.sin(a) * d * .8, y: 3.35 + d * .58, z: z + Math.cos(a) * d * .8 }, at, 12, { x, y: 2, z }); assert.ok(o.y - at.y < 7.2); }
  const { CROWD } = await import('../../web/sky/combat/rt_horde.js'); assert.ok(CROWD.apart > CROWD.door + .8 && CROWD.apart + 1.5 < 20 * Math.tan(25 * Math.PI / 180) * 390 / 844 + .3);
});

test('a gift that needs another one is only offered when you hold it', () => {
  for (let s = 1; s < 60; s++) for (let i = 0; i < 8; i++) {
    for (const c of offer({ ...newRun(s), stage: 2, skills: [1], ranks: { 1: 1 }, gifts: { ring: 1 } }, i)) assert.ok(!GIFTS[c.id]?.needs, c.id);
  }
  let seen = 0; for (let s = 1; s < 60; s++) for (let i = 0; i < 8; i++) if (offer({ ...newRun(s), stage: 2, skills: [1], ranks: { 1: 1 }, gifts: { rime: 1 } }, i).some(c => c.id === 'shatter')) seen++;
  assert.ok(seen > 20);
});
