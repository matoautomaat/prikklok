// The rocks of the long road stop you wherever they roll: the land looks for bodies square by square, so each rock must be written down along its whole groove (C.cow.sealed(), places/peak.js).
// A join once put that call behind a comment.   node --test tests/sky/cow_rocks_found.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/peak.js'; import { homeCourse } from './bull_home.mjs';
test('a rock is found everywhere along its groove, not only where it began', () => {
  const C = homeCourse(makeCourse({ level: 1 })); let moves = 0; assert.ok(C.cow.rocks.length > 0);
  for (const [n, r] of C.cow.rocks.entries()) for (let i = 0; i <= 8; i++) { const k = r.to * i / 8, x = r.x + (r.ax === 'x' ? k : 0), z = r.z + (r.ax === 'z' ? k : 0); assert.ok(C.near(x, z).includes(r.s), `rock ${n} is not found ${k.toFixed(1)} m along its groove`); if (Math.abs(k) > 4) moves++; }
  assert.ok(moves > 0, 'no rock moves');
});
