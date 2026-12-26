// WOK TOGETHER: what happens in the kitchen. Pure: no picture, no page, no clock, no chance of its own (S.rng). 20 steps a second;
// the same start and the same inputs give the same round on every phone and in node. All numbers stand in plan.js.
//   create({ shift, people, seed }) -> S      step(S, inputs, guest) -> S.ev      copy(S)      result(S)
//   target(S, c)  wants(S, c)  job(S, c)  aimed(S, c)      what is lit and what the buttons would do now
// Places: 0.. is the number in S.pl; -1 is nothing; -2 - id is something on the floor (S.floor[].id).
// inputs[p]: { mx, mz, take, work, dash, toss, aim, swap }. From another phone (net.js) also: pos [x, z, yaw], go (he pushes the stick), run (he dashes),
//   and for a press: s (the place he saw lit), want (what his button said), at [x, z, yaw] (where he stood), late (his word was so many steps under way: work and fire begin that much earlier, and what is nearly done counts as done).
// guest: this phone follows. Then nothing comes by itself that only the leading phone decides: no new card, no missed card, no new fire, no end.
import { Math } from '../../combat/rt_exact.js';
import { T, POINTS, HZ, DT, ROOM, CART, FOODS, COOK, BURNS, DISHES, SHIFTS, CALM, MORE_PLATES, COOKS, SPAWN, stationsOf, solidsOf, cartAt, rollAt, starsOf } from './plan.js';

const R = T.radius, sec = s => Math.round(s * HZ), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), PI2 = Math.PI * 2;
export const wrap = a => a - PI2 * Math.floor((a + Math.PI) / PI2);
const near = (v, a, b) => (v < a ? a - v : v > b ? v - b : 0);
const edge = (q, x, z) => Math.hypot(near(x, q.x - q.hx, q.x + q.hx), near(z, q.z - q.hz, q.z + q.hz)); // from a point to the edge of a place
const num = v => (typeof v === 'number' && v - v === 0 ? v : 0);
export const HOT = { steamer: 'steam', wok: 'wok', pot: 'pot' }, FLAT = { counter: 1, board: 1 }; // which step a fire place does; where you can lay things down
const FUEL = { counter: 1, board: 1, crate: 1, steamer: 1, wok: 1, pot: 1 }; // what fire can go to
export const STATS = ['served', 'cut', 'cooked', 'washed', 'threw', 'caught', 'fires'];
export const FLOOR_MOST = 10;
const SOLID = SHIFTS.map((_, i) => solidsOf(i));

