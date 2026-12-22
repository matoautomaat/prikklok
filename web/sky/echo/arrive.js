// CLOUD GARDEN: arriving somewhere. Every time you walk into another part of the isles there is a small film: the lens comes
// close, you turn to it with the wind in your hair and look up; then it shoots back and up until the whole place lies before
// you, with its name over it; and it comes home behind you while you already walk on. A touch ends it, never with a jerk.
//
//   createArrive({ W, C, w, cam, audio, fx, me, root, lang, visit }) -> {
//     update(dt, t)          first thing in every picture. true: the hands are still (the last part, home behind you, you walk already)
//     pose(X)                after X.yaw is set, before people.pose: turns you round to the lens and lets you look up
//     play(key, { first })   by hand; skip(); hold(on) while something else plays; dispose()
//     playing, key }         playing: the lens is still mine
//   me: where you are drawn (x y z yaw vx vz ground glide lift vine rail climb sinking). audio: the sounds, or a function that gives them.
//   visit(key) -> true the first time ever you are there (profile.js); without it: the first time since you started.
//
// The lens is nothing but six numbers round you: the turn, the height (an angle), the distance, how far you stand beside and
// under the middle of the picture, and the width. The follow camera is read in the same six every picture, so the way there
// and back starts and ends exactly in it. It needs one thing of camera.js: cam.take(f): f(camera) is called when the follow
// camera has put the lens in its place; cam.release() stops that. Without it there is only the name and the light.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { texts } from '../texts.js';

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, wrap = a => a - TAU * Math.round(a / TAU);
const smooth = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (u * (u * 6 - 15) + 10));              // from rest to rest
export const boom = u => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) ** 5 * (1 + 5 * u));               // off like a shot, and a long soft end
const ramp = (t, T) => (t <= 0 ? 0 : t < T ? t * t / (2 * T) : t - T / 2);                          // starts to move and goes on at the same pace
const A = 0, E = 1, D = 2, H = 3, V = 4, F = 5, HEAD = 1.12;                                        // the six numbers; HEAD: what they turn round, metres above your feet

// in: coming close. hit: the moment. boom: how long it flies. out: from here you walk again. home: how long the way back is
export const LONG = { in: 1.1, hit: 1.9, boom: 1.15, out: 4.0, home: 1.35 }, SHORT = { in: 0.64, hit: 0.86, boom: 0.85, out: 1.9, home: 0.85 };
const EDGE = 2.6, AGAIN = 40, REST = 5, SKIP = 0.5; // metres over a border before it counts; seconds in which going back is no arrival; seconds between two films; a touch: home in so many seconds

// ------------------------------------------------------------ the zones
// far, up: how far the lens flies and how high (an angle). low: how far under the middle you stand. fov: the width when it hangs still.
// lag: what comes later in the flight (turn, height, distance; a part of it): that bends the way it flies.   swing: it turns on, slowly
// marks: what you must see, the first ones first: a thing of C.decor, 'falls', 'top' (the highest land), or a wonder, with the height to look at.
// air: what blows along (see flurry); ink: the letters from top to bottom, and their shade; glow: the light of the moment
export const ZONES = {
  camp: { name: ['Thuiseiland', '家园岛'], say: ['Hier brandt altijd een licht voor jou', '这里总有一盏灯为你亮着'], far: 17, up: 0.4, fov: 52, lag: [0, 0.06, 0], swing: 0.03, marks: { pavilion: 3.6, campfire: 0.5, elder_b: 6 }, air: 'petal', dust: ['#FFD978', '#FFF1C4'], burst: 'petals', ink: ['#FFFBEA', '#F9CF78', '#5A3512'], glow: '255,226,160', mark: 'M12 3v2M8 5h8l1.600 3v7L16 18H8l-1.600-3V8zM12 18v3M9.500 8v7M14.500 8v7' },
  meadow: { name: ['Bloemenweide', '花野'], say: ['De wind kent hier elke bloem bij naam', '风记得每一朵花的名字'], far: 21, up: 0.36, fov: 54, lag: [0.05, 0.3, 0], swing: -0.035, marks: { sleeper: 2.5, bridge_w: 0.5, tree_gold: 4, tree_round: 3 }, air: 'petal', dust: ['#FFB3C4', '#FFF6DC'], burst: 'petals', ink: ['#FFFFFF', '#C6F0A2', '#1C4B38'], glow: '255,250,214', mark: 'M12 13.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4M12 9.500c-3-3-1.500-6 0-6.500 1.500.5 3 3.500 0 6.500M13.900 11c3.600-2 6-.300 6.300 1.400-1 1.300-4.200 1.600-6.300-1.400M12.800 13.300c3.400 2.300 2.600 5.300 1.200 6.200-1.600-.300-3-3.300-1.200-6.200M11.200 13.300c-3.400 2.300-2.600 5.300-1.200 6.200 1.600-.300 3-3.300 1.200-6.200M10.100 11c-3.600-2-6-.300-6.300 1.400 1 1.300 4.200 1.600 6.300-1.400' },
  grove: { name: ['Fluisterbos', '低语林'], say: ['Loop zacht, het bos luistert mee', '轻轻走，树林在倾听'], far: 12, up: 0.2, low: 0.42, fov: 62, lag: [0.1, 0, 0.06], swing: 0.045, marks: { elder_a: 7, elder_b: 5, shroom_m: 1 }, air: 'fly', dust: ['#8FF0E4', '#FFD98A'], burst: 'fireflies', ink: ['#F2FFFC', '#8FE0E8', '#1B1748'], glow: '150,226,232', mark: 'M12 21v-8M12 15l-3.500-3M12 17l3.500-3M12 13c-5 0-7-2.600-7-4.600C5 5.600 8 3 12 3s7 2.600 7 5.400c0 2-2 4.600-7 4.600' },
  falls: { name: ['Duizend watervallen', '千瀑'], say: ['Waar het water leert vliegen', '水在这里学会了飞翔'], far: 21, up: 0.36, fov: 56, lag: [0.08, 0, 0.12], swing: 0.03, marks: { upfall: 6, falls: 0, top: 2 }, air: 'mist', dust: ['#FFFFFF', '#BFF4F4'], burst: 'water', ink: ['#FFFFFF', '#98E8EC', '#0E4A5C'], glow: '226,252,250', mark: 'M12 3c3.600 4.600 5.500 7.700 5.500 10.500a5.500 5.500 0 0 1-11 0C6.500 10.700 8.400 7.600 12 3M9.200 13.800c0 1.700 1 2.900 2.600 3.200' },
  ember: { name: ['Ovenheuvels', '窑丘'], say: ['De klei bewaart de warmte van de zon', '陶土里藏着太阳的余温'], far: 18, up: 0.38, fov: 54, lag: [0, 0.14, 0.04], swing: -0.04, marks: { kiln: 2.6, tree_maple: 3.4, top: 1 }, air: 'ember', dust: ['#FFB04A', '#FF6A2C'], burst: 'sparks', ink: ['#FFF6DC', '#FFA653', '#571C0A'], glow: '255,206,140', mark: 'M12 3c.600 3.400 5 5.200 5 10a5 5 0 0 1-10 0c0-2 1-3.300 2-4.300.200 1.600.900 2.400 1.700 2.700C10.200 8.300 10.800 5.200 12 3M12 18c-1.500 0-2.300-1-2.300-2.200 0-1.300 1.300-2 2.300-3.300 1 1.300 2.300 2 2.300 3.300C14.300 17 13.500 18 12 18' },
  crags: { name: ['Kristalrotsen', '晶岩'], say: ['Zo hoog dat zelfs de stilte klinkt', '高处，连寂静也有回声'], far: 27, up: 0.3, fov: 58, lag: [0.16, 0.05, 0], swing: 0.04, edge: true, marks: { top: 2, gem_l: 3, spire: 9 }, air: 'glint', dust: ['#E3D4FF', '#A8F4F0'], burst: 'stars', ink: ['#FFFFFF', '#CDB9FF', '#2A2F66'], glow: '232,226,255', mark: 'M12 3l3.600 5.500L12 21 8.400 8.500zM8.400 8.500h7.200M17.500 11l2 3-2.500 6-2.600-4.500M6.500 11l-2 3 2.500 6 2.600-4.500' },
  moon: { name: ['Inktvijver', '墨池'], say: ['De maan schrijft hier met inkt', '月光落墨，夜自成诗'], far: 15, up: 0.3, fov: 58, lag: [0.04, 0.16, 0], swing: -0.03, marks: { inkgate: 4.5, water: 0 }, air: 'ink', dust: ['#DCE6FF', '#8E9CC8'], burst: 'puff', ink: ['#FFFFFF', '#BFCDF4', '#060A20'], glow: '206,220,255', mirror: true, mark: 'M15.500 3.800A8.500 8.500 0 1 0 20.200 15 7.200 7.200 0 0 1 15.500 3.800' },
  resto: { name: ["Chen's Garden", '华丽宫酒楼'], say: ['Er is altijd een tafel voor je vrij', '总有一张桌子留给你'], far: 24, up: 0.3, fov: 60, lag: [0.04, 0.12, 0], swing: 0.03, marks: { house: 4, sign: 3 }, air: 'petal', dust: ['#FFD978', '#FF8A5C'], burst: 'petals', ink: ['#FFF6DC', '#FFC56B', '#4A1410'], glow: '255,220,160', mark: 'M12 3C8.500 6 5 7.200 3 7.500c1 1.500 2.300 2 3.500 2V20M12 3c3.500 3 7 4.200 9 4.500-1 1.500-2.300 2-3.500 2V20M6.500 11h11M10 20v-5h4v5M3.500 20h17' },
};

