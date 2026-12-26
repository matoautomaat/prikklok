// WOLKENTUIN: riding, the measuring. Every animal has another back and every person other legs, so nothing here is a fixed number for all of them: the shape of
// the animal itself says where there is room to sit, how high its back is there and how wide it is on the way down, and the legs go round exactly that.
// Worked out once when you get on (some milliseconds), kept per shape. No picture needed: tests/sky/ride_fit.test.mjs measures all of them.
//   fit = fitOf(form, seat, tall) -> { x, y, z, q0, points, wide(y, z), top(x, z) }     places in the animal as it stands while it carries you, in its own axes (+z its nose),
//   before it is drawn larger. seat: its line in ride_seat.js; tall: how much larger it is drawn; q0: how its trunk lies then; lift: so high it floats by itself
//   legs = legsFor(fit, scale, bones) -> { thigh: [x, y, z], shin: [x, y, z], gap }     directions of the left leg; the right one is its mirror
import { CH, createMover } from './beasts/_move.js';

const CELL = 0.07, SPAN = 0.17; // CELL: how fine the shape is felt; SPAN: half the width you sit on
export const ROOM = { front: 0.2, back: 0.15, side: 0.17, low: 0.2, high: 1.0 }; // the space your body needs above the seat, metres
export const LEG = { thigh: 0.075, shin: 0.06 }; // how thick a leg is, metres

const kept = new WeakMap(), NONE = {};
// every point of the skin as it is when the animal holds itself for you: a few steps of its own body, standing still
export function posed(form, pose = NONE) {
  const rig = form.rig, M = createMover(form, rig, 3), e = { dt: 1 / 30, told: 0, turn: 0, dx: 0, dz: 0, dyaw: 0, see: 0, q: [0, 0, 0, 1], jump: true, simple: true, mx: 0, my: 0, mz: 0, wx: 0, wz: 0, wk: 0 };
  for (let i = 0; i < 3; i++) { M.act.fill(0); for (const k in pose) M.act[CH.indexOf(k)] = pose[k]; M.step(1 / 30, e); } const F = new Float32Array(rig.n * 16); M.matrices(F);
  const g = form.geometry, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, n = Math.floor(P.count / 2), X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n); // the second half is the outline
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (!w) continue; const m = J.getComponent(i, k) * 16; X[i] += w * (F[m] * x + F[m + 4] * y + F[m + 8] * z + F[m + 12]); Y[i] += w * (F[m + 1] * x + F[m + 5] * y + F[m + 9] * z + F[m + 13]); Z[i] += w * (F[m + 2] * x + F[m + 6] * y + F[m + 10] * z + F[m + 14]); } }
  const h = rig.by.hips * 4; return { X, Y, Z, n, q0: [M.gq[h], M.gq[h + 1], M.gq[h + 2], M.gq[h + 3]], hy: M.gp[rig.by.hips * 3 + 1], lift: M.oy };
}
export function fitOf(form, seat = NONE, tall = 1.1) {
  const had = kept.get(form); if (had && had.seat === seat) return had; const { X, Y, Z, n, q0, hy, lift } = posed(form, seat.pose);
  let z0 = 9, z1 = -9, y0 = 9, y1 = 0; for (let i = 0; i < n; i++) { z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); }
  // how high the trunk is here, without what sticks up from it in the middle: the lower part of what you find under both halves of your seat
  const floor = seat.y !== undefined ? seat.y - 0.12 : hy, col = [], up = (x, z, r = 0.055) => { col.length = 0; for (let i = 0; i < n; i++) if (Math.abs(X[i] - x) < r && Math.abs(Z[i] - z) < 0.08 && Y[i] > floor && (seat.y === undefined || Y[i] < seat.y + 0.12)) col.push(Y[i]); col.sort((a, b) => a - b); let t = floor; for (const y of col) { if (y > t + 0.13 && t > floor + 0.05) break; t = y; } return t; }; // a crown or a lantern hangs loose above it: that is no back
  const roof = (x, z) => { const l = []; for (let c = -2; c <= 2; c++) { const t = up(x + c * SPAN / 2.2 / tall, z); if (t > floor) l.push(t); } l.sort((a, b) => a - b); return l.length > 1 ? l[Math.floor(l.length / 2)] : null; };
  const z = seat.z ?? 0, x = seat.x ?? 0, y = (roof(x, z) ?? seat.y ?? hy) - (seat.down || 0) / tall; let hit = 0;
  for (let i = 0; i < n; i++) { const u = (Y[i] - y) * tall, w = (Z[i] - z) * tall; if (u > ROOM.low && u < ROOM.high && w < ROOM.front && w > -ROOM.back && Math.abs(X[i] - x) * tall < ROOM.side) hit++; } // what stands where your body is
  // half its width in every little square seen from the side
  const nz = Math.ceil((z1 - z0) / CELL) + 1, ny = Math.ceil(y1 / CELL) + 1, W = new Float32Array(nz * ny);
  const part = seat.aside ? form.rig.names.map(k => seat.aside.some(q => k.startsWith(q))) : null, J = form.geometry.attributes.skinIndex; // arms, wings, a cape: they are no back, your legs hang past them
  for (let i = 0; i < n; i++) { if (part?.[J.getX(i)]) continue; const a = Math.floor((Z[i] - z0) / CELL), b = Math.floor(Math.max(0, Y[i]) / CELL); if (a < nz && b < ny) W[a * ny + b] = Math.max(W[a * ny + b], Math.abs(X[i])); }
  const wide = (y, z) => { const a = Math.floor((z - z0) / CELL), b = Math.floor(y / CELL); let w = 0; for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) if (i >= 0 && i < nz && j >= 0 && j < ny && (i === a || j === b)) w = Math.max(w, W[i * ny + j]); return w; };
  // some points of the skin right under you: its own bones carry them, so you go along with its back
  const l = []; for (let i = 0; i < n; i++) if (Math.abs(X[i] - x) < 0.17 && Math.abs(Z[i] - z) < 0.12 && Math.abs(Y[i] - y) < 0.09) l.push(i); const far = i => Math.abs(Y[i] - y) + Math.abs(X[i] - x) * 0.2; l.sort((i, j) => far(i) - far(j));
  const points = l.slice(0, 6); let mx = 0, my = 0, mz = 0; for (const i of points) { mx += X[i] / points.length; my += Y[i] / points.length; mz += Z[i] / points.length; }
  const fit = { seat, x, y, z, hit, points, off: [x - mx, y - my, z - mz], q0, wide, top: (x, z) => { const t = up(x, z); return t > floor ? t : null; }, size: form.size, front: z1, tail: Math.max(z0, z - 0.75), low: y0 + lift, lift, high: y1 }; kept.set(form, fit); return fit;
}

