// BOARD GAMES: chess, all of it: castling, en passant, promotion, check, mate, and the draws. Pure rules, the same file on the phone and on the service
// (boards.js keeps the game there and lets nobody play a move that is not in `legal`). What every game of the table has: see boards.js, GAMES.
//   S = start()     S.b: 64 signs from a1 to h8, capitals are white ('.' is free), S.t: who is to move (0 white, 1 black), S.l: the last move, S.o: null or { win, why }
//   a move is a number: from + to * 64 + promotion * 4096 (2 knight, 3 bishop, 4 rook, 5 queen). DRAW offers a draw, or takes the one that lies there; GIVE gives up
// Two draws that a tournament player has to ask for come by themselves here: the same position for the third time, and fifty moves without a pawn or a capture.
import { hash, rng } from './rand.js';

export const DRAW = 32000, GIVE = 32001, SEATS = [2, 2], ENOUGH = 16; // ENOUGH: so many moves (of both together) is a game, for the experience (boards.js)
const SIGN = '.PNBRQK', CODE = { '.': 0 }; for (let i = 1; i < 7; i++) { CODE[SIGN[i]] = i; CODE[SIGN[i].toLowerCase()] = -i; }
const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], DIAG = [[1, 1], [1, -1], [-1, -1], [-1, 1]], LINE = [[1, 0], [0, 1], [-1, 0], [0, -1]], ROUND = [...LINE, ...DIAG];
const reach = (l, far) => Array.from({ length: 64 }, (_, s) => l.map(([f, r]) => { const o = []; let x = s & 7, y = s >> 3; for (let i = 0; i < far; i++) { x += f; y += r; if (x < 0 || x > 7 || y < 0 || y > 7) break; o.push(x + y * 8); } return o; }).filter(o => o.length));
const HOP = reach(KNIGHT, 1).map(l => l.flat()), NEXT = reach(ROUND, 1).map(l => l.flat()), BISHOP = reach(DIAG, 7), ROOK = reach(LINE, 7), ALL = reach(ROUND, 7);
const KEEPS = new Uint8Array(64).fill(15); KEEPS[0] = 13; KEEPS[7] = 14; KEEPS[4] = 12; KEEPS[56] = 7; KEEPS[63] = 11; KEEPS[60] = 3; // castling that is left when something leaves or comes to a square: 1 K, 2 Q, 4 k, 8 q

