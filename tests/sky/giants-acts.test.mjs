// WOLKENTUIN: the giants that fight in three acts (combat/rt_peril.js): burning floor, an arena that changes and a great blow with free slices.
// Whole fights by the programs of tools/hunt-giants.mjs in the real place; what a friend is told of it (echo/mates_say.js). How hard it is for a person
// and how it looks on a phone is not judged here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';
import { ACTS, GREAT, CHANGE } from '../../web/sky/combat/rt_peril.js';
import { contains, offGap } from '../../web/sky/combat/rt_space.js';
import { createTeller, fightOf, meet, hear } from '../../web/sky/echo/mates_say.js';

const R = await load(), IDS = Object.keys(ACTS), TAU = Math.PI * 2;
const groups = F => new Set(F.warnings.filter(s => s.lies).map(s => s.group || s)).size;

for (const id of IDS) {
  test(id + ': the same seed is the same fight', () => {
    const run = () => { const l = []; const r = R.fight(id, 'normal', { seed: 4, watch: F => { if (F.frame % 97 === 0) l.push(F.primary.x, F.primary.z, F.primary.hp, F.hero.hp, F.warnings.length); } }); return JSON.stringify([r.result, r.seconds, l]); };
    assert.equal(run(), run());
  });

  test(id + ': act 1 teaches, act 2 leaves floor behind, act 3 changes the arena; a breath between them; never more than two dangers', () => {
    const seen = [new Set(), new Set(), new Set()], arena = ACTS[id].arena.id || ACTS[id].arena.kind; let was = 1, since = 0, three = 0;
    for (let seed = 1; seed <= 6 || (seed <= 20 && !seen[1].has('floor')); seed++) { was = 1; /* at its new level Skerrok lays his floor in one fight of five */ R.fight(id, 'good', { seed, watch: F => { const e = F.primary; if (e.phase !== was) { assert.equal(e.phase, was + 1); was = e.phase; since = F.t; } if (was > 1 && F.t - since < CHANGE - .05) assert.ok(!e.cue, 'no blow in the first second of an act');
      for (const s of F.warnings) if (s.lies && s.id !== 'wall' /* a blow of the Uninvited that stays: her walls of thread */) seen[e.phase - 1].add(s.id); if (groups(F) + F.enemies.filter(q => q.cue && q.hp).length > 2) three++; assert.ok(!e.cue || F.warnings.length < 24); } }); }
    assert.equal(seen[0].size, 0); assert.ok(seen[1].has('floor') && !seen[1].has(arena)); assert.ok(seen[2].has(arena)); assert.equal(three, 0);
  });

  test(id + ': the great blow shows its free slices from the first moment, one is in walking reach, who stands in it is not hurt, and it lies open afterwards', () => {
    const G = GREAT[ACTS[id].great.id], step = TAU / G.n; let n = 0, open = 0, inside = 0;
    for (let seed = 1; seed <= 16; seed++) { let cue = null, end = false, from = null; R.fight(id, 'good', { seed, watch: F => {
      const e = F.primary, c = e.cue, p = F.player; if (c?.id === ACTS[id].great.id && c !== cue) { cue = c; end = false; n++; const s = c.marks[0]; assert.equal(e.phase, 3); assert.equal(s.gap.n, G.n); from = s.gap.yaw; assert.ok(c.duration > 1.8, 'time to walk: ' + c.duration);
        const d = Math.min(9, Math.hypot(p.x - s.x, p.z - s.z)), off = Math.abs(offGap(s.gap, Math.atan2(p.x - s.x, p.z - s.z))), way = Math.max(0, off - G.angle / 2) * d; assert.ok(way < 4.6 * c.duration * .8, `${way.toFixed(1)} m in ${c.duration.toFixed(1)} s`); }
      if (cue && c === cue && c.t < c.duration) assert.ok(Math.abs(offGap({ yaw: from }, c.marks[0].gap.yaw)) < 1e-9, 'it does not jump while it gathers');
      if (c === cue && cue) { const s = c.marks[0]; for (let i = 0; i < G.n; i++) { const a = s.gap.yaw + i * step, at = r => ({ x: s.x + Math.sin(a) * r, y: s.y, z: s.z + Math.cos(a) * r }) /* round the mark itself: Ashyoke's lies in the middle of his yard, he walks there */; for (const r of [2.5, 6, 11]) { inside++; assert.ok(!contains(s, at(r), 0), 'the middle of a slice is free'); } } }
      if (cue && !c && !end) { end = true; if (e.hp > 0 && !F.result && e.open > 0) open++; }
    } }); }
    assert.ok(n >= 6, n + ' great blows'); assert.ok(inside > 100); assert.ok(open >= n * .7, `${open} of ${n} open`);
  });

  test(id + ': a friend is told of the floor, the arena and the great blow, and it is gone for him when it is gone', () => {
    const S = createTeller(), P = { track: { when: 0 } }, at = F => F.t * 1000; let F0 = null, said = 0, floors = 0, great = 0, apart = 0, left = 0, started = false;
    R.fight(id, 'good', { seed: 6 /* a fight in which every giant comes to its great blow */, watch: F => {
      if (!started) { started = true; S.start(() => at(F0)); F0 = F; meet(P, S.hi()); } F0 = F; S.watch({ F, on: true, kind: 'giant' }); if (F.frame % 6 === 0) S.tick(250);
      if (S.waits && F.t - said > .24) { said = F.t; const m = JSON.parse(JSON.stringify(S.show())); S.sent(); hear(P, m, at(F), 250); }
      P.track.when = at(F) - 450; const o = fightOf(P, at(F))?.foes[0]; if (!o) return; if (o.lies.some(s => s.started)) floors++;
      if (o.cue?.marks[0].gap && F.primary.cue?.id === o.cue.id && F.primary.cue.t < F.primary.cue.duration) { great++; apart = Math.max(apart, Math.abs(offGap({ ...F.primary.cue.marks[0].gap }, o.cue.marks[0].gap.yaw))); }
      if (o.lies.length > (F.primary.lies?.length || 0) + 3) left++;
    } });
    assert.ok(floors > 200, 'floor ' + floors); assert.ok(great > 20, 'great ' + great); assert.ok(apart < .05, 'the same slices: ' + apart); assert.ok(left < 60, 'nothing stays behind: ' + left);
  });
}
