// Faceted metal and folded silk, one batch per moving piece. Distances use rig.py's metres.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { carve } from './view_wand.js';
import { lookOf, shaped, adorn } from './weapon_looks.js'; // LOOKS: what every level and every named weapon has of its own

const { sin, cos, PI } = Math;
const ink = 0x18223d, gold = 0xf0ac4e, glint = 0xffec98, dark = 0x293d66, white = 0xf6ffff;
let enamel, users = 0;

// Loft across elliptical sections [y,width,depth,dx,dz]. Lighting is painted per facet.
export function forge(pal) { // pal: other colours in the place of the usual ones (weapon_looks.js)
  const pos = [], colors = [], c = new T.Color();
  function tri(a, b, d, col, lit = 1) {
    pos.push(...a, ...b, ...d); c.set(pal?.get(col) ?? col).multiplyScalar(lit);
    for (let i = 0; i < 3; i++) colors.push(c.r, c.g, c.b);
  }
  function loft(rows, col, n = 6) {
    let prev;
    for (const [y, w, h = w, dx = 0, dz = 0] of rows) {
      const row = Array.from({ length: n }, (_, j) => [dx + w * sin(j * 2 * PI / n), y, dz + h * cos(j * 2 * PI / n)]);
      if (prev) for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, l = .5 + .5 * Math.abs(cos((i + .1) * 2 * PI / n));
        const tint = Array.isArray(col) ? col[i % col.length] : col;
        tri(prev[i], row[i], row[j], tint, l); tri(prev[i], row[j], prev[j], tint, l);
      }
      prev = row;
    }
  }
  function gem(x, y, z, w, h, color) { loft([[y - h, 0, 0, x, z], [y, w, w, x, z], [y + h, 0, 0, x, z]], color, 5); }
  function build(name) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    // A single material keeps look.meet() from compiling each plate separately.
    enamel ||= new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide });
    users++;
    const m = new T.Mesh(g, enamel);
    m.name = name;
    return m;
  }
  return { tri, loft, gem, build };
}
export function disposeMesh(m) {
  m.removeFromParent(); m.geometry.dispose();
  if (m.material !== enamel) m.material.dispose();
  else if (!--users) { enamel.dispose(); enamel = null; }
}
// Where a blade begins, half its width, how far its point bends, its point. The scabbards (view_carry.js) follow the same line.
export const BLADE = {
  sword: { root: .15, w: .063, curve: 0, top: 1.02 }, katana: { root: .15, w: .04, curve: -.117, top: 1.02 },
  dual: { root: .15, w: .063, curve: 0, top: .69 }, greatsword: { root: .15, w: .119, curve: 0, top: 1.19 },
  spear: { root: .76, w: .063, curve: 0, top: 1.29 },
};

