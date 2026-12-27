// TABLE TENNIS, the rules: a real ball over a real table, no picture in here. Everything is seen from you: x to your right, f along the table away from you
// (your edge -1.37, the net 0, the other edge 1.37), h the height above the grass. The other one sees the same mirrored (mirror()).
//
//   const m = createMatch({ foe: 'easy' | 'good' | 'master' | null (a friend), roll })      m.step(dt) -> list of what happened, m.t runs in seconds
//   m.swing({ dir, power, lift, late })      late: ms between the moment you moved and now (a tap is known a little later), so it is judged fairly
//   m.phase 'serve' (m.server 0 you, 1 the other) | 'fly' (m.to: who has to strike) | 'point' | 'end'      m.score [you, other]      m.ball { x, f, h, spin, on }
//   m.men[0|1] { x, f, want, dive }      where both stand, each in his OWN view      m.due  seconds until the ball is there for you      m.wide  how wide the window is
//   what happens: { e: 'toss' | 'hit' | 'bounce' | 'net' | 'grass' | 'air' | 'miss' | 'point' | 'end', who, ... }
//   a friend: every own stroke comes out as `word` in 'hit' ([...numbers]); m.hear(word) plays his. m.miss is said by the one who missed
import { judge, windowOf } from './swing.js';
const { abs, max, min, sqrt, hypot, sign, round } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k;

export const TABLE = { half: 1.37, wide: 0.7625, h: 0.76, net: 0.1525 }, R = 0.024, TO = 5, G = 9.8, HOME = -1.98, LINE = -1.6, BATH = 0.98; // LINE: where the ball is met, HOME: where you stand
const TOP = TABLE.h + R;
// how strong they are. feet m/s, eye: s before he runs, arm: how far he reaches, miss: how often a plain ball goes wrong, fast: how much a hard one troubles him, aim: how often he places it away from you, hard: power, spin
export const FOES = {
  easy: { feet: 2.25, eye: 0.23, arm: 0.51, miss: 0.018, fast: 0.05, aim: 0.46, hard: [0.18, 0.54], smash: 0.3, spin: 0.15, kind: 1 }, // kind: plays along with who is only learning (help)
  good: { feet: 2.35, eye: 0.21, arm: 0.525, miss: 0.029, fast: 0.075, aim: 0.58, hard: [0.27, 0.67], smash: 0.6, spin: 0.35 },
  master: { feet: 2.8, eye: 0.17, arm: 0.56, miss: 0.017, fast: 0.05, aim: 0.76, hard: [0.4, 0.86], smash: 0.85, spin: 0.75 },
};

// ============================================================ the flight: pieces of a throw, one after the other
const piece = (t0, T, x, f, h, vx, vf, vh, g) => ({ t0, T, x, f, h, vx, vf, vh, g });
const at = (p, t, o) => { const u = t - p.t0; o.x = p.x + p.vx * u; o.f = p.f + p.vf * u; o.h = p.h + p.vh * u - p.g * u * u / 2; return o; };
const throwTo = (t0, T, a, b, g) => piece(t0, T, a.x, a.f, a.h, (b.x - a.x) / T, (b.f - a.f) / T, (b.h - a.h + g * T * T / 2) / T, g);
const overNet = p => { if (p.vf <= 0) return 9; const u = -p.f / p.vf; return p.h + p.vh * u - p.g * u * u / 2 - (TABLE.h + TABLE.net + R); };

