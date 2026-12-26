// WOK TOGETHER: a simple cook that plays with the same stick and the same buttons as a person. For measuring the shifts (plan.js: gap, stars), for the tests,
// and for the hopping arrow of the first shift: nextStep says the most useful next place. No three.js, no page, no Math.random.
//   createBot({ skill: 'learner' | 'okay' | 'good', seed, talk }) -> (S, p) => input        talk: one Map for friends who tell each other what they do
//   nextStep(S, c) -> { s, what } | null      what: take put plate serve bin work wait toss
import { Math } from '../../combat/rt_exact.js';
import { T, ROOM, HZ, FOODS, DISHES, SHIFTS, CART, cartAt } from './plan.js';
import { HOT, FLAT, act, jobAt, isFree, isReady, isBurnt, nextOf, cookTime, canThrow, aimed, wrap } from './rules.js';

// react: seconds before he does the next thing; wrong: how often he goes to a less useful place; lost: how often he stops 2.5 s to look what to do; ahead: how many cards he looks at; plan: he prepares food nobody asked for yet
export const SKILLS = {
  learner: { react: 1.0, wrong: 0.2, ahead: 2, dash: 0, speed: 0.8, talk: false, swap: 0.25, lost: 0.12, plan: false, toss: false },
  okay: { react: 0.45, wrong: 0.07, lost: 0.03, ahead: 3, dash: 0.25, speed: 0.95, talk: true, swap: 0.85, plan: false, toss: false },
  good: { react: 0.2, wrong: 0.015, lost: 0, ahead: 5, dash: 0.8, speed: 1, talk: true, swap: 1, plan: true, toss: true },
};