// ---- the board as the search wants it: b Int8Array (white above 0), t, c (castling), e (the square behind a pawn that just ran, or -1), k [white king, black king]
function open(S) { const b = new Int8Array(64), k = [-1, -1]; for (let i = 0; i < 64; i++) { b[i] = CODE[S.b[i]]; if (b[i] === 6) k[0] = i; else if (b[i] === -6) k[1] = i; } return { b, t: S.t, c: S.c, e: S.e, k }; }
const shut = b => { let s = ''; for (let i = 0; i < 64; i++) s += b[i] < 0 ? SIGN[-b[i]].toLowerCase() : SIGN[b[i]]; return s; };
export function hit({ b }, s, by) { // can side `by` take on square s
  const m = by ? -1 : 1, f = s & 7, p = by ? s + 8 : s - 8; if (p >= 0 && p < 64) { if (f > 0 && b[p - 1] === m) return true; if (f < 7 && b[p + 1] === m) return true; }
  for (const q of HOP[s]) if (b[q] === 2 * m) return true; for (const q of NEXT[s]) if (b[q] === 6 * m) return true;
  for (const l of BISHOP[s]) for (const q of l) { const v = b[q] * m; if (!b[q]) continue; if (v === 3 || v === 5) return true; break; }
  for (const l of ROOK[s]) for (const q of l) { const v = b[q] * m; if (!b[q]) continue; if (v === 4 || v === 5) return true; break; }
  return false;
}
function rough(P, out, takes) { // every move, also those that leave the king in check; takes: only captures and a pawn that becomes a queen
  const { b, t } = P, m = t ? -1 : 1, up = t ? -8 : 8, home = t ? 6 : 1, last = t ? 0 : 7;
  const pawn = (s, q) => { if (q >> 3 === last) { out.push(s + q * 64 + 20480); if (!takes) out.push(s + q * 64 + 16384, s + q * 64 + 12288, s + q * 64 + 8192); } else out.push(s + q * 64); };
  for (let s = 0; s < 64; s++) {
    const v = b[s] * m; if (v <= 0) continue;
    if (v === 1) { const q = s + up, f = s & 7; if (!b[q] && (!takes || q >> 3 === last)) { pawn(s, q); if (!takes && s >> 3 === home && !b[q + up]) out.push(s + (q + up) * 64); } if (f > 0 && (b[q - 1] * m < 0 || q - 1 === P.e)) pawn(s, q - 1); if (f < 7 && (b[q + 1] * m < 0 || q + 1 === P.e)) pawn(s, q + 1); }
    else if (v === 2 || v === 6) { for (const q of (v === 2 ? HOP : NEXT)[s]) { const w = b[q] * m; if (w < 0 || !w && !takes) out.push(s + q * 64); } }
    else for (const l of (v === 3 ? BISHOP : v === 4 ? ROOK : ALL)[s]) for (const q of l) { const w = b[q] * m; if (w > 0) break; if (w < 0) { out.push(s + q * 64); break; } if (!takes) out.push(s + q * 64); }
  }
  if (!takes) { const s = t ? 60 : 4, c = t ? P.c >> 2 : P.c & 3; if (c && b[s] === 6 * m && !hit(P, s, 1 - t)) { if (c & 1 && b[s + 3] === 4 * m && !b[s + 1] && !b[s + 2] && !hit(P, s + 1, 1 - t)) out.push(s + (s + 2) * 64); if (c & 2 && b[s - 4] === 4 * m && !b[s - 1] && !b[s - 2] && !b[s - 3] && !hit(P, s - 1, 1 - t)) out.push(s + (s - 2) * 64); } }
  return out;
}
function go(P, m) { // plays it; -> what `back` needs
  const { b, t } = P, s = m & 63, q = m >> 6 & 63, pro = m >> 12, v = b[s], a = v < 0 ? -v : v, u = { m, was: b[q], c: P.c, e: P.e, at: q }; b[s] = 0; b[q] = pro ? (t ? -pro : pro) : v; P.e = -1;
  if (a === 1) { if (q === u.e) { u.at = t ? q + 8 : q - 8; u.was = b[u.at]; b[u.at] = 0; } else if (q - s === 16 || s - q === 16) P.e = (s + q) >> 1; }
  else if (a === 6) { P.k[t] = q; if (q - s === 2) { b[q - 1] = b[q + 1]; b[q + 1] = 0; } else if (s - q === 2) { b[q + 1] = b[q - 2]; b[q - 2] = 0; } }
  P.c &= KEEPS[s] & KEEPS[q]; P.t = 1 - t; return u;
}
function back(P, u) {
  const { b } = P, t = P.t = 1 - P.t, s = u.m & 63, q = u.m >> 6 & 63; b[s] = u.m >> 12 ? (t ? -1 : 1) : b[q]; b[q] = 0; b[u.at] = u.was; P.c = u.c; P.e = u.e;
  if (b[s] === (t ? -6 : 6)) { P.k[t] = s; if (q - s === 2) { b[q + 1] = b[q - 1]; b[q - 1] = 0; } else if (s - q === 2) { b[q - 2] = b[q + 1]; b[q + 1] = 0; } }
}
function good(P) { const l = []; for (const m of rough(P, [])) { const u = go(P, m); if (!hit(P, P.k[1 - P.t], P.t)) l.push(m); back(P, u); } return l; }
export const count = (S, deep) => { const P = open(S), f = d => { if (!d) return 1; let n = 0; for (const m of good(P)) { const u = go(P, m); n += f(d - 1); back(P, u); } return n; }; return f(deep); }; // for the test: how many ways there are