// ------------------------------------------------------------ what is in the way of the lens
// Crowns and roofs are not in the rules (you walk under them), but the lens must not fly through them. Round things: how wide, from, to
const LEAFY = { tree_round: [2, 1.1, 4.5], tree_gold: [2.3, 1.2, 4.8], tree_maple: [2.2, 1, 4], bamboo: [1.2, 0, 5.6], bush: [1, 0, 1.1], elder_a: [7, 7, 16.5], elder_b: [5.6, 5.3, 12.5], pavilion: [4.7, 3.2, 6.9], kiln: [2.3, 0, 3.8], kiln_s: [1.3, 0, 2.2], gem_l: [1.6, 0, 5], gem_m: [1, 0, 2.2], spire: [1.7, 0, 14] };
const SLIM = { lantern_post: [0.9, 0, 2.8], inkgate: [3.9, 0, 7.2], root_arch: [3.4, 0, 4], t_lanterntree: [1.8, 0, 4], t_mill: [1.8, 0, 4], t_kite: [1.8, 0, 6] }; // you see past these, but the lens stays out of them
export function createSight(C) {
  const list = []; for (const d of C.decor || []) { const q = LEAFY[d.name] || SLIM[d.name], s = d.s || 1; if (q) list.push({ x: d.x, z: d.z, r: q[0] * s, y0: d.y + q[1] * s, y1: d.y + q[2] * s, slim: !LEAFY[d.name] }); }
  for (const l of C.lanterns || []) list.push({ x: l.x, z: l.z, r: 0.9, y0: l.y, y1: l.y + 2.8, slim: true });
  const flat = s => !s.gone && !s.rail;
  // is the lens in something here? pad: so much air it needs
  function solid(x, y, z, pad = 0.35) {
    for (const s of C.near(x, z)) {
      if (!flat(s)) continue; let top, d;
      if (s.kind === 'land') { if (x < s.x0 - pad || x > s.x1 + pad || z < s.z0 - pad || z > s.z1 + pad || y > s.y + 6) continue; d = s.sd(x, z); if (d > pad) continue; top = s.top(x, z); if (y < top + pad && y > top - s.h - 2.5 - pad) return true; continue; } // under an island its rock hangs down
      if (s.kind === 'cyl') { d = Math.hypot(x - s.cx, z - s.cz) - s.r; top = s.cy; }
      else { const dx = x - s.cx, dz = z - s.cz; d = Math.max(Math.abs(dx) - s.hx, Math.abs(dz) - s.hz); top = s.kind === 'ramp' ? s.y0 + (s.y1 - s.y0) * clamp((dx * s.ux + dz * s.uz) / (2 * s.lhz) + 0.5) : s.cy; }
      if (d < pad && y < top + pad && y > top - s.h - pad) return true;
    }
    return false;
  }
  const leaf = (x, y, z, pad = 0.35) => { for (const o of list) if (y > o.y0 - pad && y < o.y1 + pad && (x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + pad) ** 2) return true; return false; };
  // does the straight line from a to b go through leaves or a roof?
  function hidden(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, q = dx * dx + dz * dz || 1e-9;
    for (const o of list) { if (o.slim) continue; const ex = ax - o.x, ez = az - o.z, b = ex * dx + ez * dz, c = ex * ex + ez * ez - o.r * o.r, n = b * b - q * c; if (n <= 0) continue; const s = Math.sqrt(n), u0 = Math.max(0, (-b - s) / q), u1 = Math.min(1, (-b + s) / q); if (u0 >= u1) continue; const y0 = ay + dy * u0, y1 = ay + dy * u1; if (Math.max(y0, y1) > o.y0 && Math.min(y0, y1) < o.y1) return true; }
    return false;
  }
  // how far you see from a towards b: 0..1
  function clear(ax, ay, az, bx, by, bz, pad = 0.1) {
    const l = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(1, Math.ceil(l / 0.6)); for (let i = 1; i <= n; i++) { const u = i / n; if (solid(ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u, pad)) return (i - 1) / n; } return 1;
  }
  // the highest thing under a point; -1e9: only clouds
  function ground(x, z, y) { let t = -1e9; for (const s of C.near(x, z)) { if (!flat(s)) continue; let h; if (s.kind === 'land') { if (s.sd(x, z) > 0) continue; h = s.top(x, z); } else if (s.kind === 'cyl') { if (Math.hypot(x - s.cx, z - s.cz) > s.r) continue; h = s.cy; } else { const dx = x - s.cx, dz = z - s.cz; if (Math.abs(dx) > s.hx || Math.abs(dz) > s.hz) continue; h = s.kind === 'ramp' ? s.y0 + (s.y1 - s.y0) * clamp((dx * s.ux + dz * s.uz) / (2 * s.lhz) + 0.5) : s.cy; } if (h <= y && h > t) t = h; } return t; }
  return { solid, leaf, hidden, clear, ground, free: (x, y, z, pad) => !solid(x, y, z, pad) && !leaf(x, y, z, pad) };
}

