// WOLKENTUIN, the snow palace quest: the way the snowman went through the warm wood, to the singing stones (stones.js). In the land `isles`.
//   const T = createTrail(K)
//   T.set({ on, pal, all })   on: is it there; pal: his figure, for his two notes from the ice; all: every flower is there, you have been to the end
//   T.update(dt)   T.dispose()   T.calls  T.tris
// Three things are drawn at most: the frost flowers, what lies on the way, the bell.
import { maker } from '../finds_shapes.js';
const { sin, cos, hypot, max, min, abs, PI, exp } = Math;
export const STAND = [-66.6, -4.6]; // where you stand before the stones, and listen
export const WAY = [[-36, 13], [-41, 14.5], [-48, 13], [-54, 12], [-60, 14], [-65, 9], [-66, 2], STAND], GAP = 3.4, NEXT = 3, WAKE = 6, FLOOR = -2.4;
const STOPS = [[-48, 13], [-60, 14], [-66, 2]];
// the flowers: every GAP metres along the way, a little left and right of it
export function steps(way = WAY, gap = GAP) {
  const out = []; let left = 0, k = 0; for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], l = hypot(bx - ax, bz - az), x = (bx - ax) / l, z = (bz - az) / l; let d = left; for (; d < l; d += gap) { const o = (k % 2 ? 1 : -1) * (.35 + .2 * ((k * 7) % 3)); out.push([ax + x * d - z * o * min(1, k), az + z * d + x * o * min(1, k)]); k++; } left = d - l; }
  while (out.length && hypot(out[out.length - 1][0] - way[way.length - 1][0], out[out.length - 1][1] - way[way.length - 1][1]) < 2.4) out.pop(); return out;
}
// the ground under a line: the bridge is higher than the wood, so it goes on from where it was
export function grounds(C, list) {
  const top = (x, z, y) => { let t = null; for (const s of C.near(x, z)) { if (s.gone) continue; let h = null; if (s.kind === 'land') { if (s.sd(x, z, y) <= 0) h = s.top(x, z); } else if (s.kind === 'cyl') { if (hypot(x - s.cx, z - s.cz) <= s.r) h = s.cy; } else if (abs(x - s.cx) <= s.hx && abs(z - s.cz) <= s.hz) h = s.kind === 'ramp' ? s.y0 + (s.y1 - s.y0) * max(0, min(1, ((x - s.cx) * s.ux + (z - s.cz) * s.uz) / (2 * s.lhz) + .5)) : s.cy; if (h !== null && h <= y && (t === null || h > t)) t = h; } return t; };
  const out = []; let y = 1.2, px = list[0][0], pz = list[0][1]; for (const [x, z] of list) { const n = max(1, Math.ceil(hypot(x - px, z - pz) / .4)); for (let i = 1; i <= n; i++) { const g = top(px + (x - px) * i / n, pz + (z - pz) * i / n, y + .45); if (g !== null) y = g; } const here = top(x, z, y + .45); out.push(here); px = x; pz = z; } return out;
}
export function createTrail(K) {
  const { THREE, w, look, me, C } = K, col = h => new THREE.Color(h), mix = (a, b, k) => a.clone().lerp(b, max(0, min(1, k))), G = new THREE.Group(), made = [], mats = []; G.name = 'snow trail'; G.visible = false;
  const spots = steps(), ys = grounds(C, spots), at = spots.map(([x, z], i) => ({ x, z, y: ys[i], k: 0, lit: 0 })).filter(p => p.y !== null), stop = grounds(C, WAY).map((y, i) => [WAY[i][0], y ?? FLOOR, WAY[i][1]]), low = stop[stop.length - 1][1];
  // ------------------------------------------------------------ shapes
  const leaf = (l, wide, up, turn, x = 0, z = 0) => { // a fern leaf of frost with a tooth on each side, bent like a cup
    const p = [], ix = []; for (let i = 0; i <= 3; i++) { const v = i / 3, e = wide * (i === 3 ? .02 : (i % 2 ? 1.05 : .55) * (1 - v * .4)), r = l * v * cos(up * (1 - v * .3)), h = l * v * sin(up * (.35 + v * .75)); p.push(-e, h, r - e * .5, 0, h - wide * .25, r, e, h, r - e * .5); if (i) { const a = (i - 1) * 3; for (const k of [0, 1]) ix.push(a + k, a + k + 3, a + k + 1, a + k + 1, a + k + 3, a + k + 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); g.rotateY(turn); g.translate(x, .012, z); return g; };
  function flower(m, X, Y, Z, s, deep = '#6fb4ea', pale = '#f4fcff') { const a = col(deep), b = col(pale), ink = (x, y, z) => mix(a, b, hypot(x - X, z - Z) / (.2 * s) + (y - Y) * .8); for (let i = 0; i < 6; i++) m.add(leaf(.21 * s, .042 * s, .35, i * PI / 3), ink, { at: [X, Y, Z] }); for (let i = 0; i < 4; i++) m.add(leaf(.13 * s, .040 * s, 1.0, i * PI * .5 + .3), ink, { at: [X, Y + .01, Z] }); m.add(new THREE.OctahedronGeometry(.024 * s, 0), pale, { at: [X, Y + .06 * s, Z] }); return m; }
  const tube = (m, pts, r0, r1, ink, n = 9, k = 6) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, n, 1, k), P = g.attributes.position, q = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= k; j++) { const a = i * (k + 1) + j; q.fromBufferAttribute(P, a).sub(o).multiplyScalar(r * (1 + .12 * sin(i * 3.1 + j * 2))).add(o); P.setXYZ(a, q.x, q.y, q.z); } } g.computeVertexNormals(); m.add(g, ink); return c; };
  const BELL = [stop[4][0] + .15, stop[4][1] + 1.22, stop[4][2] - .75], bark = (x, y) => mix(col('#4c3830'), col('#8d6d55'), .5 + .5 * sin(x * 23 + y * 31));
  function lying() { // the frozen flower of the wood, the branch the bell hangs on
    const m = maker(), [fx, fy, fz] = [stop[2][0] + .3, stop[2][1], stop[2][2] - 1.15];
    tube(m, [[fx, fy, fz], [fx + .03, fy + .2, fz + .01], [fx - .02, fy + .4, fz + .03], [fx + .03, fy + .52, fz + .1]], .016, .010, '#5c9a7a', 6, 5); for (const s of [-1, 1]) { const g = leaf(.24, .05, .7, s * 1.3 + .2); m.add(g, (x, y) => mix(col('#3f8a6a'), col('#bfe9e2'), (y - fy) * 5), { at: [fx, fy + .1, fz] }); }
    for (let i = 0; i < 7; i++) { const g = new THREE.SphereGeometry(1, 6, 4); g.scale(.052, .018, .092); g.translate(0, 0, .092); g.rotateX(-.42); g.rotateY(i * PI * 2 / 7); m.add(g, (x, y, z, r) => mix(col('#f7a8c4'), col('#e9f6ff'), hypot(r.x, r.z) * 6.2 - .15), { at: [fx + .03, fy + .53, fz + .1], turn: [.5, 0, 0] }); } m.add(new THREE.SphereGeometry(.036, 7, 5), '#ffe08a', { at: [fx + .03, fy + .55, fz + .115] });
    for (const [x, z, s, t] of [[-.1, .06, .2, .3], [.12, .05, .26, -.25], [.02, -.12, .32, .12], [-.16, -.08, .14, .5], [.2, -.06, .15, -.5]]) { const g = new THREE.ConeGeometry(.042, 1, 5); g.translate(0, .5, 0); m.add(g, (X, Y) => mix(col('#6aaee6'), col('#f2fbff'), (Y - fy) / s), { at: [fx + x, fy, fz + z], size: [1, s, 1], turn: [t * .5, x * 9, -t] }); } // needles of ice round its foot
    const [bx, by, bz] = BELL, px = stop[4][0] + .75, pz = stop[4][2] - 1.5, y0 = stop[4][1]; // a young bare tree beside the way: its branch hangs over
    tube(m, [[px, y0 - .05, pz], [px + .05, y0 + .55, pz - .02], [px - .04, y0 + 1.1, pz + .05], [px + .06, y0 + 1.9, pz - .03]], .058, .022, bark, 10, 6); tube(m, [[px - .03, y0 + 1.05, pz + .04], [px - .3, y0 + 1.36, pz + .33], [bx, by + .10, bz], [bx - .22, by + .08, bz + .26]], .034, .011, bark, 9, 5); tube(m, [[px, y0 + 1.4, pz], [px + .28, y0 + 1.72, pz - .2], [px + .36, y0 + 2.0, pz - .22]], .024, .008, bark, 6, 5);
    for (const [x, y, z, t] of [[px - .3, y0 + 1.38, pz + .33, 1], [bx - .22, by + .09, bz + .26, 2.2], [px + .36, y0 + 2.0, pz - .22, 4], [px + .06, y0 + 1.9, pz - .03, 5], [px + .2, y0 + 1.64, pz - .14, .4]]) for (const s of [0, 1.9]) m.add(leaf(.15, .034, .3, t + s), (X, Y, Z, r) => mix(col('#5fa07f'), col('#cfeee6'), hypot(r.x, r.z) * 6), { at: [x, y - .02, z] });
    return m.done();
  }
  const bell = () => { const m = maker(), a = col('#a8701f'), b = col('#ffd873'); m.add(new THREE.LatheGeometry([[.001, 0], [.022, -.004], [.034, -.03], [.040, -.07], [.056, -.098], [.050, -.1], [.001, -.05]].map(([r, y]) => new THREE.Vector2(r * 1.5, y * 1.5)).reverse(), 12), (x, y, z, r) => mix(a, b, .45 + r.x * 6 + r.z * 4), { at: [0, -.12, 0] }); m.add(new THREE.SphereGeometry(.022, 6, 5), '#7a4a16', { at: [0, -.275, 0] }); m.add(new THREE.CylinderGeometry(.008, .008, .16, 5), '#d5302c', { at: [0, -.05, 0] }); for (const s of [-1, 1]) m.add(new THREE.SphereGeometry(1, 6, 4), '#d5302c', { at: [s * .035, -.115, 0], size: [.036, .018, .014], turn: [0, 0, s * .5] }); return m.done(); };
  // ------------------------------------------------------------ in the world
  const mat = o => { const m = look.toon({ kind: 'plain', vertexColors: true, side: THREE.DoubleSide, ...o }); mats.push(m); return m; }; let ice = null, solid = null, F = null, L = null, B = null, built = false;
  const put = (o, name, more = {}) => { o.name = 'snow trail ' + name; made.push(o.geometry); Object.assign(o, { castShadow: false, receiveShadow: true }, more); G.add(o); return o; }, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), tint = new THREE.Color();
  function build() {
    built = true; ice = mat({ glow: .62, gloss: 2.4 }); solid = mat({ glow: .34, gloss: 1.2 });
    F = put(new THREE.InstancedMesh(flower(maker(), 0, 0, 0, 1).done(), ice, at.length), 'flowers', { frustumCulled: false }); for (let i = 0; i < at.length; i++) F.setColorAt(i, tint.setScalar(.5)); F.userData.always = true;
    L = put(new THREE.Mesh(lying(), solid), 'things', { castShadow: !K.low }); B = put(new THREE.Mesh(bell(), solid), 'bell'); B.position.set(BELL[0], BELL[1] + .1, BELL[2]);
    w.scene.add(G);
  }
  let on = false, pal = null, T = 0, reach = 0, all = false, swing = 0, rung = false, call = 4, dead = false; const said = new Set(), end = stop[stop.length - 1];
  const snow = (x, y, z, k = 6, kind = 'puff') => w.fx?.burst?.(kind, x, y, z, { n: k, scale: .7 }), say = (key, sec = 4) => { if (said.has(key)) return; said.add(key); K.say?.('me', key, sec); };
  function flowers(dt) { // where you have been stays; the next three wait; near you they shine
    let far = 0; for (let i = 0; i < at.length; i++) { const p = at[i], d = hypot(p.x - me.x, p.z - me.z); if (d < WAKE && abs(p.y - me.y) < 5) far = max(far, i + 1); }
    if (far > reach) reach = far; for (let i = 0; i < at.length; i++) {
      const p = at[i], d = hypot(p.x - me.x, p.z - me.z), here = i < reach + NEXT || all, close = here && d < WAKE; if (close && p.lit < .02 && p.k > .5) { K.audio?.play?.('touch', { vol: .25, pitch: 1.2 + (i % 5) * .12 }); }
      p.k += ((here ? 1 : 0) - p.k) * (1 - exp(-dt * 5)); p.lit += ((close ? 1 : 0) - p.lit) * (1 - exp(-dt * (close ? 6 : 1.6))); const b = K.still ? 1 : 1 + .05 * sin(T * 2.1 + i), s = p.k < .02 ? 0 : p.k * (.95 + .42 * p.lit) * b;
      Q.setFromEuler(E.set(0, i * 2.1 + p.lit * .5, 0)); F.setMatrixAt(i, M4.compose(P.set(p.x, p.y + .01, p.z), Q, S.setScalar(s))); F.setColorAt(i, tint.setRGB(.55 + 1.05 * p.lit, .66 + 1.0 * p.lit, .82 + .95 * p.lit));
    } F.instanceMatrix.needsUpdate = true; F.instanceColor.needsUpdate = true;
  }
  function ring() { swing = 1; K.audio?.play?.('gem', { vol: .8, pitch: 1.5 }); snow(BELL[0], BELL[1] - .1, BELL[2], 5, 'glow'); }
  const T_ = {
    get calls() { return on ? G.children.filter(o => o.visible).length : 0; }, get tris() { return on ? G.children.reduce((s, o) => s + (o.visible ? o.geometry.index.count / 3 * (o.isInstancedMesh ? o.count : 1) : 0), 0) : 0; }, G, flowers: at, stops: STOPS, bell: BELL,
    set(o = {}) { // the state of the quest, as often as you like
      if ('pal' in o) pal = o.pal; if ('all' in o) all = !!o.all; if ('on' in o && !!o.on !== on) { on = !!o.on; if (on) { reach = 0; said.clear(); rung = false; for (const p of at) p.k = p.lit = 0; if (!built) build(); } } G.visible = on; return T_;
    },
    update(dt) {
      if (!built || dead) return; G.visible = on; if (!on) return; T += dt; flowers(dt);
      const d = i => hypot(stop[i][0] - me.x, stop[i][2] - me.z), high = abs(me.y - low) < 3.5; if (d(2) < 3.6) say('trail_1'); if (d(4) < 4) say('trail_2');
      const db = hypot(BELL[0] - me.x, BELL[2] - me.z); if (db < 1.05 && !rung) { rung = true; ring(); } else if (db > 1.8) rung = false; swing *= exp(-dt * .8); B.rotation.set(K.still ? 0 : sin(T * 6.5) * .5 * swing + sin(T * 1.3) * .04, 0, K.still ? 0 : sin(T * 5.6 + 1) * .3 * swing);
      const dh = hypot(end[0] - me.x, end[2] - me.z); if (high && dh < 20 && dh > 5 && !K.busy?.() && (call -= dt) <= 0) { call = 9; pal?.voice?.('la'); } // his two notes, out of the ice; not while you play
      if (d(6) < 5) say('trail_3');
    },
    dispose() { if (dead) return; dead = true; G.removeFromParent(); for (const o of G.children) if (o.isInstancedMesh) o.dispose(); for (const g of made) g.dispose(); for (const m of mats) m.dispose(); G.clear(); },
  }; return T_;
}
