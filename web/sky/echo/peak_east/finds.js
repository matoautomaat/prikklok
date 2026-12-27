// The Daughter's Back, what lies there to find: the sleeping face in the scree, the shepherd's hut with its fire and the map on the wall, and the short cuts: a rope from the rim into the fog,
// a chute of ice from the ridge to the cave, the rope lift on the ridge. Also the small lanterns at the resting places. Numbers and walls: places/peak_east.js.
//   layFinds(K)   all that stands still      const F = createFinds(X, K, { told, tell, play, ride, lift })     F.update(dt), F.offers(offer), F.lights(), F.dispose()
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { block, facets } from './rock.js';
const { PI, sin, cos, max, min, hypot, sqrt } = Math, TAU = PI * 2, some = n => { const q = sin(n * 91.7 + 5.1) * 43758.5453; return q - Math.floor(q); };
const WOOD = 0x6d4634, PALE = 0x8d6a4c, DARK = 0x3f2c2c, STONE = 0x8f8f97, SLATE = 0x565a6b, SNOW = 0xf1f6ff, MOSS = 0x6f8a63, CLOTH = 0xb8483c, ROPE = 0xc9a86a, ICE = 0xbfe2f2, DEEP = 0x5c9cc0;
const smooth = k => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
const posts = E => E.RESTS.map(([, x, z, yaw]) => [x + cos(yaw) * 1.7, z - sin(yaw) * 1.7]);
const TALES = ['pe.tale1', 'pe.tale2', 'pe.tale3'];

// a trough of ice from a to b, straight along z
function chute({ x, z0, z1, y0, y1, w }, n) {
  const F = facets(), row = [[-w - .42, -.75, 0x9acce2], [-w - .4, .5, SNOW], [-w - .1, .52, SNOW], [-w + .22, .05, ICE], [0, -.02, 0xdff3fb], [w - .22, .05, ICE], [w + .1, .52, SNOW], [w + .4, .5, SNOW], [w + .42, -.75, 0x9acce2]];
  const at = (i, k) => { const u = i / n, [X, Y] = row[k]; return [x + X * (1 + (k % 8 ? 0 : .1 * some(i * 3 + k))), y0 + (y1 - y0) * u + Y + (k === 0 || k === 8 ? -.5 * some(i * 7 + k) : 0), z0 + (z1 - z0) * u]; };
  for (let i = 0; i < n; i++) for (let k = 0; k + 1 < row.length; k++) { const a = at(i, k), b = at(i, k + 1), c = at(i + 1, k), d = at(i + 1, k + 1), p = row[k][2], q = row[k + 1][2]; F.tri(a, c, b, p, p, q); F.tri(b, c, d, q, p, q); } return F.done();
}

