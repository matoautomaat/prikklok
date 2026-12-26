// WOK TOGETHER: cooking with friends. There is no game server: one phone leads and runs the real rules, the others run the same rules for themselves and are put right.
// Only the door that the small games already have: { me, list(), send(m), hear(f) } (friends.js), one kind of word: { k: 'q', id, d }  id: the table, 8 letters; d: a text, the JSON of a list.
// Everything that comes in was written by a stranger: every number is checked, what is not right is dropped. Who says something is known from the door, never from the word.
//   const N = createNet({ door, now, me, on })
//   N.open(shift)  N.ask(id)  N.set(shift)  N.start()        the one who invites       N.join(tableId)  N.ready(on)        the guest       N.leave()  N.update(dt)  N.dispose()
//   N.table  null or { id, host, mine, shift, people: [{ id, name, ready, away }], state: 'join' | 'open' | 'play' }       N.tables  [{ id, shift, host, name, n }] tables that wait now
//   on: asked(who, shift, tableId)  lobby(table | null, 'closed' | 'gone', name)  no(who, 'no' | 'busy')  go({ shift, seed, people, seat, at, names })  left(name)  lead(isMe)
//   const G = N.play(S)  -> { S, seat, leads, step(input) -> events, drawn(c) -> { x, z, yaw, vx, vz } }     read G.S again after every step. Without a table it simply plays alone
// The words: ['ask',V,shift,to] ['open',V,shift,[ids],[ready]] ['in',V] ['no'] ['busy'] ['ready',0|1] ['out'] ['go',V,shift,seed,at,[ids]]
//   ['p',e,have,tick,flags,[places],[presses]]  a follower: where I walked, and every press the leader has not confirmed yet
//   ['s',e,base,id,tick,[confirmed],...parts]   the leader: what changed since the whole picture number `base` that everybody has; base 0: this is a whole picture
import { VERSION, T, HZ, ROOM, FOOD_IDS, FOODS, DISH_IDS, SHIFTS, PEOPLE, stationsOf, cartAt } from './plan.js';
import { create, step as rule, strike, target, act, jobAt, aimed, canThrow, placeCarts, wrap, HOT, STATS, FLOOR_MOST, outOf } from './rules.js';

export const MOST = 1600, EACH = 20, FULL = 3000, SILENT = 3500, GONE = 6000, LIFE = 1000, AWAY = 12000, BEHIND = 60; // signs in one word; ms: between two words = EACH * people * people; whole pictures; the leader is silent; somebody is gone; a sign of life; how long a seat at the table is kept for a guest who is not on the line; steps that an old leader is behind when he has slept
export const pace = n => Math.max(125, EACH * n * n);
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, list = (v, n) => Array.isArray(v) && v.length <= n, person = v => typeof v === 'string' && /^[a-z0-9]{4,16}$/.test(v), R100 = v => Math.round(v * 100) || 0, X0 = R100(ROOM[0]) - 50, X1 = R100(ROOM[2]) + 50, Z0 = R100(ROOM[1]) - 50, Z1 = R100(ROOM[3]) + 50, TICKS = 1e5;
const place = (x, z, y) => int(x, X0, X1) && int(z, Z0, Z1) && int(y, -400, 400);
export function open(d) { if (typeof d !== 'string' || d.length < 2 || d.length > MOST) return null; let a; try { a = JSON.parse(d); } catch { return null; } return Array.isArray(a) && a.length && a.length < 24 && typeof a[0] === 'string' ? a : null; }

// ---------------------------------------------------------------- a thing as one number
export function code(it) { if (!it) return 0; if (it.k === 'food') return 1e6 + FOOD_IDS.indexOf(it.f) * 1e4 + (it.n + 1) * 1e3 + Math.round(it.t * 100); if (it.k === 'plate') { let m = 0; for (const f of it.in) m += 2 ** FOOD_IDS.indexOf(f); return 2e6 + m; } return it.k === 'dirty' ? 3e6 + it.n : 4e6; }
export function thing(c) { // -> the thing, null for nothing, undefined when it is not right
  if (c === 0) return null; if (!int(c, 1e6, 4e6)) return undefined; const k = Math.floor(c / 1e6), r = c % 1e6;
  if (k === 1) { const f = FOOD_IDS[Math.floor(r / 1e4)], n = Math.floor(r % 1e4 / 1e3) - 1, t = r % 1e3; return f && n <= FOODS[f].steps.length && t <= 100 ? { k: 'food', f, n, t: t / 100 } : undefined; }
  if (k === 2) { if (r >= 2 ** FOOD_IDS.length) return undefined; const l = FOOD_IDS.filter((_, i) => r >> i & 1); return l.length <= 3 ? { k: 'plate', in: l } : undefined; }
  if (k === 3) return int(r, 1, 9) ? { k: 'dirty', n: r } : undefined; return r === 0 ? { k: 'spray' } : undefined;
}

