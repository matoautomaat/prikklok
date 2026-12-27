// The long film of 55 Mirror Self (finale_55.js, finale_glass.js), how the beaten one goes down in a film (finale_fall.js), and that a last blow of one of the three brings the film.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import film, { open, out, RING, FOLD, STRIKE, CRACK, BREAK, LONG, MANY } from '../../web/sky/combat/finale_55.js';
import { pieces, mirror } from '../../web/sky/combat/finale_glass.js';
import { createFall } from '../../web/sky/combat/finale_fall.js';
import { CH, compile } from '../../web/sky/echo/beasts/_move.js';

test('one of the three deals the last blow: the page hears it as yours, and the film is there', () => {
  for (const make of [createCombat, server.createCombat]) {
    const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: [{ species: 'dakko', id: 'e0', level: 1, x: 0, y: 0, z: 3, yaw: Math.PI, boss: 'nian' }], stats: { hp: 1000, crit: 0, shield: true, skills: [55], ranks: { 55: 1 } } }), e = F.enemies[0]; e.hp = e.max = 5e4; e.rest = 999; F.hero.charge[55] = 999; e.phase = 3;
    let heard = null, wrapped = 0; for (let i = 0; i < 1200 && !heard; i++) { F.step({ skill: i ? 0 : 55 }); if (i === 200) e.hp = 3; for (const ev of F.events) { if (ev.type === 'finale') heard = ev; if (ev.type === 'mirror' && ev.what === 'finale') wrapped++; } }
    assert.ok(heard, 'the film is told'); assert.equal(wrapped, 0); assert.equal(heard.skill, 55); assert.equal(heard.from, F.player); assert.ok(Math.abs(heard.yaw - Math.atan2(e.x - F.player.x, e.z - F.player.z)) < 1e-6, 'you look at the giant'); assert.equal(F.finale.yaw, heard.yaw);
  }
});
test('the picture breaks in pieces that together are the whole picture', () => {
  for (const seed of [1, 3, 8]) { const { pos: P } = pieces(seed), side = (i, j, x, y) => (P[j] - P[i]) * (y - P[i + 1]) - (P[j + 1] - P[i + 1]) * (x - P[i]);
    for (let n = 0; n < 900; n++) { const x = -1 + (n % 30 + .513) / 15, y = -1 + (Math.floor(n / 30) + .487) / 15; let in_ = 0; for (let i = 0; i < P.length; i += 9) { const a = side(i, i + 3, x, y), b = side(i + 3, i + 6, x, y), c = side(i + 6, i, x, y); if (a > 0 && b > 0 && c > 0 || a < 0 && b < 0 && c < 0) in_++; } assert.equal(in_, 1, `one piece at ${x}, ${y}, seed ${seed}`); } }
  const p = new T.Vector3(1, 0, 2), k = new T.Vector3(.6, 0, .8), M = mirror(p, k, new T.Matrix4()), a = new T.Vector3(4, 1, -3), b = a.clone().applyMatrix4(M); assert.ok(b.clone().applyMatrix4(M).distanceTo(a) < 1e-9); assert.ok(Math.abs(b.sub(p).dot(k) + a.clone().sub(p).dot(k)) < 1e-9, 'as far behind the glass as before it');
});
test('the film: shots without a gap, always from the beginning, every mirror opens before the kaleidoscope', () => {
  assert.equal(film.id, 55); assert.equal(film.late, 0); assert.ok(film.long >= 7 && film.long <= 12); film.shots.forEach((s, i) => { assert.equal(s.from, i ? film.shots[i - 1].to : 0); assert.ok(s.keys[0][0] === s.from && s.keys.at(-1)[0] <= s.to && s.keys.every(k => k.flat().every(Number.isFinite))); }); assert.equal(film.shots.at(-1).to, film.long);
  for (let i = 0; i < MANY; i++) { assert.equal(open(RING, i), 0); assert.ok(open(FOLD, i) > .95); } assert.ok(out(RING) < .01 && out(STRIKE + .3) > .9); assert.ok(RING < FOLD && FOLD < STRIKE && STRIKE < CRACK && CRACK < BREAK && BREAK < LONG);
  for (const n of ['rise', 'fold', 'strike', 'shatter', 'open', 'crack', 'step']) assert.ok(film.sounds[n], n); film.pose(new Array(15).fill(0), 1, () => {}, { span: () => .5 });
});
test('the beaten one goes down and stays down, and nothing of it stays behind on his body', () => {
  const c = k => CH.indexOf(k), faint = compile({ dur: 1.2, hold: true, keys: [[1.2, { y: -.3, lean: 16 }]] }), B = { body: { form: { acts: { faint } } } }, e = { hp: 5 }, S = { foe: { e, body: B }, kit: {} }, act = v => { const a = new Float32Array(CH.length); a[c('up')] = v; return { act: a }; };
  let F = createFall(S), M = act(.8); B.touch(M, .02, 'keen'); assert.ok(Math.abs(M.act[c('up')] - .8) < 1e-6, 'standing: as he was'); F.land = 1; M = act(.8); B.touch(M, .02, 'keen'); assert.equal(M.act[c('up')], 0, 'out of his jump');
  F.down = 1; M = act(.8); assert.equal(B.touch(M, .02, 'keen'), 'closed'); assert.ok(M.act[c('y')] < -.25 && Math.abs(M.act[c('up')]) < 1e-6); F.crush = 1; M = act(0); B.touch(M, .02); assert.ok(M.act[c('sq')] < -.4 && M.act[c('flx')] > .1 && M.act[c('frx')] < -.1, 'flat, his legs apart');
  F.dispose(); assert.equal(B.touch, undefined); assert.ok(performance.now() - B.felled < 500, 'his own end goes on from the ground'); B.felled = 0; const old = () => 'joy'; B.touch = old; F = createFall(S); F.hang = 1; M = act(0); B.touch(M, .1); assert.ok(M.act.some(v => Math.abs(v) > .1)); assert.ok(M.act.every(Number.isFinite)); F.dispose(); assert.equal(B.touch, old); assert.equal(B.felled, 0, 'he never went down'); createFall({ foe: { e }, kit: {} }).dispose();
});
