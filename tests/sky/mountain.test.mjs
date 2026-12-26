// WOLKENTUIN: the blows the giants of the dark mountain only have since they fight in three acts (combat/rt_mountain.js), in whole fights by the real rules,
// and what a friend beside the fight sees of them. How it looks and feels on a phone is not judged here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';
import { CAVE, CROSS, DARK, GULP, HALF, HALL, LAMP, REEL, ROWS, SIGN, WHIRL, marksOf } from '../../web/sky/combat/rt_mountain.js';
import { contains, offGap, spot } from '../../web/sky/combat/rt_space.js';
import { CLIPS } from '../../web/sky/combat/view_mountain.js';
import { createTale, createTeller } from '../../web/sky/echo/mates_say.js';

const H = await load(), OURS = { krakel: ['rows', 'reel', 'cavein'], diepbek: ['lamp', 'gulp', 'maelstrom'], holle: ['crosses', 'halves', 'eclipse'] }, whole = s => ({ ...s, ...(s.full || {}) });
const eachCue = (id, seeds, start, step) => { for (let seed = 1; seed <= seeds; seed++) { let cue = null; H.fight(id, 'good', { seed, watch: F => { const c = F.primary.cue; if (c && c !== cue && OURS[id].includes(c.id)) start(c, F.primary, F); cue = c; if (c && OURS[id].includes(c.id)) step?.(c, F.primary, F); } }); } };
const at = (e, yaw, r) => { const q = spot(e, yaw, r); return { ...q, y: e.y }; };

test('every mark shows itself at least a second before it lands; every blow has a picture of its own', () => {
  const n = {}; for (const id in OURS) { for (const k of OURS[id]) assert.ok(CLIPS[id][k], k); eachCue(id, 8, c => { n[c.id] = (n[c.id] || 0) + 1; assert.ok(c.duration >= SIGN, c.id + ' ' + c.duration); let was = 0; for (const s of c.marks) { assert.ok(s.at - (s.wait || 0) >= SIGN - 1e-9, c.id); assert.ok(s.at >= was, c.id); was = s.at; } }); }
  for (const id of Object.values(OURS).flat()) assert.ok(n[id] >= 5, id + ' ' + n[id]);
});

test('KRAKEL, the rows: what is hit now was free a moment ago, and one step aside is always enough', () => {
  let n = 0; const first = new Set(); eachCue('krakel', 10, (c, e) => {
    if (c.id !== 'rows') return; n++; first.add(c.first); const l = c.marks.map(whole), times = [...new Set(l.map(s => s.at))]; assert.equal(times.length, ROWS.times);
    for (let x = -4.6; x < 4.7; x += .3) { const p = at(at(e, c.yaw, 5), c.yaw + Math.PI / 2, x), hit = times.map(t => l.some(s => s.at === t && contains(s, p))); for (let i = 1; i < 3; i++) assert.ok(!(hit[i] && hit[i - 1]), 'never twice behind each other at ' + x); }
    for (let i = 1; i < 3; i++) assert.ok(times[i] - times[i - 1] >= .9);
  }); assert.ok(n >= 5, n + ' times'); assert.equal(first.size, 2, 'it begins in your row, or beside it');
});

test('KRAKEL, the reel: four quarters that cover everything once, one after another in one direction, from where you stand; it looks where it strikes', () => {
  let n = 0, off = 0, seen = 0; const ways = new Set(); eachCue('krakel', 10, (c, e, F) => {
    if (c.id !== 'reel') return; n++; ways.add(c.first); const l = c.marks.map(whole); assert.equal(l.length, 4); assert.ok(contains(l[0], F.player) || Math.hypot(F.player.x - e.x, F.player.z - e.z) > REEL.range - .1);
    for (let i = 0; i < 24; i++) { const p = at(e, i * Math.PI / 12 + .07, 5), hits = l.filter(s => contains(s, p)).length; assert.ok(hits >= 1 && hits <= 2, 'everywhere once: ' + hits); }
    const gone = at(e, l[0].yaw - c.first * Math.PI / 4 * 1.15, 4); assert.ok(!contains(l[0], gone) && !contains(l[1], gone), 'against its turning you are safe until the last quarter'); assert.ok(l[3].at - l[0].at > 2);
  }, (c, e) => { if (c.id !== 'reel') return; const s = c.marks.map(whole).find(m => m.at > c.t && m.at - c.t < .02); if (s && s.at > c.duration) { seen++; off = Math.max(off, Math.abs(offGap({ yaw: s.yaw }, e.yaw))); } });
  assert.ok(n >= 5, n + ' times'); assert.equal(ways.size, 2); assert.ok(seen > 5 && off < .4, 'looks ' + off.toFixed(2) + ' beside it');
});

