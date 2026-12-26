// WOLKENTUIN: riding, the measuring. Every animal has another back and every person other legs, so nothing here is a fixed number for all of them: the shape of
// the animal itself says where there is room to sit, how high its back is there and how wide it is on the way down, and the legs go round exactly that.
// Worked out once when you get on (some milliseconds), kept per shape. No picture needed: tests/sky/ride_fit.test.mjs measures all of them.
//   fit = fitOf(form, at) -> { z, y, points, wide(y, z) }     places in the animal at rest, in its own axes (+z its nose), before it is drawn larger
//   legs = legsFor(fit, scale, bones) -> { thigh: [x, y, z], shin: [x, y, z], gap }     directions of the left leg; the right one is its mirror
const CELL = 0.07, SPAN = 0.17; // CELL: how fine the shape is felt; SPAN: half the width you sit on
export const ROOM = { front: 0.2, back: 0.15, side: 0.17, low: 0.2, high: 1.0 }; // the space your body needs above the seat, metres
export const LEG = { thigh: 0.075, shin: 0.06 }; // how thick a leg is, metres
const OWN = { snippo: -0.36, geodor: -0.3, tingel: -0.2 }; // looked at: between a mane and a tail, behind horns and behind antlers there is one good place, and it is small

const kept = new WeakMap();
export function fitOf(form, at = 0, tall = 1.1) {
  const had = kept.get(form); if (had && had.at === at) return had;
  const g = form.geometry, P = g.attributes.position, n = Math.floor(P.count / 2), X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n); // the second half is the outline
  let z0 = 9, z1 = -9, y1 = 0; for (let i = 0; i < n; i++) { X[i] = P.getX(i); Y[i] = P.getY(i); Z[i] = P.getZ(i); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); y1 = Math.max(y1, Y[i]); }
  const hips = form.rig.P, by = form.rig.by, hz = hips[by.hips * 3 + 2], cz = hips[(by.chest ?? by.spine ?? by.hips) * 3 + 2], hy = hips[by.hips * 3 + 1];
  // how high the trunk is here, without what sticks up from it in the middle: the lower part of what you find under both halves of your seat
  const col = [], roof = z => { const l = []; for (let c = -2; c <= 2; c++) { col.length = 0; for (let i = 0; i < n; i++) if (Math.abs(X[i] - c * SPAN / 2.2 / tall) < 0.055 && Math.abs(Z[i] - z) < 0.08 && Y[i] > hy) col.push(Y[i]); col.sort((a, b) => a - b); let t = hy; for (const y of col) { if (y > t + 0.13 && t > hy + 0.05) break; t = y; } if (t > hy) l.push(t); } l.sort((a, b) => a - b); return l.length > 2 ? l : null; }; // a crown or a lantern hangs loose above it: that is no back
  let best = null;
  const own = OWN[form.id]; for (let z = own !== undefined ? own + 0.02 : cz; z >= (own !== undefined ? own - 0.02 : hz - 0.16); z -= 0.02) { // from the shoulders to behind the hips: the first free place near where it likes you
    const l = roof(z); if (!l) continue; const y = l[Math.floor(l.length / 2)]; let hit = 0;
    for (let i = 0; i < n; i++) { const u = (Y[i] - y) * tall, w = (Z[i] - z) * tall; if (u > ROOM.low && u < ROOM.high && w < ROOM.front + 0.12 && w > -ROOM.back && Math.abs(X[i]) * tall < ROOM.side) hit += w > ROOM.front ? 0.2 : 1; }
    const cost = Math.min(hit, 40) * 0.03 + Math.abs(z - at * form.size) + Math.max(0, hz - z) * 1.5 + (l.at(-1) - l[0]) * 0.4 + Math.max(0, y - hy - 0.25) * 2; if (!best || cost < best.cost) best = { cost, z, y, hit };
  }
  best ||= { z: hz, y: hy, hit: 0 };
  // half its width in every little square seen from the side
  const nz = Math.ceil((z1 - z0) / CELL) + 1, ny = Math.ceil(y1 / CELL) + 1, W = new Float32Array(nz * ny);
  for (let i = 0; i < n; i++) { const a = Math.floor((Z[i] - z0) / CELL), b = Math.floor(Math.max(0, Y[i]) / CELL); if (a < nz && b < ny) W[a * ny + b] = Math.max(W[a * ny + b], Math.abs(X[i])); }
  const wide = (y, z) => { const a = Math.floor((z - z0) / CELL), b = Math.floor(y / CELL); let w = 0; for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) if (i >= 0 && i < nz && j >= 0 && j < ny && (i === a || j === b)) w = Math.max(w, W[i * ny + j]); return w; };
  // some points of the skin right under you: its own bones carry them, so you go along with its back
  const l = []; for (let i = 0; i < n; i++) if (Math.abs(X[i]) < 0.17 && Math.abs(Z[i] - best.z) < 0.12 && Math.abs(Y[i] - best.y) < 0.09) l.push(i); l.sort((i, j) => Math.abs(Y[i] - best.y) + Math.abs(X[i]) * 0.2 - Math.abs(Y[j] - best.y) - Math.abs(X[j]) * 0.2);
  const points = l.slice(0, 6), fit = { at, z: best.z, y: best.y, hit: best.hit, points, wide, size: form.size, front: z1, tail: hz - 0.25 }; kept.set(form, fit); return fit;
}

