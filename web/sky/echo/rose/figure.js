// WOLKENTUIN, the Hundred-Year Night, a part: HER FIGURE, and the small still pieces of the quest. Owner: the model session.
//   create(K) -> { root (THREE.Group, not in the scene yet), h, r, beast, play(name, { once, then, at }), phase(1 | 2 | 3), sit(k 0..1), fade(k), lookAt(x, y, z), update(dt), dispose(), ready }
//   play: idle, walk, stab, sweep, walls (threads go up), clock (both needles are hands), unravel, hurt, fall (on her knees, stays), stoop (bends right down to you and looks), tread (two heavy, uneven steps with a stop after each, again and again), kneel, chair, sit     { once }: back to idle by itself at the end of one that would hold on
//   phase 3: the dull gold thread round her arms and neck shines too     sit(k): from her knees (0) on to the chair behind her (1); its middle is CHAIR.back metres behind her root, CHAIR.size times the chair of a person
//   beast: her body of ../beasts.js, for who drives her with clips of his own. Her shape: art/sky/forge/uninvited.py, her movements: ../beasts/uninvited.js
//   piece(K, 'chair' | 'lady' | 'clock13' | 'spool' | 'hat', { size = 1 }) -> Promise of { root (THREE.Group), h, dispose() }     each one stroke, `lady` two: she sits on the chair, breathes and looks about
//     chair: seat .46 m, a card without a name on its back     clock13: 1 m across, its middle at y .5, the dial looks to +z; also hands(hour, minute): 0..13, 0..65     spool: .5 m high     hat: her party hat alone, .17 m high, its rim round 0, its point up
//     lady: { hat: false, ball: false, seat: false } = without her hat, without the thread in her lap, without the chair; also hat(on), ball(on) and pose({ bone: [rx, ry, rz] }, { still }) in radians, {} = her own quiet again
//       her bones: chest, head, pl1 pl2 (arm and forearm with the hand, at +x), pr1 pr2, hl1.. hr3
import { BY_ID } from '../rules/species.js';
import { createSkin, shapeOf } from '../beasts/_skin.js';
import { Frame } from '../beasts/_move.js';
import { readPack } from '../beasts.js';
import { bytes, once as put } from '../../fetch.js';

export const TALL = 8.4, CHAIR = { size: 6.3, back: 2.0 };
// two poses for her and the loose hat between her hands: lady.pose(HOLD.lap.pose), hat.root.position.set(...HOLD.lap.hat) when the hat hangs on lady.root
export const HOLD = { lap: { pose: { head: [.30, 0, 0], pl1: [-.25, 0, .1], pr1: [-.25, 0, -.1], pl2: [-.1, .24, 0], pr2: [-.1, -.24, 0] }, hat: [0, .725, .335] },
  give: { pose: { head: [.10, 0, 0], chest: [.20, 0, 0], pl1: [-1.2, 0, .1], pr1: [-1.2, 0, -.1], pl2: [.7, .22, 0], pr2: [.7, -.22, 0] }, hat: [0, .845, .515] } };
