// WOLKENTUIN: the blows Bellhart and Maple Plough only have since they fight in three acts (combat/rt_autumn.js), in whole fights by the real rules,
// and what a friend beside the fight sees of them (echo/mates_say.js, echo/mates_wild.js). How it looks and feels on a phone is not judged here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';
import { SIGN, PEAL, marksOf } from '../../web/sky/combat/rt_autumn.js';
import { weightOf } from '../../web/sky/combat/rt_beat.js';
import { contains, offGap, spot } from '../../web/sky/combat/rt_space.js';
import { createTale, createTeller } from '../../web/sky/echo/mates_say.js';

const H = await load(), OURS = { bellhart: ['peal', 'knell'], plough: ['acre', 'harvest'] }, whole = s => ({ ...s, ...(s.full || {}) });
const eachCue = (id, seeds, start, step) => { for (let seed = 1; seed <= seeds; seed++) { let cue = null; H.fight(id, 'good', { seed, watch: F => { const c = F.primary.cue; if (c && c !== cue && OURS[id].includes(c.id)) start(c, F.primary, F); cue = c; if (c && OURS[id].includes(c.id)) step?.(c, F.primary, F); } }); } };

test('every mark shows itself at least a second before it lands, and they land one after another', () => {
  const n = {}; for (const id in OURS) eachCue(id, 8, c => { n[c.id] = (n[c.id] || 0) + 1; assert.ok(c.duration >= SIGN, c.id + ' ' + c.duration); c.marks.forEach((s, i) => { assert.ok(s.at - (s.wait || 0) >= SIGN - 1e-9, c.id); if (i) assert.ok(s.at - c.marks[i - 1].at >= .9, c.id); }); });
  for (const id of Object.values(OURS).flat()) assert.ok(n[id] >= 5, id + ' ' + n[id]);
});

test('the peal: bands that touch and never overlap, so where it has rung you are safe; a silent bell takes one band away', () => {
  const sizes = new Set(), ways = new Set(); eachCue('bellhart', 14, (c, e) => {
    if (c.id !== 'peal') return; const l = c.marks.map(whole); sizes.add(l.length); ways.add(c.first); assert.equal(l.length, Math.max(1, 3 - ['l', 'r'].filter(k => e.mute?.[k] > 0).length));
    const by = [...l].sort((a, b) => a.range - b.range); by.forEach((s, i) => { assert.equal(s.range, PEAL.edge[i + 1]); assert.equal(i ? s.inner : 0, PEAL.edge[i]); });
    for (let r = .6; r < PEAL.edge[l.length]; r += .5) assert.ok(l.filter(s => contains(s, { x: e.x, y: e.y, z: e.z + r }, 0)).length <= 1, 'one band at ' + r);
  }); assert.ok(sizes.has(3) && sizes.size > 1, 'also with a silent bell: ' + [...sizes]); assert.equal(ways.size, 2);
});

test('the great bell rings twice: the free slices of the second time are one walk away, and stand still from the first moment', () => {
  let n = 0; eachCue('bellhart', 10, c => {
    if (c.id !== 'knell') return; n++; const [a, b] = c.marks.map(whole), half = Math.PI / a.gap.n; assert.ok(Math.abs(Math.abs(offGap(b.gap, a.gap.yaw)) - half) < 1e-6);
    const way = (half - a.gap.angle / 2) * 5; assert.ok(way < 4.6 * (b.at - a.at) * .7, `${way.toFixed(1)} m at five metres`);
    for (const m of [a, b]) for (let i = 0; i < 3; i++) for (const r of [2.5, 6, 11]) assert.ok(!contains(m, spot(m, m.gap.yaw + i * Math.PI * 2 / 3, r), .3));
  }); assert.ok(n >= 5, n + ' times');
});

test('the furrows: all on its own ground, the boar runs just these lines and ends where the last one ends', () => {
  let n = 0, off = 0, end = null; eachCue('plough', 10, (c, e) => { if (c.id !== 'acre') return; n++; end = null; for (const s of c.marks.map(whole)) { const q = spot(s, s.yaw, s.range); assert.ok(Math.hypot(q.x - e.home.x, q.z - e.home.z) < 24); } }, (c, e) => {
    if (c.id !== 'acre' || e.broken > 0 || e.stun > 0) return; const l = c.marks.map(whole), side = Math.min(...l.map(s => { const x = e.x - s.x, z = e.z - s.z, f = Math.min(s.range, Math.max(0, x * Math.sin(s.yaw) + z * Math.cos(s.yaw))); return Math.hypot(x - Math.sin(s.yaw) * f, z - Math.cos(s.yaw) * f); })); off = Math.max(off, side);
    if (c.t > l[2].at + .3) { const q = spot(l[2], l[2].yaw, l[2].range); end = Math.hypot(e.x - q.x, e.z - q.z); assert.ok(end < .6, 'ends ' + end.toFixed(2)); }
  }); assert.ok(n >= 6, n + ' times'); assert.ok(off < .5, off.toFixed(2) + ' m beside its line');
});

