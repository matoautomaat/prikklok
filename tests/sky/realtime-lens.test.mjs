// The lens in a fight with an animal: you and the animal both in the picture, calmly, and never against the player (combat/fight_lens.js).
// And whom your blows go to (combat/rt_target.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCamera, turn } from '../../web/sky/camera.js';
import { combatFraming } from '../../web/sky/combat/framing.js';
import { createFightLens, covered, flicker, LENS } from '../../web/sky/combat/fight_lens.js';
import { first, nextOf } from '../../web/sky/combat/rt_target.js';
import { createCombat } from '../../web/sky/combat/rules.js';

const DT = 1 / 60, SCREENS = { phone: 390 / 844, lying: 844 / 390, pc: 16 / 9 }, W = .5, H = .9;
// ground: a flat field; bank: how high the ground is at a place
function scene(aspect, { at = { x: 0, z: 1.6 }, species = 'vonkel', bank = null, reduced = false, yaw = 0, wait = 0, touch = false } = {}) {

  const C = { near: () => [], ground: (x, z) => bank ? bank(x, z) : 0 };
  const camera = new PerspectiveCamera(50, aspect, .2, 900), cam = createCamera(camera), view = combatFraming(), lens = createFightLens({ C, cam, camera, view });
  const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: {}, yaw: 0 }, e = { id: 'a', species, hp: 1, y: 0, yaw: 0, ...at };
  const F = { player: me, enemies: [e], primary: e, target: e };
  cam.yaw = yaw; cam.pitch = .25; cam.follow(me, DT, { C, snap: true, still: true }); cam.yaw = yaw; for (let i = 0; i < 90; i++) cam.follow(me, DT, { C, still: true });
  lens.begin(wait);
  const dir = new Vector3(), was = new Vector3(); camera.getWorldDirection(was);
  const S = { camera, cam, me, e, F, view, lens, most: 0, step(look = 0, n = 1, tip = 0) { for (let i = 0; i < n; i++) { lens.step(DT, { me, F, turned: !!(look || tip), reduced, touch }); cam.view = view; cam.follow(me, DT, { C, still: true, lookX: look, lookY: tip }); camera.updateMatrixWorld(true); camera.getWorldDirection(dir); S.most = Math.max(S.most, dir.angleTo(was)); was.copy(dir); } return S; },
    hidden: (q = e) => covered(camera.position, me, q, W, H), at(q = e, y = .5) { return new Vector3(q.x, q.y + y, q.z).project(camera); } };
  return S;
}
const inside = v => Math.abs(v.x) < .95 && Math.abs(v.y) < .95;

