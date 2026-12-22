// CLOUD GARDEN: what stays on this phone. Your clothes, your settings, your best
// time with its ghost, and which moves you already know. Nothing of it leaves
// the phone, and nothing of it has to do with work.
import { WORLD } from './places.js';

const num = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const bool = (v, d) => (typeof v === 'boolean' ? v : d);
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const one = (v, l) => (l.includes(v) ? v : l[0]);
export const MOVES = ['move', 'look', 'jump', 'jump2', 'glide', 'slide', 'dive', 'smash', 'wall', 'rope', 'long']; // what the small pictures teach
export const MODES = ['explore', 'timed'];

function clean(raw) {
  const r = obj(raw), s = obj(r.settings), l = obj(r.look), k = obj(r.known), same = r.world === WORLD; // another garden: other times, other places
  return {
    v: 1, world: WORLD, mode: one(r.mode, MODES),
    look: { who: one(l.who, ['lan', 'bo']), palette: Math.round(num(l.palette, 0, 5, 0)), umbrella: Math.round(num(l.umbrella, 0, 5, 0)) },
    settings: { quality: one(s.quality, ['auto', 'high', 'medium', 'low']), sfx: num(s.sfx, 0, 1, 0.8), music: num(s.music, 0, 1, 0.6), haptics: bool(s.haptics, true), shake: bool(s.shake, true), sens: num(s.sens, 0.4, 2, 1) },
    known: Object.fromEntries(MOVES.map(m => [m, Math.round(num(k[m], 0, 9, 0))])),
    best: same ? num(r.best, 1, 36000, 0) || 0 : 0, lights: same ? Math.round(num(r.lights, 0, 999, 0)) : 0,
    gems: same && Array.isArray(r.gems) ? [...new Set(r.gems.filter(g => Number.isInteger(g) && g >= 0 && g < 200))] : [], rang: same && bool(r.rang, false),
  };
}

