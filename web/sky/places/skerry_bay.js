// WOLKENTUIN, the lands: the bay of the Rime Flats on Ebbstone Coast. Round dark water with ice on it; here the palace of ice rises out of the sea (echo/snow).
// Numbers only, and what you stand on: the page, the service and the tests read this one table. Move BAY, and the whole place moves with it.
// "Local" is metres from the middle, +z is south, to the beach. A direction a in radians: x = sin a, z = cos a (0 is south, 90 degrees east).
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the server
const { sin, hypot, atan2, min, max, abs, PI } = Math, D = PI / 180;
export const BAY = { x: -83, z: -222 }, LEVEL = -1.1, BED = -2.8, WIDE = 33; // the middle; how high the water stands, its floor, how far it goes
export const LAND = { from: -31 * D, to: 103 * D }; // between these there is shore; round the rest the sea is open: the water runs on to the edge of the island and falls into the clouds
const step = (a, b, x) => { const k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// how far the water comes from the middle, in that direction. South a point of snow runs out to 19.6 m: there you arrive, and there the bridge ends
export function shore(a) {
  a = a > PI ? a - 2 * PI : a; const s = abs(a), k = a < 0 ? step(13 * D, 34 * D, s) : step(13 * D, 42 * D, s), r = a < 0 ? WIDE : 27.2 + (WIDE - 27.2) * step(98 * D, 122 * D, s);
  return 19.6 + (r - 19.6) * k + k * step(PI, 2.6, s) * (.45 * sin(a * 9 + 1) + .25 * sin(a * 17));
}
// how far you see the water. Before the land it ends at the shore; on the open side it goes on, and there it falls
export function brim(a) { a = a > PI ? a - 2 * PI : a; const b = a < LAND.from ? a + 2 * PI : a, k = step(LAND.to, LAND.to + .42, b) * step(2 * PI + LAND.from, 2 * PI + LAND.from - .42, b); return shore(a) + k * (9.4 + 3.7 * sin(b * 3 + .4) + 2.1 * sin(b * 7 + 2) + .9 * sin(b * 13)); }
// who was saved in the palace of ice or on the long bridge to it, and comes back when it is gone: at the head of the bridge. null: not over this sea
export const wake = (x, z) => (x > BAY.x - 40 && x < BAY.x + 52 && z < BAY.z + 19 && z > BAY.z - 146 ? [BAY.x, BAY.z + 22] : null);
export const wet = (x, z) => { const d = hypot(x -= BAY.x, z -= BAY.z); return d < 19 || d < 50 && d < brim(atan2(x, z)); }; // world places
// what you stand on: the ground of the land, with the bay cut out of it. back: so far behind the edge it goes down already
export const dip = (top, back = 0) => (x, z) => {
  const a = x - BAY.x, b = z - BAY.z, q = a * a + b * b; if (q > 1764) return top(x, z); const d = hypot(a, b); if (d < 18.5) return BED; const r = shore(atan2(a, b)); let h = top(x, z); if (h < 0 && d >= r) h *= step(3, 10, d - r); /* a firm bank of snow, also beside the bed of the old sea */ if (d >= r + back) return h;
  return h + (BED - h) * step(0, .7, r + back - d);
};
// for the map, the sound and whoever looks for water: round pieces that run together
export const PIECES = [[0, -2, 21], [14, 0, 17], [-14, 0, 17], [0, -14, 18], [15, -13, 13], [-15, -13, 13], [-22, 10, 10], [19, 8, 7]];
// own: its picture is made in echo/snow/bay.js. drawn: the lawn is drawn in squares of a metre and a half, so under the edge of the shore it steps back; snow and ice hang over it
export function layBay(K, C, g) { const top = g.top; g.top = dip(top); g.drawn = dip(top, 2.2); K.water(BAY.x, LEVEL, BAY.z, PIECES); C.water[C.water.length - 1].own = true; C.bare = [{ x: BAY.x, z: BAY.z, r: 52 }]; }
