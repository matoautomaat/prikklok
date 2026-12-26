// The surprises of the castle: who climbs out of the lava, drops, comes through a door, and the statue that wakes. Played with the real rules of the service.
import test from 'node:test';
import assert from 'node:assert/strict';
import { YARDS, foesAt } from '../../web/sky/echo/rules/keep.js';
import { BANDS, GROUP, GUARDS, groupFor } from '../../web/sky/echo/rules/keep_groups.js';
import { BY_ID } from '../../web/sky/echo/rules/species.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
import { LATE } from '../../web/sky/combat/rt_late.js';
import { KINDS } from '../../web/sky/combat/rt_demons.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { hit } from '../../web/sky/combat/rt_hits.js';
import '../../web/sky/combat/rt_keep.js';

const kind = q => (Array.isArray(q) ? q[0] : q), half = 5, at = { x: 0, y: 0, z: 0 };
const fight = (who, late, seed = 3) => createCombat({ player: { x: 0, y: 0, z: 4, yaw: Math.PI, ground: true }, seed, visible: () => true, floor: (x, z) => Math.abs(x) <= half && Math.abs(z) <= half ? 0 : NaN, stats: { level: 30, life: 1e6, attack: 1, family: 'blade' },
  enemies: who.map((q, k) => ({ id: 'k' + k, species: kind(q), level: 30, demon: true, stage: 0, x: k ? 2 * Math.cos(k * 2) : 0, y: 0, z: k ? 2 * Math.sin(k * 2) : 0, statue: Array.isArray(q) && q[2] || undefined, pack: who.length })), keep: { at, half, level: 30, late } });
const play = (F, seconds, act) => { const seen = []; let most = 0; for (let i = 0; i < seconds * 60 && !F.result; i++) { F.hero.hp = F.hero.max; F.step({}); act?.(F, i); seen.push(...F.events.map(v => ({ ...v, t: F.t }))); most = Math.max(most, F.enemies.filter(e => e.hp > 0 && !e.stone).length); } return { seen, most }; };
const fell = (F, every = 40) => i => { if (i % every) return; const e = F.enemies.find(q => q.hp > 0 && !(q.born > 0)); if (e) { e.hp = 1; hit(F, e, 999, 'physical', 0, {}); } };

test('every group of the table is made of demons we have, and with who still comes never more than eight', () => {
  for (const b of [...BANDS, ...GUARDS]) for (const p of b.packs) { const n = p.who.length + (p.late?.who.length || 0); assert.ok(n <= GROUP, JSON.stringify(p)); for (const q of [...p.who, ...(p.late?.who || [])]) { assert.ok(BY_ID[kind(q)]?.demon && KINDS[kind(q)], kind(q)); } if (p.late) assert.ok(['lava', 'drop', 'gate'].includes(p.late.how)); }
  assert.ok(GUARDS.every(b => b.packs.every(p => p.who.length === 1)));
  for (const l of [BANDS, GUARDS]) for (let i = 1; i < l.length; i++) assert.ok(l[i].from > l[i - 1].from);
});
test('a yard may say which way in fits there', () => { for (let s = 0; s < 60; s++) { const g = groupFor({ level: 30, how: ['lava'] }, rng(s)); assert.ok(!g.late || g.late.how === 'lava'); } });
test('the yards show many mixes in a day, and surprises among them', () => {
  const seen = new Set(), hows = new Set(); let statues = 0; for (let t = 0; t < 200; t++) for (const f of foesAt(1.76e12 + t * 91e3, 'castle')) { seen.add(f.species); if (f.yard.late) hows.add(f.yard.late.how); if (f.statue) statues++; assert.ok(YARDS.some(y => y.id === f.home) && f.pay > 0 && f.pay < 3, f.species + f.pay); }
  for (const id of ['halberdier', 'wickcrawl', 'wickstilt']) assert.ok(seen.has(id), id); assert.equal(hows.size, 3); assert.ok(statues > 5);
});
for (const how of ['lava', 'drop', 'gate']) test(`${how}: they come when one is left, on the slab, away from you, and the fight ends only after them`, () => {
  for (let seed = 1; seed < 9; seed++) {
    const F = fight(['wickimp', 'wickimp', 'wickimp'], { how, who: ['wickcrawl', 'wickimp', 'wickimp'], left: 1, after: 14 }, seed), kill = fell(F), { seen, most } = play(F, 40, (f, i) => { for (const e of f.enemies) if (e.joined && e.born > 0) { assert.ok(Math.abs(e.x) <= half && Math.abs(e.z) <= half && Number.isFinite(e.y)); if (!e.checked) { e.checked = true; assert.ok(Math.hypot(e.x - f.player.x, e.z - f.player.z) > 1.8, 'not on top of you'); assert.equal(hit(f, e, 50, 'physical', 0, {}), false); } } kill(i); });
    assert.equal(F.result, 'win', `${how} ${seed}`); assert.equal(seen.filter(v => v.type === 'late').length, 1); assert.equal(seen.filter(v => v.type === 'death').length, 6); assert.ok(most <= LATE.room);
  }
});
test('who waits long enough sees them come as well', () => { const F = fight(['wicktoller', 'wickimp', 'wickimp'], { how: 'gate', who: ['wickimp'], left: 1, after: 5 }), { seen } = play(F, 8); const v = seen.find(q => q.type === 'late'); assert.ok(v && v.t > 4.9 && v.t < 5.2); });
test('a statue sleeps until the others are nearly gone; struck itself it wakes at once; and it can never keep the fight open', () => {
  const F = fight(['wickimp', ['wicktoller', null, true], 'wickimp', 'wickimp']), kill = fell(F), { seen } = play(F, 30, (f, i) => kill(i)); const w = seen.find(v => v.type === 'wake'), d = seen.filter(v => v.type === 'death'); assert.ok(w && d.filter(v => v.t <= w.t).length >= 2); assert.equal(F.result, 'win'); assert.equal(d.length, 4);
  const G = fight([['wicktoller', null, true], 'wickimp']); assert.ok(!G.enemies[0].stone && G.enemies[0].born <= LATE.wake);
  const H = fight(['wickwarden', ['wicktoller', null, true], 'wickimp']); const { seen: s } = play(H, LATE.sleep + 1); assert.ok(s.some(v => v.type === 'wake' && v.t > LATE.sleep - .1));
});
test('all of them felled at one blow: the fight waits for who still comes', () => {
  const F = fight(['wickimp', 'wickimp'], { how: 'drop', who: ['wickslag'], left: 1, after: 14 }); let once = false; const kill = fell(F);
  play(F, 20, (f, i) => { if (i === 90 && !once) { once = true; for (const e of f.enemies) { e.hp = 1; hit(f, e, 999, 'physical', 0, {}); } } else if (i > 200) kill(i); }); assert.equal(F.result, 'win'); assert.equal(F.enemies.some(e => e.hp > 0), false);
});
