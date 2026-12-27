// WOLKENTUIN: a princess or a prince in your arms (echo/carry.js, carry_pose.js), and the long skirt of who sits (skirt_lap.js). Real rules, a figure of plain bones, no graphics card.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse as castle } from '../../web/sky/places/castle.js';
import { TALE } from '../../web/sky/echo/rules/tales.js';

const el = () => ({ classList: { s: new Set(), add(k) { this.s.add(k); }, remove(k) { this.s.delete(k); }, toggle(k, v) { v ? this.s.add(k) : this.s.delete(k); } }, addEventListener(k, f) { this.f = f; }, append() {}, remove() {} });
globalThis.document = { createElement: el, head: { append() {} } };
const { createCarry, NOD, LIFT, DOWN, SLIP, AWAY } = await import('../../web/sky/echo/carry.js'), { createLap } = await import('../../web/sky/echo/skirt_lap.js'), { carries } = await import('../../web/sky/echo/mates_guest.js');
const DT = 1 / 60, PARTS = { hips: [null, 0, 0.865, 0], spine: ['hips', 0, 0.09, 0], chest: ['spine', 0, 0.18, 0], neck: ['chest', 0, 0.2, 0], head: ['neck', 0, 0.08, 0] };
for (const [n, s] of [['l', 1], ['r', -1]]) Object.assign(PARTS, { ['thigh_' + n]: ['hips', 0.078 * s, -0.02, 0], ['shin_' + n]: ['thigh_' + n, 0.006 * s, -0.387, 0.01], ['foot_' + n]: ['shin_' + n, 0.004 * s, -0.372, -0.028], ['shoulder_' + n]: ['chest', 0.03 * s, 0.13, 0], ['upperarm_' + n]: ['shoulder_' + n, 0.1 * s, 0, 0], ['forearm_' + n]: ['upperarm_' + n, 0.24 * s, 0, 0], ['hand_' + n]: ['forearm_' + n, 0.23 * s, 0, 0] });
for (let i = 0; i < 6; i++) { const s = Math.sin(i * Math.PI / 3), c = Math.cos(i * Math.PI / 3); PARTS['x_k' + i] = ['hips', 0.1 * s, 0.05, 0.08 * c]; PARTS['x_m' + i] = ['x_k' + i, 0.06 * s, -0.435, 0.05 * c]; }
function hero() { const root = new T.Group(), model = new T.Group(), bones = {}; root.add(model); for (const [n, [up, x, y, z]] of Object.entries(PARTS)) { const b = bones[n] = new T.Bone(); b.name = n; b.position.set(x, y, z); (up ? bones[up] : model).add(b); } return { root, model, bones, who: 'test' }; }
const folk = (x, y, z) => ({ x, y, z, yaw: 0, vx: 0, vz: 0, t: 0, size: 1, on: true, shown: 1, K: { hip: 0.86 }, moves: [], play(m) { this.moves.push(m); return this; }, mood() { return this; }, look() { return this; }, fade(k) { this.shown = k; return this; }, set(x, y, z, yaw) { Object.assign(this, { x, y, z, yaw }); return this; }, again() {}, at: () => null });

function world() {
  const C = castle(), you = hero(), p = { x: -6, y: 0, z: -8, vx: 0, vy: 0, vz: 0, yaw: 0, ground: {}, glide: false, dead: 0 }, X = {}, her = folk(-5.2, 0, -7.6), sable = folk(-60, 0, 0), S = { free: true }, words = [];
  const guest = { id: 'apple', ready: true, busy: false, castle: null, out: null, figure: { P: her, root: new T.Group(), yaw: 0 }, hold(on) { words.push(on); this.ready = !on; return true; } }, parts = { guest, tales: { all: [{ id: 'sea', row: TALE.sea, art: {}, step: null, A: { sea: sable } }] } }, played = [];
  const w = { look: { isWaiting: r => r === S.waits } }, Y = createCarry({ C, w, p, X, me: p, you, parts, root: { querySelector: () => ({ append() {} }) }, ui: {}, t: Object.assign(k => k, { of: v => v[0] }), store: {}, audio: { play: k => played.push(k) }, free: () => S.free });
  const step = (sec, f) => { for (let i = 0; i < Math.round(sec / DT); i++) { f?.(); Y.pose(DT); you.root.position.set(p.x, p.y, p.z); you.root.rotation.y = p.yaw; you.root.updateMatrixWorld(true); X.body?.(you, DT); you.root.updateMatrixWorld(true); Y.place(DT); Y.update(DT); } };
  return { w, C, p, X, Y, S, her, sable, guest, parts, words, step, you };
}
const near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < d;