test('a friend beside the fight sees every mark of the new blows, and the great bell where it swings', () => {
  const seen = {}, all = {}, swing = [0, 0]; let worst = 0;
  for (const id in OURS) for (let seed = 1; seed <= 6; seed++) {
    const S = createTeller(), T = createTale(), past = [], LATE = .6; let now = 0, said = -9; S.start(() => now * 1000);
    H.fight(id, 'good', { seed, watch: F => {
      now = F.frame / 60; S.watch({ F, kind: 'giant', on: true }); S.tick(250); const e = F.primary, c = e.cue, bell = (e.lies || []).find(q => q.id === 'swing' && !q.done && q.started);
      past.push({ t: now, id: c?.id, sure: c && c.t > .5 && c.t < c.duration, marks: c?.set ? c.marks.map(whole) : null, bell: bell && { x: bell.x, z: bell.z, t: bell.t } });
      if (S.waits && now - said >= .25) { said = now; const m = JSON.stringify(S.show()); S.sent(); assert.ok(m.length < 4000, 'small: ' + m.length); for (const f of JSON.parse(m).f || []) T.hear(f, now * 1000, 250); }
      if (now <= LATE) return; const f = T.at((now - LATE) * 1000, now * 1000); while (past[1]?.t <= now - LATE + 1e-9) past.shift(); const q = past[0]; if (!f) return;
      if (q.marks && q.sure && OURS[id].includes(q.id)) { all[q.id] = (all[q.id] || 0) + 1; const o = f.foes[0].cue; if (o?.id === q.id && o.set) { seen[q.id] = (seen[q.id] || 0) + 1; assert.equal(o.marks.length, q.marks.length, q.id);
        o.marks.map(whole).forEach((m, i) => { const w = q.marks[i]; assert.equal(m.kind, w.kind); assert.ok(Math.abs(m.at - w.at) < .03); assert.ok(Math.abs(m.range - w.range) < .06, q.id + ' range'); assert.ok(Math.hypot(m.x - w.x, m.z - w.z) < .6, q.id + ' place'); if (w.gap) assert.ok(Math.abs(offGap(m.gap, w.gap.yaw)) < .03, q.id + ' free'); else if (w.kind === 'lane') assert.ok(Math.abs(Math.sin(m.yaw - w.yaw)) < .03); }); } }
      if (q.bell?.t > 2) { swing[1]++; const b = f.foes[0].lies.find(s => s.id === 'swing'); if (b) { swing[0]++; worst = Math.max(worst, Math.hypot(b.x - q.bell.x, b.z - q.bell.z)); } }
    } });
  }
  for (const id of Object.values(OURS).flat()) assert.ok(seen[id] > .85 * all[id], `${id}: ${seen[id]} of ${all[id]}`);
  assert.ok(swing[1] > 200 && swing[0] > .85 * swing[1], 'bell ' + swing); assert.ok(worst < 1.2, 'bell off by ' + worst.toFixed(2));
});

// The owner, 25-12: "I want the giants to be hard, it is way too easy". Measured as the game does it: the animal and the strength from the ticket of the service.
test('hard, but to be won alone: a good player mostly, an ordinary one about half the time, a careless one hardly ever; no blow takes more than about a third', () => {
  for (const id of [...Object.keys(OURS), 'empress']) for (const gear of [1, 2]) { const won = {}, t = []; let most = 0; for (const who of ['good', 'normal', 'careless']) { won[who] = 0; const fights = { careless: 24, normal: 96, good: 192 }[who]; /* good, 1-1-2027: Bellhart was won 70 times in the first 96 and 230 in 288; the old attack 76 and 235; twenty-four say little: on other ground the same giant came out at 71 and at 88 of a hundred */ for (let seed = 1; seed <= fights; seed++) { const r = H.fight(id, who, { seed, gear, live: true, watch: F => { for (const v of F.events) if (v.type === 'hurt') most = Math.max(most, v.amount / F.hero.max); } }); if (r.result === 'win') { won[who] += 100 / fights; if (who === 'good') t.push(r.seconds); } } }
    const mid = t.sort((a, b) => a - b)[t.length >> 1], say = `${id}, gear ${gear}: ${JSON.stringify(won)} ${mid} s, most ${most}`; assert.ok(won.good >= 75, say); assert.ok(won.normal >= 30 && won.normal <= 82, say); assert.ok(won.careless <= 20, say); assert.ok(mid > 85 && mid < 165, say); assert.ok(most <= .36, say); }
});
test('the ticket of the service makes the giant that these fights use: nothing on it changes its life or its strength', () => {
  for (const id in OURS) { const at = live => { let F0; H.fight(id, 'good', { seed: 1, most: 2, live, watch: F => { F0 = F; } }); return F0; }, a = at(true), b = at(false); assert.equal(a.primary.max, b.primary.max); assert.equal(a.primary.level, b.primary.level); assert.equal(weightOf(a, a.primary), weightOf(b, b.primary)); assert.ok(weightOf(a, a.primary) !== 1); assert.ok(a.hero.max > b.hero.max * 1.2, 'who fights alone has more life'); }
});

test('only what is known is laid for a friend', () => { assert.equal(marksOf('gore', { x: 0, y: 0, z: 0, yaw: 0, duration: 1, phase: 1 }), null); });