// ------------------------------------------------------------ the six numbers
const O = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0 };
function eyeOf(q, x, y, z) { const d = Math.exp(q[D]), c = Math.cos(q[E]) * d; O.x = x + Math.sin(q[A]) * c; O.y = y + Math.sin(q[E]) * d; O.z = z + Math.cos(q[A]) * c; const yaw = q[A] + Math.PI + q[H], p = q[V] - q[E], k = Math.cos(p); O.fx = Math.sin(yaw) * k; O.fy = Math.sin(p); O.fz = Math.cos(yaw) * k; return O; }
export function readLens(cam, x, y, z, o) { // the real camera, in the six numbers. o[A] goes on from what it was: it never jumps a whole turn
  const p = cam.position, q = cam.quaternion, rx = p.x - x, ry = p.y - y, rz = p.z - z, d = Math.max(0.05, Math.hypot(rx, ry, rz)), fx = -2 * (q.x * q.z + q.w * q.y), fy = -2 * (q.y * q.z - q.w * q.x), fz = -(1 - 2 * (q.x * q.x + q.y * q.y));
  const a = Math.atan2(rx, rz), e = Math.asin(clamp(ry / d, -1, 1)); o[A] += wrap(a - o[A]); o[E] = e; o[D] = Math.log(d); o[H] = wrap(Math.atan2(fx, fz) - a - Math.PI); o[V] = Math.asin(clamp(fy, -1, 1)) + e; o[F] = cam.fov; return o;
}
function setLens(cam, q, x, y, z) { const o = eyeOf(q, x, y, z); cam.position.set(o.x, o.y, o.z); cam.lookAt(o.x + o.fx, o.y + o.fy, o.z + o.fz); if (Math.abs(cam.fov - q[F]) > 1e-6) { cam.fov = q[F]; cam.updateProjectionMatrix(); } }

// ------------------------------------------------------------ looking for the best picture of a place
// Where the lens could hang: (turn, distance, height) round the best guess, the likely ones first.
const TRY = []; for (const a of [0, 0.24, -0.24, 0.5, -0.5, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7]) for (const d of [1, 0.8, 1.22, 0.62]) for (const e of [1, 0.68, 1.4]) TRY.push([a, d, e]);
const price = ([a, d, e]) => Math.abs(a) * 0.55 + Math.abs(Math.log(d)) * 0.8 + Math.abs(Math.log(e)) * 0.5; TRY.sort((p, q) => price(p) - price(q));

