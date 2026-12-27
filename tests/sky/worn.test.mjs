// WORN: the helmet and the armour you see on somebody. The shapes are plain numbers, so all of them are measured here on all bodies.
//   node --test tests/sky/worn.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { helm, styleOf, wornOf } from '../../web/sky/echo/helm.js';
import { LOOKS, bodyOf, build, flat } from '../../web/sky/combat/worn_shapes.js';
import { CLOAKS, JOINTS, KNOTS, hang } from '../../web/sky/combat/worn_cloak.js';
import { arrays, clothed } from '../../web/sky/combat/view_worn.js';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { Bone, Matrix4, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { packGear, cleanGear } from '../../web/sky/echo/mates_say.js';
import { ITEMS } from '../../web/sky/echo/rules/hero.js';

const root = new URL('../../', import.meta.url), EYE = eval(`(${readFileSync(new URL('web/sky/people.js', root), 'utf8').match(/const EYE = (\{[^}]*\})/)[1]})`);
function people() {
  const out = {}; for (const f of ['people', 'xin', 'asami', 'masker']) {
    const b = gunzipSync(readFileSync(new URL(`web/sky/assets/${f}.pack`, root))), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), off = 28 + n;
    const acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], m = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], [s, fn, top] = { 5120: [1, 'getInt8', 127], 5121: [1, 'getUint8', 255], 5122: [2, 'getInt16', 32767], 5123: [2, 'getUint16', 65535], 5126: [4, 'getFloat32', 1] }[a.componentType], st = v.byteStride || m * s, d = new DataView(b.buffer, b.byteOffset + off + (v.byteOffset || 0) + (a.byteOffset || 0)), o = []; for (let k = 0; k < a.count; k++) for (let q = 0; q < m; q++) o.push(d[fn](k * st + q * s, true) / (a.normalized ? top : 1)); return o; };
    const ex = j.scenes[0].extras; for (const w in ex) if (ex[w]?.bones) out[w] = { bones: ex[w].bones };
    for (const m of j.meshes) { const [w, k] = m.name.split('_'), a = m.primitives[0].attributes, P = acc(a.POSITION), q = Math.max(...P.map(Math.abs)) > 50 ? 8192 : 1; if (out[w]) out[w][k] = { position: P.map(v => v / q), skinIndex: acc(a.JOINTS_0), skinWeight: acc(a.WEIGHTS_0), index: acc(m.primitives[0].indices) }; }
  } return out;
}
const P = people(), WHO = Object.keys(EYE), body = who => bodyOf({ bones: P[who].bones, body: P[who].body, head: P[who].head.position, eye: EYE[who] });
const pieces = slot => Object.keys(ITEMS).filter(k => ITEMS[k].slot === slot);

test('every helmet and every harness in the rules has a look of its own', () => {
  for (const slot of ['helmet', 'chest', 'gloves', 'boots']) { const ids = pieces(slot), seen = new Set(); assert.ok(ids.length >= 7); for (const id of ids) { const k = styleOf(id); assert.notEqual(k, null, id); assert.ok(LOOKS[k], id); assert.ok(!seen.has(k), `${id}: the look of another`); seen.add(k); } }
  assert.equal(styleOf('helmet9'), null); assert.equal(styleOf('__proto__'), null); assert.equal(styleOf(undefined), null);
});

test('it fits everybody: light enough, sound numbers, tied to bones that are there', () => {
  assert.deepEqual([...WHO].sort(), ['asami', 'bo', 'lan', 'masker', 'xin']);
  for (const who of WHO) { const B = body(who), n = P[who].bones.length; for (const chest of pieces('chest')) { const k = styleOf(chest), n_ = k === 'titan' ? 6 : k, helmet = `helmet${n_}`, s = build(B, { helmet, chest, gloves: `gloves${n_}`, boots: `boots${n_}` });
    assert.ok(s.tris > 300 && s.tris <= 4700, `${who} ${chest}: ${s.tris}`); assert.equal(s.position.length, s.tris * 9);
    assert.ok(s.position.every(Number.isFinite) && s.normal.every(Number.isFinite) && s.color.every(v => v >= 0 && v < 4), `${who} ${chest}`);
    for (let i = 0; i < s.tris * 3; i++) { let w = 0; for (let j = 0; j < 4; j++) { w += s.skinWeight[i * 4 + j]; assert.ok(s.skinIndex[i * 4 + j] < n); } assert.ok(Math.abs(w - 1) < 1e-3, `${who} ${chest} ${i}: ${w}`); assert.ok(Math.abs(s.position[i * 3]) < 0.55 && s.position[i * 3 + 1] > -0.03 && s.position[i * 3 + 1] < 1.95, `${who} ${chest}`); } } }
});