export function layFinds({ E, g, low, part, flat, ice, stone }) {
  const S = E.SHORT.slide, { HUT: H, FACE } = E;
  part(ice, 1e9, M => { M.put(chute(S, low ? 7 : 12), 0xffffff, 0, 0, 0, { own: true }); for (let i = 1; i < 5; i++) { const u = i / 5.2, z = S.z0 + (S.z1 - S.z0) * u, y = S.y0 + (S.y1 - S.y0) * u, f = g(S.x, z); if (y - f > 1.2) for (const s of [-1, 1]) M.beam(i % 2 ? ICE : 0x8fc4de, [S.x + s * 1.1, f - .6, z + .5 * s], [S.x + s * .5, y - .4, z], .34); } }); // ice pillars carry it where the wall falls away
  part(stone, 150, M => { // the sleeping face: one great boulder, two lids that are shut, a nose, a mouth, moss for hair
    const { x, z, yaw } = FACE, y = g(x, z) - E.FACE_LOW, c = cos(yaw), s = sin(yaw), at = (u, v, d) => [x + u * c + d * s, y + v, z - u * s + d * c], ball = new T.IcosahedronGeometry(1, 1), rock = (u, v, d, sx, sy, sz, col, rx = 0, rz = 0) => M.put(ball, col, ...at(u, v, d), { yaw, rx, rz, s: [sx, sy, sz] });
    M.put(block(41, null, 1), 0xffffff, x, y + 2, z, { own: true, yaw, s: [3.5, 3.4, 2.7] }); rock(0, 2.6, .8, 2.75, 2.7, 2.1, 0x4a4b55);
    rock(0, 4.35, 2.15, 2.5, .38, .75, 0x35363f, .25); rock(0, 2.75, 2.75, .42, 1.15, .62, 0x5a5b66, -.16); rock(0, 1.95, 3.05, .72, .36, .5, 0x50515c); for (const e of [-1, 1]) { rock(e * 1.72, 2.4, 2.05, .8, .62, .6, 0x50515c); } for (const [u, d, q, i] of [[-3.7, .6, 1.7, 1], [3.6, .9, 1.5, 2], [-2.6, 2.6, .9, 3], [2.9, 2.7, 1.1, 4], [4.9, -.4, 1.2, 5], [-5.2, .2, 1, 6]]) { const [X, , Z] = at(u, 0, d); M.put(block(i + 90, null, q > 1 ? 1 : 0), 0xffffff, X, g(X, Z) + q * .1, Z, { own: true, yaw: i, s: [q * 1.2, q * .9, q] }); }
    rock(0, 1.2, 2.55, 1.15, .2, .52, 0x3a3b45); rock(0, .82, 2.6, .95, .22, .5, 0x50515c); rock(0, .2, 2.3, 1.3, .55, .7, 0x44454f); for (let i = 0; i < 7; i++) { const u = (i - 3) * .78; rock(u, 5.02 - .19 * u * u, .5 + .9 * some(i), .75 + .3 * some(i + 9), .3 + .2 * some(i + 4), .9, i % 3 ? 0x4b5a2c : 0x5d6c36, .2, -u * .22); }
  });
  part(flat, low ? 90 : 150, M => { // three walls of stacked stone, a roof of planks under snowless moss, a hearth, a log to sit on
    const { x, y, z, hx, hz, h } = H, wall = (X, Z, w, d) => { const n = 4; for (let i = 0; i < n; i++) { const e = some(i * 3 + X) * .1; M.box(i % 2 ? STONE : 0x7c7d88, X, y + (i + .5) * h / n, Z, w + e, h / n - .03, d + e); } };
    M.box(0x6f6a6a, x, y - .12, z - .1, hx * 2 + .7, .3, hz * 2 + .9); wall(x, z + hz, hx * 2 + .4, .42); wall(x - hx, z, .42, hz * 2); wall(x + hx, z, .42, hz * 2);
    for (const s of [-1, 1]) { M.beam(WOOD, [x + s * hx, y, z - hz - .15], [x + s * hx, y + h + .15, z - hz - .15], .13); M.box(s < 0 ? 0x5c4a3c : 0x66523f, x + s * (hx / 2 + .16), y + h + .72, z - .15, hx + .95, .12, hz * 2 + 1.5, { rz: -s * .42 }); for (let i = 0; i < 4; i++) M.box(MOSS, x + s * (.5 + .8 * i), y + h + 1.14 - .355 * i, z - .9 + 1.6 * some(i * 5 + s), .8, .13, .9 + some(i), { rz: -s * .42 }); }
    M.beam(DARK, [x - hx - .5, y + h + .06, z - hz - .15], [x + hx + .5, y + h + .06, z - hz - .15], .1); M.beam(DARK, [x, y + h + 1.28, z - hz - 1], [x, y + h + 1.28, z + hz + .8], .1); M.box(0x7c7d88, x, y + h + .5, z + hz, hx * 1.5, .5, .4); M.box(0x7c7d88, x, y + h + .9, z + hz, hx * .7, .4, .4); // the gable
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; M.ball(i % 2 ? SLATE : STONE, x + sin(a) * .55, y + .12, z + .1 + cos(a) * .55, [.22, .18, .2]); } for (const a of [.4, 1.5, 2.6]) M.beam(DARK, [x + sin(a) * .4, y + .1, z + .1 + cos(a) * .4], [x - sin(a) * .3, y + .32, z + .1 - cos(a) * .3], .07);
    for (const s of [-1, 1]) { M.beam(PALE, [x + s * 1.75, y + .3, z - .9], [x + s * 1.75, y + .3, z + 1], .24); } M.beam(WOOD, [x - 1.5, y + 1.9, z + hz - .24], [x + 1.5, y + 1.9, z + hz - .24], .05); M.box(0xe0bf94, x, y + h / 2 + .1, z + hz - .235, hx * 2 - .3, h - .3, .04); for (const s of [-1, 1]) M.box(0xd2b088, x + s * (hx - .235), y + h / 2 + .1, z - .1, .04, h - .3, hz * 2 - .5); M.box(CLOTH, x + hx - .3, y + 1.5, z - .6, .06, .9, .7); M.beam(ROPE, [x - hx + .3, y + .05, z - 1.4], [x - hx + .42, y + 1.9, z - 1.2], .04); }); // a cloth, and the shepherd's staff
  part(flat, low ? 90 : 150, M => {
    for (const [X, Z] of [E.SHORT.rope.top, E.SHORT.rope.foot]) { const y = g(X, Z); M.beam(WOOD, [X, y - .4, Z], [X, y + 2.6, Z], .15); M.beam(DARK, [X - .5, y + 2.35, Z], [X + .5, y + 2.35, Z], .09); M.box(CLOTH, X + .42, y + 2.05, Z, .34, .5, .04); for (let i = 0; i < 3; i++) M.ball(STONE, X + sin(i * 2.1) * .34, y + .06, Z + cos(i * 2.1) * .34, [.3, .22, .28]); }
    for (const [x, z] of posts(E)) { const y = g(x, z); M.beam(WOOD, [x, y - .3, z], [x, y + 1.55, z], .075); M.beam(WOOD, [x, y + 1.5, z], [x + .42, y + 1.62, z], .05); M.box(DARK, x + .4, y + 1.5, z, .3, .05, .3); M.box(DARK, x + .4, y + 1.1, z, .26, .05, .26); }
    { const [x, z] = FACE.from, y = g(x, z); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; M.ball(i % 2 ? STONE : SLATE, x + sin(a) * 1.15, y + .03, z + cos(a) * 1.15, [.24, .13, .2]); } } }); // a ring of stones: stand here
}

