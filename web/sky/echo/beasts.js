// ECHO ISLES: all creatures: loading them, how they live and move, what they show of themselves. One creature is one stroke for
// the graphics card (body, outline, face, what glows); see beasts/_skin.js for how it is drawn, _move.js for how it moves,
// _acts.js for what everybody can do and <id>.js for what is special for one kind. Contract: docs/ECHO-ISLES.md.
//
//   const beasts = await createBeasts(look);  await beasts.load('bambas');
//   const b = beasts.make('bambas', 0, { hue: 'dawn' }); scene.add(b.root); b.place(x, y, z, yaw); b.walk(1.2); b.do('happy', { then });
//   every picture: beasts.update(dt, t, camera) · once at the start, behind the curtain: await beasts.warm(scene)
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { BY_ID } from './rules/species.js';
import { bytes, once } from '../fetch.js';
import { coarse } from '../herd.js';
import { request } from './thin.js';
import { createSkin, shapeOf } from './beasts/_skin.js';
import { CH, Frame, compile, createMover, rigOf, sample } from './beasts/_move.js';
import { ACTS } from './beasts/_acts.js';
import { standIn } from './beasts/_stand.js';

const here = p => new URL(p, import.meta.url).href, D = Math.PI / 180, TAU = Math.PI * 2, SPIN = [CH.indexOf('spin'), CH.indexOf('tip'), CH.indexOf('roll')], GLOW = CH.indexOf('glow'), OPEN = CH.indexOf('open'), LID = CH.indexOf('lid'), WIDE = CH.indexOf('wide');
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, wrap = a => a - TAU * Math.round(a / TAU);
// what a body does when its own file does not say it: [gait, actions] for the young and the grown form
const RIG = { quad: [['quad', 'four'], ['quad', 'four']], hopper: [['hop', 'four'], ['two', 'two']], bird: [['two', 'bird'], ['two', 'bird']], crab: [['crab', 'crab'], ['crab', 'crab']], float: [['float', 'air'], ['float', 'air']], flyer: [['flyer', 'air'], ['flyer', 'air']], serpent: [['serpent', 'air'], ['serpent', 'air']], slide: [['slide', 'four'], ['slide', 'four']] };

