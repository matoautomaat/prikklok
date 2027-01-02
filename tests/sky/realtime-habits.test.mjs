// The one habit of every kind, what they notice of how you play, and how they move. Scripted players on a flat floor, not people.
// The numbers behind it: node tests/sky/tools/hunt-habits.mjs kinds | tell | ways | list <kind>
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { HABITS, PHASES, STRINGS, REACT, FAST } from '../../web/sky/combat/rt_habits.js';
import { GIANTS, KITS } from '../../web/sky/combat/rt_kits.js';
import { wide } from '../../web/sky/combat/rt_walk.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { rulesOf, GROUPS } from './tools/hunt-brain.mjs';
import { watch, shape } from './tools/hunt-habits.mjs';
import { FOE_KINDS } from '../../web/sky/echo/rules/giants.js';

const FOES = FOE_KINDS.map(k => k.id), DT = 1 / 60, R = await rulesOf(), ids = SPECIES.map(s => s.id), to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const person = (o = {}) => ({ x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true, ...o });
const fight = (enemies, o = {}) => createCombat({ player: person(), floor: () => 0, seed: 5, ...o, stats: { ...R.stats(8, [38, 16, 1, 8]), hp: 90000, crit: 0 }, enemies: enemies.map((e, i) => ({ id: 'w' + i, level: 8, temper: 'calm', x: [0, 2, -2.2, 1][i], y: 0, z: [4, 6, 5.6, 8][i], yaw: Math.PI, ...e })) });
const falls = v => (v.type === 'impact' || v.type === 'dash') && v.shape?.source;

test('every kind shows its own habit within half a minute, and nobody else has that one', () => {
  const all = [...ids, ...FOES]; // only to fight: not in the list of kinds you can befriend
  assert.deepEqual(Object.keys(HABITS).sort(), [...all].sort()); assert.equal(new Set(all.map(s => HABITS[s].id)).size, all.length);
  for (const s of all) {
    const l = [1, 2, 3].map(k => watch(R, s, 'cut', k, { ticks: 1800 }));
    assert.ok(l.filter(r => r.habits[HABITS[s].id] >= 1).length >= 2, /* REACH: you stay close, so once in a while (bambas 1 of 16) it does not get to it */ `${s}: ${JSON.stringify(l.map(r => r.habits))}`);
    for (const r of l) for (const v of r.events) if (v[1] === 'habit') assert.ok([HABITS[s].id, 'through', 'cut', 'empty', 'tired'].includes(v[2]), s + ' ' + v[2]);
  }
});
test('a blow that never comes: only after you have seen the real first blow of its kind', () => {
  for (const s of [...ids, ...FOES]) assert.equal(!!HABITS[s].trick, ['inkra', 'snippo'].includes(s), s);
  for (const s of ['inkra', 'snippo']) for (let seed = 1; seed <= 6; seed++) {
    const F = fight([{ species: s }], { seed }), e = F.primary, p = F.player; let first = null, real = false; const own = KITS[s].strings.find(q => q.tag === 'H').steps.at(-1).id;
    for (let i = 0; i < 2400 && !first; i++) {
      const d = far(p, e); F.step({ attack: i % 24 === 0 && d < 2.6, aim: to(p, e) }); if (F.hero.hp > 0) F.hero.hp = F.hero.max; e.hp = e.max; real ||= e.cue?.id === own;
      if (F.events.some(v => v.type === 'habit' && v.id === HABITS[s].id)) first = { real };
    }
    assert.ok(first, s + ' never did it'); assert.ok(first.real, `${s} ${seed}: before its own blow`);
  }
});
test('a giant fights each part of its fight in another way', () => {
  for (const id in PHASES) {
    assert.equal(new Set(PHASES[id].map(h => h.id)).size, 3); assert.equal(new Set(GIANTS[id].map(p => p.keep + ' ' + p.gait)).size, 3, id);
    const v = [1, 2, 3].map(part => { const l = [2, 3, 4].map(seed => watch(R, id, 'cut', seed, { boss: id, part, ticks: 3000 })); assert.ok(l.some(r => r.habits[PHASES[id][part - 1].id] >= 1), id + part); return shape(l[0]); }); // RHYTHM: longer rests, so in one short fight it may not come
    for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) assert.ok(v[a].some((x, j) => Math.abs(x - v[b][j]) > .25 * Math.max(Math.abs(x), Math.abs(v[b][j]), .4)), `${id} ${a + 1} and ${b + 1} look alike`);
  }
});

