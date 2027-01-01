// WOLKENTUIN, the lands: the lion turtle of Bellwater as an old stone guardian lion. Only that land has this look; all others keep turtles.js + turtle_body.js.
// It has files of its own (assets/stone_*, art/sky/stone/), names in its packs begin with ls_ and sb_. Fetched only on Bellwater, when you open the map of the ferry, or when you stand before the sign of Bellwater on a quay.
//   const T = await createStoneTurtles({ look, pieces })
//   T.near({ x, y, z, size, yaw }, jetty, key)   the one you are on: an old shell with what grows on it, and the living animal in it (turtle_body.js)
//   T.far('castle')                  a light one with its land on its back, that swims too
// Each gives { group, update(dt, t, eye), dispose }. The pack holds a turtle at 1/8 of its size.
import { coated, clothe } from './turtle_looks.js';
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { picture, once, sheet } from '../fetch.js';
import { createBodies } from './stone_body.js';
import { SECONDS } from './stone_swim.js';
import { CALL } from './turtle_voice.js';
import { flock } from './turtle_birds.js';
import { BARE, dome, fringe, quarters, wood } from './turtle_forest.js';
import { BANK, leafy, tufts } from './stone_leaves.js';

const S = 8, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LOW = 1; // how far the clouds go down round the one you are on (look.js sink)
const here = p => new URL(p, import.meta.url).href;

