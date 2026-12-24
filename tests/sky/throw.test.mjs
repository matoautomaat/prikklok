// WOLKENTUIN: catching, a thing of its own. How a lantern flies, bounces, rolls and floats, whom you mean, how you sneak,
// and the whole throw with the real world and the real steering; the server is a small answer.
//   node --test tests/sky/throw.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { poseCourse } from '../../web/sky/kit.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createWild } from '../../web/sky/echo/wild.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createInput } from '../../web/sky/input.js';
import { texts } from '../../web/sky/texts.js';
import { arc, drift, touches, choose, open, createThrow, KINDS, NEAR, BACK, SWING } from '../../web/sky/echo/throw.js';

const DT = 1 / 60, isles = () => { const C = makeCourse({}); poseCourse(C, 0); return C; };
const fly = (C, nav, b, sec = 12) => { const said = []; for (let i = 0; i < sec * 120; i++) { const r = drift(C, nav, b, 1 / 120); if (r) said.push(r); if (b.lies) break; } return said; };
const animal = (x, y, z, more = {}) => ({ B: {}, here: true, fade: 1, b: { x, y, z, r: 0.32, h: 0.55, vx: 0, vz: 0 }, wild: { id: 'q' + x }, ...more });

test('the arc comes down exactly where you aim, near and far, up and down', () => {
  for (const [d, up] of [[2.2, 0], [6, 0], [12, 1.5], [16, -3], [16, 0]]) { const S = { x: 0, y: 1.4, z: 0 }, T = { x: 0, y: up, z: d }, v = arc(S, T), u = v.time; assert.ok(Math.abs(S.z + v.vz * u - d) < 1e-9); assert.ok(Math.abs(S.y + v.vy * u - 13 * u * u / 2 - up) < 1e-9); assert.ok(u < 1.4, 'not a slow balloon: ' + u.toFixed(2)); }
});

test('a miss bounces, rolls and lies still, on the ground of our world; over the edge it is gone', () => {
  const C = isles(), nav = createNav(C), b = { x: 1, y: 3.7, z: 11, y0: 2.2 }; arc(b, { x: 1, y: 2.3, z: 5 }, b); const said = fly(C, nav, b);
  assert.ok(said.filter(k => k === 'bounce').length >= 2, said.join()); assert.equal(said.at(-1), 'lies'); assert.ok(Math.abs(b.y - nav.floor(b.x, b.z, b.y) - 0.17) < 0.02); assert.ok(b.z < 5 && b.z > 0, 'it rolled on a little: ' + b.z.toFixed(1));
  const e = { x: 1, y: 40, z: 400, vx: 0, vy: 0, vz: 1, y0: 40 }; assert.equal(fly(C, nav, e).at(-1), 'gone');
});

test('a wall stops it: it never comes out on the other side', () => {
  const C = isles(), nav = createNav(C); let walls = 0;
  for (const q of C.solids.filter(o => o.kind !== 'land' && !o.rail && !o.gone && o.hx > 0.5 && o.hz > 0.5 && o.h > 1.8)) { const f = q.top ? q.top(q.x, q.z) : q.y, y = f - 0.6, z0 = q.z - Math.hypot(q.hx, q.hz) - 1, b = { x: q.x, y, z: z0, vx: 0, vy: 0.4, vz: 14, y0: y }; for (let i = 0; i < 60; i++) if (drift(C, nav, b, 1 / 120) === 'wall') { walls++; assert.ok(b.z < q.z && b.vz < 0, 'stays on this side'); break; } }
  assert.ok(walls > 3, walls + ' walls tried');
});

test('whom you mean: near and in front of you, never one that is busy', () => {
  const me = { x: 0, y: 0, z: 0 }, a = animal(0.5, 0, 6), b = animal(-3, 0, -3), c = animal(0, 0, 3, { inCombat: true }), d = animal(0, 0, 40);
  assert.equal(choose([a, b, c, d], me, 0), a); assert.equal(choose([b], me, 0), null, 'behind you'); assert.equal(choose([b], me, 0, true), b); assert.equal(choose([d], me, 0), null); assert.ok(!open(c) && !open(animal(0, 0, 1, { bye: true })) && !open(animal(0, 0, 1, { gift: {} })));
  assert.ok(touches({ x: 0.5, y: 0.3, z: 6.5 }, a.b)); assert.ok(!touches({ x: 0.5, y: 0.3, z: 7.4 }, a.b)); assert.ok(!touches({ x: 0.5, y: 2, z: 6 }, a.b));
});