// The string of a habit, with you going one way only: walking from a quarter of a second after the first sign, or one roll a blow.
function after(species, part, s, d, way, how) {
  const boss = part ? species : undefined, F = fight([{ species, boss, x: 0, z: d }]), e = F.primary, p = F.player;
  if (boss) { e.hp = Math.round(e.max * [1, .6, .3][part - 1]); e.phase = part; }
  e.rest = 0; e.next = { ...s, from: 0, to: 99 }; e.nextTill = 9; let q = null, n = 0, start = 0, rolled = null, hurts = 0;
  for (let i = 0; i < 900; i++) {
    if (e.cue && e.cue !== q) { q = e.cue; if (!n++) { start = i; assert.equal(e.string.line, s.line, species); } }
    const I = {};
    if (n) {
      const yaw = I.move = to(p, e) + way;
      if (how) { if (e.cue === q && rolled !== q && q.t >= q.duration - how * DT && q.t * 60 >= 12) { rolled = q; I.dodge = true; } }
      else if ((n > 1 || i - start >= 15) && !F.hero.dodge) { p.x += Math.sin(yaw) * 7 * DT; p.z += Math.cos(yaw) * 7 * DT; }
    }
    F.step(I); hurts += F.events.filter(v => v.type === 'hurt').length;
    if (n && !e.string && !e.cue) break;
  }
  assert.ok(n, species + ' ' + s.line + ' never came'); return hurts;
}
test('from every string that follows a habit there is a way out: walking or rolling, one way all the time', () => {
  assert.ok(STRINGS.some(q => q[2]) && STRINGS.some(q => !q[2]));
  for (const [id, s, part] of STRINGS) {
    if (!part) { // PLAIN: an ordinary monster strikes normally after its habit, never red, and then stands open as long as before
      const F = fight([{ species: id, x: 0, z: 2.2 }]), e = F.primary; F.t = .01; e.rest = 0; e.next = s; e.nextTill = 9; let q = null; for (let i = 0; i < 400 && !(q && !e.cue); i++) { F.step({}); if (e.cue) { q ||= e.cue; assert.ok(e.cue.plain && !F.warnings.length, id); } }
      assert.ok(q, id + ' never came'); assert.ok(e.open >= s.open * DT - .05 && e.open > .3, `${id}: open ${e.open}`); continue;
    }
    for (const [i, b] of s.steps.entries()) if (!b.heavy) assert.ok(b.ticks >= (i ? 15 : 28), `${id} ${s.line}: ${b.ticks} ticks`);
    for (const d of part ? [3, 5.4, 8] : [1.6, 3.2, 5]) {
      if (d > s.to) continue; const ways = [2, 6, 4, 1, 7, 3, 5, 0].map(k => k * Math.PI / 4);
      assert.ok([0, 4, 8].some(how => ways.some(w => !after(id, part, s, d, w, how))), `${id} ${s.line} at ${d}: no way out`);
    }
  }
});
test('a habit never hurts, and after it there is always a sign of a quarter of a second before anything falls', () => {
  for (const [id, part] of [...ids.map(s => [s, 0]), ...Object.keys(PHASES).flatMap(b => [1, 2, 3].map(p => [b, p]))]) {
    let sign = -99, first = false;
    watch(R, id, 'cut', 3, { boss: part ? id : undefined, part: part || 1, see: (F, e, i) => {
      for (const v of F.events) { if (v.type === 'habit' && e.habit && !e.habit.part.open) first = true; if (v.type === 'warn' && v.from === e && first) { sign = i; first = false; } if (falls(v) === e) { assert.ok(!e.habit || e.habit.part.open, id + ' strikes in its habit'); assert.ok(!first && i - sign >= 15, `${id}: ${i - sign} ticks`); } }
    } });
  }
});

test('who strikes without stopping is answered, by every kind, and never within a quarter of a second', () => {
  for (const s of ids) {
    let hot = 0, seen = 0, early = 0;
    for (const k of [1, 2, 3]) { hot = 0; watch(R, s, 'hammer', k, { see: (F, e) => {
      const was = hot; hot = F.read.press > 2.5 ? hot + 1 : 0;
      for (const v of F.events) if (v.type === 'spring' && v.to === e || v.type === 'habit' && (v.id === 'through' && v.k === 'brace' || HABITS[s].when && v.id === HABITS[s].id && v.n < 2 && e.habit?.i === 0)) { seen++; if (v.id === 'through' || v.type === 'spring') early += was < REACT * 60 - 1; }
    } }); }
    assert.ok(seen, s + ' takes it all'); assert.equal(early, 0, s);
  }
});
test('who only runs away is cut off by the quick ones, without a blow; who keeps running straight always gets away', () => {
  let cut = 0, front = 0;
  for (const s of ids) for (const k of [1, 2]) {
    const a = watch(R, s, 'straight', k); assert.equal(a.F.result, 'escape', s);
    const b = watch(R, s, 'circle', k); cut += (a.habits.cut || 0) + (b.habits.cut || 0); front += a.front + b.front;
    if (KITS[s].gait < FAST) assert.ok(!a.habits.cut && !b.habits.cut, s + ' is too slow for that');
  }
  assert.ok(cut >= 10 && front >= cut * .7, `${front} of ${cut} in front`);
});
test('a used-up dodge is never punished: no new string falls on you before you can roll again', () => {
  let strings = 0;
  for (const s of ids) for (const k of [1, 2]) { let was = null, sign = null; watch(R, s, 'roll', k, { see: (F, e, i) => {
    if (e.string && e.string !== was) { sign = { at: i, ready: i + F.hero.dodgeCd * 60 }; strings++; } was = e.string;
    for (const v of F.events) if (falls(v) === e && sign && v.type === 'impact') { assert.ok(i >= sign.ready - 5, `${s}: ${Math.round(sign.ready - i)} ticks too soon`); sign = null; }
  } }); }
  assert.ok(strings > 60, String(strings));
});

