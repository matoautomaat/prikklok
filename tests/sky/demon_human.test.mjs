// The road through the demon castle for somebody with human hands (castle_human.mjs: up to 150 ms late, up to 0.4 m beside it): it has to be possible for everybody, and it has to be
// harder at the end than at the start. Also: the turning bridge reaches all its banks, rests long enough to cross, and nobody is squeezed off it.
//   node tests/sky/demon_human.test.mjs --show
import test from 'node:test'; import assert from 'node:assert/strict';
import { climb } from './castle_human.mjs';
import { C, W, p, I, step, place, DT } from './castle_walker.mjs';
import { poseCourse } from '../../web/sky/kit.js';
const D = C.demon, SHOW = process.argv.includes('--show'), start = [D.foot.x, 3.5, D.foot.z], runs = [[1], [2], [3], [4], [11, true], [12, true], [13, true], [14, true]].map(([n, fresh]) => climb(n, fresh, D.way, start));
const falls = (r, re) => Object.entries(r.parts).reduce((a, [k, q]) => a + (re.test(k) ? q.falls : 0), 0), sum = re => runs.reduce((a, r) => a + falls(r, re), 0);
test('eight people with slow thumbs all get from the gate to the throne, without a companion or a spell', () => { runs.forEach((r, i) => { if (SHOW) console.log(i, Object.entries(r.parts).map(([k, q]) => `${k} ${q.t.toFixed(0)}s ${q.falls}x`).join(' | ')); assert.equal(r.stuck, null, `person ${i} is stuck at step ${r.stuck}, ${D.way[r.stuck]?.part}`); assert.ok(falls(r, /./) <= 8, `person ${i} falls ${falls(r, /./)} times`); }); });
test('it starts kindly: nobody falls before the crossing; what falls there are, are in the keep and on the last road', () => { assert.equal(sum(/^[12] /), 0); assert.ok(sum(/^[1-5] /) <= sum(/^[678] /)); });
test('the turning bridge: at rest an arm touches every bank, for more than three seconds, and it lights up before it goes', () => {
  const { arms, x, z, r } = D.wheel, banks = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let rest = 0, best = 0, warned = 0, lit = 0, was = arms[0].swivel(0);
  for (let t = 0; t < 24; t += DT) { const a = arms[0].swivel(t), still = Math.abs(a - was) < 1e-9; was = a; if (still) { rest += DT; lit = arms[0].tell(t); } else { if (rest) { best = Math.max(best, rest); warned = Math.max(warned, lit); } rest = 0; } }
  assert.ok(best > 3.1, String(best)); assert.ok(warned > .9, String(warned)); poseCourse(C, 1);
  for (const [a, b] of banks) { const ends = arms.flatMap(s => [-1, 1].map(k => [s.x + Math.cos(s.cyaw) * r * k, s.z - Math.sin(s.cyaw) * r * k])); assert.ok(ends.some(e => Math.hypot(e[0] - (x + a * r), e[1] - (z + b * r)) < .01)); const s = D.parts.map(q => q.s).filter(s => s.firm && Math.abs(s.y - D.wheel.y) < .45 && Math.abs(s.x - x - a * (r + .5)) < s.hx && Math.abs(s.z - z - b * (r + .5)) < s.hz); assert.ok(s.length, `nothing to step on at ${a} ${b}`); }
});
test('who stands on the end of an arm is carried round and is still on it a whole turn later', () => {
  W.t = .2; place(D.wheel.x + 8, D.wheel.y + .1, D.wheel.z); let least = 9, most = 0; for (let i = 0; i < 24 * 60; i++) { I.x = I.z = 0; I.jump = false; step(); assert.ok(D.wheel.arms.includes(p.ground), 'off after ' + (i / 60).toFixed(1) + ' s'); const d = Math.hypot(p.x - D.wheel.x, p.z - D.wheel.z); least = Math.min(least, d); most = Math.max(most, d); } assert.ok(least > 7.5 && most < 8.6, `${least} ${most}`);
});
test('a hammer pushes you, no more: you are thrown back and stand again', () => {
  const h = D.hammers[0]; let hit = 0; for (let k = 0; k < 12; k++) { place(h.x, h.y - 7.9, h.z); for (let i = 0; i < 400; i++) { I.x = I.z = 0; I.jump = false; step(); if (p.hits) hit = 1; assert.ok(!(p.dead > 0)); } let up = 0; for (; up < 300 && (!p.ground || p.breeze); up++) step(); assert.ok(up < 300, 'never down again'); } assert.ok(hit);
});
