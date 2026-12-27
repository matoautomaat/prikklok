// THE DREAM CLIMB: hangs the pieces of plan.js in the air above the wood of the haunted house, for as long as the dream lasts, and looks after who
// climbs: the golden thread shines to the next piece, every piece sings its note of the lullaby, and who falls is back on the last piece that
// stands still. No clock, nothing to lose. The door halfway opens by itself; the last one is for whoever comes after this (the fight):
//   const D = await createDream(X)        X: what every part of a land gets (main.js need_)
//     D.open({ from })     the pieces are there, for you. from: a garden to begin at (else what this phone still knows)
//     D.close()            and gone again. D.dispose() for good
//     D.on, D.at           is it there; the piece you stood on last (-1 = not yet climbing), D.last = the number of the top
//     D.door               { x, y, z, h }: the middle of the last door, h = the way you go through it
//     D.onTop = f          called when somebody asks to open the last door. Without it the door only hums. D.unlock(true) turns its leaves
//     D.near, D.wish       the one button and the line at the top, for echo/haunt.js.  D.update(dt) every picture
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { layout, hang, doorOf, FROM, SONG, TEXTS } from './plan.js';
import * as SH from './shapes.js';

const { sin, cos, min, max, hypot, exp, PI } = Math, ease = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
export const DEEP = 5; // so far below where you should be, and you are brought back