// ---- the game
const keyOf = (P, b) => { let e = -1; if (P.e >= 0) { const P2 = { ...P, b: P.b.slice(), k: P.k.slice() }; if (good(P2).some(m => (m >> 6 & 63) === P.e && Math.abs(P.b[m & 63]) === 1)) e = P.e; } return hash(b + P.t + '.' + P.c + '.' + e).toString(36) + hash(P.c + '/' + e + b.split('').reverse().join('') + P.t).toString(36); };
const bare = b => { const l = []; for (let i = 0; i < 64; i++) { const c = b[i].toLowerCase(); if (c === '.' || c === 'k') continue; if (c !== 'b' && c !== 'n') return false; l.push([c, (i + (i >> 3)) & 1]); } return l.length < 2 || l.every(q => q[0] === 'b' && q[1] === l[0][1]); }; // nobody can ever be mated with this
export function start() { return read('RNBQKBNRPPPPPPPP' + '.'.repeat(32) + 'pppppppprnbqkbnr'); }
export function read(b, t = 0, c = 15, e = -1, h = 0) { const S = { b, t, c, e, h, n: 0, l: -1, d: -1, q: [], o: null }; S.q = [keyOf(open(S), b)]; settle(S); return S; }
export const turnOf = S => (S.o ? -1 : S.t);
export const legal = S => (S.o ? [] : good(open(S)));
export const checked = S => { const P = open(S); return hit(P, P.k[P.t], 1 - P.t) ? P.k[P.t] : -1; }; // the square of a king that stands in check
function settle(S) {
  const P = open(S); if (!good(P).length) S.o = hit(P, P.k[P.t], 1 - P.t) ? { win: 1 - S.t, why: 'mate' } : { win: -1, why: 'stalemate' };
  else if (bare(S.b)) S.o = { win: -1, why: 'bare' }; else if (S.h >= 100) S.o = { win: -1, why: 'fifty' }; else if (S.q.filter(k => k === S.q[S.q.length - 1]).length > 2) S.o = { win: -1, why: 'three' };
}
export function play(S, seat, m) { // -> false: that is no move. It changes S
  if (S.o || (seat !== 0 && seat !== 1)) return false;
  if (m === GIVE) { S.o = { win: 1 - seat, why: 'gave' }; S.n++; return true; }
  if (m === DRAW) { if (S.d === 1 - seat) S.o = { win: -1, why: 'agreed' }; else if (S.d === seat || S.da?.[seat] > S.n - 6) return false; else { S.d = seat; (S.da ||= [-9, -9])[seat] = S.n; } S.n++; return true; } // asked too often is not asked
  if (seat !== S.t || !Number.isInteger(m)) return false; const P = open(S); if (!good(P).includes(m)) return false;
  const quiet = Math.abs(P.b[m & 63]) !== 1 && !P.b[m >> 6 & 63]; go(P, m); S.b = shut(P.b); S.t = P.t; S.c = P.c; S.e = P.e; S.l = m; S.n++; if (S.d !== seat) S.d = -1; /* he played on: no thank you */
  if (quiet) S.h++; else { S.h = 0; S.q = []; } S.q.push(keyOf(P, S.b)); settle(S); return true;
}
export const seen = S => { const { q, da, ...s } = S; return s; }; // what a phone is shown: everybody may see all of it

// ---- the computer: calm, clever, strong. The same position and the same seed give the same move, so the service can look whether it was really its move
const WORTH = [0, 100, 320, 330, 500, 900, 0];
// how good a square is for a piece, from a1 (white); written small, in steps of 5
const at = s => s.split(' ').map(Number), FIELD = [null,
  at('0 0 0 0 0 0 0 0 1 2 2 -4 -4 2 2 1 1 -1 -2 0 0 -2 -1 1 0 0 0 5 5 0 0 0 1 1 2 6 6 2 1 1 3 3 5 7 7 5 3 3 11 11 11 11 11 11 11 11 0 0 0 0 0 0 0 0'),
  at('-10 -8 -6 -6 -6 -6 -8 -10 -8 -4 0 1 1 0 -4 -8 -6 1 2 3 3 2 1 -6 -6 0 3 4 4 3 0 -6 -6 1 3 4 4 3 1 -6 -6 0 2 3 3 2 0 -6 -8 -4 0 0 0 0 -4 -8 -10 -8 -6 -6 -6 -6 -8 -10'),
  at('-4 -2 -2 -2 -2 -2 -2 -4 -2 1 0 0 0 0 1 -2 -2 2 2 2 2 2 2 -2 -2 0 2 2 2 2 0 -2 -2 1 1 2 2 1 1 -2 -2 0 1 2 2 1 0 -2 -2 0 0 0 0 0 0 -2 -4 -2 -2 -2 -2 -2 -2 -4'),
  at('0 0 0 1 1 0 0 0 -1 0 0 0 0 0 0 -1 -1 0 0 0 0 0 0 -1 -1 0 0 0 0 0 0 -1 -1 0 0 0 0 0 0 -1 -1 0 0 0 0 0 0 -1 1 2 2 2 2 2 2 1 0 0 0 0 0 0 0 0'),
  at('-4 -2 -2 -1 -1 -2 -2 -4 -2 0 1 0 0 0 0 -2 -2 1 1 1 1 1 0 -2 0 0 1 1 1 1 0 -1 -1 0 1 1 1 1 0 -1 -2 0 1 1 1 1 0 -2 -2 0 0 0 0 0 0 -2 -4 -2 -2 -1 -1 -2 -2 -4'),
  at('4 6 2 0 0 2 6 4 4 4 0 0 0 0 4 4 -2 -4 -4 -4 -4 -4 -4 -2 -4 -6 -6 -8 -8 -6 -6 -4 -6 -8 -8 -10 -10 -8 -8 -6 -6 -8 -8 -10 -10 -8 -8 -6 -6 -8 -8 -10 -10 -8 -8 -6 -6 -8 -8 -10 -10 -8 -8 -6')], LATE = at('-10 -6 -6 -6 -6 -6 -6 -10 -6 -6 0 0 0 0 -6 -6 -6 -2 4 6 6 4 -2 -6 -6 -2 6 8 8 6 -2 -6 -6 -2 6 8 8 6 -2 -6 -6 -2 4 6 6 4 -2 -6 -6 -4 -2 0 0 -2 -4 -6 -10 -8 -6 -4 -4 -6 -8 -10');
