// Thunder Wyrm (58): safe until the strike, everybody in one tick, a few small aftershocks; picture and sound belong to the same moments.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { stub } from './great-spells.test.mjs';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';
import { FILM, BIG } from '../../web/sky/combat/spell_scene.js';
import picture from '../../web/sky/combat/view_more_thunder.js';
import { createWyrms } from '../../web/sky/echo/mates_wyrm.js';
import { createMagic } from '../../web/sky/echo/mates_magic.js';
import { PACK, SKIN } from '../../web/sky/combat/spell_wyrm.js';
import { FILES } from '../../web/sky/files.js';
import '../../web/sky/combat/sound_spells.js';
import sound from '../../web/sky/combat/sound_more_thunder.js';

const S = SPELLS[58];
const world = (make = createCombat, rank = 2) => {
  const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0,
    enemies: [[0, 3], [3, -2], [-4, 1], [0, 30]].map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI })), stats: { hp: 1000, crit: 0, skills: [58], ranks: { 58: rank } } });
  for (const e of F.enemies) { e.hp = e.max = 5000; e.rest = 999; } F.hero.charge[58] = 400; return F;
};

test('nothing hurts you from the first sign until after the strike', () => {
  const F = world(); let paid = false; for (let i = 0; i <= S.strike + 2; i++) { F.step({ skill: i ? 0 : 58 }); paid ||= F.hero.action?.paid; if (paid && i > S.wind + 1) assert.ok(F.hero.safe > 0, 'tick ' + i); }
  assert.ok(paid);
});
test('everybody near is struck in the same tick, once hard and then a few times lightly; who is far away is not', () => {
  const F = world(), hits = [], after = []; for (let i = 0; i < 420; i++) { const was = F.enemies.map(e => e.hp); F.step({ skill: i ? 0 : 58 }); const lost = F.enemies.map((e, j) => was[j] - e.hp); if (lost.some(Boolean)) hits.push(lost); after.push(...F.events.filter(e => e.type === 'spell' && e.stage === 'pulse' && e.n)); }
  assert.equal(after.length, S.beats); /* and lightning may jump once more by itself, as with every spell of that element */ assert.ok(hits.length <= 2 + S.beats); assert.ok(hits[0].slice(0, 3).every(v => v > 0), 'all in one tick'); assert.ok(hits.every(l => l[3] === 0), 'thirty metres away');
  for (const l of hits.slice(1)) assert.ok(Math.max(...l) < Math.min(...hits[0].slice(0, 3)) * .2, 'only aftershocks');
});
test('the service plays the same fight', () => {
  const run = make => { const F = world(make, 4); for (let i = 0; i < 420; i++) F.step({ skill: i ? 0 : 58 }); return JSON.stringify([F.hero.hp, F.player, F.enemies.map(e => [e.hp, e.x, e.z, e.stun])]); }; assert.equal(run(createCombat), run(server.createCombat));
});
test('the model is small, in the list of files, and only there for who carries the spell', () => {
  for (const url of [PACK, SKIN]) { assert.ok(existsSync(new URL(url))); assert.ok(statSync(new URL(url)).size < 120e3); assert.ok(FILES['spell/' + url.split('/').at(-1)]); }
  let asked = 0; const kit = kits(), P = picture.make(kit); P.wyrm.load = () => asked++; const F = fight(); F.stats.skills = [1]; P.step(F, 1 / 60, F.hero); assert.equal(asked, 0); F.stats.skills = [58]; P.step(F, 1 / 60, F.hero); assert.equal(asked, 1); P.dispose();
});
const kits = extra => { const cam = new T.PerspectiveCamera(50, .5, .1, 500); cam.position.set(0, 3, 9); cam.lookAt(0, 1, 0); cam.updateMatrixWorld(); return stub({ camera: cam, dt: 1 / 60, js: {}, look: { dark: [], eclipse(k, w) { this.dark.push([k, w]); } }, ...extra }); };
const fight = () => ({ t: 1, frame: 60, stats: { skills: [] }, player: { x: 0, y: 0, z: 0, yaw: 0 }, hero: { action: { skill: 58, t: S.wind / 60, yaw: 0, paid: true } }, enemies: [], warnings: [], fields: [] });
test('the picture goes black, one single flash, light again, and leaves nothing behind', () => {
  for (const reduced of [false, true]) {
    const kit = kits({ reduced }), F = fight(), P = picture.make(kit), at = { x: 0, y: 0, z: 0 }; P.wyrm.load = () => {}; P.event({ skill: 58, stage: 'start', at }, F);
    for (let i = S.wind; i < 360; i++) { F.t += 1 / 60; if (i < S.busy) F.hero.action.t = i / 60; else F.hero.action = null; if (i === S.strike) P.event({ skill: 58, stage: 'peak', at, reach: 12, targets: ['a', 'b'] }, F); P.step(F, 1 / 60, F.hero); }
    const D = kit.look.dark, n = s => Math.round(s * 60) - S.wind; assert.ok(D[n(2.7)][0] > .97, 'black in the silence'); assert.ok(D.at(-1)[0] < .05, 'the day is back');
    let flashes = 0, up = false; for (const [k, w] of D) { if (w > .3 && !up) flashes++; up = w > .15; } assert.equal(flashes, reduced ? 0 : 1); assert.ok(kit.kicks.length === (reduced ? 0 : 1));
    assert.equal(P.on, null); P.clear(); P.dispose();
  }
});
test('the films end, also the one before a giant', () => { for (const f of [FILM[58], BIG[58]]) { assert.equal(f.at(-1)[1], null); for (let i = 1; i < f.length; i++) assert.ok(f[i][0] > f[i - 1][0]); } });
test('it is silent just before the strike, and every sound is whole', () => {
  const ends = [], heard = [], play = now => ({ play(id, n, vol, { lag = 0 } = {}) { const make = sound.make[58][n]; heard.push(n); if (make) { const d = make(); assert.ok(d.every(Number.isFinite), n); assert.ok(d.reduce((m, v) => Math.max(m, Math.abs(v)), 0) <= 1, n); ends.push(now + lag + d.length / 32000); } return true; } });
  sound.cue({ stage: 'start' }, {}, play(S.wind / 60)); assert.ok(Math.max(...ends) <= S.quiet / 60 + .06, 'over by ' + Math.max(...ends)); heard.length = 0; sound.cue({ stage: 'peak' }, {}, play(S.strike / 60)); assert.ok(heard.includes('crack') && heard.includes('roll'));
});
test('a friend sees the dragon above who called it, never above himself, and the stroke; then nothing is left', () => {
  const cam = new T.PerspectiveCamera(50, .5, .1, 500); cam.position.set(0, 3, 12); cam.lookAt(0, 1, 0); cam.updateMatrixWorld(); let ink = 0; const pen = Object.fromEntries(['stroke', 'loop', 'bolt'].map(k => [k, (...a) => { ink++; for (const v of a.flatMap(q => q?.isVector3 ? q.toArray() : q)) if (typeof v === 'number') assert.ok(Number.isFinite(v)); }]));
  const D = createWyrms({ scene: new T.Scene(), camera: cam }, pen), F = { fight: { over: false } }, at = { x: 0, y: 0, z: 0, yaw: 0, skill: 58, rank: 1, type: 'spell' }; D.event(F, { ...at, stage: 'wind' }); D.wyrm.load = () => {}; D.event(F, { ...at, stage: 'start' });
  for (let i = S.wind; i < S.strike; i++) { D.draw(1 / 60, () => true); if (i > 100) { assert.ok(D.wyrm.at.z < 4, 'over there'); if (i < S.dive) assert.ok(D.wyrm.at.y > 5, 'high up until it dives'); else assert.ok(D.wyrm.at.y > 0); } } assert.ok(ink > 100);
  const M = createMagic(pen), Q = { spells: [], yaw: 0 }; M.event(Q, { ...at, stage: 'start' }, 0, at); assert.equal(Q.spells.length, 0); M.event(Q, { ...at, stage: 'peak' }, 0, at); assert.equal(Q.spells[0].form, 'bolt'); D.event(F, { ...at, stage: 'peak' }); assert.equal(D.on, null); assert.equal(D.wyrm.k, 0);
  D.event(F, { ...at, stage: 'start' }); for (let i = 0; i < 240; i++) D.draw(1 / 60, () => true); assert.equal(D.on, null, 'also when nobody told us'); D.dispose();
});
test('Mirror Self (55) and Thunder Wyrm in one fight: the reflection never calls a dragon of its own, and the service plays the same', () => {
  const run = (make, first, second) => { const F = world(make); F.stats.skills = [55, 58]; F.stats.ranks[55] = 2; F.hero.charge[55] = 400; let peaks = 0; const seen = [];
    for (let i = 0; i < 900; i++) { const at = i < 5 ? first : i > 200 && !F.hero.action && !seen.includes(second) ? second : 0; F.hero.charge[58] = Math.max(F.hero.charge[58] || 0, 99); F.step({ skill: at });
      for (const e of F.events) { const v = e.type === 'mirror' ? e.ev : e; if (v.type !== 'spell') continue; if (v.stage === 'start') seen.push(v.skill); if (v.skill === 58 && v.stage === 'peak') { peaks++; assert.notEqual(e.type, 'mirror'); } } }
    assert.ok(seen.includes(55) && seen.includes(58), 'both were cast: ' + seen); assert.equal(peaks, seen.filter(v => v === 58).length); assert.ok([F.hero.hp, F.player.x, F.player.y, F.player.z, ...F.enemies.flatMap(e => [e.hp, e.x, e.z])].every(Number.isFinite)); return JSON.stringify([F.hero.hp, F.player, F.enemies.map(e => [e.hp, e.x, e.z])]); };
  for (const [a, b] of [[55, 58], [58, 55]]) assert.equal(run(createCombat, a, b), run(server.createCombat, a, b));
});
