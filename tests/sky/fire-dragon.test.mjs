// Dance of the Fire Dragon (66): numbers beside the other ultimates, three cuts and then the dragon, the same on the service, a small picture that goes away, sounds on their beats, and a long film whose times are those of its sound.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { stub } from './great-spells.test.mjs';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS, LAST, WON_BY, PERSONS, classOf, needOf, opensAt, ownsSpell, mayCarry, playSet } from '../../web/sky/echo/rules/spells.js';
import { SKILLS } from '../../web/sky/combat/rt_skills.js';
import { FILM, BIG } from '../../web/sky/combat/spell_scene.js';
import { POSE } from '../../web/sky/combat/spell_pose.js';
import picture from '../../web/sky/combat/view_firedragon.js';
import sound from '../../web/sky/combat/sound_more_firedragon.js';
import { CUT } from '../../web/sky/combat/finale_alive.js';
import { PAINTED } from '../../web/sky/combat/finale_early.js';
import { FILES } from '../../web/sky/files.js';

const W = SPELLS[66], GREAT = [8, 37, 47, 48, 49, 53, 57, 58, 60, 61, 64, 65], read = p => readFileSync(new URL('../../' + p, import.meta.url));
const world = (id, at = [[0, 3], [3, -2], [-4, 1], [0, 30]], rank = 2, make = createCombat, more = {}, boss = null) => {
  const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: at.map(([x, z], i) => ({ species: boss || 'dakko', ...(boss && { boss }), id: 'e' + i, level: boss ? 20 : 1, x, y: 0, z, yaw: Math.PI })), stats: { hp: 1000, crit: 0, skills: [id], ranks: { [id]: rank } }, ...more });
  for (const e of F.enemies) { e.hp = e.max = 9e5; e.rest = 9999; } F.hero.charge[id] = 400; return F;
};
const play = (F, id, each = () => {}, n = 460) => { const all = []; for (let i = 0; i < n; i++) { F.step({ skill: i ? 0 : id }); all.push(...F.events.filter(e => e.type === 'spell' && e.skill === id).map(e => ({ ...e, i }))); each(F, i); } return all; };
const lost = e => 9e5 - e.hp, sum = F => F.enemies.reduce((n, e) => n + lost(e), 0);

test('an ultimate for everybody from level 15, one in a set', () => {
  assert.equal(LAST, 66); assert.equal(classOf(66), 'ultimate'); assert.equal(SKILLS[66].element, 'fire'); assert.deepEqual([SKILLS[66].name, SKILLS[66].zh], ['Dance of the Fire Dragon', '炎龙之舞']); assert.equal(needOf(66), needOf(64)); assert.equal(opensAt(66), 15); assert.equal(WON_BY[66], undefined);
  assert.ok(ownsSpell({ level: 15 }, 66) && !ownsSpell({ level: 14 }, 66)); assert.ok(!Object.values(PERSONS).some(p => p.spells.includes(66))); assert.ok(!mayCarry([66, 1, 64, 23])); const set = playSet([66, 1, 64, 23], 60); assert.equal(set[0], 66); assert.ok(mayCarry(set));
});
test('as strong as the other ultimates, never the strongest: on one animal, on many and on a giant', () => {
  for (const rank of [1, 4]) for (const n of [1, 2, 3, 5, 'giant']) { const all = id => { let s = 5, v = 0; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 4; k++) { const at = Array.from({ length: n === 'giant' ? 1 : n }, () => { const q = r() * 6.283, d = 2 + r() * 4.5; return [Math.sin(q) * d, Math.cos(q) * d]; }), F = world(id, at, rank, createCombat, {}, n === 'giant' ? 'nian' : null); play(F, id); v += sum(F); } return v; };
    const old = GREAT.map(all), v = all(66); assert.ok(v >= Math.min(...old) * .99 && v <= Math.max(...old) * 1.01, `rank ${rank} on ${n}: ${v}, others ${Math.min(...old)} to ${Math.max(...old)}`); }
});
test('the mark, three cuts, the dragon loose, and one blow when it has gone round; a wall, nobody near and thirty metres away', () => {
  const F = world(66); let hurt = 0; const all = play(F, 66, F => { const a = F.hero.action; if (a?.paid && a.t * 60 < W.free - 3 && !(F.hero.safe > 0)) hurt++; }), of = s => all.filter(e => e.stage === s), at = of('start')[0].i - W.wind;
  assert.equal(hurt, 0, 'nothing hurts you in it'); assert.deepEqual(of('pulse').map(e => e.i - at), [W.mark, W.first, W.first + W.every, W.first + 2 * W.every]); assert.equal(of('land')[0].i - at, W.loose); assert.equal(of('peak').length, 1); assert.equal(of('peak')[0].i - at, W.strike); assert.equal(lost(F.enemies[3]), 0); assert.ok(lost(F.enemies[0]) > 0); assert.equal(F.hero.action, null); assert.equal(Math.hypot(F.player.x, F.player.z), 0);
  assert.ok(W.busy / 60 >= 3 && W.busy / 60 <= 4, 'three to four seconds'); const G = world(66, [[0, 5]], 2, createCombat, {}, 'nian'); let held = 0; play(G, 66, F => { if (F.enemies[0].stun > 0 && !F.enemies[0].broken) held++; }); assert.equal(held, 0, 'a giant is never held');
  const wall = world(66, [[0, 3], [1, 4]], 2, createCombat, { visible: (a, b) => (a.z < 1.5) === (b.z < 1.5) }); play(wall, 66); assert.equal(sum(wall), 0);
});
test('the service plays the same fight, tick for tick', () => { const run = make => { const F = world(66, undefined, 4, make), l = []; play(F, 66, F => l.push(F.enemies.map(e => [e.hp, e.x, e.z, e.stun]))); return JSON.stringify([l, F.hero.hp, F.player]); }; assert.equal(run(createCombat), run(server.createCombat)); });

