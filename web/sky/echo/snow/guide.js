// WOLKENTUIN, the snow quest: Tuantuan shows the way to her. He hops a few metres ahead along a known way, waits when you wait, and comes back to you when you stand still for a while or go elsewhere.
//   const G = createGuide(me, follow, WAYS.isles)     G.update(dt) -> true once, when you are both at the end     G.on: he is ahead of you now
// follow: follow.js. He only ever gets a place to go to (hold) or is let loose (start): how he walks is all in there.
const { hypot, min, max } = Math;
export const WAYS = { // from the stones to the ship; from the ship to where she waits. tests/sky/snow_stones.test.mjs walks both
  isles: [[-66.6, -3], [-66, 2], [-65, 9], [-60, 14], [-54, 12.6], [-48, 13], [-41, 13.4], [-36, 13], [-24, 3], [-17, -3.6], [-13.6, 3], [-10, 8], [-4, 9], [1.2, 6], [1.8, -4], [.6, -14], [0, -26.5], [2.8, -31.8], [7, -34.2]],
};
export const AHEAD = 5.5, OFF = 9, LEFT = 9, STAY = 4; // metres before you; so far beside the way you go somewhere else; so far behind he runs to you first; seconds you stand still before he comes back to you, for a word
// the nearest place on a way: how far along it, and how far from it
export function along(way, x, z) { let best = 1e9, s = 0, at = 0; for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], dx = bx - ax, dz = bz - az, l = hypot(dx, dz), k = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = hypot(ax + dx * k - x, az + dz * k - z); if (d < best) { best = d; at = s + l * k; } s += l; } return { s: at, d: best, long: s }; }
export function point(way, s) { for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], l = hypot(bx - ax, bz - az); if (s <= l || i === way.length - 1) { const k = min(1, max(0, s / l)); return [ax + (bx - ax) * k, az + (bz - az) * k]; } s -= l; } }
export function createGuide(me, follow, way) {
  let t = 0, stood = 0, set = -9, ahead = false, over = false; const back = () => { if (ahead) { ahead = false; set = -9; follow.start(); } };
  return {
    get on() { return ahead; }, stop: back,
    update(dt) {
      stood = hypot(me.vx || 0, me.vz || 0) < .3 ? stood + dt : 0; if (!follow.b || (t -= dt) > 0) return false; t = .25; if (over) { if (hypot(follow.b.x - me.x, follow.b.z - me.z) > 14) back(); return false; } /* he waits at the ship; you go away again: he comes along */ const m = along(way, me.x, me.z), b = follow.b, h = along(way, b.x, b.z), far = hypot(b.x - me.x, b.z - me.z);
      if (m.d > OFF || !me.ground && me.ground !== undefined || far > 16 || h.s < m.s - 2 && far > LEFT || stood > STAY && m.long - m.s >= 7) { back(); return false; } // you go another way, or he is far behind: beside you first
      const to = min(m.long, m.s + AHEAD); if (!ahead || Math.abs(to - set) > 1.4 || to === m.long && set !== to) { ahead = true; set = to; const [x, z] = point(way, to); follow.hold({ x, y: me.y, z }, 7.5); }
      if (m.long - m.s < 7 && m.long - h.s < 1.6) { over = true; return true; } return false;
    },
  };
}
