// The third act of the bosses: out of every new move there is a way on foot at 5 m a second, without a dodge, and never more than two dangers at once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hall } from './demons_hall.mjs';
import { BOSSES, border, worth } from '../../web/sky/combat/rt_demon_boss.js';
import { SLICE } from '../../web/sky/combat/rt_demon_court.js';
import { STAR, STRIPES, WHIRL } from '../../web/sky/combat/rt_demon_last.js';
import { DT, dist, trace, turn, yawTo } from '../../web/sky/combat/rt_space.js';

const HALF = 14, last = species => BOSSES[species].phases.length - 1;
function duel(species, n, blow, { edge = 13.6 } = {}) { // the boss stands somewhere, you stand somewhere, this move begins now
  const F = hall([{ species, z: 7 }], { half: HALF, seed: n + 1 }), e = F.enemies[0]; F.player.x = 2 * (edge - 1.6) * ((n * .618) % 1) - edge + 1.6; F.player.z = 2 * (edge - 1.6) * ((n * .414) % 1) - edge + 1.6; e.x = 6 * Math.sin(n); e.z = 6 * Math.cos(n * 1.7); e.rest = 0; F.most = edge;
  const phase = last(species), i = BOSSES[species].phases[phase].row.findIndex(m => m.includes(blow)); e.reign = { phase, i, move: null, step: 0, enter: 0, change: 0, far: 0, wide: 0, bells: 0, left: 0, guilty: null, under: false };
  if (!['verdict3', 'star', 'breath3'].includes(blow)) { F.player.x = e.x * .3; F.player.z = e.z * .3; } for (let k = 0; k < 400 && e.blow?.id !== blow; k++) F.step(); assert.equal(e.blow?.id, blow); F.seen.length = 0; return [F, e];
}
const walk = (F, yaw, v = 5) => { const p = F.player, q = trace(F, p, yaw, v * DT), m = F.most; p.x = Math.max(-m, Math.min(m, q.x)); p.z = Math.max(-m, Math.min(m, q.z)); };
const toward = (F, to, v = 5) => { const d = dist(F.player, to); if (d > .08) walk(F, yawTo(F.player, to), Math.min(v, d / DT)); }, hits = F => F.seen.filter(v => v.type === 'hurt').length;
const caught = (n, f) => { let bad = 0; for (let k = 0; k < n; k++) if (f(k)) bad++; return bad; };

