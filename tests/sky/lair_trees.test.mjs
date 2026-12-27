// The bare trees in the Old Nian's quarry are one piece with the quarry, drawn with the mountain's own material.
// They stood solid between the lens and you in the middle of a fight. That piece has to open like every other tree.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const read = n => readFileSync(new URL('../../web/sky/' + n, import.meta.url), 'utf8');
test('the quarry has a material of its own, and that one gets the round hole of the world', () => {
  const s = read('echo/peak_rock.js');
  assert.match(s, /mesh\('quarry', PIT, out\)/); assert.match(s, /new Field\(OUT, LIST\.map\(bake\)\)/); assert.match(s, /createAway\(\{ face, list: LIST/, 'and the mountain from afar is made of the same list'); assert.doesNotMatch(/const LIST = .*?\.test\(n\)/.exec(s)[0], /quarry/, 'and it is not drawn a second time with the mountain'); assert.match(s, /const PIT = mat\('pit'/); assert.match(s, /w\.dissolve\?\.\(PIT\)/);
  // the hole is put in at the start of main(): the shader of the mountain has to have one the world can find
  const frag = s.slice(s.indexOf('const FRAG'), s.indexOf('const VERT') > s.indexOf('const FRAG') ? s.indexOf('const VERT') : s.indexOf('const SPOTV'));
  assert.match(frag, /void\s+main\s*\(\s*(void)?\s*\)\s*\{/);
  assert.match(read('world.js'), /return \{[\s\S]*\bdissolve\b[\s\S]*\};?/, 'the world hands it out');
});
