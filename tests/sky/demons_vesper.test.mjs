// Pale Vesper: out of everything she does there is a way on foot at 5 m a second, without a dodge, from everywhere; her lantern, her smoke, her pauses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hall } from './demons_hall.mjs';
import { BOSSES, border, worth } from '../../web/sky/combat/rt_demon_boss.js';
import { DT, contains, dist, trace, turn, yawTo } from '../../web/sky/combat/rt_space.js';

const HALF = 14;
function duel(n, phase, blow, less = phase ? 4 : 1) { // she stands somewhere, you stand somewhere, this move begins now
  const F = hall([{ species: 'vesper', z: 7 }], { half: HALF, seed: n + 1 }), e = F.enemies[0], w = HALF - less; F.most = HALF - (phase ? 3 : 0) - .3; F.player.x = 2 * w * ((n * .618) % 1) - w; F.player.z = 2 * w * ((n * .414) % 1) - w;
  if (phase) F.horde.edge = { half: HALF - 3, on: true }; const c = trace(F, F.player, yawTo(F.player, { x: 0, z: 0 }), 5); e.x = c.x; e.z = c.z;
  const i = BOSSES.vesper.phases[phase].row.findIndex(m => m.flat().includes(blow)); e.reign = { phase, i, move: null, step: 0, enter: 0, change: 0, far: 0, wide: 0, bells: 0, left: 0, guilty: null, under: false };
  if (e.reign.i === 3 && phase === 0) while (e.blow?.id !== blow) { e.reign.i = 3; e.blow = e.cue = null; F.warnings.length = 0; if (e.after) e.after.length = 0; e.rest = 0; e.open = 0; e.lift = 0; e.reign.move = null; F.step(); }
  for (let k = 0; k < 60 && e.blow?.id !== blow; k++) F.step(); assert.equal(e.blow?.id, blow); F.seen.length = 0; return [F, e];
}
const walk = (F, yaw, v = 5) => { const p = F.player, q = trace(F, p, yaw, v * DT), m = F.most; p.x = Math.max(-m, Math.min(m, q.x)); p.z = Math.max(-m, Math.min(m, q.z)); };
const toward = (F, to) => { const d = dist(F.player, to); if (d > .08) walk(F, yawTo(F.player, to), Math.min(5, d / DT)); }, hits = F => F.seen.filter(v => v.type === 'hurt').length;
const caught = (n, f) => { const bad = []; for (let k = 0; k < n; k++) if (f(k)) bad.push(k); return bad; };
// Steps out of every mark that will hit where you stand: the shortest way that is free in a while.
function evade(F) { const p = F.player, l = F.warnings.filter(s => !s.dark && !s.tagged), inn = q => l.some(s => contains(s.route || s, q) || !s.route && contains({ ...s, range: s.range + .3 }, q)); if (!inn(p)) return; for (const far of [.5, 1, 1.5, 2, 3, 4, 5]) for (let i = 0; i < 16; i++) { const q = trace(F, p, i * .3927, far); if (Math.abs(q.x) < F.most && Math.abs(q.z) < F.most && dist(p, q) > far - .1 && !inn(q)) { const n = trace(F, p, i * .3927, .4); if (!l.some(s => s.ball && dist(s, n) < 1)) walk(F, i * .3927); return; } } } // lets a ball that is just passing go by first
// Out of the way of somebody who comes running: straight aside, to the side with the most room.
function aside(F) { const p = F.player, s = F.warnings.find(s => s.kind === 'lane' && !s.tagged && contains({ ...(s.route || s), width: 2.4 }, p)); if (!s) return; const room = k => Math.min(3, F.most - Math.max(Math.abs(p.x + 3 * Math.sin(s.yaw + k)), Math.abs(p.z + 3 * Math.cos(s.yaw + k)))); if (!SIDE.has(s)) SIDE.set(s, room(1.5708) >= room(-1.5708) ? 1.5708 : -1.5708); walk(F, s.yaw + SIDE.get(s)); }
const SIDE = new WeakMap();

test('the vigil: outside the light it takes a third, inside nothing; you always reach a light, in every act', () => {
  for (let phase = 0; phase < 3; phase++) {
    const [F] = duel(4, phase, 'vigil'); F.run(3.9, f => { const l = f.horde.lights; if (!l) return; for (const [x, z] of [[0, 0], [9, 9], [-9, 9], [9, -9], [-9, -9]]) if (l.every(c => dist(c, { x, z }) > 4)) { f.player.x = x; f.player.z = z; return; } }); assert.equal(F.seen.find(v => v.type === 'hurt')?.amount, 35, 'act ' + phase); assert.equal(F.horde.lights, null);
    assert.deepEqual(caught(300, k => { const [F] = duel(k, phase, 'vigil'); const l = F.horde.lights; assert.equal(l.length, phase === 1 ? 2 : 3); assert.ok(l.some(c => dist(c, F.player) < 7)); if (phase === 2) for (let i = 1; i < 3; i++) assert.ok(dist(l[i], l[i - 1]) < 3.7);
      let t = 0; F.run(3.7, f => { t += DT; const now = f.horde.lights; if (!now) return; const a = now.filter(c => c.ends - t > .2); toward(f, phase === 2 ? a[0] || now[2] : [...now].sort((a, b) => dist(a, f.player) - dist(b, f.player))[0]); }); return hits(F); }), [], 'act ' + phase);
  }
});
test('after the vigil the lantern hangs loose: more than two seconds open', () => { const [F, e] = duel(3, 0, 'vigil'); let open = 0; F.run(6.2, () => { if (worth(e) === 1.5) open++; }); assert.ok(open > 130, String(open)); });
test('a fan of balls, five and then four between them: a step aside is enough', () => { for (const [phase, blow] of [[0, 'balls'], [1, 'balls1']]) assert.deepEqual(caught(150, k => { const [F] = duel(k, phase, blow); F.run(3.5, evade); return hits(F); }).filter(k => { // where the simple walker is caught: is there one straight walk of a second or less that is free all the time?
  for (let i = 0; i < 16; i++) for (const from of [0, .3, .6, .9, 1.2]) for (const time of [.2, .4, .7, 1]) { const [F] = duel(k, phase, blow); let t = 0; F.run(3.4, f => { t += DT; if (t > from && t < from + time) walk(f, i * .3927); }); if (!hits(F)) return false; } return true; }), [], blow); });
