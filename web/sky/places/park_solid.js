// Disney Park: what was drawn and had no body. You walked through the roof houses of Parcel Dash, the red rocks, the rocks of the cave and the walls of the Comet Forge.
// Measured on the drawn park, between your knees and your head. x, z, how wide, how high.
export const ROCKS = [
  [-134.6, -119.1, 2.3, 10], [-141.7, -116.1, 2.3, 10], [-125.4, -124.9, 2.3, 10], [-118.3, -127.9, 2.3, 10], // at the mouth of the Glowriver cave
  [-127.7, 92.1, 3.2, 8], [-124.8, 90.2, 3.3, 11], [-124.4, 86.4, 3.3, 11], [-127.7, 83.9, 3.2, 8], // the Coal Finch's island
  [-150.7, 31.6, 4.7, 24], [-152, 34.5, 2.2, 17], [-181.4, -29.1, 4.8, 26], [-184.4, -27.7, 2.3, 19],
  [-218.6, 34.7, 8.2, 9], [-221.9, 25.4, 8.3, 16], [-220.3, 20, 4.2, 11], [-222.2, 10.4, 8.3, 28], [-217.5, 8.4, 4.1, 20], [-221.7, -6.3, 8.5, 14], [-216.8, -2.7, 4, 10], [-218.4, -21.3, 8.3, 10],
];
export const ROOFS = { n: 7, step: 11, hx: 3.5, h: 7.5, room: 5.6 }; // the houses you run over. The first one is a gate: the road and the start of the ride lie under it (echo/park/festival.js draws the same)
export function solid(K, { x, z }, S) {
  const wall = (x, z, hx, hz, h) => K.box(x, h, z, hx, hz, { h, look: 'none', wall: true });
  for (const [x, z, r, h] of ROCKS) K.cyl(x, h, z, r, { h, look: 'none', wall: true });
  const { n, step, hx, h } = ROOFS, from = z - step / 2, to = z - (n - 0.5) * step; wall(x, (from + to) / 2, hx, (from - to) / 2, h);
  for (const s of [-1, 1]) for (const t of [-1, 1]) wall(x + s * 3.1, z + t * 4.95, 0.4, 0.4, h);
  const x0 = 206 * S, x1 = 289 * S, z0 = 13 * S, z1 = 69 * S, w = 0.45, H = 22; // the hall of the Comet Forge: open at its gate
  wall(x0, (z0 + z1) / 2, w, (z1 - z0) / 2, H); wall(x1, (z0 + z1) / 2, w, (z1 - z0) / 2, H); wall((x0 + x1) / 2, z0, (x1 - x0) / 2, w, H);
  wall(140.7, z1, 3.35, w, H); wall(175, z1, 17.7, w, H);
}