test('KRAKEL, the roof: under the beams it is dry, and what the beams hit is dry everywhere else', () => {
  let n = 0; eachCue('krakel', 10, (c, e) => {
    if (c.id !== 'cavein') return; n++; const [roof, ...beams] = c.marks.map(whole); assert.equal(beams.length, 3); assert.equal(beams[0].at, roof.at + CAVE.again);
    for (let i = 0; i < 72; i++) for (const r of [2.5, 6, 11]) { const p = at(e, i * Math.PI / 36, r), a = contains(roof, p), b = beams.some(s => contains(s, p)); assert.ok(a || b); if (i % 6 === 0 && a && b) assert.ok(Math.abs(offGap(roof.gap, i * Math.PI / 36)) < roof.gap.angle / 2 + .1); }
    const way = (roof.gap.angle / 2 + .1) * 4; assert.ok(way < 4.6 * CAVE.again * .7, 'out again in ' + way.toFixed(1) + ' m at four metres');
  }); assert.ok(n >= 5, n + ' times');
});

test('KRAKEL, the loose roof: a tile falls where you stood a second and a half ago, one at a time', () => {
  let n = 0; const seen = new Set(); for (let seed = 1; seed <= 3; seed++) H.fight('krakel', 'good', { seed, watch: F => { const l = F.warnings.filter(s => s.id === 'loose'); assert.ok(l.length < 2); for (const s of l) if (!seen.has(s)) { seen.add(s); n++; assert.ok(s.at >= 1.4); assert.ok(Math.hypot(s.x - F.player.x, s.z - F.player.z) < .4); } } }); assert.ok(n > 12, n + ' tiles');
});

test('DIEPBEK, the lamp: the light stays on its island and off its body, and you can walk from one round to the next', () => {
  let n = 0, near = 0; eachCue('diepbek', 10, (c, e, F) => {
    if (c.id !== 'lamp') return; n++; const l = c.marks.map(whole); assert.equal(l.length, 3); const from = Math.hypot(l[0].x - F.player.x, l[0].z - F.player.z), o = e.yard || e.home; if (from < 3) near++;
    assert.ok(from - LAMP.light < 4.6 * (l[0].at - .4) * .9, 'to the light: ' + from.toFixed(1));
    l.forEach((s, i) => { assert.ok(!contains(s, { x: s.x, y: s.y, z: s.z }) && contains(s, at(s, 1, LAMP.light + 1))); assert.ok(Math.hypot(s.x - o.x, s.z - o.z) < 8.8, 'on the island'); assert.ok(Math.hypot(s.x - e.x, s.z - e.z) > LAMP.from - 1.2, 'not under it'); if (i) { const d = Math.hypot(s.x - l[i - 1].x, s.z - l[i - 1].z); assert.ok(Math.abs(d - LAMP.step) < .02); assert.ok(d < 4.6 * LAMP.every * .7); } });
  }); assert.ok(n >= 5 && near > .7 * n, `${near} of ${n} near`);
});

test('DIEPBEK, the throat: it draws you in more slowly than you walk, never over an edge; the way back out is beside its line', () => {
  let n = 0, drawn = 0; eachCue('diepbek', 10, (c, e) => { if (c.id !== 'gulp') return; n++; const [a, b] = c.marks.map(whole); assert.equal(b.at, a.at + GULP.back); assert.equal(a.range, GULP.range); assert.ok(!contains(b, at(e, c.yaw + GULP.wide / 2 + .4, 4))); }, (c, e, F) => { if (c.id === 'gulp' && c.t > .5 && c.t < c.duration) drawn++; assert.ok(Math.abs(F.player.y - e.y) < 2.5); });
  assert.ok(n >= 5 && drawn > 100); assert.ok(GULP.pull < 4.6 * .6);
});

