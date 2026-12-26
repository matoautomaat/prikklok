// In a fight with a giant the fixed pieces of its lair (the rock of the quarry, the stones and wood of the nest, the pillars of the caves, the hoist back up)
// stood solid between the lens and you. Now those pieces have a paint that can open, and the round hole also opens in the lairs that lie in a cave.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const read = n => readFileSync(new URL('../../web/sky/' + n, import.meta.url), 'utf8'), world = read('world.js'), rock = read('echo/peak_rock.js');
const rule = /const inLair = (g => [^;]+);/.exec(world)?.[1];
const inLair = (now, g) => new Function('now', 'return ' + rule)(now)(g);

test('on the whole floor of every giant the hole is open, and nowhere else on the way', async () => {
  assert.ok(rule); let giants = 0;
  for (const [land, level] of [['peak', 2], ['bellwater', 2], ['skerry', 2]]) {
    const C = (await import(`../../web/sky/places/${land}.js`)).makeCourse({ level });
    for (const g of C.guards.filter(q => q.giant)) {
      giants++; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; assert.ok(inLair({ x: g.x + g.r * Math.sin(a), y: g.stand.y, z: g.z + g.r * Math.cos(a) }, g), `${g.id} at its edge`); }
      assert.ok(inLair(g.stand, g), g.id + ' where you begin'); assert.ok(!inLair({ x: g.x, y: g.stand.y + 9, z: g.z }, g), 'not on a path far above it'); assert.ok(!inLair({ x: g.x + g.r + 7, y: g.y, z: g.z }, g), 'not outside');
    }
    assert.ok(!C.guards.some(g => !g.giant && inLair(g, g)), 'small animals keep the rule they had');
  }
  assert.ok(giants >= 7, 'five on the dark mountain, Bellhart and Skerrok');
});
test('it asks for a fight; in a cave, where the hole is shut, only the lair opens', () => {
  const l = /^\s*lair = .*$/m.exec(world)?.[0] || ''; for (const k of ['playing', 'cam.view?.clearance', 'find(inLair)']) assert.ok(l.includes(k), k);
  assert.match(world, /CULL\.other = playing && \(lair \|\| veil < \.1\)/); assert.match(world, /if \(lair\) hole\.value\.w \+= \.4/);
  assert.match(world, /get lair\(\) \{ return lair; \}/);
});
test('the rock opens only in such a fight, with paints that were made before', () => {
  assert.match(rock, /open_\(!!w\.lair\)/); assert.match(rock, /face\.material = on \? PIT : OUT/); assert.match(rock, /o\.material = on \? SHELL : IN/);
  assert.match(rock, /w\.dissolve\?\.\(SHELL\)/); assert.doesNotMatch(rock, /w\.thin\?\.\(SHELL/, 'behind the wall of a cave there is nothing to see');
  assert.match(rock, /w\.thin\?\.\(PIT, '1\.4', '3\.2', false, true\)/, 'the floor before the lens never goes thin');
  assert.match(rock, /new THREE\.BatchedMesh\(1, 3, 3, PIT\)/); assert.match(rock, /new THREE\.Mesh\(g, SHELL\)/); // look.js leaves a thing out of the picture while the card learns its paint
  assert.match(rock, /new THREE\.Mesh\(geo\[n\], inside \? GROWN : PIT\)/, 'the hoist beside a lair opens too');
});
