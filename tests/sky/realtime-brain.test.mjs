// How wild animals fight: strings of quick blows with a heavy one, never more than two at once, always a way out, never held for ever,
// and what a group does together. The numbers of whole fights are in tools/hunt-brain.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ripe } from './tools/ripe.mjs';
import { createCombat } from '../../web/sky/combat/rules.js';
import { hit } from '../../web/sky/combat/rt_hits.js';
import { AWAY, SPACE, jobs } from '../../web/sky/combat/rt_brain.js';
import { SWARM, swarm } from '../../web/sky/combat/rt_keen.js';
import { GIANTS, KITS, LIGHT } from '../../web/sky/combat/rt_kits.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { play, rulesOf, GROUPS, HABITS } from './tools/hunt-brain.mjs';

const DT = 1 / 60, turn = a => Math.atan2(Math.sin(a), Math.cos(a)), to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const saw = (F, type) => F.events.filter(e => e.type === type), R = await rulesOf();
// The animals whose blow falls in this step.
const falls = F => new Set(F.events.filter(v => (v.type === 'impact' || v.type === 'dash') && v.shape?.source?.max).map(v => v.shape.source));
const person = () => ({ x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true });
const fight = (enemies, o = {}) => createCombat({ player: person(), floor: () => 0, seed: 5, ...o, stats: { ...R.stats(8, [38, 16, 1, 8]), hp: 90000, crit: 0, ...o.stats }, enemies: enemies.map((e, i) => ({ id: 'w' + i, level: 8, temper: 'calm', x: [0, 2, -2.2, 1][i], y: 0, z: [4, 6, 5.6, 8][i], yaw: Math.PI, ...e })) });
const group = (list, o) => fight(list.map(species => ({ species, pack: list.length })), o);

test('every kind has a normal attack and at most two red abilities (a giant at least three strings), a heavy blow in it, and something to do at every distance', () => {
  const all = [...SPECIES.map(s => [s.id, KITS[s.id], 7]), ...Object.entries(GIANTS).flatMap(([id, parts]) => parts.map((p, i) => [id + i, p, 8]))];
  for (const [id, kit, whole] of all) { const reach = kit.plain ? 5 : whole; // PLAIN: further away it comes to you
    if (kit.plain) { assert.equal(kit.strings.length, 2, id); assert.ok(LIGHT[kit.plain.id] && kit.plain.beat >= 1.6 && kit.plain.beat <= 2.4, id); assert.ok(kit.strings.every(s => s.steps.length === 1 && s.steps[0].heavy && s.cool >= 8 && s.cool <= 12), id + ': one clear blow each, 8 to 12 seconds apart'); }
    else assert.ok(kit.strings.length >= 3, id); assert.ok(kit.strings.some(s => s.steps.some(b => b.heavy)), id);
    for (let d = 1; d <= reach; d += .5) assert.ok(kit.plain?.far && d <= kit.plain.reach || kit.strings.some(s => d >= s.from && d <= s.to), `${id} at ${d}`);
    for (const s of kit.strings) for (const [i, b] of s.steps.entries()) {
      assert.ok(b.heavy || LIGHT[b.id], b.id);
      if (!b.heavy) assert.ok(b.ticks >= (i ? 15 : 22), `${id} ${s.line}: a sign of ${b.ticks} ticks`); // a quarter of a second, the first one longer
      if (i) assert.ok(b.gap >= 12, `${id} ${s.line}: a pause of ${b.gap}`);
    }
  }
});

