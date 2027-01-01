// The Daughter's Back, what answers you: ice floes to hop over, the bell on the island, seven lamps in the fog. Once lit they stay lit, and with all seven the fog opens for good.
// No reward and no duty: the valley that answers is the present. All places come from places/peak_east.js.
//   const L = createLive(X, K, { told, tell, play })    L.update(dt)  outside, once a picture    L.offers(offer)    L.lights()  what gives light    L.dispose()
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker } from '../skerry/shapes.js';
const { PI, sin, cos, max, min, hypot, exp, floor } = Math, TAU = PI * 2, some = n => { const q = sin(n * 91.7 + 5.1) * 43758.5453; return q - floor(q); };
const WOOD = 0x6d4634, DARK = 0x4b3130, ROPE = 0xc9a86a, BRONZE = 0x9a7440, EDGE = 0xc79a55, STONE = 0xa8a6a4, MOSS = 0x6f8a63, CLOTH = 0xb8483c;
const SWING = 2.3; // how fast the bell swings to and fro

// a floe: a broken plate, white above, blue where it goes under
function floe(M, x, y, z, r, i, low) {
  const n = low ? 9 : 13, P = [], N = [], K = [], I = [], top = new T.Color(0xf1f7ff), rim = new T.Color(0xc4def0), deep = new T.Color(0x5c9cc0), put = (a, k, h, c, up) => { const q = r * k * (.84 + .26 * some(i * 13 + a % n)); P.push(sin(a / n * TAU) * q, h, cos(a / n * TAU) * q); N.push(sin(a / n * TAU) * (1 - up), up, cos(a / n * TAU) * (1 - up)); K.push(c.r, c.g, c.b); };
  P.push(0, .02, 0); N.push(0, 1, 0); K.push(top.r, top.g, top.b); for (const [k, h, c, up] of [[.9, .01, top, 1], [1, -.05, rim, .5], [1.02, -.3, deep, .1]]) for (let a = 0; a < n; a++) put(a, k, h, c, up);
  for (let a = 0; a < n; a++) { const b = (a + 1) % n; I.push(0, 1 + a, 1 + b); for (let k = 0; k < 2; k++) { const o = 1 + k * n; I.push(o + a, o + a + n, o + b, o + b, o + a + n, o + b + n); } }
  const g = new T.BufferGeometry(); g.setIndex(I); for (const [k, a] of [['position', P], ['normal', N], ['color', K]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3)); M.put(g, 0xffffff, x, y, z, { own: true }); g.dispose();
}
// a shape turned on a wheel: [[radius, height, colour], ...]
const turned = (rows, n) => { const P = [], N = [], K = [], I = [], c = new T.Color(); rows.forEach(([r, y, col], k) => { const a = rows[max(0, k - 1)], b = rows[min(rows.length - 1, k + 1)], l = hypot(b[1] - a[1], b[0] - a[0]) || 1, nr = (a[1] - b[1]) / l, ny = (b[0] - a[0]) / l; c.set(col); for (let j = 0; j <= n; j++) { const t = j / n * TAU; P.push(sin(t) * r, y, cos(t) * r); N.push(sin(t) * nr, ny, cos(t) * nr); K.push(c.r, c.g, c.b); } });
  for (let k = 0; k + 1 < rows.length; k++) for (let j = 0; j < n; j++) { const a = k * (n + 1) + j, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new T.BufferGeometry(); g.setIndex(I); for (const [k, a] of [['position', P], ['normal', N], ['color', K]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3)); return g; };

export function layLive({ E, g, low, part, flat, ice }) {
  part(ice, low ? 120 : 200, M => { E.FLOES.forEach(([x, z, r], i) => floe(M, x, E.LAKE.y + E.FLOAT, z, r, i, low)); E.SHARDS.forEach(([x, z, r], i) => floe(M, x, E.LAKE.y + .06, z, r, i + 50, true)); }, false);
  part(flat, low ? 150 : 230, M => { // the frame of the bell: two pairs of legs, a beam with raised ends, a small roof
    const { x, z } = E.ISLE, y = g(x, z), h = E.BELL.h; for (const s of [-1, 1]) { for (const t of [-.62, .62]) M.beam(WOOD, [x + s * 2.15, y - .4, z + t * 1.7], [x + s * 1.75, y + h + .25, z + t * .3], .15); M.beam(DARK, [x + s * 2.05, y + 1.15, z - .85], [x + s * 2.05, y + 1.15, z + .85], .09); M.ball(STONE, x + s * 2.18, y + .02, z - 1.05, [.42, .24, .42]); M.ball(STONE, x + s * 2.18, y + .02, z + 1.05, [.42, .24, .42]); }
    M.beam(WOOD, [x - 2.7, y + h + .28, z], [x + 2.7, y + h + .28, z], .19); M.beam(DARK, [x - 3, y + h + .86, z], [x + 3, y + h + .86, z], .13); for (const s of [-1, 1]) { M.box(DARK, x, y + h + .66, z + s * .52, 5.7, .09, 1.15, { rx: s * .42 }); M.beam(DARK, [x + s * 2.85, y + h + .86, z], [x + s * 3.5, y + h + 1.16, z], .11); M.beam(ROPE, [x + s * 2.3, y + h + .3, z + .2], [x + s * 2.35, y + h - .75, z + .28], .035); M.box(CLOTH, x + s * 2.36, y + h - .95, z + .3, .2, .5, .03); } });
  part(flat, low ? 60 : 110, M => E.LAMPS.forEach(([x, z], i) => { // old stone lanterns, a little out of true
    const y = g(x, z) - .1, a = some(i) * TAU, k = .05 * (some(i + 9) - .5); M.box(STONE, x, y + .16, z, .8, .36, .8, { yaw: a }); M.beam(STONE, [x, y + .3, z], [x + k, y + 1.12, z], .17); M.box(STONE, x + k, y + 1.18, z, .66, .14, .66, { yaw: a }); for (let j = 0; j < 4; j++) { const t = a + PI / 4 + j * PI / 2; M.box(STONE, x + k + sin(t) * .33, y + 1.44, z + cos(t) * .33, .1, .42, .1, { yaw: a }); }
    M.put(turned([[.06, .42, MOSS], [.2, .28, MOSS], [.52, .06, STONE], [.56, 0, STONE], [0, .01, DARK]], 6), 0xffffff, x + k, y + 1.64, z, { yaw: a, own: true }); }));
}

export function createLive(X, { C, w, low, E, g, root, look }, { told, tell, play }) {
  const { ui, t, me, p } = X, n = E.LAMPS.length, lit = E.LAMPS.map((_, i) => !!told('e.l' + i)), own = [], count = () => lit.filter(Boolean).length, keep = m => { own.push(m.geometry, m.material); root.add(m); return m; };
  let open = count() === n ? 1 : 0, swing = 0, clock = 0, rang = -99; const later = []; C.fogOpen = open === 1;
  // ---- the bell itself, on its own hook
  const B = E.ISLE, hook = new T.Group(), top = g(B.x, B.z) + E.BELL.h + .1; hook.position.set(B.x, top, B.z); root.add(hook);
  const bell = new T.Mesh(turned([[0, 0, DARK], [.1, 0, DARK], [.12, -.18, BRONZE], [.4, -.24, EDGE], [.56, -.42, BRONZE], [.62, -.78, BRONZE], [.66, -.84, EDGE], [.65, -.9, BRONZE], [.72, -1.3, BRONZE], [.88, -1.56, EDGE], [.86, -1.62, DARK], [.7, -1.5, DARK]], low ? 14 : 22), look.toon({ kind: 'metal', vertexColors: true, gloss: .7, side: T.DoubleSide })); own.push(bell.geometry, bell.material); bell.name = 'pe-bell'; bell.castShadow = true; hook.add(bell);
  // ---- the flames: one drawing; panes of paper with a light behind them; those that do not burn have no size
  const flame = new T.InstancedMesh(turned([[0, -.2, 0xff9a3c], [.3, -.2, 0xff9a3c], [.33, -.02, 0xffe3a4], [.3, .19, 0xffbe62], [0, .19, 0xffbe62]], 4), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), n), M = new T.Matrix4(), size = new T.Vector3(); flame.name = 'pe-flames'; flame.frustumCulled = false; own.push(flame.geometry, flame.material); root.add(flame);
  // ---- the fog lies in the hollows in three thin sheets. Inside it is the air itself that is thick (C.areas 'e_fog'); this is what you see of it from the hill
  const fog = look.glsl && (() => { const P = [], F = [], H = [], I = [], m = low ? 11 : 14; /* H: how high the layer hangs above the ground, so it thins out where the ground comes through */ for (const [x, z, r] of E.HOLLOWS) for (let l = 0; l < 3; l++) { const o = P.length / 3, R = r * (1.12 - .14 * l), y = E.heightOf(x, z) + 1.1 + l * 1.25; for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) { const u = i / m * 2 - 1, v = j / m * 2 - 1; P.push(x + u * R, y, z + v * R); F.push(u, v, l); H.push(y - E.heightOf(x + u * R, z + v * R)); } for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const u = (i + .5) / m * 2 - 1, v = (j + .5) / m * 2 - 1; if (hypot(u, v) > 1.1) continue; const a = o + j * (m + 1) + i; I.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2); } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('at', new T.Float32BufferAttribute(F, 3)); G.setAttribute('over', new T.Float32BufferAttribute(H, 1)); G.setIndex(I); const m2 = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...look.glsl.uniforms, open: { value: open } }, vertexShader: 'attribute vec3 at; attribute float over; varying vec3 q, W; varying float vO; void main() { q = at; vO = over; W = position; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `${look.glsl.pars}\nvarying vec3 q, W; varying float vO; uniform float open; void main() { float r = length( q.xy ), s = skTime * 0.05, n = 0.5 + 0.25 * sin( W.x * 0.31 + s * 3.0 + q.z * 2.0 + 1.3 * sin( W.z * 0.23 - s * 2.0 ) ) + 0.25 * sin( W.z * 0.47 - s * 4.0 + q.z + 1.1 * sin( W.x * 0.39 + s ) );
        float a = smoothstep( 1.0, 0.45, r + 0.35 * open ) * ( 0.42 + 0.5 * n ) * ( 0.62 - 0.12 * q.z ) * smoothstep( 0.05, 1.5, vO + 0.5 * ( n - 0.5 ) ) * smoothstep( 3.0, 15.0, distance( cameraPosition, W ) ) * ( 1.0 - open ); if ( a < 0.01 ) discard; gl_FragColor = vec4( skFog( mix( skFogCol, skSunCol, 0.22 + 0.2 * n ), W ), a ); ${look.glsl.end} }` }); const o = keep(new T.Mesh(G, m2)); o.name = 'pe-fog'; o.renderOrder = 3; o.visible = open < 1; return o; })();
  const flames = () => { E.LAMPS.forEach(([x, z], i) => { const s = lit[i] ? 1 + .03 * sin(clock * 7 + i * 2) + .02 * sin(clock * 17 + i) : 1e-4; M.makeRotationY(some(i) * TAU); M.scale(size.set(s, s, s)).setPosition(x + .05 * (some(i + 9) - .5), g(x, z) + 1.35, z); flame.setMatrixAt(i, M); }); flame.instanceMatrix.needsUpdate = true; };
  const after = (s, f) => later.push([s, f]);
  function ring() { rang = clock; swing = 1; const at = [B.x, top, B.z]; play('bigbell', { vol: 1, at, reach: 30 }); w.fx.burst?.('ring', B.x, E.LAKE.y + .3, B.z, { n: 1, scale: 3 });
    E.ANSWERS.forEach(([x, y, z, pitch], i) => after(1.5 + i * 1.15, () => play('bigbell', { vol: .8 - .1 * i, pitch, at: [x, y, z], reach: 120 }))); after(2.6, () => { if (!told('e.bell')) tell('e.bell'); ui.say(t('pe.answer'), { icon: 'hand', ms: 3600 }); }); }
  function light(i) { lit[i] = true; tell('e.l' + i); X.audio?.play?.('lantern'); const c = count(), [x, z] = E.LAMPS[i]; w.fx.burst?.('sparks', x, g(x, z) + 1.5, z, { n: 10 }); if (c < n) ui.say(n - c === 1 ? t('pe.last') : t('pe.lamps', { n: n - c }), { icon: 'lantern', ms: 2400 }); else after(.9, () => { C.fogOpen = true; X.audio?.play?.('finish'); ui.say(t('pe.open'), { icon: 'lantern', ms: 4200 }); }); }
  flames();
  return {
    lights: () => E.LAMPS.flatMap(([x, z], i) => (lit[i] ? [{ x, y: g(x, z) + 1.4, z, power: .9, lit: true }] : [])), get lit() { return count(); }, get open() { return open; }, ring, light,
    offers(offer) { if (me.y < E.ISLE.y + 2 && clock - rang > 4) offer('e.bell', B.x, g(B.x, B.z), B.z, 2.9, 'hand', 'pe.ring', ring); E.LAMPS.forEach(([x, z], i) => { if (!lit[i]) offer('e.l' + i, x, g(x, z), z, 2.2, 'lantern', 'pe.light', () => light(i)); }); },
    update(dt) {
      clock += dt; for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) later.splice(i, 1)[0][1]();
      if (swing > .002) { swing *= exp(-dt * .42); hook.rotation.x = .3 * swing * sin((clock - rang) * SWING); } if (hypot(me.x - 182, me.z - 40) < 70) flames();
      if (C.fogOpen && open < 1) { open = min(1, open + dt / 7); if (fog) { fog.material.uniforms.open.value = open; fog.visible = open < 1; } }
    },
    dispose() { later.length = 0; for (const o of own) o.dispose(); flame.dispose(); },
  };
}
