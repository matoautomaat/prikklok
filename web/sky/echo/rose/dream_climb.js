// THE DREAM CLIMB: hangs the pieces of dream_plan.js in the night for as long as you climb, and looks after who climbs: the golden thread shines to
// the next piece, every piece sings its note of the lullaby, and who falls is back on the last piece that stands still. No clock, nothing to lose.
// The door halfway opens by itself, the last one too; behind it lies the round floor at the top, which is there from the beginning until dispose():
//   const D = createDream(X)             X: what every part of a land gets (main.js need_)
//     D.open({ from }), D.close()          the pieces are there, for you; and gone again. from: a garden to begin at (else what this phone still knows)
//     D.on, D.at, D.top                    are they there; the piece you stood on last (-1 = none); do you stand on the floor at the top
//     D.near, D.wish, D.onLeave            the one button, the line at the top, and what `Wake up` does
//     D.chime(n)                           note n of the music box: heard softly, and seen as light that runs up over the pieces
//     D.update(dt) every picture, D.dispose() for good
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { layout, hang, doorOf, FLOOR, SONG, TEXTS } from './dream_plan.js';
import * as SH from './dream_shapes.js';
import { dreamSheet } from './dream_paint.js';

const { sin, cos, min, max, hypot, exp, PI } = Math, ease = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
const MOON = [-.13, .2, -.97]; // where it stands: dream_sky.js
export const DEEP = 5; // so far below where you should be, and you are brought back

