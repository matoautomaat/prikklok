// CHEN'S GARDEN: sitting down and getting up. One curve for the guests and for you: a hand on the chair, pull, step in and turn, lean forward,
// hips back and down, slide in with the chair, settle. Getting up is the same road back. Numbers only; metres of the site, no pictures (it runs in a test).
//   const T = createSeats({ seats, plan, way, solids, inn })      seats: every chair and sofa; inn: who draws the chairs (nudge), may be missing
//   T.points(seat)     where everything of this chair is, worked out once (see below); .shut: nobody can reach this chair
//   T.hold(id, by)     the chair is moved by somebody now; T.move(seat, back, turn, side); T.free(id, by): it goes home by itself      T.held(i)      T.update(dt)
//   T.begin(seat, by) -> S      one time sitting down and getting up: S.step(dt) -> pose; S.up() get up; S.hurry() quickly; S.done '' | 'down' | 'up'
//   poseAt(points, q, up, out) -> { x, z, yaw, low, fore, lean, bow, fx, fz, back, turn, side, R, L, look }
//      q: 0 beside the chair | 1 the chair is out | 2 you stand before it | 3 you sit on its edge | 4 slid in | 5 settled. low: 0 stands, 1 sits
//   seatPoints(seat), sitPose(seat, t, up), hurry(S): the same for who only has the chair
const { sin, cos, min, max, abs, hypot, atan2, PI } = Math, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), wrap = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; }, mix = (a, b, k) => a + (b - a) * k;
const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); }, bump = u => (u <= 0 || u >= 1 ? 0 : sin(u * PI) ** 2);
const even = u => { u = clamp(u); const r = 0.22, v = 1 / (1 - r); return u < r ? v * u * u / (2 * r) : u > 1 - r ? 1 - v * (1 - u) ** 2 / (2 * r) : v * (u - r / 2); }; // sets off and stops softly, and goes evenly in between
export const PULL = 0.36, BACK_H = 0.93, SPEED = 0.80; // how far a chair comes out; how high the hand holds its back; how fast you go round it
const mine = new WeakMap(), ZERO = { back: 0, turn: 0, side: 0 };

