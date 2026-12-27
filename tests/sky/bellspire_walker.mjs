// A walker with the real rules of sim.js on the Bell Spire (places/bellspire.js): along the road, over every gap, up the wall, down the slides.
import { makeCourse } from '../../web/sky/places/bellwater.js';
import * as S from '../../web/sky/places/bellspire.js';
import { createRace, newRunner, floorAt, DT } from '../../web/sky/sim.js';
import { poseCourse } from '../../web/sky/kit.js';

export const C = makeCourse({ level: 2 }); C.late();
export function walker(clock = 0) {
  const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false }, ev = []; W.t = clock; poseCourse(C, W.t - DT); poseCourse(C, W.t);
  const w = { p, W, I, ev, t: 0, blown: 0 };
  w.step = () => { if (S.wind(p, DT)) w.blown++; W.step({ me: I }); for (const e of W.ev) ev.push(e.type); W.ev.length = 0; w.t += DT; };
  w.place = (x, y, z) => { Object.assign(p, newRunner('me')); Object.assign(p, { x, y: y + .05, z }); I.x = I.z = 0; I.jump = false; for (let i = 0; i < 6; i++) w.step(); return w; };
  w.run = (x, z, m = 1) => { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1, k = Math.min(1, l / .5) * m; I.x = dx / l * k; I.z = dz / l * k; return l; };
  w.theta = near => { let a = Math.atan2(p.x - S.MID.x, p.z - S.MID.z) * 180 / Math.PI - S.A0; return a - 360 * Math.round((a - near) / 360); };
  // along the road from where you are to t1; k: how far from the edge. dodge: for the stones that roll
  w.along = (t1, { k = .5, m = 1, dodge = false, secs = 40, from = t1 - 60 } = {}) => { let t = w.theta(from), still = 0; I.jump = false;
    for (let s = 0; s < secs; s += DT) { t = w.theta(t); if (t >= t1 - 1.5) { I.x = I.z = 0; return true; } let kk = k; if (dodge) for (const h of C.hazards) { const o = h.pos(W.t, {}); const q = Math.atan2(o.x - S.MID.x, o.z - S.MID.z) * 180 / Math.PI - S.A0, d = q - 360 * Math.round((q - t) / 360) - t; if (o.on && !o.falls && d > -6 && d < 40) kk = Math.hypot(o.x - S.MID.x, o.z - S.MID.z) > S.RO(t) - S.W(t) * .5 ? .84 : .16; }
      const g = S.lane(Math.min(t1 + 2, t + 9), kk); const a = p.x, b = p.z; w.run(g.x, g.z, m); w.step(); if (p.dead > 0 || p.y < S.Y(t) - 3) return false; if (Math.hypot(p.x - a, p.z - b) < .01 && ++still > 90) return false; } return false; };
  // one jump to goal { x, y, z, r } (or a function of the time): run to the edge, jump, perhaps once more. q: { wait, edge, off, two, stand }
  w.hop = (goal, q = {}) => { const at = typeof goal === 'function' ? goal : () => goal, y0 = p.y; let up = 0, on = 0, two = false; const { wait = 0, edge = .15, off = 0, late = 0 } = q; for (let s = 0; s < wait; s += DT) { I.x = I.z = 0; I.jump = false; w.step(); }
    for (let s = 0; s < 7; s += DT) { const g = at(W.t + (up ? .1 : .5)), dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz), c = Math.cos(up > .5 ? 0 : off), n = Math.sin(up > .5 ? 0 : off); const x = p.x + dx * c + dz * n, z = p.z + dz * c - dx * n; w.run(x, z, up ? Math.min(1, d / .7) : 1);
      if (!up) { const e = edge + .12, f = floorAt(C, p.x + dx / d * e, p.z + dz / d * e, p.y); I.jump = !(f > p.y - .6) || !p.ground || g.y > p.y + .45 && d < (g.r || 1) + 1.1 + edge; if (I.jump) up = DT; }
      else { up += DT; const need = q.two || g.y > p.y + .1 && p.vy < 0 || p.vy < -1 && d - (g.r || 1) > 7 * (p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 54 * Math.max(0, p.y - g.y)))) / 27 + .1; if (need && !two && p.vy < 1 + late) { two = true; I.jump = true; } else I.jump = two ? q.glide || p.vy > 0 : up < .3; }
      w.step(); if (p.dead > 0 || p.y < y0 - 7) return false; if (p.ground && up > .15 && d < (g.r || 1) + .9 && Math.abs(p.y - g.y) < .8) { if (++on > 6) { I.jump = false; return true; } } else if (p.ground && up > .3) return false; } return false; };
  // caught the rope: let go when it swings the way you want to go, and steer
  w.rope = (goal, { off = 0, late = 0 } = {}) => { for (let s = 0; s < 6 && !w.p.vine; s += DT) { w.run(S.VINE.x, S.VINE.z); I.jump = s < .3; w.step(); if (p.dead > 0) return false; } if (!p.vine) return false; I.jump = false; for (let i = 0; i < 20; i++) w.step();
    for (let s = 0, up = 0; s < 12; s += DT) { const dx = goal.x - p.x, dz = goal.z - p.z, a = Math.atan2(dx, dz) + off; w.run(p.x + Math.sin(a) * 3, p.z + Math.cos(a) * 3, up ? Math.min(1, Math.hypot(dx, dz) / .7) : 1); if (!up) { const v = p.vine; I.jump = v && p.vz * Math.sign(dz) > .5 && (p.z - v.z) * Math.sign(dz) > .6 + late; if (I.jump) up = DT; } else { up += DT; I.jump = up > .3 && p.vy < 1; } w.step(); if (p.dead > 0 || p.y < goal.y - 5) return false; if (up && p.ground) return Math.hypot(dx, dz) < 3.2; } return false; };
  return w;
}
export const ways = [0, .08, -.08].flatMap(off => [.05, .3, .6].map(edge => ({ off, edge }))); // a little to the side, a little early
// how sure a jump is: the share of nine ways (and three moments of the clock) that work
export const sure = (from, goal, o = {}) => { let n = 0, all = 0; for (const c of o.clocks || [0]) for (const q of ways) { const w = walker(c); from(w); all++; if (w.hop(goal, { ...o, ...q })) n++; } return n / all; };
export { S, DT };