// ---------------------------------------------------------------- the way: how far every spot of the floor is from a place
const G = 0.1, NX = Math.floor((ROOM[2] - ROOM[0]) / G) + 1, NZ = Math.floor((ROOM[3] - ROOM[1]) / G) + 1, maps = new Map(), X = i => ROOM[0] + i * G, Z = j => ROOM[1] + j * G;
const AROUND = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
function mapOf(S) { // one for every shift, and one more for after the carts have rolled. Always for carts that stand still, so that it is the same whoever asks first
  const k = S.roll >= 0.5 ? 1 : 0, key = S.shift * 2 + k; let M = maps.get(key); if (M) return M; const carts = S.carts.map((c, i) => cartAt(S.shift, i, k)), Q = { shift: S.shift, carts };
  const free = new Uint8Array(NX * NZ), side = new Int8Array(NX * NZ); for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) free[i * NZ + j] = isFree(Q, X(i), Z(j), T.radius + 0.01) ? 1 : 0;
  let n = 0; for (let a = 0; a < free.length; a++) if (free[a] && !side[a]) { n++; const q = [a], own = [a]; side[a] = n; while (q.length) { const b = q.pop(), i = Math.floor(b / NZ), j = b % NZ; for (const [u, v] of AROUND.slice(0, 4)) { const x = i + u, z = j + v, k = x * NZ + z; if (x >= 0 && z >= 0 && x < NX && z < NZ && free[k] && !side[k]) { side[k] = n; q.push(k); own.push(k); } } } if (own.length < 60) for (const k of own) { free[k] = 0; side[k] = 0; } } // a hole where nobody fits is no floor
  M = { free, side, far: [], sides: [], pl: S.pl.map(q => { const o = q.cart >= 0 ? carts[q.cart] : 0; return { x: o ? o[0] : q.x, z: o ? o[1] + CART.slots[q.id.endsWith('b') ? 1 : 0] : q.z, hx: q.hx, hz: q.hz }; }) }; maps.set(key, M); return M;
}
const cell = (M, x, z) => { let i = Math.max(0, Math.min(NX - 1, Math.round((x - ROOM[0]) / G))), j = Math.max(0, Math.min(NZ - 1, Math.round((z - ROOM[1]) / G))); if (M.free[i * NZ + j]) return i * NZ + j; for (let r = 1; r < 8; r++) for (let u = -r; u <= r; u++) for (let v = -r; v <= r; v++) { const a = i + u, b = j + v; if (a >= 0 && b >= 0 && a < NX && b < NZ && M.free[a * NZ + b]) return a * NZ + b; } return i * NZ + j; };
function spread(M, from) { // from: [[cell, cost]]
  const D = new Float32Array(NX * NZ).fill(1e9); let q = []; for (const [a, c] of from) if (c < D[a]) { D[a] = c; q.push(a); }
  while (q.length) { const l = []; for (const a of q) { const i = Math.floor(a / NZ), j = a % NZ, d = D[a]; for (const [u, v, c] of AROUND) { const x = i + u, z = j + v, k = x * NZ + z; if (x < 0 || z < 0 || x >= NX || z >= NZ || !M.free[k]) continue; const e = d + c * G; if (e < D[k] - 1e-4) { D[k] = e; l.push(k); } } } q = l; } return D;
}
const gap = (q, x, z) => Math.hypot(Math.max(0, Math.abs(x - q.x) - q.hx), Math.max(0, Math.abs(z - q.z) - q.hz)); // to the edge of a place
function wayTo(M, s) { // the places to stand: near it, and nearer to it than to its neighbours
  if (M.far[s]) return M.far[s]; const q = M.pl[s], from = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const a = i * NZ + j; if (!M.free[a]) continue; const dx = Math.max(0, Math.abs(X(i) - q.x) - q.hx), dz = Math.max(0, Math.abs(Z(j) - q.z) - q.hz), d = Math.hypot(dx, dz); if (d < T.reach - 0.12 && !M.pl.some((p, k) => k !== s && gap(p, X(i), Z(j)) < d - 0.08)) from.push([a, d * 0.6 + Math.max(0, Math.min(Math.abs(X(i) - q.x) / (q.hx + 0.3), Math.abs(Z(j) - q.z) / (q.hz + 0.3)) - 0.25) * 0.5]); }
  M.sides[s] = new Set(from.map(([a]) => M.side[a])); return (M.far[s] = spread(M, from));
}
const distTo = (S, c, s) => { const M = mapOf(S), C = S.cooks[c]; if (s <= -2) { const q = S.floor.find(o => o.id === -2 - s); return q ? Math.hypot(q.x - C.x, q.z - C.z) * 1.2 : 1e9; } return wayTo(M, s)[cell(M, C.x, C.z)]; };
export const reaches = (S, c, s) => distTo(S, c, s) < 1e8;