test('she sinks away, a glow shows where she comes up, and her lunge can be walked out of', () => {
  for (const phase of [0, 1]) assert.deepEqual(caught(150, k => { const [F, e] = duel(k, phase, phase ? 'gone' : 'gone'); let under = 0, seen = null; F.run(phase ? 5.4 : 3, f => { if (e.reign.under) { under++; assert.equal(worth(e), 0); if (e.blow.t > .35) { seen ||= { x: e.x, z: e.z }; assert.ok(dist(f.player, e) < 6); } } aside(f); }); assert.ok(under > 40); return hits(F); }), []);
  const [F, e] = duel(2, 0, 'gone'); F.run(4, f => { if (e.blow?.id === 'lunge' && !f.seen.some(v => v.type === 'hurt')) f.player.vx = 0; }); assert.equal(F.seen.find(v => v.type === 'hurt')?.amount, 14); assert.equal(e.lift, 0);
});
test('three shapes: two of smoke, she comes last and then stands open', () => {
  const [F, e] = duel(5, 2, 'gone3'); let most = 0; F.run(1.25, f => { most = Math.max(most, f.horde.ghosts?.length || 0); }); assert.equal(most, 2); assert.ok(F.horde.ghosts.every(g => dist(g, e) > 3)); let open = 0; F.run(5.8, () => { if (worth(e) === 1.5) open++; }); assert.ok(open > 90); assert.equal(F.horde.ghosts, null); assert.ok(hits(F) >= 1);
  assert.deepEqual(caught(200, k => { const [F] = duel(k, 2, 'gone3'); F.run(5.6, aside); return hits(F); }), []);
});
test('the thorns leave one slice free, the spiral a way between its arms', () => {
  assert.deepEqual(caught(200, k => { const [F, e] = duel(k, 2, 'thorns'); assert.equal(F.warnings.filter(s => s.one === 'thorns').length, 5); F.run(1.4, f => { const q = e.blow; if (q?.id === 'thorns') { const c = q.marks[0]; toward(f, { x: c.x + 1.8 * Math.sin(q.free), z: c.z + 1.8 * Math.cos(q.free) }); } }); return hits(F); }), []);
  const bad = caught(100, k => { const [F, e] = duel(k, 2, 'spiral'); let last = 0; F.run(6, f => { const q = e.blow; if (q?.id !== 'spiral' || q.arm === undefined) { evade(f); return; } const a = yawTo(e, f.player), d = dist(e, f.player), want = turn(q.arm - q.way * SPIN(d) + 1.5708), o = [want, turn(want + Math.PI)].sort((x, y) => Math.abs(turn(x - a)) - Math.abs(turn(y - a)))[0], r = Math.min(3, d); toward(f, { x: e.x + r * Math.sin(o), z: e.z + r * Math.cos(o) }); last = d; }); return hits(F); }); assert.ok(bad.length <= 0, bad.join());
});
const SPIN = d => .9 * d / 5;
test('waking the small ones can be broken off, and then she stands open', () => {
  const [F, e] = duel(6, 1, 'raise4'); F.run(1.65); assert.equal(F.enemies.length, 5);
  const [G, v] = duel(6, 1, 'raise4'); G.run(.5); v.hp -= 80; G.run(.1); assert.equal(v.blow, null); assert.ok(v.open > 1.5); assert.equal(worth(v), 1.5); assert.equal(G.enemies.length, 1);
});
test('fog: two, three, four clouds, it stays in the hall, sleeps while the lantern hangs, and is gone with her', () => {
  const F = hall([{ species: 'vesper', z: 7 }], { half: HALF }), e = F.enemies[0], clouds = () => (F.horde.pools || []).filter(p => p.fog); F.run(2); for (let k = 0; k < 3; k++) { assert.equal(clouds().length, k + 2); F.run(25, f => { f.hero.hp = f.hero.max; for (const c of clouds()) { assert.ok(Math.abs(c.x) < HALF && Math.abs(c.z) < HALF); if (e.blow?.signature) assert.ok(!c.lit || e.blow.t < .02); } }); if (k < 2) { e.hp -= border(F, e, e.max); F.step(); F.run(2.3); } }
  e.hp = 0; F.run(.1); assert.equal(F.horde.pools.length, 0); assert.equal(F.warnings.length, 0); assert.equal(F.horde.edge, null);
});
