// WOLKENTUIN: who lives on the isles. The real world and the real steering, with creatures that are only numbers:
// how they walk, come to you, follow you, live at home, and the song that makes a friend.
//   node --test tests/sky/life.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { poseCourse } from '../../web/sky/kit.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createWild } from '../../web/sky/echo/wild.js';
import { createPack } from '../../web/sky/echo/pack.js';
import { createHome } from '../../web/sky/echo/home.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { THINGS } from '../../web/sky/echo/rules/core.js';

// The clock of these tests is the time in the game. What the packs do goes by the clock (wild.js), so with the real one the result hung on the minute at which you ran them.
let now = 1.8e12; Date.now = () => now;
const DT = 1 / 60, LONG = { hop: 0.62, call: 1.5, happy: 1.35, eat: 2.2, look: 1.7, play: 2.5, wake: 1.5 };
const isles = () => { const C = makeCourse({}); poseCourse(C, 0); return C; };
function creatures() { // beasts.js without a picture
  const live = []; let T = 0;
  return { live, ready: () => true, load: () => Promise.resolve(), update(dt) { T += dt; }, free(B) { live.splice(live.indexOf(B), 1); }, make(id, stage) {
    const B = { id, stage, r: 0.32, h: 0.55, until: 0, did: [], veil: 0, size: 1, light: 0, get busy() { return T < this.until; }, root: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, visible: true }, place(x, y, z, yaw) { Object.assign(this.root.position, { x, y, z }); this.root.rotation.y = yaw; return this; },
      walk() {}, do(n, o) { this.did.push(n); this.until = T + (LONG[n] || 0); o?.then?.(); }, mood() {}, lookAt() {}, glow(k) { this.light = k; }, fade(k) { this.veil = k; }, scale(k) { this.size = k; } }; live.push(B); return B; } };
}
function stage(at, tier = 'medium') {
  const C = isles(), beasts = creatures(), me = { ...(at || C.start), vx: 0, vz: 0 }, W = { ev: [], t: 0 }, w = { tier, camera: null, fx: { burst() {} }, scene: { add() {}, remove() {} } }, nav = createNav(C), S = { C, beasts, me, W, w, nav, parts: [], t: 0,
    run(sec, each) { for (let i = 0; i < sec * 60; i++) { S.t += DT; now += DT * 1000; beasts.update(DT); for (const p of S.parts) p.update(DT, S.t); W.ev.length = 0; each?.(); } me.vx = me.vz = 0; },
    walk(x, z, v, each) { const n = Math.max(1, Math.round(Math.hypot(x - me.x, z - me.z) / v * 60)), dx = (x - me.x) / n, dz = (z - me.z) / n; for (let i = 0; i < n; i++) { me.x += dx; me.z += dz; me.vx = dx * 60; me.vz = dz * 60; const f = nav.floor(me.x, me.z, me.y + 0.6); if (f > -1e9) me.y = f; S.run(DT, each); me.vx = dx * 60; me.vz = dz * 60; } me.vx = me.vz = 0; } };
  return S;
}
const three = [{ id: 'a', species: 'vonkel', stage: 0, temper: 'playful' }, { id: 'b', species: 'porsela', stage: 0, temper: 'proud' }, { id: 'c', species: 'mosso', stage: 0, temper: 'shy' }];
const far = (o, me) => Math.hypot(o.b.x - me.x, o.b.z - me.z);

test('a body walks round what stands in its way and never leaves the ground', () => {
  const C = isles(), nav = createNav(C), b = nav.join({ r: 0.32, h: 0.55, x: 1, y: 2.2, z: 7 });
  for (const p of C.spots.filter(p => p.y > 2)) { nav.put(b, 1, 2.2, 7); nav.go(b, p.x - 1, p.z, 2); let i = 0; while (b.going && i++ < 1200) { nav.move(b, DT, null); assert.ok(nav.floor(b.x, b.z, b.y + 0.3) > -1e9); } assert.ok(Math.hypot(b.x - p.x + 1, b.z - p.z) < 0.5, 'gets to ' + p.id); }
});

