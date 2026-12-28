// The Uninvited on her floor in the page (echo/rose/boss.js): she waits for "step closer", is lent to the fight, comes back when you lose, and kneels when you win.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { create } from '../../web/sky/echo/rose/boss.js';
import { PLACES } from '../../web/sky/echo/rose/places.js';
import { STEP } from '../../web/sky/echo/rules/rose.js';
import { SEAT, makeCourse } from '../../web/sky/places/haunt.js';
import { floorAt } from '../../web/sky/sim.js';

const C = makeCourse({ level: 1 }), g = C.guards.find(q => q.id === 'uninvited');
function make({ answers = true } = {}) {
  const said = [], asked = [], V = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } }), B = { what: '', time: 0, body: { form: { acts: {} } }, root: { visible: true, position: V(), rotation: { y: 0 }, removeFromParent() { said.push('gone'); } } };
  for (const k of ['fade', 'glow', 'walk', 'lookAt', 'mood']) B[k] = () => B; B.stop = () => { B.what = ''; return B; }; B.do = n => { B.what = n; said.push(n); return B; }; B.place = (x, y, z, yaw) => { B.root.position.set(x, y, z); B.root.rotation.y = yaw; return B; };
  let step = STEP.boss; const me = { x: g.stand.x, y: g.stand.y, z: g.stand.z }, scene = { add() {}, remove() {} };
  const K = { X: { store: { do: async (a, q) => { asked.push([a, q.id]); if (!answers) throw new Error('away'); } }, beasts: { make: () => B, free() {} }, parts: {}, ui: { say: k => said.push(k) }, t: k => k }, C, w: { scene }, me, places: PLACES, look: { toon: o => new THREE.MeshBasicMaterial({ vertexColors: !!o?.vertexColors }), U: {} }, state: () => ({ s: step }) };
  const R = create(K), out = []; return { R, B, said, asked, out, K, step(v) { step = v; }, begin() { R.start(() => out.push('won'), () => out.push('lost')); }, run(s) { for (let i = 0; i < s * 20; i++) R.update(.05); } };
}
const wait = () => new Promise(r => setTimeout(r, 5));

test('the floor of the quest is the floor the service knows, and nobody walks off it', () => {
  assert.deepEqual([PLACES.arena.x, PLACES.arena.y, PLACES.arena.z, PLACES.arena.r], [SEAT.x, SEAT.y, SEAT.z, SEAT.r]); assert.equal(g.x, SEAT.x); assert.equal(g.z, SEAT.z);
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, x = SEAT.x + Math.sin(a) * 14.5, z = SEAT.z + Math.cos(a) * 14.5; assert.ok(Math.abs(floorAt(C, x, z, SEAT.y + .2) - SEAT.y) < .01); }
  });
