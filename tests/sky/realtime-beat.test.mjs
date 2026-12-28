import test from 'node:test';
import assert from 'node:assert/strict';
import { isFoe } from '../../web/sky/echo/rules/species.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { hit, hurt } from '../../web/sky/combat/rt_hits.js';
import { ANSWERED, OPENING, ARMOUR, HALF, MOODS, MOOD, TORN, worthNow, weightOf, armoured, HARDER, MOST } from '../../web/sky/combat/rt_beat.js';
import { TRICKS } from '../../web/sky/echo/rules/forge.js';
import { ITEMS, heroOf, statsOf } from '../../web/sky/echo/rules/hero.js';
import { KITS } from '../../web/sky/combat/rt_kits.js';

const DT = 1 / 60, HALFTURN = Math.PI / 2, SPRING = TRICKS.boots.power;
function world({ level = 8, foe = 8, species = 'vonkel', enemies, max = 5000, stats = {}, seed = 5 } = {}) {
  return createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, seed, floor: () => 0, stats: { level, skills: [1, 16, 38, 23], crit: 0, ...stats },
    enemies: enemies || [{ id: 'w0', species, level: foe, temper: 'calm', x: 0, y: 0, z: 2, yaw: Math.PI, ...(max && { max }) }] });
}
const run = (F, n, at = () => undefined) => { const l = []; for (let i = 0; i < n; i++) { F.step(at(i, F)); l.push(...F.events); } return l; };
const blow = (F, more = {}) => ({ kind: 'disc', x: F.player.x, y: 0, z: F.player.z, range: 3, yaw: 0, damage: 12, element: 'physical', source: F.primary, ...more });
function perfect(F) { F.step({ dodge: true, move: HALFTURN }); F.step(); assert.ok(hurt(F, blow(F))); assert.ok(F.events.some(e => e.type === 'perfect')); }
// one blow struck now; what it did and what came on the bar
function strike(F, flags = {}, power = 10) { const e = F.primary, hp = e.hp, bar = e.stagger; F.events.length = 0; hit(F, e, power, 'physical', 0, { combo: 1, ...flags }); return { cut: hp - e.hp, bar: e.stagger - bar, ev: F.events.find(v => v.type === 'hit') }; }
const plain = () => { const F = world(); F.primary.rest = 30; return F; };

test('the answer: twice as hard and thirty more weight for the bar, exactly once for every perfect dodge', () => {
  const none = strike(plain()), F = plain(), got = strike(F, { answer: true });
  assert.ok(Math.abs(got.cut / none.cut - 2) < .11, got.cut + ' / ' + none.cut); assert.equal(got.ev.answer, true);
  assert.ok(got.bar - none.bar >= ANSWERED.force * .6 - 1e-9, 'thirty of weight; the bar of an ordinary animal takes six tenths of every weight'); assert.ok(ANSWERED.power === 2 && ANSWERED.force === 30);
  // In a real fight: one perfect dodge, then striking on.
  const G = plain(); perfect(G); const hits = run(G, 150, i => ({ attack: i % 12 === 0 })).filter(v => v.type === 'hit');
  assert.ok(hits.length >= 3); assert.equal(hits.filter(v => v.answer).length, 1); assert.ok(hits[0].answer);
});

test('with the boots together never more than 2.2 times, and still more than without them', () => {
  const F = plain(), e = F.primary, with_ = worthNow(F, e, { answer: true, combo: 3 }, true, SPRING).k * SPRING, without = worthNow(F, e, { answer: true, combo: 3 }, true, 1).k;
  assert.ok(Math.abs(with_ - 2.2) < 1e-9); assert.equal(without, 2); assert.ok(!/third/.test(TRICKS.boots.text[0]) && !/三分之一/.test(TRICKS.boots.text[1]));
});

test('dodging without looking: the second dodge after one that dodged nothing saves you, but its answer is an ordinary blow', () => {
  const F = plain(); F.step({ dodge: true, move: HALFTURN }); run(F, 40); F.hero.dodgeCd = 0; F.step({ dodge: true, move: -HALFTURN }); assert.equal(F.hero.hasty, true);
  assert.equal(worthNow(F, F.primary, { answer: true, combo: 1 }, false, 1).k, 1);
  const G = plain(); perfect(G); run(G, 40); G.hero.dodgeCd = 0; G.step({ dodge: true, move: -HALFTURN }); assert.equal(G.hero.hasty, false, 'after one that did dodge something it counts');
});