test('you ask, a nod, up: then the arms hold and the steering is as always', () => {
  const g = world(); g.step(1); assert.equal(g.Y.near.id, 'apple'); assert.equal(g.Y.near.label, 'do.carry'); assert.ok(g.Y.toggle()); assert.deepEqual(g.her.moves, ['nod']); assert.equal(g.Y.word, '');
  const before = JSON.stringify(g.p); g.step(NOD + LIFT + 0.1); assert.ok(g.Y.arms); assert.equal(g.Y.hold.k, 1); assert.equal(g.X.body, g.Y.hold.body); assert.equal(g.Y.word, 'carry.apple'); assert.equal(g.Y.offer().label, 'do.down'); assert.equal(g.Y.near, null);
  assert.equal(JSON.stringify(g.p), before, 'carrying changes nothing of how you run and jump'); assert.ok(g.her.cradle, 'she lies in your arms'); const c = g.her.cradle; assert.ok(Math.hypot(c.x - g.p.x, c.z - g.p.z) < 0.6 && c.y > 0.8 && c.y < 1.3, `${c.x} ${c.y} ${c.z}`); assert.ok(g.Y.lens > 1);
});
test('one at a time', () => { const g = world(); g.sable.set(-6.8, 0, -7.6, 0); g.step(1); g.Y.toggle(); g.step(2); assert.equal(g.Y.take({ id: 'sea', kind: 'tale', a: g.sable, o: g.parts.tales.all[0] }), false); assert.equal(g.Y.near, null); });
test('she goes along: running, in the air, turned', () => {
  const g = world(); g.step(1); g.Y.toggle(); g.step(2); g.step(1, () => { g.p.x += 8 * DT; g.p.y = 1.4; g.p.vx = 8; g.p.ground = null; g.p.yaw = 1.57; }); const c = g.her.cradle; for (const k of ['x', 'y', 'z']) assert.ok(Number.isFinite(c[k])); assert.ok(Math.hypot(c.x - g.p.x, c.z - g.p.z) < 0.7 && c.y > g.p.y + 0.8); assert.ok(g.Y.arms);
});
test('set down: on her own feet beside you, on the ground', () => { const g = world(); g.step(1); g.Y.toggle(); g.step(2); g.Y.toggle(); g.step(DOWN + 0.1); assert.equal(g.Y.on, false); assert.equal(g.X.body, null); assert.ok(!g.her.cradle); assert.ok(near(g.her, g.p, 1.3)); assert.ok(Math.abs(g.her.y) < 0.1); assert.deepEqual(g.words, [true, false]); });
test('a fight begins: your arms are free in the same moment, and nothing waits for her', () => {
  const g = world(); g.step(1); g.Y.toggle(); g.step(2); g.Y.calm(true); assert.equal(g.X.body, null); assert.equal(g.Y.arms, false); assert.equal(g.Y.word, ''); g.S.free = false; let n = 0; while (g.Y.on && n < 200) { g.step(DT); n++; assert.equal(g.X.body, null); } assert.ok(n * DT < SLIP + 0.1, `${n} pictures`); assert.ok(near(g.her, g.p, 1.3)); g.step(1); assert.equal(g.Y.near, null);
  g.Y.calm(false); g.S.free = true; g.step(1); assert.equal(g.Y.near.id, 'apple', 'after it she can be lifted again');
});
test('a fight in the middle of the nod or the lift', () => { for (const s of [0.1, NOD + 0.3]) { const g = world(); g.step(1); g.Y.toggle(); g.step(s); g.Y.calm(true); assert.equal(g.X.body ?? null, null); g.S.free = false; g.step(SLIP + 0.1); assert.equal(g.Y.on, false); assert.deepEqual(g.words, [true, false]); assert.ok(!g.her.cradle); } });
test('a ride, a seat, a film, a dance: whatever needs your hands sets her down by itself', () => { const g = world(); g.step(1); g.Y.toggle(); g.step(2); g.S.free = false; g.step(DT); assert.equal(g.X.body, null); g.step(SLIP + 0.1); assert.equal(g.Y.on, false); });
test('off the world: she stands where you last stood, never in the air', () => { const g = world(); g.step(1); g.Y.toggle(); g.step(2); g.p.ground = null; g.p.x = 0; g.p.z = 400; g.p.y = -20; g.p.dead = 1; g.step(SLIP + 0.2); assert.equal(g.Y.on, false); assert.ok(Math.hypot(g.her.x + 6, g.her.z + 8) < 1.5 && Math.abs(g.her.y) < 0.5, `${g.her.x} ${g.her.y} ${g.her.z}`); });
test('Orin and Kael: no tale of their own. As a guest he has the name of his figure; standing in his hall he is lifted there and walks back', () => {
  const g = world(); g.guest.id = 'orin'; g.guest.figure.words = { who: ['Orin', '欧临'] }; g.step(1); assert.equal(g.Y.near.id, 'orin'); assert.equal(g.Y.near.name, 'Orin'); assert.ok(g.Y.toggle()); g.step(2); assert.equal(g.Y.word, 'carry.orin'); g.guest.figure.words = null; g.Y.toggle(); g.step(2); assert.ok(g.Y.near, 'without a name as well');
  const h = world(), kael = folk(-5.2, 0, -7.6); h.guest.id = null; h.her.on = false; h.parts.resto = { keep: { hall: { free: [{ id: 'kael', a: kael, name: 'Kael' }] } } }; h.step(1); assert.equal(h.Y.near.id, 'kael'); h.Y.toggle(); assert.equal(kael.taken, true); h.step(2); h.Y.toggle(); h.step(1); h.p.x -= AWAY + 3; h.step(12); assert.equal(h.Y.back.length, 0); assert.equal(kael.taken, false); assert.ok(near(kael, { x: -5.2, y: 0, z: -7.6 }, 0.2)); h.guest.out = 'kael'; h.p.x = -6; h.step(1); assert.ok(!h.Y.near, 'he walks with you already: not twice');
});
test('she leaves (time is up, another land): your arms come free at once', () => { const g = world(); g.step(1); g.Y.toggle(); g.step(2); g.Y.let(); assert.equal(g.X.body, null); assert.equal(g.Y.on, false); assert.ok(!g.her.cradle); const h = world(); h.step(1); h.Y.toggle(); h.step(2); h.guest.figure = null; h.step(DT); assert.equal(h.Y.on, false); assert.equal(h.X.body, null); const d = world(); d.step(1); d.Y.toggle(); d.step(2); d.Y.dispose(); assert.equal(d.X.body, null); assert.ok(!d.her.cradle); });
test('who lives here walks home when you go on, and is there again', () => {
  const g = world(); g.guest.id = null; g.her.on = false; g.sable.set(-5.2, 0, -7.6, 0.4); g.step(1); assert.equal(g.Y.near.id, 'sea'); g.Y.toggle(); g.step(2); g.step(0.8, () => { g.p.x -= 5 * DT; }); g.Y.toggle(); g.step(DOWN + 0.2); assert.equal(g.Y.back.length, 1); g.step(2); assert.equal(g.Y.back.length, 1, 'she stays while you are with her'); assert.equal(g.Y.near.id, 'sea');
  g.p.x -= AWAY + 3; g.step(12); assert.equal(g.Y.back.length, 0); assert.ok(near(g.sable, { x: -5.2, y: 0, z: -7.6 }, 0.2)); assert.equal(g.sable.taken, false); assert.equal(g.parts.tales.all[0].taken, null); assert.equal(g.sable.shown, 1);
});
test('what another page says: only names we know', () => { const P = what => ({ doing: { what } }); assert.equal(carries(P('carry.apple')), 'apple'); assert.equal(carries(P('carry.tove')), 'tove'); assert.equal(carries(P('carry.kael')), 'kael'); for (const v of ['carry.', 'carry.x', 'carry.__proto__', 'ride.c1', '', undefined]) assert.equal(carries(P(v)), ''); assert.equal(carries({}), ''); });
test('the skirt of who sits: over the knee, falling at the shin, and as it was when she stands', () => {
  const { root, bones: B } = hero(), L = createLap(B), at = k => { root.updateMatrixWorld(true); return new T.Vector3().setFromMatrixPosition(B[k].matrixWorld); }; const was = ['x_k0', 'x_m1', 'x_m4'].map(k => at(k));
  for (const s of 'lr') { B['thigh_' + s].rotation.x = -1.5; B['shin_' + s].rotation.x = 1.5; } L.set(1); for (const [k, s] of [['x_m1', 'l'], ['x_m5', 'r']]) assert.ok(at(k).distanceTo(at('shin_' + s)) < 0.13, k); assert.ok(at('x_m0').y > at('shin_l').y + 0.04, 'the lap lies on the knees');
  const hem = new T.Vector3(0, -0.15, 0).applyMatrix4(B.x_m1.matrixWorld); assert.ok(at('x_m1').y - hem.y > 0.13, 'it falls down, it does not stand out'); for (const s of 'lr') { B['thigh_' + s].rotation.x = 0; B['shin_' + s].rotation.x = 0; } L.set(0); ['x_k0', 'x_m1', 'x_m4'].forEach((k, i) => assert.ok(at(k).distanceTo(was[i]) < 1e-6));
});
test('the words are there in both languages', () => { const s = readFileSync(new URL('../../web/sky/texts.js', import.meta.url), 'utf8'); assert.match(s, /'do\.carry': \['Carry', '抱起'\], 'do\.down': \['Set down', '放下'\]/); });
test('a slow phone: no button for somebody whose picture is not ready yet, or you hold nothing', () => { const g = world(); g.her.stage = g.S.waits = {}; g.step(1); assert.ok(!g.Y.near); g.S.waits = null; g.step(0.2); assert.equal(g.Y.near?.id, 'apple'); });

