// THE NORMAL ATTACK of every ordinary monster (the owner, 26-12-2026: "they should have normal attacks too, and normal attacks you can't dodge ...
// those red attacks, maybe like 2 of those"). Not for giants, lords, helpers and practice.
//   normal  every BEAT seconds it steps in and strikes with its body, or shoots. No red on the floor. Are you within its reach when it lands, then it hits: a dodge
//           does not help, only being further away. Armour, shield and block count. It never breaks off what you are doing.
//   red     at most two abilities each (KITS in rt_kits.js), each with its own cooldown, never the first thing it does, never two in a row,
//           of a whole group one at a time. They hit hard, and the dodge works on them as always.
// No clock, chance only from F.rand: the service plays the same fight again.
import { Math } from './rt_exact.js';
import { DT, clamp, disc, dist, emit, spot, trace, yawTo } from './rt_space.js';
import { hurt } from './rt_hits.js';
import { rate, walk } from './rt_walk.js';
import { full, herded } from './rt_herd.js'; // PACKS
import { paceOf, swarm } from './rt_keen.js';
import { plainBy } from './rt_gap.js'; // GAP

export const HIT = {
  power: 2.75, sign: .4, far: .5, lock: .7, // its strength (times the force of its kind), seconds you see it coming, the same for a shot, the part of it in which it still steps in
  step: 3, near: 1.3, start: .85, high: 1.7, // metres a second it steps in, how close it comes, from which part of its reach it begins, how high above it you are out of reach
  grow: [[4, .55], [5, .625], [10, .85], [20, .78], [30, 1.12], [35, 1.5], [40, 1.55]], // so many times as strong by the level of the monster, on top of what a level gives anyway: soft for who begins, whole from ten on
  three: [[8, 1], [10, 1.27], [20, 1.27], [30, 1.7], [40, 1.45]], // and so many times when three of them come together: whoever has the spells of these levels would sweep them away
  least: 1.6, most: 2.7, // seconds between two of one monster, whatever its mood
  room: [0, .85, .85, .75, .65], // seconds between two of different monsters, by how many there are
};
export const RED = {
  inside: .7, // in a room of the haunted house all these times are this much shorter
  power: 1.04, // so much harder than when they came all the time
  first: [2.4, 5.5], spread: 1.5, // seconds before its first and its other one
  again: 4.5, alone: 8, // so long after a red one of its own at least; and never two in a row, unless it could not strike in between for so long
  apart: 3, // and after one of somebody else
};
export const LONG = 3.5; // seconds without a blow of its own: then nothing keeps the next normal one from coming down, however many spells you have
const MOODY = { wild: .88, tired: 1.12, sly: 1 };
const alive = F => { let n = 0; for (const e of F.enemies) if (e.hp > 0 && !e.peaceful && !e.dummy && e.side !== 'friend') n++; return n; };
const red = q => q.hp > 0 && (q.string || q.cue && !q.cue.plain);

// -> one of its two abilities, or null
const soon = F => F.inside ? RED.inside : 1; // SIGHT: in a house a red one waits until the lens sees it, so it is ready a little earlier
export function ability(F, e, d, kit) {
  e.cools ||= [0, 1].map(i => RED.first[i] + RED.spread * F.rand());
  if (!(e.strikes > 0) && !(F.t > (e.redAt || 0) + (held(F, e) ? RED.again : RED.alone) * soon(F))) return null;
  if (F.t < (e.redAt || 0) + RED.again * soon(F) || F.t < (F.redAt || 0) + RED.apart * soon(F) || F.enemies.some(q => q !== e && red(q))) return null;
  const off = F.read.off > 1 ? 3 : 0, list = [];
  kit.strings.forEach((s, i) => { if (F.t >= e.cools[i] && d >= s.from && d <= s.to + (s.to > 5 ? off : 0)) list.push(i); });
  return list.length ? kit.strings[list.length > 1 && (e.met || F.rand() < .3) && F.rand() < .5 ? list[1] : list[0]] : null;
}
export function used(F, e, s, kit) { // it has begun one
  const i = kit.strings.indexOf(s); if (i < 0) return; e.cools ||= [0, 0];
  e.cools[i] = F.t + s.cool * soon(F) * (.9 + .2 * F.rand()); e.strikes = 0; e.redAt = F.redAt = F.t;
}
export const near = (e, kit) => kit.plain.reach * (kit.plain.far ? 1 : HIT.start);
export const held = (F, e) => F.t - (e.done || 0) > LONG;
// May it strike now? Its blow never falls together with that of another one.
export function may(F, e) {
  const at = F.t + HIT.sign;
  if (at < (F.hitAt || 0)) return false;
  let n = 0; for (const q of F.enemies) if (q !== e && q.hp > 0 && q.cue?.plain) n++;
  if (full(F, e)) return false; // PACKS
  return n < (swarm(F, e) > .4 ? 2 : 1);
}
// It comes to where it can reach you; quickest when your spells kept it off for long, never after somebody who only runs away.
export function come(F, e, d, kit) { if (d > near(e, kit) - .1) walk(F, e, yawTo(e, F.player), held(F, e) && e.firm > 0 ? 7.6 : Math.min(6.2, kit.gait * (F.read.off > 1 || F.read.fled > .25 ? 1.8 : 1.5))); }

