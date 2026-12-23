// WOLKENTUIN, the home world: the great lion turtle under all the isles (assets/homeshell.pack, art/sky/homeshell.py). A bowl of great plates deep
// below you, its rim far out, and beyond that a head that looks round and blinks, four paws that paddle very slowly, and a tail.
//   const H = await createHomeShell({ T, look, pieces, at }) -> { group, face, update(dt, t, me), look(turn, nod, seconds), close(s), gaze, rise(k), dispose }
// at: 1 = it is there, 0 = it comes up out of the clouds. T: createTurtles (turtles.js), for its paint. It carries the isles as they are: nothing of it can be stood on or bumped into, and all of it lies
// deeper than the height where you are lost (-30) as far as you can fall. Three calls: the shell, one bending body, the eyes; and one for the rock under each of the LANDS that is there.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

const S = 8, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = u => u * u * (3 - 2 * u), ramp = (a, b, x) => soft(clamp((x - a) / (b - a)));
// the middle in the world, the way it looks (0 = +x), half its length and width: the same numbers as in homeshell.py
export const PLACE = { x: -5, y: 0, z: 22, yaw: -Math.PI / 2 + 0.1, hl: 298, hw: 268 }, WIDE = 24, FACE = 372; // WIDE: metres in one of the shell; FACE: how far out its face is
const EYE = [37.35, 10.85, 5.35], BACK = 1.05; // where the eyes are on the head, in metres of size 1; how far it can turn its face to you
export const NECK = { x: 292, y: -58, z: 0, k: 3.1, bend: 17, lift: 0.36 }; // where the neck comes out, the size of the head, and where it bends
export const LEGS = [[206, -66, 236, -0.98, 0.32, 3.7, 1], [206, -66, -236, 0.98, 0.32, 3.7, -1], [-216, -63, 229, -2.2, 0.28, 3.2, 1], [-216, -63, -229, 2.2, 0.28, 3.2, -1]]; // shoulder, yaw, roll, size, side
const TAIL = [-292, -54, 0, 3.9];
export const LANDS = { hs_west: ['woods', 'range', 'vale'], hs_south: ['fields', 'coast'], hs_east: ['ruins', 'wilds'] }; // rock that only stands there when one of these areas is in the world (look.land)

// the seconds of a very slow stroke; the back paws come after the front ones, each paw a little later than its arm
export function stroke(t, back, s) { const a = t * 0.34 + (back ? 2.1 : 0), b = Math.sin(a), c = Math.sin(a - 0.9); return { yaw: s * (0.27 * b + 0.04), roll: 0.16 * Math.sin(a + 1.5), px: s * 0.2 * c, py: s * (0.24 * c - 0.1), pz: -0.42 + 0.24 * Math.sin(a + 0.7) }; }
// which way its face goes to see somebody there: they are always behind it, so it looks over the shoulder on their side
export function glance(me, p = PLACE) { const dx = me.x - p.x, dz = me.z - p.z, c = Math.cos(p.yaw), s = Math.sin(p.yaw), x = dx * c - dz * s - NECK.x, z = dx * s + dz * c, a = Math.atan2(-z, x); return clamp(a, -BACK, BACK); }