// ---------------------------------------------------------------- chance: mulberry32, its number lies in S
function chance(S) { S.rng = (S.rng + 0x6D2B79F5) >>> 0; let t = S.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

// ---------------------------------------------------------------- food
export const steps = it => FOODS[it.f].steps;
export const nextOf = it => (it && it.k === 'food' && it.n >= 0 ? steps(it)[it.n] || '' : ''); // '' : ready, burnt or no food
export const isReady = it => !!it && it.k === 'food' && it.n >= steps(it).length;
export const isBurnt = it => !!it && it.k === 'food' && it.n < 0;
export const canThrow = it => { if (!it || it.k !== 'food' || it.n < 0) return false; const l = steps(it); for (let i = 0; i < it.n; i++) if (l[i] !== 'cut') return false; return true; };
export const fits = (S, list) => { for (const d in SHIFTS[S.shift].dishes) { const p = DISHES[d].parts; if (list.length <= p.length && list.every((f, i) => p.includes(f) && list.indexOf(f) === i)) return true; } return false; };
export const dishOf = list => { for (const d in DISHES) { const p = DISHES[d].parts; if (p.length === list.length && list.every(f => p.includes(f))) return d; } return ''; };
const burns = (S, q) => SHIFTS[S.shift].burns && !!BURNS[q.kind];
export const cookTime = it => FOODS[it.f].time;
export const plateHome = S => S.pl.findIndex(q => q.kind === 'rack');

// ---------------------------------------------------------------- the start
export function create({ shift = 0, people = 1, seed = 1 } = {}) {
  const s = SHIFTS[shift], pl = stationsOf(shift), n = clamp(people | 0, 1, 4), cooks = COOKS(n);
  const S = { v: 1, shift, people: n, seed: seed >>> 0, rng: seed >>> 0, ph: 'count', t: 0, left: sec(s.long), pl, st: pl.map(() => ({ it: null, h: 0, f: 0, n: 0, b: 0 })),
    carts: s.carts.map((c, i) => cartAt(shift, i, 0)), roll: 0, cooks: [], at: [], floor: [], fly: [], cards: [], next: 0, bag: [], ids: 1, back: [], dealt: 0, pts: 0, tips: 0, combo: 1, served: 0, missed: 0, burnt: 0, ev: [] };
  for (let c = 0; c < cooks; c++) S.cooks.push({ by: n === 1 ? 0 : c, x: SPAWN[c][0], z: SPAWN[c][1], vx: 0, vz: 0, yaw: SPAWN[c][2], dash: 0, rest: 0, hold: null, busy: 0, s: -1, still: -1, n: { served: 0, cut: 0, cooked: 0, washed: 0, threw: 0, caught: 0, fires: 0 } });
  for (let p = 0; p < n; p++) S.at.push(p);
  S.st[plateHome(S)].n = s.plates + MORE_PLATES[n - 1]; const hook = pl.findIndex(q => q.kind === 'hook'); if (hook >= 0) S.st[hook].it = { k: 'spray' };
  S.cooks.forEach((C, c) => { C.s = target(S, c); }); return S;
}
const twin = v => { if (v === null || typeof v !== 'object') return v; if (Array.isArray(v)) { const a = new Array(v.length); for (let i = 0; i < v.length; i++) a[i] = twin(v[i]); return a; } const o = {}; for (const k in v) o[k] = twin(v[k]); return o; };
export const copy = S => twin(S);

// ---------------------------------------------------------------- walls
const boxOf = (S, i) => { const [x, z] = S.carts[i]; return [x - CART.half[0], z - CART.half[1], x + CART.half[0], z + CART.half[1]]; };
const inside = (b, x, z, r) => { const dx = near(x, b[0], b[2]), dz = near(z, b[1], b[3]); return dx * dx + dz * dz < r * r - 1e-9; };
export function isFree(S, x, z, r = R) {
  if (x < ROOM[0] + r || x > ROOM[2] - r || z < ROOM[1] + r || z > ROOM[3] - r) return false;
  for (const b of SOLID[S.shift]) if (inside(b, x, z, r)) return false; for (let i = 0; i < S.carts.length; i++) if (inside(boxOf(S, i), x, z, r)) return false; return true;
}
const push = (b, o, r) => { // a circle out of a block, by the shortest way
  const x = clamp(o[0], b[0], b[2]), z = clamp(o[1], b[1], b[3]), dx = o[0] - x, dz = o[1] - z, d = dx * dx + dz * dz; if (d >= r * r) return;
  if (d > 1e-12) { const l = Math.sqrt(d); o[0] = x + dx / l * r; o[1] = z + dz / l * r; return; }
  const w = o[0] - b[0], e = b[2] - o[0], n = o[1] - b[1], s = b[3] - o[1], m = Math.min(w, e, n, s); if (m === w) o[0] = b[0] - r; else if (m === e) o[0] = b[2] + r; else if (m === n) o[1] = b[1] - r; else o[1] = b[3] + r;
};
export function outOf(S, x, z, r = R) { // the nearest place where you can stand
  const o = [x, z]; for (let k = 0; k < 4; k++) {
    for (const b of SOLID[S.shift]) push(b, o, r); for (let i = 0; i < S.carts.length; i++) push(boxOf(S, i), o, r);
    o[0] = clamp(o[0], ROOM[0] + r, ROOM[2] - r); o[1] = clamp(o[1], ROOM[1] + r, ROOM[3] - r);
  }
  return isFree(S, o[0], o[1], r - 0.02) ? o : freeNear(S, x, z, r) || o;
}
export function freeNear(S, x, z, r = R) {
  if (isFree(S, x, z, r)) return [x, z];
  for (let d = 0.12; d < 4; d += 0.12) for (let k = 0; k < 16; k++) { const u = x + Math.sin(k * PI2 / 16) * d, v = z + Math.cos(k * PI2 / 16) * d; if (isFree(S, u, v, r)) return [u, v]; }
  return null;
}

// ---------------------------------------------------------------- the one button: what take does at a place. dry: only say it
// -> 'take' 'put' 'plate' 'serve' 'bin' or ''
export function act(S, c, s, dry = true) {
  const C = S.cooks[c], h = C.hold, E = S.ev, say = (e, o) => { if (!dry) E.push({ e, c, s, ...o }); };
  if (s <= -2) { const i = S.floor.findIndex(q => q.id === -2 - s); if (i < 0 || h) return ''; if (!dry) { C.hold = S.floor[i].it; S.floor.splice(i, 1); say('take', { f: C.hold.f }); } return 'take'; }
  if (s < 0 || s >= S.pl.length) return '';
  const q = S.pl[s], o = S.st[s], it = o.it, hot = HOT[q.kind], flat = !!FLAT[q.kind]; if (o.f > 0) return '';
  const clear = () => { o.it = null; o.h = 0; };
  if (!h) {
    if (q.kind === 'crate') { if (!dry) { C.hold = { k: 'food', f: q.food, n: 0, t: 0 }; say('take', { f: q.food }); } return 'take'; }
    if (q.kind === 'rack') { if (!o.n) return ''; if (!dry) { o.n--; C.hold = { k: 'plate', in: [] }; say('take'); } return 'take'; }
    if (q.kind === 'back') { if (!o.n) return ''; if (!dry) { C.hold = { k: 'dirty', n: o.n }; o.n = 0; say('take'); } return 'take'; }
    if (!it || hot && !isReady(it) && !isBurnt(it) || !hot && !flat && q.kind !== 'hook') return '';
    if (!dry) { if (hot && isReady(it)) C.n.cooked++; C.hold = it; clear(); say('take', it.f ? { f: it.f } : {}); } return 'take';
  }
  if (h.k === 'food') {
    if (q.kind === 'bin') { if (!dry) { C.hold = null; say('bin', { f: h.f }); } return 'bin'; }
    if (q.kind === 'crate') { if (q.food !== h.f || h.n !== 0 || h.t > 0) return ''; if (!dry) { C.hold = null; say('put', { f: h.f }); } return 'put'; }
    if (q.kind === 'rack') { if (!o.n || !isReady(h) || !fits(S, [h.f])) return ''; if (!dry) { o.n--; C.hold = { k: 'plate', in: [h.f] }; say('plated', { f: h.f }); } return 'plate'; }
    if (hot) { if (it || nextOf(h) !== hot) return ''; if (!dry) { C.hold = null; o.it = h; o.h = 0; say('put', { f: h.f }); say('cook', { f: h.f }); } return 'put'; }
    if (!flat) return '';
    if (!it) { if (!dry) { C.hold = null; o.it = h; o.h = 0; say('put', { f: h.f }); if (q.kind === 'board' && nextOf(h) === 'cut') C.still = 0; } return 'put'; }
    if (it.k === 'plate' && isReady(h) && fits(S, [...it.in, h.f])) { if (!dry) { it.in.push(h.f); C.hold = null; say('plated', { f: h.f }); } return 'plate'; }
    return '';
  }
  if (h.k === 'plate') {
    if (q.kind === 'hatch') { if (!h.in.length) return ''; if (!dry) serve(S, c, s); return 'serve'; }
    if (q.kind === 'bin') { if (!h.in.length) return ''; if (!dry) { h.in = []; say('bin'); } return 'bin'; }
    if (q.kind === 'rack') { if (h.in.length) return ''; if (!dry) { o.n++; C.hold = null; say('put'); } return 'put'; }
    if (!flat && !hot) return '';
    if (!it) { if (!flat) return ''; if (!dry) { o.it = h; C.hold = null; say('put'); } return 'put'; }
    if (isReady(it) && fits(S, [...h.in, it.f])) { if (!dry) { if (hot) C.n.cooked++; h.in.push(it.f); clear(); say('plated', { f: it.f }); } return 'plate'; }
    if (it.k === 'plate' && it.in.length && fits(S, [...h.in, ...it.in])) { if (!dry) { const f = it.in[0]; h.in.push(...it.in); it.in = []; say('plated', { f }); } return 'plate'; }
    return '';
  }
  if (h.k === 'dirty') {
    if (q.kind === 'sink' || q.kind === 'back') { if (!dry) { o.n += h.n; C.hold = null; say('put'); if (q.kind === 'sink') C.still = 0; } return 'put'; }
    if (!flat || it && it.k !== 'dirty') return ''; if (!dry) { if (it) it.n += h.n; else o.it = h; C.hold = null; say('put'); } return 'put';
  }
  if (it || !flat && q.kind !== 'hook') return ''; if (!dry) { o.it = h; C.hold = null; say('put'); } return 'put'; // the extinguisher
}
// what the second button would do at a place
export function jobAt(S, c, s) {
  const h = S.cooks[c].hold; if (h) return h.k === 'spray' ? 'spray' : ''; if (s < 0 || S.st[s].f > 0) return '';
  const q = S.pl[s], o = S.st[s]; return q.kind === 'board' && nextOf(o.it) === 'cut' ? 'cut' : q.kind === 'sink' && o.n > 0 ? 'wash' : '';
}
export const job = (S, c) => jobAt(S, c, S.cooks[c].busy ? S.cooks[c].s : target(S, c));
export const wants = (S, c) => { const s = target(S, c), w = act(S, c, s); return w || (s === -1 && canThrow(S.cooks[c].hold) ? 'throw' : ''); };

// ---------------------------------------------------------------- the magnet: which place is lit
export function target(S, c) {
  const C = S.cooks[c]; if (C.busy && C.hold === null) return C.s;
  const sx = Math.sin(C.yaw), sz = Math.cos(C.yaw), reach = T.reach, limit = Math.cos(T.cone); let best = 1e9, s = -1;
  for (let i = 0; i < S.pl.length; i++) {
    const q = S.pl[i]; if (q.x - q.hx - C.x > reach || C.x - q.x - q.hx > reach || q.z - q.hz - C.z > reach || C.z - q.z - q.hz > reach) continue; const d = edge(q, C.x, C.z); if (d > reach) continue;
    const ax = clamp(C.x, q.x - q.hx * 0.5, q.x + q.hx * 0.5) - C.x, az = clamp(C.z, q.z - q.hz * 0.5, q.z + q.hz * 0.5) - C.z, l = Math.hypot(ax, az); let cos = l > 1e-6 ? (ax * sx + az * sz) / l : 1;
    if (d < T.radius + T.beside && cos > T.sideFrom && cos < T.side && (Math.abs(q.x - C.x) <= q.hx || Math.abs(q.z - C.z) <= q.hz)) cos = T.side; // you walk along a counter: what you brush past counts, not only what lies ahead
    if (cos < limit) continue;
    const cost = d + T.aimWeight * (1 - cos) - (act(S, c, i) || jobAt(S, c, i) && C.hold === null ? T.useful : 0) - (i === C.s ? T.stay : 0); if (cost < best - 1e-9) { best = cost; s = i; }
  }
  if (!C.hold) for (const q of S.floor) { const ax = q.x - C.x, az = q.z - C.z, l = Math.hypot(ax, az); if (l > T.pick) continue; const cos = l > 0.15 ? (ax * sx + az * sz) / l : 1, cost = l * 0.7 + T.aimWeight * (1 - cos) - T.useful - (C.s === -2 - q.id ? T.stay : 0); if (cost < best - 1e-9) { best = cost; s = -2 - q.id; } }
  return s;
}

// ---------------------------------------------------------------- throwing
const takes = (S, s, it) => { const q = S.pl[s], o = S.st[s]; return !o.it && !(o.f > 0) && (!!FLAT[q.kind] || HOT[q.kind] !== undefined && HOT[q.kind] === nextOf(it)); };
const catches = (S, c) => { const C = S.cooks[c]; return !C.hold && !C.busy; };
export function aimed(S, c, hint) { // hint: { s, c } what the other phone saw
  const C = S.cooks[c], it = C.hold, sx = Math.sin(C.yaw), sz = Math.cos(C.yaw), far = T.throwFar + (hint ? 0.8 : 0), cone = T.throwCone + (hint ? 0.25 : 0); let best = 1e9, out = null;
  const see = (x, z, more, r) => { const dx = x - C.x, dz = z - C.z, d = Math.hypot(dx, dz); if (d < T.throwNear || d > far) return; const a = Math.abs(wrap(Math.atan2(dx, dz) - C.yaw)); if (a > cone) return; const cost = a + d * 0.03 + more; if (cost < best - 1e-9) { best = cost; out = { x, z, ...r }; } };
  if (canThrow(it)) {
    S.cooks.forEach((K, k) => { if (k !== c && catches(S, k)) see(K.x, K.z, hint && hint.c === k ? -9 : 0, { s: -1, c: k }); });
    if (!out || hint && hint.s >= 0) for (let i = 0; i < S.pl.length; i++) if (takes(S, i, it)) see(S.pl[i].x, S.pl[i].z, hint && hint.s === i ? -9 : HOT[S.pl[i].kind] ? -0.25 : S.pl[i].kind === 'board' && nextOf(it) === 'cut' ? -0.15 : 0, { s: i, c: -1 });
  }
  if (out) return out;
  for (let d = 3; d > 0.4; d -= 0.1) { const x = C.x + sx * d, z = C.z + sz * d; if (isFree(S, x, z, 0.2)) return { x, z, s: -1, c: -1 }; } return { x: C.x, z: C.z, s: -1, c: -1 };
}
function toss(S, c, hint) {
  const C = S.cooks[c]; if (!canThrow(C.hold)) { S.ev.push({ e: 'no', c, s: -1 }); return; } const g = aimed(S, c, hint), id = S.ids++, d = Math.hypot(g.x - C.x, g.z - C.z);
  S.fly.push({ id, it: C.hold, x0: C.x, z0: C.z, x1: g.x, z1: g.z, k: 0, T: Math.max(0.15, d / T.throwSpeed), s: g.s, c: g.c, by: c }); C.hold = null; C.busy = 0; C.n.threw++; S.ev.push({ e: 'throw', c, id, s: g.s, to: g.c });
}
function drop(S, it, x, z) { const [u, v] = freeNear(S, x, z, 0.2) || [x, z]; S.floor.push({ id: S.ids++, it, x: u, z: v }); if (S.floor.length > FLOOR_MOST) S.floor.shift(); S.ev.push({ e: 'landed', s: -1, x: u, z: v }); }
function fly(S) {
  for (let i = 0; i < S.fly.length; i++) {
    const q = S.fly[i], K = q.c >= 0 ? S.cooks[q.c] : null;
    if (K) { const dx = K.x - q.x1, dz = K.z - q.z1, d = Math.hypot(dx, dz), m = Math.min(d, 3 * DT); if (d > 1e-6) { q.x1 += dx / d * m; q.z1 += dz / d * m; } } // it bends a little to a friend who walks
    q.k += DT / q.T; if (q.k < 1) continue; S.fly.splice(i--, 1);
    if (K && catches(S, q.c) && Math.hypot(K.x - q.x1, K.z - q.z1) <= T.catchR) { K.hold = q.it; K.n.caught++; S.ev.push({ e: 'caught', c: q.c, id: q.id, f: q.it.f }); continue; }
    if (q.s >= 0 && takes(S, q.s, q.it)) { const o = S.st[q.s]; o.it = q.it; o.h = 0; S.ev.push({ e: 'landed', s: q.s, f: q.it.f }); if (HOT[S.pl[q.s].kind]) S.ev.push({ e: 'cook', s: q.s, f: q.it.f }); continue; }
    drop(S, q.it, q.x1, q.z1);
  }
}

// ---------------------------------------------------------------- cards and points
function draw(S) {
  const s = SHIFTS[S.shift], n = S.dealt | 0; let d = s.first[n]; S.dealt = n + 1;
  if (!d) { if (!S.bag.length) { for (const k in s.dishes) for (let i = 0; i < s.dishes[k]; i++) S.bag.push(k); for (let i = S.bag.length - 1; i > 0; i--) { const j = Math.floor(chance(S) * (i + 1)), x = S.bag[i]; S.bag[i] = S.bag[j]; S.bag[j] = x; } } d = S.bag.pop(); }
  const wait = sec(DISHES[d].wait * CALM[S.people - 1]), id = S.ids++; S.cards.push({ id, d, left: wait, wait }); S.ev.push({ e: 'card', id, d });
}
function cards(S, guest) {
  for (let i = 0; i < S.cards.length; i++) {
    const q = S.cards[i]; if (q.left > 1 || !guest) q.left--; if (q.left === Math.floor(q.wait / 4)) S.ev.push({ e: 'late', id: q.id });
    if (q.left <= 0 && !guest) { S.cards.splice(i--, 1); S.missed++; S.combo = 1; S.pts = Math.max(0, S.pts - POINTS.miss); S.ev.push({ e: 'missed', id: q.id, d: q.d }); }
  }
  if (S.next > 0) S.next--; if (!guest && (!S.cards.length || S.next <= 0 && S.cards.length < POINTS.rail)) { draw(S); S.next = sec(S.served && S.cards.length < 2 ? Math.min(T.soon, SHIFTS[S.shift].gap[S.people - 1]) : SHIFTS[S.shift].gap[S.people - 1]); } // who is quick always has a second order to think about
}
function serve(S, c, s) {
  const C = S.cooks[c], d = dishOf(C.hold.in), i = d ? S.cards.findIndex(q => q.d === d) : -1; if (i < 0) { S.ev.push({ e: 'wrong', c, s }); return; }
  const q = S.cards[i], tip = Math.round(POINTS.tipMax * q.left / q.wait) * S.combo, pay = DISHES[d].pay, combo = S.combo, first = i === 0; S.pts += pay + tip; S.tips += tip; S.served++; C.n.served++; C.hold = null; S.cards.splice(i, 1); if (S.cards.length < 2) S.next = Math.min(S.next, sec(T.soon));
  S.combo = first ? Math.min(POINTS.combo, combo + 1) : 1; S.back.push(sec(T.plateBack)); S.ev.push({ e: 'serve', c, s, id: q.id, d, pay, tip, combo, first });
}
function plates(S) {
  for (let i = 0; i < S.back.length; i++) if (--S.back[i] <= 0) { S.back.splice(i--, 1); const dirty = SHIFTS[S.shift].dirty, s = S.pl.findIndex(q => q.kind === (dirty ? 'back' : 'rack')); S.st[s].n++; S.ev.push({ e: 'back', s, n: S.st[s].n }); }
}

// ---------------------------------------------------------------- what cooks, burns and spreads
function ruin(S, i, o) { if (o.it && o.it.k === 'food') { o.it.n = -1; o.it.t = 0; if (HOT[S.pl[i].kind]) o.h = cookTime(o.it) + T.fire + 1; } else if (o.it && o.it.k === 'plate') o.it.in = []; }
function light(S, i, e) { const o = S.st[i]; o.f = 1; o.b = 0; if (o.it && o.it.n !== -1 && o.it.k === 'food') S.burnt++; ruin(S, i, o); S.ev.push({ e, s: i }); }
function hearths(S, guest) {
  for (let i = 0; i < S.pl.length; i++) {
    const q = S.pl[i], o = S.st[i], hot = HOT[q.kind]; if (!hot || !o.it || o.f > 0) continue; const it = o.it, time = it.k === 'food' ? cookTime(it) : 0; if (it.k !== 'food' || o.h >= time + T.fire) continue;
    const was = o.h; o.h = Math.round((o.h + DT) * 1000) / 1000; const past = v => was < v - 1e-6 && o.h >= v - 1e-6;
    if (nextOf(it) === hot && o.h >= time - 1e-6) { it.n++; S.ev.push({ e: 'ready', s: i, f: it.f }); }
    if (!burns(S, q)) { o.h = Math.min(o.h, time); continue; }
    for (let k = 0; k * 0.5 < T.burn - T.warn - 1e-6; k++) if (it.n > 0 && past(time + T.warn + k * 0.5)) S.ev.push({ e: 'warn', s: i });
    if (it.n > 0 && o.h >= time + T.burn - 1e-6) { it.n = -1; S.burnt++; S.ev.push({ e: 'burnt', s: i, f: it.f }); }
    if (o.h >= time + T.fire - 1e-6) { if (guest) o.h = time + T.fire - 0.01; else { light(S, i, 'fire'); } }
  }
}
export const fires = S => { let n = 0; for (const o of S.st) if (o.f > 0) n++; return n; };
function flames(S, guest) {
  let n = fires(S); if (!n) return;
  for (let i = 0; i < S.pl.length; i++) {
    const o = S.st[i], q = S.pl[i]; if (!(o.f > 0) || o.b < 0) { if (o.b < 0) o.b = 0; continue; } o.f = Math.min(1, o.f + DT * 0.2); o.b += DT; if (o.b < T.spread - 1e-6 || guest) continue; o.b = 1e-4; if (n >= T.maxFires) continue;
    let best = T.spreadR + 1e-6, to = -1; for (let j = 0; j < S.pl.length; j++) { const p = S.pl[j]; if (!FUEL[p.kind] || S.st[j].f > 0) continue; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < best) { best = d; to = j; } } if (to >= 0) { light(S, to, 'spread'); S.st[to].b = -1; n++; }
  }
}
// the fire that the extinguisher is after: the nearest one, rather before you than behind you. He turns to it by himself: a thumb cannot aim that well
export function flameOf(S, c, cone = Math.PI) {
  const C = S.cooks[c]; let best = 1e9, s = -1; for (let i = 0; i < S.pl.length; i++) if (S.st[i].f > 0) { const q = S.pl[i], d = edge(q, C.x, C.z); if (d > T.sprayFar) continue; const a = Math.abs(wrap(Math.atan2(q.x - C.x, q.z - C.z) - C.yaw)); if (a > cone && d > 0.3) continue; const cost = d + a * 0.6; if (cost < best) { best = cost; s = i; } } return s;
}

