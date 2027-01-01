// WOLKENTUIN, the mountain of the giants: WHERE THE BULL'S LAND LIES. Until the end of 2026 his gate, his road and his yard began right beside the camp and ran west, and everything on the
// mountain stood close together. Now they lie beyond the Daughter's Back, east of his own kingdom, and run on east. They went there as one piece, turned half round: every number in peak_gate.js,
// peak_road.js and the files that draw them is still measured as it was ("at home"); this file is the only one that knows where that is in the world.
//   out(x, z) -> [x, z]     from home to the world, and the other way: half a turn undoes itself      outYaw(yaw)
//   view(o)                 o of the world, read and written as at home: x z cx cz vx vz yaw last ang; everything else is o itself. view(o).raw: o
//   atHome(C, K) -> { C, K } the course and its builder for who lays something down in the numbers of home
//   MOVED_TO                who saved in the old places: where those went (places/big.js: settle)
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the server
export const TURN = { x: 340, z: 0 };
const { PI } = Math;
export const out = (x, z) => [TURN.x - x, TURN.z - z], outAt = q => ({ ...q, x: TURN.x - q.x, z: TURN.z - q.z, ...(q.yaw === undefined ? {} : { yaw: outYaw(q.yaw) }) }), outYaw = a => (a > 0 ? a - PI : a + PI);
const PLACE = { x: 'x', cx: 'x', px: 'x', z: 'z', cz: 'z', pz: 'z' }, SIDE = { x0: ['x1', 'x'], x1: ['x0', 'x'], z0: ['z1', 'z'], z1: ['z0', 'z'] } /* where a land ends: its west is its east */, WAY = { vx: 1, vz: 1, fx: 1, fz: 1 }, seen = new WeakMap(), same = new Map();
const method = f => { let g = same.get(f); if (!g) same.set(f, g = (x, z, ...r) => f(TURN.x - x, TURN.z - z, ...r)); return g; };
const EYE = {
  get(o, k) { if (k === 'raw') return o; const e = SIDE[k]; if (e) return o[e[0]] === undefined ? undefined : TURN[e[1]] - o[e[0]]; const v = o[k], p = PLACE[k]; if (p) return v === undefined ? v : TURN[p] - v; if (WAY[k]) return v && -v; if (k === 'yaw') return v === undefined ? v : outYaw(v); if (k === 'last') return v && { ...v, x: TURN.x - v.x, z: TURN.z - v.z }; if (k === 'ang') return v && (t => -o.ang(t)); if (k === 'sd' || k === 'top') return typeof v === 'function' ? method(v) : v; return v; },
  set(o, k, v) { const p = PLACE[k]; o[k] = p ? TURN[p] - v : WAY[k] ? -v || 0 : k === 'yaw' ? outYaw(v) : k === 'last' && v ? { ...v, x: TURN.x - v.x, z: TURN.z - v.z } : v; return true; },
};
export const view = o => { if (!o || o.raw) return o; let v = seen.get(o); if (!v) seen.set(o, v = new Proxy(o, EYE)); return v; };
const turnMove = o => (o?.move ? { ...o, move: (f => (t, q) => { const d = { x: 0, y: 0, z: 0 }; f(t, d); q.x -= d.x; q.y += d.y; q.z -= d.z; })(o.move) } : o);
export function atHome(C, K) {
  const list = l => ({ push: (...a) => l.push(...a.map(q => ({ ...outAt(q), ...(q.posts ? { posts: q.posts.map(([x, z, yaw]) => [...out(x, z), outYaw(yaw)]) } : {}) }))), at: i => view(l.at(i)) }), flip = l => l.map(([x, z, ...r]) => [-x, -z, ...r]);
  return {
    K: {
      box: (x, y, z, hx, hz, o) => view(K.box(TURN.x - x, y, TURN.z - z, hx, hz, turnMove(o))), cyl: (x, y, z, r, o) => view(K.cyl(TURN.x - x, y, TURN.z - z, r, turnMove(o))),
      land: o => view(K.land({ ...outAt(o), blobs: flip(o.blobs), hills: flip(o.hills || []) })), vine: (x, y, z, L, o) => view(K.vine(TURN.x - x, y, TURN.z - z, L, o)),
      swing: (look, y, z, x, o) => K.swing(look, y, TURN.z - z, TURN.x - x, o), dropper: (s, o) => K.dropper(s.raw || s, o), path: (w, ...l) => K.path(w, ...l.map(([x, z, ...r]) => [...out(x, z), ...r])),
    },
    C: { homes: list(C.homes), finds: list(C.finds), hazards: list(C.hazards), near: (x, z) => C.near(TURN.x - x, TURN.z - z) },
  };
}
// Old saves: [middle, how far round it], all of it west of the mountain. Who stood there goes along with it
const OLD = [[-62, 26, 11], [-59, 9, 11], [-68, -14, 16.5], [-98, -18, 24], [-126, -6, 26], [-165, 12, 24], [-188, 34, 20], [-207, 10, 24], [-207, -30, 20], [-240, -30, 32]];
export const wentAlong = (x, z) => x < -52 && OLD.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);
export const MOVED_TO = OLD.map(([x, z, r], i) => ({ key: 'bull' + i, from: [x, z], r, to: out(x, z) }));
