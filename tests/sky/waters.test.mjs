// WOLKENTUIN: Skerrok and Pearl Croaker in three acts (combat/rt_waters.js): every new blow can be walked out of, the great blows begin in the middle of their place,
// the humps stay dry, Skerrok keeps to its shore, and a friend lays the same marks. How it feels on a phone is not judged here.
// node --test tests/sky/waters.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';
import { KEEPS, marksOf, CHORUS } from '../../web/sky/combat/rt_waters.js';
import { HUMPS, HUMP } from '../../web/sky/combat/rt_skerrok.js';
import { contains } from '../../web/sky/combat/rt_space.js';
import { tellSet } from '../../web/sky/echo/mates_wild.js';
import { CLIPS } from '../../web/sky/combat/view_waters.js';

const R = await load(), TAU = Math.PI * 2, IDS = { skerrok: ['spouts', 'springtide'], croaker: ['pearls', 'chorus'] };
const cues = (id, seeds, each) => { for (let seed = 1; seed <= seeds; seed++) { let was = null; R.fight(id, 'good', { seed, live: true, watch: F => { const c = F.primary.cue; if (c && c !== was && IDS[id].includes(c.id)) each(F, c, seed); was = c; } }); } };

for (const id of Object.keys(IDS)) {
  test(id + ': who walks at 4,6 m/s from the moment he has seen it gets out of every new blow', () => {
    const n = {}; cues(id, 6, (F, c) => {
      n[c.id] = (n[c.id] || 0) + 1; const marks = c.marks.map(m => ({ ...m, ...m.full, full: null })), times = [...new Set(marks.map(m => m.at))].sort((a, b) => a - b), p = F.player;
      let spots = [{ x: p.x, z: p.z }], from = .4; // every place he can be in, on a grid, when each group lands
      for (const t of times) { const reach = 4.6 * (t - from), next = new Map(); for (const s of spots) for (let i = 0; i < 24; i++) for (let r = 0; r <= reach + 1e-6; r += .4) { const q = { x: s.x + Math.sin(i * TAU / 24) * r, y: p.y, z: s.z + Math.cos(i * TAU / 24) * r }, k = Math.round(q.x * 1.6) + ' ' + Math.round(q.z * 1.6); if (next.has(k) || !Number.isFinite(F.floor(q.x, q.z, p.y)) || marks.some(m => m.at === t && contains(m, q))) continue; next.set(k, q); } spots = [...next.values()].slice(0, 500); from = t; assert.ok(spots.length, `${c.id}: no way at ${t.toFixed(2)}`); }
    }); for (const k of IDS[id]) assert.ok(n[k] > 3, k + ' ' + n[k]);
  });
  test(id + ': a friend lays the same marks from a few numbers; every new blow has a clip that lasts long enough', () => {
    cues(id, 2, (F, c) => { const o = { ...tellSet(F.primary, c), duration: c.duration }, l = marksOf(c.id, JSON.parse(JSON.stringify(o))); assert.equal(l.length, c.marks.length);
      l.forEach((m, i) => { const w = { ...c.marks[i], ...c.marks[i].full }; assert.ok(Math.hypot(m.x - w.x, m.z - w.z) < .02 && Math.abs(m.range - w.range) < 1e-6 && Math.abs(m.at - w.at) < 1e-6 && !m.gap === !w.gap, c.id + ' ' + i); if (m.gap) assert.ok(Math.abs(Math.sin((m.gap.yaw - w.gap.yaw) / 2)) < .01); }); });
    for (const k of IDS[id]) { const c = CLIPS[id][k]; assert.ok(c && c.keys.at(-1)[0] <= c.dur + 1e-9); }
  });
}
test('the great blows come from the middle of their place', () => { for (const id of Object.keys(IDS)) { let n = 0, was = null; for (let seed = 1; seed <= 3; seed++) R.fight(id, 'good', { seed, live: true, watch: F => { const e = F.primary, c = e.cue; if (c && c.id === IDS[id][1]) was = c; if (was && c === was && c.t >= c.duration - .02 && c.t < c.duration) { n++; assert.ok(Math.hypot(c.marks[0].x - e.home.x, c.marks[0].z - e.home.z) < .01); assert.ok(Math.hypot(e.x - e.home.x, e.z - e.home.z) < 1.5, id + ' stands ' + Math.hypot(e.x - e.home.x, e.z - e.home.z)); } } }); assert.ok(n > 1, id); } });
test('Skerrok keeps to its shore, and nobody is hurt by the surf on a hump of rock', () => {
  let far = 0, surf = 0, wet = 0; for (let seed = 1; seed <= 8; seed++) R.fight('skerrok', 'normal', { seed, live: true, watch: F => { const e = F.primary, p = F.player; if (!e.cue) far = Math.max(far, Math.hypot(e.x - e.home.x, e.z - e.home.z)); if (e.lies?.some(s => s.id === 'surf')) { surf++; assert.ok(!e.tide, 'the surf and the wave never together'); } for (const v of F.events) if (v.type === 'hurt' && v.shape?.id === 'surf') { wet++; assert.ok(p.y <= e.home.y + .7, 'dry at ' + p.y); } } });
  assert.ok(far < KEEPS + 3, far); assert.ok(surf > 300 && wet > 0, surf + ' ' + wet); assert.ok(HUMPS.length === 3 && HUMP.h > .62);
});
test('the third croak: quiet close to it, loud further out', () => { const l = marksOf('chorus', { x: 0, y: 0, z: 0, yaw: 0, first: 1, duration: 2 }), m = l[2]; assert.ok(!contains(m, { x: CHORUS.near - .3, z: 0 }) && contains(m, { x: CHORUS.near + .3, z: 0 })); });
