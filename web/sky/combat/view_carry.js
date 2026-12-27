// How a weapon and a shield sit on a body: in the hand, on the forearm, and at rest on the hip, the back or the arm.
// Only the picture. Every place gets three axes, never one, so nothing turns about its own length by accident:
//   the blade runs along +Y, its cutting edge is +X, a shield looks along +Z (view_gear.js).
// The axes of the body: +X its left, +Y up, +Z the way it faces (art/sky/rig.py), in metres.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { SHAFT } from '../moves.js';
import { twoHanded, cutting } from './view_arms.js'; // ARMS
import { BLADE, forge, weapon, disposeMesh } from './view_gear.js';
import { FIST, HAND, AT } from './view_hold.js'; // ARMS
import { edge } from './view_stance.js'; // ARMS
import { lookOf } from './weapon_looks.js';

const { sin, cos, exp, min, max, abs, atan2, hypot, PI } = Math, V = (...a) => new T.Vector3(...a);
const ink = 0x18223d, gold = 0xf0ac4e, dark = 0x293d66, white = 0xf6ffff, hide = 0x5a3a2c;
const clamp = (x, a, b) => min(b, max(a, x));

export { FIST };
const GRIP = V(...SHAFT.dir).normalize();
const ALONG = { l: V(.6428, -.766, 0).normalize(), r: V(-.6428, -.766, 0).normalize() }; // down an arm, in the axes of all its bones
const BACKHAND = { l: V(.766, .6428, 0), r: V(-.766, .6428, 0) };

// By figure, measured on the bodies as they stand, walk and run. hip: where the guard of a sword sits beside the left hip, in the
// axes of the hips. lean: how far the scabbard points outward, past thigh, skirt or cloak. back: how far behind the chest something
// can lie outside the umbrella. fore: how far from the bone a shield clears the sleeve.
// right: what else hangs on the right hip. wide: how much further out an arm hangs beside a hilt, radians
export const FIT = {
  lan: { wide: 0.2, hip: [.232, .015, .10], lean: .07, back: .235, fore: .075 },
  bo: { wide: 0.16, hip: [.250, .015, .10], lean: .10, back: .245, fore: .070 },
  xin: { wide: 0.2, hip: [.215, .015, .09], lean: .08, back: .215, fore: .065 },
  asami: { wide: 0.24, hip: [.195, .015, .09], lean: .17, back: .250, fore: .050 },
  masker: { flat: .045, wide: 0.16, hip: [.235, .015, .11], lean: .19, back: .300, fore: .065 },
};
// How large at rest (in the hand: view_hold.js)
const REST = { sword: .76, katana: .76, dual: .72, greatsword: .78, spear: .70, staff: .70, hammer: .76, bow: .74, gauntlets: .66, book: .62, wand: .86 };
const ONBACK = { greatsword: 1, spear: 1, staff: 1, hammer: 1, bow: 1 };
const BOTH = { greatsword: 1, katana: 1, hammer: 1, spear: 1, staff: 1, bow: 1 }; // no hand is left for a shield: it stays on your back
const MIDDLE = { greatsword: .42, spear: .34, staff: .30, hammer: .33, bow: 0 }; // what lies on the middle of the back
const CLOAK = ['x_cl3', 'x_cm3', 'x_cr3'];
const LOW = { sit: 1, belly: 1, slide: 1, roll: 1, tumble: 1, flip: 1, getup: 1, hit: 0 }; // curled up, or on a seat: nothing sticks out

