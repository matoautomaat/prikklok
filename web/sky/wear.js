// ECHO ISLES: what somebody has put on: a hat, something for the face, something on the back (art/sky/wear.py made the
// shapes, rules/wear.js is the list). Whatever somebody wears is one mesh on the bones of his own body, so one extra call.
// Hair that would come through a hat or a mask is pressed flat under it: the hair gets other places, no other shader.
//   const W = createWear(look, { info, geo })      info: bones of everybody, geo: the shapes of people.js
//   W.dress(c)          c.look.head / face / back, after every change of clothes; the pack is only fetched when somebody wears something
//   W.move(c, dt, t)    the swinging lantern, the breath of the kitten
//   W.show(id)          Promise of { group, h, r, update(t), dispose() }: one thing by itself, for a chest that opens. Its foot is 0,0,0
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { loadPack, smoothNormals, whole as listOf } from './look.js';
import { once, bytes } from './fetch.js';
import { WEAR_ID, SLOTS, LEFT_OUT } from './echo/rules/wear.js';
const OWN_FIT = 'xin'; // the head an own hero has (own/record.js)

const { Vector3, Quaternion, Matrix4, Euler } = THREE, Q = 1 / 8192, V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), url = p => new URL(p, import.meta.url).href;
const STRAP = { basket: [0.23, 0.10, 0.045], lamp: [0.23, 0.10, 0.045], wings: [0.42, 0.045, 0.035], drum: [0.42, 0.045, 0.035], sundown: [0.42, 0.16, 0.03], kitten: [0.045, 0.10, 0.20] }; // the bands over the shoulders, a little colour each
export const HOLD = { w_1: 'chest', w_2: 'chest', w_3: 'head', w_4: 'head' }, LOOSE = Object.keys(HOLD); // four bones everybody has, for what moves by itself: two on the back, two in the brim of a hat (left, right)
const BRIM = { straw: [0.155, 0.27] }; // a wide soft brim: where it bends, how far it reaches. It folds up beside a raised arm
const at = (l, x) => { let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const a = l[i - 1], b = l[i]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); };

// the file keeps every number as the step from the one before it (wear.py, steps): back to the numbers themselves
function whole(g) {
  for (const k of ['position', 'normal', 'uv', 'color']) { const a = g.attributes[k], n = a.itemSize, one = k === 'position' ? 1 : k === 'uv' ? 65535 : k === 'normal' ? 127 : 255, big = k === 'position' || k === 'uv' ? 65536 : 256, sign = k === 'position' || k === 'normal', o = new Float32Array(a.count * n), s = [0, 0, 0, 0]; for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) { const v = s[j] = (s[j] + Math.round(a.getComponent(i, j) * one) + big) % big; o[i * n + j] = (sign && v >= big / 2 ? v - big : v) / one; } g.setAttribute(k, new THREE.BufferAttribute(o, n)); }
  const x = g.index, o = new Uint16Array(x.count); for (let i = 0, s = 0; i < x.count; i++) o[i] = s = (s + x.getX(i)) & 65535; g.setIndex(new THREE.BufferAttribute(o, 1)); return g;
}