export function createProfile(who = 'me', store = globalThis.localStorage) {
  const KEY = 'sky.save.' + who, GHOST = 'sky.ghost.' + who, mem = {};
  const get = k => { try { return store.getItem(k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } }; // a private window has no store: then it lasts as long as the page
  const put = (k, v) => { mem[k] = v; try { store.setItem(k, v); } catch { /* full or private */ } };
  let raw = null; try { raw = JSON.parse(get(KEY)); } catch { /* start afresh */ }
  const d = clean(raw), save = () => put(KEY, JSON.stringify(d));
  return {
    get look() { return d.look; }, get settings() { return d.settings; }, get mode() { return d.mode; }, get best() { return d.best; }, get lights() { return d.lights; }, get gems() { return d.gems; }, get rang() { return d.rang; },
    setLook(o) { Object.assign(d.look, o); d.look = clean({ look: d.look }).look; save(); },
    set(o) { Object.assign(d.settings, o); Object.assign(d.settings, clean({ settings: d.settings }).settings); save(); },
    setMode(m) { d.mode = one(m, MODES); save(); },
    knows: m => d.known[m] || 0,
    learn(m) { if (d.known[m] < 9) { d.known[m]++; if (d.known[m] < 4) save(); } },
    forget() { for (const m of MOVES) d.known[m] = 0; save(); },
    found(gems, lights) { for (const g of gems) if (!d.gems.includes(g)) d.gems.push(g); d.lights = Math.max(d.lights, lights); save(); },
    // a run against the clock; true when it was your best one
    ran(time) { const first = !d.best, better = first || time < d.best; if (better) d.best = Math.round(time * 100) / 100; save(); return better; },
    ringed() { d.rang = true; save(); },
    ghost: () => unpack(get(GHOST)), keepGhost(rec) { put(GHOST, pack(rec)); },
  };
}

// ------------------------------------------------------------ medals
// How fast a run has to be. The builder of the garden may say so (C.medals);
// otherwise it follows from the length of the way.
const PACE = { gold: 4.5, silver: 3.4, bronze: 2.3 }; // metres per second along the way, with everything that is in it
export function medalTimes(C) {
  const m = C.medals; if (m) return Array.isArray(m) ? { gold: m[0], silver: m[1], bronze: m[2] } : m;
  const at = v => Math.ceil(C.length / v / 5) * 5; return { gold: at(PACE.gold), silver: at(PACE.silver), bronze: at(PACE.bronze) };
}
export const medalOf = (time, M) => (!time ? null : time <= M.gold ? 'gold' : time <= M.silver ? 'silver' : time <= M.bronze ? 'bronze' : null);
// the medal you can still get, and how many seconds are between
export function nextMedal(time, M) { const k = medalOf(time, M), n = k === 'gold' ? null : k === 'silver' ? 'gold' : k === 'bronze' ? 'silver' : 'bronze'; return n && { medal: n, s: Math.max(0.1, Math.ceil((time - M[n]) * 10) / 10) }; }
export function clock(s, fine = false) { const c = Math.max(0, Math.floor(s * 100 + 1e-6)), m = Math.floor(c / 6000), q = Math.floor(c / 100) % 60, h = c % 100; return `${m}:${String(q).padStart(2, '0')}${fine ? '.' + String(h).padStart(2, '0') : '.' + Math.floor(h / 10)}`; }

// ------------------------------------------------------------ the ghost
// Ten times a second: where you were (in steps of 2 cm), which way you looked
// and what you were doing. Only the difference with the one before is written.
export const RATE = 10;
const FLAGS = ['ground', 'slide', 'dive', 'glide', 'rail', 'vine', 'climb', 'sinking'], Q = 50;
export function snap(p) { let f = 0; FLAGS.forEach((k, i) => { if (p[k] && p[k] !== 0) f |= 1 << i; }); return [p.x, p.y, p.z, p.yaw, f]; }
export function pack(rec) {
  const out = []; let a = [0, 0, 0];
  for (const r of rec) { const b = [Math.round(r[0] * Q), Math.round(r[1] * Q), Math.round(r[2] * Q)]; out.push(b[0] - a[0], b[1] - a[1], b[2] - a[2], Math.round(turn(r[3]) * 30), r[4]); a = b; }
  return JSON.stringify({ v: 1, world: WORLD, p: out });
}
export function unpack(s) {
  let d; try { d = JSON.parse(s); } catch { return null; }
  if (!d || d.v !== 1 || d.world !== WORLD || !Array.isArray(d.p) || d.p.length < 10 || d.p.length % 5 || !d.p.every(Number.isFinite)) return null;
  const rec = []; let x = 0, y = 0, z = 0; for (let i = 0; i < d.p.length; i += 5) { x += d.p[i]; y += d.p[i + 1]; z += d.p[i + 2]; rec.push([x / Q, y / Q, z / Q, d.p[i + 3] / 30, d.p[i + 4]]); }
  return rec;
}
const turn = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
// Where the ghost is at time t: fills o like a runner, so the same figure can be drawn from it.
export function ghostAt(rec, t, o) {
  const f = Math.max(0, t) * RATE, n = rec.length - 1, i = Math.min(n - 1, Math.floor(f)), u = Math.min(1, f - i), a = rec[i], b = rec[i + 1], far = Math.hypot(b[0] - a[0], b[2] - a[2]) > 3; // back at a resting place: not a movement
  const k = far ? (u < 0.5 ? 0 : 1) : u;
  o.x = a[0] + (b[0] - a[0]) * k; o.y = a[1] + (b[1] - a[1]) * k; o.z = a[2] + (b[2] - a[2]) * k; o.yaw = a[3] + turn(b[3] - a[3]) * k;
  o.vx = far || f >= n ? 0 : (b[0] - a[0]) * RATE; o.vy = far || f >= n ? 0 : (b[1] - a[1]) * RATE; o.vz = far || f >= n ? 0 : (b[2] - a[2]) * RATE;
  const fl = (u < 0.5 ? a : b)[4]; for (let j = 0; j < FLAGS.length; j++) o[FLAGS[j]] = fl >> j & 1; o.ground = o.ground ? AFAR : null; o.vine = o.vine ? ROPE : null; o.over = f >= n; o.far = far;
  return o;
}
const AFAR = { cx: 0, cy: 0, cz: 0, px: 0, py: 0, pz: 0, look: 'grass', kind: 'land' }, ROPE = { ang: () => 0 };
