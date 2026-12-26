// Thunder Wyrm (58), the ram: it hangs high, dives, and its nose is on its prey in the very tick of the blow. It is never simply gone in the air: into the ground, or up and out of sight.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { stub } from './great-spells.test.mjs';
import { createCombat } from '../../web/sky/combat/rules.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';
import picture from '../../web/sky/combat/view_more_thunder.js';
import { NOSE } from '../../web/sky/combat/spell_wyrm.js';
import { createWyrms } from '../../web/sky/echo/mates_wyrm.js';
import '../../web/sky/combat/sound_spells.js';
import sound from '../../web/sky/combat/sound_more_thunder.js';

const S = SPELLS[58], AT = { x: 0, y: 0, z: 0 }, whole = D => { D.load = () => {}; Object.defineProperty(D, 'ready', { value: true }); return D; };
const nose = W => W.at.clone().addScaledVector(W.look, NOSE * W.size);
// Plays the picture alone, tick by tick; look(i, W, P) after every one of them.
function play({ foes, wide = 844 / 390, reduced = false, last = 420, before = () => {}, look = () => {} }) {
  const cam = new T.PerspectiveCamera(50, wide, .1, 500); cam.position.set(-4, 2.5, -10); cam.lookAt(0, 3, 0); cam.updateMatrixWorld();
  const kit = stub({ camera: cam, dt: 1 / 60, js: {}, reduced, p: { ...AT, yaw: 0 }, byId: id => foes.find(e => e.id === id), look: { eclipse() {} } }), P = picture.make(kit), W = whole(P.wyrm);
  const F = { t: 1, frame: 60, stats: { skills: [58] }, player: { x: 0, y: 0, z: 0, yaw: 0 }, hero: { action: { skill: 58, t: S.wind / 60, yaw: 0, paid: true } }, enemies: foes, warnings: [], fields: [] }, ids = () => foes.filter(e => e.hp > 0).map(e => e.id);
  P.event({ skill: 58, stage: 'start', at: AT }, F); let broken = false;
  for (let i = S.wind; i < last; i++) { F.t += 1 / 60; if (i < S.busy && !broken) F.hero.action.t = i / 60; else F.hero.action = null; if (before(i, foes) === 'break') { broken = true; F.hero.action = null; P.event({ skill: 58, stage: 'break', at: AT }, F); }
    if (i === S.quiet && !broken) P.event({ skill: 58, stage: 'pulse', n: 0, at: AT, targets: ids() }, F); if (i === S.strike && !broken) P.event({ skill: 58, stage: 'peak', at: AT, reach: 13, targets: ids() }, F); P.step(F, 1 / 60, F.hero); look(i, W, P); }
  P.dispose();
}
const one = () => [{ id: 'a', x: 1, y: 0, z: 4, hp: 9 }];

