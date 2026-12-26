// The numbers over the crowd of the Hundred Wicks: ten times as large, short, one a body, at most eight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createNumbers, tenfold } from '../../web/sky/combat/view_numbers.js';

const made = []; globalThis.document ??= { createElement: () => { const e = { style: {}, textContent: '', className: '' }; made.push(e); return e; } };
const camera = { position: { clone: () => ({ set() { return this; }, project() { return { x: 0, y: 0 }; } }) } };
const hit = (id, amount, o = {}) => ({ type: 'hit', amount, x: 0, y: 0, z: 0, to: { id, hp: 5, stage: 1, species: 'wickimp' }, ...o });

test('ten times as large, and short from a thousand up', () => { assert.equal(tenfold(22), '220'); assert.equal(tenfold(99.2), '1k'); assert.equal(tenfold(427), '4.2k'); assert.equal(tenfold(1), '10'); });
test('one number a body, never more than eight, and everything else stays as it was', () => {
  let now = 0; const N = createNumbers({ field: { append() {} }, camera, settings: {}, clock: () => now });
  N.add(hit('w1', 10)); now = 100; N.add(hit('w1', 12, { crit: true })); assert.equal(made.length, 1); assert.equal(made[0].textContent, '220'); assert.match(made[0].className, /crit/);
  now = 400; for (let i = 2; i < 14; i++) N.add(hit('w' + i, 5)); assert.equal(made.length, 8);
  N.clear(); now = 5000; made.length = 0; const M = createNumbers({ field: { append() {} }, camera, settings: {}, clock: () => now }); M.add(hit('a', 12.3, { to: { id: 'a', hp: 5, species: 'bambas' } })); assert.equal(+made[0].textContent, 13);
});
