// What one kind of animal has that another has not: guards, soft sides, beats, and what it does after you broke it off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { hit } from '../../web/sky/combat/rt_hits.js';
import { NATURE, STURDY, FRONT, SEAM, COUNTER, AGAIN, forceOf, lifeOf, natureOf } from '../../web/sky/combat/rt_nature.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { statsOf, heroOf } from '../../web/sky/echo/rules/hero.js';
import { hunt, sums } from './tools/hunt-people.mjs';
import { rules, fights } from './tools/hunt-grid.mjs';

const DT = 1 / 60, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const make = (species, o = {}) => {
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 17, stats: { hp: 5000, crit: 0, skills: [1, 7, 6, 23] }, ...o,
    enemies: [{ id: 'one', species, level: 8, temper: 'calm', x: 0, y: 0, z: 2, yaw: Math.PI, max: 90000, drill: true, ...o.enemy }] });
  F.primary.rest = 0; return F;
};
const until = (F, ok, n = 900) => { for (let i = 0; i < n; i++) { if (ok(F)) return F; F.step({}); } assert.fail('did not come'); };
const upTo = (species, share, o) => until(make(species, o), F => F.primary.cue?.own && F.primary.cue.t / F.primary.cue.duration >= share);
// Seen from the animal: yaw 0 is before its nose.
const place = (e, yaw, n = 1.5) => ({ x: e.x + Math.sin(e.yaw + yaw) * n, y: 0, z: e.z + Math.cos(e.yaw + yaw) * n });
const third = { combo: 3, heavy: true }, saw = (F, type) => F.events.filter(e => e.type === type);
const cut = (F, yaw, combo = 3) => { F.events.length = 0; hit(F, F.primary, 9, 'physical', 0, { combo, heavy: combo === 3, from: place(F.primary, yaw) }); return F; };
// Its first move misses you: you are gone just before it falls.
const missed = (species, o) => { const F = upTo(species, .97, o); F.player.x = 9; until(F, F => !F.primary.cue); return F; };

test('its own first move stands firm against a third cut from the front, not from the side, and not outside its beat', () => {
  for (const { id } of SPECIES) {
    const beat = NATURE[id].cut, share = beat ? beat[1] + .03 : .7;
    assert.equal(saw(cut(upTo(id, share), 0), 'interrupt').length, 0, id + ' front');
    assert.equal(saw(cut(upTo(id, share), FRONT / 2 - .02), 'interrupt').length, 0, id + ' edge of the front');
    assert.equal(saw(cut(upTo(id, share), FRONT / 2 + .02), 'interrupt').length, 1, id + ' side');
    assert.equal(saw(cut(upTo(id, share), 0, 1), 'interrupt').length, 0, id + ' light');
    const F = upTo(id, share); F.events.length = 0; hit(F, F.primary, 9, 'gravity', 22, { heavy: true, from: place(F.primary, 0) }); assert.equal(saw(F, 'interrupt').length, 1, id + ' heavy blow');
    if (!beat) continue;
    const from = Math.max(beat[0], .5); // before half of the warning nothing breaks off
    for (const [k, n] of [[from + .02, 1], [beat[1] - .03, 1], [beat[1] + .02, 0], ...(beat[0] > .5 ? [[beat[0] - .04, 0]] : [])]) assert.equal(saw(cut(upTo(id, k), 0), 'interrupt').length, n, id + ' beat ' + k);
  }
});

