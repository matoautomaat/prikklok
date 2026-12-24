// Stormbreak Isle, the engine: an open hunt on the hero, the blows and the threats of the ordinary fights.
import assert from 'node:assert/strict';
import test from 'node:test';
import { makeGround, BEACONS, WAYS } from './_storm_ground.mjs';
import { play, replay } from './_storm_play.mjs';
import { stormPath, PIECE } from '../../web/sky/storm/rules/path.js';
import { checkPiece } from '../../web/sky/storm/rules/check.js';
import { spawn, living, scatter, drive } from '../../web/sky/storm/rules/crowd.js';
import { addLine, route, near, possible } from '../../web/sky/storm/rules/lines.js';
import { NOBODY } from '../../web/sky/storm/rules/field.js';
import { cut } from '../../web/sky/storm/rules/cut.js';
import { hit, field } from '../../web/sky/combat/rt_hits.js';
import { disc, dist, contains, yawTo } from '../../web/sky/combat/rt_space.js';
import { heroOf, statsOf } from '../../web/sky/echo/rules/hero.js';

const C = makeGround(), stats = { ...statsOf(heroOf({})), crit: 0 };
const at = (x, z) => ({ x, y: C.solids[0].top(x, z), z });
const make = (more = {}, x = 0, z = 0) => stormPath({ C, start: { ...at(x, z), yaw: 0 }, seed: 3, stats, ...more });
const foe = (F, x, z, more = {}) => spawn(F, { species: 'dakko', ...at(x, z), max: 60, level: 3, ...more });
const run = (P, n, input = {}) => { const all = []; for (let i = 0; i < n; i++) { P.advance(typeof input === 'function' ? input(i) : input); all.push(...P.F.events); } return all; };

test('nobody near: you swing and cast freely, and nothing is over', () => {
  const P = make(), ev = run(P, 90, i => ({ attack: i === 5, skill: i === 50 ? 1 : 0, held: i >= 50 ? 1 : 0, aim: 0 }));
  assert.ok(ev.some(e => e.type === 'swing')); assert.ok(ev.some(e => e.type === 'cast' && e.skill === 1), 'lightning goes into the air');
  assert.equal(P.F.result, null); assert.equal(P.F.target, null); assert.equal(P.F.primary, NOBODY);
});

test('one falls and the hunt goes on; walking far away ends nothing; only the boss ends it', () => {
  const P = make(), F = P.F, a = foe(F, 0, 3); hit(F, a, 999); assert.equal(a.hp, 0); assert.equal(F.result, null);
  run(P, 120); assert.equal(F.enemies.length, 0, 'the dead make room');
  foe(F, 0, 3); Object.assign(F.player, at(-34, 4)); run(P, 60); assert.equal(F.result, null);
  const b = foe(F, -34, 9, { species: 'nian', rank: 2, boss: true, max: 50 }); assert.equal(F.primary, b);
  for (let i = 0; i < 90 && !F.result; i++) { hit(F, b, 400, 'physical'); P.advance({}); }
  assert.equal(F.result, 'win');
});

test('it notices you first, then its pack does, and it loses you again', () => {
  const P = make(), F = P.F, a = foe(F, 0, 8, { pack: 1, yaw: Math.PI, sight: 9 }), b = foe(F, 4, 19, { pack: 1, yaw: 0, sight: 9 });
  const ev = run(P, 100); assert.ok(ev.some(e => e.type === 'notice' && e.to === a)); assert.equal(a.mode, 'chase'); assert.notEqual(b.mode, 'roam');
  Object.assign(F.player, at(-34, 10)); const later = run(P, 400); assert.ok(later.some(e => e.type === 'lose' && e.to === b)); assert.ok(['home', 'roam'].includes(b.mode), b.mode);
});

test('at most two blows at once, never two in the same instant', () => {
  const P = make({ stats: { ...stats, hp: 1e6 } }), F = P.F; for (let i = 0; i < 12; i++) foe(F, Math.sin(i / 2) * 6, Math.cos(i / 2) * 6, { max: 1e6, mode: 'chase' });
  assert.equal(living(F), 12); assert.equal(foe(F, 1, 9), null, 'full');
  let most = 0, close = 9; for (let i = 0; i < 1500; i++) { P.advance({}); const q = F.enemies.filter(e => e.cue && e.cue.t < e.cue.duration).map(e => e.cue.duration - e.cue.t).sort((x, y) => x - y);
    most = Math.max(most, F.enemies.filter(e => e.cue).length); for (let k = 1; k < q.length; k++) close = Math.min(close, q[k] - q[k - 1]); }
  assert.ok(most <= 2, String(most)); assert.ok(close > .25, String(close));
});

test('a line strikes who comes onto it, breaks a guard, and needs time', () => {
  const P = make(), F = P.F, l = addLine(F, 0, 2, route(BEACONS, WAYS, 0, 2), { charge: 1 }); // through (-10, -10)
  assert.ok(near(l.way, -10, -10) < .01);
  const b = foe(F, -13, -4, { rank: 1, shell: .7, max: 4000, stationary: true }); P.advance({}); assert.equal(b.ward, .7);
  const hp = b.hp; hit(F, b, 100, 'physical'); const shut = hp - b.hp;
  Object.assign(b, at(-10, -10)); const ev = run(P, 1); assert.ok(ev.some(e => e.type === 'crossed')); assert.ok(ev.some(e => e.type === 'ward' && !e.up)); assert.equal(b.ward, 0); assert.ok(l.charge < .01);
  const mid = b.hp; hit(F, b, 100, 'physical'); assert.ok(mid - b.hp > shut * 3, `${mid - b.hp} against ${shut}`);
  const up = run(P, 400); assert.ok(up.some(e => e.type === 'ward' && e.up), 'the guard comes back'); assert.ok(l.charge < 1); run(P, 500); assert.equal(l.charge, 1);
  assert.ok(!run(P, 60).some(e => e.type === 'crossed'), 'standing on it is not coming onto it');
  assert.deepEqual(possible([0, 2]).map(q => q.id), ['1-2', '2-3', '2-4']);
});