test('DIEPBEK, the lake that turns: the free ways turn on in one direction, so little that you walk along with them', () => {
  let n = 0; const ways = new Set(); eachCue('diepbek', 10, (c, e) => { if (c.id !== 'maelstrom') return; n++; ways.add(c.first); const l = c.marks.map(whole); assert.equal(l.length, 3); for (let i = 1; i < 3; i++) { const d = offGap({ yaw: l[i - 1].gap.yaw }, l[i].gap.yaw); assert.ok(Math.abs(Math.abs(d) - WHIRL.turn) < 1e-6); } assert.ok(4 * WHIRL.turn < 4.6 * WHIRL.every * .6); for (const s of l) assert.ok(!contains(s, at(e, s.gap.yaw, 4)) && contains(s, at(e, s.gap.yaw + Math.PI / 3, 4))); });
  assert.ok(n >= 5, n + ' times'); assert.equal(ways.size, 2);
});

test('DIEPBEK, the lake that breathes: it comes over the edge and goes back; the middle of the island always stays dry', () => {
  let n = 0; const seen = new Set(), inner = new Set(); for (let seed = 1; seed <= 3; seed++) H.fight('diepbek', 'good', { seed, watch: F => { const l = F.warnings.filter(s => s.id === 'lake'); assert.ok(l.length < 2); for (const s of l) if (!seen.has(s)) { seen.add(s); n++; inner.add(s.inner.toFixed(1)); assert.ok(s.at >= 1.5 && s.inner > 4.5); } } }); assert.ok(n > 4, n + ' times'); assert.ok(inner.size >= 2);
});

test('HOLLE, the cross: it lies where you stand and turns an eighth each time; between its lines there is always room', () => {
  let n = 0; const ways = new Set(); eachCue('holle', 10, (c, e, F) => { if (c.id !== 'crosses') return; n++; ways.add(c.first); const l = c.marks.map(whole), times = [...new Set(l.map(s => s.at))]; assert.equal(l.length, 6); assert.equal(times.length, 3); assert.ok(l.slice(0, 2).every(s => contains(s, F.player)), 'where you stand');
    for (let i = 0; i < 3; i++) { if (i) assert.ok(times[i] - times[i - 1] >= .9); let free = 0; for (let k = 0; k < 24; k++) if (!l.some(s => s.at === times[i] && contains(s, at(c.ring, k * Math.PI / 12, 3.4)))) free++; assert.ok(free >= 8, free + ' of 24 free'); } assert.ok(3.4 * Math.PI / 4 < 4.6 * CROSS.every * .7); });
  assert.ok(n >= 5, n + ' times'); assert.equal(ways.size, 2);
});

test('HOLLE, the moon: first the half you stand in, then the other, then the first; from its line it is one step', () => {
  let n = 0; eachCue('holle', 10, (c, e, F) => { if (c.id !== 'halves') return; n++; const l = c.marks.map(whole); assert.equal(l.length, 3); for (let k = 0; k < 24; k++) { const p = at(e, c.yaw + k * Math.PI / 12 + .13, 5), h = l.map(s => contains(s, p)); assert.equal(h[0], h[2]); assert.ok(h[0] || h[1]); } assert.ok(l[1].at - l[0].at >= HALF.every - .001); }); assert.ok(n >= 5, n + ' times');
});

test('HOLLE, the eclipse: a free way, then close by, then away; there is time to walk every step of it', () => {
  let n = 0; eachCue('holle', 10, (c, e) => { if (c.id !== 'eclipse') return; n++; const [a, b, d] = c.marks.map(whole); assert.ok(!contains(a, at(e, a.gap.yaw, 4))); assert.ok(!contains(b, at(e, 1, DARK.near - 1)) && contains(b, at(e, 1, DARK.near + 1))); assert.ok(contains(d, at(e, 1, DARK.away - .5)) && !contains(d, at(e, 1, DARK.away + 1))); assert.ok(b.at - a.at >= 1.4 && d.at - b.at >= 1.4); assert.ok(DARK.away + .5 - 3 < 4.6 * DARK.every * .7); }); assert.ok(n >= 5, n + ' times');
});

test('HOLLE stays in the middle of its hall, away from the way out, whatever you do', () => {
  let far = 0; for (const who of ['good', 'normal', 'careless']) for (let seed = 1; seed <= 6; seed++) H.fight('holle', who, { seed, above: seed % 2 * 6, watch: F => { const e = F.primary; far = Math.max(far, Math.hypot(e.x - e.yard.x, e.z - e.yard.z)); } }); assert.ok(far <= HALL + .6, far.toFixed(1));
});

