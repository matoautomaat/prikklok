// WOLKENTUIN, the dark mountain: the Horned Gate as you see it, and when it is open. Ground, guards and measures: places/peak_gate.js; the pieces: peak_gate_models.js.
//   createRule(C, { me, beaten, friend, fighting })  R.update(dt)    R.open, R.fallen    no picture in it (tests/sky/horngate.test.mjs)
//   createGate(X, { tell, told, play, beaten, friend, fighting })    G.update(dt, room)    G.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { FORE as YARD, overGulf } from '../places/peak_road.js'; // the old Slag Yard, now the beginning of the road
import { GATE, FLOORS, FENCE, STAKES, LOW, THINGS, WICKET, beside } from '../places/peak_gate.js';
import { loadGate } from './peak_gate_models.js';
const { sin, cos, PI, hypot, max, min, floor, abs } = Math, TAU = PI * 2, some = n => (n = sin(n * 127.1) * 43758.5453, n - floor(n)), ease = k => k * k * (3 - 2 * k);

// ------------------------------------------------------------------ when it is open
// Shut only while its guards stand and nobody has a reason to be inside. Once open it stays open for as long as you are in this land. It opens: when each of the
// three has fallen (within KEEP seconds; one that came back meanwhile does not count), for who stands inside, whichever way he came, for who has beaten the
// warlord before, and when a friend fights him. After that the guards come back, but not at once, and never while you are inside or he fights.
// Whoever of the three has fallen stays away for as long as it counts, also when you went down yourself: the next try meets fewer of them, so nobody is stuck before it (the story of the snow leads through here).
export const KEEP = 600, AWAY = 150;
export const inside = p => { if (overGulf(p.x, p.z) && p.y > -4) return true; /* on the road */ if (p.y > 14 /* the cage hangs at 11.5, and you jump there */ || p.y < -4 || p.x > -52.6 /* the road runs right along the palisade */) return false; const dx = p.x - GATE.x, dz = p.z - GATE.z, f = dx * sin(GATE.yaw) + dz * cos(GATE.yaw); return hypot(p.x - YARD.x, p.z - YARD.z) < YARD.r + .4 && !(p.x > -64.7 && p.z > .1 + (p.x + 61.9) * .407 /* the corner beside the left pier lies in his circle, but on this side of the palisade */) || f < -.7 && f > -9 && hypot(p.x + 55.6, p.z + 1.2) < 4.7; };
export function createRule(C, { me, beaten = () => false, friend = () => false, fighting = () => false }) {
  const home = C.homes.find(h => h.id === 'pk_horngate'), stood = [false, false, false], fell = [-1e9, -1e9, -1e9]; let T = 0, open = false, since = -1e9, why = '', none = 0, met = false; const fought = [null, null, null];
  const go = w => { if (open) return; open = true; why = w; since = T; for (const s of [...C.horn.leaves, C.horn.wicket]) s.gone = true; };
  for (const s of [...C.horn.leaves, C.horn.wicket]) s.gone = false;
  const down = k => !open && T - fell[k] < KEEP; home.closed = o => o && down(o.wild.slot) || open && (T - since < AWAY && why === 'fallen' || inside(me) || fighting() || friend()); // echo/wild.js asks this before one of them comes back
  return {
    get open() { return open; }, get why() { return why; }, get fallen() { return fell.filter(t => T - t < KEEP).length; },
    update(dt) {
      T += dt; if (open) return; const list = C.wilds?.(); if (fighting()) return; let busy = false; if (list) for (const o of list.values()) if (o.inCombat) { busy = true; if (o.home === home) fought[o.wild.slot] = o; } if (busy) return; // never in the middle of a fight: the service plays it again with the gate as it was when it began
      if (list?.size) {
        const now = [false, false, false]; for (const o of list.values()) if (o.home === home && !(o.won && o.lent) && (o.B || !(o.rest > 0) && !down(o.wild.slot)) /* its next life is on the list at once, but still on its way */) now[o.wild.slot] = met = true;
        for (let k = 0; k < 3; k++) { const o = fought[k]; if (!o) continue; fought[k] = null; if (![...list.values()].includes(o)) { fell[k] = T; stood[k] = false; met = true; } } // who was in the fight and is gone has fallen, also when the next six minutes had already put a new one on the list for his place
        for (let k = 0; k < 3; k++) { if (stood[k] && !now[k]) fell[k] = T; stood[k] = now[k]; }
        none = now.some(Boolean) ? 0 : none + dt; if (fell.every((t, k) => T - t < KEEP || !now[k] && none > 0) && met || none > 3) return go('fallen'); // none at all: they fell just before you came into the land
      }
      if (inside(me)) return go('inside');
      if (friend()) return go('friend');
      if (beaten() && hypot(me.x - GATE.x, me.z - GATE.z) < 26) go('beaten');
    },
    free() { for (const s of [...C.horn.leaves, C.horn.wicket]) s.gone = true; delete home.closed; },
  };
}

