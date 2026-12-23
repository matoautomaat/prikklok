// The haunted house lives: the real life (echo/haunt.js), course, rules and lens, with cardboard for the picture and the figures. Every fright runs from
// start to end, scary and soft, and somebody lights the five candles and sits down at the table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import * as P from '../../web/sky/places/haunt.js';
import * as RU from '../../web/sky/echo/haunt_rules.js';

const fake = { 'haunt_house.js': 'export const SIGN = { x: 3.4, z: 26.2, yaw: 0.25 }; export const createHouse = o => globalThis.CARD.house(o);', 'folk.js': 'export const createFolk = o => globalThis.CARD.folk(o);' };
registerHooks({ resolve(s, c, next) { const n = s.split('/').pop(); return c.parentURL?.endsWith('echo/haunt.js') && fake[n] ? { url: 'card:' + n, shortCircuit: true } : next(s, c); }, load(u, c, next) { return u.startsWith('card:') ? { format: 'module', source: fake[u.slice(5)], shortCircuit: true } : next(u, c); } });
const el = () => { const e = { className: '', style: {}, dataset: {}, children: [], offsetWidth: 100, classList: { add() { }, remove() { }, toggle() { } }, append(...q) { e.children.push(...q); }, remove() { e.gone = true; }, addEventListener(n, f) { e['on' + n] = f; }, closest: () => null }; Object.defineProperty(e, 'innerHTML', { set(v) { for (let i = (v.match(/<i>/g) || []).length; i > 0; i--) e.children.push(el()); } }); return e; };
globalThis.document = { createElement: el, head: el() }; globalThis.innerWidth = 390; globalThis.innerHeight = 844; const kept = {}; globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem(k, v) { kept[k] = String(v); } };
const said = [], figures = [];
globalThis.CARD = {
  house: () => { const H = { zone: 'out', sees: new Set(RU.ZONES.concat('out')), warm: {}, dim: {}, stones: [], doors: Object.fromEntries(P.DOORS.map(d => [d.id, { ...d, open: 0, shut: 0 }])), halos: { start() { }, add(...a) { assert.ok(a.slice(0, 4).every(Number.isFinite), 'a halo that is nowhere'); }, end() { } }, WARMC: [1, 0.7, 0.4], put: n => { const o = new THREE.Object3D(); o.name = n; o.userData.k = 1; return o; }, top: () => 0, puff(x, y, z) { assert.ok([x, y, z].every(Number.isFinite), 'a puff that is nowhere'); }, dispose() { H.gone = true; }, update(dt, o) { const r = RU.roomAt(o.me.x, o.me.y, o.me.z); H.zone = r ? RU.ZONE(r) : 'out'; for (const z of H.sees) H.warm[z] = o.warm(z); } }; return H; },
  folk: () => ({ make(kind) { const p = { x: 0, y: 0, z: 0 }, a = { kind, shown: 1, on: true, set(x, y, z, yaw) { assert.ok([x, y, z, yaw].every(Number.isFinite), kind + ' is nowhere'); Object.assign(p, { x, y, z }); return a; }, play(m) { a.move = m; return a; }, look: () => a, fade(k) { assert.ok(Number.isFinite(k)); a.shown = k; return a; }, glow: () => a, mood: () => a, talk: () => a, at: () => ({ x: p.x, y: p.y + 1, z: p.z }), show(v) { a.vis = v; return a; }, remove() { }, p }; figures.push(a); return a; }, update() { }, dispose() { } }),
};
async function world(soft) {
  const { createHaunt } = await import('../../web/sky/echo/haunt.js'); kept['wolkentuin.haunt.1.me'] = JSON.stringify({ soft, lit: [], seed: 5 }); figures.length = said.length = 0;
  const camera = new THREE.PerspectiveCamera(60, 390 / 844, 0.05, 400), C = P.makeCourse(), me = { x: 0, y: 0, z: 30, yaw: Math.PI }, each = [], cam = { now: { x: 0, y: 0, z: 30, yaw: Math.PI, pitch: 0.2, dist: 4 }, yaw: Math.PI, indoors: 0, view: null }, hops = [], clock = { t: 0 };
  const ui = { layer: el, say: s => said.push(s), each(f) { each.push(f); return () => each.splice(each.indexOf(f), 1); }, t: k => k }, w = { camera, scene: new THREE.Scene(), fx: {}, look: {}, lampsOf() { }, veil: 0, hush: 0 }, look = { U: { lamps: { value: [new THREE.Vector4()] } } };
  const X = { w, C, cam, ui, me, look, t: k => { assert.ok(P.TEXTS[k] || !k.startsWith('haunt.'), 'no word for ' + k); return k; }, lang: 'nl', p: me, hop: q => hops.push(q), save: { tell() { } }, duel: async () => ({ won: true }), show: async f => { await f(); } };
  const L = createHaunt(X); await L.first(); const T = globalThis.setTimeout;
  const go = (x, y, z, yaw) => { Object.assign(me, { x, y, z, yaw }); Object.assign(cam.now, { x, y, z, yaw }); L.fear.hush(1e6); }, tick = (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) { clock.t += dt; const q = cam.now; camera.position.set(q.x - Math.sin(q.yaw) * 3, q.y + 1.8, q.z - Math.cos(q.yaw) * 3); camera.lookAt(q.x + Math.sin(q.yaw) * 3, q.y + 1, q.z + Math.cos(q.yaw) * 3); camera.updateMatrixWorld(); L.update(dt, dt); L.pose(me, X); for (const f of each) f(dt, clock.t); assert.ok(camera.position.toArray().every(Number.isFinite), 'the lens is nowhere'); } };
  return { L, C, X, me, cam, camera, go, tick, hops, T };
}
const SPOTS = { wall: ['library'], figure: ['run'], follow: ['jars'], portrait: ['landing', undefined, -2.42], door: ['library'], hands: ['pond'], rocker: ['child', undefined, -0.24], whisper: ['music'], trunk: ['trunk'], face: ['nook'] };
for (const soft of [false, true]) test(`every fright runs from start to end (${soft ? 'soft' : 'scary'})`, async () => {
  const W = await world(soft); for (const id of RU.FRIGHTS) {
    for (const turn of [0, Math.PI]) { const [at, p, yaw] = SPOTS[id], q = at === 'trunk' ? [1.5, P.LEVEL.attic, -15, 1.4] : W.L.HERE[at]; W.go(q[0], q[1], q[2], yaw ?? q[3]); W.L.house.doors.secret.stay = false; W.tick(180); assert.ok(W.L.fright(id, p), `${id} finds no place at ${at}`); let n = 0; while (W.L.act && n++ < 30 * 60) { W.tick(); if (n === 60) { W.cam.now.yaw += turn; W.me.yaw += turn; } } assert.ok(!W.L.act, id + ' never ends'); assert.ok(n > 30, id + ' is over at once');
      for (const f of figures.slice(0, 5)) assert.equal(f.vis, false, `${f.kind} stays behind after ${id}`); } }
  if (soft) assert.equal(W.hops.length, 0, 'the soft house never catches you'); W.L.dispose();
});
test('from the gate to the table: the choice, five candles, a chair', async () => {
  const W = await world(null); assert.equal(W.L.state.soft, null); W.tick(5); assert.ok(W.L.busy, 'the choice at the gate'); W.L.soft = true; W.L.stop(); W.tick(2);
  for (const c of P.CANDLES) { const r = P.ROOMS[c.room]; let n = 0;
    for (let k = 0; k < 16; k++) for (const d of [1.0, 1.4, 1.8]) { const x = c.x + Math.sin(k * Math.PI / 8) * d, z = c.z + Math.cos(k * Math.PI / 8) * d; if (x < r.x0 + 0.4 || x > r.x1 - 0.4 || z < r.z0 + 0.4 || z > r.z1 - 0.4 || W.C.solids.some(s => s.kind !== 'land' && Math.hypot(Math.max(0, Math.abs(x - s.cx) - (s.r || s.hx)), Math.max(0, Math.abs(z - s.cz) - (s.r || s.hz))) < 0.35 && s.y > r.y0 + 0.4 && s.y - (s.h || 1) < r.y0 + 1.4)) continue; n++; W.go(x, r.y0, z, 0); W.tick(3); assert.equal(W.L.near?.id, 'c.' + c.id, `something else (${W.L.near?.id}) lies before candle ${c.id} at ${x.toFixed(1)},${z.toFixed(1)}`); } // wherever you can stand by it, the button is the candle's
    assert.ok(n > 3, 'nowhere to stand by ' + c.id); W.go(c.x, r.y0, c.z, 0); W.tick(3); assert.equal(W.L.near?.id, 'c.' + c.id, 'no button at ' + c.id); W.L.near.use(); W.tick(3); }
  assert.equal(W.L.state.lit.length, 5); await new Promise(r => { const f = () => { W.tick(10); if (W.hops.length) r(); else W.T(f, 1); }; f(); }); const h = W.hops[0]; W.go(h.x, h.y, h.z, h.yaw); W.tick(3); assert.equal(W.L.near?.id, 'sit', 'the chair is next to you'); W.L.near.use(); W.tick(30); assert.ok(W.L.busy); assert.equal(W.L.near?.id, 'up'); W.L.near.use(); W.tick(2); assert.ok(!W.L.busy); assert.equal(W.L.state.done, 1); W.L.dispose();
});
test('the lens stays in the house: 12 spots in every room, 12 ways to look', async () => {
  const W = await world(true), bad = []; W.L.state.lit = ['vault', 'library', 'music', 'child', 'attic']; let n = 0, close = 0; const walls = W.C.solids.filter(s => s.wall || s.lens), hit = (q, m) => walls.find(s => Math.abs(q.x - s.cx) < s.hx - m && Math.abs(q.z - s.cz) < s.hz - m && q.y < s.y - m && q.y > s.y - s.h + m);
  let a = 7; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (const [name, r] of Object.entries(P.ROOMS)) { if (name === 'down' || name === 'trench') continue; /* the trench is under the open sky */ for (let i = 0; i < 12; i++) { const x = r.x0 + 0.5 + rnd() * (r.x1 - r.x0 - 1), z = r.z0 + 0.5 + rnd() * (r.z1 - r.z0 - 1); if (r.y0 !== P.LEVEL.attic || name === 'nook' ? false : Math.abs(z + 17) > 5.4) continue; if (W.C.solids.some(s => s.kind !== 'land' && Math.hypot(Math.max(0, Math.abs(x - s.cx) - (s.r || s.hx)), Math.max(0, Math.abs(z - s.cz) - (s.r || s.hz))) < 0.35 && s.y > r.y0 + 0.4 && s.y - (s.h || 1) < r.y0 + 1.4)) continue;
    for (let k = 0; k < 12; k++) { W.go(x, r.y0, z, k * Math.PI / 6); W.tick(30, 0.05); n++; const q = W.camera.position, h = hit(q, 0.02), d = Math.hypot(q.x - x, q.z - z); if (d < 0.75) close++; const door = P.DOORS.some(d => Math.abs(q.x - d.x) < (d.ax === 'x' ? d.deep : d.w) / 2 + 0.05 && Math.abs(q.z - d.z) < (d.ax === 'x' ? d.w : d.deep) / 2 + 0.05 && q.y > d.y && q.y < d.y + d.h); if (h || !door && !RU.roomAt(q.x, q.y - 0.3, q.z, 0.25)) bad.push(`${name} ${x.toFixed(1)},${z.toFixed(1)} yaw ${k * 30}: ${q.toArray().map(v => v.toFixed(2))} ${h?.name || (h ? 'wall' : 'outside')}`); } } }
  assert.ok(n > 700, `only ${n} looks`); console.log('# looks', n, 'closer than 0.75 m', close, 'bad', bad.length); assert.equal(bad.length, 0, bad.slice(0, 12).join('\n')); W.L.dispose();
});

