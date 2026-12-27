// THE FAIR: a friend in a ride. Every phone runs its own fair, so his train is never where yours is: he would sit in the air above the rails.
// So on your screen he takes a real place in your fair: beside or behind you in the same train, or the nearest free gondola, mount or chair. The visitor who sat there makes room.
//   const M = createMates({ R, clock, mine() -> your ride or null, full: Set of places taken, saddle })
//   M.mate(F, V, dt) from friends.js, before he is drawn     M.lay() after that: he leans along with the ride     M.boats: where friends sail     M.update(dt) frees what nobody holds any more
import { doingOf } from './mates_say.js';
import { firm } from './foothold.js';

const { hypot, atan2 } = Math, UP = 0.42; // so high the sitting figure rests above its own feet
const ALL = new Set(['wheel', 'carousel', 'swing', 'tower', 'fast', 'calm', 'ghost', 'boats']);
export const TRAIN = { fast: 'fast', calm: 'fast' }; // the slow train is there for one: from outside a friend rides in the big ones
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// every place of a ride: [name, (t, o) -> the seat, metres to the left, metres ahead, only for one]. my: your own ride
export function places(R, key, my, saddle = () => 0) {
  const T = R.coaster('fast'), C = R.coaster('calm'), G = R.ghost(), n = R.COASTER.n, gap = R.COASTER.gap, up = (o, k) => { o.x += o.u[0] * k; o.y += o.u[1] * k; o.z += o.u[2] * k; return o; };
  if (key === 'wheel') return range(R.WHEEL.n, i => ['wheel.' + i, (t, o) => R.wheel(i, t, o), (i % 2 ? 1 : -1) * 0.42, -0.52]);
  if (key === 'carousel') return range(R.CAROUSEL.n, i => ['carousel.' + i, (t, o) => { R.mount(i, t, o); o.y += saddle(i); return o; }, 0, 0, i]);
  if (key === 'swing') return range(R.SWING.n, i => ['swing.' + i, (t, o) => R.chair(i, t, o), 0, 0, i]);
  if (key === 'tower') return range(8, q => { const i = q >> 1, x = q % 2 ? 0.72 : -0.72; return ['tower.' + i + '.' + x, (t, o) => R.cabin(i, t, o), x, 0]; });
  if (key === 'ghost') return range(R.GHOST.n, i => ['ghost.' + i, (t, o) => up(R.car(G, i, R.GHOST.n, t, 0, o), G.seat), 0, 0, i]);
  if (!TRAIN[key]) return [];
  const row = (tag, get, one) => [[1, 0.26], [1, -0.24], ...(one ? [[2, 0]] : [[2, 0.26], [2, -0.24]])].map( /* where the visitors sit as well (fair_scene.js) */ ([j, x]) => [tag + j + '.' + x, (t, o) => up(get(t, j, o), T.seat), x, 0]);
  if (my?.def.key === 'calm') return row('calm.', (t, j, o) => R.car(C, 0, 1, t - my.t0, j * gap, o)); // you have the track to yourself: he is behind you
  return range(n, i => row('fast.' + i + '.', (t, j, o) => R.car(T, i, n, t, j * gap, o), i % 2)).flat();
}
export function choose(list, my, key, full, at, t, o) { // the nearest free one; are you in that ride yourself: with you, if there is room
  let b = null, d = 1e9, n = 0; for (const q of list) { n++; if (full.has(q[0]) || q[4] != null && my?.def.key === key && my.i === q[4]) continue; q[1](t, o); const own = my && (TRAIN[key] || key) === my.def.key && +q[0].split('.')[1] === my.i, e = own ? n - 1e4 : hypot(o.x - at.x, o.y - at.y, o.z - at.z); /* in your train the row next to yours first, wherever he is on his own phone */ if (e < d - 1e-6) { d = e; b = q; } }
  return b;
}

