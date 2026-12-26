// THE DEMON CASTLE in its painted stone: the same solids as pieces.js, dressed with assets/demon.pack (models, art/sky/demon.py) and assets/demon.webp (sheet, tiles in
// demon/tiles.js). Everything goes into the same batches with one material, so the new look costs no strokes. Without the pack pieces.js draws it all as before.
//   const A = await loadArt(w)  -> { map, low, parts(name) } or null        dress(M, item, R, A) -> true when it has drawn this item
// What you stand on has its top exactly at y = 0 and its edge exactly where the ground ends.
import { TILES } from '../demon/tiles.js';
const { PI, sin, cos, min, max, hypot, round, sqrt, abs, floor } = Math, TAU = PI * 2, WHITE = [1, 1, 1];

export async function loadArt(w) {
  if (!w.pieces?.add) return null; try { await w.pieces.add('demon'); } catch (e) { console.warn('sky: the stone of the demon castle did not come', e); return null; }
  const map = w.pieces.parts('kp_gate')[0]?.material.map, tier = w.look.tier?.name || w.look.tier, low = tier === 'low', few = tier !== 'high'; if (!map) return null;
  return { map, low, few /* what there is a lot of, or stands far off, in its light form */, parts: (name, lo = low) => w.pieces.parts(lo && w.pieces.has(name + '_lo') ? name + '_lo' : name) };
}
const TOPS = [[0, 0, .98, .13], [.28, .1, .64, .11], [-.26, .16, .72, .12], [.08, -.32, .52, .11], [-.2, -.24, .38, .1], [.36, -.25, .3, .09], [.05, .38, .36, .1], [-.46, -.02, .26, .09]]; // the candles of kp_candles: x, z, height, radius (art/sky/demon.py)
const model = (M, A, name, o = {}, lo) => { for (const p of A.parts(name, lo)) M.model(p.geometry, o); };

// ---- floors: strips of the sheet beside each other; along a strip the picture goes on for ever, and a strip begins and ends in a joint
const uv = (T, s, u, v, shift = 0) => [T[0] + (T[2] - T[0]) * (u / (T[4] * s) + shift), T[1] + (T[3] - T[1]) * min(.995, max(.005, v))];
function strips(M, T, s, z0, z1, wide, R, ink = WHITE, y = 0, rows = 1) { // wide(z): half the width there
  const n = max(1, round((z1 - z0) / (T[5] * s))), d = (z1 - z0) / n;
  for (let i = 0; i < n; i++) { const shift = R(), k = .9 + R() * .16, c = ink.map(v => v * k); for (let j = 0; j < rows; j++) {
    const a = j / rows, b = (j + 1) / rows, za = z0 + d * (i + a), zb = z0 + d * (i + b), wa = wide(za), wb = wide(zb), at = (x, z, v) => ({ p: [x, y, z], uv: uv(T, s, x, v, shift) }); M.face([at(-wb, zb, b), at(wb, zb, b), at(wa, za, a), at(-wa, za, a)], c); } }
}
// a wall that goes round: rings of [x, z] from high to low, each at its height; what each layer is painted with
function rock(M, rings, T, s, ink) { for (let i = 0; i + 1 < rings.length; i++) { const A = rings[i], B = rings[i + 1], n = A.length; let u = 0; for (let j = 0; j < n; j++) { const t = (j + 1) % n, l = hypot(A[t][0] - A[j][0], A[t][2] - A[j][2]); M.face([{ p: A[j], uv: uv(T, s, u, i / (rings.length - 1)) }, { p: B[j], uv: uv(T, s, u, (i + 1) / (rings.length - 1)) }, { p: B[t], uv: uv(T, s, u + l, (i + 1) / (rings.length - 1)) }, { p: A[t], uv: uv(T, s, u + l, i / (rings.length - 1)) }], ink); u += l; } } }
const CALM = [.74, .74, .8]; // where you fight: quiet and a little darker, so a red warning is the brightest thing on it
const LOW = [.5, .44, .52], SIDE = [.8, .74, .84], RIM = [1.35, 1.25, 1.3];
function under(M, edge, h, R, rim = .22) { // the body below the floor: a light rim, then rock that goes in and hangs down unevenly
  const inn = (d, y, wild) => edge.map(([x, z]) => { const l = hypot(x, z) || 1, k = 1 - min(.5, d * (.6 + R() * .8) / l); return [x * k, y - R() * wild, z * k]; }), at = y => edge.map(([x, z]) => [x, y, z]); rim = min(rim, h * .4);
  rock(M, [at(0), at(-rim)], TILES.plain, 1, RIM); rock(M, [at(-rim), inn(.16, -rim - .04, 0)], TILES.plain, 1, LOW); rock(M, [inn(.16, -rim - .04, 0), inn(.4, -h * .62, h * .1), inn(1, -h, h * .3)], TILES.rock, 2.2, SIDE);
}
const square = (hx, hz, step = 2.2) => { const o = [], go = (x0, z0, x1, z1) => { const k = max(1, round(hypot(x1 - x0, z1 - z0) / step)); for (let i = 0; i < k; i++) o.push([x0 + (x1 - x0) * i / k, z0 + (z1 - z0) * i / k]); }; go(hx, hz, hx, -hz); go(hx, -hz, -hx, -hz); go(-hx, -hz, -hx, hz); go(-hx, hz, hx, hz); return o; };
const circle = (r, n) => Array.from({ length: n }, (_, i) => [cos(i / n * TAU) * r, -sin(i / n * TAU) * r]);