// ---------------------------------------------------------------- the whole round as short lists. What runs by itself is sent as the moment it began or ends, so it does not change
const trim = l => { while (l.length && !l[l.length - 1]) l.pop(); return l; }, PH = ['count', 'play', 'over'];
const runs = (S, i) => { const o = S.st[i], q = S.pl[i]; if (!HOT[q.kind] || !o.it || o.it.k !== 'food' || o.f > 0) return false; const t = FOODS[o.it.f].time; return o.h < (q.kind === 'steamer' || !SHIFTS[S.shift].burns ? t : t + T.fire); };
export const PARTS = ['head', 'st', 'cooks', 'n', 'at', 'floor', 'fly', 'cards', 'back', 'luck'];
export function parts(S) {
  const t = S.t; return {
    head: [PH.indexOf(S.ph), t + S.left, S.next > 0 ? t + S.next : 0, S.pts, S.tips, S.combo, S.served, S.missed, S.burnt, S.ids, S.dealt],
    st: S.st.map((o, i) => trim([code(o.it), o.h ? (runs(S, i) ? Math.max(1, t - Math.round(o.h * HZ)) : -R100(o.h)) : 0, Math.ceil(o.f * 100), o.n, Math.round(Math.max(0, o.b) * 10)])),
    cooks: S.cooks.map(C => [C.by, R100(C.x), R100(C.z), R100(C.yaw), code(C.hold), C.busy, C.s]), n: S.cooks.map(C => STATS.map(k => C.n[k])), at: S.at.slice(),
    floor: S.floor.map(q => [q.id, code(q.it), R100(q.x), R100(q.z)]), fly: S.fly.map(q => [q.id, code(q.it), R100(q.x0), R100(q.z0), R100(q.x1), R100(q.z1), t - Math.round(q.k * q.T * HZ), R100(q.T), q.s, q.c, q.by]),
    cards: S.cards.map(q => [q.id, DISH_IDS.indexOf(q.d), t + q.left, q.wait]), back: S.back.map(b => t + b), luck: [S.rng, ...S.bag.map(d => DISH_IDS.indexOf(d))],
  };
}
const EVERY = { st: 1, cooks: 1, n: 1 }; // lists with one entry for each place or cook: only the changed ones are sent, with their number in front
export function change(P, B) { // P against B; B null: everything
  return PARTS.map(k => { if (!EVERY[k]) return B && JSON.stringify(P[k]) === JSON.stringify(B[k]) ? 0 : P[k]; const l = []; P[k].forEach((q, i) => { if (B ? JSON.stringify(q) !== JSON.stringify(B[k][i]) : q.length) l.push([i, ...q]); }); return l.length ? l : 0; });
}
const nums = (a, rule) => list(a, rule.length) && a.length === rule.length && rule.every(([lo, hi], i) => int(a[i], lo, hi)), at0 = [0, TICKS];
const RULE = { head: [[0, 2], at0, at0, [0, 1e5], [0, 1e5], [1, 4], [0, 999], [0, 999], [0, 9999], [1, 1e6], [0, 999]], floor: [[1, 1e6], [0, 4e6], [X0, X1], [Z0, Z1]], fly: [[1, 1e6], [0, 4e6], [X0, X1], [Z0, Z1], [X0, X1], [Z0, Z1], [-100, TICKS], [1, 300], [-1, 60], [-1, PEOPLE - 1], [0, PEOPLE - 1]], cards: [[1, 1e6], [0, DISH_IDS.length - 1], at0, [1, 9999]] };
export function accept(l, B, shift, cooks, people) { // the changed parts, checked and laid over B -> a whole picture or null
  const places = stationsOf(shift).length; if (!list(l, PARTS.length) || l.length !== PARTS.length) return null; const P = {};
  for (let i = 0; i < PARTS.length; i++) {
    const k = PARTS[i], v = l[i], size = k === 'st' ? places : cooks;
    if (EVERY[k]) {
      if (v !== 0 && !list(v, size)) return null; P[k] = B ? B[k].slice() : Array.from({ length: size }, () => []);
      for (const q of v || []) { if (!list(q, 9) || !int(q[0], 0, size - 1)) return null; const r = q.slice(1); if (k === 'st' ? !(r.length < 6 && r.every(Number.isInteger) && (!r[0] || thing(r[0]) !== undefined) && int(r[1] || 0, -9999, TICKS) && int(r[2] || 0, 0, 100) && int(r[3] || 0, 0, 9) && int(r[4] || 0, 0, 100)) : k === 'n' ? !nums(r, STATS.map(() => [0, 999])) : !(nums(r, [[0, people - 1], [X0, X1], [Z0, Z1], [-400, 400], [0, 4e6], [0, 1], [-1e6, places - 1]]) && thing(r[4]) !== undefined)) return null; P[k][q[0]] = r; }
      if (k !== 'st' && P[k].some(q => !q.length)) return null; continue;
    }
    if (v === 0) { if (!B) return null; P[k] = B[k]; continue; }
    if (k === 'head') { if (!nums(v, RULE.head)) return null; } else if (k === 'at') { if (!nums(v, Array.from({ length: people }, () => [0, cooks - 1]))) return null; } else if (k === 'back') { if (!list(v, 9) || !v.every(q => int(q, 0, TICKS))) return null; } else if (k === 'luck') { if (!list(v, 30) || !int(v[0], 0, 4294967295) || !v.slice(1).every(q => int(q, 0, DISH_IDS.length - 1) && SHIFTS[shift].dishes[DISH_IDS[q]])) return null; }
    else if (!list(v, k === 'cards' ? 5 : FLOOR_MOST + 2) || !v.every(q => nums(q, RULE[k]) && (k === 'cards' || thing(q[1])) && !(k === 'fly' && (q[8] >= places || q[9] >= cooks || q[10] >= cooks)))) return null; P[k] = v;
  }
  return P;
}
export function round(P, tick, S0) { // a whole picture -> the state at that moment. S0: only for what never changes
  const S = { ...S0, t: tick, ev: [], roll: S0.roll, pl: S0.pl.map(q => ({ ...q })), carts: S0.carts.map(q => q.slice()) }, h = P.head;
  [S.ph, S.left, S.next, S.pts, S.tips, S.combo, S.served, S.missed, S.burnt, S.ids, S.dealt] = [PH[h[0]], Math.min(SHIFTS[S.shift].long * HZ, Math.max(0, h[1] - tick)), h[2] ? Math.max(0, h[2] - tick) : 0, ...h.slice(3)]; if (S.ph === 'count') S.left = SHIFTS[S.shift].long * HZ; if (S.ph === 'over') S.left = 0; placeCarts(S);
  S.st = P.st.map((q, i) => { const it = thing(q[0] || 0) || null, o = { it, h: 0, f: (q[2] || 0) / 100, n: q[3] || 0, b: (q[4] || 0) / 10 }, v = q[1] || 0; if (v < 0) o.h = -v / 100; else if (v > 0) { o.h = Math.max(0, tick - v) / HZ; if (it && it.k === 'food') o.h = Math.min(o.h, FOODS[it.f].time + (S.pl[i].kind === 'steamer' ? 0 : T.fire + 1)); } return o; });
  S.cooks = P.cooks.map((q, c) => { const n = {}; STATS.forEach((k, i) => { n[k] = P.n[c][i]; }); return { by: q[0], x: q[1] / 100, z: q[2] / 100, vx: 0, vz: 0, yaw: q[3] / 100, dash: 0, rest: 0, hold: thing(q[4]), busy: q[5], s: q[6], still: -1, n }; }); S.at = P.at.slice();
  S.floor = P.floor.map(q => ({ id: q[0], it: thing(q[1]), x: q[2] / 100, z: q[3] / 100 })); S.fly = P.fly.map(q => ({ id: q[0], it: thing(q[1]), x0: q[2] / 100, z0: q[3] / 100, x1: q[4] / 100, z1: q[5] / 100, k: Math.min(1, Math.max(0, tick - q[6]) / HZ / (q[7] / 100)), T: q[7] / 100, s: q[8], c: q[9], by: q[10] }));
  S.cards = P.cards.map(q => ({ id: q[0], d: DISH_IDS[q[1]], left: Math.max(1, Math.min(q[3], q[2] - tick)), wait: q[3] })); S.back = P.back.map(b => Math.max(1, b - tick)); S.rng = P.luck[0]; S.bag = P.luck.slice(1).map(i => DISH_IDS[i]); return S;
}

