// Where the animals live that you can only fight (FOE_KINDS in echo/rules/giants.js): packs of one to four in the empty parts of the lands, each a walk from the next, off the road,
// and well away from the quiet places (wharf, village, beach, quests, the homes of the friendly ones). Laid last: nothing else changes its place.
// The home isles have no room for them: every open spot there is a home, a puzzle or the beach. Keep 15 m from the places of echo/rules/habitat.js as well.
//   layFoes(C, land, at)     at(x, z): how high the ground is there     id without the first letters of its land: its level stands in BANDS (echo/rules/wilds.js)
const PACKS = { // [id, species, x, z, how many, how wide, area]
  bellwater: [
    ['bw_wraith1', 'reedwraith', -188, -24, 2, 4.0, 'falls'], ['bw_wraith2', 'reedwraith', -88, -44, 1, 3.5, 'falls'], ['bw_wraith3', 'reedwraith', -212, -84, 3, 4.5, 'falls'], ['bw_wraith4', 'reedwraith', 108, -60, 2, 4.0, 'falls'],
    ['bw_wraith5', 'reedwraith', -152, 16, 1, 3.5, 'falls'], ['bw_wraith6', 'reedwraith', -120, -80, 2, 4.0, 'falls'],
    ['bw_reaper1', 'leafreaper', 68, -88, 1, 3.7, 'grove'], ['bw_reaper2', 'leafreaper', 80, -124, 2, 4.0, 'grove'], ['bw_reaper3', 'leafreaper', 156, -216, 3, 4.3, 'crags'],
    ['bw_reaper4', 'leafreaper', 20, -88, 1, 3.7, 'grove'], ['bw_reaper5', 'leafreaper', -88, -172, 2, 4.0, 'grove'], ['bw_reaper6', 'leafreaper', 0, -160, 3, 4.3, 'grove'],
    ['bw_boar1', 'thornboar', -20, -116, 2, 3.8, 'grove'], ['bw_boar2', 'thornboar', 44, -152, 3, 4.0, 'grove'], ['bw_boar3', 'thornboar', -40, -180, 1, 3.5, 'grove'], ['bw_boar4', 'thornboar', 56, -204, 2, 3.8, 'crags'], ['bw_boar5', 'thornboar', 184, -160, 3, 4.0, 'grove'],
    ['bw_eaves1', 'eavesfang', 12, -208, 2, 3.8, 'crags'], ['bw_eaves2', 'eavesfang', 112, -208, 1, 3.4, 'crags'],
    ['bw_weir1', 'weirfang', -128, 32, 2, 4.0, 'falls'], ['bw_weir2', 'weirfang', 96, 44, 1, 3.6, 'falls'], ['bw_weir3', 'weirfang', 218, -136, 2, 4.0, 'falls'], ['bw_weir4', 'weirfang', 124, -240, 2, 4.0, 'falls'], ['bw_weir5', 'weirfang', -60, -264, 2, 4.0, 'falls'],
    ['bw_shear1', 'shearlynx', -72, -80, 1, 3.5, 'grove'], ['bw_shear2', 'shearlynx', -36, -136, 2, 3.8, 'grove'], ['bw_shear3', 'shearlynx', 56, -176, 2, 3.8, 'grove'], ['bw_shear4', 'shearlynx', -120, -200, 3, 4.0, 'grove'],
  ],
  skerry: [
    ['sk_hound1', 'brinehound', -28, -12, 3, 3.8, 'meadow'], ['sk_hound2', 'brinehound', -44, -60, 4, 4.0, 'meadow'], ['sk_hound3', 'brinehound', 4, -52, 3, 3.8, 'grove'], ['sk_hound4', 'brinehound', 176, -160, 4, 4.0, 'crags'],
    ['sk_hound5', 'brinehound', -140, -108, 3, 3.8, 'grove'], ['sk_hound6', 'brinehound', 68, -152, 2, 3.6, 'grove'], ['sk_hound7', 'brinehound', 124, -88, 3, 3.8, 'grove'],
    ['sk_wreck1', 'wreckclaw', 183, -7, 1, 4.0, 'falls'], ['sk_wreck2', 'wreckclaw', 272, -36, 2, 4.6, 'falls'], ['sk_wreck3', 'wreckclaw', 144, -20, 1, 4.0, 'falls'], ['sk_wreck4', 'wreckclaw', 92, -252, 2, 4.6, 'crags'], ['sk_wreck5', 'wreckclaw', 176, -240, 1, 4.0, 'crags'],
    ['sk_boar1', 'thornboar', -12, -100, 2, 3.8, 'grove'], ['sk_boar2', 'thornboar', -124, -160, 3, 4.0, 'grove'], ['sk_boar3', 'thornboar', -56, -88, 2, 3.8, 'grove'], ['sk_boar4', 'thornboar', 36, -144, 3, 4.0, 'grove'],
    ['sk_eaves1', 'eavesfang', 132, -148, 2, 3.8, 'crags'], ['sk_eaves2', 'eavesfang', 132, -232, 1, 3.4, 'crags'],
    ['sk_shear1', 'shearlynx', 80, -92, 2, 3.8, 'grove'], ['sk_shear2', 'shearlynx', 224, -140, 3, 4.0, 'grove'],
  ],
  haunt: [ // in the wood and the long grass, out of sight of the road
    ['hn_shroud1', 'shroudwing', -32, 42, 1, 3.2, 'haunt'], ['hn_shroud3', 'shroudwing', 68, -6, 3, 3.8, 'haunt'],
['hn_shroud4', 'shroudwing', -34, -38, 3, 3.8, 'haunt'],
    ['hn_mount1', 'hollowmount', -58, 16, 1, 3.6, 'haunt'], ['hn_mount2', 'hollowmount', -58, -33, 2, 4.0, 'haunt'], ['hn_mount3', 'hollowmount', 10, -48, 2, 4.0, 'haunt'],
  ],
  peak: [ // THE DAUGHTER'S BACK, the wide green middle: forty metres from every giant, off the roads, none in the Horned Kingdom (that has its own guards)
    ['pk_boar1', 'thornboar', 124, -2, 2, 3.8, 'grove'], ['pk_boar2', 'thornboar', 68, -46, 3, 4.0, 'grove'], ['pk_boar3', 'thornboar', 80, 46, 2, 3.8, 'grove'], ['pk_reaper1', 'leafreaper', 88, -66, 3, 4.0, 'grove'],
    ['pk_weir1', 'weirfang', 104, -26, 2, 4.0, 'crags'], ['pk_weir2', 'weirfang', 188, 10, 2, 4.0, 'crags'], ['pk_shroud1', 'shroudwing', 200, 46, 2, 3.5, 'crags'],
    ['pk_shear1', 'shearlynx', 228, -6, 2, 3.8, 'crags'], ['pk_shear2', 'shearlynx', 124, -78, 2, 3.8, 'crags'], ['pk_eaves1', 'eavesfang', 152, -78, 2, 3.8, 'crags'], ['pk_eaves2', 'eavesfang', 184, -42, 2, 3.8, 'crags'], ['pk_eaves3', 'eavesfang', 248, -42, 2, 3.8, 'crags'],
  ],
  castle: [ // on the grass beside the walls, never by the village: statues, until you are close
    ['cs_eaves1', 'eavesfang', -46, -28, 3, 4.2, 'grove'],
  ],
};
export function layFoes(C, land, at) { for (const [id, herd, x, z, slots, r, area] of PACKS[land] || []) C.homes.push({ id, area, x, y: at(x, z), z, r, slots, kind: 'grass', busy: 1, herd, roam: 1 }); }
