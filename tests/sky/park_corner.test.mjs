// The park at the top left and before the lens: the button of the park map stands beside the small map, and your animal goes aside while you play with stones, crystals, meteors or lenses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gates } from '../../web/sky/places/park.js';
const read = f => readFileSync(new URL('../../web/sky/echo/' + f, import.meta.url), 'utf8'), park = read('park.js');

test('the button of the park map keeps clear of the small map', () => assert.match(read('park/guide.js'), /\.dp-top:has\(\[data-do=menu\]\)\{[^}]*left:calc\(var\(--l\) \+ var\(--mini,0px\)\)/));
test('your animal goes aside in every game you play standing still, in no other, and always comes back', () => {
  const watched = new Function('g', 'return ' + park.match(/const watched=g=>(.+?);/)[1]);
  assert.deepEqual(gates.filter(watched).map(g => g.id).sort(), ['guardian', 'lens', 'meteor', 'rain', 'root', 'survey', 'wash', 'whisper']);
  assert.match(park, /if\(watched\(g\)\)\{X\.pack\(\)\?\.calm\(true\);X\.pack\(\)\?\.aside\?\.\(\);r\.aside=true;\}/); assert.match(park, /if\(r\.aside\)X\.pack\(\)\?\.calm\(false\);/);
});
test('at the beach your animal leaves the court while you play and comes back when you go', () => {
  const s = read('beach/volley_play.js'); assert.match(s, /N\.sit\(i\); swap\(i\); pet\(true\);/); assert.match(s, /if \(mine >= 0 && !X\.quiet\?\.\(\)\) pet\(false\);/); assert.match(s, /o\?\.calm\?\.\(on\); if \(on\) o\?\.aside\?\.\(\);/);
});