// ------------------------------------------------------------------ moods: only lids, brows, eye and mouth. The upper lid is a line
// (top, slant, bow), the lower one too (low, lift); brow = [up, slant]; smile; size of the iris; ears [forward, apart]
const MOODS = {
  calm: [1.4, 0, 0, -1.4, 0, 0, 0, 0, 1, 0, 0], happy: [1.4, 0, 0, -0.98, 0.34, 0.14, -0.04, 0.16, 1.05, 4, 0], joy: [-0.2, 0, 0.46, -0.2, 0.46, 0.16, -0.05, 0.2, 1, -6, 4], closed: [-0.3, 0, -0.2, -0.3, -0.2, -0.05, 0, 0, 1, -6, 3],
  worried: [0.98, -0.3, 0.05, -1.4, 0, 0.12, -0.42, -0.34, 0.86, -22, 12], keen: [0.6, 0.36, 0.04, -1.1, 0.1, -0.2, 0.42, -0.06, 0.94, 6, -2], sad: [0.52, -0.36, 0.1, -1.4, 0, 0.04, -0.46, -0.4, 1.04, -26, 16],
};
const SHUT = [-0.32, 0, -0.18, -0.32, -0.18], merge = (a, b) => { if (!b) return a; if (!a) return b; const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' ? merge(a[k], b[k]) : b[k]; return o; };

// ------------------------------------------------------------------ the pack (written by art/sky/beasts/kit.py): 'EIB2', length of the
// words, the words (json), then for each form rows of bytes (whole numbers, each as the step from the one before, low bytes and
// high bytes apart) and its picture (webp)
async function fetchPack(url) {
  let b = new Uint8Array(await bytes(url));
  if (b[0] === 0x1f && b[1] === 0x8b) b = typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : THREE.gunzipSync(b);
  if (String.fromCharCode(b[0], b[1], b[2], b[3]) !== 'EIB2') throw new Error('beasts: not a pack'); return b;
}
export function readPack(b) {
  const n = new DataView(b.buffer, b.byteOffset).getUint32(4, true), words = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))); let at = 8 + n;
  const small = n => { const o = new Uint8Array(n); let v = 0; for (let i = 0; i < n; i++) o[i] = v = (v + b[at + i]) & 255; at += n; return o; }, large = n => { const o = new Uint16Array(n); let v = 0; for (let i = 0; i < n; i++) o[i] = v = (v + b[at + i] + (b[at + n + i] << 8)) & 65535; at += 2 * n; return o; };
  return words.forms.map(f => { if (!f) return null;
    const n = f.points, P = new Float32Array(n * 3), N = new Int8Array(n * 3), UV = new Uint16Array(n * 2), M = new Uint8Array(n * 4), J = new Uint8Array(n * 4), W = new Uint8Array(n * 4);
    for (let a = 0; a < 3; a++) { const q = large(n); for (let i = 0; i < n; i++) P[i * 3 + a] = f.low[a] + q[i] * f.step; }
    const u = small(n), v = small(n); for (let i = 0; i < n; i++) { let x = u[i] / 127.5 - 1, y = v[i] / 127.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1); } const l = 127 / Math.hypot(x, y, z); N[i * 3] = x * l; N[i * 3 + 1] = y * l; N[i * 3 + 2] = z * l; }
    for (let a = 0; a < 2; a++) { const q = large(n); for (let i = 0; i < n; i++) UV[i * 2 + a] = q[i] * 16 + 8; } for (let a = 0; a < 2; a++) { const q = small(n); for (let i = 0; i < n; i++) M[i * 4 + a] = q[i]; }
    for (let a = 0; a < 3; a++) { const q = small(n); for (let i = 0; i < n; i++) J[i * 4 + a] = q[i]; } for (let i = 0; i < n; i++) W[i * 4] = 255; for (let a = 1; a < 3; a++) { const q = small(n); for (let i = 0; i < n; i++) { W[i * 4 + a] = q[i]; W[i * 4] -= q[i]; } }
    const I = large(f.index), web = b.slice(at, at + f.picture); at += f.picture; return { ...f, web, geo: { P, N, UV, M, J, W, I, ranges: f.ranges } };
  });
}
async function pictureOf(web) { // decoded beside the main thread, so nothing hiccups when a creature comes in
  const b = await createImageBitmap(new Blob([web], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; once(t).needsUpdate = true; return t;
}
function rowOf(paint) { const t = new THREE.DataTexture(paint, 32, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }

// A kind costs a phone about five megabytes for as long as it is there. So only the HOLD used last stay; the others are let go when
// nobody of that kind is about and nobody asked for it for REST milliseconds. It comes back by itself for who asks again.
export const HOLD = 12, REST = 20000, CROWD = 16; // CROWD: spare bodies of a kind that comes in crowds (`horde` in its file: no outline, no shadow of its own, simple when it is not one of the nearest)
const BIG = [1.35, 1.1]; // they are what you come for, and a phone is small: a little larger than species.js says
export async function createBeasts(look, { hold = HOLD, now = () => performance.now() } = {}) {
  const skin = createSkin(look), kinds = new Map(), gone = new Map(), live = [], pool = new Map(), U = look.U || {}, wind = U.wind?.value, eye = new THREE.Vector3(), quat = new THREE.Quaternion(), turn = new THREE.Quaternion(), E3 = new THREE.Euler(0, 0, 0, 'YXZ'), piv = new THREE.Vector3(), pic = new THREE.Vector2(); let count = 0, frame = 0, swept = now();

  // Ten points tall on the screen, an animal on the carousel seen from the gate: its lightest form once more, with corners less than a point apart joined. Behind the others in the list, and only made when somebody is that small, one kind a picture
  function dots(o) {
    const g = o.geometry, r = o.ranges.at(-1), I = g.index.array; if (r[1] < 1500) return r; const v = new THREE.BufferGeometry(); v.setAttribute('position', g.attributes.position); v.setIndex(new THREE.BufferAttribute(I.slice(r[0], r[0] + r[1]), 1));
    const f = coarse(v, [o.h * 0.08], false, 300).pop(); if (!f) return r; const all = new I.constructor(I.length + f.list.length); all.set(I); all.set(f.list, I.length); g.setIndex(new THREE.BufferAttribute(all, 1)); return [I.length, f.list.length, f.list.length];
  }
  // Between those: the near form with fewer corners, never more than a point or so beside it (thin.js, beside the game), so an animal further on costs half and looks the same
  async function finer(o, scale) {
    o.fine = []; const g = o.geometry, r = o.ranges[0], n = g.attributes.position.count / 2, l = await look.ask(request(g, [.012, .02, .035, .06, .1, .16], { painted: true, scale, only: g.index.array.slice(r[0], r[0] + r[1]) })); if (!l.length) return;
    const I = g.index.array, all = new I.constructor(I.length + l.reduce((s, f) => s + f.idx.length * 2, 0)); all.set(I); let k = I.length; for (const { cell, idx } of l) { const c = idx.length; o.fine.push({ cell, r: [k, c, c * 2] }); all.set(idx, k); k += c; for (let i = 0; i < c; i += 3) { all[k++] = idx[i] + n; all[k++] = idx[i + 2] + n; all[k++] = idx[i + 1] + n; } } g.setIndex(new THREE.BufferAttribute(all, 1));
  }
  const rangeOf = (b, form, last) => { if (b.level > 1 && b.tiny && form.dots) return form.dots; let r = form.ranges[Math.min(b.level, last)]; if (b.level < 2 && b.room && form.fine) for (const f of form.fine) if (f.cell <= b.room && f.r[1] < r[1]) r = f.r; return r; };
  // ---------------------------------------------------------------- one form, ready to be made: shape, bones, actions
  function build(id, stage, f, own) {
    const s = BY_ID[id], st = s.stages[stage], [gait, set] = RIG[s.rig][stage], mine = merge(own || {}, own?.[stage ? 'grown' : 'young']);
    if (f.stand) { delete mine.face; delete mine.loose; delete mine.pad; delete mine.turn; } const o = { ...f, id, stage, picture: f.stand ? rowOf(f.paint) : f.picture, size: st.size, r: st.r, h: f.h ?? st.size * 1.1, gait: { type: gait, ...f.gait, ...mine.gait }, face: merge(f.face, mine.face) };
    for (const k of ['loose', 'breath', 'puff', 'stance', 'knee', 'pad', 'fold', 'glow', 'line', 'flicker', 'wag', 'soul', 'arm', 'turn', 'horde', 'both', 'pole', 'stern', 'many', 'moon']) if (mine[k] !== undefined) o[k] = mine[k];
    if (mine.wag !== undefined) o.gait.wag = mine.wag; const base = ACTS[f.stand ? f.acts : mine.acts || set]; o.acts = { ...base, ...mine.do }; for (const k in o.acts) if (k !== 'idles') o.acts[k] = compile({ ...o.acts[k] }); o.idles = Object.values({ ...base.idles, ...mine.idles }).filter(Boolean).map(a => compile({ ...a })); // a copy: the one in the file stays as it was written, both forms are made from it
    o.rig = rigOf(o); o.geometry = shapeOf({ ...o.geo, h: o.h, r: o.r }); o.ranges = o.geometry.userData.ranges; o.geo = null; return o;
  }
  const stand = (id, stage) => { const s = BY_ID[id], st = s.stages[stage]; return build(id, stage, standIn(id, s.rig, stage, st.size, st.r), null); };
  function load(id) {
    if (!BY_ID[id]) return Promise.reject(new Error(`beasts: no ${id}`)); let k = kinds.get(id); if (k && !k.lost) { k.used = now(); return k.wait; }
    k = { forms: null, lost: false, wait: null, used: now() }; kinds.set(id, k); gone.delete(id); while (kinds.size > hold * 1.5 && tidy(1500)); // leafing fast through the book: they do not pile up
    k.wait = (async () => { const [own, bytes] = await Promise.all([import(`./beasts/${id}.js`).then(m => m.default, () => null), fetchPack(here(`../assets/beasts/${id}.pack`)).catch(() => null)]); let forms = null;
      if (bytes) try { const got = readPack(bytes); for (const f of got) if (f) { f.picture = await pictureOf(f.web); f.web = null; } if (kinds.get(id) !== k) { for (const f of got) f?.picture.dispose(); return; } forms = got.map((f, i) => f ? build(id, i, f, own) : stand(id, i)); } catch (e) { console.warn(`beasts: ${id}`, e); }
      k.lost = !bytes; k.forms = forms || [stand(id, 0), stand(id, 1)]; for (const b of live) if (b.id === id && !b.body) b.dress(k.forms[b.stage]); })();
    return k.wait;
  }
  const ask = id => { if (gone.has(id)) load(id).catch(() => {}); const k = kinds.get(id); if (k) k.used = now(); return k; }; // who asks for it needs it
  const ready = id => !!ask(id)?.forms, real = id => (gone.has(id) ? gone.get(id) : !!ask(id)?.forms && !kinds.get(id).lost); // real: with its own model
  const drop = o => { o.mat.dispose(); o.frame.dispose(); }, clear = k => { for (const f of k.forms || []) { for (const o of pool.get(f) || []) drop(o); pool.delete(f); f.geometry.dispose(); f.picture?.image?.close?.(); f.picture?.dispose(); } };
  function tidy(rest = REST) { // one at a time, the one nobody needed for longest
    if (kinds.size <= hold) return null; const t = now(); for (const b of live) { const k = kinds.get(b.id); if (k) k.used = t; } let old = null; for (const [id, k] of kinds) if (k.forms && t - k.used > rest && (!old || k.used < old[1].used)) old = [id, k];
    if (!old) return null; kinds.delete(old[0]); gone.set(old[0], !old[1].lost); clear(old[1]); return old[0];
  }

  // ---------------------------------------------------------------- what is drawn of one creature; used again when it leaves
  function bodyOf(form, hue) {
    const old = pool.get(form)?.pop(); if (old) { skin.setHue(old.mat, hue); old.move.reset(); return old; }
    const mat = skin.make(form, hue), mesh = new THREE.SkinnedMesh(form.geometry, mat), frame = new Frame(form.rig.n); mesh.bindMode = THREE.DetachedBindMode; mesh.bind(frame, new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, form.h * 0.5, 0), form.h * 0.85 + form.r); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
    const b = { mesh, mat, frame, form, move: createMover(form, form.rig, ++count), level: 0, line: true }, g = form.geometry, last = form.ranges.length - 1, F = form.face, rest = F.lid || {};
    mesh.onBeforeRender = () => { const r = rangeOf(b, form, last); g.setDrawRange(r[0], b.line ? r[2] : r[1]); }; mesh.onBeforeShadow = () => { const r = form.ranges[last]; g.setDrawRange(r[0], r[1]); };
    b.calm = MOODS.calm.slice(); if (rest.top !== undefined) b.calm[0] = rest.top; if (rest.slant !== undefined) b.calm[1] = rest.slant; if (rest.bow !== undefined) b.calm[2] = rest.bow; if (rest.low !== undefined) b.calm[3] = rest.low; return b;
  }

  class Beast {
    constructor(id, stage, hue, me) {
      const st = BY_ID[id].stages[stage]; this.id = id; this.stage = stage; this.hue = hue; this.me = me; this.tall = BIG[stage] ?? 1; this.r = st.r * this.tall; this.h = st.size * this.tall; this.root = new THREE.Object3D(); this.root.scale.setScalar(this.tall); this.root.name = `beast-${id}`; this.root.rotation.order = 'YXZ'; this.body = null; this.root.userData.beast = this;
      this.speed = 0; this.now = null; this.time = 0; this.hold = false; this.then = this.at = null; this.soft = false; this.over = null; this.overTime = 0; this.feel = 'calm'; this.face = Float32Array.from(MOODS.calm); this.blink = 0; this.eyes = 1 + Math.random() * 3; this.bored = 4 + Math.random() * 8; this.seen = null; this.gl = 0; this.veil = 1; this.born = 1; this.size = this.tall; this.flash = 0; this.side = 0; this.white = 0; this.dark = false;
      this.px = this.py = this.pz = this.yaw = 0; this.fresh = true; this.rest = 0; this.skip = count; this.e = { dt: 0, told: 0, turn: 0, dx: 0, dz: 0, dyaw: 0, see: 1, q: new Float64Array(4), jump: true, simple: false, mx: 0, my: 0, mz: 0, wx: 1, wz: 0, wk: 1 };
      const k = kinds.get(id); if (k?.forms) this.dress(k.forms[stage]); else { this.born = 0; load(id); } if (k) k.used = now();
    }
    dress(form) { this.body = bodyOf(form, this.hue); this.root.add(this.body.mesh); this.fresh = true; this.ink(); this.show(); }
    get busy() { return !!this.now && !this.hold && !this.soft; }
    place(x, y, z, yaw = this.root.rotation.y, pitch = 0) { this.root.position.set(x, y, z); this.root.rotation.set(pitch, yaw, 0); return this; }
    walk(speed, turn = 0) { this.speed = speed || 0; this.e.turn = turn; return this; }
    do(name, { then = null, at = null } = {}) { const A = this.body?.form.acts; if (name === 'idle' || !A) { this.stop(); at?.(); then?.(); return this; } const a = A[name] || A.look; if (name === 'hit' && this.now && !this.hold && !this.soft) { this.over = a; this.overTime = 0; this.flash = 1; this.overThen = then; at?.(); return this; } this.stop(); if (name === 'hit') this.flash = 1; this.start(a, name, then, at); return this; }
    start(a, name, then, at) { this.now = a; this.what = name; this.time = 0; this.hold = false; this.soft = name === ''; this.then = then; this.at = at; if (this.body) this.body.move.blend = a.blend || 0.09; }
    stop() { // the pose it has now ebbs away; who waited for the end or for the blow is told, or a fight would wait for ever
      const a = this.now, M = this.body?.move, t = this.then, h = this.at; this.now = this.then = this.at = null; this.hold = this.soft = false; this.what = ''; this.bored = 3 + Math.random() * 8; if (!a) return; if (M) { for (let i = 0; i < M.act.length; i++) M.carry[i] += M.act[i]; for (const i of SPIN) M.carry[i] -= 360 * Math.round(M.carry[i] / 360); M.act.fill(0); M.blend = 0.12; } h?.(); t?.(true);
    }
    mood(name) { this.feel = MOODS[name] ? name : 'calm'; return this; }
    lookAt(x, y, z) { if (x === null || x === undefined) this.seen = null; else { this.seen ||= [0, 0, 0]; this.seen[0] = x; this.seen[1] = y; this.seen[2] = z; } return this; }
    glow(k) { this.gl = k; return this; }
    fade(k) { this.veil = clamp(k, 0, 1); this.show(); return this; }
    shade(k = 1) { this.white = k * 0.96; this.dark = k > 0; this.ink(); return this; } // only a dark shape, for the book: somebody you have not met yet
    ink() { const f = this.body?.mat.eb.ebFlash.value; if (f) { const d = this.dark; f.set(d ? 0.034 : 1, d ? 0.06 : 1, d ? 0.078 : 1, d ? this.white : 0); } }
    scale(k) { this.size = k * this.tall; this.root.scale.setScalar(Math.max(1e-3, this.size)); return this; }
    show() { if (!this.body) return; const k = this.veil * this.born; this.body.mat.eb.ebFade.value = k; this.body.mesh.visible = k > 0.01; }

    // -------------------------------------------------------------- one picture
    tick(dt, near, simple) {
      const b = this.body, M = b.move, f = b.form, e = this.e, R = this.root, p = R.position; if (this.born < 1) { this.born = Math.min(1, this.born + dt * 2.5); this.show(); }
      let yaw = R.rotation.y; if (f.gait.type === 'crab') { const go = M.v > 0.12 * f.size && !this.steady ? 1 : 0, w = (M.dir ||= M.dice() > 0.5 ? 1 : -1) * 58 * D * go; this.side += clamp(w - this.side, -dt * 3.2, dt * 3.2); yaw += this.side; } // a crab goes sideways, and keeps an eye on where
      let mx = p.x - this.px, my = p.y - this.py, mz = p.z - this.pz, dy = wrap(yaw - this.yaw); const far = mx * mx + my * my + mz * mz, jump = this.fresh || far > Math.max(1, (30 * dt) ** 2); if (jump) { mx = my = mz = dy = 0; } this.px = p.x; this.py = p.y; this.pz = p.z; this.yaw = yaw; this.fresh = false;
      const c = Math.cos(yaw), s = Math.sin(yaw), k = 1 / this.size; e.dt = dt; e.dx = (mx * c - mz * s) * k; e.dz = (mx * s + mz * c) * k; e.dyaw = dy; e.told = this.speed * k; e.jump = jump; e.simple = simple; e.mx = mx * k; e.my = my * k; e.mz = mz * k; if (wind) { e.wx = wind.x; e.wz = wind.z; }
      // what it is doing
      M.act.fill(0); let a = this.now, mood = this.feel;
      if (a) {
        this.time += dt; if (this.at && this.time >= (a.at ?? a.dur * 0.5)) { const h = this.at; this.at = null; h(); }
        if (this.now === a && this.time >= a.dur && !this.hold) { if (a.hold || a.loop) { this.hold = true; const t = this.then; this.then = null; t?.(); } else { this.now = null; this.what = ''; this.bored = 4 + Math.random() * 9; const t = this.then; this.then = null; t?.(); } }
        if (this.now) { a = this.now; sample(a, this.time, M.act); if (a.mood && (a.hold || this.time < a.dur * 0.86)) mood = a.mood === 'happy' ? 'joy' : a.mood; }
      } else if ((this.bored -= dt) < 0 && !this.me && M.v < 0.05 && !simple && this.feel !== 'worried' && f.idles.length) this.start(f.idles[Math.floor(M.dice() * f.idles.length)], '', null, null);
      if (this.over) { this.overTime += dt; if (this.overTime >= this.over.dur) { this.over = null; const t = this.overThen; this.overThen = null; t?.(); } else { sample(this.over, this.overTime, M.act, 0.8); mood = 'worried'; } }
      if (this.touch) mood = this.touch(M, dt, mood) || mood; // somebody strokes it (touch.js)
      if (f.stern) { if (mood !== 'closed') { mood = 'keen'; M.act[LID] = Math.min(0.12, M.act[LID]); } M.act[WIDE] = Math.min(0, M.act[WIDE]); } // THE HERD: never tired, sad or surprised
      M.calmness = this.now?.slow || 1; e.see = this.now ? (this.now.hold ? 0 : 0.35) : 1; const g = M.gaze; g.on = !!this.seen && !(this.now?.hold && this.now.slow); if (g.on) { const x = this.seen[0] - p.x, z = this.seen[2] - p.z; g.x = (x * c - z * s) * k; g.y = (this.seen[1] - p.y) * k; g.z = (x * s + z * c) * k; }
      // which way everything points, for what swings; last picture's turn of the body is close enough
      E3.set(M.rx * D + R.rotation.x, M.ry * D + yaw, M.rz * D); quat.setFromEuler(E3); e.q[0] = quat.x; e.q[1] = quat.y; e.q[2] = quat.z; e.q[3] = quat.w;
      const F = this.face, m = MOODS[mood], calm = b.calm, fast = Math.min(1, dt * (mood === 'closed' && this.now?.hold ? 3 : 11)); for (let i = 0; i < 11; i++) { let v = m[i]; if (mood === 'calm') v = calm[i]; else if (i === 0 && mood !== 'joy' && mood !== 'closed') v = Math.min(v, calm[0] + (mood === 'happy' ? 0.1 : 0)); else if (i === 1 && mood === 'happy') v = calm[1]; F[i] += (v - F[i]) * fast; }
      M.act[CH.indexOf('ear')] += F[9]; M.act[CH.indexOf('earo')] += F[10];
      M.step(dt, e); M.matrices(b.frame.boneMatrices); b.frame.fresh = true;
      // the whole body: up, forward, turned round its middle; pressed flat from the ground
      const ph = f.size * 0.42, q = M.sy, w = M.sx, mt = b.mesh.matrix; E3.set(M.rx * D, M.ry * D + yaw - R.rotation.y, M.rz * D); turn.setFromEuler(E3); mt.makeRotationFromQuaternion(turn); const el = mt.elements; piv.set(0, -ph, 0).applyQuaternion(turn); for (let i = 0; i < 3; i++) { el[i] *= w; el[4 + i] *= q; el[8 + i] *= w; } const sd = Math.sin(this.side), cd = Math.cos(this.side), lift = Math.abs(M.rx) + Math.abs(M.rz) > 0.01 ? ph + piv.y : 0;
      el[12] = M.ox * cd + M.oz * sd + piv.x; el[13] = M.oy + lift; el[14] = M.oz * cd - M.ox * sd + piv.z; b.mesh.matrixWorldNeedsUpdate = true;
      // the face
      const u = b.mat.eb; if ((this.eyes -= dt) < 0) { this.eyes = M.dice() < 0.18 ? 0.24 : 1.6 + M.dice() * 3.6; this.blink = 1; } const bl = this.blink > 0 ? Math.sin(Math.PI * Math.min(1, (1 - this.blink) * 1.1)) ** 0.7 : 0; if (this.blink > 0) this.blink -= dt * 6.5; const sh = Math.max(clamp(bl, 0, 1) * (mood === 'joy' || mood === 'closed' ? 0 : 1), M.lid);
      u.ebEq.value.set(mix(Math.min(F[0], 1.25), SHUT[0], sh) + (sh ? 0 : F[0] > 1.25 ? 0.2 : 0), mix(F[1], 0, sh), mix(Math.max(F[3], -1.25), SHUT[3], sh * 0.92) - (sh ? 0 : F[3] < -1.25 ? 0.2 : 0), 0); u.ebEm.value.set(mix(F[2], SHUT[2], sh), mix(F[4], SHUT[4], sh), u.ebEm.value.z, 0);
      const gz = f.face.gaze ?? 0.2; u.ebEg.value.x = g.ex * gz; u.ebEg.value.y = g.ey * gz * 0.8; u.ebEm.value.z = f.face.mouth ? clamp(M.pose[OPEN], 0, 1.2) : 0;
      const t = M.t, fl = f.flicker ? 1 + f.flicker * (Math.sin(t * 9.1) * 0.5 + Math.sin(t * 23.7 + 1) * 0.3 + Math.sin(t * 4.3) * 0.2) : 1; u.ebGlow.value = ((f.glow ?? 0.5) + this.gl * 0.9 + M.pose[GLOW]) * fl;
      this.flash = Math.max(0, this.flash - dt * 5.5); u.ebFlash.value.w = Math.max(this.flash * 0.55, this.what === 'grow' ? clamp(1 - Math.abs(this.time - 1.5) * 1.5, 0, 0.92) : 0, this.white); u.ebEdge.value = u.ebFlash.value.w > 0 && this.flash * 0.55 >= u.ebFlash.value.w ? 1 : 0; // only a blow lies round the edge
    }
  }

  function make(id, stage = 0, { hue = 'plain', me = false } = {}) { if (!BY_ID[id]) throw new Error(`beasts: no ${id}`); const b = new Beast(id, stage ? 1 : 0, hue, me); live.push(b); return b; }
  function free(b) { const i = live.indexOf(b); if (i < 0) return; live.splice(i, 1); b.root.removeFromParent(); b.now = b.then = b.at = b.over = null; const o = b.body; b.body = null; if (!o) return; o.mesh.removeFromParent(); const l = pool.get(o.form) || pool.set(o.form, []).get(o.form); if (l.length < (o.form.horde ? CROWD : 3)) l.push(o); else drop(o); const k = kinds.get(b.id); if (k) k.used = now(); }

  // ---------------------------------------------------------------- everybody, once a picture. Far away: less often, simpler
  const order = []; let spare = false; // PACKS: a whole pack stands near on a light phone (wild.js): only who is large in the picture keeps its curls
  function update(dt, t, camera) {
    frame++; if (now() - swept > 1000) { swept = now(); tidy(); } if (!(dt > 0)) return; dt = Math.min(dt, 0.1); const Q = look.Q || {}, half = (camera?.projectionMatrix.elements[5] || 1.7) / 2; if (camera) camera.getWorldPosition(eye); order.length = 0;
    for (let i = 0; i < live.length; i++) { const b = live[i]; if (!b.body || !b.root.parent) continue; const d = camera ? eye.distanceTo(b.root.position) : 5; b.big = b.h * b.size / b.tall / Math.max(0.3, d) * half; b.dist = d; order.push(b); }
    for (let i = 1; i < order.length; i++) { const b = order[i]; let j = i - 1; while (j >= 0 && order[j].big < b.big) { order[j + 1] = order[j]; j--; } order[j + 1] = b; }
    let made = false; for (let i = 0; i < order.length; i++) {
      const b = order[i], o = b.body, was = o.level, k = (look.fighting ? i < 1 ? 1 : 2.2 : i < 5 ? 1 : 1.6) * (look.thin && i > 0 && b.dist > look.thin ? 1.9 : 1); /* look.thin: in a heavy land who stands further than so many metres takes the simpler form sooner · LIGHT: in a fight only the largest in the picture carries every hair */ o.level = b.big > (was === 0 ? 0.075 : 0.09) * k ? 0 : b.big > (was <= 1 ? 0.034 : 0.042) ? 1 : 2; if (b.mate && i) o.level = Math.max(o.level, 1); if (spare && !b.me) o.level = Math.max(o.level, b.big > (was > 1 ? .066 : .058) ? i || b.big < .16 ? 1 : 0 : 2); /* PACKS: of a pack only the leader carries every hair */ if (look.film && look.Q?.name === 'low' && (i && b.big < .5 || look.film.edge(b, camera))) o.level = Math.max(o.level, 1); /* FILM WEIGHT: in the film of a great spell only the giant, and who fills half the picture, carries every hair, and not when no more than an edge of him is in the picture */ if (o.form.horde && i > 5) o.level = Math.max(o.level, i > 11 ? 2 : 1); if (b.plain && b.big < .45) o.level = Math.max(o.level, 1); /* the people of the Horned Kingdom on a light phone (bull/people.js) */ if (o.form.many && Q.outline === false && i > 0) o.level = Math.max(o.level, i > 2 ? 2 : 1); else if (o.form.many && Q.name === 'medium' && i > 2) o.level = Math.max(o.level, 1); /* THE HERD on a phone: five big ones at once, only the nearest with every hair, the fourth and fifth simple */ o.tiny = b.big < (o.tiny ? 0.029 : 0.026); if (o.tiny && o.level > 1 && !o.form.dots && !made) { o.form.dots = dots(o.form); made = true; } o.room = look.ask && b.dist > 3 && Q.name !== 'high' ? (b.dist - b.r) * (Q.name === 'low' ? 1.1 : .75) / (half * (look.tall || 390)) / b.size : 0; if (o.room > .008 && o.level < 2 && !o.form.fine && !made) { made = true; finer(o.form, b.size); } o.line = Q.outline !== false && o.level < 2 && !o.form.horde; o.mesh.castShadow = !!Q.shadow && !o.form.horde && b.dist < Math.min(24, (Q.box || 20) * 0.9);
      b.rest += dt; const every = o.form.horde && i > 5 ? i > 11 ? 3 : 2 : o.level < 2 ? 1 : b.big > 0.02 ? 2 : 3; if (every > 1 && (frame + b.skip) % every) continue; b.tick(Math.min(b.rest, 0.12), i === 0, o.level === 2 && b.big < 0.025); b.rest = 0;
    }
  }
  function dispose() { for (const b of [...live]) free(b); for (const k of kinds.values()) clear(k); kinds.clear(); gone.clear(); for (const l of pool.values()) l.forEach(drop); pool.clear(); }
  // once, while nothing moves yet: the program all creatures share, so the first one that comes in costs no hiccup
  let kept = null; async function warm(scene) { if (kept || !look.compile) return; kept = bodyOf(stand('bambas', 0), 'plain'); kept.mesh.visible = false; scene.add(kept.mesh); try { await look.compile(); } finally { kept.mesh.removeFromParent(); } }
  return { load, ready, real, make, free, update, tidy, warm, dispose, live, set spare(v) { spare = !!v; }, get spare() { return spare; }, get held() { return [...kinds.keys()]; }, get count() { return live.length; } };
}
