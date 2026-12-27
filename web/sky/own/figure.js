// ECHO ISLES, your own hero: puts it on a figure of people.js. The clothes stay those of who you wear; the head, the hair, the skin and the build are yours.
//   const O = createOwn(look, { geo, info, special, kindOf })      O.need(look): a promise while the head is still under way, or null
//   O.dress(c, look)     after every change of clothes; without look.own everything is as it was
//   O.hair(c, far)       the hair of this figure for wear.js (hats press it flat), or null
// Shapes and pictures are shared by everybody who has the same; what nobody wears any more leaves the memory.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { loadPack } from '../look.js';
import { keyOf, HAIR, OWN_FIT } from './record.js';
import { skull, growHair } from './hair.js';
import { buildBody, buildFace } from './shape.js';
import { paintFace, colours, EYES, CLOSED, EYE_Y } from './face.js';
import { whole } from '../whole.js';

const PACK = new URL('../assets/xin.pack', import.meta.url).href, HEAD = OWN_FIT; // the head everybody's own hero begins with: plain, with room for a whole face on its sheet
const WAS = { lan: '#EECFB8', bo: '#CB9776', xin: '#F2C59F', asami: '#FCD0AF', masker: '#F2C59F' }; // the skin as it is painted on the clothes

export function createOwn(look, { geo, info, special, unpack }) {
  const shapes = new Map(), pics = new Map(), mats = new Map(); let S = null, coming = null; const ready = () => !!geo[`${HEAD}_head`];
  const need = l => (!l.own || ready() ? null : coming ||= loadPack(PACK).then(p => { p.scene.traverse(o => { if (o.isMesh && !geo[o.name]) geo[o.name] = unpack(o.geometry); }); Object.assign(info, p.scene.userData); }).catch(e => { coming = null; console.warn('sky: no head of your own', e?.message || e); }));
  function hold(M, k, make) { let q = M.get(k); if (!q) { M.set(k, q = { v: make(), n: 0 }); } M.delete(k); M.set(k, q); return q; } // the last one used stands last
  function trim(M, most) { for (const [k, q] of M) { if (M.size <= most) break; if (q.n < 1) { q.v.dispose(); M.delete(k); } } }
  const lend = (from, over) => { const g = new THREE.BufferGeometry(); for (const k in from.attributes) if (!/^(edge|smooth)/i.test(k)) g.setAttribute(k, from.attributes[k]); g.setIndex(whole(from)); for (const k in over) g.setAttribute(k, over[k]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.7); return g; };
  function normals(g, from) { // the seams of the picture stay unseen: only the change is turned, not the whole normal
    const a = lend(from, {}), b = g; a.deleteAttribute('normal'); a.computeVertexNormals(); const was = a.attributes.normal, keep = from.attributes.normal; b.deleteAttribute('normal'); b.computeVertexNormals(); const now = b.attributes.normal, o = new Float32Array(now.count * 3), v = new THREE.Vector3(); for (let i = 0; i < now.count; i++) { v.set(keep.getX(i) + now.getX(i) - was.getX(i), keep.getY(i) + now.getY(i) - was.getY(i), keep.getZ(i) + now.getZ(i) - was.getZ(i)).normalize(); o[i * 3] = v.x; o[i * 3 + 1] = v.y; o[i * 3 + 2] = v.z; } b.setAttribute('normal', new THREE.BufferAttribute(o, 3)); a.dispose(); return b;
  }
  const three = a => new THREE.BufferAttribute(a, 3);
  const body = (who, k) => hold(shapes, `b|${who}|${k}`, () => { const g = geo[`${who}_body`]; const o = normals(lend(g, { position: three(buildBody(g.attributes, info[who].bones, k)) }), g); o.setIndex(headless(g, who)); return o; });
  const plainFace = () => hold(shapes, 'plain', () => { // the head with its picture put right: the back of it no longer shows the whole face between two dots
    const g = geo[`${HEAD}_head`], uv = g.attributes.uv, p = g.attributes.position, I = [...whole(g).array], more = [], n = p.count, U = []; for (let i = 0; i < n; i++) { const x = uv.getX(i), y = uv.getY(i), low = x < 0.045 && y < 0.045 && p.getY(i) < 1.27; U.push(low ? 0.978 : x, low ? 0.018 : y); }
    for (let i = 0; i < I.length; i += 3) { const u = [0, 1, 2].map(j => U[I[i + j] * 2]); if (Math.max(...u) - Math.min(...u) > 0.5) for (let j = 0; j < 3; j++) { more.push(I[i + j]); U.push(0.018, 0.018); I[i + j] = n + more.length - 1; } }
    const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) { const a = g.attributes[k], s = a.itemSize, A = new (k === 'skinIndex' ? Uint8Array : Float32Array)((n + more.length) * s); for (let i = 0; i < n + more.length; i++) for (let j = 0; j < s; j++) A[i * s + j] = a.getComponent(i < n ? i : more[i - n], j); o.setAttribute(k, new THREE.BufferAttribute(A, s)); }
    o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); o.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1)); return o; });
  const head = o => hold(shapes, `h|${o.nose}|${o.jaw}`, () => { const g = plainFace().v; return normals(lend(g, { position: three(buildFace(g.attributes.position, o.nose, o.jaw)) }), g); });
  const hairOf = o => hold(shapes, `l|${o.hair}`, () => { S ||= skull(head({ nose: 0, jaw: 0 }).v); const q = growHair(S, HAIR[o.hair][0]), g = new THREE.BufferGeometry(); g.setAttribute('position', three(q.position)); g.setAttribute('normal', three(q.normal)); g.setAttribute('uv', new THREE.BufferAttribute(q.uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(q.skinIndex, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(q.skinWeight, 4)); g.setIndex(new THREE.BufferAttribute(q.index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.7); return g; });
  // from afar: the plain figure without its own head
  const headless = (g, who) => { // without what hangs on the head of who the clothes belong to: her ears with their rings, his far away face
    const sj = g.attributes.skinIndex, sw = g.attributes.skinWeight, all = info[who].bones, top = all.findIndex(b => b[0] === 'head'), under = all.map((b, i) => { let k = i; while (k >= 0 && k !== top) k = all[k][1]; return k === top; }), mine = i => { let s = 0; for (let j = 0; j < 4; j++) if (under[sj.getComponent(i, j)]) s += sw.getComponent(i, j); return s > 0.5; }, I = [], X = whole(g); for (let i = 0; i < X.count; i += 3) { const t = [X.getX(i), X.getX(i + 1), X.getX(i + 2)]; if (!t.every(mine)) I.push(...t); } return I; };
  const far = who => hold(shapes, `f|${who}`, () => { const g = geo[`${who}_far`], o = lend(g, {}); o.setIndex(headless(g, who)); return o; });

  const picture = (paint) => { const k = document.createElement('canvas'), t = new THREE.CanvasTexture(k); paint(k); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t; }, screen = () => typeof document !== 'undefined' && !!document.createElement;
  const none = () => new THREE.Texture();
  const faceOf = (o, big) => hold(pics, `f|${big}|${keyOf(o, ['skin', 'hair', 'tone', 'brow', 'eye', 'iris', 'nose', 'mouth', 'dots', 'scar', 'beard'])}`, () => (screen() ? picture(k => paintFace(k, o, big)) : none()));
  const lock = o => hold(pics, `h|${o.tone}|${o.hair < 2 ? o.skin : ''}`, () => (screen() ? picture(k => paintLock(k, colours(o), o)) : none()));
  function change(m, name, edits, own) { // the same material with a few words of its shader changed
    const q = m.clone(), base = m.onBeforeCompile, key = m.customProgramCacheKey; q.onBeforeCompile = function (p) { base.call(this, p); Object.assign(p.uniforms, own); for (const [a, b] of edits) p.fragmentShader = p.fragmentShader.replace(a, b); }; q.customProgramCacheKey = function () { return key.call(this) + name; }; return q;
  }
  const WARM = [['  vec3 sun = skSunCol', '  shade = mix( shade, vec3( 1.14, 0.97, 0.86 ) * dot( shade, vec3( 0.3, 0.5, 0.2 ) ) * 1.12, 0.78 );\n  vec3 sun = skSunCol']]; // light hair stays warm in the shade
  const mane = m => hold(mats, `mane|${m.uuid}`, () => change(m, 'mane', WARM)).v;
  function skinned(m, o, who, kind) { // the same cloth, another skin: a number for the shader, no new picture
    return hold(mats, `${kind}|${m.uuid}|${o.skin}|${who}`, () => { const t = new THREE.Color(`rgb(${colours(o).skin.join()})`), w = new THREE.Color(WAS[who]); t.setRGB(t.r / w.r, t.g / w.g, t.b / w.b);
      return change(m, 'own', [['uniform vec4 skP;', 'uniform vec4 skP; uniform vec3 skOwn;'], ['#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix( vec3( 1.0 ), skOwn, smoothstep( 0.76, 0.66, diffuseColor.a ) * smoothstep( 0.50, 0.56, diffuseColor.a ) );']], { skOwn: { value: t } }); }).v;
  }
  function let_(c) { c.ownFace?.dispose(); c.ownFace = null; for (const q of c.ownUses || []) q.n--; c.ownUses = null; }
  function dress(c, l, { skin, put, big }) {
    const o = ready() ? l.own : null, had = c.own; if (!o && !had) return; let_(c); c.own = o;
    if (!o) { c.body.geometry = geo[`${c.who}_body`]; c.head.geometry = geo[`${c.who}_head`]; c.hair.geometry = geo[`${c.who}_hair`]; c.away.geometry = geo[`${c.who}_far`]; c.hair.visible = !c.isFar; c.head.material.map = c.face; c.near = [c.body, c.hair, c.head]; c.closed = null; edges(c); trimAll(); return; }
    const use = [body(c.who, o.build), head(o), hairOf(o), far(c.who), faceOf(o, big), lock(o)]; for (const q of use) q.n++; c.ownUses = use; const [b, h, r, f, p, k] = use.map(q => q.v);
    c.body.geometry = b; c.head.geometry = h; c.hair.geometry = r; c.away.geometry = f; c.ownHair = r; c.ownFar = f; c.near = [c.body]; c.hair.visible = c.head.visible = true; if (c.isFar) c.body.visible = false;
    const t = p.clone(); t.repeat.copy(c.face.repeat); t.offset = c.face.offset; t.needsUpdate = screen(); /* his own window on the sheet */ c.ownFace = t; c.head.material.map = t; c.sight.skEyes.value.set(...EYES); c.sight.skMouth.value = EYES[4]; c.sight.skEye.value = EYE_Y; c.closed = CLOSED;
    put(c.hair, mane(skin('tress', k))); edges(c); trimAll();
  }
  const edges = c => { for (const m of [c.body, c.head, c.hair, c.away]) { const l = m.userData.edge; if (l) l.geometry = m.geometry; } };
  function trimAll() { trim(shapes, 14); trim(pics, 8); trim(mats, 24); }
  return { need, dress, skinned, off: let_, ready };
}

function paintLock(k, C, o) { // one lock from its root (above) to its end: darker at the root, strands of a lighter and a darker tone
  k.width = 128; k.height = 256; const g = k.getContext('2d'), c = (v, m, a = 1) => `rgba(${v.map(x => Math.round(Math.min(255, x * m + (m > 1 ? (m - 1) * 26 : 0)))).join()},${a})`, short = [0.30, 0.80][o.hair] ?? 1, h = C.hair.map((v, i) => v * short + C.skin[i] * (1 - short)), q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, c(h, 0.66)); q.addColorStop(0.35, c(h, 0.95)); q.addColorStop(0.75, c(h, 1.12)); q.addColorStop(1, c(h, 0.98)); g.fillStyle = q; g.fillRect(0, 0, 128, 256);
  let seed = 977; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const x = rnd() * 128, w = 1 + rnd() * 3.5, y = rnd() * 60, m = rnd() < 0.5 ? 0.72 : 1.26; g.strokeStyle = c(h, m, 0.32); g.lineWidth = w; for (const d of [-128, 0, 128]) { g.beginPath(); g.moveTo(x + d, y); g.bezierCurveTo(x + d + 4, 90, x + d - 4, 170, x + d + (rnd() - 0.5) * 6, 256 - rnd() * 40); g.stroke(); } }
}
