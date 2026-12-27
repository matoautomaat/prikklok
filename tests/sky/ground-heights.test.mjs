// The land of the mountain says between which heights its top lies, so that a fight on the summit does not ask about the caves far below. That may only
// make the service quicker, never give another answer: the heights are true, and whole fights are the same with and without them.
import test from 'node:test'; import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';

const course = async () => { const R = await load(); return { R, C: R.C('donderwiek').C }; };
test('what a piece of land says about its height is true', async () => {
  let n = 0, asked = 0;
  for (const s of (await course()).C.solids) if (s.kind === 'land' && s.top.lo !== undefined) { n++;
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const y = s.top(s.x0 + (s.x1 - s.x0) * i / 12, s.z0 + (s.z1 - s.z0) * j / 12); asked++; assert.ok(y >= s.top.lo - 1e-9 && y <= s.top.hi + 1e-9, `${s.name || s.look}: ${s.top.lo} ${y} ${s.top.hi}`); } }
  assert.ok(n > 40 && asked > 5000, n + ' pieces');
});
test('whole fights are the same with and without, and the one on the summit asks at least a third less', async () => {
  const play = async plain => {
    const { R, C } = await course(), out = {}, count = {}; let asked = 0;
    for (const s of C.solids) if (s.kind === 'land') { const f = s.top; s.top = Object.assign((x, z) => { asked++; return f(x, z); }, plain ? {} : { lo: f.lo, hi: f.hi }); }
    for (const id of ['donderwiek', 'krakel', 'holle', 'ashyoke']) { asked = 0; out[id] = [];
      for (const [kind, seed] of [['good', 3], ['normal', 5]]) { const l = out[id], r = R.fight(id, kind, { seed, watch(F) { if (F.frame % 10 === 0) { const p = F.player, q = F.primary; l.push([p.x, p.y, p.z, q.x, q.y, q.z, q.hp, F.hero.hp, !!F.target].join()); } } }); l.push(JSON.stringify(r)); }
      count[id] = asked; }
    return { out, count };
  };
  const quick = await play(false), slow = await play(true); if (process.env.SAY) console.log('SAY', JSON.stringify([quick.count, slow.count]));
  for (const id in slow.out) { assert.ok(slow.out[id].length > 600, id); assert.deepEqual(quick.out[id], slow.out[id]); }
  assert.ok(quick.count.donderwiek < slow.count.donderwiek * .67, JSON.stringify([quick.count, slow.count]));
});
