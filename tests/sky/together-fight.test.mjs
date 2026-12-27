// WOLKENTUIN: what two people in one land tell each other besides where they are: weapon, companions, what they do and their fight (echo/mates_say.js).
// On a pretend line and a pretend clock, with real fights of combat/rules.js. Nothing online is touched. A picture of it is not made here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTogether, pack, pace, BUDGET, MOST } from '../../web/sky/echo/together.js';
import { createTeller, createTale, fightOf, packGear, cleanGear, cleanMates, cleanDoing, statsFor, packEvent, unpackEvent, SAY, KINDS } from '../../web/sky/echo/mates_say.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { statsOf } from '../../web/sky/echo/rules/hero.js';
import { rng } from '../../web/sky/echo/rules/rand.js';

function clock(seed = 1) {
  let now = 1000, n = 0; const L = new Map(), T = { now: () => now, random: rng(seed), setTimeout(f, ms) { L.set(++n, { f, at: now + ms }); return n; }, clearTimeout(h) { L.delete(h); } };
  T.go = async ms => { const end = now + ms; for (;;) { await null; await null; await null; const q = [...L.entries()].filter(([, o]) => o.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0]; if (!q) break; L.delete(q[0]); now = Math.max(now, q[1].at); q[1].f(); } now = end; };
  return T;
}
function hall(T, delay = 60) {
  const all = new Set(), log = [];
  return { log, all, line({ topic, msg, up }) { const me = { topic, msg, on: false }; T.setTimeout(() => { if (all.has(me)) { me.on = true; up(true); } }, 30); all.add(me);
    return { get up() { return me.on; }, send(k, o) { if (!me.on) return false; const text = JSON.stringify(o); log.push({ at: T.now(), k, o, size: text.length }); for (const q of all) if (q !== me) T.setTimeout(() => { if (all.has(q) && q.on) q.msg(k, JSON.parse(text)); }, delay); return true; }, close() { all.delete(me); me.on = false; } }; } };
}
const HERO = { level: 12, xp: 0, gear: { weapon: 'katana3', offhand: 'offhand2', chest: 'chest1' }, skills: [1, 16, 38, 23], spec: 0, form: false, mastery: {}, uses: {}, sovereign: false };
const STATE = { hero: HERO, creatures: [{ id: 'c1', species: 'vonkel', stage: 1, hue: 'jade', name: 'Secret' }, { id: 'c2', species: 'theepo', stage: 0 }], team: { walk: ['c1', 'c2'] } };
// one player: his place, his fight, and what he sees. old: a page of before this version
function phone(T, H, name, { x = 0, old = false } = {}) {
  const P = { name, at: { x, y: 1, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: true }, S: old ? null : createTeller(), heard: [], seen: [], F: null, kind: 'wild', on: true, n: 0 };
  P.S?.wear(STATE); const on = {}; for (const k of ['come', 'go', 'look', 'gear']) on[k] = (...a) => P.heard.push([k, ...a]);
  P.T = createTogether({ ask: async () => ({ room: 'sky-0123456789abcdef0123456789abcdef', name, now: 0, until: 864e5 }), line: o => H.line(o), me: () => ({ look: { who: 'bo' } }), here: 'isles', T, on, say: P.S });
  P.fight = (n = 1, o = {}) => { P.p = { ...P.at, x, z: 0, vx: 0, vz: 0, ground: {} }; P.F = createCombat({ player: P.p, enemies: Array.from({ length: n }, (_, i) => ({ id: `home.${i}.77`, species: ['vonkel', 'mosso', 'geodor', 'tingel'][i], level: 12, x: x + 2 + i, y: 1, z: 2, yaw: 0, ...(n > 1 && { pack: n }) })), stats: statsOf(HERO), seed: 5, floor: () => 1, ...o }); P.live = true; };
  P.step = () => { const F = P.F; if (F && P.live) { P.n++; F.step({ attack: P.n % 14 === 0, dodge: P.n % 260 === 0, skill: P.n % 170 === 0 ? 1 : 0, aim: F.target ? Math.atan2(F.target.x - P.p.x, F.target.z - P.p.z) : 0 }); Object.assign(P.at, { x: P.p.x, z: P.p.z }); if (F.result) P.live = false; } P.S?.watch(F ? { F, kind: P.kind, on: true } : null); };
  return P;
}
async function play(T, L, s, step = () => {}) { for (let i = 0; i < s * 20; i++) { await T.go(50); step(i / 20); for (const p of L) if (p.on) { for (let k = 0; k < 3; k++) p.step(); p.T.update(p.at); for (const P of p.T.people.values()) { P.at({}); const f = fightOf(P, T.now()); if (f) p.seen.push({ at: T.now(), by: P.name, n: f.n, kind: f.kind, over: f.over, life: f.foes.map(e => e.life), foes: f.foes.map(e => ({ species: e.species, x: e.x, z: e.z, seen: e.seen, cue: e.cue && { ...e.cue } })), hero: { ...f.hero }, ev: f.events.map(e => ({ ...e, foe: e.foe?.species })) }); } } } }