test('the blow falls in the tick of the ram, after the dive', () => {
  assert.ok(S.quiet < S.dive && S.dive < S.strike && S.strike < S.busy); const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: [{ species: 'dakko', id: 'a', level: 1, x: 0, y: 0, z: 4, yaw: Math.PI }], stats: { hp: 1000, crit: 0, skills: [58], ranks: { 58: 1 } } });
  const e = F.enemies[0]; e.hp = e.max = 5000; e.rest = 999; F.hero.charge[58] = 400; /* FORCE: an ultimate asks 168 points now */ let hurt = -1, t = 0; for (let i = 0; i < 400 && hurt < 0; i++) { F.step({ skill: i ? 0 : 58 }); if (F.hero.action) t = Math.round(F.hero.action.t * 60); if (e.hp < 5000) hurt = t; } assert.ok(Math.abs(hurt - S.strike) <= 1, 'hurt at ' + hurt);
});
for (const wide of [844 / 390, 390 / 844]) for (const reduced of [false, true]) test(`it hangs high, comes down faster and faster and is whole until its nose is on its prey (${wide > 1 ? 'landscape' : 'portrait'}${reduced ? ', calm' : ''})`, () => {
  const foes = one(), falls = []; let was = null, last = 0; play({ foes, wide, reduced, look(i, W) {
    if (i >= S.quiet && i < S.dive) assert.ok(W.at.y > 4, `tick ${i}: ${W.at.y}`); if (i >= S.quiet && i <= S.strike) { assert.equal(W.k, 1, 'whole in tick ' + i); }
    if (i >= S.dive && i <= S.strike) { if (was) falls.push(was.distanceTo(W.at)); was = W.at.clone(); }
    if (i === S.strike) { const d = nose(W).distanceTo(new T.Vector3(1, 0, 4)); assert.ok(d < .6, 'beside its prey by ' + d); assert.ok(W.look.y < -.6, 'head first'); }
    if (W.k > 0) last = i; } });
  const sum = l => l.reduce((n, v) => n + v, 0), third = Math.floor(falls.length / 3); assert.ok(sum(falls.slice(-third)) > 1.4 * sum(falls.slice(0, third)), 'faster and faster: ' + falls.map(v => v.toFixed(2))); assert.ok(last > S.strike + 12 && last < S.strike + 90, 'its body goes after it until ' + last);
});
test('after the blow it only goes down, and is gone when all of it is in the ground', () => {
  let y = Infinity, deep = 0; play({ foes: one(), look(i, W) { if (i > S.strike && W.k > 0) { assert.ok(W.at.y <= y + 1e-6); y = W.at.y; deep = Math.max(deep, -nose(W).y); assert.ok(W.floor > -1 && W.floor < .1); } } }); assert.ok(deep > 45, 'only ' + deep);
});
test('a giant comes first; a prey that walks is followed; when it dies early the next one is taken, and with nobody left the open field before you', () => {
  const hit = (foes, before, want, near) => play({ foes, before, look(i, W) { if (i === S.strike) { const n = nose(W), w = want(foes), d = Math.hypot(n.x - w.x, n.z - w.z); assert.ok(d < near, JSON.stringify(w) + ' missed by ' + d); assert.ok(Math.abs(n.y) < .5); } } });
  hit([...one(), { id: 'g', x: 0, y: 0, z: 9, hp: 9, boss: true, r: 2 }], undefined, () => ({ x: 0, z: 9 }), 4.6);
  hit(one(), (i, f) => { if (i > S.quiet) f[0].x += .02; }, f => f[0], .8);
  hit([{ id: 'a', x: 1, y: 0, z: 4, hp: 9 }, { id: 'b', x: -4, y: 0, z: 2, hp: 9 }, { id: 'c', x: 4, y: 0, z: 5, hp: 9 }], (i, f) => { if (i === S.dive) f[0].hp = 0; }, f => { const l = f.slice(1); return Math.hypot(l[0].x, l[0].z) < Math.hypot(l[1].x, l[1].z) ? l[0] : l[1]; }, 12);
  hit(one(), (i, f) => { if (i === S.quiet - 5) f[0].hp = 0; }, () => ({ x: 0, z: 3.2 }), .8);
});
test('called off in the air it goes up and away, also when the fight is over, and then nothing is left', () => {
  for (const when of [S.quiet + 5, S.dive + 8]) { let y = -Infinity, high = 0, end = 0; play({ foes: one(), before: i => i === when ? 'break' : '', look(i, W, P) { if (i <= when + 12) { if (i > when) assert.ok(P.busy, 'it still goes on'); return; } if (W.k > 0) { assert.ok(W.at.y >= y - 1e-6); y = W.at.y; high = Math.max(high, y); end = i; } else assert.equal(P.busy, false); } }); assert.ok(high > 25, 'seen to go: ' + high); assert.ok(end < 415); }
});
test('the last blow ends the fight: the picture alone brings it into the ground', () => {
  const cam = new T.PerspectiveCamera(50, 2, .1, 500); cam.position.set(-4, 2.5, -10); cam.lookAt(0, 3, 0); cam.updateMatrixWorld(); const kit = stub({ camera: cam, dt: 1 / 60, js: {}, byId: () => null, look: { eclipse() {} } }), P = picture.make(kit), W = whole(P.wyrm), F = { t: 1, frame: 60, stats: { skills: [58] }, player: { x: 0, y: 0, z: 0, yaw: 0 }, hero: { action: { skill: 58, t: 0, yaw: 0, paid: true } }, enemies: [], warnings: [], fields: [] };
  P.event({ skill: 58, stage: 'start', at: AT }, F); for (let i = S.wind; i <= S.strike; i++) { F.hero.action.t = i / 60; F.t += 1 / 60; P.step(F, 1 / 60, F.hero); } P.event({ skill: 58, stage: 'peak', at: AT, reach: 13, targets: [] }, F);
  P.clear(); /* as view_spells.js does when there is no fight any more */ assert.ok(P.busy); let n = 0; while (P.busy && n++ < 200) P.after(1 / 60); assert.ok(n > 5 && n < 120, 'ticks ' + n); assert.equal(W.k, 0); P.dispose();
});
test('a friend sees the same: down on the same foe, into the ground; called off, up and away', () => {
  const cam = new T.PerspectiveCamera(50, .5, .1, 500); cam.position.set(0, 3, 12); cam.lookAt(0, 1, 0); cam.updateMatrixWorld(); const pen = { stroke() {}, loop() {}, bolt() {} }, at = { ...AT, yaw: 0, skill: 58, rank: 1, type: 'spell' }, foe = { x: 2, y: 0, z: -3 };
  const go = stop => { const D = createWyrms({ scene: new T.Scene(), camera: cam }, pen), F = { fight: { over: false } }; D.event(F, { ...at, stage: 'wind' }); const W = whole(D.wyrm); D.event(F, { ...at, stage: 'start' });
    for (let i = S.wind; i < stop; i++) { if (i === S.quiet) D.event(F, { ...at, stage: 'pulse', n: 0 }, foe); D.draw(1 / 60, () => true); } return { D, F, W }; };
  let { D, F, W } = go(S.strike); D.event(F, { ...at, stage: 'peak' }); const d = nose(W).distanceTo(new T.Vector3(2, 0, -3)); assert.ok(d < .5, 'missed by ' + d); let n = 0; while (W.k > 0 && n++ < 300) D.draw(1 / 60, () => true); assert.ok(n > 10 && n < 200); assert.ok(W.k === 0); D.dispose();
  ({ D, F, W } = go(S.quiet + 10)); D.event(F, { ...at, stage: 'break' }); const y = W.at.y; let top = y; n = 0; while (W.k > 0 && n++ < 400) { D.draw(1 / 60, () => true); top = Math.max(top, W.at.y); } assert.ok(top > y + 20 && n < 400); D.dispose();
});
test('the air tears while it dives, and that sound ends on the blow', () => {
  let d = null; sound.cue({ stage: 'pulse', n: 0 }, {}, { play(id, n, vol, { lag = 0 } = {}) { if (n === 'dive') d = lag + sound.make[58].dive().length / 32000; return true; } }); assert.ok(Math.abs(S.quiet / 60 + d - S.strike / 60) < .02, String(d));
});
