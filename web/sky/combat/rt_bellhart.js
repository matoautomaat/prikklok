// Bellhart, the stag of Bellwater Reach: what is only true of it. Its blows stand in rt_threats.js, its strings in rt_kits.js, its body in view_bellhart.js.
//   sweep   head down, one side of the antlers raised: under the raised side you are safe (a gap in the cone)
//   rush    the line stands still 0,32 s before it goes · stomp: the lifted forefoot, round itself
//   rings   from 65 % on the loose bell answers every stomp: 1,3 s later a ring on the place of that stomp. It is shown from the moment the hoof comes down;
//           outside it it is always safe, and nothing else begins before it has rung. Below 30 % the other bell hangs over the shelf and swings (rt_peril.js 'swing')
//   peal, knell: rt_autumn.js
//   bells   blows on the neck loosen a bell: the one on the side where you stand. It then says nothing for 12 s, and one knee gives way for 1,6 s
//   ground  4 s outside it and it goes back to its water: no win, no loss
// Part of what the service plays again: no clock, no chance of its own but F.rand.
//   events: bell { side, time } · regrow { side } · knee { time } · toll { side, shape } (a ring is on its way)
import { Math } from './rt_exact.js';
import { DT, disc, dist, emit, turn, yawTo } from './rt_space.js';
import { bared } from './rt_flinch.js'; // FLINCH
import { hurt } from './rt_hits.js';
import { shown } from './rt_autumn.js'; // AUTUMN
import { sweep } from './rt_peril.js';

export const ID = 'bellhart';
export const SILENT = 12, KNEE = 1.6, LOOSE = .12, FRONT = 1.15; // seconds; seconds; share of its life in blows on the neck; how far beside its nose still counts as the neck, radians
export const TOLL = { l: 1.3, range: 4.3, power: 38 }; // seconds after the stomp, metres, strength
export const RAISED = { yaw: 1.12, angle: 1.05 }; // the safe side of a sweep
export const GROUND = 20, GONE = 4; // metres from its place, seconds
export const PARTS = [.65, .3], LIFE = 1.15; // its life against that of the other giants: measured with a slow and forgetful player (tests/sky/bellhart_people.mjs)
export const TOWER = { x: 8, z: 11.5 }; // the split tower stands behind its place: it stops before it, or it would stand in the wall and see nothing
export const hart = e => e?.boss === ID;
export const silent = (e, side) => (e.mute?.[side] || 0) > 0;

export function raise(F, e, q) { // which side of the antlers goes up, chosen once a sweep
  q.raise ||= F.rand() < .5 ? -1 : 1;
  for (const s of q.marks) s.gap = { yaw: turn(q.yaw + q.raise * RAISED.yaw), angle: RAISED.angle, side: q.raise };
}
// A stomp came down: the bells that still hang answer it.
export function stomped(F, e, q) {
  const s = q.marks[0]; if (e.phase < 2 || silent(e, 'l')) return;
  sweep(F, e, false); toll(F, e, 'l', { x: s.x, y: s.y, z: s.z }); e.rest = Math.max(e.rest, TOLL.l); // AUTUMN: one ring at a time, and the floor it left behind makes room for it
}
function toll(F, e, side, at) {
  const s = { source: e, element: 'lightning', move: 'blast', damage: Math.round(TOLL.power * (1 + .014 * (e.level - 1))), progress: 0, locked: true, at: TOLL[side], t: 0, toll: side, ...disc(at, TOLL.range) };
  (e.tolls ||= []).push(s); F.warnings.push(s); emit(F, 'toll', e, { from: e, side, shape: s });
}
const drop = (F, s) => { const i = F.warnings.indexOf(s); if (i >= 0) F.warnings.splice(i, 1); };
export function hush(F, e, side) { if (side === 'r') sweep(F, e); if (e.tolls?.length) e.tolls = e.tolls.filter(s => { if (side && s.toll !== side) return true; drop(F, s); return false; }); }
// Once a step, after everything else of it.
export function bells(F, e) {
  shown(e);
  if (!e.hp || F.result) { hush(F, e); return; }
  if (Math.abs(e.x - e.home.x) < TOWER.x && e.z < e.home.z - TOWER.z) e.z = e.home.z - TOWER.z;
  for (const side of ['l', 'r']) if (silent(e, side) && (e.mute[side] -= DT) < 1e-8) { e.mute[side] = 0; emit(F, 'regrow', e, { from: e, side }); }
  if (e.knee > 0) e.knee = Math.max(0, e.knee - DT);
  if (!e.tolls?.length) return;
  for (const s of e.tolls) {
    s.t += DT; s.progress = Math.min(1, s.t / s.at); if (s.t + 1e-8 < s.at) continue;
    s.started = s.done = true; emit(F, 'impact', s, { shape: { ...s }, element: s.element, from: e }); hurt(F, s); drop(F, s);
  }
  e.tolls = e.tolls.filter(s => !s.done);
}
// A blow of yours reached it. -> true: a bell came loose
export function onNeck(F, e, amount, secondary) {
  if (secondary || e.knee > 0 || silent(e, 'l') && silent(e, 'r')) return false;
  const way = turn(yawTo(e, F.player) - e.yaw); if (!(e.weak > 0) && Math.abs(way) > FRONT) return false;
  e.neck = (e.neck || 0) + amount; if (e.neck < e.max * LOOSE) return false;
  e.neck = 0; const own = way >= 0 ? 'l' : 'r', side = silent(e, own) ? own === 'l' ? 'r' : 'l' : own; // it looks along +z: its left is at the +x side
  (e.mute ||= { l: 0, r: 0 })[side] = SILENT; e.knee = KNEE; bared(e, KNEE); /* FLINCH */ hush(F, e, side);
  emit(F, 'bell', e, { side, time: SILENT }); emit(F, 'knee', e, { time: KNEE });
  return true;
}
// Outside its ground for four seconds.
export function strayed(F) {
  const e = F.primary, p = F.player, out = dist(p, e.home) > GROUND || Math.abs(p.y - e.home.y) > 3.4;
  return (F.outside = out ? (F.outside || 0) + DT : 0) > GONE;
}
