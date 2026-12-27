// COOKING, one dish: the rules (../rules/cook.js) on the clock of the wall, what a thumb, a key or a button means for the step you are in, and what the picture needs to know.
//   const G = createGame({ dish, seed, level, ticket, now })
//   G.down(id, x, y, at) G.move(..) G.up(id, at)   a finger or the mouse, in points of the glass      G.key(name, down, at)   'press' | 'up' | 'right' | 'down' | 'left'
//   G.update() -> what happened since the last picture: [name, value] of the rules       G.V  what is drawn, see below       G.word  the step for friends (../acts/rules.js)
//   G.R the run itself: R.done, R.result, R.log
import { createRun, RATE, PRESS, FREE, UP, RIGHT, DOWN, LEFT, TURN } from '../rules/cook.js';
import { createWall } from '../games/clock.js';
const { hypot, abs, atan2, PI, min, max, trunc } = Math, KEY = { up: UP, right: RIGHT, down: DOWN, left: LEFT }, FAR = 30, TURN_FAR = 7;
// for friends: which step of ACTS (../acts/rules.js) shows best what you do now
export const HEARD = { noodles: { drop: 0, stir: 1, lift: 1, shake: 2, top: 4 }, fold: { fill: 0, pleat: 1, hop: 2, steam: 10 }, cut: { chop: 0, gather: 1, slice: 2, dress: 4 }, tea: { warm: 0, leaves: 0, pour: 1, steep: 2, flower: 3 }, bubble: { pearls: 0, milk: 1, ice: 3, tea: 2, shake: 4 }, juice: { squeeze: 0, decant: 1, ice: 4, swirl: 4, straw: 5 }, wok: { oil: 0, heat: 1, toss: 2, fry: 3, plate: 4 } };
// how far it is cooked: 0 raw, 1 just right, 2 black
export function toneAt(s) { const { u, at, g, burn } = s, a = at - g, b = at + g; return u < a ? 0.75 * u / a : u < at ? 0.75 + 0.25 * (u - a) / g : u < b ? 1 + 0.3 * (u - at) / g : min(2, 1.3 + 0.7 * (u - b) / max(1, burn - b)); }

export function createGame({ dish, seed = 0, level = 2, ticket = null, now = () => performance.now() }) {
  const R = createRun(dish, seed, level); if (!R) return null; level = R.level; let clock = now(), acc = 0, last = 0, ev = [];
  const wall = createWall(0.25, () => clock), F = new Map(), V = { dish, level, n: R.step.n, p: R.step, s: R.s, i: 0, phase: R.phase, u: 0, tone: 0, hit: 9, hits: 0, last: 0, over: 0, tier: -1, why: '', marks: R.marks, t: 0 }; 
  // every whole step of the rules up to this moment on the wall: what you do counts when you did it, not when the next picture came
  function to(at) { if (!last) { clock = at; wall.reset(); wall.tick(); last = at; return; } if (at <= clock) return; clock = at; acc += wall.tick() * RATE; while (acc >= 1) { acc--; R.tick(); if (V.p !== R.step && R.phase !== 'end') sync(); ev.push(...R.take()); } }
  function sync() { V.p = R.step; V.s = R.s; V.n = R.step.n; V.i = R.i; V.hits = 0; V.hit = 9; for (const f of F.values()) f.used = true; }
  const put = code => { const ok = R.put(code); ev.push(...R.take()); return ok; }, need = () => (R.phase === 'do' ? R.step : null);
  function down(id, x, y, at = now()) { to(at); const p = need(); F.set(id, { x, y, x0: x, y0: y, a: null, used: false, went: false, t: at }); if (!p) return; if (p.k === 'way' || p.k === 'stir' || p.by === UP) return; if (p.k === 'pour') { if (F.size === 1) put(PRESS); return; } put(PRESS); }
  function move(id, x, y, at = now()) {
    const f = F.get(id); if (!f) return; to(at); const p = need(); if (!p) { f.x0 = x; f.y0 = y; f.a = null; f.x = x; f.y = y; return; }
    if (p.k === 'stir') { const d = hypot(x - f.x, y - f.y); if (d < TURN_FAR) return; const a = atan2(y - f.y, x - f.x); if (f.a !== null) { let v = a - f.a; v = abs(v) > PI ? 2 * PI - abs(v) : abs(v); f.rest = (f.rest || 0) + v / (2 * PI) * 32; const n = min(16, trunc(f.rest)); if (n >= 1) { f.rest -= n; put(TURN + n); } } f.a = a; f.x = x; f.y = y; f.went = true; return; }
    f.x = x; f.y = y; const dx = x - f.x0, dy = y - f.y0; if (f.used || max(abs(dx), abs(dy)) < FAR) return; f.used = f.went = true; const w = abs(dx) > abs(dy) ? (dx > 0 ? RIGHT : LEFT) : dy > 0 ? DOWN : UP; if (p.k === 'way') put(w); else if (p.by === UP && w === UP) put(UP);
  }
  function up(id, at = now()) { const f = F.get(id); if (!f) return; to(at); F.delete(id); const p = need(); if (!p) return; if (p.k === 'pour') { if (!F.size) put(FREE); } else if (p.by === UP && !f.went && !f.used && at - f.t < 500 && hypot(f.x - f.x0, f.y - f.y0) < FAR) put(UP); } // a tap does as well where only one way counts
  let turn = 0; function key(name, on, at = now()) {
    to(at); const p = need(); if (!p) return; if (name === 'press') { if (p.k === 'pour') put(on ? PRESS : FREE); else if (on) { if (p.by === UP) put(UP); else if (p.k === 'way') put(R.step.fix ? R.s.l[R.s.n] : 0); else if (p.k !== 'stir') put(PRESS); else put(TURN + 6); } return; }
    if (!on) return; const c = KEY[name]; if (!c) return; if (p.k === 'stir') { if (c !== turn) put(TURN + 8); turn = c; } else if (p.k === 'way' || p.by === c) put(c);
  }
  function update() {
    const t = now(), was = last; to(t); const dt = min(0.25, was ? (t - was) / 1000 : 0); last = t; const out = ev; ev = []; V.t += dt; V.hit += dt; V.phase = R.phase; V.s = R.s;
    for (const [n, v] of out) if (n === 'hit' || n === 'slip') { V.hit = 0; V.last = n === 'hit' ? v : 0; if (n === 'hit') V.hits++; }
    if (R.step.k === 'wait' && R.phase === 'do') V.tone = toneAt(R.s); if (R.done) { V.over += dt; V.tier = R.result.tier; V.why = R.result.why; } V.u = R.t / RATE + V.over; return out;
  }
  return { R, V, dish, seed, level, ticket, down, move, up, key, update, get fingers() { return F.size; }, get word() { return HEARD[dish][R.step.n] ?? 0; } };
}