export function createDream(X) {
  const { w, C, p, t, ui, cam } = X, look = X.look || w.look, KEY = 'wolkentuin.dream.2.' + (X.save?.who || 'me'); t.add?.(TEXTS);
  const P = layout(), last = P.length - 1, half = P.findIndex(q => q.door), door = doorOf(P[last]), foot = { x: P[0].x, y: P[0].y, z: P[0].z };
  let H = null, G = null, own = [], on = false, at = -1, T = 0, near = null, back = null, open = 0, wide = 0, gone = false, sung = -1, still = 0, floor = null, top = false, beat = 0, beatT = 9, seen = at, wasX = 0, wasZ = 0; const told = new Set(), M = {};
  const sound = (n, o) => X.audio?.play?.(n, o), low = i => min(P[max(0, i)].low, P[min(last, i + 1)].low), rest = q => (q.kind === 'flight' ? { x: q.x + sin(q.h) * (q.hz - .7), y: q.y, z: q.z + cos(q.h) * (q.hz - .7) } : { x: q.x, y: q.y, z: q.z });
  const sing = i => sound('note', { n: 5 + SONG[i], on: 'bl', vol: .8 });
  const keep = i => { if (visitor) return; try { if (i == null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, i); } catch { /* a private window */ } }, kept = () => { try { const i = +localStorage.getItem(KEY); return P[i]?.kind === 'garden' && i > 2 ? i : 0; } catch { return 0; } };

  // ------------------------------------------------------------ the picture
  const map = dreamSheet(look.tier === 'low'), mat = look.toon({ map, vertexColors: true, kind: 'cloth', glow: .42, rim: 1.6 }), roses = look.toon({ map, vertexColors: true, kind: 'plain', glow: .5, alphaTest: .4, side: THREE.DoubleSide }); if (map) own.push(map); else roses.visible = false; // no sheet: plain colours, and no roses, for uncut they are boards
  const rows = (x, z, r, from) => { const l = [], n = Math.ceil(2 * PI * r / 1.1); for (let i = 0; i < n; i++) { const b = (i + .5) / n * 2 * PI; if (Math.acos(cos(b)) > from) l.push({ x: x + sin(b) * (r - .4), y: FLOOR.y, z: z + cos(b) * (r - .4) }); } return l; }; // the roses open in a round hole when they stand between the lens and you (world.js opens)
  function build() {
    G = new THREE.Group(); G.name = 'dream'; G.userData.first = 1; /* its paint is made ready before anything else that waits (look.js) */ const O = new THREE.Object3D(), place = q => { O.position.set(q.x, q.y, q.z); O.rotation.set(0, q.h, 0); O.updateMatrix(); return O.matrix.clone(); };
    const leafy = (l, name) => { const g = SH.merged(l.map(q => [SH.hedge(q), place(q)]), MOON), m = new THREE.Mesh(g, roses); m.name = name; m.receiveShadow = true; own.push(g); G.add(m); return m; }, mesh = (g, name) => { const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; own.push(g); G.add(m); look.outline?.(m, .8); return m; };
    let pack = [], packs = 0; const wrap = late => { if (pack.length) { const m = mesh(SH.merged(pack, MOON), 'dream ' + packs++); if (late) M.late = m; } pack = []; }; M.live = [];
    for (const q of P) { if (q.last) wrap(); if (q.late && !P[q.i - 1].late) wrap(); if (!q.late && P[q.i - 1]?.late) wrap(true); const still = q.kind === 'garden' || q.kind === 'step' || q.kind === 'flight'; if (still) { pack.push([SH[q.kind](q), place(q)]); if (q.kind === 'garden' && !q.late) wrap(); } else { const m = mesh(SH[q.kind](q), 'dream ' + q.kind); m.position.set(q.x, q.y, q.z); m.rotation.y = q.h; M.live.push({ q, m }); } } wrap(); M.end = G.children.at(-1); const yard = P.filter(q => q.kind === 'garden'); leafy(yard.filter(q => !q.late && !q.last), 'dream roses'); M.endRose = leafy(yard.filter(q => q.last), 'dream last roses'); w.opens?.(M.endRose, rows(P[last].x, P[last].z, P[last].r, .86)); w.opens?.(G.getObjectByName('dream roses'));
    const D = doorOf(P[half]); M.leaf = mesh(SH.leaf(1.5, 2.44, 1, true), 'dream door'); M.leaf.position.set(D.x - cos(D.h) * .75, D.y, D.z + sin(D.h) * .75); M.leaf.rotation.y = D.h; M.leaves = [-1, 1].map(s => { const m = mesh(SH.leaf(1.66, 3.81, -s), 'dream last door'); m.position.set(door.x + cos(door.h) * 1.66 * s, door.y, door.z - sin(door.h) * 1.66 * s); m.rotation.y = door.h; return { m, s }; }); for (const m of [M.end, ...M.leaves.map(l => l.m)]) w.opens?.(m); // the last door too: it stands behind you when she comes, right before the lens
    const { g, way } = SH.thread(P); own.push(g); M.way = way; M.u = { T: { value: 0 }, at: { value: 0 }, until: { value: half + .4 } };
    const tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: M.u, vertexShader: 'attribute float at, thin; varying float a, h, d; void main() { a = at; h = thin; vec4 m = modelViewMatrix * vec4(position, 1.0); d = -m.z; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform float T, at, until; varying float a, h, d; void main() { float k = .34; vec3 c = vec3(.98, .74, .30); if (a > -1.) { if (a > until) discard; float n = smoothstep(at - .3, at + .1, a) * (1. - smoothstep(at + 1.2, at + 2., a)), run = smoothstep(.75, 1., fract(a * .5 - T * .35 )); k = (a < at - .5 ? .14 : .30) + n * .6 + run * .3; c = mix(c, vec3(1., .93, .68), max(n * .6, run)); } else if (a < -15.) { c = vec3(.80, .06, .13); k = .85; } gl_FragColor = vec4(c, min(1., k * h) * (a < -1. ? smoothstep(3., 10., d) : smoothstep(1.5, 5., d)) * (1. - smoothstep(60., 110., d)));\n#include <colorspace_fragment>\n}' });
    own.push(tm); const tw = new THREE.Mesh(g, tm); tw.name = 'dream thread'; tw.renderOrder = 5; tw.frustumCulled = false; G.add(tw);
    const N = 96, dg = new THREE.BufferGeometry(); M.pos = new Float32Array(N * 3); M.siz = new Float32Array(N); dg.setAttribute('position', new THREE.BufferAttribute(M.pos, 3).setUsage(THREE.DynamicDrawUsage)); dg.setAttribute('siz', new THREE.BufferAttribute(M.siz, 1).setUsage(THREE.DynamicDrawUsage)); M.px = { value: 500 }; const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: M.px }, vertexShader: 'attribute float siz; uniform float px; varying float soft; void main() { soft = siz < 0. ? 1. : 0.; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = abs(siz) * px / max(.5, -m.z); }', fragmentShader: 'varying float soft; void main() { float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; gl_FragColor = vec4(vec3(1., .80, .42) * mix(pow(1. - r, 2.2) * .7 + pow(max(0., 1. - r * 3.), 2.), pow(1. - r, 1.8) * .30, soft), 1.);\n#include <colorspace_fragment>\n}' });
    own.push(dg, dm); M.dots = new THREE.Points(dg, dm); M.dots.name = 'dream light'; M.dots.frustumCulled = false; M.dots.renderOrder = 6; G.add(M.dots); w.scene.add(G);
  }
  const size = new THREE.Vector2(); let nd = 0; const dot = (x, y, z, s) => { if (nd < 96) { M.pos.set([x, y, z], nd * 3); M.siz[nd++] = s; } };

  // ------------------------------------------------------------ there and gone
  const solidLate = yes => { for (const q of P) if (q.late) for (const s of H.of[q.i]) s.gone = !yes; };
  let visitor = false; // you are only with a friend who dreams: all doors stand open, and nothing is remembered as your own climb
  function start({ from, guest = false } = {}) { if (on || gone) return; on = true; visitor = guest; top = false; if (!G) build(); G.visible = true; for (const m of G.children) m.visible = true; H = hang(C, P); at = -1; sung = -1; seen = from ?? (guest ? 0 : kept()); open = guest || seen > half ? 1 : 0; wide = 0; M.want = false; solidLate(open > 0); M.leafSolid = H.of[half].find(s => s.part === 'leaf'); M.lastSolid = H.of[last].find(s => s.part === 'last'); M.leafSolid.gone = open > 0; back = null; }
  function close() { if (!on) return; on = false; near = null; back = null; H.away(); H = null; G.visible = false; if (p.ground?.dream >= 0) p.ground = null; }
  async function to(i) { const q = rest(P[i]), b = P[min(last, i + 1)]; if (i > half) { open = max(open, .01); } await X.hop?.({ ...q, yaw: Math.atan2(b.x - q.x, b.z - q.z) }); }

  function stand(i) { // you stand on piece i
    const q = P[i]; if (i !== sung) { still = 0; sing(i); X.fx?.burst?.('sparkle', p.x, p.y + .4, p.z); sung = i; }
    if (visitor && at < 0) { at = i; while (at > 0 && !P[at].safe) at--; } /* set down on a piece that moves: who falls comes back to the last one that stands still */ if (q.safe) { at = i; if (q.kind === 'garden' && i > seen) { seen = i; keep(i); } }
    const n = P[i + 1]?.kind; if ((n === 'bed' || n === 'lamp') && !told.has(n)) { told.add(n); ui.say(t('dream.' + n), { ms: 3400 }); }
  }
  function upstairs() { if (visitor) { at = last; return; } /* your friend may still be on the way: it all stays */ if (top) return; top = true; at = last; X.fx?.burst?.('sparkle', p.x, p.y + .6, p.z); keep(null); seen = 0; for (const l of H.of.slice(0, last)) for (const s of l) s.gone = true; for (const m of G.children) m.visible = m === M.end || m === M.endRose || M.leaves.some(l => l.m === m); } // up there: the way behind you is no longer needed, only the door still stands
  // you fell: back on the last piece that stands still, with your face to the next one
  function fell() { const q = P[at], r = rest(q); p.last = { ...r }; p.calm = 0; p.fallsHere = 0; p.dead = .3; back = at; sound('fold', { vol: .5 }); }
  // the lens turns softly to the next piece while you stand on one: in a narrow picture it would lie outside. Whoever turns the picture by hand is left alone
  let hand = 0; function lead(i, dt) {
    if (!cam) return; hand = cam.hands > 0 ? 1.5 : max(0, hand - dt); const n = P[i + 1]; if (hand > 0 || !n) return; const s = H.of[n.i][0], d = Math.atan2(s.cx - p.x, s.cz - p.z) - cam.yaw, a = Math.atan2(sin(d), cos(d)); cam.yaw += max(-1.8, min(1.8, a * 3)) * dt;
  }
  function watch(dt) {
    if (back != null) { if (p.dead > 0) return; const n = P[min(last, back + 1)], a = Math.atan2(n.x - p.x, n.z - p.z); p.yaw = a; if (cam) cam.yaw = a; back = null; wasX = p.x; wasZ = p.z; return; }
    const far = hypot(p.x - wasX, p.z - wasZ); wasX = p.x; wasZ = p.z; const g = p.ground, i = g?.dream >= 0 ? g.dream : null; if (far > 12 && i == null) { at = -1; return; } if (g === floor) { upstairs(); return; } // something took you elsewhere: the map, the button that brings you back
    if (i != null) { still = hypot(p.vx, p.vz) < .4 ? still + dt : 0; stand(i); lead(i, dt); return; } still = 0; if (p.sprung != null && !g && p.vy > 0) { const b = H.of.findIndex(l => l[0]?.id === p.sprung); if (b >= 0 && b !== sung) { sing(b); sung = b; } }
    if (at < 0 || p.dead > 0) return; if (p.y < low(at) - DEEP || g && p.y < P[at].low - 1.5) fell();
  }
  function offers() {
    near = null; if (p.dead > 0 || top) return; const put = (id, icon, use) => { near = { id, d: 1, x: p.x, y: p.y, z: p.z, icon, label: t(id), name: t('dream.name'), use }; };
    if (at === 0 && seen > 2 && still > .3) put('dream.up', 'top', () => to(seen)); else if (still > 5 && P[at]?.kind === 'garden') put('dream.wake', 'stepdown', () => { still = 0; D.onLeave?.(); });
  }
  // on the floor at the top, before, in and after the fight: who walks off the edge stands on it again
  function edge() { const d = hypot(p.x - FLOOR.x, p.z - FLOOR.z); if (p.dead > 0 || p.ground || p.y > FLOOR.y - DEEP || p.y < FLOOR.y - 40 || d > FLOOR.r + 16 || on && !top) return; const k = (FLOOR.r - 4) / max(d, 1); p.last = { x: FLOOR.x + (p.x - FLOOR.x) * k, y: FLOOR.y, z: FLOOR.z + (p.z - FLOOR.z) * k }; p.calm = 0; p.fallsHere = 0; p.dead = .3; sound('fold', { vol: .5 }); }
  function update(dt) {
    if (gone) return; T += dt; beatT += dt; if (!on) { edge(); return; } watch(dt); if (top) edge(); offers(); M.u.T.value = T; const here = max(at, sung < at + 4 && sung > at ? sung : at); M.u.at.value += (max(0, here) - M.u.at.value) * (1 - exp(-4 * dt));
    if (!open && at === half && hypot(p.x - P[half].x - sin(P[half].h) * 1.2, p.z - P[half].z - cos(P[half].h) * 1.2) < 2.6) { open = .001; M.leafSolid.gone = true; solidLate(true); sound('glide', { vol: .6 }); ui.say(t('dream.half'), { ms: 3200 }); }
    if (open > 0 && open < 1) open = min(1, open + dt / 1.1); if (open > 0) { M.leafSolid.gone = true; solidLate(true); } const k = ease(open); M.leaf.rotation.y = P[half].h - k * 1.9; M.late.visible = open > 0 && !top; M.late.position.y = (k - 1) * 7; M.u.until.value = half + .4 + k * (last - half);
    if (!M.want && at === last && hypot(p.x - door.x, p.z - door.z) < 3.6) { M.want = true; sound('glide', { vol: .7 }); }
    if (M.want !== wide > 0 || M.want && wide < 1) wide = max(0, min(1, wide + (M.want ? dt : -dt) / 1.3)); M.lastSolid.gone = wide > .5; for (const l of M.leaves) l.m.rotation.y = door.h + l.s * 1.75 * ease(wide);
    nd = 0; if (top) { M.dots.visible = false; return; } if (w.renderer?.getDrawingBufferSize) M.px.value = w.renderer.getDrawingBufferSize(size).y;
    for (const { q, m } of M.live) { const s = H.of[q.i][0]; m.position.set(s.cx, s.cy, s.cz); if (q.kind === 'clock') m.rotation.y = s.cyaw; if (q.kind === 'bed') { const e = s.hitT == null ? 9 : X.W.t - s.hitT, b = e < .8 && e >= 0 ? sin(e * 16) * exp(-5 * e) : 0; m.scale.set(1 + b * .1, 1 - b * .35, 1 + b * .1); m.position.y -= max(0, b) * .12; } if (q.kind === 'lamp' && hypot(q.x - p.x, q.z - p.z) < 34) for (let i = 0; i < SH.FLAMES; i++) { const [x, y, z] = SH.flameAt(q, i), c = cos(q.h), n = sin(q.h); dot(s.cx + x * c + z * n, s.cy + y, s.cz - x * n + z * c, .5 + .05 * sin(T * 7 + i * 2)); } }
    const i = min(last, max(0, here) + 1), n = H.of[i][0], q = P[i]; if (at < last && !(q.late && !open)) { const y = q.y + (q.kind === 'flight' ? -1 : 0) + 1.25 + .12 * sin(T * 2); dot(n.cx, y, n.cz, 1.5 + .25 * sin(T * 3)); dot(n.cx, y, n.cz, .5); } if (at < last) for (let j = 0; j < 3; j++) { M.way.getPoint(min(1, (max(0, here) + ((T * .45 + j / 3) % 1) * 1.3) / last), V); dot(V.x, V.y, V.z, .42); }
    for (const q of P) { if (q.late && !open) continue; const d = hypot(q.x - p.x, q.y - p.y, q.z - p.z); if (d > 38) continue; const j = q.i - max(0, here), hit = j >= 0 && j < 4 && beat % 4 === j ? exp(-beatT * 2.6) : 0, s = H.of[q.i][0]; const z = (max(q.hx, q.hz) * 1.4 + .5) * (1 + hit * .6) * (1 - d / 60); dot(s.cx, (q.kind === 'flight' ? (q.y + q.low) / 2 : s.cy) - (q.kind === 'garden' ? q.r * .5 : .25) - z * .42, s.cz, -z * 1.15 * (1 + hit * .3)); if (hit > .05) dot(s.cx, q.y + .5 + beatT * 1.3, s.cz, 1.1 * hit); } // every piece in the soft light of the music box; the note of now lights one after the other
    if (at >= last - 4) dot(door.x + sin(door.h) * .5, door.y + 1.9, door.z + cos(door.h) * .5, 2.6 + .2 * sin(T * 1.7)); M.dots.geometry.setDrawRange(0, nd); M.dots.geometry.attributes.position.needsUpdate = M.dots.geometry.attributes.siz.needsUpdate = true;
  }
  const V = new THREE.Vector3();
  const D = { open: start, close, update, onLeave: null, forget: () => { keep(null); seen = 0; }, to, plan: P, door, last, foot,
    chime(n) { beat = n; beatT = 0; const m = SONG[n % SONG.length]; if (n % 4 !== 3) sound('note', { n: 5 + m, on: 'bl', vol: .55, off: at >= last - 3 && n % 8 === 5 ? -1 : 0 }); }, // near the last door one note is wrong, and again, and again
    get on() { return on; }, get top() { return top; }, get at() { return at; }, get seen() { return seen; }, get near() { return on ? near : null; }, get solids() { return H?.of; }, get group() { return G; }, get arena() { return A; }, get floor() { return floor; },
    get wish() { return { key: 'dream.' + (at >= last ? 'last' : 'go'), text: [at >= last ? 'dream.last' : 'dream.go'], icon: 'top' }; },
    dispose() { if (gone) return; close(); gone = true; if (!lands) { floor.away(); if (p.ground === floor) p.ground = null; } G?.removeFromParent(); A.removeFromParent(); for (const o of own) o.dispose(); own = []; } };
  // the floor at the top
  const lands = C.solids.find(q => q.kind === 'cyl' && q.x === FLOOR.x && q.z === FLOOR.z && q.y === FLOOR.y && q.r === FLOOR.r); // the land has it already (places/haunt.js: SEAT): never two floors in one place, or nobody knows that you arrived
  floor = lands || C.more({ look: 'none', name: 'dream', dream: -9, kind: 'cyl', x: FLOOR.x, y: FLOOR.y, z: FLOOR.z, r: FLOOR.r, h: 1 }); const A = new THREE.Mesh(SH.arena(FLOOR.r), look.toon({ map, vertexColors: true, kind: 'cloth', glow: .3, rim: 1.6 })), AR = new THREE.Mesh(SH.ring(FLOOR.r), roses); AR.name = 'dream floor roses'; AR.receiveShadow = true; own.push(AR.geometry); w.opens?.(AR, rows(FLOOR.x, FLOOR.z, FLOOR.r, .39)); A.add(AR); A.name = 'dream floor'; A.userData.first = 1; A.position.set(FLOOR.x, FLOOR.y - .02, FLOOR.z); A.receiveShadow = true; own.push(A.geometry); w.scene.add(A);
  return D;
}
