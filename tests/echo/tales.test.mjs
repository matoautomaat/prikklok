// The hidden princesses: the rules the server decides with (web/sky/echo/rules/tales.js), and what a page must have.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { TALES, TALE, stepOf, isDone, clueOf, guestOf, helpTale, WALK } from '../../web/sky/echo/rules/tales.js';
import { FOES, HOMES, LIST, foesOf, foeOf, fell, allFell } from '../../web/sky/echo/rules/tale_foes.js';
import { createPlay, KINDS } from '../../web/sky/echo/rules/habitat.js';
import { pagesOf } from '../../web/sky/echo/tales/book.js';

const no = c => { throw Object.assign(new Error(c), { code: c }); }, X = (p, args, now = 1e12) => ({ p, args, now, seen: [], part(k) { this.seen.push(k); } });
const code = f => { try { f(); } catch (e) { return e.code; } return null; };
const beat = (p, tale, step) => { for (const id in LIST) if (LIST[id].place.tale === tale && LIST[id].place.step === step) fell(p.tales ??= {}, id); };
function solve(s) { // as somebody plays it: through the same createPlay as the picture
  if (s.kind === 'fight') return null;
  const P = createPlay(s); let r = null;
  if (s.kind === 'light') s.spots.forEach((_, i) => { r = P.touch(i); }); if (s.kind === 'repeat') for (const i of s.tune) r = P.touch(i); if (s.kind === 'route') s.points.forEach((_, i) => { r = P.touch(i); });
  if (s.kind === 'turn') s.parts.forEach((q, i) => { for (let n = 0; P.state[i] !== q.goal && n < 9; n++) r = P.touch(i); });
  if (s.kind === 'place') s.things.forEach((_, i) => { P.touch(i); r = P.touch(s.any ? s.things.length - 1 - i : s.holes.findIndex(h => h.takes === i), 'hole'); });
  assert.equal(r, 'done', s.kind); return P.answer();
}
const whereOf = (s, id, i) => (s.kind === 'fight' ? [HOMES[`t_${id}${i}`].x, HOMES[`t_${id}${i}`].z] : s.kind === 'light' || s.kind === 'repeat' ? s.spots.at(-1).at : s.kind === 'route' ? s.points.at(-1) : s.kind === 'turn' ? s.parts.at(-1).at : s.holes[0].at);

