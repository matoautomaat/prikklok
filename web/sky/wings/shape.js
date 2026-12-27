// PRINCESS WINGS: the wings, as numbers. A pair is four bent sheets, an upper and a lower one on each side, with a painted picture on them (art/sky/wings.py): no feathers.
// Open they stand out wide like a butterfly's, folded they turn down, grow small and lie slanting on the back, as a butterfly rests. Everything between is one number.
// In the axes of the chest: +X its left, +Y up, +Z the way it faces.
//   const G = sheets('ice', 8)    -> { n, uv, index, far, at, tip }                  place(G, pose, fit, pos, nor, tips)
//   pose { open 0..1.1, beat [left, right] radians (+ is to the front), tuck 0..1 (smaller still: a fight, a seat, a roll), sway, t }   fit { at: [x, y, z], size, fold }
//   edge('thorn', 0 upper | 1 lower)  -> [[x, y] ...] the outline of the left wing in metres, for whoever draws light along it      SIZE: so large they are on a figure of 1.7 m
import { OUTLINES } from './outlines.js';
const { sin, cos, min, max, hypot } = Math, RAD = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, clamp = k => max(0, min(1, k)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export const SIZE = .80, SMALL = .50, TURN = [-112, -34], AWAY = 56; // folded: so much of their size, turned down so far (upper, lower), and so far from flat on the back
export const DRAWN = OUTLINES, edge = (id, i) => { const L = OUTLINES[id][i].line, o = []; for (let k = 0; k < L.length; k += 2) o.push([L[k], L[k + 1]]); return o; };
export function sheets(id, n = 8) {
  const uv = [], index = [], at = [], w = n + 1, D = OUTLINES[id], tip = [0, 0]; let far = 0;
  for (const p of edge(id, 0)) { const d = hypot(...p); if (d > far) { far = d; tip[0] = p[0]; tip[1] = p[1]; } }
  for (let side = 0; side < 2; side++) for (const i of [1, 0]) { // the lower one first: from behind the upper lies over it
    const { box: [x0, y0, size], cells } = D[i], from = at.length / 4; for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) { const u = c / n, v = r / n; at.push(x0 + u * size, y0 + size - v * size, i, side); uv.push((i + u) / 2, 1 - v / 2); }
    const has = (r, c) => cells[Math.min(7, r * 8 / n | 0) * 8 + Math.min(7, c * 8 / n | 0)] === '1' || cells[Math.min(7, ((r + 1) * 8 / n - .01) | 0) * 8 + Math.min(7, ((c + 1) * 8 / n - .01) | 0)] === '1' || cells[Math.min(7, r * 8 / n | 0) * 8 + Math.min(7, ((c + 1) * 8 / n - .01) | 0)] === '1' || cells[Math.min(7, ((r + 1) * 8 / n - .01) | 0) * 8 + Math.min(7, c * 8 / n | 0)] === '1';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (has(r, c)) { const a = from + r * w + c, b = a + 1, d = a + w, e = d + 1; if (side) index.push(a, b, e, a, e, d); else index.push(a, e, b, a, d, e); }
  }
  return { id, w, uv, index, at, far, tip, n: at.length / 4 };
}
const P = [0, 0, 0], Q = {};
function point(x, y, low, side, o) { // one point of a wing -> P. Q holds what is the same for all of them
  const s = Q.s[low], c = Q.c[low], X = (x * c - y * s) * Q.k, Y = (x * s + y * c) * Q.k, r = hypot(X, Y), out = max(0, X), f = Q.f[side][low];
  // the sheet bends more the further out: a soft bow, not a board; and a ripple runs along the hem
  const bow = f * (.80 + .34 * out) + Q.cup * out * out, a = bow, yaw = Q.away[low]; let px = X * cos(a), pz = X * sin(a) + Q.wave * r * r * sin(Q.t * 2.3 - r * 3.1 + low * 1.7) * o; const Y2 = Y + Q.lift * out * f; if (yaw) { const u = px * cos(yaw) - pz * sin(yaw), v = -px * sin(yaw) + pz * cos(yaw); px = u; pz = v; }
  P[0] = (px + Q.at[0]) * (side ? -1 : 1); P[1] = Y2 + Q.at[1]; P[2] = pz + Q.at[2] + (low ? .012 : -.004) - Q.lean * max(0, -Y2); return P;
}
export function place(G, pose, fit, pos, nor, tips) {
  const { open, beat, tuck = 0, sway = 0, t = 0 } = pose, o = soft(open), away = 1 - o, over = open > 1 ? (open - 1) * .5 : 0;
  Q.k = (fit.size ?? 1) * SIZE * mix(SMALL * (1 - .28 * tuck), 1, soft(open * 1.05)); Q.s = []; Q.c = []; Q.away = []; Q.f = [[], []]; Q.cup = -.10 * o + over * .2; Q.wave = .035; Q.lift = -.10; Q.t = t; Q.lean = away * (fit.fold || 0); Q.at = [fit.at[0] * (1 - .35 * away), fit.at[1] + .02 * away, fit.at[2]];
  for (let i = 0; i < 2; i++) { const l = soft(clamp(open * 1.2 - i * .14)), a = (TURN[i] * (1 - l) + over * 14) * RAD + sway * (i ? -1 : 1) * o; Q.s[i] = sin(a); Q.c[i] = cos(a); Q.away[i] = (AWAY - 14 * tuck + i * 9) * RAD * (1 - l); for (let j = 0; j < 2; j++) Q.f[j][i] = beat[j] * (i ? .78 : 1) * o; }
  for (let i = 0, A = G.at; i < G.n; i++) { const j = i * 3, x = A[i * 4], y = A[i * 4 + 1], low = A[i * 4 + 2], s = A[i * 4 + 3]; point(x, y, low, s, o); pos[j] = P[0]; pos[j + 1] = P[1]; pos[j + 2] = P[2]; }
  for (let i = 0, w = G.w; i < G.n; i++) { // across and down along the sheet: the way it looks, to the back
    const k = i % (w * w), c = k % w, r = k / w | 0, a = (c < w - 1 ? i + 1 : i) * 3, b = (c ? i - 1 : i) * 3, d = (r < w - 1 ? i + w : i) * 3, e = (r ? i - w : i) * 3, ux = pos[a] - pos[b], uy = pos[a + 1] - pos[b + 1], uz = pos[a + 2] - pos[b + 2], vx = pos[d] - pos[e], vy = pos[d + 1] - pos[e + 1], vz = pos[d + 2] - pos[e + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const q = (G.at[i * 4 + 3] ? -1 : 1) / (hypot(x, y, z) || 1); nor[i * 3] = x * q; nor[i * 3 + 1] = y * q; nor[i * 3 + 2] = z * q;
  }
  if (tips) for (let s = 0; s < 2; s++) { point(G.tip[0], G.tip[1], 0, s, o); tips[s][0] = P[0]; tips[s][1] = P[1]; tips[s][2] = P[2]; }
  return pos;
}
