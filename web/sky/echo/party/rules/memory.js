// TWIN FRIENDS: sixteen cards on one table, everybody turns them at the same time. Two the same: a pair for you. Not the same: they turn back after a moment.
// A card that somebody else has just turned lies open for you too: do you know its twin, turn that one first and then take the open one away.
// s.k[c]: which friend is on card c (0..7, -1: no card there)   s.z[c]: 1 when somebody has seen it   s.w[c]: the step from which it may be turned
// s.o[i]: what you have open: [first card, second card, the step at which two different ones turn back] (-1: none)
import { base, rnd, between, emit, left } from './kit.js';
export const KINDS = 8, N = 16, GAP = 1.72, CARD = Array.from({ length: N }, (_, c) => [(c % 4 - 1.5) * GAP, (Math.floor(c / 4) - 1.5) * GAP]), SHOW = 24, AGAIN = 6, FALL = 20;
export const secs = 40, hands = 'tap', STAND = [[-4.1, -4.75], [-1.4, -4.95], [1.4, -4.95], [4.1, -4.75]];
const int = (s, n) => Math.floor(rnd(s) * n), shuffle = (s, l) => { for (let i = l.length - 1; i > 0; i--) { const j = int(s, i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
function lay(s) { // new friends on the empty places, never one that lies there already
  const free = shuffle(s, s.k.flatMap((v, c) => (v < 0 ? [c] : []))), kinds = shuffle(s, Array.from({ length: KINDS }, (_, k) => k).filter(k => !s.k.includes(k)));
  for (let j = 0; j + 1 < free.length; j += 2) for (const c of [free[j], free[j + 1]]) { s.k[c] = kinds[j / 2]; s.z[c] = 0; s.w[c] = s.t + FALL; }
}
export function start(seed, n) { const s = base(seed, n, secs, { k: Array(N).fill(-1), z: Array(N).fill(0), w: Array(N).fill(0), o: Array.from({ length: n }, () => [-1, -1, 0]) }); lay(s); s.w.fill(0); s.p.forEach((p, i) => { [p.x, p.z] = STAND[n < 4 ? i + 1 : i]; p.a = 0; }); return s; }
export const holder = (s, c) => s.o.findIndex(o => o[0] === c || o[1] === c); // who has it open; -1 nobody
export function step(s, I) {
  for (let i = 0; i < s.n; i++) { const o = s.o[i]; if (o[1] >= 0 && s.t >= o[2]) { emit(s, 'back', i, ...CARD[o[1]]); o[0] = o[1] = -1; } }
  for (let j = 0; j < s.n; j++) { // whoever goes first changes every step: nobody is always just before you
    const i = (j + s.t) % s.n, c = I[i].c, o = s.o[i]; if (!I[i].tap || !Number.isInteger(c) || c < 0 || c >= N || s.k[c] < 0 || s.t < s.w[c] || o[1] >= 0 || o[0] === c) continue;
    const by = holder(s, c); if (by >= 0 && (o[0] < 0 || s.k[o[0]] !== s.k[c])) continue; // somebody else's open card is only for its twin
    s.z[c] = 1; if (o[0] < 0) { o[0] = c; emit(s, 'turn', i, ...CARD[c]); continue; }
    if (s.k[o[0]] !== s.k[c]) { o[1] = c; o[2] = s.t + SHOW; emit(s, 'wrong', i, ...CARD[c]); continue; }
    s.k[o[0]] = s.k[c] = -1; s.pts[i]++; o[0] = o[1] = -1; emit(s, by >= 0 ? 'snatch' : 'pair', i, ...CARD[c]); if (by >= 0) { const q = s.o[by]; q[0] = q[0] === c ? q[1] : q[0]; q[1] = -1; if (q[0] >= 0) q[2] = 0; emit(s, 'lost', by, ...CARD[c]); }
  }
  if (s.k.filter(v => v < 0).length >= AGAIN && left(s) > 2.5) { lay(s); emit(s, 'deal'); }
  if (s.t >= s.end) s.over = 1;
}
export function bot(s, i) { // it remembers a third of what it has seen, and takes its time
  const m = s.b[i], o = s.o[i]; if (o[1] >= 0 || s.t < 8) { m[0] = Math.max(m[0], s.t + 8); return { x: 0, y: 0, tap: false, c: m[1] }; } if (m[2]) { m[2]--; return { x: 0, y: 0, tap: false, c: m[1] }; } // the tap comes a moment later: hold on to the card until then
  if (s.t < m[0]) return { x: 0, y: 0, tap: false, c: m[1] };
  const free = s.k.flatMap((v, c) => (v >= 0 && s.t >= s.w[c] && holder(s, c) < 0 ? [c] : [])); let c = free.length ? free[int(s, free.length)] : -1;
  if (o[0] >= 0) { const twin = s.k.findIndex((v, k) => v === s.k[o[0]] && k !== o[0]); if (twin >= 0 && s.t >= s.w[twin] && s.z[twin] && rnd(s) < 0.35) c = twin; }
  m[0] = s.t + Math.round(between(s, 28, 52)); m[1] = c; m[2] = 13; return { x: 0, y: 0, tap: c >= 0, c };
}