test('the wild ones: only a few at once, on their feet; a curious one comes when you stand still, who said goodbye goes', () => {
  const S = stage(), { C, beasts, nav } = S, wild = createWild({ ...S, sky: () => ({ phase: 'morning', weather: 'clear' }) }); S.parts.push(wild); wild.set(wildsAt(1.8e12, C.homes));
  let off = 0, most = 0; S.run(40, () => { most = Math.max(most, beasts.live.length); for (const o of wild.list.values()) if (o.B && !o.b.wing && !o.b.J.on && !(nav.floor(o.b.x, o.b.z, o.b.y + 0.3) > -1e9)) off++; });
  assert.ok(beasts.live.length >= 4 && most <= (([...wild.list.values()].some(q => q.B && q.wild.herd)) ? 11 : 8) /* PACKS: a pack is shown whole or not at all, so at most three more */, `${most} at once`); assert.equal(off, 0);
  // more of them live here now and some are busy with each other: most of the curious ones still come to look
  const curious = w => [...w.list.values()].filter(q => q.B && q.temper.bold > 0.3 && q.pose !== 'sleep').map(q => q.wild.id), seen = curious(wild).length; let came = 0, asked = 0; assert.ok(seen >= 2); wild.dispose(); assert.equal(nav.bodies.length, 0);
  const visit = (S, w, id) => { const q = w.list.get(id), { me } = S; me.x = q.b.x + 9; me.z = q.b.z; me.y = q.b.y; S.walk(q.b.x + 4, q.b.z, 1.2); S.run(16); return far(q, me) < 3.2; }; let one = null;
  const field = at => { now = at; const T = stage(), w = createWild({ ...T, sky: () => ({ phase: 'morning', weather: 'clear' }) }); T.parts.push(w); w.set(wildsAt(at, C.homes)); T.run(40); return [T, w]; };
  for (let k = 0; k < 8; k++) { const at = 1.8e12 + k * 420000, [, f] = field(at), ids = curious(f); f.dispose(); for (const id of ids) { const [T, w] = field(at); asked++; if (w.list.get(id)?.B && visit(T, w, id)) { came++; one ||= { id, at }; } w.dispose(); } } // PACKS: of one moment only two or three are curious, so eight moments
  assert.ok(asked >= 10 && came * 2 >= asked, `${came} of ${asked} came to look`);
  const [T, w] = field(one.at); assert.ok(visit(T, w, one.id)); assert.ok(w.near?.wild.id); const o = w.list.get(one.id);
  const born = w.take(o.wild.id); assert.equal(born.species, o.wild.species); T.run(3); assert.equal(w.at(o.wild.id), null); w.dispose(); assert.equal(T.nav.bodies.length, 0);
});

test('the one you fight with never vanishes: not when its time is over, not when it was just leaving to make room', () => {
  const S = stage(), { C, me } = S, wild = createWild({ ...S, sky: () => ({ phase: 'morning', weather: 'clear' }) }); S.parts.push(wild); const l = wildsAt(1.8e12, C.homes); wild.set(l); S.run(20);
  for (const how of ['time', 'room', 'going']) { const o = [...wild.list.values()].find(q => q.B && !q.bye && !q.out); assert.ok(o); const B = o.B, id = o.wild.id; me.x = o.b.x + 2; me.z = o.b.z; me.y = o.b.y; if (how === 'room') o.out = true; if (how === 'going') wild.set(l.filter(q => q.id !== id)); wild.hold(id, true); if (how === 'time') wild.set(l.filter(q => q.id !== id)); S.run(45); assert.equal(wild.at(id), B, how + ': gone in the middle of the fight'); wild.hold(id, false); wild.set(l); }
  wild.dispose();
});

test('a shy one: a run makes it go and says how to do it better, standing still brings it to you', () => {
  const S = stage(), told = [], { C, me } = S, wild = createWild({ ...S, sky: () => ({ phase: 'morning', weather: 'clear' }), help: k => told.push(k) }); S.parts.push(wild); const l = wildsAt(1.8e12, C.homes).map(q => ({ ...q, temper: 'shy' })); wild.set(l); S.run(10);
  const o = [...wild.list.values()].find(q => q.B && q.pose !== 'sleep' && !q.b.wing); assert.ok(o); const { x, z } = o.b; me.x = x + 10; me.z = z; me.y = o.b.y; S.run(1); S.walk(o.b.x + 4, o.b.z, 6); assert.ok(told.includes('say.shy'));
  S.run(4); me.x = o.b.x + 6; me.z = o.b.z; let best = 99; S.run(30, () => { best = Math.min(best, far(o, me)); }); assert.ok(best < 2.6, 'it came: ' + best.toFixed(1)); wild.dispose();
});

