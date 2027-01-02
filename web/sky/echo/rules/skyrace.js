// THE RING RACE: flying through rings over a land, on a pet, with wings or under the umbrella. This is the whole race in numbers: how you fly, what the wind does,
// which ring you caught, what was in a parcel, how the computer's flyers fly. No picture, no clock, no chance of its own, so the page and the service get the same race
// from the same thumb. The page sends what the thumb did (a log, 15 times a second); the service flies it again and works out the time. A time is never taken from a phone.
//   createRace({ course, seed, style, rivals, company }) -> R      R.step({ x, y, boost, use })  one step of 1/30 s, x and y whole numbers -8..8 (y up)
//   R.flyers[0] is you, the others the computer's · R.hit(kind, from) a friend's parcel reaches you · R.ev what happened in this step · R.over
//   createLog() -> { put(step, input), hit(step, kind), text, hits }        replay({ course, seed, style, rivals, company, log, hits }) -> { flown, rings, missed, time, place } | null
//   goSkyrace(x, no)   args.do: 'start' { course, style, rivals, company } -> { ticket: { id, seed } }      'end' { ticket, log, hits } -> { time, flown, rings, missed, place, best, better }
// Kept with the player: p.skyrace = { n, run, best: { course: { time, flown, missed, style, v } }, past: { 'course.v': the record on a course that has changed since } }. Nothing is earned with it and nothing is lost: only your own best time.
import { COURSES, FLOOR } from './skyrace_courses.js';

export const DT = 1 / 30, HOLD = 2, FINE = 5, LONGEST = 300, STYLES = ['umbrella', 'wings', 'pet'], RIVALS = 3; // s a step; steps one input lasts; s for every ring you did not catch; s after which a race is over; at most so many of the computer's
// three ways to fly, each with something of its own and together equally fast (tests/echo/skyrace.test.mjs flies them all): the umbrella turns shortest and the wind carries it, an animal is quickest straight on
export const FLY = { umbrella: { fast: 18.8, turn: 1.75, wind: 1.3, push: 1.5 }, wings: { fast: 18.9, turn: 1.6, wind: 1.12, push: 1.52 }, pet: { fast: 18.98, turn: 1.48, wind: 1, push: 1.55 } };
export const BOOST = { on: 2.2, wait: 8 }, REACH = 1.25, FLOAT = 7, BACK = 7, ROUND = 7, ASTRAY = 110; // s a boost lasts, s until the next · so much wider than it looks is a ring · m from a parcel that is enough, s until it hangs there again · s of circling one ring before it counts as missed · m from the course after which the wind turns you back
// what can be in a parcel. self: for you; the others reach somebody else and never stop anybody
export const KINDS = ['swift', 'glow', 'cloud', 'tea', 'steam', 'petals', 'gong', 'line'], SELF = 4;
export const LAST = { swift: 2.6, glow: 9, cloud: 9, tea: 7, steam: 2.4, petals: 3.2, gong: .7, line: 1.8 }, FAR = { steam: 170, petals: 200, gong: 45, line: 150 };