// The lead, 26-12: "Holle must stay possible for a player of level 36-40".
test('HOLLE can be beaten by a player of level 36 to 40, also an ordinary one', () => {
  for (const above of [6, 10]) { let w = 0; for (let seed = 1; seed <= 20; seed++) w += H.fight('holle', 'normal', { seed, gear: 1, above, live: true }).result === 'win'; assert.ok(w >= 8, `level ${30 + above}: ${w} of 20`); }
});

test('a friend beside the fight sees every mark of the new blows, and whose floor it is', () => {
  const seen = {}, all = {}; let floors = 0;
  for (const id in OURS) for (let seed = 1; seed <= 6; seed++) {
    const S = createTeller(), T = createTale(), past = [], LATE = .6; let now = 0, said = -9; S.start(() => now * 1000);
    H.fight(id, 'good', { seed, watch: F => {
      now = F.frame / 60; S.watch({ F, kind: 'giant', on: true }); S.tick(250); const c = F.primary.cue;
      past.push({ t: now, id: c?.id, sure: c && c.t > .5 && c.t < c.duration, marks: c?.set ? c.marks.map(whole) : null });
      if (S.waits && now - said >= .25) { said = now; const m = JSON.stringify(S.show()); S.sent(); assert.ok(m.length < 4000, 'small: ' + m.length); for (const f of JSON.parse(m).f || []) T.hear(f, now * 1000, 250); }
      if (now <= LATE) return; const f = T.at((now - LATE) * 1000, now * 1000); while (past[1]?.t <= now - LATE + 1e-9) past.shift(); const q = past[0]; if (!f) return; if (f.foes[0].lies.some(s => s.started)) floors++;
      if (q.marks && q.sure && OURS[id].includes(q.id)) { all[q.id] = (all[q.id] || 0) + 1; const o = f.foes[0].cue; if (o?.id === q.id && o.set) { seen[q.id] = (seen[q.id] || 0) + 1; assert.equal(o.marks.length, q.marks.length, q.id);
        o.marks.map(whole).forEach((m, i) => { const w = q.marks[i]; assert.equal(m.kind, w.kind); assert.ok(Math.abs(m.at - w.at) < .03); assert.ok(Math.abs(m.range - w.range) < .06, q.id + ' range'); assert.ok(Math.hypot(m.x - w.x, m.z - w.z) < .6, q.id + ' place'); if (w.gap) assert.ok(Math.abs(offGap(m.gap, w.gap.yaw)) < .03, q.id + ' free'); else if (w.kind === 'cone' || w.kind === 'lane') assert.ok(Math.abs(Math.sin(m.yaw - w.yaw)) < .03, q.id + ' way'); }); } }
    } });
  }
  for (const id of Object.values(OURS).flat()) assert.ok(seen[id] > .85 * all[id], `${id}: ${seen[id]} of ${all[id]}`); assert.ok(floors > 200, 'floor ' + floors);
});

// The owner, 25-12: "I want the giants to be hard, it is way too easy". Measured as the game does it: the animal and the strength from the ticket of the service.
test('hard, but to be won alone: a good player mostly, an ordinary one about half the time, a careless one hardly ever; no blow takes more than two fifths', () => {
  for (const id of Object.keys(OURS)) for (const gear of [1, 3]) { const won = {}, t = []; let most = 0; for (const who of ['good', 'normal', 'careless']) { won[who] = 0; for (let seed = 1; seed <= 24; seed++) { const r = H.fight(id, who, { seed, gear, live: true, watch: F => { for (const v of F.events) if (v.type === 'hurt') most = Math.max(most, v.amount / F.hero.max); } }); if (r.result === 'win') { won[who] += 100 / 24; if (who === 'good') t.push(r.seconds); } } }
    const mid = t.sort((a, b) => a - b)[t.length >> 1], say = `${id}, gear ${gear}: ${JSON.stringify(won)} ${mid} s, most ${most}`; assert.ok(won.good >= 75, say); assert.ok(won.normal >= 30 && won.normal <= 82, say); assert.ok(won.careless <= 20, say); assert.ok(mid > 85 && mid < 140, say); assert.ok(most <= .42, say); }
});

test('only what is known is laid for a friend', () => { assert.equal(marksOf('quake', { x: 0, y: 0, z: 0, yaw: 0, duration: 1, phase: 1 }), null); });
