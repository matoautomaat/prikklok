// Hot Lines (60): as strong as Cold Lines (49), its own picture and its own sound, the same on the service, and nothing left behind.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { stub } from './great-spells.test.mjs';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS, classOf, needOf, storeOf, opensAt } from '../../web/sky/echo/rules/spells.js';
import { beats } from '../../web/sky/combat/rt_does_hotlines.js';
import picture, { snapAt } from '../../web/sky/combat/view_more_hotlines.js';
import '../../web/sky/combat/view_more_great.js';
import { FILM, BIG } from '../../web/sky/combat/spell_scene.js';
import { POSE } from '../../web/sky/combat/spell_pose.js';
import { createMagic, LIFE } from '../../web/sky/echo/mates_magic.js';
import '../../web/sky/combat/sound_spells.js';
import sound from '../../web/sky/combat/sound_more_hotlines.js';

const S = SPELLS[60], C = SPELLS[49], B = beats(S);
const world = (id, at, rank = 2, make = createCombat, more = {}) => {
  const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: at.map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI })), stats: { hp: 1000, crit: 0, skills: [id], ranks: { [id]: rank } }, ...more });
  for (const e of F.enemies) { e.hp = e.max = 9e4; e.rest = 9999; } F.hero.charge[id] = 99; return F;
};
const play = (F, id, n = 420, each = () => {}) => { const all = []; for (let i = 0; i < n; i++) { F.step({ skill: i ? 0 : id }); all.push(...F.events.filter(e => e.type === 'spell' && e.skill === id)); each(F, i); } return all; };
const lost = F => F.enemies.reduce((n, e) => n + 9e4 - e.hp, 0);