const kits = extra => { const cam = new T.PerspectiveCamera(50, .5, .1, 500); cam.position.set(0, 5, 9); cam.updateMatrixWorld(); return stub({ as() { return this; }, camera: cam, scene: new T.Scene(), dt: 1 / 60, back: new T.Vector3(0, 0, 1), right: new T.Vector3(1, 0, 0), up: new T.Vector3(0, 1, 0), bone: a => a.set(0, 1.6, 0), blade: (g, t) => { g.set(.3, 1, 0); t.set(.3, 1.9, .3); return true; }, look: { dark: [], eclipse(k) { this.dark.push(k); } }, ...extra }); };
test('the picture in a fight: fetched only for who has it, few things to draw, gone with the spell, still with quiet movement; and it breaks off cleanly', async () => {
  const real = globalThis.fetch; globalThis.fetch = async u => new Response(readFileSync(new URL(u))); try {
    for (const [low, reduced] of [[true, false], [false, true]]) { const F = world(66), kit = kits({ low, reduced, chest: (a, e) => a.set(e.x, .8, e.z), byId: q => F.enemies.find(e => e.id === q) }), P = picture.make(kit); kit.F = F; assert.equal(kit.scene.children.length, 0);
      P.step({ stats: { skills: [1] } }, 1 / 60, F.hero); await new Promise(r => setTimeout(r, 30)); assert.equal(kit.scene.children.length, 0, 'nobody has it: nothing is fetched'); P.step(F, 1 / 60, F.hero); for (let i = 0; i < 100 && !kit.scene.children.length; i++) await new Promise(r => setTimeout(r, 20)); assert.ok(kit.scene.children.length > 3); let most = 0, tris = 0;
      const seen = () => { let n = 0, t = 0; for (const o of kit.scene.children) o.traverseVisible(q => { if (q.isMesh) { n++; t += (q.geometry.index?.count || 0) / 3; } }); most = Math.max(most, n); tris = Math.max(tris, t); return n; };
      for (let i = 0; i < 460; i++) { F.step({ skill: i ? 0 : 66 }); kit.age = i / 60; kit.p = F.player; for (const e of F.events) if (e.type === 'spell') P.event(e, F); P.step(F, 1 / 60, F.hero); seen(); }
      assert.ok(most > 8 && most <= 24, `${most} things`); assert.ok(tris < 60000, `${tris} triangles`); assert.equal(P.on, null); assert.equal(seen(), 0); assert.ok(Math.max(...kit.look.dark) > .4); assert.ok(reduced ? !kit.kicks.length : kit.kicks.length > 2);
      F.hero.charge[66] = 400; for (let i = 0; i < 90; i++) { F.step({ skill: i ? 0 : 66 }); for (const e of F.events) if (e.type === 'spell') P.event(e, F); P.step(F, 1 / 60, F.hero); } assert.ok(seen()); P.event({ skill: 66, stage: 'break', targets: [] }, F); P.step(F, 1 / 60, F.hero); assert.equal(seen(), 0); P.dispose(); assert.equal(kit.scene.children.length, 0); }
  } finally { globalThis.fetch = real; }
  for (const film of [FILM[66], BIG[66]]) assert.equal(film.at(-1)[1], null); for (let n = 0; n < 280; n += 7) { const r = [0, 0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26]; POSE[66](r, {}, n / 60, {}); assert.ok(r.every(Number.isFinite)); }
});
test('the sounds: each at its moment, the recording when it is there, else the one worked out here; whole, small and in the game', () => {
  const run = (have, cut = 1e9) => { const F = world(66), out = []; let n = 0; const P = { play: (i, k) => { if (k.startsWith('r_') && !have) return false; out.push([k, n]); return { stop: () => out.push(['stop', n]) }; } }; for (; n < 420; n++) { F.step({ skill: n ? 0 : 66 }); if (n === cut) F.hero.action = null; for (const e of F.events) if (e.type === 'spell' && e.skill === 66) sound.cue(e, F, P); sound.step(F, 1 / 60, P); } return out; };
  assert.deepEqual(run(true).map(q => q[0]), ['r_light', 'r_cut', 'r_cut', 'r_cut', 'r_roar', 'r_blow']); assert.deepEqual(run(false).map(q => q[0]), ['light', 'cut', 'cut', 'cut', 'roar', 'blow']); assert.deepEqual(run(true, 60).map(q => q[0]), ['r_light', 'stop']);
  for (const [k, make] of Object.entries(sound.make[66])) { const d = make(); assert.ok(d.every(Number.isFinite), k); assert.ok(d.reduce((m, v) => Math.max(m, Math.abs(v)), 0) <= 1, k); }
  let all = 0; for (const url of Object.values(sound.files[66])) { const name = url.split('/assets/')[1]; assert.ok(FILES[name], name); all += read('web/sky/assets/' + name).length; } assert.ok(all < 60000, all + ' bytes'); assert.ok(FILES['ult/f66.mp3'] && FILES['spell/fire_dragon.bin']);
});
test('the long film: every time of its sound is a time of its table, and it ends for who lives on before the enemy would fall', () => {
  const code = read('web/sky/combat/finale_66.js').toString(), J = JSON.parse(read('docs/spells/fire-dragon/cues.json')), table = code.match(/export const T66 = \{([\s\S]*?)\};/)[1].replace(/\/\/.*$/gm, ''), A = Object.fromEntries([...table.matchAll(/(\w+): ([\d.]+)/g)].map(m => [m[1], +m[2]])), l = Object.values(A);
  assert.ok(l.every((v, i) => !i || v > l[i - 1]), 'in order'); assert.ok(A.end >= 20 && A.end <= 29); assert.equal(J.long, A.end); assert.equal(J.late, A.dark); const cues = J.cues.map(c => c.t); for (const k of Object.keys(A).filter(k => k !== 'end')) assert.ok(cues.includes(A[k]), `${k} ${A[k]} has no cue: change docs/spells/fire-dragon/cues.json and run art/sky/ult_sound/66.py`);
  assert.ok(CUT[66] > A.roar + 1 && CUT[66] < A.apart, 'who lives on is not shown falling into embers'); assert.ok(PAINTED.includes(66)); assert.doesNotMatch(code, /globalThis\.__/);
  const flash = [...code.matchAll(/flash\((?:i \? )?([.\d]+)(?: : ([.\d]+))?\)/g)].flatMap(m => [m[1], m[2]]).filter(Boolean).map(Number); assert.ok(flash.length >= 3 && flash.every(v => v <= .3), 'a soft warm breath of light, never white'); // five cuts and the end, never more than two in one second
  const at = [A.cut1, A.cut2, A.cut3, A.cut4, A.cut5, A.apart]; for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= .5, `${at[i]}`);
  assert.match(code, /lightAt = 400/); assert.match(code, /lightAt = light0/); // beside a giant the lens stands further away than where the world shows the light figure: without this you were not there
});