// ---------------------------------------------------------------- what is worth doing. A list of { s, what, v, key }: v high is good
export function ideas(S, c, { ahead = 3, plan = false, throwing = false, claimed = new Set() } = {}) {
  const M = mapOf(S), C = S.cooks[c], h = C.hold, out = [], P = S.pl, N = P.length, my = M.side[cell(M, C.x, C.z)], can = s => s <= -2 ? reaches(S, c, s) : (wayTo(M, s), M.sides[s].has(my)), both = s => s >= 0 && (wayTo(M, s), M.sides[s].size > 1);
  const add = (s, what, v, key = what === 'work' ? 'w' + s : 's' + s, more) => { if (s === -1 || !claimed.has(key) || v > 95) out.push({ s, what, v: v - distTo(S, c, s) / T.speed * 5, key, ...more }); };
  const all = f => { const l = []; for (let i = 0; i < N; i++) if (f(P[i], S.st[i], i)) l.push(i); return l; }, nearest = l => { let b = 1e9, s = -1; for (const i of l) { const d = distTo(S, c, i); if (d < b && !claimed.has('p' + i)) { b = d; s = i; } } return b < 1e8 ? s : -1; };
  const open = q => (p, o) => p.kind === q && !o.it && !(o.f > 0), flat = all((p, o) => p.kind === 'counter' && !o.it && !(o.f > 0)), shared = flat.filter(both), boards = all(open('board')), pans = k => all((p, o) => HOT[p.kind] === k && !o.it && !(o.f > 0)), rack = all(p => p.kind === 'rack')[0], split = !all(p => p.kind !== 'x').every(can);
  const lay = (v = 30) => { const l = flat.filter(can), a = split ? l.filter(s => !both(s)) : l, s = nearest(a.length ? a : l); if (s >= 0) add(s, 'put', v, 'p' + s); else { const b = nearest(boards.filter(can)); if (b >= 0) add(b, 'put', v - 5, 'p' + b); } }, room = shared.length, urgent = f => S.cards.length > 0 && DISHES[S.cards[0].d].parts.includes(f), across = v => { const s = room > (h.k !== 'food' ? 0 : urgent(h.f) ? 1 : 2) ? nearest(shared.filter(can)) : -1; if (s >= 0) add(s, 'put', v, 'p' + s); else lay(5); }; // two places to hand over stay free for plates
  // everything that lies somewhere: { it, s, hand }
  const things = []; for (let i = 0; i < N; i++) if (S.st[i].it && !(S.st[i].f > 0)) things.push({ it: S.st[i].it, s: i, hand: -1 }); for (const q of S.floor) things.push({ it: q.it, s: -2 - q.id, hand: -1 }); S.cooks.forEach((K, k) => { if (K.hold) things.push({ it: K.hold, s: -1, hand: k }); }); for (const q of S.fly) things.push({ it: q.it, s: -1, hand: 9 });
  const plates = things.filter(q => q.it.k === 'plate'), foods = things.filter(q => q.it.k === 'food' && q.it.n >= 0), used = new Set(), done = q => q.it.n * 10 + (q.it.t || 0) * 5 + (q.s >= 0 && HOT[P[q.s].kind] ? 5 : 0) + (q.hand === c ? 1 : 0);
  // who needs what, card by card
  const need = S.cards.slice(0, ahead).map((card, i) => {
    const parts = DISHES[card.d].parts; let plate = null; for (const q of plates) if (!used.has(q) && q.it.in.length && q.it.in.every(f => parts.includes(f)) && (!plate || q.it.in.length > plate.it.in.length || q.it.in.length === plate.it.in.length && q.hand === c)) plate = q; if (plate) used.add(plate);
    return { i, d: card.d, plate, parts: parts.filter(f => !plate || !plate.it.in.includes(f)).map(f => { let b = null; for (const q of foods) if (!used.has(q) && q.it.f === f && (!b || done(q) > done(b))) b = q; if (b) used.add(b); return { f, q: b }; }) };
  });
  const ready = q => !!q && isReady(q.it), here = q => !!q && q.hand < 0 && q.s !== -1 && can(q.s), soon = q => { if (!q || q.s < 0 || !HOT[P[q.s].kind]) return 99; return isReady(q.it) ? 0 : cookTime(q.it) - S.st[q.s].h; }, danger = q => q.s >= 0 && P[q.s].kind !== 'steamer' && HOT[P[q.s].kind] && SHIFTS[S.shift].burns && isReady(q.it) ? Math.max(0, S.st[q.s].h - cookTime(q.it)) : 0;
  const burning = all((p, o) => o.f > 0), where = it => (nextOf(it) === 'cut' ? all(p => p.kind === 'board') : nextOf(it) ? all(p => HOT[p.kind] === nextOf(it)) : []);

  if (h) {
    if (h.k === 'spray') { const f = burning.filter(can); if (f.length) { const s = nearest(f); add(s, 'work', 200, 'fire'); } else if (burning.length && split) across(100); else { const hook = all(p => p.kind === 'hook').filter(can); if (hook.length) add(hook[0], 'put', 90); else across(40); } return out; }
    if (h.k === 'dirty') { const l = all(p => p.kind === 'sink'); if (l.some(can)) add(nearest(l), 'put', 60, 'k' + c); else across(60); return out; }
    if (h.k === 'food') {
      const nx = nextOf(h); if (isBurnt(h)) { const b = all(p => p.kind === 'bin').filter(can); if (b.length) add(b[0], 'bin', 60, 'k' + c); else across(50); return out; }
      if (nx) { const l = where(h), mine = l.filter(can), free = (nx === 'cut' ? boards : pans(nx)); if (!mine.length) { if (throwing && canThrow(h)) { const t = free.filter(s => P[s].x < -19.6 !== C.x < -19.6 && Math.hypot(P[s].x - C.x, P[s].z - C.z) < 7 && HOT[P[s].kind]); if (t.length) add(t[t.length - 1], 'toss', 1e3, 'p' + t[t.length - 1]); } across(60); return out; } const s = nearest(free.filter(can)); if (s >= 0) add(s, 'put', 70, 'p' + s); else lay(40); return out; }
      const want = need.filter(q => q.parts.some(p => p.f === h.f)); for (const q of want) if (q.plate && here(q.plate) && act(S, c, q.plate.s) === 'plate') add(q.plate.s, 'plate', 80 - q.i * 5);
      for (const q of plates) if (here(q) && !q.it.in.length && act(S, c, q.s) === 'plate') add(q.s, 'plate', 72); if (want.length && can(rack) && act(S, c, rack) === 'plate') add(rack, 'plate', 74); if (split && !can(rack)) across(35); else lay(30); if (!out.length && !want.length) { const b = all(p => p.kind === 'bin').filter(can); if (b.length) add(b[0], 'bin', 5, 'k' + c); } return out;
    }
    // a plate
    const mine = need.find(q => q.plate && q.plate.hand === c), todo = mine ? [mine] : h.in.length ? [] : need.filter(q => !q.plate && q.parts.some(p => (ready(p.q) || soon(p.q) < 2.5) && here(p.q)));
    if (mine && !mine.parts.length) { const l = all(p => p.kind === 'hatch').filter(can); if (l.length) add(l[0], 'serve', 100, 'k' + c); else across(100); return out; }
    for (const go of todo) { for (const p of go.parts) if (here(p.q)) { if (ready(p.q)) add(p.q.s, 'plate', 85 + danger(p.q) * 3, 'k' + p.q.s); else if (soon(p.q) < 2.5) add(p.q.s, 'plate', 60, 'k' + p.q.s); } if (out.length) return out; } // a dish a friend is busy with: the next one
    if (mine) { if (split && mine.parts.some(p => !here(p.q) && (p.q ? true : !P.some((q, s) => q.food === p.f && can(s))))) across(50); else lay(40); return out; }
    if (!h.in.length) { if (can(rack)) add(rack, 'put', 40); else across(40); } else lay(30); return out;
  }

  if (burning.length) { const l = things.filter(q => q.it.k === 'spray'); for (const q of l) if (here(q) && (burning.some(can) || q.s >= 0 && !both(q.s))) add(q.s, 'take', 150, 'fire'); }
  for (const q of things) if (isBurnt(q.it) && here(q)) add(q.s, 'take', q.s >= 0 && HOT[P[q.s].kind] ? 46 : 16);
  const hatch = all(p => p.kind === 'hatch').some(can), dry = !(S.st[rack].n > 0) && !plates.some(q => !q.it.in.length && here(q));
  for (const q of need) {
    const b = -q.i * 5; if (q.plate && !q.parts.length && here(q.plate)) { if (hatch) add(q.plate.s, 'take', 95 + b); else if (!both(q.plate.s) && room) add(q.plate.s, 'take', 70 + b); continue; }
    const now = q.parts.filter(p => ready(p.q) && here(p.q)), risk = now.reduce((a, p) => Math.max(a, danger(p.q)), 0);
    if (now.length || q.parts.some(p => here(p.q) && soon(p.q) < 1.2)) {
      const v = 66 + b + risk * 4 + (now.length === q.parts.length ? 8 : 0);
      if (q.plate) { if (here(q.plate)) add(q.plate.s, 'take', v + 6); } else { const l = plates.filter(e => !e.it.in.length && here(e)); if (l.length) add(l[0].s, 'take', v); if (can(rack) && S.st[rack].n > 0) add(rack, 'take', v, 'r' + q.i); }
    }
    for (const p of q.parts) {
      const e = p.q; if (!e) { const s = nearest(all(o => o.food === p.f)); if (s < 0 || !can(s)) continue; const it = { k: 'food', f: p.f, n: 0, t: 0 }, l = where(it), free = nextOf(it) === 'cut' ? boards : pans(nextOf(it)); if (l.some(can) ? free.some(can) : room > (urgent(p.f) ? 1 : 2)) add(s, 'take', 44 + b, 'c' + p.f + q.i); continue; }
      if (!here(e)) continue; const nx = nextOf(e.it); if (e.s >= 0 && HOT[P[e.s].kind]) continue;
      if (nx === 'cut' && e.s >= 0 && P[e.s].kind === 'board') { if (!S.cooks.some((K, k) => k !== c && K.busy && K.s === e.s)) add(e.s, 'work', 52 + b); continue; }
      const l = where(e.it); if (nx) { if (l.some(can)) { if ((nx === 'cut' ? boards : pans(nx)).some(can)) add(e.s, 'take', 56 + b); } else if (!both(e.s) && room > (urgent(e.it.f) ? 1 : 2)) add(e.s, 'take', 50 + b); } else if (split && room > (urgent(e.it.f) ? 1 : 2) && !both(e.s) && !can(rack) && !(q.plate && here(q.plate))) add(e.s, 'take', 38 + b); // ready by the knife alone: to the side of the plates
    }
  }
  for (const q of foods) if (here(q) && !used.has(q) && danger(q) > T.warn - 1.5) add(q.s, 'take', 48);
  for (const q of foods) if (here(q) && danger(q) > 2.5 && dry) add(q.s, 'take', 60);
  const back = all((p, o) => p.kind === 'back' && o.n > 0).concat(things.filter(q => q.it.k === 'dirty' && here(q)).map(q => q.s)), thirst = (S.st[rack].n > 1 ? 0 : S.st[rack].n === 1 ? 14 : 34); const sinks = all(p => p.kind === 'sink');
  for (const s of back) if (can(s) && (sinks.some(can) || !both(s) && room)) add(s, 'take', 22 + thirst + (split ? 8 : 0)); for (const s of sinks) if (can(s) && S.st[s].n > 0 && !S.cooks.some((K, k) => k !== c && K.busy && K.s === s)) add(s, 'work', 24 + thirst);
  for (const q of need) for (const p of q.parts) if (here(p.q) && soon(p.q) > 0 && soon(p.q) < 4) add(p.q.s, 'wait', 8 - q.i);
  if (split && room < 3) for (const q of foods) if (here(q) && both(q.s)) { const l = where(q.it); if (l.length ? l.some(can) : can(rack)) add(q.s, 'take', 36); } if (split && room < 3 && can(rack)) for (const q of plates) if (here(q) && both(q.s) && !need.some(e => e.plate === q && !e.parts.length)) add(q.s, 'take', 34); // the table is full: make room
  if (plan && !split) for (const d in SHIFTS[S.shift].dishes) for (const f of DISHES[d].parts) if (FOODS[f].steps[0] === 'cut' && !foods.some(q => q.it.f === f && !used.has(q)) && boards.some(can) && flat.length > 4) { const s = nearest(all(o => o.food === f)); if (s >= 0 && can(s)) add(s, 'take', 16, 'c' + f); }
  if (plan) for (const q of foods) if (here(q) && !used.has(q) && q.s >= 0 && P[q.s].kind === 'board' && nextOf(q.it) === 'cut') add(q.s, 'work', 15); else if (here(q) && !used.has(q) && q.s >= 0 && P[q.s].kind === 'board' && flat.length > 4) add(q.s, 'take', 14);
  if (!out.length || S.cards.length && !out.some(q => q.what !== 'wait') && flat.length < 3) for (const q of foods) if (here(q) && !used.has(q) && q.s >= 0 && !HOT[P[q.s].kind]) add(q.s, 'take', 2);
  return out;
}
const best = l => { let b = null; for (const q of l) if (!b || q.v > b.v + 1e-9) b = q; return b; };
export function nextStep(S, c) { if (S.ph !== 'play') return null; const C = S.cooks[c]; if (C.busy && C.s >= 0) return { s: C.s, what: 'work' }; const q = best(ideas(S, c, { ahead: 2 })); return q ? { s: q.s, what: q.what } : null; }

