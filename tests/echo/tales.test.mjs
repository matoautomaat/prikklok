// The hidden princesses: the rules the server decides with (web/sky/echo/rules/tales.js), and what a page must have.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { TALES, TALE, stepOf, isDone, clueOf, helpTale } from '../../web/sky/echo/rules/tales.js';
import { createPlay, KINDS } from '../../web/sky/echo/rules/habitat.js';
import { pagesOf } from '../../web/sky/echo/tales/book.js';

const no = c => { throw Object.assign(new Error(c), { code: c }); }, X = (p, args) => ({ p, args, seen: [], part(k) { this.seen.push(k); } });
const code = f => { try { f(); } catch (e) { return e.code; } return null; };
function solve(s) { // as somebody plays it: through the same createPlay as the picture
  const P = createPlay(s); let r = null;
  if (s.kind === 'light') s.spots.forEach((_, i) => { r = P.touch(i); }); if (s.kind === 'repeat') for (const i of s.tune) r = P.touch(i); if (s.kind === 'route') s.points.forEach((_, i) => { r = P.touch(i); });
  if (s.kind === 'turn') s.parts.forEach((q, i) => { for (let n = 0; P.state[i] !== q.goal && n < 9; n++) r = P.touch(i); });
  if (s.kind === 'place') s.things.forEach((_, i) => { P.touch(i); r = P.touch(s.any ? s.things.length - 1 - i : s.holes.findIndex(h => h.takes === i), 'hole'); });
  assert.equal(r, 'done', s.kind); return P.answer();
}
const whereOf = s => (s.kind === 'light' || s.kind === 'repeat' ? s.spots.at(-1).at : s.kind === 'route' ? s.points.at(-1) : s.kind === 'turn' ? s.parts.at(-1).at : s.holes[0].at);