// One string from one distance, you go one way only: walking from a quarter of a second after the first sign, or one roll a blow.
function string(species, kit, s, d, way, how) {
  const boss = GIANTS[species] ? species : undefined, F = fight([{ species, boss, x: 0, z: d }]), e = F.primary, p = F.player, was = kit.strings.splice(0);
  kit.strings.push({ ...s, from: 0, to: 99 }); e.rest = 0;
  if (boss) { const i = GIANTS[species].indexOf(kit); e.hp = Math.round(e.max * [1, .6, .3][i]); e.phase = i + 1; }
  if (!boss) ripe(F); let q = null, n = 0, start = 0, rolled = null, hurts = 0;
  for (let i = 0; i < 900; i++) {
    if (e.cue && e.cue !== q) { q = e.cue; assert.ok(!q.plain, species); if (!n++) start = i; }
    const I = {};
    if (n) {
      const yaw = I.move = to(p, e) + way;
      if (how) { if (e.cue === q && rolled !== q && q.t >= q.duration - how * DT && q.t * 60 >= 12) { rolled = q; I.dodge = true; } }
      else if ((n > 1 || i - start >= 15) && !F.hero.dodge) { p.x += Math.sin(yaw) * 7 * DT; p.z += Math.cos(yaw) * 7 * DT; }
    }
    F.step(I); hurts += saw(F, 'hurt').length;
    if (n && !e.string && !e.cue) break;
  }
  kit.strings.splice(0, 9, ...was); assert.ok(n, species + ' ' + s.line + ' never came');
  return hurts;
}
test('from every string, at every distance, there is a way out: walking or rolling, one way all the time', () => {
  let cases = 0, walk = 0;
  for (const [species, kit, boss] of [...SPECIES.map(s => [s.id, KITS[s.id]]), ...Object.entries(GIANTS).flatMap(([id, parts]) => parts.map(p => [id, p, true]))])
    for (const s of [...kit.strings]) for (let d = Math.max(boss ? 2.6 : 1.2, s.from); d <= Math.min(boss ? 10 : 8, s.to) + .01; d += boss ? 2.4 : 1.6) {
      cases++; const ways = [2, 6, 4, 1, 7, 3, 5, 0].map(k => k * Math.PI / 4);
      if (ways.some(w => !string(species, kit, s, d, w, 0))) { walk++; continue; }
      assert.ok([4, 8].some(k => ways.some(w => !string(species, kit, s, d, w, k))), `${species} ${s.line} at ${d.toFixed(1)}: no way out`);
    }
  assert.ok(cases > 300 && walk / cases > .7, `${walk} of ${cases} by walking`);
});

// What a player does here: 0 stands, 1 comes near and presses, 2 runs round, 3 keeps away.
function watch(F, way, ticks, see) {
  const p = F.player;
  for (let i = 0; i < ticks && !F.result; i++) {
    const t = F.target?.hp ? F.target : F.primary, yaw = to(p, t), d = far(p, t), go = way === 1 ? d > 2 && yaw : way === 2 ? yaw + 1.4 : way === 3 ? d < 7 && yaw + Math.PI : false;
    if (go !== false) { p.x += Math.sin(go) * 5 * DT; p.z += Math.cos(go) * 5 * DT; }
    p.yaw = to(p, t); const had = new Set(F.enemies.filter(e => e.cue || e.string)); F.step({ attack: way === 1 && i % 9 === 0 }); see(F, had);
  }
}
test('never more than two of them attack at once, one of them close (SWARM: of three neighbours three, two of them close); two blows of two animals never fall together; nobody starts behind you', () => {
  const lists = [...SPECIES.map(s => [s.id, s.id]), ...Object.values(GROUPS).flat()]; let blows = 0, both = 0;
  for (const list of lists) for (let way = 0; way < 4; way++) {
    const F = list.length === 2 && list[0] === list[1] ? fight(list.map(species => ({ species })), { seed: way + 3 }) : group(list, { seed: way + 3 }); let last = null;
    const m = swarm(F, F.enemies[0]) > SWARM.at ? 1 : 0, room = SPACE * (1 - SWARM.shut * swarm(F, F.enemies[0])) * 60 - 1; // SWARM: the owner wants groups to be dangerous (26-12)
    for (const e of F.enemies) e.hp = e.max = 90000;
    watch(F, way, 1500, (F, had) => {
      const busy = F.enemies.filter(e => e.cue || e.string), name = `${list} ${way} ${F.frame}`; both += busy.length === 2;
      assert.ok(busy.length <= 2 + m, name); assert.ok(new Set(F.warnings.map(w => w.source)).size <= 2 + m, name);
      assert.ok(busy.filter(e => e.string && e.string.tag !== 'S' && e.string.from < 3.5).length <= 1 + m, name + ' two close');
      for (const e of busy) if (!had.has(e) && F.target?.hp && e !== F.target) assert.ok(Math.abs(turn(to(F.player, e) - to(F.player, F.target))) < AWAY + .35, name + ' from behind');
      // four tenths of a second between two blows; a run that has to follow you may arrive up to a fifth of a second later than thought
      for (const e of falls(F)) if (last?.e !== e || F.frame - last.at > 20) {
        blows++; if (last && last.e !== e) assert.ok(F.frame - last.at >= (last.run || F.events.some(v => v.shape?.source === e && v.shape.move === 'charge') ? Math.min(12, room) : room), `${name}: ${F.frame - last.at} ticks between two`); last = { e, at: F.frame, run: F.events.some(v => v.shape?.source === e && v.shape.move === 'charge') };
      }
    });
  }
  assert.ok(blows > 1800 /* PLAIN, 26-12: no red blow after red blow any more, was 3000 */ && both > 2000, `${blows} ${both}`);
});