// the edge of a platform: corbels all round, here and there a broken one with a chain, a post on every corner
function edges(M, A, R, hx, hz) {
  const side = (l, ry, d) => { const n = max(1, round(l * 2 / (A.few ? 2.5 : 2))), k = l / n; for (let i = 0; i < n; i++) { const u = -l + (i * 2 + 1) * k; model(M, A, R() < .14 ? 'dk_edge_b' : 'dk_edge', { x: cos(ry) * u + sin(ry) * d, z: -sin(ry) * u + cos(ry) * d, ry, k: [k, 1, 1] }, A.few || l > 9); } };
  side(hx, 0, hz); side(hx, PI, hz); side(hz, PI / 2, hx); side(hz, -PI / 2, hx); [[1, 1, 0], [1, -1, PI / 2], [-1, -1, PI], [-1, 1, -PI / 2]].forEach(([a, b, ry]) => model(M, A, 'dk_edge_c', { x: a * hx, z: b * hz, ry }));
}
function sigil(M, r) { const T = TILES.sigil, n = 40, at = (q, a) => ({ p: [cos(a) * q * r, .02, -sin(a) * q * r], uv: [(T[0] + T[2]) / 2 + cos(a) * q * (T[2] - T[0]) * .485, (T[1] + T[3]) / 2 - sin(a) * q * (T[3] - T[1]) * .485] }); for (let i = 0; i < n; i++) M.face([at(0, 0), at(1, i / n * TAU), at(1, (i + 1) / n * TAU)], [.9, .86, .9]); }