test('open after a whole string that missed: every blow counts for more; armour in a heavy wind-up; magic comes through', () => {
  const none = strike(plain()), F = plain(); Object.assign(F.primary, { open: 1, soft: true }); const open = strike(F);
  assert.ok(open.ev.open && open.cut > none.cut * (OPENING.power - .12) && open.bar > none.bar * 2);
  const G = plain(), e = G.primary; e.string = {}; e.cue = { t: .1, duration: .8, light: false, marks: [] }; assert.ok(armoured(e));
  const hard = strike(G); assert.ok(hard.ev.armour && hard.ev.braced && hard.cut <= none.cut * (ARMOUR.power + .11));
  assert.equal(worthNow(G, e, { combo: 0 }, false, 1).kind, ''); assert.equal(worthNow(G, e, { combo: 3 }, true, 1).kind, '', 'the heavy third one does not bounce');
  e.cue.light = true; assert.ok(!armoured(e)); assert.ok(TORN > 0);
  for (const more of [{ boss: 'nian' }, { helper: true }, { drill: ['nip'] }]) assert.ok(!armoured({ ...e, cue: { ...e.cue, light: false }, ...more }));
});

test('half way it changes once, loudly, not for the first animals, not in a group, never with shorter signs', () => {
  assert.deepEqual(Object.keys(MOODS).sort(), Object.keys(KITS).sort());
  for (const species of Object.keys(KITS)) {
    const F = world({ species, foe: 8, max: 4000, stats: { hp: 1e6 } }), e = F.primary; run(F, 60); assert.ok(!e.mood); e.hp = 1900;
    const l = run(F, 900).filter(v => v.type === 'mood'); assert.equal(l.length, 1, species); assert.equal(l[0].mood, MOODS[species]); assert.ok(e.mood && MOOD[e.mood]); assert.ok(l[0].time >= .5);
  }
  const low = world({ foe: HALF.level - 1, stats: { hp: 1e6 } }); low.primary.hp = 1000; assert.ok(!run(low, 900).some(v => v.type === 'mood'));
  const pack = world({ enemies: ['bambas', 'kwaki', 'lotil'].map((species, i) => ({ id: 'w' + i, species, level: 8, pack: 3, temper: 'calm', x: i * 2 - 2, y: 0, z: 4, yaw: Math.PI, max: 3000 })), stats: { hp: 1e6 } });
  for (const e of pack.enemies) e.hp = 900; assert.ok(!run(pack, 900).some(v => v.type === 'mood'));
});

test('a stronger animal hits harder, a beginner notices nothing of it, giants have their own measure', () => {
  const at = (mine, foe, more = {}) => weightOf({ stats: { level: mine }, hero: { hp: 1, max: 1 }, enemies: [{ hp: 1, max: 1 }] }, { level: foe, ...more });
  assert.equal(at(1, 1), 1); assert.equal(at(1, 2), 1); assert.ok(at(3, 3) < 1.4); assert.ok(at(8, 8) > 1.5 && at(8, 8) < 3.4); assert.ok(at(8, 11) > at(8, 8) && at(8, 40) > 3); assert.ok(at(20, 20) > 1.3 && at(35, 35) > 1.8 && at(35, 35) < 6); // harder since 25-12-2026, and again 26-12 (rt_keen.js), the owner's wish
  assert.ok(at(35, 35, { pack: 2 }) < at(35, 35), 'one of two hits less hard'); assert.ok(.74 * at(35, 35, { pack: 3 }) < at(35, 35), 'and one of three as well, with its share (PACK in rt_threats.js); since SWARM its blow is no longer softened on top'); assert.equal(at(20, 20, { life: 1 }), at(20, 20, { life: 1, level: 20 })); assert.ok(at(20, 20, { life: 1 }) < at(20, 20), 'Lantern Deep has its own measure');
  for (const boss of Object.keys(HARDER.giant)) { const k = HARDER.giant[boss];
    if (!Array.isArray(k)) { assert.equal(at(40, 40, { boss }), k); assert.ok(at(8, 40, { boss }) > k && at(60, 40, { boss }) < k, 'GAP: with your level'); assert.ok(k > 1 && k <= 1.7); continue; }
    assert.equal(k.length, 3); k.forEach((v, i) => { assert.equal(at(40, 40, { boss, phase: i + 1 }), v); assert.ok(v > (k[i - 1] || (MOST[boss] ? .15 : 1)) && v <= (MOST[boss] ? 9.5 : 5.5), /* a giant whose blows are capped (MOST) may teach mildly and press harder at the end; giants-target.test.mjs keeps the whole fight in its target */ `${boss}: each act asks more than the one before`); }); } // 26-12-2026, the owner's wish: giants in three acts
});