test('no spell, no pair of spells and no weapon keeps an animal from acting: never seven seconds without a blow, with spells that are always ready', () => {
  const spells = [1, 8, 15, 16, 21, 23, 25, 29, 37, 38, 39, 40, 41, 42, 43, 45]; let worst = 0, by = '';
  for (const species of ['vonkel', 'inkra', 'bambas', 'tingel', 'geodor', 'oeli']) for (let a = 0; a < spells.length; a++) for (const b of [spells[a], ...spells.slice(a + 1)]) {
    const F = fight([{ species, z: 2 }], { seed: a + 1, stats: { skills: [a, b].map(k => spells[k] ?? k).concat([1, 8]) } }), e = F.primary, set = [spells[a], b]; e.hp = e.max = 9e6; let rest = 0, n = 0;
    for (let i = 0; i < 1200 && !F.result; i++) {
      for (const id of F.stats.skills) F.hero.charge[id] = 400; F.player.yaw = to(F.player, e); if (far(F.player, e) > 2) { F.player.x += Math.sin(F.player.yaw) * 6 * DT; F.player.z += Math.cos(F.player.yaw) * 6 * DT; }
      const k = i % 24 === 0 && !F.hero.action ? set[n++ % 2] : 0;
      F.step(k ? { skill: k, held: k } : { attack: i % 9 === 0, held: F.hero.action?.skill || 0 });
      rest++; if (falls(F).has(e)) rest = 0;
      if (rest > worst) { worst = rest; by = `${species} ${set}`; }
    }
  }
  assert.ok(worst <= 420, `${worst} ticks: ${by}`);
});

test('a group: one stands close, at most one helps, the strongest leads; only when all are down it is won', () => {
  const list = jobs([{ species: 'oeli', level: 5 }, { species: 'lotil', level: 9 }, { species: 'dakko', level: 5 }, { species: 'vonkel', level: 5 }]);
  assert.deepEqual(list.map(e => e.job), ['help', 'far', 'close', 'ring']); assert.deepEqual(list.map(e => e.leads), [false, true, false, false]); assert.ok(list.every(e => e.pack === 4));
  assert.ok(jobs([{ species: 'vonkel' }, { species: 'dakko' }]).every(e => !e.leads), 'two have no leader');
  const F = group(['dakko', 'vonkel', 'tingel']), [a, b, c] = F.enemies, from = F.player, strong = { from, heavy: true };
  F.hero.hp = 100; F.events.length = 0; a.hp = 1; hit(F, a, 9, 'fire', 38, strong); let [end] = saw(F, 'death');
  assert.equal(F.result, null); assert.equal(F.primary, b); assert.equal(end.last, false); assert.ok(F.hero.hp > 100); assert.equal(saw(F, 'heal')[0].gift, a);
  b.hp = 1; hit(F, b, 9, 'fire', 38, strong); assert.equal(F.primary, c); F.events.length = 0; c.hp = 1; hit(F, c, 9, 'ice', 39, strong); [end] = saw(F, 'death');
  assert.equal(F.result, 'win'); assert.equal(end.last, true); assert.equal(end.element, 'ice'); assert.equal(end.skill, 39); assert.equal(end.heavy, true);
  assert.ok(Math.abs(turn(end.yaw - to(from, c))) < 1e-9); assert.ok(end.force > 0 && end.force <= 1);
});

test('one with its Echo: the first one ends it, and looks aside when the Echo falls', () => {
  const F = fight([{ species: 'vonkel' }, { species: 'vonkel', id: 'echo' }]); F.enemies[1].hp = 1; hit(F, F.enemies[1], 9, 'fire', 0, { from: F.player }); assert.equal(F.result, null); assert.ok(F.primary.glance);
  F.primary.hp = 1; hit(F, F.primary, 9, 'fire', 0, { from: F.player }); assert.equal(F.result, 'win');
});

test('the leader calls once at half its life, who helps gives a little back, a strong cut stops it', () => {
  const calls = cut => {
    const F = group(['dakko', 'vonkel', 'oeli']), lead = F.enemies.find(e => e.leads); let n = 0, done = 0, stopped = 0; lead.hp = lead.max * .4;
    for (let i = 0; i < 900; i++) { F.step({}); for (const v of saw(F, 'call')) if (v.from === lead) { n++; if (cut) { hit(F, lead, 1, 'physical', 0, { combo: 3, heavy: true, from: F.player }); stopped += saw(F, 'interrupt').length; } } done += saw(F, 'mend').filter(v => v.from === lead).length; }
    return [n, done, stopped];
  };
  assert.deepEqual(calls(false), [1, 1, 0]); assert.deepEqual(calls(true), [1, 0, 1]);
  const F = group(['dakko', 'oeli']), [a, help] = F.enemies; a.hp = Math.round(a.max * .5); const was = a.hp; let sign = 0;
  for (let i = 0; i < 1500 && a.hp === was; i++) { F.step({}); if (help.mend > 0) sign++; }
  assert.ok(sign >= 47, 'a sign of 48 ticks'); assert.equal(a.hp, was + Math.round(a.max * .06)); assert.ok(a.spur > 0);
});

