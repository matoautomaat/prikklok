// ECHO ISLES: the twelve signature moves, one picture for each kind (arena.js decides when; the rules decide what it does).
//   cast(id, S, a, to, W, V, perfect)   a does it, for or against `to`; it lands after W seconds and is over W + V seconds after now
//   delay(id, n)                         blow number n of a flurry lands so much later
// Light, drops, silk and ink come from paint.js. What is solid (bamboo, stones, tiles, bells, crystals, lanterns, bowls) is made here
// from simple shapes with the colours in the points: one draw call a kind, and only while you see it.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = (a = 1) => (Math.random() * 2 - 1) * a;
const back = k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2, smooth = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 3;

// ------------------------------------------------------------ solid things
const tint = (g, f) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), o = new THREE.Color(); if (!g.attributes.normal) g.computeVertexNormals(); const m = g.attributes.normal; for (let i = 0; i < n; i++) { typeof f === 'function' ? o.set(f(p.getX(i), p.getY(i), p.getZ(i), m.getY(i))) : o.set(f); c[i * 3] = o.r; c[i * 3 + 1] = o.g; c[i * 3 + 2] = o.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
const flat = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
const lathe = (l, n = 14) => new THREE.LatheGeometry(l.map(([x, y]) => new THREE.Vector2(x, y)), n);
const MAKE = {
  bamboo() { // a young stalk with three knots and a few leaves, 1.5 m
    const l = []; let y = 0; for (let i = 0; i < 4; i++) { const h = 0.44 - i * 0.05, r = 0.062 - i * 0.009; l.push(tint(new THREE.CylinderGeometry(r * 0.92, r, h, 9, 1).translate(0, y + h / 2, 0), (x, q) => (q > y + h * 0.8 ? '#b9dd84' : '#7fbb52'))); l.push(tint(new THREE.CylinderGeometry(r * 1.14, r * 1.14, 0.028, 9).translate(0, y + h, 0), '#d8ecb0')); y += h; }
    l.push(tint(new THREE.ConeGeometry(0.036, 0.16, 8).translate(0, y + 0.08, 0), '#a5d46d'));
    for (const [h, a, t] of [[0.9, 0.4, 0.8], [1.25, 2.6, 0.7], [1.45, 4.6, 0.55]]) { const g = new THREE.SphereGeometry(1, 8, 4).scale(0.045, 0.012, 0.19).translate(0, 0, 0.2).rotateX(-t * 0.5).rotateY(a).translate(0, h, 0); l.push(tint(g, '#5fa33f')); }
    return [THREE.mergeGeometries(l), 'leaf'];
  },
  moss() { // an old boulder with a cap of moss and small flowers, 1 m high
    const g = new THREE.IcosahedronGeometry(0.5, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * Math.sin(x * 7 + z * 3) * Math.cos(y * 6 + x * 2); p.setXYZ(i, x * k * 0.94, y * k * 1.2 + 0.44, z * k * 0.72); }
    const l = [tint(flat(g), (x, y, z, n) => (n > 0.36 + 0.12 * Math.sin(x * 11 + z * 7) ? (n > 0.8 ? '#a5cf62' : '#86b84c') : y < 0.25 ? '#8c8a80' : '#aaa698'))];
    for (const [x, y, z, c] of [[0.1, 1.03, 0.12, '#fff4e0'], [-0.2, 0.93, 0.1, '#ffb7c9'], [0.24, 0.86, -0.08, '#ffe08a'], [-0.05, 0.98, -0.16, '#fff4e0']]) l.push(tint(new THREE.SphereGeometry(0.05, 7, 5).scale(1, 0.6, 1).translate(x, y, z), c), tint(new THREE.SphereGeometry(0.02, 6, 4).translate(x, y + 0.03, z), '#e3a33a'));
    return [THREE.mergeGeometries(l), 'stone'];
  },
  tile() { // a curved jade roof tile with a round end; it lies in the xy plane, its outside to +z
    const N = 8, w = 0.2, h = 0.34, pos = [], put = (...v) => pos.push(...v), at = (i, y, r) => { const a = (i / N - 0.5) * 2.1; return [Math.sin(a) * w * r, y, Math.cos(a) * w * 0.62 * r]; };
    for (let i = 0; i < N; i++) { const a = at(i, -h / 2, 1.08), b = at(i + 1, -h / 2, 1.08), c = at(i + 1, h / 2, 0.94), d = at(i, h / 2, 0.94), A = at(i, -h / 2, 0.86), B = at(i + 1, -h / 2, 0.86), E = at(i + 1, h / 2, 0.74), F = at(i, h / 2, 0.74); put(...a, ...b, ...c, ...a, ...c, ...d); put(...B, ...A, ...F, ...B, ...F, ...E); put(...A, ...B, ...b, ...A, ...b, ...a); put(...d, ...c, ...E, ...d, ...E, ...F); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    return [THREE.mergeGeometries([tint(g, (x, y) => (y < -0.13 ? '#a6e3c6' : y > 0.1 ? '#2f7d6b' : '#4ba68b')), tint(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 14).rotateX(Math.PI / 2).translate(0, -h / 2 - 0.02, 0.13), '#e3c06a')]), 'roof'];
  },
  bell() { // a bronze wind bell with a jade ring and a red tassel; it hangs from its origin
    return [THREE.mergeGeometries([tint(lathe([[0, -0.1], [0.05, -0.1], [0.12, -0.14], [0.15, -0.22], [0.165, -0.36], [0.205, -0.45], [0.2, -0.47], [0.17, -0.45], [0, -0.42]], 18), (x, y) => (y < -0.43 ? '#f3d893' : y > -0.2 ? '#c9943f' : '#dbab52')), tint(new THREE.TorusGeometry(0.168, 0.012, 6, 22).rotateX(Math.PI / 2).translate(0, -0.35, 0), '#a8742c'), tint(new THREE.TorusGeometry(0.045, 0.016, 7, 14).translate(0, -0.05, 0), '#5fbf9e'),
      tint(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 5).translate(0, -0.52, 0), '#8f5a2a'), tint(new THREE.TorusGeometry(0.04, 0.017, 7, 14).translate(0, -0.63, 0), '#7fd6b4'), tint(new THREE.CylinderGeometry(0.018, 0.034, 0.17, 8).translate(0, -0.76, 0), '#c8443a')]), 'metal'];
  },
  gem() { // a cut crystal, 1 m high, light at its point
    const g = flat(THREE.mergeGeometries([new THREE.CylinderGeometry(0.17, 0.13, 0.72, 6, 1).toNonIndexed().translate(0, 0.36, 0), new THREE.CylinderGeometry(0, 0.17, 0.28, 6, 1).toNonIndexed().translate(0, 0.86, 0)])); const s = tint(g, (x, y) => (y > 0.8 ? '#f3e6ff' : y > 0.5 ? '#b48cf2' : '#7a55c8'));
    return [s, 'plain', { glow: 0.28, rim: 1.4 }];
  },
  lantern() { // a round paper lantern with ribs, 0.4 m
    const l = [tint(lathe([[0.07, -0.17], [0.15, -0.13], [0.2, -0.05], [0.21, 0.02], [0.18, 0.1], [0.12, 0.16], [0.07, 0.18]], 16), (x, y, z) => (Math.abs(Math.sin(Math.atan2(z, x) * 8)) < 0.2 ? '#f0a94c' : y < -0.05 ? '#ffd68a' : '#ffecbd'))]; for (const [y, r] of [[-0.18, 0.08], [0.19, 0.08]]) l.push(tint(new THREE.CylinderGeometry(r, r, 0.03, 14).translate(0, y, 0), '#5a4a78')); l.push(tint(new THREE.CylinderGeometry(0.01, 0.022, 0.14, 6).translate(0, -0.27, 0), '#6f78d8'), tint(new THREE.TorusGeometry(0.03, 0.008, 5, 12).translate(0, 0.235, 0), '#5a4a78'));
    return [THREE.mergeGeometries(l), 'plain', { glow: 0.5 }];
  },
  bowl() { // a dumpling, 0.34 m wide
    const g = new THREE.SphereGeometry(0.17, 18, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = clamp((y + 0.02) / 0.17), f = 1 + 0.07 * k * Math.cos(a * 9 + y * 14); p.setXYZ(i, x * f, (y < 0 ? y * 0.55 : y * 0.82) + 0.09, z * f); } g.computeVertexNormals();
    return [THREE.mergeGeometries([tint(g, (x, y) => (y > 0.2 ? '#fff9ec' : y < 0.04 ? '#e8cfa2' : '#fbeed4')), tint(new THREE.SphereGeometry(0.036, 9, 6).scale(1, 0.7, 1).translate(0, 0.235, 0), '#fff4dd'), tint(new THREE.SphereGeometry(0.014, 6, 5).translate(0, 0.262, 0), '#e0523c')]), 'skin'];
  },
};
// the things of the smaller moves (duel_fx.js): one shape each, made when the move is in the fight
Object.assign(MAKE, {
  rock() { const g = new THREE.IcosahedronGeometry(0.2, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.16 * Math.sin(x * 23 + z * 11) * Math.cos(y * 19); p.setXYZ(i, x * k * 1.08, y * k * 0.86, z * k); } return [tint(flat(g), (x, y, z, n) => (n > 0.5 ? '#ddd3e6' : n < -0.3 ? '#8d86a0' : '#b8adc9')), 'stone']; },
  coal() { const g = new THREE.IcosahedronGeometry(0.17, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.18 * Math.sin(x * 29 + y * 13) * Math.cos(z * 21); p.setXYZ(i, x * k, y * k * 0.9, z * k); } return [tint(flat(g), (x, y, z) => (Math.sin(x * 41 + z * 17) * Math.cos(y * 37 + x * 9) > 0.12 ? '#ff7a2a' : '#4a2f2c')), 'plain', { glow: 0.35 }]; },
  pearl() { return [tint(new THREE.SphereGeometry(0.16, 18, 13), (x, y) => (y > 0.07 ? '#ffffff' : y < -0.06 ? '#bcd9ea' : '#e9f3f8')), 'plain', { glow: 0.22, rim: 1.4 }]; },
  peach() { const g = new THREE.SphereGeometry(0.17, 18, 13), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - 0.1 * Math.max(0, 1 - Math.abs(a) * 3), t = y > 0.1 ? 1.12 : 1; p.setXYZ(i, x * k, y * t, z * k); } g.computeVertexNormals(); const leaf = (a, r) => tint(new THREE.SphereGeometry(1, 8, 5).scale(0.035, 0.012, 0.1).translate(0, 0, 0.09).rotateX(-0.5).rotateY(a).translate(0, r, 0), '#6fae45'); return [THREE.mergeGeometries([tint(g, (x, y, z) => (y > 0.08 || x + z > 0.17 ? '#ff8f8a' : '#ffc9a0')), leaf(0.7, 0.17), leaf(3.5, 0.17)]), 'skin']; },
  trunk() { // an old log, 2 m long, it lies along x; its ends show the rings
    const g = new THREE.CylinderGeometry(0.27, 0.32, 2, 12, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), k = r > 0.2 ? 1 + 0.07 * Math.sin(a * 6 + y * 2) : 1; p.setXYZ(i, x * k, y, z * k); } g.computeVertexNormals(); const l = [tint(g, (x, y, z, n) => (Math.abs(n) > 0.8 ? '#e9cf9c' : Math.sin(Math.atan2(z, x) * 9 + y * 3) > 0.45 ? '#6d4a30' : '#8d6642'))];
    for (const q of [1, -1]) l.push(tint(new THREE.TorusGeometry(0.15, 0.014, 5, 20).rotateX(Math.PI / 2).translate(0, q * 1.005, 0), '#b98a55')); for (const [y, a] of [[0.35, 0.6], [-0.4, 2.4], [0.1, 4.2]]) l.push(tint(new THREE.SphereGeometry(1, 9, 6).scale(0.15, 0.24, 0.07).translate(0, 0, 0.29).rotateY(a).translate(0, y, 0), '#86b84c')); l.push(tint(new THREE.CylinderGeometry(0.06, 0.09, 0.36, 7).rotateX(1.1).translate(0, 0.5, 0.36), '#7c5838'), tint(new THREE.SphereGeometry(0.17, 9, 6).scale(1, 0.7, 1).translate(0, 0.6, 0.55), '#8fce5c'));
    const o = THREE.mergeGeometries(l); o.rotateZ(Math.PI / 2); return [o, 'stone']; },
  jade() { // a square seal of green jade with a knob, 0.6 m high, its print side down
    return [THREE.mergeGeometries([tint(new THREE.BoxGeometry(0.44, 0.3, 0.44).translate(0, 0.15, 0), (x, y) => (y < 0.05 ? '#d8513f' : '#79cfa8')), tint(new THREE.BoxGeometry(0.36, 0.07, 0.36).translate(0, 0.33, 0), '#a9ebcb'), tint(new THREE.SphereGeometry(0.13, 14, 10).scale(1.1, 0.85, 0.8).translate(0, 0.46, 0), '#5fb892'), tint(new THREE.TorusGeometry(0.06, 0.018, 6, 14).translate(0, 0.58, 0), '#e3c06a')]), 'roof']; },
});
const NEED = { pebbleflick: 'rock', heavytread: 'rock', terrace: 'rock', inkstone: 'rock', stonerest: 'rock', coaltoss: 'coal', pearltoss: 'pearl', peachstone: 'peach', oldtrunk: 'trunk', jadeseal: 'jade', templebell: 'bell', quartzbeam: 'gem', bamboostorm: 'bamboo', gardenwall: 'moss', rooftile: 'tile', chimesong: 'bell', geoderam: 'gem', lanternhop: 'lantern' }, MOST = 44;

