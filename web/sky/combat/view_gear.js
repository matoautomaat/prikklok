// Faceted metal and folded silk, one batch per moving piece. Distances use rig.py's metres.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { SHAFT } from '../moves.js';

const { sin, cos, PI } = Math, V = (...a) => new T.Vector3(...a);
const ink = 0x18223d, gold = 0xf0ac4e, glint = 0xffec98, dark = 0x293d66, white = 0xf6ffff;
let enamel, users = 0;
const Y = V(0, 1, 0), grip = V(...SHAFT.dir).normalize(), stow = V(.25, -.36, -.9).normalize();
const handRotation = new T.Quaternion(), bowRotation = new T.Quaternion();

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
export function weapon(kind, tint) {
  const { loft, tri, gem, build } = forge(), long = kind === 'spear' || kind === 'staff';
  let top = 1.03;
  if (kind === 'shield') {
    for (const [z, w, col] of [[.016, .27, gold], [.042, .239, dark], [.08, .125, tint]]) {
      loft([[-w * 1.21, 0, 0, 0, z], [-.05, w * .88, .04, 0, z], [.18 * w / .27, w, .05, 0, z], [w, 0, 0, 0, z]], col);
    }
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
    loft([[bottom, 0], [bottom + .02, .032], [.14, .025]], ink);
    gem(0, bottom, 0, .042, .058, gold);
    for (const y of [-.11, -.08, -.04, 0, .04, .1]) loft([[y, .032], [y + .012, .032]], y < -.1 ? glint : gold);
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
      const heavy = kind === 'greatsword', rapier = kind === 'katana';
      const root = long ? .76 : .15, w = heavy ? .119 : rapier ? .04 : .063, curve = rapier ? -.117 : 0;
      top = long ? 1.29 : heavy ? 1.19 : kind === 'dual' ? .69 : 1.02;
      if (long) loft([[.12, .023], [root, .027]], [dark, glint, tint]);
      loft([[root, w * .77, .024], [root + .1, w, .029], [top - .154, w * .66, .018, curve * .55], [top, 0, 0, curve]], [white, 0x6991c3, 0x9bd5f7, 0xccf7ff], 4);
      for (const s of [-1, 1]) {
        // A jade fuller runs into the blade. A pair of gold fish fins form the guard.
        tri([-w * .27, root, s * .024], [0, top - .18, s * .021], [w * .27, root, s * .024], tint);
        loft([[root - .04, .066, .04], [root + .03, .054, .05, .093 * s], [root + .112, 0, 0, .166 * s]], [gold, glint, gold]);
      }
      gem(0, root + .023, 0, .071, .139, dark);
      for (const s of [-1, 1]) gem(0, root + .027, .061 * s, .039, .074, tint);
    }
  }
  const m = build('combat-' + kind); m.userData.length = top;
  return m;
}

export function armory(you) {
  let k, main, other, previous;
  function fit(m, bone, dir, x, y, z, scale) {
    if (m.parent !== bone) bone.add(m);
    m.quaternion.setFromUnitVectors(Y, dir); m.position.set(x, y, z); m.scale.setScalar(scale);
  }
  function update(fight, options, time) {
    const stats = options.stats || {}, type = stats.family || options.weapon || 'sword', tint = stats.tint || '#45f7ec';
    const off = type === 'dual' || type === 'gauntlets' ? type : stats.shield || options.offhand === 'shield' ? 'shield' : '';
    const offTint = off === 'shield' ? stats.shieldTint || tint : tint;
    const key = type + off + tint + offTint;
    if (key !== k) {
      dispose(); k = key; main = weapon(type, tint); other = off && weapon(off, offTint);
    }
    const b = you.bones, used = !!fight && !(you.hand > .25);
    main.visible = !you.before;
    if (other) other.visible = used;
    if (used) {
      fit(main, b.hand_r, grip, ...SHAFT.at, 1);
      if (type === 'bow') {
        // The wrist positions the riser. Keep the string behind it as the elbow opens.
        b.hand_r.getWorldQuaternion(handRotation);
        you.root.getWorldQuaternion(bowRotation);
        main.quaternion.copy(handRotation.invert()).multiply(bowRotation);
        main.rotateZ(.18 + .07 * Math.sin(time * 3));
      }
      if (type === 'book') { fit(main, b.chest, Y, .58, .08 + .052 * sin(time * 4), .33, .87); main.rotation.set(.53, .41, .11); }
      if (other) fit(other, b.hand_l, leftGrip, -SHAFT.at[0], SHAFT.at[1], SHAFT.at[2], 1);
    } else {
      // Carry on the left hip, free of the umbrella on the back. Long polearms ride higher.
      const staff = type === 'spear' || type === 'staff';
      fit(main, b.hips, stow, .235, staff ? .137 : .008, -.037, staff ? .81 : .93);
    }
    if (type === 'bow') {
      // The final three-sided loft is its resting string. In combat a ribbon pulls back to the fingers.
      main.geometry.setDrawRange(0, main.geometry.attributes.position.count - (used ? 18 : 0));
    }
    if (previous !== used) { previous = used; main.updateWorldMatrix(true, false); }
    return main;
  }
  function dispose() { if (main) disposeMesh(main); if (other) disposeMesh(other); main = other = k = null; }
  return { update, dispose };
}
const leftGrip = V(-grip.x, grip.y, grip.z);