// the whole thing without a picture
function creatures() { const live = []; let T = 0; return { live, ready: () => true, load: () => Promise.resolve(), update(dt) { T += dt; }, free(B) { live.splice(live.indexOf(B), 1); }, make(id, stage) { const B = { id, stage, r: 0.32, h: 0.55, until: 0, did: [], get busy() { return T < this.until; }, root: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, visible: true }, place(x, y, z, yaw) { Object.assign(this.root.position, { x, y, z }); this.root.rotation.y = yaw; return this; }, walk() {}, do(n, o) { this.did.push(n); this.until = T + 0.7; o?.then?.(); }, mood() {}, lookAt() {}, glow() {}, fade() {}, scale() {} }; live.push(B); return B; } }; }
const doc = { createElement: () => ({ className: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, remove() {}, getContext: () => null, textContent: '' }) };
async function field({ temper = 'calm', answer = () => ({ ok: true, sways: 3, chance: 0.7, creature: {} }), lanterns = { paper: 5 } } = {}) {
  const C = isles(), beasts = creatures(), me = { ...C.start, vx: 0, vz: 0 }, p = me, W = { ev: [], t: 0 }, scene = { n: 0, add(...l) { this.n += l.length; }, remove() { this.n--; } }, camera = new THREE.PerspectiveCamera(50, 0.5, 0.1, 500), look = { toon: () => new THREE.MeshBasicMaterial() }, w = { tier: 'medium', camera: null, fx: { burst() {} }, scene, look };
  const wild = createWild({ C, beasts, me, W, w: { tier: 'medium', camera: null, fx: w.fx, scene: { add() {}, remove() {} } }, nav: createNav(C), sky: () => ({ phase: 'morning', weather: 'clear' }) }), said = [], state = { started: true, bag: { lanterns: { paper: 0, jade: 0, gold: 0, sky: 0, ...lanterns }, stones: {} }, creatures: [{ id: 'c', level: 5 }], party: ['c'] }, asked = [], cam = { yaw: 0, hands: 0 }, X = {}; let toss = null, free = true;
  const store = { state, async do(k, o) { asked.push([k, o]); const a = await answer(o, asked.length); if (a.code) throw a; state.bag.lanterns[o.lantern]--; return a; } }, el = { innerHTML: '', classList: doc.createElement().classList, setAttribute() {} }, root = { ownerDocument: doc, classList: el.classList, append() {}, clientWidth: 390, clientHeight: 844 };
  w.camera = camera; const T = await createThrow({ C, w, cam, me, p, X, ui: { say() {} }, audio: { play() {} }, fx: w.fx, store, save: { told: () => true, tell() {} }, root, input: { where: () => el, toss: o => (toss = o), tick() {} }, you: null, t: texts('nl'), wild: () => wild, free: () => free, on: { make: () => said.push('make'), caught: (q, a) => { said.push('caught ' + q.id); wild.take(q.id); }, lost: (q, a) => said.push('lost'), refused: e => said.push('refused ' + e?.code) } });
  wild.set(wildsAt(1.8e12, C.homes).map(q => ({ ...q, temper }))); const S = { C, T, wild, me, p, cam, said, asked, state, scene, X, get toss() { return toss; }, free(v) { free = v; },
    async run(sec, each) { for (let i = 0; i < sec * 60; i++) { W.t += DT; beasts.update(DT); wild.update(DT, W.t); X.yaw = me.yaw; T.pose(X, DT); T.update(DT); const L = { lookX: 0, lookY: 0, zoom: 0 }; each?.(L); T.frame(DT, L); if (i % 6 === 0) await null; } },
    async meet(d = 6) { await S.run(9); const o = [...wild.list.values()].find(q => q.B && q.fade > 0.9 && !q.b.wing && q.pose !== 'sleep' && !q.b.J.on); assert.ok(o); return S.stand(o, d); },
    async stand(o, d = 6) { for (let k = 0; k < 16; k++) { const a = o.b.yaw + Math.PI + k * 0.4, x = o.b.x + Math.sin(a) * d, z = o.b.z + Math.cos(a) * d, y = T && S.nav.floor(x, z, o.b.y + 1); if (Math.abs(y - o.b.y) < 0.5) { Object.assign(me, { x, y, z, yaw: a + Math.PI }); cam.yaw = Math.atan2(o.b.x - x, o.b.z - z); break; } } await S.run(0.15); return S.T.near || o; }, nav: createNav(C) };
  return S;
}