// ------------------------------------------------------------------ the ground: the same black cinder as in the yard, without its fire; a little of it glows at the edges
function floors() {
  const P = [], C = [], c = new THREE.Color(), CINDER = [0x39343a, 0x433c40, 0x322e34, 0x4a4144, 0x3c3839], quad = (a, b, d, e, col, dim) => { c.set(col).multiplyScalar(dim); for (const q of [a, b, d, a, d, e]) { P.push(...q); C.push(c.r, c.g, c.b); } };
  const covered = (x, z, k) => k < 6 /* the small ones lie on top and close a crack */ && FLOORS.some(([a, b, r], i) => i < k && hypot(x - a, z - b) < r - .2) || k < 6 && hypot(x - YARD.x, z - YARD.z) < YARD.r - .5;
  FLOORS.forEach(([x, z, R], k) => {
    const at = (r, a, y) => [x + sin(a) * r, y, z + cos(a) * r], rows = max(2, Math.round(R / 2.4)), base = .012 + .006 * k; let n0 = 5;
    for (let j = 0; j < rows; j++, n0 += 4) { const r0 = R * j / rows, r1 = R * (j + 1) / rows, last = j === rows - 1, n = min(n0, 28); for (let i = 0; i < n; i++) {
      const g = .05 / max(.8, r1), w = .41 * j + k, a0 = (i + w) * TAU / n + g, a1 = (i + 1 + w) * TAU / n - g, s = some(k * 97 + j * 41 + i), am = (a0 + a1) / 2, rm = (r0 + r1) / 2; if (covered(x + sin(am) * rm, z + cos(am) * rm, k)) continue;
      const y = base + .02 * s, col = CINDER[floor(s * 5)], out = last ? R + .5 * some(i * 3.7 + k) - .2 : r1 - .06, inn = r0 + (r0 ? .06 : 0), m = n < 12 ? 2 : 1;
      for (let q = 0; q < m; q++) { const b0 = a0 + (a1 - a0) * q / m, b1 = a0 + (a1 - a0) * (q + 1) / m; quad(at(inn, b0, y), at(out, b0, y), at(out, b1, y), at(inn, b1, y), col, .9 + .2 * some(i * 7 + q)); if (last) quad(at(out, b0, y), at(out - .3, b0, -1.8), at(out - .3, b1, -1.8), at(out, b1, y), 0x2a2528, 1); }
    } }
    for (let i = 0; i < 24; i++) for (let j = 0; j < 4; j++) { const a = i * TAU / 24, b = (i + 1) * TAU / 24, r0 = (R - .25) * j / 4, r1 = (R - .25) * (j + 1) / 4, m = (r0 + r1) / 2; if (!covered(x + sin((a + b) / 2) * m, z + cos((a + b) / 2) * m, k)) quad(at(r0, a, .007), at(r1, a, .007), at(r1, b, .007), at(r0, b, .007), 0x1c1719, 1); } // what shows between the plates
    const n = 20, u = i => [R - .3, R * .72 + .8 * some(i % n + k), R * .4 + .6 * some(i % n + 9 + k), .3], h = [-1.8, -3.4, -5.8, -.95 * R]; for (let i = 0; i < n; i++) { const a = i * TAU / n, b = (i + 1) * TAU / n, p = u(i), q = u(i + 1); for (let j = 0; j < 3; j++) quad(at(p[j], a, h[j]), at(p[j + 1], a, h[j + 1]), at(q[j + 1], b, h[j + 1]), at(q[j], b, h[j]), 0x2e292c, 1 - .16 * j + .1 * some(i + j * 5)); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
// Many pieces that never move, in one: list of [geometry, matrix]
export function together(list) {
  let n = 0, m = 0; for (const [g] of list) { n += g.attributes.position.count; m += g.index.count; } const P = new Float32Array(n * 3), N = new Int8Array(n * 4), U = new Uint16Array(n * 2), C = new Uint8Array(n * 4), I = new Uint32Array(m), v = new THREE.Vector3(), r = new THREE.Matrix3(); let o = 0, t = 0;
  for (const [g, M] of list) { const p = g.attributes.position, q = g.attributes.normal; r.setFromMatrix4(M); U.set(g.attributes.uv.array, o * 2); C.set(g.attributes.color.array, o * 4); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, (o + i) * 3); v.fromBufferAttribute(q, i).applyMatrix3(r).normalize(); N[(o + i) * 4] = v.x * 127; N[(o + i) * 4 + 1] = v.y * 127; N[(o + i) * 4 + 2] = v.z * 127; } for (let i = 0; i < g.index.count; i++) I[t++] = g.index.getX(i) + o; o += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
}
// A fire in a bowl: three tongues that cross, light at the foot and red at the top
function fireOf() {
  const P = [], C = [], c = new THREE.Color(); for (let k = 0; k < 5; k++) { const a = k * TAU / 5 * 2.2, s = k ? .62 : 1, ox = k ? sin(k * 2.4) * .22 : 0, oz = k ? cos(k * 2.4) * .22 : 0, w = .3 * s, h = (k ? .75 + .2 * some(k) : 1.25); const L = [[-w, 0], [w, 0], [-w * .85, h * .32], [w * .85, h * .32], [0, h]], col = [0xffc05a, 0xffc05a, 0xff7a1e, 0xff7a1e, 0x8a1c06], at = i => { const [x, y] = L[i]; P.push(ox + x * cos(a), y, oz + x * sin(a)); c.set(col[i]); C.push(c.r, c.g, c.b); }; for (const i of [0, 1, 3, 0, 3, 2, 2, 3, 4]) at(i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
// The rim of the turtle's shell lies lower where the new ground hangs out over it (as in peak_yard.js)
function lower(scene) {
  const own = [], v = new THREE.Vector3(), back = new THREE.Matrix4(); let turtle = null; scene.traverse(o => { if (o.name === 'turtle') turtle ||= o; }); if (!turtle) return own; turtle.updateMatrixWorld(true);
  for (const name of ['lt_shell', 'lt_growth']) for (const m of turtle.getObjectByName(name)?.children || []) {
    const P = m.geometry?.attributes.position; if (!P) continue; const was = []; back.copy(m.matrixWorld).invert();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); if (v.x > -50 || v.y < -1.6) continue; let k = 0; for (const [x, z, r] of FLOORS.slice(0, 6)) k = max(k, 1 - min(1, max(0, hypot(v.x - x, v.z - z) - r - 1.2) / 5)); if (!k) continue; was.push(i, P.getX(i), P.getY(i), P.getZ(i)); v.y += (-1.6 - v.y) * ease(k); v.applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z); }
    if (!was.length) continue; P.needsUpdate = true; own.push(() => { for (let i = 0; i < was.length; i += 4) P.setXYZ(was[i], was[i + 1], was[i + 2], was[i + 3]); P.needsUpdate = true; });
  }
  return own;
}

export function createGate(X, { tell, told, play, ...why }) {
  const { C, w, ui, t } = X, me = X.me, rule = createRule(C, { me, ...why }), low = w.tier === 'low', group = new THREE.Group(); group.name = 'horngate'; w.scene.add(group);
  const ground = floors(), earth = new THREE.Mesh(ground, w.look.toon({ kind: 'stone', vertexColors: true, side: THREE.DoubleSide })); earth.receiveShadow = true; group.add(earth);
  const rim = lower(w.scene), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), put = (x, y, z, yaw = 0, k = 1, rx = 0) => M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, yaw, 0)), S.set(k, 1, 1)).clone();
  const FIRES = THINGS.brazier, fireG = fireOf(), glow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: .92, blending: THREE.AdditiveBlending, depthWrite: false }), fire = new THREE.InstancedMesh(fireG, glow, FIRES.length); fire.frustumCulled = false; group.add(fire);
  X.hornfires = FIRES.map(([x, z]) => ({ x, y: 1.9, z, power: 1.25, lit: true })); // echo/peak.js hangs them with the other lamps of the mountain
  let G = null, gone = false, T = 0, k = 0, was = false, swing = 0, rang = -1, gate = null, bell = null, cloth = null, bar = null, camp = null, own = []; const shady = []; const leaves = [], [hx, hz] = beside(0, 0);
  loadGate(w.look).then(m => {
    if (gone) return m.dispose(); G = m; const less = low, geo = (n, l = true) => G.geo(n, l || less), parts = [[], [], []]; // camp; court with the gate; the fence along the yard
    const part = z => parts[z > 20 ? 0 : z > .5 ? 1 : 2]; for (const [x, z, yaw, s] of FENCE) part(z).push([geo('palisade'), put(x, 0, z, yaw, s)]);
    for (const [x, z, yaw, s] of STAKES) part(z).push([geo('palisade', true), put(x, 0, z, yaw, s).scale(V.set(1, LOW, .7))]);
    for (const n in THINGS) for (const [x, z, yaw] of THINGS[n]) part(z).push([geo(n), put(x, 0, z, yaw)]);
    parts[1].push([geo('gate', false), put(hx, 0, hz, GATE.yaw)]);
    for (const l of parts) { const g = together(l), q = new THREE.Mesh(g, G.paint); q.castShadow = q.receiveShadow = true; if (w.tier !== 'high') g.userData.shade = .4; /* unseen.js: the shadow of a fence of tree trunks, a quarter of the triangles */ group.add(q); own.push(g); shady.push(q); camp ||= q; }
    gate = new THREE.Group(); gate.position.set(hx, 0, hz); gate.rotation.y = GATE.yaw; group.add(gate);
    for (const s of [-1, 1]) { const q = new THREE.Mesh(geo(s < 0 ? 'gate_leaf_l' : 'gate_leaf_r', false), G.paint); q.position.set(s * GATE.wide, 0, -.2); q.castShadow = true; q.receiveShadow = true; gate.add(q); leaves.push(q); }
    bell = new THREE.Mesh(geo('gate_bell', false), G.paint); bell.position.set(0, 5.92, .62); gate.add(bell);
    bar = new THREE.Mesh(geo('palisade'), G.paint); bar.position.set(WICKET.x, 0, WICKET.z); bar.rotation.y = WICKET.yaw; bar.scale.x = .92; bar.castShadow = true; group.add(bar);
    cloth = new THREE.InstancedMesh(geo('banner_cloth'), G.paint, THINGS.banner.length); cloth.frustumCulled = false; group.add(cloth); w.opens?.(group); k = rule.open ? 1 : 0; pose(); wave();
  }).catch(e => console.warn('sky: the Horned Gate without its picture', e?.message));
  const pose = () => { const a = ease(min(1, k)) * 1.72; leaves.forEach((q, i) => { q.rotation.y = i ? -a : a; }); if (bar) { bar.position.y = -4.6 * ease(min(1, k * 1.2)); bar.visible = k < .98; } if (bell) bell.rotation.x = .34 * swing * sin(T * 3.1); };
  const wave = () => { THINGS.banner.forEach(([x, z, yaw], i) => { cloth.setMatrixAt(i, put(x + sin(yaw) * .16, 5.05, z + cos(yaw) * .16, yaw, 1, .06 + .07 * sin(T * 1.3 + i * 1.7) + .03 * sin(T * 3.1 + i))); }); cloth.instanceMatrix.needsUpdate = true; };
  const dust = (r, f, n = 6) => { const [x, z] = beside(r, f); w.fx?.burst('dust', x, .1, z, { n, scale: 1.7 }); };
  // On a light phone the turtle under you keeps its head and legs to itself while you stand in the court: rock, fence and gate are round you, and three guards want the room
  let beasty = null, hush = false; const quiet = on => { if (on === hush) return; hush = on; if (!beasty) { const q = w.scene.getObjectByName('turtle'); beasty = ['lt_head', 'lt_limbs'].map(n => q?.getObjectByName(n)); w.scene.traverse(o => { if (o.name === 'lt_head' && o.parent.getWorldPosition(V).distanceTo(me) > 400) beasty.push(o); }); /* and those on the horizon, a few dots high */ beasty = beasty.filter(o => o?.visible); } for (const o of beasty) o.visible = !on; if (!on) beasty = null; };
  let step = 0;
  return {
    group, rule, get open() { return k; }, get pack() { return G; }, // its pieces also stand along the long road
    update(dt, room) {
      const d = hypot(me.x - GATE.x, me.z - GATE.z); T += dt; group.visible = !room && d < (low ? 66 : w.tier === 'medium' ? 80 : 95); if (camp) camp.visible = me.x > -84; for (const q of shady) q.castShadow = d < 28 || w.tier === 'high'; /* its shadow is too small to see from far */ /* from the long road the camp lies out of sight behind the fence */ rule.update(dt);
      if (rule.open && !was) { was = true; step = 0; rang = T; if (!room && d < 45) { swing = 1; play('hornbell', { vol: .9, at: [GATE.x, 5, GATE.z], reach: 40 }); if (rule.why === 'fallen') ui.say(t('pk.hornopen'), { icon: 'paw', ms: 3600 }); } else k = 1; }
      if (was && k < 1 && T - rang > .9) { if (!step) { step = 1; play('hornleaf', { vol: 1, at: [GATE.x, 2, GATE.z], reach: 36 }); dust(-1.5, 0); dust(1.5, 0); w.fx?.burst('dust', WICKET.x, .1, WICKET.z, { n: 5, scale: 1.4 }); } k = min(1, k + dt / 2.7); const s = 1 + floor(k * 4); if (s > step) { step = s; dust(-2.6, -k * 2.6, 5); dust(2.6, -k * 2.6, 5); } }
      if (low) quiet(!room && d < 15 && me.y < 4 && me.y > -1 && me.z > GATE.z - .5); swing *= Math.exp(-dt * .42); if (!group.visible) return; pose(); if (cloth) wave();
      FIRES.forEach(([x, z], i) => { const h = 1 + .16 * sin(T * 7.3 + i * 2.1) + .1 * sin(T * 12.7 + i); fire.setMatrixAt(i, M.compose(V.set(x, 1.32, z), Q.setFromEuler(E.set(.05 * sin(T * 3.7 + i), T * .5 + i * 1.3, .05 * sin(T * 4.9 + i))), S.set(1.05, h * 1.05, 1.05))); }); S.set(1, 1, 1); fire.instanceMatrix.needsUpdate = true;
      if (room || me.y > 4 || me.y < -1) return;
      if (!told('horn') && hypot(me.x - THINGS.stone[0][0], me.z - THINGS.stone[0][1]) < 11) { tell('horn'); ui.say(t('pk.horn'), { icon: 'paw', ms: 4200 }); }
      if (!rule.open && !this.knocked && hypot(me.x - WICKET.x, me.z - WICKET.z) < 2.6) { this.knocked = true; ui.say(t('pk.wicket'), { icon: 'paw', ms: 4600 }); }
    },
    dispose() { gone = true; quiet(false); rule.free(); delete X.hornfires; group.removeFromParent(); ground.dispose(); earth.material.dispose?.(); fireG.dispose(); glow.dispose(); fire.dispose(); cloth?.dispose(); for (const g of own) g.dispose(); G?.dispose(); for (const f of rim) f(); },
  };
}