test('the greeting says what you hold, wear and who walks along, and again when it changes', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An'), b = phone(T, H, 'Bo', { x: 4 }); await play(T, [a, b], 3); const B = [...a.T.people.values()][0];
  assert.equal(B.gear.weapon, 'katana3'); assert.equal(B.gear.offhand, 'offhand2'); assert.deepEqual(B.mates, [{ species: 'vonkel', stage: 1, hue: 'jade' }, { species: 'theepo', stage: 0, hue: 'plain' }]); assert.ok(!JSON.stringify(H.log).includes('Secret'), 'the name you gave it is yours');
  const s = statsFor(B.gear), own = statsOf(HERO); for (const k of ['family', 'tint', 'shield', 'shieldTint', 'wing', 'perk']) assert.equal(s[k], own[k], k);
  b.S.wear({ ...STATE, hero: { ...HERO, gear: { weapon: 'bow2' } }, team: { walk: [] } }); await play(T, [a, b], 1); assert.equal(B.gear.weapon, 'bow2'); assert.equal(B.gear.offhand, undefined); assert.deepEqual(B.mates, []); assert.equal(a.heard.filter(h => h[0] === 'gear').length, 1);
  b.S.doing('coaster', 'sit'); await play(T, [a, b], 1); assert.equal(B.doing.what, 'coaster'); assert.equal(B.doing.anim, 'sit');
});

test('a fight is seen: who is in it, every stroke, what the animal does, its life, and how it ends', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An', { x: 30 }), b = phone(T, H, 'Bo'); await play(T, [a, b], 3); b.fight(1); const swings = [], warns = [], plains = [], lag = []; // the plain blows are told with a word of their own (strike)
  let act = null, cue = null; const real = []; await play(T, [a, b], 60, () => { const h = b.F.hero.action, q = b.F.primary.cue; if (h?.kind === 'swing' && h !== act) swings.push(h.combo); act = h; if (q && q !== cue) (q.plain ? plains : warns).push(q.id); cue = q; real.push({ at: T.now(), x: b.F.primary.x, z: b.F.primary.z }); });
  assert.ok(b.F.result, 'the fight is over'); const seen = a.seen, ev = seen.flatMap(s => s.ev.map(e => ({ ...e, at: s.at }))); assert.equal(seen[0].kind, 'wild'); assert.equal(seen[0].foes[0].species, 'vonkel'); assert.ok(seen.every(s => s.foes[0].seen));
  assert.ok(ev.filter(e => e.type === 'swing').length >= swings.length * 0.95, `${ev.filter(e => e.type === 'swing').length} of ${swings.length} strokes`); assert.deepEqual(ev.filter(e => e.type === 'warn').map(e => e.id), warns.slice(0, ev.filter(e => e.type === 'warn').length)); assert.ok(ev.filter(e => e.type === 'warn').length >= warns.length - 1); const hits = ev.filter(e => e.type === 'strike'); assert.ok(warns.length > 0 && plains.length > 0 && hits.length >= plains.length - 1 && hits.length <= plains.length, `${hits.length} of ${plains.length} plain blows`); assert.ok(hits.every(e => e.kind === 'bite' && Math.abs(e.wind - 400) < 40));
  for (const e of ev) lag.push(e.at); assert.ok(seen.some(s => s.foes[0].cue?.t > 0 && s.foes[0].cue.marks[0].range > 0)); assert.equal(seen.at(-1).over, b.F.result === 'escape' ? 'away' : b.F.result); if (b.F.result === 'win') { assert.equal(seen.at(-1).life[0], 0); assert.equal(ev.filter(e => e.type === 'death').length, 1); }
  // the animal stands where it stood there, about half a second later
  let worst = 0; for (const s of seen.filter(s => !s.over)) { const l = real.filter(q => q.at <= s.at && q.at > s.at - 900); if (l.length > 8) worst = Math.max(worst, Math.min(...l.map(q => Math.hypot(q.x - s.foes[0].x, q.z - s.foes[0].z)))); } assert.ok(worst < 0.6, `at most ${worst.toFixed(2)} m from its road`);
  await play(T, [a, b], 4); assert.equal(fightOf([...a.T.people.values()][0], T.now()), null, 'and then it is put away');
});

