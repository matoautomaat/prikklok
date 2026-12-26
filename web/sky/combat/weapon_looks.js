// What makes one weapon look unlike the next of its kind: its colours, the line of its blade, and a thing of its own on hilt, head or rim.
// The seven sets are those of the armour (worn_shapes.js): bamboo leaves, coral, a jade ring, crystal, a star, the rays of dawn, the moon;
// the named weapons have one that no set has. Found by kind and colour, so the hand, the bag, the ground, the mirror copy and a friend all
// show the same one, and nobody has to send anything more. A colour that belongs to no item (tests, old pictures): the plain shape.
//   lookOf(kind, tint)            -> { id, thing, pal, line, big } or null
//   shaped(look, rows, width)     -> the rows of a blade with the line of this look, never wider than the blade was (the scabbard fits)
//   adorn(F, look, kind, tint, top)   the thing itself, on the forge of view_gear.js
import { ITEMS } from '../echo/rules/hero.js';

const { sin, cos, PI, min, max, abs } = Math, TAU = 2 * PI;
// the colours of view_gear.js by what they are, so a look can give its own
const PART = { edge: 0xf0ac4e, spark: 0xffec98, plate: 0x293d66, iron: 0x4c6590, wood: 0x7a4a36, woodDark: 0x4c2f31, wrap: 0x8a4a3c, wrap2: 0x33476f, light: 0xf6ffff, steel: 0xdfeef6, shade: 0x7f9fc0, pale: 0xb4d3ea, tassel: 0xc8413a };
const L = (thing, line, edge, spark, plate, iron, wood, woodDark, wrap, light, steel, shade, pale, more) => ({ thing, line, main: more?.main ?? iron, hi: more?.hi ?? spark, tassel: more?.tassel ?? iron, edge, spark, plate, iron, wood, woodDark, wrap, wrap2: wrap, light, steel, shade, pale, n: more?.n ?? 3 });
const SETS = [
  L('leaf', 'cane', 0x9a6a3a, 0xe6f3b4, 0x5f8f4b, 0x86b25c, 0xa9b865, 0x6f8a44, 0x7a5232, 0xf2f3c8, 0xdde5a4, 0x9db565, 0xc9d889),
  L('coral', 'scallop', 0xffe9d2, 0xfff4e6, 0xb84a4c, 0xff8468, 0xd9705c, 0x9c3f46, 0x7d3340, 0xfff6ee, 0xffe2d6, 0xd99a94, 0xf6c4b8),
  L('ring', 'reed', 0xe2b25a, 0xb8fff0, 0x137565, 0x35bfa2, 0x2b8f7c, 0x125a50, 0x0f4d47, 0xeafff8, 0xc6f3e4, 0x6cbfa9, 0x9fe0cc),
  L('shard', 'step', 0xdff1ff, 0xffffff, 0x4470b8, 0x8cc2f4, 0x6d9fdc, 0x3b61a4, 0x34508c, 0xffffff, 0xdcf0ff, 0x86b2e6, 0xb6d8fa),
  L('star', 'spire', 0xf5cb62, 0xfff2b0, 0x232c5e, 0x3c4a8e, 0x3f4c93, 0x20285a, 0x5a3f86, 0xf4f3ff, 0xcfd2f4, 0x6d78bd, 0x9aa3dc, { main: 0xf5cb62 }),
  L('ray', 'flame', 0xffb545, 0xffe08a, 0x861a35, 0xd42f48, 0xb02a40, 0x6b1530, 0x5e1a30, 0xfff3d8, 0xffdca8, 0xe08a62, 0xf8b888, { main: 0xffb545, n: 5 }),
  L('moon', 'sickle', 0xc9ecff, 0xe8fbff, 0x4b5f9e, 0xa9bbdd, 0x7f92c2, 0x3d4d85, 0x36457c, 0xffffff, 0xe4edfb, 0x8fa4d0, 0xbccbe9, { main: 0xe8fbff, hi: 0x8bdeff }),
];
const NAMED = {
  thunder: L('bolt', 'step', 0xffdf6a, 0xfff6b8, 0x1d3f86, 0x2f7fd0, 0x2d5fa8, 0x1a3570, 0x23366e, 0xf4fdff, 0xc2efff, 0x5aa9e0, 0x8fd2f6, { main: 0xffdf6a }),
  moon: L('eclipse', 'reed', 0xfff0b8, 0xfffce0, 0x3a3560, 0x6a6498, 0x6a6498, 0x2d2950, 0x3a3560, 0xfffef0, 0xf5efc8, 0xb4ab8c, 0xdcd3a8, { main: 0xfffab5 }),
  echo: L('echo', 'scallop', 0x89f5dc, 0xe0fff6, 0x2b4a78, 0x4a86a8, 0x3d6f94, 0x22405f, 0x2b4a78, 0xf4fffc, 0xcdf7ec, 0x79bcc0, 0xa5ded8, { main: 0x89f5dc }),
  infernal: L('ember', 'flame', 0x6a3a34, 0xffc24a, 0x2c1a20, 0x4a2a2c, 0x3a2226, 0x1f1217, 0x241318, 0xffb04a, 0xff7b32, 0x5a2a2a, 0xa8402c, { main: 0xff7b32, hi: 0xffd05a, n: 4 }),
  void: L('rift', 'step', 0x7a5bd0, 0xe0c4ff, 0x1c1636, 0x3a2b66, 0x2d2352, 0x15102a, 0x241b46, 0xe9d8ff, 0xa98be0, 0x33275c, 0x5c4796, { main: 0x3a2b66, hi: 0xac6cfe }),
  storm: L('gust', 'sickle', 0xdfe6ff, 0xffffff, 0x2e3a7c, 0x5668c0, 0x4a5bb0, 0x252f68, 0x2e3a7c, 0xffffff, 0xdbe2ff, 0x7a8ad8, 0xaab6f2, { main: 0xdfe6ff }),
  winter: L('flake', 'reed', 0xf2fdff, 0xffffff, 0x3f7f9c, 0x7fd0e6, 0x5fa9c4, 0x2f6680, 0x2f6680, 0xffffff, 0xe6fbff, 0x9ad8e8, 0xc4eff8, { main: 0xffffff, hi: 0xaff0ff }),
  blood: L('thorn', 'step', 0x9c1f38, 0xff8a98, 0x2a0f1c, 0x5c1428, 0x4a1224, 0x1f0a14, 0x2a0f1c, 0xffd6da, 0xf0929e, 0x8e2a40, 0xc4506a, { main: 0xe64564, hi: 0xff9aa6 }),
  celestial: L('wing', 'spire', 0xffe39a, 0xffffff, 0x8fa8d8, 0xe8f4ff, 0xdfe9f8, 0x9fb4d8, 0x8fa8d8, 0xffffff, 0xf2fbff, 0xb0cfe8, 0xd4ebf8, { main: 0xffffff, hi: 0xffe39a, tassel: 0xffe39a }),
  phoenix: L('wing', 'flame', 0xffc24a, 0xfff0a0, 0x8e1f2e, 0xe2452f, 0xc83a2c, 0x7a1a28, 0x7a1a28, 0xfff2cc, 0xffd28a, 0xe8703a, 0xffa050, { main: 0xff7a2e, hi: 0xffd45a, n: 5 }),
  comet: L('comet', 'spire', 0xffd27a, 0xfffbe0, 0x4a3a86, 0x7a64c0, 0x5c4a9c, 0x352a68, 0x4a3a86, 0xffffff, 0xfff0cc, 0xc8a870, 0xe8d09c, { main: 0xffd27a }),
};
const looks = new Map();
export function lookOf(kind, tint) {
  if (!looks.size) for (const i of Object.values(ITEMS)) if (i.slot === 'weapon' || i.family === 'shield') { const s = NAMED[i.id] || SETS[+/^\D+([0-6])$/.exec(i.id)?.[1]]; if (s) looks.set(`${i.family}|${i.tint}`, { id: i.id, ...s, pal: new Map(Object.entries(PART).map(([k, v]) => [v, s[k]])) }); }
  return looks.get(`${kind}|${tint}`) || null;
}