test('closed plates: half damage from the front, only until the release; Dakko answers the second one with a quake', () => {
  for (const id of Object.keys(NATURE).filter(k => NATURE[k].guard)) {
    let F = cut(upTo(id, .3), 0, 1); assert.equal(saw(F, 'guard')[0].amount, 1, id); assert.equal(saw(F, 'hit')[0].amount, 3) /* FORCE: a plain cut is six tenths of what it was */; assert.ok(Math.abs(F.primary.stagger - 2.7) < 1e-9);
    assert.equal(saw(cut(F, 0, 2), 'guard')[0].amount, 2); assert.equal(F.primary.queue, id === 'dakko' ? 'quake' : null);
    F = cut(upTo(id, .3), FRONT / 2 + .02, 1); assert.equal(saw(F, 'guard').length, 0); assert.equal(saw(F, 'hit')[0].amount, 5);
    F = until(upTo(id, .3), F => !F.primary.cue || F.primary.cue.t >= F.primary.cue.duration); assert.equal(saw(cut(F, 0, 1), 'guard').length, 0, id + ' after the release');
  }
  const F = cut(cut(upTo('dakko', .3), 0, 1), 0, 2); F.player.x = 9; until(F, F => !F.primary.cue); F.player.x = 0;
  until(F, F => F.primary.cue); assert.equal(F.primary.cue.id, 'quake'); assert.equal(F.primary.queue, null);
  until(F, F => !F.primary.cue); until(F, F => F.primary.cue); assert.equal(F.primary.cue.id, 'sweep', 'the quake is not done twice');
});

test('the seam of Dakko: once, only after a miss and only behind; two cuts hold it open; the bar is full and it limps', () => {
  let F = missed('dakko'), e = F.primary; assert.ok(e.open > .85 && e.soft);
  e.open = .1; cut(F, Math.PI, 1); assert.equal(e.open, .5); e.open = .1; cut(F, Math.PI, 2); assert.equal(e.open, .5);
  assert.equal(saw(cut(F, Math.PI), 'seam').length, 1); assert.equal(saw(F, 'stagger').length, 1, '.6 x (9 + 9 + 26), and the soft side in full');
  assert.ok(e.limp && !e.queue); until(F, F => e.cue, 400); assert.equal(e.cue.id, 'sweep');
  for (const [yaw, n] of [[SEAM.from - .02, 0], [SEAM.from + .02, 1]]) { F = missed('dakko'); assert.equal(saw(cut(F, yaw), 'seam').length, n); if (n) { F.primary.broken = F.primary.stun = F.primary.stagger = 0; assert.equal(saw(cut(F, yaw), 'seam').length, 0, 'once'); } }
  F = until(upTo('dakko', .97), F => !F.primary.cue); assert.ok(F.hero.hp < 5000 && !F.primary.soft); assert.equal(saw(cut(F, Math.PI), 'seam').length, 0, 'it hit you: no soft side');
  // the next tackle of a limping one is shorter, once
  F = missed('dakko'); cut(F, Math.PI, 1); cut(F, Math.PI, 2); cut(F, Math.PI); assert.ok(F.primary.limp); F.player.x = 0; F.primary.sequence = 3; F.primary.stun = F.primary.broken = 0; F.player.z = F.primary.z - 2;
  until(F, F => F.primary.cue?.id === 'tile'); assert.equal(F.primary.cue.range, 2.8); assert.ok(!F.primary.limp);
});

test('a strong cut after a miss: longer open, or its next move falls out; once, and never without a miss', () => {
  for (const { id } of SPECIES) {
    const how = NATURE[id].strong; if (!how) continue;
    let F = missed(id), e = F.primary; const open = e.open, next = e.sequence; assert.ok(open > 0, id);
    assert.equal(saw(cut(F, 0, 1), 'shaken').length, 0); cut(F, 0); assert.equal(saw(F, 'shaken')[0].how, how);
    assert.ok(Math.abs(e.open - open - (how === 'longer' ? .35 : 0)) < 1e-9, id); assert.equal(e.sequence, next + (how === 'skip' ? 1 : 0)); assert.equal(saw(cut(F, 0), 'shaken').length, 0);
    F = make(id); F.primary.rest = 9; assert.equal(saw(cut(F, 0), 'shaken').length, 0);
  }
});

