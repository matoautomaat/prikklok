// A WEAPON GIVES ONLY A SMALL STUN (the owner, 28-12-2026). rt_flinch.js: a short flinch, seconds apart, not a whole group at once, and never a boss or a Mooguard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { FLINCH, flinch } from '../../web/sky/combat/rt_flinch.js';
import { hit, splashFrost } from '../../web/sky/combat/rt_hits.js';
import { DT } from '../../web/sky/combat/rt_space.js';
import { GIFTS } from '../../web/sky/echo/rules/wicks_gifts.js';

const field = (species, n = 1, o = {}) => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: (x, z) => Math.abs(x) < 25 && Math.abs(z) < 25 ? 0 : NaN, seed: 3,
  enemies: Array.from({ length: n }, (_, i) => ({ id: 'e' + i, species, level: 20, x: i * 1.6 - (n - 1) * .8, y: 0, z: 2.4, yaw: Math.PI, pack: n, ...(o.boss && { boss: species }) })), stats: { hp: 9000, level: 20, attack: 1, crit: .5, skills: [], ...o.stats } });
// Every stun there is in so many seconds, while blow() does its worst each step.
function watch(F, seconds, blow) {
  const all = F.enemies.map(() => []), was = F.enemies.map(() => 0); let most = 0;
  for (let i = 0; i < seconds / DT; i++) {
    F.hero.hp = F.hero.max; for (const e of F.enemies) e.hp = e.max; blow(F, i); F.step({ attack: i % 12 === 0 });
    let now = 0; F.enemies.forEach((e, k) => { if (e.stun > 0) { now++; if (!was[k]) all[k].push({ from: F.t, time: 0 }); all[k].at(-1).time += DT; } was[k] = e.stun > 0; }); most = Math.max(most, now);
  }
  return { all, most };
}
const worst = (F, i) => { for (const e of F.enemies) { hit(F, e, 1, 'lightning', 0, { heavy: true, stun: .28 }); if (i % 20 === 0) splashFrost(F, e, 1); flinch(F, e, 2); } };
function small({ all }, tag) {
  for (const l of all) l.forEach((s, i) => { assert.ok(s.time <= FLINCH.time + 2 * DT, `${tag}: ${s.time}`); if (i) assert.ok(s.from - l[i - 1].from >= FLINCH.again, `${tag}: again after ${s.from - l[i - 1].from}`); });
}
test('one of them: short, and seconds apart, however hard and often you hit', () => {
  assert.ok(FLINCH.time <= .35 && FLINCH.again >= 4);
  for (const id of ['vonkel', 'bambas', 'porsela', 'lotil']) { const F = field(id), w = watch(F, 14, worst); small(w, id); assert.ok(w.all[0].length >= 2, id + ' does flinch'); }
});
test('a group: never all of them at once', () => {
  for (const n of [3, 5, 6]) { const F = field('vonkel', n), w = watch(F, 14, worst); small(w, 'group of ' + n); assert.ok(w.most <= Math.max(1, Math.floor(n / 3)), `${w.most} of ${n}`); assert.ok(w.most > 0); }
});
test('a boss and a Mooguard: not for a moment, but their guard breaks and then every blow counts for more', () => {
  for (const [id, boss] of [['nian', 1], ['krakel', 1], ['bellhart', 1], ['skerrok', 1], ['ashyoke', 1], ['mooguard', 0]]) {
    const F = field(id, 1, { boss }), e = F.primary; let broke = 0;
    for (let i = 0; i < 14 / DT; i++) { F.hero.hp = F.hero.max; e.hp = e.max; const was = e.stun; worst(F, i); assert.ok(!(e.stun > was), id + ' was stunned by a blow'); broke += e.bared > 0; F.step({}); }
    assert.ok(broke > 0, id + ': its guard broke');
  }
});
test('the words say how small it is, in English and Chinese', () => {
  const words = JSON.stringify([GIFTS.rime.text, GIFTS.skin.text]); assert.match(words, /for a blink/); assert.match(words, /一瞬/); assert.ok(!/眩晕|震晕/.test(words));
});
