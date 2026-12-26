// ECHO ISLES: what you find once and keep for ever. Lucky cats that wave, big treasure chests with something fixed in them, the awning
// you can jump on, the soft dots that show where a jumping pad brings you, and Asami on her tea terrace. The rules are in
// rules/treasures.js, the places in places/isles.js (C.cats, C.treasures, C.pads, C.tea), the shapes in finds_shapes.js.
//   createFinds({ w, C, me, p, fx, audio, ui, t, lang, store, save, you, sky }) -> { near, update(dt, cam, night), dispose() }
//     near: { id, d, x, z, icon, label, name, use } or null: what the one button can do here
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { P } from '../sim.js';
import { PEOPLE } from '../people.js';
import { CATS, PERSON, chestOf, found, catsOf, strongest, wearName } from './rules/treasures.js';
import { WEAR_ID, LEFT_OUT } from './rules/wear.js';
import { createJoinFilm } from './joinfilm.js';
import { catShape, catLight, CAT_NEAR, waving, awningShape, trimShape } from './finds_shapes.js';

const SEE = 44, BODY = 30, BIG = 72, HAND = 1.15, SHOWN = 9, HINGE = [0, 0.44, -0.33], SIZE = 1.42, MOST = 14; // metres, seconds, how much bigger than a small chest, how many cats are drawn at once. Further than BODY a cat is only a glint
const TINTS = ['#ffffff', '#ffd878', '#ffffff', '#ffc9bd', '#ffffff', '#c9e8dc']; // porcelain, gold, a blush, celadon
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = k => k * k * (3 - 2 * k), back = k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;

