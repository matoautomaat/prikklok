// WOLKENTUIN: the small map at the top left (web/sky/echo/minimap.js) and the painting it borrows from the big one (map.js), without a screen:
// where a mark comes, that the land is painted once and then only moved, that it goes away where it should, and that every land can be painted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { createMap } from '../../web/sky/echo/map.js';
import { createProfile } from '../../web/sky/profile.js';
import { texts } from '../../web/sky/texts.js';
import { LANDS, openPlace, placeOf } from '../../web/sky/courses.js';
import { makeCourse as isles } from '../../web/sky/places/isles.js';

let drawn = 0; // everything that is done to a picture is counted
const pen = () => new Proxy({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }, { get: (o, k) => o[k] ?? ((...a) => { drawn++; for (const v of a) if (typeof v === 'number') assert.ok(Number.isFinite(v), String(k)); }), set: (o, k, v) => { if (typeof v === 'number') assert.ok(Number.isFinite(v), String(k)); return true; } });
class El { constructor(tag) { this.tag = tag; this.kids = []; this.style = { setProperty(k, v) { this[k] = v; }, removeProperty(k) { delete this[k]; } }; this.dataset = {}; this.cls = new Set(); this.classList = { toggle: (k, v) => (v ? this.cls.add(k) : this.cls.delete(k)), contains: k => this.cls.has(k) }; if (tag === 'canvas') this.getContext = () => (this.pen ??= pen()); }
  get children() { return this.kids; } get firstChild() { return this.kids[0]; } get lastChild() { return this.kids.at(-1); } append(e) { e.up = this; this.kids.push(e); } insertBefore(e, b) { e.up = this; this.kids.splice(this.kids.indexOf(b), 0, e); } remove() { if (this.up) this.up.kids.splice(this.up.kids.indexOf(this), 1); } setAttribute() {} getBoundingClientRect() { return { left: 14, right: 124, top: 10, bottom: 120 }; }
  set innerHTML(h) { this.kids = []; if (h.includes('sky-mini-in')) { const a = new El('span'), b = new El('i'); a.append(new El('i')); b.append(new El('i')); b.append(new El('i')); this.append(a); this.append(b); this.append(new El('i')); } } }
const win = { innerWidth: 844, innerHeight: 390, performance, listeners: {}, addEventListener(k, f) { this.listeners[k] = f; }, removeEventListener(k) { delete this.listeners[k]; } }, doc = { defaultView: win, createElement: t => new El(t) }; globalThis.document = doc;
const { createMinimap, sizeFor, perMetre, spot } = await import('../../web/sky/echo/minimap.js');

const C = isles(); C.key = 'isles';
function game(more = {}) {
  const hud = new El('div'), root = new El('div'), frames = [], me = { x: 1, y: 2, z: 13, yaw: 3 }, on = { hide: false, goal: null, friends: null }, save = createProfile('m', { getItem: () => null, setItem() {} }); root.ownerDocument = doc; root.querySelector = () => hud; save.visit('camp');
  const m = createMinimap({ C, me, root, save, store: { state: { temples: {} } }, w: { camera: null }, you: { who: 'bo' }, ui: { t: texts('nl'), icon: () => '', each: f => { frames.push(f); return () => frames.splice(frames.indexOf(f), 1); } }, goal: () => on.goal, friends: () => null, boat: () => ({ x: 23, z: 40 }), night: () => 0, hide: () => on.hide, ...more });
  const go = n => { for (let i = 0; i < n; i++) for (const f of frames) f(1 / 60); }, ready = () => { for (let i = 0; i < 5000 && !m.on; i++) go(1); assert.ok(m.on); }; return { m, me, on, save, root, go, ready, frames, hud };
}

test('the size: 88 on a phone however it is held, 136 on a PC (the owner, 25-12: 110 and 164 were too big), smaller on the smallest', () => {
  assert.equal(sizeFor(844, 390), 88); assert.equal(sizeFor(390, 844), 88); assert.equal(sizeFor(1920, 1080), 136); assert.equal(sizeFor(1366, 650), 136); assert.ok(sizeFor(568, 320) < 80); assert.ok(44 / perMetre(88) > 30 && 68 / perMetre(136) > 39);
});

test('a mark: over the land when near, on the rim in the right direction when far, never outside', () => {
  const me = { x: 10, z: -5 }; assert.deepEqual(spot(10, -5, me, 92, 1.25), { x: 46, y: 46, far: false }); const n = spot(10, -500, me, 92, 1.25); assert.ok(n.far && n.x === 46 && n.y < 10 && n.y > 0, 'north is up'); assert.ok(spot(500, -5, me, 92, 1.25).x > 80, 'east is right');
  for (let i = 0; i < 40; i++) { const s = spot(10 + Math.sin(i) * i * 9, -5 + Math.cos(i) * i * 9, me, 92, 1.25); assert.ok(Math.hypot(s.x - 46, s.y - 46) <= 39.01); }
});