test('walking away ends it: 16 metres for a second and a half, or 22 at once; a giant at 24', () => {
  const after = (d, boss) => { const F = fight([{ species: boss || 'vonkel', boss }]); let n = 0; for (; n < 200 && !F.result; n++) { F.player.z = F.primary.z - d; F.step({}); } return [F.result, n]; };
  assert.deepEqual(after(15), [null, 200]); const [how, n] = after(17); assert.equal(how, 'escape'); assert.ok(n >= 88 && n <= 93, String(n)); assert.deepEqual(after(23), ['escape', 1]);
  assert.deepEqual(after(23, 'nian'), [null, 200]); assert.deepEqual(after(25, 'nian'), ['escape', 1]);
  // a wall without an end between you: nobody runs along it for two minutes
  const F = fight([{ species: 'vonkel', z: 5 }], { visible: (a, b) => (a.z - 2) * (b.z - 2) > 0 }); let n2 = 0; for (; n2 < 1200 && !F.result; n2++) F.step({}); assert.equal(F.result, 'escape'); assert.ok(n2 > 530 && n2 < 590, String(n2)); // SPEED: nine seconds
});

test('who was hit first without looking needs a moment; a practice figure never moves; one on your side is left alone', () => {
  const first = o => { const F = fight([{ species: 'vonkel', z: 2, ...o }]); let n = 0; while (!F.primary.cue && n < 600) { F.step({}); n++; } return n; };
  assert.ok(first({ startled: true }) >= first({}) + 15); assert.equal(first({ dummy: true }), 600);
  const F = fight([{ species: 'vonkel' }, { species: 'dakko', id: 'echo' }]); F.enemies[1].side = 'friend'; for (let i = 0; i < 900; i++) { F.step({}); assert.ok(!F.enemies[1].cue); }
});

test('whole fights: the same start gives the same end; at least five blows; two at once at the most; a first hero wins in the meadow', () => {
  const l = []; let won = 0; // KEEN: this player never dodges, so since 26-12 it no longer wins them all
  for (const { id } of SPECIES) { const a = play(R, [id, id], 2), b = play(R, [id, id], 2); assert.deepEqual(a.end, b.end, id); assert.equal(a.t, b.t); l.push(a); }
  for (const list of Object.values(GROUPS).flat()) { const a = play(R, list, 3, { group: true }), b = play(R, list, 3, { group: true }); assert.deepEqual(a.end, b.end); assert.ok(a.most <= 3) /* SWARM */; won += a.result === 'win'; }
  assert.ok(won >= 8, won + ' of 10 groups');
  assert.ok(l.every(r => r.most <= 2 && r.blows >= 4 && r.strings <= r.blows / 2) && l.filter(r => r.strings >= 1).length >= 15 /* PLAIN: normal attacks, and now and then a red one */, JSON.stringify(l.map(r => [r.blows, r.strings]))); assert.ok(l.every(r => r.top <= .28) && l.filter(r => r.top <= .25).length >= 19 /* one critical hit into the opening after a red blow: .268 */, 'one spell ' + l.map(r => r.top.toFixed(3)));
  const t = l.map(r => r.t).sort((a, b) => a - b)[9]; assert.ok(t >= 10 && t <= 18, String(t));
  const start = SPECIES.map(s => play(R, [s.id], 4, HABITS['only presses, 1 v 2'])); assert.ok(start.filter(r => r.result === 'win').length >= 17);
});