// ---------------------------------------------------------------- the cook
export function createBot({ skill = 'okay', seed = 1, talk = null } = {}) {
  const K = SKILLS[skill], mind = new Map(); let a = (seed * 2654435761) >>> 0; const R = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const claims = c => { const l = new Set(); if (talk && K.talk) for (const [k, key] of talk) if (k !== c) l.add(key); return l; }, think = c => { let m = mind.get(c); if (!m) mind.set(c, m = { goal: null, wait: 0, look: 0, stuck: 0, x: 0, z: 0, hop: 0 }); return m; };
  const decide = (S, c, m) => { const l = ideas(S, c, { ahead: Math.max(K.ahead, S.people), plan: K.plan, throwing: K.toss, claimed: claims(c) }); let g = best(l); if (g && l.length > 1 && R() < K.wrong) g = l[Math.floor(R() * l.length)]; const old = m.goal && l.find(q => q.key === m.goal.key && q.what === m.goal.what); if (old && g && old.v > g.v - 6) g = old; m.goal = g; if (talk) { if (g) talk.set(c, g.key); else talk.delete(c); } return g; };
  return (S, p) => {
    const o = { mx: 0, mz: 0, take: 0, work: 0, dash: 0, toss: 0, aim: 0, swap: 0 }; if (S.ph !== 'play') return o; let c = S.at[p], C = S.cooks[c]; if (!C || C.by !== p) return o; const m = think(c);
    // two cooks: the one who chops goes on, you help with the other
    if (m.wait > 0) { m.wait--; return o; }
    if (S.cooks.some((q, k) => k !== c && q.by === p) && S.t % 5 === 0) {
      const k = S.cooks.findIndex((q, i) => i !== c && q.by === p), W = S.cooks[k], other = W.busy ? null : best(ideas(S, k, { ahead: Math.max(K.ahead, S.people), plan: K.plan, throwing: K.toss, claimed: claims(k) })), mine = C.busy ? null : m.goal || decide(S, c, m), idle = !mine || mine.what === 'wait';
      if (other && other.what !== 'wait' && (C.busy ? C.hold === null && other.v > 5 : idle || other.v > mine.v + 25) && R() < K.swap) { o.swap = 1; if (talk) talk.delete(c); m.goal = null; think(k).wait = Math.round((K.react * 0.6 + 0.1) * HZ); return o; }
    }
    if (C.busy) { if (C.hold === null) m.goal = null; m.look = 0; return o; }
    if (--m.look <= 0 || !m.goal) { decide(S, c, m); m.look = 8; } const g = m.goal; if (!g) return o;
    const rest = () => { m.wait = Math.round((K.react * (0.7 + R() * 0.6) + (R() < K.lost ? 2.5 : 0)) * HZ); m.goal = null; if (talk) talk.delete(c); };
    if (g.what === 'toss') { const q = S.pl[g.s], d = Math.hypot(q.x - C.x, q.z - C.z), w = Math.atan2(q.x - C.x, q.z - C.z); if (d < T.throwFar - 0.05) { o.aim = 1; if (Math.abs(wrap(w - C.yaw)) < 0.1 && aimed(S, c).s === g.s) { o.toss = 1; rest(); } else { o.mx = Math.sin(w); o.mz = Math.cos(w); } if (++m.stuck > 30) { m.stuck = 0; o.toss = 1; rest(); } return o; } return steer(S, c, 't', q.x, q.z, o, m); }
    const lit = C.s === g.s || g.what === 'work' && g.key === 'fire' && S.pl[g.s] && Math.hypot(S.pl[g.s].x - C.x, S.pl[g.s].z - C.z) < T.sprayFar;
    if (lit) { if (g.what === 'work') { if (jobAt(S, c, g.s)) { o.work = 1; rest(); m.wait = 2; } else m.goal = null; return o; } if (g.what === 'wait') return o; const w = act(S, c, g.s); if (w === g.what) { o.take = 1; rest(); return o; } if (w || !HOT[S.pl[g.s]?.kind]) m.goal = null; return o; }
    return steer(S, c, g.s, 0, 0, o, m);
  };
  function steer(S, c, s, tx, tz, o, m) {
    const C = S.cooks[c], M = mapOf(S); let x, z, far = 0;
    if (s === 't') { x = tx; z = tz; } else if (s <= -2) { const q = S.floor.find(e => e.id === -2 - s); if (!q) { m.goal = null; return o; } x = q.x; z = q.z; } else {
      const D = wayTo(M, s); let a = cell(M, C.x, C.z); far = D[a]; let k = 0; for (; k < 9; k++) { let b = a, d = D[a]; const i = Math.floor(a / NZ), j = a % NZ; for (const [u, v] of AROUND) { const n = (i + u) * NZ + j + v; if (i + u >= 0 && j + v >= 0 && i + u < NX && j + v < NZ && D[n] < d - 1e-5) { d = D[n]; b = n; } } if (b === a || k > 2 && !line(M, C.x, C.z, X(Math.floor(b / NZ)), Z(b % NZ))) break; a = b; }
      if (k === 0) { x = S.pl[s].x; z = S.pl[s].z; } else { x = X(Math.floor(a / NZ)); z = Z(a % NZ); }
    }
    const still = Math.hypot(C.x - m.x, C.z - m.z) < 0.02; m.x = C.x; m.z = C.z; m.stuck = still ? m.stuck + 1 : 0;
    if (s >= 0 && m.stuck < 25) { const q = S.pl[s], e = gap(q, C.x, C.z); if (e < 0.5 && (Math.abs(q.x - C.x) < q.hx + 0.05 || Math.abs(q.z - C.z) < q.hz + 0.05) || m.stuck > 3 && e < T.reach) { x = q.x; z = q.z; } } // near enough: only look at it
    const dx = x - C.x, dz = z - C.z, d = Math.hypot(dx, dz) || 1; let sx = dx / d, sz = dz / d; if (m.stuck > 24) { const t = m.stuck > 42 ? -1 : 1; [sx, sz] = [sz * t * 0.9 + sx * 0.3, -sx * t * 0.9 + sz * 0.3]; if (m.stuck > 60) { m.stuck = 0; m.goal = null; } }
    o.mx = sx * K.speed; o.mz = sz * K.speed; if (K.dash && far > 2.2 && C.rest <= 0 && C.dash <= 0 && R() < K.dash * 0.3) o.dash = 1; return o;
  }
}
const line = (M, x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (G * 0.7)); for (let i = 1; i <= n; i++) { const k = Math.round((x0 + (x1 - x0) * i / n - ROOM[0]) / G) * NZ + Math.round((z0 + (z1 - z0) * i / n - ROOM[1]) / G); if (!M.free[k]) return false; } return true; };
