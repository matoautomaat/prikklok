// PARTY PLAZA: one game being played, without a picture. Every phone runs the same rules; the phone that decides ("boss") tells the others six times a second how it
// really is, and they run on from there with their own thumb, so your own steps never wait for the line. Who says nothing for a while is played on by the computer at once,
// also when that was the boss: the next one takes over. When they come back, they play again.
//   const M = createMatch({ G, seed, seats: [{ bot }], mine, send(m) })      M.input = { x, y, h, c }   M.tap()   M.run(step)   M.hear(seat, m)   M.s   M.at(i, k) -> [x, z]
import { HZ } from './rules/kit.js';
const SAY = 5, HEARD = 2.6 * HZ, NONE = { x: 0, y: 0, h: 0, c: -1, tap: false };
// a state from somebody else's phone: only when it is built exactly like ours, of numbers, short words and short lists
export function fits(a, b, deep = 0) {
  if (deep > 5) return false; if (typeof b === 'number') return Number.isFinite(b) && Math.abs(b) < 1e10 && (a === undefined || typeof a === 'number'); if (typeof b === 'string') return /^[a-z_]{0,12}$/.test(b) && (a === undefined || typeof a === 'string');
  if (Array.isArray(b)) return (a === undefined || Array.isArray(a)) && b.length <= 60 && b.every((q, i) => fits(a?.[i] ?? (deep > 1 || !a?.length || typeof a[0] !== 'object' ? undefined : a[0]), q, deep + 1));
  if (!b || typeof b !== 'object' || a === undefined || typeof a !== 'object' || Array.isArray(a)) return false; const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(q => Object.hasOwn(b, q) && fits(a[q], b[q], deep + 1));
}
export const write = s => JSON.stringify(s, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v));
export function read(text, like) { try { const s = JSON.parse(text); return fits(like, s) && s.n === like.n && s.end === like.end && Number.isInteger(s.t) && s.t >= 0 && s.t <= like.end + 60 && ['p', 'pts', 'b', 'u'].every(k => s[k].length === like.n) && s.ev.every(e => Array.isArray(e) && e.length === 5 && typeof e[1] === 'string' && Number.isInteger(e[2]) && e[2] >= -1 && e[2] < like.n) ? s : null; } catch { return null; } }
// a computer player has eyes and thumbs like yours: what it sees now, it does 0.2 to 0.4 s later (s.u: what it will do next, and what it does now)
const EYE = 6, two = v => Math.round((v || 0) * 100) / 100;
export function slow(G, s, i) { const b = { ...NONE, ...G.bot(s, i) }, u = s.u[i]; let tap = false; if ((s.t + i * 2) % EYE === 0) { tap = !!u[2]; u[3] = u[0]; u[4] = u[1]; u[0] = two(b.x); u[1] = two(b.y); u[2] = 0; } if (b.tap) u[2] = 1; return { ...b, x: u[3], y: u[4], tap }; }
export function advance(G, s, I, bots) { const l = []; for (let i = 0; i < s.n; i++) l.push(bots[i] ? slow(G, s, i) : I(i)); s.t++; G.step(s, l); }
export function createMatch({ G, seed, seats, mine = 0, send = null }) {
  const n = seats.length, bots = seats.map(q => !!q.bot), last = seats.map(() => ({ ...NONE })), seen = Array(n).fill(0), todo = Array(n).fill(0), heard = Array(n).fill(0), own = new Map(), off = Array.from({ length: n }, () => [0, 0]);
  let s = G.start(seed, n), before = s.p.map(q => [q.x, q.z]), boss = seats.findIndex(q => !q.bot), term = 0, count = 0, said = -99, told = '', bad = null, ends = 0, final = false; const input = { x: 0, y: 0, h: 0, c: -1 };
  const take = i => { const t = todo[i] > 0; if (t) todo[i]--; return { ...last[i], tap: t }; };
  function one() { // one step on this phone
    const I = { x: input.x, y: input.y, h: input.h, c: input.c, tap: todo[mine] > 0 }; if (I.tap) { todo[mine]--; seen[mine]++; } own.set(s.t, I); own.delete(s.t - 150); for (let i = 0; i < n; i++) { before[i][0] = s.p[i].x; before[i][1] = s.p[i].z; }
    advance(G, s, i => (i === mine ? I : take(i)), bots);
  }
  function again(q, thumbs) { // the boss says how it was at step q.t: run on from there to where we are
    const now = Math.max(s.t, q.t), was = s; s = q; let extra = Math.max(0, count - thumbs); while (s.t < now && !s.over) { const I = own.get(s.t) || { ...input }, tap = extra > 0 && s.t >= now - 12; if (tap) extra--; advance(G, s, i => (i === mine ? { ...I, tap } : { ...last[i], tap: false }), bots); }
    for (let i = 0; i < n; i++) { const dx = was.p[i].x - s.p[i].x, dz = was.p[i].z - s.p[i].z, far = Math.hypot(off[i][0] + dx, off[i][1] + dz) > 3; off[i][0] = far ? 0 : off[i][0] + dx; off[i][1] = far ? 0 : off[i][1] + dz; before[i][0] += s.p[i].x - was.p[i].x; before[i][1] += s.p[i].z - was.p[i].z; }
  }
  const pack = () => ({ k: 's', b: term, t: s.t, m: bots.reduce((a, v, i) => a | (v ? 1 << i : 0), 0), n: seen.slice(), d: write(s) });
  return {
    input, bots, get s() { return s; }, get boss() { return boss; }, get lead() { return boss === mine; }, get bad() { return bad; }, get term() { return term; }, get sure() { return !send || boss === mine || final; }, // is it really over, or do we only think so because we run ahead of the phone that decides?
    tap() { count++; if (todo[mine] < 4) todo[mine]++; else count--; },
    run(to) { // as many steps as the clock wants, not too many in one picture
      let k = 0; while (s.t < to && k++ < 45 && !s.over) { try { one(); } catch (e) { bad = e; s.over = 1; break; } }
      if (!send) return; const live = !s.over;
      if (boss === mine) { for (let i = 0; i < n; i++) if (i !== mine && seats[i].id && !bots[i] && live && s.t - heard[i] > HEARD) bots[i] = true; if (s.over) { if (ends < 40 && ends++ % 10 === 0) send(pack()); /* how it ended: said four times, one may get lost */ } else if (s.t - said >= SAY) { said = s.t; send(pack()); } }
      else { const w = JSON.stringify([input, count]), d = s.t - said; if (d >= 4 && w !== told || d >= 14) { said = s.t; told = w; send({ k: 'i', t: s.t, x: r2(input.x), y: r2(input.y), h: input.h ? 1 : 0, n: count % 1000, c: input.c }); } if (live && s.t - heard[boss] > HEARD) { bots[boss] = true; next(); } }
    },
    hear(i, m) {
      if (i === mine || !seats[i]) return; heard[i] = s.t;
      if (m.k === 'x') { bots[i] = true; if (i === boss) next(); return; }
      if (m.k === 'i') { const d = (m.n - seen[i] % 1000 + 1000) % 1000; if (d < 6) { todo[i] = Math.min(4, todo[i] + d); } seen[i] += d; Object.assign(last[i], { x: m.x, y: m.y, h: m.h, c: m.c }); if (boss === mine) bots[i] = false; return; }
      if (m.k === 's' && (m.b > term || m.b === term && i <= boss)) { const q = read(m.d, s); if (!q || q.t !== m.t) return; boss = i; term = m.b; for (let k = 0; k < n; k++) { if (k !== mine) bots[k] = !!(m.m >> k & 1); } bots[mine] = false; final = !!q.over; if (s.over && !q.over && q.t < s.t - 90) return; again(q, m.n[mine] ?? count); }
    },
    at(i, k) { const q = s.p[i], b = before[i]; return [b[0] + (q.x - b[0]) * k + off[i][0], b[1] + (q.z - b[1]) * k + off[i][1]]; }, // between two steps, and gently to where the boss says
    alone() { send = null; for (let i = 0; i < n; i++) if (i !== mine) bots[i] = true; boss = mine; }, // the line is gone: the computer plays the others
    ease(dt) { const k = Math.exp(-dt * 9); for (const o of off) { o[0] *= k; o[1] *= k; } },
  };
  function next() { for (let j = 0; j < n; j++) if (!bots[j] && seats[j].id) { boss = j; heard[j] = s.t; if (j === mine) { term++; said = -99; ends = 0; } return; } }
}
const r2 = v => Math.round(v * 100) / 100;
