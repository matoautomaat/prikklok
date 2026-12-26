// THE DEMON CASTLE, the pieces of its road that turn, swing and come and go: the wheel bridge, its landings, hammers, crusts, coals, the bearings of the drum.
// The same rules as pieces.js: made in code from the sizes of the ground, TOP of what you stand on at y = 0; a colour above 1 is light.  T: the tools of pieces.js
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const { PI, sin, cos, hypot, round, max } = Math, TAU = PI * 2;
export const course = ({ INK, LIT, slab, disc, crack }) => {
  const chain = (M, a, b, sag = .5) => { const d = [0, 1, 2].map(i => b[i] - a[i]), k = max(3, round(hypot(...d) / .75)), at = u => [a[0] + d[0] * u, a[1] + d[1] * u - sag * 4 * u * (1 - u), a[2] + d[2] * u]; for (let i = 0; i < k; i++) M.beam(i % 2 ? INK.iron : INK.iron2, at((i + .06) / k), at((i + .94) / k), i % 2 ? .2 : .08, i % 2 ? .08 : .2); };
  const line = (M, x0, z0, x1, z1, w, y, col) => { const l = hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l * w, nz = (x1 - x0) / l * w; M.quad([x0 + nx, y, z0 + nz], [x1 + nx, y, z1 + nz], [x1 - nx, y, z1 - nz], [x0 - nx, y, z0 - nz], col); };
  // iron planks between two beams, a burning seam along both edges, arrows of light to its ends. hx: half its length
  function deck(M, o) {
    const { hx, hz } = o, h = o.h || .7, n = max(4, round(hx * 2 / 1.15)), d = hx * 2 / n;
    for (let i = 0; i < n; i++) { const x = -hx + (i + .5) * d; M.box(INK.top[i % 3], x, -.07, 0, d - .07, .14, hz * 2 - .34); }
    for (const s of [-1, 1]) { M.box(INK.iron2, 0, -.1, s * (hz - .085), hx * 2, .2, .17); M.box(INK.iron, 0, -h * .62, s * (hz - .3), hx * 1.94, h * .7, .2); line(M, -hx + .1, s * (hz - .24), hx - .1, s * (hz - .24), .045, .012, LIT.ember); }
    M.box(INK.low, 0, -.115, 0, hx * 2 - .1, .1, hz * 2 - .4);
    for (let i = 0, k = max(2, round(hx * 2 / 2.4)); i <= k; i++) M.box(INK.iron, -hx * .95 + i * hx * 1.9 / k, -h * .6, 0, .16, h * .5, hz * 2 - .5);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (hx - 1 - i * 1.1); line(M, x - s * .5, -.5, x, 0, .07, .014, LIT.hot); line(M, x - s * .5, .5, x, 0, .07, .014, LIT.hot); }
    for (const s of [-1, 1]) for (const q of [-1, 1]) M.cone(INK.iron2, s * (hx - .25), -h * .75, q * (hz - .3), .2, .8, 4, { rx: PI }); // claws that hang under its ends
  }
  return {
    arm(M, o) { deck(M, o); }, bar(M, o) { deck(M, o); M.tube(INK.iron2, 0, -1.1, 0, .9, 1.2, 1, 10); M.tube(INK.low, 0, -1.9, 0, .3, .5, 1, 8); M.cone(INK.iron, 0, -3, 0, .5, 1.4, 6, { rx: PI }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + .6) / 8 * TAU; line(M, cos(a) * .8, sin(a) * .8, cos(b) * .8, sin(b) * .8, .05, .016, LIT.hot); } },
    // what carries the four arms: a cogwheel and a burning rim under them, four ribs that meet high over the middle, and on them a horned head with eyes of fire. It turns along, so from far you see which way.
    crown(M, o) {
      const { arm } = o, r = 4.1, n = 20, at = (a, q, y) => [cos(a) * q, y, -sin(a) * q]; M.tube(INK.iron, 0, -1.15, 0, r, r * .94, .5, 28); M.tube(INK.iron2, 0, -.86, 0, r * .84, r * .84, .12, 28); for (let i = 0; i < n; i++) { const a = i / n * TAU; M.box(INK.iron2, cos(a) * (r + .2), -1.15, -sin(a) * (r + .2), .62, .42, .6, { ry: a }); if (i % 2) M.box(LIT.ember, cos(a) * r * .97, -.9, -sin(a) * r * .97, .3, .06, .3, { ry: a }); }
      for (let i = 0; i < 28; i++) M.beam(i % 2 ? LIT.ember : INK.iron2, at(i / 28 * TAU, arm * .8, -.75), at((i + 1) / 28 * TAU, arm * .8, -.75), .16, .16); // the rim: thin, nobody takes it for a floor
      for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; M.box(INK.side, ...at(a, 3.5, -.3), 1, 1.2, 1, { ry: a }); M.beam(INK.side, at(a, 3.5, 0), at(a, 4.3, 4.6), .42, .42); M.beam(INK.side, at(a, 4.3, 4.5), at(a, 1, 6.5), .4, .4); M.box(INK.iron2, ...at(a, 4.3, 4.6), .7, .3, .7, { ry: a }); M.cone(INK.iron, ...at(a, 4.5, 5.2), .22, 1.1, 4); M.box(LIT.hot, ...at(a, 3.72, 1.5), .46, .3, .46, { ry: a }); }
      M.tube(INK.iron2, 0, 6.55, 0, 1.3, 1.1, .4, 8); const y = 7.8;
      M.box(INK.side, 0, y + .35, 0, 2, 1.7, 1.9); M.box(INK.iron, .75, y + .75, 0, .9, .4, 2.1); M.box(INK.iron, .85, y - .35, 0, 1, .5, 1.2); M.cone(INK.iron, 1.1, y - .95, 0, .4, .9, 4, { rx: PI }); // brow, jaw, beard
      for (const s of [-1, 1]) { M.box(LIT.hot, 1.02, y + .36, s * .5, .12, .3, .56, { rx: s * .35 }); M.beam(INK.iron2, [0, y + 1, s * .8], [-.2, y + 1.7, s * 2], .42, .42); M.beam(INK.iron2, [-.2, y + 1.65, s * 1.95], [.5, y + 3, s * 2.3], .28, .28); M.box(LIT.ember, -1.01, y + .4, s * .45, .06, 1.1, .16); M.box(LIT.ember, 0, y + .3, s * .97, 1, .16, .06); }
      for (let i = 0; i < 4; i++) M.box(LIT.hot, 1.36, y - .3, -.36 + i * .24, .06, .26, .12);
    },
    hub(M, o, R) { disc(M, o, R, { want: 1.3 }); const r = o.r; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + .7) / 12 * TAU; line(M, cos(a) * r * .8, sin(a) * r * .8, cos(b) * r * .8, sin(b) * r * .8, .06, .02, LIT.hot); } },
    // the pillar in the lava under a wheel. Its foot at y = 0, h high
    pillar(M, o) { const h = o.h, r = o.r; M.tube(INK.side, 0, h / 2, 0, r * .8, r * 1.5, h, 10); for (const k of [.2, .5, .85]) M.tube(INK.iron2, 0, h * k, 0, r * (1.42 - .62 * k), r * (1.46 - .62 * k), .22, 10); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; M.beam(INK.low, [cos(a) * r * 2.3, 0, sin(a) * r * 2.3], [cos(a) * r * .8, h * .8, sin(a) * r * .8], .5); } M.tube(INK.iron, 0, h, 0, r * 1.5, r * .9, .5, 12); },
    landing(M, o, R) { slab(M, o, R, { want: 1.6, seams: .7 }); },
    // two posts with fire at a bank: here the bridge comes. The foot at y = 0; it looks along +z
    posts(M, o) { for (const s of [-1, 1]) { const x = s * o.w; M.box(INK.side, x, 1, 0, .6, 2.6, .6); M.box(INK.iron2, x, 2.3, 0, .8, .18, .8); M.box(INK.iron2, x, .3, 0, .76, .16, .76); M.tube(INK.iron, x, 2.6, 0, .44, .2, .34, 6); M.put(new THREE.CylinderGeometry(.36, .36, .05, 6), LIT.hot, x, 2.76, 0); M.fire(x, 2.75, 0, .5); M.box(LIT.ember, x, 1.3, .31, .12, .9, .02); } },
    // a hammer on its beam: the origin is what it hangs from, it swings in its own y and z
    hammer(M, o) { const L = o.L, r = o.r; for (const s of [-.13, .13]) M.box(INK.iron, s, -L / 2, 0, .1, L, .16); M.tube(INK.iron2, 0, 0, 0, .3, .3, .9, 8, { rz: PI / 2 }); M.tube(INK.iron, 0, -L, 0, r * .82, r * .82, r * 1.7, 10, { rx: PI / 2 }); for (const s of [-1, 1]) { M.tube(INK.iron2, 0, -L, s * r * .72, r * .95, r * .95, .28, 10, { rx: PI / 2 }); M.tube(LIT.ember, 0, -L, s * r * .87, r * .5, r * .5, .04, 10, { rx: PI / 2 }); } M.box(INK.gold, 0, -L + r * .9, 0, .5, .3, .5); },
    // the frame a hammer hangs in, over a beam of half width w; along: you walk along z
    gallows(M, o) { const y = o.h, w = o.w; for (const s of [-1, 1]) { M.beam(INK.side, [s * w, -4.5, 0], [s * w * .8, y + .3, 0], .5); M.box(INK.iron2, s * w * .8, y + .2, 0, .8, .3, .8); M.cone(INK.iron, s * w * .8, y + .9, 0, .3, 1.1, 4); } M.box(INK.iron, 0, y + .2, 0, w * 1.6, .36, .36); for (const s of [-1, 1]) chain(M, [s * w * .8, y, 0], [0, y, 0], .8); },
    crust(M, o, R) { const r = o.r; disc(M, { ...o, h: o.h || .6 }, R, { want: 9, cap: true }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + R() * .7, q = r * (.75 + R() * .2); crack(M, R, [0, 0], [cos(a) * q, sin(a) * q], .1); } },
    coal(M, o, R) { slab(M, { ...o, h: o.h || .7 }, R, { want: 9, seams: 0, cap: true, chip: 0 }); const a = o.hx, b = o.hz; for (const k of [.82, .5]) for (const [x0, z0, x1, z1] of [[-a, b, a, b], [a, b, a, -b], [a, -b, -a, -b], [-a, -b, -a, b]]) line(M, x0 * k, z0 * k, x1 * k, z1 * k, .07, .02, k > .6 ? LIT.hot : LIT.ember); },
    coalr(M, o, R) { disc(M, { ...o, h: o.h || .7 }, R, { want: 9, cap: true }); for (const k of [.82, .5]) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU, q = o.r * k; line(M, cos(a) * q, sin(a) * q, cos(b) * q, sin(b) * q, .07, .02, k > .6 ? LIT.hot : LIT.ember); } },
    dial(M, o, R) { disc(M, o, R, { want: 1.6, cap: true }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = a + .5, r = o.r; line(M, cos(a) * r * .86, sin(a) * r * .86, cos(b) * r * .72, sin(b) * r * .72, .07, .02, LIT.hot); line(M, cos(b) * r * .72, sin(b) * r * .72, cos(b) * r * .9, sin(b) * r * .9, .07, .02, LIT.hot); } },
    rotor(M, o) { M.box(INK.iron, 0, -.15, 0, o.hx * 2, .3, .5); M.tube(INK.iron2, 0, -.1, 0, .6, .7, .5, 8); for (const s of [-1, 1]) { M.box(INK.iron2, s * o.hx, .02, 0, .9, .16, .9); M.box(LIT.ember, s * o.hx * .5, .012, 0, 1, .02, .1); } },
    post(M, o) { const h = o.h || 4; M.tube(INK.side, 0, -h / 2, 0, o.r, o.r * 1.7, h, 8); M.tube(INK.iron2, 0, -.2, 0, o.r * 1.25, o.r * 1.25, .3, 8); },
    // a bearing at an end of the drum. Its foot at y = 0 (the top of the drum less what is over it); h: up to the middle of the drum
    bearing(M, o) { M.beam(INK.side, [0, 0, -1.5], [0, o.h, 0], .5, .6); M.beam(INK.side, [0, 0, 1.5], [0, o.h, 0], .5, .6); M.tube(INK.iron2, 0, o.h, 0, .52, .52, .6, 10, { rz: PI / 2 }); M.box(INK.iron, 0, o.h * .45, 0, .3, .3, 2); },
  };
};