// one bending body out of the loose parts: every point hangs on one or two bones, so nowhere a seam shows
function body(pieces, kind, bones) {
  const pos = [], nor = [], uv = [], col = [], si = [], sw = [], idx = [], v = new THREE.Vector3(), n = new THREE.Matrix3();
  const add = (name, bone, flip = 1, joint = null) => { const g = pieces.parts(name).find(p => p.name === kind)?.geometry; if (!g) return; const A = g.attributes, m = new THREE.Matrix4().copy(bones[bone].matrixWorld); n.getNormalMatrix(m); const o = pos.length / 3;
    for (let i = 0; i < A.position.count; i++) { const x = A.position.getX(i), [b2, w] = joint ? joint(x * S) : [bone, 0]; v.fromBufferAttribute(A.position, i); v.z *= flip; v.multiplyScalar(S).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, i); v.z *= flip; v.applyMatrix3(n).normalize(); nor.push(v.x, v.y, v.z); uv.push(A.uv.getX(i), A.uv.getY(i)); col.push(A.color.getX(i), A.color.getY(i), A.color.getZ(i)); si.push(bone, b2, 0, 0); sw.push(1 - w, w, 0, 0); }
    const I = g.index; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i) + o, b = I.getX(i + 1) + o, c = I.getX(i + 2) + o; if (flip > 0) idx.push(a, b, c); else idx.push(a, c, b); } };
  const done = () => { const g = new THREE.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); f('position', pos, 3); f('normal', nor, 3); f('uv', uv, 2); f('color', col, 3); f('skinWeight', sw, 4); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(si), 4)); g.setIndex(idx); return g; };
  return { add, done };
}

