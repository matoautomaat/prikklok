// What a player met on a wide screen (1717 x 900) and what was repaired: the animal large enough to read, no view from straight above,
// no leaves in the opening of a fight, no glass ball before the fighters, and the water of a companion that lies on the grass.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCamera } from '../../web/sky/camera.js';
import { combatFraming } from '../../web/sky/combat/framing.js';
import { createFightLens, covered } from '../../web/sky/combat/fight_lens.js';

const DT = 1 / 60, read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
function fight(aspect, d, species, bank) {
  const C = { near: () => [], ground: (x, z) => bank ? bank(x, z) : 0 }, camera = new PerspectiveCamera(50, aspect, .2, 900), cam = createCamera(camera), view = combatFraming(), lens = createFightLens({ C, cam, camera, view });
  const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: {}, yaw: 0 }, e = { id: 'a', species, hp: 1, x: 0, y: 0, z: d, yaw: 0 }, F = { player: me, enemies: [e], primary: e, target: e };
  cam.yaw = 0; cam.pitch = .25; cam.follow(me, DT, { C, snap: true, still: true }); lens.begin();
  for (let i = 0; i < 260; i++) { lens.step(DT, { me, F, turned: false }); cam.view = view; cam.follow(me, DT, { C, still: true }); camera.updateMatrixWorld(true); }
  const at = (x, y, z) => new Vector3(x, y, z).project(camera), dir = camera.getWorldDirection(new Vector3());
  return { at, me, e, camera, tall: (at(0, 1.62, 0).y - at(0, 0, 0).y) / 2, down: Math.asin(-dir.y) };
}

test('on a wide screen you fill at least a sixth of the picture beside a small animal, and it is not hidden by you', () => {
  for (const d of [1.2, 1.8, 2.6]) {
    const S = fight(1717 / 900, d, 'vliero'); assert.ok(S.tall > .165, d + ' m: ' + S.tall.toFixed(3) + ' of the height');
    assert.ok(covered(S.camera.position, S.me, S.e, .5, .9) < .25); for (const v of [S.at(0, .4, d), S.at(0, .9, 0)]) assert.ok(Math.abs(v.x) < .95 && Math.abs(v.y) < .9, 'both in the picture');
  }
});
test('it looks at the fight from the side, not from the roof', () => {
  assert.ok(fight(1717 / 900, 2.4, 'vliero').down < .66); // it was .75 and more
  assert.ok(fight(1717 / 900, 2.4, 'vliero', (x, z) => z < -2 ? 4.5 : 0).down < .96);
});
test('an upright phone keeps its own distance', () => { const S = fight(390 / 844, 1.8, 'vliero'); assert.ok(S.tall > .1 && S.tall < .2, S.tall.toFixed(3)); });
test('in a fight nothing of a leaf is left in the opening, outside a fight a quarter', () => {
  const s = read('world.js'); assert.match(s, /hVeil = uLeft \+ \(1\.0 - uLeft\) \* hr;/); assert.match(s, /s\.uniforms\.uLeft = left;/); assert.match(s, /left\.value \+= \(\(playing && cam\.view\?\.clearance \? 0 : 0\.25\) - left\.value\) \* \(1 - Math\.exp\(-6 \* dt\)\);/); assert.match(s, /uniform float uLeft;/);
});
test('a carried shield is a thin edge; only a blow on it lights it up', () => {
  const s = read('combat/view_magic.js'), mix = (a, b, w) => a + (b - a) * w, face = (facing, wave) => { const rim = Math.pow(1 - facing, mix(5, 2, wave)); return mix(0, .077, wave) + mix(.34, .92, wave) * rim; };
  assert.match(s, /pow\(1\.-facing,mix\(5\.,2\.,wave\)\)/); assert.match(s, /mix\(0\.,\.077,wave\)\+mix\(\.34,\.92,wave\)\*rim/);
  assert.ok(face(.7, 0) < .01, 'the middle is clear'); assert.ok(face(.05, 1) > .8, 'and it does light up');
});
test('the water a companion pours lies on the ground as water', () => assert.match(read('combat/view.js'), /s\.kind === 'moon' \? \{ look: 'water', power: \.62, edge: \.35 \}/));
