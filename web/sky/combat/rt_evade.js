// The smart dodge (the owner, 25-12): you press, and it works out the way out of the one attack that is about to reach you.
//   a straight attack      to the side, out of the line, to the side you already stand nearest to; dead in front: to the left
//   something on your left to the right, and the other way round
//   a blow on top of you   back, away from the animal
//   a shower, two animals  the way that is clear of all of it; never off an edge or into a wall
// Your stick counts: where you point is where you go, as long as that brings you out. Otherwise the open way nearest to it.
// One press is one attack: from that moment it no longer turns after you, and it cannot hurt you while you roll. Is there no way out
// (a wave, a wall behind you), then that one attack goes past you. Walk back into it afterwards and it does hurt.
// Part of what the service plays again: no clock, no chance of its own.
import { Math } from './rt_exact.js';
import { dist, offGap, spot, trace, turn, yawTo } from './rt_space.js';

export const EVADE = {
  plain: 2.97, far: 4.7, near: 2.2, // metres: an ordinary dodge; the longest one, for a way out that is further off; the shortest, when you leave it to the game and are out soon
  body: .4, // clear of the edge by so much
  soon: 1.6, // seconds: what lands later than this is not what you dodge
  giant: .6, // a giant's attack without a way out only goes past you when you press this late
  step: .25,
};
const RUN = 14, SWELL = 8.5; // metres a second of a charge and of a wave: only for the order in which they arrive
const WAYS = Array.from({ length: 16 }, (_, i) => i * Math.PI / 8);

// Would you be hurt there? m: metres wider than the shape itself. A wave counts as all the ground it still has to cross.
export function reached(s, p, m = 0) {
  if (s.route) return s.tagged ? false : reached(s.route, p, m);
  const x = p.x - s.x, z = p.z - s.z, d = Math.hypot(x, z), wave = s.move === 'wave', far = wave ? Math.max(s.range, s.source?.cue?.range || 0) : s.range;
  if (!(far > 0)) return false;
  if (s.kind === 'lane') {
    const u = Math.sin(s.yaw), v = Math.cos(s.yaw), along = x * u + z * v;
    return along >= -m && along <= far + m && Math.abs(x * v - z * u) <= s.width / 2 + m;
  }
  if (d > far + m) return false;
  const slack = d > m ? Math.asin(m / d) : Math.PI;
  if (s.gap && d > 1 && Math.abs(offGap(s.gap, Math.atan2(x, z))) <= s.gap.angle / 2 - slack) return false;
  if (s.kind === 'cone') return d <= m || Math.abs(turn(Math.atan2(x, z) - s.yaw)) <= s.angle / 2 + slack;
  return s.kind !== 'ring' || d >= (s.inner || 0) - m || wave && !s.started;
}
// Seconds until it reaches you, where you stand now.
function until(s, p) {
  const e = s.source, q = e?.cue, d = dist(s, p);
  if (e?.tide?.shape === s) return Math.max(0, e.tide.sign - e.tide.t) + (e.tide.back ? s.z - p.z : p.z - s.z) / 19;
  const left = Math.max(0, s.at - (q?.marks.includes(s) ? q.t : s.t || 0));
  return left + (s.move === 'charge' ? d / RUN : s.move === 'wave' ? Math.max(0, d - (s.started ? s.range : 1)) / SWELL : 0);
}
const live = s => !s.done && s.source?.hp > 0 && (!s.tagged || s.move === 'pool' || s.move === 'star');

// -> null: nothing is coming. Else { yaw, stride, marks }: where to, how much longer than an ordinary dodge, and the attack it is about.
export function wayOut(F, stick) {
  const p = F.player; let first = null, when = EVADE.soon;
  for (const s of F.warnings) {
    if (!live(s)) continue;
    const q = s.source.cue, t = until(s, p); // a quick blow still steps in, until its line stands still
    if (t < when && reached(s, p, EVADE.body + (q && !s.locked ? q.step : 0))) { first = s; when = t; }
  }
  if (!first) return null;
  const e = first.source, marks = e.cue?.marks.includes(first) ? e.cue.marks.filter(live) : [first];
  const rest = F.warnings.filter(s => live(s) && !marks.includes(s) && until(s, p) < EVADE.soon);
  const back = dist(e, p) > .05 ? yawTo(e, p) : p.yaw + Math.PI, wish = stick ?? back, pull = stick === undefined ? .25 : 1.2, least = stick === undefined ? EVADE.near : EVADE.plain;
  const list = [];
  for (const k of stick === undefined ? WAYS : [0, ...WAYS]) {
    const yaw = wish + k; let out = 0, end = 0;
    for (let l = EVADE.step; l <= EVADE.far + 1e-6; l += EVADE.step) {
      const at = spot(p, yaw, l), clear = !marks.some(s => reached(s, at, EVADE.body));
      if (!clear) { out = 0; end = 0; continue; }
      if (!out) out = l;
      if (l >= least - EVADE.step / 2) { end = l; break; }
    }
    if (!end) continue;
    const at = spot(p, yaw, end), other = rest.filter(s => reached(s, at, EVADE.body)).length;
    // left of where the animal comes from wins when both sides are as good
    const left = Math.sin(turn(yaw - back)) < -.3 ? .06 : 0;
    list.push({ yaw, end, cost: (stick !== undefined && k === 0 && out <= EVADE.plain ? -9 : out) + pull * (1 - Math.cos(k)) + 3 * other - left + (F.enemies.some(q => q !== e && q.hp > 0 && dist(q, at) < 1) ? .5 : 0) });
  }
  list.sort((a, b) => a.cost - b.cost);
  for (const o of list) { // only now the ground: usually the first one is open
    const to = trace(F, p, o.yaw, o.end + .3), l = dist(p, to);
    if (l >= o.end || l > 1.2 && !marks.some(s => reached(s, to, EVADE.body))) return { yaw: o.yaw, stride: Math.max(least, Math.min(l, o.end)) / EVADE.plain, marks, when };
  }
  return { yaw: null, stride: 1, marks, when };
}
// From here on it no longer turns after you. What is drawn stays what is dangerous.
export function freeze(F, marks) {
  const q = marks[0].source.cue; if (!q || !q.marks.includes(marks[0]) || q.t >= q.duration * q.lock) return;
  q.lock = q.t / q.duration;
  if (q.move === 'beam') for (const s of q.marks) s.width = q.size;
}
// The roll is over. Out of it: then the ground is as dangerous as it looks. Still in it: this one attack goes past you.
export function rolled(F) {
  const h = F.hero, p = F.player, o = h.slip; if (!o || o.over) return;
  o.over = true; o.marks = o.marks.filter(s => live(s) && reached(s, p) && !s.lies && !(s.move === 'star' && s.started) /* PERIL: floor stays dangerous, a turning star as well */ && (!s.source.boss || o.when <= EVADE.giant));
  if (!o.marks.length) h.slip = null;
}