const PI = 3.141592653589793, TAU = PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = a => a - TAU * Math.floor((a + PI) / TAU), len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
// the sine of the browser differs in its last digit from phone to phone: this one is the same everywhere
export function sin(a) { let x = wrap(a); if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x; const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156)))))); }
export const cos = a => sin(a + PI / 2);
function atan(v) { if (v < 0) return -atan(-v); if (v > 1) return PI / 2 - atan(1 / v); const h = v / (1 + Math.sqrt(1 + v * v)), g = h / (1 + Math.sqrt(1 + h * h)), q = g * g; return 4 * g * (1 - q / 3 + q * q / 5 - q * q * q / 7 + q * q * q * q / 9); }
export const atan2 = (y, x) => (x > 0 ? atan(y / x) : x < 0 ? atan(y / x) + (y < 0 ? -PI : PI) : y > 0 ? PI / 2 : y < 0 ? -PI / 2 : 0);
export const dice = (seed, a, b = 0) => { let h = (seed ^ Math.imul(a + 1, 0x9E3779B1) ^ Math.imul(b + 7, 0x85EBCA6B)) >>> 0; h = Math.imul(h ^ h >>> 15, 0x2C1B3C6D); h = Math.imul(h ^ h >>> 12, 0x297A2D39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };

// ------------------------------------------------------------ a course: a line through the air, cut into pieces of about 4 m, with rings across it
const made = new Map();
export function courseOf(key) {
  if (made.has(key)) return made.get(key); const D = Object.hasOwn(COURSES, key) ? COURSES[key] : null; if (!D) return null;
  const P = D.way, pts = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c, n = Math.max(2, Math.round(len(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / 4)); for (let k = 0; k < n; k++) { const t = k / n; pts.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } } pts.push(P.at(-1).slice(0, 3));
  const way = pts.map(([x, y, z]) => ({ x, y, z, s: 0, dx: 0, dy: 0, dz: 1 })); for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i]; b.s = a.s + len(b.x - a.x, b.y - a.y, b.z - a.z); }
  for (let i = 0; i < way.length; i++) { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], l = len(b.x - a.x, b.y - a.y, b.z - a.z) || 1; Object.assign(way[i], { dx: (b.x - a.x) / l, dy: (b.y - a.y) / l, dz: (b.z - a.z) / l }); }
  const long = way.at(-1).s, at = s => { let a = 0, b = way.length - 1; while (b - a > 1) { const m = a + b >> 1; if (way[m].s <= s) a = m; else b = m; } const p = way[a], q = way[b], k = clamp((s - p.s) / (q.s - p.s || 1), 0, 1), v = {}; for (const j of ['x', 'y', 'z', 'dx', 'dy', 'dz']) v[j] = p[j] + (q[j] - p[j]) * k; v.s = s; v.i = a; return v; };
  const rings = D.chains.flatMap(([m, n, gap]) => Array.from({ length: n }, (_, i) => at(m + gap * i))).map((q, i) => ({ ...q, r: i % 6 === 5 ? 3.9 : 4.6 }));
  const side = (q, a, up) => { const l = Math.sqrt(q.dx * q.dx + q.dz * q.dz) || 1; return { x: q.x - q.dz / l * a, y: q.y + up, z: q.z + q.dx / l * a }; };
  const parcels = D.parcels.flatMap(m => { const q = at(m); return [-9, 0, 9].map(a => side(q, a, 1.5)); });
  const streams = D.streams.map(([a, b, v, r = 8]) => { const l = []; for (let s = a; s < b; s += 8) l.push(at(s)); return { l, v, r }; }), C = { key, D, way, long, at, rings, parcels, streams, lifts: D.lifts, gusts: D.gusts.map(([m, v, every]) => { const q = at(m), l = Math.sqrt(q.dx * q.dx + q.dz * q.dz) || 1; return { x: q.x, y: q.y, z: q.z, dx: -q.dz / l, dz: q.dx / l, v, every, r: 20 }; }), hole: D.tunnel, start: way[0], end: { ...at(long - 4), r: 13 } };
  made.set(key, C); return C;
}
// the ground below, soft: you slide over it, nothing breaks. One number for every 5 m (written by art/sky/skyrace_floor.mjs)
const field = new Map();
export function floorOf(land, x, z) {
  const F = FLOOR[land]; if (!F) return -99; let g = field.get(land); if (!g) { g = new Float64Array(F.nx * F.nz); let n = 0; for (const [, c, k] of F.rows.matchAll(/([A-Za-z])(\d*)/g)) { const v = c.charCodeAt(0) - (c < 'a' ? 65 : 71); for (let i = +(k || 1); i > 0; i--) g[n++] = v ? v - 3 : -40; } field.set(land, g); }
  const u = clamp((x - F.x0) / F.step, 0, F.nx - 1.001), v = clamp((z - F.z0) / F.step, 0, F.nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, at = (p, q) => g[q * F.nx + p]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}
export const lowAt = (C, x, z) => { for (const q of C.D.under || []) if ((x - q[0]) * (x - q[0]) + (z - q[1]) * (z - q[1]) < q[2] * q[2]) return Math.min(q[3], floorOf(C.D.land, x, z)); return floorOf(C.D.land, x, z); };

// ------------------------------------------------------------ one race
export const LANES = [0, -5, 5, -10]; // friends begin side by side, m
const newFlyer = (C, style, lane, slow = 1) => { const q = C.start, l = Math.sqrt(q.dx * q.dx + q.dz * q.dz) || 1; return { style, slow, x: q.x - q.dz / l * lane, y: q.y, z: q.z + q.dx / l * lane, yaw: atan2(q.dx, q.dz), pitch: 0, v: 8, wx: 0, wy: 0, wz: 0, roll: 0, boost: 0, wait: 0, hold: '', had: 0, back: C.parcels.map(() => 0), fx: Object.fromEntries(KINDS.map(k => [k, 0])), to: -1, rings: C.rings.map(() => 0), i: 0, s: 0, next: 0, done: 0, low: false, wind: 0, was: 0, ready: 0 }; };
export function createRace({ course, seed = 1, style = 'umbrella', rivals = 0, company = false, seat = 0 }) {
  const C = courseOf(course); if (!C || !FLY[style]) return null; const ev = [], flyers = [newFlyer(C, style, LANES[seat] || 0)]; for (let i = 0; i < rivals; i++) flyers.push(newFlyer(C, STYLES[Math.floor(dice(seed, 40 + i) * 2)], [-7, 7, -13][i], [.985, .955, .92][i]));
  const R = { C, seed, flyers, ev, n: 0, t: 0, over: false, company: company || rivals > 0 }, say = (type, f, o) => ev.push({ type, who: flyers.indexOf(f), ...o });
  function strike(f, kind, from) { // somebody's parcel reaches f. A coat of cloud takes one
    if (f.done) return; if (f.fx.cloud > 0) { f.fx.cloud = 0; say('saved', f, { kind }); return; } f.fx[kind] = LAST[kind]; say('struck', f, { kind, from });
    if (kind === 'gong') { const g = flyers[from], a = g && g !== f ? atan2(f.x - g.x, f.z - g.z) : f.yaw + (dice(seed, R.n, 3) > .5 ? 1.4 : -1.4); f.wx += sin(a) * 15; f.wz += cos(a) * 15; f.wy += 4; }
  }
  function use(f) {
    const kind = f.hold; if (!kind) return; f.hold = ''; const me = flyers.indexOf(f); let to = [];
    if (KINDS.indexOf(kind) < SELF) { f.fx[kind] = LAST[kind]; if (kind === 'tea') f.wait = 0; } else {
      const others = flyers.filter(g => g !== f && !g.done), ahead = others.filter(g => g.s > f.s && g.s - f.s < FAR[kind]).sort((a, b) => a.s - b.s);
      to = kind === 'petals' ? ahead : kind === 'gong' ? others.filter(g => len(g.x - f.x, g.y - f.y, g.z - f.z) < FAR.gong) : ahead.slice(0, 1); if (kind === 'line') { f.fx.line = LAST.line; f.to = to.length ? flyers.indexOf(to[0]) : -1; } else for (const g of to) strike(g, kind, me);
    } say('use', f, { kind, to: to.map(g => flyers.indexOf(g)) });
  }
  function fly(f, I) {
    const S = FLY[f.style], X = f.fx, me = flyers.indexOf(f), ox = f.x, oy = f.y, oz = f.z; for (const k of KINDS) X[k] = Math.max(0, X[k] - DT);
    f.boost = Math.max(0, f.boost - DT); if (f.boost <= 0) f.wait = Math.max(0, f.wait - DT * (X.tea > 0 ? 3 : 1)); if (I.boost && !f.was && f.wait <= 0 && f.boost <= 0) { f.boost = BOOST.on; f.wait = BOOST.wait; say('boost', f); } f.was = I.boost ? 1 : 0;
    if (I.use && !f.ready) use(f); f.ready = I.use ? 1 : 0;
    const sx = clamp(I.x, -8, 8) / 8, sy = clamp(I.y, -8, 8) / 8, fine = a => a * (.45 + .55 * (a < 0 ? -a : a)); // a little push steers finely
    f.roll += (fine(sx) - f.roll) * .24; f.yaw = wrap(f.yaw - f.roll * S.turn * DT); f.pitch += (fine(sy) * .82 - f.pitch) * .15;
    const go = S.fast * f.slow * (f.boost > 0 ? S.push : 1) * (X.swift > 0 ? 1.38 : 1) * (X.line > 0 ? 1.3 : 1) * (X.steam > 0 ? .76 : 1) * (f.low ? .85 : 1) - 5 * sin(f.pitch); f.v += (go - f.v) * (go > f.v ? .09 : .04);
    // the wind: along a stream, up in a column, and a gust from the side that comes and goes
    let wx = 0, wy = 0, wz = 0, wind = 0; for (const T of C.streams) { let d = 1e9, q = null; for (const p of T.l) { const a = (f.x - p.x) * (f.x - p.x) + (f.y - p.y) * (f.y - p.y) + (f.z - p.z) * (f.z - p.z); if (a < d) { d = a; q = p; } } if (q && d < T.r * T.r + 16) { wx += q.dx * T.v; wy += q.dy * T.v; wz += q.dz * T.v; wind = 1; } }
    for (const q of C.lifts) if (f.y > q[3] && f.y < q[4] && (f.x - q[0]) * (f.x - q[0]) + (f.z - q[1]) * (f.z - q[1]) < q[2] * q[2]) { wy += q[5]; wind = 2; }
    for (const q of C.gusts) { const k = gustAt(q, R.t); if (k > 0 && len(f.x - q.x, f.y - q.y, f.z - q.z) < q.r) { wx += q.dx * q.v * k; wz += q.dz * q.v * k; wind = 3; } }
    if (wind && wind !== f.wind) say('wind', f, { kind: wind }); f.wind = wind; f.wx += (wx * S.wind - f.wx) * .1; f.wy += (wy * S.wind - f.wy) * .1; f.wz += (wz * S.wind - f.wz) * .1;
    const cp = cos(f.pitch); f.x += (sin(f.yaw) * cp * f.v + f.wx) * DT; f.y += (sin(f.pitch) * f.v + f.wy) * DT; f.z += (cos(f.yaw) * cp * f.v + f.wz) * DT;
    const low = lowAt(C, f.x, f.z) + 1.6; f.low = f.y < low; if (f.low) { f.y += Math.min(low - f.y, 24 * DT); if (f.pitch < 0) f.pitch *= .6; } if (f.y > 95) f.y = 95;
    // how far along: the nearest piece of the line, a little behind you or ahead
    let best = 1e9, n = f.i; for (let i = Math.max(0, f.i - 6); i < Math.min(C.way.length, f.i + 45); i++) { const p = C.way[i], d = (f.x - p.x) * (f.x - p.x) + (f.y - p.y) * (f.y - p.y) + (f.z - p.z) * (f.z - p.z); if (d < best) { best = d; n = i; } } f.i = n; f.s = C.way[n].s;
    if (best > ASTRAY * ASTRAY) { const q = C.way[n], a = wrap(atan2(q.x - f.x, q.z - f.z) - f.yaw); f.yaw = wrap(f.yaw + clamp(a * 2, -2.1, 2.1) * DT); if (!f.astray) { f.astray = 1; say('back', f); } } else if (best < 6400) f.astray = 0; // nobody flies away for ever: a little quicker than your thumb, until you come nearer
    if (f.s > C.hole[0] && f.s < C.hole[1]) { const q = C.way[n], a = (f.x - q.x) * q.dx + (f.y - q.y) * q.dy + (f.z - q.z) * q.dz, ux = f.x - q.x - q.dx * a, uy = f.y - q.y - q.dy * a, uz = f.z - q.z - q.dz * a, d = len(ux, uy, uz); if (d > 7.6 && d < 10.5) { const k = 1 - 7.6 / d; f.x -= ux * k; f.y -= uy * k; f.z -= uz * k; } } // in the hollow rock: you slide along its wall
    const through = (q, r) => { const a = (ox - q.x) * q.dx + (oy - q.y) * q.dy + (oz - q.z) * q.dz, b = (f.x - q.x) * q.dx + (f.y - q.y) * q.dy + (f.z - q.z) * q.dz; if (a < 0 === b < 0) return -1; const k = a / (a - b); return len(ox + (f.x - ox) * k - q.x, oy + (f.y - oy) * k - q.y, oz + (f.z - oz) * k - q.z) < r ? k : -1; };
    const wide = REACH * (X.glow > 0 ? 1.8 : 1); for (let i = 0; i < C.rings.length; i++) { const q = C.rings[i]; if (!f.rings[i] && q.s < f.s - 60) { f.rings[i] = 2; say('miss', f, { i }); continue; } /* a very wide turn carried you past it: it would stay the next one for ever. Here and not on the page, because the next ring also steers you (round, astray) */ if (f.rings[i] === 1 || q.s < f.s - 60 || q.s > f.s + 60) continue; if (through(q, q.r * wide) >= 0) { f.rings[i] = 1; say('ring', f, { i }); } else if (!f.rings[i] && f.s > q.s + 12) { f.rings[i] = 2; say('miss', f, { i }); } } // 2: behind you, but whoever turns round still gets it
    { const q = C.rings[f.next]; f.round = q && !f.rings[f.next] && len(f.x - q.x, f.y - q.y, f.z - q.z) < 30 ? (f.round || 0) + 1 : 0; if (f.round > ROUND / DT) { f.round = 0; f.rings[f.next] = 2; say('miss', f, { i: f.next }); } } // a late thumb flies circles round a ring for ever: then the next one calls
    while (f.next < C.rings.length && f.rings[f.next]) f.next++;
    for (let i = 0; i < C.parcels.length; i++) { if (f.back[i] > 0) { f.back[i] = Math.max(0, f.back[i] - DT); continue; } const q = C.parcels[i]; if (len(f.x - q.x, f.y - q.y, f.z - q.z) < FLOAT * .62) { f.back[i] = BACK; if (!f.hold) { f.hold = KINDS[Math.floor(dice(seed, me * 97 + 11, f.had++) * (R.company ? KINDS.length : SELF))]; f.at = R.n; } say('parcel', f, { i, kind: f.hold }); } }
    if (R.t > 20) { const k = through(C.end, C.end.r); if (k >= 0) { f.done = R.t + k * DT; for (let i = 0; i < f.rings.length; i++) if (f.rings[i] !== 1) f.rings[i] = 2; f.missed = f.rings.filter(v => v === 2).length; f.time = f.done + f.missed * FINE; say('finish', f); } }
  }
  R.hit = (kind, from = -1) => { if (KINDS.indexOf(kind) >= SELF && kind !== 'line') strike(flyers[0], kind, from); };
  R.step = I => { ev.length = 0; for (let i = 0; i < flyers.length; i++) { const f = flyers[i]; if (!f.done) fly(f, i ? pilot(R, f, i) : I); } R.n++; R.t = R.n * DT; R.over = !!flyers[0].done || R.t >= LONGEST; return R; };
  R.settle = () => { while (flyers.some(f => !f.done) && R.n < LONGEST / DT) { const me = flyers[0].done; if (!me) break; R.step(STILL); } return R; }; // you are there: who is still in the air comes in too, so the places are right
  return R;
}
const STILL = { x: 0, y: 0, boost: 0, use: 0 };
export const gustAt = (q, t) => { const k = (t + q.x * .13) % q.every / q.every; return k < .45 ? sin(k / .45 * PI) : 0; };
// the computer's flyers: the same flight and the same buttons as you. They look at the next ring and a bit past it, and are not perfect
export function pilot(R, f, me, sharp = false) {
  const { C } = R, l = C.rings; let n = f.next; if (n < l.length && (f.x - l[n].x) * l[n].dx + (f.y - l[n].y) * l[n].dy + (f.z - l[n].z) * l[n].dz > 0 && f.s > l[n].s - 15) n++; /* it is behind you: on, not round it */ const q = l[n] || C.end, d = len(q.x - f.x, q.y - f.y, q.z - f.z), near = C.at(Math.min(C.long - 1, f.s + 26)), k = clamp((d - 24) / 30, 0, 1); // far from a ring along the line, near it straight at its middle
  const off = sharp ? 0 : (dice(R.seed, me * 31 + 5, f.next) - .5) * (dice(R.seed, me, f.next) < .1 * me ? 15 : 5), tx = q.x + (near.x - q.x) * k - q.dz * off, ty = q.y + (near.y - q.y) * k, tz = q.z + (near.z - q.z) * k + q.dx * off;
  const dx = tx - f.x, dy = ty - f.y, dz = tz - f.z, a = wrap(atan2(dx, dz) - f.yaw - 0), e = atan2(dy - f.wy * .5, Math.sqrt(dx * dx + dz * dz)), on = a < .22 && a > -.22 && [30, 55, 80].every(m => { const p = C.at(Math.min(C.long - 1, f.s + m)), b = wrap(atan2(p.dx, p.dz) - f.yaw); return b < .6 && b > -.6; }); // no boost into a bend
  return { x: Math.round(clamp(-a * 3.4, -1, 1) * 8), y: Math.round(clamp(e * 2, -1, 1) * 8), boost: on && f.wait <= 0 && R.t > 1.5 + me ? 1 : 0, use: f.hold && R.n - (f.at || 0) > 40 + 70 * dice(R.seed, me, f.had) ? 1 : 0 };
}

// ------------------------------------------------------------ what the thumb did, as text: two letters for every HOLD steps
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const pack = I => { const n = ((I.x + 8) * 17 + I.y + 8) * 4 + (I.boost ? 1 : 0) + (I.use ? 2 : 0); return AZ[n >> 6] + AZ[n & 63]; };
export function createLog() { const l = [], hits = []; return { put: I => { l.push(pack(I)); }, hit(step, kind) { if (hits.length < 40) hits.push([step, KINDS.indexOf(kind)]); }, hits, get text() { return l.join(''); } }; }
export function replay({ course, seed, style, rivals = 0, company = false, seat = 0, log, hits = [] }) {
  if (typeof log !== 'string' || log.length % 2 || log.length > LONGEST / DT / HOLD * 2 || !/^[\w-]*$/.test(log)) return null; const R = createRace({ course, seed, style, rivals, company, seat }); if (!R) return null;
  if (!Array.isArray(hits) || hits.length > 40 || !company && hits.length) return null; let h = 0; for (let i = 0; i < hits.length; i++) { const q = hits[i]; if (!Array.isArray(q) || !Number.isInteger(q[0]) || q[0] < (i ? hits[i - 1][0] : 0) || !(q[1] >= SELF && q[1] < KINDS.length)) return null; }
  for (let i = 0; i < log.length; i += 2) { const n = AZ.indexOf(log[i]) * 64 + AZ.indexOf(log[i + 1]), m = n >> 2, x = Math.floor(m / 17) - 8, y = m % 17 - 8; if (n >= 1156) return null; const I = { x, y, boost: n & 1, use: n >> 1 & 1 }; for (let k = 0; k < HOLD; k++) { while (h < hits.length && hits[h][0] <= R.n) R.hit(KINDS[hits[h++][1]]); R.step(I); if (R.over) { const f = R.flyers[0], steps = R.n; if (f.done) R.settle(); return f.done && i >= log.length - 2 ? { flown: round(f.done), rings: f.rings.map(v => (v === 1 ? 1 : 0)), missed: f.missed, time: round(f.time), place: 1 + R.flyers.filter(g => g !== f && g.done && g.time < f.time).length, steps } : null; } } }
  return null;
}
const round = v => Math.round(v * 100) / 100;

// ------------------------------------------------------------ at the service
const KEEPS = 30 * 60000, SLACK = 1500;
export function goSkyrace(x, no) {
  const { p, now, args: a } = x, was = p.skyrace && typeof p.skyrace === 'object' ? p.skyrace : {}, o = p.skyrace = { n: Number.isSafeInteger(was.n) ? was.n : 0, run: was.run || null, best: was.best && typeof was.best === 'object' ? was.best : {}, ...(was.past && typeof was.past === 'object' ? { past: was.past } : {}) };
  if (a.do === 'start') { if (!courseOf(a.course) || !STYLES.includes(a.style) || !Number.isInteger(a.rivals) || a.rivals < 0 || a.rivals > RIVALS || a.seat !== undefined && !(a.company === true && Number.isInteger(a.seat) && a.seat >= 0 && a.seat < LANES.length)) no('bad'); const run = o.run = { id: ++o.n, course: a.course, style: a.style, rivals: a.rivals, company: a.company === true, seat: a.seat || 0, seed: Math.floor(x.roll() * 2147483648), at: now }; return { ticket: { id: run.id, seed: run.seed } }; }
  if (a.do !== 'end') no('bad'); const run = o.run; if (!run || run.id !== a.ticket || now - run.at > KEEPS) no('gone');
  const r = replay({ ...run, log: a.log, hits: a.hits }); if (!r || now - run.at + SLACK < r.steps * DT * 1000) no('bad'); // not a flight, or faster than time goes
  o.run = null; const kept = Object.hasOwn(o.best, run.course) ? o.best[run.course] : null, v = COURSES[run.course].v, had = kept?.v === v ? kept : null, better = !had || r.time < had.time; if (kept && !had) o.past = { ...o.past, [run.course + '.' + (kept.v || 1)]: kept }; /* the course changed: the old record stays in the save under its own name */ if (better) o.best = { ...o.best, [run.course]: { time: r.time, flown: r.flown, missed: r.missed, style: run.style, v } }; x.part('skyrace');
  return { time: r.time, flown: r.flown, rings: r.rings, missed: r.missed, place: r.place, had: had?.time ?? null, better };
}
