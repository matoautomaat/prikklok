// CLOUD GARDEN: the picture. Ties light, nature, buildings, people and particles
// to a course C and draws it; it never decides anything about the game itself.
//
// Everything that stands in the garden more than once is one batch: a list of
// places, of which only the ones in view go to the graphics card. What comes
// between you and the camera dissolves in a round hole; nothing pops.
//
// The open world (ECHO ISLES, a course with open: true) asks for a little more:
//   time(sky, at once)     what rules/clock.js says ({ phase, k, weather, hour }), now and then: the picture blends by itself
//   press(x, y, z, r)      in every picture, for every creature that walks: grass bends for it and water ripples (the nearest six)
//   light(name, share)     one light over all others ('moon', 'golden', 'dusk' ...; null: none), for a meeting or a memory
import { script } from './open.js';
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { floorAt, DT } from './sim.js';
import { createCamera, clear as clear_ } from './camera.js';
import { createHerds, DOT, RINGS, SEGS, fewer, CLOSE } from './herd.js';
import { inTheWay } from './aside.js'; // PLAY
import { plainLook, plainNature, plainPeople, plainFx, plainPieces } from './plain.js';

const TAU = Math.PI * 2, breath = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }); // back at once, but whatever waits goes first
// what I add myself per tier; light, shadows and effects are in look.js. tiny: how small a thing may be before it is left out, near: metres of shadow around you
const Q = { high: { dpr: 2, tiny: 0.006, far: 0.045, near: 30, sees: 260 }, medium: { dpr: 2.1, tiny: 0.012, far: 0.25, near: 16, sees: 200 }, low: { dpr: 1.6, tiny: 0.026, far: 0.8, near: 0, sees: 150, thin: 1 } };

// Limit total pixels as well as density on large screens. Scale after
// applying the limits, so the pace controller can adapt at DPR 1 too.
const PIXELS = { low: 1200000, medium: 2400000, high: 4200000 };
export function renderRatio(tier, width, height, dpr, sharp = 1) {
  const size = Math.max(1, width * height);
  return Math.min(dpr, Q[tier].dpr, Math.sqrt(PIXELS[tier] / size)) * sharp;
}