// Is there room above and beside somebody for open wings? C: the land; x, y, z: his feet
export function roomAt(C, x, y, z) {
  for (const s of C?.near?.(x, z) || []) { if (s.gone) continue; const top = s.cy, foot = top - (s.h || 0); if (!(top > y + .7) || foot > y + 3.1) continue;
    if (s.kind === 'land') { if (foot > y + .7 && s.sd(x, z) < 0) return false; continue; } // an island low over you; a hill beside you is no wall
    const dx = Math.abs(x - s.cx), dz = Math.abs(z - s.cz), wide = foot < y + 1.9 ? .5 : .3; if (s.kind === 'cyl' ? Math.hypot(dx, dz) < s.r + wide : dx < s.hx + wide && dz < s.hz + wide) return false; }
  return true;
}
export function createWear(look, { info, geo }) {
  let coming = null, S = null; const kept = new Map(), flat = new Map(), v = V(), n = V(), q = new Quaternion(), M = new Matrix4(), E = new Euler();
  const get = () => coming ||= Promise.all([loadPack(url('./assets/wear.pack')), picture('wear')]).then(([p, map]) => {
    const by = {}; p.scene.traverse(o => { if (o.isMesh) by[o.name] = whole(o.geometry); }); S = { by, map, ...p.scene.userData, mat: stuff(map) }; return S;
  }).catch(e => { coming = null; throw e; });
  async function picture(name) { const t = new THREE.Texture(await createImageBitmap(new Blob([await bytes(url(`./assets/${name}.webp`))], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.name = name; once(t).needsUpdate = true; return t; }
  // one painted sheet; its fourth channel says what a dot is made of: .8 brass, .65 glass, .5 paper with a flame behind it in the dark
  function stuff(map) {
    const m = look.toon({ kind: 'cloth', map, vertexColors: true, rim: 0.7 }).clone(), base = Object.getPrototypeOf(m); m.name = 'wear';
    m.onBeforeCompile = function (p) {
      base.onBeforeCompile.call(this, p); let f = p.fragmentShader; const swap = (a, b) => { f = f.replace(a, b); };
      swap('#include <color_fragment>', '#include <color_fragment>\n float wA = diffuseColor.a, wG = smoothstep( 0.92, 0.84, wA ) * smoothstep( 0.56, 0.62, wA ); totalEmissiveRadiance += diffuseColor.rgb * vec3( 1.25, 0.86, 0.55 ) * smoothstep( 0.62, 0.54, wA ) * ( 0.10 + 1.5 * skEve ); totalEmissiveRadiance += diffuseColor.rgb * vec3( 1.10, 0.80, 0.40 ) * wG * smoothstep( 0.02, 0.2, diffuseColor.r - diffuseColor.b ) * 0.42 * ( 1.0 - 0.9 * skNight ); diffuseColor.a = 1.0;');
      swap('* skSunCol * p * lit * skP.x', '* skSunCol * p * lit * ( skP.x + wG * 1.1 )'); swap('skP.y * ( pow( nh, 5.0 )', '( skP.y + wG * 0.45 ) * ( pow( nh, 5.0 )'); if (!/uniform[^;]*skEve/.test(f)) f = f.replace(/skEve/g, '0.0'); p.fragmentShader = f;
    };
    m.customProgramCacheKey = function () { return base.customProgramCacheKey.call(this) + 'wear'; }; return m;
  }

  // ---------------------------------------------------------------- one thing in the place where this person wears it
  const mixed = {}, fitOf = (who, mine) => (mine ? mixed[who] ||= { ...S.fits[OWN_FIT], back: (S.fits[who] || S.fits.lan).back } : S.fits[who] || S.fits.lan), own = (k, who) => S.by[`${k}_${who}`] || S.by[`${k}_lan`];
  function placed(id, who, bare, mine) { // -> [{ g, tint, put(v), turn(n), bones(i, set) }]
    const k = WEAR_ID[id], f = fitOf(who, mine), all = info[who].bones, no = b => all.findIndex(x => x[0] === b), chest = no('chest'), head = no('head'), id_ = x => x, out = [];
    if (k.slot === 'head') { const c = id === 'crown', [x, y, z, sx, sy = sx, sz = sx] = c ? f.crown : f.hat; q.setFromEuler(E.set(f.tilt, 0, 0)); const r = q.clone(); out.push({ g: S.by[id], bone: head, brim: !bare && BRIM[id], put: p => bare ? p : p.set(p.x * sx, p.y * sy, p.z * sz).applyQuaternion(r).add(v.set(x, y, z)), turn: p => bare ? p : p.set(p.x / sx, p.y / sy, p.z / sz).applyQuaternion(r).normalize() }); }
    else if (id === 'fox') out.push({ g: own('fox', mine ? OWN_FIT : who), bone: head, put: p => bare ? p : p.setY(p.y + f.face[1]), turn: id_ });
    else if (k.slot === 'face') out.push({ g: S.by[id], bone: head, put: p => bare ? p : p.add(v.set(...f.face)), turn: id_ });
    else { out.push({ g: S.by[id], bone: chest, loose: true, put: p => bare ? p : p.add(v.set(...f.back)), turn: id_ }); if (!bare) out.push({ g: own('straps', who), tint: STRAP[id], put: id_, turn: id_ }); }
    return out;
  }
  function build(who, ids, bare = false, mine = false) { // everything he wears, in one shape
    const L = ids.flatMap(id => placed(id, who, bare, mine)), nv = L.reduce((s, l) => s + l.g.attributes.position.count, 0), ni = L.reduce((s, l) => s + l.g.index.count, 0), nb = info[who].bones.length, g = new THREE.BufferGeometry(), P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), U = new Uint16Array(nv * 2), C = new Uint8Array(nv * 4).fill(255), J = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), I = new Uint16Array(ni); let o = 0, e = 0;
    for (const l of L) {
      const { position: p, normal: m, uv, color: c, skinIndex: sj, skinWeight: sw } = l.g.attributes, x = l.g.index;
      for (let i = 0; i < p.count; i++) {
        const k = o + i; l.put(v2.set(p.getX(i) * Q, p.getY(i) * Q, p.getZ(i) * Q)); P.set([v2.x, v2.y, v2.z], k * 3); l.turn(n.set(m.getX(i), m.getY(i), m.getZ(i))); N.set([n.x * 127, n.y * 127, n.z * 127], k * 4); U[k * 2] = uv.getX(i) * 65535; U[k * 2 + 1] = uv.getY(i) * 65535;
        const t = l.tint; C.set([c.getX(i) * (t ? t[0] : 1) * 255, c.getY(i) * (t ? t[1] : 1) * 255, c.getZ(i) * (t ? t[2] : 1) * 255], k * 4);
        if (sj && !l.loose && l.tint) for (let j = 0; j < 4; j++) { J[k * 4 + j] = sj.getComponent(i, j); W[k * 4 + j] = sw.getComponent(i, j) * 255; } else { const b = l.loose ? Math.round(c.getW(i) * 2) : 0; J[k * 4] = b ? nb + b - 1 : l.bone; W[k * 4] = 255; if (l.brim) { const X = p.getX(i) * Q, w = Math.round(255 * THREE.MathUtils.smoothstep(Math.abs(X), l.brim[0] - 0.02, l.brim[0] + 0.05)); J[k * 4 + 1] = nb + (X > 0 ? 2 : 3); W[k * 4 + 1] = w; W[k * 4] = 255 - w; } }
      }
      for (let i = 0; i < x.count; i++) I[e + i] = x.getX(i) + o; o += p.count; e += x.count;
    }
    const add = (k, a, s, nm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, nm)); add('position', P, 3); add('normal', N, 4, true); add('uv', U, 2, true); add('color', C, 4, true); add('skinIndex', J, 4); add('skinWeight', W, 4, true); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(V(0, 0.9, 0), 2); smoothNormals(g); return g;
  }
  const v2 = V();

  // ---------------------------------------------------------------- hair that has to go under it
  // The same sum as `press` in wear.py: inside the hat it is no wider than the hat, below the rim it slowly gets its own shape back.
  function pressed(who, ids, light, own_) { // own: the hair of somebody's own hero (own/figure.js)
    const from = own_ || geo[`${who}_${light ? 'far' : 'hair'}`], hat = ids.find(k => S.hats[k]), mask = ids.includes('fox') && !light; if (!hat && !mask) return from; const name = `${own_ ? own_.uuid : who}|${light}|${hat || ''}|${mask}`; let g = flat.get(name); if (g) return g;
    const f = fitOf(who, own_), all = info[who].bones, head = all.findIndex(b => b[0] === 'head'), ours = new Set(all.map((b, i) => { let k = i; while (k >= 0 && k !== head) k = all[k][1]; return k === head ? i : -1; })); // the head and what hangs on it
    const p = from.attributes.position, sj = from.attributes.skinIndex, sw = from.attributes.skinWeight, P = new Float32Array(p.array), J = new Uint8Array(p.count * 4), W = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) for (let j = 0; j < 4; j++) { J[i * 4 + j] = sj.getComponent(i, j); W[i * 4 + j] = sw.getComponent(i, j); }
    const hold = (i, k) => { if (k <= 0) return; let to = 0, least = 9; for (let j = 0; j < 4; j++) { if (J[i * 4 + j] === head) { to = j; least = -1; break; } if (W[i * 4 + j] < least) { least = W[i * 4 + j]; to = j; } } if (least >= 0 && least < 9) { J[i * 4 + to] = head; W[i * 4 + to] = 0; } let s = 0; for (let j = 0; j < 4; j++) { if (j !== to) W[i * 4 + j] *= 1 - k; s += j === to ? 0 : W[i * 4 + j]; } W[i * 4 + to] = 1 - s; }; // what is under a hat does not swing
    const mine = i => { let s = 0; for (let j = 0; j < 4; j++) if (ours.has(J[i * 4 + j])) s += W[i * 4 + j]; return s > 0.6; };
    if (hat) {
      const h = S.hats[hat], [x, y, z, sx, sy, sz] = f.hat, r = new Quaternion().setFromEuler(E.set(f.tilt, 0, 0)), back = r.clone().invert(), low = h[0][0], top = h[h.length - 1][0], ring = hat === 'flowers', wide = [...h].reverse().map(([a, b]) => [b, a]), side = S.side?.[hat];
      for (let i = 0; i < p.count; i++) {
        if (!mine(i)) continue; v2.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(v.set(x, y, z)).applyQuaternion(back).divide(v.set(sx, sy, sz)); const d = Math.hypot(v2.x, v2.z), l = side && v2.z < d * 0.55 ? side : low; let m = v2.y < l ? at(h, low) * S.r * 0.965 + (l - v2.y) * 1.1 : at(h, Math.max(v2.y, low)) * S.r * 0.965, was = v2.y;
        if (ring) { if (v2.y > top) m += (v2.y - top) * 1.4; } else if (v2.y > low) v2.y = Math.min(v2.y, top * 0.97, at(wide, Math.min(d, m) / S.r) - 0.006);
        const k = Math.min(1, m / Math.max(d, 1e-6)); v2.x *= k; v2.z *= k; hold(i, ring ? (k < 1 ? 0.7 : 0) : Math.max(0, Math.min(1, (was - l + 0.05) / 0.05))); if (k === 1 && v2.y === was) continue; v2.multiply(v.set(sx, sy, sz)).applyQuaternion(r).add(v.set(x, y, z)); P[i * 3] = v2.x; P[i * 3 + 1] = v2.y; P[i * 3 + 2] = v2.z;
      }
    }
    if (mask) { // behind the mask, and a little round it
      const a = own('fox', own_ ? OWN_FIT : who).attributes.position, L = []; for (let i = 0; i < a.count; i++) L.push(a.getX(i) * Q, a.getY(i) * Q + f.face[1], a.getZ(i) * Q);
      for (let i = 0; i < p.count; i++) { const X = P[i * 3], Y = P[i * 3 + 1], Z = P[i * 3 + 2]; if (Z < 0.03 || Math.abs(X) > 0.17 || Y < f.face[1] - 0.10 || Y > f.face[1] + 0.2 || !mine(i)) continue; let b = 1e9, z = 0; for (let j = 0; j < L.length; j += 3) { const d = (L[j] - X) ** 2 + (L[j + 1] - Y) ** 2; if (d < b) { b = d; z = L[j + 2]; } } b = Math.sqrt(b); const to = z - 0.007 + Math.max(0, b - 0.008) * 1.6; if (Z > to) { P[i * 3 + 2] = to; hold(i, Math.max(0, 1 - b / 0.05)); } }
    }
    g = new THREE.BufferGeometry(); for (const k in from.attributes) g.setAttribute(k, from.attributes[k]); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.setIndex(listOf(from)); g.boundingSphere = from.boundingSphere; flat.set(name, g); if (own_) { const gone = () => { from.removeEventListener('dispose', gone); flat.delete(name); g.dispose(); }; from.addEventListener('dispose', gone); } return g;
  }
  const hairTo = (c, near, far) => { if (c.press) { near = c.press(near); far = c.press(far, true); } c.hair.geometry = near; if (c.hair.userData.edge) c.hair.userData.edge.geometry = near; c.away.geometry = far; c.away.traverse(o => { if (o !== c.away && o.isSkinnedMesh) o.geometry = far; }); };

  const free = c => (c.own ? hairTo(c, c.ownHair, c.ownFar) : hairTo(c, geo[`${c.who}_hair`], geo[`${c.who}_far`])), under = (c, ids) => (c.own ? hairTo(c, pressed(c.who, ids, false, c.ownHair), c.ownFar) : hairTo(c, pressed(c.who, ids, false), pressed(c.who, ids, true)));

  // users of a shape: who takes something off gives it back; a few stay for when it goes on again
  function off(c) { const k = kept.get(c.wearKey); if (c.wear) c.wear.visible = false; if (k && --k.users < 1 && kept.size > 6) { k.g.dispose(); kept.delete(c.wearKey); } c.wearKey = ''; }
  const idsOf = c => (c.mist || !c.look ? [] : SLOTS.map(s => (s === 'head' && c.press ? '' : c.look[s])).filter((k, i) => WEAR_ID[k]?.slot === SLOTS[i] && !LEFT_OUT[c.who]?.includes(SLOTS[i])));
  function dress(c) {
    const ids = idsOf(c), sign = l => `${c.who}${c.own ? '+' : ''}|${l.join()}`, key = ids.length ? sign(ids) : ''; c.aside = ids.some(k => WEAR_ID[k].slot === 'back'); if (c.bones.x_lid) c.bones.x_lid.scale.setScalar(c.aside || c.caped ? 0.0001 : 1); // two things on one back do not fit
    if (key === (c.wearKey || '') && (!key || c.wear?.parent === c.model)) { if (key && (c.own || c.press)) under(c, ids); else if (c.press) free(c); c.wearing = null; return; } if (!key) { off(c); free(c); c.wearing = null; return; }
    c.wearing = get().then(() => {
      if (c.gone || !idsOf(c).length || sign(idsOf(c)) !== key) return; off(c); let k = kept.get(key); if (!k) kept.set(key, k = { g: build(c.who, ids, false, !!c.own), users: 0 }); k.users++; c.wearKey = key;
      const back = ids.find(i => WEAR_ID[i].slot === 'back'), h = S.hinge[back] || [], all = info[c.who].bones, ch = all.find(b => b[0] === 'chest'), f = fitOf(c.who, c.own).back; const hd = all.find(b => b[0] === 'head'), H = fitOf(c.who, c.own).hat; c.brim = BRIM[ids[0]] || null; c.fold = [0, 0]; LOOSE.forEach((b, i) => { const o = h[i] || [0, 0, 0], q = c.bones[b], up = i > 1, to = up ? hd : ch, x = up ? H[0] + (i === 2 ? 1 : -1) * BRIM.straw[0] * H[3] : f[0] + o[0], y = up ? H[1] : f[1] + o[1], z = up ? H[2] : f[2] + o[2]; q.position.set(x - to[2], y - to[3], z - to[4]); q.quaternion.identity(); q.scale.setScalar(1); c.skeleton.boneInverses[all.length + i].makeTranslation(-x, -y, -z); });
      if (c.wear?.parent !== c.model) { const m = c.wear = new THREE.SkinnedMesh(k.g, S.mat); m.name = 'wear'; m.bind(c.skeleton, new Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; c.model.add(m); const l = look.outline?.(m, 0.85); if (l) m.userData.edge = l; } // one mesh a person, for ever: only its shape changes
      c.wear.geometry = k.g; if (c.wear.userData.edge) c.wear.userData.edge.geometry = k.g; c.wear.visible = true; far(c); under(c, ids); c.sway = { x: 0, z: 0, vx: 0, vz: 0 };
    }).catch(e => { console.warn('sky: without clothes', e?.message || e); });
  }
  // WORN (combat/view_worn.js): a helmet on: the hat waits, the hair goes flat (f makes flat hair of hair); f null: as it was
  function helmet(c, f) { c.press = f; if (c.gone || !c.model) return; if (idsOf(c).length) { dress(c); if (c.wear?.visible) under(c, idsOf(c)); } else { dress(c); free(c); } }
  const far = c => { for (const m of [c.wear, c.armour]) { const l = m?.userData.edge; if (l) l.visible = !c.isFar && look.tier !== 'low'; } };
  // ---------------------------------------------------------------- what moves by itself
  function flutter(back, a, b, t, w) { // w: { speed, fall, glide }
    if (back === 'kitten') { const k = 1 + 0.018 * Math.sin(t * 1.6); a.scale.set(1 + (k - 1) * 0.6, k, k); }
  }
  // TROPHY: who stands still for a moment is lifted a hand above the ground; the wings open once and breathe. Only the picture: nobody jumps, walks or falls differently
  let land = null;
  const HOVER = { wait: 1.5, rise: .45, high: .24 }, still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function hover(c, dt, a, b, t, w, p, busy) {
    const calm = !busy && !!p.ground && w.speed < .15 && !w.glide && !p.sit; if (!calm) c.asked = 0; else if ((c.asked = (c.asked || 0) - dt) <= 0) { const q = c.root.position; c.asked = .5; c.room = roomAt(land, q.x, q.y, q.z); } // twice a second, only while you stand
    const rest = calm && c.room; c.idle = rest ? (c.idle || 0) + dt : 0; const up = c.idle > HOVER.wait ? 1 : 0;
    if (still) { c.up = up; c.hover = 0; a.rotation.set(0, up ? -.3 : -.62, -.34); b.rotation.set(0, up ? .3 : .62, .34); return; } // less movement asked for: folded, or half open while you stand; nothing lifts, spreads or breathes
    c.up = Math.max(0, Math.min(1, (c.up || 0) + (up ? dt / HOVER.rise : -dt / .16))); const k = c.up * c.up * (3 - 2 * c.up), since = c.idle - HOVER.wait, once = up ? Math.sin(Math.min(1, since / .9) * Math.PI) : 0;
    c.hover = k * (HOVER.high + .02 * Math.sin(t * 1.9)); const y = .62 * (1 - k) + k * (.06 * Math.sin(t * 1.9)) - .28 * once - (w.glide ? .4 : 0), z = -.34 * (1 - k) + .10 * once;
    a.rotation.set(0, -y, z); b.rotation.set(0, y, -z);
  }
  function fold(c, dt) { // where does the arm go through the height of the brim, and how far out: so much of the brim bends up
    const f = fitOf(c.who, c.own).hat, all = info[c.who].bones, hd = all.find(b => b[0] === 'head'), y = f[1] - hd[3] - 0.01, r = c.brim[0] * f[3], out = c.brim[1] * f[3];
    for (let i = 0; i < 2; i++) { const s = i ? 'r' : 'l'; let want = 0; [['forearm_' + s, 'hand_' + s], ['hand_' + s, 'fingers_' + s]].forEach(([a, b]) => {
      c.bones.head.worldToLocal(v2.setFromMatrixPosition(c.bones[a].matrixWorld)); c.bones.head.worldToLocal(n.setFromMatrixPosition(c.bones[b].matrixWorld)); const lo = Math.min(v2.y, n.y), hi = Math.max(v2.y, n.y) + 0.09, k = Math.max(0, Math.min(1, (y - v2.y) / ((n.y - v2.y) || 1e-3))), x = Math.abs(v2.x + (n.x - v2.x) * k), z = v2.z + (n.z - v2.z) * k, near = Math.max(0, Math.min(1, (hi - y + 0.06) / 0.08)) * (lo < y + 0.12 ? 1 : 0);
      if (Math.hypot(x, z) < out + 0.07) want = Math.max(want, near * Math.acos(Math.max(0.05, Math.min(1, (x - 0.045 - r) / (out - r))))); }); c.fold[i] += (want - c.fold[i]) * (c.fresh ? 1 : Math.min(1, dt * 14)); const o = c.bones[LOOSE[2 + i]]; o.rotation.set(0, 0, (i ? -1 : 1) * c.fold[i]); o.updateMatrixWorld(true); }
  }
  function move(c, dt, t, p, busy = false) {
    if (!c.look) return; // his own head or his whole person is still under way (people.js: dress): nothing hangs on him yet
    if (c.look.back !== 'sundown' || !c.wearKey) c.hover = c.up = c.idle = 0; if (!c.wearKey) return; if (c.brim) fold(c, dt); const back = c.look.back, a = c.bones.w_1, b = c.bones.w_2, w = { speed: Math.hypot(p.vx || 0, p.vz || 0), fall: p.vy || 0, glide: !!p.glide };
    if (back === 'lamp') { // hangs straight down whatever he does, a little late
      const s = c.sway, h = Math.min(dt, 1 / 30); c.bones.chest.getWorldQuaternion(q); n.copy(c.vel || v.set(0, 0, 0)); if (!s) return; const gx = -(n.x - (s.px ?? n.x)) / Math.max(dt, 1e-3) * 0.05 - n.x * 0.03, gz = -(n.z - (s.pz ?? n.z)) / Math.max(dt, 1e-3) * 0.05 - n.z * 0.03; s.px = n.x; s.pz = n.z; const lim = x => Math.max(-0.7, Math.min(0.7, x));
      s.vx += ((lim(gx) + 0.03 * Math.sin(t * 1.3) - s.x) * 60 - s.vx * 5) * h; s.vz += ((lim(gz) + 0.03 * Math.cos(t * 1.7) - s.z) * 60 - s.vz * 5) * h; s.x += s.vx * h; s.z += s.vz * h; v2.set(-s.x, 1, -s.z).normalize().applyQuaternion(q.invert()); a.quaternion.setFromUnitVectors(v.set(0, 1, 0), v2);
    } else if (back === 'sundown') hover(c, dt, a, b, t, w, p, busy); else flutter(back, a, b, t, w); if (back === 'sundown' || back === 'wings') { const k = c.mounted ? .0001 : 1; a.scale.setScalar(k); b.scale.setScalar(k); } /* on an animal no wings on your back */ a.updateMatrixWorld(true); b.updateMatrixWorld(true);
  }
  // ---------------------------------------------------------------- by itself, turning in the light of a chest
  async function show(id) {
    const k = WEAR_ID[id]; if (k?.slot === 'cloth') return roll(k); if (!k || !SLOTS.includes(k.slot)) return null; await get(); const g = build('lan', [id], true), group = new THREE.Group(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.computeBoundingBox(); const b = g.boundingBox, m = new THREE.Mesh(g, S.mat), turn = new THREE.Group(); m.castShadow = true;
    m.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); turn.add(m); group.add(turn); if (k.slot === 'back') turn.rotation.y = Math.PI; look.outline?.(m, 0.85); // the side that is worth seeing to the front
    return { group, h: b.max.y - b.min.y, r: Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2, update() {}, dispose() { group.removeFromParent(); g.dispose(); } };
  }
  async function roll(k) { // a roll of the cloth, its end hanging down
    const map = await picture('wear_cloth'), left = k.n === 6 ? 0 : 0.5, P = [], U = [], I = [], add = (L, w) => { const o = P.length / 3; L.forEach(([y, z, u], i) => { for (const s of [-1, 1]) { P.push(s * w, y, z); U.push(left + 0.004 + (s + 1) / 2 * 0.492, u); } if (i) { const a = o + i * 2; I.push(a - 2, a - 1, a, a - 1, a + 1, a); } }); }, r = 0.075, L = [];
    for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 4 - Math.PI / 2, q = r * (0.55 + 0.45 * i / 40); L.push([0.36 + Math.cos(a) * q, Math.sin(a) * q, i / 40 * 0.5]); } for (let i = 1; i <= 10; i++) L.push([0.36 + r * Math.cos(-Math.PI / 2) - i * 0.035, -r - 0.012 * Math.sin(i * 0.7), 0.5 + i * 0.05]); add(L, 0.2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, look.toon({ kind: 'cloth', map, side: THREE.DoubleSide })), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.48, 12).rotateZ(Math.PI / 2), look.toon({ kind: 'wood', color: '#9a6a3c' })), group = new THREE.Group(), turn = new THREE.Group(); rod.position.y = 0.36; turn.rotation.y = Math.PI; m.castShadow = rod.castShadow = true; turn.add(m, rod); group.add(turn); look.outline?.(rod, 0.8);
    return { group, h: 0.45, r: 0.25, update() {}, dispose() { group.removeFromParent(); g.dispose(); rod.geometry.dispose(); map.dispose(); } };
  }
  return { dress, move, helmet, set land(C) { land = C; }, far, show, off, get, get sheet() { return S; }, dispose() { for (const k of kept.values()) k.g.dispose(); for (const g of flat.values()) g.dispose(); S?.mat.dispose(); S?.map.dispose(); } };
}
