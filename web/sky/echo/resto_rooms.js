// WOLKENTUIN: the rooms of the restaurant, for who asks what may be seen. In a room with solid walls the rest of the house, the garden and the land show only through its doors, arches and windows:
// what lies behind the wall is not drawn (lighter.js: createHoles, unseen.js). It was drawn all the same: the whole kitchen, the guests of three rooms and the garden, for a handful of dots.
//   roomsOf(plan, at) -> [{ name, box: [x0, y0, z0, x1, y1, z1], holes: [the same, flat] }] and .round, the round ones of those holes   metres of the world. All numbers come from the plan (places/resto_plan.js); the house does not turn (AT.yaw is 0)
export function roomsOf(plan, at) {
  if (at.yaw) return []; // boxes along x and z only
  const { DOORS: D, WINDOWS: W, INNER: I, ROOMS: R, CEIL } = plan, put = (x, y, z, X, Y, Z) => [x + at.x, y + (at.y || 0), z + at.z, X + at.x, Y + (at.y || 0), Z + at.z], made = new Map(), once = (q, f) => { if (!made.has(q)) made.set(q, f()); return made.get(q); }, door = q => once(q, () => put(q[0], 0, q[1], q[2], q[4], q[3])), pane = q => once(q, () => put(q[0], q[4], q[1], q[2], q[5], q[3])); // one hole between two rooms is one array: so you look on into the next room (lighter.js)
  const room = (name, [x0, z0, x1, z1], doors, panes, more = []) => ({ name, box: put(x0, -1, z0, x1, CEIL, z1), holes: [...doors.map(door), ...panes.map(pane), ...more] });
  const c = W.corner, v = R.veranda.box, bar = R.bar.box, k = R.kitchen.box;
  return Object.assign([
    room('kitchen', k, [D.kitchen, D.back], [W.herb, I.moon, I.hatch]),
    room('entry', R.entry.box, [D.street, D.north], [I.goldN, I.hall, I.hero]),
    room('front', R.front.box, [D.north, D.archN], [W.eastN, W.north, I.goldN], [put(c[2], c[4], c[1], c[2], c[5], c[3]), put(c[0], c[4], c[1], c[2], c[5], c[1])]), // the window across the corner: what you see through it leaves the room by one of the two sides behind it,
    room('south', R.south.box, [D.archS], [W.eastS, W.south, I.hall, I.ledge]),
    room('veranda', v, [D.archS, D.stone, D.garden], [W.gardenE, W.gardenW, W.west], [put(v[0], CEIL, v[1], v[2], CEIL, v[3])]), // its roof is glass
    room('bar', [k[2], bar[1], bar[2], bar[3]], [D.archN, D.stone, D.kitchen], [I.hero, I.ledge, I.moon, I.hatch]), // with the shelves behind the bar and the passage: as far as the wall of the kitchen
  ], { round: [pane(I.moon)] }); // round: a hole whose edge must stay round, also from afar (lighter.js)
}
