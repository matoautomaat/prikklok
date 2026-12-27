// The land says between which heights its top lies, so that a fight on the summit does not ask about the caves far below. That may only
// make the service quicker, never give another answer: the heights are true, and whole fights are the same with and without them.
import test from 'node:test'; import assert from 'node:assert/strict';
import { load, ALL } from './tools/hunt-giants.mjs';

const LANDS = ['peak', 'bellwater', 'skerry', 'isles', 'castle'];
for (const land of LANDS) test(land + ': what a piece of land says about its height is true', async () => {
  let n = 0, asked = 0; const C = (await import(`../../web/sky/places/${land}.js`)).makeCourse(); C.late?.();
  for (const s of C.solids) if (s.kind === 'land' && s.top.lo !== undefined) { n++;
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const y = s.top(s.x0 + (s.x1 - s.x0) * i / 12, s.z0 + (s.z1 - s.z0) * j / 12); asked++; assert.ok(y >= s.top.lo - 1e-9 && y <= s.top.hi + 1e-9, `${s.name || s.look}: ${s.top.lo} ${y} ${s.top.hi}`); } }
  assert.ok(land === 'skerry' ? n === 0 /* its beach puts another top in the place: it says nothing and is asked every time */ : n > (land === 'peak' ? 100 : 0), n + ' pieces'); assert.equal(asked, n * 169);
});
test('a hill that a course adds later counts too', async () => {
  const C = (await import('../../web/sky/places/peak.js')).makeCourse(), g = C.solids[0], hi = g.top.hi; g.hills.push([0, 0, 9, 7]); assert.equal(g.top.hi, hi + 7); g.hills.push([5, 0, 9, -3]); assert.equal(g.top.lo, g.y - 3);
});
test('the rock of the caves is never nearer than its distance says, so steps can be left out', async () => {
  const C = (await import('../../web/sky/places/peak.js')).makeCourse(); C.late(); const l = C.solids.filter(s => s.even); assert.equal(l.length, 2); let s = 7; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const q of l) for (let i = 0; i < 20000; i++) { const x = q.x + (rand() * 2 - 1) * (q.hx + 9), z = q.z + (rand() * 2 - 1) * (q.hz + 9), a = rand() * 6.2832, r = i % 2 ? .3 : rand() * 9; assert.ok(Math.abs(q.sd(x, z) - q.sd(x + Math.sin(a) * r, z + Math.cos(a) * r)) <= r + 1e-9, [q.storey, x, z].join()); }
});
const SEEDS = [1, 2, 3, 4];
test('whole fights with all eleven giants are the same with and without, and the one on the summit asks at least two thirds less', async () => {
  const play = async plain => {
    const R = await load(), out = {}, count = {}, done = new Set(); let asked = 0;
    for (const id of ALL) { const { C } = R.C(id); if (!done.has(C)) { done.add(C); for (const s of C.solids) if (s.kind === 'land') { const f = s.top; s.top = Object.assign((x, z) => { asked++; return f(x, z); }, plain ? {} : { lo: f.lo, hi: f.hi }); if (plain) s.even = false; } }
      asked = 0; const l = out[id] = [];
      for (const seed of SEEDS) { const r = R.fight(id, seed % 2 ? 'good' : 'normal', { seed, watch(F) { if (F.frame % 10 === 0) { const p = F.player, q = F.primary; l.push([p.x, p.y, p.z, q.x, q.y, q.z, q.hp, F.hero.hp, !!F.target].join()); } } }); l.push(JSON.stringify(r)); }
      count[id] = asked; }
    return { out, count };
  };
  const quick = await play(false), slow = await play(true), said = JSON.stringify([quick.count, slow.count]); if (process.env.SAY) console.log('SAY', said);
  for (const id of ALL) { assert.ok(slow.out[id].length > 1000, id); assert.deepEqual(quick.out[id], slow.out[id]); }
  assert.ok(quick.count.donderwiek < slow.count.donderwiek * .33, said);
});