// ------------------------------------------------------------------ what a weapon rests in
function scabbard(kind, tint) {
  const { loft, tri, gem, build } = forge(lookOf(kind, tint)?.pal), { root, w, curve, top } = BLADE[kind], a = root + .075, b = top + .03, n = 8, W = w + .014, H = .036;
  loft([[a, W, H], [a + .02, W, H], [a + .02, W * .94, H * .9], [top - .154, w * .7 + .012, H * .8, curve * .55], [top - .03, w * .4 + .01, H * .62, curve * .94], [b, 0, 0, curve]], [ink, dark, ink, dark], n);
  loft([[a - .012, 0, 0], [a - .012, W * 1.1, H * 1.12], [a + .034, W * 1.1, H * 1.12], [a + .034, 0, 0]], gold, n); // throat
  loft([[top - .1, w * .58 + .016, H * .84, curve * .72], [top - .02, w * .36 + .014, H * .7, curve * .96], [b + .012, 0, 0, curve]], gold, n); // point
  const c = a + (top - a) * .33; loft([[c - .014, W * .96, H * 1.02, curve * .1], [c + .014, W * .94, H, curve * .13]], hide, n);
  for (const s of [-1, 1]) gem(0, a + .085, s * H * .8, .02, .036, tint);
  // two short thongs up to the belt, on the side of the body
  for (const s of [-1, 1]) for (const y of [a + .01, c]) { const p = [-.016, y - .012, s * H * .7], q = [.016, y - .012, s * H * .7], r = [-.016, y + .03, s * (H + .024)], t = [.016, y + .03, s * (H + .024)]; tri(p, q, r, hide); tri(q, t, r, hide); }
  return build('combat-scabbard');
}
function sling(kind, tint) { // on the back: a band with a buckle where the strap would hold it
  const { loft, gem, build } = forge(lookOf(kind, tint)?.pal), m = MIDDLE[kind], w = kind === 'greatsword' ? [.112, .036] : [.044, .044];
  for (const y of kind === 'greatsword' ? [m - .1, m + .2] : [m - .16, m + .16]) { loft([[y - .02, ...w], [y + .02, ...w]], hide, 8); gem(0, y, w[1], .018, .026, gold); }
  return build('combat-sling');
}
function shut(tint) { // the book as it hangs from a belt, its front along +Z
  const { loft, tri, gem, build } = forge(((L) => L && new Map(L.pal).set(ink, L.plate))(lookOf('book', tint))), box = (x, y, z, X, Yy, Z, col) => { const p = [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], q = p.map(([a, b]) => [a * X / x, b * Yy / y, Z]); tri(p[0], p[1], p[2], col); tri(p[0], p[2], p[3], col); tri(q[0], q[1], q[2], col); tri(q[0], q[2], q[3], col); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tri(p[i], p[j], q[i], col, .8); tri(p[j], q[j], q[i], col, .8); } };
  box(.155, .21, -.046, .155, .21, -.03, ink); box(.14, .196, -.03, .14, .196, .03, white); box(.155, .21, .03, .155, .21, .046, ink);
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (const z of [-.048, .048]) tri([s * .158, t * .213, z], [s * .1, t * .213, z], [s * .158, t * .15, z], gold);
  loft([[-.215, .022, .052], [.3, .022, .052]], hide, 4); gem(0, .02, .052, .045, .085, tint);
  return build('combat-book-shut');
}

// What hangs still in its scabbard, or lies in its band, has the very same place as what holds it: outside a fight the two are one thing to draw.
// In a fight, and in the closing scenes that put a blade away, each is itself again.
const DRAWN = 1 << 26; // no camera looks here: it is there, and drawn with the other
export function pair(m, h) {
  const own = m.geometry, A = own.attributes, B = h.geometry.attributes; let both = null;
  return { set(on) {
    if (!on) { if (m.geometry === both) m.geometry = own; if (h.layers.mask & DRAWN) h.layers.mask = h.layers.mask & ~DRAWN | 1; return; } if (!h.visible || !m.visible && h.parent !== m) return;
    if (!both) { both = new T.BufferGeometry(); for (const k in A) { const a = A[k].array, b = B[k].array, q = new a.constructor(a.length + b.length); q.set(a); q.set(b, a.length); both.setAttribute(k, new T.BufferAttribute(q, A[k].itemSize, A[k].normalized)); } }
    m.geometry = both; h.layers.mask = h.layers.mask & ~1 | DRAWN;
  }, dispose() { m.geometry = own; both?.dispose(); both = null; } };
}

