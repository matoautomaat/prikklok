// Heart of the Gale (67): numbers beside the other ultimates, whoever is small is thrown high and comes down again inside the land, a giant goes back one step and is never held, the same on the service,
// a small picture that goes away, sounds on their beats, and a long film whose times are those of its sound.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { stub } from './great-spells.test.mjs';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS, LAST, WON_BY, PERSONS, classOf, needOf, opensAt, ownsSpell, mayCarry, playSet } from '../../web/sky/echo/rules/spells.js';
import { SKILLS } from '../../web/sky/combat/rt_skills.js';
import { GALE } from '../../web/sky/combat/rt_does_gale.js';
import { combatGround } from '../../web/sky/combat/profile_ground.js';
import { FILM, BIG } from '../../web/sky/combat/spell_scene.js';
import { POSE } from '../../web/sky/combat/spell_pose.js';
import picture from '../../web/sky/combat/view_gale.js';
import sound from '../../web/sky/combat/sound_more_gale.js';
import film, * as times from '../../web/sky/combat/finale_67.js';
import { CUT } from '../../web/sky/combat/finale_alive.js';
import { PAINTED } from '../../web/sky/combat/finale_early.js';
import { FILES } from '../../web/sky/files.js';

const W = SPELLS[67], GREAT = [8, 37, 47, 48, 49, 53, 57, 58, 60, 61, 64, 65, 66], read = p => readFileSync(new URL('../../' + p, import.meta.url));
const world = (id, at = [[0, 3], [3, -2], [-4, 1], [0, 30]], rank = 2, make = createCombat, more = {}, boss = null) => {
  const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: at.map(([x, z], i) => ({ species: boss || 'dakko', ...(boss && { boss }), id: 'e' + i, level: boss ? 20 : 1, x, y: 0, z, yaw: Math.PI })), stats: { hp: 1000, crit: 0, skills: [id], ranks: { [id]: rank } }, ...more });
  for (const e of F.enemies) { e.hp = e.max = 9e5; e.rest = 9999; } F.hero.charge[id] = 400; return F;
};
const play = (F, id, each = () => {}, n = 460) => { const all = []; for (let i = 0; i < n; i++) { F.step({ skill: i ? 0 : id }); all.push(...F.events.filter(e => e.type === 'spell' && e.skill === id).map(e => ({ ...e, i }))); each(F, i); } return all; };
const lost = e => 9e5 - e.hp, sum = F => F.enemies.reduce((n, e) => n + lost(e), 0);