test('every tale: own id, two languages everywhere, steps the server can check, a drawing and a corner', () => {
  assert.equal(new Set(TALES.map(q => q.id)).size, TALES.length);
  const pair = (l, w) => { assert.ok(Array.isArray(l) && l.length >= 2 && typeof l[0] === 'string' && typeof l[1] === 'string', w); assert.match(l[1], /[\u4e00-\u9fff]/, w + ' in Chinese'); assert.doesNotMatch(l[0], /[\u4e00-\u9fff]/, w + ' in English'); assert.ok(l[0].length <= 170, w + ' is short'); };
  for (const q of TALES) {
    pair(q.who, q.id + ' who'); pair(q.title, q.id + ' title'); pair(q.text, q.id + ' text'); if (q.clue) pair(q.clue, q.id + ' clue'); for (const l of [...(q.say ?? []), ...q.later, ...(q.away ?? [])]) pair(l, q.id + ' line');
    assert.ok(fs.existsSync(new URL(`../../web/sky/assets/tales/${q.id}.webp`, import.meta.url)), q.id + ' has a drawing');
    if (q.steps.length) assert.ok(fs.existsSync(new URL(`../../web/sky/echo/tales/${q.id}.js`, import.meta.url)), q.id + ' has a corner'); else assert.ok(q.told, q.id + ' is kept somewhere else');
    for (const s of q.steps) { assert.ok(['light', 'repeat', 'route', 'turn', 'place'].includes(s.kind) && (!KINDS || KINDS.includes?.(s.kind) !== false), s.kind); for (const k of ['say', 'ask', 'label', 'put']) if (s[k]) pair(s[k], q.id + ' ' + k); }
  }
});
test('played through in order: one page each, and never twice', () => {
  for (const q of TALES) { if (!q.steps.length) continue; const p = {}; q.steps.forEach((s, i) => {
    const args = { id: q.id, step: i, at: whereOf(s), answer: solve(s) }, x = X(p, args), r = helpTale(x, no); assert.equal(p.tales[q.id], i + 1); assert.equal(r.page, i === q.steps.length - 1 ? q.id : undefined); assert.deepEqual(x.seen, ['tales']);
    const again = helpTale(X(p, args), no); assert.equal(again.again, true); assert.equal(again.page, undefined); assert.equal(p.tales[q.id], i + 1);
  }); assert.ok(isDone(p.tales, q.id)); assert.deepEqual(Object.keys(p), ['tales'], 'nothing else changes: no coins, no items'); }
});
test('the server refuses: too far, out of order, a wrong answer, something that does not exist', () => {
  const q = TALE.sea, s = q.steps[0], good = { id: 'sea', step: 0, at: whereOf(s), answer: solve(s) }, p = {};
  assert.equal(code(() => helpTale(X(p, { ...good, at: [q.at[0] + 40, q.at[1]] }), no)), 'far'); assert.equal(code(() => helpTale(X(p, { ...good, at: null }), no)), 'far'); assert.equal(code(() => helpTale(X(p, { ...good, answer: null }), no)), 'tune');
  assert.equal(code(() => helpTale(X(p, { ...good, step: 1 }), no)), 'not_ready'); for (const id of ['nobody', '__proto__', 'constructor', 7, undefined, 'braid']) assert.equal(code(() => helpTale(X(p, { ...good, id }), no)), 'bad'); for (const step of [-1, 9, .5, '0', undefined]) assert.equal(code(() => helpTale(X(p, { ...good, step }), no)), 'bad');
  assert.equal(p.tales, undefined, 'a refusal leaves nothing behind');
  const t = q.steps[1]; p.tales = { sea: 1 }; assert.equal(code(() => helpTale(X(p, { id: 'sea', step: 1, at: whereOf(t), answer: [0, 1, 2, 3] }), no)), 'tune');
});
test('a broken or old save never breaks the book', () => { for (const v of [undefined, null, {}, { sea: 'x' }, { sea: -2 }, { sea: 99 }, { other: 1 }]) { assert.ok(stepOf(v, 'sea') >= 0 && stepOf(v, 'sea') <= TALE.sea.steps.length); assert.equal(pagesOf(v, () => false).length, TALES.length); } });
test('the book: the tower counts as the first page, and only what you found is there', () => {
  assert.equal(TALES[0].id, 'braid'); assert.deepEqual(pagesOf({}, k => k === 'cs.done').filter(q => q.got).map(q => q.id), ['braid']); assert.deepEqual(pagesOf({ apple: 1 }, () => false).filter(q => q.got), []); assert.deepEqual(pagesOf({ apple: 2 }, () => false).filter(q => q.got).map(q => q.id), ['apple']);
});
test('a villager only hints at whom you did not find yet', () => { assert.equal(clueOf('bellwater', {}).length, 1); assert.equal(clueOf('bellwater', { apple: 2 }).length, 0); assert.equal(clueOf('nowhere', {}).length, 0); });
test('no grass grows over what you look for', async () => { const { CORNERS, bareOf } = await import('../../web/sky/echo/habitat/ground.js'); for (const q of TALES) for (const s of q.steps) if (s.kind !== 'route') for (const o of [...(s.things ?? []), ...(s.holes ?? []), ...(s.spots ?? []), ...(s.parts ?? [])]) assert.ok(CORNERS[q.land].some(([x, z, r]) => Math.hypot(o.at[0] - x, o.at[1] - z) < r), q.id + ' ' + o.at); assert.ok(bareOf('peak').some(b => b.x === -25)); });
test('through the real server: a page comes once and an old save opens', async () => {
  const { createCore } = await import('../../web/sky/echo/rules/core.js'), { memoryDb } = await import('../../web/sky/echo/rules/memory.js'), core = createCore(memoryDb({ data: null })), T0 = 86400000 * 20000; let n = 0; const go = (action, args = {}) => core.run({ staff: 'xin', action, args, now: T0 + 900 * ++n });
  await go('hello'); await go('start', { species: 'bambas' }); const a = await go('hello'); assert.deepEqual(a.tales ?? {}, {}); const q = TALE.soldier, args = { id: q.id, step: 0, at: whereOf(q.steps[0]), answer: solve(q.steps[0]) }, r = await go('tale', args); assert.equal(r.page, 'soldier'); assert.deepEqual(r.tales, { soldier: 1 }); assert.equal((await go('tale', args)).page, undefined);
  await assert.rejects(go('tale', { ...args, id: 'ice', step: 2 }), e => e.code === 'not_ready');
});
test('every corner stands apart from the homes of the visitors', async () => { const { HABITATS } = await import('../../web/sky/echo/rules/habitat.js'); for (const q of TALES) for (const h of HABITATS) if (q.steps.length && h.land === q.land) assert.ok(Math.hypot(h.at[0] - q.at[0], h.at[1] - q.at[1]) > h.r + 2, `${q.id} and ${h.id}`); });
