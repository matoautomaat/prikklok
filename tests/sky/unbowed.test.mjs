// NO BOSS IS EVER HELD (the owner, 27-12-2026): every spell, every order to a friend, every perfect answer and a full bar, thrown at every boss there is, in every act.
// Measured: the longest time in which he did not walk, turn or strike. Only his entrance, a change of act and his death may stand still.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { strong } from '../../web/sky/combat/rt_keep.js';
import { BOSSES } from '../../web/sky/combat/rt_demon_boss.js';
import { WILDS } from '../../web/sky/combat/rt_wilds.js';
import { UNBOWED } from '../../web/sky/combat/rt_unbowed.js';
import { hit, hold } from '../../web/sky/combat/rt_hits.js';
import { DT, dist, turn } from '../../web/sky/combat/rt_space.js';
import { SPELLS, isSpell, needOf } from '../../web/sky/echo/rules/spells.js';

const IDS = Object.keys(SPELLS).map(Number).filter(isSpell), LORDS = Object.keys(BOSSES), GIANTS = ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle', 'bellhart', ...Object.keys(WILDS).filter(k => k !== 'bellhart' && k !== 'skerrok'), 'skerrok', 'raijin', 'sovereign'];
const flat = half => (x, z) => (Math.abs(x) <= half && Math.abs(z) <= half ? 0 : NaN);
function meet(id, skills, seed = 1) {
  const lord = LORDS.includes(id), half = lord ? 14 : 22, at = { x: 0, y: 0, z: 0 }, player = { x: 0, y: 0, z: -4.2, yaw: 0, vx: 0, vz: 0, ground: true };
  const who = lord ? { ...strong({ id: 'b', species: id }, 30), x: 0, y: 0, z: 0, yard: at, yaw: Math.PI } : { id: 'b', species: id === 'raijin' || id === 'sovereign' ? 'inkra' : id, boss: id, level: 30, x: 0, y: 0, z: 0, yaw: Math.PI };
  return createCombat({ player, enemies: [who], floor: flat(half), seed, stats: { hp: 9000, level: 30, attack: 2, crit: 0, skills, ranks: Object.fromEntries(skills.map(k => [k, 4])) }, companions: [{ id: 'c', species: 'vonkel', level: 30, x: 1, y: 0, z: -5 }], ...(lord && { keep: { at, half, level: 30 } }) });
}
// Plays, and tells the longest time he stood; every other tick() does something to him.
function longest(F, seconds, tick) {
  const e = F.primary; let still = 0, most = 0, x = e.x, z = e.z, yaw = e.yaw, why = '';
  for (let i = Math.round(seconds / DT); i > 0; i--) {
    F.hero.hp = F.hero.max; e.hp = Math.max(e.hp, e.max * .02); const input = tick(F, e) || {}; F.step(input); if (F.finale || F.result) break;
    const may = !!e.cue || !!e.blow || e.still > 0 || !!e.under || e.reign?.change > 0 || e.reign?.enter > 0 || !!e.holds, moved = Math.hypot(e.x - x, e.z - z) > 1e-5 || Math.abs(turn(e.yaw - yaw)) > 1e-5;
    still = may || moved ? 0 : still + DT; if (still > most) { most = still; why = JSON.stringify({ t: +F.t.toFixed(2), stun: e.stun, open: e.open, broken: e.broken, habit: e.habit?.k }); } x = e.x; z = e.z; yaw = e.yaw;
    assert.ok(!(e.down > 0) && !e.aloft && !(e.fly?.high), 'he was thrown down or lifted');
  }
  return [most, why];
}
const acts = id => (LORDS.includes(id) ? [.97, .4, .1] : [.97, .5, .2]);
// each time another spell, all his charge there, and in between a blow with your weapon that answers a dodge
const storm = (ids, often = 90) => (F, e) => {
  for (const id of F.stats.skills) { F.hero.charge[id] = needOf(id, 0) * 3; F.hero.cd[id] = 0; } if (F.frame % often === 60) e.stagger = Math.max(e.stagger, 97);
  const p = F.player, d = dist(p, e); if (d > 3.4) { const k = Math.min(5 * DT, d - 3.2) / d; p.x += (e.x - p.x) * k; p.z += (e.z - p.z) * k; } p.vx = p.vz = 0;
  const id = ids[Math.floor(F.frame / 100) % ids.length]; if (F.frame % 100 < 6) return { skill: id, held: id }; if (F.frame % 50 === 48) F.hero.answer = 1; return { attack: F.frame % 12 === 0, held: F.frame % 100 < 60 ? id : 0 };
};
assert.ok(IDS.includes(58) && IDS.includes(64) && IDS.includes(65) && IDS.length >= 39);
for (const id of [...GIANTS, ...LORDS]) test(id + ': every spell and every answer, in all three acts: he never stands still', () => {
  let most = 0, why = '';
  for (const share of acts(id)) for (let i = 0; i < IDS.length; i += 4) {
    const ids = IDS.slice(i, i + 4), F = meet(id, ids, i + 7), e = F.primary; e.hp = Math.round(e.max * share); const often = i % 8 ? 90 : 720, [n, w] = longest(F, 9, (f, b) => { b.hp = Math.max(b.hp, Math.round(b.max * share)); return storm(ids, often)(f, b); }); if (n > most) { most = n; why = ids + ' ' + w; }
  }
  for (const share of acts(id)) for (const seed of [1, 2]) { // and left to himself for a while, somebody who walks round him and cuts now and then
    const F = meet(id, [1], seed); F.primary.hp = Math.round(F.primary.max * share); const [n, w] = longest(F, 40, (f, b) => { b.hp = Math.max(b.hp, Math.round(b.max * share)); const a = f.t * .4; f.player.x = 4.5 * Math.sin(a); f.player.z = -4.5 * Math.cos(a); return { attack: f.frame % 40 === 0 }; }); if (n > most) { most = n; why = 'alone ' + w; }
  }
  assert.ok(most <= UNBOWED.shake + DT / 2, `${id} stood ${most.toFixed(2)} s: ${why}`);
});
test('whatever would hold him: he does not strike, but from the first tick he walks', () => {
  for (const id of [...GIANTS, ...LORDS]) {
    const F = meet(id, [1]), e = F.primary; for (let i = 0; i < 200; i++) { F.hero.hp = F.hero.max; F.step({}); } assert.equal(hold(e, 3), false, id);
    let gone = 0, x = e.x, z = e.z; const [n] = longest(F, 6, (f, b) => { if (b.cue || b.blow || b.reign) return; b.stun = b.broken = 1.6; b.open = 1.6; gone += Math.hypot(b.x - x, b.z - z); x = b.x; z = b.z; }); assert.ok(n <= UNBOWED.shake, id + ' ' + n); if (!LORDS.includes(id)) assert.ok(gone > 1.5, id + ' only went ' + gone.toFixed(2));
  }
});
test('ice makes a boss at most a fifth slower, an ordinary animal half', async () => {
  const { go } = await import('../../web/sky/combat/rt_walk.js'); const F = { floor: () => 0, visible: () => true }, far = (boss, slow) => go(F, { x: 0, y: 0, z: 0, boss, slow }, 0, 3);
  assert.ok(far('nian', 1) >= far('nian', 0) * .8 - 1e-6); assert.ok(far(undefined, 1) < far(undefined, 0) * .6);
});
test('what you earned stays: with his bar full his guard is open and he takes more; but he goes on, he is never stunned (the owner, 28-12)', () => {
  const F = meet('nian', [1]), e = F.primary; for (let i = 0; i < 130; i++) F.step({}); const plain = e.hp; hit(F, e, 10); const one = plain - e.hp; e.stagger = 100; hit(F, e, 10, 'physical', 0, { heavy: true }); assert.ok(e.bared > 1); const was = e.hp; hit(F, e, 10); assert.ok(was - e.hp > one * 1.2);
  let struck = 0; for (let i = 0; i < 400; i++) { F.hero.hp = F.hero.max; F.step({}); assert.ok(!(e.stun > 0) && !(e.broken > 0)); struck += !!e.cue; } assert.ok(struck > 0);
});