// The ground: a yard with walls round it and four trees.
const yard = (x, z, by = 0) => Math.abs(x) > 7 + by || Math.abs(z) > 7 + by || [[2.4, 2.4], [-2.4, 2.4], [2.4, -2.4], [-2.4, -2.4]].some(([a, b]) => Math.hypot(x - a, z - b) < .7 - by) ? NaN : 0;
test('round trees, along walls and out of corners: they stay on the ground, do not slide or jump, and always find you again', () => {
  for (const s of ids) for (const [x, z] of [[6.3, 6.3], [0, 0]]) {
    const F = fight([{ species: s, x: -5, z: -5 }], { floor: (x, z) => yard(x, z), player: person({ x, z }) }), e = F.primary, p = F.player; let near = 99, lost = 0, long = 0;
    for (let i = 0; i < 1500; i++) {
      const was = { x: e.x, z: e.z }, blow = e.cue; p.yaw = to(p, e); F.step({}); const n = far(was, e);
      assert.equal(yard(e.x, e.z, .01), 0, s + ' in a wall'); if (!blow && !e.cue && !e.string && !e.skid) assert.ok(n < 20 * DT, `${s} jumps ${n.toFixed(2)} m`);
      near = Math.min(near, far(p, e)); if (e.cue || e.habit) lost = 0; else long = Math.max(long, ++lost);
    }
    assert.ok(near < (KITS[s].plain.far ? KITS[s].keep + .6 : 5.5) /* PLAIN: who shoots stays at its own distance */, `${s} never comes: ${near.toFixed(1)}`); assert.ok(long < 480, `${s} gives up for ${long} ticks`);
  }
});
test('nobody stands inside another one or inside you for long', () => {
  for (const list of [...Object.values(GROUPS).flat(), ['mosso', 'mosso'], ['geodor', 'geodor', 'geodor']]) {
    const F = fight(list.map(species => ({ species, pack: list.length }))), p = F.player; let bad = 0, inside = 0, worst = 0;
    for (let i = 0; i < 1800; i++) {
      const t = F.target?.hp ? F.target : F.primary, d = far(p, t); p.yaw = to(p, t); if (d > 1.8) { p.x += Math.sin(p.yaw) * 5 * DT; p.z += Math.cos(p.yaw) * 5 * DT; }
      F.step({ attack: i % 30 === 0 });
      const live = F.enemies.filter(e => e.hp > 0); let now = false;
      live.forEach((a, j) => { live.slice(j + 1).forEach(b => { if (far(a, b) < (wide(a) + wide(b)) * .75) now = true; }); if (far(a, p) < wide(a) * .6) inside++; });
      bad = now ? bad + 1 : 0; worst = Math.max(worst, bad);
    }
    assert.ok(worst < 45, `${list}: ${worst} ticks in each other`); assert.ok(inside < 90, `${list}: ${inside} ticks inside you`);
  }
});
test('it sets off and stops like something with weight: no more than a small step faster or slower in one tick while it walks', () => {
  for (const s of ids) { let v = null, bad = 0, n = 0; const was = {};
    watch(R, s, 'wait', 2, { see: (F, e) => { const now = was.x === undefined ? 0 : Math.hypot(e.x - was.x, e.z - was.z) / DT; was.x = e.x; was.z = e.z; const walking = !e.cue && !e.string && !e.habit && !e.skid && !(e.leap > 0) && !(e.open > 0);
      if (walking && v !== null) { n++; if (now - v > .6) bad++; } v = walking ? now : null; } });
    assert.ok(n > 60 && bad / n < .02, `${s}: ${bad} of ${n}`); }
});
