// The sheet of brush marks that all the spells share (combat/spell_kit.js). Every file adds its own, and joining branches adds them up: one that does not fit must never be left out, for it would be drawn as a smear.
//   node --test tests/sky/spell-sheet.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { arrange } from '../../web/sky/combat/spell_kit.js';
const dir = new URL('../../web/sky/combat/', import.meta.url), apart = (list, high) => { for (const [i, a] of list.entries()) { assert.ok(a.x >= 4 && a.y >= 4 && a.x + a.w <= 1020 && a.y + a.h <= high - 4, 'inside'); for (const b of list.slice(i + 1)) assert.ok(a.x + a.w + 4 <= b.x || b.x + b.w + 4 <= a.x || a.y + a.h + 4 <= b.y || b.y + b.h + 4 <= a.y, 'two marks touch'); } };
test('all the marks of all the spells have their own place, on a sheet that is no bigger than it was', async () => {
  for (const f of readdirSync(dir)) if (f.endsWith('.js') && /import[^;]*\bcell\b[^;]*spell_kit\.js/.test(readFileSync(new URL(f, dir), 'utf8'))) await import(new URL(f, dir));
  const list = []; const { cellsOf } = await import('../../web/sky/combat/spell_kit.js'); list.push(...cellsOf()); assert.ok(list.length > 60, 'only ' + list.length); const high = arrange(list); apart(list, high); assert.equal(high, 1024);
});
test('too many marks: the sheet grows, and nothing is left out', () => {
  const list = Array.from({ length: 200 }, (_, i) => ({ w: 32 + i * 37 % 160, h: 32 + i * 53 % 200 })), high = arrange(list); assert.ok(high > 1024 && high % 256 === 0); apart(list, high);
});
