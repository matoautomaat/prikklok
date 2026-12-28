// GOLDEN TOFU: everybody has a wok with one cube of tofu. A flick of the thumb throws it over to that side; the side below fries. Six golden sides: it hops on your plate, and
// the oil of a perfect one splashes over, so the tofu of everybody else jumps too. Too long on one side burns it.
// The last ten seconds the fire is high: it fries twice as fast and everything counts double.
// s.q[i]: how brown each side is, as it lies now: [below, above, left, right, front, back]   s.a[i]: [which way it flies (0 no, 1 right, 2 left, 3 to you, 4 away), since when, the thumb's x, y there, served at, dishes]
// s.p[i].x, z: how the pan is tilted (-1..1)
import { base, rnd, between, emit, left, abs, max, min } from './more.js';
export const secs = 36, hands = 'drag', GOLD = 24, BURNT = 74, FLY = 9, REST = 16, FLICK = 0.75, LAND = 6, HOT = 10; // LAND: it sizzles hardest when it falls in the oil, so somebody who only swings about gets golden sides as well
export const start = (seed, n) => { const s = base(seed, n, secs, { q: [], a: [] }); for (let i = 0; i < n; i++) { s.q.push([0, 0, 0, 0, 0, 0]); s.a.push([0, 0, 0, 0, 0, 0]); Object.assign(s.p[i], { x: 0, z: 0, a: 0 }); } return s; };
const TURN = [, [3, 2, 0, 1, 4, 5], [2, 3, 1, 0, 4, 5], [4, 5, 2, 3, 1, 0], [5, 4, 2, 3, 0, 1]]; // which side comes where: right, left, to you, away
export const over = (q, d) => TURN[d].map(k => q[k]);
function toss(s, i, d) { s.q[i] = over(s.q[i], d); s.a[i][0] = d; s.a[i][1] = s.t; }
export function step(s, I) {
  const hot = left(s) < HOT ? 2 : 1; if (s.t === s.end - HOT * 30) emit(s, 'fire');
  for (let i = 0; i < s.n; i++) {
    const p = s.p[i], q = s.q[i], a = s.a[i], x = I[i].x, y = I[i].y, l = max(1, abs(x), abs(y)); p.x += (x / l - p.x) * 0.3; p.z += (y / l - p.z) * 0.3; if (p.c > 0) p.c--;
    if (abs(x) < 0.02 && abs(y) < 0.02) a[2] = a[3] = 0;
    if (a[4]) { if (s.t - a[4] >= REST) { a[4] = 0; a[0] = 0; for (let k = 0; k < 6; k++) q[k] = 0; } a[2] = x; a[3] = y; continue; }
    if (a[0]) { if (s.t - a[1] < FLY) continue; a[0] = 0; emit(s, 'sizz', i); const was = q[0]; if (was < GOLD) q[0] = was + LAND; if (was < GOLD && q[0] >= GOLD) { s.pts[i] += hot; emit(s, 'side', i); } }
    const dx = x - a[2], dy = y - a[3]; if (max(abs(dx), abs(dy)) > FLICK) { a[2] = x; a[3] = y; toss(s, i, abs(dx) > abs(dy) ? (dx > 0 ? 1 : 2) : dy > 0 ? 3 : 4); emit(s, 'toss', i); continue; }
    const was = q[0]; q[0] = min(BURNT + 9, was + hot); if (was < GOLD && q[0] >= GOLD) { s.pts[i] += hot; emit(s, 'side', i); } if (was < BURNT && q[0] >= BURNT) { s.pts[i] = max(0, s.pts[i] - 1); emit(s, 'burn', i); }
    if (q.every(v => v >= GOLD)) { const bad = q.filter(v => v >= BURNT).length; a[4] = s.t; a[5]++; s.pts[i] += max(1, 5 - bad) * hot; emit(s, bad ? 'dish' : 'best', i); if (!bad) for (let j = 0; j < s.n; j++) if (j !== i && !s.a[j][4] && !s.a[j][0]) { toss(s, j, 1 + Math.floor(rnd(s) * 4)); emit(s, 'oil', j); } }
  }
  if (s.t >= s.end) s.over = 1;
}
const WAY = [, [1, 0], [-1, 0], [0, 1], [0, -1]];
export function bot(s, i) { // it waits until it smells good (sometimes too long), then looks for a pale side, and sometimes picks the wrong one
  const q = s.q[i], a = s.a[i], m = s.b[i]; if (a[0] || a[4]) { m[0] = m[1] = 0; return { x: 0, y: 0 }; } if (m[1]) return { x: WAY[m[1]][0], y: WAY[m[1]][1] }; /* it holds its thumb there until the tofu flies */ if (!m[0]) m[0] = GOLD + Math.round(rnd(s) < 0.05 ? between(s, 26, 56) : between(s, -8, 2)); if (q[0] < m[0]) return { x: 0, y: 0 };
  const pale = [1, 2, 3, 4].filter(d => over(q, d)[0] < GOLD), d = pale.length && rnd(s) > 0.04 ? pale[Math.floor(rnd(s) * pale.length)] : 1 + Math.floor(rnd(s) * 4); m[1] = d; return { x: WAY[d][0], y: WAY[d][1] };
}
