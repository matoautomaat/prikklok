// COOKING in Chen's Garden, the rules: what you must do for every dish, and how well you did it. Only whole numbers, no clock, no Math.random: the same dish, seed, level and inputs
// give the same result on every phone and in the service, which works a reward out again from it. No imports.
//   const R = createRun(dish, seed, level)      R.tick()  one fiftieth of a second (RATE)      R.put(code) -> true when it counted (only then it is written down in R.log)
//   R.i the step, R.phase 'lead' | 'do' | 'end', R.t ticks in that phase, R.s the step's state (what the picture needs), R.marks [2 perfect | 1 good | 0 miss], R.events (take them with R.take())
//   R.done, R.result = { dish, tier, marks, why }      tier: 3 a star, 2 good, 1 one step went wrong, 0 it failed      why (only at 0): 'burnt' | 'spilled' | 'mess'
//   replay(dish, seed, level, log) -> the same result, or null when the list is no true run to the end      levelOf(made) 0 the first time, 1 the next few, 2 after that
// The list: [tick, code, tick, code ...], ticks since the beginning of the dish.
export const RATE = 50, VERSION = 1, MOST = 900, LONGEST = RATE * 900;
export const PRESS = 1, FREE = 2, UP = 3, RIGHT = 4, DOWN = 5, LEFT = 6, TURN = 8; // TURN + n: n / 32 of a circle, 1 .. 16
const LEAD = 26, END = 30, WIDER = [160, 120, 92], wide = (v, l) => Math.trunc(v * WIDER[l] / 100);
// n: its name for the picture; k: what kind of thing you do
const way = (n, m, o) => ({ n, k: 'way', m, T: 130, ...o }), stir = (n, T, o) => ({ n, k: 'stir', T, lo: 650, hi: 1900, ...o }), wait = (n, T, o) => ({ n, k: 'wait', T, j: 30, w: 14, g: 34, burn: 95, by: UP, ...o }), fast = (n, m, T, o) => ({ n, k: 'fast', m, T, ...o });
const ring = (n, m, o) => ({ n, k: 'ring', m, P: 76, w: 85, g: 190, ...o }), pour = (n, o) => ({ n, k: 'pour', v: 9, line: 720, w: 45, g: 120, over: 1000, ...o }), beat = (n, m, o) => ({ n, k: 'beat', m, P: 30, w: 5, g: 10, ...o }), flare = (n, m, o) => ({ n, k: 'flare', m, a: 40, b: 75, w: 20, g: 38, by: UP, ...o });
export const DISHES = {
  noodles: { thing: 'noodles', steps: [way('drop', 1, { fix: [DOWN] }), stir('stir', 190), wait('lift', 210), fast('shake', 12, 170), way('top', 4, { lead: 46 })] },
  wok: { thing: 'wok', steps: [pour('oil', { v: 12, line: 520 }), wait('heat', 130, { by: PRESS, burn: 110 }), flare('toss', 4), stir('fry', 160), ring('plate', 1)] },
  fold: { thing: 'dumplings', steps: [ring('fill', 3), beat('pleat', 8), way('hop', 3), wait('steam', 200)] },
  cut: { thing: 'greens', steps: [beat('chop', 10), way('gather', 4), fast('slice', 16, 210), pour('dress', { line: 620, v: 7 })] },
  tea: { thing: 'tea', steps: [stir('warm', 110), ring('leaves', 2), pour('pour', {}), wait('steep', 180, { by: PRESS, burn: 130 }), way('flower', 1, { fix: [DOWN] })] },
  bubble: { thing: 'bubble', steps: [beat('pearls', 6), pour('milk', { line: 450, v: 6 }), way('ice', 4), pour('tea', { line: 800, v: 8 }), fast('shake', 16, 210)] },
  juice: { thing: 'juice', steps: [fast('squeeze', 16, 210), pour('decant', { line: 780, v: 10 }), way('ice', 4), stir('swirl', 120), ring('straw', 1)] },
};
export const levelOf = made => (made > 0 ? made > 4 ? 2 : 1 : 0);
function mix(a, b) { let h = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((b | 0) + 0x7F4A7C15, 0xC2B2AE35); h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D); h = Math.imul(h ^ (h >>> 12), 0x297A2D39); return (h ^ (h >>> 15)) >>> 0; }

