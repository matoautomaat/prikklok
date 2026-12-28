// TABLE TENNIS, the rules: a real ball over a real table, no picture in here. Everything is seen from you: x to your right, f along the table away from you
// (your edge -1.37, the net 0, the other edge 1.37), h the height above the grass. The other one sees the same mirrored (mirror()).
// You walk yourself: nobody moves you. Behind the table there is room, and the ball flies on after the bounce until it comes down a second time: go to it.
//
//   const m = createMatch({ foe: 'easy' | 'good' | 'master' | null (a friend), roll })      m.step(dt) -> list of what happened, m.t runs in seconds
//   m.move(x, f)   the stick, -1..1: to the right, to the table. Let go and you stand still
//   m.swing({ dir, power, lift, late, tap })      one press is one swing, and it goes at once (moment.js): from the bounce on your side until the ball is past you it is a good stroke. late: ms between the moment you moved and now, so it is judged fairly. A tap goes where the stick points, else where its moment sends it
//   m.steer({ dir, power, lift })  what the finger still did after it came down: until the bat meets the ball, at a serve until the ball is struck      m.blow()  null | { t, from, x, f, h, side } the stroke that is on its way: when and where it meets the ball      m.rest  s until the arm is back
//   m.phase 'serve' (m.server 0 you, 1 the other) | 'fly' (m.to: who has to strike) | 'point' | 'end'      m.score [you, other]      m.ball { x, f, h, spin, on }
//   m.men[0|1] { x, f, vx, vf, side, dive, stuck, aim }      where both are, each in his OWN view      m.reach(w) { t, x, f, h, d, side }  where and when the ball passes who (0|1) as he stands now, d: how far from him
//   m.best  { x, f }  where you would stand well for this ball      m.due  seconds until the ball is there for you
//   m.swing({ ..., smash: true })  the button SMASH: m.cool[0|1] s until he may again; too soon, or at a smash, it is a plain stroke      m.bar { on, p, stop, grade }  your serve (special.js): the swing stops it and serves
//   what happens: { e: 'toss' | 'hit' | 'bounce' | 'net' | 'grass' | 'air' | 'miss' | 'brake' | 'point' | 'end', who, ... }
//   a friend: every own stroke comes out as `word` in 'hit' ([...numbers]); m.hear(word) plays his, m.see(x, f): there he runs. m.miss is said by the one who missed
//   a word can get lost: who waits too long for the friend says his own last stroke once more ('again' with its word); m.heard(word): that one you had already
//   look: true: somebody who looks on. Nobody here strikes; m.hear, m.see and m.miss take who (0|1) and both walk by themselves to where the ball will be (ball/onlook.js)
import { BUSY, FLAIL, LATE, PREP, SOON, TIRED, TORN, WORN, judge } from './moment.js';
import { windowOf } from './swing.js';
import { COOL, FRIEND, MEET, MID, bar, grade, isAce, round_ } from './special.js';
const { abs, max, min, sqrt, hypot, sign, round } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k;

export const TABLE = { half: 1.37, wide: 0.7625, h: 0.76, net: 0.1525 }, R = 0.024, TO = 7, G = 9.8, HOME = -2.1, LINE = -1.12, BATH = 0.98; // HOME: the middle, where you do well to go back to; LINE: nearer to the net nobody can stand and strike
export const TOSS = 0.24; // s from the tap to the bat at a serve: a swipe that goes on in it says where
export const ASK = 1.2; // s after the ball is dead for the friend, until you say your stroke once more
export const ROOM = { wide: 2.2, back: -4.37, front: -1.5 }, ARM = 0.55, LUNGE = 0.6, TAPS = 0.38, FRONT = 0.38, AHEAD = 0.36, FEET = 3.4, STUCK = 0.35; // where you can walk; metres your bat reaches, what a lunge adds, a tap adds (without a swipe you throw yourself less far), how far before you you strike, how much further ahead the arm still gets it; m/s; s to get up after a lunge
const TOP = TABLE.h + R, QUICK = 20, BRAKE = 26, SIDE = 0.33;
// how strong they are. feet m/s, eye: s before he runs, miss: how often a ball he had to run for goes wrong, fast: how much a hard one troubles him, save: how often a lunge gets it, aim: how often he plays away from where you stand, hard: power,
// smash: how often he smashes a ball he reaches well when his ten seconds are over, back: how often he returns yours, ace: how often a perfect serve beats him, first: how often his own serve is perfect, and goes wrong; short, lob: how often he drops one short when you are deep, and lifts one when he is in trouble, up: how much harder he plays with every stroke of the rally, pace: how fast his ball is (below 1: faster), wide: how far a corner ball runs off to the side after the bounce
// kind: he plays along with how you stand: two points ahead and he runs this much faster and plays sharper, two behind and he is milder and your moment wider (never narrower). It lasts until the score turns. ease: how much wider your moment is against him, arm: metres that you throw yourself further against him. play: what he likes, in parts: over it (top: fast, jumps on), under it (under: slow, stays behind), high (lob), flat. kill: how often he punishes a weak high ball
export const FOES = {
  easy: { /* patient: slow and with much under it, not far from you, and plays along with you */ kind: 0.15, ease: 1.5, arm: 0.15, feet: 4, eye: 0.18, miss: 0.09, fast: 0.08, save: 0.76, aim: 0.6, hard: [0.15, 0.5], smash: 0.15, back: 0.72, ace: 0.3, first: [0.04, 0.08], short: 0.08, lob: 0.45, play: [0.08, 0.64, 0.12], kill: 0.12, up: 0.02, pace: 1.32, wide: 0.2 },
  good: { /* smashes: fast, over it, and every high ball is his */ ease: 1.2, feet: 4.15, eye: 0.16, miss: 0.055, fast: 0.06, save: 0.78, aim: 0.86, hard: [0.6, 0.95], smash: 0.6, back: 0.82, ace: 0.25, first: [0.12, 0.05], short: 0.07, lob: 0.06, play: [0.72, 0.03, 0], kill: 0.6, up: 0.035, pace: 1.02, wide: 0.9 },
  master: { /* sly: never twice the same, short when you are deep, away from where you run */ feet: 4.2, eye: 0.14, miss: 0.05, fast: 0.05, save: 0.85, aim: 0.93, hard: [0.6, 1], smash: 0.45, back: 0.92, ace: 0.12, first: [0.2, 0.025], short: 0.32, lob: 0.25, play: [0.36, 0.34, 0.06], kill: 0.6, up: 0.045, pace: 0.93, wide: 1.4 },
};

