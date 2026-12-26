// The Sleet Crane: a difficult one with a place of its own on Ebbstone Coast; its three blows are long to see and easy to leave; nobody else moved house for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BY_ID, SPECIES } from '../../web/sky/echo/rules/species.js';
import { LANDS } from '../../web/sky/echo/rules/lands.js';
import { HOMES } from '../../web/sky/echo/rules/homes.js';
import { likes, wildsAt, WINDOW } from '../../web/sky/echo/rules/wilds.js';
import { isHard } from '../../web/sky/echo/rules/hero.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { KITS } from '../../web/sky/combat/rt_kits.js';

const T0 = 20000 * 86400000, rime = LANDS.skerry.HOMES.filter(h => h.area === 'rime');

test('it lives on the Rime Flats and nowhere else, always grown, always difficult; and there is nearly always one', () => {
  assert.equal(rime.length, 2); let seen = 0; const N = 400;
  for (let n = 0; n < N; n++) {
    const l = wildsAt(T0 + n * WINDOW / 2, LANDS.skerry.HOMES), here = l.filter(w => w.area === 'rime'); seen += here.length > 0; assert.ok(new Set(here.map(w => w.home)).size <= 2 && here.length <= 2 * 4 /* PACKS: two to four of them at a home */);
    for (const w of here) { assert.equal(w.species, 'sleet'); assert.equal(w.stage, 1); assert.ok(isHard(w), 'level ' + w.level); assert.ok(w.level >= 32 && w.level <= 34); }
    for (const w of l) if (w.area !== 'rime') { assert.notEqual(w.species, 'sleet'); assert.equal(w.stage, w.chief ? 1 : 0); }
  }
  assert.ok(seen / N > .85, seen + ' of ' + N);
  for (const list of [HOMES, ...Object.entries(LANDS).filter(([k]) => k !== 'skerry').map(([, l]) => l.HOMES)]) for (const a of new Set(list.map(h => h.area))) assert.equal(likes(BY_ID.sleet, a), 0, a);
  for (const s of SPECIES) if (s.id !== 'sleet') { assert.equal(s.wild, undefined); assert.equal(likes(s, 'rime'), 0); }
});

const fight = (id, start, walk) => { // one heavy blow, and somebody who only walks: no roll, no block
  const F = createCombat({ player: { x: 0, y: 0, z: start, yaw: Math.PI, vx: 0, vz: 0, ground: true }, floor: () => 0, stats: { skills: [] }, enemies: [{ species: 'sleet', id: 'a', stage: 1, level: 18, x: 0, y: 0, z: 0, max: 90000, drill: true }] }), e = F.primary;
  e.queue = id; e.sequence = 1; let q = null, hurt = 0, open = 0, warned = 0; const p = F.player;
  for (let i = 0; i < 400; i++) {
    F.step({}); if (!q && e.cue) { q = e.cue; assert.equal(q.id, id); } if (!q) continue;
    if (e.cue === q && q.t < q.duration) { warned += 1 / 60; if (walk && q.t > .35) walk(p, e, q, 4.2 / 60); }
    hurt += F.events.filter(v => v.type === 'hurt' && v.from === e).length; if (e.cue !== q) { open = Math.max(open, e.open); if (e.cue) break; }
  }
  assert.ok(q, id + ' never began'); return { hurt, open, warned, move: q.move };
};
test('its three blows: more than a second to see, they hit who stays, and miss who walks', () => {
  for (const k of ['lunge', 'sleetfall', 'whiteout']) assert.ok(KITS.sleet.strings.some(s => s.line.includes(k + '!')), k);
  const moves = new Set(), aside = (p, e, q, d) => { p.x += d; }, back = (p, e, q, d) => { p.z += d; }, round = (p, e, q, d) => { const a = Math.atan2(p.x - e.x, p.z - e.z) + d / Math.hypot(p.x - e.x, p.z - e.z), r = Math.hypot(p.x - e.x, p.z - e.z); p.x = e.x + Math.sin(a) * r; p.z = e.z + Math.cos(a) * r; };
  for (const [id, at, walk] of [['lunge', 4, aside], ['sleetfall', 5, back], ['whiteout', 2.2, round]]) {
    const stay = fight(id, at), go = fight(id, at, walk); moves.add(stay.move); assert.ok(stay.warned > 1, `${id}: ${stay.warned} s`); assert.ok(stay.hurt > 0, id + ' hits nobody'); assert.equal(go.hurt, 0, id + ' cannot be walked away from'); assert.ok(go.open >= .7, `${id}: open ${go.open} s`);
  }
  assert.equal(moves.size, 3); // three shapes on the ground, never two alike
});