test('every tale: own id, two languages everywhere, steps the server can check, a drawing and a corner', () => {
  assert.equal(new Set(TALES.map(q => q.id)).size, TALES.length);
  const pair = (l, w) => { assert.ok(Array.isArray(l) && l.length >= 2 && typeof l[0] === 'string' && typeof l[1] === 'string', w); assert.match(l[1], /[\u4e00-\u9fff]/, w + ' in Chinese'); assert.doesNotMatch(l[0], /[\u4e00-\u9fff]/, w + ' in English'); assert.ok(l[0].length <= 170, w + ' is short'); };
  for (const q of TALES) {
    pair(q.who, q.id + ' who'); pair(q.title, q.id + ' title'); pair(q.text, q.id + ' text'); if (q.clue) pair(q.clue, q.id + ' clue'); for (const l of [...(q.say ?? []), ...q.later, ...(q.away ?? [])]) pair(l, q.id + ' line');
    assert.ok(fs.existsSync(new URL(`../../web/sky/assets/tales/${q.id}.webp`, import.meta.url)), q.id + ' has a drawing');
    if (q.steps.length) assert.ok(fs.existsSync(new URL(`../../web/sky/echo/tales/${q.id}.js`, import.meta.url)), q.id + ' has a corner'); else assert.ok(q.told, q.id + ' is kept somewhere else');
    for (const s of q.steps) { assert.ok(['light', 'repeat', 'route', 'turn', 'place', 'fight'].includes(s.kind) && (s.kind === 'fight' || !KINDS || KINDS.includes?.(s.kind) !== false), s.kind); for (const k of ['say', 'ask', 'label', 'put']) if (s[k]) pair(s[k], q.id + ' ' + k); }
  }
});
test('played through in order: one page each, and never twice', () => {
  for (const q of TALES) { if (!q.steps.length) continue; if (q.closed) { assert.equal(code(() => helpTale(X({}, { id: q.id, step: 0, at: whereOf(q.steps[0], q.id, 0), answer: solve(q.steps[0]) }), no)), 'not_now', 'told anew: snow.test.mjs'); continue; } const p = {}; q.steps.forEach((s, i) => {
    if (s.kind === 'fight') { assert.equal(code(() => helpTale(X(p, { id: q.id, step: i, at: whereOf(s, q.id, i), answer: null }), no)), 'tune', 'not before they are gone'); beat(p, q.id, i); }
    const args = { id: q.id, step: i, at: whereOf(s, q.id, i), answer: solve(s) }, x = X(p, args), r = helpTale(x, no); assert.equal(p.tales[q.id], i + 1); assert.equal(r.page, i === q.steps.length - 1 ? q.id : undefined); assert.deepEqual(x.seen, ['tales']);
    const again = helpTale(X(p, args), no); assert.equal(again.again, true); assert.equal(again.page, undefined); assert.equal(p.tales[q.id], i + 1);
  }); assert.ok(isDone(p.tales, q.id)); assert.deepEqual(Object.keys(p), ['tales'], 'nothing else changes: no coins, no items'); }
});
test('the server refuses: too far, out of order, a wrong answer, something that does not exist', () => {
  const q = TALE.sea, s = q.steps[0], good = { id: 'sea', step: 0, at: whereOf(s), answer: solve(s) }, p = {};
  assert.equal(code(() => helpTale(X(p, { ...good, at: [q.at[0] + 40, q.at[1]] }), no)), 'far'); assert.equal(code(() => helpTale(X(p, { ...good, at: null }), no)), 'far'); assert.equal(code(() => helpTale(X(p, { ...good, answer: null }), no)), 'tune');
  assert.equal(code(() => helpTale(X(p, { ...good, step: 1 }), no)), 'not_ready'); for (const id of ['nobody', '__proto__', 'constructor', 7, undefined, 'braid']) assert.equal(code(() => helpTale(X(p, { ...good, id }), no)), 'bad'); for (const step of [-1, 9, .5, '0', undefined]) assert.equal(code(() => helpTale(X(p, { ...good, step }), no)), 'bad');
  assert.equal(p.tales, undefined, 'a refusal leaves nothing behind');
  const t = q.steps[1]; p.tales = { sea: 1 }; assert.equal(code(() => helpTale(X(p, { id: 'sea', step: 1, at: whereOf(t), answer: [0, 0, 0] }), no)), 'tune');
});
test('a broken or old save never breaks the book', () => { for (const v of [undefined, null, {}, { sea: 'x' }, { sea: -2 }, { sea: 99 }, { other: 1 }]) { assert.ok(stepOf(v, 'sea') >= 0 && stepOf(v, 'sea') <= TALE.sea.steps.length); assert.equal(pagesOf(v, () => false).length, TALES.length); } });
test('the book: the tower counts as the first page, and only what you found is there', () => {
  assert.equal(TALES[0].id, 'braid'); assert.deepEqual(pagesOf({}, k => k === 'cs.done').filter(q => q.got).map(q => q.id), ['braid']); assert.deepEqual(pagesOf({ apple: 1 }, () => false).filter(q => q.got), []); assert.deepEqual(pagesOf({ apple: TALE.apple.steps.length }, () => false).filter(q => q.got).map(q => q.id), ['apple']);
});
test('a villager only hints at whom you did not find yet', () => { const all = TALES.filter(q => q.clue && (q.heard ?? q.land) === 'bellwater'); assert.ok(all.length > 0); assert.equal(clueOf('bellwater', {}).length, all.length); assert.equal(clueOf('bellwater', { apple: TALE.apple.steps.length }).length, all.length - 1); assert.equal(clueOf('bellwater', Object.fromEntries(all.map(q => [q.id, q.steps.length]))).length, 0); assert.equal(clueOf('nowhere', {}).length, 0); });
test('no grass grows over what you look for', async () => { const { CORNERS, bareOf } = await import('../../web/sky/echo/habitat/ground.js'); for (const q of TALES) for (const s of q.steps) if (s.kind !== 'route' && s.kind !== 'fight') for (const o of [...(s.things ?? []), ...(s.holes ?? []), ...(s.spots ?? []), ...(s.parts ?? [])]) assert.ok(CORNERS[q.land].some(([x, z, r]) => Math.hypot(o.at[0] - x, o.at[1] - z) < r), q.id + ' ' + o.at); assert.ok(bareOf('peak').some(b => b.x === TALE.soldier.at[0])); });
test('through the real server: a page comes once and an old save opens', async () => {
  const { createCore } = await import('../../web/sky/echo/rules/core.js'), { memoryDb } = await import('../../web/sky/echo/rules/memory.js'), core = createCore(memoryDb({ data: null })), T0 = 86400000 * 20000; let n = 0; const go = (action, args = {}) => core.run({ staff: 'xin', action, args, now: T0 + 900 * ++n });
  await go('hello'); await go('start', { species: 'bambas' }); const a = await go('hello'); assert.deepEqual(a.tales ?? {}, {}); const q = TALE.soldier, args = { id: q.id, step: 0, at: whereOf(q.steps[0]), answer: solve(q.steps[0]) }, r = await go('tale', args); assert.equal(r.page, undefined); assert.deepEqual(r.tales, { soldier: 1 }); assert.equal((await go('tale', args)).page, undefined); assert.equal((await go('scan', { wild: 't_soldier1.0' })).species, 'bambas', 'who stands before her can be looked at'); await assert.rejects(() => go('scan', { wild: 't_soldier2.0' }));
  await assert.rejects(go('tale', { ...args, id: 'ice', step: 2 }), e => e.code === 'not_ready');
});
test('every corner stands apart from the homes of the visitors', async () => { const { HABITATS } = await import('../../web/sky/echo/rules/habitat.js'); for (const q of TALES) for (const h of HABITATS) if (q.steps.length && h.land === q.land) assert.ok(Math.hypot(h.at[0] - q.at[0], h.at[1] - q.at[1]) > h.r + 2, `${q.id} and ${h.id}`); });

