// WOLKENTUIN, the sky castle, the race with friends: only rules, without a picture (race_mates.js draws). How far somebody is on the way up, the last ledge
// he stood on (who falls in a race with friends begins there again, not at the bottom), and who is first.
//   const Y = createWay(C, finish)     C: the land (C.way, C.plan.path)
//     Y.reset()     Y.update(p, dt) -> null | { x, y, z, yaw }  you fell: stand there again     Y.at  0 (the foot) … Y.n (the gate)     Y.ledge
//   placeOf(me, mates)  { s, at }, [{ s, at, out }] -> 1, 2 …
export const DEEP = 4.5, HOLD = 0.12, WRONG = 0.3; // m under the ledge (and under the next one) that is a fall; s on your feet before it is a ledge; s on the ground below
const { hypot, atan2, min, max, PI } = Math, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

export function createWay(C, finish) {
  const L = C.plan.path, steps = [], first = new Map(); // solid -> its number on the way
  for (const q of C.way) { const l = [].concat(q.s).filter(Boolean); steps.push({ l, along: !!q.along, air: !!(q.vine || q.lift), aim: q.aim }); for (const s of l) if (!first.has(s)) first.set(s, steps.length - 1); if (l.some(s => Math.abs(s.cy - finish.y) < 1 && hypot(s.cx - finish.x, s.cz - finish.z) < 1)) break; }
  const n = steps.length, road = steps.findIndex(q => q.along); let best = -1, frac = 0, ledge = null, held = null, T = 0, low = 0;
  const angle = p => { let u = atan2(p.x - L.x, p.z - L.z) * 180 / PI; while (u > L.a0 + 40) u -= 360; while (u < L.a0 - 320) u += 360; return u; };
  // on the path that winds round the first tower: how far along it (0 … 1), or -1
  const path = p => { if (road < 0 || !p.ground) return -1; const own = steps[road].l.includes(p.ground); if (own) return clamp((angle(p) - L.a0) / (L.a1 - L.a0)); if (first.has(p.ground)) return -1; const r = hypot(p.x - L.x, p.z - L.z); if (r < L.r0 - 0.6 || r > L.r1 + 0.8) return -1; const k = (angle(p) - L.a0) / (L.a1 - L.a0); return k > -0.06 && k < 1.06 && Math.abs(L.y0 + (L.y1 - L.y0) * k - p.y) < 1.6 ? clamp(k) : -1; };
  const door = road > 0 && steps[road - 1].aim ? { cx: steps[road - 1].aim[0], cy: L.y0, cz: steps[road - 1].aim[1] } : null, next = i => { for (let k = i + 1; k < n; k++) { const s = steps[k].l[0]; if (door && k === road - 1) return door; /* the foot of the path */ if (s && !steps[k].air && !(road >= 0 && steps[road].l.includes(s))) return s; } return null; }, mid = s => ({ x: s.cx, y: s.cy, z: s.cz });
  const mark = (i, k) => { const a = (L.a0 + (L.a1 - L.a0) * min(max(k, 0.02), 0.98)) * PI / 180, r = (L.r0 + L.r1) / 2; return { i, k, x: L.x + r * Math.sin(a), y: L.y0 + (L.y1 - L.y0) * k, z: L.z + r * Math.cos(a) }; }; // the middle of the path: at its very edge you would stand beside it
  const spot = () => { if (!ledge) return null; const a = ledge.s ? mid(ledge.s) : ledge, b = next(ledge.i); return { x: a.x, y: a.y, z: a.z, yaw: b ? atan2(b.cx - a.x, b.cz - a.z) : PI }; };
  const fell = () => { best = ledge.i; frac = ledge.k || 0; held = null; T = low = 0; return spot(); };
  return {
    n, steps, get at() { return best + 1 >= n ? n : best + 1 + frac; }, get ledge() { return spot(); },
    reset() { best = -1; frac = 0; ledge = held = null; T = low = 0; },
    update(p, dt) {
      const g = p.ground, road_ = path(p), i = g ? (road_ >= 0 ? road : first.has(g) ? first.get(g) : -1) : -1;
      if (p.vine || p.lift) { const s = first.get(p.vine) ?? first.get(p.lift); if (s > best) { best = s; frac = 0; } held = null; low = 0; return null; } // on the rope or in the steam: never a fall
      if (g && i >= 0) {
        low = 0; if (held !== g) { held = g; T = 0; } T += dt;
        if (i >= best && T >= HOLD) { best = i; ledge = i === road ? mark(i, road_) : { i, s: g }; }
      } else held = null;
      if (best >= 0) { const b = next(best); frac = i === road && best === road ? road_ * 0.99 : b && ledge ? (a => clamp(1 - hypot(b.cx - p.x, b.cz - p.z) / max(1, hypot(b.cx - a.x, b.cz - a.z))) * 0.95)(spot()) : 0; }
      if (!ledge || best + 1 >= n) return null;
      const b = next(best), a = spot(); if (p.y < min(a.y, b ? b.cy : a.y) - DEEP) return fell();
      if (g && i < 0 && p.y < a.y - 0.8) { if ((low += dt) > WRONG) return fell(); } else if (!g || i >= 0) low = 0; // back on the grass, or in the water
      return null;
    },
  };
}
// Who is there comes before who climbs; the best time first; a hair's breadth on the way up is no difference. Who stopped does not count
export const placeOf = (me, mates) => 1 + mates.filter(q => (q.s != null ? me.s == null || q.s < me.s : !q.out && me.s == null && q.at > me.at + 0.15)).length;