// a stroke, by somebody who sees himself at f < 0: from a, to the spot (x, f) on the other half, there after T seconds, with spin -1 (under it) .. 1 (over it)
export function fly(s) { // s: { a, x, f, T, spin, serve, bad: 0 | 1 out | 2 net }
  const g = G * (1 + max(0, s.spin) * 0.75 + min(0, s.spin) * 0.28), L = []; let a = s.a, t = 0;
  if (s.serve) { const own = { x: mix(a.x, s.x, 0.22), f: -0.92, h: TOP }, T = 0.2; L.push(throwTo(0, T, a, own, G)); t = T; a = own; }
  let T = s.T, p; if (s.bad === 2) { p = throwTo(t, T, a, { x: s.x, f: 0.6, h: TOP - 0.5 }, g); const u = -a.f / p.vf, h = clamp(p.h + p.vh * u - g * u * u / 2, TABLE.h + 0.05, TABLE.h + TABLE.net - 0.02); p = throwTo(t, u, a, { x: a.x + (s.x - a.x) * 0.6, f: -0.02, h }, g); L.push(p); L.push(piece(t + u, 0.16, a.x + (s.x - a.x) * 0.6, -0.03, h, 0.1, -0.5, 0, G * 2)); L.net = t + u; L.end = t + u + 0.5; return L; }
  for (let i = 0; i < 12; i++) { p = throwTo(t, T, a, { x: s.x, f: s.f, h: TOP }, g); if (s.bad === 1 || overNet(p) > 0.03) break; T *= 1.07; } // always just over the net: a very hard low ball becomes a little slower by itself
  L.push(p); t += T; if (s.bad === 1) { L.push(piece(t, 0.4, s.x, s.f, TOP, p.vx, p.vf, p.vh - g * T, g)); L.end = t + 0.4; L.over = true; return L; }
  L.down = t; const vin = p.vh - g * T, vh = clamp(-vin * (0.86 - 0.05 * s.spin), 1.75, 3.5), k = s.spin > 0 ? 0.86 + 0.2 * s.spin : 0.86 + 0.42 * s.spin, vf = p.vf * k, vx = p.vx * k + (s.curl || 0); // after the bounce: over it jumps on, under it stays behind
  const back = 2 * vh / G, line = (-LINE - s.f) / vf, U = min(line, back * 0.86); L.push(piece(t, 1.4, s.x, s.f, TOP, vx, vf, vh, G)); L.meet = t + U; L.end = t + U; const o = at(L.at(-1), L.meet, {}); L.x = o.x; L.f = o.f; L.h = o.h; return L; // meet: where and when the other one strikes it
}
export const where = (L, t, o = {}) => { let i = 0; while (i < L.length - 1 && t >= L[i + 1].t0) i++; at(L[i], t, o); return o; };
export const mirror = o => { o.x = -o.x; o.f = -o.f; return o; };

// what a swing makes of a ball that hangs at a (your view): s { dir, power, lift }, j what the moment was, far 0..1 how far you had to reach, rally: how long it goes already
export function strike(a, s, j, { far = 0, rally = 0, roll = Math.random, serve = false, pace = 0 } = {}) {
  const side = a.x < -0.05 ? -1 : 1, high = clamp((a.h - 1.0) / 0.22), sure = j.clean * (1 - 0.45 * far), hard = s.power * sure, wild = s.power > 0.78 && (j.k === 'early' || j.k === 'late');
  let x = clamp(s.dir * 0.62 + (s.tap || !s.dir ? a.x * 0.3 : 0) + j.pull * side * 0.42, -0.71, 0.71), spin = s.lift > 0.25 ? s.lift * (0.5 + 0.5 * s.power) : s.lift < -0.25 && s.power < 0.75 ? s.lift * 0.9 : 0.12;
  const smash = !serve && high > 0.35 && s.power > 0.68 && s.lift < 0.6 && (j.k === 'perfect' || j.k === 'good' && high > 0.6) && far < 0.5, short = spin < -0.2 && !smash;
  if (smash) spin = 0.35; let f = smash ? 0.98 : short ? 0.4 : 0.72 + 0.3 * hard; let T = smash ? 0.24 : short ? 0.58 : mix(0.6, 0.35, hard) - min(0.12, rally * 0.009) + pace * 0.02; if (far > 0.3 || j.k === 'early' || j.k === 'late') T += 0.08; if (serve) { T = mix(0.46, 0.34, hard); f = short ? 0.45 : 0.85; }
  let bad = 0; const p = serve ? (wild ? 0.2 : 0) : (wild ? 0.42 : j.k === 'early' || j.k === 'late' ? 0.05 + 0.05 * s.power : 0) + far * 0.1 * s.power; if (p && roll() < p) { bad = roll() < 0.55 ? 1 : 2; if (bad === 1) { f = 1.52 + 0.3 * roll(); T *= 1.1; } }
  return { a: { x: a.x, f: a.f, h: a.h }, x, f, T, spin, serve, bad, smash, curl: spin > 0.5 || short ? s.dir * 0.12 : 0 };
}
// one stroke as a few whole numbers, for the other phone. Both phones make their flight from exactly these
export const pack = (s, n) => [n, ...[s.a.x, s.a.f, s.a.h, s.x, s.f, s.T, s.spin, s.curl].map(v => round(v * 1000)), (s.serve ? 1 : 0) + (s.smash ? 2 : 0) + s.bad * 4];
const LOW = [-1700, -2200, 700, -800, 200, 180, -1000, -200], HIGH = [1700, -200, 1800, 800, 1900, 900, 1000, 200];
export function unpack(w) { if (!Array.isArray(w) || w.length !== 10 || !w.every(Number.isInteger) || w[0] < 0 || w[0] > 9999 || w[9] < 0 || w[9] > 11) return null; for (let i = 0; i < 8; i++) if (w[i + 1] < LOW[i] || w[i + 1] > HIGH[i]) return null; const v = w.slice(1, 9).map(q => q / 1000); return { a: { x: v[0], f: v[1], h: v[2] }, x: v[3], f: v[4], T: v[5], spin: v[6], curl: v[7], serve: !!(w[9] & 1), smash: !!(w[9] & 2), bad: w[9] >> 2 }; }