export async function createStoneTurtles({ look, pieces, kin = [] }) {
  const tier = look.tier?.name || look.tier || 'medium', pic = async (f, times = 4, color = true) => { const s = sheet(here(`../assets/${f}.webp`), tier, look.lean), t = new THREE.Texture(await picture(s.url).catch(() => picture(here(`../assets/${f}.webp`)))); if (color) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; if (times > 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(times, times); } t.anisotropy = tier === 'low' ? 1 : tier === 'high' ? 8 : 4; once(t).needsUpdate = true; return t; };
  // All meshes below supply their own shell or skin material. Loading a
  // second shell sheet in pieces.add would decode the same texture twice.
  const rich = tier === 'high', [shell, skin, scute, bump] = await Promise.all([pic('turtle'), pic('turtle_skin'), pic('stone_scute', 1), rich ? pic('stone_scute_n', 1, false) : null, pieces.add('stone_turtle', {}, false), pieces.add('stone_shellnear', {}, false)]), all = [];
  const M = {
    shell: look.toon({ kind: 'stone', map: shell, vertexColors: true }), skin: look.toon({ kind: 'stone', map: skin, vertexColors: true, rim: 1.2, glow: 0.06 }), eye: look.toon({ kind: 'metal', vertexColors: true, gloss: 0.5, glow: 0.12 }), glow: look.toon({ kind: 'cloth', vertexColors: true, glow: 0.9, rim: 0.3 }),
    scute: look.toon({ kind: 'stone', map: scute, vertexColors: true, rim: 1.1 }),
    paper: look.toon({ kind: 'stone', vertexColors: true, glow: 0.3 }), mist: look.toon({ kind: 'cloth', vertexColors: true, glow: 0.2, transparent: true, opacity: 0.55 }),
  };
  if (M.scute.sk) M.scute.sk.u.skQ.value.x = 0.22;
  if (tier !== 'low') { const m = M.scute, f = m.onBeforeCompile, q = m.customProgramCacheKey, fine = { value: shell }; m.onBeforeCompile = function (s, r) { f.call(this, s, r); s.uniforms.uFine = fine; s.fragmentShader = 'uniform sampler2D uFine;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ vec2 fu = vMapUv * vec2(15.0, 10.5); vec3 fc = texture2D(uFine, fu).rgb, fd = texture2D(uFine, fu.yx * 3.1).rgb; float fg = dot(fc, vec3(0.45)) + 0.6 * dot(fd, vec3(0.45)); diffuseColor.rgb *= clamp(1.0 + (fg - 1.31) * 0.5, 0.75, 1.2); }'); }; m.customProgramCacheKey = function () { return q.call(this) + '|fine'; }; } // close by, the grain of old horn
  leafy(THREE, M.scute); if (bump) M.scute.normalMap = bump;
  // haze of their own (near, far, and the heights where the clouds begin and end): far ones are seen from every land, and the one you are on keeps its paws and chin above the clouds
  // own: the clouds rise round its belly, however high it flies: what is so large goes down into the mist
  const beat = { value: 0 }, VINE = `#include <begin_vertex>
{ float hang = max(0.0, -transformed.y * ${S}.0 - 8.0); if (hang > 0.0) { float vp = uBeat - hang * 0.07 + transformed.x * 0.5 + transformed.z * 0.3; transformed.x -= hang * (0.05 + 0.05 * sin(vp)) / ${S}.0; transformed.z += hang * 0.035 * sin(vp * 0.5 + 1.0) / ${S}.0; } }`; // what hangs from the rim follows her stroke
  const hazes = new Map(), haze = (m, v) => { const k = m.uuid + v.id; if (!hazes.has(k)) { const c = m.clone(), f = m.onBeforeCompile; if (m.normalMap) c.normalMap = m.normalMap; c.onBeforeCompile = (s, r) => { f.call(c, s, r); s.uniforms.skFogN = v.value; if (v.hang) { s.uniforms.uBeat = beat; s.vertexShader = 'uniform float uBeat;\n' + s.vertexShader.replace('#include <begin_vertex>', VINE); } if (v.coat) clothe(s, v.coat); if (v.bank) s.fragmentShader = s.fragmentShader.replace('/* BANK */', BANK); if (v.own) { s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vSea;\nvoid main() {\n  vSea = modelMatrix[3].y;'); s.fragmentShader = 'varying float vSea;\n' + s.fragmentShader.replace('skFog( col, skW )', 'skFog( col, skW - vec3( 0.0, vSea, 0.0 ) )'); } }; const q = m.customProgramCacheKey; c.customProgramCacheKey = () => q.call(m) + 'far' + (v.own ? 'own' : '') + (v.coat ? 'coat' : '') + (v.hang ? 'hang' : '') + (v.bank ? 'bank' : ''); // the same words, the same program: only the numbers differ from land to land
    hazes.set(k, c); } return hazes.get(k); }, deep = { id: 'near', value: { value: new THREE.Vector4(60, 900, -38, -84) } };
  const B = await createBodies({ look, pieces, haze }); if (B.hair) { M.leaf = look.toon({ kind: 'leaf', map: B.hair.map, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide }); } else M.leaf = M.skin; const worn = (k, key, v = deep) => haze(M[k] || M.scute, coated(v, key));
  const make = (name, k = 1, { line = 0, shadow = false, key = '', v = deep } = {}) => { const g = new THREE.Group(); g.name = name.replace('ls_', 'lt_'); for (const p of pieces.parts(name)) { const m = new THREE.Mesh(p.geometry, /^ls_(shell|growth)/.test(name) ? worn(p.name, key, /growth/.test(name) ? { ...v, id: v.id + 'hang', hang: true } : v) : M[p.name] || M.skin); m.name = p.name; m.castShadow = shadow; m.receiveShadow = shadow; if (line && p.name !== 'eye' && p.name !== 'glow') look.outline(m, line); g.add(m); } g.scale.setScalar(k); return g; };
  // now and then the one that carries you calls, its mouth goes open, and a while later another one far away answers. voice: turtle_voice.js, set by travel.js; without it only the mouth moves
  const between = ([a, b]) => a + Math.random() * (b - a); let voice = null, next = between(CALL.first), answer = 0;
  function calls(dt) { const o = all.find(q => q.open); if (!o) return; if ((next -= dt) < 0) { next = between(CALL.every); answer = between(CALL.answer); o.open(CALL.long); voice?.call({ size: o.size || 1 }); } if (answer > 0 && (answer -= dt) <= 0) { const l = [...all, ...kin].filter(q => q.live && q.group.visible); if (l.length) { l[Math.floor(Math.random() * l.length)].live.open(CALL.long * 0.9); voice?.call({ far: true }); } } }
  const add = o => { all.push(o); const d = o.dispose; o.dispose = () => { d?.(); o.group.removeFromParent(); const i = all.indexOf(o); if (i >= 0) all.splice(i, 1); }; return o; };

  // the green bank round the lawn: as high as your waist, so you look out over it and see that you fly (it stood there like a wall of 2 to 4 m), and its foot a step further off: you stood in it to the knees.
  // As solid as it looks: after a change here run tests/sky/tools/rim.cjs bellwater, and node tests/echo/copy.mjs for the service
  const WAIST = 1.15;
  function outward(g, size = 1, by = 0.85) { // size: how large the land is. As high as your waist under a great land too: you do not grow with it
    const W = WAIST / size, c = g.clone(), P = c.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) * S, y = P.getY(i) * S, z = P.getZ(i) * S; if (y < -0.75) continue; if (y > 0) P.setY(i, W * (1 - Math.exp(-y / W)) / S); const a = Math.atan2(z / 55, x / 75), nx = Math.cos(a) / 75, nz = Math.sin(a) / 55, u = Math.hypot(nx, nz), d = ((x - 75 * Math.cos(a)) * nx + (z - 55 * Math.sin(a)) * nz) / u, k = by * clamp((6 - d) / 4, 0, 1); P.setX(i, (x + nx / u * k) / S); P.setZ(i, (z + nz / u * k) / S); } return c;
  }
  // what grew on the bank goes down with it, each thing in one piece: by how high the bank was drawn there (crest, for every 3 degrees)
  let crest = null;
  function settle(g, size = 1) { const W = WAIST / size;
    if (!crest) { const l = new Float32Array(120); for (const p of pieces.parts('ls_shell')) { const P = p.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i) * S, k = Math.floor((Math.atan2(P.getZ(i) / 55, P.getX(i) / 75) / Math.PI / 2 + 1) * 120) % 120; l[k] = Math.max(l[k], y); } } crest = l.map((_, k) => { let s = 0; for (let j = -3; j <= 3; j++) s += l[(k + j + 120) % 120]; return s / 7; }); }
    const P = g.attributes.position; for (const r of bits(g)) { if (r.y * S < -3) continue; const k = (Math.atan2(r.z / 55, r.x / 75) / Math.PI / 2 + 1) * 120 % 120, h = mix(crest[Math.floor(k)], crest[(Math.floor(k) + 1) % 120], k % 1) * 0.85, d = h > 0 ? (h - W * (1 - Math.exp(-h / W))) / S : 0; for (const i of r.all) P.setY(i, P.getY(i) - d); }
  }
  // the loose pieces of a shape: { x, z: its middle, y: its foot, all: its points }, in the measures of the shape
  function bits(g) {
    const P = g.attributes.position, I = g.index.array, at = new Map(), root = r => { while (r.p) r = r.p; return r; }, of = Array.from({ length: P.count }, (_, i) => { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 2000)).join(); let r = at.get(k); if (!r) at.set(k, r = { p: null, x: 0, z: 0, y: 1e9, top: -1e9, all: [] }); return r; });
    for (let i = 0; i < I.length; i += 3) { const a = root(of[I[i]]); for (const j of [1, 2]) { const b = root(of[I[i + j]]); if (b !== a) b.p = a; } } for (let i = 0; i < P.count; i++) { const r = root(of[i]), y = P.getY(i); r.x += P.getX(i); r.z += P.getZ(i); r.y = Math.min(r.y, y); r.top = Math.max(r.top, y); r.all.push(i); }
    const l = [...new Set(of.map(root))]; for (const r of l) { r.x /= r.all.length; r.z /= r.all.length; } return l;
  }
  // the round bushes that are part of the bank: as crowns of which only the tufts are drawn
  function bushes(l, many) {
    const out = []; for (const g of l) { const P = g.attributes.position; for (const r of bits(g)) { if (r.all.length > 200 || r.top * S < -5 || r.top - r.y < 0.05) continue; let w = 0; for (const i of r.all) w = Math.max(w, Math.hypot(P.getX(i) - r.x, P.getZ(i) - r.z) * S); if (w < 1.2 || w > 7) continue; const s = w * 0.84; out.push({ x: r.x * S, y: r.top * S - 0.74 * s, z: r.z * S, s, c: [0.62, 0.8, 0.6], a: r.x * 57 % 6.28, h: 1, top: r.top }); } } return out.sort((a, b) => b.top - a.top).slice(0, many);
  }
  // a harbour in the rim: where the quay is, the old shell is worn down, so the ship lies free. at: [x, z, which way out, how wide to each side] in metres of the shell
  function notch(g, [jx, jz, a, wide = 6.4]) {
    const c = g.clone(), P = c.attributes.position, N = c.attributes.normal, sx = Math.sin(a), sz = Math.cos(a);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i) * S - jx, y = P.getY(i) * S, z = P.getZ(i) * S - jz, d = x * sx + z * sz, q = (x * sz - z * sx) / wide, w = Math.exp(-(q ** 4)); if (d < -14 || y < -12.4 || w < 0.02) continue; const low = Math.min(y, -1.5 - 0.42 * Math.max(0, d)); P.setY(i, mix(y, low, w) / S); if (y > low) N.setXYZ(i, mix(N.getX(i), sx * 0.3, w * 0.8), mix(N.getY(i), 0.95, w * 0.8), mix(N.getZ(i), sz * 0.3, w * 0.8)); }
    return c;
  }
  // what has grown on the rim: rocks, small trees, roots. Not where the boat lies, and on the fair not on the side of the rides
  function grown(g, cut, clear) {
    const P = g.attributes.position, I = g.index.array, l = [], sx = cut ? Math.sin(cut[2]) : 0, sz = cut ? Math.cos(cut[2]) : 0; const free = i => { const x = P.getX(i) * S, z = P.getZ(i) * S; if (clear && z > 14) return false; if (!cut) return true; const dx = x - cut[0], dz = z - cut[1]; return Math.abs(dx * sz - dz * sx) > 17 || dx * sx + dz * sz < -20; };
    for (let i = 0; i < I.length; i += 3) if (free(I[i]) && free(I[i + 1]) && free(I[i + 2])) l.push(I[i], I[i + 1], I[i + 2]); const c = g.clone(); c.setIndex(l); return c;
  }
  // dock: the berth of the ship ({ x, z, yaw, wide }). key: which land it carries (for what may grow where)
  function near({ x = 0, y = 0, z = 0, size = 1, yaw = 0 } = {}, dock = null, key = '') {
    key ||= '';
    const group = new THREE.Group(); group.name = 'turtle'; group.userData.stone = true; group.position.set(x, y, z); group.rotation.y = yaw; group.scale.setScalar(size); const back = make('ls_shell', S, { key }), foot = back.children.map(m => { m.material = worn(m.name, key, { ...deep, id: 'bank', bank: true }); return m.geometry = outward(m.geometry, size); }), cut = dock && (() => { const dx = (dock.x - x) / size, dz = (dock.z - z) / size, c = Math.cos(yaw), q = Math.sin(yaw); return [dx * c - dz * q, dx * q + dz * c, dock.yaw - yaw, dock.wide * (size > 1 ? 1.25 / size : 1) /* the ship does not grow with the land */]; })(), own = [...foot]; if (cut) for (const m of back.children) own.push(m.geometry = notch(m.geometry, cut)); group.add(back);
    const moss = tier === 'low' ? null : make('ls_growth', S, { key }); if (moss) { for (const m of moss.children) { own.push(m.geometry = grown(m.geometry, cut, key === 'fair')); settle(m.geometry, size); } group.add(moss); }
    look.sink?.(LOW); // the sea of clouds lies lower, so its face and its legs show; its paws tread on the clouds
    if (key === 'bellwater') { const l = fringe([[0, 0.5], ...(cut ? [[Math.atan2(cut[1] / 55, cut[0] / 75), 0.35]] : [])], tier === 'low' ? 70 : 130), t = tufts(THREE, look, tier === 'low' ? 9 : 13), w = [...quarters(THREE, pieces.parts('ls_crown')[0].geometry, worn('scute', key), l, 'crowns'), ...quarters(THREE, t.geometry, t.material, [...l, ...bushes(back.children.map(m => m.geometry), tier === 'low' ? 90 : 150)], 'tufts')]; group.add(...w); own.push(...w, t); } // low groves on the rim
    const body = B.make({ level: B.level, veil: coated(deep, key), puffs: true, seed: key.length || 3 }), rest = body.meshes.slice(1), birds = tier === 'low' ? null : flock(THREE, look, deep); group.add(body.group); if (birds) group.add(birds.mesh);
    return add({ group, body, head: body.head, legs: body.legs, dispose() { body.dispose(); birds?.dispose(); look.sink?.(0); for (const g of own) g.dispose(); }, look: body.look, get gaze() { return body.gaze; }, close: body.close, open: body.open, get calling() { return body.calling; },
      update(dt, t, me) { body.update(dt, t, me); birds?.update(t); const v = body.head.visible; for (const m of rest) if (m.name !== 'lt_limbs') m.visible = v; } }); // the castle hides the head behind its walls: its hair and eyes go with it
  }
  function far(key, v = null, level = tier === 'high' ? 'm' : 'f') { // level 'm': its whole face, for when the ship passes close by (turtle_pass.js)
    const group = new THREE.Group(), rock = new THREE.Group(), body = make(pieces.parts('ls_far_' + key)?.length ? 'ls_far_' + key : 'ls_far_isles', S); group.name = 'far_' + key; group.add(rock); rock.add(body); if (v) for (const m of body.children) m.material = haze(m.material, v); body.children.forEach(m => { m.frustumCulled = true; }); const ph = key.length * 1.7, live = B.make({ level, veil: coated(v, key), seed: ph, hairy: false }); rock.add(live.group);
    return add({ group, key, body, live, eye: null, dispose() { live.dispose(); }, update(dt, t) { if (!group.visible) return; rock.position.y = 1.6 * Math.sin(t * 0.3 + ph); rock.rotation.z = 0.02 * Math.sin(t * 0.23 + ph); rock.rotation.x = 0.025 * Math.sin(t * 0.19 + ph * 2); live.update(dt, t, this.eye); } });
  }
  // the whole animal with its mountain, for when the ship passes before its face (turtle_pass.js): the near shell, the living body and a real forest
  function whole(key, v) {
    const o = far(key, v, 'm'), rock = o.body.parent, hull = make('ls_hull_' + key, S), rim = make('ls_shell', S, { key, v }), trees = wood(THREE, pieces.parts('ls_crown')[0].geometry, worn('scute', key, v), dome(tier === 'low' ? 46 : 150, BARE[key], tier === 'low' ? 1.65 : 1)); for (const m of hull.children) m.material = haze(m.material, v); rock.remove(o.body); rock.add(hull, rim, trees); const d = o.dispose; o.dispose = () => { trees.dispose(); d(); }; return o;
  }
  setTimeout(() => { if (!all.length) B.warm({ level: 'm', hairy: false }); }, 0); // not on Bellwater itself: then it is for the voyage, and its skin (0.1 s of work) is ready before the ship leaves
  return { near, far, whole, add, haze, M, B, set voice(v) { voice = v; }, call() { next = 0; }, update(dt, t, me) { calls(dt); beat.value = t * Math.PI * 2 / SECONDS; B.wind(t, 0.75 + 0.25 * Math.sin(t * 0.17) + 0.15 * Math.sin(t * 0.61)); const f = look.U?.fogN?.value; if (f) { deep.value.value.x = f.x; deep.value.value.y = f.y; } for (const o of all) o.update(dt, t, me); }, dispose() { for (const o of [...all]) o.dispose(); B.dispose(); shell.dispose(); skin.dispose(); scute.dispose(); bump?.dispose(); for (const m of hazes.values()) m.dispose(); } };
}