// ------------------------------------------------------------------ the line of a blade. t: 0 at the guard, 1 at the point -> [how wide, how far aside]
const saw = (t, n) => { const u = t * n % 1; return 1 - u; };
const LINE = {
  cane: t => [(t * 5 % 1 < .14 ? .78 : .62) + (t > .9 ? .05 : 0), 0], scallop: t => [.74 + .24 * abs(sin(t * PI * 3.5)), 0], reed: t => [.58 + .4 * sin(PI * min(1, t * 1.15)) ** .8, 0],
  step: t => [.6 + .38 * saw(t, 4), 0], spire: t => [.95 - .5 * t ** .7, 0], flame: t => [.7 - .12 * t, .27 * sin(t * PI * 5) * min(1, t * 4)], sickle: t => [.56 + .42 * t ** 1.6, 0],
};
export function shaped(look, rows, width, single) { // rows [y, half width, thickness, bend]
  if (!look) return rows; const f = LINE[look.line], y0 = rows[0][0], end = rows[rows.length - 1], last = rows[rows.length - 2], y1 = end[0], n = Math.round(min(1, max(.5, (y1 - y0) / .85)) * (look.line === 'step' || look.line === 'cane' ? 16 : 13)), out = [];
  const at = y => { let i = 1; while (i < rows.length - 1 && rows[i][0] < y) i++; const a = rows[i - 1], b = rows[i], k = (y - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(j => (a[j] || 0) + ((b[j] || 0) - (a[j] || 0)) * k); };
  for (let i = 0; i < n; i++) { const t = i / n, y = y0 + (y1 - y0) * t, [, d, x] = at(y), [w, side] = f(t), tip = min(1, (1 - t) / (look.line === 'cane' ? .1 : .24)) ** .7; out.push([y, max(.004, width * min(1, w) * tip), min(d, last[2] + .008), x + (single ? 0 : side * width * tip)]); }
  out.push(end); return out;
}

// ------------------------------------------------------------------ the things, flat and two-sided. f: where it begins, the way it points (a), aside (b), and its size
function things(F, k) {
  const { tri } = F, main = k.main, hi = k.hi;
  const frame = (p, a, b, s) => { const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; return (u, v, z = 0) => [0, 1, 2].map(i => p[i] + (a[i] * u + b[i] * v + n[i] * z) * s); };
  // cut out of plate, thicker in its middle: L round m
  const cut = (f, m, L, t, c1 = main, c2 = c1) => { for (const s of [-1, 1]) { const mid = f(m[0], m[1], s * t); for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; tri(mid, f(...a), f(...b), i < L.length / 2 ? c1 : c2, i % 2 ? .9 : 1); } } };
  const turned = (a, u, v) => [u * cos(a) - v * sin(a), u * sin(a) + v * cos(a)];
  const leaf = (f, a, l, w, c1, c2, from = 0) => cut(f, turned(a, from + l * .45, 0), [[0, 0], [.34, w], [.68, w * .8], [1, 0], [.68, -w * .8], [.34, -w]].map(([u, v]) => turned(a, from + u * l, v)), .1, c1, c2);
  const needle = (f, a, l, w, c1, c2) => cut(f, turned(a, l * .5, 0), [[-.05, w * .5], [.7, w], [1, 0], [.7, -w], [-.05, -w * .5]].map(([u, v]) => turned(a, u * l, v)), w * .9, c1, c2);
  const star = (f, u, v, r, n, q, c1 = main, c2 = hi) => cut(f, [u, v], Array.from({ length: n * 2 }, (_, i) => { const a = i / n * PI, l = i % 2 ? q : r; return [u + cos(a) * l, v + sin(a) * l]; }), r * .3, c1, c2);
  const band = (f, A, B, t, col) => { for (let i = 1; i < A.length; i++) for (const s of [-1, 1]) { const a = f(...A[i - 1], s * t), b = f(...A[i], s * t), c = f(...B[i], s * t * .4), d = f(...B[i - 1], s * t * .4); tri(a, b, c, col, s > 0 ? 1 : .9); tri(a, c, d, col, s > 0 ? 1 : .9); } };
  const arc = (f, u, r, from, to, w, n, col, dent = 0) => { const A = [], B = []; for (let i = 0; i <= n; i++) { const q = i / n, a = from + (to - from) * q, e = r - w * (dent ? sin(PI * q) : 1); A.push([u + cos(a) * r, sin(a) * r]); B.push([u + cos(a) * e, sin(a) * e]); } band(f, A, B, .07, col); };
  const tongue = (f, a, l, w, bend, col, n = 4) => { const A = [], B = []; for (let i = 0; i <= n; i++) { const q = i / n, v = bend * sin(q * PI * 1.3) * l, e = w * (1 - q) ** .7; A.push(turned(a, q * l, v + e)); B.push(turned(a, q * l, v - e)); } band(f, A, B, .08, col); };
  const fan = (n, wide, g) => { for (let i = 0; i < n; i++) g((i / (n - 1) - .5) * wide, 1 - abs(i / (n - 1) - .5), i); };
  return { frame, draw: {
    leaf: f => fan(3, 1.7, (a, l, i) => leaf(f, a, .55 + .45 * l, .13, i % 2 ? main : hi, i % 2 ? hi : main)),
    coral: f => { tongue(f, 0, 1, .13, .06, main); tongue(f, .7, .72, .1, -.08, main, 3); tongue(f, -.75, .62, .1, .08, main, 3); star(f, .96, .07, .12, 3, .09, hi); star(f, .56, .5, .11, 3, .08, hi); star(f, .46, -.44, .11, 3, .08, hi); },
    ring: f => { arc(f, .52, .5, PI, PI * 3, .15, 14, main); star(f, .52, 0, .2, 4, .13, hi, k.edge); },
    shard: f => fan(3, 1.3, (a, l, i) => needle(f, a, .35 + .65 * l, .13, i % 2 ? main : hi, i % 2 ? hi : main)),
    star: f => { star(f, .55, 0, .52, 4, .17); star(f, .2, .4, .17, 4, .07, hi); star(f, .2, -.4, .17, 4, .07, hi); },
    ray: f => { fan(5, 2.5, (a, l, i) => leaf(f, a, i % 2 ? .78 : 1, .09, i % 2 ? hi : main, i % 2 ? main : k.iron)); arc(f, 0, .36, -1.45, 1.45, .2, 6, k.iron); },
    moon: f => { arc(f, .5, .52, .55, TAU - .55, .3, 12, main, 1); star(f, .62, 0, .15, 4, .06, hi); },
    bolt: f => { cut(f, [.26, .02], [[0, -.1], [.1, .2], [.62, .1], [.46, -.12]], .1, main, hi); cut(f, [.68, -.02], [[.36, .02], [.5, .22], [1.05, -.06], [.48, -.14]], .1, hi, main); needle(f, 1.05, .5, .08, main, hi); needle(f, -1.05, .5, .08, main, hi); },
    eclipse: f => { arc(f, .52, .5, 0, TAU, .1, 14, main); arc(f, .52, .36, 1.2, TAU - 1.2 + .8, .24, 8, hi, 1); },
    echo: f => { for (const [r, c] of [[.3, main], [.62, hi], [.95, main]]) arc(f, 0, r, -.95, .95, .12, 5, c); },
    ember: f => fan(4, 1.5, (a, l, i) => tongue(f, a, .5 + .55 * l, .15, i % 2 ? .16 : -.16, i % 2 ? hi : main)),
    rift: f => { needle(f, .75, .95, .15, main, hi); needle(f, -.75, .95, .15, hi, main); star(f, .62, 0, .22, 4, .09, hi, k.edge); },
    gust: f => { for (const [s, l] of [[1, 1], [-1, .7]]) { tongue(f, s * .35, l, .11, s * .28, s > 0 ? main : hi, 6); } arc(f, .42, .26, -.6, 3.9, .1, 7, hi); },
    flake: f => { for (let i = 0; i < 3; i++) { const a = i * PI / 3, g = (u, v, z) => f(.52 + turned(a, u, v)[0], turned(a, u, v)[1], z); cut(g, [0, 0], [[-.5, 0], [0, .07], [.5, 0], [0, -.07]], .1, main, hi); } star(f, .52, 0, .24, 6, .1, hi, main); },
    thorn: f => { tongue(f, .45, 1, .15, .24, main); tongue(f, -.5, .7, .13, -.22, k.iron); tongue(f, 1.35, .5, .1, .18, hi, 3); },
    wing: f => { const n = k.n > 4 ? 5 : 4; for (let i = 0; i < n; i++) leaf(f, -.15 + i * .42, 1.1 - i * .16, .12, i % 2 ? hi : main, main); },
    comet: f => { star(f, .72, 0, .34, 5, .14); for (const [a, l] of [[2.7, .75], [PI, 1], [3.58, .75]]) { const g = (u, v, z) => f(.72 + u, v, z); tongue(g, a, l, .08, .05, a === PI ? hi : main, 3); } },
  } };
}
// where they sit: [place, the way out, aside, size]. s: left and right, mirrored
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], way = (x, y, z = 0) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
const pair = f => [-1, 1].map(f), hilt = (x, y, s, up = .8) => pair(q => [[q * x, y, 0], way(q, up), way(-up * q, 1).map(v => v * q), s]);
const SPOTS = {
  sword: () => [...hilt(.115, .15, .115), [[0, -.14, 0], [0, -1, 0], X, .075]], katana: () => [[[.05, .115, 0], way(1, -.1), Y, .085], [[-.05, .115, 0], way(-1, -.1), Y, .085], [[0, -.185, 0], [0, -1, 0], X, .08]],
  greatsword: () => [...hilt(.16, .16, .16), [[0, -.225, 0], [0, -1, 0], X, .09]], dual: () => [...hilt(.075, .13, .095), [[0, -.13, 0], [0, -1, 0], X, .07]],
  spear: () => hilt(.045, .72, .15, 1.1), staff: () => [[[0, 1.06, 0], Y, X, .2], ...hilt(.055, .93, .2, .75)],
  hammer: () => [...hilt(.135, .765, .125, .3), ...pair(q => [[0, .61, q * .118], Y, X, .16])] /* nothing on top: the great blow comes down to the ground */, bow: () => [-1, 1].flatMap(s => [[[0, s * .69, -.17], way(0, s * 1, .55), way(0, -.55 * s, 1), .15], [[0, s * .27, .13], way(0, s * .35, 1), way(0, 1, -.35 * s), .12]]),
  gauntlets: () => [[[0, -.11, .085], way(0, -.35, 1), way(0, 1, .35), .13], ...pair(s => [[s * .085, -.11, 0], way(s, -.2), way(.2 * s, 1), .1])], wand: () => [[[0, .61, 0], Y, X, .15], [[0, .125, 0], way(1, .5), way(-.5, 1), .07], [[0, .125, 0], way(-1, .5), way(-.5, -1), .07]],
  book: () => [[[0, .215, -.06], Y, X, .13], ...pair(s => [[s * .235, .2, .055], way(s, .8), way(-.8 * s, 1), .1]), ...pair(s => [[s * .128, -.085, -.018], Y, X, .17])],
  shield: () => [[[0, .235, .03], Y, X, .15], ...pair(s => [[s * .2, .165, .03], way(s, .55), way(-.55 * s, 1), .13]), [[0, -.1, .135], Y, X, .21]],
};
export function adorn(F, look, kind) { if (!look || !SPOTS[kind]) return; const T = things(F, look), draw = T.draw[look.thing]; for (const [p, a, b, s] of SPOTS[kind]()) draw(T.frame(p, a, b, s)); }