test('who comes in halfway sees it as well, who walks away or falls silent ends it', async () => {
  const T = clock(), H = hall(T), b = phone(T, H, 'Bo'); b.fight(2, { stats: { ...statsOf(HERO), attack: 0.01, defence: 0.45, hp: 1e6 } }); await play(T, [b], 5); const a = phone(T, H, 'An', { x: 9 }); await play(T, [a, b], 3); assert.equal(a.seen.at(-1).foes.length, 2); assert.ok(a.seen.at(-1).foes.every(f => f.seen));
  b.F = null; await play(T, [a, b], 1.5); assert.equal(a.seen.at(-1).over, 'away'); await play(T, [a, b], 3); const n = a.seen.length; await play(T, [a, b], 1); assert.equal(a.seen.length, n);
  b.fight(1, { stats: { ...statsOf(HERO), attack: 0.01, hp: 1e6 } }); await play(T, [a, b], 2); assert.equal(a.seen.at(-1).over, null); b.on = false; await play(T, [a], 9); assert.equal(a.seen.at(-1).over, 'gone');
});

test('swinging at nothing is one small word, not a fight', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An', { x: 9 }), b = phone(T, H, 'Bo'); await play(T, [a, b], 3); b.fight(1); b.F.enemies[0].dummy = true; const w = b.S.watch; b.S.watch = t => w(t && { ...t, on: false, kind: 'air' }); await play(T, [a, b], 1); b.F = null; await play(T, [a, b], 2);
  assert.ok(a.seen.length && a.seen.every(s => s.kind === 'air' && !s.foes.length)); assert.ok(a.seen.some(s => s.ev.some(e => e.type === 'swing')));
});

test('old and new pages together: nobody breaks, and they see of each other what they know', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An', { old: true }), b = phone(T, H, 'Bo', { x: 3 }), c = phone(T, H, 'Cy', { x: 6 }); await play(T, [a, b, c], 3); b.fight(2); await play(T, [a, b, c], 6, s => { a.at.x = s * 3; a.at.vx = 3; });
  const A = [...c.T.people.values()].find(P => P.name === 'An'); assert.equal(A.gear, null); assert.deepEqual(A.mates, []); assert.equal(fightOf(A, T.now()), null); assert.ok(A.at({}).x > 10); assert.equal(a.T.people.size, 2); assert.ok(c.seen.some(s => s.by === 'Bo'));
  // the real page of before: its own code, as it was live (main 3800221), told by what it did with a message
  const before = m => (Array.isArray(m.s) ? m.s.slice(0, 24) : [null]).every(q => Array.isArray(q) && q.length === 10 && q.every(Number.isFinite)); assert.ok(H.log.filter(m => m.k === 's').every(m => before(m.o)), 'the places are said exactly as before'); assert.deepEqual([...new Set(H.log.map(m => m.k))].sort(), ['hi', 's'], 'no word it does not know');
});

test('rubbish and lies: dropped, small, and never more than a picture', () => {
  const T = createTale(), R = rng(3), pick = l => l[Math.floor(R() * l.length)], junk = () => pick([null, undefined, -1, 1e99, NaN, '', '<img src=x>', '__proto__', 'constructor', {}, [], [[]], true, 5, 0.5, 'vonkel']), deep = n => (n ? Array.from({ length: Math.floor(R() * 12) }, () => (R() < 0.3 ? deep(n - 1) : junk())) : junk());
  for (let i = 0; i < 4000; i++) { T.hear({ n: pick([1, 2, 3, junk()]), k: pick([0, 1, junk()]), b: pick([[0, [['a.1.2', 'vonkel', 0, 5, 0]]], deep(2)]), h: deep(2), e: deep(2), v: deep(2), z: R() < 0.02 ? deep(1) : undefined }, i * 50); const f = T.at(i * 50 - 500, i * 50); if (f) { assert.ok(f.foes.length <= 6 && f.events.length <= 200); for (const e of f.foes) assert.ok(Number.isFinite(e.x + e.y + e.z + e.yaw + e.life)); } }
  for (const v of [deep(3), 'x', 7, null, { weapon: 'sword0' }, ['__proto__', 'constructor', 'nope']]) { assert.doesNotThrow(() => { cleanGear(v); cleanMates(v); cleanDoing(v); unpackEvent(v); }); } assert.equal(cleanGear(['toString']), null); assert.deepEqual(cleanMates([['constructor', 0, 'plain']]), []); assert.deepEqual(cleanDoing(['<b>', 'sit', 4]), { what: '', anim: 'sit', since: 4 });
  for (const k in SAY) { const e = unpackEvent(JSON.parse(JSON.stringify(packEvent(k, 5, SAY[k][0] ? 0 : -1, { skill: 16, id: 'wick', n: 1, rank: 1, combo: 1, phase: 1 })))); assert.equal(e?.type, k); } assert.equal(unpackEvent(packEvent('cast', 5, -1, { skill: 45.4 }))?.skill, 45); assert.equal(KINDS.length, 5);
});