test('the whirl: close to him or far away you are safe, in between it hits once a turn', () => {
  const at = (d, k = 1) => { const [F, e] = duel('knell', k, 'whirl'); F.run(1.2 + WHIRL.turns * 6.2832 / WHIRL.speed + .1, f => { const a = yawTo(e, f.player); f.player.x = e.x + d * Math.sin(a); f.player.z = e.z + d * Math.cos(a); }); return hits(F); };
  assert.equal(at(2.6), 0); assert.equal(at(7.2), 0); assert.ok(at(5) >= 1 && at(5) <= 3);
  assert.equal(caught(150, k => { const [F, e] = duel('knell', k, 'whirl'); F.run(3.6, f => { if (e.blow?.id !== 'whirl') return; const d = dist(e, f.player); if (d > 2.2) walk(f, yawTo(f.player, e)); }); return hits(F); }), 0);
});
test('the Verdict three times: the next free slice always lies beside you', () => {
  assert.equal(caught(300, k => { const [F, e] = duel('ozmarel', k, 'verdict3', { edge: 10 }), m = { x: 0, z: 0 }; F.run(7.4, f => { if (!f.warnings.length) return; const G = e.reign.guilty, r = Math.min(9, Math.max(2.5, dist(m, f.player))), a = yawTo(m, f.player); let best = null; for (let i = 0; i < 8; i++) if (!G.includes(i)) { const o = turn(i * SLICE - a); if (best === null || Math.abs(o) < Math.abs(best)) best = o; }
    toward(f, { x: Math.sin(a + best) * r, z: Math.cos(a + best) * r }); }); assert.equal(e.reign.guilty.length, 6); return hits(F); }), 0);
});
test('he sinks: nothing reaches him there, and who walks on is not under him when he comes up', () => {
  assert.equal(caught(200, k => { const [F, e] = duel('ozmarel', k, 'sink', { edge: 10 }); let low = 0; F.run(2.25, f => { low = Math.min(low, e.lift); if (e.lift < -3 && e.lift > -6) assert.ok(worth(e) === 0 || e.blow.duration - e.blow.t < .2); if (e.blow?.t > 1.2) { const a = yawTo(e, f.player), to = { x: e.x + 5 * Math.sin(a), z: e.z + 5 * Math.cos(a) }; walk(f, Math.max(Math.abs(to.x), Math.abs(to.z)) > 9.8 ? a + 1.9 : a); } }); assert.ok(low < -5.9); assert.equal(e.lift, 0); assert.ok(worth(e) > 0); return hits(F); }), 0);
  const [F] = duel('ozmarel', 3, 'sink'); F.run(2.3); assert.equal(hits(F), 1);
});
test('the star: walk along in the gap, from everywhere', () => {
  assert.equal(caught(300, k => { const [F, e] = duel('vhorrak', k, 'star'); F.run(1.6 + STAR.time - .1, f => { const q = e.blow; if (!q?.marks.length) return; const step = 6.2832 / STAR.arms, a = yawTo(e, f.player), o = turn(a - q.arm - step / 2), n = Math.floor(o / step + .5), to = q.arm + step / 2 + n * step, r = Math.min(5, Math.max(3.4, dist(e, f.player) - .1)); toward(f, { x: e.x + r * Math.sin(to), z: e.z + r * Math.cos(to) }); }); return hits(F); }), 0);
});
test('the round breath: behind it and close to him you walk along', () => {
  assert.equal(caught(300, k => { const [F, e] = duel('vhorrak', k, 'breath3'); F.run(3.8 + 4.95, f => { const q = e.blow; if (q?.id !== 'breath3') return; const now = q.beam ? q.beam.yaw : q.yaw, to = now - q.side * 1.15; const r = 3; let a = yawTo(e, f.player); const o = turn(to - a); a += Math.max(-1, Math.min(1, o)) * (Math.abs(o) > .9 ? .9 : 1); toward(f, { x: e.x + r * Math.sin(a), z: e.z + r * Math.cos(a) }); }); return hits(F); }), 0);
  const [F, e] = duel('vhorrak', 5, 'breath3'); F.player.x = e.x + 6; F.player.z = e.z; F.run(9); assert.equal(hits(F), 1);
});
test('the stripes: three of six, in turn, a long warning, still during a great blow, gone with him', () => {
  const F = hall([{ species: 'vhorrak', z: 5 }], { half: HALF }), e = F.enemies[0]; F.run(2); for (let k = 0; k < 2; k++) { e.hp -= border(F, e, e.max); F.step(); F.run(2.3); } assert.equal(e.reign.phase, 2); const S = () => F.horde.stripes; assert.ok(S()); assert.equal(F.horde.edge, null);
  const sides = new Set(); let from = null, hot = 0; F.run(60, f => { f.hero.hp = f.hero.max; f.player.x = 3 * Math.sin(f.t); f.player.z = -6; const s = S(), q = e.blow; if (q && q.t > .05 && (q.signature || q.id === 'star' || q.id === 'quake')) assert.equal(s.on || s.k > 0 ? 1 : 0, 0); if (s.k > 0 && from === null) from = f.t; if (s.on) { if (!hot) assert.ok(f.t - from >= STRIPES.wait - .05); hot = 1; sides.add(s.side); } if (!s.k) { from = null; hot = 0; } }); assert.equal(sides.size, 2); e.hp = 0; F.run(.1); assert.equal(F.horde.stripes, null);
});
test('never more than two dangers at once', () => { // the edge that burns lies still and is not counted. One blow (its marks land together or one after the other) and what the floor does; a ring that runs out counts as its blow
  for (const species of Object.keys(BOSSES)) { const F = hall([{ species, z: 5 }], { half: HALF, seed: 9 }), e = F.enemies[0]; F.run(2); for (let k = 0; k < 2; k++) { e.hp -= border(F, e, e.max); F.step(); F.run(2.3); } let most = 0;
    F.run(70, f => { f.hero.hp = f.hero.max; f.player.x = 5 * Math.sin(f.t * .5); f.player.z = 5 * Math.cos(f.t * .4); for (const o of f.enemies) if (o !== e) o.hp = 0; const floor = (f.horde.stripes?.on ? 1 : 0) + ((f.horde.pools || []).length ? 1 : 0), soon = new Set(f.warnings.filter(s => s.at - s.t < .3 || s.started).map(s => s.slices ? 'v' : s.gaps ? 'b' : s.star ? 's' : s.cross ? 'c' : s.one || s)); most = Math.max(most, floor + soon.size); assert.ok(floor + soon.size <= 2, species + ' ' + [...soon].map(s => s.move || s)); }); assert.ok(most > 0); }
});