function worth(P) { // in hundredths of a pawn, for who is to move
  const { b } = P; let v = 0, big = 0; for (let s = 0; s < 64; s++) { const q = b[s]; if (!q) continue; const a = q < 0 ? -q : q; if (a > 1 && a < 6) big += WORTH[a]; if (a < 6) v += q < 0 ? -WORTH[a] - 5 * FIELD[a][s ^ 56] : WORTH[a] + 5 * FIELD[a][s]; }
  const K = big < 2700 ? LATE : FIELD[6]; v += 5 * (K[P.k[0]] - K[P.k[1] ^ 56]);
  if (big < 2700 && (v > 350 || v < -350)) { const w = v > 0 ? 1 : 0, k = P.k[w], o = P.k[1 - w], far = Math.abs((k & 7) - (o & 7)) + Math.abs((k >> 3) - (o >> 3)), rim = Math.max(3 - (k & 7), (k & 7) - 4) + Math.max(3 - (k >> 3), (k >> 3) - 4); v += (w ? 1 : -1) * (rim * 12 - far * 5); } // who is far ahead drives the other king to the edge: that is how it ends
  return P.t ? -v : v;
}
const rank = (P, m) => { const a = Math.abs(P.b[m & 63]), q = Math.abs(P.b[m >> 6 & 63]); return (q ? WORTH[q] * 10 - WORTH[a] + 5000 : 0) + (m >> 12 ? 4000 : 0); };
const order = (P, l, first) => l.map(m => [m === first ? 1e6 : rank(P, m), m]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(q => q[1]);
function calm(P, a, z, N) { N.n++; const v = worth(P); if (v >= z) return v; if (v > a) a = v; for (const m of order(P, rough(P, [], true))) { const u = go(P, m); if (hit(P, P.k[1 - P.t], P.t)) { back(P, u); continue; } const w = -calm(P, -z, -a, N); back(P, u); if (w >= z) return w; if (w > a) a = w; } return a; }
function look(P, d, a, z, N, ply) {
  const c = hit(P, P.k[P.t], 1 - P.t); if (c) d++; if (d <= 0) return calm(P, a, z, N); if (++N.n > N.most) { N.out = true; return 0; } let any = false;
  for (const m of order(P, rough(P, []), N.best[ply])) { const u = go(P, m); if (hit(P, P.k[1 - P.t], P.t)) { back(P, u); continue; } any = true; const v = -look(P, d - 1, -z, -a, N, ply + 1); back(P, u); if (N.out) return 0; if (v > a) { a = v; N.best[ply] = m; } if (a >= z) return a; }
  return any ? a : c ? -30000 + ply : 0;
}
export const BOT = [{ deep: 1, most: 4000, off: 130, slip: .22 }, { deep: 2, most: 16000, off: 28, slip: 0 }, { deep: 5, most: 60000, off: 0, slip: 0 }]; // off: so much worse it may be; slip: now and then just any move
export function bot(S, seat, level = 1, seed = 0) { // -> a move, or -1
  const B = BOT[Math.max(0, Math.min(2, level))], P = open(S), all = good(P); if (S.o || S.t !== seat || !all.length) return -1; const dice = rng(hash(seed + '/' + S.n + '/' + S.b)); if (all.length === 1) return all[0];
  if (S.d === 1 - seat) { const v = worth(P); if (v < -60 || S.n > 80 && v < 60) return DRAW; } // a draw was offered: yes when it stands worse, or when nothing happens any more
  if (dice() < B.slip) { const safe = all.filter(m => !(m >> 12) || m >> 12 === 5); return safe[Math.floor(dice() * safe.length)]; }
  let l = order(P, all).map(m => [m, 0]), N = { n: 0, most: B.most, best: [], out: false };
  for (let d = 1; d <= B.deep; d++) { const r = []; let a = -1e6; for (const [m] of l) { const u = go(P, m), same = S.q.includes(keyOf(P, shut(P.b))), v = same ? Math.min(0, -look(P, d - 1, -1e6, 1e6, N, 1)) : -look(P, d - 1, -1e6, -(a - B.off - 1), N, 1); back(P, u); if (N.out) break; r.push([m, v]); if (v > a) a = v; } if (N.out) { if (r.length) l = r.sort((x, y) => y[1] - x[1]); break; } // what was looked at so deep: the best of the round before was the first of them
    l = r.sort((x, y) => y[1] - x[1]); if (a > 29000) break; }
  const top = l[0][1], near = l.filter(q => q[1] >= top - B.off), pick = near[Math.floor(dice() * dice() * near.length)][0]; return (pick >> 12) && pick >> 12 !== 5 && !(near.length === 1) ? near[0][0] : pick;
}