export async function createHomeShell({ T, look, pieces, at = 0 }) {
  await pieces.add('homeshell', {}, false); if (!pieces.has('hs_shell')) throw new Error('homeshell: empty');
  const group = new THREE.Group(); group.name = 'homeshell'; group.position.set(PLACE.x, PLACE.y, PLACE.z); group.rotation.y = PLACE.yaw;
  const hazeOf = { id: 'home', value: { value: new THREE.Vector4(60, 900, -21, -88) } }, M = Object.fromEntries(['shell', 'skin', 'eye'].map(k => [k, T.haze(T.M[k], hazeOf)]));
  const shell = new THREE.Mesh(pieces.parts('hs_shell')[0].geometry, M.shell); shell.scale.setScalar(WIDE); shell.name = 'shell'; group.add(shell);
  const here = new Set((look.land?.areas || []).map(a => a.key)); for (const k in LANDS) if (pieces.has(k) && LANDS[k].some(a => here.has(a))) { const m = new THREE.Mesh(pieces.parts(k)[0].geometry, M.shell); m.name = k; shell.add(m); }

  // the bones: 0 the shell, 1 neck, 2 head, 3-4 lids, 5-8 arms, 9-12 paws, 13-14 tail
  const bones = Array.from({ length: 15 }, () => { const b = new THREE.Bone(); b.rotation.order = 'YZX'; return b; }), [root, neck, head, l1, l2] = bones, lids = [l1, l2], arms = bones.slice(5, 9), paws = bones.slice(9, 13), [ta, tb] = bones.slice(13);
  root.add(neck, ...arms, ta); neck.add(head); head.add(l1, l2); ta.add(tb); neck.position.set(NECK.x, NECK.y, NECK.z); neck.scale.setScalar(NECK.k); head.position.set(NECK.bend, 3, 0); lids.forEach((l, i) => l.position.set(EYE[0] - NECK.bend, EYE[1] - 3, (i ? -1 : 1) * EYE[2]));
  arms.forEach((a, i) => { const [x, y, z, yw, rl, k] = LEGS[i]; a.position.set(x, y, z); a.rotation.set(0, yw, rl); a.scale.setScalar(k); a.add(paws[i]); paws[i].position.set(25, -1.5, 0); }); ta.position.set(TAIL[0], TAIL[1], TAIL[2]); ta.scale.setScalar(TAIL[3]); tb.position.set(-21, -0.6, 0); root.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(bones), rest = () => new Promise(r => setTimeout(r)), one = async (kind, mat, l) => { const b = body(pieces, kind, bones); for (const q of l) { b.add(...q); await rest(); } /* a part at a time, so that no picture waits for all of it */ const m = new THREE.SkinnedMesh(b.done(), mat); m.name = kind; m.bind(skel, new THREE.Matrix4()); m.frustumCulled = false; group.add(m); return m; }; group.add(root);
  const skin = await one('skin', M.skin, [['hs_head', 1, 1, x => [2, ramp(5, 21, x)]], ['hs_lid', 3], ['hs_lid', 4], ...LEGS.flatMap((l, i) => [['hs_arm', 5 + i, l[6], x => [9 + i, ramp(18, 28, x) * 0.8]], ['hs_paw', 9 + i, l[6]]]), ['hs_tail_a', 13], ['hs_tail_b', 14]]);
  const eyes = await one('eye', M.eye, [['hs_head', 1, 1, () => [2, 1]]]);

  let up = at ? 1 : 0, sunk = 0, until = 5, from = [0, 0], to = [0, 0], turn = 1, long = 3, blink = 2.5, shut = 0, gone = false; const gaze = [0, 0];
  const pose = t => {
    LEGS.forEach(([, , , yw, rl, , s], i) => { const q = stroke(t, i > 1, s); arms[i].rotation.set(0, yw + q.yaw, rl + q.roll); paws[i].rotation.set(q.px, q.py, q.pz); });
    ta.rotation.set(0, 0.18 * Math.sin(t * 0.29), -0.24 + 0.08 * Math.sin(t * 0.23)); tb.rotation.set(0, 0.32 * Math.sin(t * 0.29 - 0.9), -0.1 + 0.12 * Math.sin(t * 0.23 - 0.8));
    neck.rotation.set(0.02 * Math.sin(t * 0.19), gaze[0] * 0.36, NECK.lift + gaze[1] * 0.4 + 0.02 * Math.sin(t * 0.34 + 0.8)); head.rotation.set(gaze[0] * 0.1, gaze[0] * 0.64, gaze[1] * 0.6 - NECK.lift * 0.9);
    const breath = Math.sin(t * 0.42); shell.position.y = root.position.y = 0.35 * breath; root.position.x = 1.2 * Math.sin(t * 0.34 + 1);
  }; pose(0);
  const api = { group, shell, skin, eyes, bones, place: PLACE, face: { x: PLACE.x + Math.cos(PLACE.yaw) * FACE, y: -6, z: PLACE.z - Math.sin(PLACE.yaw) * FACE }, get up() { return up; }, get gaze() { return [...gaze]; }, rise(k) { up = k; }, close(s = 2) { shut = Math.max(shut, s); },
    look(a, b, s = 4) { from = [...gaze]; to = [clamp(a, -BACK, BACK), clamp(b, -0.2, 0.25)]; turn = 0; long = s; until = 9 + s; },
    update(dt, t, me) {
      if (up < 1) up = Math.min(1, up + dt / 9); const k0 = soft(up); if (k0 !== sunk) look.sink?.(sunk = k0); group.position.y = PLACE.y - 90 * (1 - up) ** 3; const f = look.U?.fogN?.value; if (f) { hazeOf.value.value.x = f.x * 2; hazeOf.value.value.y = f.y * 2.1; }
      if ((until -= dt) < 0) api.look(me && Math.random() < 0.6 ? glance(me) * (0.8 + 0.2 * Math.random()) : (Math.random() - 0.5) * 1.1, (Math.random() - 0.4) * 0.22, 4 + Math.random() * 2.5); // now and then at you, over its shoulder
      if (turn < 1) { turn = Math.min(1, turn + dt / long); const k = soft(turn); gaze[0] = mix(from[0], to[0], k); gaze[1] = mix(from[1], to[1], k); } pose(t);
      if ((blink -= dt) < -0.6) blink = 3.5 + Math.random() * 6; shut = Math.max(0, shut - dt); const c = blink < 0 ? Math.sin(Math.PI * clamp(-blink / 0.6)) : 0, k = Math.max(c, clamp(shut * 2)); for (const l of lids) l.rotation.z = mix(0.62, 0, k);
    },
    dispose() { if (gone) return; gone = true; look.sink?.(0); skin.geometry.dispose(); eyes.geometry.dispose(); skel.dispose(); group.removeFromParent(); } };
  return api;
}