// ============================================================ the flight: pieces of a throw, one after the other
const piece = (t0, T, x, f, h, vx, vf, vh, g) => ({ t0, T, x, f, h, vx, vf, vh, g });
const at = (p, t, o) => { const u = t - p.t0; o.x = p.x + p.vx * u; o.f = p.f + p.vf * u; o.h = p.h + p.vh * u - p.g * u * u / 2; return o; };
const throwTo = (t0, T, a, b, g) => piece(t0, T, a.x, a.f, a.h, (b.x - a.x) / T, (b.f - a.f) / T, (b.h - a.h + g * T * T / 2) / T, g);
const overNet = p => { if (p.vf <= 0) return 9; const u = -p.f / p.vf; return p.h + p.vh * u - p.g * u * u / 2 - (TABLE.h + TABLE.net + R); };

// a stroke, by somebody who sees himself at f < 0: from a, to the spot (x, f) on the other half, there after T seconds, with spin -1 (under it) .. 1 (over it)
export function fly(s) { // s: { a, x, f, T, spin, serve, flat: a smash of the button or a perfect serve, bad: 0 | 1 out | 2 net }
  const g = G * (1 + max(0, s.spin) * 0.75 + min(0, s.spin) * 0.28), L = []; let a = s.a, t = 0;
  if (s.serve) { const own = { x: mix(a.x, s.x, 0.22), f: -0.92, h: TOP }, T = 0.2; L.push(throwTo(0, T, a, own, G)); t = T; a = own; }
  let T = s.T, p; if (s.bad === 2) { p = throwTo(t, T, a, { x: s.x, f: 0.6, h: TOP - 0.5 }, g); const u = -a.f / p.vf, h = clamp(p.h + p.vh * u - g * u * u / 2, TABLE.h + 0.05, TABLE.h + TABLE.net - 0.02); p = throwTo(t, u, a, { x: a.x + (s.x - a.x) * 0.6, f: -0.02, h }, g); L.push(p); L.push(piece(t + u, 0.16, a.x + (s.x - a.x) * 0.6, -0.03, h, 0.1, -0.5, 0, G * 2)); L.net = t + u; L.end = t + u + 0.5; return L; }
  for (let i = 0; i < 12; i++) { p = throwTo(t, T, a, { x: s.x, f: s.f, h: TOP }, g); if (s.bad === 1 || overNet(p) > 0.03) break; T *= 1.07; } // always just over the net: a very hard low ball becomes a little slower by itself
  L.push(p); t += T; if (s.bad === 1) { L.push(piece(t, 0.4, s.x, s.f, TOP, p.vx, p.vf, p.vh - g * T, g)); L.end = t + 0.4; L.over = true; return L; }
  L.down = t; const vin = p.vh - g * T, vh = s.flat ? clamp(-vin * 0.5, 1.75, 2.1) /* a smash stays low and shoots on */ : clamp(-vin * (0.86 - 0.05 * s.spin), 1.75, 4.3), k = s.spin > 0 ? 0.86 + 0.2 * s.spin : 0.86 + 0.42 * s.spin, vf = p.vf * k, vx = p.vx * k + (s.curl || 0); // after the bounce: over it jumps on, under it stays behind
  // it comes down a second time: on the table when it is a short one, else on the grass
  const back = 2 * vh / G, on = abs(s.x + vx * back) < TABLE.wide && s.f + vf * back < TABLE.half, U = on ? back : (vh + sqrt(vh * vh + 2 * G * (TOP - R))) / G; L.push(piece(t, 9, s.x, s.f, TOP, vx, vf, vh, G)); L.second = t + U; L.short = on; L.end = L.second;
  // the good place to meet it: when it has just begun to fall, but not nearer to the net than anybody can reach
  const u = min(U - 0.05, max(vh / G * 1.1, vf > 0.2 ? (-LINE - s.f) / vf : 0)); L.meet = t + u; const o = at(L.at(-1), L.meet, {}); L.x = o.x; L.f = o.f; L.h = o.h; return L;
}
export const where = (L, t, o = {}) => { let i = 0; while (i < L.length - 1 && t >= L[i + 1].t0) i++; at(L[i], t, o); return o; };
export const mirror = o => { o.x = -o.x; o.f = -o.f; return o; };