test('until you step closer she mends and nothing begins; then the service hears of it', async () => {
  const q = make(); q.run(3); assert.equal(q.B.what, 'repose'); assert.equal(q.R.lair.body('uninvited'), null); assert.equal(q.R.lair.awake('uninvited'), false);
  q.begin(); assert.equal(q.R.lair.body('uninvited'), q.B); q.R.lair.heard('uninvited'); await wait(); assert.ok(q.R.lair.heard('uninvited')); assert.deepEqual(q.asked[0], ['lair', 'uninvited']);
});
test('lost: she is back in the middle, the button is told once, and it can begin again', () => {
  const q = make(); q.run(1); q.begin(); assert.equal(q.R.lair.take('uninvited'), q.B); q.run(2); assert.equal(q.R.lair.awake('uninvited'), false); q.B.place(4, 74, -105, 1); q.R.lair.back('uninvited'); assert.deepEqual(q.out, ['lost']); assert.equal(q.B.root.position.x, g.x); q.R.lair.back('uninvited'); assert.deepEqual(q.out, ['lost']);
  q.run(1); assert.equal(q.B.what, 'repose'); q.begin(); assert.equal(q.R.lair.body('uninvited'), q.B);
});
test('won: she does not go, she kneels where she fell, and the chair stands with her', () => {
  const q = make(); q.run(1); q.begin(); q.R.lair.take('uninvited'); q.B.place(5, 74, -108, 1); q.R.lair.won('uninvited'); assert.deepEqual(q.out, ['won']); assert.equal(q.B.what, 'kneel'); q.step(STEP.chair); q.run(20); assert.equal(q.B.what, 'kneel'); assert.equal(q.B.root.position.x, 5); assert.ok(q.B.root.visible && q.R.chair.up === 1); assert.ok(!q.said.includes('gone'));
});
test('she never stands in the chair: beaten in the middle, it comes up behind her', () => {
  const q = make(); q.run(1); q.begin(); q.R.lair.take('uninvited'); q.B.place(g.x + .5, 74, g.z, 0); q.R.lair.won('uninvited'); q.step(STEP.chair); q.run(5); const c = q.R.chair; assert.equal(c.up, 1); assert.ok(Math.hypot(c.at.x - q.B.root.position.x, c.at.z - q.B.root.position.z) > 3);
});
test('a win the service did not count: after a while she mends again', () => { const q = make(); q.run(1); q.begin(); q.R.lair.take('uninvited'); q.R.lair.won('uninvited'); q.run(10); assert.equal(q.B.what, 'repose'); });
test('a friend was first, just as you stepped closer: it ends at once and says nothing of a lost line', () => { const q = make({ answers: false }); q.run(1); q.begin(); q.R.lair.lend('uninvited', true); q.run(1); assert.deepEqual(q.out, ['lost']); q.run(20); assert.ok(!q.said.includes('say.offline')); assert.equal(q.R.lair.take('uninvited'), q.B, 'and you can still join him'); });
test('no line: it says so after a while and the button comes back', () => { const q = make({ answers: false }); q.run(1); q.begin(); q.run(15); assert.deepEqual(q.out, ['lost']); assert.ok(q.said.includes('say.offline')); });
test('you see her fall and hear what she asks: the chair never stands between your eyes and her, and you do not wake up before she has spoken', () => {
  const q = make(); q.K.w.camera = { position: { x: g.x, y: 77, z: g.z + 9 } }; q.run(1); q.begin(); q.R.lair.take('uninvited'); const foe = { boss: 'uninvited', phase: 3, hp: 50 }; q.K.X.parts.combat = { tale: { F: { primary: foe } } };
  q.B.place(g.x, 74, g.z - 5, 0); q.run(3); assert.equal(q.R.chair.up, 1); assert.equal(q.R.chair.at.z, g.z); // in the middle, in front of her
  foe.hp = 0; q.run(4); const c = q.R.chair; assert.equal(c.up, 1); assert.ok(c.at.z < g.z - 5 - 3); // behind her now
  q.R.lair.won('uninvited'); q.step(STEP.chair); q.run(3); assert.ok(q.R.stays); assert.ok(c.at.z < g.z - 8); q.run(3); assert.ok(!q.R.stays);
});
test('wherever you stand when she falls, and when you walk round her after it: no part of the chair is before her', () => {
  const free = (q, w, why) => { const V = w.position, P = q.B.root.position, c = q.R.chair, l = Math.hypot(P.x - V.x, P.z - V.z), x = c.at.x - V.x, z = c.at.z - V.z, along = (x * (P.x - V.x) + z * (P.z - V.z)) / l, side = Math.abs(x * (P.z - V.z) - z * (P.x - V.x)) / l; assert.ok(c.up === 0 || along > l || (side - 2) / along > 2.5 / l, why + ' ' + [along, side, l, c.up].map(n => n.toFixed(1))); };
  for (let i = 0; i < 16; i++) for (const far of [3, 6, 9]) {
    const q = make(), a = i * Math.PI / 8, x = g.x + Math.sin(a) * far, z = g.z + Math.cos(a) * far, at = b => ({ position: { x: x + Math.sin(b) * 9, y: 77, z: z + Math.cos(b) * 9 } });
    for (let k = 0; k < 6; k++) { if (k) { q.K.w.camera = at(k * 1.1); q.run(3); free(q, q.K.w.camera, 'walks ' + [i, far, k]); continue; } q.K.w.camera = at(0); q.run(1); q.begin(); q.R.lair.take('uninvited'); const foe = { boss: 'uninvited', phase: 3, hp: 50 }; q.K.X.parts.combat = { tale: { F: { primary: foe } } }; q.B.place(x, 74, z, 0); q.run(3); foe.hp = 0; q.run(3); free(q, q.K.w.camera, 'falls ' + [i, far]); q.R.lair.won('uninvited'); q.step(STEP.chair); }
  }
});
test('a friend fights her: nothing begins here, you join in', () => { const q = make(); q.run(1); assert.ok(!q.R.taken); q.R.lair.lend('uninvited', true); assert.ok(q.R.taken && q.R.lair.lent()); q.run(1); assert.ok(!q.B.root.visible); q.R.lair.lend('uninvited', false); q.run(1); assert.ok(!q.R.taken && q.B.root.visible); /* he is done or went away: she is yours again */ });