export function createSigns({ w, P }) {
  const { dots: D, strokes: K } = P, look = w.look, scene = w.scene, kinds = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), A = new THREE.Vector3(), B = new THREE.Vector3(); let T = 0;
  function kind(name) {
    let k = kinds.get(name); if (k) return k; const [geo, look1, o] = MAKE[name](), mesh = new THREE.InstancedMesh(geo, look.toon({ kind: look1, vertexColors: true, ...o }), MOST);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = true; mesh.visible = false; mesh.name = `echo_${name}`; mesh.userData.first = true; if (look.outline && w.look.Q?.outline !== false) look.outline(mesh, 0.8); scene.add(mesh); k = { mesh, geo, list: [], h: name === 'bamboo' ? 1.7 : 1.1 }; kinds.set(name, k); return k;
  }
  // one solid thing. how: 'rise' out of the ground, 'pop' from nothing, or a function (p, age) that moves it itself
  function put(name, x, y, z, { ry = 0, rx = 0, rz = 0, s = 1, delay = 0, stay = 1, how = 'pop', grow = 0.28, gone = 0.3, hold = null, sink = how === 'rise' } = {}) {
    const k = kind(name); if (k.list.length >= MOST) k.list.shift(); const p = { x, y, z, ry, rx, rz, s, at: T + delay, end: T + delay + stay, how, grow, gone, hold, sink, k: 0 }; k.list.push(p); return p;
  }
  function draw() {
    for (const k of kinds.values()) {
      if (!k.list.length) { if (k.mesh.visible) { k.mesh.visible = false; k.mesh.count = 0; } continue; } let n = 0;
      for (let i = 0; i < k.list.length; i++) {
        const p = k.list[i], age = T - p.at; if (p.hold && !p.hold.on) { p.end = Math.min(p.end, T); p.hold = null; } if (p.hold) p.end = Infinity; const left = T - p.end; if (left > p.gone) { k.list.splice(i--, 1); continue; } if (age < 0) continue;
        const g = p.grow ? back(clamp(age / p.grow)) : 1, o = left > 0 ? 1 - smooth(clamp(left / p.gone)) : 1; let s = p.s, dy = 0; if (p.how === 'rise') dy = -k.h * p.s * (1 - g); else s *= Math.max(0, g); if (p.sink) dy -= k.h * p.s * (1 - o); else s *= o; if (typeof p.how === 'function') p.how(p, age);
        M.compose(A.set(p.x, p.y + dy, p.z), Q.setFromEuler(E.set(p.rx, p.ry, p.rz, 'YXZ')), B.setScalar(Math.max(s, 0.0001))); k.mesh.setMatrixAt(n++, M);
      }
      k.mesh.count = n; k.mesh.visible = n > 0; k.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  // ------------------------------------------------------------ porcelain: eight petals of blue and white that close over somebody like a lotus
  let domes = null; const shells = [];
  function porcelain() {
    if (domes) return domes; const N = 8, V = 9, H = 6, pos = [], ix = []; for (let q = 0; q < N; q++) for (let j = 0; j <= V; j++) for (let i = 0; i <= H; i++) { pos.push(i / H * 2 - 1, j / V, q); if (j < V && i < H) { const o = q * (V + 1) * (H + 1) + j * (H + 1) + i; ix.push(o, o + 1, o + H + 1, o + 1, o + H + 2, o + H + 1); } }
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const iP = new THREE.InstancedBufferAttribute(new Float32Array(24), 4), iV = new THREE.InstancedBufferAttribute(new Float32Array(24), 4); g.setAttribute('iP', iP); g.setAttribute('iV', iV); g.instanceCount = 0;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 iP, iV; varying vec2 q; varying vec3 vN, vE; flat varying vec3 vI;
        vec3 at(float u, float v) { float c = iV.x, a = v * 1.5708, half0 = 0.3927, tip = sqrt(max(0.0, 1.0 - v * v)), w = u * half0 * mix(1.06 * mix(1.0, tip, 0.35), tip * 1.02, 1.0 - c), t = position.z * 0.7854 + w + (1.0 - c) * 0.5;
          float r = mix(0.82 + 0.75 * v * (1.0 - 0.15 * v), cos(a * 0.985) * (1.0 + 0.1 * sin(a * 2.0)), c), y = mix(0.72 * v * (1.0 - 0.25 * v), sin(a) * 1.0, c); return vec3(sin(t) * r * iP.w, y * iV.y, cos(t) * r * iP.w); }
        void main() { vec3 p = at(position.x, position.y), a = at(position.x + 0.05, position.y) - p, b = at(position.x, min(1.0, position.y + 0.05)) - at(position.x, position.y - 0.02); vN = normalize(cross(a, b) + 1e-6); vec4 wp = vec4(iP.xyz + p, 1.0); vE = cameraPosition - wp.xyz; q = position.xy; vI = vec3(iV.x, iV.z, position.z); gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `varying vec2 q; varying vec3 vN, vE; flat varying vec3 vI;
        float cut(float d) { return clamp(d / max(fwidth(d), 1e-5) + 0.5, 0.0, 1.0); }
        void main() { float v = q.y, f = 1.0 - abs(dot(normalize(vN), normalize(vE))), e = 1.0 - abs(q.x); vec2 b = vec2(q.x, (v - 0.44) * 2.6); float l = length(b), t = atan(b.y, b.x);
          float ink = cut(0.055 - abs(e - 0.14)) * step(v, 0.94); ink = max(ink, cut(0.05 - abs(l - 0.2 - 0.17 * abs(cos(t * 2.5))))); ink = max(ink, cut(0.09 - l)); ink = max(ink, cut(0.018 - abs(v - 0.1))); ink = max(ink, cut(0.014 - abs(v - 0.14 - 0.02 * sin(q.x * 12.0)))); ink = max(ink, cut(0.03 - abs(abs(q.x) - 0.3 * sin((v - 0.66) * 11.0))) * step(0.66, v) * step(v, 0.92));
          vec3 c = mix(vec3(0.95, 0.98, 1.0), vec3(0.1, 0.26, 0.66), ink * 0.92); float a = mix(0.32, 0.9, smoothstep(0.25, 0.95, f)); a = max(a, ink * 0.85); a = max(a, cut(0.05 - e) * 0.8); c = mix(c, vec3(1.0), smoothstep(0.75, 1.0, f) * 0.5); a *= vI.y; if (a < 0.004) discard;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a); }` })); m.name = 'echo_shell'; m.userData.first = true; m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m); return (domes = { m, g, iP, iV });
  }
  function shellDraw() {
    if (!domes) return; let n = 0; for (let i = 0; i < shells.length; i++) {
      const s = shells[i], a = s.a, age = T - s.at; if (a.u.shield <= 0 && s.end === Infinity && age > 0.9) s.end = T; if (T > s.end + 0.35) { shells.splice(i--, 1); continue; } if (n > 5 || age < 0) continue; const c = smooth(clamp(age / 0.55)), fade = clamp((T - s.end) / 0.35), o = n * 4, p = domes.iP.array, v = domes.iV.array, calm = mix(1, 0.42, smooth(clamp((age - 0.95) / 0.7)));
      p[o] = a.x + a.kx * 0.6; p[o + 1] = a.y + 0.02; p[o + 2] = a.z + a.kz * 0.6; p[o + 3] = (a.r * 1.25 + 0.2) * mix(0.75, 1, out(clamp(age / 0.4))); v[o] = c * (1 - fade * 0.7); v[o + 1] = Math.max(a.h * 1.22, a.r * 1.3) + 0.12; v[o + 2] = clamp(age / 0.15) * calm * (1 - fade); n++;
    }
    domes.g.instanceCount = n; domes.m.visible = n > 0; domes.iP.needsUpdate = domes.iV.needsUpdate = true;
  }

  // ------------------------------------------------------------ the twelve
  const guards = new Map(); // a: { on } as long as somebody stands guard
  const line = (S, a, b) => { const x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l, l }; };
  const spiral = (d, x, y, z, r, h, turns, o = {}) => { const n = Math.max(1, Math.round(turns * 2)), a0 = o.from ?? R(3), dir = o.dir || 1; for (let i = 0; i < n; i++) { const a = a0 + dir * i * Math.PI, b = a + dir * Math.PI, k = 1.33, y0 = y + h * i / n, y1 = y + h * (i + 1) / n, r0 = r * mix(1, o.end ?? 1, i / n), r1 = r * mix(1, o.end ?? 1, (i + 1) / n); P.stroke(d, [x + Math.cos(a) * r0, y0, z + Math.sin(a) * r0], [x + (Math.cos(a) - Math.sin(a) * dir * k) * r0, mix(y0, y1, 0.33), z + (Math.sin(a) + Math.cos(a) * dir * k) * r0], [x + (Math.cos(b) + Math.sin(b) * dir * k) * r1, mix(y0, y1, 0.66), z + (Math.sin(b) - Math.cos(b) * dir * k) * r1], [x + Math.cos(b) * r1, y1, z + Math.sin(b) * r1], { ...o, delay: (o.delay || 0) + i * (o.step ?? 0.12) }); } };
  const SIGN = {
    // it becomes a flame, shoots right through somebody, and leaves a row of little candle flames on the grass
    wickdash(S, a, to, W) {
      const b = to[0]; if (!b) return; const d = line(S, a, b), x0 = a.hx - d.x * 0.45, z0 = a.hz - d.z * 0.45, x1 = b.x + d.x * (b.r + a.r + 0.75), z1 = b.z + d.z * (b.r + a.r + 0.75), dash = 0.24; S.move(a, x0, z0, W * 0.4, { ease: 'out', turn: false }); a.want = Math.atan2(d.x, d.z);
      spiral(K.fire, x0, a.y + 0.1, z0, a.r + 0.35, a.h * 1.2, 1.5, { width: 0.55 + a.r * 0.4, end: 0.5, step: 0.16, life: 1 }); spiral(K.fire, x0, a.y + 0.1, z0, a.r + 0.3, a.h, 1, { width: 0.4 + a.r * 0.3, end: 0.4, delay: W * 0.4, step: 0.14 });
      S.later(W - dash, () => {
        S.move(a, x1, z1, dash * 1.25, { ease: 'line', turn: false, arc: 0.12 }); S.say('dive', { vol: 0.5, pan: S.pan(a), pitch: 0.8 }); const y = a.y + a.h * 0.42, w = 1.25 + a.h;
        for (let i = 0; i < 3; i++) { const o = (i - 1) * a.h * 0.26, q = 0.3 * (i - 1); P.stroke(K.fire, [a.x, y + o * 0.5, a.z], [mix(a.x, b.x, 0.5) - d.z * q, y + o + 0.2, mix(a.z, b.z, 0.5) + d.x * q], [b.x + d.z * q, y + o, b.z - d.x * q], [x1, y + o * 1.6 + 0.15, z1], { width: w * (i === 1 ? 1.1 : 0.7), delay: i * 0.035, life: 1.05 }); }
        const l = Math.hypot(x1 - a.x, z1 - a.z), n = Math.round(l / 0.42); for (let i = 1; i < n; i++) { const k = i / n, x = mix(a.x, x1, k), z = mix(a.z, z1, k); P.dot(D.flame, x + R(0.05), a.y + 0.05, z + R(0.05), 0, 0, 0, 0.85 + 0.3 * Math.sin(i * 2.4), k * dash * 1.2 + 0.04); P.dot(D.flame, x, a.y + 0.05, z, 0, 0, 0, 0.6, k * dash + 0.75); P.dot(D.pool, x, a.y + 0.05, z, 0, 0, 0, 0.55, k * dash, '#ffa24a'); }
      });
      S.later(W + 0.5, () => { if (!a.out) S.home(a, 0.55, 0.95); });
    },
    // steam that curls like in an old print goes to everybody, and warm tea falls as golden drops
    steambath(S, a, to, W) {
      const m = S.mid(a, 0.95); for (let i = 0; i < 6; i++) P.dot(D.steam, m[0] + R(0.1), m[1], m[2] + R(0.1), R(0.3), 0.9, R(0.3), 0.55 + a.h * 0.25, i * W / 6); spiral(K.curl, a.x, a.y + 0.1, a.z, a.r + 0.32, a.h * 1.35, 1.5, { width: 1 + a.h * 0.4, step: 0.2, end: 0.65 });
      S.later(W * 0.62, () => { S.say('steam', { vol: 0.4, pan: S.pan(a) }); const s = S.mid(a, 0.9); for (const b of to) { const q = [b.x, b.y + b.h + 0.55, b.z], h = 1 + Math.hypot(q[0] - s[0], q[2] - s[2]) * 0.22; for (let i = 0; i < 2; i++) P.stroke(K.curl, s, [mix(s[0], q[0], 0.25) + R(0.3), s[1] + h + i * 0.35, mix(s[2], q[2], 0.25) + R(0.3)], [mix(s[0], q[0], 0.8), q[1] + h * 0.7 + i * 0.2, mix(s[2], q[2], 0.8)], [q[0] + (i - 0.5) * 0.3, q[1] - 0.1, q[2]], { width: 1.7 - i * 0.6, life: 1, delay: i * 0.07 }); } });
      S.later(W * 0.92, () => { for (const b of to) { const r = b.r + 0.3; spiral(K.curl, b.x, b.y + 0.12, b.z, r, b.h * 1.1, 1.5, { width: 1.35, step: 0.16, end: 0.7, dir: b.i % 2 ? 1 : -1 }); P.spray(D.steam, b.x, b.y + 0.15, b.z, 6, 0.8, 0.35, { spread: r * 0.7, scale: 0.75 }); for (let i = 0; i < 12; i++) P.dot(D.drop, b.x + R(r), b.y + b.h + 0.75 + R(0.12), b.z + R(r), 0, -0.6, 0, 1.05, 0.05 + i * 0.05, i % 3 ? '#ffc65c' : '#ffe6a6'); P.dot(D.pool, b.x, b.y + 0.06, b.z, 0, 0, 0, 1.2 + b.r, 0, '#ffc873'); } });
    },
    // rings of water on the ground, then a lotus of porcelain opens round everybody and closes
    porcelain(S, a, to, W) {
      for (let i = 0; i < 3; i++) P.dot(D.wave, a.x, a.y + 0.05, a.z, 0, 0, 0, 0.8 + i * 0.35, i * W * 0.26, '#8fd0ff'); P.spray(D.drop, a.x, a.y + a.h * 0.8, a.z, 10, 1.3, 2.8, { scale: 0.9 }); S.later(W * 0.3, () => P.spray(D.drop, a.x, a.y + a.h * 0.8, a.z, 10, 1.7, 3.3));
      S.later(W * 0.52, () => { for (const b of to) { if (b.out) continue; porcelain(); for (let i = shells.length; i--;) if (shells[i].a === b) shells.splice(i, 1); shells.push({ a: b, at: T + b.i * 0.07, end: Infinity }); P.dot(D.wave, b.x, b.y + 0.05, b.z, 0, 0, 0, 0.6 + b.r * 0.6, b.i * 0.07, '#bfe2ff'); } });
      S.later(W + 0.1, () => { for (const b of to) { S.say('lantern', { vol: 0.3, pan: S.pan(b), pitch: 1.1 + b.i * 0.15 }); for (let i = 0; i < 4; i++) P.dot(D.twinkle, b.x + R(b.r), b.y + b.h * (0.6 + Math.random() * 0.7), b.z + R(b.r), 0, 0, 0, 1.6, i * 0.09, '#ffffff'); } });
    },
    // it floats up; long ribbons of silk come down round who needs it most, and a soft rain falls
    silkrain(S, a, to, W, V) {
      const b = to[0]; if (!b) return; const up = 0.9 + a.h * 0.6; S.tween(W * 0.7, k => { a.up = up * smooth(k); }, () => S.tween(V + W * 0.25, k => { a.up = up * (1 - smooth(clamp((k - 0.35) / 0.65))) + 0.06 * Math.sin(k * 9) * (1 - k); })); if (b !== a) S.face(a, b.x, b.z); S.later(W + V * 0.8, () => S.front(a));
      S.later(W * 0.3, () => {
        const y = b.y + b.h + 1.35, col = ['#a8d4ff', '#cfe9ff', '#8fc3f7', '#f7fbff', '#b9c8ff']; S.say('silk', { vol: 0.4, pan: S.pan(b) });
        for (let i = 0; i < 5; i++) { const s = S.mid(a, 0.6), q = i / 5 * TAU, r = b.r + 0.42, c = Math.cos(q), n = Math.sin(q); s[1] += up * 0.5; P.stroke(K.silk, [s[0] + c * 0.1, s[1], s[2] + n * 0.1], [mix(s[0], b.x, 0.3) + c * 0.7, y + 0.8 + i * 0.12, mix(s[2], b.z, 0.3) + n * 0.7], [b.x + c * r * 1.7, y + 0.5, b.z + n * r * 1.7], [b.x - n * r, b.y + 0.12, b.z + c * r], { width: 1.15 + (i % 2) * 0.5, delay: i * 0.07, color: col[i], color2: '#ffffff', wave: 0.8 }); }
        spiral(K.silk, b.x, b.y + b.h + 0.9, b.z, b.r + 0.35, -b.h - 0.75, 2, { width: 1.1, delay: 0.3, step: 0.15, wave: 0.25, color: '#9ccbff', color2: '#ffffff' });
      });
      S.later(W * 0.75, () => { for (let i = 0; i < 26; i++) { const q = R(3.14), r = Math.sqrt(Math.random()) * (b.r + 0.6); P.dot(D.drop, b.x + Math.cos(q) * r, b.y + b.h + 1.5, b.z + Math.sin(q) * r, 0, -1.3, 0, 0.9, i * 0.045, i % 4 ? '#bfe6fb' : '#ffffff'); if (i % 4 === 0) P.dot(D.wave, b.x + Math.cos(q) * r, b.y + 0.05, b.z + Math.sin(q) * r, 0, 0, 0, 0.18, i * 0.045 + 0.35, '#d8f1ff'); } });
    },
    // leaves whirl, and then four kicks: green arcs in the air, bamboo that shoots up where they land
    bamboostorm(S, a, to, W) {
      const y = a.y; for (let i = 0; i < 14; i++) { const q = i / 14 * TAU; P.dot(D.leaf, a.x + Math.cos(q) * (a.r + 0.3), y + 0.1 + i * a.h * 0.07, a.z + Math.sin(q) * (a.r + 0.3), -Math.sin(q) * 2.2, 1.1, Math.cos(q) * 2.2, 0.9, i * W * 0.04); } spiral(K.wind, a.x, y + 0.1, a.z, a.r + 0.35, a.h * 1.1, 2, { color: '#dff7bd', width: 1.6, step: 0.13 }); S.later(W * 0.3, () => S.act(a, 'hop'));
      to.forEach((b, n) => {
        const at = W + SIGN.bamboostorm.gap * n, go = n ? 0.17 : 0.24; S.later(at - go, () => { if (a.out) return; const d = line(S, a, b), side = n % 2 ? 1 : -1, r = a.r + b.r * 0.7; S.move(a, b.x - d.x * r * 0.8 - d.z * side * 0.25, b.z - d.z * r * 0.8 + d.x * side * 0.25, go, { arc: 0.3 + a.h * 0.2, ease: 'into' }); if (n) S.act(a, 'attack'); });
        S.later(at, () => {
          const d = line(S, a, b), side = n % 2 ? 1 : -1, h = b.y + Math.max(0.35, b.h * 0.5), r = b.r + 0.5; a.spin = 0; S.tween(SIGN.bamboostorm.gap * 0.9, k => { a.spin = side * TAU * smooth(k); }, () => { a.spin = 0; });
          P.stroke(K.slash, [b.x - d.z * r * side, h - 0.35, b.z + d.x * r * side], [b.x - d.z * r * 0.7 * side - d.x * r * 1.1, h + 0.15, b.z + d.x * r * 0.7 * side - d.z * r * 1.1], [b.x + d.z * r * 0.7 * side - d.x * r * 1.1, h + 0.55, b.z - d.x * r * 0.7 * side - d.z * r * 1.1], [b.x + d.z * r * side, h + 0.5, b.z - d.x * r * side], { width: 2.3 + a.h, color: '#a9e36c', color2: '#f7ffdc', life: 1.15 });
          for (let i = 0; i < 3; i++) { const q = R(3.14), g = b.r + 0.18 + i * 0.12, s = 0.62 + Math.random() * 0.45; put('bamboo', b.x + Math.cos(q) * g, b.y, b.z + Math.sin(q) * g, { ry: R(3), rx: Math.sin(q) * 0.2, rz: -Math.cos(q) * 0.2, s, how: 'rise', delay: i * 0.045, stay: 0.95 + Math.random() * 0.25, grow: 0.22 }); P.spray(D.puff, b.x + Math.cos(q) * g, b.y + 0.04, b.z + Math.sin(q) * g, 2, 0.5, 0.4, { scale: 0.45, color: '#e6e0c4' }); }
        });
      });
      S.later(W + SIGN.bamboostorm.gap * to.length + 0.02, () => { if (!a.out) { S.home(a, 0.55, 1.15); S.tween(0.5, k => { a.tip = -TAU * smooth(k); }, () => { a.tip = 0; }); } });
    },
    // it stamps, and mossy boulders full of flowers rise in an arc before it
    gardenwall(S, a, to, W) {
      S.tween(W * 0.8, k => { a.up = 0.32 * Math.sin(smooth(k) * Math.PI) + 0; }); for (let i = 0; i < 10; i++) P.dot(D.gather, a.x, a.y + 0.2, a.z, Math.cos(i) * 1.3, 0.05, Math.sin(i) * 1.3, 1.1, i * 0.05, '#b7e07a');
      S.later(W * 0.8, () => {
        S.say('crack', { vol: 0.4, pan: S.pan(a), pitch: 0.7 }); S.nod(0.7); P.dot(D.wave, a.x, a.y + 0.05, a.z, 0, 0, 0, 1 + a.r * 0.5, 0, '#cfe59a'); const g = guard(a), f = Math.atan2(S.site.ux * (a.side ? -1 : 1), S.site.uz * (a.side ? -1 : 1)), n = 5, r = a.r + 0.5;
        for (let i = 0; i < n; i++) { const q = f + (i / (n - 1) - 0.5) * 2.5, x = a.hx + Math.sin(q) * r, z = a.hz + Math.cos(q) * r, m = Math.abs(i - 2), s = (0.4 + a.h * 0.26) * (1 - m * 0.13); put('moss', x, a.hy - 0.06, z, { ry: q + R(0.3), s, how: 'rise', delay: 0.05 + m * 0.075, grow: 0.34, hold: g, gone: 0.5 }); S.later(0.06 + m * 0.075, () => { P.spray(D.puff, x, a.hy + 0.05, z, 4, 0.9, 0.7, { scale: 0.75, color: '#e9e2c8' }); P.spray(D.petal, x, a.hy + s, z, 4, 0.9, 2.2, { color: ['#ffc3d3', '#fff3dc', '#ffe08a'] }); P.spray(D.leaf, x, a.hy + s * 0.6, z, 3, 1, 1.9, { scale: 0.7 }); }); }
      });
    },
    // up on the wind like a kite, a still moment high above, and down with two ribbons behind it
    kitedive(S, a, to, W) {
      const b = to[0]; if (!b) return; const top = 2.5 + a.h * 0.3, d = line(S, a, b), x0 = a.hx, z0 = a.hz, x1 = mix(x0, b.x, 0.32), z1 = mix(z0, b.z, 0.32), rise = W * 0.62, dive = 0.23; a.mv = null; a.want = Math.atan2(d.x, d.z);
      spiral(K.wind, x0, a.y + 0.1, z0, a.r + 0.3, top, 2.5, { color: '#fffbe0', width: 2, step: 0.1, end: 1.2 }); P.spray(D.puff, x0, a.y + 0.05, z0, 5, 1.2, 0.4, { scale: 0.7 }); S.say('glide', { vol: 0.4, pan: S.pan(a) });
      S.tween(rise, k => { const e = out(k), q = k * 4.2; a.x = mix(x0, x1, e) + Math.sin(q) * 0.5 * (1 - k); a.z = mix(z0, z1, e) + (Math.cos(q) - 1) * 0.3 * (1 - k); a.up = top * e; a.tip = -0.5 * (1 - k); }, () => { S.tween(Math.max(0.02, W - rise - dive), k => { a.up = top + 0.12 * Math.sin(k * 3.1416); a.tip = 0.3 * k; }, () => {
        const s = [a.x, a.y + top, a.z], hit0 = [b.x, b.y + b.h * 0.5, b.z], x2 = b.x - d.x * (b.r * 0.7 + a.r * 0.4), z2 = b.z - d.z * (b.r * 0.7 + a.r * 0.4), y0 = a.y; S.say('dive', { vol: 0.5, pan: S.pan(b), pitch: 1.1 });
        for (const [q, c] of [[0.22, '#ffd34f'], [-0.22, '#fff6d8'], [0, '#58c7b4']]) P.stroke(K.silk, [s[0] - d.z * q, s[1] + 0.15, s[2] + d.x * q], [mix(s[0], b.x, 0.2) - d.z * q * 2, s[1] + 0.35, mix(s[2], b.z, 0.2) + d.x * q * 2], [mix(s[0], b.x, 0.75), mix(s[1], hit0[1], 0.55), mix(s[2], b.z, 0.75)], hit0, { width: 1 + a.r * 0.8, life: 0.62, color: c, color2: '#ffffff', wave: 0.6 });
        for (let i = 0; i < 4; i++) P.stroke(K.wind, [s[0] + R(0.4), s[1] + R(0.3), s[2] + R(0.4)], [mix(s[0], b.x, 0.3) + R(0.3), mix(s[1], hit0[1], 0.3), mix(s[2], b.z, 0.3) + R(0.3)], [mix(s[0], b.x, 0.7) + R(0.3), mix(s[1], hit0[1], 0.7), mix(s[2], b.z, 0.7) + R(0.3)], [b.x + R(0.3), hit0[1], b.z + R(0.3)], { width: 1.5, color: '#fff7cf' });
        S.tween(dive, k => { const e = k * k; a.x = mix(s[0], x2, e); a.z = mix(s[2], z2, e); a.up = mix(s[1] - y0, b.h * 0.25, e); a.tip = 0.75 * Math.sin(Math.min(1, k * 1.3) * 1.5708); }, () => { for (let i = 0; i < 2; i++) P.dot(D.wave, b.x, b.y + 0.06, b.z, 0, 0, 0, 1 + i * 0.5, i * 0.09, '#fff1b8'); spiral(K.wind, b.x, b.y + 0.15, b.z, b.r + 0.5, 0.7, 1.5, { width: 2, color: '#fff7cf', step: 0.06 });
          const u0 = a.up, xs = a.x, zs = a.z; S.tween(0.75, k => { const e = smooth(k); a.x = mix(xs, a.hx, e) - d.z * Math.sin(k * 3.1416) * 0.5; a.z = mix(zs, a.hz, e) + d.x * Math.sin(k * 3.1416) * 0.5; a.up = u0 * (1 - k) + 1.5 * Math.sin(k * 3.1416); a.tip = 0.75 * (1 - clamp(k * 3)) - 0.35 * Math.sin(k * 3.1416); a.y = mix(y0, a.hy, e); }, () => { a.up = a.tip = 0; S.front(a); P.spray(D.puff, a.x, a.y + 0.05, a.z, 3, 0.7, 0.4, { scale: 0.5 }); }); });
      }); });
    },
    // three bronze bells hang in the air and ring one after the other: rings of gold go out, and the wind plays round every foot
    chimesong(S, a, to, W, V) {
      const f = S.site, y = a.y + a.h + 0.95, note = ['#ffe39a', '#fff3cf', '#ffd166'];
      for (let i = 0; i < 3; i++) { const q = i - 1, x = a.x + f.ux * q * 0.52, z = a.z + f.uz * q * 0.52, h = y + (i === 1 ? 0.24 : 0), at = W * (0.34 + i * 0.22); put('bell', x, h, z, { ry: f.yaw, s: 0.86 + (i === 1 ? 0.24 : 0), delay: i * 0.09, stay: W + V * 0.62, how: (p, age) => { const u = age - (at - i * 0.09); p.rz = u > 0 ? Math.sin(u * 9) * 0.5 * Math.exp(-u * 1.5) : Math.sin(age * 3 + i) * 0.04; p.y = h + 0.03 * Math.sin(age * 2.4 + i); } });
        S.later(at, () => { S.say('chime', { vol: 0.4, pan: S.pan(a), pitch: 1 + i * 0.25 }); for (let j = 0; j < 2; j++) P.dot(D.ring, x, h - 0.3, z, 0, 0, 0, 0.62 + j * 0.35, j * 0.1, note[i]); P.spray(D.twinkle, x, h - 0.3, z, 5, 1.2, 0.4, { color: note[i] }); }); }
      S.later(W * 0.92, () => { for (const b of to) { const s = [a.x, y - 0.3, a.z], q = [b.x, b.y + b.h * 0.6, b.z]; if (b !== a) for (let i = 0; i < 2; i++) P.stroke(K.beam, s, [mix(s[0], q[0], 0.3), s[1] + 0.5 + i * 0.2, mix(s[2], q[2], 0.3)], [mix(s[0], q[0], 0.7), q[1] + 0.8, mix(s[2], q[2], 0.7)], q, { width: 0.9, color: '#ffe9a8', delay: i * 0.05 }); spiral(K.wind, b.x, b.y + 0.08, b.z, b.r + 0.28, b.h * 0.7, 2, { color: '#fff3c4', width: 1.7, step: 0.09, delay: 0.12 }); P.dot(D.wave, b.x, b.y + 0.05, b.z, 0, 0, 0, 0.7 + b.r * 0.5, 0.12, '#ffe39a'); } });
    },
    // jade tiles fly together from all sides into a little curved roof that keeps everything out
    rooftile(S, a, to, W) {
      const g = guard(a), f = Math.atan2(S.site.ux * (a.side ? -1 : 1), S.site.uz * (a.side ? -1 : 1)), r = a.r + 0.38, h = Math.max(a.h, a.r) + 0.24, s = 0.95 + a.r * 0.7; let n = 0; P.dot(D.wave, a.x, a.y + 0.05, a.z, 0, 0, 0, 0.9 + a.r * 0.4, 0, '#8fe0c0');
      for (const [j, m, e] of [[0, 7, 0.24], [1, 6, 0.62], [2, 5, 1.02]]) for (let i = 0; i < m; i++) { // rows of scales, each over the seam of the row below
        const q = f + (i / (m - 1) - 0.5) * (2.3 - j * 0.35), x = a.hx + Math.sin(q) * r * Math.cos(e * 0.85), z = a.hz + Math.cos(q) * r * Math.cos(e * 0.85), y = a.hy + 0.1 + h * Math.sin(e) * 1.02, x0 = x + R(1.7), z0 = z + R(1.7), y0 = a.hy + 0.1 + Math.random() * 0.4, at = 0.1 + n * W * 0.045, fly = W * 0.36, ry = q, spin = R(9), rise = 0.9 + Math.random() * 0.8; n++;
        put('tile', x0, y0, z0, { ry, s, delay: at, how: (p, age) => { const k = clamp(age / fly), o = smooth(k); p.x = mix(x0, x, o); p.z = mix(z0, z, o); p.y = mix(y0, y, o) + rise * 4 * k * (1 - k) * 0.5; p.rx = -e * 0.9 + spin * (1 - o); p.ry = ry + spin * 0.5 * (1 - o); }, grow: 0.12, hold: g, gone: 0.35 }); if (n % 3 === 0) S.later(at + fly, () => { S.say('pop', { vol: 0.16, pan: S.pan(a), pitch: 1.1 + n * 0.02 }); P.dot(D.twinkle, x, y, z, 0, 0, 0, 1.2, 0, '#e6fff2'); });
      }
      S.later(W, () => { S.nod(0.45); P.dot(D.ring, a.x, a.y + h * 0.6, a.z, 0, 0, 0, 0.9 + a.r * 0.4, 0, '#a6f0cf'); });
    },
    // it paws the ground, runs, and crystals burst out of the grass with it, right up to a crown of them round the other
    geoderam(S, a, to, W) {
      const b = to[0]; if (!b) return; const d = line(S, a, b), run = 0.27; S.move(a, a.hx - d.x * 0.5, a.hz - d.z * 0.5, W * 0.5, { ease: 'out', turn: false }); a.want = Math.atan2(d.x, d.z); for (let i = 0; i < 3; i++) S.later(W * (0.12 + i * 0.18), () => { P.spray(D.puff, a.x - d.x * a.r, a.y + 0.05, a.z - d.z * a.r, 3, 0.7, 0.7, { vx: -d.x * 1.4, vz: -d.z * 1.4, scale: 0.7 }); S.say('bounce', { vol: 0.2, pan: S.pan(a), pitch: 0.8 }); });
      S.later(W - run, () => {
        const x0 = a.x, z0 = a.z, r = a.r + b.r * 0.72; S.move(a, b.x - d.x * r, b.z - d.z * r, run, { ease: 'into', turn: false }); const l = Math.hypot(b.x - x0, b.z - z0), n = Math.round(l / 0.4);
        for (let i = 1; i < n; i++) for (const e of [-1, 1]) { const k = i / n, o = (a.r * 0.75 + 0.16 + Math.random() * 0.12) * e, x = mix(x0, b.x, k) - d.z * o, z = mix(z0, b.z, k) + d.x * o; put('gem', x, a.y - 0.04, z, { ry: R(3), rz: -d.z * e * -0.3 + R(0.12), rx: d.x * e * 0.3 + R(0.12), s: 0.26 + 0.3 * k * (0.6 + Math.random() * 0.6), how: 'rise', delay: k * run * 0.95, grow: 0.16, stay: 0.75 + Math.random() * 0.3 }); }
      });
      S.later(W, () => { S.say('crack', { vol: 0.5, pan: S.pan(b) }); for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + R(0.15), r = b.r + 0.2 + R(0.06), s = (0.5 + Math.random() * 0.45) * (0.75 + b.h * 0.25); put('gem', b.x + Math.cos(q) * r, b.y - 0.05, b.z + Math.sin(q) * r, { ry: R(3), rx: Math.sin(q) * 0.42, rz: -Math.cos(q) * 0.42, s, how: 'rise', delay: i % 3 * 0.03, grow: 0.17, stay: 1.05 + Math.random() * 0.2 }); } P.spray(D.shard, b.x, b.y + b.h * 0.5, b.z, 14, 2.6, 3.4, { color: ['#c9a8ff', '#8fe3dc', '#f3e6ff'] }); P.dot(D.wave, b.x, b.y + 0.06, b.z, 0, 0, 0, 1.2, 0, '#cbb0ff'); P.spray(D.twinkle, b.x, b.y + b.h * 0.6, b.z, 8, 1.4, 1, { color: '#e6d6ff' }); });
      S.later(W + 0.55, () => { if (!a.out) S.home(a, 0.62, 0.35); });
    },
    // one high hop; at the top a lantern opens for everybody and floats down to them
    lanternhop(S, a, to, W, V) {
      S.later(W * 0.12, () => { S.act(a, 'hop'); S.tween(W * 0.95, k => { a.up = (1.15 + a.h * 0.35) * 4 * k * (1 - k); }, () => { a.up = 0; P.spray(D.puff, a.x, a.y + 0.05, a.z, 3, 0.6, 0.4, { scale: 0.5 }); }); P.spray(D.rise, a.x, a.y + 0.1, a.z, 12, 0, 0, { color: '#ffdf9a' }); });
      S.later(W * 0.42, () => { const s = [a.x, a.y + a.up + a.h * 0.9, a.z]; P.dot(D.glow, s[0], s[1], s[2], 0, 0, 0, 2, 0, '#ffd27a'); P.dot(D.star, s[0], s[1], s[2], 0, 0, 0, 0.9, 0, '#fff0c8'); S.say('lantern', { vol: 0.45, pan: S.pan(a) });
        const l = to.length > 1 ? to.filter(b => b !== a) : to; l.forEach((b, n) => { const q = [b.x, b.y + b.h + 0.42, b.z], fly = W * 0.56, stay = fly + V * 0.55 + n * 0.08; put('lantern', s[0], s[1], s[2], { ry: S.site.yaw, s: 1.1 + b.h * 0.2, grow: 0.2, stay, gone: 0.3, how: (p, age) => { const k = clamp(age / fly), e = smooth(k), sink = clamp((age - stay + 0.12) / 0.4); p.x = mix(s[0], q[0], e) + Math.sin(age * 3 + n) * 0.05; p.z = mix(s[2], q[2], e); p.y = mix(s[1], q[1], e) + 0.9 * 4 * k * (1 - k) * 0.5 + Math.sin(age * 2.6 + n) * 0.03 - sink * 0.3; p.rz = Math.sin(age * 2.6 + n) * 0.12; } });
          for (let i = 0; i < 9; i++) { const k = i / 9, e = smooth(k); P.dot(D.mote, mix(s[0], q[0], e) + R(0.08), mix(s[1], q[1], e) + 1.8 * k * (1 - k), mix(s[2], q[2], e) + R(0.08), 0, -0.1, 0, 1.2, k * fly, '#ffe3a0'); }
          S.later(fly, () => { P.dot(D.glow, q[0], q[1], q[2], 0, 0, 0, 1.3, 0, '#ffcf7a'); P.dot(D.glow, q[0], q[1], q[2], 0, 0, 0, 1.1, 0.4, '#ffcf7a'); P.dot(D.pool, b.x, b.y + 0.06, b.z, 0, 0, 0, 1 + b.r, 0.1, '#ffd98a'); }); S.later(stay + 0.12, () => P.spray(D.twinkle, b.x, b.y + b.h, b.z, 9, 0.7, 0.6, { spread: b.r, color: '#ffe6a8' })); }); });
    },
    // the drum goes faster and faster; every beat a ring of gold, the last ones roll over the ground and lift the other off its feet
    skydrum(S, a, to, W) {
      const b = to[0]; if (!b) return; const d = line(S, a, b), n = 7, y = a.y + a.h * 0.6; a.want = Math.atan2(d.x, d.z);
      for (let i = 0; i < n; i++) S.later(W * 0.94 * (1 - (1 - i / n) ** 1.6), () => { P.dot(D.ring, a.x + d.x * a.r, y, a.z + d.z * a.r, d.x * 0.6, 0, d.z * 0.6, 0.45 + i * 0.1 + a.r * 0.4, 0, i % 2 ? '#fff3cf' : '#ffd34f'); if (i % 2) P.dot(D.wave, a.x, a.y + 0.05, a.z, 0, 0, 0, 0.7 + i * 0.1 + a.r * 0.4, 0, '#ffe9a8'); });
      for (let i = 0; i < 3; i++) for (let j = 1; j < 6; j++) { const k = j / 5; P.dot(D.wave, mix(a.x, b.x, k), mix(a.y, b.y, k) + 0.05, mix(a.z, b.z, k), 0, 0, 0, 0.45 + k * 0.5, W - 0.3 + i * 0.13 + k * 0.26, i === 1 ? '#fff6d8' : '#ffd34f'); }
      S.later(W, () => { S.nod(0.6); P.spray(D.puff, b.x, b.y + 0.05, b.z, 6, 1.2, 1, { scale: 0.7 }); P.spray(D.twinkle, b.x, b.y + b.h * 0.7, b.z, 8, 1.6, 1.4, { spread: b.r, color: '#ffe38a' }); });
    },
    // one stroke of a giant brush, right through all of them, a few blots, and the red seal of whoever painted it
    inkstroke(S, a, to, W) {
      if (!to.length) return; const f = S.site, d = a.side ? -1 : 1, l = to.slice().sort((p, q) => (p.x - q.x) * f.vx + (p.z - q.z) * f.vz), n = l[0], m = l[l.length - 1], h = Math.max(...l.map(b => b.h)), y = b => b.y + b.h * 0.5; spiral(K.ink, a.x, a.y + 0.15, a.z, a.r + 0.4, a.h * 1.25, 1.5, { width: 0.3, step: 0.15, end: 0.6, alpha: 0.9 });
      for (let i = 0; i < 9; i++) P.dot(D.blot, a.x + R(0.7), a.y + a.h * 0.7 + R(0.4), a.z + R(0.7), R(0.4), 1.6, R(0.4), 0.7 + Math.random() * 0.6, i * W * 0.07, i % 3 ? '#1b1c28' : '#3a3d72'); S.move(a, a.hx + f.ux * d * 0.5, a.hz + f.uz * d * 0.5, W * 0.7, { arc: 0.9, turn: false });
      S.later(W - 0.17, () => {
        S.say('brush', { vol: 0.5, pan: S.pan(m) }); const far = [m.x + f.vx * 0.9 + f.ux * d * 0.25, y(m) + 0.85 + h * 0.35, m.z + f.vz * 0.9 + f.uz * d * 0.25], near = [n.x - f.vx * 1.05 + f.ux * d * 0.55, y(n) - h * 0.1 - 0.12, n.z - f.vz * 1.05 + f.uz * d * 0.55], sx = (far[0] + near[0]) / 2, sz = (far[2] + near[2]) / 2, w = 1.35 + h * 0.6;
        const p1 = [sx - f.ux * d * 1.55 + f.vx * 0.7, far[1] + 0.05, sz - f.uz * d * 1.55 + f.vz * 0.7], p2 = [sx - f.ux * d * 0.8 - f.vx * 0.5, near[1] - 0.15, sz - f.uz * d * 0.8 - f.vz * 0.5]; P.stroke(K.ink, far, p1, p2, near, { width: w, life: 1.15 }); P.stroke(K.ink, [far[0], far[1] + 0.2, far[2]], [p1[0], p1[1] + 0.32, p1[2]], [p2[0], p2[1] + 0.3, p2[2]], [near[0], near[1] + 0.3, near[2]], { width: w * 0.26, delay: 0.05, life: 1.05, color: '#33377f', color2: '#8f97e6' });
        for (let i = 0; i < 12; i++) { const k = Math.random(); P.dot(D.blot, mix(far[0], near[0], k) + R(0.5), mix(far[1], near[1], k) + R(0.3), mix(far[2], near[2], k) + R(0.5), R(1.6), 1.2 + Math.random() * 2, R(1.6), 0.5 + Math.random() * 1.1, 0.05 + k * 0.2); }
        S.later(0.72, () => { const x = near[0] + f.ux * d * 0.15, z = near[2] + f.uz * d * 0.15; P.dot(D.seal, x, near[1] + 0.62, z, 0, 0, 0, 1.15 + h * 0.25); S.later(0.13, () => { S.nod(0.4); S.say('stamp', { vol: 0.45, pan: S.pan(n) }); P.spray(D.blot, x, near[1] + 0.62, z, 4, 0.9, 0.6, { color: '#c23a2c', scale: 0.4 }); }); });
      });
      S.later(W + 0.55, () => { if (!a.out) S.home(a, 0.55, 0.5); });
    },
  };
  SIGN.bamboostorm.gap = 0.26;
  const guard = a => { free(a); const g = { on: true }; guards.set(a, g); return g; }, free = a => { const g = guards.get(a); if (g) { g.on = false; guards.delete(a); } for (const s of shells) if (s.a === a) s.end = Math.min(s.end, T); };

  return {
    // make what these need before it starts, so nothing hitches in the middle
    ready(ids) { for (const k of new Set(ids)) { if (NEED[k]) kind(NEED[k]); if (k === 'porcelain') porcelain(); } kind('bowl'); },
    cast(id, S, a, to, W, V, perfect) { SIGN[id]?.(S, a, to, W, V, perfect); },
    delay: (id, n) => (id === 'bamboostorm' ? n * SIGN.bamboostorm.gap : id === 'inkstroke' ? n * 0.05 : 0),
    hit(id, S, a, b) { if (!b) return; const m = S.mid(b, 0.5); if (id === 'inkstroke') P.spray(D.blot, m[0], m[1], m[2], 5, 1.5, 2.2); else if (id === 'wickdash') P.spray(D.flame, m[0], b.y + 0.05, m[2], 6, 1.2, 0.4, { spread: b.r }); else if (id === 'kitedive') P.spray(D.twinkle, m[0], m[1], m[2], 8, 2, 1.4); else if (id === 'geoderam') P.dot(D.crack, b.x, b.y + 0.06, b.z, 0, 0, 0, 1.3, 0, '#d9c2ff'); else if (id === 'skydrum') for (let i = 0; i < 3; i++) P.stroke(K.bolt, [b.x + R(0.6), b.y + b.h + 2.6, b.z + R(0.6)], [b.x + R(0.7), b.y + b.h + 1.6, b.z + R(0.7)], [b.x + R(0.5), b.y + b.h + 0.6, b.z + R(0.5)], [b.x + R(b.r), b.y + 0.1, b.z + R(b.r)], { width: 1.1, delay: i * 0.05 }); },
    shield(a) { if (!shells.some(s => s.a === a && s.end === Infinity)) { porcelain(); shells.push({ a, at: T, end: Infinity }); } },
    crack(a) { let had = false; for (const s of shells) if (s.a === a && s.end === Infinity) { s.end = T; had = true; } if (had) P.spray(D.shard, a.x, a.y + a.h * 0.6, a.z, 16, 2, 2.6, { spread: a.r, color: ['#ffffff', '#e3f1ff', '#3d63c4'] }); },
    guard(a) { if (!guards.has(a)) guard(a); }, free,
    dumpling() { const p = put('bowl', 0, -50, 0, { grow: 0, stay: 1e6, gone: 0.05, s: 1 }); return { put(x, y, z, ry, s) { p.x = x; p.y = y; p.z = z; p.ry = ry; p.s = s; }, gone() { p.end = T - 1; } }; },
    update(t) { T = t; for (const [a, g] of guards) if (a.left <= 0 || a.t0 !== undefined && T > a.t0) { g.on = false; guards.delete(a); } draw(); shellDraw(); },
    // hold: the guards go down when the rules say so
    watch(a, on) { const g = guards.get(a); if (g && !on) { g.on = false; guards.delete(a); } },
    end(now = false) { for (const g of guards.values()) g.on = false; guards.clear(); for (const s of shells) s.end = Math.min(s.end, T); if (now) { shells.length = 0; if (domes) { domes.m.visible = false; domes.g.instanceCount = 0; } for (const k of kinds.values()) { k.list.length = 0; k.mesh.visible = false; k.mesh.count = 0; } T = 0; } },
    get names() { return Object.keys(SIGN); }, put, // put: a solid thing, for duel_fx.js
    
    dispose() { for (const k of kinds.values()) { scene.remove(k.mesh); k.geo.dispose(); k.mesh.dispose(); } kinds.clear(); if (domes) { scene.remove(domes.m); domes.g.dispose(); domes.m.material.dispose(); domes = null; } },
  };
}