test('telling changes nothing in the fight: with and without it the same to the last digit', () => {
  const run = tell => { const p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: {} }, F = createCombat({ player: p, enemies: [{ id: 'a', species: 'vonkel', level: 9, x: 2, y: 0, z: 1 }], stats: statsOf(HERO), seed: 9, floor: () => 0 }), S = createTeller(); let t = 0; S.start(() => t); for (let i = 1; i < 1500; i++) { t = i * 17; F.step({ attack: i % 15 === 0, dodge: i % 200 === 0, skill: i % 130 ? 0 : 16, aim: Math.atan2(F.primary.x - p.x, F.primary.z - p.z) }); if (tell) { S.watch({ F, kind: 'wild', on: true }); S.tick(250); if (S.waits && i % 15 === 0) { S.show(); S.sent(); } } } return JSON.stringify([F.frame, F.result, F.hero.hp, F.hero.breath, p.x, p.z, F.enemies.map(e => [e.hp, e.x, e.z, e.yaw, e.rest]), F.rand()]); };
  assert.equal(run(true), run(false));
});

test('sizes and messages: never more often than walking alone, for 2, 5 and 12 people who all fight', async t => {
  for (const n of [2, 5, 12]) for (const foes of [1, 4]) {
    const T = clock(n), H = hall(T), L = Array.from({ length: Math.min(n, MOST) }, (_, i) => phone(T, H, 'P' + i, { x: i * 12 })); await play(T, L, 8); for (const p of L) p.fight(foes, { stats: { ...statsOf(HERO), attack: 0.02, hp: 1e6 } }); await play(T, L, 4); H.log.length = 0; for (const p of L) p.seen.length = 0; await play(T, L, 20);
    const sizes = H.log.map(m => m.size), sent = H.log.length / 20, got = sent * n; t.diagnostic(`${n} people, ${foes} animals each: ${sent.toFixed(1)} said a second, ${got.toFixed(0)} counted with everybody who hears it; middle ${sizes.sort((a, b) => a - b)[sizes.length >> 1]}, largest ${sizes.at(-1)} characters; ${(sizes.reduce((a, b) => a + b, 0) / 20 / n * (n - 1) / 1024).toFixed(1)} KB/s into one phone; seen ${[...L[0].T.people.values()][0].track.late.toFixed(0)} ms later`);
    assert.ok(got <= BUDGET * 1.12, `${n}: ${got}`); assert.ok(sent / n <= 1000 / pace(n) + 0.15); assert.ok(sizes.at(-1) < 12000, `${sizes.at(-1)}`); assert.ok(new Set(L[0].seen.map(s => s.by)).size === n - 1, 'everybody is seen fighting');
  }
});

test('trying on one weapon after the other: the greeting does not come more often than the places, and the last one is what they see', async () => {
  const T = clock(4), H = hall(T), L = Array.from({ length: MOST }, (_, i) => phone(T, H, 'P' + i, { x: i * 12 })); await play(T, L, 10); H.log.length = 0; let n = 0; const wear = (p, weapon) => p.S.wear({ ...STATE, hero: { ...HERO, gear: { weapon } } });
  await play(T, L, 20, () => { n++; wear(L[0], n % 2 ? 'bow2' : 'sword2'); }); const hi = H.log.filter(m => m.k === 'hi').length; assert.ok(hi > 2 && hi <= 20000 / pace(MOST) + 1, hi + ' greetings in 20 s'); wear(L[0], 'staff3'); await play(T, L, 4); assert.equal([...L[1].T.people.values()].find(P => P.name === 'P0').gear.weapon, 'staff3');
});
