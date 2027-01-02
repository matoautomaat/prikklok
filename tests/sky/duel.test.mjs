import { EVEN, HELD, isHeld } from '../../web/sky/combat/rt_duel_table.js';
// Sivarre, the Tideglass Duellist: what the rules promise. The picture is looked at with tools/duel.cjs.
import { turned } from '../../web/sky/combat/rt_keen.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load } from './tools/hunt-giants.mjs';
const { ONCE } = await import('../../web/sky/combat/rt_duel_table.js'); const R = await load(), ID = 'sivarre', { MOVES, MOVE, GRACE, KNEEL, STUMBLE } = await import('../../web/sky/combat/rt_duel_table.js');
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
test('a great spell may take the blow out of its hands: it goes on, without an error', () => {
  let taken = 0; const { r } = fight({ seed: 7, sec: 60, each(F) { const e = F.primary; if (e.duel?.state === 'strike' && e.cue && taken < 4 && e.cue.t > .3) { e.cue = null; taken++; } } }); assert.equal(taken, 4); assert.ok(r.seconds > 20);
});
test('the button kept down while you circle or step back never counts as leaving', () => {
  let F; fight({ seed: 3, sec: 2, each: f => { F = f; } }); for (const input of [{ press: true }, { attack: true }, {}]) for (let i = 0; i < 600; i++) { const a = Math.atan2(F.player.x - F.primary.x, F.player.z - F.primary.z) + (i % 120 < 60 ? 0 : 1.5); assert.equal(turned(F, { ...input, x: Math.sin(a), z: Math.cos(a) }), false); } assert.ok(!(F.leaving > 0));
});
test('a blow with the button kept down is its own kind here: every weapon has its numbers, and none of them is without force', () => {
  const kinds = Object.keys(EVEN); assert.equal(kinds.length, 11); for (const k of kinds) assert.ok(EVEN[k] > .8 && EVEN[k] < 1.2, k); for (const k in HELD.of) assert.ok(kinds.includes(k) && HELD.of[k] < 0, k); assert.ok(HELD.force > .8 && HELD.force <= 1);
  assert.equal(isHeld({ hero: { action: { full: .8 } } }), true); assert.equal(isHeld({ hero: { action: { full: 0 } } }), false); assert.equal(isHeld({ hero: {} }), false); assert.equal(isHeld({ hero: { rage: {}, action: { full: 1 } } }), false);
});
test('it stays in its court', () => { fight({ seed: 5, sec: 120, each(F) { const e = F.primary; assert.ok(Math.hypot(e.x - e.home.x, e.z - e.home.z) < 14.5); } }); });
test('the picture never reaches into the rules', () => {
  for (const f of ['rt_duel.js', 'rt_duel_table.js']) { const s = fs.readFileSync(new URL('../../web/sky/combat/' + f, import.meta.url), 'utf8'); assert.ok(!/duel\/|Math\.random|Date\.now|performance/.test(s.replace(/\/\/.*$/gm, '')), f); }
});
test('nine attacks in three acts: every one is used, each only from its own act, and the great quiet not too often', () => {
  const used = {}, far = []; let still = -99; for (const seed of [1, 2, 3, 4, 5, 6]) { still = -99; let was = -1; fight({ seed, sec: 200, each(F) { const e = F.primary, D = e.duel; assert.ok([e.x, e.z, e.y].every(Number.isFinite)); far.push(Math.hypot(e.x - e.home.x, e.z - e.home.z)); if (D?.state !== 'strike' || D.n || D.count === was) return; was = D.count; used[D.move] = (used[D.move] || 0) + 1; assert.ok(MOVES[D.move].w[e.phase - 1] > 0, D.move + ' in act ' + e.phase); if (D.move === 'still') { assert.ok(F.t - still >= ONCE.still - 1, 'the quiet again after ' + (F.t - still)); still = F.t; } } }); }
  assert.deepEqual(Object.keys(used).sort(), [...MOVE].sort()); assert.equal(MOVE.length, 9); assert.ok(Math.max(...far) < 14.5, 'a leap or a step back out of the court: ' + Math.max(...far));
});
test('the heaviest blows throw you: low over the floor, nothing hits you while you lie there, and soon you stand and can strike again', () => {
  let thrown = 0, again = 0; const keep = MOVE.map(k => [k, MOVES[k].w]), heavy = MOVE.filter(k => MOVES[k].blows.some(b => b.throws)); assert.deepEqual([...heavy].sort(), ['breaker', 'still']);
  for (const k of MOVE) MOVES[k].w = heavy.includes(k) ? [1, 1, 1] : [0, 0, 0]; /* only these, so that it does not hang on luck */ try { for (const k of ['normal', 'careless']) for (const seed of [1, 2, 3, 4]) { let at = -9, x = 0, z = 0, slid = false; R.fight(ID, k, { seed, live: true, most: 200 * 60, watch(F) { const p = F.player, e = F.primary;
    if (at > 0) { const t = F.t - at; if (t < 1.1) assert.ok(!F.events.some(v => v.type === 'hurt' && v.to === p && v.from === e && v.amount > 0), 'hit again on the floor, ' + t); if (!slid && t > .75) { slid = true; const d = Math.hypot(p.x - x, p.z - z); assert.ok(d < 5.2, 'thrown too far: ' + d); } if (t < 4 && F.events.some(v => v.type === 'swing' && v.to === p)) { again++; at = -9; } }
    for (const v of F.events) if (v.type === 'knock' && v.duel) { thrown++; at = F.t; x = p.x; z = p.z; slid = false; assert.ok(['breaker', 'still'].includes(e.duel.move), e.duel.move); assert.ok(F.hero.hp > 0); }
  } }); } } finally { for (const [k, w] of keep) MOVES[k].w = w; }
  assert.ok(thrown > 5 && again > thrown / 2, thrown + ' ' + again);
});
test('every blow has its poses, every line its two languages, and every sound its place in the file', async () => {
  const { BLOWS } = await import('../../web/sky/combat/duel/table.js'), { WORDS, TITLE } = await import('../../web/sky/combat/duel/words.js'), { AT } = await import('../../web/sky/combat/duel/sounds.js');
  for (const id of MOVE) assert.equal(BLOWS[id]?.length, MOVES[id].blows.length, id); for (const [k, v] of [...Object.entries(WORDS), ['title', TITLE]]) { const l = JSON.stringify(v); assert.match(l, /[a-z]{3}/i, k); assert.match(l, /[\u4e00-\u9fff]/, k); }
  const view = fs.readFileSync(new URL('../../web/sky/combat/duel/view.js', import.meta.url), 'utf8'); for (const [, k] of view.matchAll(/say\('([a-z0-9]+)'/g)) assert.ok(k in AT, 'no sound ' + k);
});
test('how hard it is: a good player nearly always wins, an ordinary one more often than not, a careless one seldom (the aim: 90 to 100, 60 to 75, about 10 %)', () => {
  const many = (who, n = 32) => Array.from({ length: n }, (_, i) => R.fight(ID, who, { seed: i + 1, live: true })), share = l => l.filter(q => q.result === 'win').length / l.length, good = many('good'), normal = many('normal'), careless = many('careless'), say = [good, normal, careless].map(share).join(' ');
  assert.ok(share(good) >= .85, say); assert.ok(share(normal) >= .5 && share(normal) <= .9, say); assert.ok(share(careless) <= .25, say); assert.ok(careless.every(q => q.phase[1] > 0) || careless.filter(q => !q.phase[1]).length < 3, 'the first act teaches');
  const t = normal.filter(q => q.result === 'win').map(q => q.seconds).sort((a, b) => a - b); assert.ok(t[t.length >> 1] > 85 && t[t.length >> 1] < 140, String(t[t.length >> 1]));
});
