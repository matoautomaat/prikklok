// THE DEMON CASTLE in its painted stone: the same solids as pieces.js, dressed with assets/demon.pack (models, art/sky/demon.py) and assets/demon.webp (sheet, tiles in
// demon/tiles.js). Everything goes into the same batches with one material, so the new look costs no strokes. Without the pack pieces.js draws it all as before.
//   const A = await loadArt(w)  -> { map, low, parts(name) } or null        dress(M, item, R, A) -> true when it has drawn this item
// What you stand on has its top exactly at y = 0 and its edge exactly where the ground ends.
import { TILES } from '../demon/tiles.js';
import { draw as plain } from './pieces.js';
const { PI, sin, cos, min, max, hypot, round, sqrt, abs, floor } = Math, TAU = PI * 2, WHITE = [1, 1, 1];

export async function loadArt(w) {
  if (!w.pieces?.add) return null; try { await Promise.all([w.pieces.add('demon'), ...['demon2', 'demon3'].map(n => w.pieces.add(n, {}, false).catch(e => console.warn('sky: a part of the demon castle did not come', n, e)))]); } catch (e) { console.warn('sky: the stone of the demon castle did not come', e); return null; }
  const map = w.pieces.parts('kp_gate')[0]?.material.map, tier = w.look.tier?.name || w.look.tier, low = tier === 'low', few = tier !== 'high'; if (!map) return null;
  return { map, low, has: n => w.pieces.has(n), few /* what there is a lot of, or stands far off, in its light form */, parts: (name, lo = low) => w.pieces.parts(lo && w.pieces.has(name + '_lo') ? name + '_lo' : name) };
}
const TOPS = [[0, 0, .98, .13], [.28, .1, .64, .11], [-.26, .16, .72, .12], [.08, -.32, .52, .11], [-.2, -.24, .38, .1], [.36, -.25, .3, .09], [.05, .38, .36, .1], [-.46, -.02, .26, .09]]; // the candles of kp_candles: x, z, height, radius (art/sky/demon.py)
const FINE = /^(dk_edge|dk_light|dk_skull|dk_thorn|dk_lord|dk_cage|dk_ribs|dk_ram|dk_flag|dk_kennel|dk_armoury|dk_chapel|dk_kitchen|dk_bones|dk_bellows|dk_pots|dk_sign|kp_candles|kp_brazier)/; // small things: a stroke of their own beside the walls, so from far off they are not drawn (look.js)
const model = (M, A, name, o = {}, lo) => { const to = M.fine && FINE.test(name) ? M.fine : M; for (const p of A.parts(name, lo)) (M.clear && p.name === 'glow' ? M.clear : to).model(p.geometry, o); };