test('a small animal right before you is seen past you, on every screen', () => {
  for (const [name, aspect] of Object.entries(SCREENS)) for (const d of [1.2, 1.4, 1.8, 2.4]) {
    const S = scene(aspect, { at: { x: 0, z: d } }); S.step(0, 100);
    assert.ok(S.hidden() < .25, name + ' at ' + d + ' m: ' + S.hidden().toFixed(2) + ' hidden');
    assert.ok(inside(S.at()) && inside(S.at(S.me, .9)), name + ' both in the picture'); assert.ok(S.cam.pitch < 1, 'not straight down');
  }
});
test('it moves softly, and then it rests: no to and fro round a circling animal', () => {
  for (const aspect of Object.values(SCREENS)) {
    const S = scene(aspect), sides = []; S.step(0, 90); assert.ok(S.most < 2.6 * DT, 'a turn of ' + (S.most / DT).toFixed(2) + ' rad/s');
    const still = S.cam.yaw; S.step(0, 120); assert.ok(Math.abs(turn(S.cam.yaw - still)) < .02, 'nothing happens, nothing moves');
    for (let i = 0; i < 600; i++) { const a = i * DT * .5; S.e.x = Math.sin(a) * 1.7; S.e.z = Math.cos(a) * 1.7; S.step(); const s = Math.sign(S.lens.spin); if (Math.abs(S.lens.spin) > .15 && s !== sides.at(-1)) sides.push(s); }
    assert.ok(sides.length <= 2, 'it changed direction ' + sides.length + ' times in ten seconds');
  }
});
test('whoever turns the view keeps it; after that it only comes for an animal you cannot see', () => {
  const S = scene(SCREENS.pc); S.step(0, 60); S.step(-12, 20); S.step(); const mine = S.cam.yaw; S.step(0, 60);
  assert.equal(S.cam.yaw, mine); S.step(0, 120); if (inside(S.at())) assert.equal(S.cam.yaw, mine);
  const B = scene(SCREENS.phone, { at: { x: 0, z: 5 } }); B.step(0, 30); B.step(-25, 40); assert.ok(!inside(B.at())); B.step(0, 260); assert.ok(inside(B.at()), 'and brings back who went out of the picture');
});
test('a thumb that swipes too slowly for a dodge never leaves you with the sky or the ground alone', () => {
  for (const tip of [-14, 14]) { const S = scene(SCREENS.phone, { touch: true }); S.step(0, 60); for (let i = 0; i < 5; i++) { S.step(0, 12, tip); S.step(0, 20); assert.ok(S.cam.pitch > LENS.flat - .06 && S.cam.pitch < LENS.steep + .06, tip + ': ' + S.cam.pitch.toFixed(2)); } // it was .08 and 1.25
    S.step(0, 60 * (LENS.keep + 3)); assert.ok(S.cam.pitch >= LENS.thumb[0] - .01 && S.cam.pitch <= LENS.thumb[1] + .01, 'and later you read the animal again: ' + S.cam.pitch.toFixed(2)); assert.ok(inside(S.at())); }
  const P = scene(SCREENS.pc); P.step(0, 60); P.step(0, 20, 14); assert.ok(P.cam.pitch > 1, 'who holds a mouse looks where they want');
});
test('a phone held upright: near enough to read the animal, and both of you in the picture, also when it stands beside you', () => {
  for (const [x, z] of [[0, 1.8], [0, 4], [2.5, 1.5], [-3, 0], [1, -2.5]]) { const S = scene(SCREENS.phone, { at: { x, z }, touch: true }); S.step(0, 260); const far = S.camera.position.distanceTo(new Vector3(S.me.x, .9, S.me.z));
    assert.ok(far < 8.6, x + ',' + z + ': ' + far.toFixed(1) + ' m'); assert.ok(inside(S.at()) && inside(S.at(S.me, .9)) && inside(S.at(S.me, 1.7)), x + ',' + z); assert.ok(S.hidden() < .3); }
});
test('you begin with your back to the animal: the lens does not wait, it brings it into the picture', () => {
  for (const [name, aspect] of Object.entries(SCREENS)) for (const [x, z] of [[0, -3], [1.5, -4], [-3, -1.5]]) {
    const S = scene(aspect, { at: { x, z }, wait: 1, touch: name !== 'pc' }); let n = 0; while (!inside(S.at()) && n < 300) { S.step(); n++; }
    assert.ok(n * DT < .95, `${name} ${x},${z}: after ${(n * DT).toFixed(2)} s`); assert.ok(S.most < 4.2 * DT, `${(S.most / DT).toFixed(1)} rad/s`); // it was 1.4 to 2.0 s
  }
  const A = scene(SCREENS.phone, { at: { x: 0, z: 3 }, wait: 1, touch: true }), yaw = A.cam.yaw; A.step(0, 50); assert.equal(A.cam.yaw, yaw, 'whom you see already: your view stays as you had it');
});
test('less movement: it turns less and slower, but nobody is lost', () => {
  const A = scene(SCREENS.lying), B = scene(SCREENS.lying, { reduced: true }); A.step(0, 200); B.step(0, 200);
  assert.ok(Math.abs(B.cam.yaw) < Math.abs(A.cam.yaw)); assert.ok(B.most <= A.most);
  const L = scene(SCREENS.phone, { at: { x: -5, z: -4 }, reduced: true }); L.step(0, 300); assert.ok(inside(L.at()));
});
test('with a high bank behind you it does not look straight down', () => {
  const S = scene(SCREENS.pc, { at: { x: 0, z: 2.5 }, bank: (x, z) => z < -2 ? 4.5 : 0 }); S.step(0, 240);
  const dir = new Vector3(); S.camera.getWorldDirection(dir); assert.ok(Math.asin(-dir.y) < LENS.steep + .06, 'looks down ' + Math.asin(-dir.y).toFixed(2)); assert.ok(inside(S.at()) && inside(S.at(S.me, .9)));
});
test('a flick is short and quick; looking round is not', () => {
  const f = flicker(), play = xs => { let n = 0; for (const x of xs) n += f(x, DT); return n; }, rest = Array(12).fill(0);
  assert.equal(play([30, 40, 20, ...rest]), 1); assert.equal(play([-30, -40, -20, ...rest]), -1); assert.equal(play([5, 6, 5, ...rest]), 0); assert.equal(play([...Array(30).fill(12), ...rest]), 0);
});

const fight = (...at) => createCombat({ player: { x: 0, z: 0, y: 0, yaw: 0, ground: {} }, enemies: at.map(([x, z], i) => ({ id: 'e' + i, species: 'vonkel', level: 1, stage: 0, x, z, y: 0 })), seed: 4 });
test('another target: round you, everybody once, and the mark tells which', () => {
  const F = fight([0, 4], [-4, 0], [4, 0], [0, -4]), seen = [F.target.id];
  for (let i = 0; i < 3; i++) { const said = nextOf(F).id; F.step({ cycle: true }); assert.equal(F.target.id, said); assert.ok(F.locked); seen.push(said); }
  assert.equal(new Set(seen).size, 4); const n = nextOf(F, -1); assert.ok(n && n !== F.target);
});
test('a blow goes to the one you walk to, and nobody changes during a blow or by itself', () => {
  const F = fight([0, 2.4], [2.2, 0]), a = F.target; for (let i = 0; i < 20; i++) { F.step({}); assert.equal(F.target, a); }
  F.step({ attack: true, move: Math.PI / 2 }); assert.notEqual(F.target, a, 'you strike to the side'); const b = F.target;
  for (let i = 0; i < 6 && F.hero.action; i++) { F.step({ attack: true, move: 0 }); assert.equal(F.target, b, 'not in the middle of it'); }
  const L = fight([0, 2.4], [2.2, 0]), l = L.target; L.step({ lock: true }); L.step({ attack: true, move: Math.PI / 2 }); assert.equal(L.target, l, 'whom you hold you keep');
});
test('with nobody chosen, who is about to strike from close by goes before', () => {
  const F = fight([0, 2], [2.6, 0]); F.target = null; F.enemies[1].cue = { t: 0, duration: 1 }; assert.equal(first(F), F.enemies[1]); F.enemies[1].cue = null; assert.equal(first(F), F.enemies[0]);
});