export function createSeats({ seats, plan, way = null, solids = [], inn = null }) {
  const index = new Map((inn?.seats || plan.SEATS).map((s, i) => [s.id, i])), P = seats.map(s => s), byId = new Map(P.map(s => [s.id, s]));
  const inside = (o, x, z, m = 0) => { const c = cos(o.yaw || 0), n = sin(o.yaw || 0), dx = x - o.x, dz = z - o.z; return o.kind === 'cyl' ? hypot(dx, dz) < o.r + m : abs(dx * c - dz * n) < o.hx + m && abs(dx * n + dz * c) < o.hz + m; };
  const chairs_ = o => o.kind === 'cyl' && (/^seat /.test(o.name || '') || P.some(s => hypot(s.x - o.x, s.z - o.z) < 0.08)), things = solids.filter(o => o.kind !== 'ramp' && !chairs_(o)); // what stands fast; the chairs themselves are counted by their own shape
  const high = things.filter(o => o.y >= 1 && o.y - (o.h ?? 1) < 1.2), stuff = things.filter(o => o.y >= 0.42 && o.y - (o.h ?? 1) < 0.9);
  const wall = (x, z, u, v) => { const n = Math.ceil(hypot(u - x, v - z) / 0.04); for (let k = 0; k <= n; k++) { const a = x + (u - x) * k / n, b = z + (v - z) * k / n; if (high.some(o => inside(o, a, b, 0.02))) return true; } return false; };
  const clear = (x, z) => !solids.some(o => o.kind !== 'ramp' && o.y >= 0.42 && o.y - (o.h ?? 1) < 1.6 && inside(o, x, z, 0.235)); // room for a body, exactly (way.free counts in squares of 20 cm: too coarse this close to a chair)
  const free = (x, z) => !way || way.free(x, z), same = (s, x, z) => plan.inRoom(x, z) === plan.inRoom(s.x, s.z);
  const loc = (s, x, z) => { const dx = x - s.x, dz = z - s.z, a = sin(s.yaw), b = cos(s.yaw); return [dx * b - dz * a, dx * a + dz * b]; }, at = (s, a, b) => [s.x + a * cos(s.yaw) + b * sin(s.yaw), s.z - a * sin(s.yaw) + b * cos(s.yaw)]; // a: to the left of who sits, b: to the table
  const row = s => P.filter(o => o !== s && o.table && o.table === s.table && abs(wrap(o.yaw - s.yaw)) < 0.1 && abs(loc(s, o.x, o.z)[1]) < 0.1).map(o => ({ o, a: loc(s, o.x, o.z)[0] }));
  function room(s) { // how far this chair can come out: not into a wall, a table or another chair
    if (!index.has(s.id) || s.soft) return 0; let d = 0; for (; d < PULL; d += 0.01) for (const a of [-0.2, 0, 0.2]) { const [x, z] = at(s, a, -d - 0.345); if (stuff.some(o => inside(o, x, z, 0.01)) || P.some(o => { if (o === s) return false; const [u, v] = loc(o, x, z); return abs(u) < 0.22 && v > -0.34 && v < 0.24; })) return max(0, d - 0.01); } return PULL;
  }
  const lounge = s => { let best = null, c = 9; for (const v of [0.62, 0.72, 0.52, 0.85]) for (const u of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8]) { const q = at(s, u, v), k = abs(u) + abs(v - 0.62) * 0.5; if (k < c && free(...q)) { c = k; best = q; } } return best; }; // before a sofa
  const edgeOf = s => { let b = 0.32; while (b < 0.6 && stuff.some(o => inside(o, ...at(s, 0, b), 0.02))) b += 0.02; return b; }; // where the sofa ends
  const arms = s => /^(b1|b6|v4)\./.test(s.id), easy = s => { if (s.soft) return lounge(s); const b = way ? way.beside(s) : at(s, 0.52, -0.1), q = b && loc(s, ...b); if (b && abs(q[0]) < 0.36 && q[1] > -0.55) return null; return b && hypot(b[0] - s.x, b[1] - s.z) < 0.85 && same(s, ...b) && !wall(s.x, s.z, ...b) ? b : null; };
  function points(s) {
    s = byId.get(s.id) || s;
    let p = mine.get(s); if (p?.of === P) return p; const pull = room(s), l = row(s); let b = easy(s), via = [];
    if (!b) { // no room beside it: along the row, before the chairs, from the nearest end where you can stand
      const l2 = l.map(o => ({ ...o, b: easy(o.o) })).filter(o => o.b).sort((x, y) => abs(x.a) - abs(y.a)); for (const o of l2) if (!b) { const n = l.filter(q => q.a * o.a > 0 && abs(q.a) <= abs(o.a) + 0.01); if (!wall(...o.b, ...at(s, 0, 0.1))) { b = o.b; via = n; } } }
    if (b && !s.soft && !via.length && abs(loc(s, ...b)[0]) < 0.30) { // you would come from right behind it, where the chair goes: rather beside its back, if a body fits there
      let c = 9; const [u, v] = loc(s, ...b); for (const m of [1, -1]) for (const y of [-0.45, -0.55, -0.30, -0.65, -0.15]) for (const x of [0.46, 0.52, 0.42]) { const q = at(s, m * x, y), k = hypot(m * x - u, y - v); if (k < c && clear(...q) && same(s, ...q) && !wall(s.x, s.z, ...q)) { c = k; b = q; } } }
    const shut = !b; if (!b) b = way?.beside(s) || at(s, 0.52, -0.1);
    const [ba, bb] = loc(s, ...b), sd = ba >= 0 ? 1 : -1, near = l.some(o => o.a * sd > 0 && abs(o.a) < 0.75), tight = pull < 0.2, off = min(0.2, pull * 0.6), over = s.soft || !tight || arms(s) ? 0 : sd * 0.33, front = s.soft ? edgeOf(s) : over && !via.length ? 0.08 : tight ? 0.28 - pull / 2 : 0.42 - pull; // over: hardly room before the chair: you sit down from its side, as on a bench
    let h = [ba, bb]; if (!via.length) for (const k of [1, 0.6, 0.3]) { const q = at(s, ba * 1.02, bb - off * k); if ((free(...q) || clear(...q)) && same(s, ...q)) { h = [ba * 1.02, bb - off * k]; break; } }
    const side = near ? 0.31 : max(0.40, min(abs(ba), 0.46)), walk = via.length ? [h, [ba, front], [over, front]] : s.soft ? [h, [0, front]] : over ? [h, [sd * max(side, 0.33), max(h[1], -0.20)], [over, front]] : [h, [sd * side, max(h[1], -0.20)], [sd * side * 0.92, front], [0, front]];
    // round the corners
    const line = [walk[0]]; for (let i = 1; i < walk.length; i++) { const u = walk[i - 1], v = walk[i], w = walk[i + 1], l1 = hypot(v[0] - u[0], v[1] - u[1]); if (!w || l1 < 0.02) { line.push(v); continue; } const r = min(0.13, l1 / 2, hypot(w[0] - v[0], w[1] - v[1]) / 2), l2 = hypot(w[0] - v[0], w[1] - v[1]) || 1, A = [v[0] + (u[0] - v[0]) / l1 * r, v[1] + (u[1] - v[1]) / l1 * r], B = [v[0] + (w[0] - v[0]) / l2 * r, v[1] + (w[1] - v[1]) / l2 * r]; for (let k = 0; k <= 6; k++) { const t = k / 6, e = 1 - t; line.push([e * e * A[0] + 2 * e * t * v[0] + t * t * B[0], e * e * A[1] + 2 * e * t * v[1] + t * t * B[1]]); } }
    const far = [0]; for (let i = 1; i < line.length; i++) far.push(far[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const long = far.at(-1), yaw0 = via.length ? s.yaw : s.soft ? s.yaw + PI * 0.75 * sd : atan2(at(s, sd * 0.1, -0.30)[0] - b[0], at(s, sd * 0.1, -0.30)[1] - b[1]);
    const y = s.y + (s.h ?? (s.soft ? 0.44 : plan.SEAT_H)), edge = 0.36, T = [via.length || !pull ? 0.30 : 0.62, max(0.5, long / SPEED, abs(wrap(s.yaw - yaw0)) / 2.9), over || s.soft ? 1.12 : 0.98, pull > 0.05 ? 0.70 : 0.35, 0.34];
    p = { of: P, seat: s, id: s.id, shut, pull, sd, front, over, soft: !!s.soft, h, line, far, long, yaw0: wrap(yaw0), via: via.map(o => ({ id: o.o.id, s: o.o, a: o.a, most: min(0.24, room(o.o)) })), skew: near && !via.length && pull > 0.2 ? -sd * 0.16 : 0, slip: near && !via.length && pull > 0.2 ? -sd * 0.05 : 0, T, seatY: y, toes: s.soft ? 0.36 : pull ? 0.30 : 0.27, base: s.table ? 1 : 0, edge,
      beside: [...b, wrap(yaw0)], out: b, in: at(s, over, front), back: [...((q => [q[0], s.y + BACK_H, q[1]])(at(s, 0, -0.33)))], hip: [s.x, y + 0.095, s.z], hands: [1, -1].map(m => { const q = at(s, m * 0.17, edge + 0.07); return [q[0], s.y + plan.TABLE_H + 0.02, q[1]]; }), at: (a, c) => at(s, a, c), loc: (x, z) => loc(s, x, z) };
    mine.set(s, p); return p;
  }

  // ---- the chairs. Who moves one holds it; a chair nobody holds any more goes home by itself
  const live = new Map(), by = new Map(), rest = new Map(), /* rest: it still leans aside from who brushed past it */ draw = (s, o) => { const i = index.get(s.id); if (i === undefined || !inn?.nudge) return; const [x, z] = at(s, o.side, -o.back), r = rest.get(i); inn.nudge(i, x - s.x + (r ? r[0] : 0), z - s.z + (r ? r[1] : 0), o.turn); };
  const hold = (id, who = 'x') => { if (byId.has(id)) by.set(id, who); }, let_go = (id, who) => { if (!who || by.get(id) === who) by.delete(id); };
  function move(s, back, turn = 0, side = 0) { let o = live.get(s.id); if (!o) { if (!back && !turn && !side) return; live.set(s.id, o = { s, back: 0, turn: 0, side: 0 }); } if (o.back === back && o.turn === turn && o.side === side) return; o.back = back; o.turn = turn; o.side = side; draw(s, o); }
  function soft(i, x, z) { if (hypot(x, z) > 0.002) rest.set(i, [x, z]); }
  function update(dt) { for (const [i, r] of rest) { const k = Math.exp(-6 * dt); r[0] *= k; r[1] *= k; const end = hypot(r[0], r[1]) < 0.002; if (end) rest.delete(i); const s = (inn?.seats || plan.SEATS)[i]; draw(byId.get(s.id), live.get(s.id) || ZERO); } for (const [id, o] of live) { if (by.has(id)) continue; const l = max(abs(o.back), abs(o.turn) * 0.4, abs(o.side)), k = l < 0.002 ? 0 : max(0, 1 - dt * min(5, 0.55 / l)); o.back *= k; o.turn *= k; o.side *= k; draw(o.s, o); if (!k) live.delete(id); } }
  const chair = id => live.get(id) || null;

  // ---- one time sitting down and getting up again
  function begin(s, who = 'x', { q = 0, tempo = 1 } = {}) {
    s = byId.get(s.id) || s; const p = points(s), O = {}, S = { p, q, dir: 1, rate: tempo, done: '', who, now: O, v: 0 }, ids = [s.id, ...p.via.map(o => o.id)];
    const grip = () => { for (const id of ids) if (!by.has(id)) by.set(id, who); }, loose = () => { for (const id of ids) let_go(id, who); };
    S.step = dt => { // the speed itself changes softly, so turning round halfway is not a jerk
      const goal = S.dir * S.rate; S.v = S.v === 0 && !S.on ? goal : S.v + clamp(goal - S.v, -dt * 9, dt * 9); S.on = true;
      let left = dt, n = 0; while (left > 1e-6 && n++ < 9) { const i = S.v > 0 ? min(4, Math.floor(S.q + 1e-9)) : max(0, Math.ceil(S.q - 1e-9) - 1), T = p.T[i], end = S.v > 0 ? i + 1 : i, need = abs(end - S.q) * T / max(1e-3, abs(S.v)); if (S.q >= 5 && S.v > 0 || S.q <= 0 && S.v < 0) break; if (need > left) { S.q += S.v * left / T; left = 0; } else { S.q = end; left -= need; } }
      S.q = clamp(S.q, 0, 5); S.done = S.q >= 5 && S.dir > 0 ? 'down' : S.q <= 0 && S.dir < 0 ? 'up' : ''; poseAt(p, S.q, S.dir < 0, O);
      if (S.done) loose(); else grip(); if (by.get(s.id) === who || S.done) { move(s, O.back, O.turn, O.side); for (const o of p.via) if (S.done || by.get(o.id) === who) move(o.s, o.back || 0); } return O;
    };
    S.up = () => { S.dir = -1; S.done = ''; }; S.down = () => { S.dir = 1; S.done = ''; }; S.left = () => { let t = 0; for (let i = 0; i < 5; i++) t += p.T[i] * (S.dir > 0 ? clamp(i + 1 - S.q) : clamp(S.q - i)); return t; };
    S.hurry = (most = 0.9) => { S.rate = clamp(S.left() / most, 2, 3); }; S.end = loose; poseAt(p, q, false, O); return S;
  }
  return { points, clear, hold, free: let_go, move, soft, update, chair, held: i => { const s = (inn?.seats || plan.SEATS)[i]; return !!s && (by.has(s.id) || live.has(s.id)); }, begin, by: id => byId.get(id), clear() { by.clear(); for (const [, o] of live) { o.back = o.turn = o.side = 0; draw(o.s, o); } live.clear(); } };
}

const hand = (o, p, a, b, y, k, grip) => { const [x, z] = p.at(a, b); o.x = x; o.y = y; o.z = z; o.k = k; o.grip = grip; return o; };
export function poseAt(p, q, up = false, O = {}) {
  const s = p.seat, u0 = clamp(q), u1 = clamp(q - 1), u2 = clamp(q - 2), u3 = clamp(q - 3), u4 = clamp(q - 4), R = O.R ||= {}, L = O.L ||= {}; let a, b, c = 0;
  const first = p.via.length > 0; if (!first) c = p.pull * ease((u0 - 0.26) / 0.74);
  // where you stand
  const B = p.loc(p.beside[0], p.beside[1]), w = ease((u0 - 0.30) / 0.70); a = mix(B[0], p.h[0], w); b = mix(B[1], p.h[1], w);
  if (q > 1) { const d = even(u1) * p.long, f = p.far; let i = 1; while (i < f.length - 1 && f[i] < d) i++; const k = clamp((d - f[i - 1]) / (f[i] - f[i - 1] || 1)), l = p.line; a = mix(l[i - 1][0], l[i][0], k); b = mix(l[i - 1][1], l[i][1], k); }
  if (first) { c = p.pull * ease((0.95 - abs(a)) / 0.5); for (const o of p.via) o.back = q >= 5 || q <= 0 ? 0 : o.most * ease((0.80 - abs(a - o.a)) / 0.45); }
  const slid = 0.56 * ease(u3 / 0.52) + 0.44 * ease((u3 - 0.48) / 0.52); O.fa = a; O.fb = b; if (q > 2) { b = mix(p.front, -c, ease((u2 - 0.06) / 0.92)); O.fa = p.over * (1 - slid); O.fb = mix(p.front, p.toes, slid); }
  if (q > 3) { c = p.pull * (1 - slid); b = -c; }
  O.back = c; O.turn = p.skew * (first ? 1 : ease((u0 - 0.3) / 0.7)) * (1 - ease((q - 2.6) / 1.2)); O.side = p.slip * ease((u0 - 0.3) / 0.7) * (1 - ease((q - 3) / 0.9));
  if (first) O.turn = 0; if (O.back < 1e-6) O.back = 0;
  if (q > 2) a = mix(p.over, O.side, ease((u2 - 0.03) / 0.8)); [O.x, O.z] = p.at(a, b); [O.fx, O.fz] = p.at(O.fa, O.fb);
  O.yaw = p.yaw0 + wrap(s.yaw - p.yaw0) * ease((u1 - 0.12) / 0.88) + (q > 2 ? O.turn * ease(u2) * 0.6 : 0);
  // the body: the shoulders go forward first, then the hips back and down; the end is slow
  O.low = q <= 2 ? 0 : q >= 3 ? 1 : mix(ease((u2 - 0.10) / 0.84), even((u2 - 0.10) / 0.88), 0.35); O.fore = q <= 2 ? 0 : 0.07 * ease(u2) * (1 - slid);
  const top = up ? 0.64 : 0.56; O.lean = q < 1.8 ? 0.05 + 0.16 * bump(q / 1.15) * (p.pull ? 1 : 0.3) : q < 2.42 ? mix(0.05, top, ease((q - 1.8) / 0.62)) : q < 3 ? mix(top, 0.30, ease((q - 2.62) / 0.38)) : q < 4 ? mix(0.30, 0.17, slid) + 0.05 * (bump(u3 / 0.5) + bump((u3 - 0.5) / 0.5)) : mix(0.17, 0.055, ease(u4));
  O.look = q < 1 ? 0.42 : q < 2 ? mix(0.42, 0.30, u1) : q < 4 ? 0.30 : mix(0.30, 0.02, ease(u4)); O.q = q;
  // the hands
  const y = s.y, t = y + 0.755, m = p.sd > 0 ? -1 : 1, H = m < 0 ? R : L, W = m < 0 ? L : R, seat = p.seatY + 0.035, rim = p.edge - 0.005;
  if (q < 1.32) { hand(H, p, p.sd * 0.15 + O.side, -c - 0.325, y + BACK_H, first || !p.pull ? 0 : ease(u0 / 0.24) * (1 - ease((q - 1.04) / 0.26)), 'back'); W.k = 0; }
  else if (q < 2.62) { const k = p.base * ease((q - 1.72) / 0.3) * (1 - ease((q - 2.32) / 0.3)); hand(L, p, 0.19, rim, t, k, 'table'); hand(R, p, -0.19, rim, t, up ? k : 0, 'table'); }
  else if (q < 4.12 && (!up || q < 3.05)) { const k = ease((q - 2.62) / 0.3) * (up ? 1 - ease((q - 2.85) / 0.2) : 1 - ease((q - 3.86) / 0.26)); hand(L, p, 0.235 + O.side, -c + 0.05, seat, k, 'seat'); hand(R, p, -0.235 + O.side, -c + 0.05, seat, k, 'seat'); }
  else { const k = p.base * (up ? ease((q - 3.05) / 0.4) : ease((q - 4.12) / 0.5)); hand(L, p, 0.17, rim, t, k, 'table'); hand(R, p, -0.17, rim, t, k, 'table'); }
  return O;
}

export const seatPoints = seat => mine.get(seat) || null; // after createSeats().points(seat)
export function sitPose(seat, t, up = false) { const p = mine.get(seat); if (!p) return null; let q = up ? 5 : 0; for (let i = up ? 4 : 0; i >= 0 && i < 5 && t > 0; i += up ? -1 : 1) { const k = min(1, t / p.T[i]); q += up ? -k : k; t -= p.T[i]; } const o = poseAt(p, q, up); return { ...o, chair: { back: o.back, turn: o.turn, side: o.side }, handR: o.R, handL: o.L, done: up ? q <= 0 : q >= 5 }; }
export const hurry = S => S.hurry();
