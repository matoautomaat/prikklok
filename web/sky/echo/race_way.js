// WOLKENTUIN, the sky castle, the race with friends: only rules, without a picture (race_mates.js draws). How far somebody is on the way up, that he falls,
// and who is first. A fall is the one of the climb alone (places/castle.js C.fall): nobody is put back anywhere. You land where you land, that is how far
// you are then, and you climb again.
//   const Y = createWay(C, finish)     C: the land (C.way, C.plan.path)
//     Y.reset()     Y.update(p, dt) -> true: now he falls     Y.falling  until he stands again     Y.at  0 (the foot) … Y.n (the gate)
//   placeOf(me, mates)  { s, at }, [{ s, at, out }] -> 1, 2 …
export const DEEP = 4.5, HOLD = 0.12, WRONG = 0.3; // m under the ledge (and under the next one) that is a fall; s on your feet before it is a ledge; s on ground that is no ledge
const { hypot, atan2, min, max, PI } = Math, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

export function createWay(C, finish) {
  const L = C.plan.path, lawn = C.solids[0], steps = [], own = new Map(); // solid -> its numbers on the way (some floors you cross twice)
  for (const q of C.way) { const l = [].concat(q.s).filter(Boolean); steps.push({ l, along: !!q.along, air: !!(q.vine || q.lift), aim: q.aim }); for (const s of new Set(l)) own.set(s, [...(own.get(s) || []), steps.length - 1]); if (l.some(s => Math.abs(s.cy - finish.y) < 1 && hypot(s.cx - finish.x, s.cz - finish.z) < 1)) break; }
  const n = steps.length, road = steps.findIndex(q => q.along); let best = -1, frac = 0, held = null, T = 0, falling = false;
  const nearest = s => { const l = own.get(s); return l ? l.reduce((a, b) => (Math.abs(b - best) < Math.abs(a - best) ? b : a)) : -1; }; // of a floor you cross twice: the time that fits
  const angle = p => { let u = atan2(p.x - L.x, p.z - L.z) * 180 / PI; while (u > L.a0 + 40) u -= 360; while (u < L.a0 - 320) u += 360; return u; };
  // on the path that winds round the first tower: how far along it (0 … 1), or -1
  const path = p => { if (road < 0 || !p.ground) return -1; if (steps[road].l.includes(p.ground)) return clamp((angle(p) - L.a0) / (L.a1 - L.a0)); if (own.has(p.ground)) return -1; const r = hypot(p.x - L.x, p.z - L.z); if (r < L.r0 - 0.6 || r > L.r1 + 0.8) return -1; const k = (angle(p) - L.a0) / (L.a1 - L.a0); return k > -0.06 && k < 1.06 && Math.abs(L.y0 + (L.y1 - L.y0) * k - p.y) < 1.6 ? clamp(k) : -1; };
  const door = road > 0 && steps[road - 1].aim ? { cx: steps[road - 1].aim[0], cy: L.y0, cz: steps[road - 1].aim[1] } : null, next = i => { for (let k = i + 1; k < n; k++) { const s = steps[k].l[0]; if (door && k === road - 1) return door; /* the foot of the path */ if (s && !steps[k].air && !(road >= 0 && steps[road].l.includes(s))) return s; } return null; };
  const high = i => (i < 0 ? 0 : i === road ? L.y0 + (L.y1 - L.y0) * frac : steps[i].air || !steps[i].l[0] ? high(i - 1) : steps[i].l[0].cy), under = y => { let k = -1; while (k + 1 <= best && (steps[k + 1].air || high(k + 1) < y + 0.6)) k++; while (k >= 0 && steps[k].air) k--; return k; }; // stood still beside the way: as far as the ledges that are not above you
  const land = i => { const fell = !falling && i < best - 1; if (i !== best) { best = i; frac = 0; } falling = false; return fell; };
  return {
    n, steps, get at() { return best + 1 >= n ? n : best + 1 + frac; }, get falling() { return falling; },
    reset() { best = -1; frac = 0; held = null; T = 0; falling = false; },
    update(p, dt) {
      if (p.vine || p.lift && own.has(p.lift)) { held = null; return land(nearest(own.has(p.vine) ? p.vine : p.lift)) && false; } // on the rope or in the steam: never a fall
      const g = p.ground, k = path(p), i = g ? (k >= 0 ? road : nearest(g)) : -1; let fell = false;
      if (g) { if (held !== g) { held = g; T = 0; } T += dt; if (i >= 0 ? T >= HOLD : T > WRONG && (g === lawn || p.y < high(best) - 0.8)) fell = land(i >= 0 ? i : g === lawn ? -1 : under(p.y)); /* a hill in the grass is no ledge */ } else held = null;
      const b = next(best), a = best >= 0 && !steps[best].air && steps[best].l[0]; if (best === road && road >= 0) { if (i === road) frac = k * 0.99; } else if (best >= 0) frac = b && a && !falling ? clamp(1 - hypot(b.cx - p.x, b.cz - p.z) / max(1, hypot(b.cx - a.cx, b.cz - a.cz))) * 0.95 : 0;
      if (!g && !falling && best >= 0 && best + 1 < n && p.y < min(high(best), b ? b.cy : 1e9) - DEEP) { falling = true; return true; }
      return fell;
    },
  };
}
// Who is there comes before who climbs; the best time first; a hair's breadth on the way up is no difference. Who stopped does not count
export const placeOf = (me, mates) => 1 + mates.filter(q => (q.s != null ? me.s == null || q.s < me.s : !q.out && me.s == null && q.at > me.at + 0.15)).length;
