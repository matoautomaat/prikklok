// The layers round the basic and medium spells (combat/view_spell_open.js), the splash of the Healing globe, and what friends see of the fire spells (echo/mates_magic.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import layers, { LAYERED } from '../../web/sky/combat/view_spell_open.js';
import { createBurst } from '../../web/sky/combat/spell_burst.js';
import { createMagic, LIFE } from '../../web/sky/echo/mates_magic.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';

const paper = () => { const said = [], foe = { id: 'a', x: 2, y: 0, z: 0, hp: 9 }, art = new Proxy({}, { get: (_, k) => (...a) => { said.push([k, ...a]); } }), V = () => new T.Vector3();
  const kit = { V, art, low: true, stats: { who: 'lan' }, p: { x: 0, y: 0, z: 0, yaw: 0 }, ground: (x, z, y) => y, chest: (o, e) => o.set(e.x, 1, e.z), palm: o => o.set(0, 1, 0), broad: () => .5, tall: () => 1, as: () => kit, tint() {}, byId: id => (id === 'a' ? foe : null) }; return { kit, said, foe }; };
const STAGES = ['wind', 'start', 'pulse', 'peak', 'land', 'break', 'end'];

test('every layered spell draws something, within the pool, and whole numbers go to the look kit', () => {
  for (const id of LAYERED) { const { kit, said, foe } = paper(), L = layers.make(kit), F = { enemies: [foe] };
    for (const stage of STAGES) { L.event({ skill: id, stage, at: { x: 0, y: 0, z: 0 }, from: { x: -2, y: 0, z: 0 }, reach: 3, radius: 3, yaw: 0, time: 3, targets: ['a'] }, F); if (id === 33) kit.p.x = 3; L.step(F, 1 / 60, { action: { skill: id, t: .1, contact: .3 } }); }
    assert.ok(said.some(q => q[0] === 'floor' || q[0] === 'hit'), `${id}`); for (const q of said) for (const v of q.slice(1)) { if (typeof v === 'number') assert.ok(Number.isFinite(v), `${id} ${q[0]}`); if (v?.isVector3) assert.ok(Number.isFinite(v.x + v.y + v.z), `${id} ${q[0]}`); } }
});
test('one event never throws more than 20 large pieces on a phone; nobody hit and no target is fine', () => {
  for (const id of LAYERED) for (const stage of STAGES) { const { kit, said } = paper(), L = layers.make(kit); L.event({ skill: id, stage, at: { x: 0, y: 0, z: 0 }, reach: 3, yaw: 0, targets: [] }, { enemies: [] }); assert.ok(said.filter(q => q[0] === 'throw').length <= 20, `${id} ${stage}`); L.clear(); }
});
test('friends see a wall of flame that ends where the rule ends, once, and a flower for the Fire Blossom', () => {
  const strokes = [], loops = [], M = createMagic({ stroke: (a, b) => strokes.push([a.clone(), b.clone()]), loop: (at, y, r) => loops.push(r), bolt() {} }), S = { spells: [], who: 'lan' }, at = { x: 0, y: 0, z: 0 }, from = { x: 0, y: 1, z: 0 };
  for (const stage of ['start', 'peak']) M.event(S, { type: 'spell', skill: 39, stage, rank: 2, ...at, yaw: 0 }, 0, from); assert.deepEqual(S.spells.map(q => q.form), ['crown']);
  M.draw(S, LIFE.crown * .4, { x: 0, y: 0, z: 0, yaw: 0, hero: {}, thin: 1, low: true }); const R = SPELLS[39].reach[1]; assert.ok(Math.abs(Math.max(...loops) - R) < .1); assert.ok(strokes.length >= 32 && strokes.length <= 48); assert.ok(strokes.every(([a]) => Math.abs(Math.hypot(a.x, a.z) - R) < .1));
  S.spells.length = 0; M.event(S, { type: 'spell', skill: 38, stage: 'land', rank: 1, ...at, yaw: 0 }, 0, from); M.event(S, { type: 'spell', skill: 38, stage: 'peak', rank: 1, ...at, yaw: 0 }, 0, from); assert.ok(S.spells.every(q => q.form === 'petals'));
});
test('the layers of your own spells have your own colour, those of anybody else the colour of what you see', () => {
  for (const [who, own] of [['masker', [15, 43, 37]], ['asami', [25, 52, 48]], ['lan', [42, 20, 47]]]) { const { kit } = paper(); kit.stats.who = who; const B = createBurst(kit);
    for (const id of [...LAYERED, 25, 52, 20]) assert.equal(B.el(id) === 'own', own.includes(id), `${who} ${id}`); }
  const { kit } = paper(); kit.stats.who = 'own'; const B = createBurst(kit); assert.deepEqual([37, 53, 8, 49].map(B.el), ['light', 'water', 'fire', 'ice']);
});