test('the copy on the server plays the same fight: random buttons against pairs, groups and giants, every step compared', async () => {
  const server = await import('../../supabase/functions/echo/sky/combat/rules.js');
  let s = 77, steps = 0; const rand = () => (s = s * 16807 % 2147483647) / 2147483647, ids = [1, 8, 15, 16, 21, 23, 25, 29, 37, 38, 39, 40, 41, 42, 43, 45, 46];
  const state = F => JSON.stringify([F.result, F.hero.hp, F.hero.charge, F.warnings.length, F.fields.length, F.events.map(v => v.type), F.enemies.map(e => [e.x, e.y, e.z, e.yaw, e.hp, e.rest, e.stun, e.cue?.id, e.cue?.t, e.beat, e.job])]);
  for (let n = 0; n < 45; n++) {
    const boss = n % 5 === 4 ? Object.keys(GIANTS)[Math.floor(rand() * 5)] : null, count = boss ? 1 : 1 + Math.floor(rand() * 4), real = count > 2 || rand() < .5, level = 1 + Math.floor(rand() * 28);
    const list = Array.from({ length: count }, (_, i) => ({ id: 'w' + i, species: boss || SPECIES[Math.floor(rand() * SPECIES.length)].id, boss: boss || undefined, level, temper: ['calm', 'brave', 'shy'][n % 3], x: [0, 2, -2.2, 1][i], y: 0, z: [4, 6, 5.6, 8][i], yaw: Math.PI, ...(real && !boss ? { pack: count, startled: n % 7 === 0 } : {}) }));
    const skills = ids.slice().sort(() => rand() - .5).slice(0, 3), seed = Math.floor(rand() * 1e9), stats = R.stats(level, skills);
    const wall = (a, b) => n % 4 !== 1 || (a.z - 2.5) * (b.z - 2.5) > 0 || Math.abs(a.x) > 1.5, make = f => f({ player: person(), floor: (x, z) => n % 4 === 2 && Math.abs(x) > 7 ? NaN : 0, visible: wall, seed, stats: { ...stats, skills }, enemies: structuredClone(list), companions: n % 2 ? [{ id: 'a', species: 'porsela', family: 'tide', level: 5 }, { id: 'b', species: 'vonkel', family: 'ember', level: 5 }] : [] });
    const A = make(createCombat), B = make(server.createCombat); let way = 0, held = 0, till = 0;
    for (let i = 0; i < 2400 && !A.result; i++) {
      if (rand() < .03) way = rand() * 6.283; if (rand() < .02) { held = skills[Math.floor(rand() * 3)]; till = i + 60 * rand(); }
      const go = rand() < .7, I = { attack: rand() < .1, dodge: rand() < .02, move: way, held: i < till ? held : 0, skill: rand() < .03 ? skills[Math.floor(rand() * 3)] : 0, up: rand() < .004, aim: rand() < .1 ? way : undefined, cycle: rand() < .005 };
      for (const F of [A, B]) { if (go && !F.hero.dodge) { F.player.x += Math.sin(way) * 5 * DT; F.player.z += Math.cos(way) * 5 * DT; } F.player.yaw = to(F.player, F.primary); F.step({ ...I }); }
      steps++; assert.equal(state(A), state(B), `${list.map(e => e.species)} ${seed} step ${i}`);
    }
  }
  assert.ok(steps > 25000, String(steps));
});

test('a phone whose sine has another last digit still plays the same fight, also when an animal lands exactly on you', () => {
  const real = {}, b = new Float64Array(1), u = new BigInt64Array(b.buffer); let k = 5, on = false; const die = () => (k = k * 16807 % 2147483647) / 2147483647;
  for (const f of ['sin', 'cos', 'atan2', 'hypot']) { real[f] = Math[f]; Math[f] = (...a) => { const v = real[f](...a); if (!on || !v || die() < .6) return v; b[0] = v; u[0] += die() < .5 ? 1n : -1n; return b[0]; }; }
  try {
    for (let n = 0; n < 60; n++) {
      const list = Array.from({ length: 1 + n % 3 }, (_, i) => ({ species: SPECIES[(n * 5 + i * 7) % 19].id, x: [0, 2, -2.2][i], z: [4, 6, 5.6][i], ...(n % 3 && n % 2 ? { pack: 1 + n % 3 } : {}) }));
      const A = fight(structuredClone(list), { seed: n + 9 }), B = fight(structuredClone(list), { seed: n + 9 });
      for (let i = 0; i < 1500; i++) {
        for (const F of [A, B]) { on = F === A; if (n % 4 === 1 && i % 200 < 80) { F.player.x += real.sin(i) * .08; F.player.z += real.cos(i) * .08; /* where you walk is written down in the fight: the same for both */ } F.step({ attack: n % 2 && i % 25 === 0, dodge: n % 4 === 1 && i % 90 === 0, move: i }); on = false; }
        for (const [j, e] of A.enemies.entries()) assert.ok(e.x === B.enemies[j].x && e.z === B.enemies[j].z && e.hp === B.enemies[j].hp && A.hero.hp === B.hero.hp, `${list.map(q => q.species)} fight ${n} step ${i}`);
      }
    }
  } finally { Object.assign(Math, real); }
});
