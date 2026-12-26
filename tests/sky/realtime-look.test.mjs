// The kit for the look of a fight (view_look.js): every cut is open to the lens, everything ends by itself, nothing grows, less movement
// means less of it, and the colour of the spell you cast just before goes into the next blows. Numbers only, no GPU: how it looks is judged on pictures.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { EL, PALETTE, paintOf, WAYS, waysOf, createLook, elementOf, leftOf, planeOf } from '../../web/sky/combat/view_look.js';
import { TIMING } from '../../web/sky/combat/rt_hero.js';

const V = (...a) => new T.Vector3(...a);
function setup() { const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 844 / 390, .1, 100); camera.position.set(.8, 4, -5); camera.lookAt(0, 1, 1); camera.updateMatrixWorld(true); return { scene, camera, L: createLook({ scene, camera, floor: () => 0 }) }; }
const step = (L, o = {}) => { L.start(1 / 60, o); const f = o.ask; f?.(); L.finish(); return L.size; };

test('every element has four colours from light to dark and is found by name', () => {
  const lum = h => { const c = new T.Color(h); return .21 * c.r + .72 * c.g + .07 * c.b; };
  for (const e of EL) { const p = PALETTE[e]; assert.equal(p.length, 4); for (let i = 1; i < 4; i++) assert.ok(lum(p[i]) < lum(p[i - 1]) + 1e-9, e + i); }
  assert.equal(elementOf('nothing'), 'physical'); assert.equal(elementOf('fire'), 'fire');
});
test('a cut never stands on its side to the lens, from wherever you look; the last blow is clearly the big one', () => {
  const camera = new T.PerspectiveCamera(), at = V(0, 1, 0);
  for (const [family, way] of Object.entries(WAYS)) {
    assert.ok(way[3].r > way[1].r * 1.2 && way[3].r > way[2].r * 1.2 && way[3].fade > way[1].fade && way[3].big, family);
    for (const w of way.slice(1)) { if (w.thrust) continue; assert.ok(w.lead >= .055 && w.lead <= .1 && w.fade >= .12 && w.fade <= .3, family); for (let i = 0; i < 24; i++) { const h = i / 24 * Math.PI * 2; camera.position.set(5 * Math.sin(h), 3.6, 5 * Math.cos(h)); assert.ok(planeOf(w, .4, at, camera) > .3, family + ' from ' + i); } }
  }
});
test('everything ends by itself, there is a limit to it, and with less movement or on a slow phone there is less', () => {
  const most = {}; for (const kind of ['high', 'low', 'reduced']) {
    const { L, scene } = setup(), o = { low: kind === 'low', reduced: kind === 'reduced' }, meshes = scene.children.length; let top = 0;
    top = Math.max(top, step(L, { ...o, ask() { for (let c = 1; c < 4; c++) L.slash({ at: V(), yaw: .3, way: WAYS.sword[c], el: 'fire' }); for (const e of EL) { L.hit(V(0, 1, 1), V(0, 0, 1), 2, e); L.release(V(0, 1, 0), V(0, 0, 1), e); L.gather(V(0, 1, 0), e, .7); } for (const g of ['crack', 'frost', 'scorch', 'ripple', 'shock', 'glow']) L.ground(g, V(), 1, 'ice'); L.dim(.7, V()); L.lines(); L.floor(V(), 3, 'ice', 1); L.column(V(), 2, 3, 'light'); L.fog(V(), 2, 'water'); L.glitter(V(), 2, 'fire'); } }));
    let n = 0; while (L.busy && n++ < 200) top = Math.max(top, step(L, o));
    assert.ok(n < 130, kind + ' is over after ' + n); assert.equal(step(L, o), 0); assert.ok(scene.children.every(m => !m.visible), 'nothing left to draw'); assert.equal(scene.children.length, meshes, 'no new object'); assert.ok(meshes <= 3); assert.ok(top <= 3 * 6144); most[kind] = top; L.dispose(); assert.equal(scene.children.length, 0);
  }
  assert.ok(most.low < most.high && most.reduced < most.high, JSON.stringify(most));
});
test('all numbers that go to the card are numbers', () => {
  const { L, scene } = setup(); for (let i = 0; i < 40; i++) { step(L, { ask() { if (!i) for (const e of EL) { L.hit(V(0, 1, 1), V(0, 0, 0), 2, e); L.slash({ at: V(), yaw: 9, way: WAYS.sword[3], el: e, age: .05 }); } L.gather(V(0, 1, 0), 'shadow', i / 40); } }); for (const m of scene.children) { const n = m.geometry.drawRange.count; for (const q of Object.values(m.geometry.attributes)) for (let j = 0; j < n * q.itemSize; j++) assert.ok(Number.isFinite(q.array[j])); } }
});
test('the cut stands still with the two who touch, and waits no longer than the chain', () => {
  const run = hold => { const { L } = setup(); let n = 0; step(L, { ask() { L.slash({ at: V(), yaw: 0, way: WAYS.sword[3] }); } }); for (let i = 0; i < 6; i++) step(L); if (hold) L.hold(hold); while (L.busy && n++ < 99) step(L); return n; };
  assert.ok(run(.1) >= run(0) + 4); assert.ok(run(.1) / 60 < TIMING.combo);
});
test('a second blade: mirrored, never on its side to the lens, no new object per blow, and it comes and ends by itself', () => {
  const camera = new T.PerspectiveCamera(), at = V(0, 1, 0), F = V(), S = V();
  for (const set of Object.values(WAYS)) for (const w of set.slice(1)) { if (w.thrust) continue;
    const l = leftOf(w); assert.equal(leftOf(w), l); assert.equal(l.lead, w.lead); assert.equal(l.from, -w.from);
    for (let i = 0; i < 24; i++) { const h = i / 24 * Math.PI * 2; camera.position.set(5 * Math.sin(h), 3.6, 5 * Math.cos(h)); assert.ok(planeOf(l, .4, at, camera, F, S) > .3, 'from ' + i); }
  }
  const own = { ...WAYS.sword[1], left: WAYS.sword[2] }; assert.equal(leftOf(own), WAYS.sword[2]);
  const { L } = setup(), one = step(L, { ask() { L.slash({ at: V(), yaw: 0, way: WAYS.sword[1], age: .05 }); } }); L.clear();
  const two = step(L, { ask() { for (const hand of ['right', 'left']) L.slash({ at: V(), yaw: 0, way: WAYS.sword[1], age: .05, hand, late: hand === 'left' ? .04 : 0 }); } }); assert.equal(two, one * 2);
  let n = 0; while (L.busy && n++ < 99) step(L); assert.ok(n < 40);
});
test('a horde: eight struck in one tick, and again: numbers stay apart, one body keeps four, and the big one outlives the small ones', async () => {
  const { createNumbers } = await import('../../web/sky/combat/view_numbers.js'), was = globalThis.document; globalThis.document = { createElement: () => ({ style: {} }) };
  try {
    let now = 1000; const made = [], camera = new T.PerspectiveCamera(50, 390 / 844, .1, 100); camera.position.set(0, 3, 9); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const N = createNumbers({ field: { append: el => made.push(el) }, camera, settings: {}, clock: () => now }), blow = (i, o) => ({ type: 'hit', amount: 27, tier: 'light', x: (i % 4 - 1.5) * .7, y: 1, z: (i >> 2) * .8, from: { x: 0, y: 0, z: 4 }, to: { id: 'm' + i, species: 'geodor', stage: 0 }, ...o });
    const pos = el => { const q = /translate\((-?\d+)px,(-?\d+)px/.exec(el.style.transform); return [+q[1], +q[2]]; };
    for (let i = 0; i < 8; i++) N.add(blow(i, i === 3 ? { crit: true, amount: 190 } : {}));
    for (let k = 0; k < 14; k++) { now += 17; N.draw(390, 844); }
    const on = made.filter(e => !e.hidden); assert.equal(on.length, 8);
    for (const a of on) for (const b of on) if (a !== b) { const [x, y] = pos(a), [p, q] = pos(b); assert.ok(Math.abs(x - p) >= 14 || Math.abs(y - q) >= 15, `${x},${y} on ${p},${q}`); }
    now += 440; N.draw(390, 844); assert.deepEqual(made.filter(e => !e.hidden).map(e => e.className), ['rt-number hit crit']);
    for (let r = 0; r < 9; r++) { for (let i = 0; i < 8; i++) N.add(blow(i)); now += 17; N.draw(390, 844); } assert.ok(made.length <= 16, 'no more than there are places: ' + made.length);
    N.clear(); now += 2000; for (let r = 0; r < 9; r++) N.add(blow(0)); now += 17; N.draw(390, 844); assert.equal(made.filter(e => !e.hidden).length, 4);
  } finally { globalThis.document = was; }
});
test('eight struck in one tick by a great blow stay within what one drawing can hold, and cost no more drawings', () => {
  const { L, scene } = setup(), t0 = performance.now(); let top = 0, calls = 0;
  for (let b = 0; b < 12; b++) { step(L, { ask() { L.slash({ at: V(), yaw: b, way: WAYS.sword[3], el: 'fire' }); for (let i = 0; i < 8; i++) { L.hit(V(i * .5, 1, 1), V(0, 0, 1), 2, EL[i]); L.burst(EL[i], V(i * .5, 1, 1), { n: 6 }); L.ground('crack', V(i * .5, 0, 1), 1, EL[i]); } } }); for (let i = 0; i < 6; i++) { top = Math.max(top, step(L)); calls = Math.max(calls, scene.children.filter(m => m.visible).length); } }
  assert.ok(calls <= 3, 'drawings ' + calls); assert.ok(top <= 3 * 6144, 'corners ' + top); console.log('horde: corners ' + top + ', drawings ' + calls + ', ms per tick ' + ((performance.now() - t0) / 84).toFixed(2));
});
test('every weapon has its own three blows, each draws something, and all of it is over soon', () => {
  for (const family of ['sword', 'katana', 'greatsword', 'hammer', 'dual', 'shield', 'spear', 'gauntlets']) for (let c = 1; c < 4; c++) {
    const { L } = setup(); let n = 0, top = 0; step(L, { ask() { L.strike({ at: V(), yaw: .4, way: WAYS[family][c], el: 'ice' }); } }); while (L.busy && n++ < 99) top = Math.max(top, step(L)); assert.ok(top > 0, family + c); assert.ok(n < 45, family + c + ' takes ' + n);
  }
});
test('on an upright phone a wide cut stays inside the picture, on a lying one it keeps its size', () => {
  const wide = aspect => { const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, aspect, .1, 100); camera.position.set(0, 4, -7); camera.lookAt(0, 1, 1); camera.updateMatrixWorld(true); const L = createLook({ scene, camera, floor: () => 0 }); return L.slash({ at: V(), yaw: 0, way: WAYS.greatsword[3] }).fit; };
  assert.equal(wide(844 / 390), 1); assert.ok(wide(390 / 844) < .9 && wide(390 / 844) >= .6);
});
test('behind a shield the third blow is a thrust; of two swords only the one that cuts is lit, the third time both', () => {
  assert.ok(waysOf({ family: 'sword', shield: 1 })[3].thrust && !waysOf({ family: 'sword' })[3].thrust); assert.equal(waysOf({ family: 'staff', shield: 1 }), undefined);
  const lit = c => { const { L } = setup(); return step(L, { ask() { L.strike({ at: V(), yaw: 0, way: WAYS.dual[c], age: .05 }); } }); };
  assert.equal(lit(1), lit(2)); assert.equal(lit(3), lit(1) * 2);
  const left = leftOf(WAYS.dual[2]); assert.ok(WAYS.dual[2].hand === 'left' && left.from > 1 && left.to < -1 && left.roll < 0, 'from high on the left to low on the right');
});
test('ice paints paler than water, shadow light enough for a dark coat, the rest as in the palette', () => {
  const l = v => (.3 * (v >> 16) + .59 * (v >> 8 & 255) + .11 * (v & 255)) / 255; assert.ok(l(paintOf('ice')) > l(paintOf('water')) + .25); assert.ok(l(paintOf('shadow')) > l(PALETTE.shadow[2]) + .1);
  for (const e of EL) assert.ok(Number.isFinite(paintOf(e)), e); assert.equal(paintOf('fire'), PALETTE.fire[2]);
});