test('companions keep up over every road, each in its own place, and never stand in you', () => {
  const S = stage(), { C, me } = S, pack = createPack(S); S.parts.push(pack); pack.set(three); S.run(3); assert.equal(new Set(pack.list.map(o => o.role)).size, 3); assert.equal(pack.list[0].role.key, 'scout'); assert.equal(pack.list[2].role.key, 'dawdler');
  let sum = 0, n = 0, inside = 0, lost = 0; const was = new Map();
  for (const T of C.trails) { [me.x, me.y, me.z] = T.pts[0]; S.run(2); for (const q of T.pts.slice(1)) S.walk(q[0], q[2], 6, () => { for (const o of pack.list) { const d = far(o, me); sum += d; n++; if (d < o.b.r + 0.1 && Math.abs(o.b.y - me.y) < 0.8) inside++; if (o.puff && !was.get(o)) lost++; was.set(o, o.puff); } }); }
  assert.ok(sum / n < 6, 'they stay near: ' + (sum / n).toFixed(1) + ' m'); assert.ok(inside / n < 0.004, `inside you ${inside} of ${n}`); assert.ok(lost < 12, 'puffs of light: ' + lost);
  S.run(9); const came = new Set(); S.run(10, () => { for (const o of pack.list) if (far(o, me) < 4) came.add(o); }); assert.equal(came.size, 3, 'they come to you when you stand still, the dawdler in its own time'); pack.dispose(); assert.equal(S.nav.bodies.length, 0);
});

test('hopelessly far away it comes back in a puff of light', () => {
  const S = stage(), { me } = S, pack = createPack(S); S.parts.push(pack); pack.set(three); S.run(3); me.x += 0; me.z = 30; me.y = S.nav.floor(me.x, 30, 6); if (!(me.y > -1e9)) { me.x = -14; me.z = -20; me.y = 0; } S.run(5); for (const o of pack.list) assert.ok(far(o, me) < 6 && o.fade === 1, far(o, me).toFixed(1));
});

test('one of them points at what lies hidden, once', () => {
  const S = stage(), { me } = S, pack = createPack(S), f = { id: 'is_dish1', kind: 'dish', x: -16, y: 2.2, z: -6.4 }; S.parts.push(pack); S.nav.finds = [{ f, gone: false }]; me.x = f.x + 7; me.z = f.z; me.y = 2.2; pack.set(three); S.run(2.5); const o = pack.list.find(q => q.mode === 'point'); assert.ok(o, 'somebody noticed'); S.run(3);
  assert.ok(Math.hypot(o.b.x - f.x, o.b.z - f.z) < 7); S.nav.finds[0].gone = true; S.run(0.5); assert.equal(o.mode, ''); S.nav.finds[0].gone = false; S.run(8); assert.ok(!pack.list.some(q => q.mode === 'point'));
});

test('while Pet is on your screen the one you may stroke waits for your hand; afterwards it goes its own way again', () => {
  // measured the same way without waiting: at least one of the three walks off within a minute, or this says nothing
  const off = wait => { const S = stage(), { me } = S, pack = createPack(S); S.parts.push(pack); pack.set(three); S.run(9); let gone = 0; for (const o of pack.list) { for (let i = 0; i < 40 && (pack.going(o.id) || o.B.busy); i++) S.run(0.25); const x = o.b.x, z = o.b.z; let far_ = 0; S.run(60, () => { if (wait) pack.stay(o.id); far_ = Math.max(far_, Math.hypot(o.b.x - x, o.b.z - z)); }); if (far_ > 0.35) gone++; } pack.dispose(); return gone; };
  assert.ok(off(false) > 0, 'without waiting they walk about'); assert.equal(off(true), 0, 'it walked away under your thumb');
});

test('in a battle somebody else may move them; afterwards they walk on from there', () => {
  const S = stage(), { me } = S, pack = createPack(S); S.parts.push(pack); pack.set(three); S.run(3); pack.calm(true); S.run(1); const B = pack.at('a'); B.place(me.x + 4, me.y, me.z - 3, 1); S.run(0.5); assert.equal(B.root.position.x, me.x + 4, 'left alone'); pack.calm(false); S.run(DT); assert.ok(Math.hypot(B.root.position.x - me.x - 4, B.root.position.z - me.z + 3) < 0.4); S.run(6); assert.ok(far(pack.list[0], me) < 4);
  pack.set([{ ...three[0], stage: 1 }, three[1]]); assert.equal(pack.at('a').stage, 1); assert.equal(pack.at('c'), null);
});