test('past the side of a stair you brush the wall for a moment: she stays in your arms; down a wall for real you need your hands', async () => {
  const { HOLD } = await import('../../web/sky/echo/carry.js'), g = world(); g.step(1); g.Y.toggle(); g.step(NOD + LIFT + 0.1); g.p.ground = null; g.p.sinking = true; g.step(0.25); assert.ok(g.Y.arms); g.p.sinking = false; g.step(0.1); g.p.sinking = true; g.step(0.25); assert.ok(g.Y.arms, 'every time anew'); g.step(HOLD); assert.ok(!g.Y.arms); g.step(1); assert.ok(!g.Y.on);
  g.p.ground = {}; g.step(1); assert.ok(!g.Y.toggle(), 'nobody is lifted there'); g.p.sinking = false; g.step(1); assert.ok(g.Y.toggle());
});
test('who sleeps in your arms is not lost by a hop against a door post', async () => {
  const g = world(), q = { id: 'thorn', kind: 'rose', a: folk(-5.2, 0, -7.6), name: '', asleep: true, hold: () => true }; g.step(1); assert.ok(g.Y.take(q)); g.step(2); assert.ok(g.Y.arms);
  g.p.ground = null; g.p.sinking = true; g.step(0.9); assert.ok(g.Y.arms); g.step(1.2); assert.ok(!g.Y.arms, 'a long slide down a tower still needs your hands');
});