// getting off: where you would step down, or the nearest firm ground beside it where nobody stands. at: [x, y, z, yaw]   crowd: [[x, z] ...]
const STEPS = [0.9, 1.4, 1.9, 2.5, 3.2], ROOM = 1;
export function freeGround(C, at, crowd) {
  const [x, y, z, yaw] = at, empty = (a, b) => crowd.every(([u, v]) => hypot(a - u, b - v) >= ROOM); if (empty(x, z)) return at;
  for (const r of STEPS) for (let i = 0; i < 12; i++) { const a = yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r; if (!empty(u, v)) continue; const g = firm(C, u, y, v); if (g && Math.abs(g.y - y) < 0.35) return [g.x, g.y, g.z, yaw]; }
  return at;
}

export function createMates({ R, THREE, clock, mine, full, saddle }) {
  const on = new Map(), boats = [], M = new THREE.Matrix4(), O = R.place();
  const free = r => { full.delete(r.q?.[0]); if (r.F.spot === r.spot) r.F.spot = null; on.delete(r.F.P.id); };
  function mate(F, V, dt) {
    const key = F.o.anim === 'sit' && !F.fight ? doingOf(F.P).what : '', my = mine(); let r = on.get(F.P.id);
    if (!ALL.has(key)) { if (r) free(r); return; }
    const calm = my?.def.key === 'calm', wrong = r && (r.key !== key || r.q && (TRAIN[key] && r.calm !== calm || r.q[4] != null && my?.def.key === key && my.i === r.q[4])); // you took his seat, or your train is another one
    if (wrong) { free(r); r = null; }
    if (!r) { const q = key === 'boats' ? null : choose(places(R, key, my, saddle), my, key, full, F.o, clock(), O); if (!q && key !== 'boats') return; r = { F, key, q, calm, k: 0, spot: { x: 0, y: 0, z: 0, yaw: 0, low: true }, o: R.place(), late: 0 }; on.set(F.P.id, r); if (q) full.add(q[0]); }
    r.F = F; r.late = 0; r.k = Math.min(1, r.k + dt * 2.5); const o = r.o, s = r.spot;
    if (r.q) { r.q[1](clock(), o); const [, , x, z] = r.q, lx = o.u[1] * o.f[2] - o.u[2] * o.f[1], ly = o.u[2] * o.f[0] - o.u[0] * o.f[2], lz = o.u[0] * o.f[1] - o.u[1] * o.f[0]; s.x = o.x + lx * x + o.f[0] * z - o.u[0] * UP; s.y = o.y + ly * x + o.f[1] * z - o.u[1] * UP; s.z = o.z + lz * x + o.f[2] * z - o.u[2] * UP; s.yaw = atan2(o.f[0], o.f[2]); } else { const a = F.o.yaw; o.x = s.x = F.o.x; o.z = s.z = F.o.z; o.y = s.y = R.POND.y + 0.05 * Math.sin(clock() * 1.6); o.f[0] = Math.sin(a); o.f[1] = 0; o.f[2] = Math.cos(a); o.u[0] = o.u[2] = 0; o.u[1] = 1; s.yaw = a; } // his boat goes where he steers it
    F.spot = s; V.anim = 'sit'; V.look = undefined;
  }
  return {
    mate, on, get boats() { boats.length = 0; for (const r of on.values()) if (r.key === 'boats') boats.push(r); return boats; },
    lay() { for (const r of on.values()) { const g = r.F.c?.root; if (!g?.visible) continue; const { u, f } = r.o; M.set(u[1] * f[2] - u[2] * f[1], u[0], f[0], 0, u[2] * f[0] - u[0] * f[2], u[1], f[1], 0, u[0] * f[1] - u[1] * f[0], u[2], f[2], 0, 0, 0, 0, 1); g.quaternion.setFromRotationMatrix(M); g.updateMatrixWorld(true); } },
    update(dt) { for (const r of [...on.values()]) if ((r.late += dt) > 0.6) free(r); }, dispose() { for (const r of [...on.values()]) free(r); },
  };
}
