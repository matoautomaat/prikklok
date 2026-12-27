// CHEN'S GARDEN from outside: the long glass front under the slate roof, the green letters, the tower sign with the two machines, the
// stone elephants, the car park. Shapes: art/sky/resto_house.py (assets/resto_house.pack and .webp); places: places/resto_front.js.
//
//   const h = createRestoHouse({ w, look, at })     it is empty at first; h.ready = the shapes are there
//   h.group                 metres of the site, stands at `at` by itself
//   h.update(dt, cam, night)   night 0..1: signs, machines and wall lamps shine
//   h.inside(k)             0..1 how far you are indoors: roofs and letters go away, walls and car park stay
//   h.rooms(on)             true = the real rooms are drawn: then the painted ones behind the glass are not
//   h.lights                places for look.lamps: { x, y, z, power } in metres of the site
//   h.fades                 boxes round one loose thing each (lamp post, sign, elephant): echo/fade.js lets them fade as a whole
//   h.near(x, z, lx, lz)    you and the lens in metres of the site: what cannot be seen from there is not drawn (update does it by itself). The doors always stand open
//   const f = createRestoFar({ w, look, at })       house and garden from far away: f.group, f.ready, f.update(dt, cam, night), f.dispose()
// One mesh holds everything solid. Its triangles stand in the order rooms, top, shell, high, yard: what must not be seen is simply not drawn.
// Behind them lie the boxes that throw the shadow (cast, castroof): they are only drawn into the shadow picture.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { LAMPS, SOLIDS, POLE, POLE2, LANTERN } from '../places/resto_front.js';
import { SIGNS } from '../places/resto_yard.js';
import { DOORS } from '../places/resto_plan.js';
import { picture, once, sheet, squeeze } from '../fetch.js';
import { breather } from './crowd_pack.js';
export { SOLIDS };

const LIGHTS = [{ x: SIGNS.machines[0], y: 1.5, z: SIGNS.machines[1] - 1.6, power: 1 }, { x: SIGNS.tower[0], y: 2.8, z: SIGNS.tower[1] - 1.4, power: 0.8 }, ...LAMPS.filter((_, i) => i % 2 === 0).map(([x, y, z]) => ({ x: x + 0.4, y, z, power: 0.7 }))];

const FADES = [[...POLE, 0.35, 0.45, 0, 9], [...POLE2, 0.35, 0.45, 0, 8], [...LANTERN, 0.5, 0.5, 0, 1.95], [SIGNS.tower[0], SIGNS.tower[1], 1.9, 0.5, 0, 5.4], [SIGNS.old[0], SIGNS.old[1], 1.2, 0.5, 0, 5.5], ...SIGNS.boards.map(b => [b[0], b[1], 1.1, 0.2, 0, 1.6]),
  [DOORS.street[0] - 0.805, DOORS.street[3] - 0.06, 0.76, 0.09, 0.1, 2.75, true], [DOORS.garden[0] + 0.06, DOORS.garden[1] - 0.58, 0.09, 0.53, 0.1, 2.75, true]].map(([x, z, hx, hz, y0, y1, thin]) => ({ x, z, hx, hz, yaw: 0, y0, y1, thin })); // the last two: the open leaves of the front door and of the terrace door