// The legs: the knee as far forward and as close to its side as the body allows. Tried from close to wide, the first that touches nothing is the best.
const dir = (out, down, fwd) => { const l = Math.hypot(out, down, fwd); return [out / l, -down / l, fwd / l]; };
export const SOFT = 0.03; // so deep you sink into the fur
export const SEAT = 0.1; // from where your legs turn down to what you sit on
export function legsFor(fit, tall, b) {
  const hip = b.thigh_l.position, L1 = b.shin_l.position.length(), L2 = b.foot_l.position.length(), hx = Math.abs(hip.x), y0 = fit.y * tall + SEAT - SOFT + hip.y, z0 = fit.z * tall + hip.z; let best = null;
  const deep = (x, y, z, r) => { let w = 0; for (const q of [-0.6, 0, 0.6]) w = Math.max(w, fit.wide((y + q * r) / tall, z / tall)); return w > 0 ? Math.max(0, w * tall + r - x) : 0; };
  for (let f = 0.2; f <= 1.5; f += 0.13) for (let o = 0.1; o <= 1.5; o += 0.07) {
    const t = dir(Math.sin(o), Math.cos(o) * Math.cos(f), Math.cos(o) * Math.sin(f)); let in1 = 0;
    for (let k = 0.7; k <= 1.001; k += 0.1) { const x = hx + t[0] * L1 * k, y = y0 + t[1] * L1 * k, z = z0 + t[2] * L1 * k; in1 = Math.max(in1, deep(x, y, z, LEG.thigh * (k * 1.6 - 0.6))); } // near the hip it lies on the back: there it is pressed flat
    const kx = hx + t[0] * L1, ky = y0 + t[1] * L1, kz = z0 + t[2] * L1;
    for (let s = -0.35; s <= 1.3; s += 0.11) for (const back of [0.1, 0.35, 0.65]) {
      const d = dir(Math.sin(s), Math.cos(s) * Math.cos(back), -Math.cos(s) * Math.sin(back)); let in2 = 0; for (let k = 0.15; k <= 1.16; k += 0.2) in2 = Math.max(in2, deep(kx + d[0] * L2 * k, ky + d[1] * L2 * k, kz + d[2] * L2 * k, LEG.shin)); // past the ankle: the foot too
      const low = Math.max(0, 0.16 - (ky + d[1] * L2)), gap = Math.max(in1, in2), cost = Math.max(0, gap - 0.012) * 22 + low * 12 + o * 0.9 + Math.abs(f - 0.85) * 0.5 + (s < 0 ? -s * 0.12 : s * 0.5) + Math.max(0, Math.min(0.3, (kx + d[0] * L2 * 0.6) - LEG.shin - fit.wide((ky + d[1] * L2 * 0.6) / tall, (kz + d[2] * L2 * 0.6) / tall) * tall)) * 1.6 + Math.abs(back - 0.3) * 0.2; if (!best || cost < best.cost) best = { cost, thigh: t, shin: d, gap };
    }
  }
  return best;
}