export function createRun(dish, seed = 0, level = 2) {
  if (!Object.hasOwn(DISHES, dish)) return null; const D = DISHES[dish], L = level === 0 || level === 1 ? level : 2, log = [], marks = []; let ev = [], now = 0; seed |= 0;
  const R = { dish, seed, level: L, i: 0, phase: 'lead', t: 0, s: null, marks, log, done: false, result: null, get now() { return now; }, get step() { return D.steps[R.i]; }, take() { const l = ev; ev = []; return l; } };
  const dice = (k, n) => mix(seed, R.i * 64 + k) % n, say = (n, v) => ev.push([n, v]);
  function open() { // the step begins: what the seed decides is decided here
    const p = R.step, s = R.s = { k: p.k, q: 0, n: 0, slip: 0, got: 0, on: false, u: 0 };
    if (p.k === 'way') { const l = s.l = []; for (let j = 0; j < p.m; j++) l.push(p.fix ? p.fix[j % p.fix.length] : UP + (j ? (l[j - 1] - UP + 1 + dice(j, 3)) % 4 : dice(j, 4))); } // never the same way twice in a row
    if (p.k === 'wait') { s.at = p.T + dice(0, p.j * 2 + 1) - p.j; s.w = wide(p.w, L); s.g = wide(p.g, L); s.burn = s.at + Math.max(p.burn, s.g + 25); }
    if (p.k === 'ring') { s.x = 0; s.w = wide(p.w, L); s.g = wide(p.g, L); s.P = wide(p.P, L); s.aim = 330 + dice(0, 400); }
    if (p.k === 'pour') { s.v = p.v; s.line = p.line; s.w = wide(p.w, L); s.g = wide(p.g, L); }
    if (p.k === 'beat') { s.P = p.P; s.w = wide(p.w, L); s.g = wide(p.g, L); }
    if (p.k === 'flare') { s.w = wide(p.w, L); s.g = wide(p.g, L); s.at = p.a + dice(0, p.b - p.a + 1); }
    if (p.k === 'stir') { s.pace = 0; s.lo = L === 0 ? p.lo - 150 : p.lo; s.hi = L === 0 ? p.hi + 400 : p.hi; s.out = 0; }
    if (p.k === 'fast') s.T = wide(p.T, L);
  }
  function close(mark, ruin = '') { marks.push(mark); R.s.mark = mark; R.phase = 'end'; R.t = 0; say('mark', mark); if (ruin) R.ruin = ruin; else if (marks.filter(m => m === 0).length > 1) R.ruin = 'mess'; }
  const share = (got, m) => (got >= m * 2 - Math.trunc(m / 3) ? 2 : got >= m ? 1 : 0); // of m small hits, each 0, 1 or 2
  const hit = (s, v) => { s.n++; s.got += v; s.last = v; s.lastT = s.u; say(v ? 'hit' : 'slip', v); };
  const near = (d, s) => { d = d < 0 ? -d : d; return d <= s.w ? 2 : d <= s.g ? 1 : 0; };
  R.put = code => {
    if (R.done || R.phase !== 'do' || !Number.isInteger(code)) return false; const p = R.step, s = R.s; let ok = false;
    if (p.k === 'way' && code >= UP && code <= LEFT) { ok = true; const right = code === s.l[s.n]; if (right) { hit(s, 2); s.since = 0; } else { s.slip++; say('slip', 0); s.last = 0; s.lastT = s.u; if (p.m > 1) { s.n++; s.since = 0; } else if (s.slip > 2) s.n++; } if (s.n >= p.m) close(s.slip === 0 ? 2 : s.slip * 3 <= Math.max(3, p.m) ? 1 : 0); }
    else if (p.k === 'wait' && code === p.by) { ok = true; const d = s.u - s.at, m = near(d, s); s.early = d < 0 && !m; s.late = d > 0 && !m; say('out', m); close(m); }
    else if (p.k === 'ring' && code === PRESS) { ok = true; hit(s, near(s.x - s.aim, s)); if (s.n >= p.m) close(share(s.got, p.m)); else s.aim = 200 + (s.aim + 130 + dice(s.n, 340)) % 600; }
    else if (p.k === 'fast' && code === PRESS) { ok = true; s.on = true; s.n++; s.q = Math.trunc(s.n * 1000 / p.m); say('hit', 2); if (s.n >= p.m) close(s.since * 4 <= s.T * 3 ? 2 : 1); }
    else if (p.k === 'pour' && code === PRESS && !s.on) { ok = true; s.on = true; say('pour', 1); }
    else if (p.k === 'pour' && code === FREE && s.on) { ok = true; s.on = false; say('pour', 0); if (s.q * 4 > s.line) close(near(s.q - s.line, s)); } // a short drip is no answer yet
    else if (p.k === 'beat' && code === PRESS) { if (!s.on) { ok = true; s.on = true; s.since = 0; hit(s, 2); } else { const d = s.since - s.n * p.P; if (d > -(p.P >> 1)) { ok = true; hit(s, near(d, s)); } } if (ok && s.n >= p.m) close(share(s.got, p.m)); }
    else if (p.k === 'flare' && code === p.by) { const d = s.u - s.at; if (d >= 0) { ok = true; hit(s, near(d, s) || 1); next(p, s); } else if (d > -30 && !s.jump) { ok = true; s.jump = true; s.got--; say('slip', 0); } }
    else if (p.k === 'stir' && code > TURN && code <= TURN + 16) { ok = true; s.on = true; s.pace += (code - TURN) * 50; if (s.pace > 6000) s.pace = 6000; }
    if (ok) log.push(now, code); return ok;
  };
  function next(p, s) { if (s.n >= p.m) return close(share(s.got, p.m)); s.jump = false; s.at = s.u + p.a + dice(s.n, p.b - p.a + 1); }
  R.tick = () => {
    if (R.done) return; now++; R.t++; const p = R.step, s = R.s;
    if (R.phase === 'lead') { if (R.t >= (p.lead || LEAD)) { R.phase = 'do'; R.t = 0; say('go', R.i); } return; }
    if (R.phase === 'end') {
      if (R.t < END) return; if (R.ruin || R.i + 1 >= D.steps.length) { const bad = marks.filter(m => m === 0).length, good = marks.filter(m => m === 2).length; R.done = true; R.result = { dish, tier: R.ruin ? 0 : bad ? 1 : good >= D.steps.length - 1 ? 3 : 2, marks: marks.slice(), why: R.ruin || '' }; say('done', R.result.tier); return; }
      R.i++; R.phase = 'lead'; R.t = 0; open(); say('step', R.i); return;
    }
    s.u++; if (s.since !== undefined) s.since++; else if (s.on) s.since = 1;
    if (p.k === 'way' && s.n > 0 && s.since > p.T * (L === 0 ? 2 : 1)) { s.slip++; s.n++; s.since = 0; say('slip', 0); if (s.n >= p.m) close(s.slip * 3 <= p.m ? 1 : 0); }
    else if (p.k === 'wait') { s.q = Math.trunc(s.u * 1000 / s.at); if (s.u === s.at - s.w) say('now', 1); if (s.u >= s.burn) { say('burnt', 1); close(0, 'burnt'); } }
    else if (p.k === 'ring') { const c = s.u % (s.P * 2), v = c < s.P ? c : s.P * 2 - c; s.x = Math.trunc(v * 1000 / s.P); }
    else if (p.k === 'fast' && s.on && s.since > s.T) close(s.n * 5 >= p.m * 4 ? 1 : 0);
    else if (p.k === 'pour' && s.on) { s.q += s.v; if (s.q >= p.over) { s.on = false; say('over', 1); close(0); s.over = true; } }
    else if (p.k === 'beat' && s.on && s.since - s.n * p.P > s.g + 2) { hit(s, 0); if (s.n >= p.m) close(share(s.got, p.m)); }
    else if (p.k === 'flare') { if (s.u === s.at) say('flare', s.n); if (s.u > s.at + s.g) { hit(s, 0); next(p, s); } }
    else if (p.k === 'stir') { s.pace -= s.pace >> 5; if (s.on) { const in_ = s.pace >= s.lo && s.pace <= s.hi; s.in = in_; if (in_) { s.n++; s.q = Math.trunc(s.n * 1000 / p.T); if (s.n % 24 === 0) say('swirl', 1); if (s.n >= p.T) close(s.out * 5 <= p.T * 2 ? 2 : s.out <= p.T ? 1 : 0); } else if (++s.out > p.T * 2) close(0); } }
  };
  open(); return R;
}
export function replay(dish, seed, level, log) {
  if (!Array.isArray(log) || log.length % 2 || log.length > MOST * 2 || !Number.isInteger(seed)) return null; const R = createRun(dish, seed, level); if (!R) return null; let was = 0;
  for (let i = 0; i < log.length; i += 2) { const at = log[i]; if (!Number.isInteger(at) || at < was || at > LONGEST) return null; while (R.now < at && !R.done) R.tick(); if (R.now !== at || !R.put(log[i + 1])) return null; was = at; }
  for (let i = 0; i < 4000 && !R.done; i++) { if (R.phase === 'do' && !R.s.on && !['wait', 'flare', 'way'].includes(R.s.k)) return null; R.tick(); } return R.result;
}
