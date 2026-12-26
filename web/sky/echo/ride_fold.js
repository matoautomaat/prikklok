// WOLKENTUIN: riding, wide wings near a wall. What is wider than a door folds its wings a little while it goes through and opens them again behind it; the animal keeps its size.
//   const f = createFold(C);  f.k (0 open .. 1 folded)   f.step(at, yaw, line, dt, shove)   f.reset()
// line: `fold` in ride_seat.js, { wide: how far its open wings reach to each side, metres; pose: channels of beasts/_move.js; parts: [bone, degrees forward, round, to its right] }
// It looks at the walls beside it and a little ahead, the way you go: folded before the door, not in it. Only to look at, and the same for a friend's animal. Nothing is made anew while it runs.
const R = 0.3, AHEAD = 0.42, STEPS = 5, HOLD = 0.25;
export function createFold(C = null) {
  const F = { k: 0, v: 0, wait: 0, reset() { F.k = F.v = F.wait = 0; },
    // is there a wall where its open wings would be?
    near(at, yaw, wide, shove) {
      const x = Math.cos(yaw), z = -Math.sin(yaw), l = wide - R; for (let i = 0; i <= STEPS; i++) { const t = AHEAD * i / STEPS, px = at.x + at.vx * t, pz = at.z + at.vz * t; for (let s = -1; s < 2; s += 2) for (let q = 1; q > 0.5; q -= 0.4) { const o = shove(C, px + x * l * s * q, pz + z * l * s * q, at.y + 0.5, R); if (o.x || o.z) return true; } }
      return false;
    },
    step(at, yaw, line, dt, shove) {
      if (!line || !C) return 0; F.wait -= dt; if (F.near(at, yaw, line.wide, shove)) F.wait = HOLD; const to = F.wait > 0 ? 1 : 0, w = to ? 13 : 7, x = F.k - to, b = F.v + w * x, e = Math.exp(-w * dt); F.k = to + (x + b * dt) * e; F.v = (F.v - b * w * dt) * e; if (!to && F.k < 1e-3) F.k = F.v = 0; return F.k; // quick to fold, calm to open
    },
  }; return F;
}
