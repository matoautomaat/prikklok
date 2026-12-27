// WOLKENTUIN, the great Ebbstone Coast: a few things of a man's height that break an even wall or an empty meadow. You walk round them; the picture is
// echo/skerry/small.js. x east, z south
export const ICE = [[-8.6, -230, 2, 6.4, 7], [-7.6, -213, 1.7, 4.8, 6], [-7.4, -199.5, 1.4, 3.4, 4], [48, -190, 1.7, 5, 6]]; // pillars of ice against the walls of the Rime Flats: [x, z, how wide, how high, how many]
export const FALLEN = [[-11.4, -221.6, 1.5], [-9.2, -224.4, .8], [46.4, -196.6, 1.2]]; // what broke off: [x, z, size]
export const NICHE = { x: 138.6, z: -146, w: 1.75, h: 3.7 }; // two columns and a stone across, with a light under it: somebody remembers the old giant here. It looks north
export function laySmall(post, lantern) {
  for (const [x, z, r, h] of ICE) post(x, z, r, h * .7, 'ice');
  for (const [x, z, s] of FALLEN) post(x, z, .92 * s, s * .9, 'rock');
  for (const s of [-1, 1]) post(NICHE.x + s * NICHE.w, NICHE.z, .62, NICHE.h, 'basalt');
  lantern(NICHE.x, NICHE.z + 1.3);
}
