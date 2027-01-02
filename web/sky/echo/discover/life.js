// The life of every kind of thing to discover (echo/discover.js puts them there and asks them what the one button can do).
//   LIFE[kind](o, H) -> { build?(), update(dt, d, night), offer() }    o: the entry of C.discover with its groups   H: the helpers of discover.js
// Measures are those of the models (art/sky/discover.py): x to the right, z to the front. H.at(o, x, y, z) gives the place in the world.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { answerOf } from '../rules/treasures.js';
import { DEN, SHRINE, TREE } from '../../places/discover.js';
import { park } from '../tables/park.js'; // the stone tables with the board games
import { lanterns } from './lantern.js';
const { sin, cos, atan2, hypot, min, max, PI, abs, round, floor } = Math, TAU = PI * 2, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const rnd = n => abs(sin(n * 127.1 + 11.7) * 43758.5) % 1, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
const set = (m, i, x, y, z, yaw, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => { m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, yaw, rz, 'YXZ')), S.set(sx, sy, sz))); };
// one mesh out of triangles: [[x, y, z], ...] three by three, with a colour for each triangle
function shape(tris, colors) {
  const g = new THREE.BufferGeometry(), p = [], c = []; tris.forEach((t, i) => { for (const v of t) { p.push(...v); c.push(...(colors?.[i] ?? [1, 1, 1])); } });
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}