// ---------------------------------------------------------------- one cook at work
function work(S, c) {
  const C = S.cooks[c]; if (!C.busy) return; const what = jobAt(S, c, C.s), stop = () => { C.busy = 0; C.still = -1; };
  if (what === 'spray') {
    const s = flameOf(S, c); if (s < 0) { C.still += DT; if (C.still > 0.6) stop(); return; } C.still = 0; const q = S.pl[s]; C.yaw = turnTo(C.yaw, Math.atan2(q.x - C.x, q.z - C.z)); if (S.t % 4 === 0) S.ev.push({ e: 'spray', c, s });
    for (let i = 0; i < S.pl.length; i++) { const o = S.st[i], p = S.pl[i]; if (!(o.f > 0) || edge(p, C.x, C.z) > T.sprayFar || i !== s && Math.abs(wrap(Math.atan2(p.x - C.x, p.z - C.z) - C.yaw)) > T.sprayCone) continue; o.f -= DT / T.spray + DT * 0.2; o.b = Math.min(o.b, T.spread - 1); if (o.f <= 1e-6) { o.f = 0; o.b = 0; C.n.fires++; S.ev.push({ e: 'out', c, s: i }); } }
    return;
  }
  if (!what || edge(S.pl[C.s], C.x, C.z) > T.reach + 0.45) return stop(); const o = S.st[C.s];
  if (what === 'cut') { const it = o.it, a = it.t; it.t = Math.round((it.t + DT / T.chop) * 1e5) / 1e5; const f = 6 * T.chop; if (a === 0 || Math.floor(it.t * f) > Math.floor(a * f)) S.ev.push({ e: 'cut', c, s: C.s, f: it.f }); if (it.t >= 1 - 1e-6) { it.n++; it.t = 0; C.n.cut++; S.ev.push({ e: 'cutDone', c, s: C.s, f: it.f }); stop(); } return; }
  const a = o.h; o.h = Math.round((o.h + DT) * 1000) / 1000; if (a === 0 || Math.floor(o.h * 2) > Math.floor(a * 2)) S.ev.push({ e: 'wash', c, s: C.s });
  if (o.h >= T.wash - 1e-6) { o.h = 0; o.n--; S.st[plateHome(S)].n++; C.n.washed++; S.ev.push({ e: 'washDone', c, s: C.s, n: o.n }); if (!o.n) stop(); }
}
function begin(S, c, s) {
  const C = S.cooks[c], what = jobAt(S, c, s); if (!what) return false; if (C.busy) { if (what === 'spray') C.busy = 0; return true; }
  C.busy = 1; C.still = 0; C.vx = C.vz = 0; if (what !== 'spray') { C.s = s; const q = S.pl[s]; C.yaw = Math.atan2(clamp(C.x, q.x - q.hx * 0.6, q.x + q.hx * 0.6) - C.x, clamp(C.z, q.z - q.hz * 0.6, q.z + q.hz * 0.6) - C.z || 1e-6); if (what === 'cut') S.ev.push({ e: 'cutStart', c, s }); }
  return true;
}
const turnTo = (a, b) => { const d = wrap(b - a), m = T.turn * DT; return wrap(Math.abs(d) <= m ? b : a + (d > 0 ? m : -m)); };

