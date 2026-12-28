// THE DEMON CASTLE: what stands beside the way, out of reach; only with the painted packs. Nothing here is ground: you never stand on it and never walk into it.
//   extras(D) -> a list for createKeep (keep/look.js)      spouts(D) -> where lava falls from the front of the keep
// Everything is measured from the yards and courts, so it goes along when they move. A thing gets a list of places and takes the first one where no floor is within reach
// (`gap` metres); is there none, it is left out. So it can never come between you and the lens, whatever the course becomes.
const { PI, hypot, abs, cos, sin, max, min } = Math;
// Pale Vesper is the end of the road: a lane of pale lights along the edge of her court, up to her throne. They stand on the floor, as the fires of a court do
export const lane = D => { const q = D.COURTS[3]; return [8, 3.6, -.8, -5.2].flatMap(u => [-1, 1].map(s => ({ look: 'dk_light', x: q.x + u, y: q.y, z: q.z + s * (q.half - 1), yaw: s < 0 ? 0 : PI }))); };
export function extras(D) {
  const L = [], taken = [], { LAVA, KEEP, LAKE, COURTS, YARDS } = D, put = (look, x, y, z, o = {}) => L.push({ look, x, y, z, yaw: 0, ...o });
  const free = (x, z, r, wide = 27) => D.parts.every(({ s }) => s.hx === undefined ? hypot(x - s.x, z - s.z) > s.r + r : hypot(max(0, abs(x - s.x) - s.hx), max(0, abs(z - s.z) - s.hz)) > r) && hypot(x - KEEP.x, z - KEEP.z) > wide && taken.every(q => hypot(x - q[0], z - q[1]) > r + q[2] - 2);
  const first = (r, l, use, gap = 3, w = 0) => { for (const [x, z, yaw = 0] of l) { const at = (w ? [-w, 0, w] : [0]).map(u => [x + cos(yaw) * u, z - sin(yaw) * u]); if (!at.every(q => free(...q, r + gap))) continue; for (const q of at) taken.push([...q, r]); use(x, z, yaw); return true; } return false; }; // r deep, and w to both sides when it is wide
  const post = (look, r, y, l, o = {}) => first(r, l, (x, z, yaw) => { put('dk_pillar', x, y, z, { r, h: y - LAVA + .6 }); put(look, x, y, z, { yaw, ...o }); }); // on a pillar out of the lava, its top at y
  // all round a square, from the side you see most: [x, z, turned to the middle]
  const round = (q, d, turns) => turns.map(a => { const x = q.x + cos(a) * d, z = q.z + sin(a) * d; return [x, z, Math.atan2(q.x - x, q.z - z)]; }), deg = (...l) => l.map(a => a * PI / 180);
  for (const y of YARDS) { const { door, perch } = wayOf(y); for (const [q, d] of [[door, 1.25], [perch, 4.6]]) if (q) taken.push([y.x + q[0] * (y.half + d), y.z + q[1] * (y.half + d), 4.5]); } // there they come from (way.js): nothing in front of it
  const [knell, ozmarel, vhorrak, vesper] = COURTS, big = q => q.half + 10;

  // the road out of the green: it warns you. Skulls on stakes, fires, and a dead tree with pale lights
  { const g = D.pier, side = (u, s, d) => [[g.x + u, g.z + s * (g.hz + d), s < 0 ? PI / 2 - .5 : PI / 2 + .5]]; for (const s of [-1, 1]) { post('dk_stake', .8, g.y - .2, side(5.5, s, 5)); post('kp_brazier', .8, g.y, side(.5, s, 5)); } first(3, side(-8, 1, 10), (x, z, yaw) => { put('dk_pillar', x, g.y - 1, z, { r: 2.4, h: g.y - LAVA }); put('dk_thorn', x, g.y - 1, z, { yaw, k: .85 }); }); }
  YARDS.slice(0, 2).forEach(y => { for (const s of [-1, 1]) post('dk_lord', 1.5, y.y + .6, [[y.x, y.z + s * (y.half + 8), s < 0 ? 0 : PI]]); }); // hooded lords look at who walks to the first court

  // Old Knell: where bells are poured
  first(4.2, [20, 23, 26] /* behind the lens: upright it hangs 9 to 16 m outside the corner you stand in, and closer by the ladle filled the picture */.flatMap(d => round(knell, knell.half + d, deg(180, 90, 270, 165, 195, 150, 210, 60, 120, 45, 30, 0))), (x, z, yaw) => put('dk_foundry', x, LAVA, z, { yaw }), 3, 5.5);
  first(2.4, round(knell, big(knell) - 2, deg(155, 205, 230, 130, 110, 250, 70, 290, 45)), (x, z, yaw) => { put('dk_bell', x, knell.y - .4, z, { yaw }); for (const [a, b] of [[0, 0], [1.4, 2.4], [-1.2, -2.2]]) put('kp_spike', x + a, LAVA - 4.6 + a * .3, z + b, { r: 3, h: 8 }); });
  first(3.8, round(knell, big(knell) - 1, deg(300, 250, 60, 110, 330)), (x, z, yaw) => { put('dk_plinth', x, LAVA - .6, z, { yaw }); put('dk_mould', x, LAVA + 3, z, { yaw }); });
  // Ozmarel: the judge of wax
  first(4.4, [8, 11].flatMap(d => round(ozmarel, ozmarel.half + d, deg(180, 270, 90, 150, 210))), (x, z, yaw) => put('dk_tribune', x, LAVA, z, { yaw }), 3, 6);
  for (const l of [deg(225, 240, 255), deg(135, 120, 105)]) first(2, round(ozmarel, big(ozmarel) - 2, l), (x, z, yaw) => { put('dk_pillar', x, ozmarel.y - .6, z, { r: 1.7, h: ozmarel.y - LAVA }); put('dk_candle', x, ozmarel.y - .6, z, { yaw }); });
  post('dk_scales', 1.8, ozmarel.y - .4, round(ozmarel, big(ozmarel) - 1, deg(290, 70, 310, 50)));
  // Vhorrak: the great kiln stands in the lava and reaches up to his court
  first(6, round(vhorrak, big(vhorrak) + 2, deg(90, 60, 120, 180, 150)), (x, z, yaw) => put('dk_kiln', x, vhorrak.y, z, { yaw }));
  // Pale Vesper: thorn trees on the wall behind her throne. Her court lies on the keep: they stand between its edge and the parapet
  for (const s of [-1, 1]) { put('dk_thorn', vesper.x - vesper.half - 2.2, vesper.y, vesper.z + s * 8.6, { yaw: PI / 2 + s * .5, k: s < 0 ? 1 : .92 }); put('dk_light', vesper.x - vesper.half - 1.6, vesper.y, vesper.z + s * 4.4); }

  for (const q of [knell, ozmarel]) for (const s of [-1, 1]) post('dk_banner', .9, q.y + .4, [-8, 8, 0].map(u => [q.x + u, q.z + s * (q.half + 7), s < 0 ? 0 : PI]));
  first(1, [-11, -14].map(d => [knell.x + 4, knell.z - knell.half + d, 0]).filter(([x, z]) => [-15, -8, 8, 15].every(u => free(x + u, z, 5))), (x, z) => put('dk_wall', x, LAVA, z, { n: 4 }));
  // every yard one small thing of its own, beside it, turned to it
  const THINGS = { dc1: ['dk_bones', 1.9], dc2: ['dk_ribs', 3.2, 2], dc3: ['dk_armoury', 1.8], dc4: ['dk_ram', 3.6, 3], dc6: ['dk_kennel', 1.8], dc7: ['dk_kitchen', 2.1], dc8: ['dk_flag', 1.9], dc9: ['dk_chapel', 1.6], dc10: ['dk_cage', 1.3], dc12: ['dk_flag', 1.9] };
  for (const y of YARDS) { const [look, r] = THINGS[y.id] || []; if (!look || y.y > 10) continue; first(r, [7.5, 9.5, 12].flatMap(d => round(y, y.half + d - 3 + r, deg(200, 160, 180, 270, 90, 240, 120, 45, 315, 0))), (x, z, yaw) => { const h = look === 'dk_cage' ? y.y + 7.5 : y.y - .3; if (look === 'dk_cage') put('kp_spike', x - 1.8, LAVA - .5, z, { r: 3, h: 13 }); else put('dk_pillar', x, h, z, { r: r * .95, h: h - LAVA + .6 }); put(look, x, h, z, { yaw }); }, 2.6); }
  COURTS.forEach(q => put('dk_sign', q.x, q.y, q.z, { n: q.n, yaw: q.yaw }));
  // far off: ruins on the edge of the lake, more of them behind that in the haze, and the mountain it all comes from
  const far = []; for (let i = 0; i < 40; i++) { const a = i * 2.39996, k = (i * 37 % 21) / 21, out = i % 3 === 2, d = out ? 1.22 + .22 * k : .95 + .1 * k, x = cos(a) * LAKE.hx * d, z = sin(a) * LAKE.hz * d; if (LAKE.x + x < -84 && !(LAKE.x + x < -204 && LAKE.z + z < -34 && LAKE.z + z > -92) /* there the river of the volcano comes down */ && free(LAKE.x + x, LAKE.z + z, 15)) far.push({ x, z, out, r: (out ? 3.4 : 2.1) + 1.7 * k, h: (out ? 20 : 9) + 17 * (1 - k), kind: i % 4 }); }
  put('dk_ruins', LAKE.x, LAVA, LAKE.z, { far, own: 'far' }); put('dk_volcano', VOLCANO.x, VOLCANO.y, VOLCANO.z, { k: VOLCANO.k, yaw: VOLCANO.yaw, own: 'volcano' }); put('dk_ash', -322, 42, -72, { k: 4.4, yaw: PI / 2, own: 'volcano' });
  return L;
}
import { wayOf } from '../rules/keep_groups.js';
export const VOLCANO = { x: -318, y: -7, z: -70, yaw: PI / 2 - .2, k: 5 };
// its river, from the crater over the ledge into the lake: [x, y, z, half as wide]; and where it comes up in the lake (keep/lava.js lets it run)
export const LANDS = [[-224, -5.6, -70], [-222.5, -5.8, -64], [-224, -5.6, -58]]; // where the three tongues of the river meet the lake
export const RIVER = [[-300.1, 19.1, -63, 8.3, 0, 0, 5.7, 1.8, 0, 2.2, 6.5], [-296.3, 17.9, -60.4, 7, 0, 0, 5, 1.6, 0, 1.6, 4.6], [-292.3, 16.4, -58, 6.1, 0, 0, 5.4, 1.8, 0, 1.4, 4], [-288.3, 15, -55.9, 6.7, 0, 0, 6.4, 2.1, 0, 1.8, 5.4], [-283.9, 13.7, -54.3, 6.1, 0, 0, 6.2, 2, 0, 1.8, 5.4], [-279.4, 12.8, -53.4, 6.1, 0, 0, 5.6, 1.6, 0, 1.9, 5.6], [-274.5, 11.4, -53.3, 5.5, 0, 0.01, 5.8, 1.9, 0, 1.3, 4.5], [-269.4, 10.7, -53.9, 5.8, 0, 0.16, 5.4, 2.1, 0, 0, 2], [-264.3, 9.4, -55.3, 7.7, 0, 0.31, 6.1, 2.2, 0, 0.8, 3.1], [-259.1, 9, -57.1, 9.1, 0, 0.24, 5.8, 2, 0, 0.8, 3.2], [-254, 8.2, -59.3, 11.4, 0, 0.09, 4.6, 3.8, 0, -0.4, 2.7], [-249.1, 6, -61.5, 10.7, 0, 0, 5.7, 2.3, 0, 0, 1.9], [-244.4, 4.6, -63.5, 10.8, 0, 0, 4.9, 1.9, 0, 0.2, 1.6], [-240.3, 3.6, -64.8, 11.8, 0, 0, 3.8, 1.4, 0, 0.4, 1.7], [-236.9, 2.8, -65.6, 11.9, 0, 0.23, 1.9, 0.8, 0, 0.5, 1.9], [-234.1, 2.1, -65.9, 12.7, 0, 0.46, 0.2, 0.2, 0, 0.7, 2.4], [-231.4, -0.2, -65.8, 13.8, 0, 0.69, -0.1, -0.1, 0, 1.8, 5.3], [-228.7, -3.4, -65.3, 13.4, 0, 0.92, -0.1, -0.4, 0, 2.5, 6.5], [-226.1, -6.5, -64.6, 11.7, 0, 0.85, 0.1, -0.5, 0, 2.3, 5.6], [-223.4, -9.7, -63.6, 10.7, 0, 0.62, 0.8, -0.3, 0, 2.1, 4.8]], SPRING = { x: -217, z: -61, r: 8, q: 4 };
export const spouts = D => [-1, 1].map(s => { const a = s * 27 * PI / 180, { KEEP } = D; return { x: KEEP.x + cos(a) * 20.5, z: KEEP.z + sin(a) * 20.5, y: KEEP.floor + 4.7, foot: D.LAVA, a, wide: .85 }; });
