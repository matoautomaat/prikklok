// The weak place and the own rule of each of the five giants (rt_joints.js), on a bare floor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { PLACE, BARE, STUCK, BEND, LANDED, CLASP, VEIL, DRY, dry } from '../../web/sky/combat/rt_joints.js';
import { contains, dist } from '../../web/sky/combat/rt_space.js';
import { hit } from '../../web/sky/combat/rt_hits.js';
import { FORCE } from '../../web/sky/echo/rules/spells.js';

const LEVEL = { nian: 20, krakel: 23, diepbek: 26, donderwiek: 28, holle: 30 };
function fight(id, { phase = 1, at = 6, seed = 5, visible = () => true, floor = () => 0 } = {}) {
  const player = { x: 0, y: 0, z: at, yaw: Math.PI, vx: 0, vz: 0, ground: true };
  const F = createCombat({ player, stats: { hp: 1e6, crit: 0, level: LEVEL[id] }, seed, floor, visible, enemies: [{ id, species: id, boss: id, level: LEVEL[id], x: 0, y: 0, z: 0, yaw: 0 }] }), e = F.primary;
  const step = e.max * .35; e.hp = Math.floor(e.max - (phase - 1) * step - step * .05); F.said = []; e.roared = true; // RHYTHM: no roar at the start here
  F.go = (n, input = {}) => { for (let i = 0; i < n && !F.result; i++) { if (F.missed) F.hero.safe = 1; F.step(typeof input === 'function' ? input(i) : input); F.said.push(...F.events); } return F; };
  F.until = (what, n = 1500) => { for (let i = 0; i < n; i++) { F.go(1); const v = F.events.find(what); if (v) return v; } assert.fail('it never came'); };
  while (e.phase !== phase) F.go(1);
  return F;
}
const say = (F, type) => F.said.filter(v => v.type === type);
const put = (F, id, more = {}) => { const e = F.primary; e.cue = null; F.warnings.length = 0; e.string = { from: 0, to: 20, tag: 'H', open: 60, steps: [{ id, heavy: true, ticks: 0, gap: 0 }], ...more }; e.beat = 0; e.rest = 0; e.still = 0; e.open = 0; e.landed = false; return e; };

test('every giant shows its weak place after a whole string that missed you, and a blow there is worth more', () => {
  for (const id of Object.keys(PLACE)) {
    const F = fight(id); F.missed = true; const v = F.until(q => q.type === 'weak'), e = F.primary; assert.equal(v.to, e); assert.equal(v.place, PLACE[id]); assert.ok(v.time > .5 && e.weak > 0, id);
    F.events.length = 0; e.shield = 0; const a = e.hp; hit(F, e, 100, 'physical', 0, { combo: 1 }); const open = a - e.hp; assert.ok(F.events.some(q => q.type === 'weakhit' && q.first && q.place === PLACE[id]));
    F.events.length = 0; hit(F, e, 100, 'physical', 0, { combo: 1 }); assert.ok(F.events.some(q => q.type === 'weakhit' && !q.first));
    e.weak = 0; const b = e.hp; hit(F, e, 100, 'physical', 0, { combo: 1 }); assert.ok(Math.abs(open / (b - e.hp) - BARE.damage) < .03, id);
    const G = fight(id); G.missed = true; G.until(q => q.type === 'weak'); G.until(q => q.type === 'shut', 200); assert.ok(!(G.primary.weak > 0));
  }
});

test('Nian runs on until there is rock, and staggers there with its weak place bare; without rock it does not', () => {
  for (const phase of [1, 3]) {
    const F = fight('nian', { phase, visible: (a, b) => b.z < 9 }), e = put(F, 'horns'); const v = F.until(q => q.type === 'stuck', 300);
    assert.ok(Math.abs(v.time - STUCK[phase - 1] / 60) < 1e-9); assert.ok(e.stuck > 0 && e.weak > 0 && e.z > 8); const at = { x: e.x, z: e.z }; let gone = 0; for (let n = STUCK[phase - 1] - 4; n > 0; n--) { const x = e.x, z = e.z; F.go(1); gone += Math.hypot(e.x - x, e.z - z); assert.ok(!e.cue); } assert.ok(e.weak > 0 && !(e.stuck > 0)); assert.ok(gone > .8, 'it never hangs still (UNBOWED, the owner 27-12)'); assert.ok(Math.hypot(e.x - at.x, e.z - at.z) < 3, 'and stays near the rock');
  }
  const F = fight('nian'); put(F, 'horns'); F.go(180); assert.equal(say(F, 'stuck').length, 0); assert.ok(F.primary.z > 12);
});

