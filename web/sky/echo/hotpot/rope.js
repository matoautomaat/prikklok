// The dancing noodle: a soft rope of points that hangs, swings and trails after the hands that hold it. Numbers only here; noodle_mesh draws it.
//   const R = createRope(n)     R.lay(from, to)     R.step(dt, { a, b, length, pull: [x, y, z], drag, floor, spin })  a, b: where hands hold the two ends, or null     R.P: x y z of every point
//   spin: { x, y, z, k } pushes it outwards from an upright axis, as when it goes round over a head
const { min, max, hypot, ceil } = Math;
export function createRope(n = 48) {
  const P = new Float32Array(n * 3), O = new Float32Array(n * 3); let rest = 0;
  const R = { n, P, get length() { let l = 0; for (let i = 3; i < n * 3; i += 3) l += hypot(P[i] - P[i - 3], P[i + 1] - P[i - 2], P[i + 2] - P[i - 1]); return l; },
    lay(a, b) { for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = O[i * 3 + j] = a[j] + (b[j] - a[j]) * i / (n - 1); rest = 0; },
    step(dt, { a = null, b = null, length, pull = [0, -9.8, 0], drag = .6, floor = -1e9, spin = null }) {
      dt = min(dt, .1); const steps = max(1, ceil(dt * 90)), h = dt / steps, keep = Math.exp(-drag * h), was = [P[0], P[1], P[2]], end = (n - 1) * 3, wasB = [P[end], P[end + 1], P[end + 2]], seg = length / (n - 1);
      for (let s = 1; s <= steps; s++) {
        const u = s / steps; for (let i = 0; i < n * 3; i += 3) { let ax = pull[0], ay = pull[1], az = pull[2]; if (spin) { const dx = P[i] - spin.x, dz = P[i + 2] - spin.z, d = hypot(dx, dz) || 1; ax += dx / d * spin.k; az += dz / d * spin.k; ay += (spin.y - P[i + 1]) * spin.k * .5; } for (let j = 0; j < 3; j++) { const q = P[i + j], v = (q - O[i + j]) * keep; O[i + j] = q; P[i + j] = q + max(-.35, min(.35, v)) + [ax, ay, az][j] * h * h; } }
        for (let k = 0; k < 14; k++) { if (a) for (let j = 0; j < 3; j++) P[j] = was[j] + (a[j] - was[j]) * u; if (b) for (let j = 0; j < 3; j++) P[end + j] = wasB[j] + (b[j] - wasB[j]) * u;
          for (let q = 0; q < n - 1; q++) { const i = (k % 2 ? n - 2 - q : q) * 3, dx = P[i + 3] - P[i], dy = P[i + 4] - P[i + 1], dz = P[i + 5] - P[i + 2], d = hypot(dx, dy, dz) || 1e-6, f = (d - seg) / d * .5, wa = i === 0 && a ? 0 : i + 3 === end && b ? 2 : 1, wb = 2 - wa; P[i] += dx * f * wa; P[i + 1] += dy * f * wa; P[i + 2] += dz * f * wa; P[i + 3] -= dx * f * wb; P[i + 4] -= dy * f * wb; P[i + 5] -= dz * f * wb; } }
        for (let i = 1; i < n * 3; i += 3) if (P[i] < floor) { P[i] = floor; O[i] = P[i]; }
      }
    } }; return R;
}
