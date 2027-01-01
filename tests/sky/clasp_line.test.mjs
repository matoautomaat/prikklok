// The Hollow Emperor's shield: one line, the second time it stops you (combat/clasp_line.js).   node --test tests/sky/clasp_line.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { createClaspLine, CLASP_LINE } from '../../web/sky/combat/clasp_line.js';
const fight = () => ({ frame: 0, player: {} }), holle = { boss: 'holle' }, hit = (F, to = holle, type = 'shield') => ({ type, to, from: F.player });
test('the second blow his shield stops, and then never again in this fight', () => {
  const line = createClaspLine(), F = fight(); assert.equal(line(F, hit(F)), null); assert.equal(line(F, hit(F)), null, 'the same step is the same blow'); F.frame = 30; assert.equal(line(F, hit(F)), CLASP_LINE); for (let i = 0; i < 9; i++) { F.frame += 30; assert.equal(line(F, hit(F)), null); }
  const G = fight(); assert.equal(line(G, hit(G)), null); G.frame = 9; assert.equal(line(G, hit(G)), CLASP_LINE, 'a new fight says it again');
});
test('who has hit the clasp knows it already; your own shield and that of others say nothing', () => {
  const line = createClaspLine(), F = fight(); line(F, hit(F)); line(F, hit(F, holle, 'clasp')); F.frame = 30; assert.equal(line(F, hit(F)), null);
  const G = fight(); for (let i = 0; i < 5; i++) { G.frame += 30; assert.equal(line(G, hit(G, G.player)), null); assert.equal(line(G, hit(G, { boss: 'sovereign' })), null); }
});
test('short, in English and Chinese, and the page shows it', () => { assert.equal(CLASP_LINE.length, 2); assert.ok(CLASP_LINE[0].length < 70); assert.ok(CLASP_LINE[1].length < 28); assert.match(CLASP_LINE[1], /[\u4e00-\u9fff]/); assert.match(readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'), /claspSays\(F, event\)/); });
