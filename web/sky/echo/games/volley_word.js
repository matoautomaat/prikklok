// The words of the match at Coral Beach (echo/beach/volley_net.js): only these get through, and nothing in them is worth anything.
//   i I play here (seat, since when, where)   o I go   t a stroke   j a jump   m a point   a again   s how it stands. at: the shared clock
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, list = (v, n) => Array.isArray(v) && v.length === n && v.every(q => num(q, -9999, 9999)), score = v => Array.isArray(v) && v.length === 2 && v.every(q => int(q, 0, 99));
const flight = f => list(f, 20) && int(f[0], 0, 3) && int(f[1], 0, 7) && int(f[2], -1, 3) && (f[3] === 1 || f[3] === -1) && int(f[4], 0, 3) && f[11] > .05 && f[11] < 5 && f[12] >= 0 && f[12] < 9 && int(f[17], 0, 3) && int(f[18], -1, 3) && int(f[19], 0, 3), PH = ['wait', 'serve', 'rally', 'point', 'over'], WHY = ['floor', 'out', 'net'];
const count = m => int(m.n, 0, 1e6);
export function volleyWord(m) {
  if (!m || typeof m !== 'object' || !num(m.at, 0, 1e14)) return null; const { w, at } = m;
  if (w === 'i') return int(m.i, 0, 3) && num(m.s, 0, 1e14) && num(m.x, -999, 999) && num(m.z, -999, 999) && num(m.u ?? 0, -20, 20) && num(m.v ?? 0, -20, 20) ? { w, at, i: m.i, s: m.s, x: m.x, z: m.z, u: m.u ?? 0, v: m.v ?? 0 } : null;
  if (w === 'o') return { w, at };
  if (w === 't') return flight(m.f) && count(m) && int(m.st, 0, 9999) && int(m.ps, 0, 1e6) ? { w, at, f: m.f.slice(), n: m.n, st: m.st, ps: m.ps } : null;
  if (w === 'j') return int(m.i, 0, 3) && (m.a === 'jump' || m.a === 'block') ? { w, at, i: m.i, a: m.a } : w === 'j' && int(m.i, 0, 3) && m.a === 'dive' && num(m.x, -999, 999) && num(m.z, -999, 999) ? { w, at, i: m.i, a: m.a, x: m.x, z: m.z } : null;
  if (w === 'm') return (m.win === 1 || m.win === -1) && WHY.includes(m.why) && score(m.sc) && int(m.sv, 0, 3) && count(m) ? { w, at, win: m.win, why: m.why, sc: m.sc.slice(), sv: m.sv, n: m.n, big: m.big ? 1 : 0 } : null;
  if (w === 'a') return int(m.sv, 0, 3) ? { w, at, sv: m.sv } : null;
  if (w === 's') return score(m.sc) && int(m.sv, 0, 3) && count(m) && int(m.ma, 0, 1e6) && num(m.lv, 0, 1) && int(m.st, 0, 9999) && int(m.ps, 0, 1e6) && PH.includes(m.ph) && num(m.t, 0, 1e6) && (m.f === 0 || flight(m.f)) ? { w, at, sc: m.sc.slice(), sv: m.sv, n: m.n, ma: m.ma, lv: m.lv, st: m.st, ps: m.ps, ph: m.ph, t: m.t, f: m.f ? m.f.slice() : 0 } : null;
  return null;
}
