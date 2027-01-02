// WOLKENTUIN, the mountain of the giants: WHO GUARDS the Horned Kingdom 牛角王国: its knights in their ranks (combat/rt_ranks.js), where they stand and which way they walk. Measures only.
//   guard(C) puts their homes into C.homes. `herd`: the kinds of a troop, one word for each place (echo/rules/wilds.js) · `path`: [x, z], there and back again (echo/march.js) · `posts`: [x, z, yaw], they stand there
// Every name begins with pk_horn: so the level rule of the road to the bull counts for them too (echo/rules/story_form.js). Nobody walks farther than WIDE from the middle of its home: a fight has to begin within 16 m of it.
export const WIDE = 12;
export const TROOPS = [
  // the upper town: they let you walk by. Strike first, and you have them
  { id: 'pk_hornroad', x: 299, z: 14.5, r: 3, herd: 'horncaptain hornlance hornlance', fierce: false, path: [[296.4, 24.4], [298, 18.4], [299.8, 12.6], [302, 6]] },
  { id: 'pk_hornstreet', x: 297.8, z: -36, r: 3, herd: 'hornlance mooguard', fierce: false, path: [[298, -26], [297.5, -32], [297.6, -40], [298.6, -46.5]] },
  { id: 'pk_hornfields', x: 306, z: 45.6, r: 3, herd: 'mooguard hornlance', fierce: false, path: [[296.6, 41.2], [301.4, 43.6], [309, 46], [316.8, 46]] },
  { id: 'pk_horncourt', x: 306, z: -56.4, r: 3.4, herd: 'horncaptain ironyoke ironyoke', fierce: true, posts: [[306, -57.6, 0], [303.1, -56.6, 0], [308.9, -56.6, 0]] },
  // the lower town is theirs: here they come at you
  { id: 'pk_hornparade', x: 371, z: 0, r: 4.4, herd: 'ironyoke mooguard mooguard', fierce: true },
  { id: 'pk_hornsmiths', x: 353.6, z: -36.5, r: 3, herd: 'ironyoke hornlance', fierce: true, path: [[352, -27], [353, -33.5], [354, -40], [355.8, -46]] },
  { id: 'pk_hornquarters', x: 366.6, z: 32, r: 3, herd: 'horncaptain hornlance mooguard', fierce: true, path: [[366, 22.6], [367, 28.6], [368.6, 34.6], [364, 39.4]] },
];
export function guard(C, top) { for (const { id, x, z, r, herd, ...more } of TROOPS) C.homes.push({ id, area: 'crags', x, y: top(x, z), z, r, slots: herd.split(' ').length, kind: 'grass', herd, ...more }); }
