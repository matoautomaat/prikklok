// THE MIRROR COURT on Ebbstone Coast (x 182, z -110, east of the lamp hill): a drowned fencing court, a round floor of pale stone under a hand of water, with what is left of
// its colonnade round it. Sivarre, its last master, still practises there (combat/rt_duel.js). Here: what you stand on and bump into; echo/skerry/duel.js draws it.
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the server
import { GIANT } from '../echo/rules/giants.js';
const { sin, cos, atan2, PI } = Math;
export const COURT = { x: 182, z: -110, y: .7, r: 16, ring: 15.4 }; // y: how high the floor lies; ring: where the columns stand
export const COURT_FLOOR = [COURT.x, COURT.z, COURT.r + .6, COURT.y];
const GATE = .35; // the open side: where the way from the lamp hill comes in, radians from +z
// [angle from +z, how high, width, 1: an arch from this one to the next]. The open gaps are where you come in and where the view to the sea is
export const COLUMNS = [[.85, 5.6, .55, 1], [1.33, 5.6, .55, 0], [1.9, 2.1, .6, 0], [2.42, 6.2, .55, 1], [2.9, 6.2, .55, 1], [3.38, 6.2, .55, 0], [3.95, 3, .6, 0], [4.45, 5.4, .55, 1], [4.93, 5.4, .55, 0], [5.55, 1.5, .62, 0], [-.18, 4.4, .55, 0]];
export const onRing = (a, r = COURT.ring) => [COURT.x + sin(a) * r, COURT.z + cos(a) * r];
export const SIV = { x: COURT.x + sin(GATE + PI) * 3, z: COURT.z + cos(GATE + PI) * 3 }; // where it stands and waits
export const SIV_STAND = { x: COURT.x + sin(GATE) * 8, z: COURT.z + cos(GATE) * 8 };
export function layCourt(C, post) {
  for (const [a, h, w] of COLUMNS) { const [x, z] = onRing(a); post(x, z, w + .12, h, 'court'); }
  (C.bare ||= []).push({ x: COURT.x, z: COURT.z, r: COURT.r + 1.2, clean: true }); // no grass through the tiles
  const yaw = atan2(SIV_STAND.x - SIV.x, SIV_STAND.z - SIV.z);
  C.guards.push({ id: 'sivarre', giant: true, wild: true, x: SIV.x, y: COURT.y, z: SIV.z, yaw, stand: { ...SIV_STAND, y: COURT.y, yaw: atan2(SIV.x - SIV_STAND.x, SIV.z - SIV_STAND.z) }, r: COURT.r, name: GIANT.sivarre.name, team: [['sivarre', GIANT.sivarre.level]], notice: 12, begins: 9.5 });
}
export const COURT_TEXTS = {
  'court.won': ['The water lies still. Mirror core: +{n} dust', '水面归于平静。镜心：+{n} 星尘'], 'court.later': ['Not counted yet. It is waiting for the connection.', '还没有记录，正在等待网络。'],
  'court.near': ['Somebody practises in the water, alone', '有人独自在水中练剑'],
};
