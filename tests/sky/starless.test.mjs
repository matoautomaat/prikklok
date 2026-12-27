// Starless Hour (64) and Altar of Still Water (65): numbers above the two orders (62, 63), as strong as the other ultimates, the same on the service, nothing left behind; and what happens to a recording of before.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { stub } from './great-spells.test.mjs';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS, ORDERS, LAST, classOf, isSpell, needOf, ownsSpell, chargesIn, mayCarry, playSet, PERSONS } from '../../web/sky/echo/rules/spells.js';
import { HELP, HOLD } from '../../web/sky/combat/rt_nature.js';
import { createTape } from '../../web/sky/combat/profile_codec.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { replay } from '../../supabase/functions/echo/sky/combat/profile_replay.js';
import { FILM } from '../../web/sky/combat/spell_scene.js';
import { POSE } from '../../web/sky/combat/spell_pose.js';
import '../../web/sky/combat/view_altar.js'; // the pose of 65
import { powerOf } from '../../web/sky/echo/skills.js';
import { OWN_COLOUR, dye, dyeOf, hueOf, inkOf } from '../../web/sky/combat/own_colour.js';
import '../../web/sky/combat/sound_spells.js';
import picture from '../../web/sky/combat/view_more_starless.js';
import sound from '../../web/sky/combat/sound_more_starless.js';
import { FILES } from '../../web/sky/files.js';
import { readFileSync } from 'node:fs';

const NEW = [64, 65], GREAT = [8, 37, 47, 48, 49, 53, 57, 58, 60, 61], S = SPELLS[64], W = SPELLS[65];
const world = (id, at = [[0, 3], [3, -2], [-4, 1], [0, 30]], rank = 2, make = createCombat, more = {}, boss = null) => {
  const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: at.map(([x, z], i) => ({ species: boss || 'dakko', ...(boss && { boss }), id: 'e' + i, level: boss ? 20 : 1, x, y: 0, z, yaw: Math.PI })), stats: { hp: 1000, crit: 0, skills: [id], ranks: { [id]: rank } }, ...more });
  for (const e of F.enemies) { e.hp = e.max = 9e5; e.rest = 9999; } F.hero.charge[id] = 400; return F;
};
const play = (F, id, each = () => {}, n = 460) => { const all = []; for (let i = 0; i < n; i++) { F.step({ skill: i ? 0 : id }); all.push(...F.events.filter(e => e.type === 'spell' && e.skill === id).map(e => ({ ...e, i }))); each(F, i); } return all; };
const lost = e => 9e5 - e.hp, sum = F => F.enemies.reduce((n, e) => n + lost(e), 0);