// ---------------------------------------------------------------- presses
const reachable = (S, x, z, s, more) => { if (s <= -2) { const q = S.floor.find(o => o.id === -2 - s); return !!q && Math.hypot(q.x - x, q.z - z) <= T.pick + more; } return s >= 0 && s < S.pl.length && edge(S.pl[s], x, z) <= T.reach + more; };
function hurry(S, s) { // a word that was under way: what was nearly done here was done there
  if (s < 0) return; const o = S.st[s], it = o.it, hot = HOT[S.pl[s].kind]; if (!it || it.k !== 'food' || o.f > 0) return;
  if (S.pl[s].kind === 'board' && nextOf(it) === 'cut' && it.t > 0.72) { it.n++; it.t = 0; S.ev.push({ e: 'cutDone', c: -1, s, f: it.f }); } else if (hot && nextOf(it) === hot && o.h > cookTime(it) - 0.6) { it.n++; o.h = cookTime(it); S.ev.push({ e: 'ready', s, f: it.f }); }
}
function presses(S, c, i) {
  const C = S.cooks[c], late = i.late ? clamp(i.late | 0, 1, 12) : 0; let s = C.s; if (i.at && (i.work || i.toss) && Math.hypot(i.at[0] - C.x, i.at[1] - C.z) < 4) { const o = outOf(S, i.at[0], i.at[1]); C.x = o[0]; C.z = o[1]; C.yaw = wrap(i.at[2]); } if (i.s !== undefined) { const [x, z] = i.at || [C.x, C.z]; s = reachable(S, x, z, i.s, 0.6) ? i.s : i.want ? -1 : target(S, c); }
  if (i.take) {
    if (late) hurry(S, s); const w = act(S, c, s); // the same word as the button had, or nothing: never something else by accident
    if (!w || i.want && i.want !== w) S.ev.push({ e: 'no', c, s }); else { C.busy = 0; C.still = -1; act(S, c, s, false); if (late && w === 'put' && s >= 0 && HOT[S.pl[s].kind]) S.st[s].h = late * DT; }
  }
  if (i.work) { if (!begin(S, c, s)) S.ev.push({ e: 'no', c, s }); else for (let k = 0; k < late && C.busy && !C.hold; k++) work(S, c); }
  if (i.toss) toss(S, c, i.goal);
}