// her heavy walk: play('tread') and put her TREAD.at(seconds since) metres further. TREAD.feet: when a foot comes down, for the sound; TREAD.secs, TREAD.far: one round of two steps
const surge = (t, a, b) => { const k = min(1, max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export const TREAD = { secs: 3.4, far: 3.0, feet: [1.1, 2.6], at(t) { const n = Math.floor(max(0, t) / 3.4), s = max(0, t) - n * 3.4; return n * 3 + 1.9 * surge(s, .4, 1.12) + 1.1 * surge(s, 1.85, 2.62); } };
const { sin, cos, PI, min, max } = Math, here = p => new URL(p, import.meta.url).href, WORD = { stab: 'attack', hurt: 'hit', sit: 'chair' }, SITS = 4.4;

export function create(K) {
  const { THREE } = K, root = new THREE.Group(); root.name = 'uninvited'; let b = null, gone = false, k3 = 0, sat = 0, last = ['idle', {}], veil = 1, seen = null, beasts = null; const eye = new THREE.Vector3();
  const ready = (async () => {
    for (let i = 0; i < 200 && !gone && !(beasts = K.X.parts?.beasts); i++) await K.nap(.1); if (gone || !beasts) return false;
    BY_ID.uninvited ||= { ...BY_ID.bambas, id: 'uninvited', name: ['The Uninvited', '不速之客'], stages: [{ size: TALL, r: 1.6 }, { size: TALL, r: 1.6 }] }; // until her line stands in rules/giants.js
    await beasts.load('uninvited'); if (gone) return false; b = beasts.make('uninvited', 1); b.scale(1 / b.tall); b.place(0, 0, 0, 0); b.fade(veil); root.add(b.root); go(...last); return true;
  })().catch(e => { console.warn('sky: the uninvited', e?.message); return false; });
  function go(name, { once = false, then = null, at = null } = {}) {
    last = [name, { once, then, at }]; sat = 0; if (!b) return; if (name === 'idle') { b.walk(0); b.stop(); then?.(); return; } if (name === 'walk') { b.stop(); b.walk(1.5); return; }
    b.walk(0); b.do(WORD[name] ?? name, { at, then: () => { if (once && !gone) b?.stop(); then?.(); } });
  }
  return { root, h: TALL, r: 1.6, ready, get beast() { return b; }, play: go, phase(n) { k3 = n === 3 ? 1 : 0; }, fade(k) { veil = k; b?.fade(k); }, lookAt(x, y, z) { seen = x === null || x === undefined ? null : [x, y, z]; if (!seen) b?.lookAt(null); },
    sit(k) { sat = min(1, max(0, k)); if (b && b.what !== 'chair') { b.walk(0); b.do('chair'); } },
    update(dt) { if (!b) return; if (seen) { root.updateWorldMatrix(true, false); eye.set(...seen); root.worldToLocal(eye); b.lookAt(eye.x, eye.y, eye.z); } // she stands inside root: what she looks at is told in its own measure
      if (b.what === 'tread') { const t = b.time % TREAD.secs, v = (TREAD.at(t + .02) - TREAD.at(t)) / .02, foot = t < 1.5 ? .16 : .66; if (v > .05 && !(b.speed > .05) && b.body) b.body.move.phase = foot; b.walk(v > .05 ? v : 0); }
      b.gl += (k3 * .9 + sat * .6 - b.gl) * min(1, dt * 1.6); if (sat && b.what === 'chair') { b.time = max(.02, sat * SITS - dt); } },
    dispose() { gone = true; if (b) beasts.free(b); b = null; root.removeFromParent(); } };
}

// ------------------------------------------------------------------ the small pieces: read once, drawn as often as you like
const kept = new Map();
async function open(K, name) {
  const { THREE } = K; let raw = new Uint8Array(await bytes(here(`../../assets/rose/${name}.pack`))); if (raw[0] === 0x1f && raw[1] === 0x8b) raw = typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : THREE.gunzipSync(raw);
  const f = readPack(raw).find(Boolean), pic = await createImageBitmap(new Blob([f.web], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), map = new THREE.Texture(pic); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; put(map).needsUpdate = true;
  const g = shapeOf({ ...f.geo, h: f.h, r: 1 }), form = { ...f, picture: map, face: {}, glow: name === 'chair' ? 0 : .5, line: .9, both: name === 'lady', ranges: g.userData.ranges, geo: null, web: null }; return { g, form, map, at: Object.fromEntries(f.bones.map((q, i) => [q[0], [i, q[2], q[3], q[4]]])) };
}
function get(K, name) { let q = kept.get(name); if (!q) { kept.set(name, q = { n: 0, wait: null }); q.wait = open(K, name).catch(e => { kept.delete(name); throw e; }); } q.n++; return q; }
function drop(name) { const q = kept.get(name); if (!q || --q.n > 0) return; kept.delete(name); q.wait.then(o => { o.g.dispose(); o.map.dispose(); }, () => {}); }

async function one(K, name) {
  const { THREE } = K, look = K.look ?? K.w.look, q = await get(K, name).wait, n = q.form.bones.length, frame = new Frame(n), mat = createSkin(look).make(q.form, 'plain'), mesh = new THREE.SkinnedMesh(q.g, mat), eye = new THREE.Vector3(), own = new THREE.Vector3(), size = new THREE.Vector3(), R = q.form.ranges, end = R.length - 1;
  { const M = frame.boneMatrices ??= new Float32Array(n * 16); for (let i = 0; i < n; i++) for (const j of [0, 5, 10, 15]) M[i * 16 + j] = 1; }      // ask for boneMatrices every time: three puts its own, longer list in its place at the first picture
  mesh.name = 'rose ' + name; mesh.bindMode = THREE.DetachedBindMode; mesh.bind(frame, new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, q.form.h / 2, 0), q.form.h * .75 + .1); mesh.castShadow = mesh.receiveShadow = true;
  // a bone turned round its own place: rx nods, ry looks aside, rz turns a hand of the clock; s = a breath
  const turn = (bone, rx, ry, rz, s = 1) => { const M = frame.boneMatrices, [i, x, y, z] = q.at[bone], o = i * 16, a = cos(rx), b = sin(rx), c = cos(ry), d = sin(ry), e = cos(rz), f = sin(rz), m = [c * e + d * b * f, a * f, -d * e + c * b * f, -c * f + d * b * e, a * e, d * f + c * b * e, d * a, -b, c * a].map(v => v * s); // y, then x, then z
    for (let j = 0; j < 3; j++) { for (let l = 0; l < 3; l++) M[o + j * 4 + l] = m[j * 3 + l]; M[o + 12 + j] = [x, y, z][j] - m[j] * x - m[3 + j] * y - m[6 + j] * z; } frame.fresh = true; };
  // the same with everything that hangs on it: { bone: [rx, ry, rz, s] }, bones not named stand as they were made (a parent stands before its children in the pack)
  const pose = to => { const M = frame.boneMatrices; q.form.bones.forEach(([name, up], i) => { const p = to[name]; if (p) turn(name, p[0] ?? 0, p[1] ?? 0, p[2] ?? 0, p[3] ?? 1); else M.set(REST, i * 16); if (up >= 0) { A.fromArray(M, up * 16).multiply(B.fromArray(M, i * 16)).toArray(M, i * 16); } }); frame.fresh = true; };
  const A = new THREE.Matrix4(), B = new THREE.Matrix4(), REST = new THREE.Matrix4().toArray();
  const o = { mesh, turn, pose, live: null, h: q.form.h }; let level = 0;
  mesh.onBeforeRender = (r, s, camera) => { o.live?.(); mesh.getWorldPosition(own); mesh.getWorldScale(size); const big = q.form.h * size.y / max(.3, eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(own)) * .5 * camera.projectionMatrix.elements[5]; level = big > (level ? .20 : .17) ? 0 : big > (level > 1 ? .07 : .058) ? min(1, end) : end; const l = R[level]; q.g.setDrawRange(l[0], level < 2 ? l[2] : l[1]); };
  mesh.onBeforeShadow = () => { const l = R[end]; q.g.setDrawRange(l[0], l[1]); }; o.dispose = () => { mesh.removeFromParent(); mat.dispose(); frame.dispose(); drop(name); }; return o;
}
export async function piece(K, name, { size = 1, hat = true, ball = true, seat = true } = {}) {
  const root = new K.THREE.Group(), all = []; root.name = name; root.scale.setScalar(size);
  try { for (const k of name === 'lady' && seat ? ['chair', 'lady'] : [name]) { const o = await one(K, k); all.push(o); root.add(o.mesh); } } catch (e) { all.forEach(o => o.dispose()); throw e; }
  const me = all.at(-1), out = { root, h: me.h * size, dispose() { root.removeFromParent(); all.splice(0).forEach(o => o.dispose()); } };
  if (name === 'clock13') out.hands = (hour, minute = 0) => { me.turn('x_hour', 0, 0, -hour / 13 * 2 * PI); me.turn('x_minute', 0, 0, -minute / 65 * 2 * PI); };
  if (name === 'lady') {
    const T = (K.look ?? K.w.look).U.time, own = {}, away = { x_hat: !hat, x_ball: !ball }; let quiet = !!K.still;
    const set = () => { const t = quiet ? 0 : T.value, s = quiet ? 0 : sin(t * 1.5), to = { chest: [0, 0, 0, 1 + s * .006], head: quiet ? [0, 0, 0] : [.03 + .035 * sin(t * .62) + s * .006, .16 * sin(t * .31) + .07 * sin(t * .83 + 1), .035 * sin(t * .47 + 2)] }; for (const k in own) to[k] = own[k].map((v, i) => i < 3 ? v + (k === 'chest' || k === 'head' ? to[k][i] * .3 : 0) : v); for (const k in away) if (away[k]) to[k] = [0, 0, 0, 1e-4]; me.pose(to); };
    me.live = set; out.pose = (to, { still = quiet } = {}) => { for (const k in own) delete own[k]; Object.assign(own, to); quiet = still; set(); }; out.hat = on => { away.x_hat = !on; }; out.ball = on => { away.x_ball = !on; };
  }
  return out;
}
export const chair = async K => piece(K, 'chair');