export function createFinds({ w, C, me, p, fx, audio, ui, t, lang, store, save, you, sky, lens = null }) {
  const group = new THREE.Group(), own = [], look = w.look, i18n = lang === 'zh' ? 1 : 0, of = q => (Array.isArray(q) ? q[i18n] ?? q[0] : q ?? ''); group.name = 'finds'; w.scene.add(group);
  const U = look.U, M = new THREE.Matrix4(), R = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3(), F = new THREE.Vector3();
  const put = (x, y, z, yaw, s, rx = 0, sy = s, rz = 0) => M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, yaw, rz)), S.set(s, sy, s));
  const crowd = (geometry, material, n, cast) => { const m = new THREE.InstancedMesh(geometry, material, n); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = true; group.add(m); own.push(m); return m; };
  const done = (m, n, near = 0, far = 99) => { m.count = n; m.visible = n > 0 && near < far; if (m.visible) m.instanceMatrix.needsUpdate = true; if (m.dark ??= m.castShadow) m.castShadow = near < (w.quiet?.level ? 6 : 11); }; // a shadow only close by: each is a drawing more
  const seen = (o, d, y = 0) => d < 5 || (o.x - camX) * F.x + (o.y + y - camY) * F.y + (o.z - camZ) * F.z > Math.max(-1.5, d * 0.4); let camX = 0, camY = 0, camZ = 0; // not what is behind you or far to the side
  const has = () => found(store.state); let mine = has(), T = 0, near = null, tick = 0, closed = false, quiet = 0;

  // Tells the server and says what is new. Without a connection we do not wait: the store already knows it is yours and sends it later. Only a real no throws
  async function tell(what, id) {
    const was = has(), sent = store.do(what, { id }); sent.catch(() => {}); let bell; try { await Promise.race([sent, new Promise(ok => { bell = setTimeout(ok, 900); })]); } finally { clearTimeout(bell); }
    mine = has(); const plus = k => mine.owned[k].filter(q => !was.owned[k].includes(q)); return { again: what === 'cat' && was.cats.includes(id), wear: plus('wear'), people: plus('people') };
  }

  // ------------------------------------------------------------ the cats
  const known = new Set(CATS.map(c => c.id)), cats = C.cats.filter(c => known.has(c.id)).map((c, i) => ({ ...c, i, took: 0, vis: 0, tint: new THREE.Color(TINTS[i % TINTS.length]), rung: 0 }));
  const plain = look.tier === 'low', cg = plain ? catLight() : catShape(), cg2 = catLight(plain), cm = waving(look.toon({ vertexColors: true, kind: 'plain', glow: 0.16, gloss: 6 })), catM = crowd(cg, cm, MOST, true), catF = crowd(cg2, cm, MOST, false); own.push(cg, cg2, cm); catM.name = 'cats'; catF.name = 'cats far';
  for (const c of cats) { if (c.yaw == null) { const a = (C.areas || []).find(q => q.key === c.area); c.yaw = a ? Math.atan2(a.x - c.x, a.z - c.z) : 0; } }
  async function take(c) {
    c.took = 0.001; audio.play?.('find'); audio.play?.('note', { n: 7, on: 'bl', vol: 0.8 }); fx.burst?.('sparkle', c.x, c.y + 0.5, c.z);
    try { const r = await tell('cat', c.id); if (closed || r.again) return; ui.say(t('find.cat', { n: catsOf(store.state), of: CATS.length }), { icon: 'luck', ms: 2600 }); if (r.wear.length) setTimeout(() => { if (!closed) gift(r); }, 1500); }
    catch { mine = has(); if (!mine.cats.includes(c.id)) { c.took = 0; c.wait = T + 12; } } // it sits there again, and waits a moment
  }
  // so many cats, and this is yours: it turns in the air before you, and one button puts it on
  function gift(r) { const id = r.wear[0], a = me.yaw; if (id) reveal({ x: me.x + Math.sin(a) * 1.6, y: me.y + 0.7, z: me.z + Math.cos(a) * 1.6, id }); }

  // ------------------------------------------------------------ the chests
  const chests = C.treasures.filter(c => chestOf(c.id)).map((c, i) => ({ ...c, i, open: 0, on: 0, busy: false })), part = n => (w.pieces.has?.(n) ? w.pieces.parts(n) : []), many = Math.max(1, chests.length);
  const tg = trimShape(), gold = look.toon({ vertexColors: true, kind: 'metal', glow: 0.1 }); own.push(tg);
  // only the wood throws a shadow: the bands and corners lie on it, and each shadow is a drawing more
  const body = [...part('chest').map(q => crowd(q.geometry, q.material, many, q.name === 'wood')), crowd(tg, gold, many, false)], lids = part('chest_lid').map(q => crowd(q.geometry, q.material, many, q.name === 'wood')), all = [...body, ...lids]; body[body.length - 1].name = 'trim';
  // further away the whole chest is one drawing instead of seven, shut or open: all its parts that share one sheet of paint
  const NEAR = 20, CLOSE = 8 /* SPEED: in a fight sooner */, paint = part('chest').at(-1)?.material, away = [0, 1].map(k => {
    const turn = new THREE.Matrix4().compose(new THREE.Vector3(...HINGE), new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.9 * k, 0, 0)), new THREE.Vector3(1, 1, 1)), out = { position: [], normal: [], uv: [], color: [] }, v = new THREE.Vector3();
    for (const [name, m] of [['chest', null], ['chest_lid', turn]]) for (const q of part(name)) if (q.material.map === paint.map) { const A = q.geometry.attributes, I = q.geometry.index; for (let j = 0; j < (I ? I.count : A.position.count); j++) { const i = I ? I.getX(j) : j; v.fromBufferAttribute(A.position, i); if (m) v.applyMatrix4(m); out.position.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, i); if (m) v.transformDirection(m); out.normal.push(v.x, v.y, v.z); out.uv.push(A.uv.getX(i), A.uv.getY(i)); out.color.push(...(A.color ? [A.color.getX(i), A.color.getY(i), A.color.getZ(i)] : [1, 1, 1])); } }
    const g = new THREE.BufferGeometry(); for (const n in out) g.setAttribute(n, new THREE.Float32BufferAttribute(out[n], n === 'uv' ? 2 : 3)); own.push(g); const o = crowd(g, paint, many, false); o.name = 'chest far'; return o;
  }), an = [0, 0];
  async function open(c) {
    if (c.busy) return; c.busy = true; audio.play?.('chest'); let r = null; try { r = await tell('chest', c.id); } catch { c.busy = false; ui.say(t('say.later'), { icon: 'chest' }); return; }
    if (closed) return; const q = chestOf(c.id); c.on = T; fx.burst?.('sparkle', c.x, c.y + 1, c.z);
    setTimeout(() => { if (closed) return; audio.play?.('gem'); reveal({ x: c.x, y: c.y + 0.75, z: c.z, id: q.gives, chest: c, people: r.people }); }, 1300); c.busy = false;
  }

  // ------------------------------------------------------------ something comes out: it rises, turns, says its name
  let G = null; const parcel = () => { const g = new THREE.Group(), a = new THREE.BoxGeometry(0.42, 0.3, 0.42).translate(0, 0.15, 0), b = new THREE.BoxGeometry(0.44, 0.31, 0.09).translate(0, 0.155, 0); own.push(a, b); g.add(new THREE.Mesh(a, look.toon({ kind: 'cloth', color: '#c8402f' })), new THREE.Mesh(b, look.toon({ kind: 'metal', color: '#f2b63c' }))); return { group: g, h: 0.32, r: 0.3, dispose() { g.removeFromParent(); } }; };
  async function reveal(o) {
    drop(); const g = G = { ...o, T: 0, out: 0, thing: null, name: of(wearName(o.id)) }; let thing = null; try { thing = await w.people.wear?.(o.id); } catch { /* it is yours all the same */ }
    if (closed || G !== g) { thing?.dispose?.(); return; } g.thing = thing || parcel(); g.size = clamp(0.95 / Math.max(g.thing.h || 0.5, (g.thing.r || 0.3) * 1.6), 0.5, 3.2); g.thing.group.visible = false; group.add(g.thing.group);
    g.mesh = []; g.thing.group.traverse(o => { if (o.isMesh) g.mesh.push(o); }); // look.js keeps something new unseen until the graphics card is ready for it: only then it rises
  }
  function risen(o) {
    ui.say(o.name, { icon: 'chest', ms: 5200 }); for (const [i, id] of (o.people || []).entries()) setTimeout(() => { if (!closed) ui.say(t('find.joins', { name: of(PERSON[id]?.name) }), { icon: 'person', ms: 4200 }); }, 5600 + i * 4400);
  }
  function drop() { if (!G) return; G.thing?.group.removeFromParent(); G.thing?.dispose?.(); G = null; }
  function wear() { const q = WEAR_ID[G?.id]; if (!q) return; const s = q.slot === 'cloth' ? { palette: q.n } : q.slot === 'umbrella' ? { umbrella: q.n } : { [q.slot]: q.id }; save.setLook({ ...save.look, ...s }); w.people.dress(you, save.look); audio.play?.('finish'); fx.burst?.('sparkle', me.x, me.y + 1.5, me.z); G.out = Math.max(G.out, 0.001); }

  // ------------------------------------------------------------ the awning, and where a pad brings you
  const pads = (C.pads || []).map(q => { const s = C.solids.find(z => z.id === q.id); return { ...q, s, k: 0, up: q.v * q.v / 2 / P.G }; }), cloth = pads.find(q => q.look === 'awning'); let awn = null, hit = cloth?.s?.hitT, hitAt = -9;
  if (cloth) { const g = awningShape(0.75); awn = new THREE.Mesh(g, look.toon({ vertexColors: true, kind: 'cloth', side: THREE.DoubleSide })); awn.position.set(cloth.x, cloth.y, cloth.z); awn.castShadow = awn.receiveShadow = true; awn.name = 'awning'; group.add(awn); own.push(g); }

  // ------------------------------------------------------------ soft points of light, one stroke for all
  const N = 150, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), gg = new THREE.BufferGeometry(), px = { value: 500 }, size = new THREE.Vector2(); own.push(gg); let nd = 0;
  for (const [k, a, n] of [['position', pos, 3], ['col', col, 3], ['siz', siz, 1]]) gg.setAttribute(k, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
  const halo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { px, fogNear: U.fogNear, fogFar: U.fogFar },
    vertexShader: 'attribute vec3 col; attribute float siz; uniform float px, fogNear, fogFar; varying vec3 c; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); c = col * (1.0 - 0.7 * smoothstep(fogNear, fogFar, -m.z)) * smoothstep(0.4, 1.8, -m.z); gl_Position = projectionMatrix * m; gl_PointSize = siz * px / max(0.5, -m.z); }',
    fragmentShader: 'varying vec3 c; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(min(c * (pow(1.0 - r, 2.2) * 0.55 + pow(max(0.0, 1.0 - r * 2.6), 2.0)), vec3(0.85)), 1.0);\n#include <colorspace_fragment>\n}' });
  own.push(halo); const dots = new THREE.Points(gg, halo); dots.frustumCulled = false; dots.renderOrder = 6; dots.name = 'finds light'; group.add(dots);
  const WARM = new THREE.Color('#ffd98a'), PALE = new THREE.Color('#fff3cf'), MINT = new THREE.Color('#b9f5e4');
  const dot = (x, y, z, c, a, s) => { if (nd >= N || a < 0.01) return; pos[nd * 3] = x; pos[nd * 3 + 1] = y; pos[nd * 3 + 2] = z; col[nd * 3] = c.r * a; col[nd * 3 + 1] = c.g * a; col[nd * 3 + 2] = c.b * a; siz[nd++] = s; };

  // ------------------------------------------------------------ Asami: she drinks tea high on the crags when the sun goes down
  const tea = C.tea, A = { c: null, x: 0, y: 0, z: 0, yaw: 0, k: 0, said: 0, seen: false, leave: 0, wave: 0, met: false, whole: null, n: 0, w: 0 }, rest = { vx: 0, vy: 0, vz: 0, dead: 0, stun: 0, ground: { look: 'stone' }, jumps: 0 }, unseen = { ...rest, dead: 1 }, AX = { x: 0, y: 0, z: 0, yaw: 0, gx: 0, gz: 0, face: 'happy' };
  const film = createJoinFilm(lens);
  const evening = () => { const h = sky?.()?.hour ?? 0.6; return h >= 0.48 && h < 0.99; }, alone = () => tea && PEOPLE.asami && PERSON.asami.live && !mine.owned.people.includes('asami') && save.look.who !== 'asami';
  function asami(dt) {
    if (!tea) return; const d = Math.hypot(me.x - tea.x, me.z - tea.z), here = d < 64 && ((alone() && evening()) || (A.c && A.leave > 0));
    if (A.leave > 0 && ((A.leave -= dt) <= 0 || save.look.who === 'asami') && A.c) { fx.burst?.('petals', tea.x, tea.y + 1, tea.z); w.people.remove('asami'); A.c = null; return; }
    if (!here) { if (A.c && d > 72) { w.people.remove('asami'); A.c = null; } if (!A.c && alone() && !evening() && d < 2.6 && Math.abs(me.y - tea.y) < 1.5) offer('tea', d, tea.x, tea.z, 'map', t('do.wonder'), '', () => ui.say(t('find.tea'), { icon: 'dusk', ms: 4200 })); if (!A.c) return; }
    if (!A.c) { A.c = w.people.make('asami', { who: 'asami' }); A.yaw = tea.yaw || 0; Object.assign(A, { whole: null, n: 0, w: 0, x: tea.x, y: tea.y, z: tea.z }); }
    if (!whole(dt)) return w.people.pose(A.c, unseen, A.x, A.y, A.z, A.yaw, dt, T, AX); // still loading: not her umbrella alone
    const want = d < 7 ? Math.atan2(me.x - A.x, me.z - A.z) : tea.yaw || 0; let q = want - A.yaw; while (q > Math.PI) q -= Math.PI * 2; while (q < -Math.PI) q += Math.PI * 2; A.yaw += q * Math.min(1, dt * 3);
    if (!A.met && d < 7) { A.met = true; A.wave = 1.9; w.people.play(A.c, 'wave'); } if (d > 16) A.met = false; if (A.wave > 0 && (A.wave -= dt) <= 0) w.people.play(A.c, null); // she sees you and greets, once each time you come
    AX.x = A.x; AX.y = A.y; AX.z = A.z; AX.yaw = A.yaw; w.people.pose(A.c, rest, A.x, A.y, A.z, A.yaw, dt, T, AX); w.people.detail(A.c, d > 24);
    if (d < 2.8 && Math.abs(me.y - A.y) < 1.5 && T > A.said && A.leave <= 0) offer('asami', d, A.x, A.z, 'person', t('find.talk'), 'Asami', talk);
  }
  // all of her is there: her pack is loaded and the graphics card is ready for every part (look.js keeps a part unseen until then; the umbrella is ready long before)
  function whole(dt) {
    if (A.whole === A.c || !A.c.model) return true; if (!(A.c.model.visible && A.c.look?.who === 'asami')) { A.n = A.w = 0; return false; }
    let all = ++A.n > 2; A.c.root?.traverse(o => { if (o.isMesh && !o.layers.mask) all = false; }); if (!all && (A.w += dt) < 8) return false; A.whole = A.c; return true;
  }
  async function talk() {
    A.said = T + 4; audio.play?.('pick'); let r = null; try { r = await tell('meet', 'asami'); } catch { ui.say(t('say.later'), { icon: 'person' }); return; } if (closed) return;
    if (mine.owned.people.includes('asami')) { A.wave = 2.4; w.people.play(A.c, 'wave'); film.play(A, me); audio.play?.('finish'); fx.burst?.('petals', A.x, A.y + 1.4, A.z); ui.say(t('find.asami.yes'), { icon: 'person', ms: 5200 }); A.leave = 9; if (r.wear.length) setTimeout(() => { if (!closed) gift(r); }, 5200); }
    else ui.say(t(A.seen ? 'find.asami.again' : 'find.asami.no', { n: PERSON.asami.level, best: strongest(store.state.creatures) }), { icon: 'person', ms: 6500 }); A.seen = true;
  }
  function offer(id, d, x, z, icon, label, name, use) { if (!near || d < near.d) near = { id, d, x, z, icon, label, name, use }; }

  // ------------------------------------------------------------ every picture
  function update(dt, cam, night = 0) {
    T += dt; near = null; nd = 0; px.value = w.renderer.getDrawingBufferSize(size).y; if ((tick -= dt) < 0) { tick = 0.7; mine = has(); } quiet -= dt;
    const flash = 0.55 + 0.45 * night, ground = !!p.ground; cam.getWorldDirection(F); camX = cam.position.x; camY = cam.position.y; camZ = cam.position.z;
    let n = 0, m = 0, close = 99; for (const c of cats) {
      const dx = c.x - me.x, dz = c.z - me.z, dy = c.y - me.y, d = Math.hypot(dx, dz); if (d > SEE || (!c.took && mine.cats.includes(c.id))) { c.vis = 0; continue; }
      if (c.took) { c.took += dt; if (c.took > 1.15) { c.vis = 0; if (mine.cats.includes(c.id)) c.took = 0; continue; } } else if (d < HAND && Math.abs(dy) < 1.5 && !(T < c.wait)) take(c);
      c.vis = Math.min(1, c.vis + dt * 2.5); const j = c.took ? clamp(c.took / 0.42) : 0, f = c.took ? ease(clamp((c.took - 0.42) / 0.6)) : 0, s = c.vis * clamp((SEE - d) / 6) * (1 - f * 0.82);
      const x = c.x + (me.x - c.x) * f, z = c.z + (me.z - c.z) * f, y = c.y + Math.sin(j * Math.PI * 0.5) * 0.75 * (1 - f) + (me.y + 1.05 - c.y) * f, look2 = d < 9 && !c.took ? Math.atan2(-dx, -dz) : c.yaw; let q = look2 - (c.a ??= c.yaw); while (q > Math.PI) q -= Math.PI * 2; while (q < -Math.PI) q += Math.PI * 2; c.a += q * Math.min(1, dt * 2.4); if (c.took) c.a += dt * 9;
      const gl = Math.max(0, Math.sin(T * 1.3 + c.i * 2.4)) ** 8; dot(x + 0.1, y + 0.34, z, PALE, (0.12 + 0.55 * gl) * flash * s, 0.5 + gl * 0.35); dot(x, y + 0.35, z, WARM, (0.13 + 0.22 * night) * s, 1.7);
      if (!c.took && d < 8 && Math.abs(dy) < 6 && T > c.rung && quiet < 0) { c.rung = T + 3.2 + Math.random() * 2.5; quiet = 0.8; const v = 0.32 * (1 - d / 9); audio.play?.('note', { n: 9 + (c.i % 3), on: 'bl', vol: v }); setTimeout(() => { if (!closed) audio.play?.('note', { n: 11 + (c.i % 3), on: 'bl', vol: v * 0.7 }); }, 170); }
      if (n + m >= MOST || d > BODY || !seen(c, d)) continue; const mesh = c.took || d < CAT_NEAR + (c.near ? 0.6 : 0) ? catM : catF, k = (c.near = mesh === catM) ? n++ : m++; close = Math.min(close, d); const hop = c.took ? 0 : Math.max(0, Math.sin(T * 2.2 + c.i)) ** 12 * 0.05; mesh.setMatrixAt(k, put(x, y + hop, z, c.a, Math.max(0.001, s * clamp((BODY - d) / 4)))); mesh.setColorAt(k, c.tint);
    } done(catM, n, close); done(catF, m); if (n) catM.instanceColor.needsUpdate = true; if (m) catF.instanceColor.needsUpdate = true;
    // chests: shut they glimmer, a taken one stays open
    n = 0; close = 99; an[0] = an[1] = 0; for (const c of chests) {
      const d = Math.hypot(c.x - me.x, c.z - me.z); if (d > BIG) continue; const got = mine.treasures.includes(c.id); c.open += ((got ? 1 : 0) - c.open) * Math.min(1, dt * (c.on && T - c.on < 4 ? 1.7 : 6)); const q = c.on ? T - c.on : 99, wob = !got && d < 5 ? Math.max(0, Math.sin(T * 2.6)) ** 10 * 0.03 : 0;
      if (seen(c, d) && d > (w.quiet?.level ? CLOSE : NEAR)) { const k = got ? 1 : 0; away[k].setMatrixAt(an[k]++, put(c.x, c.y, c.z, c.yaw, SIZE)); }
      else if (seen(c, d)) { close = Math.min(close, d); put(c.x, c.y, c.z, c.yaw, SIZE, 0, SIZE, wob); for (const m of body) m.setMatrixAt(n, M); R.copy(M); put(...HINGE, 0, 1, -1.9 * c.open).premultiply(R); for (const m of lids) m.setMatrixAt(n, M); n++; }
      if (!got) { dot(c.x, c.y + 0.7, c.z, WARM, 0.3 + 0.08 * Math.sin(T * 1.8 + c.i), 3.2); if (d < 2.7 && Math.abs(c.y - me.y) < 1.8 && ground && !c.busy) offer(c.id, d, c.x, c.z, 'chest', t('do.open'), '', () => open(c)); }
      else if (q < 9) { const a = clamp(q / 0.9) * clamp((9 - q) / 2.5); dot(c.x, c.y + 0.75, c.z, WARM, 0.85 * a, 3.6); for (let i = 0; i < 9; i++) { const k = (T * 0.42 + i / 9) % 1, b = i * 2.4 + T * 0.8; dot(c.x + Math.sin(b) * (0.2 + k * 0.45), c.y + 0.6 + k * 1.9, c.z + Math.cos(b) * (0.2 + k * 0.45), i % 2 ? PALE : WARM, a * Math.sin(k * Math.PI) * 0.8, 0.34); } }
    } for (const m of all) done(m, n, close); for (const k of [0, 1]) done(away[k], an[k]);
    // what came out
    if (G?.thing) {
      const g = G, o = g.thing, far = Math.hypot(g.x - me.x, g.z - me.z); if (!g.on && ((g.n = (g.n || 0) + 1) > 2 && g.mesh.every(m => m.layers.mask) || (g.wait = (g.wait || 0) + dt) > 4)) { g.on = true; risen(g); } if (g.on) g.T += dt; if (!g.out && (g.T > SHOWN || far > 7)) g.out = 0.001; if (g.out) g.out += dt / 0.55; if (g.out >= 1) drop(); else {
        const k = clamp(g.T / 0.9), e = ease(g.out || 0), s = g.size * Math.max(0.01, back(k)) * (1 - e * 0.85), y = g.y + 0.95 * ease(k) + Math.sin(g.T * 1.8) * 0.04; o.group.visible = true; o.group.position.set(g.x + (me.x - g.x) * e, y + (me.y + 1.2 - y) * e, g.z + (me.z - g.z) * e); o.group.rotation.y = g.T * 1.25; o.group.scale.setScalar(s); o.update?.(T);
        const h = y + (o.h || 0.4) * s * 0.5; dot(g.x, h, g.z, WARM, 0.4 * k * (1 - e), 2.4); if (!g.out && g.T > 0.8 && WEAR_ID[g.id] && !LEFT_OUT[save.look.who]?.includes(WEAR_ID[g.id].slot)) offer('wear', 0.3, g.x, g.z, 'check', t('find.wear'), '', wear); }
    }
    // the pads: when you come near you see where they bring you
    for (const q of pads) {
      const d = Math.hypot(q.x - me.x, q.z - me.z), on = d < 8 && me.y > q.y - 3.5 && me.y < q.y + 1.2 && ground; q.k += ((on ? 1 : 0) - q.k) * Math.min(1, dt * (on ? 3 : 5)); if (q.k < 0.02) continue;
      const [x, y, z] = q.to, top = Math.max(q.y + q.up, y + 0.5), a = Math.sqrt(top - q.y), b = Math.sqrt(top - y), T0 = a / (a + b); for (let i = 0; i < 13; i++) { const k = (i + (T * 1.1) % 1) / 13, u = k < T0 ? 1 - k / T0 : (k - T0) / (1 - T0), h = k < T0 ? top - (top - q.y) * u * u : top - (top - y) * u * u; dot(q.x + (x - q.x) * k, h + 0.25, q.z + (z - q.z) * k, MINT, q.k * Math.sin(Math.min(1, k * 1.15) * Math.PI) ** 0.5, 0.46); }
      for (let i = 0; i < 6; i++) { const b = i * 1.047 + T * 0.7; dot(x + Math.sin(b) * 0.7, y + 0.15, z + Math.cos(b) * 0.7, MINT, q.k * 0.9, 0.46); }
    }
    if (awn) { const d = Math.hypot(cloth.x - me.x, cloth.z - me.z); awn.visible = d < BIG && seen(cloth, d); awn.castShadow = d < 24; if (cloth.s && cloth.s.hitT !== hit) { hit = cloth.s.hitT; hitAt = T; } const q = T - hitAt; awn.position.y = cloth.y - (q < 1.2 ? Math.cos(q * 17) * Math.exp(-q * 5) * 0.3 : 0); }
    asami(dt);
    for (const k of ['position', 'col', 'siz']) gg.attributes[k].needsUpdate = nd > 0; gg.setDrawRange(0, nd); dots.visible = nd > 0;
  }
  return {
    get near() { return near; }, update, cats, chests, pads, get shown() { return G; }, reveal,
    dispose() { closed = true; film.stop(); drop(); if (A.c) w.people.remove('asami'); w.scene.remove(group); for (const o of own) o.dispose?.(); },
  };
}