// ------------------------------------------------------------------ on the body
export function armory(you, { bare = false } = {}) { // bare: without what a blade rests in (the copy from the mirror never puts it away)
  let key, main, other, holder, twin, closed, pairs = [], last = null, tuck = 1, fresh = true, type = 'sword', off = '';
  const rootQ = new T.Quaternion(), boneQ = new T.Quaternion(), q = new T.Quaternion(), M = new T.Matrix4();
  const x = V(), y = V(), z = V(), p = V(), n = V(), at = V(), side = V(), was = V(), speed = V(), old = V();
  const cut = { r: { roll: 0, dir: V(), k: 0 }, l: { roll: 0, dir: V(), k: 0 } }; // how each blade is turned about its grip, and where it pointed
  const arms = { l: { bone: null, q: new T.Quaternion() }, r: { bone: null, q: new T.Quaternion() } };
  const sway = { a: 0, va: 0, b: 0, vb: 0 };

  function hang(m, bone, scale) { if (m.parent !== bone) bone.add(m); m.scale.setScalar(max(.001, scale)); m.visible = !you.before && !you.full && scale > .02; }
  // m gets the axes: Y exactly along `length`, Z as near as it can to `face`. Both in the axes of the parent bone
  function axes(m, length, face) {
    y.copy(length).normalize(); z.copy(face).addScaledVector(y, -y.dot(face)); if (z.lengthSq() < 1e-6) z.set(y.y, -y.x, .1).addScaledVector(y, -y.dot(z)); z.normalize(); x.crossVectors(y, z);
    m.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z));
  }
  const local = (v, bone) => v.applyQuaternion(q.copy(boneQ.setFromRotationMatrix(M.extractRotation(bone.matrixWorld))).invert().multiply(rootQ)); // a direction of the whole body in the axes of a bone
  const seen = (v, bone) => v.applyQuaternion(q.copy(rootQ).invert().multiply(boneQ.setFromRotationMatrix(M.extractRotation(bone.matrixWorld)))); // and back

  // how fast a blade sweeps, radians a second; `old` becomes the way it goes, in the axes of the body
  function speedOf(C, side, bone, dt) {
    const w = old.copy(side).applyQuaternion(rootQ), was = C.dir; if (!C.k) { was.copy(w); C.k = 1; return 0; }
    const x = w.x - was.x, y = w.y - was.y, z = w.z - was.z; was.copy(w); if (!(dt > 0)) return 0; old.set(x, y, z).applyQuaternion(q.copy(rootQ).invert()); old.addScaledVector(side, -side.dot(old)); const v = old.length() / dt; if (v > 1e-6) old.normalize(); return v;
  }

  // ---------- in the hand: the grip in the fist, the edge where the cut goes
  function wield(m, s, fight, dt, first) {
    const bone = you.bones['hand_' + s], sign = s === 'r' ? 1 : -1, f = p.copy(FIST), g = n.copy(GRIP); f.x *= sign; g.x *= sign;
    const push = -(AT[type] || 0) * HAND[type]; // ARMS: where the right fist sits on the shaft
    hang(m, bone, HAND[type]); m.position.copy(f).addScaledVector(g, push);
    const C = cut[s], free = !!twoHanded(type); let want = null;
    if (first || free) { // the edge, in the axes of the body: with the stroke. Aside for the two cuts, down for the third and in guard
      side.copy(g); seen(side, bone); const A = fight.hero?.action, k = A?.kind === 'swing' ? A.combo : 0; // side: where the blade points
      at.set(0, 1, 0).cross(side).normalize(); // to its left
      const fast = free ? speedOf(C, side, bone, dt) : 0, [l, u] = free ? [0, -1] : edge(off === 'shield' ? 'shield' : type, k); // ARMS: every kind cuts its own way
      if (fast > 5) at.copy(old); // where the blade goes, its edge goes first
      else if (l) { old.crossVectors(side, at); at.multiplyScalar(l).addScaledVector(old, u); } else at.crossVectors(old.set(1, 0, 0), side);
      if (at.lengthSq() < 1e-6) at.set(0, 0, 1); local(at, bone);
      // turn it there about the grip, the short way round
      side.copy(BACKHAND[s]).addScaledVector(g, -g.dot(BACKHAND[s])).normalize(); old.crossVectors(g, side); want = atan2(at.dot(old), at.dot(side)); let d = want - C.roll; d -= 2 * PI * Math.round(d / (2 * PI));
      C.roll += d * (fresh ? 1 : 1 - exp(-dt * (fast > 5 ? 60 : 26)));
    } else { side.copy(BACKHAND[s]).addScaledVector(g, -g.dot(BACKHAND[s])).normalize(); old.crossVectors(g, side); }
    const r = first || free ? C.roll : -cut.r.roll; at.copy(side).multiplyScalar(cos(r)).addScaledVector(old, sin(r)); // the edge
    old.crossVectors(at, g); axes(m, g, old);
  }
  function glove(m, s, scale) { // over the knuckles, spikes on the back of the hand
    const bone = you.bones['hand_' + s]; hang(m, bone, scale); m.position.copy(ALONG[s]).multiplyScalar(.045); axes(m, ALONG[s], BACKHAND[s]);
  }
  // ---------- on the hip: hilt forward, point down and back, moving a little after the step
  function hip(m, sheath, s, fit, scale) {
    const dir = side.set(s * fit.lean, -.80, -.60).normalize(), a = clamp(sway.a, -.3, .42), b = clamp(sway.b, -.03, .16), c = cos(a), e = sin(a), v = dir.y, w = dir.z;
    dir.y = v * c - w * e; dir.z = w * c + v * e; dir.x += s * b; dir.normalize();
    old.set(type === 'katana' ? -s : s, 0, 0); const [X0, Yy, Z] = fit.hip, X = X0 + (s < 0 ? fit.right || 0 : 0), up = (BLADE[type]?.root ?? 0) * scale;
    for (const k of [m, sheath]) if (k) { hang(k, you.bones.hips, scale); k.position.set(s * X, Yy, Z).addScaledVector(dir, -up); axes(k, dir, old); }
  }
  function back(m, fit, scale) { // beside the umbrella and along it, never across: one layer further out, on the side of the right arm
    const pair = !!you.wings && !you.aside; /* PRINCESS WINGS: straight down between the two */ const down = you.aside || pair ? side.set(pair ? 0 : .05, -.998, 0) : side.set(.62, -.785, 0).normalize(), tip = type === 'greatsword' ? 1 : -1; // a sword hilt up, everything else head up
    // a cloak that streams back carries the lower end along
    let lift = 0; for (const k of CLOAK) { const c = you.bones[k]; if (!c) continue; you.bones.chest.worldToLocal(c.getWorldPosition(p)); if (p.y < -.2) lift = max(lift, (-p.z - fit.back + .07) / max(.2, -.13 - p.y)); }
    lift = min(lift, .8); down.z -= lift;
    const mid = you.aside ? at.set(.2, -.06, -fit.back) : pair ? at.set(0, -.10, -fit.back - .035) : at.set(-.03, -.13, -fit.back); mid.z -= lift * .22; down.z -= clamp(sway.a, 0, .3) * .25; down.normalize();
    hang(m, you.bones.chest, scale); y.copy(down).multiplyScalar(tip); m.position.copy(mid).addScaledVector(y, -MIDDLE[type] * scale); old.set(0, 0, -1);
    if (type === 'bow') old.set(-.785, -.62, 0); // flat against the back, the string away from the umbrella
    axes(m, down.multiplyScalar(tip), old);
  }

  // A shield you do not hold hangs upright on the middle of your back, over the umbrella and over what else lies there, and looks backwards.
  function shoulder(m, fit, scale, over) {
    let lift = 0; for (const k of CLOAK) { const c = you.bones[k]; if (!c) continue; you.bones.chest.worldToLocal(c.getWorldPosition(p)); if (p.y < -.2) lift = max(lift, (-p.z - fit.back + .07) / max(.2, -.13 - p.y)); }
    lift = min(lift, .7) + clamp(sway.a, 0, .3) * .3; hang(m, you.bones.chest, scale); m.position.set(0, -.085, -fit.back - over - lift * .1); axes(m, old.set(clamp(sway.b, 0, .1) * .4, 1, lift), n.set(0, 0, -1));
  }
  // In the fight it is strapped to the forearm and the fist is round its grip. It looks where the chest looks, a little more to the front.
  function guard(m, fit, scale) {
    const bone = you.bones.forearm_l, d = ALONG.l; hang(m, bone, scale); you.bones.chest.getWorldQuaternion(boneQ); n.set(0, 0, 1).applyQuaternion(boneQ).applyQuaternion(q.copy(rootQ).invert()); n.y *= .4; n.z = max(n.z, .3) + .35; n.x += .1;
    seen(side.copy(d), bone); const ahead = max(0, side.z - .5); if (ahead) n.set(n.x + ahead * 5, n.y, n.z * (1 - ahead)); n.normalize(); // an arm that points ahead: the shield covers its outside
    local(n, bone); n.addScaledVector(d, -d.dot(n)).normalize(); m.position.copy(d).multiplyScalar(.152).addScaledVector(n, fit.fore + .012);
    local(at.set(0, 1, 0), bone); at.addScaledVector(n, -n.dot(at)); if (at.lengthSq() < .01) at.copy(d).negate(); axes(m, at, n);
  }

  // An arm that hangs would lie in the hilt: it is carried a little wider. After people.js set the bones of this frame, and once for each
  function wider(s, angle) {
    const o = arms[s], bone = you.bones['upperarm_' + s]; if (o.bone === bone && bone.quaternion.equals(o.q)) return; // a still picture: done already
    bone.getWorldQuaternion(boneQ); old.set(0, 0, 1).applyQuaternion(rootQ).applyQuaternion(q.copy(boneQ).invert()); bone.quaternion.multiply(q.setFromAxisAngle(old, angle)); o.bone = bone; o.q.copy(bone.quaternion); bone.updateMatrixWorld(true);
  }
  function sense(dt) { // the hips say how hard somebody walks: the scabbard comes after
    you.bones.hips.getWorldPosition(p); if (fresh || p.distanceToSquared(was) > 4 || dt <= 0) { was.copy(p); if (fresh) sway.a = sway.b = sway.va = sway.vb = 0; speed.set(0, 0, 0); return; }
    n.copy(p).sub(was).divideScalar(dt); was.copy(p); const vy = n.y; old.copy(n).applyQuaternion(q.copy(rootQ).invert()); speed.lerp(old, 1 - exp(-dt * 12)); const h = min(dt, 1 / 30);
    const to = clamp(speed.z * .022, -.05, .2) + clamp(-vy * .05, -.1, .2), out = clamp(abs(speed.x) * .02 + hypot(speed.x, speed.z) * .006, 0, .08);
    for (let i = 0; i < 2; i++) { sway.va += ((to - sway.a) * 90 - sway.va * 9) * h / 2; sway.a += sway.va * h / 2; sway.vb += ((out - sway.b) * 90 - sway.vb * 12) * h / 2; sway.b += sway.vb * h / 2; }
  }

  function make(tint, offTint) {
    dispose(); main = weapon(type, tint); other = off ? weapon(off, offTint) : null;
    holder = bare ? null : type === 'sword' || type === 'katana' || type === 'dual' ? scabbard(type, tint) : ONBACK[type] && type !== 'bow' ? sling(type, tint) : null;
    twin = type === 'dual' && !bare ? scabbard(type, tint) : null; closed = type === 'book' ? shut(tint) : null; fresh = true;
    pairs = [[main, holder], [other, twin]].filter(q => q[1]).map(q => pair(...q));
  }
  function update(fight, options, time) {
    const stats = options.stats || {}, tint = stats.tint || '#45f7ec'; type = stats.family || options.weapon || 'sword';
    off = type === 'dual' || type === 'gauntlets' ? type : stats.shield || options.offhand === 'shield' ? 'shield' : ''; const offTint = off === 'shield' ? stats.shieldTint || tint : tint;
    const k = type + off + tint + offTint; if (k !== key) { make(tint, offTint); key = k; }
    const b = you.bones, fit = FIT[you.who] || FIT.lan, used = !!fight && !(you.hand > .25) && fight.hero?.action?.skill !== 58 /* THUNDER: a hand sign asks for two free hands */, dt = last == null ? 1 / 60 : clamp(time - last, 0, .1); last = time;
    you.root.getWorldQuaternion(rootQ); sense(dt);
    if (!used && !ONBACK[type] && type !== 'gauntlets' && tuck > .01) { wider('l', fit.wide * tuck); if (type === 'dual') wider('r', -fit.wide * tuck); }
    if (holder && holder.parent === main) holder.visible = false;
    const kind = you.motion?.kind, low = !fight && LOW[kind] ? 0 : 1; tuck = fresh ? low : clamp(tuck + (low ? 5 : -9) * dt, 0, 1); const s = tuck * tuck * (3 - 2 * tuck), rest = REST[type] * s;
    if (type === 'gauntlets') { const g = used ? HAND.gauntlets : REST.gauntlets; glove(main, 'r', g); glove(other, 'l', g); }
    else if (used) {
      wield(main, 'r', fight, dt, true);
      if (type === 'bow') { // the wrist places the riser, upright; the string stays behind it as the elbow opens
        main.quaternion.copy(q.setFromRotationMatrix(M.extractRotation(b.hand_r.matrixWorld)).invert()).multiply(rootQ); main.rotateZ(.18 + .07 * sin(time * 3)); main.position.copy(FIST);
      }
      if (type === 'book') { hang(main, b.chest, .87); main.position.set(off === 'shield' ? .68 : .58, (off === 'shield' ? .24 : .08) + .052 * sin(time * 4), .33); main.rotation.set(.53, .41, .11); }
      if (off === 'dual') wield(other, 'l', fight, dt, false);
    } else if (ONBACK[type]) back(main, fit, rest);
    else if (type === 'book') { main.visible = false; if (main.parent !== b.hips) b.hips.add(main); }
    else { hip(main, null, 1, fit, rest); if (off === 'dual') hip(other, null, -1, fit, rest); }
    // what it rests in stays where it is: an empty scabbard on the hip while you fight, a band round what lies on the back
    if (holder && (type === 'sword' || type === 'katana' || type === 'dual')) { hip(holder, null, 1, fit, rest); if (twin) hip(twin, null, -1, fit, rest); }
    else if (holder) { if (holder.parent !== main) main.add(holder); holder.visible = !used; }
    if (closed) { hang(closed, b.hips, used ? 0 : rest); const [X, Yy] = fit.hip; closed.position.set(X + .005, Yy - .11, .03); axes(closed, side.set(fit.lean * -.6, 1, clamp(sway.a, -.3, .4) * .5), old.set(1, 0, 0)); }
    if (off === 'shield') { if (used && (!BOTH[type] || fight.hero?.action?.skill === 50)) guard(other, fit, .84); else shoulder(other, fit, .74 * (used ? 1 : s), (ONBACK[type] && !used ? .045 : -.018 - (fit.flat || 0)) + (you.wings ? .06 : 0)); if (fight?.hero?.thrown && fight.stats?.who !== 'bo') other.visible = false; /* SPELLS-TWO: it is on its way */ }
    // The final three-sided loft of the bow is its resting string. In combat a ribbon pulls back to the fingers.
    if (type === 'bow') main.geometry.setDrawRange(0, main.geometry.attributes.position.count - (used ? 18 : 0));
    main.userData.twin = off === 'dual' && used ? other : null; main.userData.cuts = cutting(fight?.hero?.action?.combo); // ARMS: the second blade, and which of the two cuts now (1 right, 2 left, 3 both): for the trails
    you.load = !used && ONBACK[type] || off === 'shield' && other.parent === b.chest || you.wings?.open < .5 ? { back: fit.back - .035, low: -.52, wide: .3 } : null; // WORN: a cloak lies flat under it
    for (const q of pairs) q.set(!fight);
    you.fights = used; fresh = false; main.updateWorldMatrix(true, false);
    return main;
  }
  function dispose() { for (const q of pairs.splice(0)) q.dispose(); holder?.removeFromParent(); for (const m of [main, other, holder, twin, closed]) if (m) disposeMesh(m); main = other = holder = twin = closed = key = null; you.load = null; you.fights = false; }
  return { update, dispose };
}