test('an ultimate like Cold Lines: same reach, same number of animals, same charge, opens near it', () => {
  assert.equal(classOf(60), 'ultimate'); assert.deepEqual(S.reach, C.reach); assert.deepEqual(S.targets, C.targets); assert.equal(S.strokes, C.strokes); assert.equal(needOf(60), needOf(49)); assert.equal(storeOf(60), storeOf(49)); assert.ok(Math.abs(opensAt(60) - opensAt(49)) <= 2);
});
test('as strong as Cold Lines: all numbers of animals together within three in a hundred, at every rank', () => {
  for (const rank of [1, 2, 3, 4]) { let s = 5, hot = 0, cold = 0; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (const n of [1, 2, 3, 4, 5, 6, 8]) { let a = 0, b = 0; for (let i = 0; i < 8; i++) { const at = Array.from({ length: n }, () => { const q = r() * 6.283, d = 2 + r() * 4.5; return [Math.sin(q) * d, Math.cos(q) * d]; }); const F = world(60, at, rank), G = world(49, at, rank); play(F, 60); play(G, 49); a += lost(F) / n; b += lost(G) / n; } assert.ok(Math.abs(a / b - 1) < .06, `rank ${rank}, ${n}: ${a / b}`); hot += a; cold += b; }
    assert.ok(Math.abs(hot / cold - 1) < .03, `rank ${rank}: ${hot / cold}`); }
});
test('you stand still, eight strokes one after another, then everybody at once; nothing hurts you until it is over', () => {
  const F = world(60, [[0, 3], [3, -2], [-4, 1], [0, 30]]), when = []; let bad = 0; const all = play(F, 60, 420, (F, i) => { for (const e of F.events) if (e.type === 'spell') when.push([e.stage, i]); if (F.hero.action?.paid && F.hero.action.t * 60 < S.free - 3 && !(F.hero.safe > 0)) bad++; });
  assert.equal(bad, 0); assert.equal(Math.hypot(F.player.x, F.player.z), 0); const p = when.filter(q => q[0] === 'pulse').map(q => q[1]), end = when.find(q => q[0] === 'peak')[1];
  assert.equal(p.length, 8); for (let i = 1; i < 8; i++) assert.equal(p[i] - p[i - 1], S.each); assert.equal(end - p[0], B.peak - S.draw); assert.equal(all.find(e => e.stage === 'peak').targets.length, 3); assert.equal(F.enemies[3].hp, 9e4, 'thirty metres away'); assert.equal(F.hero.action, null);
});
test('the service plays the same fight, tick for tick', () => {
  const run = make => { const F = world(60, [[0, 3], [2, 4], [-3, 1]], 4, make), l = []; play(F, 60, 420, F => l.push(F.enemies.map(e => [e.hp, e.x, e.z, e.stun]))); return JSON.stringify([l, F.hero.hp, F.player]); }; assert.equal(run(createCombat), run(server.createCombat));
});
test('not for nobody, and a wall stops it', () => {
  const none = world(60, [[0, 40]]); play(none, 60, 60); assert.equal(none.hero.charge[60], 99); const F = world(60, [[0, 3], [1, 4]], 2, createCombat, { visible: (a, b) => (a.z < 1.5) === (b.z < 1.5) }); play(F, 60); assert.equal(lost(F), 0);
});
const kits = extra => { const cam = new T.PerspectiveCamera(50, .5, .1, 500); cam.position.set(0, 5, 9); cam.updateMatrixWorld(); return stub({ as() { return this; }, camera: cam, dt: 1 / 60, blade: (a, b) => { a.set(0, 1, 0); b.set(0, .1, 1); return true; }, look: { dark: [], eclipse(k) { this.dark.push(k); } }, ...extra }); };
test('the lines hang until the blade is home, snap one after another in time with the rules, and nothing stays', () => {
  for (const [low, reduced, armed] of [[true, false, true], [false, false, true], [true, true, false]]) {
    const F = world(60, [[0, 3], [3, 2], [-3, 4]]), kit = kits({ low, reduced, chest: (a, e) => a.set(e.x, .8, e.z), byId: id => F.enemies.find(e => e.id === id), ...(armed ? {} : { blade: () => false }) }), P = picture.make(kit); kit.F = F; const n = []; let most = 0;
    for (let i = 0; i < 420; i++) { F.step({ skill: i ? 0 : 60 }); kit.age = i / 60; kit.p = F.player; const was = kit.marks; for (const e of F.events) if (e.type === 'spell') P.event(e, F); P.step(F, 1 / 60, F.hero); most = Math.max(most, kit.marks - was); if (F.hero.action) n[Math.round(F.hero.action.t * 60)] = P.lines.filter(l => l.gone < 0).length; }
    assert.equal(n[B.over], 8); assert.equal(n[B.clench - 1], 8); for (let i = 0; i < 7; i++) assert.equal(n[B.clench + i * S.snap + 1], 7 - i, 'after snap ' + i); assert.equal(n[B.peak + 2], 0); assert.ok(Math.abs(snapAt(7) * 60 - B.peak) < 1e-6);
    assert.ok(most < 420, 'calls of the brush in one picture: ' + most); assert.equal(P.lines.length, 0); assert.equal(P.on, null); assert.ok(Math.max(...kit.look.dark) > .9); assert.equal(kit.kicks.length, reduced ? 0 : 8); if (!reduced) assert.equal(kit.kicks.indexOf(Math.max(...kit.kicks)), 7, 'the last one is the heaviest');
    const was = kit.marks; P.step(F, 1 / 60, F.hero); assert.equal(kit.marks, was, 'nothing is drawn any more'); P.clear(); P.dispose();
  }
});
test('the body is never that of Cold Lines, and the films end', () => {
  for (const n of [30, 60, 90, 118, 140, 160]) { const row = id => { const r = [0, 0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26]; POSE[id](r, {}, n / 60, {}); assert.ok(r.every(Number.isFinite)); return r; }, a = row(60), b = row(49); assert.ok(Math.hypot(...a.map((v, i) => v - b[i])) > .6, 'tick ' + n); }
  for (const f of [FILM[60], BIG[60]]) { assert.equal(f.at(-1)[1], null); for (let i = 1; i < f.length; i++) assert.ok(f[i][0] > f[i - 1][0]); }
});
test('the sounds are whole, silent in the pause, and the ripple follows the fight', () => {
  for (const [k, make] of Object.entries(sound.make[60])) { const d = make(); assert.ok(d.every(Number.isFinite), k); assert.ok(d.reduce((m, v) => Math.max(m, Math.abs(v)), 0) <= 1, k); }
  const F = world(60, [[0, 3]]), heard = []; let i = 0; const P = { play: (id, n, v, { lag = 0 } = {}) => { if (n.startsWith('r_')) return false; heard.push([n, i / 60 + lag]); return true; } }; for (; i < 300; i++) { F.step({ skill: i ? 0 : 60 }); for (const e of F.events) if (e.type === 'spell') sound.cue(e, F, P); sound.step(F, 1 / 60, P); }
  const of = n => heard.filter(q => q[0] === n).map(q => q[1]); assert.equal(of('stroke').length, 8); assert.equal(of('snap').length, 7); assert.equal(of('last').length, 1); assert.equal(of('tight').length, 1); assert.ok(of('last')[0] > of('snap').at(-1)); assert.ok(Math.abs(of('snap')[1] - of('snap')[0] - S.snap / 60) < .02);
  assert.ok(of('hang')[0] + sound.make[60].hang().length / 32000 < B.over / 60 + .04, 'the wire is quiet before the blade is home');
});
test('a friend sees curved lines that hang, then go; not a plain ring', () => {
  let n = 0; const M = createMagic({ stroke: (a, b) => { n++; assert.ok(Number.isFinite(a.x + b.y + b.z)); }, loop() {}, bolt() {} }), Q = { spells: [], yaw: 0, who: 'lan' }, at = { x: 2, y: 0, z: 3, yaw: 1 }, from = { x: 0, y: 1, z: 0 }, o = { x: 0, y: 0, z: 0, hero: {}, thin: 1, low: true };
  M.event(Q, { type: 'spell', skill: 60, rank: 2, stage: 'start', ...at }, 0, from); for (let i = 0; i < 4; i++) M.event(Q, { type: 'spell', skill: 60, rank: 2, stage: 'pulse', ...at }, 700 + i * 260, from); assert.equal(Q.spells.filter(q => q.form === 'wire').length, 4);
  M.draw(Q, 1900, o); assert.ok(n > 20); M.event(Q, { type: 'spell', skill: 60, rank: 2, stage: 'peak', ...at }, 2350, from); M.draw(Q, 2400, o); M.draw(Q, 2350 + LIFE.wire, o); assert.equal(Q.spells.length, 0);
});