export function createFinds(X, { C, w, low, E, g, root, look }, { told, tell, play, ride, lift }) {
  const { ui, t, me, p } = X, own = [], keep = m => { own.push(m.geometry, m.material); root.add(m); return m; }, { HUT: H, FACE, SHORT } = E; let clock = 0, eye = 0, stood = 0, tale = 0, roped = !!told('e.rope');
  // ---- the eye behind its lid
  const head = new T.Group(); head.position.set(FACE.x, g(FACE.x, FACE.z) - E.FACE_LOW, FACE.z); head.rotation.y = FACE.yaw; root.add(head); const lids = [], grey = look.toon({ kind: 'plain', color: 0x6c6d78 }), amber = new T.MeshBasicMaterial({ vertexColors: true }); own.push(grey, amber);
  const iris = new T.SphereGeometry(1, 12, 8); { const P = iris.attributes.position, K = [], c = new T.Color(); for (let i = 0; i < P.count; i++) { const d = hypot(P.getX(i) / .32, P.getY(i) / .8); c.set(P.getZ(i) > 0 && d < 1 ? 0x1c1420 : d < 2.1 ? 0xffb547 : 0xc46a1c); K.push(c.r, c.g, c.b); } iris.setAttribute('color', new T.Float32BufferAttribute(K, 3)); } const lid = new T.SphereGeometry(1.12, low ? 9 : 12, 5, 0, TAU, 0, PI * .5); own.push(iris, lid);
  for (const e of [-1, 1]) { const b = new T.Group(); b.position.set(e * 1.12, 3.42, 2.42); b.scale.set(.66, .42, .5); const ball = new T.Mesh(iris, amber), up = new T.Mesh(lid, grey), down = new T.Mesh(lid, grey); down.rotation.x = PI; b.add(up, down); if (e < 0) b.add(ball); ball.visible = false; head.add(b); if (e < 0) lids.push(up, down, ball); }
  // ---- fire, and the light of the lanterns at the resting places: one drawing
  const cone = new T.ConeGeometry(1, 1, 5, 1, true).translate(0, .5, 0); { const K = [], c = new T.Color(), P = cone.attributes.position; for (let i = 0; i < P.count; i++) { c.set(P.getY(i) > .5 ? 0xff6a1c : 0xffd36a); K.push(c.r, c.g, c.b); } cone.setAttribute('color', new T.Float32BufferAttribute(K, 3)); }
  const fire = keep(new T.InstancedMesh(cone, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), 4)), M = new T.Matrix4(), size = new T.Vector3(); fire.name = 'pe-fire'; fire.frustumCulled = false;
  const glow = keep(new T.InstancedMesh(new T.BoxGeometry(.2, .34, .2), new T.MeshBasicMaterial({ color: 0xffcf7a }), 4)); glow.name = 'pe-rest'; posts(E).forEach(([x, z], i) => { M.makeTranslation(x + .4, g(x, z) + 1.3, z); glow.setMatrixAt(i, M); }); glow.computeBoundingSphere();
  // ---- the map on the wall, painted from the same numbers as the land
  const chart = (() => { const cv = document.createElement('canvas'); cv.width = 384; cv.height = 256; const c = cv.getContext?.('2d'); if (!c) return null; const X_ = x => 12 + (x + 75) * 1.02, Z_ = z => 132 + z * 1.02, blob = (x, z, r, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(X_(x), Z_(z), r, r * .94, 0, 0, TAU); c.fill(); };
    c.fillStyle = '#d9c39a'; c.fillRect(0, 0, 384, 256); for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? 'rgba(120,84,44,.07)' : 'rgba(255,244,214,.12)'; c.beginPath(); c.ellipse(some(i) * 384, some(i + 80) * 256, 8 + 30 * some(i + 9), 5 + 14 * some(i + 5), some(i) * 3, 0, TAU); c.fill(); }
    blob(0, 0, 70, '#a9977c'); blob(-10, -14, 40, '#8b7a68'); for (const [x, z, r] of E.BLOBS) blob(x, z, r * 1.02, '#b9b184'); for (const [x, z, , r] of E.CRAGS) blob(x, z, r * 1.1, '#8d8577'); for (const [x, z, r] of E.HOLLOWS) blob(x, z, r * .8, '#c9cbb8'); for (const [x, z, r] of E.LAKE.blobs) blob(x, z, r, '#5f94a8'); blob(E.ISLE.x, E.ISLE.z, 4, '#d9c39a');
    c.strokeStyle = '#7a4326'; c.lineWidth = 2.6; c.setLineDash([7, 4]); for (const l of Object.values(E.ROADS)) { c.beginPath(); E.curve(l).forEach(([x, z], i) => (i ? c.lineTo(X_(x), Z_(z)) : c.moveTo(X_(x), Z_(z)))); c.stroke(); } c.setLineDash([]);
    c.fillStyle = '#5a5560'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X_(E.HORN.x) + s * 2, Z_(E.HORN.z) + 12); c.lineTo(X_(E.HORN.x) + s * 7, Z_(E.HORN.z) - 24); c.lineTo(X_(E.HORN.x) + s * 15, Z_(E.HORN.z) + 12); c.fill(); }
    c.strokeStyle = '#b3322a'; c.lineWidth = 3; for (const [k, x, z] of E.FINDS) { if (k === 'eye' || k === 'hut') continue; const a = X_(x), b = Z_(z); c.beginPath(); c.moveTo(a - 4, b - 4); c.lineTo(a + 4, b + 4); c.moveTo(a + 4, b - 4); c.lineTo(a - 4, b + 4); c.stroke(); } c.fillStyle = '#b3322a'; c.beginPath(); c.moveTo(X_(H.x), Z_(H.z) - 7); c.lineTo(X_(H.x) + 7, Z_(H.z) + 5); c.lineTo(X_(H.x) - 7, Z_(H.z) + 5); c.fill(); c.strokeStyle = '#6b4a2c'; c.lineWidth = 6; c.strokeRect(3, 3, 378, 250);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; own.push(tex); const m = keep(new T.Mesh(new T.PlaneGeometry(2.5, 1.66), new T.MeshBasicMaterial({ map: tex, color: 0xd9c8b0 }))); m.position.set(H.x, H.y + 1.5, H.z + H.hz - .26); m.rotation.y = PI; m.name = 'pe-map'; return m; })();
  // ---- the rope, once it hangs
  const line = (() => { const [a, b] = [SHORT.rope.top, SHORT.rope.foot], A = new T.Vector3(a[0], g(...a) + 2.35, a[1]), B = new T.Vector3(b[0], g(...b) + 2.35, b[1]), n = 14, P = [], I = []; for (let i = 0; i <= n; i++) { const u = i / n, q = A.clone().lerp(B, u); q.y = max(q.y - 5 * u * (1 - u), g(q.x, q.z) + 1); for (const [dx, dy] of [[-.05, 0], [.05, 0], [0, .07]]) P.push(q.x + dx, q.y + dy, q.z + dx); if (i < n) for (let k = 0; k < 3; k++) { const o = i * 3 + k, e = i * 3 + (k + 1) % 3; I.push(o, o + 3, e, e, o + 3, e + 3); } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); const m = keep(new T.Mesh(G, look.toon({ kind: 'plain', color: ROPE, side: T.DoubleSide }))); m.name = 'pe-rope'; m.visible = roped; return m; })();
  const near = (x, z, r) => hypot(me.x - x, me.z - z) < r, L = SHORT.lift, spot = ([x, z], dx) => ({ x: x + dx, y: g(x + dx, z) + .1, z });
  const next = () => { const l = [['e.bell', 'pe.h.bell'], ['e.l6', 'pe.h.lamps'], ['e.face', 'pe.h.face'], ['e.rope', 'pe.h.rope'], ['l.ridge', 'pe.h.ridge']]; for (const [k, h] of l) if (k === 'e.l6' ? !C.fogOpen : !told(k)) return h; return 'pe.h.all'; };
  return {
    lights: () => [{ x: H.x, y: H.y + .9, z: H.z + .1, power: 1.15, lit: true }, ...posts(E).map(([x, z]) => ({ x: x + .4, y: g(x, z) + 1.3, z, power: .7, lit: true }))], get eye() { return eye; }, get roped() { return roped; },
    offers(offer) {
      offer('e.fire', H.x, H.y, H.z + .1, 1.75, 'heart', 'pe.warm', () => { X.audio?.play?.('lantern'); ui.say(t(TALES[tale++ % 3]), { icon: 'heart', ms: 5600 }); }); offer('e.map', H.x, H.y, H.z + H.hz - .3, 1.6, 'map', 'pe.map', () => ui.say(t(next()), { icon: 'map', ms: 5200 }));
      const { top, foot } = SHORT.rope; if (!roped) offer('e.rope', top[0], g(...top), top[1], 2.2, 'rope', 'pe.rope', () => { roped = line.visible = true; tell('e.rope'); X.audio?.play?.('lantern'); w.fx.burst?.('dust', foot[0], g(...foot) + .3, foot[1]); ui.say(t('pe.roped'), { icon: 'rope', ms: 3600 }); }); else { offer('e.down', top[0], g(...top), top[1], 2.2, 'rope', 'pe.down', () => ride({ ...spot(foot, -1.4), yaw: -1.2 })); offer('e.up', foot[0], g(...foot), foot[1], 2.2, 'rope', 'pe.up', () => ride({ ...spot(top, 1.2), yaw: -1.9 })); }
    },
    update(dt) {
      clock += dt; const fires = near(H.x, H.z, low ? 60 : 110); fire.visible = fires; if (fires) { for (let i = 0; i < 4; i++) { const a = i * 1.9, r = i ? .17 : 0, s = (i ? .13 : .2) * (1 + .12 * sin(clock * 9 + i)), h = (i ? .5 : .85) * (1 + .2 * sin(clock * 7.3 + i * 2.1) + .1 * sin(clock * 17 + i)); M.makeRotationY(clock * .6 + i); M.scale(size.set(s, h, s)).setPosition(H.x + sin(a) * r, H.y + .14, H.z + .1 + cos(a) * r); fire.setMatrixAt(i, M); } fire.instanceMatrix.needsUpdate = true; }
      if (chart) chart.visible = near(H.x, H.z, 26); glow.visible = near(170, 0, 130);
      const [fx, fz, fr] = FACE.from, on = near(fx, fz, eye > .3 ? fr + 2.5 : fr - 1.6) && !!p.ground; stood = on ? stood + dt : 0; eye = max(0, min(1, eye + (stood > .5 ? dt / 1.1 : -dt / 1.6))); if (stood > 1.3 && !told('e.face')) { tell('e.face'); play('breath', { vol: .5, pitch: .7, at: [FACE.x, g(FACE.x, FACE.z) + 3, FACE.z], reach: 40 }); ui.say(t('pe.face'), { icon: 'hand', ms: 4600 }); }
      const k = smooth(eye), wink = eye > .98 && clock % 5 > 4.82 ? .75 : 0; lids[0].rotation.x = -1.05 * k * (1 - wink); lids[1].rotation.x = PI + .55 * k * (1 - wink); lids[2].visible = eye > .02;
      if (near(L.x, L.z, 4) && !told('l.ridge') && p.ground) { tell('l.ridge'); lift('ridge'); X.audio?.play?.('lantern'); ui.say(t('pk.lift'), { icon: 'rope', ms: 3600 }); }
    },
    dispose() { for (const o of own) o.dispose(); fire.dispose(); glow.dispose(); },
  };
}
