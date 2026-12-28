// The music round a finishing film: it steps back and comes again, and the silence that a place asks for (the DJ, the snow quest) stays apart from that.
// Once both were called `hush` in audio.js: the second took the place of the first, and after a film the music of the land was gone for good.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');

test('no name stands twice among what the sound can do', () => {
  const s = read('audio.js'), from = s.indexOf('\n  const api = {'), names = [...s.slice(from).matchAll(/^    (?:get )?([a-z]\w*)\(/gm)].map(m => m[1]).filter(n => !['if', 'for', 'while', 'switch'].includes(n));
  assert.ok(from > 0 && names.includes('hush') && names.includes('dim') && names.includes('music')); assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});
test('a film only turns the music down, it never asks for the silence of a place', () => {
  const s = read('combat/finale.js'); assert.match(s, /audio\?\.dim\?\.\(\.35, \.3\)/); assert.match(s, /audio\?\.dim\?\.\(1, \.8\)/); assert.doesNotMatch(s, /audio\?*\.hush/);
});
