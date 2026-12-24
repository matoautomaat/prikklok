// ECHO ISLES: where the materials for the lanterns lie (rules/catch.js says how many of what in every area and when it is back),
// and where the workbenches stand. Never in the home of an animal, never on something you can find, a few steps beside a road:
// reed at the water, amber under old trees, jade where water runs, quartz by the rocks. Tried in tests/echo/craft.test.mjs.
import { floorAt } from '../sim.js';
import { LODES } from './rules/catch.js';

// id: [x, z, about how high]
export const LAY = {
  isles: {
    s_camp_reed1: [-8.5, 6.5, 2.2], s_camp_reed2: [-3, -1, 2.2], s_camp_quartz1: [13.5, 3, 0], s_camp_quartz2: [-2.5, 22, 2],
    s_meadow_reed1: [13, 40, 0], s_meadow_reed2: [30, -4, 0.2], s_meadow_reed3: [24.5, 20, 0], s_meadow_reed4: [-29, 0.5, 0], s_meadow_reed5: [15, 28.5, 0], s_meadow_quartz1: [34.5, -22, 1.6], s_meadow_quartz2: [-31, 16, 0], s_meadow_quartz3: [-2.5, -32.5, 0], s_meadow_quartz4: [35, 33.5, 0],
    s_grove_amber1: [-56.5, -10, -2.4], s_grove_amber2: [-77, 12, -2.4], s_grove_amber3: [-59, 25, -2.4], s_grove_reed1: [-49.5, -30.5, -0.4], s_grove_reed2: [-56, 8.5, -2.4], s_grove_reed3: [-71, -6.5, -2.4], s_grove_quartz1: [-39.5, -39, -0.1], s_grove_quartz2: [-61.5, -21, -2.4],
    s_falls_jade1: [-16.5, -70, -0.6], s_falls_jade2: [12, -51, -0.6], s_falls_jade3: [24.5, -87.5, 6.6], s_falls_reed1: [-46.5, -55, 0.2], s_falls_reed2: [28, -49, 1.4], s_falls_reed3: [6.5, -74.5, 5.2], s_falls_reed4: [-18.5, -55, -0.5], s_falls_quartz1: [31.5, -54.5, 1.4], s_falls_quartz2: [-2.5, -61, -0.6],
    s_ember_amber1: [57.5, 39.5, 3.6], s_ember_amber2: [82.5, 47.5, 6.6], s_ember_jade1: [69.5, 18, 0.6], s_ember_quartz1: [73.5, 35, 3.6], s_ember_quartz2: [54.5, 24.5, 0.6], s_ember_quartz3: [85, 59, 9.6], s_ember_quartz4: [67, 26, 0.6],
    s_crags_star1: [76, -82.5, 21], s_crags_jade1: [55.5, -33, 2.4], s_crags_jade2: [66.5, -66.5, 21], s_crags_jade3: [43, -73, 17.3], s_crags_quartz1: [59.5, -48.5, 9], s_crags_quartz2: [62, -10, 2.4], s_crags_quartz3: [58, -78.5, 21], s_crags_quartz4: [51, -23, 2.4],
    s_moon_star1: [105.5, -100, -10.4], s_moon_star2: [88, -99.5, -12], s_moon_jade1: [96.5, -93.5, -12], s_moon_jade2: [93.5, -106.5, -12], s_moon_reed1: [101, -105, -12.1], s_moon_reed2: [103, -93.5, -12],
  },
  castle: {
    s_castle_amber1: [22.5, 51.5, 0.2], s_castle_amber2: [30, 16.5, 0], s_castle_jade1: [8, -59, 78], s_castle_jade2: [11, -41.5, -0.3], s_castle_reed1: [14.5, -12, 0], s_castle_reed2: [-13, -33.5, -0.6], s_castle_reed3: [14, -58.5, -0.8], s_castle_quartz1: [-11, -1.5, 0], s_castle_quartz2: [24.5, -28.5, 0], s_castle_quartz3: [-25.5, -23, 0],
  },
  peak: {
    s_peak_jade1: [-42.5, 30, 0], s_peak_reed1: [8, -59, 0], s_peak_reed2: [43.5, -29, 0], s_peak_reed3: [-2.5, -32.5, -12], s_peak_quartz1: [-42.5, 46, 0], s_peak_quartz2: [51, 8.5, 0], s_peak_quartz3: [-25, -64.5, 0], s_peak_quartz4: [-6.5, 63.5, 0],
    s_crown_star1: [-11, -1.5, 126], s_crown_star2: [-1.5, -28, 126], s_crown_amber1: [14.5, -12, 126], s_crown_amber2: [-15, -17, 126], s_crown_jade1: [5, 1, 126], s_crown_jade2: [-1.5, 8, 115.7],
  },
};
// x, z, about how high, and where its front looks
export const BENCHES = {
  isles: [{ id: 'fire', x: 2, z: -9.5, y: 2.2, yaw: 0.35 }, { id: 'meadow', x: 11, z: -22, y: 0, yaw: -1.2 }],
  castle: [{ id: 'village', x: 2, z: 52, y: 0, yaw: 0.2 }],
  peak: [{ id: 'fire', x: 3.5, z: 50, y: 0, yaw: -0.5 }],
};
export const landOf = C => Object.keys(LAY).find(k => k === C.land) ?? (C.areas?.some(a => a.key === 'castle') ? 'castle' : C.areas?.some(a => a.key === 'peak') ? 'peak' : C.areas?.some(a => a.key === 'meadow') ? 'isles' : null);
export function lodesOf(C) { // [{ id, area, kind, x, y, z }] of this land, on the real ground
  const lay = LAY[landOf(C)] ?? {}; return LODES.filter(l => lay[l.id]).map(l => { const [x, z, h] = lay[l.id], y = floorAt(C, x, z, h + 0.7); return { ...l, x, z, y: y > -1e8 ? y : h }; });
}
export const benchesOf = C => (BENCHES[landOf(C)] ?? []).map(b => { const y = floorAt(C, b.x, b.z, b.y + 0.7); return { ...b, y: y > -1e8 ? y : b.y }; });