export function strike(S, p, list) { const c = S.at[p]; if (S.ph === 'play' && S.cooks[c] && S.cooks[c].by === p) for (const q of list) presses(S, c, q); } // net.js: a press again, between two steps

// ---------------------------------------------------------------- walking
function walk(S, c, i) {
  const C = S.cooks[c]; if (C.dash > 0) C.dash = Math.max(0, C.dash - DT); else if (C.rest > 0) C.rest = Math.max(0, C.rest - DT);
  if (i && i.pos) { // another phone walks for him: we only see to it that he does not stand in a wall
    if (C.busy && !i.go) { C.vx = C.vz = 0; return; } const [x, z] = outOf(S, i.pos[0], i.pos[1]), dx = x - C.x, dz = z - C.z, d = Math.hypot(dx, dz), m = Math.min(d, (d > 1.6 ? 40 : 9) * DT); C.vx = C.vz = 0; if (d > 1e-6) { C.x += dx / d * m; C.z += dz / d * m; C.vx = dx / d * m * HZ; C.vz = dz / d * m * HZ; }
    if (!C.busy) C.yaw = wrap(i.pos[2]); if (i.run) { C.dash = T.dashFor; S.ev.push({ e: 'dash', c }); } if (i.go && C.busy) { C.busy = 0; C.still = -1; } return;
  }
  let mx = i ? num(i.mx) : 0, mz = i ? num(i.mz) : 0; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } const push = Math.min(1, l), aim = !!(i && i.aim) && canThrow(C.hold);
  if (C.busy && push > T.leave && !aim) { C.busy = 0; C.still = -1; }
  if (i && i.dash && C.dash <= 0 && C.rest <= 0 && !aim) { const sx = push > 0.2 ? mx / push : Math.sin(C.yaw), sz = push > 0.2 ? mz / push : Math.cos(C.yaw); C.busy = 0; C.still = -1; C.dash = T.dashFor; C.rest = T.dashRest; C.vx = sx * T.dash; C.vz = sz * T.dash; C.yaw = Math.atan2(sx, sz); S.ev.push({ e: 'dash', c }); }
  if (push > 0.02 && !C.busy && C.dash <= 0) C.yaw = turnTo(C.yaw, Math.atan2(mx, mz));
  if (C.dash <= 0) { const stop = C.busy || aim, wx = stop ? 0 : mx * T.speed, wz = stop ? 0 : mz * T.speed, dx = wx - C.vx, dz = wz - C.vz, d = Math.hypot(dx, dz), m = T.grip * DT; if (d <= m) { C.vx = wx; C.vz = wz; } else { C.vx += dx / d * m; C.vz += dz / d * m; } }
  if (C.vx || C.vz) { const n = C.dash > 0 ? 3 : 1; for (let k = 0; k < n; k++) { const x = C.x + C.vx * DT / n, z = C.z + C.vz * DT / n, o = outOf(S, x, z); C.x = o[0]; C.z = o[1]; } }
  if (C.still >= 0 && !C.busy) C.still = push > 0.12 || C.dash > 0 ? 0 : C.still + DT;
}
function crowd(S, fixed) { // cooks push each other softly aside; who dashes into somebody gives a small push
  for (let a = 0; a < S.cooks.length; a++) for (let b = a + 1; b < S.cooks.length; b++) {
    const A = S.cooks[a], B = S.cooks[b]; let dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz); if (d >= R * 2) continue; if (d < 1e-4) { dx = 1; dz = 0; d = 1e-4; } dx /= Math.max(d, 1e-4); dz /= Math.max(d, 1e-4);
    if (A.dash > 0 || B.dash > 0) { if (A.dash > 0 && A.vx * dx + A.vz * dz > 1) { if (!fixed[b]) { B.vx += dx * T.bump; B.vz += dz * T.bump; } S.ev.push({ e: 'bump', c: a, c2: b }); A.dash = 0; } if (B.dash > 0 && -(B.vx * dx + B.vz * dz) > 1) { if (!fixed[a]) { A.vx -= dx * T.bump; A.vz -= dz * T.bump; } S.ev.push({ e: 'bump', c: b, c2: a }); B.dash = 0; } }
    const over = (R * 2 - d) * 0.6, wa = fixed[a] ? 0 : fixed[b] ? 1 : A.busy && !B.busy ? 0.2 : B.busy && !A.busy ? 0.8 : 0.5, wb = fixed[b] ? 0 : 1 - wa;
    if (wa) { const o = outOf(S, A.x - dx * over * wa, A.z - dz * over * wa); A.x = o[0]; A.z = o[1]; } if (wb) { const o = outOf(S, B.x + dx * over * wb, B.z + dz * over * wb); B.x = o[0]; B.z = o[1]; }
  }
}