test('you know a helmet by its outline', () => {
  const B = body('lan'), out = pieces('helmet').map(helmet => { const s = build(B, { helmet }), o = new Set(); for (let i = 0; i < s.position.length; i += 9) for (let a = 0; a <= 4; a++) for (let b = 0; a + b <= 4; b++) { const c = 4 - a - b, q = j => (s.position[i + j] * a + s.position[i + 3 + j] * b + s.position[i + 6 + j] * c) / 4; o.add(`${Math.round(q(0) / 0.02)},${Math.round(q(1) / 0.02)}`); } return [helmet, o]; });
  for (const [a, A] of out) for (const [b, C] of out) if (a < b) { const both = [...A].filter(k => C.has(k)).length, all = new Set([...A, ...C]).size; assert.ok(both / all < 0.82, `${a} and ${b}: ${(both / all).toFixed(2)}`); }
});

test('a helmet leaves the eyes free, and the hair goes under it', () => {
  for (const who of WHO) { const B = body(who); for (const helmet of pieces('helmet')) { const s = build(B, { helmet });
    for (let i = 0; i < s.position.length; i += 3) { const [x, y, z] = s.position.slice(i, i + 3); assert.ok(!(z > 0.05 && Math.abs(x) < 0.05 && y < EYE[who] + 0.012), `${who} ${helmet}: before an eye, ${y - EYE[who]}`); }
    const far = P[who].hair, f = flat(B, far, helmet); let high = -9, was = -9; for (let i = 1; i < f.position.length; i += 3) { high = Math.max(high, f.position[i]); was = Math.max(was, far.position[i]); } assert.ok(high < EYE[who] + 0.045 + 0.16 && high <= was + 1e-6, `${who} ${helmet}: hair above it`);
    for (let i = 0; i < f.skinWeight.length; i += 4) assert.ok(Math.abs(f.skinWeight[i] + f.skinWeight[i + 1] + f.skinWeight[i + 2] + f.skinWeight[i + 3] - 1) < 0.02); } }
});

// how far a corner of the hand or the foot itself stands out of what is worn over it, with the joints bent: 0 is inside
function stands(who, slot, side, bend, far = false) {
  const g = P[who].body, B = body(who), names = P[who].bones.map(b => b[0]), all = P[who].bones, s = build(B, { [slot]: slot + 2 }, { far }), root = slot === 'gloves' ? ['hand', 'fingers', 'thumb'] : ['foot', 'toe'], mine = new Set(names.map((b, i) => { let k = i; while (k >= 0 && names[k] !== `${root[0]}_${side}`) k = all[k][1]; return k < 0 ? -1 : i; }));
  const M = all.map(() => new Matrix4()); all.forEach(([k, p, x, y, z], i) => { const a = bend[k.replace(/_[lr]$/, '')], sideOf = k.endsWith('_' + side); M[i] = (p >= 0 ? M[p].clone() : new Matrix4()); if (a && sideOf) M[i].multiply(new Matrix4().makeTranslation(x, y, z)).multiply(new Matrix4().makeRotationAxis(new Vector3(...a[0]).normalize(), a[1])).multiply(new Matrix4().makeTranslation(-x, -y, -z)); });
  const v = new Vector3(), go = (G, i) => { const o = new Vector3(); for (let j = 0; j < 4; j++) { const w = G.skinWeight[i * 4 + j]; if (w > 0) o.addScaledVector(v.set(G.position[i * 3], G.position[i * 3 + 1], G.position[i * 3 + 2]).applyMatrix4(M[G.skinIndex[i * 4 + j]]), w); } return o; };
  const T_ = []; for (let i = 0; i < s.tris * 3; i += 3) { let w = 0; for (let j = 0; j < 4; j++) if (mine.has(s.skinIndex[i * 4 + j])) w += s.skinWeight[i * 4 + j]; if (w > 0) { const t = new T.Triangle(go(s, i), go(s, i + 1), go(s, i + 2)); T_.push([t]); } }
  const creases = new Set(root.map(k => names.indexOf(`${k}_${side}`))), crease = i => { if (slot !== 'gloves' || !(bend.fingers?.[1])) return false; let n = 0; for (let j = 0; j < 4; j++) if (creases.has(g.skinIndex[i * 4 + j]) && g.skinWeight[i * 4 + j] > 0.05) n++; return n > 1; }; // the fold of the palm folds into itself, with or without a glove
  const near = new Vector3(), out = []; for (let i = 0; i < g.position.length / 3; i++) { let w = 0; for (let j = 0; j < 4; j++) if (mine.has(g.skinIndex[i * 4 + j])) w += g.skinWeight[i * 4 + j]; if (w < 0.9 || crease(i) || (slot === 'boots' && g.position[i * 3 + 1] < 0.004)) continue; const p = go(g, i); let turn = 0, d = 9; // how much of the sky round this corner is glove: all of it (4 pi) or more is inside, also where two fingers touch
    for (const [t] of T_) { const [a, b, c] = [t.a, t.b, t.c].map(q => q.clone().sub(p)), la = a.length(), lb = b.length(), lc = c.length(); turn += 2 * Math.atan2(a.dot(new Vector3().crossVectors(b, c)), la * lb * lc + a.dot(b) * lc + b.dot(c) * la + c.dot(a) * lb); }
    if (turn < Math.PI * 2) for (const [t] of T_) d = Math.min(d, t.closestPointToPoint(p, near).distanceTo(p)); const h = d < 9 ? d : 0; out.push(h); }
  return out;
}
test('no finger comes through a glove and no foot through a boot, however they bend', () => {
  for (const who of WHO) for (const side of ['l', 'r']) { const m = side === 'l' ? 1 : -1, grip = a => ({ fingers: [[0, 0, 1], -m * a] }), step = a => ({ toe: [[1, 0, 0], a], foot: [[1, 0, 0], a / 2] });
    for (const [slot, how] of [['gloves', [{}, grip(0.7), grip(1.4), grip(-0.3)]], ['boots', [{}, step(-0.7), step(0.4)]]]) for (const [i, b] of how.entries()) { const l = stands(who, slot, side, b), bad = l.filter(v => v > 0.0005), top = Math.max(...l); if (process.env.SAY) console.log(who, side, slot, i, l.length, 'out', bad.length, (top * 1000).toFixed(2)); if (!process.env.SAY) assert.ok(bad.length <= l.length * 0.035 && top < (i ? 0.0045 : 0.002), `${who} ${slot} ${side} ${i}: ${bad.length} of ${l.length}, ${(top * 1000).toFixed(1)} mm`); } }
});