test('every princess is behind a real challenge: a jumping route, monsters or a puzzle of several steps', () => { for (const q of TALES) if (q.steps.length) assert.ok(q.steps.length >= 2 && q.steps.some(s => s.kind === 'fight' || s.kind === 'route'), q.id); });
test('the monsters of a tale stand on the ground, away from who lives there, only for you and only at their step', async () => {
  const { floorAt } = await import('../../web/sky/sim.js'), { HABITATS } = await import('../../web/sky/echo/rules/habitat.js');
  for (const id in HOMES) { const h = HOMES[id], m = await import(`../../web/sky/places/${h.land}.js`), C = (m.makeCourse ?? m.default)({ level: 2 }), y = floorAt(C, h.x, h.z, 6); assert.ok(Math.abs(y - h.y) < .7, `${id} ${y}`); for (const q of HABITATS) if (q.land === h.land) assert.ok(Math.hypot(q.at[0] - h.x, q.at[1] - h.z) > q.r, id + ' ' + q.id); for (const o of C.homes ?? []) assert.ok(Math.hypot(o.x - h.x, o.z - h.z) > 6, id + ' ' + o.id); }
  for (const t in FOES) if (t !== 'rose') /* no small tale: tests/sky/rose_flow.test.mjs */ for (const s in FOES[t]) { const q = FOES[t][s]; assert.equal(TALE[t].steps[s].kind, 'fight'); assert.equal(q.land, TALE[t].land); assert.equal(foesOf(q.land, { [t]: +s }).filter(w => w.place.tale === t).length, q.who.length); assert.equal(foesOf(q.land, { [t]: +s + 1 }).filter(w => w.place.tale === t && w.place.step === +s).length, 0); }
  for (const q of TALES) q.steps.forEach((s, i) => assert.equal(s.kind === 'fight', !!FOES[q.id]?.[i], q.id + i));
  assert.equal(foeOf({}, 't_apple1.0'), null); const w = foeOf({ apple: 1 }, 't_apple1.0'); assert.equal(w.species, 'bambas'); assert.equal(foeOf({ ice: 1 }, 't_ice1.0').stage, 1, 'a grown crane keeps the ledges'); assert.equal(w.place, undefined); for (const id of ['__proto__', 'constructor', '', null, 't_apple1.9']) assert.equal(foeOf({ apple: 1 }, id), null);
  const T = { apple: 1 }; fell(T, 't_apple1.0'); fell(T, 't_apple1.0'); assert.equal(foeOf(T, 't_apple1.0'), null); assert.equal(allFell(T, 'apple', 1), false); fell(T, 't_apple1.1'); fell(T, 't_apple1.2'); assert.ok(allFell(T, 'apple', 1));
});
test('she walks with you: only who has the page, one at a time, until you send her home, and never a rest or a limit', () => {
  const done = id => ({ [id]: TALE[id].steps.length }), p = { tales: { ...done('frog'), ...done('sea') } }; let now = 1e12; const go = args => helpTale(X(p, args, now), no);
  assert.equal(code(() => go({ walk: 'ice' })), 'not_ready'); assert.equal(code(() => go({ walk: 'braid' })), 'not_ready'); for (const id of ['__proto__', 7, null, {}]) assert.equal(code(() => go({ walk: id })), 'bad');
  assert.equal(go({ walk: 'frog' }).stay, WALK); now += 9e8; assert.equal(guestOf(p.tales, now).id, 'frog', 'ten days later she is still there'); assert.equal(go({ spent: 9e6 }).stay, WALK, 'a page of before the change never sees her time run out'); assert.equal(p.tales.guest.left, WALK); for (const s of [-1, NaN, 'x']) assert.equal(code(() => go({ spent: s })), 'bad');
  assert.equal(go({ walk: 'frog' }).again, true); go({ walk: 'sea' }); assert.equal(p.tales.guest.id, 'sea'); go({ walk: 'frog' }); assert.equal(p.tales.guest.id, 'frog', 'back and forth at once');
  go({ home: true }); assert.equal(p.tales.guest, null); assert.equal(go({ home: true }).again, true); assert.equal(go({ spent: 3 }).walk, null); assert.equal(p.tales.frog, TALE.frog.steps.length, 'nothing is lost');
  for (let i = 0; i < 20; i++) { go({ walk: 'frog' }); go({ home: true }); }
  p.tales.guest = { id: 'sea', left: 1, at: 5 }; p.tales.rest = { frog: now + 99999 }; assert.equal(guestOf(p.tales, now).id, 'sea', 'an old save with one second left'); go({ walk: 'frog' }); assert.equal(p.tales.guest.id, 'frog', 'an old rest does not count'); assert.equal(p.tales.rest, undefined);
});
test('the princess of the castle walks along too, also with who saved her long ago', () => { const p = { guards: { cs_dragon: 5 } }; assert.equal(helpTale(X(p, { walk: 'braid' }), no).walk, 'braid'); assert.equal(code(() => helpTale(X({}, { walk: 'braid' }), no)), 'not_ready'); });
test('the training ground lies away from every road, and somebody in another land gives the hint', async () => {
  const { WAY } = await import('../../web/sky/places/peak_way.js'), [x, z] = TALE.soldier.at; assert.ok(WAY.every(q => Math.hypot(q[0] - x, q[1] - z) > 20)); assert.ok(clueOf('bellwater', {}).includes(TALE.soldier.clue)); assert.ok(!clueOf('peak', {}).includes(TALE.soldier.clue)); assert.ok(!clueOf('bellwater', { soldier: 4 }).includes(TALE.soldier.clue));
});