// ---------------------------------------------------------------- what others did: the difference between what I thought and what is so
export function news(A, B, me) {
  const ev = [], mine = c => A.at[me] === c && B.at[me] === c; if (A.ph !== B.ph) ev.push({ e: B.ph === 'play' ? 'go' : 'over' });
  for (const q of B.cards) if (!A.cards.some(o => o.id === q.id)) ev.push({ e: 'card', id: q.id, d: q.d });
  let served = B.served - A.served, missed = B.missed - A.missed; for (const q of A.cards) if (!B.cards.some(o => o.id === q.id)) {
    if (served > 0) { served--; const c = B.cooks.findIndex((C, i) => C.n.served > A.cooks[i].n.served), pay = B.tips - A.tips, first = A.cards[0].id === q.id, s = B.pl.findIndex(o => o.kind === 'hatch'); ev.push({ e: 'serve', c: Math.max(0, c), s, id: q.id, d: q.d, pay: B.pts - A.pts - pay > 0 ? B.pts - A.pts - pay : 0, tip: Math.max(0, pay), combo: A.combo, first }); } else if (missed > 0) { missed--; ev.push({ e: 'missed', id: q.id, d: q.d }); }
  }
  for (let i = 0; i < B.st.length; i++) {
    const a = A.st[i], b = B.st[i], f = b.it && b.it.f ? { f: b.it.f } : {}; if (b.f > 0 && !(a.f > 0)) ev.push({ e: 'fire', s: i }); else if (a.f > 0 && !(b.f > 0)) ev.push({ e: 'out', s: i, c: -1 });
    if (B.pl[i].kind === 'back' && b.n > a.n) ev.push({ e: 'back', s: i, n: b.n }); if (a.it && b.it && a.it.f && a.it.f === b.it.f) { if (b.it.n === -1 && a.it.n !== -1) ev.push({ e: 'burnt', s: i, ...f }); else if (b.it.n > a.it.n) ev.push({ e: HOT[B.pl[i].kind] ? 'ready' : 'cutDone', s: i, c: -1, ...f }); } else if (!a.it && b.it && b.it.f && HOT[B.pl[i].kind]) ev.push({ e: 'cook', s: i, ...f });
  }
  B.cooks.forEach((C, c) => { const O = A.cooks[c]; if (mine(c)) return; const a = O.hold, b = C.hold, s = C.s, f = (b || a) && (b || a).f ? { f: (b || a).f } : {}; if (!a && b) ev.push(C.n.caught > O.n.caught ? { e: 'caught', c, ...f } : { e: 'take', c, s, ...f }); else if (a && !b && C.n.served === O.n.served) { if (C.n.threw === O.n.threw) ev.push({ e: 'put', c, s, ...f }); } else if (a && b && b.k === 'plate' && (a.k !== 'plate' || b.in.length > a.in.length)) ev.push({ e: 'plated', c, s, f: b.in[b.in.length - 1] }); if (C.busy && !O.busy && b === null && s >= 0 && B.pl[s].kind === 'board') ev.push({ e: 'cutStart', c, s }); if (C.n.washed > O.n.washed) ev.push({ e: 'washDone', c, s: B.pl.findIndex(q => q.kind === 'sink'), n: 0 }); });
  for (const q of B.fly) if (!A.fly.some(o => o.id === q.id) && !mine(q.by)) ev.push({ e: 'throw', c: q.by, id: q.id, s: q.s, to: q.c }); for (const q of B.floor) if (!A.floor.some(o => o.id === q.id) && A.fly.length > B.fly.length) ev.push({ e: 'landed', s: -1, x: q.x, z: q.z });
  return ev;
}

