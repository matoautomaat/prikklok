// BOARD GAMES: four in a row. Seven columns of six, a disc falls to the lowest free place, four of your own in a line wins. Pure rules, the same file on the phone and
// on the service; what every game of the table has: see boards.js, GAMES.
//   S = start()     S.b: 42 signs, row by row from below ('.' free, '0' and '1' the two of us), S.t: who is to move, S.l: the last place, S.w: the four that won, S.o: null or { win, why }
//   a move is a column, 0..6, seen by the one who begins; GIVE gives up
import { hash, rng } from './rand.js';

export const W = 7, H = 6, GIVE = 32001, SEATS = [2, 2], ENOUGH = 12;
const LINES = [], OF = Array.from({ length: W * H }, () => []); // every four in a line, and which of them go through a place
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) { const ex = x + dx * 3, ey = y + dy * 3; if (ex < 0 || ex >= W || ey >= H) continue; const l = [0, 1, 2, 3].map(k => x + dx * k + (y + dy * k) * W); for (const i of l) OF[i].push(LINES.length); LINES.push(l); }
export const low = (b, x) => { for (let i = x; i < W * H; i += W) if (b[i] === '.') return i; return -1; }; // where a disc comes to lie, or -1

export const start = () => ({ b: '.'.repeat(W * H), t: 0, n: 0, l: -1, w: null, o: null });
export const turnOf = S => (S.o ? -1 : S.t);
export const legal = S => (S.o ? [] : [0, 1, 2, 3, 4, 5, 6].filter(x => low(S.b, x) >= 0));
export function play(S, seat, m) {
  if (S.o || (seat !== 0 && seat !== 1)) return false; if (m === GIVE) { S.o = { win: 1 - seat, why: 'gave' }; return true; }
  if (seat !== S.t || !Number.isInteger(m) || m < 0 || m >= W) return false; const i = low(S.b, m); if (i < 0) return false;
  S.b = S.b.slice(0, i) + seat + S.b.slice(i + 1); S.n++; S.l = i; S.t = 1 - seat; const l = OF[i].find(k => LINES[k].every(q => S.b[q] === String(seat)));
  if (l !== undefined) { S.w = [...new Set(OF[i].filter(k => LINES[k].every(q => S.b[q] === String(seat))).flatMap(k => LINES[k]))]; S.o = { win: seat, why: 'four' }; } else if (S.n === W * H) S.o = { win: -1, why: 'full' };
  return true;
}
export const seen = S => structuredClone(S); // nothing is hidden

// ---- the computer: looks ahead, the lines that are still open count. calm: two moves and it often overlooks something; clever: five; strong: as far as NODES go
const WORTH = [0, 1, 6, 30], ORDER = [3, 2, 4, 1, 5, 0, 6], DEEP = [2, 5, 12], NODES = 260000, WON = 1e6;
export function bot(S, seat, lv, seed) {
  const R = rng(hash('four', seed, S.n)), c = [new Int8Array(LINES.length), new Int8Array(LINES.length)], top = new Int8Array(W); let worth = 0, nodes = 0; // worth: for seat
  const val = k => (c[0][k] ? (c[1][k] ? 0 : WORTH[c[0][k]] ?? 0) * (seat === 0 ? 1 : -1) : (WORTH[c[1][k]] ?? 0) * (seat === 1 ? 1 : -1));
  const put = (x, who) => { const i = x + top[x]++ * W; let won = false; for (const k of OF[i]) { worth -= val(k); if (++c[who][k] === 4) won = true; worth += val(k); } return won; };
  const take = (x, who) => { const i = x + --top[x] * W; for (const k of OF[i]) { worth -= val(k); c[who][k]--; worth += val(k); } };
  for (let i = 0; i < W * H; i++) if (S.b[i] !== '.') put(i % W, +S.b[i]);
  const dive = (who, deep, a, b, n) => { // what it is worth for `who`
    if (n === W * H) return 0; if (deep <= 0) return who === seat ? worth : -worth; if (++nodes > NODES) return NaN;
    for (const x of ORDER) { if (top[x] >= H) continue; const won = put(x, who); const v = won ? WON - n : -dive(1 - who, deep - 1, -b, -a, n + 1); take(x, who); if (v !== v) return v; if (v > a) a = v; if (a >= b) break; } return a;
  };
  const can = legal(S); let order = ORDER.filter(x => can.includes(x)), best = order[0]; if (!S.n) return lv === 2 ? 3 : 2 + Math.floor(R() * 3);
  for (let deep = lv === 2 ? 4 : DEEP[lv]; deep <= DEEP[lv]; deep++) { // deeper and deeper, until the counted time is up
    const l = []; let a = -Infinity, cut = false; for (const x of order) { const won = put(x, seat), v = won ? WON - S.n : -dive(1 - seat, deep - 1, lv === 2 ? -WON * 2 : -WON * 2, lv === 2 ? -a + 1 : WON * 2, S.n + 1); take(x, seat); if (v !== v) { cut = true; break; } l.push([x, v]); if (v > a) a = v; }
    if (cut) break; const noise = lv === 0 ? 26 : lv === 1 ? 5 : .5; l.forEach(q => { q.push(Math.abs(q[1]) > WON / 2 ? (lv === 0 && q[1] < 0 && R() < .3 ? 0 : q[1]) : q[1] + R() * noise); }); l.sort((p, q) => q[2] - p[2]); best = l[0][0]; order = l.map(q => q[0]); if (Math.abs(l[0][1]) > WON / 2) break;
  }
  return best;
}