test('an ultimate for everybody, one in a set', () => {
  assert.ok(LAST >= 67); assert.equal(classOf(67), 'ultimate'); assert.equal(SKILLS[67].element, 'wind'); assert.deepEqual([SKILLS[67].name, SKILLS[67].zh], ['Heart of the Gale', '长风之心']); assert.equal(needOf(67), needOf(66)); assert.equal(opensAt(67), 16); assert.equal(WON_BY[67], undefined);
  assert.ok(ownsSpell({ level: 16 }, 67) && !ownsSpell({ level: 15 }, 67)); assert.ok(!Object.values(PERSONS).some(p => p.spells.includes(67))); assert.ok(!mayCarry([67, 1, 64, 23])); const set = playSet([67, 1, 64, 23], 60); assert.equal(set[0], 67); assert.ok(mayCarry(set));
});
test('as strong as the other ultimates, never the strongest: on one animal, on many and on a giant', () => {
  for (const rank of [1, 4]) for (const n of [1, 2, 3, 5, 'giant']) { const all = id => { let s = 5, v = 0; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 4; k++) { const at = Array.from({ length: n === 'giant' ? 1 : n }, () => { const q = r() * 6.283, d = 2 + r() * 4.5; return [Math.sin(q) * d, Math.cos(q) * d]; }), F = world(id, at, rank, createCombat, {}, n === 'giant' ? 'nian' : null); play(F, id); v += sum(F); } return v; };
    const old = GREAT.map(all), v = all(67); assert.ok(v >= Math.min(...old) * .99 && v <= Math.max(...old) * 1.01, `rank ${rank} on ${n}: ${v}, others ${Math.min(...old)} to ${Math.max(...old)}`); }
});
test('the hush, the dome, and everybody it reaches one blow; nothing hurts you in it and you do not move', () => {
  const F = world(67); let hurt = 0; const hits = new Map(), all = play(F, 67, (F, i) => { const a = F.hero.action; if (a?.paid && a.t * 60 < W.free - 3 && !(F.hero.safe > 0)) hurt++; for (const e of F.enemies) if (lost(e) && !hits.has(e.id)) hits.set(e.id, [i, lost(e)]); }), of = s => all.filter(e => e.stage === s), at = of('start')[0].i - W.wind;
  assert.equal(hurt, 0); assert.deepEqual(of('pulse').map(e => e.i - at), [W.hush]); assert.deepEqual(of('peak').map(e => e.i - at), [W.burst]); assert.equal(of('peak')[0].targets.length, 3); assert.equal(hits.size, 3, 'not the one at thirty metres'); for (const e of F.enemies.slice(0, 3)) assert.equal(lost(e), hits.get(e.id)[1], 'one blow each'); assert.ok(hits.get('e0')[0] <= hits.get('e2')[0], 'who stands nearer is reached first');
  assert.equal(F.hero.action, null); assert.equal(Math.hypot(F.player.x, F.player.z), 0); assert.ok(W.busy / 60 <= 3);
});
test('whoever is small flies: high, away from you, and lies on the ground again; never over an edge, never through a wall', () => {
  const fly = (at, more) => { const F = world(67, at, 2, createCombat, more), top = {}, came = {}; play(F, 67, F => { for (const e of F.enemies) { top[e.id] = Math.max(top[e.id] || 0, e.lift || 0); if (top[e.id] && !e.fly) came[e.id] ??= Math.hypot(e.x, e.z); } }); return [F, top, came]; };
  const [F, top, came] = fly([[0, 3], [3, -2], [-4, 1]]); for (const e of F.enemies) { assert.ok(top[e.id] > 3, `${e.id} only ${top[e.id]} m high`); assert.equal(e.lift || 0, 0); assert.ok(!e.fly && !(e.down > 0)); assert.ok(came[e.id] > 8.5, `${e.id} came down at ${came[e.id]} m`); } // afterwards it may walk back
  const [edge] = fly([[0, 3]], { floor: (x, z) => z > 5 ? NaN : 0 }); assert.ok(edge.enemies[0].z <= 5 && !edge.enemies[0].lift, 'it stops at the edge of the land');
  const [wall] = fly([[0, 3]], { visible: (a, b) => (a.z < 6) === (b.z < 6) }); assert.ok(wall.enemies[0].z < 6 && !wall.enemies[0].lift, 'and before a wall');
  const [hill] = fly([[0, 3]], { floor: (x, z) => Math.max(0, z - 4) * .3 }); assert.ok(Math.abs(hill.enemies[0].y - Math.max(0, hill.enemies[0].z - 4) * .3) < .05, 'on a slope it stands on the slope');
  const shut = world(67, [[0, 3], [1, 4]], 2, createCombat, { visible: (a, b) => (a.z < 1.5) === (b.z < 1.5) }); play(shut, 67); assert.equal(sum(shut), 0, 'nobody behind a wall is reached');
});
test('on the ground of the real land, in eight directions from many places: everybody stands where there is floor', async () => {
  const C = (await import('../../web/sky/places/isles.js')).makeCourse(); C.late?.(); const D = combatGround(C); let n = 0, off = 0, far = 0;
  for (const o of C.homes.slice(0, 60)) { const { x, z } = o, y = D.floor(x, z, o.y ?? 0); if (!Number.isFinite(y)) continue; const at = Array.from({ length: 8 }, (_, i) => [x + Math.sin(i * .785) * 3, z + Math.cos(i * .785) * 3]).filter(([a, b]) => Math.abs(D.floor(a, b, y) - y) < 1); if (!at.length) continue;
    const F = createCombat({ player: { x, y, z, yaw: 0, vx: 0, vz: 0, ground: true }, floor: D.floor, visible: D.visible, enemies: at.map(([a, b], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x: a, y: D.floor(a, b, y), z: b, yaw: 0 })), stats: { hp: 1000, crit: 0, skills: [67], ranks: { 67: 4 } } }), from = {}, down = new Set(); for (const e of F.enemies) { e.hp = e.max = 9e5; e.rest = 9999; } F.hero.charge[67] = 400;
    play(F, 67, () => { for (const e of F.enemies) if (e.fly) from[e.id] ??= [e.x, e.z]; else if (from[e.id] && !down.has(e.id)) { down.add(e.id); n++; const h = D.floor(e.x, e.z, e.y); far += Math.hypot(e.x - from[e.id][0], e.z - from[e.id][1]) > 5; if (!(Math.abs(h - e.y) < .3) || e.lift) off++; } }, 220); }
  assert.ok(n > 200, `${n} were thrown`); assert.equal(off, 0, `${off} of ${n} hang in the air or came down outside`); assert.ok(far > n * .6, `${far} of ${n} flew far`);
});
test('a giant is not thrown: one step back, never held, never out of its own ground', () => {
  for (const boss of ['nian', 'krakel', 'holle', 'skerrok', 'empress', 'knell']) { const F = world(67, [[0, 5]], 4, createCombat, {}, boss), e = F.enemies[0]; let held = 0, high = 0, most = 0, was = null; play(F, 67, (F, i) => { if (e.stun > 0 && !e.broken) held++; if (e.fly) { was ??= [e.x, e.z]; high = Math.max(high, e.lift || 0); most = Math.max(most, Math.hypot(e.x - was[0], e.z - was[1])); } }, 200); assert.equal(held, 0, boss); assert.ok(high < .01, boss); assert.ok(most <= GALE.step + .05, `${boss} ${most}`); assert.ok(lost(e) > 0, boss); }
  const F = world(67, [[0, 5]], 2, createCombat, {}, 'nian'), e = F.enemies[0]; e.home = { x: 0, y: 0, z: -2.5 }; let flew = false; play(F, 67, () => { flew ||= !!e.fly; }, 120); assert.ok(!flew, 'at the edge of its ground it stays where it is');
});
test('the service plays the same fight, tick for tick', () => { const run = make => { const F = world(67, undefined, 4, make), l = []; play(F, 67, F => l.push(F.enemies.map(e => [e.hp, e.x, e.z, e.lift, e.stun]))); return JSON.stringify([l, F.hero.hp, F.player]); }; assert.equal(run(createCombat), run(server.createCombat)); });

