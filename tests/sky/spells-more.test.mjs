// Spells from their own files (docs/spells/NEW-SPELL.md): every one in the lists is tried by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat, SKILLS } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS, CLASSES, FIRST, LAST, classOf, opensAt, ownsSpell } from '../../web/sky/echo/rules/spells.js';
import { MORE } from '../../web/sky/echo/rules/spells_more.js';
import { DOES } from '../../web/sky/combat/rt_more.js';
import { PICTURES } from '../../web/sky/combat/view_spells_more.js';

const world = (id, rank, make = createCombat) => {
  const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0,
    enemies: [[0, 2.4], [1.4, 3], [-1.6, 3.4]].map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI })),
    stats: { hp: 1000, crit: 0, shield: SPELLS[id].gear === 'shield', skills: [id], ranks: { [id]: rank } } });
  for (const e of F.enemies) { e.hp = e.max = 5000; e.rest = 999; }
  F.hero.hp = 600; for (const id of F.stats.skills) F.hero.charge[id] = 400; return F;
};
const play = (F, id, n = id === 55 ? 1800 : 1500 /* the copy stays 26 s at the top */) => { const all = []; for (let i = 0; i < n; i++) { F.step({ skill: i ? 0 : id, attack: i === 90 }); all.push(...F.events); } return all; };

test('every spell has a class, and at least one of each class is there', () => {
  for (const id of Object.keys(SPELLS)) assert.ok(CLASSES.includes(SPELLS[id].class), 'class of ' + id);
  for (const c of CLASSES) assert.ok(Object.values(SPELLS).some(s => s.class === c));
  assert.equal(classOf(1), 'basic'); assert.equal(classOf(8), 'ultimate');
  for (let id = FIRST; id <= LAST; id++) assert.equal(ownsSpell({ level: 60, sovereign: true }, id), !!SPELLS[id], 'nobody owns a number that is no spell');
});

test('the lists belong together: words in two languages, something to do and something to see', () => {
  assert.deepEqual(MORE.map(m => m.id).sort(), DOES.map(d => d.id).sort());
  assert.equal(new Set(MORE.map(m => m.id)).size, MORE.length);
  const seen = PICTURES.flatMap(p => p.ids);
  for (const m of MORE) {
    const s = SKILLS[m.id]; assert.ok(s.name && s.zh && s.text && s.info && s.element, 'words of ' + m.id);
    assert.ok(s.ranks.length === 4 && s.ranks.flat().length === 8 && s.ranks.flat().every(Boolean), 'ranks of ' + m.id);
    assert.ok(/[\u4e00-\u9fff]/.test(s.zh + s.info) && !/[\u4e00-\u9fff]/.test(s.name + s.text), 'English first, then Chinese: ' + m.id);
    assert.equal(opensAt(m.id), m.opens); assert.ok(seen.includes(m.id), 'picture of ' + m.id);
  }
});

for (const m of MORE) test(`${m.id} ${m.name[0]}: one use, ends, leaves nobody behind, the same on the server`, () => {
  for (const rank of [1, 4]) {
    const F = world(m.id, rank), all = play(F, m.id), told = all.filter(e => e.type === 'spell' && e.skill === m.id);
    assert.equal(told[0]?.stage, 'wind'); assert.equal(all.filter(e => e.type === 'cast' && e.skill === m.id).length, 1);
    assert.ok(told.some(e => e.stage === 'end'), 'it says when it is over'); assert.ok(!F.hero.action && !F.hero.hidden);
    assert.ok(F.enemies.every(e => !e.fly && !e.down && (e.rate ?? 1) === 1 && !(e.lift > 0)));
    const S = world(m.id, rank, server.createCombat); play(S, m.id);
    const end = f => JSON.stringify([f.hero.hp, f.player, f.enemies.map(e => [e.hp, e.x, e.z])]); assert.equal(end(F), end(S));
  }
});