export function createScout(C, sight, aspect) {
  const marks = new Map(), B = new Float64Array(6), Q = new Float64Array(6), S = { on: false, key: '', x: 0, y: 0, z: 0, i: 0, n: 0, score: -1e9, pick: -1, first: -1, best: B, mark: null, tried: 0 }, from = new Float64Array(6), home = new Float64Array(6), W = [0, 0, 0, 0, 0, 0];
  // what there is to see in a zone, the most important first
  function marksOf(key) {
    if (marks.has(key)) return marks.get(key); const z = ZONES[key], area = C.areas.find(a => a.key === key), l = [], of = (x, zz) => C.areaAt(x, zz)?.key === key, view = area.view; let n = 0;
    if (view) l.push({ x: view.lx, y: view.ly, z: view.lz, w: 1.4 });
    for (const k in z.marks) {
      const up = z.marks[k], w = 1 / (1 + n++ * 0.6);
      if (k === 'falls') { for (const f of C.falls || []) if (of(f.x, f.z)) l.push({ x: f.x, y: f.y - Math.min(3, f.drop / 2), z: f.z, w }); }
      else if (k === 'water') { for (const f of C.water || []) if (of(f.x, f.z)) l.push({ x: f.x, y: f.y, z: f.z, w }); }
      else if (k === 'top') { let b = null; for (const s of C.solids) if (s.kind === 'land' && of(s.x, s.z) && (!b || s.y > b.y)) b = s; if (b) l.push({ x: b.x, y: b.y + up, z: b.z, w }); }
      else { for (const d of C.decor || []) if (d.name === k && of(d.x, d.z)) l.push({ x: d.x, y: d.y + up * (d.s || 1), z: d.z, w }); for (const s of C.solids) if (s.look === k && of(s.x, s.z)) l.push({ x: s.x, y: s.y + up, z: s.z, w }); for (const q of C.wonders || []) if (q.kind === k && of(q.x, q.z)) l.push({ x: q.x, y: q.y + up, z: q.z, w }); }
    }
    if (!l.length) l.push({ x: area.x, y: (area.y || 0) + 3, z: area.z, w: 0.5 }); marks.set(key, l); return l;
  }
  // how good is a picture? Everything a photographer looks at, in a few numbers
  const N = { x: 0, y: 0 }, half = f => Math.tan(f * Math.PI / 360);
  function onPicture(o, x, y, z, th, as) { const rx = x - o.x, ry = y - o.y, rz = z - o.z, l = Math.hypot(o.fx, o.fz), sx = -o.fz / l, sz = o.fx / l, ux = -o.fy * o.fx / l, uy = l, uz = -o.fy * o.fz / l, d = rx * o.fx + ry * o.fy + rz * o.fz; if (d < 0.5) return false; N.x = (rx * sx + rz * sz) / (d * th * as); N.y = (rx * ux + ry * uy + rz * uz) / (d * th); return true; } // -1..1, up and right are more
  function look(i, q) { // number i of the list, as six numbers; the mark it is about
    const l = marksOf(S.key), z = ZONES[S.key], as = aspect(), tall = as < 0.85, [a, d, e] = TRY[Math.floor(i / 2) % TRY.length]; let m = null, g = -1; // the two marks that are worth most from here
    for (let k = i % 2; k >= 0; k--) { let v = -1, b = null; for (const c of l) { const s = Math.hypot(c.x - S.x, c.z - S.z), w = c.w * (s < 5 ? s / 8 : 1) / (1 + Math.abs(s - 24) / 40); if (w > v && (g < 0 || w < g)) { v = w; b = c; } } if (!b) break; m = b; g = v; }
    const dx = S.x - m.x, dz = S.z - m.z, near = Math.hypot(dx, dz) < 3; q[A] = (near ? home[A] : Math.atan2(dx, dz)) + a; q[D] = Math.log(z.far * d * (tall ? 0.9 : 1)); q[E] = clamp(z.up * e, 0.06, 0.95); q[F] = z.fov + (tall ? 10 : 0);
    const o = eyeOf(q, S.x, S.y + HEAD, S.z), th = half(q[F]), hw = Math.atan(th * as), to = wrap(Math.atan2(m.x - o.x, m.z - o.z) - Math.atan2(S.x - o.x, S.z - o.z)); q[H] = Math.abs(to) > 1.6 ? 0 : clamp(to * 0.55 + (Math.abs(to) < 0.12 ? (a < 0 ? -0.2 : 0.2) * hw : 0), -0.6 * hw, 0.6 * hw); q[V] = Math.atan((z.low || 0.52) * th); return m;
  }
  const along = (q, u, lag, o) => { for (let k = 0; k < 6; k++) { const l = k < 3 ? lag[k] : 0; o[k] = mix(from[k], q[k], boom(clamp((u - l) / (1 - l)))); } };
  function judge(i) {
    const m = look(i, Q), z = ZONES[S.key], [a, d, e] = TRY[Math.floor(i / 2) % TRY.length], th = half(Q[F]), as = aspect(); let v = -price([a, d, e]) * 0.5; W[0] = O.x; W[1] = O.y; W[2] = O.z;
    const o = eyeOf(Q, S.x, S.y + HEAD, S.z), ex = o.x, ey = o.y, ez = o.z; if (!sight.free(ex, ey, ez, 1)) return -9;
    if (sight.hidden(ex, ey, ez, S.x, S.y + HEAD, S.z) || sight.clear(ex, ey, ez, S.x, S.y + HEAD + 0.2, S.z) < 0.97) return -8; // you must be in it
    const g = sight.ground(ex, ez, ey); if (z.edge) v += g < ey - 14 ? 0.6 : 0; else if (g > -1e8 && ey - g < 1.3) v -= 0.6;
    if (onPicture(o, m.x, m.y, m.z, th, as)) { const b = Math.max(0, Math.abs(N.x) - 0.62) + Math.max(0, Math.abs(N.y - 0.22) - 0.42); v += m.w * 1.3 * Math.max(-0.4, 1 - b * 2.2); }
    const seen = sight.hidden(ex, ey, ez, m.x, m.y, m.z) ? 0.3 : 1, far = Math.hypot(m.x - ex, m.y - ey, m.z - ez), c = sight.clear(ex, ey, ez, m.x, m.y, m.z); v += m.w * (c * far > far - 5 ? 1.1 : 0.2 * c) * seen;
    for (const k of marksOf(S.key)) if (k !== m && onPicture(o, k.x, k.y, k.z, th, as) && Math.abs(N.x) < 0.85 && Math.abs(N.y) < 0.85) v += k.w * 0.12;
    const hor = Math.tan(-(Q[V] - Q[E])) / -th * -1; v -= Math.max(0, 0.02 - hor) * 1.5 + Math.max(0, hor - 0.72) * 2.4; // the horizon: over the middle, and never out of it
    let deep = 0; for (const [nx, ny] of RAYS) { const l = Math.hypot(o.fx, o.fz), sx = -o.fz / l, sz = o.fx / l, kx = nx * th * as, ky = ny * th, x = o.fx + sx * kx - o.fy * o.fx / l * ky, y = o.fy + l * ky, zz = o.fz + sz * kx - o.fy * o.fz / l * ky, n = 26 / Math.hypot(x, y, zz); const r = sight.hidden(ex, ey, ez, ex + x * n * 0.4, ey + y * n * 0.4, ez + zz * n * 0.4) ? 0.15 : sight.clear(ex, ey, ez, ex + x * n, ey + y * n, ez + zz * n); deep += r; if (r < 0.25) v -= 0.35; } v += deep / RAYS.length * 0.9;
    // the way there from close by, and the way home
    let bad = 0; for (let k = 2; k <= 14; k++) { along(Q, k / 15, z.lag, W); const p = eyeOf(W, S.x, S.y + HEAD, S.z); if (!sight.free(p.x, p.y, p.z, 0.35)) bad++; } if (bad) return -7 + v * 0.01 - bad * 0.05; Q[A] = home[A] + wrap(Q[A] - home[A]);
    for (let k = 1; k <= 11; k++) { const u = k / 12; for (let j = 0; j < 6; j++) W[j] = mix(Q[j], home[j], u); const p = eyeOf(W, S.x, S.y + HEAD, S.z); if (!sight.free(p.x, p.y, p.z, 0.3)) bad++; } v -= bad * 0.5 + Math.abs(wrap(Q[A] - home[A])) * 0.12;
    return v;
  }
  return Object.assign(S, {
    marks: marksOf, look,
    // f: where the flight starts (close by), h: the follow camera. Both in six numbers
    begin(key, x, y, z, f, h) { const same = S.key === key && S.pick >= 0 && Math.hypot(x - S.x, z - S.z) < 9; S.first = same ? S.pick : -1; S.on = true; S.key = key; S.x = x; S.y = y; S.z = z; S.i = 0; S.score = -1e9; S.pick = -1; S.tried = 0; from.set(f); home.set(h); },
    step(n = 1) { // look at n more of them
      while (n-- > 0 && S.on) { const i = S.first >= 0 ? S.first : S.i++; S.first = -1; if (i >= TRY.length * 2) { S.on = false; break; } const v = judge(i); S.tried++; if (v > S.score) { S.score = v; S.pick = i; } }
      return S.on;
    },
    take(o) { if (S.pick < 0 || S.score < -5) return null; const m = look(S.pick, o); return m; },
  });
}
const RAYS = [[0, 0.05], [-0.7, -0.05], [0.7, -0.05], [-0.4, 0.4], [0.4, 0.4]];

