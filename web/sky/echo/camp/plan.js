// WOLKENTUIN: the training camps, one near the ship in every land (the owner, 29-12: "every area should have an area like this with training dummy,
// near the ship, make it a real training camp"). Only numbers: where each one lies, which way it opens, its colours. No picture, no THREE.
// A camp is a round of RADIUS metres of flat ground. Nothing in it is a wall of the land: the course, and so the copy of the service, stays as it was.
//   campOf('castle') -> { at: [x, z], yaw, ... } or null      spotsOf(camp, floor) -> the four straw figures      inCamp(camp, x, z, y, more)
// Nobody puts a home of a wild animal within CLEAR metres of one.
export const RADIUS = 6.6, CLEAR = 16;
// a, b: the cloth · wood · sand: dark and light of the ground · extra: what makes it of this land (build.js)
export const CAMPS = {
  isles: { at: [-20.2, -17.4], to: [.8, -30.9], a: '#c8473c', b: '#f6e6c2', wood: '#8a5c3a', sand: ['#cbb083', '#e4d1a4'], extra: 'lanterns' },
  castle: { at: [-10.5, 65.4], to: [0, 62.8], a: '#33589c', b: '#f0cf6e', wood: '#7a5638', sand: ['#b9a988', '#d8cba8'], extra: 'shields' },
  haunt: { at: [14, 42.7], to: [0, 49], a: '#5b3f86', b: '#e9a24a', wood: '#5a463f', sand: ['#857a80', '#a89c9c'], extra: 'lanterns' },
  fair: { at: [15.5, 44.4], to: [0, 41.8], a: '#dd5577', b: '#fff3da', wood: '#a06c44', sand: ['#d6b98c', '#ecd8ae'], extra: 'bunting' },
  park: { at: [-38.5, 191.5], to: [0, 204.4], a: '#3f8fc4', b: '#ffe9a8', wood: '#a87850', sand: ['#d8c19a', '#f0dfba'], extra: 'bunting' },
  bellwater: { at: [-26, 17], to: [-22.6, 20.2], a: '#2f8a86', b: '#f4ead2', wood: '#7d5a40', sand: ['#b7b39c', '#d6d2b8'], extra: 'lanterns' },
  peak: { at: [8, 64.5], to: [1.1, 63.3], a: '#b5533c', b: '#e9e4f2', wood: '#6a5148', sand: ['#8e8a98', '#bdb9ca'], extra: 'snow' }, // not (11, 58): a home of animals lies 13.6 m from there, inside the camp (CLEAR); its tent not among the birds (pk_birds), its rope not before the gate of the ship
  skerry: { at: [182, 25], to: [170, 34], a: '#3d6f8e', b: '#ece4d0', wood: '#8d7a66', sand: ['#c6b690', '#e2d6b2'], extra: 'kegs' },
};
const turn = c => Math.atan2(c.to[0] - c.at[0], c.to[1] - c.at[1]);
export const campOf = land => (CAMPS[land] ? { land, yaw: turn(CAMPS[land]), ...CAMPS[land] } : null);
// from the camp's own metres (x to the side, z towards the open side) to the land
export const place = (c, x, z) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); return [c.at[0] + x * k + z * s, c.at[1] - x * s + z * k]; };
// one big and one small that stand, one on a rail, one that strikes back. turn: where its face looks, from the open side
export const FIGURES = [
  { id: 'camp-1', x: -2.5, z: .5, k: 1 }, { id: 'camp-2', x: -3.9, z: 1.7, k: .72 },
  { id: 'camp-rail', x: -.3, z: -3.2, k: .9, move: [1.9, 0, 5.2] }, { id: 'camp-drill', x: 3.1, z: .1, k: 1, drill: true },
];
export const MASTER = { x: 1.1, z: 4.9 }; // the drill master, beside the way in
// What you cannot walk through: [x, z, radius]. Only your own feet are kept out, softly, and never in a fight that the service plays again.
export const THINGS = [[-4.1, -3.9, 1.45], [3.3, -4.5, .55], [4.3, -4.1, .55], [5.35, -2.2, .5], [5.6, -1.1, .42]];
export const spotsOf = (c, floor) => FIGURES.map(({ x, z, move, ...q }) => { const [X, Z] = place(c, x, z), s = Math.sin(c.yaw), k = Math.cos(c.yaw); return { ...q, x: X, z: Z, y: floor(X, Z), yaw: c.yaw, ...(move && { move: [move[0] * k + move[1] * s, -move[0] * s + move[1] * k, move[2]] }) }; });
export const inCamp = (c, x, z, more = 0) => !!c && Math.hypot(x - c.at[0], z - c.at[1]) < RADIUS + more;
