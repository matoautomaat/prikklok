// ECHO ISLES: the trials, two in every zone, for the rarer stones. `run`: a road of roofs, roots and rocks to a flag, against
// nobody but yourself. `push`: rocks that slide one step when you lean on them, until each lies on its mark. No clock that
// ends it, nothing lost when you stop. The map puts them somewhere (by id); the rocks of `rows` lie on squares of about 2 m.
import { ZONES } from './temples.js';

const FIRST = {
  meadow: [{ stones: { quartz: 3, jade: 1 } }, { stones: { jade: 1, amber: 1 } }], grove: [{ stones: { amber: 2 } }, { stones: { amber: 1, jade: 2 } }],
  falls: [{ stones: { jade: 3 } }, { stones: { jade: 2, star: 1 } }], ember: [{ stones: { amber: 2, jade: 1 } }, { stones: { amber: 2, star: 1 } }],
  crags: [{ stones: { jade: 3, amber: 1 } }, { stones: { star: 1, jade: 2 } }], moon: [{ stones: { star: 1, jade: 2 } }, { stones: { star: 2 } }],
  crown: [{ stones: { star: 2 } }, { stones: { star: 2, amber: 2 } }],
};
// One for every zone, each a little harder; made and solved by a small program (fewest pushes behind each). A rock in a corner
// is stuck: the screen always has a button that puts everything back as it was.
const ROWS = {
  meadow: ['#######', '#...x.#', '#.....#', '##o...#', '#.@...#', '#######'], // 4
  grove: ['#######', '#...x.#', '##....#', '#.#oo##', '#.....#', '#x.@..#', '#######'], // 6
  falls: ['########', '#.....x#', '#.oo...#', '#....###', '#..@#.##', '#....x.#', '########'], // 10
  ember: ['########', '#..#..x#', '#..#.#.#', '#@.o...#', '#..o#..#', '#x..#..#', '########'], // 14
  crags: ['########', '###@...#', '#.#oo..#', '#...o.x#', '#......#', '####...#', '#....xx#', '########'], // 14, three rocks
  moon: ['#########', '#..xx...#', '#.#.##..#', '#..o..x.#', '#..#.@.##', '#.o..o###', '##......#', '#########'], // 21
  crown: ['#########', '#x...#.##', '#x#..o..#', '#.@#..#.#', '#.#....x#', '#...oo..#', '#....#..#', '#########'], // 22
};
export const TRIALS = ZONES.flatMap(area => [
  { id: `run_${area}`, kind: 'run', area, least: 8, gives: FIRST[area][0], again: { stones: { quartz: 2 } } }, // least: nobody can do it in fewer seconds
  { id: `push_${area}`, kind: 'push', area, rows: ROWS[area], gives: FIRST[area][1], again: { stones: { jade: 1 } } },
]);

// A push puzzle is a few lines of text: # wall, . floor, o rock, x mark, * rock on its mark, @ you. steps: 'urdl...'.
// The phone moves with `pushStep`, the server goes through the same steps to see that every rock really got there.
const WAY = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
export function pushBoard(rows) {
  const b = { rows, x: 0, y: 0, rocks: [] };
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '@') { b.x = x; b.y = y; } if (c === 'o' || c === '*') b.rocks.push([x, y]); }));
  return b;
}
export function pushStep(b, way) { // -> 'walk' | 'push' | null (it does not move); changes the board
  const [dx, dy] = WAY[way], x = b.x + dx, y = b.y + dy, open = (i, j) => (b.rows[j]?.[i] ?? '#') !== '#', at = (i, j) => b.rocks.find(r => r[0] === i && r[1] === j), rock = at(x, y);
  if (!open(x, y) || (rock && (!open(x + dx, y + dy) || at(x + dx, y + dy)))) return null;
  if (rock) { rock[0] += dx; rock[1] += dy; }
  b.x = x; b.y = y;
  return rock ? 'push' : 'walk';
}
export const pushDone = b => b.rocks.every(([x, y]) => 'x*'.includes(b.rows[y][x]));
export function pushSolved(rows, steps) {
  if (typeof steps !== 'string' || steps.length > 2000 || /[^udlr]/.test(steps)) return false;
  const b = pushBoard(rows);
  for (const s of steps) pushStep(b, s);
  return pushDone(b);
}