test('far away everything on is much lighter, in the same colours, and still covers hand and foot', () => {
  for (const who of WHO) { const B = body(who), n = P[who].bones.length + JOINTS; for (let k = 0; k < 7; k++) { const on = { helmet: `helmet${k}`, chest: `chest${k}`, gloves: `gloves${k}`, boots: `boots${k}`, cloak: `cloak${k}` }, near = build(B, on), far = build(B, on, { far: true }), paint = s => new Set(Array.from({ length: s.tris }, (_, i) => [...s.color.subarray(i * 9, i * 9 + 3)].map(v => v.toFixed(3)).join()));
      assert.ok(far.tris <= 3050 && far.tris < near.tris * 0.65, `${who} ${k}: ${near.tris} and ${far.tris}`); assert.ok(far.position.every(Number.isFinite) && far.normal.every(Number.isFinite)); for (let i = 0; i < far.tris * 12; i++) assert.ok(far.skinIndex[i] < n); for (let i = 0; i < far.tris * 3; i++) { let w = 0; for (let j = 0; j < 4; j++) w += far.skinWeight[i * 4 + j]; assert.ok(Math.abs(w - 1) < 1e-3); }
      const a = paint(near), b = paint(far); for (const c of b) assert.ok(a.has(c), `${who} ${k}: a colour of its own`); assert.equal(far.rig.from, near.rig.from); assert.equal(build(B, on).tris, near.tris, 'the light one changes nothing of the real one'); }
    for (const side of ['l', 'r']) for (const slot of ['gloves', 'boots']) { const top = Math.max(...stands(who, slot, side, {}, true)); if (process.env.SAY) console.log(who, side, slot, 'light', (top * 1000).toFixed(1)); else assert.ok(top < 0.009, `${who} ${slot} ${side}: ${(top * 1000).toFixed(1)} mm`); } }
});

test('nothing on, or the suit of the storm: nothing to see', () => {
  assert.equal(wornOf(null), ''); assert.equal(wornOf({}), ''); assert.equal(wornOf({ worn: {} }), ''); assert.equal(wornOf({ form: 'storm', worn: { helmet: 'helmet3' } }), '');
  assert.equal(wornOf({ worn: { helmet: 'chest3', chest: 'nonsense' } }), ''); assert.equal(wornOf({ worn: { helmet: 'helmet3', chest: 'titan' } }), 'helmet3,titan,,');
});