export const LIFE = {
  park,
  // ---- a seat; after a while the world plays along, very softly
  bench(o, H) {
    let next = 0, i = 0; const seat = { x: -.42, y: .53, z: .02, yaw: 0, view: { dist: 5.4, up: .9 } };
    return { update(dt) { if (H.sits(o) && (next -= dt) < 0) { next = 2.6 + rnd(i) * 2.4; H.note(o, [0, 2, 4, 7, 5, 9][i++ % 6], .22, 'fl'); } }, offer: () => H.spot(o, -.42, .5, .45, 1.7, { icon: 'sit', label: 'sit', name: 'bench', use: () => H.sit(o, seat) }) };
  },

  // ---- small feet that lead there, and three young birds who are not afraid enough
  nest(o, H) {
    let chicks = null, feet = null, T = rnd(o.x) * 9; const B = [[-.42, -.12, .5], [.36, -.22, -.4], [.05, .40, .1]].map(([x, z, a], i) => ({ x, z, a, hop: 0, look: 0, i, next: 1 + i }));
    return {
      build() {
        chicks = H.many(o, 'd_chick', 3, false); const g = shape([[-.09, .10], [0, .13], [.09, .10]].map(([x, z]) => [[-.018, 0, -.02], [x, 0, z], [.018, 0, -.02]])); feet = H.mesh(new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x4a3a24, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }), 34), o);
        for (let i = 0; i < 34; i++) { const z = 1.7 + i * .38, x = .9 * sin(z * .42) + (i % 2 ? .10 : -.10), w = H.at(o, x, 0, z), v = H.at(o, .9 * sin((z - .3) * .42), 0, z - .3); set(feet, i, w[0], H.ground(w[0], w[2], o.y) + .035, w[2], atan2(v[0] - w[0], v[2] - w[2]), 1.25); }
        feet.instanceMatrix.needsUpdate = true; feet.computeBoundingSphere();
      },
      update(dt, d) {
        T += dt; if (!chicks) return; feet.visible = d < 34; chicks.show(o.show === 'hi' || o.show === 'lo'); if (d > 30) return; const me = H.local(o), close = clamp((7 - d) / 4);
        for (const b of B) { if ((b.next -= dt) < 0) { b.next = (d < 5 ? 1.1 : 3) + rnd(T + b.i) * 2.5; b.hop = 1; if (d < 9) H.play('note', { n: 12 + b.i * 2 + round(rnd(T) * 2), on: 'bl', vol: .16 * (1 - d / 10) }); } b.hop = max(0, b.hop - dt * 2.6);
          const to = d < 8 ? atan2(me[0] - b.x, me[2] - b.z) : b.a + sin(T * .4 + b.i * 2) * .8, k = atan2(sin(to - b.look), cos(to - b.look)); b.look += clamp(k, -dt * 5, dt * 5); const h = sin(b.hop * PI) * (.10 + .10 * close), w = H.at(o, b.x, .24 + h, b.z), q = 1 + .10 * sin(b.hop * PI) + .02 * sin(T * 3 + b.i);
          chicks.each(m => set(m, b.i, w[0], w[1], w[2], o.yaw + b.look, o.size * (2 - q), o.size * q, o.size * (2 - q), 0, .10 * sin(T * 5 + b.i) * close)); } chicks.done();
      },
      offer: () => H.spot(o, 0, .4, .2, 2.5, { icon: 'hand', label: 'pet', name: 'nest', use() { const me = H.local(o), b = B.reduce((a, q) => (hypot(q.x - me[0], q.z - me[2]) < hypot(a.x - me[0], a.z - me[2]) ? q : a)), w = H.at(o, b.x, 1, b.z); for (const q of B) { q.hop = 1; q.next = .5 + q.i * .3; } H.fx('hearts', w); H.play('note', { n: 14, on: 'bl', vol: .5 }); H.play('note', { n: 17, on: 'bl', vol: .3 }); H.hero?.('happy', 1.4); H.once(o, 'peep', 'heart'); } }),
    };
  },

  // ---- white birds that rest in the grass, and all go up when you run at them. Who walks slowly may come close
  flock(o, H) {
    const n = H.low ? 26 : 40, R = 5.6; let m = null, T = rnd(o.z) * 50, up = 0, fly = false, left = 0, dir = 1, cx = 0, cz = 0;
    const B = Array.from({ length: n }, (_, i) => { const a = i * 2.39996, r = sqrt_(i / n) * R; return { x: sin(a) * r + rnd(i) * .5, z: cos(a) * r + rnd(i + 50) * .5, a: rnd(i + 9) * TAU, k: 0, late: rnd(i + 20) * .9, r: 6 + rnd(i + 31) * 6, h: 6 + rnd(i + 41) * 5, v: .52 + rnd(i + 61) * .14, y: null, wx: 0, wz: 0 }; });
    function sqrt_(v) { return Math.sqrt(v); }
    return {
      build() {
        const W = [.98, .98, .95], G = [.72, .76, .84], Y = [.95, .62, .20], t = [], c = [], add = (a, b, d, e, col) => { t.push([a, b, d], [a, d, e]); c.push(col, col); };
        const N = [0, .02, .24], tail = [0, .05, -.26], top = [0, .11, .02], L = [-.07, .03, .02], Rr = [.07, .03, .02], bot = [0, -.05, .02]; for (const [a, b, col] of [[L, top, W], [top, Rr, W], [Rr, bot, G], [bot, L, G]]) { t.push([N, b, a], [tail, a, b]); c.push(col, col); } t.push([[-.02, .03, .22], [.02, .03, .22], [0, .01, .32]]); c.push(Y);
        for (const s of [-1, 1]) add([s * .05, .06, .12], [s * .30, .16, .08], [s * .58, .10, -.08], [s * .06, .06, -.10], W); for (const s of [-1, 1]) { t.push([[s * .30, .16, .08], [s * .72, .06, -.10], [s * .58, .10, -.08]]); c.push(G); }
        m = H.mesh(new THREE.InstancedMesh(shape(t, c), H.look.toon({ vertexColors: true, kind: 'plain', side: THREE.DoubleSide }), n), o); m.frustumCulled = false; for (const b of B) { const w = H.at(o, b.x, 0, b.z); b.wx = w[0]; b.wz = w[2]; b.y = H.ground(w[0], w[2], o.y); }
      },
      update(dt, d) {
        if (!m) return; m.visible = d < 95; if (!m.visible) return; T += dt; const sp = H.speed(), away = fly ? left < 0 && (d > 9 || sp < .6) : false;
        if (!fly && d < R + 1.5 && (sp > 3.4 || H.air() && d < R) && up < .1) { fly = true; left = 9; dir = rnd(T) < .5 ? -1 : 1; H.play('wings', { vol: .55 }); H.play('rustle', { vol: .4 }); H.hero?.('wow', 1.2); } if (fly) { left -= dt; if (away) fly = false; } up = clamp(up + (fly ? dt / 1.9 : -dt / 3.2));
        for (let i = 0; i < n; i++) { const b = B[i], k = soft(up * 1.9 - b.late * .9 * (fly ? 1 : .6)), a = b.a + T * b.v * dir, fx = o.x + sin(a) * b.r, fz = o.z + cos(a) * b.r, x = b.wx + (fx - b.wx) * k, z = b.wz + (fz - b.wz) * k, y = b.y + .06 + (b.h + 1.2 * sin(T * .7 + i)) * k, head = a + dir * PI / 2, peck = k < .02 ? max(0, sin(T * (1 + rnd(i)) + i * 3) - .72) * 2.4 : 0;
          const f = k > .02 ? sin(T * (15 - 5 * k) + i * 2) : 0, w = k > .02 ? 1.15 : .26, yaw = b.a * (1 - k) + head * k + (k < .02 ? .5 * sin(T * .3 + i) : 0); set(m, i, x, y, z, yaw, w * 1.15, k > .02 ? .5 + 1.5 * f : .95, 1.15, peck, dir * -.35 * k); }
        m.instanceMatrix.needsUpdate = true;
      }, offer: () => null,
    };
  },

  // ---- three crystals with a voice each. The cave answers later and lower; when it has heard all three it shows its stars
  cave(o, H) {
    const C = [[2.05, 4], [PI, 0], [4.23, 7]].map(([a, n]) => ({ x: sin(a) * 4.0, z: cos(a) * 4.0, n, on: 0, hit: 0 })), later = []; let stars = null, shaft = null, k = 0, T = 0, sky = null, light = null, sung = 0;
    const tap = (c, i) => { c.on = 1; c.hit = 1; H.note(o, c.n, .8, 'bl'); for (let e = 1; e < 4; e++) later.push({ t: e * .85, n: c.n - e * 2, v: .55 / (1 + e) }); H.fx('glow', H.at(o, c.x, 1.3, c.z)); H.fx('sparkle', H.at(o, c.x, 1.6, c.z)); H.tick(8); if (C.every(q => q.on) && !sung) { sung = 1; later.push({ t: 1.7, f() { H.fx('fireflies', H.at(o, 0, 1.2, 0)); H.keep(o, 'cave'); } }); } };
    return {
      build() {
        const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d'), I = x.createImageData(64, 32); for (let j = 0; j < 32; j++) for (let i = 0; i < 64; i++) { const v = j / 31, u = abs(i / 31.5 - 1) / (.5 + .5 * v), k = 255 * soft(1 - u) * (1 - v) ** 1.2 * (.75 + .25 * sin(i * 1.1) * sin(i * .37)); I.data.set([k, k, k, 255], (j * 64 + i) * 4); } x.putImageData(I, 0, 0); // a beam with soft edges that always turns to you
        light = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0xfff0c4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); shaft = H.mesh(new THREE.Mesh(new THREE.PlaneGeometry(4.4, 6), light), o); H.place(shaft, o, 0, 3.05, 0);
        const s = .07, n = 64; sky = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); stars = H.mesh(new THREE.InstancedMesh(shape([[[0, s, 0], [-s * .28, 0, 0], [s * .28, 0, 0]], [[0, -s, 0], [s * .28, 0, 0], [-s * .28, 0, 0]], [[-s, 0, 0], [0, -s * .28, 0], [0, s * .28, 0]], [[s, 0, 0], [0, s * .28, 0], [0, -s * .28, 0]]]), sky, n), o);
        for (let i = 0; i < n; i++) { const a = rnd(i) * TAU, u = .42 + rnd(i + 70) * .44, r = (1.25 + 4.1 * cos(u * PI / 2) ** .62) * .90, y = 5.7 * sin(u * PI / 2) ** .92 - .55, w = H.at(o, sin(a) * r, y, cos(a) * r), z = o.size * (.7 + rnd(i + 30) * 1.7); set(stars, i, w[0], w[1], w[2], o.yaw + a + PI, z, z, z, .5); } stars.instanceMatrix.needsUpdate = true; stars.computeBoundingSphere();
      },
      update(dt, d, night) {
        T += dt; for (let i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) < 0) { const e = later.splice(i, 1)[0]; if (e.f) e.f(); else if (d < 26) H.play('note', { n: max(0, e.n + 5), on: 'bl', vol: e.v }); } if (!stars) return;
        const in_ = d < 5.2 * o.size && H.me.y < o.y + 5 * o.size; k = clamp(k + (sung && d < 14 ? dt : -dt) / 1.6); if (!in_ && d > 26 && sung) { sung = 0; for (const c of C) c.on = 0; } for (const c of C) c.hit = max(0, c.hit - dt * .7);
        const g = .25 + .5 * max(...C.map(c => c.hit)) + .35 * C.filter(c => c.on).length / 3 + .06 * sin(T * 1.4); H.glow(o, 'crystal', g); shaft.visible = d < 30 && night < .6 && o.show !== 'far'; light.opacity = .42 * (1 - night) * (1 + .08 * sin(T * .7)); if (shaft.visible) { const e = H.eye(); shaft.rotation.y = atan2(e.x - o.x, e.z - o.z); shaft.updateMatrix(); shaft.updateMatrixWorld(true); } stars.visible = k > .01; sky.opacity = soft(k) * (.8 + .2 * sin(T * 2.2));
      },
      offer: () => { const i = H.nearest(o, C, 2.2); return i && H.spot(o, i.x, 1.1, i.z, 2.2, { id: C.indexOf(i), icon: 'note', label: 'knock', name: 'cave', use: () => tap(i) }); },
    };
  },

  // ---- up the deck, up the yards, to what the look-out kept
  wreck(o, H) {
    let helm = 0; return { update(dt, d, night) { H.glow(o, 'glow', .1 + night); helm = max(0, helm - dt); },
      offer: () => H.spot(o, 0, 8.3, -1.45, 1.6, { id: 'chest', icon: 'chest', label: H.had(o) ? 'look' : 'open', name: 'wreck', use() { H.fx('sparkle', H.at(o, 0, 8.7, -1.45)); H.play('creak', { vol: .5 }); H.keep(o, 'chest'); } }, 1.4)
        || [H.spot(o, -1.05, 3.9, -5.4, 1.5, { id: 'log', icon: 'book', label: 'read', name: 'wreck', use: () => H.story(o, 'wreck') }, 1.2), H.spot(o, 0, 4, -4.75, 1.3, { id: 'helm', icon: 'hand', label: 'steer', name: 'wreck', use() { H.play('creak', { vol: .6 }); if (helm <= 0) H.say('wheel', 'ship', 3200); helm = 3; } }, 1.2)].reduce((a, q) => (q && (!a || q.d < a.d) ? q : a), null) };
  },

  // ---- nine strings. The wind finds one now and then; who walks through plays them all
  harp(o, H) {
    const n = 9, X = i => -1.76 + .44 * i, TOP = [3.86, 4.44, 4.80, 5.02, 5.12, 5.02, 4.80, 4.44, 3.86], K = 13, amp = new Float32Array(n); let m = null, pos = null, T = 0, was = null, wx = 0, wind = 2, strum = null, live = 0;
    const pluck = (i, v = 1) => { amp[i] = max(amp[i], .10 * v); H.play('note', { n: 2 + i, on: 'bl', vol: clamp(v) * .7 * H.fade(o, 26) }); };
    function draw() { for (let i = 0, q = 0; i < n; i++) for (let j = 0; j < K; j++) { const u = j / (K - 1), z = amp[i] * sin(u * PI) * sin(T * (42 - i * 2)) + amp[i] * .35 * sin(u * TAU) * sin(T * 71), y = .05 + (TOP[i] - .05) * u; for (const s of [-.013, .013]) { pos[q++] = X(i) + s; pos[q++] = y; pos[q++] = z; } } m.geometry.attributes.position.needsUpdate = true; }
    return {
      build() { const g = new THREE.BufferGeometry(), idx = []; pos = new Float32Array(n * K * 6); for (let i = 0; i < n; i++) for (let j = 0; j + 1 < K; j++) { const a = (i * K + j) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); m = H.mesh(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffe2a0, side: THREE.DoubleSide })), o); H.place(m, o, 0, 0, 0); draw(); g.computeBoundingSphere(); },
      update(dt, d) {
        if (!m) return; T += dt; m.visible = d < 60; const l = H.local(o); if (was !== null && d < 6 && l[1] < 4 && (was > 0) !== (l[2] > 0) && abs(l[0]) < 2.1) for (let i = 0; i < n; i++) if (abs(X(i) - l[0]) < .5) pluck(i, clamp(H.speed() / 5, .4, 1)); // you walk through
        if (d < 3 && abs(l[2]) < .35 && abs(l[0]) < 2) { const a = min(wx, l[0]), b = max(wx, l[0]); for (let i = 0; i < n; i++) if (X(i) > a && X(i) <= b) pluck(i, .6); } was = d < 6 ? l[2] : null; wx = l[0];
        if (strum) { strum.t -= dt; if (strum.t < 0) { pluck(strum.d > 0 ? strum.i : n - 1 - strum.i, .9); strum.t = .085; if (++strum.i >= n) strum = null; } } else if ((wind -= dt) < 0) { wind = 1.6 + rnd(T) * 4.5; if (d < 24) pluck(floor(rnd(T + 3) * n), .28); }
        let a = 0; for (let i = 0; i < n; i++) { amp[i] *= Math.exp(-1.5 * dt); a = max(a, amp[i]); } if (a > .002 && d < 40 || live) { draw(); live = a > .002 ? 1 : 0; }
      },
      offer: () => H.spot(o, 0, 1.4, 0, 2.6, { icon: 'note', label: 'play', name: 'harp', use() { const l = H.local(o); strum = { i: 0, t: 0, d: l[0] < 0 ? 1 : -1 }; H.tick(6); } }),
    };
  },

  // ---- three stones turn like the three signs on the door: then it sinks into the ground
  ruin(o, H) {
    const A = answerOf(o.id), X = [-2.7, 0, 2.7], S3 = X.map((x, i) => ({ x, z: .6, i, to: 0, a: 0 })); let turns = null, door = null, signs = null, k = 0, open = false, start = true, T = 0, told = 0; const ok = () => S3.every((s, i) => ((s.to % 3) + 3) % 3 === A[i]);
    const solid = v => { o.door.gone = v; };
    return {
      build() { turns = H.many(o, 'd_turn', 3, true); door = H.make(o, 'd_door', 0, 0, -3.2); signs = H.join(o, A.map((v, i) => ['d_mural_' + ['sun', 'fish', 'peak'][v], (i - 1) * .60, 2.35, .54]), 0, 0, -2.94); },
      update(dt, d, night) {
        T += dt; const had = H.had(o); if (start && H.ready()) { start = false; if (had) { S3.forEach((s, i) => { s.to = s.a = A[i]; }); k = 1; open = true; solid(true); } } if (!turns) return; const seen = o.show === 'hi' || o.show === 'lo'; turns.show(seen); if (d > 70) return; let moving = false;
        for (const s of S3) { const e = s.to - s.a; if (abs(e) > .001) { s.a = min(s.to, s.a + dt * 1.25); moving = true; } const w = H.at(o, s.x, 0, s.z), u = s.a - floor(s.a), a = floor(s.a) + soft(u); turns.each(m => set(m, s.i, w[0], w[1], w[2], o.yaw - a * TAU / 3, o.size)); } turns.done();
        if (!open && !moving && ok()) { open = true; H.play('gong', { vol: .5 * H.fade(o, 20) }); H.play('scrape', { vol: .8 }); H.fx('dust', H.at(o, 0, 0, -2.9)); H.hero?.('wow', 1.4); } if (open && k < 1) { k = min(1, k + dt / 2.4); if (k > .5) solid(true); }
        const y = -3.45 * o.size * soft(k), sh = k > 0 && k < 1 ? .02 * sin(T * 60) : 0; for (const g of [door, signs]) { g.visible = seen && k < .995; g.position.y = g.userData.y + y; g.position.x = g.userData.x + sh; g.updateMatrix(); g.updateMatrixWorld(true); } H.glow(o, 'glow', .55 + .25 * sin(T * 1.6) + (open ? .7 : 0) + night * .3);
        if (open && !had && d < 24 && (told -= dt) < 0) { told = 1.1; H.fx('sparkle', H.at(o, 0, 1.15, -5.35)); }
      },
      offer: () => { const s = H.nearest(o, S3, 1.75); if (s && !open) return H.spot(o, s.x, 1.2, s.z, 1.75, { id: s.i, icon: 'turn', label: 'turn', name: 'ruin', use() { if (s.a !== s.to) return; s.to++; H.play('scrape', { vol: .5 }); H.play('slide', { vol: .3 }); H.tick(10); } });
        return !open ? H.spot(o, 0, 1.5, -2.9, 1.6, { id: 'door', icon: 'ask', label: 'look', use: () => H.say('signs', 'ask', 3600) }) || H.spot(o, 0, 1, -5.35, 1.5, { id: 'bowl', icon: 'ask', label: 'look', use: () => H.say('bowl', 'ask', 3600) })
          : H.spot(o, 0, 1.1, -5.35, 1.6, { id: 'bowl', icon: H.had(o) ? 'book' : 'hand', label: H.had(o) ? 'look' : 'take', use() { H.fx('stars', H.at(o, 0, 1.3, -5.35)); H.keep(o, 'ruin', A); } }); },
    };
  },

  // ---- warm water, white steam
  spring(o, H) {
    const n = H.low ? 7 : 12; let steam = null, T = 0, sat = 0; const seats = [[-1.2, -2.0, .35], [1.25, -2.0, -.35]].map(([x, z, a]) => ({ x, z, yaw: a, y: .16, turn: PI * .86, pitch: .34, view: { dist: 4.6, up: .5 } }));
    return {
      build() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); steam = H.mesh(new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .5 }), n), o); steam.frustumCulled = false; steam.renderOrder = 3; },
      update(dt, d, night) {
        T += dt; H.glow(o, 'glow', .1 + night); if (!steam) return; steam.visible = d < 50 && H.seen(o); if (!steam.visible) return; const e = H.eye();
        for (let i = 0; i < n; i++) { const u = (T * .13 + i / n + rnd(i) * .3) % 1, a = i * 2.4, r = .5 + 1.6 * rnd(i + 8), w = H.at(o, sin(a) * r + u * .5, .4 + u * 2.3, cos(a) * r), s = (.5 + u * 1.1) * min(1, u * 6) * min(1, (1 - u) * 3.5) * o.size; set(steam, i, w[0], w[1], w[2], atan2(e.x - w[0], e.z - w[2]), max(.001, s)); } steam.instanceMatrix.needsUpdate = true;
        if (H.sits(o)) { sat += dt; if (sat > 2.5 && sat - dt <= 2.5) { H.say('warm', 'heart', 2600); H.hero?.('happy', 3); } } else sat = 0;
      },
      offer: () => { const s = H.nearest(o, seats, 2.6); return s && H.spot(o, s.x, .6, s.z, 2.6, { icon: 'sit', label: 'bathe', name: 'spring', use() { H.play('splash', { vol: .35 }); H.sit(o, s); } }); },
    };
  },

  // ---- barred from inside. Once open it stays open
  gate(o, H) {
    let L = null, bar = null, lamps = null, k = 0, open = false, start = true;
    return {
      build() { lamps = lanterns(H, o); L = [H.make(o, 'd_leaf', -1.13, 0, 0, 0), H.make(o, 'd_leaf', 1.13, 0, 0, 0, 1, -1)]; bar = H.make(o, 'd_bar', 0, 1.45, -.26); },
      update(dt, d, night) {
        H.glow(o, 'glow', .15 + night); if (start && H.ready()) { start = false; if (H.had(o)) { open = true; k = 1; o.door.gone = true; } } if (!L) return; const seen = o.show === 'hi' || o.show === 'lo'; lamps.update(dt, !open, night, !!o.show && d < 60); if (open && k < 1) { k = min(1, k + dt / 1.7); if (k > .3) o.door.gone = true; }
        const a = 1.75 * soft((k - .15) / .85); L[0].rotation.y = o.yaw + a; L[1].rotation.y = o.yaw - a; for (const g of L) { g.visible = seen; g.updateMatrix(); g.updateMatrixWorld(true); } bar.visible = seen && k < .16; bar.position.y = bar.userData.y + k * 2.6; bar.updateMatrix(); bar.updateMatrixWorld(true);
      },
      offer: () => { if (open) return null; const z = H.local(o)[2]; return H.spot(o, 0, 1.4, z < 0 ? -.3 : .3, 2, { id: z < 0 ? 'in' : 'out', icon: z < 0 ? 'hand' : 'ask', label: z < 0 ? 'lift' : 'look', name: 'gate', use() { if (z > 0) return H.say('far_bar', 'ask', 3400); open = true; H.play('creak', { vol: .8 }); H.play('land_wood', { vol: .5 }); H.tick(14); H.keep(o, null, undefined, 'gate_open'); } }); },
    };
  },

  // ---- a room below, a stair of mushrooms round it, a bench among the leaves
  tree(o, H) {
    const a = TREE.a0 + TREE.steps * TREE.turn + .12, y = TREE.y0 + TREE.steps * TREE.rise, L = (x, z) => [sin(a) * 3.05 + x * cos(a) + z * sin(a), cos(a) * 3.05 + z * cos(a) - x * sin(a)], [sx, sz] = L(0, .95), seat = { x: sx, z: sz, y: y + .30, yaw: a, view: { dist: 4.8, up: .5 } }; let T = 0, leaf = 3;
    return { update(dt, d, night) { T += dt; H.glow(o, 'glow', .3 + night * .9); if (d < 22 && (leaf -= dt) < 0) { leaf = 2 + rnd(T) * 3; H.fx('leaves', H.at(o, (rnd(T + 1) - .5) * 7, 10.5, (rnd(T + 2) - .5) * 7), { n: 1 }); } },
      offer: () => H.spot(o, sx, y + .4, sz, 1.9, { id: 'seat', icon: 'sit', label: 'sit', name: 'tree', use: () => H.sit(o, seat) }, 1.5) || H.spot(o, 0, .7, 0, 1.9, { id: 'table', icon: 'book', label: 'look', name: 'tree', use() { H.fx('sparkle', H.at(o, 0, .9, 0)); H.keep(o, 'tree'); } }, 1.5) };
  },

  // ---- a wall that sways in the draught; behind it the winch, and the boat with the chest comes down
  den(o, H) {
    const S = DEN.niche, ux = sin(S), uz = cos(S), [bx, bz, ba] = DEN.boat, wx = ux * 7.35, wz = uz * 7.35; let drape = null, boat = null, rope = null, T = 0, a = 0, va = 0, side = 1, was = 9, gust = 3, k = 0, down = false, start = true, creak = 0, side_ = 0;
    return {
      build() { drape = H.make(o, 'd_drape', ux * 5.18, 2.98, uz * 5.18, S); drape.rotation.order = 'YXZ'; boat = H.make(o, 'd_dinghy', bx, 2.35, bz, ba); boat.rotation.order = 'YXZ'; const g = new THREE.CylinderGeometry(.028, .028, 1, 5); g.translate(0, .5, 0); rope = H.mesh(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x6b5236 })), o); H.place(rope, o, bx, 4, bz); },
      update(dt, d, night) {
        T += dt; H.glow(o, 'glow', .55 + night * .6 + .05 * sin(T * 7)); if (start && H.ready()) { start = false; if (H.had(o)) { down = true; k = 1; o.door.gone = false; } } if (!drape) return; const seen = o.show === 'hi' || o.show === 'lo'; drape.visible = boat.visible = rope.visible = seen; if (!seen || d > 40) return;
        const l = H.local(o), r = l[0] * ux + l[2] * uz - 5.18, w = abs(l[0] * uz - l[2] * ux), at_ = w < 1.7 && l[1] < 2.8 && abs(r) < .9; if (at_ && was < 9 && abs(r - was) > 1e-4) side = r > was ? 1 : -1; if (at_ && was < 9 && (was < 0) !== (r < 0)) { H.play('rustle', { vol: .6 }); H.once(o, 'drape', 'star'); } was = at_ ? r : 9;
        if ((gust -= dt) < 0) { gust = 3.5 + rnd(T) * 4; va -= .55; if (d < 12) H.play('rustle', { vol: .16 * H.fade(o, 14) }); } const want = at_ ? -side * .62 * (1 - abs(r) / .9) : -.02 - .02 * sin(T * 1.3); va += ((want - a) * 26 - va * 4.5) * min(dt, .05); a += va * min(dt, .05); const in_ = r > -.25 && r < 3.4 && w < 1.9 && l[1] < 2.8; side_ = clamp(side_ + (in_ ? dt : -dt) * 2.4); const e = soft(side_), t = 1.62 * e, q = H.at(o, ux * 5.18 + uz * t, 2.98, uz * 5.18 - ux * t); drape.position.set(...q); drape.scale.x = o.size * (1 - .84 * e); /* drawn aside as long as you are behind it, or nobody would see you */ drape.rotation.x = clamp(a, -.8, .8) * (1 - e); drape.updateMatrix(); drape.updateMatrixWorld(true);
        if (down && k < 1) { k = min(1, k + dt / 3.2); if ((creak -= dt) < 0) { creak = .8; H.play('creak', { vol: .45 }); } if (k >= 1) { o.door.gone = false; H.play('land_wood', { vol: .8 }); H.fx('dust', H.at(o, bx, 0, bz)); H.tick(12); } }
        const y = 2.35 - 2.30 * soft(k), sw = (1 - k) * .045 * sin(T * .9); boat.position.y = o.y + y * o.size; boat.rotation.x = sw; boat.rotation.y = o.yaw + ba + (1 - k) * .16 * sin(T * .37); boat.updateMatrix(); boat.updateMatrixWorld(true); rope.position.y = o.y + (y + 1.72) * o.size; rope.scale.y = max(.1, 5.0 - y - 1.72) * o.size; rope.updateMatrix(); rope.updateMatrixWorld(true);
      },
      offer: () => !down ? H.spot(o, wx, 1.1, wz, 1.7, { id: 'winch', icon: 'hand', label: 'wind', name: 'winch', use() { down = true; H.play('scrape', { vol: .4 }); H.tick(10); } })
        : k < 1 ? null : H.spot(o, bx, .9, bz, 2.2, { id: 'chest', icon: 'chest', label: H.had(o) ? 'look' : 'open', name: 'den', use() { H.play('creak', { vol: .5 }); H.fx('sparkle', H.at(o, bx, 1.0, bz)); H.keep(o, 'den'); } }),
    };
  },

  // ---- every bell lets the water sink a step, and in the step stands the next bell
  shrine(o, H) {
    const B = SHRINE.bells.map(([a, r, y]) => ({ x: sin(a) * r, z: cos(a) * r, y, a: a + PI, s: 0 })), W = SHRINE.water; let bells = null, pool = null, n = 0, lv = W[0], T = 0, start = true, soon = 0;
    const solid = () => { o.door.gone = n > 0; o.below.gone = n > 1; };
    function ring(i) { const b = B[i]; b.s = 1; H.play('gong', { vol: .45 }); H.note(o, 7 - i * 3, .7, 'bl'); H.fx('glow', H.at(o, b.x, b.y + 1.3, b.z)); H.tick(10); if (i !== n) return; n++; solid(); H.play('splash', { vol: .5 }); soon = 1.6; }
    return {
      build() { bells = H.many(o, 'd_bell', 3, true); pool = H.make(o, 'd_pool', 0, lv, 0); for (const m of pool.children) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = .86; m.renderOrder = 2; } },
      update(dt, d, night) {
        T += dt; H.glow(o, 'glow', .15 + night); if (start && H.ready()) { start = false; if (H.had(o)) { n = 3; lv = W[3]; solid(); } } if (!pool) return; const seen = o.show === 'hi' || o.show === 'lo'; bells.show(seen); pool.visible = seen && o.seen && lv > SHRINE.floor + .02; if (d > 70) return;
        if (lv > W[n]) lv = max(W[n], lv - dt * .42); const R = lv > 1.9 ? 4.82 : lv > 1.0 ? 3.72 : 2.62; pool.position.y = o.y + (lv + .012 * sin(T * 1.4)) * o.size; pool.rotation.y = T * .02; pool.scale.set(R * o.size, o.size, R * o.size); pool.updateMatrix(); pool.updateMatrixWorld(true);
        if (soon > 0 && (soon -= dt) <= 0) { if (n < 3) H.say('sinks', 'note', 3200); else { H.say('dry', 'heart', 3400); H.fx('fireflies', H.at(o, 0, .8, 0)); } }
        for (const [i, b] of B.entries()) { b.s = max(0, b.s - dt * .4); const p = H.at(o, b.x, b.y + 1.56, b.z); bells.each(m => set(m, i, p[0], p[1], p[2], o.yaw + b.a, o.size, o.size, o.size, 0, .5 * b.s * sin(T * 7))); } bells.done();
      },
      offer: () => { const bowl = n === 3 && lv < .3 ? H.spot(o, 0, .7, 0, 2.5, { id: 'bowl', icon: H.had(o) ? 'book' : 'hand', label: H.had(o) ? 'look' : 'take', name: 'sleeper', use() { H.fx('stars', H.at(o, 0, .8, 0)); H.keep(o, 'shrine'); } }) : null; if (bowl && (!H.had(o) || H.flat(o, 0, 0) < 1.7)) return bowl;
        const i = B.findIndex(b => H.flat(o, b.x, b.z) < 1.9 && abs(H.local(o)[1] - b.y) < 1.3); return i >= 0 && i <= n ? H.spot(o, B[i].x, B[i].y + 1.2, B[i].z, 1.9, { id: i, icon: 'note', label: 'ring', name: 'shrine', use: () => ring(i) }) : bowl; },
    };
  },
};
