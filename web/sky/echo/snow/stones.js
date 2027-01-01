// WOLKENTUIN, the snow quest: the singing stones in the Whispering Woods. Five stones of ice hum her song; play three lines of it after them and the middle one
// lets the snowman go. What you must play: stones_tune.js; what you hear: stones_voice.js; who says what and what the service hears: run.js (wood).
//   const S = createStones(K)      S.set({ n: how often the palace stood, done: rounds you have, onRound(r), onAll() -> Promise })
//   S.near   null or what the button does now: { id, d, x, y, z, icon, label, use }        S.view   the lens while you play        S.on   you play (nobody disturbs you)
//   S.press(i, who)   a stone is touched: by your finger, by your feet, or by a friend     S.hear(m)   what a friend did      S.free(pal) -> Promise: the ice breaks and he is out
//   S.update(dt)  S.stop()  S.dispose()  S.calls  S.tris
// Four things are drawn at most: the stones (all five in one, two halves each, so that one can break), the marks on them together with the snow in the air (the same light), the snow on the ground, its small mounds.
import { maker } from '../finds_shapes.js';
import { LINES, ROUNDS, SLOW, songOf, beats, createTune } from './stones_tune.js';
import { createStonesVoice } from './stones_voice.js';
import { grounds, STAND } from './trail.js';
export { STAND };
const { sin, cos, hypot, atan2, max, min, abs, PI, exp } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), smooth = k => (k = clamp(k)) * k * (3 - 2 * k);
export const ARC = { r: 3.5, step: .49 }, TALL = [2.35, 2.05, 1.8, 1.5, 1.25], HUES = ['#5b8cff', '#37c8f5', '#5ff0c4', '#c08bff', '#ff9ccb'], ROOM = 14, AFAR = 45 /* metres from which a flake is less than half a dot */, TOUCH = .95, HOLD = .17, LEAVE = 6.5, TWO = .6; // low to high: the tallest is the lowest
const hash = (i, k = 0) => { const v = sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
// where they stand: a bow open to where you stand and listen
export const ring = ([x, z] = STAND) => TALL.map((_, i) => { const a = (i - 2) * ARC.step; return [x + sin(a) * ARC.r, z - cos(a) * ARC.r]; });
const CSS = '.sn-st{position:absolute;left:0;top:0;border:0;padding:0;margin:0;background:none;border-radius:40%;pointer-events:auto;touch-action:none;-webkit-tap-highlight-color:transparent}.sn-st:focus-visible{outline:3px solid #ffd978}.sn-dots{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 62px);transform:translateX(-50%);display:flex;gap:9px;padding:8px 13px;border-radius:14px;background:rgba(38,52,74,.42);pointer-events:none;transition:opacity .3s}.sn-dots i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.35);transition:background .15s,transform .15s}.sn-dots i.is-on{background:#e9fbff;transform:scale(1.25);box-shadow:0 0 9px #9fe8ff}';

// how the lens stands for a screen of this shape: all five stones in view, upright from further back
export function frame(a, up = a < .85) { const fov = up ? 72 : 46, wide = Math.tan(fov * Math.PI / 360) * a; return { fov, dist: Math.max(6, 4.7 / wide), pitch: up ? .42 : .27, x: STAND[0] - (up ? .3 : 0), y: up ? 1 : .95 }; }
export function createStones(K, { voice = createStonesVoice(K) } = {}) {
  const { THREE, w, look, me, C } = K, col = h => new THREE.Color(h), mix = (a, b, k) => a.clone().lerp(b, clamp(k)), G = new THREE.Group(), made = [], own = [], at = ring(), ys = grounds(C, [[-66, 2], STAND, ...at]), low = ys[1] ?? -2.4;
  const stones = at.map(([x, z], i) => ({ i, x, z, y: ys[i + 2] ?? low, h: TALL[i], yaw: atan2(STAND[0] - x, STAND[1] - z), lit: 0, hint: 0, shake: 0, cols: col(HUES[i]) })), mid = stones[2]; G.name = 'snow stones'; G.visible = false;
  // ------------------------------------------------------------ shapes. One half of a stone, 1 high and about .5 wide; the other half is the same one turned round
  function half() { // cut like ice: facets, each its own shade, a point that leans, and three splinters round its foot
    const m = maker(), deep = col('#4b86c8'), pale = col('#cdeeff'), frost = col('#ffffff'); let f = 0;
    const cut = (P, N, [ox, oz], sx, lean, face) => {
      const g = new THREE.BufferGeometry(), p = [], shade = [], at_ = (j, k) => { const a = face ? -.02 + (PI + .04) * k / N : 2 * PI * (k % N) / N + ox * 9, [r, y] = P[j], q = r * (1 + .22 * (hash(j * 7 + (face ? k : k % N), 3) - .5) * (face && (k === 0 || k === N) ? 0 : 1)); return [ox + q * sin(a) * sx + lean * y * y, y, oz + q * cos(a) * .82 * sx]; }, tri = (...l) => { const h = .25 + .75 * hash(f++, 11); for (const q of l) { p.push(...q); shade.push(h); } };
      for (let j = 0; j + 1 < P.length; j++) for (let k = 0; k < N; k++) { const a = at_(j, k), b = at_(j, k + 1), c = at_(j + 1, k), d = at_(j + 1, k + 1); if (P[j][0]) tri(a, b, c); if (P[j + 1][0]) tri(b, d, c); }
      if (face) for (let j = 0; j + 1 < P.length; j++) { const a = at_(j, 0), b = at_(j, N), c = at_(j + 1, 0), d = at_(j + 1, N); if (P[j][0]) tri(a, c, b); if (P[j + 1][0]) tri(b, c, d); } // the face inside, where it breaks
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); let v = 0; const top = P[P.length - 1][1]; m.add(g, (x, y) => { const h = shade[v++], u = y / top, c = mix(deep, pale, h * .72 + u * .3); return u > .8 ? mix(c, frost, (u - .72) * 3) : y < .07 ? mix(c, frost, .8) : c; });
    };
    cut([[.25, -.06], [.29, .12], [.275, .46], [.235, .70], [.12, .90], [0, 1]], 4, [0, 0], 1, 0, true); cut([[.10, -.05], [.105, .16], [.05, .34], [0, .42]], 5, [.30, .10], 1, .5); cut([[.075, -.05], [.075, .10], [0, .26]], 5, [.24, -.19], 1, .6); return m.done();
  }
  function mark() { // the spiral on its front, as on the old stones of this wood, and a ring of light round its foot
    const m = maker(), g = new THREE.BufferGeometry(), p = []; for (let k = 0; k < 20; k++) { const q = [k, k + 1].map(n => { const a = n * .56, r = .022 + n * .0065; return [cos(a), sin(a), r]; }), e = .012; const z = y => .252 - abs(y - .42) * .07, v = ([c, s, r], o) => [c * (r + o), .46 + s * (r + o) * .8, z(.46 + s * r)]; p.push(...v(q[0], -e), ...v(q[0], e), ...v(q[1], e), ...v(q[0], -e), ...v(q[1], e), ...v(q[1], -e)); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); m.add(g, '#ffffff'); return m.done();
  }
  const drift = () => { const m = maker(), g = new THREE.LatheGeometry([[1, -.5], [.93, .18], [.74, .62], [.42, .92], [.001, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 9); m.add(g, (x, y) => mix(col('#bfdcf5'), col('#ffffff'), y * 1.6 + .2)); return m.done(); }, flake = () => { const m = maker(); m.add(new THREE.OctahedronGeometry(1, 0), '#ffffff'); return m.done(); };
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), Z = new THREE.Vector3(), V = new THREE.Vector3(), tint = new THREE.Color();
  let body = null, glints = null, floor = null, snow = null, built = false, dead = false, T = 0, white = 0, want = 0, crack = -1, open = 0; const LOW = K.low, DRIFTS = 22, WIDE = 10.5, PX = 192, FLAKES = K.still ? 0 : LOW ? 90 : 150;
  const drifts = Array.from({ length: DRIFTS }, (_, i) => { const by = i < 10 ? stones[i >> 1] : null, a = i * 2.39996, r = 3.4 + 4.6 * hash(i, 5), x = by ? by.x + (i % 2 ? .52 : -.5) * by.h * .42 : STAND[0] + sin(a) * r, z = by ? by.z - .12 + .3 * hash(i, 9) : STAND[1] - 2.2 - cos(a) * r; return { x, z, s: by ? .3 + .16 * hash(i, 5) : .35 + .5 * hash(i, 8), turn: a, when: by ? .1 + .5 * hash(i, 6) : .25 + .6 * hash(i, 6) }; }); { const y = drifts.map(q => grounds(C, [STAND, [q.x, q.z]])[1]); drifts.forEach((q, i) => { q.y = y[i]; }); }
  // how early the snow lies on every spot of the ground: soft clouds, first round the stones, never quite to the edge
  let early = null, sheetOf = null, laid = -1; const cloud = (x, y) => { let v = 0, f = 1, a = .5; for (let o = 0; o < 4; o++) { const X = x * f, Y = y * f, i = Math.floor(X), j = Math.floor(Y), u = smooth(X - i), w_ = smooth(Y - j), h = (p, q) => hash(p + q * 57, o); v += a * ((h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - w_) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * w_); f *= 2.1; a *= .5; } return v / .94; };
  function lay() { // the picture of the snow for this much white
    if (!sheetOf || abs(white - laid) < .02 && white !== want || white === laid) return; laid = white; const d = sheetOf.image.data; for (let i = 0; i < PX * PX; i++) d[i * 4 + 3] = 238 * smooth((white * 1.3 - early[i]) * 6); sheetOf.needsUpdate = true;
  }
  const flakes = Array.from({ length: FLAKES }, (_, i) => ({ x: (hash(i, 1) - .5) * 17, y: hash(i, 2) * 6.5, z: (hash(i, 3) - .5) * 15 - 2, v: .45 + .5 * hash(i, 4), a: hash(i, 7) * 6.3, s: .018 + .02 * hash(i, 8) }));
  function build() {
    built = true; const mat = o => { const m = look.toon({ kind: 'plain', vertexColors: true, ...o }); return m; }, ice = mat({ glow: .42, gloss: 2.6, side: THREE.DoubleSide }), glow = mat({ glow: 1.5, gloss: 0, side: THREE.DoubleSide }), soft = mat({ glow: .12, gloss: .6 });
    const put = (g, m, n, name, shade) => { const o = new THREE.InstancedMesh(g, m, n); o.name = 'snow stones ' + name; o.frustumCulled = false; o.castShadow = shade && !LOW; o.receiveShadow = !!shade; o.userData.always = true; made.push(g); own.push(o); G.add(o); return o; };
    body = put(half(), ice, 10, 'ice', true); glints = shine(glow); snow = put(drift(), soft, DRIFTS, 'mounds', true); snow.castShadow = false; carpet(); for (let i = 0; i < 10; i++) body.setColorAt(i, tint.setScalar(1)); w.scene.add(G); ground(); draw(); fall(0);
  }
  function shine(m) { // the marks (places 0 to 4) and the flakes: two shapes, one paint, one drawing
    const a = mark(), f = flake(), l = FLAKES ? [a, f] : [a], n = k => l.reduce((s, g) => s + (k === 'index' ? g.index.count : g.attributes.position.count), 0), o = new THREE.BatchedMesh(5 + FLAKES, n('position'), n('index'), m), id = l.map(g => o.addGeometry(g)); o.name = 'snow stones light'; o.frustumCulled = o.perObjectFrustumCulled = o.sortObjects = false; o.receiveShadow = false; o.userData.always = true;
    for (let i = 0; i < 5 + FLAKES; i++) { o.addInstance(id[i < 5 ? 0 : 1]); o.setVisibleAt(i, i < 5); o.setColorAt(i, tint.setScalar(1)); } o.tris = k => (a.index.count * 5 + f.index.count * k) / 3; made.push(a, f, m); own.push(o); G.add(o); return o;
  }
  function carpet() {
    early = new Float32Array(PX * PX); const d = new Uint8Array(PX * PX * 4); for (let j = 0; j < PX; j++) for (let i = 0; i < PX; i++) { const u = (i + .5) / PX * 2 - 1, v = (j + .5) / PX * 2 - 1, r = hypot(u, v), k = j * PX + i, n = cloud(u * 4 + 9, v * 4 + 5); early[k] = r > .97 ? 9 : .02 + smooth((n - .28) / .44) * .72 + smooth((r - .5) / .5) * .7; d[k * 4] = 226 + 24 * n; d[k * 4 + 1] = 238 + 14 * n; d[k * 4 + 2] = 255; }
    sheetOf = new THREE.DataTexture(d, PX, PX, THREE.RGBAFormat); sheetOf.colorSpace = THREE.SRGBColorSpace; sheetOf.magFilter = sheetOf.minFilter = THREE.LinearFilter; const m = look.toon({ kind: 'plain', map: sheetOf, transparent: true, glow: .1, gloss: .5 }); m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
    const g = new THREE.CircleGeometry(WIDE, 40); g.rotateX(-PI / 2); floor = new THREE.Mesh(g, m); floor.position.set(STAND[0], low + .025, STAND[1] - 2.4); floor.receiveShadow = true; floor.renderOrder = 1; floor.name = 'snow stones floor'; made.push(g, sheetOf, m); own.push(floor); G.add(floor);
  }
  function ground() { if (floor) { floor.visible = white > .05; lay(); } if (!snow) return; for (let i = 0; i < DRIFTS; i++) { const q = drifts[i], k = q.y === null ? 0 : smooth((white - q.when * .8) * 3.2), s = q.s * k; snow.setMatrixAt(i, M4.compose(P.set(q.x, (q.y ?? low) - .01, q.z), Q.setFromEuler(E.set(0, q.turn, 0)), Z.set(s * 1.2, .30 * s * k, s * .95))); } snow.instanceMatrix.needsUpdate = true; }
  let falls = 0; function fall(dt) { if (!FLAKES || !glints) return; const near_ = hypot(w.camera.position.x - STAND[0], w.camera.position.z - STAND[1]) < AFAR, n = near_ ? Math.round(FLAKES * clamp(.25 + white * .75)) : 0; for (let i = min(n, falls); i < max(n, falls); i++) glints.setVisibleAt(5 + i, i < n); falls = n; if (!n) return; const cx = me.x * .3 + STAND[0] * .7, cz = me.z * .3 + STAND[1] * .7; for (let i = 0; i < n; i++) { const q = flakes[i]; q.y -= q.v * dt; if (q.y < 0) q.y += 6.5; glints.setMatrixAt(5 + i, M4.compose(P.set(cx + q.x + .3 * sin(T * .7 + q.a), low + q.y, cz + q.z + .3 * cos(T * .6 + q.a * 2)), Q.setFromEuler(E.set(T + q.a, T * .7, 0)), Z.setScalar(q.s * min(1, q.y * 2, (6.5 - q.y) * 2)))); } }
  function draw() { // the stones as they are now: how bright, how they tremble, and the middle one as it falls apart
    for (const s of stones) {
      const k = max(s.lit, s.hint * (.38 + .22 * sin(T * 5))), idle = .10 + .05 * sin(T * 1.4 + s.i * 1.1), up = 1 + .045 * s.lit, tr = K.still ? 0 : s.shake * .05 * sin(T * 47 + s.i), gone = s === mid ? open : 0; Q.setFromEuler(E.set(tr, s.yaw, tr * .7));
      for (const side of [0, 1]) { const o = side ? -1 : 1, f = smooth(gone); Q2.setFromEuler(E.set(0, side ? PI : 0, -1.32 * f)); /* it tips outward, away from the other half */ P.set(o * (.02 + .52 * f), -.05 * f, .0).applyQuaternion(Q); P.x += s.x; P.y += s.y; P.z += s.z; body.setMatrixAt(s.i * 2 + side, M4.compose(P, Q2.premultiply(Q), Z.set(s.h * .92 * up, s.h * up, s.h * .92 * up))); const b = .84 + idle + 1.0 * k; tint.copy(s.cols).lerp(V3w, .6 - .28 * k).multiplyScalar(b); body.setColorAt(s.i * 2 + side, tint); }
      const g = s === mid ? 1 - smooth(gone * 6) : 1; P.set(s.x, s.y, s.z); glints.setMatrixAt(s.i, M4.compose(P, Q, Z.set(s.h * .92 * up * g, s.h * up * g, s.h * .92 * up * g))); glints.setColorAt(s.i, tint.copy(s.cols).lerp(V3w, .35 + .4 * k).multiplyScalar(.7 + idle * 2 + 1.7 * k));
    }
    body.instanceMatrix.needsUpdate = body.instanceColor.needsUpdate = true;
  }
  const V3w = col('#ffffff'), burst = (kind, s, o) => w.fx?.burst?.(kind, s.x, s.y + (o?.y ?? s.h * .6), s.z, o);
  // ------------------------------------------------------------ the game. mode: rest | hear (they sing) | play (you) | sung (she sings the line) | free (the ice breaks)
  let mode = 'rest', n = -1, tune = null, clock = 0, line = -1, seq = [], step = 0, on = -1, stay = 0, played = false, near = null, idle = 0, onRound = null, onAll = null, tell = null, solid = 0, shown = false, end = null, asking = false; const N = {};
  const have = r => { want = r >= ROUNDS ? 1 : r * .28 + .1; };
  const light = (i, loud = 1) => { const s = stones[i]; s.lit = 1; s.shake = 1; burst('glow', s, { n: 4, scale: .8 }); voice.play('tone' + i, { loud: loud * .9, at: s }) || K.audio?.play?.('gem', { vol: .35 * loud, pitch: 2 ** ([0, 2, 4, 5, 7][i] / 12) }); };
  function sing() { line = tune.line; seq = beats(line, SLOW[tune.round]); step = 0; clock = -.55; mode = 'hear'; tune.again(); for (const s of stones) s.hint = 0; dots(); }
  const say = s => tell?.({ n: n % 2, r: tune.round, g: tune.got, s });
  function start(who = 'me') { if (dead || !tune || asking) return; voice.load(); have(tune.round); K.hush(true, 'stones'); X_(); played = false; on = -1; idle = 0; if (tune.all) return finish(); if (!shown) { shown = true; K.say?.('me', 'stones_how', 4.2); } sing(); pads(true); if (who === 'me') say(-1); }
  function rest() { if (mode === 'rest') return; const was = mode; mode = 'rest'; voice.quiet(); K.hush(false, 'stones'); pads(false); for (const s of stones) s.hint = 0; if (was !== 'free') K.back?.(); }
  const just = { i: -1, t: 0 }; // the note a friend played last
  function press(i, who = 'me') {
    if (mode !== 'play' || !stones[i]) return ''; idle = 0; if (who === 'me') { if (just.i === i && T - just.t < TWO && tune.next !== i) return 'echo'; /* you both saw it, he was a blink earlier: not wrong */ say(i); } const r = tune.press(i); just.i = who !== 'me' && r === 'good' ? i : -1; just.t = T;
    if (r === 'wrong') { const s = stones[i]; s.shake = 1; s.lit = .18; voice.play('dull', { at: s }) || K.audio?.play?.('bounce', { vol: .3, pitch: .6 }); burst('puff', s, { n: 5, scale: .6 }); mode = 'hear'; step = 0; clock = -1.25; seq = beats(line, SLOW[tune.round]); dots(); return r; }
    light(i); K.X?.feel?.tick?.(10); for (const s of stones) s.hint = 0; dots(r === 'good' ? tune.got : 99); if (r === 'round' || r === 'all') { mode = 'sung'; clock = -.75; step = 0; have(tune.round); onRound?.(tune.round); if (r === 'all') clock = -.4; } return r;
  }
  function sung(dt) { // her own voice sings the line you played, and light runs over the stones with it
    if (tune.all) { if ((clock += dt) >= 0) finish(); return; } const was = clock; clock += dt; voiced(was); if (clock > LINES[line].cut[1] - LINES[line].cut[0] + .25) sing();
  }
  function voiced(was) {
    const L = LINES[line]; if (was < 0 && clock >= 0) { voice.play('line' + line, { loud: 1 }); burst('ring', mid, { y: .15, scale: 2.4 }); } const t = clock + L.cut[0]; while (step < L.notes.length && t >= L.notes[step][0]) { const s = stones[L.notes[step][1]]; s.lit = 1; burst('glow', s, { n: 6, scale: 1.1 }); step++; } for (const s of stones) s.lit = max(s.lit, clock > 0 ? .34 + .3 * sin(clock * 5 - s.i * 1.1) : 0);
  }
  async function finish() { if (asking) return; asking = true; mode = 'free'; pads(false); try { if (await onAll?.() === false) rest(); } catch (e) { console.warn('sky: snow stones', e?.message); } asking = false; }
  // she sings the last line whole, the ice trembles, light comes out of it, it falls open, and there he is; when she has sung he answers. A touch skips it
  function free(pal) { mode = 'free'; crack = 0; step = 0; clock = -.001; if (line < 0) line = songOf(n)[ROUNDS - 1]; pads('skip'); have(ROUNDS); return new Promise(r => { end = { pal, r, out: false, sang: false, ring: false }; }); }
  function breaks(dt) {
    const L = LINES[line], long = L.cut[1] - L.cut[0], was = clock; clock += dt; voiced(was); crack += dt; const e = end, t = crack - 1.7; mid.shake = t < 1.1 ? max(0, .4 + t) : 0; mid.lit = t < 1.4 ? max(mid.lit, .5 + t * .5) : max(0, 1.2 - (t - 1.4)); if (!e.ring && t > .7) { e.ring = true; voice.play('crack'); } if (t > 1.1) open = clamp((t - 1.1) / .55);
    if (!e.out && t > 1.15) { e.out = true; burst('ring', mid, { y: .2, scale: 3 }); burst('stars', mid, { n: 16, scale: 1.4 }); burst('puff', mid, { y: .4, n: 14 }); K.X?.feel?.tick?.(30); e.pal?.place?.(mid.x, mid.y, mid.z, mid.yaw); e.pal?.fade?.(1); e.pal?.pop?.(); e.pal?.lookAt?.(me.x, me.y + 1.4, me.z); }
    if (!e.sang && crack > long + .1) { e.sang = true; e.pal?.do?.('happy'); e.pal?.voice?.('la'); for (const s of stones) if (s !== mid) s.lit = 1; } if (crack > long + 1.5) over();
  }
  function over() { const e = end; if (!e) return; if (!e.out) { e.pal?.place?.(mid.x, mid.y, mid.z, mid.yaw); e.pal?.fade?.(1); } end = null; crack = -1; open = 1; voice.quiet(); rest(); K.back?.(); e.r(); }
  // ------------------------------------------------------------ your finger: a glass spot over every stone, and small dots for the notes of this line
  let layer = null, sheet = null, spots = [], bar = null; function pads(on_) {
    if (!on_) { layer?.remove(); layer = bar = null; spots = []; sheet?.remove(); sheet = null; return; } if (on_ === 'skip') pads(false); if (layer || !K.X?.ui?.layer) return; sheet = document.createElement('style'); sheet.textContent = CSS; document.head.append(sheet); layer = K.X.ui.layer('sn-stones');
    const key = (label, f, css) => { const e = document.createElement('button'); e.type = 'button'; e.className = 'sn-st'; e.setAttribute('aria-label', label); let down = 0; e.onpointerdown = v => { v.stopPropagation(); v.preventDefault?.(); down++; f(); }; e.onpointercancel = () => { if (down) down--; }; e.onclick = v => { v.stopPropagation(); if (!v.detail) f(); else if (down) down--; else f(); }; /* the click of a finger is no second note, however long it lay there, also with two of them on one stone; a keyboard or a reading voice has no finger */ if (css) e.style.cssText = css; layer.append(e); return e; };
    if (on_ === 'skip') { key(K.t?.('b_skip') ?? 'Skip', over, 'inset:0;width:100%;height:100%;border-radius:0'); return; } spots = stones.map(s => key((K.t?.('b_stone') ?? 'Stone') + ' ' + (s.i + 1), () => press(s.i))); bar = document.createElement('div'); bar.className = 'sn-dots'; layer.append(bar); dots(); place();
  }
  function dots(k = 0) { if (!bar) return; const l = LINES[line]?.notes.length ?? 0; while (bar.children && bar.children.length > l) bar.lastChild.remove(); while (bar.children && bar.children.length < l) bar.append(document.createElement('i')); if (bar.children) [...bar.children].forEach((e, i) => e.classList.toggle('is-on', i < k)); }
  function place() { if (!spots.length || !w.camera) return; const H = innerHeight, W_ = innerWidth; for (const s of stones) { V.set(s.x, s.y + s.h * .5, s.z).project(w.camera); const x = (V.x + 1) / 2 * W_, y = (1 - V.y) / 2 * H; V.set(s.x, s.y + s.h, s.z).project(w.camera); const h = max(64, 2 * abs(y - (1 - V.y) / 2 * H) * 1.15), b = max(46, h * .62), q = spots[s.i], e = q.style, W2 = b.toFixed(0) + 'px', H2 = h.toFixed(0) + 'px', to = `translate(${(x - b / 2).toFixed(1)}px,${(y - h / 2).toFixed(1)}px)`; if (q._w !== W2 + H2) { q._w = W2 + H2; e.width = W2; e.height = H2; } if (q._t !== to) e.transform = q._t = to; } }
  // ------------------------------------------------------------ where you stand and how you see them: all five big in the picture, you beside them
  const lens = { orbit: { x: STAND[0], y: low + .85, z: STAND[1] - 2.55, yaw: PI, pitch: .3, dist: 6.2, fov: 46, up: 0, look: 0, side: 0 }, ease: 3.2, dist: 6 }, tall = () => (w.camera?.aspect || 1.6) < .85;
  function sees() { Object.assign(lens.orbit, frame(w.camera?.aspect || 1.6, tall())); lens.orbit.y += low; return lens; }
  const X_ = () => { K.stand?.(tall() ? { x: STAND[0], z: STAND[1] + .9 } : { x: STAND[0] - 1.95, z: STAND[1] + .7 }, PI); };
  function feet(dt) { let k = -1, best = TOUCH; for (const s of stones) { const d = hypot(me.x - s.x, me.z - s.z); if (d < best && abs(me.y - s.y) < 2) { best = d; k = s.i; } } if (k !== on) { on = k; stay = 0; played = false; } if (k < 0 || played || (stay += dt) < HOLD) return; played = true; press(k); }
  const S_ = {
    G, stones, STAND, voice, get mode() { return mode; }, get tune() { return tune; }, get on() { return mode !== 'rest'; }, get playing() { return mode === 'play'; }, get near() { return near; }, get view() { return mode === 'rest' ? null : sees(); }, get white() { return white; }, get clock() { return clock; }, get broken() { return open; }, press, free, over,
    get calls() { return G.visible ? own.filter(o => o.visible && o.count !== 0).length : 0; }, get tris() { return G.visible ? own.reduce((s, o) => s + (o.visible ? o.tris?.(falls) ?? o.geometry.index.count / 3 * (o.count ?? 1) : 0), 0) : 0; },
    set(o = {}) { if ('onRound' in o) onRound = o.onRound; if ('onAll' in o) onAll = o.onAll; if ('tell' in o) tell = o.tell; if ('n' in o && (o.n !== n || !tune)) { n = o.n; open = 0; crack = -1; tune = createTune({ lines: songOf(n), done: o.done || 0 }); white = tune.round * .28; have(tune.round); } if (!built) build(); if (!solid) solid = K.solids?.add?.(stones.filter(s => s !== mid || !open).map(s => ({ kind: 'cyl', x: s.x, y: s.y + s.h, z: s.z, r: s.h * .2 + .06, h: s.h + .5 }))) || -1; G.visible = true; return S_; },
    sing, start, stop: rest,
    open() { if (solid > 0) K.solids?.drop?.(solid); solid = 0; }, sees, // he comes out where a stone was: nothing stands in his way
    hear(m) { // what a friend did. s -1: he listens; else the stone he touched as note g of line r. Both phones go on from his
      if (!built || end || asking || mode === 'sung') return; const close = hypot(me.x - STAND[0], me.z - STAND[1]) < LEAVE; if (mode === 'rest' && (!close || tune.all && !m.guest)) { if (m.s >= 0) light(m.s, .8); return; } // from a little way off you hear him play
      if (m.r !== tune.round || mode === 'rest') { tune.sync(m.r, 0); have(m.r); start('friend'); if (m.s < 0) return; } if (m.s < 0) return; if (mode === 'hear') { mode = 'play'; idle = 0; line = tune.line; } if (tune.got !== m.g) tune.sync(m.r, m.g); press(m.s, 'friend');
    },
    update(dt) {
      if (!built || dead) return; T += dt; if (abs(want - white) > .001) { white += clamp(want - white, -dt * .2, dt * .2); ground(); } const d = hypot(me.x - STAND[0], me.z - STAND[1]), high = abs(me.y - low) < 3.5; if (d < 40) voice.load(); G.visible = d < 90; if (!G.visible) { if (mode !== 'rest') rest(); near = null; return; }
      for (const s of stones) { s.lit = max(0, s.lit - dt * 1.25); s.shake = max(0, s.shake - dt * 2.6); s.hint = max(0, s.hint - dt); }
      if (mode === 'hear') { clock += dt; while (step < seq.length && clock >= seq[step]) { light(LINES[line].notes[step][1], .9); step++; dots(step); } if (step >= seq.length && clock > seq[seq.length - 1] + .8) { mode = 'play'; idle = 0; played = true; dots(0); } }
      else if (mode === 'play') { idle += dt; feet(dt); if (mode === 'play' && (tune.hint || idle > 14) && tune.next >= 0) stones[tune.next].hint = 1; } else if (mode === 'sung') sung(dt); else if (mode === 'free' && end) breaks(dt);
      if (mode !== 'rest' && mode !== 'free' && (d > LEAVE || !high)) rest(); voice.hum(mode === 'rest' && !open && high ? .3 * clamp(1 - (d - 3) / 16) ** 1.5 : mode === 'play' ? .06 : 0); if (mode === 'rest' && !open && !K.still) for (const s of stones) s.lit = max(s.lit, d < 16 ? .16 + .14 * sin(T * 1.7 - s.i * .9) : 0);
      draw(); fall(dt); place(); near = null; if (high && !open && tune && (mode === 'rest' && d < 5 || mode === 'play' && idle > 1.5)) near = Object.assign(N, { id: mode === 'rest' ? 'song' : 'hear', d: mode === 'rest' ? min(d, 1.5) : .5, x: mid.x, y: mid.y + 1, z: mid.z, at: { x: mid.x, y: me.y, z: mid.z }, icon: 'note', label: K.t?.(mode === 'rest' ? 'b_song' : 'b_hear') ?? '', name: '', use: () => (mode === 'rest' ? start() : sing()) });
    },
    dispose() { if (dead) return; rest(); dead = true; near = null; end?.r(); end = null; pads(false); voice.dispose(); if (solid > 0) K.solids.drop(solid); G.removeFromParent(); for (const o of own) o.dispose?.(); for (const g of made) g.dispose(); G.clear(); },
  }; return S_;
}