export function createDream(X) {
  const { w, C, p, t, ui, cam } = X, look = X.look || w.look, KEY = 'wolkentuin.dream.1.' + (X.save?.who || 'me'); t.add?.(TEXTS);
  const y0 = X.ground ?? groundOf(C, FROM.x, FROM.z), P = layout(y0), last = P.length - 1, half = P.findIndex(q => q.door), door = doorOf(P[last]), foot = { x: FROM.x - sin(FROM.h) * .8, y: y0, z: FROM.z - cos(FROM.h) * .8 };
  let H = null, G = null, own = [], on = false, at = -1, T = 0, near = null, back = null, open = 0, wide = 0, gone = false, sung = -1, still = 0, seen = at, wasX = 0, wasZ = 0; const told = new Set(), M = {};
  const sound = (n, o) => X.audio?.play?.(n, o), low = i => min(P[max(0, i)].low, P[min(last, i + 1)].low), rest = q => (q.kind === 'flight' ? { x: q.x + sin(q.h) * (q.hz - .7), y: q.y, z: q.z + cos(q.h) * (q.hz - .7) } : { x: q.x, y: q.y, z: q.z });
  const sing = i => sound('note', { n: 5 + SONG[i], on: 'bl', vol: .8 });
  const keep = i => { try { if (i == null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, i); } catch { /* a private window */ } }, kept = () => { try { const i = +localStorage.getItem(KEY); return P[i]?.kind === 'garden' && i > 1 ? i : 0; } catch { return 0; } };

  // ------------------------------------------------------------ the picture
  function build() {
    G = new THREE.Group(); G.name = 'dream'; G.userData.first = 1; /* its paint is made ready before anything else that waits (look.js) */ const mat = look.toon({ vertexColors: true, kind: 'cloth', glow: .2 }), O = new THREE.Object3D(), place = q => { O.position.set(q.x, q.y, q.z); O.rotation.set(0, q.h, 0); O.updateMatrix(); return O.matrix.clone(); };
    const mesh = (g, name) => { const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; own.push(g); G.add(m); look.outline?.(m, .8); return m; };
    let pack = [], packs = 0; const wrap = late => { if (pack.length) { const m = mesh(SH.merged(pack), 'dream ' + packs++); if (late) M.late = m; } pack = []; }; M.live = [];
    for (const q of P) { if (q.late && !P[q.i - 1].late) wrap(); if (!q.late && P[q.i - 1]?.late) wrap(true); const still = q.kind === 'garden' || q.kind === 'step' || q.kind === 'flight'; if (still) { pack.push([SH[q.kind](q), place(q)]); if (q.kind === 'garden' && !q.late) wrap(); } else { const m = mesh(SH[q.kind](q), 'dream ' + q.kind); m.position.set(q.x, q.y, q.z); m.rotation.y = q.h; M.live.push({ q, m }); } } wrap();
    const D = doorOf(P[half]); M.leaf = mesh(SH.leaf(1.5, 2.44, 1, true), 'dream door'); M.leaf.position.set(D.x - cos(D.h) * .75, D.y, D.z + sin(D.h) * .75); M.leaf.rotation.y = D.h; M.leaves = [-1, 1].map(s => { const m = mesh(SH.leaf(1.66, 3.81, -s), 'dream last door'); m.position.set(door.x + cos(door.h) * 1.66 * s, door.y, door.z - sin(door.h) * 1.66 * s); m.rotation.y = door.h; return { m, s }; });
    const { g, way } = SH.thread(P); own.push(g); M.way = way; M.u = { T: { value: 0 }, at: { value: 0 }, until: { value: half + .4 } };
    const tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: M.u, vertexShader: 'attribute float at, thin; varying float a, h, d; void main() { a = at; h = thin; vec4 m = modelViewMatrix * vec4(position, 1.0); d = -m.z; gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform float T, at, until; varying float a, h, d; void main() { float k = .34; vec3 c = vec3(.98, .74, .30); if (a > -1.) { if (a > until) discard; float n = smoothstep(at - .3, at + .1, a) * (1. - smoothstep(at + 1.2, at + 2., a)), run = smoothstep(.75, 1., fract(a * .5 - T * .35 )); k = (a < at - .5 ? .14 : .30) + n * .6 + run * .3; c = mix(c, vec3(1., .93, .68), max(n * .6, run)); } gl_FragColor = vec4(c, min(1., k * h) * (a < -1. ? smoothstep(3., 10., d) : smoothstep(1.5, 5., d)) * (1. - smoothstep(60., 110., d)));\n#include <colorspace_fragment>\n}' });
    own.push(tm); const tw = new THREE.Mesh(g, tm); tw.name = 'dream thread'; tw.renderOrder = 5; tw.frustumCulled = false; G.add(tw);
    const N = 48, dg = new THREE.BufferGeometry(); M.pos = new Float32Array(N * 3); M.siz = new Float32Array(N); dg.setAttribute('position', new THREE.BufferAttribute(M.pos, 3).setUsage(THREE.DynamicDrawUsage)); dg.setAttribute('siz', new THREE.BufferAttribute(M.siz, 1).setUsage(THREE.DynamicDrawUsage)); M.px = { value: 500 }; const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: M.px }, vertexShader: 'attribute float siz; uniform float px; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = siz * px / max(.5, -m.z); }', fragmentShader: 'void main() { float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; gl_FragColor = vec4(vec3(1., .80, .42) * (pow(1. - r, 2.2) * .7 + pow(max(0., 1. - r * 3.), 2.)), 1.);\n#include <colorspace_fragment>\n}' });
    own.push(dg, dm); M.dots = new THREE.Points(dg, dm); M.dots.name = 'dream light'; M.dots.frustumCulled = false; M.dots.renderOrder = 6; G.add(M.dots); w.scene.add(G);
  }
  const size = new THREE.Vector2(); let nd = 0; const dot = (x, y, z, s) => { if (nd < 48) { M.pos.set([x, y, z], nd * 3); M.siz[nd++] = s; } };

  // ------------------------------------------------------------ there and gone
  const solidLate = yes => { for (const q of P) if (q.late) for (const s of H.of[q.i]) s.gone = !yes; };
  function start({ from } = {}) { if (on || gone) return; on = true; if (!G) build(); G.visible = true; H = hang(C, P); at = -1; sung = -1; seen = from ?? kept(); open = seen > half ? 1 : 0; wide = 0; M.want = false; solidLate(open > 0); M.leafSolid = H.of[half].find(s => s.part === 'leaf'); M.lastSolid = H.of[last].find(s => s.part === 'last'); M.leafSolid.gone = open > 0; back = null; const area = C.areaAt; if (area) { C.areaAt = (x, z) => (at < 0 ? area(x, z) : area(foot.x, foot.z)); M.area = () => { C.areaAt = area; }; } /* over the roof you are not in the house */ }
  function close() { if (!on) return; on = false; near = null; back = null; M.area?.(); M.area = null; H.away(); H = null; G.visible = false; if (p.ground?.dream != null) p.ground = null; }
  async function to(i) { const q = rest(P[i]), b = P[min(last, i + 1)]; if (i > half) { open = max(open, .01); } await X.hop?.({ ...q, yaw: Math.atan2(b.x - q.x, b.z - q.z) }); }

  function stand(i) { // you stand on piece i
    const q = P[i]; if (i !== sung) { still = 0; sing(i); X.fx?.burst?.('sparkle', p.x, p.y + .4, p.z); sung = i; }
    if (q.safe) { at = i; if (q.kind === 'garden' && i > seen) { seen = i; keep(i); } }
    const n = P[i + 1]?.kind; if ((n === 'bed' || n === 'lamp') && !told.has(n)) { told.add(n); ui.say(t('dream.' + n), { ms: 3400 }); }
  }
  // you fell: back on the last piece that stands still, with your face to the next one
  function fell() { const q = P[at], r = rest(q); p.last = { ...r }; p.calm = 0; p.fallsHere = 0; p.dead = .3; back = at; sound('fold', { vol: .5 }); }
  // the lens turns softly to the next piece while you stand on one: in a narrow picture it would lie outside. Whoever turns the picture by hand is left alone
  let hand = 0; function lead(i, dt) {
    if (!cam) return; hand = cam.hands > 0 ? 1.5 : max(0, hand - dt); const n = P[i + 1]; if (hand > 0 || !n) return; const s = H.of[n.i][0], d = Math.atan2(s.cx - p.x, s.cz - p.z) - cam.yaw, a = Math.atan2(sin(d), cos(d)); cam.yaw += max(-1.8, min(1.8, a * 3)) * dt;
  }
  function watch(dt) {
    if (back != null) { if (p.dead > 0) return; const n = P[min(last, back + 1)], a = Math.atan2(n.x - p.x, n.z - p.z); p.yaw = a; if (cam) cam.yaw = a; back = null; wasX = p.x; wasZ = p.z; return; }
    const far = hypot(p.x - wasX, p.z - wasZ); wasX = p.x; wasZ = p.z; const g = p.ground, i = g?.dream; if (far > 12 && i == null) { at = -1; return; } // something took you elsewhere: the map, the button that brings you back
    if (i != null) { still = hypot(p.vx, p.vz) < .4 ? still + dt : 0; stand(i); lead(i, dt); return; } still = 0; if (p.sprung != null && !g && p.vy > 0) { const b = H.of.findIndex(l => l[0]?.id === p.sprung); if (b >= 0 && b !== sung) { sing(b); sung = b; } }
    if (at < 2 || p.dead > 0) { if (g && at >= 0) at = -1; return; } if (p.y < low(at) - DEEP || g && p.y < P[at].low - 1.5) fell();
  }
  function offers() {
    near = null; if (p.dead > 0) return; const d = hypot(p.x - foot.x, p.z - foot.z), e = hypot(p.x - door.x, p.z - door.z);
    if (at < 0 && seen > 1 && d < 3.2 && Math.abs(p.y - y0) < 1.5) near = { id: 'dream.up', d, x: P[1].x, z: P[1].z, icon: 'top', label: t('dream.up'), name: t('dream.name'), use: () => to(seen) };
    else if (at === last && e < 2.6 && wide <= 0) near = { id: 'dream.open', d: e, x: door.x, z: door.z, icon: 'hand', label: t('dream.open'), name: t('dream.last'), use: () => { if (D.onTop) D.onTop(door); else ui.say(t('dream.top'), { ms: 2600 }); } };
    else if (still > 5 && at > 1 && at < last && P[at].kind === 'garden') near = { id: 'dream.down', d: 1, x: p.x, z: p.z, icon: 'stepdown', label: t('dream.down'), name: t('dream.name'), use: () => { at = -1; still = 0; X.hop?.({ ...foot, yaw: FROM.h }); } };
  }
  function update(dt) {
    if (!on) return; T += dt; watch(dt); offers(); M.u.T.value = T; const here = max(at, sung < at + 4 && sung > at ? sung : at); M.u.at.value += (max(0, here) - M.u.at.value) * (1 - exp(-4 * dt));
    if (!open && at === half && hypot(p.x - P[half].x - sin(P[half].h) * 1.2, p.z - P[half].z - cos(P[half].h) * 1.2) < 2.6) { open = .001; M.leafSolid.gone = true; solidLate(true); sound('glide', { vol: .6 }); ui.say(t('dream.half'), { ms: 3200 }); }
    if (open > 0 && open < 1) open = min(1, open + dt / 1.1); if (open > 0) { M.leafSolid.gone = true; solidLate(true); } const k = ease(open); M.leaf.rotation.y = P[half].h - k * 1.9; M.late.visible = open > 0; M.late.position.y = (k - 1) * 7; M.u.until.value = half + .4 + k * (last - half);
    if (M.want !== wide > 0 || M.want && wide < 1) wide = max(0, min(1, wide + (M.want ? dt : -dt) / 1.3)); M.lastSolid.gone = wide > .5; for (const l of M.leaves) l.m.rotation.y = door.h + l.s * 1.75 * ease(wide);
    nd = 0; if (w.renderer?.getDrawingBufferSize) M.px.value = w.renderer.getDrawingBufferSize(size).y;
    for (const { q, m } of M.live) { const s = H.of[q.i][0]; m.position.set(s.cx, s.cy, s.cz); if (q.kind === 'clock') m.rotation.y = s.cyaw; if (q.kind === 'bed') { const e = s.hitT == null ? 9 : X.W.t - s.hitT, b = e < .8 && e >= 0 ? sin(e * 16) * exp(-5 * e) : 0; m.scale.set(1 + b * .1, 1 - b * .35, 1 + b * .1); m.position.y -= max(0, b) * .12; } if (q.kind === 'lamp' && hypot(q.x - p.x, q.z - p.z) < 34) for (let i = 0; i < SH.FLAMES; i++) { const [x, y, z] = SH.flameAt(q, i), c = cos(q.h), n = sin(q.h); dot(s.cx + x * c + z * n, s.cy + y, s.cz - x * n + z * c, .5 + .05 * sin(T * 7 + i * 2)); } }
    const i = min(last, max(0, here) + 1), n = H.of[i][0], q = P[i]; if (at < last && !(q.late && !open)) { const y = q.y + (q.kind === 'flight' ? -1 : 0) + 1.25 + .12 * sin(T * 2); dot(n.cx, y, n.cz, 1.5 + .25 * sin(T * 3)); dot(n.cx, y, n.cz, .5); } if (at < last) for (let j = 0; j < 3; j++) { M.way.getPoint(min(1, (max(0, here) + ((T * .45 + j / 3) % 1) * 1.3) / last), V); dot(V.x, V.y, V.z, .42); }
    if (at >= last - 4) dot(door.x + sin(door.h) * .5, door.y + 1.9, door.z + cos(door.h) * .5, 2.6 + .2 * sin(T * 1.7)); M.dots.geometry.setDrawRange(0, nd); M.dots.geometry.attributes.position.needsUpdate = M.dots.geometry.attributes.siz.needsUpdate = true;
  }
  const V = new THREE.Vector3();
  const D = { open: start, close, update, onTop: null, unlock(yes = true) { M.want = yes; if (yes) sound('glide', { vol: .7 }); }, forget: () => { keep(null); seen = 0; }, to, plan: P, door, last, foot,
    get on() { return on; }, get at() { return at; }, get seen() { return seen; }, get near() { return on ? near : null; }, get solids() { return H?.of; }, get group() { return G; },
    get wish() { if (!on) return null; return { key: 'dream.' + (at >= last ? 'last' : 'go'), text: [at >= last ? 'dream.last' : 'dream.go'], icon: 'top' }; },
    dispose() { gone = true; close(); G?.removeFromParent(); for (const o of own) o.dispose(); own = []; } };
  return D;
}
export const groundOf = (C, x, z) => { let y = 0; for (const s of C.solids) if (s.kind === 'land' && s.name !== 'dream' && s.sd(x, z) < 0) y = max(y, s.top(x, z)); return y; };