test('a short tap throws at the nearest animal: it opens, sways, and it is a friend; one lantern less', async () => {
  const S = await field(), o = await S.meet(); assert.ok(S.toss.can, 'the button is there'); S.toss.down(); await S.run(0.08); S.toss.up(); let t = 0; await S.run(9, () => { if (!S.said.length) t += DT; });
  assert.deepEqual(S.asked.map(q => [q[0], q[1].wild, q[1].lantern]), [['catch', o.wild.id, 'paper']]); assert.deepEqual(S.said, ['caught ' + o.wild.id]); assert.equal(S.state.bag.lanterns.paper, 4); assert.ok(t > 3 && t < 7, 'about five seconds: ' + t.toFixed(1)); assert.equal(S.T.busy, false); S.T.dispose();
});

test('it does not work: the animal stays, hops off and may be tried again', async () => {
  const S = await field({ answer: () => ({ ok: false, sways: 2, chance: 0.2, stays: true, why: ['deze soort is zeldzaam', '这个种类很稀有'] }) }), o = await S.meet(); S.toss.down(); S.toss.up(); await S.run(7); assert.deepEqual(S.said, ['lost']); assert.ok(S.wild.list.get(o.wild.id)?.B && !o.bye && !o.held && o.up == null); assert.ok(Math.abs(o.b.y - S.nav.floor(o.b.x, o.b.z, o.b.y + 0.4)) < 0.6 || o.b.J.on, 'back on its feet'); S.T.dispose();
});

test('no answer from the server: the lantern comes back and nothing is lost', async () => {
  for (const how of ['refused', 'silent']) { const S = await field({ answer: () => (how === 'refused' ? { code: 'network' } : new Promise(() => {})) }), o = await S.meet(); S.toss.down(); S.toss.up(); await S.run(13); assert.deepEqual(S.said, ['refused network'], how); assert.ok(!o.held && !o.bye); await S.run(BACK + 3); assert.equal(S.T.have('paper'), 5, how); assert.equal(S.T.busy, false); S.T.dispose(); }
});

test('ten throws in a row beside it: every one comes back, two lie about at most', async () => {
  const S = await field({ lanterns: { paper: 3 } }), o = await S.meet(9); let most = 0, n = 0; const at = { ...S.me };
  for (let i = 0; i < 10; i++) { await S.stand(o, 9); if (!S.toss.can) { await S.run(1); } S.cam.yaw += 1 + i * 0.4; S.toss.down(); await S.run(0.3); if (S.T.aiming) { S.T.aim.reach = 5; await S.run(0.1); if (S.T.aim.hit) S.toss.off(); else n++; } S.toss.up(); await S.run(3.2, () => { most = Math.max(most, S.T.lying.length); }); }
  assert.ok(n >= 6, n + ' misses'); assert.ok(most >= 1 && most <= 2, most + ' lie'); assert.equal(S.asked.length, 0); await S.run(BACK + 2); assert.equal(S.T.have('paper'), 3); assert.equal(S.T.lying.length, 0); assert.ok(at); S.T.dispose();
});

test('you walk over it and it is yours again', async () => {
  const S = await field({ lanterns: { paper: 1 } }), o = await S.meet(9); S.cam.yaw += 1.0; S.toss.down(); await S.run(0.3); S.T.aim.reach = 4; await S.run(0.1); S.toss.up(); await S.run(3.5); assert.equal(S.T.lying.length, 1); assert.equal(S.T.have('paper'), 0); const l = S.T.lying[0]; Object.assign(S.me, { x: l.x, z: l.z, y: l.y }); await S.run(0.6); assert.equal(S.T.have('paper'), 1); assert.ok(o); S.T.dispose();
});