// ---------------------------------------------------------------- the carts of the last shift
export function placeCarts(S) { // where they stand follows from the clock alone
  const from = rollAt(S.shift); if (!from) return; const gone = sec(SHIFTS[S.shift].long) - S.left, a = sec(from), k = clamp((gone - a) / sec(T.roll), 0, 1); if (k === S.roll) return; S.roll = k; S.carts = S.carts.map((_, i) => cartAt(S.shift, i, k));
  for (const q of S.pl) if (q.cart >= 0) { q.x = S.carts[q.cart][0]; q.z = S.carts[q.cart][1] + CART.slots[q.id.endsWith('b') ? 1 : 0]; }
}
function carts(S) {
  const from = rollAt(S.shift); if (!from) return; const gone = sec(SHIFTS[S.shift].long) - S.left, a = sec(from); if (gone === a - sec(T.rollWarn)) S.ev.push({ e: 'rollSoon' }); if (gone === a) S.ev.push({ e: 'roll' });
  const was = S.roll; placeCarts(S); if (S.roll === was) return;
  for (const C of S.cooks) { const o = outOf(S, C.x, C.z); C.x = o[0]; C.z = o[1]; } for (const q of S.floor) if (!isFree(S, q.x, q.z, 0.15)) { const o = freeNear(S, q.x, q.z, 0.2); if (o) { q.x = o[0]; q.z = o[1]; } } if (S.roll === 1) S.ev.push({ e: 'rolled' });
}

