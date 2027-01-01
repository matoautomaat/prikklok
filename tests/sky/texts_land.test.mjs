// The words of a land stay in that land. The mountain calls its camp "Last Campfire"; sail home after it and Home Isle is Home Isle again.   node --test tests/sky/texts_land.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { texts } from '../../web/sky/texts.js';
import { TEXTS as PEAK } from '../../web/sky/places/peak.js';

test('after the mountain the home island has its own name back', () => {
  for (const [lang, home, fire] of [['en', 'Home Isle', 'Last Campfire'], ['zh', '家园岛', '最后的营火']]) {
    const before = texts(lang); assert.equal(before('area.camp'), home);
    const peak = texts(lang); peak.add(PEAK); assert.equal(peak('area.camp'), fire); assert.ok(peak.has('area.under'));
    assert.equal(texts(lang)('area.camp'), home, 'the next land'); assert.equal(before('area.camp'), home);
  }
  assert.ok(texts('en')('area.under'), 'a part with a list of its own still knows a word that only a land has');
});