test('Krakel: along the ground the curve of one bend stays dry, a different one each time, and it is bare after it', () => {
  const F = fight('krakel'), seen = new Set();
  for (const id of ['tremor', 'quake', 'tremor']) {
    const e = put(F, id); F.go(1); const s = e.cue.marks[0], gap = s.gap; assert.ok(gap); seen.add(e.bend); F.go(20);
    const q = { ...s, range: 5, inner: 0 }, at = yaw => ({ x: e.x + Math.sin(yaw) * 3, y: 0, z: e.z + Math.cos(yaw) * 3 });
    assert.ok(!contains(q, at(gap.yaw)) && contains(q, at(gap.yaw + 1.6)), id);
    const from = F.said.length; F.go(200); const v = F.said.slice(from).find(k => k.type === 'weak'); assert.ok(v && v.time >= BEND / 60 - 1e-9);
  }
  assert.equal(seen.size, 3);
});

test('Diepbek never closes the last way out with its water', () => {
  for (let seed = 1; seed < 9; seed++) for (const width of [2.5, 3.5, 6]) { // on a narrow bank, with the water at both sides
    const F = fight('diepbek', { phase: 2, seed, floor: (x, z) => Math.abs(x) < width ? 0 : NaN }), e = put(F, 'flood'); F.go(1);
    for (let i = 0; i < 90 && e.cue; i++) { F.go(1); const s = e.cue?.marks[0]; if (s?.locked && s.range) assert.ok(dry(F, F.player, s, s.range) || dist(s, F.player) >= s.range + .2, 'seed ' + seed + ' width ' + width); }
  }
  assert.ok(DRY >= 1.4);
});

test('Donderwiek: where it comes down is fixed from the moment its mark stands still, and after it its chest is bare', () => {
  const F = fight('donderwiek'), e = put(F, 'plunge'); let at = null;
  for (let i = 0; i < 200 && (e.cue || !i); i++) { F.go(1, { x: 1, z: 0 }); F.player.x += .1; const s = e.cue?.marks[0]; if (s?.locked && !s.started) { if (at) assert.deepEqual([s.x, s.z], at); at = [s.x, s.z]; } }
  assert.ok(at && Math.hypot(e.x - at[0], e.z - at[1]) < .01, 'it lands on its own shadow'); const v = say(F, 'weak').at(-1); assert.ok(v && v.time >= LANDED / 60 - 1e-9);
});

test('Holle: an ordinary cut does little to the shield, the bare clasp breaks half of it off, once in each opening', () => {
  const F = fight('holle', { phase: 2 }), e = F.primary, whole = Math.round(e.max * .08); assert.equal(e.shield, whole);
  const cut = () => { const n = e.shield; hit(F, e, 40 / FORCE.cut, 'physical', 0, { combo: 1 }); return n - e.shield; }, plain = cut(); e.weak = 1; F.events.length = 0; const life = e.hp, first = cut();
  assert.ok(first > whole * CLASP && F.events.some(v => v.type === 'clasp' && v.left < whole * CLASP + 1)); const second = cut(); assert.ok(second < first && !F.events.slice(-1).some(v => v.type === 'clasp'));
  assert.ok(Math.abs(second / plain - BARE.damage / VEIL) < .35, second + ' ' + plain); assert.equal(e.hp, life);
});

test('who stays under its nose is given room now and then, and it keeps to its lair', () => {
  for (const id of Object.keys(PLACE)) {
    const F = fight(id, { at: 3 }), e = F.primary; let far = 0;
    F.go(3600, () => { const p = F.player, d = dist(p, e); if (d > 3) { const a = Math.atan2(e.x - p.x, e.z - p.z); p.x += Math.sin(a) * .1; p.z += Math.cos(a) * .1; } far = Math.max(far, dist(e, e.home)); return {}; });
    assert.ok(say(F, 'spring').length >= 2 /* RHYTHM: was 3; it finishes a pattern and rests before it makes room (measured 2 with the Old Nian) */, id + ' ' + say(F, 'spring').length); assert.ok(far < 30, id + ' ' + far);
  }
});

test('the same seed is the same fight', () => {
  for (const id of Object.keys(PLACE)) { const run = () => { const F = fight(id, { at: 3 }).go(1800); const e = F.primary; return [e.x, e.z, e.yaw, F.hero.hp, F.said.length]; }; assert.deepEqual(run(), run()); }
});

test('nobody stands inside a giant: you step out, it stays where it is, and the sword still reaches', async () => {
  const { createCombat } = await import('../../web/sky/combat/rules.js');
  const { ROOM } = await import('../../web/sky/combat/rt_joints.js');
  for (const boss of ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle']) {
    const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, ground: true }, enemies: [{ id: boss, boss, species: boss, level: 20, x: 0, y: 0, z: .3, stationary: true }], stats: { level: 20 }, seed: 5 });
    const e = F.primary; for (let i = 0; i < 40; i++) { F.hero.hp = F.hero.max; F.step({}); }
    assert.ok(Math.hypot(F.player.x - e.x, F.player.z - e.z) > ROOM - .05, boss);
    const had = e.hp + (e.shield || 0); for (let i = 0; i < 40; i++) { F.hero.hp = F.hero.max; F.step({ attack: i === 0 }); }
    assert.ok(e.hp + (e.shield || 0) < had, boss);
  }
});