// ---- floors: strips of the sheet beside each other; along a strip the picture goes on for ever, and a strip begins and ends in a joint
const uv = (T, s, u, v, shift = 0) => [T[0] + (T[2] - T[0]) * (u / (T[4] * s) + shift), T[1] + (T[3] - T[1]) * min(.995, max(.005, v))];
function strips(M, T, s, z0, z1, wide, R, ink = WHITE, y = 0, rows = 1, shade = null) { // shade(x, z): how light, then a strip is cut in six // wide(z): half the width there
  const n = max(1, round((z1 - z0) / (T[5] * s))), d = (z1 - z0) / n;
  for (let i = 0; i < n; i++) { const shift = R(), k = .9 + R() * .16, c = ink.map(v => v * k); for (let j = 0; j < rows; j++) {
    const a = j / rows, b = (j + 1) / rows, za = z0 + d * (i + a), zb = z0 + d * (i + b), wa = wide(za), wb = wide(zb), at = (x, z, v) => ({ p: [x, y, z], uv: uv(T, s, x, v, shift), ink: shade && c.map(v => v * shade(x, z)) }); if (shade) for (let q = 0; q < 6; q++) { const l = q / 3 - 1, r = l + 1 / 3; M.face([at(wb * l, zb, b), at(wb * r, zb, b), at(wa * r, za, a), at(wa * l, za, a)], c); } else M.face([at(-wb, zb, b), at(wb, zb, b), at(wa, za, a), at(-wa, za, a)], c); } }
}
// a wall that goes round: rings of [x, z] from high to low, each at its height; what each layer is painted with
function rock(M, rings, T, s, ink) { for (let i = 0; i + 1 < rings.length; i++) { const A = rings[i], B = rings[i + 1], n = A.length; let u = 0; for (let j = 0; j < n; j++) { const t = (j + 1) % n, l = hypot(A[t][0] - A[j][0], A[t][2] - A[j][2]); M.face([{ p: A[j], uv: uv(T, s, u, i / (rings.length - 1)) }, { p: B[j], uv: uv(T, s, u, (i + 1) / (rings.length - 1)) }, { p: B[t], uv: uv(T, s, u + l, (i + 1) / (rings.length - 1)) }, { p: A[t], uv: uv(T, s, u + l, i / (rings.length - 1)) }], ink); u += l; } } }
const CALM = [.74, .74, .8]; // where you fight: quiet and a little darker, so a red warning is the brightest thing on it
const edgy = (hx, hz) => (x, z) => 1.12 - .5 * min(1, max(0, 1 - min(hx - abs(x), hz - abs(z)) / (min(hx, hz) * .5))); // light in the middle, dark towards the edge
const LOW = [.5, .44, .52], SIDE = [.8, .74, .84], RIM = [1.35, 1.25, 1.3];
function under(M, edge, h, R, rim = .22) { // the body below the floor: a light rim, then rock that goes in and hangs down unevenly
  const inn = (d, y, wild) => edge.map(([x, z]) => { const l = hypot(x, z) || 1, k = 1 - min(.5, d * (.6 + R() * .8) / l); return [x * k, y - R() * wild, z * k]; }), at = y => edge.map(([x, z]) => [x, y, z]); rim = min(rim, h * .4);
  rock(M, [at(0), at(-rim)], TILES.plain, 1, RIM); rock(M, [at(-rim), inn(.16, -rim - .04, 0)], TILES.plain, 1, LOW); rock(M, [inn(.16, -rim - .04, 0), inn(.4, -h * .62, h * .1), inn(1, -h, h * .3)], TILES.rock, 2.2, SIDE);
}
const square = (hx, hz, step = 2.2) => { const o = [], go = (x0, z0, x1, z1) => { const k = max(1, round(hypot(x1 - x0, z1 - z0) / step)); for (let i = 0; i < k; i++) o.push([x0 + (x1 - x0) * i / k, z0 + (z1 - z0) * i / k]); }; go(hx, hz, hx, -hz); go(hx, -hz, -hx, -hz); go(-hx, -hz, -hx, hz); go(-hx, hz, hx, hz); return o; };
const circle = (r, n) => Array.from({ length: n }, (_, i) => [cos(i / n * TAU) * r, -sin(i / n * TAU) * r]);

// the edge of a platform: corbels all round, here and there a broken one with a chain, a post on every corner
function edges(M, A, R, hx, hz) {
  const side = (l, ry, d) => { const n = max(1, round(l * 2 / (A.low ? 4.6 : A.few ? 2.5 : 2))), k = l / n; for (let i = 0; i < n; i++) { const u = -l + (i * 2 + 1) * k; model(M, A, R() < .14 ? 'dk_edge_b' : 'dk_edge', { x: cos(ry) * u + sin(ry) * d, z: -sin(ry) * u + cos(ry) * d, ry, k: [k, 1, 1] }, A.few || l > 9); } };
  side(hx, 0, hz); side(hx, PI, hz); side(hz, PI / 2, hx); side(hz, -PI / 2, hx); [[1, 1, 0], [1, -1, PI / 2], [-1, -1, PI], [-1, 1, -PI / 2]].forEach(([a, b, ry]) => model(M, A, 'dk_edge_c', { x: a * hx, z: b * hz, ry }));
}
function sigil(M, r) { const T = TILES.sigil, n = 40, at = (q, a) => ({ p: [cos(a) * q * r, .02, -sin(a) * q * r], uv: [(T[0] + T[2]) / 2 + cos(a) * q * (T[2] - T[0]) * .485, (T[1] + T[3]) / 2 - sin(a) * q * (T[3] - T[1]) * .485] }); for (let i = 0; i < n; i++) M.face([at(0, 0), at(1, i / n * TAU), at(1, (i + 1) / n * TAU)], [1.02, .88, .92]); }
// what years of fighting left on the floor of a court: plates that broke and glow in their cracks, and in the corners a grate with the lava under it. All flat and quiet
function worn(M, h, R) {
  for (let i = 0; i < 7; i++) { const a = R() * TAU, d = h * (.72 + R() * .2), x = cos(a) * d, z = sin(a) * d, r = .8 + R() * .8, n = 6, T = TILES.ember, p = Array.from({ length: n }, (_, j) => { const t = j / n * TAU, q = r * (.7 + R() * .5); return { p: [x + cos(t) * q, .012, z - sin(t) * q], uv: uv(T, 1.2, cos(t) * q + 2, .5 - sin(t) * q / 3) }; }); M.face(p, [.62, .52, .56]); }
  const C = TILES.coals, K = TILES.dark, at = (T, x, z, y, u, v) => ({ p: [x, y, z], uv: [T[0] + (T[2] - T[0]) * u, T[1] + (T[3] - T[1]) * v] }), flat = (T, x, z, a, b, y, ink) => M.face([at(T, x - a, z + b, y, .1, .9), at(T, x + a, z + b, y, .9, .9), at(T, x + a, z - b, y, .9, .1), at(T, x - a, z - b, y, .1, .1)], ink);
  for (const [a, b] of [[1, -1], [-1, 1], [-1, -1]]) { const x = a * h * .72, z = b * h * .72; flat(K, x, z, 1.05, 1.05, .012, WHITE); flat(C, x, z, .9, .9, .016, [.6, .5, .5]); for (let i = 0; i < 5; i++) flat(K, x - .72 + i * .36, z, .07, .9, .02, WHITE); }
}

