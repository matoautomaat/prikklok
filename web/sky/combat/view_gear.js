// Faceted metal and folded silk, one batch per moving piece. Distances use rig.py's metres.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';

const { sin, cos, PI } = Math;
const ink = 0x18223d, gold = 0xf0ac4e, glint = 0xffec98, dark = 0x293d66, white = 0xf6ffff;
let enamel, users = 0;

// Loft across elliptical sections [y,width,depth,dx,dz]. Lighting is painted per facet.
export function forge() {
  const pos = [], colors = [], c = new T.Color();
  function tri(a, b, d, col, lit = 1) {
    pos.push(...a, ...b, ...d); c.set(col).multiplyScalar(lit);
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
export function weapon(kind, tint) {
  const { loft, tri, gem, build } = forge(), long = kind === 'spear' || kind === 'staff';
  let top = 1.03;
  if (kind === 'shield') {
    for (const [z, w, col] of [[.016, .27, gold], [.042, .239, dark], [.08, .125, tint]]) {
      loft([[-w * 1.21, 0, 0, 0, z], [-.05, w * .88, .04, 0, z], [.18 * w / .27, w, .05, 0, z], [w, 0, 0, 0, z]], col);
    }
    // The inside is dark wood, with two leather bands round the forearm that carries it.
    loft([[-.31, 0, 0, 0, .002], [-.05, .232, .02, 0, -.018], [.17, .258, .02, 0, -.024], [.258, 0, 0, 0, .002]], [0x8a5a38, 0x7a4d30]);
    for (const y of [-.052, .052]) loft([[y - .012, .034, .012, .075, -.128], [y + .012, .034, .012, .075, -.128]], dark), loft([[y - .012, .012, .052, .108, -.076], [y + .012, .012, .052, .108, -.076]], dark), loft([[y - .012, .012, .052, .042, -.076], [y + .012, .012, .052, .042, -.076]], dark); // the band round the forearm
    loft([[-.085, .017], [.085, .017]].map(([y, w]) => [y, w, w, -.135, -.082]), gold, 7); for (const y of [-.085, .085]) loft([[y - .014, .016, .034, -.135, -.05], [y + .014, .016, .034, -.135, -.05]], gold, 5); // the grip in the fist
    gem(0, 0, .13, .05, .13, glint); top = .26;
  } else if (kind === 'gauntlets') {
    loft([[-.134, .048], [-.096, .117], [.05, .089], [.074, .04]], [dark, gold, tint], 9);
    for (let i = -1; i <= 1; i++) gem(i * .05, .06, .081, .027, .08, glint);
    top = .13;
  } else if (kind === 'book') {
    for (const d of [-1, 1]) {
      for (const [h, col] of [[.225, ink], [.20, glint], [.18, white]]) {
        const z = .17 - h, a = [0, h, z], b = [0, -h, z], c = [d * h * 1.13, h * .91, z + .114], e = [c[0], -c[1], c[2]];
        tri(a, b, c, col); tri(b, c, e, col);
      }
      for (let i = -2; i <= 2; i++) tri([d * .04, .053 * i, .027], [d * .17, .053 * i, .095], [d * .17, .053 * i + .009, .095], dark);
    }
    gem(0, .09, .12, .042, .125, tint); top = .23;
  } else {
    const bottom = long ? -.51 : -.15;
    loft([[bottom, 0], [bottom + .02, .024], [.14, .02]], ink);
    gem(0, bottom, 0, .034, .05, gold);
    for (const y of [-.11, -.08, -.04, 0, .04, .1]) loft([[y, .024], [y + .012, .024]], y < -.1 ? glint : gold);
    if (kind === 'bow') {
      for (const s of [-1, 1]) {
        loft([[.08 * s, .041], [.32 * s, .027, .045, 0, .118], [.53 * s, .025, .04, 0, .035], [.71 * s, .014, .02, 0, -.19]], [gold, ink, tint], 9);
        gem(0, s * .69, -.17, .03, .07, glint);
      }
      loft([[-.71, .006, .006, 0, -.19], [.71, .006, .006, 0, -.19]], glint, 3); top = .7;
    } else if (kind === 'hammer') {
      loft([[.12, .03], [.78, .033]], gold);
      loft([[.55, .14, .08], [.59, .25, .115], [.82, .25, .115], [.86, .14, .08], [.86, 0]], [dark, gold], 8);
      for (const s of [-1, 1]) gem(0, .7, .12 * s, .086, .17, tint);
      top = .86;
    } else if (kind === 'staff') {
      loft([[.14, .025], [.74, .041], [.82, .08], [.87, 0]], [dark, gold]);
      for (const s of [-1, 1]) loft([[.75, .035], [.99, .053, .042, .14 * s], [1.19, 0, 0, .096 * s]], gold);
      gem(0, 1.02, 0, .09, .17, tint); top = 1.2;
    } else {
      const { root, w, curve } = BLADE[kind] || BLADE.sword;
      top = (BLADE[kind] || BLADE.sword).top;
      if (long) loft([[.12, .023], [root, .027]], [dark, glint, tint]);
      loft([[root, w * .77, .024], [root + .1, w, .029], [top - .154, w * .66, .018, curve * .55], [top, 0, 0, curve]], [white, 0x6991c3, 0x9bd5f7, 0xccf7ff], 4);
      for (const s of [-1, 1]) {
        // A jade fuller runs into the blade. A pair of gold fish fins form the guard.
        tri([-w * .27, root, s * .024], [0, top - .18, s * .021], [w * .27, root, s * .024], tint);
        loft([[root - .04, .052, .034], [root + .03, .044, .04, .078 * s], [root + .1, 0, 0, .138 * s]], [gold, glint, gold]);
      }
      gem(0, root + .023, 0, .056, .125, dark);
      for (const s of [-1, 1]) gem(0, root + .027, .047 * s, .031, .064, tint);
    }
  }
  const m = build('combat-' + kind); m.userData.length = top;
  return m;
}
