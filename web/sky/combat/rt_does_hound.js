// 57 Hound of the Deep: you dance, stamp, and a giant lava hound comes out of the floor beside you. Two paws strike, it breathes in, one beam sweeps over everybody
// before it, and it is pulled down again. Numbers: echo/rules/spells_more.js. No picture, no clock; the service plays it again. Ticks after the button.
//   Your own part ends at `free`; from then on the hound does its work alone (F.hero.hound) while you walk, strike and dodge. The one after another:
//   crack (small animals are thrown clear of the sign) · paw · second · up · breath (it chooses, and is held to it) · beam .. over · sink · gone
import { soil } from './rt_space.js';
import { Math } from './rt_exact.js';
import { FIRM } from './rt_hits.js';

const PLACES = [[1.5, 2.3], [1.5, -2.3], [2.2, 1.6], [2.2, -1.6], [.6, 2.4], [.6, -2.4], [2.6, 0], [1.4, 0]], BESIDE = [[.4, 3.3], [.4, -3.3], [-.4, 3], [-.4, -3], [.2, 2.4], [.2, -2.4], [-1.2, 0]]; // metres before you and to your left; beside a giant, not in it
const WIDE = 1.45, ROOM = 1.2, CLEAR = 4.4, BIG = .95; // how far it turns its head · how much floor it needs · nobody small stands nearer to it than this · how much wider a boss is
const ids = l => l.map(e => e.id);

// Where it comes up: floor all round it at your own height, nothing between it and you, no giant on that place.
export function lair(F, yaw, T) {
  const p = F.player, y = soil(F), giants = F.enemies.filter(e => e.boss && e.hp > 0), list = giants.length ? BESIDE : PLACES; let best = null, most = -1e9;
  list.forEach(([on, side], i) => {
    const q = { x: T.even(p.x + Math.sin(yaw) * on + Math.cos(yaw) * side), y, z: T.even(p.z + Math.cos(yaw) * on - Math.sin(yaw) * side) }; let good = -i * .3;
    for (let k = 0; k < 5; k++) { const w = k * Math.PI / 2, g = F.floor(q.x + (k ? Math.sin(w) * ROOM : 0), q.z + (k ? Math.cos(w) * ROOM : 0), y); if (!Number.isFinite(g) || Math.abs(g - y) > .7) good -= k ? 2 : 8; else if (!k) q.y = g; }
    if (!F.visible(p, q)) good -= 6;
    for (const e of giants) good -= 3 * Math.max(0, 3.1 - T.dist(e, q));
    for (const e of F.enemies) if (e.hp > 0 && !e.boss && T.dist(e, q) < 1.3) good -= .4;
    if (good > most) { most = good; best = { ...q, side: side < 0 ? -1 : 1 }; }
  });
  return best;
}
const hold = (e, seconds) => { if (e.boss || e.stationary) return; e.stun = Math.max(e.stun, seconds); e.fly = null; e.shove = null; if (!e.helper) e.firm = Math.max(e.firm || 0, seconds + FIRM); };

function step(F, a, n, s, T) {
  const h = F.hero, p = F.player;
  if (n === s.wind) {
    a.foe = !a.aimed && T.reachable(F, F.target, s.reach) ? F.target : T.within(F, T.disc(p, s.reach), 1)[0] || null; if (a.foe) a.yaw = T.yawTo(p, a.foe);
    const at = lair(F, a.yaw, T); T.works(F, a);
    h.hound = { at, side: at.side, front: a.yaw, n: n - 1, s, rank: a.rank, yaw: a.foe ? T.yawTo(at, a.foe) : a.yaw, foe: a.foe, list: [], met: [], big: F.enemies.some(e => e.boss && e.hp > 0) };
    T.tell(F, 57, 'start', at, { yaw: h.hound.yaw, time: s.crack * T.DT, big: h.hound.big });
  }
  if (a.paid && n < s.free) h.safe = Math.max(h.safe, 2 * T.DT);
  if (n < s.free) { p.vx = p.vz = 0; a.pace = 0; } else { a.pace = .7; if (h.pending) T.done(F, a); }
}

function always(F, T) {
  const o = F.hero.hound; if (!o) return; if (F.result) return; // the picture lets it sink
  const s = o.s, at = o.at, n = ++o.n, from = { x: at.x, y: at.y, z: at.z }, tell = (stage, more = {}) => T.tell(F, 57, stage, at, { rank: o.rank, yaw: o.yaw, ...more });
  const near = () => T.within(F, T.disc(at, s.reach), s.targets, o.foe);
  if (n === s.crack) for (const e of T.foesOf(F)) { const d = T.dist(at, e); if (!e.boss && d < CLEAR) T.send(F, e, 57, o.front + T.clamp(T.turn(T.yawTo(at, e) - o.front), -.6, .6), Math.min(3, CLEAR - d)); } // the floor breaks open under them: away from it and before you, where the beam comes
  if (n === s.paw || n === s.second) {
    const list = near(); tell('pulse', { n: n === s.paw ? 1 : 2, targets: ids(list) });
    for (const e of list) { hold(e, (s.over - n) * T.DT + .3); T.blow(F, e, 57, s.slam, { heavy: true, from }); }
  }
  if (n === s.up) tell('pulse', { n: 3 });
  if (n < s.beam && T.alive(o.foe)) o.yaw += T.clamp(T.turn(T.yawTo(at, o.foe) - o.yaw), -.05, .05);
  if (n === s.beam) { // from the one side to the other over all it can turn to
    const off = e => T.turn(T.yawTo(at, e) - o.yaw), list = near().filter(e => Math.abs(off(e)) < WIDE), all = list.map(off);
    let lo = Math.min(...all, 0) - .3, hi = Math.max(...all, 0) + .3; if (o.side > 0) [lo, hi] = [hi, lo]; // it begins on your side of the picture
    o.lo = T.even(o.yaw + lo); o.wide = T.even(hi - lo);
    o.list = list.map(e => ({ e, at: s.beam + 4 + Math.round((off(e) - lo) / (hi - lo) * (s.over - s.beam - 16)), done: 0 }));
    tell('peak', { yaw: o.lo, sweep: o.wide, reach: s.reach, targets: ids(list), time: (s.over - s.beam) * T.DT });
  }
  for (const q of o.list) {
    const e = q.e; if (!T.alive(e)) continue;
    if (q.done < 3 && n >= q.at + q.done * 5) { // the beam is as wide as a door: three times while it goes over you
      q.done++; const last = q.done === 3; if (q.done === 1) tell('land', { yaw: T.yawTo(at, e), targets: [e.id], at: { x: e.x, y: e.y, z: e.z } });
      T.blow(F, e, 57, s.power, { heavy: last, from }); if (last && T.alive(e)) { q.burn = n; T.send(F, e, 57, T.yawTo(at, e), .8); }
    } else if (q.burn && q.done < 3 + s.burns && n >= q.burn + (q.done - 2) * s.every) { q.done++; T.blow(F, e, 57, s.burn, { secondary: true, from }); } // and what it touched burns on
  }
  if (n === s.sink) tell('pulse', { n: 4 }); // it is pulled back
  if (n === s.gone) tell('end');
  if (n > s.gone && !o.list.some(q => q.burn && T.alive(q.e) && q.done < 3 + s.burns)) F.hero.hound = null;
}
export default { id: 57, stays: true, step, always };
