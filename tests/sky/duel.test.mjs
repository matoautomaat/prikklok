// Sivarre, the Tideglass Duellist: what the rules promise. The picture is looked at with tools/duel.cjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load } from './tools/hunt-giants.mjs';
const R = await load(), ID = 'sivarre', { MOVES, MOVE, GRACE, KNEEL, STUMBLE } = await import('../../web/sky/combat/rt_duel_table.js');
// a hand that waits for the last moment of every blow, and then strikes back
function fight({ seed = 1, sec = 60, when = .1, hit = true, each = () => {}, press } = {}) {
  const log = []; let F; const r = R.fight(ID, 'good', { seed, live: true, most: sec * 60, watch(f) { F = f; for (const v of f.events) if (v.type !== 'step') log.push({ t: f.t, type: v.type, state: v.state, n: v.n, move: v.move, reply: v.reply, to: v.to === f.player ? 'me' : v.to?.boss, answer: v.answer, amount: v.amount }); each(f); } });
  return { r, log, F };
}
test('a whole fight comes to an end, with everything in it that it is about', () => {
  const { r, log } = fight({ sec: 300 }); assert.ok(['win', 'lose'].includes(r.result), r.result); const has = k => log.some(v => v.type === 'duel' && v.state === k);
  for (const k of ['strike', 'caught', 'stumble', 'kneel', 'turn']) assert.ok(has(k), 'never: ' + k); assert.ok(log.some(v => v.type === 'perfect'));
});
test('the same seed is the same fight, to the last number', () => { const a = fight({ seed: 4, sec: 40 }).log, b = fight({ seed: 4, sec: 40 }).log; assert.ok(a.length > 50); assert.deepEqual(a, b); });
test('a perfect dodge catches the blade, and the blow after it makes it stumble or kneel', () => {
  let met = 0, answered = 0; for (const seed of [1, 2, 3]) { const { log } = fight({ seed, sec: 90 }); log.forEach((v, i) => { if (v.type !== 'perfect') return; met++; assert.ok(log.slice(i, i + 12).some(q => q.type === 'duel' && ['caught', 'turn', 'kneel'].includes(q.state) && q.t - v.t < .05), 'a perfect dodge without a caught blade at ' + v.t); }); answered += log.filter(v => v.type === 'duel' && v.state === 'stumble' && v.reply).length; }
  assert.ok(met > 5 && answered > 2, met + ' ' + answered);
});
test('nothing of yours ever holds it: no stun, no frost, no root', () => { fight({ seed: 2, sec: 90, each(F) { const e = F.primary; assert.ok(!(e.stun > 0) && !(e.frozen > 0) && !(e.root > 0) && !(e.hold > 0), JSON.stringify([e.stun, e.frozen, e.root, e.hold])); } }); });
test('no blow takes more than a third of your life, and every one can be seen coming', () => {
  for (const id of MOVE) for (const b of MOVES[id].blows) assert.ok(b.at >= .5 && b.lock >= GRACE && b.power <= 30, id + ' ' + b.at);
  for (const seed of [1, 2, 3, 4]) fight({ seed, sec: 120, each(F) { for (const v of F.events) if (v.type === 'hurt' && v.to === F.player && v.amount) assert.ok(v.amount < F.hero.max * .34, v.amount + ' of ' + F.hero.max); } });
});
test('it stays in its court', () => { fight({ seed: 5, sec: 120, each(F) { const e = F.primary; assert.ok(Math.hypot(e.x - e.home.x, e.z - e.home.z) < 14.5); } }); });
test('the picture never reaches into the rules', () => {
  for (const f of ['rt_duel.js', 'rt_duel_table.js']) { const s = fs.readFileSync(new URL('../../web/sky/combat/' + f, import.meta.url), 'utf8'); assert.ok(!/duel\/|Math\.random|Date\.now|performance/.test(s.replace(/\/\/.*$/gm, '')), f); }
});
