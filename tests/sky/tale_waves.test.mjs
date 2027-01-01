// The waves before the soldier princess, for a hero of level 22 in things of that level and with everyday skills: an ordinary player gets past them. Programs, not people (tools/wild-lands.mjs).
// node --test tests/sky/tale_waves.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { load, sum } from './tools/wild-lands.mjs';
import { FOES, LIST } from '../../web/sky/echo/rules/tale_foes.js';

const YOU = 22, N = 16, R = await load();
function wave(step, who) { // the real attackers: all of them together, or the only one with its Echo, as in the open world
  const ws = Object.values(LIST).filter(w => w.home === `t_soldier${step}`), one = ws.length === 1, k = one ? ws[0].species : 'wave', old = R.REAL[k];
  assert.equal(ws.length, FOES.soldier[step].who.length); assert.ok(ws.every(w => w.level === ws[0].level), 'one level a wave');
  R.REAL[k] = ws; try { return sum(Array.from({ length: N }, (_, i) => R.fight(k, who, { level: YOU, above: ws[0].level - YOU, group: ws.length, echo: one, set: 'plain', gear: 2, seed: i + 1 }))); } finally { R.REAL[k] = old; }
}
test('an ordinary player beats every wave, and also a careless one the first two', t => {
  for (const step of [1, 2, 3]) { const a = wave(step, 'normal'), b = wave(step, 'careless'); t.diagnostic(`wave ${step}: ordinary ${a.wins}% in ${a.sec} s, careless ${b.wins}%`); assert.ok(a.wins >= 80, `ordinary ${a.wins}% in wave ${step}`); if (step < 3) assert.ok(b.wins >= 60, `careless ${b.wins}% in wave ${step}`); }
});
