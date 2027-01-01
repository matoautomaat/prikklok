// LOST: the line of a friend drops while he fights, he wins without it, and it comes back: his greeting says what he beat (mates_say.js: hi), and that counts, however long he has been here (echo/friends.js).
// The world, the page and the line are pretend; the greeting, the fight and the listening are real.   node --test tests/sky/beaten_greeting.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createFriends } from '../../web/sky/echo/friends.js';
import { createTogether } from '../../web/sky/echo/together.js';
import { texts } from '../../web/sky/texts.js';
import { createTeller } from '../../web/sky/echo/mates_say.js'; import { createCombat } from '../../web/sky/combat/rules.js'; import { statsOf } from '../../web/sky/echo/rules/hero.js';

const ROOM = 'sky-0123456789abcdef', nap = ms => new Promise(r => setTimeout(r, ms));
function setup(t) {
  const all = new Set(), made = [], lines = [], line = ({ topic, msg, up }) => { const q = { topic, msg, drop() { all.delete(q); up(false); }, back() { all.add(q); up(true); } }; lines.push(q); all.add(q); setTimeout(() => all.has(q) && up(true), 1); return { get up() { return all.has(q); }, send(k, o) { if (!all.has(q)) return false; const s = JSON.stringify(o); for (const e of all) if (e !== q && e.topic === topic) setTimeout(() => e.msg(k, JSON.parse(s)), 1); return true; }, close() { all.delete(q); } }; };
  const ear = { addEventListener() {}, removeEventListener() {} }, g = new Proxy({}, { get: (o, k) => k === 'measureText' ? s => ({ width: s.length * 20 }) : o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; return true; } }), doc = { hidden: false, ...ear, createElement: () => ({ getContext: () => g }) }; doc.defaultView = { performance, ...ear };
  const people = { list: new Map(), count: 0, make(id, look) { this.count++; const c = { id, look, root: new THREE.Group(), model: { visible: true } }; this.list.set(id, c); return c; }, dress() {}, remove(id) { this.list.delete(id); }, pose(c, p, x, y, z) { c.root.position.set(x, y, z); c.root.visible = true; } };
  const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 4, 8); const w = { renderer: { domElement: { ownerDocument: doc } }, scene: new THREE.Scene(), camera, people, look: {} }, R = { film: null, stood: 0 }, me = { x: 0, y: 1, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: {} };
  const land = new Map(), lent = []; const wild = { list: land, find: id => land.get(id) || null, lend(id, on, won = false) { const o = land.get(id); if (!o) return false; lent.push([id, on, won]); o.lent = on; o.won = on && (won || o.won); return true; } }, crowd = { ready: () => true, load: async () => {}, free() {}, make: () => ({ root: new THREE.Group(), body: null, fade() {}, scale() {} }) };
  const F = createFriends({ wild: () => wild, crowd: () => crowd, w, C: { near: () => [] }, me, X: { anim: null }, ui: { say() {} }, audio: {}, save: { look: { who: 'lan' } }, t: texts('en'), call: async () => ({ room: ROOM, name: 'An', now: 0, until: 864e5 }), here: 'isles', line, cinema: () => ({ get film() { return R.film; }, watch() {}, stance: () => { R.stood++; return () => { R.stood--; }; } }) });
  const mate = (n, at) => { const o = { at, S: createTeller() }; o.T = createTogether({ say: o.S, ask: async () => ({ room: ROOM, name: n, now: 0, until: 864e5 }), line, me: () => ({ look: { who: 'bo' } }), here: 'isles', on: {} }); made.push(o); o.line = () => lines.at(-1); return o; };
  let tm = 0; const go = async (n, ...l) => { for (let i = 0; i < n; i++) { F.update(.05, tm += .05); for (const m of l) m.T.update({ vx: 0, vy: 0, vz: 0, yaw: 0, ground: true, ...m.at }); await nap(5); } }, till = async (f, ...l) => { for (let i = 0; i < 1500 && !f(); i++) await go(1, ...l); assert.ok(f(), String(f)); };
  t.after(() => { F.dispose(); for (const m of made) m.T.close(); }); return Object.assign(R, { mine: () => lines[0], land, lent, later: s => { tm += s; }, F, people, mate, go, till });
}
const HERO = { level: 12, xp: 0, gear: { weapon: 'katana3' }, skills: [1], spec: 0, form: false, mastery: {}, uses: {}, sovereign: false }, IDS = ['keep.dc1.0.1.7', 'keep.dc1.1.1.7'];
for (const [here, off, own] of [[5, 1, 0], [200, 1, 0], [200, 16, 0], [200, 1, 1], [200, 16, 1]]) test(`he has been here for ${here} s, ${own ? 'your' : 'his'} line drops, he wins, and it is back after ${off} s`, async t => {
  const s = setup(t); for (const id of IDS) s.land.set(id, { wild: { id, home: 'dc1' }, B: null, inCombat: false }); s.F.set(true); const b = s.mate('Bo', { x: 2, y: 1, z: -3 }); await s.till(() => s.F.figs.size === 1 && b.T.people.size, b); const wire = own ? s.mine() : b.line(); await s.go(3, b); s.later(here); await s.go(3, b);
  const p = { ...b.at, yaw: 0, vx: 0, vz: 0, ground: {} }, X = createCombat({ player: p, enemies: IDS.map((id, i) => ({ id, species: 'vonkel', level: 12, x: 3 + i, y: 1, z: -2, yaw: 0 })), stats: { ...statsOf(HERO), hp: 1e6 }, seed: 5, floor: () => 1 }), tale = { F: X, kind: 'wild', on: true }, one = { update: b.T.update };
  const fights = { at: b.at, T: { update(o) { X.step({}); X.result = null; b.S.watch(tale); b.T.update(o); } } }; await s.till(() => [...s.F.foes.all.values()][0]?.L.every(q => q.seen && q.B), fights); assert.ok(!s.lent.some(q => q[2]));
  wire.drop(); for (const id of IDS) b.S.beat(id, 't_ticket'); b.S.watch(null); for (let i = 0; i < off; i++) { await nap(850); await s.go(20, b); } assert.ok(!s.lent.some(q => q[2]), 'nobody has said it yet'); wire.back(); await s.go(40, b); await nap(9000); await s.go(20, b);
  for (const id of IDS) assert.ok(s.land.get(id).won && s.land.get(id).lent, `${id} is beaten here too: ${JSON.stringify(s.lent)}`);
});