// ---------------------------------------------------------------- one step
export function step(S, inputs = [], guest = false) {
  S.ev = []; if (S.ph === 'over') return S.ev; S.t++;
  if (S.ph === 'count') { const k = S.t - 1; if (k % HZ === 0 && k < sec(T.count)) S.ev.push({ e: 'count', n: T.count - k / HZ }); if (S.t >= sec(T.count)) { S.ph = 'play'; S.ev.push({ e: 'go' }); } return S.ev; }
  if (S.left > 1 || !guest) S.left--; carts(S); cards(S, guest); const fixed = S.cooks.map(() => false), by = S.cooks.map(() => null);
  for (let p = 0; p < S.at.length; p++) {
    let i = inputs[p]; if (!i || !S.cooks[S.at[p]]) continue; const own = S.cooks.length;
    if (i.swap) { let c = S.at[p]; for (let k = 1; k < own; k++) { const n = (c + k) % own; if (S.cooks[n].by === p) { c = n; break; } } if (c !== S.at[p]) { S.at[p] = c; S.ev.push({ e: 'swap', c, p }); } i = { mx: i.mx, mz: i.mz }; }
    const c = S.at[p]; if (S.cooks[c].by !== p) continue; by[c] = i; fixed[c] = !!i.pos; if (i.more) for (const q of i.more) presses(S, c, q); if (i.take || i.work || i.toss) presses(S, c, i);
  }
  for (let c = 0; c < S.cooks.length; c++) walk(S, c, by[c]); crowd(S, fixed);
  for (let c = 0; c < S.cooks.length; c++) { const C = S.cooks[c]; if (!C.busy) { const s = target(S, c); if (s !== C.s) { C.s = s; C.still = -1; } if (C.still >= T.autoWork - 1e-6 && !fixed[c] && jobAt(S, c, s) && !C.hold) { begin(S, c, s); S.ev.push({ e: 'auto', c, s }); } } work(S, c); }
  fly(S); hearths(S, guest); flames(S, guest); plates(S);
  if (S.left === sec(T.last)) S.ev.push({ e: 'last' }); if (S.left <= 0) { S.ph = 'over'; S.left = 0; for (const C of S.cooks) { C.busy = 0; C.vx = C.vz = 0; } S.ev.push({ e: 'over' }); }
  return S.ev;
}