// strict: a part that does not come over the line is an error (the game tries once more), not a stand-in. lean: how often this phone lost its graphics card
// plan: a promise of { C, PIECES }, the course you will build: its ground is laid as soon as the rocks and the grass are there, while the rest still comes in
export async function createWorld(canvas, { tier = 'medium', preloadIsles = true, lean = 0, cool = false /* look.js: COOL */, phone = false /* fingers on the glass: the ground is painted once on the middle tier too, and the depth is not kept (look.js) */, strict = false, plan = null, onProgress = () => {} } = {}) {
  let T = Q[tier] || Q.medium, name = tier, done = 0; const step = n => { done += n; onProgress(Math.min(1, done)); };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lean, /* the smooth edges are four pictures at once: a phone that lost its graphics card goes without */ powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = /play\.html$/.test(globalThis.location?.pathname || '') && !/[?&]live=1/.test(location.search); // asking the card for its remarks at the first use of every program costs a phone tens of ms; the test page asks (?live=1: as the players have it)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.2, 1400), cam = createCamera(camera);
  // with your back against a hill the lens goes over it (echo/lens_hill.js): fetched a moment after the first picture, and if it does not come the plain camera stays
  const plainFollow = cam.follow; let hills = null, asked = false;
  cam.follow = (...a) => { if (!asked) { asked = true; setTimeout(() => import('./echo/lens_hill.js').then(m => { hills = m.overHills(cam, camera, plainFollow); }).catch(() => {}), 1500); } return (hills || plainFollow)(...a); };
  // a part that does not load is replaced by a simple one, and the game goes on
  const missing = [], part = async (what, make, plain, n) => { try { const v = await make(); if (!v) throw new Error('empty'); step(n); return v; } catch (e) { if (strict) throw e; missing.push(what); console.warn('sky: ' + what + ' is a stand-in: ' + (e?.message || e)); step(n); return plain(); } };
  const kit = script(() => import('./pieces.js')).catch(() => ({ PIECES: {} }));
  const look = await part('look', async () => (await script(() => import('./look.js'))).createLook(renderer, scene, camera, { tier, lean, cool, phone }), () => plainLook(renderer, scene, camera, { tier }), 0.1), U = look.U;
  let dressing = false; const dresser = Object.create(look, { tier: { get: () => (dressing && look.tier !== 'high' ? 'low' : look.tier) } }); // clothes: on a phone always the small picture, everything else as the tier says
  let laid = null, landed = 0; /* ms of making the ground, for the speed report */ const rocks = part('nature', async () => (look.veiled = !!renderer.getContext().getContextAttributes?.()?.antialias, (await script(() => import('./nature.js'))).createNature(look)), () => plainNature(look), 0.1);
  const ground = (async () => { // a piece at a time, so what comes in meanwhile is not kept waiting and the bar goes on. If it goes wrong build() does it once more
    const [N, Q, k] = await Promise.all([rocks, plan, kit]); let was = 0; if (!Q || !N.making) return step(0.15); const l = { C: Q.C, G: new THREE.Group() }; let t = performance.now(); const t0 = t;
    for (const v of N.making(Q.C, l.G, Q.C.open ? { sizes: { ...k.PIECES, ...Q.PIECES }, near: Q.C.big && (Q.C.arrive || Q.C.start) } : undefined)) { step(0.15 * (v - was)); was = v; if (performance.now() - t > 24) { await breath(); t = performance.now(); } } step(0.15 * (1 - was)); laid = l; landed = performance.now() - t0;
  })().catch(e => console.warn('sky: ground ' + (e?.message || e)));
  const [nature, pieces, people, fx] = await Promise.all([rocks, part('pieces', async () => { const K = await kit, p = await K.createPieces(look, { preloadIsles }), Q = await plan; await p.need(Q ? K.needs(Q.C) : []); return p; }, plainPieces, 0.25),
    part('people', async () => (await script(() => import('./people.js'))).createPeople(scene, dresser), () => plainPeople(scene, look), 0.25), part('fx', async () => (await script(() => import('./fx.js'))).createFx(scene, look), plainFx, 0.05), ground,
  ]);
  look.figures = people.list; for (const k of ['make', 'dress']) { const f = people[k]; if (f) people[k] = (...a) => { dressing = true; try { return f(...a); } finally { dressing = false; } }; }
  const PIECES = (await kit).PIECES || {}, wild = new Set(missing.includes('nature') ? [] : (await import('./nature.js')).NATURE); // rocks and trees are drawn by nature.js, also when you can stand on them

  // ------------------------------------------------------------ helpers
  const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), SC = new THREE.Vector3(), QT = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ');
  const matrix = (x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => M4.compose(V.set(x, y, z), QT.setFromEuler(EU.set(rx, yaw, rz)), SC.set(sx, sy, sz));
  const mod = (a, b) => ((a % b) + b) % b;
  let G = null, C = null, S = null; // the group of this course, the course, what moves in it
  const now = { x: 0, y: 0, z: 0 }; let playing = false, still = false, calm = false, gold = 0, real = 0; // where you are drawn

  // ------------------------------------------------------------ the round hole
  // px, py: where you are on the screen; radius in px; how far you are from the lens
  const hole = { value: new THREE.Vector4(0, 0, 1, 0) }, floorOf = { value: new THREE.Vector4(0, 0, 0, 1) }, left = { value: 0.25 } /* PLAY: how much of a leaf stays in the hole. In a fight nothing: through a wood of quarters you saw no animal */, holes = new Map(); nature.hole = hole; // floorOf: to find how high a dot lies above your feet; what you walk on never opens
  const HOLE = (low, even) => `{ float hd = 1.0 / gl_FragCoord.w; if (hd < uHole.w && uFloor.x ${low ? '+ 0.24 ' : ''}+ hd * ((gl_FragCoord.y - uFloor.w) * uFloor.y + uFloor.z) > 0.0) { vec2 hp = gl_FragCoord.xy - uHole.xy; hp.y *= 0.8; float hr = smoothstep(0.84, 1.0, length(hp) / uHole.z);
    vec2 ha = floor(mod(gl_FragCoord.xy, 4.0)); float hb = fract(dot(ha, vec2(0.25, 0.5)) + 0.5 * mod(ha.x * floor(ha.y * 0.5) + ha.y * floor(ha.x * 0.5), 2.0) + 0.03125 + fract(ha.x * 0.5) * 0.375); ${even ? 'hVeil = uLeft + (1.0 - uLeft) * hr;' : 'if (hr < 0.02 + 0.98 * hb) discard;'} } }`; // even: a quarter is left, the same quarter for everything behind it (alpha to coverage)
  function dissolve(m, low = false, even = false) { // makes a material open up around you; low: right down to the floor (indoors, where the floor is a thing of its own)
    const was = m.onBeforeCompile, key = m.customProgramCacheKey;
    m.onBeforeCompile = function (s, r) { was?.call(this, s, r); s.uniforms.uHole = hole; s.uniforms.uFloor = floorOf; s.uniforms.uLeft = left; s.fragmentShader = s.fragmentShader.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, 'uniform vec4 uHole, uFloor;' + (even ? 'uniform float uLeft; float hVeil = 1.0;' : '') + '\nvoid main() {\n' + HOLE(low, even)); };
    m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + (low ? '|hole0' : even ? '|hole1' : '|hole'); }; m.needsUpdate = true; return m;
  }
  // Leaves and stones right before the lens go thin as well, the whole way across: you always look past them. An even veil: they cover some
  // of the four samples of a dot (alpha to coverage). Without those samples it has to be done with dots.
  const veiled = !!renderer.getContext().getContextAttributes?.()?.antialias, NEAR = (from, to, above) => `{ float hn = 1.0 / gl_FragCoord.w; if (hn < ${to}${above ? ' && uFloor.x + hn * ((gl_FragCoord.y - uFloor.w) * uFloor.y + uFloor.z) > 0.0' : ''}) { ${veiled ? `float hk = smoothstep(${from}, ${to}, hn); if (hk < 0.03) discard; gl_FragColor.a *= hk;` : `vec2 hc = floor(mod(gl_FragCoord.xy, 4.0)); float ho = fract(dot(hc, vec2(0.25, 0.5)) + 0.5 * mod(hc.x * floor(hc.y * 0.5) + hc.y * floor(hc.x * 0.5), 2.0) + 0.03125 + fract(hc.x * 0.5) * 0.375); if (smoothstep(${from}, ${to}, hn) < ho) discard;`} } }`, thinned = new Set();
  // TRUNKS: a tree whose trunk stands right before the lens goes as a whole (echo/trunks.js says which): every one of the many asks whether it stands there
  const TRUNKS = 4, trunk = { value: Array.from({ length: TRUNKS }, () => new THREE.Vector4(0, 0, 1, 0)) }; let trunks = null; const WHOLE = v => `
    vWhole = 1.0; {\n#if defined(USE_INSTANCING)\n vec4 tf = modelMatrix * instanceMatrix[3];\n${/batching_vertex|batchingMatrix/.test(v) ? '#elif defined(USE_BATCHING)\n vec4 tf = modelMatrix * batchingMatrix[3];\n' : '' /* a shader of its own (the pit of the peak) has no such places */}#else\n vec4 tf = vec4(1e6);\n#endif\n for (int i = 0; i < ${TRUNKS}; i++) if (uTrunk[i].w > 0.5 && abs(tf.x - uTrunk[i].x) + abs(tf.z - uTrunk[i].y) < 0.05) vWhole = uTrunk[i].z; if (vWhole < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }\n`;
  const GONE = veiled ? ' gl_FragColor.a *= vWhole;' : ' if (vWhole < 0.99 && vWhole < fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))))) discard;';
  function thin(m, from = '1.2', to = '2.9', even = false, above = false) { // above: never what lies under your feet (only after dissolve, which knows the floor)
    if (thinned.has(m)) return m; thinned.add(m); const was = m.onBeforeCompile, key = m.customProgramCacheKey;
    m.onBeforeCompile = function (s, r) { was?.call(this, s, r); const i = s.fragmentShader.lastIndexOf('}'); s.uniforms.uTrunk = trunk; const j = s.vertexShader.lastIndexOf('}'); s.vertexShader = s.vertexShader.slice(0, j).replace(/void\s+main\s*\(/, `uniform vec4 uTrunk[${TRUNKS}]; varying float vWhole;\n$&`) + WHOLE(s.vertexShader) + s.vertexShader.slice(j); s.fragmentShader = s.fragmentShader.slice(0, i).replace(/void\s+main\s*\(/, 'varying float vWhole;\n$&') + NEAR(from, to, above) + GONE + (even ? ' gl_FragColor.a *= hVeil;' : '') + s.fragmentShader.slice(i); };
    m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|thin' + to + (even ? 'e' : '') + (above ? 'a' : ''); }; if (veiled && !m.transparent) m.alphaToCoverage = true; m.needsUpdate = true; return m;
  }
  const loose = new Map(); // CLEAR: for what stands alone: thin from further off
  function holed(m, post = false) { // the same material once more, with a hole
    const holes_ = post ? loose : holes; let h = holes_.get(m); if (h) return h;
    const u = m.userData; m.userData = {}; h = m.clone(); m.userData = u; h.userData = u; h.onBeforeCompile = m.onBeforeCompile; h.customProgramCacheKey = m.customProgramCacheKey; holes_.set(m, h); if (post) { if (m.sk?.u && h.sk) h.sk.u = m.sk.u; if (m.color) h.color = m.color; } /* it lives with the first one: lamps that burn brighter at night, a straw figure that takes a colour */ return post ? thin(dissolve(h, false, veiled), '2.2', '4.6', veiled, true) : thin(dissolve(h, false, veiled), '1.8', '3.6', veiled);
  }

  // CLEAR: a loose thing (a signpost, a gate, a wonder) opens round you like all the others; before it is drawn for the first time, so nothing is made twice
  // posts: where the thin and tall ones stand [{ x, y, z }]: one of them between the lens and you is a reason to open, also when you just walk
  let posts = []; const covers = (p, e) => { const x = now.x - e.x, z = now.z - e.z, l = Math.hypot(x, z) || 1, a = ((p.x - e.x) * x + (p.z - e.z) * z) / l; return a > 0.3 && a < l - 0.3 && Math.abs((p.x - e.x) * z - (p.z - e.z) * x) / l < 0.85 * Math.max(0.5, a / l) && Math.abs(p.y - now.y) < 3; };
  function opens(root, at = null) { if (at) posts = posts.concat(at); root.traverse(o => { const m = o.material; if (o.isMesh && m && !Array.isArray(m) && !m.transparent && !m.isShaderMaterial) o.material = holed(m, true); }); return root; }

  // ------------------------------------------------------------ everything that is a model (herd.js)
  function dress(m) { // the same material, for a herd: the light has to know the place of every single one
    const u = m.userData; m.userData = {}; const h = m.clone(), was = m.onBeforeCompile, key = m.customProgramCacheKey; m.userData = h.userData = u;
    h.onBeforeCompile = function (s, r) { was?.call(this, s, r); if (!s.vertexShader.includes('batchingMatrix * w')) s.vertexShader = s.vertexShader.replace(/w = instanceMatrix \* w;\s*#endif/, '$&\n    #ifdef USE_BATCHING\n      w = batchingMatrix * w;\n    #endif').replace('q = instanceMatrix * q;\n#endif', '$&\n#ifdef USE_BATCHING\nq = batchingMatrix * q;\n#endif'); };
    h.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|herd'; }; return h;
  }
  let reach = null, far_ = null; /* REACH: a simple phone sees further while there is room (echo/reach.js), fetched after the first picture */ let H = null; const batch = (parts, n, o) => H.add(parts, n, o);
  const many = (n, count, o = {}) => { const P = batch(pieces.parts(n), count, { ...o, lo: pieces.has(n + '_lo') ? pieces.parts(n + '_lo') : null }); P.name = n; P.tree = n.startsWith('elder'); return P; };
  const FR = new THREE.Frustum(), PV = new THREE.Matrix4();
  const seen = (x, y, z, r) => { for (let i = 0; i < 6; i++) { const p = FR.planes[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) return false; } return true; };
  let walls = null; const past = (x, y, z, r) => !!walls && walls.ball(x, y, z, r), hidden = b => walls.box(b); // the walls of the room you are in (echo/unseen.js), as the lens stands now
  const CULL = { e: camera.position, me: now, seen: (x, y, z, r) => seen(x, y, z, r) && !past(x, y, z, r), get T() { if (!hush) return reach && name === 'low' ? far_(T, reach.k) : T; for (const n in T) mild[n] = T[n]; mild.tiny = T.tiny * (1 + Math.max(calls, brawl * .2)); /* SPEED: a lantern may not go out of the picture because a fight begins */ mild.far = Math.max(T.far, 0.25) * (1 + 1.6 * hush); mild.sees = T.sees * (1 - 0.5 * calls); mild.base = T.far; mild.keep = brawl > calls ? 11 : 0; /* SPEED: a house beside you keeps its own shape in a fight */ if (name !== 'high') mild.near = T.near * (1 - .45 * brawl) * (1 - .5 * (quiet?.tight || 0)); /* SPEED: in a fight the ground round you keeps its shadows, small things further on do not */ return mild; }, get open() { return playing; }, every: false, hid: false }; let wide = 0, veil = 0, hush = 0, land = 0, duel = 0, calls = 0, brawl = 0; const mild = {}; // hush: 0..1, there is so much to draw right here that what is further away takes its light form sooner; wide: how far the hole is open, 0..1; veil: indoors it is shut, there the lens stays in the room (lens.js)
  // are you behind this falling water, seen from the lens? Then it opens too: there is something to find back there
  function behind(f, e) {
    if (now.y > f.y - 0.3 || now.y < f.y - f.drop - 2) return false; const dx = Math.sin(f.yaw || 0), dz = Math.cos(f.yaw || 0), a = (now.x - f.x) * dx + (now.z - f.z) * dz - 1, b = (e.x - f.x) * dx + (e.z - f.z) * dz - 1; if (a > 0 || b < 0) return false;
    const u = -a / (b - a), x = now.x + (e.x - now.x) * u - f.x, z = now.z + (e.z - now.z) * u - f.z; return Math.abs(x * dz - z * dx) < f.w / 2 + 0.4;
  }
  let lair = null; const inLair = g => g.giant && Math.abs(now.y - g.y) < 6 && Math.hypot(now.x - g.x, now.z - g.z) < g.r + 6; // LAIR: whose floor you fight on
  function cull(dt = 0) {
    wide += ((playing && CULL.hid && veil < 0.1 ? 1 : 0) - wide) * (1 - Math.exp(-9 * dt)); // it opens softly, and only when you are really behind something
    camera.updateMatrixWorld(); FR.setFromProjectionMatrix(PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const e = camera.position;
    if (playing) { V.set(now.x, now.y + 0.9, now.z); const d = V.distanceTo(e); V.project(camera); const s = renderer.getDrawingBufferSize(size), px = s.y / (2 * Math.tan(camera.fov * Math.PI / 360) * d); hole.value.set((V.x * 0.5 + 0.5) * s.x, (V.y * 0.5 + 0.5) * s.y, wide > 0.03 ? px * 2.1 * wide : 0.01, d - 0.7); const m = camera.matrixWorld.elements, half = s.y / 2; floorOf.value.set(e.y - now.y - 0.25, m[5] * Math.tan(camera.fov * Math.PI / 360) / half, -m[9], half); } else hole.value.w = 0;
    trunks?.update(dt, e, now, playing);
    left.value += ((playing && cam.view?.clearance ? 0 : 0.25) - left.value) * (1 - Math.exp(-6 * dt)); nature.brawl = 1 - left.value * 4; // PLAY
    lair = playing && cam.view?.clearance && C?.guards?.find(inLair) || null; // LAIR: a cave counts as indoors and kept the hole shut; in the lair of a giant it opens like outside, for a pillar or a crystal before you
    CULL.other = playing && (lair || veil < .1) && cam.view?.clearance?.(camera, hole.value, size); if (lair) hole.value.w += .4; // at the edge the wall stands closer before you than 70 cm
    if (veil > 0.9 && !CULL.every) { camera.getWorldDirection(V); FR.planes[4].normal.copy(V).negate(); FR.planes[4].constant = V.dot(e) + 58; } // through a window you see the garden and the sky, not the isles far behind the hedge
    if (S?.lamps?.pool) pools(CULL.every);
    CULL.dot = DOT[name] * (1 + .6 * (name === 'low' && reach?.thrift || 0)) * 2 * Math.tan(camera.fov * Math.PI / 360) / (H0 || 390); walls = !CULL.every && playing && unseen?.walls(camera) ? unseen : null; H?.cull(CULL); nature.cull?.(FR.planes, CULL.every, name === 'high' ? 0 : CULL.dot, walls && hidden); if (playing && !CULL.hid && C) for (const f of C.falls) if (behind(f, e)) { CULL.hid = true; break; }
    if (playing && !CULL.hid && C && cam.view?.clearance) { clear_.tight = true; CULL.hid = clear_(C, now.x, now.y + 1.35, now.z, e.x, e.y, e.z) < 1; clear_.tight = false; } // VANISH: in a fight: whatever solid thing stands there, not only the models of herd.js
    if (playing && !CULL.hid) for (const p of posts) if (covers(p, e)) { CULL.hid = true; break; }
    const movie = scene.children.find(o => o.visible && o.name === 'combat-finale-space')?.userData.light || null, film = brawl > .5 && !!movie; look.film = movie; const back = movie && name === 'low' ? movie.behind(camera) : null; /* FILM WEIGHT (echo/film_light.js): unseen.js, beasts.js, folk_draw.js */ // FINALE: a friend's film: he is the one you look at, he never steps aside
    for (const c of people.list.values()) { const p = c.root.position, d = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z); c.eye = d; people.detail(c, d > (c.lightAt || (name === 'high' ? 30 : 16)) || !!back?.(c, d));
      if (c !== people.list.get('me') && (c.aside || brawl > .5)) { const b = !film && (c.root.visible || c.aside) ? brawl > .5 && inTheWay(p, e, now, CULL.other, c.aside) : false; if (b) c.root.visible = false; else if (c.aside) c.root.visible = true; c.aside = !!b; } } // PLAY: a villager between the lens and your fight steps out of the picture
  }
  const size = new THREE.Vector2();

  // ------------------------------------------------------------ light on the ground: soft shapes that lie over the hills
  const FOG = 'uniform vec3 fogCol; uniform float fogNear, fogFar, skNight;', haze = { fogCol: U.fogCol, fogNear: U.fogNear, fogFar: U.fogFar, skNight: U.dark || { value: 0 } };
  const own = [], keep = x => { own.push(x); return x; };
  const lie = o => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, ...o, uniforms: { ...haze, ...o.uniforms } });
  // a round cloth of n rings over whatever is there; per corner: where in the circle (-1..1) and which one it is
  function drape(list, r, rings = 5, segs = 20, up = 0.035) {
    const n = 1 + rings * segs, pos = new Float32Array(list.length * n * 3), at = new Float32Array(list.length * n * 3), idx = [];
    list.forEach((l, j) => { let o = j * n; const put = (x, z, u, v) => { let h = floorAt(C, l.x + x, l.z + z, l.y + 0.7); if (!(h > l.y - 1.2)) h = l.y; pos.set([l.x + x, h + up, l.z + z], o * 3); at.set([u, v, j], o * 3); o++; }; put(0, 0, 0, 0);
      for (let i = 1; i <= rings; i++) for (let s = 0; s < segs; s++) { const a = s / segs * TAU, u = Math.cos(a) * i / rings, v = Math.sin(a) * i / rings, b = j * n + 1 + (i - 1) * segs, t = (s + 1) % segs; put(u * r, v * r, u, v); if (i === 1) idx.push(j * n, b + t, b + s); else idx.push(b - segs + s, b - segs + t, b + s, b + s, b - segs + t, b + t); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('at', new THREE.BufferAttribute(at, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
  }
  const ON = 64, lampOn = new Float32Array(ON), bellOn = new Float32Array(ON); // 0..1 for every lantern and every resting place
  const VERT = n => `attribute vec3 at; uniform float on[${n}]; varying vec2 q; varying float k, d; void main() { q = at.xy; k = on[int(at.z + 0.5)]; vec4 m = modelViewMatrix * vec4(position, 1.0); d = -m.z; gl_Position = projectionMatrix * m; }`;
  const poolMat = lie({ blending: THREE.AdditiveBlending, uniforms: { on: { value: lampOn }, t: U.time }, vertexShader: VERT(ON),
    fragmentShader: `${FOG} uniform float t; varying vec2 q; varying float k, d; void main() { float r = length(q), a = pow(max(0.0, 1.0 - r), 1.7) * k * (0.94 + 0.06 * sin(t * 2.3 + q.x)); gl_FragColor = vec4(vec3(1.0, 0.60, 0.27) * a * 0.11 * smoothstep(1.0, 5.0, d) * (1.0 - smoothstep(fogNear, fogFar, d)), 1.0);\n#include <colorspace_fragment>\n}` });
  // the resting place: a ring of clouds in the ground, pale stone at first, jade light once you have been there
  const ringMat = lie({ uniforms: { on: { value: bellOn }, t: U.time }, vertexShader: VERT(ON),
    fragmentShader: `${FOG} uniform float t; varying vec2 q; varying float k, d; float ln(float x, float w) { return smoothstep(w, w * 0.35, abs(x)); }
      void main() { float r = length(q), a = atan(q.y, q.x), s = a * 8.0 / 6.28318, c = fract(s) - 0.5; float v = ln(r - 0.93, 0.022) + ln(r - 0.62, 0.014);
        vec2 e = vec2(c * 0.62, r - 0.765); float w = length(e - vec2(0.03, 0.0)), g = atan(e.y, e.x - 0.03); v += ln(fract(g / 6.28318 + w * 9.0) - 0.5, 0.13) * smoothstep(0.105, 0.09, w) + ln(e.y + 0.09 - 0.02 * cos(c * 12.0), 0.014) * smoothstep(0.5, 0.3, abs(c));
        v = min(1.0, v); vec3 stone = vec3(0.93, 0.88, 0.74) * mix(vec3(1.0), vec3(0.13, 0.17, 0.30), skNight), jade = mix(vec3(0.32, 0.86, 0.68), vec3(0.98, 0.93, 0.62), 0.35 + 0.35 * sin(t * 1.6 + a * 2.0)) * (1.0 - 0.45 * skNight); float al = v * mix(0.42, 0.95, k) + k * 0.22 * smoothstep(1.0, 0.2, r);
        gl_FragColor = vec4(mix(mix(stone, jade, k), fogCol, smoothstep(fogNear, fogFar, d)), al * (1.0 - 0.6 * smoothstep(fogNear, fogFar, d)));\n#include <colorspace_fragment>\n}` });
  // a warm ball of light round every lit lantern
  const haloMat = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, uniforms: { ...haze, on: { value: lampOn }, t: U.time, px: { value: 500 } },
    vertexShader: `attribute float id; uniform float on[${ON}], t, px; varying float k; uniform float fogNear, fogFar, skNight; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); k = on[int(id + 0.5)] * (0.9 + 0.1 * sin(t * 3.1 + id * 2.0)) * (1.0 - (0.75 - 0.35 * skNight) * smoothstep(fogNear, fogFar, -m.z)) * mix(1.0, smoothstep(4.0, 8.5, -m.z), skNight); gl_Position = projectionMatrix * m; gl_PointSize = k > 0.001 ? max(3.0 * skNight, px * (2.6 + 0.8 * skNight) / -m.z) : 0.0; }`,
    fragmentShader: 'varying float k; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = pow(1.0 - r, 2.2) * 0.55 + pow(max(0.0, 1.0 - r * 3.2), 2.0) * 0.5; gl_FragColor = vec4(vec3(1.0, 0.66, 0.3) * a * k, 1.0);\n#include <colorspace_fragment>\n}' }));
  own.push(poolMat, ringMat);

  // ------------------------------------------------------------ your round shadow: it shows where you land
  const N = 4, blobs = [];
  function blob() {
    const g = new THREE.PlaneGeometry(1, 1, N, N).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, blobMat); g.attributes.position.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = 1; m.visible = false; scene.add(m); const b = { m, a: { value: 1 } }; m.onBeforeRender = () => { blobMat.uniforms.a.value = b.a.value; blobMat.uniformsNeedUpdate = true; }; blobs.push(b); return b;
  }
  const blobMat = keep(lie({ uniforms: { a: { value: 1 } }, vertexShader: 'varying vec2 q; varying float d; void main() { q = uv * 2.0 - 1.0; vec4 m = modelViewMatrix * vec4(position, 1.0); d = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: `${FOG} uniform float a; varying vec2 q; varying float d; void main() { float r = length(q); gl_FragColor = vec4(0.09, 0.12, 0.2, a * smoothstep(1.0, 0.25, r) * (1.0 - smoothstep(fogNear, fogFar, d)));\n#include <colorspace_fragment>\n}` }));
  function shadow(i, x, y, z, up) {
    const b = blobs[i] || blob(), f = floorAt(C, x, z, y + 0.1); if (!up || !(f > y - 40)) { b.m.visible = false; return; } b.m.visible = true;
    const h = Math.max(0, y - f), r = Math.max(0.42, 0.62 - h * 0.012), p = b.m.geometry.attributes.position; b.a.value = Math.min(0.62, 0.34 + h * 0.2);
    for (let j = 0, o = 0; j <= N; j++) for (let k = 0; k <= N; k++, o++) { const u = x + (k / N - 0.5) * 2 * r, w = z + (j / N - 0.5) * 2 * r; let g = floorAt(C, u, w, f + 0.5); if (!(g > f - 0.6)) g = f - 0.02; p.array[o * 3] = u; p.array[o * 3 + 1] = g + 0.03; p.array[o * 3 + 2] = w; } p.needsUpdate = true;
  }

  // ------------------------------------------------------------ building
  function clear() { if (!G) return; trunks?.plant(null); quiet?.clear(); gather?.clear(); reach?.clear(); nature.reach = 0; scene.remove(G); H.dispose(); H = null; posts = []; for (const m of loose.values()) m.dispose(); loose.clear(); S.own.forEach(g => g.dispose()); nature.dispose?.(); for (const b of blobs) b.m.visible = false; G = S = C = null; }

  const spare = new Map(); // a thing without a model: a rounded block, so a mistake is seen and not felt
  function spareParts(s) { const k = s.kind === 'cyl' ? 'cyl' : 'box'; if (!spare.has(k)) spare.set(k, [{ geometry: keep(k === 'cyl' ? new THREE.CylinderGeometry(1, 0.94, 1, 28).translate(0, -0.5, 0) : new THREE.RoundedBoxGeometry(2, 1, 2, 2, 0.06).translate(0, -0.5, 0)), material: look.toon({ kind: 'stone', color: '#CFC7B4' }) }]); return spare.get(k); }
  const slope = s => Math.atan2(s.y1 - s.y0, 2 * s.lhz);

  // the models of a place, before you build it: its module, from courses.js
  const load = async m => { if (m?.PACK && m.PACK !== 'isles') try { await pieces.add?.(m.PACK, m.PIECES, m.SHEET); } catch (e) { missing.push(m.PACK); console.warn('sky: no models for ' + m.PACK + ': ' + (e?.message || e)); } };
  function build(course) {
    clear(); C = course; const lies = laid?.C === course; G = lies ? laid.G : new THREE.Group(); laid = null; scene.add(G); H = createHerds(G, { dress, holed, kin: look.kin, mixed: look.mixed, most: look.MIX }); S = { live: [], turn: [], own: [], ropes: null, arms: [], bowls: [], balls: null, lamps: null };
    lampOn.fill(0); bellOn.fill(0); trunks?.plant(C);
    if (!lies) nature.build(C, G, C.open ? { sizes: PIECES } : undefined); look.places?.(C); G.traverse(o => { if (o.material && /nature:(fall|mist)/.test(o.material.name) && !thinned.has(o.material)) thin(dissolve(o.material), '0.8', '3.4'); if (o.material && /nature:(leaf|bark|wood|trunk|rock)/.test(o.material.name)) thin(o.material, '2.2', '4.6'); });
    if (nature.update) try { nature.update(0, 0, U.me.value); } catch { /* it wants more than that */ }

    // ---- what you stand on, by model
    const by = new Map(); for (const s of C.solids) if (s.kind !== 'land' && s.look !== 'none' && s.look !== 'grass' && !wild.has(s.look)) { const k = pieces.has(s.look) ? s.look : s.kind === 'cyl' ? '?cyl' : '?box'; if (k[0] === '?') console.warn('sky: no model for ' + s.look); (by.get(k) || by.set(k, []).get(k)).push(s); }
    for (const [k, l] of by) {
      if (k === 'rail') { rails(l); continue; }
      const q = PIECES[k], bare = k[0] === '?', P = bare ? batch(spareParts(l[0]), l.length) : many(k, l.length);
      l.forEach((s, i) => {
        const sx = bare ? (s.kind === 'cyl' ? s.r : s.lhx) : s.kind === 'cyl' ? s.r / (q.r || q.hx || s.r) : s.lhx / (q.hx || q.r || s.lhx), sz = bare ? (s.kind === 'cyl' ? s.r : s.lhz) : s.kind === 'cyl' ? sx : s.lhz / (q.hz || q.r || s.lhz);
        const f = { P, i, s, sx, sy: bare ? s.h : q.h ? s.h / q.h : 1, sz, y: 0, rx: 0 };
        if (s.kind === 'ramp') { if (q?.rise) { f.sy = Math.abs(s.y1 - s.y0) / q.rise; if (s.y1 < s.y0) f.flip = Math.PI; } else { f.rx = slope(s); f.sz *= Math.hypot(2 * s.lhz, s.y1 - s.y0) / (2 * s.lhz); f.y = (s.y0 + s.y1) / 2 - s.y; } }
        put(f, s.x, s.y, s.z, s.yaw); if (s.move || s.spin || s.bounce || s.crumble || s.blink || s.vis || s.crack || s.tell) S.live.push(f);
      });
      if (l.some(s => s.crush || s.push)) P.solid = true; // never see-through while it can hit you
    }
    // ---- scenery
    const deco = new Map(); for (const d of C.decor) if (d.name !== 'gong_disc' && pieces.has(d.name)) (deco.get(d.name) || deco.set(d.name, []).get(d.name)).push(d);
    for (const [k, l] of deco) { const P = many(k, l.length); l.forEach((d, i) => { P.set(i, matrix(d.x, d.y, d.z, d.yaw, d.sx ?? d.s, d.sy ?? d.s, d.sz ?? d.s, d.rx || 0, d.rz || 0)); if (d.turn || d.swing) S.turn.push({ P, i, d }); }); }

    ropes(); dangers(); lamps(); if (!C.open) { rests(); gong(); } shards();
    S.coins = C.coins.length ? pickups('coin', C.coins) : null; S.gems = C.gems.length ? pickups('dumpling', C.gems) : null;
    H.finish(); fx.course?.(C); lit_ = S.lamps ? S.lamps.at.map((p, i) => ({ x: p.x, y: p.h, z: p.z, get lit() { return burns(C.lanterns[i]); } })) : []; lampsOf();
  }
  function put(f, x, y, z, yaw, k = 1, ky = k) { f.P.set(f.i, matrix(x, y + f.y, z, yaw + (f.flip || 0), f.sx * k, f.sy * ky, f.sz * k, f.rx)); }

  function rails(l) { // a bamboo of any length: pieces of about a metre, and forks under it
    let n = 0; for (const s of l) n += Math.max(1, Math.round(Math.hypot(2 * s.lhz, s.y1 - s.y0))); const P = many('rail', n), posts = []; let i = 0;
    for (const s of l) { const len = Math.hypot(2 * s.lhz, s.y1 - s.y0), m = Math.max(1, Math.round(len)), a = slope(s); for (let j = 0; j < m; j++) { const u = (j + 0.5) / m; P.set(i++, matrix(s.x, s.y0 + (s.y1 - s.y0) * u, s.z + s.lhz * (1 - 2 * u), 0, 1, 1, len / m, a)); }
      if (pieces.has('rail_post') && !C.decor.some(d => d.name === 'rail_post')) for (let k = Math.ceil(len / 6), j = 0; j <= k; j++) { const u = Math.min(0.97, Math.max(0.03, j / k)), y = s.y0 + (s.y1 - s.y0) * u, z = s.z + s.lhz * (1 - 2 * u), f = floorAt(C, s.x, z, y - 0.8); posts.push([s.x, y, z, f > y - 7 ? y - f + 0.1 : 2]); } }
    if (posts.length) { const Q2 = many('rail_post', posts.length); posts.forEach(([x, y, z, h], j) => Q2.set(j, matrix(x, y, z, 0, 1, h / 2, 1))); }
  }
  function ropes() { const l = S.vines = C.vines.filter(v => v !== C.cow?.chain); /* that one is of iron: echo/peak_road_look.js */ if (!l.length || !pieces.has('rope')) return; S.ropes = many('rope', l.length, { solid: true }); l.forEach((v, i) => S.ropes.set(i, matrix(v.x, v.y, v.z, 0, v.wide || 1, v.L / 6, v.wide || 1, v.ang(0)))); }
  function dangers() {
    const l = C.hazards, bars = l.filter(h => h.kind === 'bar'), swings = l.filter(h => h.kind === 'swing' && !h.own /* drawn by its own place */ && !h.cow), balls = l.filter(h => h.kind === 'ball'); let n = 0; for (const h of bars) n += h.arms;
    if (n && pieces.has('sweeper')) { const P = many('sweeper', n, { solid: true }); let i = 0; for (const h of bars) for (let a = 0; a < h.arms; a++) S.arms.push({ P, i: i++, h, a: a * TAU / h.arms }); }
    if (swings.length && pieces.has('ladle')) { const P = many('ladle', swings.length, { solid: true }); swings.forEach((h, i) => S.bowls.push({ P, i, h })); }
    if (balls.length) { const P = batch([{ geometry: spareBall(), material: look.toon({ kind: 'stone', color: '#B9AE98' }) }], balls.length, { solid: true }); S.balls = balls.map((h, i) => ({ P, i, h })); }
  }
  let ballG = null; const spareBall = () => (ballG ||= keep(new THREE.IcosahedronGeometry(1, 3)));
  const shiny = new Map(), shine = p => { let m = shiny.get(p.material); if (!m) { m = p.material.clone(); m.glow = 0.42; shiny.set(p.material, m); } return { geometry: p.geometry, material: m }; }; // gold that is seen, also with the sun behind it
  function pickups(k, list) { const p = pieces.has(k) ? pieces.parts(k).map(shine) : [{ geometry: keep(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 24).rotateX(Math.PI / 2)), material: look.toon({ kind: 'metal' }) }]; const P = batch(p, list.length, { cast: false, solid: true }); return { P, list, gone: new Float32Array(list.length) }; }
  const isGlow = p => /glow|lamp|lantern/i.test(p.name || p.material?.name || '') || !!p.glow || !!p.material?.userData?.glow;
  const burns = l => !!(l.lit || l.eve); // lit by you, or by the evening (echo/night.js)
  let lit_ = []; const lampsOf = (more = []) => look.lamps?.([...lit_, ...more]); // more: lamps that somebody else brings along
  function lamps() { // a post, a lantern that is dark until you run past it, a ball of light and a pool of light under it
    const L = C.lanterns; if (!L.length) return; const all = pieces.has('lantern_post') ? pieces.parts('lantern_post') : [], lamp = PIECES.lantern_post?.lamp || [0, 1.9, 0], glow = all.filter(isGlow), rest = all.filter(p => !glow.includes(p));
    const at = L.map(l => { const c = Math.cos(l.yaw || 0), s = Math.sin(l.yaw || 0), k = l.s || 1; return { x: l.x + (lamp[0] * c + lamp[2] * s) * k, y: l.y, z: l.z + (lamp[2] * c - lamp[0] * s) * k, h: l.y + lamp[1] * k }; });
    const o = { at, k: new Float32Array(L.length), on: null, off: null }; S.lamps = o;
    const thin1 = pieces.has('lantern_post_lo') ? pieces.parts('lantern_post_lo').filter(p => !isGlow(p)) : null;
    if (rest.length) { const P = batch(rest, L.length, { lo: thin1?.length ? thin1 : null }); L.forEach((l, i) => P.set(i, matrix(l.x, l.y, l.z, l.yaw || 0, l.s || 1))); }
    if (glow.length) { const dark = p => ({ geometry: p.geometry, material: dim(p.material) }); o.on = batch(glow, L.length, { cast: false }); o.off = batch(glow.map(dark), L.length, { cast: false }); }
    const g = drape(at, 3.4, RINGS, SEGS, 0.045), m = new THREE.Mesh(g, poolMat); m.renderOrder = 2; G.add(m); S.own.push(g); o.pool = { g, all: g.index.array.slice(), one: g.index.count / L.length, few: L.map((l, i) => fewer(g.attributes.position.array, i)) };
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(at.flatMap(p => [p.x, p.h, p.z]), 3)); h.setAttribute('id', new THREE.Float32BufferAttribute(at.map((_, i) => i), 1)); const pt = new THREE.Points(h, haloMat); pt.name = 'lamp light'; o.halo = pt; pt.frustumCulled = false; pt.renderOrder = 4; G.add(pt); S.own.push(h);
    L.forEach((l, i) => light(i));
  }
  const dims = new Map(); // the paper of a lantern that is out: old cream, no light of its own
  function dim(m) { if (!dims.has(m)) dims.set(m, look.toon({ kind: 'cloth', map: m.map || undefined, color: '#DDD0B8' })); return dims.get(m); }
  function light(i) { const o = S.lamps, l = C.lanterns[i], m = matrix(l.x, l.y, l.z, l.yaw || 0, l.s || 1); if (!o.on) { /* no paper to light */ } else if (burns(l)) { o.on.set(i, m); o.off.set(i, matrix(l.x, l.y, l.z, 0, 0.0001)); } else { o.off.set(i, m); o.on.set(i, matrix(l.x, l.y, l.z, 0, 0.0001)); } o.lit ||= []; o.lit[i] = burns(l); pools(); }
  // only the lights that are on, and of those only the ones that may come into view (a wide margin, wider still before one goes again: so the list seldom changes). all_: every one, for the first picture
  function pools(all_ = true) { const { g, all, one, few, on = new Uint8Array(C.lanterns.length) } = S.lamps.pool, at = S.lamps.at, far = C.big ? Math.min(110, U.fogFar.value) : U.fogFar.value /* a great land: only the light on the ground near you */, e = camera.position; S.lamps.pool.on = on; let n = 0, new_ = all_; C.lanterns.forEach((l, i) => { const p = at[i], w = on[i] ? 9 : 5; let k = burns(l) ? 1 : 0; if (k && !all_) { const d = Math.hypot(p.x - e.x, p.z - e.z); if (d > far + w || !seen(p.x, p.y, p.z, w)) k = 0; else if (few[i] && d > CLOSE + (on[i] === 2 ? 0 : 1)) k = 2; /* further on with fewer triangles (herd.js: fewer) */ } if (on[i] !== k) { on[i] = k; new_ = true; } }); if (!new_) return;
    for (let i = 0; i < on.length; i++) if (on[i]) { const q = on[i] > 1 ? few[i] : all.subarray(i * one, i * one + one); g.index.array.set(q, n); n += q.length; } g.index.needsUpdate = true; g.setDrawRange(0, n); }
  function rests() { // where you come back after a fall
    const K = C.checkpoints; const g = drape(K.map(k => ({ x: k.x, y: k.y, z: k.z })), 1.7, 5, 28, 0.04), m = new THREE.Mesh(g, ringMat); m.renderOrder = 1; G.add(m); S.own.push(g);
    if (!pieces.has('checkpoint') || C.decor.some(d => d.name === 'checkpoint')) return;
    const l = K.map((k, i) => { const x = k.x + (i % 2 ? -1 : 1) * Math.min(2.6, Math.max(1.9, k.hx * 0.7)), z = k.z - 0.4, f = floorAt(C, x, z, k.y + 1); return i && f > k.y - 1 ? [x, f, z] : null; }).filter(Boolean); if (l.length) { const P = many('checkpoint', l.length); l.forEach((q, i) => P.set(i, matrix(q[0], q[1], q[2]))); }
  }
  function gong() {
    if (!pieces.has('gong')) return; const f = C.finish, d = C.decor.find(q => q.name === 'gong'), yaw = d ? d.yaw : Math.atan2(-f.fx, -f.fz), x = d ? d.x : f.x + f.fx * 3.2, z = d ? d.z : f.z + f.fz * 3.2, y = d ? d.y : f.y, s = d?.s || 1; if (!d) many('gong', 1).set(0, matrix(x, y, z, yaw, s));
    S.gong = { x, y, z, yaw, s }; if (pieces.has('gong_disc')) { S.disc = many('gong_disc', 1); S.gongT = 99; S.disc.set(0, matrix(x, y + (PIECES.gong_disc?.at?.[1] ?? 2.95) * s, z, yaw, s)); }
  }

  // Prepare every material, model and picture now, so the first look at something new never stutters.
  // the first drawing of everything, in portions: between them the page lives, and tell(0..1) says what the graphics card has really done (the bar)
  async function bits(tell) {
    const l = [], met = new Set(), gl = renderer.getContext(); let all = 0; scene.traverse(o => { if (!o.isMesh && !o.isPoints) return; const m = Array.isArray(o.material) ? o.material[0] : o.material, w = met.has(m) ? 1 : 12; met.add(m); all += w; l.push([o, o.layers.mask, w]); }); // a material that is new is the dear part
    const done = async f => { if (!f) return; const t = performance.now(); while (!gl.isContextLost() && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() - t < 4000) await new Promise(r => setTimeout(r, 4)); gl.deleteSync(f); };
    let before = null, i = 0, sum = 0; const N = 8;
    try { for (let k = 1; k <= N; k++) { for (const q of l) q[0].layers.mask = 0; for (; i < l.length && (k === N || sum < all * k / N); i++) { l[i][0].layers.mask = l[i][1]; sum += l[i][2]; } look.render(0); const f = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); await done(before); before = f; tell((k - 1) / N); await new Promise(r => setTimeout(r, 0)); } await done(before); } finally { for (const [o, m] of l) o.layers.mask = m; }
  }
  // SPEED: later: what a great land has standing out of sight from where you arrive. On a weak phone every new kind of paint costs a tenth of a second, so these wait: they come into the world as soon
  // as the picture is open, and look.meet makes them ready in the background, one at a time, before they are ever drawn
  async function warm(tell = () => {}, later = null) { const held = [], hide = o => { if (o.parent) held.push([o, o.parent]); }; if (name === 'low' && later) for (const o of later) hide(o); for (const [o] of held) o.removeFromParent(); try { await warm_(tell); } finally { for (const [o, p] of held) p.add(o); } }
  async function warm_(tell) { // drawn very small: it is about what the card has to know, nobody sees this picture
    // Compile variants as usual, but a phone has no shadow pass. Warm the
    // landing view without forcing every distant tree and cliff into one
    // uncullable draw or allocating the shadow-only stand-ins.
    const all = name !== 'low';
    CULL.every = all; cull(); try { await (look.compile ? look.compile() : renderer.compileAsync?.(scene, camera)); } catch { renderer.compile(scene, camera); } await Promise.race([look.ready, new Promise(r => setTimeout(r, 6000))]); // the painted sky, but never wait for ever
    if (!all) { cull(); look.resize(W0, H0, 0.1); tell(0.2); await bits(k => tell(0.2 + 0.8 * k)); resize(true); look.meet?.(true); return; }
    // and the shadows of every kind of mesh, also the kinds that only come later (many of one thing, with or without a colour of their own)
    const g = keep(new THREE.BoxGeometry(0.01, 0.01, 0.01)), mt = look.toon({ kind: 'plain' }), spare2 = [new THREE.Mesh(g, mt), new THREE.InstancedMesh(g, mt, 1), new THREE.InstancedMesh(g, mt, 1)]; spare2[2].instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); for (const m of spare2) { m.castShadow = m.receiveShadow = true; m.position.set(now.x, now.y - 3, now.z); scene.add(m); }
    const was = []; CULL.every = all;
    scene.traverse(o => { if (o.isMesh || o.isPoints) { was.push([o, o.frustumCulled]); o.frustumCulled = false; } }); cull(); look.resize(W0, H0, 0.1); tell(0.2); await bits(k => tell(0.2 + 0.8 * k)); resize(true); CULL.every = false; for (const [o, v] of was) o.frustumCulled = v; for (const m of spare2) m.removeFromParent(); look.meet?.(true); // from now on nothing new is drawn before it is ready
  }

  // ------------------------------------------------------------ every picture
  const lerp = (p, c, a) => p + (c - p) * a;
  // ---- what breaks falls apart in its own pieces: they fly the way you ran, bounce once, lie still and shrink away
  function shards() {
    S.bits = {}; for (const k of ['jar', 'door']) if (C.cracks.some(s => s.look === k) && pieces.has(k + '_bits')) {
      const n = k === 'jar' ? 2 : 1, l = pieces.parts(k + '_bits'), by = new Map(); for (const p of l) { const id = p.at.join(); (by.get(id) || by.set(id, []).get(id)).push(p); }
      S.bits[k] = { next: 0, n, sets: Array.from({ length: n }, () => ({ T: 9 })), all: [...by.values()].map(ps => { const P = batch(ps, n); for (let i = 0; i < n; i++) P.set(i, matrix(0, -90, 0, 0, 0.0001)); return { P, at: ps[0].at, now: Array.from({ length: n }, () => new Float64Array(12)) }; }) };
    }
  }
  function smash(e, p) {
    const s = C.solids.find(q => q.id === e.s) || C.cracks.find(q => q.id === e.s), B = s && S.bits[s.look]; if (!B) return; const i = B.next++ % B.n, o = B.sets[i], c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0); o.T = 0; o.foot = s.y - s.h; o.s = s;
    B.all.forEach(({ at, now: b }, j) => { const x = at[0] * c + at[2] * n, z = at[2] * c - at[0] * n, r = () => Math.random() - 0.5, away = 1.6 + Math.random() * 1.6, l = Math.hypot(x, z) || 1; b[i].set([s.x + x, s.y + at[1], s.z + z, (p?.vx || 0) * (0.45 + Math.random() * 0.4) + x / l * away + r(), 2.2 + Math.random() * 2.6 + (s.h + at[1]) * 0.9, (p?.vz || 0) * (0.45 + Math.random() * 0.4) + z / l * away + r(), 0, s.yaw || 0, 0, r() * 13, r() * 9, r() * 13]); });
  }
  function fall(dt) {
    for (const k in S.bits) { const B = S.bits[k]; for (let i = 0; i < B.n; i++) { const o = B.sets[i]; if (o.T > 2.6) continue; o.T += dt; const k2 = o.T > 2.6 ? 0.0001 : Math.min(1, (2.6 - o.T) * 1.8);
      for (const q of B.all) { const b = q.now[i]; b[4] -= 17 * dt; for (let j = 0; j < 3; j++) { b[j] += b[j + 3] * dt; b[j + 6] += b[j + 9] * dt; }
        if (b[1] < o.foot + 0.1 && b[1] > o.foot - 0.8 && b[4] < 0 && floorAt(C, b[0], b[2], o.foot + 0.6) > o.foot - 0.7) { b[1] = o.foot + 0.1; b[4] = b[4] < -2.5 ? -b[4] * 0.32 : 0; b[3] *= 0.55; b[5] *= 0.55; for (let j = 9; j < 12; j++) b[j] *= 0.35; }
        q.P.set(i, matrix(b[0], b[1], b[2], b[7], k2, k2, k2, b[6], b[8])); } } }
  }
  // a: how far we are between the last two steps of the rules. me: where you are drawn
  function update(W, a, dt, me) {
    if (!S) return; real += dt; now.x = me.x; now.y = me.y; now.z = me.z; if (U.me) U.me.value.set(me.x, me.y, me.z); const t = W.t - DT * (1 - a);
    for (const f of S.live) {
      const s = f.s; let y = lerp(s.py, s.cy, a), k = 1, ky = 1; if (Math.abs(s.cz - now.z) > 130 || Math.abs(s.cx - now.x) > 130) continue;
      if (s.bounce) { const q = t - (s.hitT ?? -9); ky = 1 + (q < 1 ? -Math.cos(q * 22) * Math.exp(-q * 6) * 0.4 : 0); k = 1 / Math.sqrt(ky); y -= s.h * (1 - ky) * 0.5; }
      if (s.warn > 0) y += Math.sin(real * 55 + s.id) * 0.035 * s.warn; // it is about to go
      if (s.show != null && s.show < 1) { if (s.crumble) y -= (1 - s.show) ** 2 * 7; else k = ky = Math.max(0.0001, s.show); if (s.show <= 0) k = ky = 0.0001; }
      put(f, lerp(s.px, s.cx, a), y, lerp(s.pz, s.cz, a), lerp(s.pyaw, s.cyaw, a), k, ky);
    }
    for (const { P, i, d } of S.turn) { // wheels, drums, things on a chain
      if (Math.abs(d.z - now.z) > 160 || Math.abs(d.x - now.x) > 160) continue; const q = d.turn || d.swing, v = q.ang ? q.ang(t) : d.turn ? (q.ph || 0) + q.w * t : q.amp * Math.sin(q.w * t + (q.ph || 0));
      P.set(i, matrix(d.x, d.y, d.z, (d.yaw || 0) + (q.axis === 'y' ? v : 0), d.sx ?? d.s, d.sy ?? d.s, d.sz ?? d.s, (d.rx || 0) + (q.axis === 'x' ? v : 0), (d.rz || 0) + (q.axis === 'z' ? v : 0)));
    }
    if (S.ropes) for (let i = 0; i < S.vines.length; i++) { const v = S.vines[i]; if (Math.abs(v.z - now.z) < 70 && Math.abs(v.x - now.x) < 90) S.ropes.set(i, matrix(v.x, v.y, v.z, 0, v.wide || 1, v.L / 6, v.wide || 1, v.ang(t))); }
    for (const { P, i, h, a: q } of S.arms) P.set(i, matrix(h.x, h.y, h.z, -(h.ang(t) + q), h.len / 5, 1, 1));
    for (const { P, i, h } of S.bowls) P.set(i, matrix(h.x, h.y, h.z, 0, 1, h.L / 7, 1, 0, h.ang(t)));
    if (S.balls) for (const { P, i, h } of S.balls) { h.pos(t, h.o); P.set(i, matrix(h.o.x, h.o.y, h.o.z, 0, h.o.on ? h.r : 0.0001, undefined, undefined, -h.o.roll)); }
    const eye = Math.max(1.2, Math.hypot(now.x - camera.position.x, now.y + 0.9 - camera.position.y, now.z - camera.position.z) - (still ? 1.6 : 3)); // what lies behind you gets small: never a big coin before the lens
    gold += ((calm ? 0 : 1) - gold) * Math.min(1, dt * 4); // the first view is calm: the gold comes when you start
    for (const o of [S.coins, S.gems]) if (o) for (let i = 0; i < o.list.length; i++) { // what you take jumps up and is gone
      const k = o.list[i]; if (k.got && o.gone[i] >= 1) { if (o.gone[i] < 2) { o.gone[i] = 2; o.P.set(i, matrix(k.x, k.y - 60, k.z, 0, 0.0001)); } continue; } if (!k.got) o.gone[i] = 0; if (Math.abs(k.z - now.z) > 80 || Math.abs(k.x - now.x) > 90) continue;
      if (k.got) o.gone[i] = Math.min(1, o.gone[i] + dt * 3.2); const g = o.gone[i], e = camera.position, near = Math.min(1, Math.max(0, (Math.sqrt((k.x - e.x) ** 2 + (k.y - e.y) ** 2 + (k.z - e.z) ** 2) - eye) / 2)); o.P.set(i, matrix(k.x, k.y + Math.sin(real * 2.2 + i * 0.7) * 0.07 + g * 1.5, k.z, real * (2.1 + g * 22) + i * 0.45, Math.max(0.0001, gold * near * (1 - g * g))));
    }
    if (S.lamps) { let lit = C.lanterns.length > ON; /* more than it can say: always */ for (let i = 0; i < C.lanterns.length; i++) { const l = C.lanterns[i]; const b = burns(l); if (S.lamps.lit && S.lamps.lit[i] !== b) light(i); if (i < ON) lampOn[i] += ((b ? 1 : 0) - lampOn[i]) * Math.min(1, dt * (b ? 3.5 : 20)); if (lampOn[i] > 0.003) lit = true; } if (S.lamps.halo) S.lamps.halo.visible = lit; /* no lamp burns: nothing to draw */ }
    if (S.disc && S.gongT < 12) { S.gongT += dt; const g = S.gong; S.disc.set(0, matrix(g.x, g.y + (PIECES.gong_disc?.at?.[1] ?? 2.95) * g.s, g.z, g.yaw, g.s, undefined, undefined, Math.sin(S.gongT * 8) * Math.exp(-S.gongT * 0.7) * 0.34)); }
    fall(Math.min(dt, 0.05)); nature.update?.(real, dt, now); fx.update(dt, camera);
  }
  const time = (sky, atOnce) => look.time?.(sky, atOnce), press = (x, y, z, r) => look.press?.(x, y, z, r), light_ = (name, share) => look.tint?.(name, share);
  function rest(i, on, dt) { bellOn[i] += ((on ? 1 : 0) - bellOn[i]) * Math.min(1, dt * 3); }

  // ------------------------------------------------------------ the size, and the drawing
  let W0 = 0, H0 = 0, D0 = 0, sharp = 1, stale = true;
  const sized = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { stale = true; }) : null; sized?.observe(canvas); // SPEED: asking how large it is makes the phone lay out the whole page again, so only when it changed
  function resize(force = false) {
    if (sized && !force && !stale && (window.devicePixelRatio || 1) === D0) return; stale = false;
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, dpr = window.devicePixelRatio || 1;
    if (!force && w === W0 && h === H0 && dpr === D0) return;
    W0 = w; H0 = h; D0 = dpr; camera.aspect = w / h;
    look.resize(w, h, renderRatio(name, w, h, dpr, sharp));
    camera.updateProjectionMatrix(); haloMat.uniforms.px.value = renderer.getDrawingBufferSize(size).y;
  }
  // In a fight small things further on throw no shadow: a reed, a flag, a pot. Every one of them is a drawing of its own, and you look at the animal.
  // SPEED: and what is only a speck in the picture (a flag at another home) is not drawn at all. By its layer, so whoever owns it may go on showing and hiding it.
  const spared = new Set(), specks = new Map(), packs = []; let spareT = 0; const SPECK = .010;
  function plainer(on) {
    for (const o of spared) o.castShadow = true; spared.clear(); for (const [o, m] of specks) o.layers.mask = m; specks.clear(); packs.length = 0; if (!on) return;
    scene.traverse(o => {
      if (o.isInstancedMesh && name !== 'high' && !o.frustumCulled && o.instanceMatrix.count <= 64 && !o.material.isShaderMaterial && !Array.isArray(o.material) && o.layers.mask) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); specks.set(o, o.layers.mask); packs.push(o); }
      if (o.isInstancedMesh && o.castShadow && name !== 'high' && o.count && o.count <= 400 && !o.morphTexture) { // many of one thing: only when all of them are far off
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const a = o.instanceMatrix.array, m = o.matrixWorld.elements, R = o.geometry.boundingSphere.radius + 11;
        for (let i = 0; i < o.count; i++) { const k = i * 16, x = a[k + 12], y = a[k + 13], z = a[k + 14]; if (Math.hypot(m[0] * x + m[4] * y + m[8] * z + m[12] - now.x, m[2] * x + m[6] * y + m[10] * z + m[14] - now.z) < R * Math.max(1, Math.hypot(a[k], a[k + 1], a[k + 2]))) return; }
        o.castShadow = false; spared.add(o); return;
      }
      if (!o.isMesh || !o.geometry || o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh || !o.frustumCulled || !o.geometry.attributes.position) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const b = o.geometry.boundingSphere, r = b.radius * o.matrixWorld.getMaxScaleOnAxis(); V.copy(b.center).applyMatrix4(o.matrixWorld); const d = Math.hypot(V.x - now.x, V.z - now.z);
      if (o.userData.line && name !== 'high' && d - r > 9 && o.layers.mask) { specks.set(o, o.layers.mask); o.layers.mask = 0; return; } // LIGHT: the dark edge of a thing further on is thinner than a dot, and costs as much as the thing
      if (o.castShadow && (r < 1.5 && d > 8 || name !== 'high' && d - r > 11)) { o.castShadow = false; spared.add(o); }
      if (name !== 'high' && d > 24 && r < SPECK * d && o.layers.mask) { specks.set(o, o.layers.mask); o.layers.mask = 0; } });
  }
  // A chest in eleven drawings is drawn wherever you look, for three.js does not know where it is: in a fight only when it is in the picture.
  function unpack() {
    for (const o of packs) { let on = o.castShadow || !o.geometry.boundingSphere;
      if (!on && o.visible) { const a = o.instanceMatrix.array, m = o.matrixWorld.elements, R = o.geometry.boundingSphere, far = (R.radius + R.center.length()) * 1.2 + .3;
        for (let i = 0; i < o.count && !on; i++) { const k = i * 16, x = a[k + 12], y = a[k + 13], z = a[k + 14]; on = seen(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], far * Math.max(Math.hypot(a[k], a[k + 1], a[k + 2]), Math.hypot(a[k + 4], a[k + 5], a[k + 6]))); } }
      o.layers.mask = on ? specks.get(o) : 0; }
  }
  // what you do not see is not drawn (unseen.js): fetched a moment after you begin to play, and if it does not come everything is drawn as ever
  let unseen = null, asks = false, over = false; const fetchUnseen = () => { asks = true; setTimeout(() => import('./echo/unseen.js').then(m => { if (!over) unseen = m.createUnseen(renderer, { on: () => playing && !CULL.every, dots: () => (name === 'high' ? .5 : name === 'medium' ? 1.3 : 2.6 + 1.6 * (reach?.thrift || 0)), ask: () => thinner, heavy: () => name === 'low' && reach?.thrift > .5, rooms: () => (name === 'high' ? .5 : name === 'medium' ? 1.3 : 2.6), sun: () => (name === 'high' ? null : look.U.sunDir.value) }); }).catch(() => {}), 1200); };
  function render(dt) { look.follow(now.x, now.y, now.z); if (brawl > .5 && (spareT -= dt) < 0) { spareT = 1; plainer(true); } cull(dt); if (packs.length) unpack(); if (reach && name === 'low') { const i = renderer.info.render; if (playing) nature.reach = reach.step(dt, { calls: i.calls, triangles: i.triangles, on: brawl < .1 && !great }); } else if (reach?.k) { reach.clear(); nature.reach = 0; } if (playing && !asks) fetchUnseen(); const calm = playing && brawl < .5; /* near a pack it is .45, and there it is fullest: only a real fight stops this work */ gather?.step(dt, calm); if (calm) thinner?.step(nature.fields, .8, H); if (quiet) quiet.always = name === 'low' && playing; quiet?.step(dt, playing && name !== 'high' && brawl > .5 ? great ? 2 : 1 : 0, now, great); unseen?.begin(camera, H0, brawl < .5, look.film); try { look.render(dt); } finally { unseen?.end(); } }
  const HEAVY = 1280; let gather = null, quiet = null, great = null, thinner = null; // SPEED: thinner: simpler forms of the ground far away · HEAVY: on a small phone so many triangles weigh as much as one drawing (118 thousand is the goal of a great spell, 130 the limit) · gather: loose pieces of one paint in one stroke · quiet: the far scenery rests while you fight. They come right after the first picture, which needs neither
  let beside = null; setTimeout(() => { import('./echo/trunks.js').then(m => { if (!over) (trunks = m.createTrunks(trunk)).plant(C); }).catch(() => {}); import('./echo/reach.js').then(m => { if (over) return; reach = m.createReach(); reach.ease(sharp); far_ = m.far; beside = m.beside; }).catch(() => {}); import('./echo/thin.js').then(m => { if (!over) { thinner = m.createThinner(); look.thrift = () => name === 'low' && reach?.thrift || 0; look.ask = thinner.ask; look.thinner = thinner; } }).catch(() => {}); import('./echo/gather.js').then(m => { if (!over) gather = m.createGather({ past, scene, renderer, camera, dress, kin: look.kin, mixed: look.mixed, most: look.MIX, waiting: o => look.isWaiting(o), shades: () => look.sun.castShadow, ask: () => thinner, dot: () => name === 'high' ? 0 : CULL.dot || 0 }); }).catch(() => {}); import('./echo/quiet.js').then(m => { if (!over) quiet = m.createQuiet({ scene, camera, nature, seen, calls: () => { const n = renderer.info.render; return name === 'low' ? Math.max(n.calls, n.triangles / HEAVY) : n.calls; } }); }).catch(() => {}); }, 400);
  // great: a great spell is on its way: whose bodies stay (a Set)

  resize(true);
  return {
    renderer, scene, camera, cam, get beside() { return beside; }, get unseen() { return unseen; }, get landed() { return landed; }, get reach() { return reach?.k || 0; }, set reach(v) { if (reach) reach.hold = v; }, /* for measuring: 0..1, null: by itself */ look, nature, pieces, people, fx, missing, build, clear, load, warm, update, rest, shadow, resize, render, dissolve, opens, thin, veiled, lampsOf, get lair() { return lair; }, get veil() { return veil; }, set veil(v) { veil = v; }, set hush(v) { land = v; calls = Math.max(land, duel); hush = nature.hush = Math.max(calls, brawl); }, set duelHush(v) { duel = v; calls = Math.max(land, duel); hush = nature.hush = Math.max(calls, brawl); }, set brawl(v) { if (v === brawl) return; brawl = v; hush = nature.hush = Math.max(calls, brawl); if (v < .3 && (spared.size || specks.size)) plainer(false); }, /* hush: what the land itself asks, every picture; duelHush: a fight turn by turn; brawl: a fight in the open. The strongest counts, so one never undoes the other */ time, press, light: light_,
    smash, get course() { return C; }, get parts() { return S; }, get herds() { return H; }, set playing(v) { playing = v; }, set still(v) { still = v; }, set great(v) { great = v; }, get quiet() { return quiet; }, get gather() { return gather; }, get thinner() { return thinner; }, set calm(v) { calm = v; }, get playing() { return playing; }, get tier() { return name; }, get tall() { return H0; }, /* how tall the picture is on the page: ask this and not the canvas, which lays out the whole page again */
    setTier(t) { if (!Q[t] || t === name) return false; name = t; T = Q[t]; look.setTier(t); fx.tier?.(t); resize(true); return true; },
    sharpness(v) { if (v === sharp) return; if (v < sharp) reach?.strain(v); else reach?.ease(v); sharp = v; resize(true); },
    ring() { if (S) S.gongT = 0; },
    // what several lands share (the umbrella in your hand) keeps a listener of this renderer, and with it this whole land: here it is let go, the next land loads it anew
    dispose() { over = true; sized?.disconnect(); unseen?.dispose(); thinner?.dispose(); scene.traverse(o => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) m?.dispose?.(); }); clear(); people.clear(); fx.dispose(); nature.dispose?.(); pieces.dispose?.(); for (const m of [...own, ...holes.values(), ...loose.values()]) m.dispose(); for (const b of blobs) b.m.geometry.dispose(); look.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