// ------------------------------------------------------------ what blows past the lens
// One cloud of dots, one draw call. Everything they do follows from the time since the hit, so nothing is counted here.
const AIR = { petal: 0, fly: 1, mist: 2, ember: 3, glint: 4, ink: 5 }, LIFE = 3.4;
function createFlurry(scene, many = 110) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(many * 3), b = new Float32Array(many * 4); let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < many; i++) { a.set([R(), R() * 2 - 1, R() * 2 - 1], i * 3); b.set([R(), R(), R(), R()], i * 4); }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('seed', new THREE.BufferAttribute(b, 4));
  const uni = { t: { value: -1 }, from: { value: new THREE.Vector3() }, to: { value: new THREE.Vector3() }, side: { value: new THREE.Vector3(1, 0, 0) }, over: { value: new THREE.Vector3(0, 1, 0) }, kind: { value: 0 }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, px: { value: 400 }, amt: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 seed; uniform float t, kind, px, amt; uniform vec3 from, to, side, over, c1, c2; varying vec4 col; varying float turn, thin;
      void main() {
        float a = position.x * 1.04, w = 0.7 + 3.4 * a, life = 1.5 + 1.8 * seed.x, k = t / life, out_ = 1.0 - exp(-t * 2.4), big = kind == 2.0 ? 1.0 : 0.0;
        vec3 dir = normalize(to - from), p = mix(from, to, a) + (side * position.y + over * position.z) * w;
        p += dir * out_ * (1.2 + 2.6 * seed.y) + (side * position.y + over * position.z) * out_ * 1.6;
        float fall = kind == 0.0 ? -0.35 : kind == 3.0 ? 0.55 : kind == 1.0 ? 0.12 : kind == 4.0 ? -0.12 : 0.1;
        p += vec3(0.75 * t + 0.35 * sin(t * 2.1 + seed.z * 20.0), fall * t + 0.22 * sin(t * 1.7 + seed.w * 20.0), -0.3 * t + 0.3 * cos(t * 1.9 + seed.y * 20.0));
        vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; float d = max(0.1, -v.z);
        float size = kind == 0.0 ? 0.13 + 0.1 * seed.z : kind == 1.0 ? 0.10 + 0.08 * seed.z : kind == 2.0 ? 0.5 + 1.3 * seed.z : kind == 3.0 ? 0.07 + 0.08 * seed.z : kind == 4.0 ? 0.16 + 0.22 * seed.z * seed.z : 0.35 + 0.7 * seed.z;
        gl_PointSize = min(size * px / d, px * 0.34);
        float al = smoothstep(0.0, 0.07, t - a * 0.16) * smoothstep(1.0, 0.55, k) * smoothstep(0.5, 1.7, d) * amt; if (k > 1.0 || al < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        if (kind == 1.0) al *= 0.55 + 0.45 * sin(t * 5.0 + seed.w * 30.0); if (kind == 4.0) al *= 0.25 + 0.75 * pow(0.5 + 0.5 * sin(t * 7.0 + seed.w * 40.0), 2.0); if (kind == 2.0) al *= 0.2; if (kind == 5.0) al *= 0.24;
        col = vec4(mix(c1, c2, seed.y), al); turn = seed.w * 6.283 + t * (1.5 + 3.0 * seed.x) * (seed.z < 0.5 ? -1.0 : 1.0); thin = 0.35 + 0.65 * abs(cos(t * (2.0 + 2.5 * seed.y) + seed.x * 9.0));
      }`,
    fragmentShader: `uniform float kind; varying vec4 col; varying float turn, thin;
      void main() {
        vec2 q = gl_PointCoord * 2.0 - 1.0; float c = cos(turn), s = sin(turn), r = length(q), a, glow = 0.0; vec3 k = col.rgb;
        if (kind == 0.0) { q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); q.x /= thin; float w = 0.52 * (1.0 - q.y * q.y) * (1.0 + 0.35 * q.y); a = smoothstep(0.06, -0.06, abs(q.x) - w); k *= 0.9 + 0.22 * smoothstep(-0.8, 0.8, q.y); }
        else if (kind == 1.0) { a = pow(max(0.0, 1.0 - r), 2.0) * 0.8 + smoothstep(0.26, 0.12, r); glow = 1.0; }
        else if (kind == 3.0) { a = pow(max(0.0, 1.0 - r), 2.4) * 0.7 + smoothstep(0.34, 0.16, r); glow = 1.0; k = mix(k, vec3(1.0, 0.93, 0.7), smoothstep(0.34, 0.0, r)); }
        else if (kind == 4.0) { vec2 e = abs(q); a = max(0.0, 1.0 - r) * smoothstep(0.09, 0.0, e.x * e.y * 5.0) + smoothstep(0.24, 0.1, e.x + e.y); glow = 1.0; }
        else { a = smoothstep(1.0, 0.1, r); a *= a; glow = kind == 5.0 ? 0.35 : 0.2; }
        a = min(a, 1.0) * col.a; if (a < 0.004) discard; gl_FragColor = vec4(k, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - glow));
      }`,
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 7; o.name = 'arrive:air'; scene.add(o); let warm = 0.4; // the first pictures it is drawn as nothing: then the graphics chip knows it already
  return {
    o, uni,
    go(z, x, y, zz, eye, amount) { uni.kind.value = AIR[z.air] ?? 0; uni.c1.value.set(z.dust[0]); uni.c2.value.set(z.dust[1]); uni.from.value.set(x, y, zz); uni.to.value.set(eye.x, eye.y, eye.z); const dx = eye.x - x, dz = eye.z - zz, dy = eye.y - y, l = Math.hypot(dx, dz) || 1, n = Math.hypot(l, dy); uni.side.value.set(dz / l, 0, -dx / l); uni.over.value.set(-dy * dx / l / n, l / n, -dy * dz / l / n); uni.amt.value = amount; uni.t.value = 0; o.visible = true; },
    update(dt, px) { if (warm > 0) { warm -= dt; o.visible = warm > 0 || uni.t.value >= 0; } if (uni.t.value < 0) return; uni.t.value += dt; uni.px.value = px; if (uni.t.value > LIFE) { uni.t.value = -1; o.visible = false; } },
    stop() { uni.t.value = -1; o.visible = false; }, dispose() { scene.remove(o); g.dispose(); m.dispose(); },
  };
}

// ------------------------------------------------------------ the name
// Letters of light that come one after the other, a line that grows out of a small sign, and a line of poetry. No box, no card:
// only a shade that has no edge. Everything moves by itself (transform and opacity), so the game has nothing to do for it.
const OUT = 'cubic-bezier(.16,1,.3,1)', SVG = 'http://www.w3.org/2000/svg', SERIF = 'var(--serif, "Iowan Old Style", Palatino, Georgia, "Songti SC", "Noto Serif SC", "Noto Serif CJK SC", serif)';
function createTitle(root, zh, t) {
  const doc = root.ownerDocument, mk = (css, to, tag = 'div') => { const e = doc.createElement(tag); Object.assign(e.style, css); to?.append(e); return e; };
  const all = mk({ position: 'absolute', inset: '0', overflow: 'hidden', pointerEvents: 'none', visibility: 'hidden' }), bar = { position: 'absolute', left: '0', right: '0', height: '7.5%', background: '#05090d', willChange: 'transform' }; all.setAttribute('aria-hidden', 'true');
  const light = mk({ position: 'absolute', inset: '0', opacity: '0', willChange: 'opacity' }, all), shade = mk({ position: 'absolute', left: '0', right: '0', top: '0', height: '72%', opacity: '0', willChange: 'opacity' }, all), up = mk({ ...bar, top: '0', transform: 'translateY(-101%)' }, all), down = mk({ ...bar, bottom: '0', transform: 'translateY(101%)' }, all), box = mk({ position: 'absolute', left: '0', right: '0', top: '0', textAlign: 'center' }, all);
  root.insertBefore(all, root.querySelector?.('.sky-cloud') || null);
  let made = '', name = null, moves = [], bars = [], still = false, away = null; const timers = new Set(), later = (f, ms) => { const k = setTimeout(() => { timers.delete(k); f(); }, ms); timers.add(k); };
  const move = (e, frames, o) => { const a = e.animate?.(frames, { fill: 'both', ...o }); if (a) { a.pause(); moves.push(a); } return a; };
  const stop = l => { for (const a of l) a.cancel(); l.length = 0; };
  // build it for a zone, hidden: done while you walk towards it. short: the second time the poem stays away
  function make(key, calm, short) {
    const W = root.clientWidth || 844, Hh = root.clientHeight || 390, id = [key, calm, short, W, Hh].join(); if (made === id) return; made = id; stop(moves); still = calm; box.textContent = '';
    const z = ZONES[key], own = t('area.' + key), word = own && own !== 'area.' + key ? own : z.name[zh ? 1 : 0], [c0, c1, dark] = z.ink, tall = W < Hh, words = zh ? [word] : word.split(' '), wide = w => [...w].length * (zh ? 1.34 : 0.62), one = words.reduce((n, w) => n + wide(w) + 0.35, 0), two = tall && !zh && words.length > 1, long = two ? Math.max(...words.map(wide)) : one;
    const size = Math.round(Math.min(Math.max(Hh * (tall ? 0.085 : 0.165), 40), W * 0.86 / long, 104)), T = short ? 0.72 : 1; box.style.top = tall ? '17%' : '15%'; name = word; // T: the second time it all goes a little quicker
    light.style.background = `radial-gradient(ellipse 75% 85% at 50% 58%, rgba(${z.glow},.95), rgba(${z.glow},.42) 42%, rgba(${z.glow},0) 100%)`; shade.style.background = `radial-gradient(ellipse 62% 74% at 50% 34%, ${dark}8c, ${dark}42 46%, ${dark}00 100%)`;
    const slow = mk({ display: 'inline-block', willChange: 'transform' }, box), row = mk({ font: `500 ${size}px/1.16 ${SERIF}`, letterSpacing: zh ? '.3em' : '.045em', marginRight: zh ? '-.3em' : '-.045em', whiteSpace: two ? 'normal' : 'nowrap' }, slow), copy = z.mirror && !two ? mk({}, slow) : null;
    const letters = (to, soft) => { let i = 0; words.forEach((w, n) => { const q = mk({ display: two ? 'block' : 'inline-block', whiteSpace: 'nowrap', marginLeft: n && !two ? '.32em' : '0' }, to, 'span'); for (const ch of w) {
      const e = mk({ display: 'inline-block', position: 'relative', willChange: 'transform, opacity' }, q, 'span'), s = mk({ color: `${dark}66`, textShadow: `0 .02em .05em ${dark}cc, 0 0 .3em ${dark}aa, 0 0 .9em ${dark}88` }, e, 'span'), l = mk({ position: 'absolute', left: '0', top: '0', color: 'transparent', background: `linear-gradient(${c0} 32%, ${c1} 82%)`, webkitBackgroundClip: 'text', backgroundClip: 'text', paddingBottom: '.1em' }, e, 'span'); s.textContent = l.textContent = ch;
      move(e, calm ? [{ opacity: 0 }, { opacity: 1 }] : soft ? [{ opacity: 0, transform: 'translateY(.5em)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 0, transform: 'translate3d(0,.42em,0) scale(1.18)' }, { opacity: 1, offset: 0.45 }, { opacity: 1, transform: 'none' }], { duration: (calm ? 700 : 1050) * T, delay: calm ? 60 : (90 + i++ * (zh ? 120 : Math.min(46, 620 / [...word].length)) + (soft ? 160 : 0)) * T, easing: calm ? 'ease-out' : OUT }); } }); };
    letters(row, false);
    // the line: two halves that grow away from the sign in the middle
    const line = mk({ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '11px', margin: `${Math.round(size * 0.1)}px auto 0`, width: `${Math.round(Math.min(W * 0.72, Math.max(size * long * 0.94, 230)))}px`, color: c1 }, slow), wing = right => { const e = mk({ flex: '1', height: '1px', background: `linear-gradient(${right ? 90 : 270}deg, ${c0}, ${c1}99 45%, ${c1}00)`, boxShadow: `0 1px 2px ${dark}55`, transformOrigin: right ? '0 0' : '100% 0', willChange: 'transform' }, line); move(e, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 1100 * T, delay: 260 * T, easing: OUT }); };
    wing(false); const s = doc.createElementNS(SVG, 'svg'), p = doc.createElementNS(SVG, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', '22'); s.setAttribute('height', '22'); p.setAttribute('d', z.mark); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '1.3'); p.setAttribute('stroke-linejoin', 'round'); p.setAttribute('stroke-linecap', 'round'); s.append(p); line.append(s); s.style.flex = 'none'; s.style.willChange = 'transform, opacity'; wing(true);
    move(s, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(.3) rotate(-50deg)' }, { opacity: 1, transform: 'none' }], { duration: 900 * T, delay: 140 * T, easing: OUT });
    if (copy) { Object.assign(copy.style, { font: `500 ${size}px/1 ${SERIF}`, letterSpacing: row.style.letterSpacing, marginRight: row.style.marginRight, transform: 'scaleY(-.8)', transformOrigin: '50% 50%', height: '.62em', marginTop: '.1em', opacity: '.34', whiteSpace: 'nowrap', webkitMaskImage: 'linear-gradient(transparent 5%, #000)', maskImage: 'linear-gradient(transparent 5%, #000)' }); letters(copy, true); }
    if (!short) { const q = mk({ font: `${zh ? 'normal' : 'italic'} 400 ${Math.round(clamp(size * 0.3, 16, 24))}px/1.4 ${SERIF}`, letterSpacing: zh ? '.22em' : '.03em', color: c0, textShadow: `0 1px 2px ${dark}dd, 0 0 12px ${dark}bb`, marginTop: `${copy ? 0 : Math.round(size * 0.1)}px`, padding: '0 16px', willChange: 'transform, opacity' }, slow); q.textContent = z.say[zh ? 1 : 0]; move(q, calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(9px)' }, { opacity: 1, transform: 'none' }], { duration: 1000, delay: calm ? 500 : 780, easing: 'cubic-bezier(.2,.7,.3,1)' }); }
    if (!calm) move(slow, [{ transform: 'scale(1)' }, { transform: 'scale(1.045)' }], { duration: 5200, easing: 'cubic-bezier(.2,.5,.6,1)' }); // it goes on growing a little: nothing in a film stands still
    move(shade, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 60, easing: 'ease-out' });
    move(light, calm ? [{ opacity: 0 }, { opacity: 0.35, offset: 0.35 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0.85, offset: 0.13, easing: 'cubic-bezier(.2,.6,.3,1)' }, { opacity: 0 }], { duration: calm ? 1400 : 900 * T + 100, easing: 'linear' });
  }
  const hide = () => { for (const k of timers) clearTimeout(k); timers.clear(); stop(moves); stop(bars); away?.cancel(); away = null; made = ''; all.style.visibility = box.style.visibility = 'hidden'; }; // a child that says 'visible' is seen in a hidden parent too
  return {
    all, make, hide, get word() { return name; }, get made() { return made; },
    open(ms) { all.style.visibility = 'visible'; box.style.visibility = 'hidden'; away?.cancel(); away = null; stop(bars); if (!still) for (const [e, y] of [[up, -101], [down, 101]]) { const a = e.animate?.([{ transform: `translateY(${y}%)` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'both' }); if (a) bars.push(a); } },
    show() { all.style.visibility = 'visible'; box.style.visibility = 'inherit'; for (const a of moves) { a.currentTime = 0; a.play(); } },
    close(ms, wait = 0) { // the bars go, the name a little later
      if (all.style.visibility === 'hidden') return; for (const a of bars) { a.reverse(); a.playbackRate = -Math.max(0.6, Math.min(2, 500 / ms)); } if (away) return; const o = { duration: ms, delay: wait, easing: 'ease-in', fill: 'both' }, a = box.animate?.([{ opacity: 1 }, { opacity: 0 }], o); away = a || null; const s = shade.animate?.([{ opacity: 1 }, { opacity: 0 }], { ...o, composite: 'replace' }); if (s) moves.push(s); later(hide, ms + wait + 60);
    },
    dispose() { hide(); all.remove(); },
  };
}

// ------------------------------------------------------------ the film
export function createArrive({ W = null, C, w, cam, audio = null, fx = null, me, root = null, lang = 'nl', visit = null }) {
  const camera = w.camera, win = root?.ownerDocument?.defaultView || globalThis, sight = createSight(C), scout = createScout(C, sight, () => camera.aspect || 1.8), flurry = w.scene ? createFlurry(w.scene, w.tier === 'low' ? 50 : 110) : null;
  const zh = String(lang).startsWith('zh'), title = root ? createTitle(root, zh, texts(zh ? 'zh' : 'nl')) : null, calm = win.matchMedia?.('(prefers-reduced-motion: reduce)') || { matches: false };
  const six = () => new Float64Array(6), home = six(), K1 = six(), K2 = six(), Q = six(), last = {}, been = new Set(), size = w.renderer ? new THREE.Vector2() : null; readLens(camera, me.x, me.y + HEAD, me.z, home);
  const P = { on: false, still: false, free: true, key: '', z: null, T: LONG, t: 0, end: 0, hit: false, out: false, skip: -1, back: 0, side: 1, mark: null, face: 0, land: 0, first: false, x: 0, y: 0, z0: 0 }; // the film that plays
  let here = C.areaAt?.(me.x, me.z)?.key || '', now = 0, rest = 0, held = false, n = 0, px = 400, touched = false; const eyes = [0, 0, 0];
  const sound = (name, o) => { const a = typeof audio === 'function' ? audio() : audio; a?.play?.(name, o); };

  // ---- the lens at this moment, from the one that follows you
  function lens(c) {
    const x = me.x, y = me.y + HEAD, z = me.z; readLens(c, x, y, z, home); if (!P.on || P.still) return;
    const T = P.T, t = P.t, lag = P.z.lag, i = smooth(t / T.in), b = (t - T.hit) / T.boom, near = 0.09 * smooth((t - T.in * 0.6) / (T.hit - T.in * 0.6)), after = ramp(t - T.hit, T.boom);
    for (let k = 0; k < 6; k++) { const l = k < 3 ? lag[k] : 0, u = boom((b - l) / (1 - l)); Q[k] = mix(home[k], K1[k], i); if (P.hit) Q[k] += (K2[k] - K1[k]) * u; }
    Q[D] += -near * (1 - boom(b)) + 0.014 * after; Q[A] += P.z.swing * P.side * after; Q[F] += 9 * boom(b * 1.7) * (1 - smooth((b - 0.18) / 1.25)); // a slow push in; then the picture gets wider for a moment, and it never quite stands still
    if (P.skip >= 0) way(smooth((t - P.skip) / SKIP)); else if (t > T.out) way(smooth((t - T.out) / T.home));
    setLens(c, Q, x, y, z);
  }
  // k: how far it is home. By the short way round, chosen once
  function way(k) { if (P.back === null) P.back = TAU * Math.round((Q[A] - home[A]) / TAU); for (let j = 0; j < 6; j++) Q[j] = k >= 1 ? home[j] : mix(Q[j], home[j] + (j === A ? P.back : 0), k); }

  // ---- close to you: in front, a little low and to the side, with the new place behind you
  function near(to) {
    const tall = camera.aspect < 0.85, q = K1, x = me.x, y = me.y + HEAD, z = me.z, want = home[A] + clamp(wrap(to - home[A]), -1.3, 1.3) * 0.75; let best = -1e9;
    q[D] = Math.log(tall ? 2.75 : 2.45); q[F] = tall ? 46 : 38; q[V] = tall ? 0.1 : 0.03; q[E] = -0.09;
    let pick = want; for (const a of [0.3, -0.3, 0, 0.7, -0.7, 1.2, -1.2]) for (const e of [-0.09, 0.05, 0.25]) {
      q[A] = want + a; q[E] = e; const o = eyeOf(q, x, y, z), g = sight.ground(o.x, o.z, me.y + 2.4), v = -Math.abs(a) * 0.3 - (e + 0.09) * 2 - (sight.free(o.x, o.y, o.z, 0.35) ? 0 : 6) - (sight.clear(o.x, o.y, o.z, x, y, z) < 0.9 || sight.hidden(o.x, o.y, o.z, x, y, z) ? 6 : 0) - (g > o.y - 0.4 ? 3 : 0); if (v > best + 1e-9) { best = v; pick = a; Q[E] = e; }
    }
    q[A] = want + pick; q[E] = Q[E]; P.side = pick < 0 ? -1 : 1; q[H] = P.side * (tall ? 0.04 : 0.15); return best;
  }
  // what the scout found; nothing good: a few steps back and up, as far as it is free
  function far() {
    P.mark = scout.take(K2); if (P.mark) { K2[A] = K1[A] + wrap(K2[A] - K1[A]); return; }
    K2.set(home); K2[A] = K1[A] + wrap(home[A] - K1[A]); K2[E] = Math.max(0.3, home[E]); K2[V] = 0.2; K2[H] = 0; K2[F] = home[F] + 4; for (const d of [15, 11, 8, 6, 4.5]) { K2[D] = Math.log(d); const o = eyeOf(K2, me.x, me.y + HEAD, me.z); if (sight.free(o.x, o.y, o.z, 0.5) && sight.clear(o.x, o.y, o.z, me.x, me.y + HEAD, me.z) > 0.97) break; }
  }

  // ---- from the start to the end
  function start(key, first, still) {
    if (!ZONES[key]) return false; if (P.on) finish(); still = still || calm.matches || !cam?.take; const T = first ? LONG : SHORT;
    Object.assign(P, { on: true, still, free: still, key, z: ZONES[key], T, t: 0, end: still ? 3.4 : T.out + T.home, hit: false, out: false, skip: -1, back: null, first, mark: null, face: 0, land: 0, x: me.x, y: me.y, z0: me.z }); here = key; been.add(key); last[key] = now; title?.make(key, calm.matches, !first);
    readLens(camera, me.x, me.y + HEAD, me.z, home); if (still) { if (!calm.matches) title?.open(1); return true; }
    const a = C.areas.find(q => q.key === key), known = scout.key === key && scout.take(K2); near(known ? K2[A] : Math.atan2(me.x - a.x, me.z - a.z)); P.face = wrap(K1[A] + P.side * 0.42 - me.yaw); scout.begin(key, me.x, me.y, me.z, K1, home);
    root?.classList?.add('is-quiet'); touched = false; title?.open(T.in * 700); sound('arrive_in', { zone: key, time: T.hit, first }); cam.take(lens); return true;
  }
  function strike() { // the moment
    P.hit = true; title?.show(); sound('arrive', { zone: P.key, first: P.first }); if (P.still) return; far(); const m = P.mark || P.z && scout.marks(P.key)[0], o = eyeOf(K2, me.x, me.y + HEAD, me.z);
    P.land = P.face + wrap(Math.atan2(m.x - me.x, m.z - me.z) - me.yaw - P.face); flurry?.go(P.z, me.x, me.y + HEAD, me.z, o, P.first ? 1 : 0.8); fx?.burst?.(P.z.burst, me.x, me.y + 0.7, me.z, NONE); fx?.burst?.('ring', me.x, me.y, me.z, NONE);
  }
  let owed = false; const loud = () => { if (P.still) return; if (held) owed = true; else { owed = false; root?.classList?.remove('is-quiet'); } }; // what holds us has the screen now: the buttons wait for it
  function finish() { if (!P.on) return; P.on = false; P.free = true; rest = REST; cam?.release?.(); loud(); if (!P.out) title?.close(300); }
  const NONE = { n: 12, scale: 1 };
  function leave(ms, wait) { P.out = true; P.free = true; loud(); title?.close(ms, wait); }
  function skip() { if (!P.on || P.skip >= 0) return; if (P.still || P.t > P.T.out + P.T.home - SKIP) { if (!P.out) leave(300, 0); return; } P.skip = P.t; P.back = null; P.end = P.t + SKIP; if (P.out) { return; } if (!P.hit) title?.hide(); leave(320, 0); }

  // ---- have you come somewhere else?
  const steady = () => { const g = me.ground; return (g === undefined ? Math.abs(me.vy || 0) < 0.5 : !!g && !g.move && !g.spin && !g.ride) && !me.rail && !me.vine && !me.lift && !me.glide && !(me.climb > 0) && !me.sinking && !(me.dead > 0); };
  function watch(dt) {
    const a = C.areaAt(me.x, me.z); if (!a) return; if (a.key === here) { last[here] = now; if (!held) ahead(); return; }
    if (held || rest > 0 || !steady()) return; for (let i = 0; i < 4; i++) { const q = C.areaAt(me.x + (i & 1 ? EDGE : -EDGE), me.z + (i & 2 ? EDGE : -EDGE)); if (!q || q.key === here) return; } // over the border for good
    if (now - (last[a.key] ?? -1e9) < AGAIN) { here = a.key; last[here] = now; return; } // you were here a moment ago
    start(a.key, visit ? !!visit(a.key) : !been.has(a.key), false);
  }
  // On your way to a border: the best picture of what lies behind it is looked for now, and its name is made ready
  function ahead() {
    const v = Math.hypot(me.vx || 0, me.vz || 0); n++; if (scout.on) { scout.step(2); return; } if (v < 2) return;
    const d = 3 + (n % 5) * 3, x = me.x + me.vx / v * d, z = me.z + me.vz / v * d, a = C.areaAt(x, z); if (!a || a.key === here || !ZONES[a.key]) return;
    if (scout.key === a.key && Math.hypot(scout.x - x, scout.z - z) < 7) { title?.make(a.key, calm.matches, !(visit ? !been.has(a.key) && firstOf(a.key) : !been.has(a.key))); return; }
    if (now - (last[a.key] ?? -1e9) < AGAIN) return; const g = sight.ground(x, z, me.y + 4); Q.set(home); Q[D] = Math.log(2.45); Q[E] = -0.05; scout.begin(a.key, x, g > -1e8 ? g : me.y, z, Q, home);
  }
  const firstOf = k => last[k] === undefined; // a guess, only to have the right letters ready; start() makes them again when it was wrong

  const tap = e => { if (P.on && !P.still && P.t > (P.first ? 0.6 : 0.35) && !e.repeat) touched = true; }; root?.addEventListener?.('pointerdown', tap, { capture: true, passive: true }); win.addEventListener?.('keydown', tap);
  return {
    get playing() { return P.on; }, get key() { return P.on ? P.key : ''; }, get here() { return here; }, scout, sight, title,
    update(dt, t) {
      now += dt; if (rest > 0) rest -= dt; if (flurry) { if (size) px = w.renderer.getDrawingBufferSize(size).y; flurry.update(dt, px / (2 * Math.tan(camera.fov * Math.PI / 360))); }
      if (!P.on) { readLens(camera, me.x, me.y + HEAD, me.z, home); watch(dt); if (!P.on) return false; }
      if (Math.hypot(me.x - P.x, me.y - P.y, me.z - P.z0) > 4 + 14 * dt) { finish(); return false; } P.x = me.x; P.y = me.y; P.z0 = me.z; // put somewhere else at once: no film
      P.t += Math.min(dt, 0.05); if (touched) { touched = false; skip(); }
      if (!P.hit && !P.still) { const left = Math.max(1, (P.T.hit - P.t) / Math.max(dt, 0.004)); scout.step(Math.min(6, Math.max(2, Math.ceil((40 - scout.tried) / left)))); }
      if (!P.hit && P.skip < 0 && P.t >= (P.still ? 0.05 : P.T.hit)) strike(); if (!P.out && P.t >= (P.still ? 2.5 : P.T.out)) leave(P.still ? 800 : P.first ? 900 : 620, P.still ? 0 : P.first ? 150 : 260);
      if (P.t >= P.end) finish(); const U = w.look?.U?.wind?.value; if (P.on && !P.still && U) U.z += 1.5 * smooth(P.t / P.T.in) * (1 - smooth((P.t - P.T.out) / 0.6)); // a gust in your hair and your clothes; look.js sets the wind anew in every picture
      last[here] = now; return P.on && !P.free;
    },
    pose(X) { // you turn round to the lens, look up, and then out over the land
      if (!P.on || P.still) { if (touchedX) { X.look = null; X.face = undefined; touchedX = false; } return; } touchedX = true; const T = P.T, t = P.t, h = smooth((t - T.hit + 0.05) / 0.75), back = P.skip >= 0 ? 1 - smooth((t - P.skip) / 0.4) : 1 - smooth((t - T.out) / 0.55);
      X.yaw += (P.face * smooth(t / (T.in * 0.85)) + (P.land - P.face) * (P.hit ? h : 0)) * back;
      if (P.hit) { const m = P.mark || scout.marks(P.key)[0]; eyes[0] = m.x; eyes[1] = Math.max(m.y, me.y + 2); eyes[2] = m.z; } else { const k = smooth((t - T.in * 0.62) / (T.hit - T.in * 0.62)), o = eyeOf(K1, me.x, me.y + HEAD, me.z), a = P.side * 0.5 * k, c = Math.cos(a), s = Math.sin(a), dx = o.x - me.x, dz = o.z - me.z; eyes[0] = me.x + dx * c - dz * s; eyes[1] = o.y + 0.2 + 1.5 * k; eyes[2] = me.z + dz * c + dx * s; }
      X.look = back > 0.2 ? eyes : null; X.face = !P.hit && t > T.in * 0.4 && t < T.in ? 'happy' : undefined;
    },
    play(key, { first = false, still = false } = {}) { return start(key, first, still); },
    skip, hold(on) { held = !!on; if (on) { if (P.on) skip(); } else { rest = Math.max(rest, 0.8); if (owed) loud(); } },
    dispose() { finish(); root?.removeEventListener?.('pointerdown', tap, { capture: true }); win.removeEventListener?.('keydown', tap); title?.dispose(); flurry?.dispose(); },
  };
}
let touchedX = false;