const ten = ['vonkel', 'theepo', 'porsela', 'zijdra', 'bambas', 'mosso', 'vliero', 'tingel', 'dakko', 'lumi'].map((species, i) => ({ id: 'c' + i, species, stage: 0, temper: ['playful', 'calm', 'brave', 'shy', 'proud'][i % 5], hearts: i % 6 }));
test('at home they sleep, play and use every kind of thing you put down', () => {
  const used = new Set(), done = new Set(); let off = 0, sleepy = 0, n = 0;
  for (let k = 0; k < THINGS.length; k += 6) {
    const S = stage(null, 'high'), home = createHome({ ...S, sky: () => ({ phase: 'morning', weather: 'clear' }) }); S.parts.push(home); home.set(ten, Object.fromEntries(THINGS.slice(k, k + 6).map((t, i) => ['p' + (i + 1), t])));
    S.run(420, () => { n++; let z = 0; for (const o of home.list) { if (!o.B) continue; if (o.use && o.pose + (o.s?.k || '')) used.add(o.use.item); done.add(o.mode || o.pose || o.s?.k); if (o.pose === 'sleep') z++; if (!o.up && !o.b.J.on && !(S.nav.floor(o.b.x, o.b.z, o.b.y + 0.3) > -1e9)) off++; } if (z) sleepy++; });
    assert.ok(S.beasts.live.length <= 8); home.dispose(); assert.equal(S.nav.bodies.length, 0);
  }
  assert.equal(off, 0); assert.deepEqual([...used].sort(), [...THINGS].sort()); for (const k of ['tag', 'perch', 'ride', 'go']) assert.ok(done.has(k), k); assert.ok(sleepy / n > 0.5, 'somebody sleeps');
});

test('you come home: they come to you, and you pet and feed one', () => {
  const S = stage(null, 'high'), { me } = S, home = createHome({ ...S, sky: () => ({ phase: 'morning', weather: 'clear' }) }); S.parts.push(home); home.set(ten, { p7: 'swing' }); S.run(8); me.x = 90; S.run(25); assert.equal(S.beasts.live.length, 0, 'nobody is made while you are far away');
  me.x = 0; me.z = -2; me.y = 2.2; S.run(8); assert.ok(home.list.filter(o => o.B && far(o, me) < 4).length >= 2); const q = home.near; assert.ok(q && q.d < 2.6); const id = q.creature.id, B = home.at(id); home.pet(id); S.run(1.5); assert.ok(B.did.some(d => d === 'happy' || d === 'play')); home.feed(id); S.run(4); assert.ok(B.did.includes('eat'));
});

test('who goes along starts from where it stood, and a thing you put down stands in your way', () => {
  const S = stage({ x: 1, y: 2.2, z: 6 }, 'high'), pack = createPack(S), home = createHome({ ...S, sky: () => ({ phase: 'morning', weather: 'clear' }) }); S.parts.push(pack, home); home.set(ten, { p5: 'mill' }); S.run(4); const p = S.C.spots.find(q => q.id === 'p5'); assert.ok(!S.nav.free(p.x, p.y + 0.3, p.z, 0.3), 'the mill is solid');
  const o = home.list.find(q => q.B && far(q, S.me) < 12), at = { ...o.b }; pack.set([o.c]); home.set(ten.filter(c => c.id !== o.id), {}); S.run(DT * 2); const B = pack.at(o.id); assert.ok(B && Math.hypot(B.root.position.x - at.x, B.root.position.z - at.z) < 0.5); assert.equal(home.at(o.id), null); assert.ok(S.nav.free(p.x, p.y + 0.3, p.z, 0.3), 'and gone again');
});

test('one whose time is over does not stand before you where no blow counts: come near and it slips away', () => {
  const S = stage(), { C, me } = S, eye = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; S.w.camera = { matrixWorld: { elements: eye }, fov: 60, aspect: 2 }; const wild = createWild({ ...S, sky: () => ({ phase: 'morning', weather: 'clear' }) }); S.parts.push(wild); const l = wildsAt(1.8e12, C.homes); wild.set(l); S.run(20);
  const o = [...wild.list.values()].find(q => q.B && !q.bye && !q.out); assert.ok(o); const id = o.wild.id; me.x = o.b.x + 2; me.z = o.b.z; me.y = o.b.y; wild.set(l.filter(q => q.id !== id)); assert.ok(o.bye);
  let t = 0; const look = () => { eye[12] = o.b.x; eye[13] = o.b.y + 1; eye[14] = o.b.z + 6; }; look(); S.run(12, () => { if (wild.at(id)) { t += DT; me.x = o.b.x + 2; me.z = o.b.z; look(); } }); assert.ok(t > .8, 'it says goodbye first: ' + t.toFixed(1)); assert.ok(t < 5, t.toFixed(1) + ' s in your way'); wild.dispose();
});
