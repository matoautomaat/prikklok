// 63 ALTAR OF STILL WATER, the long film. He says that you are all so loud. Two hands make a sign, and there is no sound left: black water, one drop, one ring, one bell. Where the ring has passed the world is gone,
// and in the reflection stands an altar that is not there yet. Its candles light up one after another, the stone fox opens its eyes in the water first and then above. The giant shakes, and stands still. A line of light,
// a whole second of nothing; then it slides apart like a folding screen. Two fingers: violet fire. The story: docs/spells/still-water-altar/STORY.md. The place itself: finale_63_stage.js. How a film is made: finale.js.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { altar, sky, water, tower, hands, slices, fire } from './finale_63_stage.js';
const { sin, cos, exp, min, max, PI, random, floor, pow } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
//    close · the sign · its hands meet · black water · the drop · the giant stands there · candles · the eyes · its face · quite still · the line · it slides apart · he · snap · the wall of fire · it sinks · back · the end
export const T63 = { CLOSE: 2.3, SIGN: 4.5, MEET: 5.5, VOID: 6.6, DROP: 7.5, HERE: 9.4, CANDLES: 11.9, EYES: 14, FACE: 15.7, STILL: 16.6, FRONT: 17.1, LINE: 17.5, SLIDE: 18.6, HE: 20.3, SNAP: 21.15, WALL: 21.75, SINK: 24.1, BACK: 25.1, LONG: 26.2 };
const { CLOSE, SIGN, MEET, VOID, DROP, HERE, CANDLES, EYES, FACE, STILL, FRONT, LINE, SLIDE, HE, SNAP, WALL, SINK, BACK, LONG } = T63;
export const WORDS = [[.35, 2.2, 'Loud. All of you are always so loud.', '吵。你们总是这么吵。'], [2.5, 4.35, 'Shall I show you what quiet is?', '要我让你看看，什么是安静吗？'], [MEET - .15, VOID + .1, 'Altar of Still Water.', '静水祭坛。'], [18.95, 20.9, 'One look. That is all it ever needs.', '只要一眼。从来都只要一眼。'], [SNAP + .2, 23.3, 'Burn beautifully.', '美丽地燃烧吧。']];
const VIOLET = 0x9a4dff, ROSE = 0xff6aa8, PALE = 0xe9d4ff, N = 7;
const CALM = [.1, -1.1, .2, -1.1, .8, 0, -.04, 0, 0, .02, 0, .2, -1.1, .75];
// where the lens is: [from, to, [[when, eye, look, fov, roll], ...], how]. `real`: numbers of the caster (x to his side, z towards the giant); else the numbers of the place, in sevenths of the giant's height
// The giant stands at 0,0,0 and looks at +z; he stands at z = ME with his back to the altar at z = FAR
const ME = 11, FAR = 58, SHOTS = [
  { from: 0, to: CLOSE, real: 1, keys: [[0, [1.5, 1.0, 3.1], [0, 1.18, 0], 34, .03], [CLOSE, [1.15, 1.12, 2.5], [0, 1.25, 0], 32, .015]] },
  { from: CLOSE, to: SIGN, real: 1, keys: [[CLOSE, [-.5, 1.42, 1.15], [.05, 1.38, 0], 30, -.05], [SIGN, [-.28, 1.4, 1.0], [.02, 1.39, 0], 28, -.02]] },
  { from: SIGN, to: VOID, hand: 1, keys: [[SIGN, [1.6, 1.8, 15], [0, .9, 0], 32, .05], [MEET, [.9, 1.6, 13.6], [0, 1.1, 0], 30, 0], [VOID, [.5, 1.5, 11.5], [0, 1.4, 0], 28, 0]] },
  { from: VOID, to: HERE, keys: [[VOID, [0, 5.2, 21], [0, 1.6, 0], 40, 0], [HERE, [0, 3.4, 17], [0, 2.2, 0], 40, 0]] },
  { from: HERE, to: CANDLES, keys: [[HERE, [-6.2, 3.1, -13.5], [1.5, .2, 18], 52, .02], [CANDLES, [-4.4, 2.5, -12], [1.2, 1.2, 18], 50, 0]] },
  { from: CANDLES, to: EYES, ease: 'soft', keys: [[CANDLES, [0, 1.3, 3.5], [0, 3.5, 40], 58, 0], [EYES, [0, 1.0, .5], [0, 16.5, 50], 62, 0]] },
  { from: EYES, to: FACE, keys: [[EYES, [0, 2.4, 5], [0, .2, FAR], 21, 0], [FACE, [0, 2.7, 10], [0, 2.6, FAR], 20, 0]] },
  { from: FACE, to: FRONT, face: 1, keys: [[FACE, [1.6, -.4, 5.2], [0, .1, 0], 36, .06], [FRONT, [1.1, -.2, 4.1], [0, .1, 0], 34, .02]] },
  { from: FRONT, to: HE, keys: [[FRONT, [5.5, 1.5, 14.5], [0, 3.4, 0], 46, -.02], [LINE, [5.2, 1.5, 14], [0, 3.4, 0], 46, -.02], [SLIDE, [5, 1.5, 13.6], [0, 3.4, 0], 46, -.02], [HE, [2.4, 1.1, 14.6], [0, 3.3, 0], 48, .02]] },
  { from: HE, to: WALL, he: 1, keys: [[HE, [.95, 1.28, 2.3], [-.25, 1.2, 0], 40, .03], [WALL, [.75, 1.22, 2.0], [-.22, 1.2, 0], 40, .02]] },
  { from: WALL, to: SINK, keys: [[WALL, [1.2, .9, 17.2], [0, 3.2, 4], 50, 0], [22.7, [1.4, 1.0, 19.5], [0, 4.2, 4], 52, 0], [22.72, [-30, 5.5, 42], [0, 8.5, 22], 50, 0], [SINK, [-34, 6.6, 46], [0, 9, 24], 50, 0]], ease: 'line' },
  { from: SINK, to: BACK, keys: [[SINK, [-4.5, 2.4, 21], [0, 1.5, 8], 44, 0], [BACK, [-3.8, 1.9, 19], [0, 1.4, 8], 42, 0]] },
  { from: BACK, to: LONG, real: 1, keys: [[BACK, [1.6, .8, -4.2], [.2, 1.5, 0], 46, 0], [LONG, [1.5, 1.0, -3.6], [.15, 1.4, 0], 44, 0]] },
];
let model = null; const ready = altar().then(G => model = G, e => console.error('sky: the altar', e)); await ready; // the director waits for this file: then all of it is there