// ============================================================ the match
const EASE = { perfect: -0.24, good: -0.15, early: 0.2, late: 0.2, miss: 0.28 };
const ARM = 0.52, STRETCH = 0.62, FEET = 2.5, SEES = 0.13; // you: what you reach standing, what a lunge adds, how fast you go along the table, when you start
export function createMatch({ foe = 'easy', roll = Math.random, first = 0, to = TO } = {}) {
  const K = FOES[foe] || null, man = () => ({ x: 0.2, f: HOME, want: 0.2, side: 1, far: 0, dive: 0, wait: 0 }), men = [man(), man()];
  const m = { foe, K, men, score: [0, 0], phase: 'serve', server: first, first, t: 0, ph: 0, to: 0, rally: 0, best: 0, balls: 0, ball: { x: 0, f: -1.7, h: 1, on: true, spin: 0 }, L: null, s: null, wide: 1, due: 9, n: 0, slow: 1, smash: false, won: null, last: null, held: null, rest: 0, ease: 0.35, wild: 0 };
  let out = [], free = null, gone = 0 /* how long the ball was on its way when the point fell: it simply flies on */, toss = null, plan = null, lost = false, lag = 0; const say = (e, o) => out.push({ e, ...o }), O = {};
  // the easiest one sees how you do: a ball you miss or barely touch makes m.ease grow, a clean one makes it small again. While you are behind he then plays slower, to where you stand, and errs more often; the moment is judged more mildly too.
  // Never when you are well ahead. m.wild: strokes at nothing, one after the other: who only taps blindly gets none of it
  const teach = k => { m.ease = clamp(m.ease + EASE[k]); m.wild *= 0.6; }, help = () => (K?.kind && m.wild < 1 ? clamp((m.ease - 0.5) * 1.8) * (min(...m.score) >= to - 1 ? 0.5 /* near the end the same for whoever leads, or it would never end */ : clamp(0.5 + 0.5 * (m.score[1] - m.score[0]))) : 0);
  const total = () => m.score[0] + m.score[1], who = () => { const k = total(); return (m.first + (min(...m.score) >= to - 1 ? k : k >> 1)) % 2; };
  function begin() { m.last = null; m.phase = 'serve'; m.ph = 0; free = null; m.server = who(); m.L = m.s = null; m.rally = 0; m.smash = false; m.held = null; toss = plan = null; lost = false; for (const q of men) { q.want = 0.2; q.dive = q.far = 0; q.wait = 0; } }
  function launch(w, s, j) { // w strikes: s is in his own view
    m.s = s; m.L = fly(s); free = null; gone = 0; if (w === 0) m.sent = m.t; m.striker = w; m.to = 1 - w; m.phase = 'fly'; m.ph = 0; m.n++; m.held = null; toss = null; if (!s.serve) m.rally++; m.best = max(m.best, m.rally); m.smash = !!s.smash; m.ball.spin = s.spin; m.slow = w === 0 && !K ? 1 + min(0.8, lag / max(0.5, m.L.end)) : 1; // a friend far away: your ball takes a little longer on your glass, so nobody sees it wait in the air
    const r = men[1 - w], h = men[w]; h.want = 0.2 + s.a.x * 0.12; h.wait = 0.22; h.dive = 0; if (m.L.meet) { const x = -m.L.x; r.side = x < -0.1 ? -1 : 1; r.goal = x - r.side * 0.36; r.wait = (w === 0 ? K?.eye ?? 0.2 : SEES); r.far = 0; if (w === 0 && K) plan = null; else if (w === 1 && m.last && (m.last.k === 'early' || m.last.k === 'late')) r.wait = 0.24; } // from his side it is mirrored
    m.down = m.over = false; m.own = !s.serve; m.done = false; say('hit', { who: w, k: j?.k || 'good', smash: !!s.smash, serve: !!s.serve, spin: s.spin, power: j?.power ?? 0.5, x: s.a.x, h: s.a.h, bad: s.bad, word: w === 0 ? pack(s, m.n) : null });
  }
  function point(w, why) { if (m.phase === 'point' || m.phase === 'end') return; m.score[w]++; m.won = w; m.why = why; m.phase = 'point'; gone = m.ph; m.ph = 0; m.held = null; const [a, b] = m.score, end = max(a, b) >= to && abs(a - b) >= 2; m.big = m.smash && why !== 'net' && why !== 'grass' || m.rally > 12; say('point', { who: w, why, big: m.big, rally: m.rally, end }); m.over = end; }
  // where the ball is met, in the view of who has to strike it; and how far away that is for him
  const meet = w => { const L = m.L; return { x: -L.x, f: -L.f, h: L.h }; };
  const seen = t => (t <= m.L.meet || !m.L.meet ? t : m.L.meet + min(t - m.L.meet, 0.3) * 0.45 + max(0, t - m.L.meet - 0.3)); // past the best moment the ball hangs a little, so that a late stroke still meets it
  const here = w => { where(m.L, seen(m.ph), O); return { x: clamp(-O.x, -1.65, 1.65), f: clamp(-O.f, -2.15, -0.25), h: clamp(O.h, 0.72, 1.75) }; }; // struck where it is, not where it should have been
  function mine(sw, e) { // your swing meets the ball
    const a = here(0), q = men[0], j = judge(e, m.wide), far = clamp((abs(meet(0).x - q.x - q.side * 0.36) - ARM + 0.36) / STRETCH), s = strike(a, sw, j, { far, rally: m.rally, roll }); m.last = { k: j.k, ms: e, far }; m.balls++; teach(j.k); q.dive = far > 0.55 ? far : 0; launch(0, s, { k: j.k, power: sw.power * j.clean });
  }
  function serveNow(w, sw) { if (toss) return; toss = { w, sw, t: 0 }; say('toss', { who: w }); }
  function his() { // the other one thinks: when he is there and how good
    const a = meet(1), q = men[1], s0 = m.s, hard = clamp((0.62 - s0.T) / 0.38), off = abs(q.goal - q.x), reach = off - K.arm; plan = { ok: true };
    if (reach > 0.12) { plan.ok = false; plan.far = true; q.dive = 1; return; } const far = clamp((off - 0.12) / (K.arm + 0.02)); q.far = far; q.dive = far > 0.7 ? far : 0; const nice = help(), poor = weak() && nice < 0.2, miss = 0.8 * nice + (K.miss + min(0.1, m.rally * 0.0055)) * (poor ? 0.4 : 1) + K.fast * hard * (0.35 + far) + 0.14 * far * far + abs(s0.spin) * 0.03 + (s0.smash ? 0.25 : 0);
    if (roll() < miss) { plan.ok = false; plan.late = true; if (roll() < 0.25) plan.bad = roll() < 0.5 ? 1 : 2; if (!plan.bad) return; }
    const you = men[0], away = you.x > 0.1 ? -1 : 1, dir = nice && roll() < nice ? you.x * 0.8 + (roll() - 0.5) * 0.4 : roll() < K.aim + (poor ? 0.35 : 0) ? -away * -1 * (0.6 + 0.4 * roll()) : (roll() - 0.5) * 1.1, u = roll(), high = a.h > 1.04;
    let power = mix(K.hard[0], K.hard[1], roll()) * (1 - far * 0.5) + (poor ? 0.3 : 0) - 0.3 * nice, lift = u < K.spin ? (roll() < 0.6 ? 0.8 : -0.8) : 0; if (high && !far && roll() < K.smash * (poor ? 1 : 0.55) * (1 - nice)) { power = 0.95; lift = 0; } plan.sw = { dir: -dir, power: clamp(power), lift }; plan.late_ = far;
  }
  function theirs() { if (!plan.ok && !plan.bad) { lost = true; say('air', { who: 1 }); return; } const s = strike(here(1), plan.sw || { dir: 0, power: 0.4, lift: 0 }, { k: plan.late_ > 0.6 ? 'late' : 'good', pull: 0, clean: 0.95 }, { far: plan.late_ || 0, rally: m.rally, roll: plan.bad ? () => 0.5 : () => 0.99 }); if (plan.bad) { s.bad = plan.bad; if (s.bad === 1) s.f = 1.56; s.smash = false; } else s.T += 0.25 * help(); launch(1, s, { k: 'good', power: plan.sw?.power || 0.4 }); }
  const walk = (q, dt, v) => { if (q.wait > 0) { q.wait -= dt; return; } const d = q.want - q.x; q.v = clamp(d * 9, -v, v); q.x += abs(q.v * dt) > abs(d) ? d : q.v * dt; };

  Object.defineProperties(m, Object.getOwnPropertyDescriptors({ // not assign: lag, tossing and lost are read anew every time
    swing(s) {
      const late = (s.late || 0) / 1000; if (m.phase === 'serve') { if (m.server === 0 && !toss && m.ph > 0.25) serveNow(0, s); return; }
      if (m.phase === 'fly' && m.to === 1) m.wild += 0.5; if (m.phase !== 'fly' || m.to !== 0 || !m.L.meet || m.held || lost) return; if (m.rest > 0) return; const e = (m.ph - late - m.L.meet) * 1000;
      if (e < -TIME_EDGE() ) { if (m.ph > 0.12) { m.rest = 0.42; m.wild++; say('air', { who: 0 }); } return; } // much too soon: you hit nothing, and have to come back
      if (e < 0 && m.ph < m.L.meet) { m.held = { s, e }; say('swing', { who: 0, in: m.L.meet - m.ph }); return; } mine(s, e); // a little early: the bat is on its way, the ball is struck when it is there
    },
    hear(w) { const s = unpack(w); if (!s || m.phase === 'end') return false; if (m.phase === 'fly' && m.to === 1 && m.L.meet) lag = mix(lag, clamp(m.t - m.sent - m.L.meet, 0, 1.2), lag ? 0.3 : 0.7); if (m.phase === 'point') begin(); launch(1, s, { k: 'good', power: clamp((0.62 - s.T) / 0.3) }); return true; },
    miss() { if (m.phase === 'fly' && m.to === 1) point(0, 'miss'); }, // the friend says he missed it
    again(f = m.first ^ 1) { m.score = [0, 0]; m.last = null; m.first = f; m.balls = m.best = 0; m.last = null; begin(); }, get lag() { return lag; }, get tossing() { return toss; }, get lost() { return lost; },
    step(dt) {
      m.t += dt; m.rest = max(0, m.rest - dt); m.wide = windowOf({ balls: m.balls, behind: m.score[1] - m.score[0] }) * tight(); const B = m.ball; m.due = 9;
      if (m.phase === 'end') return take();
      walk(men[0], dt, FEET); walk(men[1], dt, K ? K.feet : FEET); m.ph += dt / (m.phase === 'fly' ? m.slow : 1);
      if (m.phase === 'serve') {
        const w = m.server; if (toss) { toss.t += dt; const u = toss.t / 0.36, h = BATH + 0.05 + 1.9 * u * (1 - u) * 0.5; B.x = mix(-0.12, 0.2, min(1, u)); B.f = -1.62; B.h = h; if (w) mirror(B); B.on = true; if (toss.t >= 0.36) { const a = { x: 0.2, f: -1.62, h: BATH + 0.05 }; if (w === 0) { const s = strike(a, toss.sw, { k: 'good', pull: 0, clean: 1 }, { serve: true, roll }); launch(0, s, { k: 'good', power: toss.sw.power }); } else launch(1, strike(a, toss.sw, { k: 'good', pull: 0, clean: 1 }, { serve: true, roll }), { k: 'good', power: 0.4 }); } }
        else { B.x = -0.12; B.f = -1.62; B.h = BATH + 0.05; if (w) mirror(B); B.on = true; if (w === 1 && K && m.ph > 0.8) serveNow(1, { dir: (roll() - 0.5) * 2 * (0.4 + K.aim * 0.6), power: mix(K.hard[0], K.hard[1], roll()) * 0.8, lift: roll() < K.spin ? 0.7 : 0 }); }
        return take();
      }
      if (m.phase === 'point') { ball(dt); if (m.ph > (m.big ? 1.4 : 1.05)) { if (m.over) { m.phase = 'end'; say('end', { who: m.won }); } else if (!m.pause) begin(); } return take(); }
      const L = m.L, w = m.striker; ball(dt);
      if (m.s.serve && !m.own && m.ph >= L[0].T) { m.own = true; say('bounce', { who: w, x: L[1].x, own: true }); }
      if (L.net && !m.done && m.ph >= L.net) { m.done = true; say('net', { who: w }); } if (L.over && m.ph >= L.end && !m.done) { m.done = true; say('grass', { who: w }); }
      if ((L.net || L.over) && m.ph >= L.end) { point(1 - w, L.net ? 'net' : 'grass'); return take(); }
      if (L.net || L.over) return take();
      if (!m.down && m.ph >= L.down) { m.down = true; say('bounce', { who: 1 - w, x: m.s.x, f: m.s.f }); }
      const q = men[1 - w]; q.want = clamp(q.goal, -1.25, 1.25);
      if (m.to === 0) { m.due = L.meet - m.ph; if (m.held && m.ph >= L.meet) mine(m.held.s, m.held.e); else if (m.ph > L.meet + TIME_EDGE() / 1000 + 0.17) { m.last = { k: 'miss' }; m.balls++; teach('miss'); say('miss', { who: 0, word: true }); point(1, 'miss'); } } // 0.17: a tap is only known when the finger goes up
      else if (K) { if (!plan && m.ph >= L.meet - 0.16) his(); if (!lost && m.ph >= L.meet + (plan?.late_ || 0) * 0.05) theirs(); else if (lost && m.ph > L.meet + 0.3) point(0, 'miss'); }
      return take();
    },
  }));
  const weak = () => !!m.last && (m.last.k === 'early' || m.last.k === 'late'); // your last stroke was a poor one: you are out of balance for a moment
  const tight = () => (m.phase === 'fly' && m.to === 0 && m.L.meet && !m.s.serve ? clamp(0.55 + (m.L.meet - 0.5) * 0.9, 0.62, 1) * (weak() ? mix(0.74, 1, min(1, help() * 2)) : 1) * (1 - min(0.42, max(0, m.rally - 6) * 0.024)) * (1 + 0.5 * help()) : 1); // a hard ball asks for a better moment
  const TIME_EDGE = () => 280 * m.wide;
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
export function robot(kind, roll = Math.random) { // 'good' | 'normal' | 'careless' (taps blindly)
  const N = () => sqrt(-2 * Math.log(roll() + 1e-9)) * Math.cos(6.283 * roll()), Z = { good: [48, 12], normal: [105, 18] }[kind]; let n = -1, when = 0, t = 0;
  return (m, dt) => {
    if (kind === 'careless') { t -= dt; if (t < 0) { t = 0.35 + 0.5 * roll(); m.swing({ dir: 0, power: 0.45, lift: 0, tap: true }); } return; }
    if (m.phase === 'serve' && m.server === 0 && m.ph > 0.7) return m.swing({ dir: (roll() - 0.5) * 1.6, power: 0.4 + 0.3 * roll(), lift: 0 }); if (m.phase !== 'fly' || m.to !== 0 || !m.L.meet) return;
    if (n !== m.n) { n = m.n; when = m.L.meet + (Z[1] + N() * Z[0]) / 1000; if (kind === 'normal' && roll() < 0.035) when = 99; } if (m.ph < when) return; when = 99;
    const foe = -m.men[1].x, away = foe > 0 ? -1 : 1, high = m.L.h > 1.06; if (kind === 'good') return m.swing({ dir: away * (0.7 + 0.3 * roll()), power: high ? 0.95 : 0.62 + 0.15 * roll(), lift: !high && roll() < 0.3 ? 0.7 : 0 });
    m.swing({ dir: roll() < 0.42 ? away * (0.5 + 0.5 * roll()) : (roll() - 0.5) * 1.4, power: high && roll() < 0.4 ? 0.9 : 0.3 + 0.45 * roll(), lift: roll() < 0.2 ? 0.6 : 0, tap: false });
  };
}
