// WOLKENTUIN, the haunted house: the rules of the frights and the candles. Only numbers, no picture and no clock of its own (tests/sky/haunt.test.mjs).
import { ROOMS, DOORS, CANDLES, WARMS, SEATS } from '../places/haunt.js';

export const GAP = 25;                                       // seconds of rest between the end of one fright and the first sign of the next
export const WARN = { wall: 2.4, figure: 1.8, follow: 2.2, portrait: 2.6, door: 1.6, hands: 2.2, rocker: 2.0, whisper: 1.6, trunk: 2.2, face: 2.4 }; // every fright is announced: so long you hear or see that something is coming
export const FRIGHTS = Object.keys(WARN), COUNT = CANDLES.length;
export function seeded(seed) { let a = (Math.abs(Math.floor(seed)) % 2147483646) + 1; for (let i = 0; i < 5; i++) a = (a * 16807) % 2147483647; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
export const mix = (l, r) => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

// The director: which fright, when. can(id) -> the place where it could happen now, or null. Each fright once in a visit, in an order of its own
export function createFear({ seed = 1, gap = GAP, first = 9 } = {}) {
  const r = seeded(seed), order = mix(FRIGHTS, r), used = new Set(); let quiet = first, on = null;
  return {
    order, used, r, get on() { return on; }, get quiet() { return quiet; },
    update(dt, can) {
      if (on) { if (on.step === 'warn' && (on.t -= dt) <= 0) { on.step = 'now'; return on; } return null; }
      if ((quiet -= dt) > 0) return null;
      for (const id of order) { if (used.has(id)) continue; const place = can(id, r); if (!place) continue; used.add(id); on = { id, place, step: 'warn', t: WARN[id] }; return on; }
      return null;
    },
    over() { on = null; quiet = gap + r() * 12; }, hush(s) { if (!on) quiet = Math.max(quiet, s); }, again() { used.clear(); quiet = Math.max(quiet, gap); },
  };
}

// Is this spot in your eyes? eye: where the lens is and looks (yaw), wide: half the angle you see
export function seen(eye, x, z, wide = 0.62, far = 26) { const dx = x - eye.x, dz = z - eye.z, d = Math.hypot(dx, dz); if (d > far) return false; if (d < 0.4) return true; return (dx * Math.sin(eye.yaw) + dz * Math.cos(eye.yaw)) / d > Math.cos(wide); }
export const CREEP = 1.5, REST = 0.7; // how fast a follower comes that you have seen (you walk 7 m/s, with the stick a quarter of the way 1.75), and how long it still stands when you look away
// A follower: comes nearer only when nobody looks. f { x, z, yaw }, me { x, z }; room keeps it between the walls. -> how far away it is now
export function creep(f, me, looked, dt, speed = 1.7, room = null, stop = 0.5) {
  const dx = me.x - f.x, dz = me.z - f.z, d = Math.hypot(dx, dz); f.moves = false; if (looked || d < 0.05) return d; const s = Math.min(speed * dt, Math.max(0, d - stop)); f.yaw = Math.atan2(dx, dz); f.moves = s > 0;
  f.x += dx / d * s; f.z += dz / d * s; if (room) { f.x = Math.min(room.x1 - 0.5, Math.max(room.x0 + 0.5, f.x)); f.z = Math.min(room.z1 - 0.5, Math.max(room.z0 + 0.5, f.z)); } return Math.hypot(me.x - f.x, me.z - f.z);
}
// The light goes down softly n times: 1 = as always. Never more than one every `every` seconds, and it takes its time: no flashing
export const EVERY = 1.5; export function dip(t, n = 3, deep = 0.75, every = EVERY) { if (t < 0 || t > n * every) return 1; const u = (t % every) / every; return u > 0.7 ? 1 : 1 - deep * Math.sin(Math.PI * u / 0.7) ** 2; }

// ------------------------------------------------------------ which room, and what you can see from it
export const ZONE = n => (n.startsWith('run') ? 'run' : n === 'nook' ? 'attic' : n === 'down' ? 'jars' : n === 'trench' ? 'vault' : n), ZONES = [...new Set(Object.keys(ROOMS).map(ZONE))];
export function roomAt(x, y, z, m = 0.16) { for (const n in ROOMS) { const r = ROOMS[n]; if (x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m && y > r.y0 - 0.7 && y < r.y1 - 0.2 && !(n === 'trench' && y > -0.5)) return n; } return null; }
// every way from one zone to another: a door, or a hole that is always open
export const WAYS = [...DOORS.map(d => ({ id: d.id, a: ZONE(d.a), b: ZONE(d.b), x: d.x, y: d.y + 1.3, z: d.z, door: d })), { id: 'up', a: 'west', b: 'attic', x: -10, y: 9, z: -19 }, { id: 'down', a: 'back', b: 'jars', x: -1, y: 0.6, z: -25 }].map(w => ({ ...w, a: w.a === 'garden' ? 'out' : w.a, b: w.b === 'garden' ? 'out' : w.b })).filter(w => w.a !== w.b);
// from zone `from` through what is open (open(way) -> 0..1) and in sight (sees(way)): the zones to draw
export function inSight(from, open, sees, out = new Set(), deep = 3) { out.add(from); if (deep) for (const w of WAYS) { const to = w.a === from ? w.b : w.b === from ? w.a : null; if (!to || out.has(to) || open(w) < 0.02 || !sees(w)) continue; inSight(to, open, sees, out, deep - 1); } return out; }

// ------------------------------------------------------------ the candles
export const warmth = (zone, lit) => { if (lit.length >= COUNT) return 1; if (zone === 'dining') return 0; if (zone === 'out') return lit.length / COUNT; return CANDLES.some(c => lit.includes(c.id) && WARMS[c.id].some(r => ZONE(r) === zone)) ? 1 : 0; };
// what is kept: soft null = not chosen yet
export const fresh = () => ({ soft: null, lit: [], done: 0, sat: 0, seed: 1 });
export function tidy(o) { const s = fresh(); if (!o || typeof o !== 'object') return s; if (typeof o.soft === 'boolean') s.soft = o.soft; if (Array.isArray(o.lit)) s.lit = CANDLES.map(c => c.id).filter(id => o.lit.includes(id)); s.done = Math.max(0, o.done | 0); s.sat = o.sat ? 1 : 0; s.seed = Math.max(1, o.seed | 0); return s; }
// who sits where when it is over: [kind, variant] for every chair of the table but yours
export const GUESTS = [['lady', 0], ['lantern', 0], ['imp', 0], ['lady', 1], ['lantern', 1], ['imp', 1], ['lantern', 2]].slice(0, SEATS.length - 1);