// The legs: the knee as far forward and as close to its side as the body allows. Tried from close to wide, the first that touches nothing is the best.
const dir = (out, down, fwd) => { const l = Math.hypot(out, down, fwd); return [out / l, -down / l, fwd / l]; };
export const SOFT = 0.03; // so deep you sink into the fur
export const SEAT = 0.1; // from where your legs turn down to what you sit on
// Ways to sit where a leg on each side would be a split. In the axes of your hips; left leg, right leg: [thigh, shin]; up: your hips so far above what you sit on
export const WAYS = {
  side: { up: 0.1, turn: 1.08, l: [[0.1, -0.1, 1], [0.03, -1, 0.06]], r: [[0.04, -0.03, 1], [0.12, -1, -0.12]] },
  cross: { up: 0.1, turn: 0, l: [[0.78, -0.06, 0.62], [-0.93, -0.1, 0.3]], r: [[-0.78, -0.06, 0.62], [0.97, -0.1, -0.02]] },
  kneel: { up: 0.2, turn: 0, l: [[0.24, -0.3, 1], [-0.12, -0.12, -1]], r: [[-0.24, -0.3, 1], [0.12, -0.12, -1]] },
  edge: { up: 0.1, turn: 0, l: [[0.2, -0.24, 1], [0.03, -1, 0.1]], r: [[-0.2, -0.24, 1], [-0.03, -1, 0.02]] },
};
export function legsFor(fit, tall, b) {
  const hip = b.thigh_l.position, L1 = b.shin_l.position.length(), L2 = b.foot_l.position.length(), hx = Math.abs(hip.x), y0 = fit.y * tall + SEAT - SOFT + hip.y, z0 = fit.z * tall + hip.z, soft = fit.seat.soft ?? 0.012; let best = null;
  const deep = (x, y, z, r) => { let w = 0; for (const q of [-0.6, 0, 0.6]) w = Math.max(w, fit.wide((y + q * r) / tall, z / tall)); return w > 0 ? Math.max(0, w * tall + r - x) : 0; };
  for (let f = 0.2; f <= 1.5; f += 0.13) for (let o = 0.1; o <= 1.5; o += 0.07) {
    const t = dir(Math.sin(o), Math.cos(o) * Math.cos(f), Math.cos(o) * Math.sin(f)); let in1 = 0;
    for (let k = 0.7; k <= 1.001; k += 0.1) { const x = hx + t[0] * L1 * k, y = y0 + t[1] * L1 * k, z = z0 + t[2] * L1 * k; in1 = Math.max(in1, deep(x, y, z, LEG.thigh * (k * 1.6 - 0.6))); } // near the hip it lies on the back: there it is pressed flat
    const kx = hx + t[0] * L1, ky = y0 + t[1] * L1, kz = z0 + t[2] * L1;
    for (let s = -0.35; s <= 1.3; s += 0.11) for (const back of [0.1, 0.35, 0.65]) {
      const d = dir(Math.sin(s), Math.cos(s) * Math.cos(back), -Math.cos(s) * Math.sin(back)); let in2 = 0; for (let k = 0.15; k <= 1.16; k += 0.2) in2 = Math.max(in2, deep(kx + d[0] * L2 * k, ky + d[1] * L2 * k, kz + d[2] * L2 * k, LEG.shin)); // past the ankle: the foot too
      const low = Math.max(0, 0.16 - (ky + d[1] * L2)), gap = Math.max(in1, in2), cost = Math.max(0, gap - soft) * 22 + low * 12 + o * 0.9 + Math.abs(f - 0.85) * 0.5 + (s < 0 ? -s * 0.12 : s * 0.5) + Math.max(0, Math.min(0.3, (kx + d[0] * L2 * 0.6) - LEG.shin - fit.wide((ky + d[1] * L2 * 0.6) / tall, (kz + d[2] * L2 * 0.6) / tall) * tall)) * 1.6 + Math.abs(back - 0.3) * 0.2; if (!best || cost < best.cost) best = { cost, thigh: t, shin: d, gap };
    }
  }
  return best;
}