const DRESS = {
  slab(M, o, R, A) { const { hx, hz, h = 1 } = o, big = min(hx, hz) > 9, wide = o.what === 'pier' || o.what === 'yard' || big;
    strips(M, big ? TILES.flag : TILES.ember, big ? 1.9 : 1.6, -hz, hz, () => hx, R, big ? CALM : o.what === 'pier' ? [.72, .66, .72] : WHITE, 0, 1, wide || big ? edgy(hx, hz) : null); if (big) { if (!A.has?.('dk_sign_a')) sigil(M, min(hx, hz) * .62); worn(M, hx, R); } under(M, square(hx, hz), h, R); if (wide || min(hx, hz) > 2) edges(M, A, R, hx, hz); },
  round(M, o, R, A) { if (o.what === 'glide' && A.has?.('dk_lift')) { const k = o.r / 1.6; model(M, A, 'dk_lift', { k: [k, 1, k], not: (x, y, z) => z < -o.r - .06 || z < -o.r * .85 && abs(x) < .8 && y < -.02 && y > -.7 /* its arm holds a rail; this one glides free */ }); return; } const { r, h = 1 } = o, n = r > 6 ? 48 : 24; strips(M, r > 6 ? TILES.flag : TILES.ember, r > 6 ? 1.9 : 1.35, -r, r, z => sqrt(max(0, r * r - z * z)), R, r > 6 ? CALM : WHITE, 0, r > 6 ? 5 : 6); if (r > 6 && o.what && !A.has?.('dk_sign_a')) sigil(M, r * .62); under(M, circle(r, n), h, R, .16); },
  sink(M, o, R) { const { r, h = 1 } = o, T = TILES.coals; strips(M, TILES.ember, 1.35, -r, r, z => sqrt(max(0, r * r - z * z)), R, WHITE, 0, 6); under(M, circle(r, 24), h, R, .16);
    for (let i = 0; i < 24; i++) { const at = (q, k) => ({ p: [cos(k / 24 * TAU) * r * q, .02, -sin(k / 24 * TAU) * r * q], uv: [T[0] + (T[2] - T[0]) * (.1 + (k % 2) * .8), T[1] + (T[3] - T[1]) * (q < .75 ? .3 : .6)] }); if (i % 4 < 3) M.face([at(.7, i), at(.79, i), at(.79, i + 1), at(.7, i + 1)], WHITE); } },
  way(M, o, R, A) { const { hx, hz, h = 1 } = o, long = hz >= hx, L = long ? hz : hx, W = long ? hx : hz;
    if (W < 1.7) { const n = max(1, round(L * 2 / 5.1)), k = L * 2 / n / 5.1; for (let i = 0; i < n; i++) { const u = -L + (i + .5) * L * 2 / n; model(M, A, 'dk_bridge', { x: long ? 0 : u, z: long ? u : 0, ry: long ? PI / 2 : 0, k: [k, 1, W / 1.3], not: o.free }, A.few); } return; } const down = max(1.2, o.deep || 3); strips(M, TILES.ember, 1.45, -hz, hz, () => hx, R); under(M, square(hx, hz), h, R);
    for (let i = 0, k = max(1, round(L / 4)); i < k; i++) { const u = -L + (i + .5) * L * 2 / k, s = W * .62; const ring = (q, y) => square(long ? q : q * .6, long ? q * .6 : q, 9).map(([x, z]) => [x + (long ? 0 : u), y, z + (long ? u : 0)]); rock(M, [ring(s, -h * .6), ring(s * .86, -h - down * .4), ring(s * 1.3, -h - down)], TILES.basalt, 2.4, SIDE); }
    for (const s of [-1, 1]) for (let i = 0, n = max(1, round(L * 2 / 2.5)); i < n; i++) { const k = L / n, u = -L + (i * 2 + 1) * k; model(M, A, R() < .2 ? 'dk_edge_b' : 'dk_edge', long ? { x: s * W, z: u, ry: s * PI / 2, k: [k, .7, 1] } : { x: u, z: s * W, ry: s > 0 ? 0 : PI, k: [k, .7, 1] }, true); } },
  gate(M, o, R, A) { model(M, A, 'kp_gate', {}, A.few); },
  leaf(M, o, R, A) { model(M, A, 'kp_leaf'); },
  keepout(M, o, R, A) { model(M, A, 'kp_keep', { k: 2, ink: 1.35 }, o.far || A.low); },
  keepin(M, o, R, A) { // twelve bays round, one storey on the other; none where a door is (south below, north above)
    const own = !!A.has?.('dk_inner'); plain(M, { ...o, bare: own }, R); if (!own) return; const k = o.r / 14 * .99, H = 7.6; for (let j = 0; j * H < o.h - 3; j++) { const y = j * H, top = min(1, (o.h - y) / H); for (let i = 0; i < 12; i++) { if (i === 3 && y < 4.3 || i === 9 && y + H > 22.5 && y < 27.2) continue; model(M, A, (i + j * 2) % 6 === 1 ? 'dk_inner_b' : 'dk_inner', { y, ry: i / 12 * TAU, k: [k, top, k] }, A.few); } } },
  tower(M, o, R, A) { const [n, r, h] = o.r < 2.4 ? ['kp_tower_b', 2.2, 36] : o.r > 2.7 ? ['kp_tower_c', 2.8, 50] : ['kp_tower', 2.6, 44]; model(M, A, n, { k: [o.r * 2 / r, o.h * 2 / h, o.r * 2 / r], ry: floor(R() * 4) * PI / 2, ink: 1.3 }, A.few); }, // half size in the pack
  candles(M, o, R, A) { const k = (o.r || .7) / .7; model(M, A, 'kp_candles', { k }); for (const [x, z, h, r] of TOPS) M.fire(x * k, h * k + .04, z * k, r * 1.9 * k); },
  lord(M, o, R, A) { model(M, A, 'dk_lord', {}, A.few); }, banner(M, o, R, A) { model(M, A, 'dk_banner', {}, A.few); }, wall(M, o, R, A) { for (let i = 0; i < o.n; i++) model(M, A, 'dk_wall', { x: (i - (o.n - 1) / 2) * 8 }, true); },
  pillar(M, o, R) { const q = (k, y) => square(o.r * k, o.r * k, 9).map(([x, z]) => [x, y, z]), T = TILES.plain; rock(M, [q(1.12, 0), q(1.12, -.35)], T, 1, RIM); rock(M, [q(1.12, -.35), q(1, -.5)], T, 1, LOW); rock(M, [q(1, -.5), q(1, -o.h * .5), q(1.35, -o.h)], TILES.basalt, 2.4, SIDE); strips(M, TILES.flag, 1.2, -o.r * 1.12, o.r * 1.12, () => o.r * 1.12, R); },
  // the hammers of the road are axes here: as deep as the ball that hits (L + r), hardly wider; they swing in their own y and z
  hammer(M, o, R, A) { if (!A.has?.('dk_axe')) return plain(M, o, R); model(M, A, 'dk_axe', { ry: PI / 2, k: [.9, (o.L + o.r) / 5.6, 1] }); },
  gallows(M, o, R, A) { if (!A.has?.('dk_axe_frame')) return plain(M, o, R); const k = o.w / 3.25; model(M, A, 'dk_axe_frame', { y: o.h, k: [k, (o.h + .5) / 7.4, .95] }); for (const s of [-1, 1]) for (const z of [-1, 1]) M.beam('#3a3340', [s * o.w, -4.5, z * 1.1], [s * o.w, -.3, z * 1.1], .5); },
  perch(M, o, R) { // the broken pillar they let themselves fall from: the same iron arm and ledge as in pieces_den.js
    const d = o.deep || 5, ring = (q, y, wild = 0) => circle(q, 7).map(([x, z]) => [x, y - R() * wild, z]); rock(M, [ring(.62, 9.2, 2.2), ring(.66, 6.6), ring(.74, 5.05)], TILES.basalt, 2.4, SIDE); rock(M, [ring(.98, 5.05), ring(.98, 4.75)], TILES.plain, 1, RIM); rock(M, [ring(.76, 4.75), ring(.95, 0), ring(1.7, -d - .8)], TILES.basalt, 2.4, SIDE);
    M.box('#2b2731', 0, 7.7, 2.2, .22, .22, 4.6); M.beam('#2b2731', [0, 5.9, .5], [0, 7.6, 3.2], .13); M.box('#4d4757', 0, 7.85, 3.9, 1.5, .14, 1.1); for (const s of [-1, 1]) M.beam('#3a3543', [s * .6, 7.8, 4.3], [s * .6, 5.9 - s * .5, 4.35], .07); },
  bearing(M, o, R, A) { if (!A.has?.('dk_roller_end')) return plain(M, o, R); const q = (k, y) => square(.55 * k, .8 * k, 9).map(([x, z]) => [x - .22, y, z]); model(M, A, 'dk_roller_end', { y: o.h }); rock(M, [q(1, o.h - 1.05), q(1.5, 0)], TILES.basalt, 2.4, SIDE); },
  spike(M, o, R, A) { const h = o.h || 8, [n, H] = h < 10.5 ? ['a', 8] : h < 17.5 ? ['b', 13] : ['c', 22], k = min(1.2, max(.85, h / H)); model(M, A, 'kp_spike_' + n, { ry: R() * TAU, k }, A.few); },
  brazier(M, o, R, A) { model(M, A, 'kp_brazier'); M.fire(0, 1.45, 0, .62); },
  stake(M, o, R, A) { M.beam('#4a3630', [0, -.2, 0], [.12, 2.5, .05], .16); M.beam('#4a3630', [-.45, 1.9, .05], [.6, 2.05, .05], .1); model(M, A, 'dk_skull', { x: .1, y: 2.45, z: .1, k: .24 }, true); },
  sign(M, o, R, A) { const n = 'dk_sign_' + 'abcd'[o.n - 1]; if (A.has?.(n)) model(M, A, n, { y: .008 }, A.few); },
  ruins(M, o, R) { for (const q of o.far) ruin(M, q, R); },
};
// far off: a broken round tower, some with a roof or a window that still burns, some with a piece of wall. out: the row behind, in the colour of the haze
function ruin(M, { x, z, r, h, out, kind }, R) {
  const n = 7, turn = R() * TAU, lean = (R() - .5) * .16, k = out ? [.95, .7, .86] : [.5, .44, .56], ring = (y, q, wild = 0) => Array.from({ length: n }, (_, i) => { const a = turn + i / n * TAU; return [x + cos(a) * r * q + y * lean, y - 1 - (i % 3 === 1 ? wild : wild * R() * .5), z - sin(a) * r * q]; }), roof = kind === 0;
  rock(M, [ring(0, 1.3), ring(h * .3, 1), ring(h * .8, .86), ring(h, .98, roof ? 0 : h * .28)].reverse(), TILES.brick ? TILES.rock : TILES.basalt, 2.6, k); const mid = [x + h * lean, h - 1, z];
  if (roof) { const e = ring(h, 1.25); for (let i = 0; i < n; i++) { const j = (i + 1) % n, T = TILES.slate; M.face([{ p: e[i], uv: uv(T, 2, i * 2, .95) }, { p: e[j], uv: uv(T, 2, i * 2 + 2, .95) }, { p: [mid[0], h + r * 2.6, z], uv: uv(T, 2, i * 2 + 1, .05) }], k); } }
  else for (let i = 0; i < n; i++) { const c = ring(h * .72, .8); M.tri([x + h * .72 * lean, h * .72 - 1, z], c[i], c[(i + 1) % n], '#1c1722'); }
  if (kind < 2) { const l = hypot(x, z) || 1, dx = -x / l, dz = -z / l, w = r * .16, y = h * .62, T = TILES.slit, px = x + y * lean + dx * r * .97, pz = z + dz * r * .97, at = (a, b, u, v) => ({ p: [px - dz * a, y + b, pz + dx * a], uv: [T[0] + (T[2] - T[0]) * u, T[1] + (T[3] - T[1]) * v] }); M.face([at(w, -w * 3, 0, 1), at(-w, -w * 3, 1, 1), at(-w, w * 3, 1, 0), at(w, w * 3, 0, 0)], WHITE); }
}
// a model of the packs that stands there as it is; one that did not come is simply not there
export function dress(M, o, R, A) { const n = (o.look || '').replace(/^(kp|dk)_/, ''), f = A && DRESS[n]; if (f) { f(M, o, R, A); return true; } if (!A || !/^dk_/.test(o.look) && o.look !== 'kp_throne' || !A.has?.(o.look)) return !!A && /^dk_/.test(o.look); model(M, A, o.look, { k: o.k || 1 }, A.few); return true; }