test('the followers are fair: who walks away gets away, who only looks away is caught; and the door has its fright again in a new round', async () => {
  const run = async walk => { const W = await world(false); W.go(-5, P.LEVEL.attic, -17, Math.PI / 2); W.tick(30); W.L.fear.hush(1e6); assert.ok(W.L.fright('follow')); let n = 0;
    while (W.L.act && n++ < 30 * 45) { if (n === 60 || n === 110) { W.cam.now.yaw += Math.PI; W.me.yaw += Math.PI; } /* a look back of a second and a half */ if (n > 110 && walk) { W.me.x = Math.min(5, W.me.x + walk / 30); W.cam.now.x = W.me.x; } W.tick(); } const h = W.hops.length; await new Promise(r => W.T(r, 700)); const out = [W.hops.length > 0, n]; W.L.dispose(); return [...out, h]; };
  assert.equal((await run(0))[0], true, 'standing still, back turned'); assert.equal((await run(3))[0], false, 'a calm walk is enough'); 
  const W = await world(false), d = W.L.house.doors.secret; W.go(8, P.LEVEL.ground, -12.4, 1.5); W.tick(200); d.stay = true; assert.equal(W.L.fright('door'), true); W.L.dispose();
});

test('dinner camera moves continuously on sitting, standing, and changing your mind', async () => {
  const W = await world(true), { camera, L } = W;
  L.lit = P.CANDLES.map(c => c.id);
  W.go(-5.9, P.LEVEL.ground, -12.7, -Math.PI / 2);
  W.tick(50);
  function move(id, frames) {
    assert.equal(L.near?.id, id);
    L.near.use();
    for (let i = 0; i < frames; i++) {
      const eye = camera.position.clone(), turn = camera.quaternion.clone();
      W.tick();
      assert.ok(eye.distanceTo(camera.position) < 0.8, id + ' travel per frame');
      assert.ok(turn.angleTo(camera.quaternion) < 0.25, id + ' angle per frame');
      assert.ok(camera.position.y < P.ROOMS.dining.y1, 'under the ceiling');
    }
  }
  move('sit', 30);
  assert.ok(Math.abs(camera.position.x + 12.9) < 0.01);
  move('up', 30);
  move('sit', 12);
  move('up', 30);
  assert.ok(!L.busy);
  L.dispose();
});