// ---------------------------------------------------------------- the way of a friend: a bit behind, so there is always a next place to go to
export function createTrail() {
  const L = []; let off = null, late = 200, played = null, stamp = 0;
  return {
    get empty() { return !L.length; },
    add(l, now, period) { // l: [{ t (steps), x, z, yaw }] old to new
      if (L.length && l.length && l[l.length - 1].t < L[L.length - 1].t - 12) { L.length = 0; off = played = null; } // somebody else leads now and his clock is behind: begin afresh, else he would stand still until it has caught up
      const last = L.length ? L[L.length - 1].t : -1; for (const q of l) if (!L.length || q.t > L[L.length - 1].t) L.push(q); while (L.length > 40) L.shift(); const t = L[L.length - 1].t; if (t === last) return;
      const o = now - t * 1000 / HZ; off = off === null || o < off || o > off + 3000 ? o : off + (o - off) * 0.02; const want = Math.min(900, period * 1.2 + Math.min(200, Math.max(0, o - off) * 0.6)); late += (want - late) * (want > late ? 0.5 : 0.1);
    },
    at(now) {
      if (!L.length) return null; const goal = (now - off - late) * HZ / 1000, dt = (now - stamp) * HZ / 1000; let t = goal, i; if (played !== null && dt >= 0 && dt <= 20) { const behind = goal - played; t = Math.max(played + dt * 0.8, Math.min(played + dt * (behind > 12 ? 1.7 : behind > 5 ? 1.35 : 1.15), goal)); }
      for (i = 0; i + 1 < L.length; i++) if (L[i + 1].t > t && L[i].t <= t && t < goal && Math.hypot(L[i + 1].x - L[i].x, L[i + 1].z - L[i].z) < 0.03) t = Math.min(goal, L[i + 1].t); // while he stood still there is nothing to miss
      t = Math.min(t, L[L.length - 1].t + 3); played = t; stamp = now; // never back, never a jump
      i = L.length - 1; while (i > 0 && L[i].t > t) i--; const a = L[i], b = L[i + 1]; if (!b || t <= a.t) { const p = L[i - 1]; if (b || !p || t <= a.t || a.t - p.t > 8) return { x: a.x, z: a.z, yaw: a.yaw, vx: 0, vz: 0 }; const e = Math.min(t - a.t, 3), n = a.t - p.t, g = t - a.t > 3 ? 0 : 1; return { x: a.x + (a.x - p.x) / n * e, z: a.z + (a.z - p.z) / n * e, yaw: a.yaw, vx: (a.x - p.x) / n * HZ * g, vz: (a.z - p.z) / n * HZ * g }; } // nothing newer: a small step on, then stand
      const u = (t - a.t) / (b.t - a.t), d = b.t - a.t, dx = b.x - a.x, dz = b.z - a.z; if (Math.hypot(dx, dz) > d * 0.7 + 0.8) return { x: b.x, z: b.z, yaw: b.yaw, vx: 0, vz: 0 }; return { x: a.x + dx * u, z: a.z + dz * u, yaw: wrap(a.yaw + wrap(b.yaw - a.yaw) * u), vx: dx / d * HZ, vz: dz / d * HZ };
    },
  };
}