test('the second four: open ground, their own steps, and a clock that a slow phone can keep', () => {
  for (const [id, land] of [['thorn', 'haunt'], ['reader', 'castle'], ['carpet', 'bellwater'], ['archer', 'peak']]) {
    const row = TALE[id]; assert.equal(row.land, land); assert.ok(row.steps.length >= 3, id + ' is a real challenge');
    for (const s of row.steps) { if (s.kind === 'turn') s.parts.forEach((q, i) => { const n = q.n ?? s.n ?? 4; for (const k of ['from', 'goal']) assert.ok(Number.isInteger(q[k] ?? s[k]) && (q[k] ?? s[k]) >= 0 && (q[k] ?? s[k]) < n, id + ' ' + k + i); assert.notEqual(q.from, q.goal ?? s.goal, id + ': a part that is right already is no puzzle'); }); if (s.clock) { assert.ok(s.clock >= s.points.length * 2.5, id + ': time enough'); if (s.late) { assert.equal(s.late.length, 2); assert.match(s.late[1], /[\u4e00-\u9fff]/, id + ' late in Chinese'); } } }
  }
  assert.ok(TALE.carpet.steps.some(s => s.kind === 'fight') && TALE.archer.steps[0].kind === 'fight', 'the player fights for these two');
});
test('Samira hides on the top of the Bell Spire: her lamps lie on the flat terrace, away from the chest and the slide', async () => {
  const m = await import('../../web/sky/places/bellwater.js'), C = (m.makeCourse ?? m.default)({ level: 2 }), P = C.spire.princess, row = TALE.carpet; assert.deepEqual(row.far, [[P.x, P.z]]); const lamps = row.steps.at(-1); assert.deepEqual(lamps.at, [P.x, P.z], 'she asks for it up there');
  for (const q of lamps.parts) { assert.ok(Math.hypot(q.at[0] - P.x, q.at[1] - P.z) < P.r, 'within her place'); assert.ok(Math.abs(C.ground(...q.at) - P.y) < .1, 'on the terrace'); assert.ok(Math.hypot(q.at[0] - 25.15, q.at[1] - 89.2) > 2.5 && Math.hypot(q.at[0] - 30, q.at[1] - 81.6) > 5); }
});
test('she is open for everybody, and there is never a second one while she flies home', async () => {
  const { readFileSync } = await import('node:fs'), read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'); const { TALES_ON } = await import('../../web/sky/echo/habitat/ground.js'); assert.equal(TALES_ON, true);
  assert.match(read('echo/guest.js'), /get out\(\) \{ return G\?\.id \?\? null; \}/); assert.match(read('echo/tales.js'), /walks = o => guest\(\)\?\.out === o\.id/, 'the one at home waits until she is gone');
});
test('two pages of one player: the second page hears it when the first sent her home', async () => {
  const { createCore } = await import('../../web/sky/echo/rules/core.js'), { memoryDb } = await import('../../web/sky/echo/rules/memory.js'), db = memoryDb(), core = createCore(db), run = (args, now) => core.run({ staff: 'me', action: args.species ? 'start' : 'tale', args, now, roll: Math.random }); let now = 1.8e12; await run({ species: 'porsela' }, now);
  await db.tx('me', async t => { const p = await t.player(); p.tales = { carpet: TALE.carpet.steps.length }; await t.savePlayer(p); });
  assert.equal((await run({ walk: 'carpet' }, now)).walk, 'carpet'); assert.equal((await run({ walk: 'carpet' }, now += 1e3)).again, true, 'the other page asks too: the same walk'); await run({ home: true }, now += 5e3);
  const r = await run({ spent: 5 }, now += 5e3); assert.equal(r.walk, null); assert.ok(r.tales && !r.tales.guest, 'its next report brings the news'); assert.equal((await run({ walk: 'carpet' }, now += 1e3)).walk, 'carpet', 'and you may ask her again at once');
});
test('within reach of a princess the button is for her, not for an animal beside you; out of her reach you can pet it', async () => {
  const { readFileSync } = await import('node:fs'), main = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'), from = main.indexOf("const her = guard('tales', o => o.near)"); assert.ok(from > 0);
  // the lines of the button itself, with a pretended game round them
  const wild = /if \(([^()]*)\) put\(n\.d - 0\.6, 'wild\.'/.exec(main), home = /if \(([^()]*)\) \{ const c = s\.creatures\.find/.exec(main); assert.ok(wild && home && main.indexOf(wild[0]) > from && main.indexOf(home[0]) > from);
  const may = (c, o) => !!new Function(...Object.keys(o), 'return ' + c)(...Object.values(o)), beast = { creature: {} };
  assert.equal(may(wild[1], { k: 'pet', her: { d: 2.5 } }), false); assert.equal(may(wild[1], { k: 'pet', her: null }), true); assert.equal(may(home[1], { h: beast, her: { d: 2.5 } }), false); assert.equal(may(home[1], { h: beast, her: null }), true);
  const tales = readFileSync(new URL('../../web/sky/echo/tales.js', import.meta.url), 'utf8'); assert.match(tales, /offer\(o, 'talk', a\.x, a\.z, a\.y, 2\.6,/, 'and her reach stays small');
});