test('62 and 63 stay the two orders, 64 and 65 are ultimates for everybody', () => {
  assert.deepEqual(ORDERS, [HELP, HOLD]); for (const id of ORDERS) assert.ok(!isSpell(id)); assert.equal(LAST, 65);
  for (const id of NEW) { assert.equal(classOf(id), 'ultimate'); assert.equal(needOf(id), needOf(47)); assert.equal(chargesIn(id, needOf(id), needOf(id)), 1); assert.equal(chargesIn(id, needOf(id) * 3, needOf(id)), 3); assert.ok(ownsSpell({ level: 3, won: [id] }, id) && !ownsSpell({ level: 60 }, id) && !ownsSpell({ level: 3 }, id)); assert.ok(!Object.values(PERSONS).some(p => p.spells.includes(id)), 'nobody\'s own'); assert.ok(powerOf(id, 1) > 0); }
  assert.ok(!mayCarry([64, 1, 65, 23])); const set = playSet([64, 1, 65, 23], 60); assert.equal(set[0], 64); assert.ok(mayCarry(set));
});
test('as strong as the other ultimates: on one animal, on many and on a giant between the weakest and the strongest of them', () => {
  for (const rank of [1, 4]) for (const n of [1, 2, 3, 5, 'giant']) { const all = id => { let s = 5, v = 0; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 4; k++) { const at = Array.from({ length: n === 'giant' ? 1 : n }, () => { const q = r() * 6.283, d = 2 + r() * 4.5; return [Math.sin(q) * d, Math.cos(q) * d]; }), F = world(id, at, rank, createCombat, {}, n === 'giant' ? 'nian' : null); play(F, id); v += sum(F); } return v; };
    const old = GREAT.map(all); for (const id of NEW) { const v = all(id); assert.ok(v >= Math.min(...old) * .99 && v <= Math.max(...old) * 1.01, `${id} rank ${rank} on ${n}: ${v}, others ${Math.min(...old)} to ${Math.max(...old)}`); } }
});
test('64: everybody near stands still for two and a half seconds, then one blow on all in the same tick', () => {
  const F = world(64), moved = []; let bad = 0; F.enemies.forEach(e => { e.rest = 0; }); let at = null; const all = play(F, 64, (F, i) => { if (i === S.stop) at = F.enemies.map(e => [e.x, e.z]); if (i > S.stop && i < S.strike) moved.push(...[1, 2].map(j => Math.hypot(F.enemies[j].x - at[j][0], F.enemies[j].z - at[j][1])) /* the first may stand in you: bodies are still put beside each other */); if (F.hero.action?.paid && F.hero.action.t * 60 < S.free - 3 && !(F.hero.safe > 0)) bad++; });
  assert.equal(bad, 0); assert.ok(Math.max(...moved) < .02, 'nobody moved'); assert.equal((S.strike - S.stop) / 60, 2.5); const of = s => all.filter(e => e.stage === s); assert.equal(of('peak').length, 1); assert.equal(of('land').length, 3); assert.equal(new Set(of('land').map(e => e.i)).size, 1); assert.equal(of('peak')[0].i - of('pulse')[0].i, S.strike - S.stop);
  assert.ok(lost(F.enemies[0]) > 0); assert.equal(lost(F.enemies[3]), 0, 'thirty metres away'); assert.equal(F.hero.action, null); assert.equal(Math.hypot(F.player.x, F.player.z), 0);
});
test('65: eighteen cuts in three seconds on whoever stands in the circle, then the fire; who walks in is cut too', () => {
  const F = world(65), all = play(F, 65), cuts = all.filter(e => e.stage === 'pulse' && e.n); assert.equal(cuts.length, W.beats); assert.ok(Math.abs((cuts.at(-1).i - cuts[0].i) / 60 - 2.83) < .02); for (let i = 1; i < cuts.length; i++) assert.equal(cuts[i].i - cuts[i - 1].i, W.every); assert.equal(all.filter(e => e.stage === 'peak').length, 1); assert.equal(lost(F.enemies[3]), 0);
  const G = world(65); play(G, 65, (F, i) => { if (i === W.first + 60) F.enemies[3].z = 5; }); assert.ok(lost(G.enemies[3]) > .4 * lost(G.enemies[0]) && lost(G.enemies[3]) < lost(G.enemies[0])); assert.equal(G.fields.length, 0);
});
test('nobody near, or a wall between: it costs nothing or does nothing; and a giant is hit but never held', () => {
  for (const id of NEW) { const none = world(id, [[0, 40]]); play(none, id, undefined, 60); assert.equal(none.hero.charge[id], 400); const F = world(id, [[0, 3], [1, 4]], 2, createCombat, { visible: (a, b) => (a.z < 1.5) === (b.z < 1.5) }); play(F, id); assert.equal(sum(F), 0);
    const G = world(id, [[0, 5]], 2, createCombat, {}, 'nian'); let held = 0; play(G, id, F => { if (F.enemies[0].stun > 0 && !F.enemies[0].broken) held++; }); assert.equal(held, 0); assert.ok(sum(G) > 0); }
});
test('the service plays the same fight, tick for tick', () => {
  for (const id of NEW) { const run = make => { const F = world(id, undefined, 4, make), l = []; play(F, id, F => l.push(F.enemies.map(e => [e.hp, e.x, e.z, e.stun]))); return JSON.stringify([l, F.hero.hp, F.player]); }; assert.equal(run(createCombat), run(server.createCombat)); }
});
test('a fight or a win from before the change is refused as "the game was updated", never as a broken recording', async () => {
  const t = createTape(); for (let i = 0; i < 40; i++) t.push({ x: .4, attack: i % 9 === 0 }); const old = '4' + t.encode().slice(1), code = p => p.then(() => 'played', e => e.code);
  assert.equal(await code(replay({ land: 'isles', setup: { version: 'before', start: 1 } }, old, 400)), 'old'); // the version of the rules is looked at first
  assert.equal(await code(replay({ land: 'isles', setup: { version: HUNT_VERSION, start: 1 } }, old, 400)), 'bad'); // nobody can have this one: a page with these rules writes 5
});
test('64 is cast in the colour of whoever casts it, also for a friend who looks on; the button keeps one colour', () => {
  const inks = Object.keys(OWN_COLOUR).map(who => { assert.equal(dyeOf(who, 64), OWN_COLOUR[who]); assert.notEqual(dye(dyeOf(who, 64), 0x6a2ad8), 0x6a2ad8); assert.equal(hueOf(who, 64), hueOf(null, 64)); return inkOf(who, 64); }); assert.equal(new Set(inks).size, 5); assert.ok(inkOf(undefined, 64) > 0);
});
const kits = extra => { const cam = new T.PerspectiveCamera(50, .5, .1, 500); cam.position.set(0, 5, 9); cam.updateMatrixWorld(); return stub({ as() { return this; }, camera: cam, dt: 1 / 60, back: new T.Vector3(0, 0, 1), right: new T.Vector3(1, 0, 0), up: new T.Vector3(0, 1, 0), look: { dark: [], eclipse(k) { this.dark.push(k); } }, ...extra }); };
test('the pictures begin and end with the spell, dim the day and stay small', () => {
  for (const id of NEW) for (const [low, reduced] of [[true, false], [false, false], [true, true]]) { const F = world(id), kit = kits({ low, reduced, chest: (a, e) => a.set(e.x, .8, e.z), byId: q => F.enemies.find(e => e.id === q) }), P = picture.make(kit); kit.F = F; let most = 0;
    for (let i = 0; i < 460; i++) { F.step({ skill: i ? 0 : id }); kit.age = i / 60; kit.p = F.player; const was = kit.marks; for (const e of F.events) if (e.type === 'spell') P.event(e, F); P.step(F, 1 / 60, F.hero); most = Math.max(most, kit.marks - was); }
    assert.ok(most < 160, `${id}: ${most} calls of the brush in one picture`); assert.equal(P.on, null); assert.ok(Math.max(...kit.look.dark) > .4); assert.ok(reduced ? !kit.kicks.length : kit.kicks.length > 1); const was = kit.marks; P.step(F, 1 / 60, F.hero); assert.equal(kit.marks, was); P.clear(); P.dispose(); }
  for (const id of NEW) { assert.equal(FILM[id].at(-1)[1], null); for (let n = 0; n < 280; n += 7) { const r = [0, 0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26]; POSE[id](r, {}, n / 60, {}); assert.ok(r.every(Number.isFinite)); } }
});
test('the sounds are whole, and it is silent while time stands still', () => {
  for (const id of NEW) for (const [k, make] of Object.entries(sound.make[id])) { const d = make(); assert.ok(d.every(Number.isFinite), k); assert.ok(d.reduce((m, v) => Math.max(m, Math.abs(v)), 0) <= 1, k); }
  assert.ok(sound.make[64].clock().length / 32000 < (S.strike - S.stop) / 60 - .8, 'a second of silence before the blow');
});
test('the recordings of a cast: each at its moment, the bell of 65 is held under the cuts and gone before the fire, also when the spell breaks off', () => {
  const run = (id, { have = true, cut = 1e9 } = {}) => { const F = world(id), out = []; let n = 0; const P = { play: (i, k) => { if (k.startsWith('r_') && !have) return false; out.push([k, n]); return true; }, loop: (i, k) => { if (!have) return null; out.push([k, n]); return { stop: () => out.push(['stop', n]) }; } };
    for (; n < 420; n++) { F.step({ skill: n ? 0 : id }); if (n === cut) F.hero.action = null; for (const e of F.events) if (e.type === 'spell' && e.skill === id) sound.cue(e, F, P); sound.step(F, 1 / 60, P); } return out; };
  const near = (a, b) => assert.ok(Math.abs(a - b) <= 2, `${a} is not ${b}`), a = run(64), [t0] = a[0].slice(1); assert.deepEqual(a.map(q => q[0]), ['r_suck', 'r_clock', 'r_blow']); near(a[1][1] - t0, S.stop - S.wind); near(a[2][1] - t0, S.strike - S.wind);
  const b = run(65), at = k => b.findIndex(q => q[0] === k); assert.equal(b.filter(q => q[0] === 'r_cut').length, 18); assert.equal(b.filter(q => q[0] === 'r_bell').length, 1); assert.ok(at('r_drop') < at('r_bell') && at('r_bell') < at('r_cut')); assert.equal(at('stop'), at('r_fire') - 1); assert.equal(b.filter(q => q[0] === 'stop').length, 1);
  const c = run(65, { cut: 90 }); assert.equal(c.filter(q => q[0] === 'stop').length, 1); assert.ok(c.find(q => q[0] === 'stop')[1] <= 91); assert.deepEqual([...new Set([...run(64, { have: false }), ...run(65, { have: false })].map(q => q[0]))], ['suck', 'clock', 'blow', 'drop', 'cut', 'fire'], 'not there yet: the sounds worked out here');
});
test('the recordings of 64 and 65 are in the game and small', () => { let all = 0; for (const id of NEW) for (const url of Object.values(sound.files[id])) { const name = url.split('/assets/')[1]; assert.ok(FILES[name], name); all += readFileSync(new URL('../../web/sky/assets/' + name, import.meta.url)).length; } assert.ok(all < 110000, all + ' bytes'); });
