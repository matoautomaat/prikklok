// The sheet of the spells (combat/spell_kit.js): every mark of every spell has a place of its own on it, with a little left for the next spell.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, readFileSync } from 'node:fs';
import { room } from '../../web/sky/combat/spell_kit.js';
const dir = new URL('../../web/sky/combat/', import.meta.url), marks = [];
for (const f of readdirSync(dir).filter(f => f.endsWith('.js'))) { const s = readFileSync(new URL(f, dir), 'utf8'); for (const m of s.matchAll(/(?<![\w.])cell\('(\w+)', (\d+), (\d+)/g)) marks.push([m[1], +m[2], +m[3]]); const t = f === 'view_fire.js' && s.match(/TONGUES = \[([^\]]+)\]/), z = t && s.match(/cell\(name, (\d+), (\d+)/); if (z) for (const n of t[1].match(/'\w+'/g)) marks.push([n, +z[1], +z[2]]); }

test('all marks fit, none lies over another', () => {
  assert.ok(marks.length > 54, 'the marks of view_fire.js were found too'); const G = 6, line = [[G, G, 1024 - G]], put = []; let top = 0;
  for (const [n, w, h] of marks.sort((a, b) => b[2] - a[2])) { const at = room(line, w + G, h + G); assert.ok(at, n + ' has no place'); for (const q of put) assert.ok(at.x >= q.x + q.w || q.x >= at.x + w + G || at.y >= q.y + q.h || q.y >= at.y + h + G, n + ' over ' + q.n); assert.ok(at.x >= G && at.y >= G && at.x + w + G <= 1024 && at.y + h + G <= 1024, n); put.push({ n, x: at.x, y: at.y, w: w + G, h: h + G }); top = Math.max(top, at.y + h + G); assert.equal(line.reduce((s, l) => s + l[2], 0), 1024 - G); }
  console.log(`# ${marks.length} marks, ${top} of 1024 high`); assert.ok(top <= 1000, 'a little room is left: ' + top);
});