test('on a small phone, with your own princess beside you, you see that of a friend too when he is close by, and she does not flicker at the edge', async () => {
  const { createMatesGuest } = await import('../../web/sky/echo/mates_guest.js'), asked = []; const w = { look: { tier: 'low', loadPack: () => { asked.push(1); return new Promise(() => {}); } }, herOwn: true, scene: { add() {}, remove() {} } };
  const src = (await import('node:fs')).readFileSync(new URL('../../web/sky/echo/mates_guest.js', import.meta.url), 'utf8'), near = +/const NEAR = (\d+)/.exec(src)[1]; assert.ok(near >= 10 && near <= 20, 'near: ' + near);
  assert.match(src, /tier === 'low' && w\.herOwn && F\?\.d > \(key === F\?\.P\.id \+ id \? NEAR \+ 4 : NEAR\)/, 'further off she stays a little longer than she came'); const G = createMatesGuest({ C: {}, w }); G.update([], .016, false); G.dispose();
});

test('on a small phone the princess of a friend is drawn light from five metres (P.far), and does not switch to and fro at the border; elsewhere never', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../../web/sky/echo/mates_guest.js', import.meta.url), 'utf8'), LIGHT = +/const LIGHT = (\d+)/.exec(src)[1], body = /const light = \(\) => \{(.*)\};\n/.exec(src)[1]; assert.equal(LIGHT, 5); assert.match(src, /if \(B\) light\(\);\n/, 'asked every frame, also while he carries her or rides');
  const run = new Function('B', 'w', 'LIGHT', 'hypot', body), P = { x: 0, y: 0, z: 0 }, at = (tier, z) => { run({ P }, { look: { tier }, camera: { position: { x: 0, y: 1, z } } }, LIGHT, Math.hypot); return P.far; };
  assert.equal(at('low', 3), false); assert.equal(at('low', 4.8), false); assert.equal(at('low', 5.2), true); assert.equal(at('low', 4.8), true, 'still light just inside'); assert.equal(at('low', 4.2), false); assert.equal(at('medium', 9), false); assert.equal(at('high', 30), false);
});

