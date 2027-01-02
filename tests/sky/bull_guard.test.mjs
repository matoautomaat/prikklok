// THE HERD: the knights of the Horned Kingdom (places/bull_guard.js, echo/march.js, combat/rt_ranks.js): who stands where, which way they walk, that there is room, and that the ranks differ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/peak.js';
import { TROOPS, WIDE } from '../../web/sky/places/bull_guard.js';
import { ROADS, inKing } from '../../web/sky/places/bull_land.js';
import { LANDS } from '../../web/sky/echo/rules/lands.js';
import { BY_ID, SPECIES, isFoe } from '../../web/sky/echo/rules/species.js';
import { WINDOW, bandOf, wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { inStory, STORY, storyOf } from '../../web/sky/echo/rules/story_form.js';
import { GIANT } from '../../web/sky/echo/rules/giants.js';
import { legOf, nextOf, placeAt } from '../../web/sky/echo/march.js';
import { KITS } from '../../web/sky/combat/rt_kits.js';
import { HERD } from '../../web/sky/combat/rt_nature.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { floorAt } from '../../web/sky/sim.js';
import { clear } from '../../web/sky/camera.js';

const C = makeCourse(); C.late(); const T0 = 20000 * 86400000, HOMES = C.homes.filter(h => TROOPS.some(t => t.id === h.id)), { hypot, abs, sin, cos } = Math;
const stands = (x, z, y) => { const f = floorAt(C, x, z, y + .8); return f !== null && abs(f - y) < .35; };

test('each troop has its own kinds, always all of them, of the level of its quarter; the service knows the same homes', () => {
  assert.equal(HOMES.length, TROOPS.length); const ranks = new Set();
  for (const h of HOMES) {
    const kinds = h.herd.split(' '), there = LANDS.peak.HOMES.find(q => q.id === h.id); assert.ok(h.id.startsWith('pk_horn') && inKing(h.x, h.z)); assert.deepEqual([there.herd, there.slots, there.x, there.z], [h.herd, kinds.length, h.x, h.z]);
    const [lo, hi] = bandOf(h.id); assert.ok(hi < GIANT.ashyoke.level);
    for (let n = 0; n < 40; n++) { const l = wildsAt(T0 + n * WINDOW / 3, LANDS.peak.HOMES).filter(w => w.home === h.id); assert.deepEqual(l.map(w => w.species), kinds); for (const w of l) assert.ok(w.level >= lo && w.level <= hi && w.stage === 1); }
    for (const k of kinds) { ranks.add(k); assert.ok(isFoe(k) && HERD.has(k) && !SPECIES.some(s => s.id === k), k); }
  }
  assert.deepEqual([...ranks].sort(), ['horncaptain', 'hornlance', 'ironyoke', 'mooguard']);
});

test('they stand on free, flat ground with room for a fight, and a patrol has an open way', () => {
  for (const h of HOMES) {
    let ok = 0, n = 0; for (let a = 0; a < 6.28; a += .3) for (const d of [0, 1.5, 3, 4.2]) { n++; if (stands(h.x + sin(a) * d, h.z + cos(a) * d, h.y)) ok++; } assert.ok(ok / n > .8, `${h.id}: ${ok} of ${n}`);
    for (const [x, z] of h.posts || h.path || []) { assert.ok(hypot(x - h.x, z - h.z) < WIDE, h.id + ' goes too far'); for (const [a, b] of [[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9]]) assert.ok(stands(x + a, z + b, h.y), `${h.id} at ${x} ${z}`); }
    (h.path || []).forEach(([x, z], i, P) => { if (i) for (const s of [-1, 0, 1]) assert.equal(clear(C, P[i - 1][0] + s, h.y + 1, P[i - 1][1], x + s, h.y + 1, z), 1, `${h.id}: something stands between ${P[i - 1]} and ${x},${z}`); });
  }
  for (const a of HOMES) for (const b of C.homes) if (a !== b) assert.ok(hypot(a.x - b.x, a.z - b.z) > 14, a.id + ' ' + b.id);
  for (const [, x, z] of [['k_gate', 284, 40], ['k_square', 296, 6], ['k_parade', 380, -12]]) for (const h of HOMES) if (h.fierce) assert.ok(hypot(h.x - x, h.z - z) > 12, h.id + ' stands at a resting place');
});

test('a patrol really walks: there and back, never more than WIDE from its middle, the same on every phone, and whoever is behind finds its way on', () => {
  for (const h of HOMES.filter(q => q.path)) {
    let far = 0, ways = new Set(), was = null; for (let t = 0; t < 120; t++) { const ms = T0 + t * 1000, p = placeAt(h, 0, ms); ways.add(legOf(h, ms).way); assert.deepEqual(p, placeAt(h, 0, ms)); for (const s of [0, 1, 2]) { const q = placeAt(h, s, ms); assert.ok(hypot(q.x - h.x, q.z - h.z) < WIDE + 2.4, h.id); if (s) assert.ok(hypot(q.x - p.x, q.z - p.z) < 3); } if (was) far += hypot(p.x - was.x, p.z - was.z); was = p; }
    assert.equal(ways.size, 2); assert.ok(far > 50, h.id + ' walks ' + far);
    for (const s of [0, 1, 2]) { const b = { ...placeAt(h, s, T0) }; for (let t = 0; t < 90; t++) { const q = nextOf(h, s, b, T0 + t * 1000); if (q) { const d = hypot(q.x - b.x, q.z - b.z), k = Math.min(1, 1.3 / (d || 1)); b.x += (q.x - b.x) * k; b.z += (q.z - b.z) * k; } assert.ok(Number.isFinite(b.x) && hypot(b.x - h.x, b.z - h.z) < WIDE + 2.5); } }
  }
});

test('the level rule of the road to the bull counts for all of them', () => {
  for (const h of HOMES) { const w = { id: h.id + '.0.0.1', home: h.id, level: 39 }; assert.ok(inStory(w), h.id); assert.equal(storyOf(w, { level: 20, needs: true }, [], T0).level, 20 + STORY.up); }
});

test('every rank strikes with its own weapon: signs of more than a second, who walks goes free, and then it stands open', () => {
  const own = { hornlance: ['pike', 5, (p, e, d) => { p.x += d; }], ironyoke: ['maul', 2.6, (p, e, d) => { const r = hypot(p.x - e.x, p.z - e.z) || 1; p.x += (p.x - e.x) / r * d; p.z += (p.z - e.z) / r * d; }], horncaptain: ['moonfall', 3.4, (p, e, d) => { const r = hypot(p.x - e.x, p.z - e.z); if (r > 1.2) { p.x -= (p.x - e.x) / r * d; p.z -= (p.z - e.z) / r * d; } }] };
  const meet = (species, id, z, walk) => {
    const F = createCombat({ player: { x: 0, y: 0, z, yaw: Math.PI, vx: 0, vz: 0, ground: true }, floor: () => 0, stats: { skills: [] }, seed: 5, enemies: [{ species, id: 'a', stage: 1, level: 11, x: 0, y: 0, z: 0, max: 90000, drill: true }] }), e = F.primary, p = F.player; e.queue = id; e.sequence = 1; let q = null, hurt = 0, open = 0;
    for (let i = 0; i < 600; i++) { F.step({}); F.hero.hp = F.hero.max; if (!q && e.cue) { q = e.cue; assert.equal(q.id, id); } if (!q) continue; if (e.cue === q && q.t > .35 && q.t < q.duration) walk?.(p, e, 4.2 / 60); hurt += F.events.filter(v => v.type === 'hurt').length; if (e.cue !== q) { open = Math.max(open, e.open); if (e.cue) break; } }
    return { q, hurt, open };
  };
  for (const [k, [id, z, walk]] of Object.entries(own)) {
    assert.ok(KITS[k].strings.some(s => s.line.includes(id + '!')), k); const stay = meet(k, id, z), go = meet(k, id, z, walk);
    assert.ok(stay.q.duration > 1 && stay.hurt > 0, `${id} ${stay.q.duration} ${stay.hurt}`); assert.equal(go.hurt, 0, id + ': walking does not help'); assert.ok(go.open > .8, id + ' open ' + go.open);
  }
  const tall = k => BY_ID[k].tall, life = k => BY_ID[k].stages[1].base.health; assert.ok(tall('horncaptain') > tall('hornlance') && life('ironyoke') > life('horncaptain') && life('horncaptain') > life('mooguard') && life('mooguard') > life('hornlance'));
});