// what a swing makes of a ball that hangs at a (your view): s { dir, power, lift }, j what the moment was, far 0..1 how much of a lunge it was, off 0..1 how badly you stood to it (too close, or stretched), rally: how long it goes already
export function strike(a, s, j, { far = 0, off = 0, rally = 0, open = 0, roll = Math.random, serve = false, slow = 1, wide = 1 } = {}) {
  const side = a.x < -0.05 ? -1 : 1, high = clamp((a.h - 1.04) / 0.25), sure = j.clean * (1 - 0.5 * far) * (1 - 0.35 * off), hard = max(s.power, s.tap && !serve && j.k === 'perfect' ? 0.72 + 0.28 * high : 0) * sure, bad_ = j.k === 'wild', sweet = !serve && j.k === 'perfect', D = max(1, (0.9 - a.f) / 2.55);
  let x = clamp(s.dir * 0.62 + (sweet && s.power > 0.7 && abs(s.dir) > 0.9 ? 0.09 * sign(s.dir) : 0) /* hard, to the corner and exact: the very edge */ + (s.dir ? j.pull * side * 0.16 : j.pull ? j.pull * side * 0.68 : (open || a.x * 0.5) * 0.6), sweet ? -0.71 : -0.68, sweet ? 0.71 : 0.68), spin = s.lift > 0.25 ? s.lift * (0.5 + 0.5 * s.power) : s.lift < -0.25 && (s.chop || s.power < 0.75) ? s.lift * 0.9 : sweet && s.tap ? 0.5 : bad_ ? 0 : 0.12; // a tap: exact into the free corner, early across, late along the line. wild: a tired arm, weak and high
  const smash = !serve && !!s.smash, green = serve && s.grade === 'green', lob = !serve && !smash && !s.loop && s.lift > 0.4 && (a.f < -2.45 || far > 0 || a.h < 0.62 || s.high), short = spin < -0.2 && !smash && !s.chop; const weak = !serve && !smash && !lob && !short && (bad_ || off > 0.6 || far > 0.5); // lob: from far behind the table a swipe up is a high ball that buys time
  if (smash) spin = 1; if (lob) spin = 0.1; let f = smash ? 0.98 : lob ? 0.95 : short ? 0.4 : (s.chop ? 0.52 : 0.72) + 0.3 * hard, T = smash ? 0.23 * D ** 0.7 + 0.05 * far : lob ? 0.93 + 0.06 * (D - 1) : short ? 0.56 * D ** 0.6 : mix(0.62, 0.37, hard) * D ** 0.8 - min(0.13, rally * 0.008);
  if (!smash && !lob) T += 0.26 * far + 0.16 * off + (bad_ ? 0.2 : 0) + (s.chop ? 0.1 : 0) - (sweet ? 0.03 : 0) + (a.h < 0.6 ? 0.12 : 0); /* a poor ball goes high and slow */ if (serve) { T = mix(0.46, 0.34, hard) * D ** 0.6; f = short ? 0.45 : 0.85; if (green) { T = 0.25; f = 1.02; spin = 1; } } T = green || smash ? T : clamp(T * slow, 0.33, 1.35);
  let bad = 0; // nothing by chance: a stroke of yours at the table always gets over; only a serve in the red does not
  if (serve && s.grade === 'red') { bad = roll() < 0.5 ? 1 : 2; if (bad === 1) f = 1.6; }
  const o = { a: { x: a.x, f: a.f, h: a.h }, x, f, T, spin, serve, bad, smash, flat: smash || green, lob, weak, curl: serve || lob ? 0 : (smash ? 0.75 : 1) * clamp(clamp((abs(s.dir) - 0.45) / 0.45) * sign(s.dir) * (0.6 + 1 * hard + min(1.5, rally * 0.09)) * wide, -3.1, 3.1) }; if (smash && !bad) for (let i = 0; i < 30 && fly(o).meet < MEET; i++) o.T += 0.012; /* fast, but always to be returned */ return o;
}
// one stroke as a few whole numbers, for the other phone. Both phones make their flight from exactly these
export const pack = (s, n) => [n, ...[s.a.x, s.a.f, s.a.h, s.x, s.f, s.T, s.spin, s.curl].map(v => round(v * 1000)), (s.serve ? 1 : 0) + (s.smash ? 2 : 0) + s.bad * 4];
const LOW = [-3400, -4300, 100, -800, 200, 180, -1000, -3200], HIGH = [3400, -100, 2300, 800, 2300, 1600, 1000, 3200];
export function unpack(w) { if (!Array.isArray(w) || w.length !== 10 || !w.every(Number.isInteger) || w[0] < 0 || w[0] > 9999 || w[9] < 0 || w[9] > 11) return null; for (let i = 0; i < 8; i++) if (w[i + 1] < LOW[i] || w[i + 1] > HIGH[i]) return null; const v = w.slice(1, 9).map(q => q / 1000); return { a: { x: v[0], f: v[1], h: v[2] }, x: v[3], f: v[4], T: v[5], spin: v[6], curl: v[7], serve: !!(w[9] & 1), smash: !!(w[9] & 2), flat: w[9] & 2 ? v[6] > 0.95 : w[9] === 1 && v[5] < 0.3 /* the smash of an older page flies as that page flies it */, bad: w[9] >> 2 }; }

