// The run that turns once after you: the last act of Warlord Ashyoke when he is himself, never in his story form (rt_kits.js FULL). Whole fights, real rules.
//   node --test tests/sky/ashyoke-turn.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs'; import { FULL, GIANTS } from '../../web/sky/combat/rt_kits.js';

const R = await load(), D = 1 / 60, turns = [], acts = new Set(); let inStory = 0, back = 0, twice = 0, told = 0;
for (const kind of ['good', 'normal']) for (let seed = 1; seed <= 24; seed++) for (const story of [false, true]) {
  let now = null, hit = -9; R.fight('ashyoke', kind, { seed, live: true, ...(story ? { story: true } : {}), watch(F) {
    const e = F.primary, q = e.cue, p = F.player; if (story && e.string?.name === 'there and back') back++; if (q?.id === 'veer') {
      if (story) { inStory++; return; } acts.add(e.phase); const s = q.marks[0];
      if (now?.q !== q) turns.push(now = { q, born: F.t, still: F.t, yaw: s.yaw, off: 0, ran: null }), told += F.events.some(v => v.type === 'warn' && v.from === e);
      if (!s.locked) { now.yaw = s.yaw; now.still = F.t; now.off = Math.abs(Math.sin(Math.atan2(p.x - e.x, p.z - e.z) - s.yaw)); } else if (!now.ran) assert.equal(s.yaw, now.yaw, 'the line moves no more');
      if (s.started && !now.ran) now.ran = F.t;
    }
    for (const v of F.events) if (v.type === 'knock') { if (F.t - hit < 1.48) twice++; hit = F.t; }
  } });
}
test('he does it in the last act only, and never in the story form', () => { assert.ok(turns.length > 25, String(turns.length)); assert.deepEqual([...acts], [3]); assert.equal(inStory, 0); assert.ok(back > 0); assert.equal(FULL.ashyoke[0], null); assert.equal(FULL.ashyoke[2].strings.length, GIANTS.ashyoke[2].strings.length); assert.ok(!GIANTS.ashyoke.some(k => k.strings.some(s => /veer/.test(s.line)))); });
test('he turns to where you are, and then the line stands still for .6 s and more before he runs; it is said at once', () => {
  const l = turns.filter(o => o.ran); assert.ok(l.length > 20); assert.equal(told, turns.length); for (const o of l) { assert.ok(o.ran - o.born >= 1 - D * 1.5, `seen ${o.ran - o.born}`); assert.ok(o.ran - o.still >= .6, `still ${o.ran - o.still}`); assert.ok(o.off < .2, `off ${o.off}`); }
});
test('whoever the first run hit is spared by the second', () => assert.equal(twice, 0));