test('the land is painted once and then only moved, smoothly; only finding the moon isle paints it anew', () => {
  const { m, me, go, ready, save, frames } = game(); ready(); const land = m.land, was = drawn, first = land.style.transform; assert.ok(land.width * land.height * 4 < 4e6, `${(land.width * land.height * 4 / 1e6).toFixed(1)} MB`);
  let last = null, far = 0; for (let i = 0; i < 300; i++) { me.x += 0.13; me.yaw += 0.01; go(1); const x = +land.style.transform.match(/\((-?[\d.]+)px/)[1]; if (last != null) far = Math.max(far, Math.abs(x - last)); last = x; } assert.equal(drawn, was, 'nothing is drawn while you walk'); assert.notEqual(land.style.transform, first); assert.ok(far < 0.35, `a step of ${far}`);
  save.visit('grove'); go(600); assert.equal(m.land, land, 'an isle you see already has its colours'); save.visit('moon'); for (let i = 0; i < 5000 && m.land === land; i++) go(1); assert.notEqual(m.land, land); assert.equal(land.width, 0, 'the old picture leaves the memory'); m.dispose(); assert.equal(frames.length, 0); assert.equal(win.listeners.resize, undefined);
});

test('it goes away indoors, on a ride and when you say so in the book, and it comes back; then the room under the book is free', () => {
  const { m, on, go, ready, save, root } = game(); ready(); assert.equal(root.style['--mini'], '94px'); on.hide = true; go(20); assert.ok(m.el.hidden); assert.equal(root.style['--mini'], '0px'); on.hide = false; go(20); assert.ok(!m.el.hidden);
  save.set({ minimap: false }); go(20); assert.ok(m.el.hidden); save.set({ minimap: true }); go(20); assert.ok(!m.el.hidden); win.innerWidth = 1920; win.innerHeight = 1080; win.listeners.resize(); assert.equal(m.size, 136); assert.equal(root.style['--mini'], '142px'); win.innerWidth = 844; win.innerHeight = 390; m.dispose(); assert.equal(root.style['--mini'], undefined);
  assert.equal(createProfile('new', { getItem: () => null, setItem() {} }).settings.minimap, true); assert.equal(createProfile('old', { getItem: () => '{"settings":{"sfx":0.3}}', setItem() {} }).settings.minimap, true, 'an old save gets it too'); for (const l of ['nl', 'zh']) assert.ok(texts(l).has('minimap'));
});

test('the arrow turns with you, the beam with where you look; the land is as sharp as a phone shows it', () => {
  const E = Array(16).fill(0); E[10] = 1; const { m, me, go, ready } = game({ w: { camera: { matrixWorld: { elements: E } } } }); ready(); const [beam, way] = m.el.children[1].children.length === 2 ? m.el.children[1].children : m.el.kids.find(k => k.kids.length === 2 && k.tag === 'i').kids;
  me.yaw = Math.PI; go(2); assert.equal(way.style.transform, 'rotate(0.000rad)', 'to the north: up'); me.yaw = Math.PI / 2; go(2); assert.equal(way.style.transform, 'rotate(1.571rad)', 'to the east: right');
  assert.match(beam.style.transform, /^rotate\(-?0\.000rad\)$/, 'the camera looks north'); E[10] = 0; E[8] = -1; go(2); assert.equal(beam.style.transform, 'rotate(1.571rad)', 'the camera looks east');
  assert.ok(m.land.width / parseFloat(m.land.style.width) >= 2.7, `${m.land.width} for ${m.land.style.width}: dots of the painting per point on the screen`); m.dispose();
});

test('the marks: the restaurant always, the goal while there is one, temples only on isles you have seen', () => {
  const { m, on, go, ready, save, me } = game(); ready(); go(20); assert.ok(m.pins.has('resto') && m.pins.get('resto').far && !m.pins.has('goal')); on.goal = { x: me.x + 5, z: me.z }; go(20); assert.ok(m.pins.get('goal').on && !m.pins.get('goal').far); assert.match(m.pins.get('goal').i.style.translate, /^\d/, 'moved with translate: a transform would be turned by its rotate'); assert.ok(!m.pins.get('goal').i.style.transform); on.goal = null; go(20); assert.ok(!m.pins.has('goal'));
  const q = C.temples.find(o => !save.areas.includes(o.area)); assert.ok(!m.pins.has('t' + q.id)); save.visit(q.area); go(20); assert.ok(m.pins.has('t' + q.id)); m.dispose();
});

test('the travel ship is always on the map: in every land beside your arrow where you arrive, and on the rim when it is far', async () => {
  for (const k of LANDS) { const L = k === 'isles' ? C : (await openPlace(placeOf(k))).makeCourse({ level: 2 }), H = L.harbour.ship, D = L.start; for (const [size, face, mark] of [[88, 7.5, 8], [136, 10, 10.5]]) { const s = spot(H.x, H.z, D, size, perMetre(size)); assert.ok(Math.hypot(s.x - size / 2, s.y - size / 2) > (face + mark) * 0.8, `${k} ${size}: under your arrow`); } }
  const { m, go, ready, me } = game(); ready(); me.x = 200; go(20); assert.ok(m.pins.get('boat').on && m.pins.get('boat').far); m.dispose();
});

test('every land can be painted, a little at a time', async () => {
  for (const k of LANDS) { const L = k === 'isles' ? C : (await openPlace(placeOf(k))).makeCourse({ level: 2 }); L.key = k; const M = createMap(L), j = M.art(L.areas.map(a => a.key), 2.5); let n = 0, r; while (!(r = j.next()).done) n++; assert.ok(n > 5, `${k}: ${n} pieces`); assert.ok(r.value.width > 100 && r.value.width * r.value.height * 4 < 4e6, k); }
  const f = new URL('../../web/sky/assets/people/minimap.webp', import.meta.url); assert.ok(existsSync(f) && statSync(f).size < 20e3, 'the five faces');
});

test('the great coast: every country its own colour, and the names of the main places stand on the land', async () => {
  const K = (await openPlace(placeOf('skerry'))).makeCourse({ level: 2 }), { tone, names, planks } = K.chart, seen = new Set(K.areas.map(a => tone(a.x, a.z).join())); assert.ok(seen.size >= 9, 'colours: ' + seen.size); assert.notDeepEqual(tone(-83, -190), tone(80, -90)); assert.notDeepEqual(tone(80, -90), tone(170, 26));
  for (const [x, z, en, zh] of names) { assert.ok(K.solids.some(s => s.kind === 'land' && s.y > -30 && s.sd(x, z) < 0), en); assert.match(zh, /^[\u4e00-\u9fff]+$/); } assert.ok(Math.hypot(planks[0].x1 - planks[0].x0, planks[0].z1 - planks[0].z0) > 50);
});

test('an animal you can tame has its own head on the small map; the nearest shows the way from the rim, and it goes when it is yours', () => {
  const state = { temples: {}, creatures: [], homes: {} }, { m, me, go, ready } = game({ store: { state } }); me.x = 18; me.z = -10; ready(); go(40); const on = () => [...m.pins].filter(([k, q]) => k[0] === 'a' && q.on).map(([k]) => k.slice(1)), rim = () => [...m.pins].filter(([k, q]) => k[0] === 'a' && q.rim).map(([k]) => k.slice(1));
  assert.ok(on().includes('dakko')); assert.deepEqual(rim(), ['dakko']); assert.ok(on().length <= 5, 'calm: ' + on()); state.homes.dakko = { n: 1 }; go(40); assert.ok(!m.pins.has('adakko'), 'yours is gone'); assert.equal(rim().length, 1); me.x = 900; go(40); assert.deepEqual(on(), [], 'too far: nobody'); m.dispose();
});

test('a phone that saves: land and marks move together, at most ten times a second, and the arrow with every picture', () => {
  for (const saver of [true, false]) { const g = game(); g.ready(); g.save.set({ saver }); g.root.cls.add('is-touch'); g.go(30); let land = 0, turns = 0, apart = 0, was = '', arrow = ''; const way = g.m.el.kids.at(-2).lastChild, boat = g.m.pins.get('boat');
    for (let i = 0; i < 120; i++) { g.me.x += .15; g.me.yaw += .03; const at = boat.i.style.translate; g.go(1); const moved = g.m.land.style.transform !== was; if (moved) { land++; was = g.m.land.style.transform; } if (!moved && boat.i.style.translate !== at) apart++; if (way.style.transform !== arrow) { turns++; arrow = way.style.transform; } }
    if (saver) { assert.ok(land >= 18 && land <= 21, `${land} moves in two seconds`); assert.equal(apart, 0, 'never one without the other'); } else assert.ok(land > 50, 'without the saver as before: ' + land); assert.ok(turns >= 118, 'the arrow: ' + turns); }
});
