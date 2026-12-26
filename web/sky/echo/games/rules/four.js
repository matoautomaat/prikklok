// SMALL GAMES, the rules of FOUR IN A ROW: seven columns of six, lanterns fall down, four in a line wins. A move is a column, 0..6.
export const W = 7, H = 6;
export const start = (seed, seats = 2) => ({ game: 'four', seats: 2, first: seed & 1, cells: Array(W * H).fill(-1), turn: seed & 1, n: 0, last: -1, line: null, winner: -1, over: false, score: [0, 0] });
const low = (c, x) => { for (let y = 0; y < H; y++) if (c[y * W + x] < 0) return y; return -1; };
function line(c, i) { // the four through this cell, or null
  const x = i % W, y = Math.floor(i / W), who = c[i];
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const l = [i];
    for (const s of [1, -1]) for (let k = 1; k < 4; k++) { const u = x + dx * k * s, v = y + dy * k * s; if (u < 0 || u >= W || v < 0 || v >= H || c[v * W + u] !== who) break; l.push(v * W + u); }
    if (l.length >= 4) return l;
  }
  return null;
}
export function play(s, m) {
  if (s.over || !Number.isInteger(m) || m < 0 || m >= W) return false;
  const y = low(s.cells, m); if (y < 0) return false;
  const i = y * W + m; s.cells[i] = s.turn; s.last = i; s.n++; s.line = line(s.cells, i);
  if (s.line) { s.over = true; s.winner = s.turn; s.score[s.turn] = 1; } else if (s.n >= W * H) s.over = true;
  s.turn = 1 - s.turn; return true;
}
const wins = (s, who, m) => { const y = low(s.cells, m); if (y < 0) return false; const c = s.cells.slice(), i = y * W + m; c[i] = who; return !!line(c, i); };
// It sees a row of its own, mostly sees yours, and likes the middle. It does not think ahead.
export function bot(s, R) {
  const me = s.turn, can = [...Array(W).keys()].filter(x => low(s.cells, x) >= 0), own = can.find(x => wins(s, me, x)); if (own != null) return own;
  const yours = can.find(x => wins(s, 1 - me, x)); if (yours != null && R() < 0.93) return yours;
  const calm = can.filter(x => { const y = low(s.cells, x); if (y + 1 >= H) return true; const c = s.cells.slice(); c[y * W + x] = me; c[(y + 1) * W + x] = 1 - me; return !line(c, (y + 1) * W + x); }), l = calm.length && R() < 0.9 ? calm : can;
  let b = l[0], v = -1; for (const x of l) { const q = 3 - Math.abs(x - 3) + R() * 3.4; if (q > v) { v = q; b = x; } } return b;
}
export const best = s => s.winner;