const along = (l, x) => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x <= l[i][0]) return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); return l.at(-1)[1]; };
export const grown = e => along(HIT.grow, e.level) * (e.pack > 2 && !herded(e) /* PACKS: theirs are in rt_herd.js */ ? along(HIT.three, e.level) : 1);
export function strike(F, e, kit, share, then, element = 'physical') { // what comes from its body is physical, what it shoots is of its own element
  const k = kit.plain, duration = k.far ? HIT.far : HIT.sign, yaw = yawTo(e, F.player);
  const level = plainBy(F, e), damage = HIT.power * k.force * grown(level < e.level ? { ...e, level } : e) * (1 + .014 * Math.min(60, level - 1)) * share; // GAP
  const s = { source: e, element, move: k.far ? 'bolt' : 'tail', plain: true, damage, progress: 0, locked: false, at: duration, projectile: !!k.far, low: false, ...disc(e, k.reach), yaw };
  e.cue = { id: k.id, move: s.move, element, duration, damage, range: k.reach, size: 1, rest: 1, t: 0, marks: [s], yaw, own: false, light: true, plain: true, far: !!k.far, step: 0, lock: HIT.lock, arc: 0, side: 1, open: (then?.open || 0) * DT, after: then?.after || null };
  if (held(F, e)) { e.firm = Math.max(e.firm || 0, duration + .1); e.nerve = Math.max(e.nerve || 0, duration + .1); }
  e.move = s.move; e.windup = 0; e.sequence++; F.hitAt = F.t + duration + (HIT.room[Math.min(HIT.room.length, alive(F)) - 1] || 0);
  emit(F, 'warn', e, { from: e, element, shape: s, plain: true });
}
// One step of it. -> true when it has landed
export function swing(F, e, q) {
  const dt = rate(e), p = F.player, s = q.marks[0]; q.t += dt; e.windup = clamp(q.t / q.duration, 0, 1); s.progress = e.windup;
  const d = dist(e, p); e.yaw = q.yaw = s.yaw = yawTo(e, p);
  if (q.t < q.duration * q.lock) { if (!q.far && !e.stationary && d > HIT.near) Object.assign(e, trace(F, e, q.yaw, Math.min(d - HIT.near, HIT.step * dt))); } else s.locked = true;
  s.x = e.x; s.y = e.y; s.z = e.z;
  if (q.t + 1e-8 < q.duration) return false;
  s.started = true; F.blow = { e, t: F.t, big: false };
  emit(F, 'impact', s, { shape: { ...s }, element: q.element, from: e, plain: true });
  if (dist(e, p) <= q.range && Math.abs(p.y - e.y) < (q.far ? 9 : HIT.high)) { const n = F.events.length; hurt(F, s); if (F.events.slice(n).some(v => v.type === 'hurt' && v.from === e)) q.landed = true; }
  return true;
}
// Afterwards: until its next one.
export function landed(F, e, q, kit) {
  e.cue = e.move = null; e.windup = 0; e.strikes = (e.strikes || 0) + 1; e.count = (e.count || 0) + 1; e.whole = true; e.done = F.t; e.landed = !!q.landed;
  e.rest = clamp(kit.plain.beat * paceOf(F, e) * (MOODY[e.mood] || 1), HIT.least, HIT.most) * (.94 + .12 * F.rand()) - q.duration;
  if (q.open) { e.open = q.open; e.soft = true; e.shaken = false; e.held = 0; e.rest = Math.max(e.rest, e.open); } // after its habit: now it is your turn, hit or not
  e.wheel = F.rand() < .3 ? -(e.wheel || 1) : e.wheel || 1;
}