const DO = ['take', 'work', 'toss'], WANT = ['', 'take', 'put', 'plate', 'serve', 'bin'];
export function createNet({ door, now, me = door.me, on = {}, random = Math.random }) {
  let table = null, game = null, host = null, wait = null, credit = 3, clock = now(), beat = now(), sent = 0, gone = false; const tables = new Map(), asks = new Map(), mine_ = new Map(), stray = new Map(), miss = new Map(); // asks: who asked me, mine_: whom I asked, miss: since when a guest is not on the line
  const fresh = () => Array.from({ length: 8 }, () => String.fromCharCode(97 + Math.floor(random() * 26))).join(''), nameOf = id => (id === me ? '' : door.list().find(p => p.id === id)?.name || ''), many = () => Math.max(door.list().length + 1, game ? game.ids.length : 2);
  // all together at most 50 words a second, everybody who hears one counted: a small purse that fills up slowly. A press may borrow from it
  function purse() { const t = now(), d = t - clock; clock = t; if (d > 0) credit = Math.min(1.5, credit + d / pace(many())); return credit; }
  function say(a, id = table?.id, borrow = false) { if (!id) return false; const d = JSON.stringify(a); if (d.length > MOST) return false; purse(); if (borrow && credit < -3) return false; if (!door.send({ k: 'q', id, d })) return false; credit--; sent = now(); return true; }
  const view = () => table && ({ id: table.id, host: table.host, mine: table.host === me, shift: table.shift, state: table.state, people: table.ids.map(i => ({ id: i, name: nameOf(i), ready: !!table.ready[i], away: miss.has(i) })) }), tell = () => on.lobby?.(view());

  // ------------------------------------------------ the table
  const board = () => { if (host) { host.at = now(); say(['open', VERSION, table.shift, table.ids, table.ids.map(i => (table.ready[i] ? 1 : 0))]); } };
  function begin(shift, seed, at, ids) { const names = ids.map(nameOf); table.state = 'play'; table.ids = ids; table.shift = shift; const seat = ids.indexOf(me); game = makeGame(ids, names, seat, shift, seed); on.go?.({ shift, seed, people: ids.length, seat, at, names }); }
  function lobby(P, id, a) {
    const k = a[0], t = now();
    if (k === 'ask') { if (a.length !== 4 || a[1] !== VERSION || !int(a[2], 0, SHIFTS.length - 1) || a[3] !== me || table?.id === id || t - (asks.get(P.id)?.t ?? -1e9) < 4000) return; asks.set(P.id, { t, id });
      if (table && (table.state === 'play' || !host || table.ids.length > 1)) { if (!game || game.S?.ph !== 'over') say(['busy'], id); return; } if (!host) { on.asked?.({ id: P.id, name: P.name }, a[2], id); return; }
      // I sit alone at a table of my own, waiting for somebody just like him: I go to him. When we asked each other the lowest name stays, and asks once more in case his ear missed it
      const both = t - (mine_.get(P.id) ?? -1e9) < 60000; if (both && me < P.id) { say(['ask', VERSION, table.shift, P.id]); return; } tables.set(id, { id, shift: a[2], host: P.id, name: P.name, n: 1, till: t + 6000 }); sit(id, both); return; }
    if (k === 'open') {
      if (a.length !== 5 || a[1] !== VERSION || !int(a[2], 0, SHIFTS.length - 1) || !list(a[3], PEOPLE) || !a[3].length || !a[3].every(person) || new Set(a[3]).size !== a[3].length || a[3][0] !== P.id || !list(a[4], PEOPLE) || a[4].length !== a[3].length || !a[4].every(q => int(q, 0, 1))) return;
      if (tables.size > 12 && !tables.has(id)) return; tables.set(id, { id, shift: a[2], host: P.id, name: P.name, n: a[3].length, till: t + 6000 }); if (table?.id !== id && a[3].includes(me) && t - (stray.get(id) ?? -1e9) > 1500) { stray.set(id, t); say(['out'], id); } // he thinks I still sit there
      if (!table || table.id !== id || table.host === me || table.state === 'play' || table.host && table.host !== P.id) return;
      if (table.state === 'open' && !a[3].includes(me)) { wait.miss ||= t; wait.seen = t; if (t - wait.miss > AWAY || a[3].length >= PEOPLE) shut('gone'); else if (t - wait.said > 900) { wait.said = t; say(['in', VERSION]); } return; } const old = JSON.stringify(view()); table.host = P.id; table.shift = a[2]; table.ids = a[3].slice(); table.ready = Object.fromEntries(a[3].map((q, i) => [q, a[4][i]])); wait.seen = t; if (a[3].includes(me)) { wait.miss = 0; table.state = 'open'; if (!!table.ready[me] !== wait.ready && t - wait.said > 900) { wait.said = t; say(['ready', wait.ready ? 1 : 0]); } } if (JSON.stringify(view()) !== old) tell(); return;
    }
    if (k === 'go') { if (!table || table.id !== id || table.host !== P.id || table.host === me || table.state === 'play' || a.length !== 6 || a[1] !== VERSION || !int(a[2], 0, SHIFTS.length - 1) || !int(a[3], 0, 4294967295) || !Number.isFinite(a[4]) || !list(a[5], PEOPLE) || a[5].length < 2 || !a[5].every(person) || new Set(a[5]).size !== a[5].length || a[5][0] !== P.id || !a[5].includes(me)) return; wait = null; begin(a[2], a[3], Math.max(t, Math.min(t + 1500, a[4])), a[5].slice()); return; } // two clocks are never quite the same
    if (k === 'out' && tables.get(id)?.host === P.id) tables.delete(id); if (k === 'out' && table && !host && table.id === id && table.host === P.id && table.state !== 'play') { shut('closed'); return; }
    if (!host || table.id !== id || table.state === 'play') return; const has = table.ids.includes(P.id);
    if (k === 'in' && a[1] === VERSION) { if (!has && table.ids.length < PEOPLE) { table.ids.push(P.id); table.ready[P.id] = 0; tell(); } if (t - host.at > 300) board(); } else if (k === 'ready' && has && int(a[1], 0, 1)) { if (table.ready[P.id] !== a[1]) { table.ready[P.id] = a[1]; tell(); if (t - host.at > 200) board(); } } else if ((k === 'out' || k === 'no') && has) { table.ids = table.ids.filter(q => q !== P.id); delete table.ready[P.id]; miss.delete(P.id); tell(); board(); } else if (k === 'no' || k === 'busy') on.no?.({ id: P.id, name: P.name }, k);
  }
  function shut(why) { const n = table?.host ? nameOf(table.host) || tables.get(table.id)?.name || '' : ''; table = wait = null; on.lobby?.(null, why, n); }
  function sit(id, ready) { api.join(id); if (ready) api.ready(true); }
  const stop = door.hear((P, m) => {
    if (gone || !m || m.k !== 'q' || !P || !person(P.id) || P.id === me || typeof m.id !== 'string' || !/^[a-z]{8}$/.test(m.id)) return; const a = open(m.d); if (!a) return;
    if (game && table && m.id === table.id && (a[0] === 'p' || a[0] === 's' || a[0] === 'out')) { const seat = game.ids.indexOf(P.id); if (seat >= 0) game.word(seat, a); return; } lobby(P, m.id, a);
  });

  // ------------------------------------------------ the round
  function makeGame(ids, names, seat, shift, seed) {
    const n = ids.length, heard = ids.map(() => now()), out = ids.map(() => false), away = ids.map(() => false), trails = [], fulls = new Map(), have = ids.map(() => []), queue = ids.map(() => []), ack = ids.map(() => 0), pulse = ids.map(() => ({ go: 0, run: 0 })); let S = null, epoch = 0, lead = 0, seen = now(), past = [], open = [], nr = 0, went = false, ran = false, goneTick = 0, whole = 0, lastFull = -1e9, urgent = false, extra = [], gap = [], places = [], ends = 0, started = false, repeat = null, stale = false, snap = false, solo = false; // solo: I took over while I heard nobody. Maybe it was my own line: then I do not lead the others when I am back
    const alive = s => s === seat || !out[s] && now() - heard[s] < GONE, others = () => ids.some((_, s) => s !== seat && alive(s)), leads = () => lead === seat;
    const trail = c => trails[c] || (trails[c] = createTrail()), owner = s => S.at[s], every = () => pace(many());
    const spots = l => l.flatMap(q => [q.t, R100(q.x), R100(q.z), R100(q.yaw)]);
    function where(l) { if (!list(l, 24) || l.length % 4 || !l.length) return null; const r = []; for (let i = 0; i < l.length; i += 4) { if (!int(l[i], 0, TICKS) || !place(l[i + 1], l[i + 2], l[i + 3])) return null; r.push({ t: l[i], x: l[i + 1] / 100, z: l[i + 2] / 100, yaw: l[i + 3] / 100 }); } return r; }
    const mayTake = () => { S.cooks.forEach((C, c) => { const s = Math.min(c, n - 1), back = !away[s]; if (back && C.by !== s) { C.by = s; if (S.at[lead] === c && lead !== s) S.at[lead] = lead; S.at[s] = c; } else if (!back && C.by !== lead) { C.by = lead; C.busy = 0; } }); };
    function word(s, a) {
      const t = now(); heard[s] = t;
      if (a[0] === 'out') { if (!out[s]) { out[s] = true; lost(s); } return; } if (!S) return;
      if (a[0] === 'p') { // a follower
        if (a.length !== 7 || !int(a[1], 0, 1e4) || !int(a[2], 0, 1e7) || !int(a[3], 0, TICKS) || !int(a[4], 0, 7) || !list(a[6], 12)) return; const w = where(a[5]); if (!w) return; if (solo && (a[4] & 4 ? seat < s : a[1] === epoch)) { solo = false; lastFull = -1e9; } if (away[s]) { away[s] = false; if (leads()) mayTake(); }
        trail(ids.length === S.cooks.length ? s : owner(s)).add(w, t, every()); if (a[1] !== epoch || !leads()) return; const f = Math.floor(a[2] / 8), m = a[2] % 8; have[s] = [f, ...[1, 2, 3].filter(k => m >> k - 1 & 1).map(k => f - k)]; if (a[4] & 1) pulse[s].go = 1; if (a[4] & 2) pulse[s].run = 1;
        for (const q of a[6]) { if (!list(q, 9) || q.length !== 9 || !int(q[0], 1, 1e5) || !int(q[1], 0, 2) || !int(q[2], 0, WANT.length - 1) || !int(q[3], -1e6, S.pl.length - 1) || !place(q[4], q[5], q[6]) || !int(q[7], -1, 99) || !int(q[8], 0, TICKS)) return; if (q[0] !== ack[s] + 1 + queue[s].length) continue; const c = q[7] >= 90 ? q[7] - 90 : -1; queue[s].push({ [DO[q[1]]]: 1, s: q[3], want: WANT[q[2]] || undefined, at: [q[4] / 100, q[5] / 100, q[6] / 100], goal: { s: c < 0 ? q[7] : -1, c }, tick: q[8] }); }
        return;
      }
      if (a[0] !== 's' || a.length < 7 || !int(a[1], 0, 1e4) || !int(a[2], 0, 1e6) || !int(a[3], 0, 1e6) || !int(a[4], 0, TICKS)) return; const e = a[1];
      if (solo && e < epoch && S.t - a[4] > BEHIND) { solo = false; lastFull = -1e9; urgent = true; if (away[s]) { away[s] = false; mayTake(); } return; } // he slept while I cooked on: what I did stays, and he hears it now
      if (!solo && (e < epoch || e === epoch && s > lead) || e > epoch + 9) return; // an old leader, or two at once: the lowest seat
      if (!list(a[5], PEOPLE) || a[5].length !== n || !a[5].every(q => int(q, 0, 1e5)) || a.length !== 7 + PARTS.length) return;
      if (e !== epoch || s !== lead) { const was = leads(); solo = false; fulls.clear(); epoch = e; lead = s; gap = []; goneTick = 0; if (was) { open = []; past = []; for (let i = 0; i < n; i++) queue[i] = []; nr = a[5][seat]; snap = true; on.lead?.(false); } } away[s] = false;
      const base = a[2] ? fulls.get(a[2]) : null; seen = t; if (a[2] && !base) { stale = true; return; } const P = accept(a.slice(7), base, S.shift, S.cooks.length, n); if (!P) return; if (a[3]) { fulls.set(a[3], P); while (fulls.size > 4) fulls.delete(Math.min(...fulls.keys())); stale = true; }
      const w = a[6] === 0 ? null : where(a[6]); if (a[6] !== 0 && !w) return; if (w) trail(P.at[s]).add(w, t, every()); if (a[4] < goneTick && goneTick - a[4] < 400) return; goneTick = a[4]; a[5].forEach((q, i) => { ack[i] = Math.max(i === seat ? 0 : ack[i], q); }); correct(P, a[4], a[5][seat]);
    }
    // the leader's picture: lay it down, walk on to my own moment, and do again what he had not heard of yet
    function correct(P, tick, done) {
      const old = S, C0 = old.cooks[old.at[seat]]; open = open.filter(q => q.nr > done); let N = round(P, tick, old);
      if (N.ph !== 'play' || old.ph === 'over') { S = N; if (old.ph !== N.ph) extra.push(...news(old, N, seat)); if (N.ph === 'over') ends ||= now(); return; }
      const ahead = old.t - tick; gap.push(ahead); if (gap.length > 8) gap.shift(); let to = snap || ahead < 0 || ahead > 30 ? tick : old.t; snap = false; if (gap.length === 8 && Math.min(...gap) > 2 && to === old.t) { to--; gap = gap.map(q => q - 1); } const todo = open.slice(), mine = N.cooks[N.at[seat]]?.by === seat;
      while (N.t < to) { const t = N.t + 1, l = []; while (todo.length && todo[0].tick <= t) l.push(todo.shift().press); const h = past.find(q => q.t === t) || past[past.length - 1], i = inputs(true); i[seat] = h ? { pos: [h.x, h.z, h.yaw], go: h.go, more: l } : { more: l }; rule(N, i, true); } if (todo.length) strike(N, seat, todo.map(q => q.press));
      if (mine && C0 && C0.by === seat) { const C = N.cooks[N.at[seat]]; for (const k of ['x', 'z', 'vx', 'vz', 'yaw', 'dash', 'rest', 'still', 's', 'busy']) C[k] = C0[k]; if (C.busy && !jobAt(N, N.at[seat], C.s)) C.busy = 0; if (!C.busy && C.s >= -1) C.s = target(N, N.at[seat]); if (N.roll > 0 && N.roll < 1) { const o = outOf(N, C.x, C.z); C.x = o[0]; C.z = o[1]; } }
      extra.push(...news(old, N, seat)); if (mine && C0.by === seat && code(C0.hold) !== code(N.cooks[N.at[seat]].hold) && old.at[seat] === N.at[seat] && (C0.hold || {}).k !== (N.cooks[N.at[seat]].hold || {}).k) extra.push({ e: 'no', c: N.at[seat], s: C0.s }); S = N; // a friend was first
    }
    function inputs(quiet) { const l = []; for (let s = 0; s < n; s++) { if (s === seat || away[s]) continue; const p = trail(S.cooks.length === n ? s : S.at[s]).at(now()); if (!p) continue; l[s] = { pos: [p.x, p.z, p.yaw] }; if (!quiet && leads()) { l[s].go = pulse[s].go; l[s].run = pulse[s].run; pulse[s] = { go: 0, run: 0 }; if (queue[s].length) { l[s].more = queue[s].map(q => ({ ...q, late: Math.max(1, Math.min(12, S.t - q.tick)) })); ack[s] += queue[s].length; queue[s] = []; urgent = true; } } } return l; }
    function lost(s) { if (away[s]) return; away[s] = true; on.left?.(names[s]); if (!S) return; if (s === lead && lead !== seat) { seen = now() - SILENT; } else if (leads()) mayTake(); }
    function slept(ms) { const t = now(); seen = Math.min(t, seen + ms); heard.forEach((v, i) => { heard[i] = Math.min(t, v + ms); }); stale = true; } // it was me who heard nothing, not they who said nothing
    function takeLead() { const old = lead; solo = !ids.some((_, s) => s !== seat && !out[s] && now() - heard[s] < SILENT); epoch++; lead = seat; away[old] = true; if (!out[old] && names[old] !== undefined) on.left?.(names[old]); fulls.clear(); have.forEach((_, i) => { have[i] = []; }); whole = 0; lastFull = -1e9; open = []; past = []; for (let i = 0; i < n; i++) queue[i] = []; mayTake(); on.lead?.(true); urgent = true; }
    function watch() {
      const t = now(); if (!S || S.ph === 'over') return; for (let s = 0; s < n; s++) if (s !== seat && !away[s] && s !== lead && t - heard[s] > GONE) lost(s);
      if (!leads() && t - seen > SILENT) { const rank = ids.map((_, s) => s).filter(s => s !== lead && !out[s] && (s === seat || t - heard[s] < SILENT)).indexOf(seat); if (t - seen > SILENT + rank * 2000) takeLead(); }
    }
    function trace(l) { if (S.at[seat] === undefined) return l; const C = S.cooks[S.at[seat]], q = { t: S.t, x: C.x, z: C.z, yaw: C.yaw }, o = l[l.length - 1], p = l[l.length - 2]; if (p && o.t < p.t + 3) l[l.length - 1] = q; else l.push(q); while (l.length > 7) l.shift(); return l; }
    const walked = () => { const C = S.cooks[S.at[seat]], l = places.filter(q => q.t < S.t).slice(-5); l.push({ t: S.t, x: C.x, z: C.z, yaw: C.yaw }); return l; };
    let lastPlace = '';
    function pump() {
      if (!S || table?.state !== 'play') return; watch(); purse(); const t = now(), since = t - sent; if (repeat && t > repeat.at && repeat.left > 0 && ids.some((_, s) => s !== seat && !repeat.ok[s])) { repeat.at = t + 450; repeat.left--; say(repeat.a); return; }
      if (leads() && solo) { if (since > 1500 && !out.every((q, s) => q || s === seat)) say(['p', epoch, 0, S.t, 4, spots(walked()), []]); return; }
      if (leads()) {
        if (out.every((q, s) => q || s === seat)) return; const nobody = !others(); if (nobody && since < 1500) return; if (nobody) { lastFull = -1e9; urgent = false; } if (S.ph === 'over') { ends ||= t; if (t - ends > 20000 || since < (t - ends < 2500 ? every() : 1500)) return; } if (!(credit >= 1 && since >= every() * 0.9 || urgent && credit > -2 && since >= 100)) return;
        const P = parts(S), live = ids.map((_, s) => s).filter(s => s !== seat && alive(s) && !away[s]); let base = 0; for (const id of fulls.keys()) if (id > base && live.every(s => have[s].includes(id))) base = id; if (S.ph === 'over' || t - lastFull > FULL || !base && t - lastFull > 600) base = 0; else if (!base) { base = Math.max(0, ...fulls.keys()); }
        const id = base ? 0 : ++whole; if (id) { fulls.set(id, P); while (fulls.size > 4) fulls.delete(Math.min(...fulls.keys())); lastFull = t; } const a = ['s', epoch, base, id, S.t, ack.slice(), spots(walked()), ...change(P, base ? fulls.get(base) : null)]; if (JSON.stringify(a).length > MOST) a[6] = 0; if (say(a, table.id, true)) { urgent = false; places = places.slice(-2); } return;
      }
      const C = S.cooks[S.at[seat]]; if (!C) return; const key = [R100(C.x), R100(C.z), R100(C.yaw)].join(), moved = key !== lastPlace; const quick = open.some(q => !q.sent); if (!(quick && since >= 60 && credit > -3 || credit >= 1 && since >= every() * 0.9 && (moved || open.length || stale || went || ran || since > LIFE))) return;
      const ids4 = [...fulls.keys()].sort((x, y) => y - x), f = ids4[0] || 0; let mask = 0; for (const k of [1, 2, 3]) if (fulls.has(f - k)) mask |= 1 << k - 1;
      const a = ['p', epoch, f * 8 + mask, S.t, (went ? 1 : 0) + (ran ? 2 : 0), spots(walked()), open.slice(0, 12).map(q => q.wire)]; if (say(a, table.id, true)) { lastPlace = key; went = ran = stale = false; for (const q of open) q.sent = true; places = places.slice(-2); }
    }
    function press(kind, want, s, goal) { const C = S.cooks[S.at[seat]], at = [R100(C.x), R100(C.z), R100(C.yaw)], tick = S.t + 1; if (open.length >= 12) return; went = false; open.push({ nr: ++nr, tick, sent: false, press: { [kind]: 1, s, want: want || undefined, at: at.map(v => v / 100), goal: goal || undefined, late: 1 }, wire: [nr, DO.indexOf(kind), Math.max(0, WANT.indexOf(want || '')), s, ...at, goal ? (goal.c >= 0 ? 90 + goal.c : goal.s) : -1, tick] }); }
    function step(input = {}) {
      if (!started) { started = true; seen = now(); heard.fill(now()); } const i = inputs(false); i[seat] = input; let ev; const c = S.at[seat], C = S.cooks[c];
      if (leads()) { ev = rule(S, i, false).slice(); if (ev.some(e => e.e === 'fire' || e.e === 'serve' || e.e === 'take' || e.e === 'put' || e.e === 'plated' || e.e === 'throw' || e.e === 'swap')) urgent = true; } else {
        if (S.ph === 'play' && C && C.by === seat) { const s = input.s === undefined ? C.s : input.s; if (input.take) { const w = act(S, c, s); if (w) press('take', w, s); } if (input.work && (jobAt(S, c, s) || C.busy)) press('work', '', s); if (input.toss && canThrow(C.hold)) press('toss', '', -1, aimed(S, c)); if (Math.hypot(input.mx || 0, input.mz || 0) > T.leave) went = true; }
        ev = rule(S, i, true).slice(); for (const e of ev) if (e.c === S.at[seat]) { if (e.e === 'auto') press('work', '', e.s); if (e.e === 'dash') ran = went = true; } const K = S.cooks[S.at[seat]]; if (K) { past.push({ t: S.t, x: K.x, z: K.z, yaw: K.yaw, go: Math.hypot(input.mx || 0, input.mz || 0) > T.leave || !!input.dash ? 1 : 0 }); if (past.length > 60) past.shift(); }
      }
      places = trace(places); if (extra.length) { ev.push(...extra); extra = []; } pump(); return ev;
    }
    return { ids, word, pump, slept, get waking() { return !!S && S.ph === 'play' && !leads() && now() - seen > 1300; }, get S() { return S; }, set S(v) { S = v; }, seat, get leads() { return leads(); }, step, repeats(a) { repeat = { a, at: now() + 300, left: 12, ok: ids.map(() => false) }; const w = word; this.word = (s, m) => { if (repeat) repeat.ok[s] = true; w(s, m); }; }, get epoch() { return epoch; },
      drawn(c) { const C = S.cooks[c]; if (C.by === seat || c === S.at[seat]) return { x: C.x, z: C.z, yaw: C.yaw, vx: C.vx, vz: C.vz }; return trails[c]?.at(now()) || { x: C.x, z: C.z, yaw: C.yaw, vx: 0, vz: 0 }; }, bye() { say(['out']); } };
  }
  const alone = S => ({ S, seat: 0, leads: true, step: input => rule(S, [input]), drawn: c => { const C = S.cooks[c]; return { x: C.x, z: C.z, yaw: C.yaw, vx: C.vx, vz: C.vz }; } });

  const api = {
    get table() { return view(); }, get tables() { const t = now(); return [...tables.values()].filter(q => q.till > t && q.host !== me).map(({ id, shift, host: h, name, n }) => ({ id, shift, host: h, name, n })); }, get game() { return game; },
    open(shift = 0) { if (table) this.leave(); table = { id: fresh(), host: me, shift, ids: [me], ready: { [me]: 1 }, state: 'open' }; host = { at: 0 }; board(); tell(); return table.id; },
    ask(id) { if (!table) this.open(0); if (table.host !== me || table.state !== 'open' || !person(id) || table.ids.length >= PEOPLE) return false; const t = now(), q = asks.get(id); if (q && t - q.t < 24000 && table.ids.length === 1 && tables.get(q.id)?.till > t && t - (mine_.get(id) ?? -1e9) > 60000) { sit(q.id, true); return true; } mine_.set(id, t); return say(['ask', VERSION, table.shift, id]); }, // he asked me first: then I just come
    join(id) { if (typeof id !== 'string' || !/^[a-z]{8}$/.test(id)) return false; if (table) this.leave(); const k = tables.get(id); table = { id, host: k?.host || '', shift: k?.shift || 0, ids: k ? [k.host] : [], ready: {}, state: 'join' }; wait = { seen: now(), said: now(), miss: 0, ready: false }; say(['in', VERSION]); tell(); return true; },
    no(id) { return typeof id === 'string' && /^[a-z]{8}$/.test(id) && say(['no'], id); },
    ready(yes = true) { if (!table || table.state === 'play') return; if (table.host === me) { table.ready[me] = yes ? 1 : 0; board(); } else { wait.ready = !!yes; wait.said = now(); say(['ready', yes ? 1 : 0]); } tell(); },
    set(shift) { if (!host || table.state !== 'open' || !int(shift, 0, SHIFTS.length - 1)) return; table.shift = shift; board(); tell(); },
    get can() { return !!host && table.state === 'open' && table.ids.length > 1 && table.ids.every(i => i === me || table.ready[i] && !miss.has(i)); },
    start() { if (!this.can) return false; const seed = Math.floor(random() * 4294967295), at = Math.round(now() + 1500), a = ['go', VERSION, table.shift, seed, at, table.ids.slice()]; host = null; say(a); begin(table.shift, seed, at, table.ids.slice()); game.repeats(a); return true; },
    leave() { if (!table) return; say(['out']); table = host = wait = game = null; miss.clear(); },
    play(S) { if (!game) return alone(S); const G = game; G.S = S; return G; },
    update() { // every picture
      if (gone) return; const t = now(), nap = t - beat; beat = t; if (nap > 1000) { if (wait) { wait.seen += nap; if (wait.miss) wait.miss += nap; } game?.slept(nap); } purse(); for (const [k, q] of tables) if (q.till < t) tables.delete(k); if (game) { game.pump(); return; } if (!table) return;
      if (host && t - host.at > 2000) { const here = new Set(door.list().map(p => p.id)), was = JSON.stringify(view()); for (const i of table.ids) if (i !== me) { if (here.has(i)) miss.delete(i); else if (!miss.has(i)) miss.set(i, t); else if (t - miss.get(i) > AWAY) { miss.delete(i); delete table.ready[i]; table.ids = table.ids.filter(q => q !== i); } } if (JSON.stringify(view()) !== was) tell(); board(); } if (wait) { if (table.state === 'join' && t - wait.said > 1500) { wait.said = t; say(['in', VERSION]); } if (t - wait.seen > 10000) shut('gone'); }
    },
    dispose() { if (gone) return; this.leave(); gone = true; stop?.(); tables.clear(); },
  };
  return api;
}
export { create };