test('no lantern: the button leads to Maken. A fight, a fall or a scene: no throw, nothing lost', async () => {
  const S = await field({ lanterns: { paper: 0 } }); await S.meet(); S.toss.down(); await S.run(0.4); assert.equal(S.T.aiming, false); S.toss.up(); assert.deepEqual(S.said, ['make']); S.T.dispose();
  const R = await field(); await R.meet(); R.toss.down(); await R.run(0.4); assert.equal(R.T.aiming, true); assert.ok(R.T.slow < 0.5); R.p.dead = 0.3; await R.run(0.05); assert.equal(R.T.aiming, false); R.toss.up(); R.p.dead = 0; R.toss.down(); await R.run(0.4); assert.equal(R.T.aiming, true); R.free(false); await R.run(0.2); assert.equal(R.toss.can, false); assert.equal(R.T.aiming, false); R.toss.up(); await R.run(2); assert.equal(R.asked.length, 0); assert.equal(R.T.have('paper'), 5); R.T.dispose();
});

test('an animal in a lantern belongs to that lantern: no fight, no petting, no second lantern', async () => {
  const S = await field(), o = await S.meet(); S.toss.down(); S.toss.up(); let n = 0; await S.run(3.2, () => { if (o.up == null) return; n++; assert.ok(o.held && !open(o)); assert.notEqual(S.wild.near?.wild.id, o.wild.id); S.toss.down(); assert.equal(S.T.aiming, false); S.toss.up(); }); assert.ok(n > 60, 'held for ' + n + ' pictures'); assert.equal(S.asked.length, 1); S.T.dispose();
});

test('two players in the same land, one animal: both may have it, each uses its own lantern', async () => {
  const db = memoryDb(), core = createCore(db), now = 1.8e12, homes = isles().homes, run = (staff, action, args = {}) => core.run({ staff, action, args, now, roll: () => 0.0001 }); for (const w of ['a', 'b']) { await run(w, 'hello'); await run(w, 'start', { species: 'bambas' }); }
  const q = wildsAt(now, homes)[0], [a, b] = await Promise.all(['a', 'b'].map(w => run(w, 'catch', { wild: q.id, lantern: 'paper', unseen: true }))); assert.ok(a.ok && b.ok && a.creature.id !== b.creature.id); await assert.rejects(run('a', 'catch', { wild: q.id, lantern: 'paper', unseen: false }), e => e.code === 'gone');
});

test('sneaking: from behind and slowly you come close unseen, from the front at a run it sees you far away', async () => {
  const at = async (side, v) => { const S = await field({ temper: 'calm' }), o = await S.meet(12); S.run; const a = o.b.yaw + (side < 0 ? Math.PI : 0); let d = 12, near = null; o.think = 99; for (let i = 0; i < 60 * 14 && d > 1.5; i++) { d -= v * DT; o.b.yaw = a + (side < 0 ? Math.PI : 0); Object.assign(S.me, { x: o.b.x + Math.sin(a) * d, z: o.b.z + Math.cos(a) * d, y: o.b.y, vx: -Math.sin(a) * v, vz: -Math.cos(a) * v }); await S.run(DT); if (near == null && o.seen >= 0.55) near = d; } S.T.dispose(); return near ?? 0; };
  const back = await at(-1, 1.4), front = await at(1, 5.6); assert.ok(front > back + 3, `front ${front.toFixed(1)} m, from behind ${back.toFixed(1)} m`); assert.ok(back < 4, 'behind it: ' + back.toFixed(1));
});

test('every kind of lantern has a shape and words in two languages; old texts about crystals and songs are gone', () => {
  assert.deepEqual(KINDS, ['paper', 'jade', 'gold', 'sky']); assert.ok(NEAR === 16 && SWING < 0.7); for (const l of ['nl', 'zh']) { const t = texts(l); for (const k of ['say.newFriend', 'catch.why', 'catch.saw', 'catch.near', 'catch.full', 'catch.none', 'how.pick', 'how.make', 'how.throw', 'how.throw.key', 'do.make', 'wish.stuff', 'wish.make']) assert.ok(t.has(k), k); for (const k of ['do.befriend', 'do.none', 'do.spar', 'wish.crystal', 'say.away']) assert.ok(!t.has(k), k); }
});