// the shapes of a pack: places back in metres, the picture's U as often round as it was painted, colours as light
async function shapes(name) {
  const g = await import('../look.js').then(m => m.loadPack(name)), out = {}; let info = null; g.scene.traverse(o => { if (o.userData?.scale) info = o.userData; });
  const meshes = [], breath = breather(); g.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
  for (const o of meshes) { await breath(); const s = o.geometry.attributes, n = s.position.count, k = info.scale / 8192, b = new THREE.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { if (i % 1000 === 999) await breath(); P[i * 3] = s.position.getX(i) * k; P[i * 3 + 1] = s.position.getY(i) * k; P[i * 3 + 2] = s.position.getZ(i) * k; C[i * 3] = s.color.getX(i) ** 2.2; C[i * 3 + 1] = s.color.getY(i) ** 2.2; C[i * 3 + 2] = s.color.getZ(i) ** 2.2; }
    if (info.uk) { const U = new Float32Array(n * 2); for (let i = 0; i < n; i++) { U[i * 2] = s.uv.getX(i) * info.uk; U[i * 2 + 1] = s.uv.getY(i); } b.setAttribute('uv', new THREE.BufferAttribute(U, 2)); }
    b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', s.normal); b.setAttribute('color', new THREE.BufferAttribute(C, 3)); b.setIndex(o.geometry.index); b.computeBoundingSphere(); b.name = o.name; out[o.name] = b; }
  return { g: out, info };
}
async function paint(look) { const s = sheet(new URL('../assets/resto_house.webp', import.meta.url).href, look.tier, look.lean), t = new THREE.Texture(squeeze(await picture(s.url), s.most)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.anisotropy = look.tier === 'low' ? 2 : 6; once(t).needsUpdate = true; return t; }
const dusk = (night, by, most) => by + most * Math.max(0, Math.min(1, night)); // what shines at night

export function createRestoHouse({ w, look, at }) {
  const group = new THREE.Group(), O = {}, own = [], me = look.U.me.value; let gone = false, map = null, order = null, knots = 0, cars = 0, real = false, k = 0, lit = null, yard = true, far = true; group.name = 'resto:house'; group.position.set(at.x, at.y, at.z); group.rotation.y = at.yaw;
  const add = (name, g, m, shade, got = true) => { const o = O[name] = new THREE.Mesh(g, m); o.name = 'house:' + name; o.castShadow = shade; o.receiveShadow = got; o.matrixAutoUpdate = false; group.add(o); return o; };
  const ready = Promise.all([shapes('resto_house'), paint(look)]).then(([q, t]) => {
    map = t; order = q.info.order; knots = q.info.knots; cars = q.info.cars; if (gone) { map.dispose(); for (const n in q.g) q.g[n].dispose(); return; }
    const mine = (o, bare) => { const m = look.toon(o).clone(); if (!bare) m.map = map; own.push(m); return m; }; // our own copies: they go when the house goes
    const b = add('body', q.g.body, mine({ kind: 'stone', vertexColors: true, gloss: 1.2 }), true), all = () => order.rooms + order.top + order.shell + order.high + order.yard; add('shiny', q.g.shiny, mine({ kind: 'roof', vertexColors: true, gloss: 1.7 }), false);
    { const g = q.g.body, l = [order.rooms, order.top, order.shell, order.high, order.yard, order.cast, order.castroof], rest = g.index.count - l.reduce((a, b) => a + b, 0); if (rest >= 0) g.userData.sections = rest ? [...l, rest] : l; } // the pieces of its list, for lighter.js
    for (const [g, n] of [[q.g.shiny, cars], [q.g.leaves, knots]]) if (n > 0 && n < g.index.count) g.userData.sections = [n, g.index.count - n];
    b.onBeforeShadow = () => b.geometry.setDrawRange(all(), order.cast + (k > 0.5 ? 0 : order.castroof)); b.onAfterShadow = see;
    lit = mine({ kind: 'plain', vertexColors: true, glow: 0.12 }); add('lit', q.g.lit, lit, false);
    add('leaves', q.g.leaves, mine({ kind: 'leaf', vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.42 }), false);
    const pane = mine({ kind: 'roof', vertexColors: true, transparent: true, opacity: 0.20, side: THREE.DoubleSide, gloss: 2 }, true); pane.depthWrite = false; pane.userData.whole = true; add('glass', q.g.glass, pane, false, false).renderOrder = 3; see();
  });
  // which triangles are drawn: outside everything, with real rooms without the painted ones, indoors without the roofs; behind the house nothing of the car park
  function see() { if (!O.body) return; const a = k > 0.5 ? order.rooms + order.top : real ? order.rooms : 0; O.body.geometry.setDrawRange(a, order.rooms + order.top + order.shell + order.high + (yard ? order.yard : 0) - a); O.leaves.geometry.setDrawRange(k > 0.5 ? knots : 0, Infinity); O.leaves.visible = yard || k <= 0.5; O.shiny.visible = yard || far; O.shiny.geometry.setDrawRange(yard ? 0 : cars, Infinity); }
  return {
    group, ready, solids: SOLIDS, lights: LIGHTS, fades: FADES,
    inside(v) { v = +v || 0; if (v > 0.5 !== k > 0.5) { k = v; see(); } else k = v; },
    rooms(on) { if (!!on !== real) { real = !!on; see(); } },
    // terrace and lawn: house and bar stand before the car park. Far west on the lawn you see round the house to the cars at the beech hedge
    near(x, z, lx = x, lz = z) { const y = !(lx < -6.5 && x < -6.5 && lz > 14 && z > 13 || lx < -19 && lz > 3 && x < -17), f = !(lz > 3 && lx > -38); if (y !== yard || f !== far) { yard = y; far = f; see(); } },
    update(dt, cam, night = 0) { const e = cam?.position || me, c = Math.cos(at.yaw), s = Math.sin(at.yaw), f = p => [(p.x - at.x) * c - (p.z - at.z) * s, (p.x - at.x) * s + (p.z - at.z) * c]; this.near(...f(me), ...f(e)); if (lit) lit.glow = dusk(night, 0.12, 0.85); },
    dispose() { gone = true; group.removeFromParent(); for (const n in O) O[n].geometry.dispose(); for (const m of own) m.dispose(); map?.dispose(); },
  };
}

// house and garden from far away: two small meshes, colours only (assets/resto_far.pack, 26 kB). You decide when it is seen: far.group.visible
export function createRestoFar({ w, look, at }) {
  const group = new THREE.Group(), own = []; let gone = false, glow = null; group.name = 'resto:far'; group.position.set(at.x, at.y, at.z); group.rotation.y = at.yaw;
  const ready = shapes('resto_far').then(({ g }) => {
    own.push(g.far, g.glow); if (gone) { for (const o of own) o.dispose(); return; }
    const m = look.toon({ kind: 'plain', vertexColors: true }).clone(); glow = look.toon({ kind: 'plain', vertexColors: true, glow: 0.05 }).clone(); own.push(m, glow);
    for (const [n, q] of [['far', m], ['glow', glow]]) { const o = new THREE.Mesh(g[n], q); o.name = 'far:' + n; o.matrixAutoUpdate = false; group.add(o); }
  });
  return { group, ready, update(dt, cam, night = 0) { if (glow) glow.glow = dusk(night, 0.05, 0.9); }, dispose() { gone = true; group.removeFromParent(); for (const o of own) o.dispose(); } };
}