const DRESS = {
  slab(M, o, R, A) { const { hx, hz, h = 1 } = o, big = min(hx, hz) > 9, wide = o.what === 'pier' || o.what === 'yard' || big;
    strips(M, big ? TILES.flag : TILES.ember, big ? 1.9 : 1.6, -hz, hz, () => hx, R, big ? CALM : WHITE); if (big) sigil(M, min(hx, hz) * .62); under(M, square(hx, hz), h, R); if (wide || min(hx, hz) > 2) edges(M, A, R, hx, hz); },
  round(M, o, R, A) { const { r, h = 1 } = o, n = r > 6 ? 48 : 24; strips(M, r > 6 ? TILES.flag : TILES.ember, r > 6 ? 1.9 : 1.35, -r, r, z => sqrt(max(0, r * r - z * z)), R, r > 6 ? CALM : WHITE, 0, r > 6 ? 5 : 6); if (r > 6 && o.what) sigil(M, r * .62); under(M, circle(r, n), h, R, .16); },
  sink(M, o, R) { const { r, h = 1 } = o, T = TILES.coals; strips(M, TILES.ember, 1.35, -r, r, z => sqrt(max(0, r * r - z * z)), R, WHITE, 0, 6); under(M, circle(r, 24), h, R, .16);
    for (let i = 0; i < 24; i++) { const at = (q, k) => ({ p: [cos(k / 24 * TAU) * r * q, .02, -sin(k / 24 * TAU) * r * q], uv: [T[0] + (T[2] - T[0]) * (.1 + (k % 2) * .8), T[1] + (T[3] - T[1]) * (q < .75 ? .3 : .6)] }); if (i % 4 < 3) M.face([at(.7, i), at(.79, i), at(.79, i + 1), at(.7, i + 1)], WHITE); } },
  way(M, o, R, A) { const { hx, hz, h = 1 } = o, long = hz >= hx, L = long ? hz : hx, W = long ? hx : hz;
    if (W < 1.7) { const n = max(1, round(L * 2 / 5.1)), k = L * 2 / n / 5.1; for (let i = 0; i < n; i++) { const u = -L + (i + .5) * L * 2 / n; model(M, A, 'dk_bridge', { x: long ? 0 : u, z: long ? u : 0, ry: long ? PI / 2 : 0, k: [k, 1, W / 1.3], not: o.free }, A.few); } return; } const down = max(1.2, o.deep || 3); strips(M, TILES.ember, 1.45, -hz, hz, () => hx, R); under(M, square(hx, hz), h, R);
    for (let i = 0, k = max(1, round(L / 4)); i < k; i++) { const u = -L + (i + .5) * L * 2 / k, s = W * .62; const ring = (q, y) => square(long ? q : q * .6, long ? q * .6 : q, 9).map(([x, z]) => [x + (long ? 0 : u), y, z + (long ? u : 0)]); rock(M, [ring(s, -h * .6), ring(s * .86, -h - down * .4), ring(s * 1.3, -h - down)], TILES.basalt, 2.4, SIDE); }
    for (const s of [-1, 1]) for (let i = 0, n = max(1, round(L * 2 / 2.5)); i < n; i++) { const k = L / n, u = -L + (i * 2 + 1) * k; model(M, A, R() < .2 ? 'dk_edge_b' : 'dk_edge', long ? { x: s * W, z: u, ry: s * PI / 2, k: [k, .7, 1] } : { x: u, z: s * W, ry: s > 0 ? 0 : PI, k: [k, .7, 1] }, true); } },
  gate(M, o, R, A) { model(M, A, 'kp_gate'); },
  leaf(M, o, R, A) { model(M, A, 'kp_leaf'); },
  keepout(M, o, R, A) { model(M, A, 'kp_keep', { k: 2, ink: 1.35 }); },
  tower(M, o, R, A) { const [n, r, h] = o.r < 2.4 ? ['kp_tower_b', 2.2, 36] : o.r > 2.7 ? ['kp_tower_c', 2.8, 50] : ['kp_tower', 2.6, 44]; model(M, A, n, { k: [o.r * 2 / r, o.h * 2 / h, o.r * 2 / r], ry: floor(R() * 4) * PI / 2, ink: 1.3 }, A.few); }, // half size in the pack
  candles(M, o, R, A) { const k = (o.r || .7) / .7; model(M, A, 'kp_candles', { k }); for (const [x, z, h, r] of TOPS) M.fire(x * k, h * k + .04, z * k, r * 1.9 * k); },
  lord(M, o, R, A) { model(M, A, 'dk_lord', {}, A.few); }, banner(M, o, R, A) { model(M, A, 'dk_banner', {}, A.few); }, wall(M, o, R, A) { for (let i = 0; i < o.n; i++) model(M, A, 'dk_wall', { x: (i - (o.n - 1) / 2) * 8 }, true); },
  pillar(M, o, R) { const q = (k, y) => square(o.r * k, o.r * k, 9).map(([x, z]) => [x, y, z]), T = TILES.plain; rock(M, [q(1.12, 0), q(1.12, -.35)], T, 1, RIM); rock(M, [q(1.12, -.35), q(1, -.5)], T, 1, LOW); rock(M, [q(1, -.5), q(1, -o.h * .5), q(1.35, -o.h)], TILES.basalt, 2.4, SIDE); strips(M, TILES.flag, 1.2, -o.r * 1.12, o.r * 1.12, () => o.r * 1.12, R); },
  spike(M, o, R, A) { const h = o.h || 8, [n, H] = h < 10.5 ? ['a', 8] : h < 17.5 ? ['b', 13] : ['c', 22], k = min(1.2, max(.85, h / H)); model(M, A, 'kp_spike_' + n, { ry: R() * TAU, k }, A.few); },
  brazier(M, o, R, A) { model(M, A, 'kp_brazier'); M.fire(0, 1.45, 0, .62); },
  bell(M, o, R, A) { model(M, A, 'dk_bell'); },
};
export function dress(M, o, R, A) { const f = A && DRESS[(o.look || '').replace(/^(kp|dk)_/, '')]; if (!f) return false; f(M, o, R, A); return true; }
