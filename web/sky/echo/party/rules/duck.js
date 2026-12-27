// DUCK!: four carts race through the mine of the Cinder Run. A beam comes: tap to duck. The later you duck, the more it gives; too late, and you hear a bell. For a string of coins
// you stay up. Sometimes a beam stops in front of your nose, thinks about it, and comes after all. In the last ten seconds the carts go faster and everything counts double.
// s.o: what comes: [kind 0 beam 1 coins, the step it is there, steps it takes to come, steps it stops on the way, what became of each player (three bits each: 0 not yet, 1 hit, 2..4 one to three points, 5 missed)]
// Ducking for nothing takes a breath (s.e[i]: 1 when a beam went over this duck), so only tapping away does not help.
// s.p[i].d: ducked, so many steps to go   s.p[i].c: rest   s.a[i]: the step of the last tap (as the thumb says it: over a slow line a tap comes late, but it counts from when it was)
import { base, rnd, between, emit, left, max, min, clamp, round } from './more.js';
export const secs = 36, hands = 'tap', DOWN = 17, REST = 5, IDLE = 26, GRACE = 5, FAR = 11, STOP = 2.5, AT = [[-1.6, -2.7], [-1.6, -0.9], [-1.6, 0.9], [-1.6, 2.7]], LATE = 10;
export const start = (seed, n) => { const s = base(seed, n, secs, { o: [], w: 40, a: Array(n).fill(-99), e: Array(n).fill(0), q: 0 }); s.p.forEach((p, i) => { [p.x, p.z] = AT[n === 2 ? i + 1 : i]; p.a = Math.PI / 2; }); return s; };
export const what = (o, i) => (o[4] >> (i * 3)) & 7;
export const wild = s => left(s) < LATE;
// how far it still is from your nose, in metres
export function far(o, t) { const u = o[1] - t, run = o[2] - o[3]; if (u < 0) return u * (o[3] ? STOP / 7 : FAR / o[2]); if (!o[3]) return u / o[2] * FAR; const dash = 7; if (u <= dash) return u / dash * STOP; if (u <= dash + o[3]) return STOP; return STOP + (u - dash - o[3]) / (run - dash) * (FAR - STOP); }
export const time = s => s.t % 100; // what a thumb says with its tap: when it was
function add(s, kind, at, long, stop = 0) { s.o.push([kind, at, long, stop, 0]); }
export function step(s, I) {
  if (--s.w <= 0 && s.end - s.t > 95) { // what comes next, never two things you cannot both do
    const hot = s.end - s.t < LATE * 30 + 50, long = round(hot ? between(s, 38, 46) : between(s, 58, 72) - s.t / 60), at = s.t + long, r = rnd(s); s.q++;
    if (s.q > 1 && r < 0.27) { add(s, 1, at, long); s.w = hot ? 24 : 34; if (rnd(s) < 0.5) { add(s, 0, at + 24, long); s.w += 20; } }
    else if (s.q > 3 && r < 0.5) { const stop = round(between(s, 14, 34)); add(s, 0, at + stop, long + stop, stop); s.w = stop + (hot ? 26 : 38); }
    else if (s.q > 2 && r < 0.72) { add(s, 0, at, long); add(s, 0, at + 27, long); s.w = hot ? 52 : 66; }
    else { add(s, 0, at, long); s.w = round(hot ? between(s, 22, 30) : between(s, 30, 44)); }
  }
  for (let i = 0; i < s.n; i++) { const p = s.p[i]; if (p.h > 0) p.h--; if (p.d > 0) { if (--p.d === 0) p.c = min(IDLE, p.c + (s.e[i] ? REST : IDLE)); } else if (p.c > 0) p.c--;
    if (I[i].tap && (p.d || p.c)) p.c = min(IDLE, p.c + 6); // tapping on and on keeps you up
    else if (I[i].tap && !p.h) { const c = I[i].c, late = Number.isInteger(c) && c >= 0 ? (s.t - c % 100 + 100) % 100 : 0, was = s.t - (late <= 12 ? late : 0); p.d = max(2, DOWN - (s.t - was)); s.a[i] = was; s.e[i] = 0; emit(s, 'down', i, p.x, p.z); }
    for (const o of s.o) { if (s.t < o[1] || what(o, i)) continue; const lead = o[1] - s.a[i], ok = lead >= 0 && lead < DOWN, two = o[1] > s.end - LATE * 30 ? 2 : 1; let v = 0;
      if (o[0]) { if (s.t < o[1] + 3) continue; v = ok ? 5 : 2; if (!ok) { s.pts[i] += two; emit(s, 'coin', i, p.x, p.z); } }
      else if (ok) { s.e[i] = 1; const g = lead < 6 ? 3 : lead < 11 ? 2 : 1; v = g + 1; s.pts[i] += g * two; emit(s, ['one', 'two', 'three'][g - 1], i, p.x, p.z); }
      else if (s.t >= o[1] + GRACE) { v = 1; p.h = 22; p.d = 0; emit(s, 'bong', i, p.x, p.z); }
      if (v) o[4] |= v << (i * 3); }
  }
  while (s.o.length && s.t > s.o[0][1] + 26) s.o.shift(); if (s.t >= s.end) s.over = 1;
}
export function bot(s, i) { // it wants to be late, and sometimes is too late; a beam that stops fools it now and then, and it also ducks for coins
  const m = s.b[i], o = s.o.find(o => o[1] >= s.t && !what(o, i)); if (!o) return { x: 0, y: 0, tap: false, c: -1 };
  if (m[0] !== o[1]) { m[0] = o[1]; m[1] = o[0] ? (rnd(s) < 0.12 ? 12 : -99) : round(between(s, 14, 22.5)); m[2] = o[3] && rnd(s) < 0.3 ? 1 : 0; } // m[1]: how long before, its slow thumb counted in
  const fooled = m[2] && o[1] - s.t < o[3] + 9 && far(o, s.t) < STOP + 1.4; return { x: 0, y: 0, tap: !s.p[i].d && !s.p[i].c && (fooled || o[1] - s.t <= m[1]), c: -1 };
}
