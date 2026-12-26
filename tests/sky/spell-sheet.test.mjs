// The marks of all spells share one sheet (combat/spell_kit.js). Every mark has a place of its own on it, also when a spell brings new ones. node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { layout, cell } from '../../web/sky/combat/spell_kit.js';
const DIR = new URL('../../web/sky/combat/', import.meta.url);
for (const f of readdirSync(DIR)) if (f.endsWith('.js') && /\bcell\(/.test(readFileSync(new URL(f, DIR), 'utf8'))) await import(new URL(f, DIR).href);
function sound({ at, wide, high }) {
  const l = [...at].map(([c, p]) => ({ ...p, w: c.w, h: c.h }));
  for (const a of l) assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= wide && a.y + a.h <= high, 'outside the sheet');
  for (const a of l) for (const b of l) if (a !== b) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, 'two marks on one place');
  return l.length;
}
test('every mark of every spell has its own place on the sheet', () => { const o = layout(); assert.ok(sound(o) >= 64); assert.ok(o.high <= 2048, 'too large for a phone: ' + o.high); });
test('and the sheet is never full', () => { const n = layout().at.size; for (let i = 0; i < 20; i++) cell('test' + i, 128, 128, () => {}); assert.equal(sound(layout()), n + 20); });
