// The sound of the arrival films: a file for every land, small enough, and cues that a film can follow.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const at = new URL('../../web/sky/assets/arrival/', import.meta.url), cues = JSON.parse(readFileSync(new URL('cues.json', at)));
test('every land has its piece, at most 150 kB', () => {
  assert.deepEqual(Object.keys(cues).sort(), ['bellwater', 'castle', 'demon', 'fair', 'haunt', 'isles', 'park', 'peak', 'skerry']); assert.deepEqual(readdirSync(at).filter(f => f.endsWith('.mp3')).sort(), Object.keys(cues).sort().map(k => k + '.mp3'));
  for (const k in cues) assert.ok(readFileSync(new URL(k + '.mp3', at)).length <= 150000, k);
});
test('the cues come one after the other, and the short film is whole before the first boss', () => {
  for (const [k, q] of Object.entries(cues)) { const l = [0, q.title, ...q.pieces, q.home, q.short, ...[...Object.values(q.bosses), ...(q.pieces2 || [])].sort((a, b) => a - b), q.home2, q.long]; for (let i = 1; i < l.length; i++) assert.ok(l[i] - l[i - 1] >= .4, `${k} ${l[i]}`); assert.ok(q.short >= 4 && q.short <= 5 && q.long >= 12 && q.long <= 16, k); }
});
test('every boss of a land has its breath', async () => {
  const { COURTS } = await import('../../web/sky/echo/rules/keep_places.js'), { GIANTS } = await import('../../web/sky/echo/rules/giants.js'), { WILD_GIANTS } = await import('../../web/sky/echo/rules/giants.js'), { GUARDS } = await import('../../web/sky/echo/rules/guards.js'), has = (k, l) => assert.deepEqual(Object.keys(cues[k].bosses).sort(), l.sort(), k);
  const wild = land => WILD_GIANTS.filter(g => g.land === land).map(g => g.id), guard = land => GUARDS.filter(g => (g.land || g.place) === land).map(g => g.id);
  has('demon', COURTS.map(c => c.id)); has('peak', [...GIANTS.map(g => g.id), ...wild('peak')]); for (const k of ['bellwater', 'skerry']) has(k, wild(k)); for (const k of ['castle', 'haunt', 'fair', 'park']) has(k, guard(k));
});
