// The one that goes with you, in a fight: it runs to what you fight, bites on its own beat, does its skill, takes blows that reach it,
// and can fall. Fallen it lies there until the fight is over; the next fight it is well again (every ticket makes it new).
// No renderer, no clock: the same calls replay on the server. Where it stands is known here, so the picture follows it (pal_view.js).
import { Math } from './rt_exact.js';
import { skillOf } from '../echo/rules/grow.js';
import { BY_ID } from '../echo/rules/species.js';
import { DT, disc, dist, emit, yawTo, spot, trace, contains, turn } from './rt_space.js';
import { field, hit, heal } from './rt_hits.js';

export const PAL = { speed: 5.6, bite: 1.9, wind: .34, slow: .5, rest: .3, far: 12, lost: 15, safe: .6, takes: .7, first: 2.4 };
const GRID = 65536, even = v => (Math.round(v * GRID) || 0) / GRID;
const put = (c, q) => { c.x = even(q.x); c.y = q.y; c.z = even(q.z); };
export const isPal = c => !!c.pal;
export const readyPal = (c, i) => ({ ...c, hp: c.pal.hp, max: c.pal.hp, power: c.pal.power, x: undefined, y: undefined, z: undefined, yaw: 0, cue: null, move: null, windup: 0, broken: 0, bite: .8 + i, next: PAL.first, safe: 0, side: 1, stuck: 0, rest: 0, moving: 0 });

function beside(F, c) { const p = F.player; put(c, trace(F, p, (p.yaw || 0) + 1.9 * c.side, 1.4)); c.yaw = even(p.yaw || 0); }
function aimOf(F, c) {
  const p = F.player, t = F.target; if (t?.hp > 0 && !t.peaceful && dist(t, p) <= PAL.far) return t;
  let best = null, m = PAL.far; for (const e of F.enemies) { const d = dist(e, p); if (e.hp > 0 && !e.peaceful && !e.dummy && d < m) { m = d; best = e; } }
  return best;
}
const wide = e => e.r || (e.boss ? 1.6 : .5), own = c => BY_ID[c.species].stages[c.stage ? 1 : 0].r;
function go(F, c, goal, near) {
  const left = dist(c, goal); if (left <= near) { c.moving = 0; return true; }
  const step = Math.min(left, PAL.speed * DT), q = trace(F, c, yawTo(c, goal), step), done = dist(c, q);
  c.yaw = even(yawTo(c, goal)); put(c, q); c.moving = PAL.speed;
  if (done < step * .3) { c.stuck += DT; if (c.stuck > .5) { c.side = -c.side; c.stuck = 0; } } else c.stuck = 0;
  return false;
}
function strike(F, c) {
  const { target: e, skill } = c.cue, s = skillOf(c.species);
  if (!skill) { if (e.hp > 0 && F.visible(c, e)) { emit(F, 'pal', e, { from: c, pal: c, what: 'bite' }); hit(F, e, c.power, 'physical', 0, { from: c, stagger: 4 }); } return; }
  const n = c.power * s.k;
  emit(F, 'pal', c, { from: c, pal: c, what: 'done', skill: 0, kind: s.kind, element: s.element, range: 3 });
  if (s.kind === 'mend') { heal(F, F.hero.max * .1); c.hp = Math.min(c.max, c.hp + Math.round(c.max * .18)); }
  if (s.kind === 'guard') { const h = F.hero, v = Math.round(h.max * .12); h.shield = Math.max(h.shield, v); h.shieldMax = Math.max(h.shieldMax, h.shield); c.shield = Math.round(c.max * .2); emit(F, 'shield', F.player, { from: c }); }
  if (s.kind === 'wave' || s.kind === 'soak') {
    field(F, disc(e, s.kind === 'wave' ? 3 : 2), s.element, 0, DT, q => { for (const f of F.enemies) if (f.hp > 0 && !f.peaceful && contains(q, f) && F.visible(q, f)) { if (s.kind === 'soak') f.wet = Math.max(f.wet, 5); hit(F, f, n, s.element, 0, { from: c, stagger: 9 }); } });
  } else if (e.hp > 0 && F.visible(c, e)) hit(F, e, n, s.element, 0, { from: c, stagger: s.kind === 'strike' ? 16 : 6 });
}
export function stepPal(F, c, asked) {
  if (!Number.isFinite(c.x)) beside(F, c);
  if (!c.hp) { c.broken = 1; c.cue = null; c.moving = 0; return; }
  c.broken = 0; if (c.safe > 0) c.safe -= DT; if (c.rest > 0) c.rest -= DT;
  const p = F.player; if (dist(c, p) > PAL.lost || Math.abs(c.y - p.y) > 6) { beside(F, c); c.cue = null; }
  if (c.cue) {
    const q = c.cue; q.t += DT; c.windup = Math.min(1, q.t / q.duration); c.moving = 0;
    if (q.target.hp > 0) c.yaw = even(yawTo(c, q.target));
    if (!q.done && q.t >= q.duration - 1e-9) { q.done = true; strike(F, c); }
    if (q.t >= q.duration + PAL.rest) { c.cue = c.move = null; c.windup = 0; }
    return;
  }
  const e = F.hold && !asked ? null : aimOf(F, c);
  if (!e) { go(F, c, spot(p, (p.yaw || 0) + 1.9 * c.side, 1.5), .5); return; }
  // beside what you fight, never between you and it
  const near = wide(e) + own(c) + .75, d = dist(c, e), goal = spot(e, yawTo(e, p) + 1.15 * c.side, near);
  const there = go(F, c, goal, .35) || d <= near + .5 && Math.abs(turn(yawTo(e, c) - yawTo(e, p))) > .6;
  if (d > near + 1.2 || !there) return;
  c.moving = 0; c.yaw = even(yawTo(c, e));
  const skill = c.next <= F.t, s = skillOf(c.species); if (!skill && c.bite > F.t) return;
  const duration = skill ? PAL.slow : PAL.wind;
  c.cue = { id: 'pal', t: 0, duration, target: e, skill, done: false, light: false, lock: .5 }; c.move = skill && s.kind !== 'strike' ? 'pulse' : 'charge';
  c.bite = F.t + PAL.bite; if (skill) { c.next = F.t + s.every; emit(F, 'pal', c, { from: c, pal: c, what: 'skill', kind: s.kind, element: s.element, name: s.name }); }
}
// A blow of an animal that reaches it. Each mark once; what lies there longer again after a while.
export function palHurt(F, s) {
  for (const c of F.companions) {
    if (!c.pal || !(c.hp > 0) || c.safe > 0 || F.result || !Number.isFinite(c.x) || !contains(s, c) || !F.visible(s.source, c, true) || s.low && c.y - F.floor(c.x, c.z, c.y) > .65) continue;
    if (s.pals?.includes(c) && s.move !== 'pool') continue;
    (s.pals ||= []).push(c); c.safe = PAL.safe;
    let n = Math.max(1, Math.round(s.damage * PAL.takes)); const off = Math.min(n, c.shield || 0); c.shield = (c.shield || 0) - off; n -= off;
    if (!n) continue;
    c.hp = Math.max(0, c.hp - n); emit(F, 'pal', c, { from: s.source, pal: c, what: c.hp ? 'hurt' : 'fall', amount: n });
    if (!c.hp) { c.broken = 1; c.cue = c.move = null; c.windup = 0; }
  }
}