test('Geodor stands dazed only when something shortened its run', () => {
  const run = visible => { const F = upTo('geodor', .97, { visible }); F.player.x = 9; let bonk = 0; for (let i = 0; i < 200 && F.primary.cue; i++) { F.step({}); bonk += saw(F, 'bonk').length; } return [bonk, F.primary.open]; };
  assert.deepEqual(run(() => true).map(n => +n.toFixed(2)), [0, .75]);
  // a wall two metres behind you (z = -2): only its body is stopped by it
  assert.deepEqual(run((a, b) => (a.z + 2) * (b.z + 2) > 0).map(n => +n.toFixed(2)), [1, 1.6]);
});

test('broken off before you ever saw its first move: it tries that one again, soon', () => {
  for (const { id } of SPECIES) {
    const F = cut(upTo(id, .7), FRONT / 2 + .1); F.step({}); assert.ok(!F.primary.cue); assert.ok(F.primary.rest <= AGAIN);
    until(F, F => F.primary.cue, 200); assert.ok(F.primary.cue.own, id);
    F.primary.nerve = 0; until(F, F => !F.primary.cue); until(F, F => F.primary.cue, 500); assert.ok(!F.primary.cue.own, id + ' goes on after it was seen');
  }
});

test('a spell that goes on stops an animal once, then it stands firm', () => {
  for (const id of ['mosso', 'zijdra']) {
    const F = make(id); F.primary.rest = 99; F.stats.skills = [1]; F.hero.charge[1] = 400; let stops = 0, was = 0;
    for (let i = 0; i < 160; i++) { F.primary.idle = 0; F.step({ skill: i ? 0 : 1, held: 1 }); if (F.primary.stun > was) stops++; was = F.primary.stun; }
    assert.ok(stops <= 1, id + ' ' + stops);
  }
});

test('every kind has a nature and a life; the first animals hit softly; bosses keep their own', () => {
  for (const { id } of SPECIES) { assert.ok(NATURE[id], id); assert.ok(lifeOf(id) >= 3 && lifeOf(id) <= 5); }
  assert.ok(forceOf(1) < .7 && forceOf(3) < .8 && forceOf(9) === 1 && forceOf(60) === 1);
  assert.deepEqual(natureOf({ species: 'geodor', boss: 'krakel' }), {}); assert.equal(createCombat({ player: { x: 0, y: 0, z: 0 }, floor: () => 0, enemies: [{ species: 'inkra', boss: 'raijin', level: 12, z: 4 }] }).primary.max, 1350 + 288);
  assert.equal(COUNTER, .55);
});

test('whoever fights normally meets the first attack, and a hunt of your own level takes 8 to 29 seconds, also for who hardly casts', async () => {
  const R = await rules(), all = (kind, hero, foe, gear) => R.species.flatMap(species => [1, 2, 3, 4].map(seed => hunt(R, { species, kind, hero, foe, gear, seed })));
  for (const [hero, foe, gear] of [[1, 3, -1], [8, 8, 0], [20, 20, 2]]) {
    const l = all('normal', hero, foe, gear), s = sums(l); assert.ok(s['sees first %'] >= 90, JSON.stringify(s)); assert.ok(s['win %'] >= (hero < 20 ? 96 : 65) && s.p10 >= 8, JSON.stringify(s)); /* KEEN: this one hardly casts; with your spells: wild-keen.test.mjs */ assert.ok(s.median >= 10 && s.median <= 23 && s.p90 <= 29 /* FORCE: who hardly casts takes longer, that is the point (the owner, 26-12-2026) */, JSON.stringify(s)); assert.ok(s.attacks >= 6 /* PLAIN: was 7 */, JSON.stringify(s));
  }
  // Only pressing, in the meadow, against three levels more: nearly always still won.
  const s = sums(all('press', 1, 4)); assert.ok(s['win %'] >= 75 && s['life left'] > .15 && s['sees first %'] >= 90, JSON.stringify(s));
  // The same with a machine that presses every nine ticks: at least fifteen of the nineteen get their blow out.
  const machine = fights(R, R.species, [1], ['press']); assert.ok(machine.filter(r => r.releases > 0).length >= 15); // KEEN: at level 8 against two it no longer wins without one dodge; that was the point (the owner, 26-12)
});