// ------------------------------------------------------------ the hands: a small page of our own
function page() {
  const win = {}, mk = () => { const l = {}, kids = [], cls = new Set(), n = { dataset: {}, style: {}, append(...k) { for (const q of k) { q.up = n; kids.push(q); } }, remove() {}, setPointerCapture() {}, get firstChild() { return (n.first ||= mk()); }, contains: q => { for (let u = q; u; u = u.up) if (u === n) return true; return false; }, closest: () => { for (let u = n; u; u = u.up) if (u.dataset.b) return u; return null; }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
    classList: { add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c), toggle: (c, v = !cls.has(c)) => (v ? cls.add(c) : cls.delete(c)) }, addEventListener(k, f) { (l[k] ||= []).push(f); }, removeEventListener() {}, fire(k, o = {}) { const e = { type: k, target: n, preventDefault() {}, pointerId: 1, pointerType: 'touch', button: 0, buttons: 1, clientX: 0, clientY: 0, ...o }; for (let u = n; u; u = u.up) for (const f of u.all?.[k] || []) f(e); } }; n.all = l; return n; };
  const doc = Object.assign(mk(), { defaultView: win, createElement: mk, hidden: false }); Object.assign(win, mk(), { navigator: {}, performance }); win.all = {}; win.addEventListener = (k, f) => (win.all[k] ||= []).push(f); win.fire = (k, o) => { for (const f of win.all[k] || []) f({ type: k, target: {}, preventDefault() {}, ...o }); }; const root = mk(); root.ownerDocument = doc; return { win, doc, root };
}
test('the hands: a finger, a flick, F, the right mouse button, 1 to 4 and Escape; a lost finger never throws', () => {
  const { win, root } = page(), I = createInput(root, () => ({})), did = [], T = { can: true, aiming: false, down: () => did.push('down'), up: () => { did.push('up'); T.aiming = false; }, off: () => { did.push('off'); T.aiming = false; }, flick: dx => (Math.abs(dx) > 24 ? (did.push('flick'), true) : false), kind: n => did.push('kind' + n) }, say = () => did.splice(0).join(' '); I.toss(T); I.attach(); const b = I.where('throw'), L = {};
  b.fire('pointerdown'); b.fire('pointerup'); assert.equal(say(), 'down up'); b.fire('pointerdown'); b.fire('pointermove', { clientX: -30 }); b.fire('pointerup'); assert.equal(say(), 'down flick off'); b.fire('pointerdown'); b.fire('pointercancel'); assert.equal(say(), 'down off');
  b.fire('pointerdown'); T.aiming = true; b.fire('pointermove', { clientX: 20, clientY: -10 }); I.look(L); assert.deepEqual([L.lookX, L.lookY], [20, -10]); I.reset(); b.fire('pointerup'); assert.equal(say(), 'down off');
  win.fire('keydown', { code: 'KeyF' }); win.fire('keydown', { code: 'KeyF', repeat: true }); T.aiming = true; win.fire('pointermove', { pointerType: 'mouse', pointerId: 9, movementX: 7, movementY: 3 }); I.look(L); assert.equal(L.lookX, 7); win.fire('keydown', { code: 'Digit2' }); win.fire('keyup', { code: 'KeyF' }); assert.equal(say(), 'down kind1 up');
  win.fire('keydown', { code: 'KeyF' }); win.fire('keydown', { code: 'Escape' }); win.fire('keyup', { code: 'KeyF' }); assert.equal(say(), 'down off'); win.fire('keydown', { code: 'KeyF' }); win.fire('blur'); win.fire('keyup', { code: 'KeyF' }); assert.equal(say(), 'down off'); T.can = false; b.fire('pointerdown'); b.fire('pointerup'); win.fire('keydown', { code: 'KeyF' }); win.fire('keyup', { code: 'KeyF' }); assert.equal(say(), '', 'in a fight there is nothing to hold');
});