test('upgrades from outside: a puddle, a fork that hears what another did, a loaded blow, a drive', () => {
  const P = make(), F = P.F, heard = [];
  F.hooks.push({ event(F, e) { if (e.type === 'dodge' && !e.skill) field(F, disc(F.hero.left || e, 1.6), 'water', 0, .05, s => { for (const q of F.enemies) if (q.hp && contains(s, q)) q.wet = 3; }, 4, .2); } });
  const a = foe(F, 0, .8, { stationary: true, max: 500 }), c = foe(F, 3, 2, { stationary: true, max: 500 }); c.wet = 9;
  run(P, 30, i => ({ dodge: i === 2, move: -Math.PI / 2 })); assert.ok(a.wet > 0, 'wet by the puddle');
  F.hooks.push({ event(F, e) { if (e.type === 'hit' && e.element === 'lightning' && e.to.wet && e.tier !== 'tick') for (const q of F.enemies) if (q !== e.to && q.wet) hit(F, q, 5, 'lightning', 0, { secondary: true, from: e.to }); } },
    { event(F, e) { if (e.type === 'hit') heard.push(e.tier); } });
  F.hooks.reverse(); // whoever listens first still hears it, one step later
  const hp = c.hp; field(F, disc(a, .1), 'lightning', 0, 0, () => hit(F, a, 5, 'lightning', 0)); run(P, 3); assert.ok(c.hp < hp); assert.ok(heard.includes('tick'));
  const base = F.stats.attack; let seen = 0;
  F.hooks.push({ before(F) { F.stats.attack = base * 2.2; }, step(F) { seen++; F.stats.attack = base; } }); run(P, 1); assert.equal(seen, 1);
  const s = foe(F, 8, 8, { species: 'vonkel' }), to = at(14, 14), d = dist(s, to); assert.ok(drive(F, s, to)); run(P, 70); assert.ok(dist(s, to) < d - 3, 'it runs where it is driven');
  assert.equal(drive(F, foe(F, 9, -9, { rank: 1 }), to), false, 'an elite does not care');
});

test('they run off when told to, and can no longer be hurt', () => {
  const P = make(), F = P.F, a = foe(F, 0, 6); scatter(F); assert.equal(hit(F, a, 50), false); run(P, 200); assert.equal(F.enemies.length, 0);
});

test('every piece played again gives the same run, to the last digit', () => {
  for (const seed of [1, 2]) {
    const { pieces, info } = play({ seed, minutes: 3, piece: 3600 }); assert.equal(pieces.length, 3); assert.ok(info.death > 3, 'something happens: ' + JSON.stringify(info));
    for (const [i, one] of pieces.entries()) {
      const r = replay(JSON.parse(JSON.stringify(one)), makeGround()); assert.equal(r.steps, one.steps);
      if (pieces[i + 1]) assert.deepEqual(JSON.parse(JSON.stringify(r.state)), JSON.parse(JSON.stringify(pieces[i + 1].state)), `piece ${i} of seed ${seed}`);
      assert.ok(one.tape.length < 63000, 'three parts at most: ' + one.tape.length);
    }
  }
});

test('the server refuses a piece that is too long for the clock, too big, or claims an end', () => {
  const P = make(); const state = cut(P.F, P.W); for (let i = 0; i < 900; i++) P.advance({ x: 0, z: 1 }); const tape = P.piece(), bad = e => e.code === 'bad', fresh = () => ({ C: makeGround(), state: JSON.parse(JSON.stringify(state)), tape });
  assert.equal(checkPiece({ ...fresh(), seconds: 16 }).steps, 900); assert.equal(P.steps, 0);
  assert.throws(() => checkPiece({ ...fresh(), seconds: 5 }), bad); assert.throws(() => checkPiece({ ...fresh(), ended: true }), bad); assert.throws(() => checkPiece({ ...fresh(), tape: 'A'.repeat(63001) }), bad);
});

test('a run may be cut in a quiet moment and must be after a minute and a half', () => {
  const P = make(), F = P.F; for (let i = 0; i < PIECE * .8 - 1; i++) P.advance({}); assert.equal(P.due, false); P.advance({}); assert.equal(P.due, true); F.warnings.push({}); assert.equal(P.due, false); F.warnings.length = 0;
  P.piece(); cut(F, P.W); assert.equal(P.due, false);
});

test('you walk in from a jump on a moving world: the phone and the server begin with the same runner', () => {
  const start = { ...at(-30, 4), yaw: 1, vx: 4, vz: 2 }, walk = (P, n) => { for (let i = 0; i < n; i++) P.advance({ x: 1, z: .3, dodge: i === 40 }); return JSON.stringify(cut(P.F, P.W)); };
  const live = make(); run(live, 300, { x: -1, z: 0, up: true }); const old = Object.assign(live.F.player, { cp: 0, fallsHere: 2, glide: true, vineT: .3, lights: 4, last: { x: 1, y: 2, z: 3 } });
  const a = stormPath({ C, W: live.W, player: old, start, clock: 80, seed: 9, stats }), b = stormPath({ C: makeGround(), start, clock: 80, seed: 9, stats });
  assert.equal(walk(a, 200).replace('"lights":4', '"lights":0'), walk(b, 200));
});
