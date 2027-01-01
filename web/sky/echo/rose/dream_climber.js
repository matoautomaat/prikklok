// THE DREAM CLIMB: somebody who climbs it by the rules alone: walks to the edge, waits for what moves, jumps once and steers to the middle of the
// next piece. The tests use it, and a play in the browser too. go(p, t, inp) fills inp for one step.
//   P: layout(), of: the solids of every piece (dream_plan.js hang). sloppy: 1.. = takes off early or late and aims a little beside it
export function climber(P, of, { sloppy = 0 } = {}) {
  let r = sloppy * 7919 + 1; const dice = () => (sloppy ? (r = r * 16807 % 2147483647) / 2147483647 - .5 : 0), { hypot, sin, cos, max, abs } = Math; let on = -1, late = 0, side = 0;
  return (p, t, inp) => {
    const g = P.findIndex((q, i) => of[i][0] && (of[i][0] === p.ground || q.kind === 'bed' && p.sprung === of[i][0].id)); /* a bed throws you up at once: you never stand on it */ if (g >= 0 && g !== on) { on = g; late = dice() * .5; side = dice() * 1.1; } const q = P[on + 1]; inp.x = inp.z = 0; inp.jump = !p.ground && p.vy > 0 && inp.jump; if (!q) return;
    const s = of[on + 1][0], here = on >= 0 ? of[on][0] : null, x = s.cx + cos(q.h) * side, z = s.cz - sin(q.h) * side, dx = x - p.x, dz = z - p.z, d = hypot(dx, dz) || 1, a = P[on];
    if (p.ground && a) { // how far to its own edge, the way it goes; a flight starts at the foot, so aim there first
      const ax = p.x - here.cx, az = p.z - here.cz, ux = sin(q.h), uz = cos(q.h), along = ax * ux + az * uz, edge = (a.r ?? a.hz) - .35 + late * .6, gap = hypot(s.cx - here.cx, s.cz - here.cz) - (a.r ?? a.hz) - (q.r ?? q.hz), waits = (a.kind === 'lamp' || q.kind === 'lamp') && gap > 1.7;
      if (waits) { const k = a.kind === 'lamp' ? .2 : edge - .3, tx = here.cx + ux * k - p.x, tz = here.cz + uz * k - p.z, l = hypot(tx, tz); if (l > .15) { const v = Math.min(1, l); inp.x = tx / l * v; inp.z = tz / l * v; } return; }
      inp.x = dx / d; inp.z = dz / d; if (q.kind !== 'flight' && q.gap > .3 && along >= edge - .25 || q.kind === 'flight' && q.gap > .3 && along >= edge - .25) inp.jump = !p.held; return;
    }
    if (!p.ground && q.kind === 'flight') { const fx = s.cx - sin(q.h) * (q.hz - .9), fz = s.cz - cos(q.h) * (q.hz - .9), l = hypot(fx - p.x, fz - p.z) || 1, v = Math.min(1, l * 1.2); inp.x = (fx - p.x) / l * v; inp.z = (fz - p.z) / l * v; return; }
    const v = p.ground ? 1 : Math.min(1, max(d, 0) * 1.1); inp.x = dx / d * v; inp.z = dz / d * v; if (abs(d) < .1) inp.x = inp.z = 0;
  };
}