test('in the hall of the castle the small button says what it does there, and the free ones are who may be lifted', async () => {
  const { readFile } = await import('node:fs/promises'), read = f => readFile(new URL('../../web/sky/' + f, import.meta.url), 'utf8'), main = await read('main.js'), hall = await read('echo/vesper/hall.js'), carry = await read('echo/carry.js');
  assert.match(main, /R\?\.id\?\.startsWith\?\.\('hall\.'\) \? R : null/); assert.match(main, /o\.second\(q \? \{ label: q\.label, use:/); assert.match(carry, /o\.label \|\| t\('tl\.talk'\)/); assert.match(hall, /id: 'hall\.' \+ id/); assert.match(hall, /get free\(\)/); assert.match(hall, /!there\(\) && parts\.carry\?\.figure !== a/, 'not left standing in a new fight');
});
test('on a low screen on its side the small button stands beside Carry, not under the round buttons of playing together', async () => {
  const { readFile } = await import('node:fs/promises'), css = await readFile(new URL('../../web/sky/echo/carry.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(orientation:landscape\) and \(max-height:440px\) \{ \.sky \.sky-act \.sky-do\.cy-talk \{ position:absolute; right:calc\(100% \+ 8px\)/);
});

test('you sit at a table: who you set down does not stay between the lens and you, she is thin at once and walks home', () => {
  const g = world(); g.guest.id = null; g.her.on = false; g.sable.set(-5.2, 0, -7.6, 0.4); g.step(1); g.Y.toggle(); g.step(2); g.Y.toggle(); g.step(DOWN + 0.2); assert.equal(g.Y.back.length, 1); assert.equal(g.sable.shown, 1);
  const s = g.sable, seat = { x: s.x, y: 0, z: s.z - 0.7, px: s.x, pz: s.z - 0.3 }; g.w.camera = { position: { x: s.x, y: 1.5, z: s.z + 1.2 } }; g.w.seated = seat; g.step(DT); assert.ok(s.shown < 0.2, `${s.shown}`);
  g.w.camera.position.z = s.z - 3; g.step(DT); assert.equal(s.shown, 1, 'not before you: there as always'); g.w.camera.position.z = s.z + 1.2; g.step(DT); g.w.seated = null; g.step(DT); assert.equal(s.shown, 1, 'you stand up');
});