// ============================================================ the match
export function createMatch({ foe = 'easy', roll = Math.random, first = 0, to = TO, look = false } = {}) {
  const K = FOES[foe] || null, man = () => ({ x: 0.1, f: HOME, vx: 0, vf: 0, side: 1, dive: 0, stuck: 0, wait: 0, aim: 0, goal: [0.1, HOME] }), men = [man(), man()];
  const m = { foe, K, look, men, score: [0, 0], phase: 'serve', server: first, first, t: 0, ph: 0, to: 0, rally: 0, best_: 0, balls: 0, ball: { x: 0, f: -1.7, h: 1, on: true, spin: 0 }, L: null, s: null, due: 9, n: 0, slow: 1, smash: false, won: null, last: null, held: null, rest: 0, tired: 0, best: null, cool: [0, 0], bar: { on: false, p: 0, stop: null, grade: null }, ace: false };
  let out = [], free = null, gone = 0 /* how long the ball was on its way when the point fell: it simply flies on */, toss = null, plan = null, lost = false, lag = 0, asked = 0, last = '', heard = [-99, -99], lock = null, open = 0, stick = [0, 0], fast = false; const say = (e, o) => out.push({ e, ...o }), O = {};
  const total = () => m.score[0] + m.score[1], who = () => { const k = total(); return (m.first + (min(...m.score) >= to - 1 ? k : k >> 1)) % 2; };
  function begin() { m.bar.stop = m.bar.grade = null; m.ace = false; m.last = null; m.phase = 'serve'; m.ph = 0; free = null; m.server = who(); m.L = m.s = null; m.rally = 0; m.smash = false; m.held = m.best = null; toss = plan = lock = null; lost = false; for (const q of men) q.dive = q.aim = 0; if (K) men[1].goal = [0.1, HOME]; if (look) for (const q of men) q.goal = [0.1, HOME]; }
  function launch(w, s, j) { // w strikes: s is in his own view
    m.s = s; m.L = fly(s); asked = 0; free = lock = plan = null; gone = 0; lost = false; if (w === 0) m.sent = m.t; m.striker = w; m.to = 1 - w; m.phase = 'fly'; m.ph = 0; m.n++; m.held = null; toss = null; if (!s.serve) m.rally++; m.best_ = max(m.best_, m.rally); m.smash = !!s.smash; if (m.smash) m.cool[w] = COOL; m.ace = isAce(s); m.ball.spin = s.spin; m.slow = w === 0 && !K ? 1 + min(0.8, lag / max(0.5, m.L.second || 0.5)) : 1; // a friend far away: your ball takes a little longer on your glass, so nobody sees it wait in the air
    const r = men[1 - w], h = men[w]; h.aim = 0; r.dive = 0; m.best = null; if (m.L.meet) { const x = -m.L.x, side = x < r.x ? -1 : 1, place = [clamp(x - side * SIDE, -ROOM.wide, ROOM.wide), clamp(-m.L.f - FRONT, ROOM.back, ROOM.front)]; if (w === 1) m.best = { x: place[0], f: place[1] }; else if (look) { r.goal = place; r.wait = 0.12; } else if (K) { r.wait = K.eye; run(r); r.ran = hypot(r.goal[0] - r.x, r.goal[1] - r.f); } } if (w === 1 && K || look) h.goal = [0.1 - s.x * 0.2, HOME]; // he goes back to the middle, a little to where your ball will come from
    m.down = m.over = false; m.own = !s.serve; m.done = false; say('hit', { who: w, k: j?.k || 'good', smash: !!s.smash, ace: m.ace, back: !!m.back, lob: !!s.lob, serve: !!s.serve, spin: s.spin, power: j?.power ?? 0.5, x: s.a.x, h: s.a.h, bad: s.bad, word: w === 0 ? pack(s, m.n) : null });
  }
  function point(w, why) { if (m.phase === 'point' || m.phase === 'end') return; m.score[w]++; m.won = w; m.why = why; m.phase = 'point'; gone = m.ph; m.ph = 0; m.held = m.best = null; const [a, b] = m.score, end = max(a, b) >= to && abs(a - b) >= 2; m.big = m.smash && why !== 'net' && why !== 'grass' || m.rally > 12 || m.rally > 4 && why === 'miss' && !!m.L?.short; say('point', { who: w, why, big: m.big, rally: m.rally, short: !!m.L?.short, end }); m.over = end; }

  // ---- the ball and somebody: when does it pass the place just before him, and how far is that from him
  const pass = (w, x, f) => { const L = m.L; if (!L?.second) return null; const p = L.at(-1), t0 = L.down + 0.02, t1 = L.second - 0.05, tt = p.vf > 0.05 ? p.t0 + (-(f + FRONT) - p.f) / p.vf : 99, t = clamp(tt, t0, t1), o = at(p, t, {}), X = -o.x, F = -o.f, gap = max(0, F - f - FRONT), side = X < x ? -1 : 1; return { t, x: X, f: F, h: o.h, side, d: hypot(gap, X - x), gap }; };
  const reach = w => { const q = men[w], r = w === 0 && lock ? { ...lock } : pass(w, q.x, q.f); if (r) { r.d = hypot(max(0, r.f - q.f - FRONT), r.x - q.x); r.side = r.x < q.x ? -1 : 1; } return r; };
  const poor = r => clamp(r.d < 0.18 ? (0.18 - r.d) / 0.18 * 0.8 : (r.d - 0.42) / 0.26), stretch = r => clamp((r.d - ARM) / LUNGE); // too close to the body, or at the end of the arm
  const seen = t => { const a = m.to === 0 && lock ? lock.t : (m.to === 1 || look) && !K ? m.L.meet : 0; return !a || t <= a ? t : a + min(t - a, 0.3) * 0.45 + max(0, t - a - 0.3); }; // past the best moment the ball hangs a little, so that a late stroke still meets it
  const first_ = () => { const L = m.L, p = L.at(-1), r = reach(0), q = men[0]; return p.vf > 0.05 ? clamp(p.t0 + (-(q.f + FRONT + AHEAD) - p.f) / p.vf, min(L.down + 0.02, r.t), r.t) : r.t; }; // the first moment the bat gets it, after the bounce
  const blow = () => { const h = m.held; if (!h || m.phase !== 'fly') return null; const t = max(first_(), h.at + PREP), o = at(m.L.at(-1), min(t, m.L.second), {}); return { t, from: h.from, x: -o.x, f: -o.f, h: o.h, side: -o.x < men[0].x ? -1 : 1 }; };
  const here = w => { where(m.L, seen(m.ph), O); return { x: clamp(-O.x, -3.3, 3.3), f: clamp(-O.f, -4.2, -0.12), h: clamp(O.h, 0.12, 2.2) }; }; // struck where it is, not where it should have been
  const wide = () => (K ? max((K.ease || 1) * (1 + 0.25 * mild()), windowOf({ balls: m.balls, behind: m.score[1] - m.score[0] - 1 })) : 1); // honest help, only against the restaurant
  const spent = (q, r) => { const far = stretch(r); q.side = r.side; q.dive = far > 0 ? 0.35 + 0.65 * far : 0; if (far > 0) { q.stuck = STUCK; q.vx = r.side * 1.6 * far; q.vf = 0; } return far; }; // a lunge: you throw yourself at it, and need a moment to get up
  const may = (w, sw) => (sw.smash && (m.cool[w] > 0 || m.s?.smash) ? { ...sw, smash: false } : sw); // too soon: a plain stroke, and the ball is not lost. A smash comes back as a plain ball
  const shove = w => { const q = men[w]; m.back = !!m.s?.smash; if (m.back) { q.vf = -2.7; q.vx *= 0.3; q.stuck = max(q.stuck, 0.22); } }; // who returns a smash slides back about a foot
  function mine(sw, e, r) { // your swing meets the ball, or not
    sw = may(0, sw); if (m.ph < r.t) { const o = here(0), gap = max(0, o.f - men[0].f - FRONT - AHEAD); r = { ...r, gap, side: o.x < men[0].x ? -1 : 1, d: hypot(gap, o.x - men[0].x) }; } /* struck before it is right before you: there it counts how far it is */ if (sw.tap && abs(stick[0]) > 0.4) sw = { ...sw, tap: false, dir: clamp(stick[0], -1, 1) * 0.95 }; const foe = -men[1].x; open = abs(foe) < 0.15 ? -(sign(here(0).x) || 1) : -sign(foe); // the stick points: there it goes
const off_ = !sw.tap && r.gap < ARM && sw.dir * r.side < -0.2; /* a swipe away from the ball, or a tap: you throw yourself less far. A smash leaves no time to swipe: there a tap goes as far */
    if (r.d > ARM + (K?.arm || 0) + (off_ || sw.tap && !m.s.smash ? TAPS : LUNGE)) { lost = true; m.rest = BUSY; m.last = { k: 'far', d: r.d }; m.held = null; say('air', { who: 0, far: true }); return; } // out of reach
    const worn = m.tired > WORN, j = m.tired > FLAIL ? TORN : judge(e, wide()), off = poor(r), far = spent(men[0], r), s = strike(here(0), sw, j, { far, off, open, rally: m.rally, roll }); if (worn) { s.bad = 2; s.smash = s.flat = s.lob = false; } m.last = { k: j.k, ms: e, far, off }; m.balls++; shove(0); launch(0, s, { k: far > 0.15 || off > 0.6 || j.k === 'wild' ? 'good' : j.k, power: sw.power * j.clean * (1 - 0.5 * far) });
  }
  function serveNow(w, sw) { if (toss) return; if (sw.grade === 'green' && abs(sw.dir) < 0.3) sw = { ...sw, dir: (-men[1 - w].x > 0 ? -1 : 1) * 0.95 }; /* the corner he stands furthest from */ m.back = false; toss = { w, sw, t: 0 }; say('toss', { who: w }); }

  // ---- the other one: he runs to where he can meet it, thinks, and plays
  function run(q) { // the place he can be at in time, as near as may be to the good one
    let b = null, k = 1e9; const L = m.L, p = L.at(-1); for (let t = L.down + 0.03; t < L.second - 0.05; t += 0.04) { const o = at(p, t, O), X = -o.x, F = -o.f, side = X < q.x ? -1 : 1, x = clamp(X - side * SIDE, -ROOM.wide, ROOM.wide), f = clamp(F - FRONT, ROOM.back, ROOM.front), need = q.wait + q.stuck + 0.12 + hypot(x - q.x, f - q.f) / legs() - (t - m.ph), c = max(0, need) * 10 + abs(t - L.meet) + hypot(x - q.x, f - q.f) * 0.15; if (c < k) { k = c; b = [x, f]; } } q.goal = b || q.goal;
  }
  let mood = 0, way = 0; const feel = () => { const d = K?.kind ? m.score[1] - m.score[0] : 0; if (abs(d) >= 2) mood = clamp(d / 3, -1, 1); return mood; }, mild = () => (way > m.score[0] + m.score[1] ? clamp(feel()) : 0), keen = () => clamp(-feel()), temper = () => 1 + 0.2 * mild(), legs = () => K.feet * (1 - 0.18 * mild() + (K.kind || 0) * keen()); // the waiter: ahead he plays more towards you, slower and at his ease; behind he runs harder and looks for the corners; and he stays so, also when it is close again. Mild only for who walks (way: metres): standing still and tapping gets nothing
  function his(r) { // how good he is there
    const q = men[1], s0 = m.s, hard = clamp((0.62 - s0.T) / 0.38), a = { h: r.h, f: r.f }, far = stretch(r); plan = { ok: true, r }; if (r.d > ARM + LUNGE || far > 0 && roll() > min(0.98, K.save - 0.2 * mild() + 0.12 * keen()) * (1 - 0.45 * far)) { plan.ok = false; if (r.d < 1.8) q.dive = 1; return; }
    if (s0.smash) { if (roll() > min(0.97, K.back - 0.2 * mild() + 0.1 * keen())) { plan.ok = false; if (roll() < 0.4) plan.bad = roll() < 0.6 ? 1 : 2; return; } plan.sw = { dir: (roll() - 0.5) * 1.2, power: 0.4, lift: 0 }; return; } if (isAce(s0) && roll() < K.ace * (1 - 0.7 * keen())) { plan.ok = false; return; }
    const press = clamp((q.ran - 0.75) / 0.95); // an easy ball to where he stands never goes wrong: he has to be made to run, or be hurried, or the rally has to be long
    if (roll() < K.miss * (1 - 0.7 * keen() + 1.5 * mild()) * press * min(1, 0.2 + hard * 4) + (s0.serve ? 0 : K.fast * max(0, hard - 0.35) * 1.5 * (0.4 + press)) + abs(s0.spin) * 0.05 * press + 0.12 * poor(r) * press + max(0, m.rally - 10) * 0.005) { plan.ok = false; if (roll() < 0.25) plan.bad = roll() < 0.5 ? 1 : 2; if (!plan.bad) return; }
    const you = men[0], warm = clamp(0.45 + m.rally * 0.11), aim = mix(K.aim * (1 - 0.85 * mild()), 0.98, keen()) * warm /* the first strokes are friendly: not to the corners yet */, x = -you.x, deep = you.f < -2.75, high = r.h > 1.12, trouble = far > 0 || q.f < -2.9 || r.h < 0.6, u = roll(), v = roll(), [top, under, up] = K.play, run_ = you.vx > 1 ? -1 : you.vx < -1 ? 1 : 0; let dir = (roll() - 0.5) * 1.3, chop = v >= top && v < top + under, lift = v < top ? 0.75 : chop ? -0.65 : v < top + under + up ? 0.9 : 0, power = clamp(mix(K.hard[0], K.hard[1], roll()) + m.rally * K.up); // x: where you are, as he sees it
    if (u < aim) dir = (abs(x) < 0.25 ? (roll() < 0.5 ? -1 : 1) : -sign(x)) * (0.6 + 0.4 * roll()) * mix(0.6, 1, warm); else if (u < aim + 0.12) dir = clamp(x / 0.62, -1, 1); // to the corner you left, now and then right at your body
    if (K === FOES.master && run_ && roll() < 0.5) dir = run_ * 0.9; /* you run: he plays behind you */ if (chop) power = 0.35; const kill = s0.weak && far === 0 && roll() < K.kill; if (kill) { power = 1; lift = 0.8; chop = false; dir = (abs(x) < 0.2 ? (roll() < 0.5 ? -1 : 1) : -sign(x)) * 0.95; }
    const fire = m.cool[1] <= 0 && far === 0 && !s0.serve && roll() < K.smash * (1 - mild()); if (fire) { power = 0.95; lift = 0; chop = false; } else if (kill) { /* that is it */ } else if (trouble && roll() < K.lob) { lift = 0.9; power = 0.5; chop = false; } else if (deep && r.f > -2.6 && roll() < K.short * 2.2 || roll() < K.short * 0.35) { lift = -0.85; power = 0.3; chop = false; } plan.sw = { dir, power, lift, chop, kill, loop: lift > 0 && lift < 0.9 /* over it from deep too */, high: lift === 0.9, smash: fire };
  }
  function theirs() { const q = men[1], r = plan.r = reach(1); if (!plan.ok && !plan.bad) { lost = true; say('air', { who: 1 }); return; } const off = poor(r), far = spent(q, r), s = strike(here(1), plan.sw || { dir: 0, power: 0.4, lift: 0 }, { k: 'good', pull: 0, clean: 0.95 }, { far, off, rally: m.rally, roll: () => 0.99, wide: K.wide ?? 1, slow: (K.pace || 1) * temper() * (m.balls < 5 ? 1.18 : 1) }); if (plan.bad) { s.bad = plan.bad; if (s.bad === 1) s.f = 1.56; s.smash = s.lob = false; } shove(1); launch(1, s, { k: 'good', power: plan.sw?.power || 0.4 }); }

  // ---- feet. You: only the stick. He: to his goal
  function walk(q, dt, v, wx, wf, own) {
    if (q.stuck > 0) { q.stuck -= dt; const k = Math.exp(-dt * 7); q.vx *= k; q.vf *= k; } else { const l = hypot(wx, wf); if (l > 1) { wx /= l; wf /= l; } const dx = wx * v - q.vx, df = wf * v - q.vf, d = hypot(dx, df), a = (hypot(wx, wf) * v < hypot(q.vx, q.vf) - 0.1 ? BRAKE : QUICK) * dt, k = d > a ? a / d : 1; q.vx += dx * k; q.vf += df * k; }
    const sp = hypot(q.vx, q.vf); q.x = clamp(q.x + q.vx * dt, -ROOM.wide, ROOM.wide); q.f = clamp(q.f + q.vf * dt, ROOM.back, ROOM.front); if (abs(q.x) >= ROOM.wide) q.vx = 0; if (q.f >= ROOM.front || q.f <= ROOM.back) q.vf = 0; if (own) { if (sp > 2.7) fast = true; else if (fast && sp < 1.4) { fast = false; say('brake', { who: 0 }); } }
  }
  const go = (q, dt, v) => { if (q.wait > 0) { q.wait -= dt; return walk(q, dt, v, 0, 0); } const x = q.goal[0] - q.x, f = q.goal[1] - q.f, l = hypot(x, f), k = min(1, l * 7 / v) / (l || 1); walk(q, dt, v, x * k, f * k); };

  Object.defineProperties(m, Object.getOwnPropertyDescriptors({ // not assign: lag, tossing and lost are read anew every time
    reach, wide, blow, move(x, f) { stick[0] = clamp(x || 0, -1, 1); stick[1] = clamp(f || 0, -1, 1); }, see(x, f, by = 1) { men[by].goal = [clamp(x, -ROOM.wide, ROOM.wide), clamp(f, ROOM.back, ROOM.front)]; men[by].wait = 0; },
    swing(s) {
      const late = (s.late || 0) / 1000; if (m.phase === 'serve') { if (m.server === 0 && !toss) { const B = m.bar; B.stop ??= bar(max(0, m.ph - late), total()); B.grade = grade(B.stop); say('bar', { grade: B.grade }); serveNow(0, { ...s, smash: false, grade: B.grade, power: B.grade === 'green' ? 0.9 : 0.5 }); } return; }
      if (m.phase === 'end' || m.phase === 'point' || m.held) return; const air = () => { const again = m.rest > 0; m.rest = BUSY; m.tired = min(3, m.tired + 1); say('air', { who: 0, again }); };
      if (m.rest > late || m.phase !== 'fly' || m.to !== 0 || !m.L.meet || lost) return air(); const r = reach(0), e = m.ph - late; // the arm is not back yet, or there is no ball for it: a swing in the air
      if (e < m.L.down - SOON) { m.last = { k: 'soon' }; return air(); } if (e > r.t + LATE * wide()) return air();
      m.held = { s, at: e, from: m.ph }; say('swing', { who: 0, in: blow().t - m.ph }); // the bat is on its way, the ball is struck when it is there
    },
    steer(s) { if (toss?.w === 0 && !s.tap) toss.sw = { ...toss.sw, dir: s.dir, lift: s.lift, tap: false }; if (m.held && m.held.s.tap && !s.tap) m.held.s = { ...s, smash: m.held.s.smash }; },
    turn() { if (m.phase !== 'serve' || toss) return; const w = who(); if (w !== m.server) { m.server = w; m.ph = 0; m.bar.stop = m.bar.grade = null; } }, // the score was put right: then the serve may be the other's
    heard: w => !look && !!last && last === String(w),
    hear(w, by = 1) { const s = unpack(w); if (!s || m.phase === 'end') return false; last = String(w); if (!look && m.phase === 'fly' && m.to === 1 && m.L.meet) lag = mix(lag, clamp(m.t - m.sent - m.L.meet - PREP, 0, 1.2), lag ? 0.3 : 0.7); if (m.phase === 'point') begin(); if (s.smash) { if (m.t - heard[by] < COOL - FRIEND) s.smash = false; else heard[by] = m.t; } /* an older page smashes by itself, as often as it likes: once in ten seconds it burns, and its flight stays as it was sent */ m.back = !!m.s?.smash && !s.serve; const q = men[by]; if (!s.serve) { const side = s.a.x < q.x ? -1 : 1; if (abs(s.a.x - q.x) > ARM + LUNGE || abs(s.a.f - FRONT - q.f) > 0.9) { q.x = clamp(s.a.x - side * SIDE, -ROOM.wide, ROOM.wide); q.f = clamp(s.a.f - FRONT, ROOM.back, ROOM.front); q.goal = [q.x, q.f]; } q.side = side; } launch(by, s, { k: 'good', power: clamp((0.62 - s.T) / 0.3) }); return true; },
    miss(by = 1) { if (m.phase === 'fly' && m.to === by) point(1 - by, 'miss'); }, // the friend says he missed it
    again(f = m.first ^ 1) { m.score = [0, 0]; mood = way = 0; m.last = null; m.first = f; m.cool[0] = m.cool[1] = 0; heard[0] = heard[1] = -99; m.balls = m.best_ = 0; begin(); }, get lag() { return lag; }, get tossing() { return toss; }, get lost() { return lost; }, get locked() { return !!lock; },
    step(dt) {
      m.t += dt; m.cool[0] = max(0, m.cool[0] - dt); m.cool[1] = max(0, m.cool[1] - dt); m.rest = max(0, m.rest - dt); m.tired = max(0, m.tired - dt / TIRED); const B = m.ball; m.due = 9; if (look) go(men[0], dt, FEET * 1.25); else if (m.phase !== 'end') { walk(men[0], dt, FEET, stick[0], stick[1], true); way += hypot(men[0].vx, men[0].vf) * dt; }
      if (m.phase === 'end') return take();
      go(men[1], dt, K ? legs() * (m.phase === 'fly' && m.to === 1 ? 1 : 0.85) : FEET * 1.25); m.ph += dt / (m.phase === 'fly' ? m.slow : 1);
      m.bar.on = m.phase === 'serve' && m.server === 0 && !look; if (m.bar.on) m.bar.p = m.bar.stop ?? bar(m.ph, total());
      if (m.phase === 'serve') {
        const w = m.server, q = men[w], x = q.x - 0.1, f = q.f + 0.36; if (toss) { toss.t += dt; const u = toss.t / TOSS, h = BATH + 0.05 + 1.9 * u * (1 - u) * 0.5; B.x = mix(x - 0.22, x + 0.1, min(1, u)); B.f = f; B.h = h; if (w) mirror(B); B.on = true; if (toss.t >= TOSS) { const a = { x: x + 0.1, f, h: BATH + 0.05 }; q.side = 1; if (w === 0) { const s = strike(a, toss.sw, { k: 'good', pull: 0, clean: 1 }, { serve: true, roll }); launch(0, s, { k: 'good', power: toss.sw.power }); } else launch(1, strike(a, toss.sw, { k: 'good', pull: 0, clean: 1 }, { serve: true, roll, slow: (K.pace || 1) * temper() * (m.balls < 5 ? 1.18 : 1) }), { k: 'good', power: 0.4 }); } }
        else { B.x = x - 0.22; B.f = f; B.h = BATH + 0.05; if (w) mirror(B); B.on = true; const you = men[0], away = abs(you.x) > 0.8 || you.f < -3; if (w === 1 && K && m.ph > (away ? 1.8 : 0.8)) { const x = -you.x, d = roll() < K.aim * (K.kind && way < 1 ? 1 : 0.7) ? (abs(x) < 0.2 ? (roll() < 0.5 ? -1 : 1) : -sign(x)) * (0.5 + 0.5 * roll()) : (roll() - 0.5) * 1.4; serveNow(1, { dir: d, power: mix(K.hard[0], K.hard[1], roll()) * 0.8, lift: roll() < K.play[0] ? 0.7 : 0, grade: (u => (u < K.first[1] ? 'red' : u < K.first[1] + K.first[0] ? 'green' : 'yellow'))(roll()) }); } } // are you still far away, then he waits a little
        return take();
      }
      if (m.phase === 'point') { ball(dt); if (m.ph > (m.big ? 1.3 : 0.9)) { if (m.pause) { /* once more from the side: it goes on when that is over */ } else if (m.over) { m.phase = 'end'; say('end', { who: m.won }); } else begin(); } return take(); }
      const L = m.L, w = m.striker; if (m.to === 0 && L.meet && !lock && !look) { const r = pass(0, men[0].x, men[0].f); if (m.ph >= r.t) lock = r; } ball(dt);
      if (m.s.serve && !m.own && m.ph >= L[0].T) { m.own = true; say('bounce', { who: w, x: L[1].x, own: true }); }
      if (L.net && !m.done && m.ph >= L.net) { m.done = true; say('net', { who: w }); } if (L.over && m.ph >= L.end && !m.done) { m.done = true; say('grass', { who: w }); }
      if ((L.net || L.over) && m.ph >= L.end) { point(1 - w, L.net ? 'net' : 'grass'); return take(); }
      if (L.net || L.over) return take();
      if (!m.down && m.ph >= L.down) { m.down = true; say('bounce', { who: 1 - w, x: m.s.x, f: m.s.f }); }
      if (look) return take(); if (m.to === 0) { const r = reach(0); m.due = r.t - m.ph; if (m.held && m.ph >= blow().t) { const h = m.held; m.held = null; mine(h.s, (h.at - r.t) * 1000, r); } else if (!m.held && m.ph > max(L.second, r.t + LATE * wide()) + 0.1) { if (m.last?.k !== 'far') m.last = { k: 'miss' }; m.balls++; say('miss', { who: 0, word: true }); point(1, lost ? 'far' : 'miss'); } } 
      else if (K) { const r = reach(1), q = men[1]; if (!plan) run(q); if (!plan && m.ph >= r.t - 0.26) { his(r); q.aim = plan.sw ? plan.sw.dir : 0; } if (!lost && plan && m.ph >= r.t) theirs(); else if (lost && m.ph > max(L.second, r.t + 0.2)) point(0, 'miss'); }
      else if (m.ph > L.second + ASK * (1 + asked)) { asked++; say('again', { who: 0, word: pack(m.s, m.n) }); }
      return take();
    },
  }));
  function ball(dt) { // on its way as thrown; once it lies on the table or in the grass it hops until it is still
    if (!m.L) return; const B = m.ball, floor = () => (abs(O.x) < TABLE.wide && abs(O.f) < TABLE.half && O.h > TABLE.h - 0.1 ? TOP : R);
    if (free) { free.vh -= G * dt; O.x = free.x += free.vx * dt; O.f = free.f += free.vf * dt; O.h = free.h += free.vh * dt; const y = floor(); if (free.h < y) { O.h = free.h = y; free.vh = abs(free.vh) * 0.5; free.vx *= 0.7; free.vf *= 0.7; } }
    else { const q = where(m.L, seen(gone + m.ph - 0.01), {}); where(m.L, seen(gone + m.ph), O); const y = floor(); if (O.h < y) { free = { x: O.x, f: O.f, h: y, vx: (O.x - q.x) * 60, vf: (O.f - q.f) * 60, vh: abs(O.h - q.h) * 50 }; O.h = y; } }
    B.x = O.x; B.f = O.f; B.h = O.h; if (m.striker) mirror(B); B.on = m.phase === 'fly' || m.ph < 0.9;
  }
  const take = () => { const l = out; out = []; return l; };
  begin(); return m;
}