const GRIPEND = { staff: -.5, spear: -.6, greatsword: -.24, katana: -.18, hammer: -.26 }; // room for both hands (view_hold.js)
const wood = 0x7a4a36, woodDark = 0x4c2f31, leather = 0x8a4a3c, steel = 0xdfeef6, shade = 0x7f9fc0, pale = 0xb4d3ea;
// Round things by their own light: a pipe along points [x, y, z, thick, thick in z], and rings, plates and drums made of it.
function smith(F, look) {
  const { tri } = F, lit = (x, z) => .66 + .34 * Math.max(0, Math.abs(z) * .75 + x * .35);
  function pipe(P, col, n = 8, close = true) {
    const rows = P.map((p, i) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...t) || 1, y = t.map(v => v / L);
      const u = Math.abs(y[2]) > .9 ? [1, 0, 0] : [0, 0, 1], k = u[0] * y[0] + u[2] * y[2]; let z = u.map((v, j) => v - k * y[j]); const l = Math.hypot(...z); z = z.map(v => v / l);
      const x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]], w = p[3], d = p[4] ?? w;
      return Array.from({ length: n }, (_, j) => { const f = (j + .5) * 2 * PI / n, s = sin(f), c = cos(f), v = [0, 1, 2].map(q => p[q] + x[q] * s * w + z[q] * c * d); v.l = lit(s * x[0] + c * z[0], s * x[2] + c * z[2]); return v; });
    });
    const paint = i => Array.isArray(col) ? col[i % col.length] : col;
    for (let i = 1; i < rows.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, a = rows[i - 1], b = rows[i], l = (a[j].l + a[k].l) / 2; tri(a[j], b[j], b[k], paint(i - 1), l); tri(a[j], b[k], a[k], paint(i - 1), l); }
    if (close) for (const [i, e] of [[0, P[0]], [rows.length - 1, P[P.length - 1]]]) if (e[3] > .002) for (let j = 0; j < n; j++) tri(rows[i][j], rows[i][(j + 1) % n], e.slice(0, 3), paint(Math.max(0, i - 1)), .9);
  }
  const bar = (rows, col, n) => pipe(rows.map(([y, w, d, x = 0, z = 0]) => [x, y, z, w, d]), col, n);
  const drum = (rows, y, col, n) => pipe(rows.map(([x, w, d]) => [x, y, 0, w, d]), col, n);
  const ring = (y, w, h, col, d) => bar([[y - h, w * .9, d && d * .9], [y - h * .5, w, d], [y + h * .5, w, d], [y + h, w * .9, d && d * .9]], col, 8);
  // from -reach to +reach in turns, for what bends: f(k) gives the point, k 0 to 1
  const sweep = (f, m, col, n = 6) => pipe(Array.from({ length: m + 1 }, (_, i) => f(i / m)), col, n);
  function grip(from, to, r, col = leather, cross = gold) { // leather wound round it, a pommel below and a collar above
    const m = Math.max(4, Math.round((to - from) / .028)), rows = []; for (let i = 0; i < m; i++) { const y = from + (to - from) * i / m, s = (to - from) / m; rows.push([y, r * .93], [y + s * .5, r * 1.07]); } rows.push([to, r]);
    bar(rows, [col, col, ink, col], 8); ring(to, r * 1.35, .014, cross);
    bar([[from - .042, .012], [from - .034, r * 1.25], [from - .012, r * 1.5], [from, r * 1.1]], cross, 8);
  }
  // a blade with a ridge: four faces a side, and an edge that catches the light. rows [y, half width, thickness, bend]
  function blade(rows, tint, single) {
    rows = shaped(look, rows, Math.max(...rows.map(r => r[1])), single);
    for (let i = 1; i < rows.length; i++) {
      const [y0, w0, d0, x0 = 0] = rows[i - 1], [y1, w1, d1, x1 = 0] = rows[i];
      for (const z of [-1, 1]) for (const s of [-1, 1]) {
        const at = (y, w, d, x, u) => { const e = single ? .45 : .62; return u === 0 ? [x, y, z * d] : u === 1 ? [x + s * w * e, y, z * d * .62] : [x + s * w, y, 0]; }, back = single && s < 0;
        const Q = (u, v, col, l) => { const a = at(y0, w0, d0, x0, u), b = at(y1, w1, d1, x1, u), c = at(y1, w1, d1, x1, v), d = at(y0, w0, d0, x0, v); tri(a, b, c, col, l); tri(a, c, d, col, l); };
        Q(0, 1, s * z > 0 ? pale : shade, 1); Q(1, 2, back ? 0x5b7ca6 : s * z > 0 ? white : steel, 1);
      }
      if (i > 1 && i < rows.length - 1) for (const z of [-1, 1]) { const f = (y, w, d, x, s) => [x + s * w * .16, y, z * (d + .0025)], a = f(y0, w0, d0, x0, -1), b = f(y1, w1, d1, x1, -1), c = f(y1, w1, d1, x1, 1), d = f(y0, w0, d0, x0, 1); tri(a, b, c, tint); tri(a, c, d, tint); }
    }
  }
  return { ...F, pipe, bar, drum, ring, sweep, grip, blade };
}
const SWORDS = {
  sword(S, tint) {
    const { root, w, top } = BLADE.sword; S.grip(-.11, .1, .024);
    S.blade([[root - .02, w * .62, .02], [root + .06, w * .82, .024], [root + .3, w * .72, .02], [top - .26, w * .86, .017], [top - .13, w * .66, .013], [top, .002, .002]], tint);
    S.sweep(k => { const u = k * 2 - 1, e = Math.abs(u); return [u * .15, root - .035 + .05 * e ** 2.4, 0, .021 - .010 * e, .026 - .012 * e]; }, 12, gold);
    for (const s of [-1, 1]) S.gem(s * .152, root + .024, 0, .02, .034, tint);
    S.bar([[root - .075, .03], [root - .035, .042, .04], [root + .035, .02, .03]], dark, 8); for (const s of [-1, 1]) S.gem(0, root - .03, s * .038, .024, .036, tint);
  },
  greatsword(S, tint) {
    const { root, w, top } = BLADE.greatsword; S.grip(-.19, .1, .025);
    S.blade([[root - .02, w * .42, .03], [root + .1, w * .46, .03], [root + .13, w * .86, .032], [root + .42, w * .74, .028], [top - .3, w * .94, .024], [top - .17, w * .82, .019], [top, .002, .003]], tint);
    S.sweep(k => { const u = k * 2 - 1, e = Math.abs(u); return [u * .2, root - .04 + .075 * e ** 2, 0, .029 - .014 * e, .034 - .016 * e]; }, 14, gold);
    for (const s of [-1, 1]) { S.sweep(k => [s * (.02 + .1 * k), root + .10 + .035 * k * k, 0, .019 - .016 * k], 4, gold); S.gem(s * .2, root + .045, 0, .025, .042, tint); }
    S.bar([[root - .09, .032], [root - .04, .054, .048], [root + .06, .024, .036]], dark, 8); for (const s of [-1, 1]) S.gem(0, root - .03, s * .046, .032, .05, tint);
  },
  katana(S, tint) {
    const { root, w, curve, top } = BLADE.katana, x = y => curve * ((y - root) / (top - root)) ** 1.8; S.grip(-.15, .1, .023, 0x33476f);
    for (let i = 0; i < 6; i++) for (const z of [-1, 1]) S.gem(0, -.115 + i * .037, z * .022, .009, .015, glint); // the diamonds between the bands
    S.blade([[root - .02, w * .78, .015], [root + .2, w * .8, .015, x(root + .2)], [root + .4, w * .78, .014, x(root + .4)], [root + .58, w * .75, .013, x(root + .58)], [top - .13, w * .7, .012, x(top - .13)], [top - .05, w * .5, .009, x(top - .05) - .004], [top, .002, .002, curve - .02]], tint, true);
    S.bar([[root - .05, .058, .052], [root - .042, .066, .06], [root - .03, .066, .06], [root - .022, .058, .052]], [gold, dark, gold], 12); S.ring(root - .008, .031, .016, gold, .022);
  },
  dual(S, tint) {
    const { root, w, top } = BLADE.dual; S.grip(-.1, .1, .023);
    S.blade([[root - .02, w * .5, .019], [root + .08, w * .92, .022], [root + .24, w * .78, .018], [top - .1, w * .6, .013], [top, .002, .002]], tint);
    S.sweep(k => { const u = k * 2 - 1, e = Math.abs(u); return [u * .112, root - .045 + .075 * e ** 1.6 * (u > 0 ? 1 : -.6), 0, .018 - .011 * e]; }, 10, gold); for (const s of [-1, 1]) S.gem(0, root - .03, s * .026, .021, .032, tint);
  },
};
export function weapon(kind, tint) {
  const look = lookOf(kind, tint), F = forge(look?.pal), S = smith(F, look), { loft, tri, gem, build } = F, { bar, ring, sweep, drum, grip, blade } = S;
  let top = (BLADE[kind] || BLADE.sword).top;
  if (kind === 'shield') {
    for (const [z, w, col] of [[.016, .27, gold], [.042, .239, dark], [.08, .125, tint]]) {
      loft([[-w * 1.21, 0, 0, 0, z], [-.05, w * .88, .04, 0, z], [.18 * w / .27, w, .05, 0, z], [w, 0, 0, 0, z]], col);
    }
    // The inside is dark wood, with two leather bands round the forearm that carries it.
    loft([[-.31, 0, 0, 0, .002], [-.05, .232, .02, 0, -.018], [.17, .258, .02, 0, -.024], [.258, 0, 0, 0, .002]], [0x8a5a38, 0x7a4d30]);
    for (const y of [-.052, .052]) loft([[y - .012, .034, .012, .075, -.128], [y + .012, .034, .012, .075, -.128]], dark), loft([[y - .012, .012, .052, .108, -.076], [y + .012, .012, .052, .108, -.076]], dark), loft([[y - .012, .012, .052, .042, -.076], [y + .012, .012, .052, .042, -.076]], dark); // the band round the forearm
    loft([[-.085, .017], [.085, .017]].map(([y, w]) => [y, w, w, -.135, -.082]), gold, 7); for (const y of [-.085, .085]) loft([[y - .014, .016, .034, -.135, -.05], [y + .014, .016, .034, -.135, -.05]], gold, 5); // the grip in the fist
    if (!look) gem(0, 0, .13, .05, .13, glint); top = .26;
  } else if (kind === 'gauntlets') { // a cuff, plates over the back of the hand, four studs
    bar([[-.15, .062], [-.12, .094, .088], [-.07, .080, .076], [-.03, .076, .072]], dark, 10); ring(-.125, .098, .014, gold, .092); ring(-.032, .080, .01, gold, .076);
    bar([[-.02, .070, .068], [.03, .078, .074], [.07, .066, .062], [.088, .03, .03]], 0x4c6590, 10);
    for (let i = 0; i < 4; i++) gem((i - 1.5) * .032, .07, .050, .016, .028, gold);
    gem(0, -.075, .078, .03, .045, tint); top = .13;
  } else if (kind === 'wand') { top = carve({ loft, gem }, tint, { gold, dark, glint });
  } else if (kind === 'book') {
    // an open book: two leather covers with golden corners, a round back, and on them two soft hills of pages
    const quad = (a, b, c, d, col, l) => { tri(a, b, c, col, l); tri(a, c, d, col, l); }, at = (d, u, y, z = 0) => [d * u * .25, y, -.052 + .115 * u + z];
    for (const d of [-1, 1]) {
      const h = .215, C = [[0, -h], [1, -h], [1, h], [0, h]], q = (z, k = 1) => C.map(([u, y]) => at(d, u, y * k, z));
      const back = q(-.014), front = q(0); quad(...back, dark, 1); quad(...front, dark, .7); for (let i = 0; i < 4; i++) quad(back[i], back[(i + 1) % 4], front[(i + 1) % 4], front[i], gold, .9);
      for (const y of [-1, 1]) for (const [z, l] of [[-.0165, .95], [.0025, 1]]) tri(at(d, 1, y * h, z), at(d, .74, y * h, z), at(d, 1, y * (h - .062), z), gold, l);
      quad(at(d, .30, -.12, -.0165), at(d, .72, -.12, -.0165), at(d, .72, .12, -.0165), at(d, .30, .12, -.0165), gold, .85); quad(at(d, .34, -.108, -.018), at(d, .68, -.108, -.018), at(d, .68, .108, -.018), at(d, .34, .108, -.018), dark, 1); gem(d * .25 * .51, 0, -.052 + .115 * .51 - .018, .034, .062, tint);
      const hill = u => .006 + .038 * sin(PI * Math.min(1, u * 1.06)) ** .6, n = 7, y = .196;
      for (let i = 0; i < n; i++) { const u = i / n * .94, v = (i + 1) / n * .94, a = hill(u), b = hill(v), l = .9 + .1 * (d > 0 ? 1 - u : u); quad(at(d, u, -y, a), at(d, v, -y, b), at(d, v, y, b), at(d, u, y, a), 0xf5ead0, l);
        for (const e of [-y, y]) quad(at(d, u, e, 0), at(d, v, e, 0), at(d, v, e, b), at(d, u, e, a), 0xd8c49a, i % 2 ? .95 : .82); }
      quad(at(d, .94, -y, 0), at(d, .94, y, 0), at(d, .94, y, hill(.94)), at(d, .94, -y, hill(.94)), 0xd8c49a, .9);
      for (let i = -3; i <= 3; i++) { const e = i * .046, o = i % 2 ? .78 : .84; for (const [u, v] of [[.2, .5], [.5, o]]) quad(at(d, u, e - .005, hill(u) + .004), at(d, v, e - .005, hill(v) + .004), at(d, v, e + .005, hill(v) + .004), at(d, u, e + .005, hill(u) + .004), 0x6a7c98, 1); }
    }
    bar([[-.218, .02, .02, 0, -.060], [-.19, .024, .022, 0, -.060], [.19, .024, .022, 0, -.060], [.218, .02, .02, 0, -.060]], [gold, dark, gold], 8);
    gem(0, .0, .09, .034, .085, tint); gem(0, 0, .118, .014, .045, white); top = .23;
  } else if (kind === 'bow') {
    grip(-.075, .085, .026);
    for (const s of [-1, 1]) {
      sweep(k => [0, s * (.08 + .63 * k), .118 * sin(PI * Math.min(1, k * 1.25)) - .19 * k * k, .029 - .017 * k, .023 - .010 * k], 10, wood, 8); // two bent arms of wood
      sweep(k => [0, s * (.70 + .05 * k), -.185 - .02 * k + .07 * k * k, .014 - .008 * k], 3, gold); // the horns, away from the string
      for (const [k, w] of [[.14, .032], [.5, .025], [.88, .017]]) { const y = s * (.08 + .63 * k), z = .118 * sin(PI * Math.min(1, k * 1.25)) - .19 * k * k; bar([[y - .011, w, w, 0, z], [y + .011, w, w, 0, z]], gold, 8); }
      gem(0, s * .30, .118, .02, .06, tint);
    }
    adorn(F, look, kind); loft([[-.71, .006, .006, 0, -.19], [.71, .006, .006, 0, -.19]], glint, 3); top = .7; // last: the string at rest (view_carry.js hides it in a fight)
  } else if (kind === 'hammer') { // a drum of iron between golden bands; its two faces strike
    grip(GRIPEND.hammer + .04, .12, .024); bar([[.12, .024], [.45, .026], [.64, .031]], [wood, woodDark], 8); ring(.40, .034, .013, gold); ring(.545, .044, .022, gold);
    drum([[-.225, .10], [-.215, .118], [-.165, .118], [-.155, .104], [.155, .104], [.165, .118], [.215, .118], [.225, .10]], .69, [gold, gold, gold, 0x4c6590, gold, gold, gold], 12);
    for (const s of [-1, 1]) { drum([[s * .222, .088], [s * .236, .07]], .69, tint, 10); gem(0, .69, s * .104, .052, .075, tint); } bar([[.79, .04], [.825, .034], [.86, .004]], gold, 8); top = .86;
  } else if (kind === 'staff') { // turned wood, and on top a crescent of gold that holds a light
    bar([[-.5, .012], [-.485, .026], [-.45, .029], [-.43, .022]], gold, 8); bar([[-.43, .021], [-.12, .0235]], woodDark, 8); grip(-.08, .30, .024, 0x33476f);
    bar([[-.12, .024], [-.07, .024]], woodDark, 8); bar([[.30, .0245], [.55, .026], [.76, .031]], [wood, woodDark], 8); ring(-.115, .03, .011, gold); ring(.55, .034, .012, gold);
    bar([[.74, .03], [.78, .047], [.81, .040], [.86, .022]], gold, 8);
    if (!look) sweep(k => { const a = -2.62 + 5.0 * k; return [.135 * sin(a) * (1 - .06 * k), 1.0 - .142 * cos(a) * -1, 0, .008 + .021 * sin(PI * Math.min(1, k * .98 + .02)) ** .8]; }, 18, gold);
    if (!look) for (const s of [-1, 1]) sweep(k => [s * (.03 + .05 * sin(PI * k * .8)), .83 + .09 * k, 0, .011 - .008 * k], 4, glint, 5);
    gem(0, 1.0, 0, .066, .105, tint); gem(0, 1.0, .03, .026, .055, white); top = 1.2;
  } else if (kind === 'spear') {
    const { root, w } = BLADE.spear; bar([[-.6, .004], [-.56, .024], [-.53, .027], [-.50, .022]], gold, 8); bar([[-.50, .021], [-.36, .0215]], woodDark, 8); ring(-.35, .029, .010, gold);
    grip(-.30, .16, .022); bar([[-.36, .0215], [-.29, .0215]], woodDark, 8); bar([[.16, .0215], [.45, .0215], [root - .09, .022]], [wood, woodDark], 8); ring(.45, .029, .010, gold);
    bar([[root - .20, .012], [root - .19, .055], [root - .14, .042], [root - .09, .026]], 0xc8413a, 10); // a red tassel under the head
    bar([[root - .10, .028], [root - .07, .038], [root - .03, .032], [root + .03, .02, .024]], gold, 8);
    blade([[root - .01, w * .4, .018], [root + .13, w * 1.05, .024], [root + .28, w * .74, .018], [top - .08, w * .32, .010], [top, .002, .002]], tint);
    for (const s of [-1, 1]) sweep(k => [s * (.02 + .085 * sin(PI * .5 * k)), root - .02 + .12 * k * k, 0, .017 - .014 * k], 6, gold);
  } else (SWORDS[kind] || SWORDS.sword)(S, tint);
  if (kind !== 'bow') adorn(F, look, kind);
  const m = build('combat-' + kind); m.userData.length = top;
  return m;
}