const kits = extra => { const cam = new T.PerspectiveCamera(50, .5, .1, 500); cam.position.set(0, 5, 9); cam.updateMatrixWorld(); return stub({ as() { return this; }, camera: cam, scene: new T.Scene(), dt: 1 / 60, back: new T.Vector3(0, 0, 1), right: new T.Vector3(1, 0, 0), up: new T.Vector3(0, 1, 0), look: { dark: [], eclipse(k) { this.dark.push(k); } }, ...extra }); };
test('the picture in a fight: made only for who has it, few things to draw, gone with the spell, still with quiet movement; and it breaks off cleanly', () => {
  for (const [low, reduced, boss] of [[true, false, null], [false, true, null], [true, false, 'nian']]) { const F = world(67, undefined, 2, createCombat, {}, boss), kit = kits({ low, reduced, ground: () => 0, chest: (a, e) => a.set(e?.x || 0, .8, e?.z || 0), byId: q => F.enemies.find(e => e.id === q) }), P = picture.make(kit); kit.F = F;
    P.step({ stats: { skills: [1] } }, 1 / 60, F.hero); assert.equal(kit.scene.children.length, 0); P.step(F, 1 / 60, F.hero); let most = 0, tris = 0, rock = 0;
    const seen = () => { let n = 0, t = 0; for (const o of kit.scene.children) o.traverseVisible(q => { if (q.isMesh) { n++; t += (q.geometry.index?.count || q.geometry.attributes.position.count) / 3 * (q.geometry.instanceCount < 1e6 ? q.geometry.instanceCount : 1); } }); most = Math.max(most, n); tris = Math.max(tris, t); return n; };
    const all = kit.scene.children.slice(); for (let i = 0; i < 460; i++) { F.step({ skill: i ? 0 : 67 }); kit.age = i / 60; kit.p = F.player; for (const e of F.events) if (e.type === 'spell') P.event(e, F); P.step(F, 1 / 60, F.hero); seen(); rock += all.at(-1).visible; for (const o of all) for (const [k, u] of Object.entries(o.material.uniforms)) if (typeof u.value === 'number') assert.ok(Number.isFinite(u.value), k); }
    assert.ok(most >= 5 && most <= 8, `${most} things`); assert.ok(tris < 9000, `${tris} triangles`); assert.equal(P.on, null); assert.equal(seen(), 0); assert.equal(rock > 60, !!boss, 'pieces break off a giant, and only off a giant'); assert.ok(reduced ? !kit.kicks.length : kit.kicks.length > 1);
    F.hero.charge[67] = 400; for (let i = 0; i < 60; i++) { F.step({ skill: i ? 0 : 67 }); for (const e of F.events) if (e.type === 'spell') P.event(e, F); P.step(F, 1 / 60, F.hero); } assert.ok(seen()); P.event({ skill: 67, stage: 'break', targets: [] }, F); P.step(F, 1 / 60, F.hero); assert.equal(seen(), 0); P.dispose(); assert.equal(kit.scene.children.length, 0); }
  for (const f of [FILM[67], BIG[67]]) assert.equal(f.at(-1)[1], null); for (let n = 0; n < 200; n += 7) { const r = [0, 0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26]; POSE[67](r, {}, n / 60, {}); assert.ok(r.every(Number.isFinite)); }
});
test('the sounds: each at its moment, the recording when it is there, else the one worked out here; whole, small and in the game', () => {
  const run = (have, cut = 1e9) => { const F = world(67), out = []; let n = 0; const P = { play: (i, k) => { if (k.startsWith('r_') && !have) return false; out.push([k, n]); return { stop: () => out.push(['stop', n]) }; } }; for (; n < 300; n++) { F.step({ skill: n ? 0 : 67 }); if (n === cut) F.hero.action = null; for (const e of F.events) if (e.type === 'spell' && e.skill === 67) sound.cue(e, F, P); sound.step(F, 1 / 60, P); } return out; };
  assert.deepEqual(run(true).map(q => q[0]), ['r_breath', 'r_burst']); assert.deepEqual(run(false).map(q => q[0]), ['breath', 'burst']); assert.deepEqual(run(true, 40).map(q => q[0]), ['r_breath', 'stop']);
  for (const [k, make] of Object.entries(sound.make[67])) { const d = make(); assert.ok(d.every(Number.isFinite), k); assert.ok(d.reduce((m, v) => Math.max(m, Math.abs(v)), 0) <= 1, k); }
  let all = 0; for (const url of Object.values(sound.files[67])) { const name = url.split('/assets/')[1]; assert.ok(FILES[name], name); all += read('web/sky/assets/' + name).length; } assert.ok(all < 60000, all + ' bytes'); assert.ok(FILES['ult/f67.mp3']);
  const list = read('docs/ULT-SOUND-SOURCES-67.md').toString(); for (const f of ['67.py', 'fight_67.py']) for (const [, n] of read('art/sky/ult_sound/' + f).toString().matchAll(/\b[AH]\('(\w+)'/g)) assert.match(list, new RegExp(`\\| ${n} \\| 67 \\|`), n + ' has no source and licence');
});
test('the long film: every time of its sound is a time of the film, its shots join up, and it lets go before the end for who lives on', () => {
  const J = JSON.parse(read('docs/spells/heart-of-the-gale/cues.json')), cues = J.cues.map(c => c.t), { IN, HEARTS, HUSH, BURST, OUT, HIT, HIGH, REST, LONG, edge, blown } = times; assert.equal(J.long, LONG); assert.equal(J.late, film.late); for (const t of [IN, HEARTS, HUSH, BURST, OUT, HIT, HIGH, REST]) assert.ok(cues.includes(t), `${t} has no cue: change docs/spells/heart-of-the-gale/cues.json and run art/sky/ult_sound/67.py`);
  const S = film.shots; assert.equal(S[0].from, 0); assert.equal(S.at(-1).to, LONG); S.forEach((s, i) => { if (i) assert.equal(s.from, S[i - 1].to); assert.equal(s.keys[0][0], s.from); assert.equal(s.keys.at(-1)[0], s.to); s.keys.forEach((k, j) => assert.ok(!j || k[0] > s.keys[j - 1][0])); });
  for (let t = 0, was = 0; t < HIGH; t += .05) { const r = edge(t, 5); assert.ok(r >= was - 1e-9); was = r; assert.ok(Number.isFinite(blown(t))); } assert.ok(Math.abs(edge(HIT, 5) - 5) < .01, 'its edge is at the enemy when the enemy is hit'); assert.ok(CUT[67] > HIT + 1 && CUT[67] < REST); assert.ok(PAINTED.includes(67));
  const code = read('web/sky/combat/finale_67.js').toString(), flash = [...code.matchAll(/flash\(([.\d]+)/g)].map(m => +m[1]); assert.ok(flash.length === 2 && flash.every(v => v <= .4) && HIT - BURST > 1, 'two soft breaths of light, more than a second apart'); assert.match(code, /lightAt = light0/);
});
