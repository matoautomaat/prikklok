// WOLKENTUIN, the lands: how the stone lion turtle of Bellwater swims through the air. Its legs are modelled as it stands (art/sky/stone/lion.py); here the same
// skin, with the same paint, is laid out for flight once when it is sewn: the leg stretched, the paw flat and wide with its toes spread, and the whole a little
// swept back, as the paddle of a sea turtle. Then a slow stroke, left before together with right behind.
//   const f = reach(back)    f.at(x, y, z) -> where that point of the standing leg goes (metres, left side)     f.joints   shoulder, elbow, wrist, toes
//   stroke(u, side, back)    the turns of the four bones, u in strokes      SECONDS  one stroke
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ramp = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); }, DEG = Math.PI / 180;
const ELBOW = [12, -6], WRIST = [14, -21], TOES = [25, -27], FORE = [0.132, -0.991]; // of the standing leg; the way its lower half goes
export const SECONDS = 8;
// fore: how much longer the lower half is; open: how far elbow and wrist unfold; wide, flat: the paw; fan: how far its toes spread; sweep: how far the leg curves back to its paw
const FRONT = { fore: 0.95, elbow: 62, wrist: -70, wide: 1.5, flat: 0.78, fan: 0.34, sweep: 0.70 }, HIND = { fore: 0.70, elbow: 58, wrist: -76, wide: 1.36, flat: 0.78, fan: 0.30, sweep: 0.36 };

export function reach(back = false) {
  const F = back ? HIND : FRONT, turn = (x, y, c, a) => { const k = Math.cos(a), s = Math.sin(a), u = x - c[0], v = y - c[1]; return [c[0] + u * k - v * s, c[1] + u * s + v * k]; };
  const at = (x, y, z) => {
    const e = ramp(-9, 9, (x - ELBOW[0]) * 0.58 + (y - ELBOW[1]) * -0.815), w = ramp(-6, 7, (x - WRIST[0]) * 0.75 + (y - WRIST[1]) * -0.66), p = ramp(0.2, 1, w), out = clamp((x - 17) / 18);
    if (x > 27 && y < -24) { // the claws run out to a point (flattened they would end as blocks): each one drawn in to its own middle, and a little longer
      const m = Math.abs(z) > 4.8 ? 7.4 : 2.4, zc = z < 0 ? -m : m, xs = m > 4 ? 27.3 : 29, c = clamp(((x - xs) * 0.8 + (-26.7 - y) * 0.6) / 7), k = 1 - 0.86 * ramp(0.12, 1, c), yc = -26.6 - 4.2 * c * c; z = zc + (z - zc) * k; y = yc + (y - yc) * k; x += 2 * c * c;
    }
    // the paw as it lies: wide and flat, the toes apart, the claws no longer hooked into the ground
    let X = x, Y = y, Z = z; if (p > 0) { const a = z * F.fan / 7 * ramp(0, 1, out), r = Math.max(0, x - 17), hook = Math.max(0, x - 28.5); Y = -26 + (y + 26 + hook * 0.62) * (1 + (F.flat - 1) * p) - 0.004 * r * r * p; Z = z * (1 + (F.wide - 1) * p) + Math.sin(a) * r * p; X = x - (1 - Math.cos(a)) * r * p + r * 0.12 * p; }
    const down = clamp((x - ELBOW[0]) * FORE[0] + (y - ELBOW[1]) * FORE[1], 0, 15) * F.fore * e; // the lower half longer
    [X, Y] = turn(X, Y, WRIST, F.wrist * DEG * w); X += FORE[0] * down; Y += FORE[1] * down; [X, Y] = turn(X, Y, ELBOW, F.elbow * DEG * e);
    const L = 52, q = clamp((X - 6) / L), over = Math.max(0, X - 6 - L), n = 6; let cx = Math.min(X, 6), cz = 0; if (q > 0) { for (let i = 0; i < n; i++) { const a = F.sweep * ((i + 0.5) / n * q) ** 1.4; cx += Math.cos(a) * L * q / n; cz += Math.sin(a) * L * q / n; } cx += Math.cos(F.sweep) * over; cz += Math.sin(F.sweep) * over; } const a = F.sweep * q ** 1.4;
    return [cx - Math.sin(a) * Z, Y, cz + Math.cos(a) * Z];
  };
  return { at, joints: [[0, 0, 0], at(...ELBOW, 0), at(...WRIST, 0), at(...TOES, 0)] };
}

// Reaching out in front, then heavily down and back with the paw pressed open by the air, then up and forward again with a loose paw. Elbow, wrist and toes come after each other
export function stroke(u, s = 1, back = false) {
  const a = u * Math.PI * 2, w = a + 0.35 * Math.sin(a), k = back ? 0.8 : 1, c = d => Math.cos(w - d), n = d => Math.sin(w - d);
  return { yaw: s * 0.21 * c(0) * k, lift: (-0.17 * n(0) + 0.02) * k, twist: s * 0.10 * n(0.2) * k, elbow: s * 0.10 * c(0.6) * k, bend: (-0.10 * n(0.6) + 0.03) * k, wrist: (0.21 * c(1.0) - 0.05) * k, curl: 0.24 * c(1.5) * k - 0.08, pull: clamp(n(0.1)) };
}
