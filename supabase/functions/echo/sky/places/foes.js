// Where the animals live that you can only fight (FOE_KINDS in echo/rules/giants.js): packs of one to four in the empty parts of the big lands, each a walk from the next, off the road,
// and well away from the quiet places (wharf, village, beach, quests, the homes of the friendly ones). Laid last: nothing else changes its place.
//   layFoes(C, land, at)     at(x, z): how high the ground is there     id without the first letters of its land: its level stands in BANDS (echo/rules/wilds.js)
const PACKS = { // [id, species, x, z, how many, how wide, area]
  bellwater: [
    ['bw_wraith1', 'reedwraith', -188, -24, 2, 4.0, 'falls'], ['bw_wraith2', 'reedwraith', -88, -44, 1, 3.5, 'falls'], ['bw_wraith3', 'reedwraith', -212, -84, 3, 4.5, 'falls'], ['bw_wraith4', 'reedwraith', 108, -60, 2, 4.0, 'falls'],
    ['bw_wraith5', 'reedwraith', -152, 16, 1, 3.5, 'falls'], ['bw_wraith6', 'reedwraith', -120, -80, 2, 4.0, 'falls'],
    ['bw_reaper1', 'leafreaper', 68, -88, 1, 3.7, 'grove'], ['bw_reaper2', 'leafreaper', 80, -124, 2, 4.0, 'grove'], ['bw_reaper3', 'leafreaper', 156, -216, 3, 4.3, 'crags'],
    ['bw_reaper4', 'leafreaper', 20, -88, 1, 3.7, 'grove'], ['bw_reaper5', 'leafreaper', -88, -172, 2, 4.0, 'grove'], ['bw_reaper6', 'leafreaper', 0, -160, 3, 4.3, 'grove'],
  ],
  skerry: [
    ['sk_hound1', 'brinehound', -28, -12, 3, 3.8, 'meadow'], ['sk_hound2', 'brinehound', -44, -60, 4, 4.0, 'meadow'], ['sk_hound3', 'brinehound', 4, -52, 3, 3.8, 'grove'], ['sk_hound4', 'brinehound', 176, -160, 4, 4.0, 'crags'],
    ['sk_hound5', 'brinehound', -140, -108, 3, 3.8, 'grove'], ['sk_hound6', 'brinehound', 68, -152, 2, 3.6, 'grove'], ['sk_hound7', 'brinehound', 124, -88, 3, 3.8, 'grove'],
    ['sk_wreck1', 'wreckclaw', 192, -84, 1, 4.0, 'falls'], ['sk_wreck2', 'wreckclaw', 272, -36, 2, 4.6, 'falls'], ['sk_wreck3', 'wreckclaw', 144, -20, 1, 4.0, 'falls'], ['sk_wreck4', 'wreckclaw', 92, -252, 2, 4.6, 'crags'], ['sk_wreck5', 'wreckclaw', 176, -240, 1, 4.0, 'crags'],
  ],
};
export function layFoes(C, land, at) { for (const [id, herd, x, z, slots, r, area] of PACKS[land] || []) C.homes.push({ id, area, x, y: at(x, z), z, r, slots, kind: 'grass', busy: 1, herd }); }