export default { id: 63, long: LONG, late: SIGN, files: {}, sounds: {},
  shots: [{ from: 0, to: SIGN, on: 'me', dark: .75, hot: .1, hide: '', keys: [[0, [1.5, 1, 3.1], [0, 1.2, 0], 34], [SIGN, [1, 1.3, 1.2], [0, 1.3, 0], 30]] }, { from: SIGN, to: BACK, on: 'space', keys: [[SIGN, [0, 2, 15], [0, 1, 0], 30]] }, { from: BACK, to: LONG, on: 'me', dark: .35, hot: .1, keys: [[BACK, [1.6, .8, -4.2], [.2, 1.5, 0], 46], [LONG, [1.5, 1, -3.6], [.15, 1.4, 0], 44]] }],
  pose(row, t, set, S) { set(row, CALM, S.span(0, .25)); if (t > .25) set(row, CALM, 1); },
  make(S) {
    const K = S.kit, F = S.foe, k = F.k, near = S.near, place = S.space, w = S.w, G = model, low = S.low, calm = S.reduced ? .3 : 1, a = V(), b = V(), c = V(), d = V(), q = new T.Quaternion(), q2 = new T.Quaternion(), m4 = new T.Matrix4(), LAYER = 21; if (!G) throw new Error('no altar');
    const heaven = sky(), pond = water(low), tow = tower(G), sign = hands(G), cut = slices(N), flame = fire(low, k), size = 1.02 * k; place.add(heaven.mesh, pond.mesh, tow.mesh, sign.mesh, cut.mesh, flame.mesh);
    tow.mesh.position.set(0, 0, FAR * k); tow.mesh.rotation.y = PI; tow.mesh.scale.setScalar(size); tow.U.s.value = size; tow.U.lamp.value.setRGB(.78, .34, 1.2); for (const m of tow.mesh.children) if (m.material.uniforms.front) m.material.uniforms.front.value.set(0, 0, -1);
    const O = V(), me = K.you?.root, foe = () => K.beast?.(F.e), lit = [], bones = S.me.bones || {}, lamps = []; w.scene.traverse(o => { if (o.isLight && !o.layers.isEnabled(LAYER)) lamps.push(o); });
    // what of the island may be seen here: he and the giant. Asked every picture, because the game sets it again
    const show = (root, on) => root?.traverse(o => { if (on) { if (!o.layers.isEnabled(LAYER)) { o.layers.enable(LAYER); lit.push(o); } } });
    const held = []; for (const h of ['hand_l', 'hand_r']) bones[h]?.traverse?.(o => { if (o.isMesh && !o.isSkinnedMesh) held.push(o); }); const bare = on => { for (const o of held) o.visible = !on; };
    // an arm: the elbow and the hand look this way (numbers of the world), whatever the figure
    const aim = (bone, child, to, much) => { if (!bone || !child || much <= 0) return; bone.parent.updateWorldMatrix(true, false); bone.parent.getWorldQuaternion(q).invert(); d.copy(to).normalize().applyQuaternion(q); c.copy(child.position).normalize().applyQuaternion(bone.quaternion); q2.setFromUnitVectors(c, d); bone.quaternion.premultiply(q.identity().slerp(q2, much)); bone.updateMatrixWorld(true); };
    const dir = (x, y, z, yaw, o) => o.set(x * cos(yaw) + z * sin(yaw), y, -x * sin(yaw) + z * cos(yaw)); // x: his left, z: before him
    const arm = (s, yaw, up, fore, much) => { const m = s === 'l' ? 1 : -1; aim(bones['upperarm_' + s], bones['forearm_' + s], dir(up[0] * m, up[1], up[2], yaw, a), much); aim(bones['forearm_' + s], bones['hand_' + s], dir(fore[0] * m, fore[1], fore[2], yaw, b), much); };
    const nod = (x, y, z) => { const h = bones.head; if (h) { h.quaternion.multiply(q.setFromEuler(E.set(x, y, z))); h.updateMatrixWorld(true); } }, E = new T.Euler();
    // the words
    const page = w.renderer.domElement.ownerDocument, words = page.createElement('div'); words.style.cssText = 'position:absolute;left:0;right:0;bottom:3.2%;text-align:center;color:#f3ecff;font:500 clamp(13px,2.35vw,27px)/1.3 Georgia,"Times New Roman","Songti SC","Noto Serif SC",serif;letter-spacing:.02em;text-shadow:0 1px 3px #000,0 0 12px #000;opacity:0;pointer-events:none;z-index:3'; const en = page.createElement('div'), zh = page.createElement('div'); zh.style.cssText = 'font-size:.72em;opacity:.8;letter-spacing:.12em'; words.append(en, zh); page.querySelector('.rt-finale')?.append(words);
    const say = t => { const l = WORDS.find(l => t >= l[0] && t < l[1]); if (!l) { words.style.opacity = 0; return; } if (en.textContent !== l[2]) { en.textContent = l[2]; zh.textContent = l[3]; } words.style.opacity = min(1, (t - l[0]) / .18, (l[1] - t) / .22).toFixed(2); };
    const head = o => { const B = foe(), M = B?.body?.move; if (M?.head && B.body.mesh) { o.fromArray(M.head); return B.body.mesh.localToWorld(o); } return o.set(0, F.tall * .8, 0).add(O); };
    function lens(t) { const s = SHOTS.find(s => t < s.to) || SHOTS.at(-1), L = s.keys; let i = 0; while (i + 1 < L.length && L[i + 1][0] <= t) i++; const A = L[i], B = L[min(i + 1, L.length - 1)]; if (s.real) return; let u = A === B ? 0 : clamp((t - A[0]) / (B[0] - A[0])); if (s.ease !== 'line') u = smooth(u); const cam = w.camera, tall = cam.aspect < .85, m = s.hand || s.he ? 1 : k;
      const to = s.face ? head(b) : s.he ? b.set(0, 0, (ME - 6.8) * k).add(O) : s.hand ? b.set(0, 0, 0).add(O) : b.copy(O); a.set(...A[1]).lerp(c.set(...B[1]), u).multiplyScalar(m); d.set(...A[2]).lerp(c.set(...B[2]), u).multiplyScalar(m); if (tall) a.sub(d).multiplyScalar(1.5).add(d); a.add(to); d.add(to); a.y = max(a.y, O.y + .3); if (s.hand) a.y = max(a.y, O.y - 9);
      if (S.rock > .002) { const z = S.t * 31; a.x += sin(z * 1.7) * S.rock; a.y += sin(z * 2.3) * S.rock; } const fov = mix(A[3], B[3], u) * (tall ? 1.15 : 1); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.position.copy(a); cam.up.set(0, 1, 0); cam.lookAt(d); cam.rotateZ(mix(A[4], B[4], u)); cam.updateMatrixWorld(); }
    pond.ghost.before = () => { tow.U.show.value = pond.show; tow.U.open.value = pond.open; tow.U.lit.value = pond.lit; tow.mesh.visible = pond.show > .001; }; pond.ghost.after = () => { tow.U.show.value = tow.show; tow.U.open.value = tow.open; tow.U.lit.value = tow.lit; tow.mesh.visible = tow.show > .001; };
    let took = false; const M7 = Array.from({ length: N }, () => new T.Matrix4());
    return { step(t, dt) {
      O.copy(place.parent.position); say(t); const inside = t >= SIGN && t < BACK; tow.show = pond.show = 0; bare(t < BACK);
      const yaw0 = S.me.yaw;
      if (!inside) { // the place where it began
        if (me && t < SIGN) { const u = S.span(.1, .6); arm('l', yaw0, [.35, -1, .25], [-.75, .55, .75], u * (1 - 0)); arm('r', yaw0, [.35, -1, -.05], [-1, .12, .55], u); nod(.02 + .05 * sin(t * .9) * calm, 0, .12 * S.span(CLOSE - .1, CLOSE + 1) + .05); }
        F.mood(t < SIGN ? 'stand' : 'daze'); if (t > BACK) { F.gone = true; if (me) { arm('l', yaw0, [.3, -1, .3], [-1, .1, .5], 1); arm('r', yaw0, [.3, -1, .3], [-1, .1, .5], 1); }
          const p = S.me.p; if (dt && random() < .8) for (let i = 0; i < 2; i++) { a.copy(F.p).add(b.set((random() - .5) * 9 * k, (1 + random() * 6) * k, (random() - .5) * 7 * k)); K.fly({ cell: 'shard', at: a, v: b.set((random() - .5) * .6, -.5 - random() * .5, (random() - .5) * .6), life: 1.6, size: .13 * k, to: .05, edge: random() < .5 ? VIOLET : ROSE, core: PALE, add: .4, drag: .4 }); }
          K.style(VIOLET, PALE, .7 * (1 - S.span(BACK, LONG)), .6).hoop('line', p.x, p.y, p.z, 5.5 * (t - BACK) + .3, 5.5 * (t - BACK) + .5, { times: 1 }); }
        return; }
      // ---- the place
      lens(t); w.camera.layers.set(LAYER); for (const l of lamps) l.layers.enable(LAYER); const signs = t < VOID, B = foe(), here = t >= HERE - .02;
      heaven.mesh.position.copy(w.camera.position).sub(O); const red = S.span(HERE - .4, HERE + .3), fu = S.span(SNAP + .5, SNAP + 1.3) * (1 - S.span(SINK - .25, SINK + .45)); for (const x of [heaven.U, pond.U, tow.U, cut.U]) { if (x.red) x.red.value = red; if (x.t) x.t.value = t; if (x.fire) x.fire.value = fu * (.92 + .08 * sin(t * 17)); }
      pond.mesh.visible = heaven.mesh.visible = !signs; sign.mesh.visible = signs;
      if (signs) { heaven.mesh.visible = true; const u = 1 - pow(1 - S.lin(SIGN + .1, MEET), 3), o = 1 - u; sign.right.position.set(o * 2.7, -o * .9, 0); sign.right.rotation.set(o * .25, -.12 * o, -.42 * o); sign.left.position.set(-o * 2.7, -o * .9, 0); sign.left.rotation.set(o * .25, .12 * o, .42 * o); sign.mesh.rotation.y = .32 - .1 * S.lin(SIGN, VOID); sign.U.glow.value = .25 + 1.5 * S.span(MEET - .05, MEET + .35); sign.U.t.value = t; sign.U.k.value = 1 - S.span(VOID - .35, VOID - .02);
        if (S.at(MEET)) S.shake(.05 * calm); const g = S.span(MEET - .06, MEET + .12) * (1 - S.span(VOID - .3, VOID - .05)); a.set(0, 1.35, -.6).add(O); S.glow(a, 3.2 * g, VIOLET, .5 * g); }
      // the rings on the water: the first is the bell; a small one when the fire is gone
      const r0 = t - DROP; pond.ring(0, 0, 0, max(0, r0) * 9.5 * k * (r0 > 1.5 ? 1 : 1), r0 > 0 ? 1.15 * exp(-r0 * .30) : 0); const r1 = t - (SINK + .15); pond.ring(1, 0, 0, max(0, r1) * 9 * k, r1 > 0 ? .9 * exp(-r1 * .5) : 0); const r2 = t - SLIDE; pond.ring(2, 0, 0, max(0, r2) * 5 * k + 2.5 * k, r2 > 0 ? .3 * exp(-r2 * 1.1) : 0);
      if (t > VOID && t < DROP + .1) { const y = 9 * k * (1 - pow(S.lin(DROP - .55, DROP), 2)); if (t > DROP - .55 && t < DROP) { a.set(0, y, 0).add(O); S.glow(a, .32 * k, 0xcfe4ff, .9); K.style(0x9fc4ff, 0xffffff, .8, .8).beam('line', a, b.copy(a).setY(a.y + 1.1 * k), .07 * k, .01); } } if (S.at(DROP)) { a.copy(O); for (let i = 0; i < 9; i++) K.fly({ cell: 'dot', at: a, v: b.set(sin(i * .7) * 1.1 * k, (3 + random() * 2) * k, cos(i * .7) * 1.1 * k), life: .7, size: .09 * k, to: .03, edge: 0xcfe4ff, core: 0xffffff, add: .7, g: 9 * k, long: .04 }); }
      // the altar: in the water from the moment the ring has passed; above it when the candles burn
      const sink = S.span(SINK - .1, BACK); tow.mesh.position.y = -46 * sink * size; const go = S.lin(CANDLES + .1, EYES + .15); pond.show = t > HERE ? S.span(HERE + .35, HERE + 1.5) : 0; pond.lit = t < CANDLES ? -9 + 8 * S.span(HERE + 1.2, CANDLES) : mix(-1, 50, go); if (pond.show > .998) pond.show = 1; tow.lit = mix(-2, 50, S.lin(CANDLES + .15, EYES + .2)); tow.show = t < CANDLES ? 0 : t > EYES ? 1 : min(1, .06 + 1.06 * S.lin(CANDLES, EYES - .1)); pond.open = S.span(EYES + .2, EYES + .65); tow.open = S.span(EYES + .85, EYES + 1.35) * (1 - S.span(SINK, SINK + .5)); pond.ghost.after(); tow.swing.value = (.25 + .75 * S.span(CANDLES, CANDLES + .6) * (1 - S.span(FACE, STILL))) * calm;
      // the giant
      if (B?.root) { const r = B.root; r.position.set(0, 0, 0).add(O); r.rotation.y = 0; const shake = t > EYES && t < STILL ? .05 * k * S.span(EYES, FACE) * (1 - S.lin(STILL - .15, STILL)) * calm : 0; r.position.x += sin(t * 63) * shake; r.position.z += sin(t * 51 + 1) * shake * .6; r.updateMatrixWorld(true); show(r, true); F.mood(t < FACE - .4 ? 'stand' : 'daze'); if (!here || t > STILL) F.gone = true; if (t > EYES) K.light?.(VIOLET, .5 * S.span(EYES, FACE), a.copy(O).setY(O.y + 6 * k)); }
      if (t > STILL && !took && B?.body) { took = true; globalThis.__cut = [performance.now()]; cut.take(B.body, a.set(1, .16, -.22).normalize(), k, m4.makeTranslation(-O.x, -O.y, -O.z)); globalThis.__cut = performance.now() - globalThis.__cut[0]; }
      cut.mesh.visible = took && t > STILL && t < SINK + .3;
      if (took) { const u = S.t - SLIDE, U = cut.U; U.line.value = (1 - S.span(SLIDE + .9, SLIDE + 1.6) * .6) * S.span(LINE, LINE + .1) * (t < SLIDE ? .85 + .25 * exp(-(t - LINE) * 6) : 1); U.burn.value = t > WALL ? -.1 + 1.3 * S.lin(WALL + .9, SINK + .1) : -1;
        for (let i = 0; i < N; i++) { const s = i - (N - 1) / 2, go = u > 0 ? smooth((u - Math.abs(s) * .07) / 1.5) : 0, p = cut.middles[i], fold = (i % 2 ? 1 : -1) * .42 * go, M = cut.U.at.value[i]; a.copy(cut.U.dir.value).setY(0).normalize().multiplyScalar(s * .95 * k * go); a.z += (i % 2 ? .5 : -.35) * k * go; a.y -= .0; M.makeTranslation(p.x + a.x, 0, p.z + a.z).multiply(M7[i].makeRotationY(fold)).multiply(m4.makeTranslation(-p.x, 0, -p.z)); }
        if (t > LINE && t < LINE + .22) { const v = (t - LINE) / .16; a.set(-9 * k, 1.2 * k, 3 * k).add(O); b.set(9 * k, 6.4 * k, 3 * k).add(O); c.copy(a).lerp(b, clamp(v)); K.style(VIOLET, 0xffffff, 1 - clamp(v - .8), .9).beam('line', c.clone().lerp(a, .55), c, .02 * k, .10 * k); } }
      // he
      const past = t >= HE, z = t < HE ? (t < FACE ? 26 : ME) : t < SINK ? (t < WALL ? ME - 6.8 : ME) : ME, facing = t < HE ? PI : 0; if (me) { const seen = t >= CANDLES && t < BACK && !(t >= EYES && t < FACE); me.visible = seen; if (seen) { me.position.set(0, .01, z * k).add(O); me.rotation.y = facing; me.updateMatrixWorld(true); show(me, true);
        const snap = S.span(HE + .1, SNAP - .12) * (1 - S.span(WALL + .1, WALL + .8)), fold_ = 1; arm('l', facing, [.3, -1, .28], [-1, .06, .55], fold_); arm('r', facing, [mix(.3, .75, snap), mix(-1, -.75, snap), mix(.28, .35, snap)], [mix(-1, .15, snap), mix(.06, 1, snap), mix(.55, .32, snap)], 1); nod(t > HE ? -.04 : 0, 0, t > HE ? -.1 : 0);
        if (t > EYES) K.light?.(VIOLET, .35 + .55 * fu, a.set(0, 4 * k, (z - 6) * k).add(O), 0);
        if (S.at(SNAP)) { S.flash(.12, '#c9a0ff'); const h = S.me.hand(a, 'r') || a; S.sparks(h, 14, 3, VIOLET, .5, .07); } if (t > SNAP && t < SNAP + .25) S.glow(S.me.hand(a, 'r') || a, .5, VIOLET, 1 - (t - SNAP) * 4); } }
      void past;
      // the fire
      flame.mesh.visible = t > SNAP + .1 && t < SINK + .5; flame.U.t.value = t; const up = S.span(SNAP + .1, SNAP + .7) * .16 + S.span(WALL - .2, WALL + .75) * .94; flame.U.up.value = up * (1 - S.span(SINK - .35, SINK + .4)); flame.U.wide.value = .28 + .72 * S.span(WALL - .1, WALL + .8); if (S.at(WALL)) { S.shake(.16 * k * calm); }
      if (flame.mesh.visible && dt) for (let i = 0; i < (low ? 2 : 5); i++) { a.set((random() - .5) * 18 * k, (.3 + random() * 5) * k * up, (random() - .5) * 8 * k).add(O); K.fly({ cell: 'dot', at: a, v: b.set((random() - .5) * 3 * k, (4 + random() * 7) * k * up, (random() - .3) * 3 * k), life: 1 + random(), size: (.05 + .1 * random()) * k, to: .01, edge: random() < .4 ? ROSE : VIOLET, core: PALE, add: .9, drag: .5, long: .03 }); }
    }, dispose() { words.remove(); bare(false); for (const o of lit) o.layers.disable(LAYER); for (const l of lamps) l.layers.disable(LAYER); for (const x of [pond, tow, sign, cut, flame]) x.dispose?.(); void floor; void TAU; void near; } };
  } };