test('things of a high grade: nothing lost against the lower one of its kind, and a whole set of the highest strikes harder than the middle one', () => {
  const set = g => ({ weapon: 'sword' + g, ...Object.fromEntries(['offhand', 'helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact'].map(k => [k, k + g])) }), of = g => statsOf({ ...heroOf({}), level: 25, gear: set(g) });
  const s = [3, 4, 5, 6].map(of), force = q => q.attack * q.cut * (1 + q.crit * (q.critDamage - 1)) /* what one plain strike does */; assert.ok(force(s[3]) > force(s[0]) && force(s[3]) > force(s[2]) && force(s[2]) > force(s[1])); assert.ok(s[3].hp > s[0].hp); assert.ok(s[2].cut > s[1].cut && s[3].cut > s[2].cut, 'FORCE: the two highest grades give back a part of a plain cut');
  for (const id of ['staff6', 'book6', 'bow6', 'infernal']) assert.ok((ITEMS[id].stats.attack || 0) < .3, id + ': already the fastest');
});

// Scripted players, not people: they show the order, not how it feels.
function play(species, level, foe, seed, reads) {
  const p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, F = createCombat({ player: p, stats: { ...statsOf({ ...heroOf({}), level }), skills: [1, 16, 38, 23] }, seed, floor: () => 0,
    enemies: [{ id: 'w0', species, level: foe, temper: 'calm', x: 0, y: 0, z: 4, yaw: Math.PI }] });
  let lost = 0, k = 0; const seen = new Set(), log = [];
  while (!F.result && F.frame < 5400) {
    const e = F.primary, d = Math.hypot(e.x - p.x, e.z - p.z), I = {}; p.yaw = Math.atan2(e.x - p.x, e.z - p.z);
    if (d > 2.1 && !F.hero.dodge) { p.x += Math.sin(p.yaw) * 7 * DT; p.z += Math.cos(p.yaw) * 7 * DT; }
    if (reads) for (const w of F.warnings) if (!seen.has(w) && w.source.cue && w.at - w.source.cue.t < .1) { seen.add(w); if (++k % 5) { I.dodge = true; I.move = p.yaw + HALFTURN; } }
    if (!I.dodge && F.frame % 17 === 0 && d < 3.6) I.attack = true;
    F.step(I); for (const v of F.events) if (v.type === 'hurt') lost += v.amount;
  }
  log.push(F.frame, F.result, F.hero.hp, F.primary.hp, p.x, p.z); return { win: F.result === 'win', t: F.frame / 60, lost: lost / F.hero.max, log };
}
const mean = l => l.reduce((a, b) => a + b, 0) / l.length;
test('reading pays: whoever answers is clearly faster and loses about half or less; whoever only strikes wins as a beginner, and later no longer always', () => {
  for (const level of [1, 8, 20]) {
    const all = reads => Object.keys(KITS).filter(k => !isFoe(k) /* THE HERD never comes alone and not below level 37: mooguard.test.mjs, horned-gate.test.mjs */).flatMap(s => [1, 2, 3, 4, 5, 6].map(seed => play(s, level, level, seed, reads))) /* 28-12: six fights with each instead of two, two said too little */, stand = all(false), read = all(true), say = JSON.stringify([level, mean(stand.map(r => r.t)), mean(read.map(r => r.t)), mean(stand.map(r => r.lost)), mean(read.map(r => r.lost))]);
    assert.ok((level > 1 || stand.every(r => r.win)) && read.filter(r => r.win).length >= read.length * .97, say); // the owner, 25-12 and 26-12: "way too easy"
    if (level > 1) assert.ok(stand.filter(r => r.win).length < stand.length * .9, say); else assert.ok(mean(read.map(r => r.t)) < .93 * mean(stand.map(r => r.t)), say); /* PLAIN: a fifth of the red signs, so less to answer; measured .92 */ // later it goes down before it is done
    assert.ok(mean(read.map(r => r.lost)) < (level < 20 ? .5 : .6) /* PLAIN: normal attacks reach everybody, and who only strikes cannot lose more than all he has (.996 at level 20) */ * mean(stand.map(r => r.lost)), say);
  }
});
test('the same keys give the same fight, to the last number', () => {
  for (const s of ['dakko', 'tingel', 'geodor']) assert.deepEqual(play(s, 8, 9, 3, true).log, play(s, 8, 9, 3, true).log);
});