test('the switch hides your helmet for you and for your friends, and nobody else can hide it for you', () => {
  const hero = { gear: { helmet: 'helmet2', chest: 'chest2' } }, w = { worn: hero.gear }; assert.equal(helm.shown, true);
  try { const open = cleanGear(packGear(hero)); assert.equal(open.bare, undefined); assert.equal(wornOf({ gear: open }, false), 'helmet2,chest2,,');
    helm.shown = false; assert.equal(wornOf(w), ',chest2,,'); assert.equal(wornOf({ gear: open }, false), 'helmet2,chest2,,', 'a friend has a switch of his own');
    const shut = cleanGear(packGear(hero)); assert.equal(shut.bare, true); assert.equal(shut.helmet, 'helmet2', 'it still counts'); helm.shown = true; assert.equal(wornOf({ gear: shut }, false), ',chest2,,'); } finally { helm.shown = true; }
  assert.equal(cleanGear(['helmet99', '__proto__', { a: 1 }, 7]), null);
});

test('gloves and boots are where the hands and feet are, left and right alike', () => {
  for (const who of WHO) { const B = body(who), names = P[who].bones.map(b => b[0]); for (let k = 0; k < 7; k++) for (const [slot, on] of [['gloves', /^((forearm|hand|fingers|thumb)_[lr]|x_two)$/], ['boots', /^(shin|foot|toe)_[lr]$/]]) {
    const s = build(B, { [slot]: slot + k }), used = new Set(); let left = 0; for (let i = 0; i < s.tris * 3; i++) for (let j = 0; j < 4; j++) if (s.skinWeight[i * 4 + j] > 0) { const n = names[s.skinIndex[i * 4 + j]]; used.add(n); assert.match(n, on); if (!n.endsWith('_r') && n !== 'x_two') left += s.skinWeight[i * 4 + j]; }
    assert.ok(s.tris > 300 && s.tris <= 1650, `${who} ${slot}${k}: ${s.tris}`); assert.ok(Math.abs(left / (s.tris * 3) - 0.5) < 0.12, `${who} ${slot}${k}: ${left} of ${s.tris * 3}`); assert.equal([...used].filter(n => n !== 'x_two').length, slot === 'gloves' ? 8 : 6); } }
});

// ------------------------------------------------------------------ the cloak
// somebody with a skeleton that stands, as people.js makes it (without the swinging things)
function stand(who) {
  const all = P[who].bones, by = {}, root = new Bone(), bones = all.map(([k, p, x, y, z]) => { const q = by[k] = new Bone(); q.name = k; q.position.set(x, y, z); if (p < 0) root.add(q); else { q.position.sub(new Vector3(all[p][2], all[p][3], all[p][4])); by[all[p][0]].add(q); } return q; });
  root.updateMatrixWorld(true); return { who, root, bones: by, skeleton: { bones, boneInverses: bones.map(b => new Matrix4().copy(b.matrixWorld).invert()) } };
}
const cloaks = pieces('cloak'), knot = (cur, i) => [cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2]];

test('seven cloaks, each a shape and a pattern of its own, light, on everybody, with and without a harness', () => {
  assert.equal(cloaks.length, 7); assert.deepEqual(cloaks.map(styleOf).sort(), Object.keys(CLOAKS).map(Number));
  for (const who of WHO) { const B = body(who), n = P[who].bones.length, seen = new Set(); for (const cloak of cloaks) { const k = styleOf(cloak), s = build(B, { cloak }), full = build(B, { helmet: `helmet${k}`, chest: `chest${k}`, gloves: `gloves${k}`, boots: `boots${k}`, cloak });
    assert.ok(s.tris > 200 && s.tris <= 350, `${who} ${cloak}: ${s.tris}`); assert.ok(full.tris <= 5050, `${who} ${cloak}, everything: ${full.tris}`); assert.ok(s.rig && s.rig.rest.length === JOINTS); assert.equal(build(B, { helmet: 'helmet1' }).rig, null);
    for (const o of [s, full]) { assert.ok(o.position.every(Number.isFinite) && o.normal.every(Number.isFinite)); for (let i = 0; i < o.tris * 3; i++) { let w = 0; for (let j = 0; j < 4; j++) { w += o.skinWeight[i * 4 + j]; assert.ok(o.skinIndex[i * 4 + j] < n + JOINTS); } assert.ok(Math.abs(w - 1) < 1e-3); } }
    seen.add(`${s.rig.len} ${[...s.position].map(v => v.toFixed(2)).join()}`); } assert.equal(seen.size, 7); }
});

