// The fox of mist (spell 45). One body, one draw: rank I a kit with small wings, II a fox, III large with two tails,
// IV great with three. Built here from rings, no download. It faces +z; at scale 1 its shoulder is .56 m high.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { createSkin } from './view_spell_3_rim.js';

const { sin, cos, PI, min, max, exp, abs, hypot } = Math, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const SIZE = [0, .74, .95, 1.2, 1.46], TAILS = [0, 1, 1, 2, 3];
// name: parent, place in the body
const BONES = [['hips', -1, [0, .47, -.24]], ['chest', 0, [0, .49, .06]], ['neck', 1, [0, .56, .2]], ['head', 2, [0, .72, .36]],
  ...['fl', 'fr'].flatMap((n, i) => [[n, 1, [i ? -.085 : .085, .42, .15]], [n + '2', n, [i ? -.09 : .09, .2, .13]]]),
  ...['hl', 'hr'].flatMap((n, i) => [[n, 0, [i ? -.09 : .09, .42, -.25]], [n + '2', n, [i ? -.1 : .1, .21, -.32]]]),
  ...[0, 1, 2].flatMap(k => [['t' + k, 0, [0, .53, -.36]], ['t' + k + 'b', 't' + k, [0, .56, -.6]], ['t' + k + 'c', 't' + k + 'b', [0, .6, -.88]]]),
  ['wl', 1, [.07, .6, .02]], ['wr', 1, [-.07, .6, .02]]];
const INDEX = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
const DEEP = [.10, .09, .32], BODY = [.23, .25, .66], PALE = [.62, .74, 1], WHITE = [.93, .97, 1], PAW = [.07, .05, .22];