// ---------------------------------------------------------------- the end: everybody hears the thing he did most compared with the others. Never who was better
export const WORDS = { cut: 'knife', washed: 'plates', fires: 'fire', served: 'server', threw: 'thrower', cooked: 'steady', caught: 'steady' };
export function result(S) {
  const sum = Array.from({ length: S.people }, () => ({ served: 0, cut: 0, cooked: 0, washed: 0, threw: 0, caught: 0, fires: 0 })), taken = new Set(), usual = { served: 1, cut: 1.2, cooked: 1.2, washed: 0.9, threw: 0.8, caught: 0.8, fires: 0.5 };
  S.cooks.forEach((C, c) => { const o = sum[S.people === 1 ? 0 : c]; if (o) for (const k of STATS) o[k] += C.n[k]; });
  const people = sum.map((o, p) => { let best = 0, word = 'steady', n = 0; for (const k of STATS) { if (!o[k]) continue; const rest = S.people > 1 ? sum.reduce((a, q, i) => a + (i === p ? 0 : q[k]), 0) / (S.people - 1) : usual[k] * 4, v = o[k] / (rest + usual[k]) * (taken.has(WORDS[k]) ? 0.4 : 1); if (v > best + 1e-9) { best = v; word = WORDS[k]; n = o[k]; } } taken.add(word); return { word, n }; });
  return { points: S.pts, stars: starsOf(S.shift, S.people, S.pts), served: S.served, missed: S.missed, burnt: S.burnt, people };
}
