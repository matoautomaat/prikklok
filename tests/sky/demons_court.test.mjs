// Ozmarel and Vhorrak: out of every signature there is a way on foot (5 m a second, slower than you walk), from everywhere, without a dodge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hall } from './demons_hall.mjs';
import { CROSS, SLICE } from '../../web/sky/combat/rt_demon_court.js';
import { DT, dist, trace, turn, yawTo } from '../../web/sky/combat/rt_space.js';

const HALF = 14;
function duel(species, phase, i, n, blow) { // the boss stands somewhere, you stand somewhere, the move `i` of this phase begins now
  const F = hall([{ species, z: 7 }], { half: HALF, seed: n + 1 }), e = F.enemies[0]; F.player.x = 24 * ((n * .618) % 1) - 12; F.player.z = 24 * ((n * .414) % 1) - 12; e.x = 6 * Math.sin(n); e.z = 6 * Math.cos(n * 1.7); e.rest = 0; if (i !== 1) { F.player.x = e.x * .3; F.player.z = e.z * .3; }
  e.reign = { phase, i, move: null, step: 0, enter: 0, change: 0, far: 0, wide: 0, bells: 0, left: 0, guilty: null }; for (let k = 0; k < 400 && e.blow?.id !== blow; k++) F.step(); assert.equal(e.blow?.id, blow); F.seen.length = 0; return [F, e];
}
const walk = (F, yaw, v = 5) => { const p = F.player, q = trace(F, p, yaw, v * DT); p.x = Math.max(-13.6, Math.min(13.6, q.x)); p.z = Math.max(-13.6, Math.min(13.6, q.z)); }, hits = (F, e) => F.seen.filter(v => v.type === 'hurt' && (v.from === e || !v.from)).length;
const caught = (n, f) => { let bad = 0; for (let k = 0; k < n; k++) if (f(k)) bad++; return bad; };

test('the Verdict: a free slice is always near, also the second time', () => {
  for (const [phase, blow, time] of [[0, 'verdict', 4.3], [1, 'verdict1', 6]]) assert.equal(caught(300, k => {
    const [F, e] = duel('ozmarel', phase, 1, k, blow), m = { x: 0, z: 0 }; F.run(time, f => { const G = e.reign.guilty, p = f.player, r = Math.max(2.5, dist(m, p)), a = yawTo(m, p); if (!f.warnings.length) return; let best = null; for (let i = 0; i < 8; i++) if (!G.includes(i)) { const o = turn(i * SLICE - a); if (best === null || Math.abs(o) < Math.abs(best)) best = o; }
      const to = { x: Math.sin(a + best) * r, z: Math.cos(a + best) * r }; if (dist(p, to) > .1) walk(f, yawTo(p, to)); }); return hits(F, e); }), 0, blow);
});
test('the wax cross: four metres from him you walk through', () => {
  assert.equal(caught(200, k => { const [F, e] = duel('ozmarel', 1, 2, k, 'waxcross'), at = { x: e.x, z: e.z }; F.player.x = at.x + 4 * Math.sin(k); F.player.z = at.z + 4 * Math.cos(k); F.run(1.4 + CROSS.time); return hits(F, e); }), 0);
});
test('wax rain: who keeps walking is never hit; who stands still is', () => {
  assert.equal(caught(100, k => { const [F, e] = duel('ozmarel', 0, 2, k, 'waxrain'); F.player.x = F.player.z = 0; F.run(3, f => walk(f, f.t * .55, 4)); return hits(F, e); }), 0); const [F, e] = duel('ozmarel', 0, 2, 1, 'waxrain'); F.run(3); assert.ok(hits(F, e) > 1);
});
test('the Kiln Breath: it draws you in, and still you get out of its half circle or behind him', () => {
  assert.equal(caught(400, k => { const [F, e] = duel('vhorrak', 0, 1, k, 'breath'); F.run(6.6, f => { const q = e.blow; if (!q || q.id !== 'breath') return; const p = f.player, a = turn(yawTo(e, p) - q.yaw), s = a >= 0 ? 1 : -1, d = dist(e, p); walk(f, yawTo(e, p) + (d > 13 ? 0 : s * (d > 3.5 ? 1.9 : 1.35))); /* far away: stay away */ }); return hits(F, e); }), 0);
  const [F, e] = duel('vhorrak', 0, 1, 7, 'breath'); F.player.x = e.x + 5; F.player.z = e.z; const d = dist(e, F.player); F.run(1); assert.ok(d - dist(e, F.player) > 1.5); F.run(6); assert.equal(hits(F, e), 1);
});
test('from the air: three strips, a step aside each time; the coals: stand still', () => {
  assert.equal(caught(200, k => { const [F, e] = duel('vhorrak', 1, 1, k, 'airbreath'); F.player.x *= .4; F.player.z *= .4; F.run(5, f => { const s = f.warnings.find(v => v.move === 'beam'); if (!s) return; const p = f.player, side = (p.x - s.x) * Math.cos(s.yaw) - (p.z - s.z) * Math.sin(s.yaw) >= 0 ? 1 : -1; walk(f, s.yaw + side * Math.PI / 2); }); return hits(F, e); }), 0);
  assert.equal(caught(100, k => { const [F, e] = duel('vhorrak', 1, 3, k, 'coals'); F.run(2.6); return hits(F, e); }), 0);
});
test('the burning edge: only outside the line, and gone with him', () => {
  const F = hall([{ species: 'vhorrak', z: 3 }], { half: HALF }), e = F.enemies[0]; F.run(1.5); e.reign.due = true; F.run(4); const E = F.horde.edge; assert.equal(E.half, 12); assert.ok(E.on); e.blow = null; e.rest = 99; e.open = 99; F.player.x = 11.7; F.player.z = 0; F.seen.length = 0; const own = v => v.type === 'hurt' && v.shape?.sea; F.run(1); assert.equal(F.seen.filter(own).length, 0); F.player.x = 12.6; F.run(1.4); assert.ok(F.seen.filter(own).length >= 2); e.hp = 0; F.run(.1); assert.equal(F.horde.edge, null);
});