function build() {
  const pos = [], tone = [], bone = [], weight = [], idx = [];
  // rings along a line: [centre, half width, half height, colour, glow, bone, (second bone, its share)]
  function loft(rings, sides = 8, up = [0, 1, 0]) {
    const at = pos.length / 3, U = new T.Vector3(...up), d = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3(), P = rings.map(r => new T.Vector3(...r[0]));
    rings.forEach(([, w, h, c, g, a, b = a, k = 0], i) => {
      d.copy(P[min(i + 1, P.length - 1)]).sub(P[max(0, i - 1)]).normalize(); x.crossVectors(U, d).normalize(); y.crossVectors(d, x);
      for (let j = 0; j < sides; j++) {
        const t = j / sides * TAU, s = sin(t), q = cos(t), belly = q < -.3 && c === BODY ? .35 : 0;
        pos.push(P[i].x + x.x * s * w + y.x * q * h, P[i].y + x.y * s * w + y.y * q * h, P[i].z + x.z * s * w + y.z * q * h);
        tone.push(c[0] + (PALE[0] - c[0]) * belly, c[1] + (PALE[1] - c[1]) * belly, c[2] + (PALE[2] - c[2]) * belly, g);
        bone.push(INDEX[a], INDEX[b], 0, 0); weight.push(1 - k, k, 0, 0);
      }
    });
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) { const a = at + i * sides + j, b = at + i * sides + (j + 1) % sides; idx.push(a, b, a + sides, b, b + sides, a + sides); }
  }
  // body: a deep chest, a narrow waist
  loft([[[0, .5, -.42], .01, .01, BODY, 0, 'hips'], [[0, .49, -.37], .085, .095, BODY, 0, 'hips'], [[0, .475, -.26], .115, .125, BODY, 0, 'hips'], [[0, .48, -.1], .09, .1, BODY, 0, 'hips', 'chest', .5],
    [[0, .475, .05], .115, .135, BODY, 0, 'chest'], [[0, .5, .17], .11, .14, BODY, 0, 'chest'], [[0, .58, .25], .08, .105, PALE, 0, 'neck'], [[0, .67, .31], .07, .08, PALE, .1, 'neck', 'head', .5], [[0, .71, .35], .05, .05, BODY, 0, 'head']], 10);
  // head: a wide brow with cheeks, a long narrow snout
  loft([[[0, .725, .27], .02, .02, BODY, 0, 'head'], [[0, .735, .31], .098, .08, BODY, 0, 'head'], [[0, .725, .37], .115, .088, BODY, 0, 'head'], [[0, .705, .43], .085, .066, BODY, 0, 'head'], [[0, .682, .485], .043, .038, PALE, 0, 'head'],
    [[0, .672, .55], .03, .027, PALE, .1, 'head'], [[0, .67, .59], .018, .017, PAW, 0, 'head'], [[0, .67, .6], .001, .001, PAW, 0, 'head']], 10);
  for (const s of [1, -1]) { // ears, cheeks of fur, eyes that shine
    loft([[[s * .062, .78, .33], .048, .022, BODY, 0, 'head'], [[s * .078, .85, .325], .037, .017, DEEP, 0, 'head'], [[s * .094, .935, .312], .013, .008, PALE, .5, 'head'], [[s * .098, .96, .308], .001, .001, WHITE, .8, 'head']], 6, [0, 0, 1]);
    loft([[[s * .085, .715, .36], .03, .045, PALE, .1, 'head'], [[s * .135, .685, .32], .018, .03, PALE, .2, 'head'], [[s * .17, .655, .285], .001, .001, WHITE, .5, 'head']], 6);
    loft([[[s * .038, .727, .437], .001, .001, WHITE, 2, 'head'], [[s * .06, .738, .431], .013, .016, WHITE, 2, 'head'], [[s * .088, .752, .405], .001, .001, WHITE, 2, 'head']], 6);
  }
  for (const [n, s, z] of [['fl', 1, 0], ['fr', -1, 0], ['hl', 1, 1], ['hr', -1, 1]]) { // legs: a thigh behind, straight in front
    const x = s * (z ? .095 : .088), Z = z ? -.25 : .15, bend = z ? -.075 : -.01;
    loft([[[x * .8, .5, Z], .035, .05, BODY, 0, n], [[x, .42, Z], z ? .058 : .046, z ? .1 : .062, BODY, 0, n], [[x, .31, Z + (z ? .015 : 0)], z ? .042 : .034, z ? .062 : .042, BODY, 0, n],
      [[x, .2, Z + bend], .023, .029, DEEP, 0, n, n + '2', .5], [[x, .09, Z + bend * .5], .021, .024, PAW, 0, n + '2'], [[x, .035, Z + .015 + bend * .4], .031, .03, PAW, 0, n + '2'], [[x, .022, Z + .06 + bend * .4], .026, .02, PAW, .15, n + '2'], [[x, .02, Z + .08 + bend * .4], .001, .001, PAW, 0, n + '2']], 7, [0, 0, 1]);
  }
  for (const k of [0, 1, 2]) { // a tail like a brush: thin at the root, full, and a white point of light
    const a = 't' + k, b = a + 'b', c = a + 'c';
    loft([[[0, .52, -.33], .03, .03, BODY, 0, a], [[0, .545, -.45], .06, .06, BODY, 0, a], [[0, .56, -.6], .1, .1, BODY, 0, a, b, .5], [[0, .58, -.75], .128, .124, BODY, 0, b], [[0, .605, -.89], .118, .112, PALE, .15, b, c, .5], [[0, .635, -1.01], .078, .074, PALE, .4, c], [[0, .665, -1.12], .03, .03, WHITE, .7, c], [[0, .68, -1.18], .001, .001, WHITE, 1, c]], 9);
  }
  for (const [n, s] of [['wl', 1], ['wr', -1]]) for (let i = 0; i < 4; i++) { // wings of mist: four long feathers
    const a = .35 + i * .42, l = .5 - i * .075, X = v => s * (.07 + sin(a) * l * v * .8), Y = v => .6 + cos(a) * l * v, Zz = v => .02 - v * (.1 + i * .06);
    loft([[[X(0), Y(0), Zz(0)], .012, .01, PALE, .3, n], [[X(.35), Y(.35), Zz(.35)], .05, .009, PALE, .45, n], [[X(.75), Y(.75), Zz(.75)], .042, .007, PALE, .6, n], [[X(1), Y(1), Zz(1)], .001, .001, WHITE, .9, n]], 5, [0, .2, 1]);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('tone', new T.Float32BufferAttribute(tone, 4));
  g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(bone), 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(weight, 4)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function createFox(scene) {
  const skin = createSkin(scene, 'spell-fox'), geometry = build(), body = new T.SkinnedMesh(geometry, undefined), root = new T.Object3D(), B = {};
  const bones = BONES.map(([n]) => (B[n] = new T.Bone())), world = BONES.map(b => new T.Vector3(...b[2]));
  BONES.forEach(([n, p, at], i) => { const j = p === -1 ? -1 : typeof p === 'string' ? INDEX[p] : p; if (j < 0) root.add(B[n]); else bones[j].add(B[n]); B[n].position.set(...at); if (j >= 0) B[n].position.sub(world[j]); B[n].userData.rest = B[n].position.clone(); });
  root.updateMatrixWorld(true); const skeleton = new T.Skeleton(bones); body.bindMode = T.DetachedBindMode; body.bind(skeleton, new T.Matrix4()); body.visible = false;
  skin.on(body); const U = skin.u; U.own.value = 1; U.mist.value = 1; U.power.value = 1.9; U.push.value = 0; U.core.value.setRGB(.07, .06, .24); U.edge.value.setRGB(.42, .5, 1); skin.mesh.material.depthWrite = true; skin.mesh.renderOrder = 3;
  let phase = 0, speed = 0, px = 0, pz = 0, turned = 0, yaw = 0, fresh = true;
  // q: where, which way, rank · born, act: seconds since it came, since its last jump · in: 0..1 how much of it is there · dark: only its shape
  function pose({ x, y, z, yaw: want, rank = 2, born = 9, act = 9, here = 1, dark = 0, prey = null, time = 0 }, dt) {
    const size = SIZE[rank], tails = TAILS[rank], kit = rank === 1;
    if (fresh) { yaw = want; px = x; pz = z; speed = 0; fresh = false; }
    const go = hypot(x - px, z - pz) / max(1e-3, dt); px = x; pz = z; speed += (min(go, 9) - speed) * (1 - exp(-dt * 12));
    const d = Math.atan2(sin(want - yaw), cos(want - yaw)); yaw += d * (1 - exp(-dt * 14)); turned += (clamp(d, -1, 1) - turned) * (1 - exp(-dt * 8));
    const run = clamp(speed / 3), trot = clamp(speed / .6), leap = act < .42 ? sin(PI * clamp(act / .42)) : 0; phase += dt * (4 + speed * 2.6 / size);
    const breath = sin(time * 2.6), step = smooth((born - .05) / .5), arrive = 1 - step; // it steps out of the light: low, then up
    root.position.set(x, y + size * (abs(sin(phase)) * .045 * run + leap * .34 - arrive * .12) + (kit ? .05 + .035 * sin(time * 5) : 0), z); root.rotation.set(-leap * .1 * cos(act / .42 * PI) * 4, yaw, -turned * .12, 'YXZ'); root.scale.setScalar(size);
    B.hips.rotation.set(run * .1 * sin(phase), 0, 0); B.chest.rotation.set(-run * .16 * sin(phase) + .03 * breath + arrive * .3 - leap * .3, turned * .15, 0);
    B.neck.rotation.set(-.12 + .25 * run + .12 * run * sin(phase) + .4 * arrive, turned * .3 + .12 * sin(time * .9) * (1 - trot), 0);
    B.head.rotation.set(.14 - .1 * run + .05 * breath - .3 * leap, turned * .35 + .22 * sin(time * 1.3 + 1) * (1 - trot), .1 * sin(time * .7) * (1 - trot)); B.head.scale.setScalar(kit ? 1.28 : 1);
    const legs = [['fl', 0], ['fr', .5 + run * .38], ['hl', .5 + run * .2], ['hr', run * .58]];
    for (const [n, o] of legs) { const t = phase + o * TAU, back = n[0] === 'h', sw = sin(t) * (.34 * trot + .5 * run), up = max(0, cos(t)) * (.5 * trot + .5 * run);
      B[n].rotation.set(leap ? (back ? .95 : -1.1) * leap + sw * (1 - leap) : sw + arrive * (back ? .5 : -.7), 0, 0); B[n + '2'].rotation.set(leap ? (back ? .2 : .5) * leap + up * (1 - leap) : up + arrive * (back ? -.4 : .6), 0, 0); }
    for (let k = 0; k < 3; k++) { const on = k < tails ? 1 : 1e-3, fan = tails === 1 ? 0 : tails === 2 ? (k ? -.42 : .42) : [0, .62, -.62][k], w = time * 2.4 + k * 1.9; B['t' + k].scale.setScalar(on * (tails > 1 ? .96 : 1));
      B['t' + k].rotation.set(.5 - run * .5 - (tails === 3 && !k ? -.25 : 0) + .07 * sin(w) - leap * .3, fan * (1 - run * .35) + .2 * sin(w * .8) - turned * .4, 0); B['t' + k + 'b'].rotation.set(.34 - run * .3 + .1 * sin(w - .7), fan * .3 + .24 * sin(w * .8 - .8), 0); B['t' + k + 'c'].rotation.set(-.3 + .14 * sin(w - 1.5), .3 * sin(w * .8 - 1.7), 0); }
    for (const [n, s] of [['wl', 1], ['wr', -1]]) { B[n].scale.setScalar(kit ? 1 : 1e-3); B[n].rotation.set(0, 0, -s * (.25 + .42 * sin(time * 15))); }
    root.updateMatrixWorld(true); skin.follow(); skin.mesh.visible = here > .01;
    U.base.value = y; U.tall.value = size; U.time.value = time; U.fill.value = here >= 1 ? 3 : here * 1.25; U.soft.value = here >= 1 ? .1 : .22; U.cover.value = .9; U.strength.value = 1.15 * (1 - dark * .55); U.line.value = here < 1 && here > 0 ? .9 : 0;
    U.core.value.setRGB(.07 * (1 - dark), .06 * (1 - dark), .24 * (1 - dark * .8)); U.own.value = 1; U.mist.value = 1 - leap * .5;
  }
  const tip = new T.Vector3();
  return { pose, hide() { skin.mesh.visible = false; fresh = true; }, get shown() { return skin.mesh.visible; }, tail: k => tip.set(0, .07, -.26).applyMatrix4(B['t' + k + 'c'].matrixWorld), head: () => tip.set(0, 0, .2).applyMatrix4(B.head.matrixWorld),
    dispose() { skin.on(null); skin.dispose(); geometry.dispose(); skeleton.dispose(); } };
}
