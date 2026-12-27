// DIZZY CUPS: everybody sits in a cup. Turn your finger round and round and the cup turns with it: every whole turn is a point. Too wild for too long and you are so dizzy that the cup stops.
// Watch the ring round your cup: green, yellow, red. The arrow on the floor says which way; now and then it changes. The last ten seconds the floor turns along and every turn counts double.
// s.w[i]: how fast your cup turns (rounds a second, + the way of the clock)   s.z[i]: how dizzy, 0..100   s.l[i]: how far it has turned, in rounds   s.g: which way: 1 the clock, -1 against it   s.k: when that changes
// s.f[i]: how fast your finger goes round, rounds a second
import { HZ, DT, base, rnd, between, emit, left, hypot, max, min, abs, clamp, round } from './more.js';
export const secs = 34, hands = 'drag', AT = [[-2.55, -1.75], [2.55, -1.75], [-2.55, 1.75], [2.55, 1.75]], WILD = 10, WELL = 1.75, FAST = 3.2, SICK = 50, TAU = Math.PI * 2;
export const start = (seed, n) => { const s = base(seed, n, secs, { w: Array(n).fill(0), z: Array(n).fill(0), l: Array(n).fill(0), g: 1, k: 0, f: Array(n).fill(0) }); s.p.forEach((p, i) => { [p.x, p.z] = AT[i]; p.a = 0; }); s.k = round(between(s, 7, 10) * HZ); return s; };
// how fast a finger goes round: measured on the phone it is on, at every move of it, because over the line it is heard only a few times a second and then nobody can tell which way it went.
// What goes over the line (and what the rules get as x) is that speed, in thirds of a round a second.   const f = feel(); f.move(x, y, ms); f.speed(ms)
export function feel() {
  let cx = 0, cy = 0, a = null, t0 = 0, keys = 0; const l = [], LONG = 240;
  return { move(x, y, ms) { if (!x && !y) { a = null; l.length = 0; cx = cy = keys = 0; t0 = ms; return; } if (abs(x) === 1 && !y) { keys = x; return; } keys = 0; const k = 1 - Math.exp(-min(200, ms - t0) / 380); t0 = ms; cx += (x - cx) * k; cy += (y - cy) * k; const u = x - cx, v = y - cy; if (hypot(u, v) < 0.12) return; const now = Math.atan2(v, u); if (a !== null) { const d = now - a; l.push([ms, Math.atan2(Math.sin(d), Math.cos(d))]); } a = now; },
    speed(ms) { if (keys) return keys * 0.66; while (l.length && l[0][0] < ms - LONG) l.shift(); let q = 0; for (const o of l) q += o[1]; return clamp(q / TAU / LONG * 1000 / 3, -1.3, 1.3); } }; // the arrow keys: left and right turn at an easy speed
}
export function step(s, I) {
  const wild = left(s) <= WILD; if (s.t >= s.k && s.end - s.t > 5 * HZ) { s.g = -s.g; s.k = s.t + round(between(s, 6, 9) * HZ); emit(s, 'turn', -1, s.g); }
  for (let i = 0; i < s.n; i++) {
    const p = s.p[i], turn = s.f[i] = round((I[i].x || 0) * 300) / 100; if (p.h > 0) { p.h--; s.w[i] *= 0.9; s.z[i] = max(0, s.z[i] - 100 / SICK); if (!p.h) emit(s, 'well', i, p.x, p.z); continue; }
    const good = turn * s.g > 0; s.w[i] += ((good ? clamp(turn, -FAST, FAST) : 0) - s.w[i]) * (good ? 0.07 : abs(turn) > 0.4 ? 0.12 : 0.03); const v = abs(s.w[i]), was = Math.floor(s.l[i]); if (s.w[i] * s.g > 0) s.l[i] += v * DT;
    const now = Math.floor(s.l[i]); if (now > was) { s.pts[i] += wild ? 2 : 1; emit(s, wild ? 'two' : 'lap', i, p.x, p.z); }
    s.z[i] = clamp(s.z[i] + (v - WELL) * (v > WELL ? 1.45 : 1.1), 0, 100); if (s.z[i] >= 100) { p.h = SICK; emit(s, 'sick', i, p.x, p.z); }
  }
  if (s.t >= s.end) s.over = 1;
}
export const places = (pts, s) => pts.map((a, i) => 1 + pts.filter((b, j) => b > a || b === a && s.l[j] > s.l[i] + 0.01).length); // the same: who turned a bit further
export function bot(s, i) { // it turns its thumb round, stops a bit late, and needs a moment when the arrow changes. m[0]: how good it is today: the one feels exactly how far it can go, the other is careful or gets carried away
  const m = s.b[i]; if (!m[0]) { m[0] = Math.sqrt(between(s, 0.01, 1)); m[1] = s.g; m[2] = 2.2; } if (s.p[i].h) { m[1] = 0; return { x: 0, y: 0 }; } if ((s.t + i * 2) % 12 === 0) { if (m[1] !== s.g && rnd(s) < 0.75) m[1] = s.g; const z = s.z[i], k = m[0]; m[2] = z > 82 ? (rnd(s) < 0.4 * (1 - k) ? 2.9 : 1.2 + 0.4 * k) : z > 45 ? 1.55 + 0.5 * k + between(s, 0, 0.35) : between(s, 1.9, 2.4) + 0.6 * k; } return { x: (m[1] || 0) * m[2] / 3, y: 0 };
}