// ============================================================ a robot that plays as people do, for the test and for a friend who went away
export function robot(kind, roll = Math.random) { // 'good' | 'normal' | 'clumsy' (slow, half a step beside the place, late now and then) | 'careless' (taps blindly and stands still). A person: he needs a moment to see it, sometimes sets off the wrong way, runs, is back too late
  const N = () => sqrt(-2 * Math.log(roll() + 1e-9)) * Math.cos(6.283 * roll()), Z = { good: [55, 15, 0.2, 0.02, 0.05], normal: [105, 35, 0.28, 0.08, 0.1], clumsy: [120, 50, 0.4, 0.08, 0.35] } /* how far beside the moment, how late (ms): a thumb on a phone */[kind], brave = kind === 'good' ? 0.85 : kind === 'normal' ? 0.68 : 0.5; let n = -1, when = 0, t = 0, wrong = 0, blur = [0, 0], early = 0, asleep = false, slip = null, at0 = 0; const O = {};
  return (m, dt) => {
    if (kind === 'careless') { t -= dt; if (t < 0) { t = 0.35 + 0.5 * roll(); m.swing({ dir: 0, power: 0.45, lift: 0, tap: true }); } return; }
    const q = m.men[0], to = (x, f) => { const dx = x - q.x, df = f - q.f, l = hypot(dx, df); if (l < 0.06) return m.move(0, 0); const k = min(1, l * 5 / FEET) / l; m.move(dx * k, df * k); };
    if (m.phase === 'serve' && m.server === 0) { to(0.1, HOME); slip ??= N() * { good: 45, normal: 75, clumsy: 105 }[kind] / 1000 * 2 / round_(m.score[0] + m.score[1]); const u = m.bar.p, way = u > at0 ? 1 : -1, goal = clamp(MID + slip * way, 0.03, 0.97); if (m.ph > 0.9 && !m.tossing && (at0 - goal) * (u - goal) <= 0) { m.swing({ dir: (roll() - 0.5) * 1.8, power: 0.5, lift: 0 }); slip = null; } at0 = u; return; } if (m.phase !== 'fly' || m.to !== 0 || !m.L.meet) return to(0.1, HOME);
    if (n !== m.n) { n = m.n; early = (Z[1] + N() * Z[0] * (m.s.smash ? 1.7 : 1)) / 1000; asleep = m.s.smash ? roll() < { good: 0.08, normal: 0.22, clumsy: 0.3 }[kind] /* too quick for him */ : kind !== 'good' && roll() < 0.02; if (kind === 'clumsy' && roll() < 0.1) early += 0.2; wrong = roll() < Z[3] ? 0.16 : 0; blur = [N() * Z[4], N() * Z[4]]; when = 0; } if (when > 90) return;
    if (m.ph < Z[2]) return m.move(0, 0); if (m.ph < Z[2] + wrong) return m.move(m.best.x < q.x ? 1 : -1, 0); // the wrong way
    { const L = m.L, p = L.at(-1); let b = [m.best.x, m.best.f], k = 1e9; for (let u = max(L.down + 0.03, m.ph); u < L.second - 0.05; u += 0.04) { const o = at(p, u, O), X = -o.x, F = -o.f, side = X < q.x ? -1 : 1, x = X - side * SIDE, f = clamp(F - FRONT, ROOM.back, ROOM.front), l = hypot(x - q.x, f - q.f), c = max(0, l / FEET + 0.1 - (u - m.ph)) * 10 + abs(u - L.meet) + l * 0.1; if (c < k) { k = c; b = [x, f]; } } to(b[0] + blur[0], b[1] + blur[1]); }
    const r = m.reach(0); if (asleep || m.ph < r.t + early) return; when = 99; const foe = -m.men[1].x, away = abs(foe) < 0.2 ? (roll() < 0.5 ? -1 : 1) : foe > 0 ? -1 : 1, high = r.h > 1.12, side = r.side, far = r.d > ARM, deep = q.f < -2.6 || far;
    let dir = roll() < brave ? away * (0.6 + 0.4 * roll()) : (roll() - 0.5) * 1.5; if (far && dir * side < 0) dir = side * 0.3; const lift = deep && !high && roll() < (kind === 'good' ? 0.7 : 0.45) ? 0.85 : roll() < (kind === 'clumsy' ? 0.08 : 0.18) && !deep ? -0.8 : roll() < 0.2 ? 0.5 : 0;
    const fire = m.cool[0] <= 0 && !m.s.smash && roll() < { good: 0.9, normal: 0.55, clumsy: 0.3 }[kind];
    m.swing({ smash: fire, dir, power: high && roll() < (kind === 'good' ? 0.95 : kind === 'normal' ? 0.8 : 0.6) ? 0.9 : lift < 0 ? 0.3 : kind === 'good' ? 0.6 + 0.15 * roll() : kind === 'normal' ? 0.45 + 0.4 * roll() : 0.35 + 0.4 * roll(), lift: high ? 0 : lift, tap: false });
  };
}
