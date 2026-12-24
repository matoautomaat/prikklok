// WOLKENTUIN, the sky castle: somebody with human hands (castle_human.mjs: up to 150 ms late, up to 0.4 m beside it) climbs from the grass to the green isle.
//   node tests/sky/castle_human.test.mjs --show       (a longer table: node tests/sky/castle_human.mjs 24 1 --new)
import test from 'node:test';
import assert from 'node:assert/strict';
import { climb } from './castle_human.mjs';
const SHOW = process.argv.includes('--show'), runs = [climb(1), climb(2), climb(3, true), climb(4, true)], sec = r => Object.values(r.parts).reduce((a, q) => a + q.t, 0), falls = (r, re) => Object.entries(r.parts).reduce((a, [k, q]) => a + (re.test(k) ? q.falls : 0), 0);
test('he gets to the top, also when he chooses his jumps badly', () => { runs.forEach((r, i) => { if (SHOW) console.log('climb', i + 1, sec(r).toFixed(0), 's', JSON.stringify(Object.fromEntries(Object.entries(r.parts).map(([k, q]) => [k, `${q.t.toFixed(0)}s ${q.falls}x`])))); assert.equal(r.stuck, null, `stuck at step ${r.stuck}`); assert.ok(sec(r) < 200); }); });
test('the first third is easy: nobody falls there', () => { for (const r of runs) assert.equal(falls(r, /^[123] /), 0); });
test('somebody who did it a few times falls at most once in the whole climb', () => { for (const r of runs.slice(0, 2)) assert.ok(falls(r, /./) <= 1, JSON.stringify(r.parts)); });
test('the whales: a part of its own of 20 to 45 seconds', () => { for (const r of runs) { const q = r.parts['8 cloud whales']; assert.ok(q.t > 20 && q.t < 45, q.t); } });