test('the cloth stays whole and behind you: standing, walking, turning, in a blow, after a jump to another place', () => {
  for (const who of WHO) { const you = stand(who), rig = build(body(who), { cloak: 'cloak6' }).rig, c = hang(you, rig), seg = rig.len / (KNOTS - 1); assert.equal(c.bones.length, JOINTS); assert.equal(c.inverses.length, JOINTS);
    const look = what => { const O = new Vector3().setFromMatrixPosition(you.bones.chest.matrixWorld), F = new Vector3().setFromMatrixColumn(you.bones.chest.matrixWorld, 2); for (let i = 0; i < JOINTS; i++) { const [x, y, z] = knot(c.cur, i); assert.ok([x, y, z].every(Number.isFinite), `${who} ${what}`); const d = new Vector3(x, y, z).sub(O); assert.ok(d.length() < rig.len + 0.5, `${who} ${what}: torn off, ${d.length()}`); if (i % KNOTS) { assert.ok(-d.dot(F) > -0.02, `${who} ${what} ${i}: before the back, ${-d.dot(F)}`); const [a, b, e] = knot(c.cur, i - 1); assert.ok(Math.hypot(x - a, y - b, z - e) < seg * 1.75, `${who} ${what}: stretched`); } } };
    const go = (n, f, what) => { for (let i = 0; i < n; i++) { f(i); you.root.updateMatrixWorld(true); c.step(1 / 30); look(what); } };
    go(40, () => {}, 'standing'); const low = Math.min(...Array.from({ length: JOINTS }, (_, i) => knot(c.cur, i)[1])); assert.ok(low > 0.1 && low < 0.6, `${who}: the hem hangs at ${low}`);
    go(40, i => { you.root.position.z += 0.17; you.bones.thigh_l.rotation.x = Math.sin(i * 0.5) * 0.8; you.bones.thigh_r.rotation.x = -Math.sin(i * 0.5) * 0.8; }, 'running'); go(20, () => { you.root.rotation.y += 0.3; }, 'turning');
    you.whip = { x: 0.6, y: 0.3, z: -1, k: 9 }; go(20, () => { you.whip.k *= 0.8; }, 'in a blow'); go(1, () => { you.root.position.set(80, 30, -50); }, 'elsewhere'); go(20, () => {}, 'there'); c.step(0); look('no time'); }
});

test('the cloth hangs on its own joints, also when a person has loose ends behind his bones', () => {
  for (const who of WHO) { const you = stand(who), n = P[who].bones.length, { rig } = build(body(who), { cloak: 'cloak2' }), c = hang(you, rig); assert.equal(rig.from, n);
    for (const more of [0, 4]) { const extra = Array.from({ length: more }, () => new Bone()), sk = { bones: [...you.skeleton.bones, ...extra], boneInverses: [...you.skeleton.boneInverses, ...extra.map(() => new Matrix4())] }, k = clothed(T, sk, c, rig.from); assert.equal(k.bones.length, n + JOINTS); assert.equal(k.boneInverses.length, n + JOINTS); for (let i = 0; i < JOINTS; i++) { assert.equal(k.bones[n + i], c.bones[i]); assert.equal(k.boneInverses[n + i], c.inverses[i]); } } }
});

test('of a cloak you see your own by its colour, of a friend by its name; who wears none looks as before', () => {
  for (const id of cloaks) { assert.equal(wornOf({ worn: {}, wingTint: ITEMS[id].tint }), `,,,,${id}`); assert.equal(wornOf({ gear: { cloak: id } }, false), `,,,,${id}`); }
  assert.equal(wornOf({ worn: { chest: 'chest2' }, wingTint: 'nonsense' }), ',chest2,,'); assert.equal(wornOf({ gear: { chest: 'chest2', cloak: 'boots3' } }, false), ',chest2,,'); assert.equal(wornOf({ form: 'storm', wingTint: ITEMS.cloak3.tint }), '');
});

test('a body with simpler forms behind its triangles gives the same armour, not one of all forms together', () => { // echo/lighter.js puts them there
  const B = P.lan.body, made = more => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(B.position, 3)); g.setAttribute('skinIndex', new T.Float32BufferAttribute(B.skinIndex, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(B.skinWeight, 4)); g.setIndex(new T.BufferAttribute(new Uint32Array([...B.index, ...more]), 1)); if (more.length) g.userData.lite = { full: B.index.length }; return g; };
  const on = { chest: 'chest2', gloves: 'gloves2', boots: 'boots2' }, tris = g => build(bodyOf({ bones: P.lan.bones, body: arrays(g), head: P.lan.head.position, eye: EYE.lan }), on).tris;
  assert.equal(tris(made([...B.index].slice(0, Math.floor(B.index.length / 6) * 3))), tris(made([])));
});
