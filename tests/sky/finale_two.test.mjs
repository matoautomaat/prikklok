// WOLKENTUIN, two players and one giant: the great spell of a friend on YOUR screen (echo/friends.js, echo/mates_foes.js, combat/integration.js). Who casts it stays in the
// picture until it is over, also when his page is gone; his giant is the one in the film, without a bar over it. The world, the page and the line are pretend.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createFriends } from '../../web/sky/echo/friends.js';
import { createTogether } from '../../web/sky/echo/together.js';
import { texts } from '../../web/sky/texts.js';

const ROOM = 'sky-0123456789abcdef', nap = ms => new Promise(r => setTimeout(r, ms)), of = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
function setup(t) {
  const all = new Set(), made = [], line = ({ topic, msg, up }) => { const q = { topic, msg }; all.add(q); setTimeout(() => all.has(q) && up(true), 1); return { get up() { return all.has(q); }, send(k, o) { if (!all.has(q)) return false; const s = JSON.stringify(o); for (const e of all) if (e !== q && e.topic === topic) setTimeout(() => e.msg(k, JSON.parse(s)), 1); return true; }, close() { all.delete(q); } }; };
  const ear = { addEventListener() {}, removeEventListener() {} }, g = new Proxy({}, { get: (o, k) => k === 'measureText' ? s => ({ width: s.length * 20 }) : o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; return true; } }), doc = { hidden: false, ...ear, createElement: () => ({ getContext: () => g }) }; doc.defaultView = { performance, ...ear };
  const people = { list: new Map(), count: 0, make(id, look) { this.count++; const c = { id, look, root: new THREE.Group(), model: { visible: true } }; this.list.set(id, c); return c; }, dress() {}, remove(id) { this.list.delete(id); }, pose(c, p, x, y, z) { c.root.position.set(x, y, z); c.root.visible = true; } };
  const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 4, 8); const w = { renderer: { domElement: { ownerDocument: doc } }, scene: new THREE.Scene(), camera, people, look: {} }, R = { film: null, stood: 0 }, me = { x: 0, y: 1, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: {} };
  const F = createFriends({ w, C: { near: () => [] }, me, X: { anim: null }, ui: { say() {} }, audio: {}, save: { look: { who: 'lan' } }, t: texts('en'), call: async () => ({ room: ROOM, name: 'An', now: 0, until: 864e5 }), here: 'isles', line, cinema: () => ({ get film() { return R.film; }, watch() {}, stance: () => { R.stood++; return () => { R.stood--; }; } }) });
  const mate = (n, at) => { const o = { at }; o.T = createTogether({ ask: async () => ({ room: ROOM, name: n, now: 0, until: 864e5 }), line, me: () => ({ look: { who: 'bo' } }), here: 'isles', on: {} }); made.push(o); return o; };
  let tm = 0; const go = async (n, ...l) => { for (let i = 0; i < n; i++) { F.update(.05, tm += .05); for (const m of l) m.T.update({ vx: 0, vy: 0, vz: 0, yaw: 0, ground: true, ...m.at }); await nap(5); } }, till = async (f, ...l) => { for (let i = 0; i < 1500 && !f(); i++) await go(1, ...l); assert.ok(f(), String(f)); };
  t.after(() => { F.dispose(); for (const m of made) m.T.close(); }); return Object.assign(R, { F, people, mate, go, till });
}
const film = id => ({ who: id, at: { x: 1, y: 1, z: -2 }, yaw: 0 });

test('he closes his page in the middle of his great spell: he stands in the film to its end, and then he is gone', async t => {
  const s = setup(t); s.F.set(true); const b = s.mate('Bo', { x: 2, y: 1, z: -3 }); await s.till(() => s.people.list.size === 1 && b.T.people.size, b); const id = [...s.F.figs.keys()][0], c = s.F.figs.get(id).c, gone = []; const leave = s.F.foes.leave; s.F.foes.leave = P => { gone.push(P.id); leave.call(s.F.foes, P); };
  s.film = film(id); await s.go(3, b); b.T.close(); await s.till(() => !s.F.talk.people.size); await s.go(10); assert.equal(s.people.list.get(c.id), c, 'the caster is still in the picture'); assert.deepEqual(c.root.position.toArray(), [1, 1, -2]); assert.deepEqual(gone, [], 'and his giant as well');
  s.film = null; await s.go(2); assert.equal(s.people.list.size, 0); assert.equal(s.F.figs.size, 0); assert.deepEqual(gone, [id]);
});

test('whoever leaves during the film of somebody else goes at once; and together off in the middle of a film leaves nobody behind', async t => {
  const s = setup(t); s.F.set(true); const b = s.mate('Bo', { x: 2, y: 1, z: -3 }), c = s.mate('Cas', { x: -2, y: 1, z: -3 }); await s.till(() => s.people.list.size === 2 && b.T.people.size, b, c); const id = [...s.F.figs.values()].find(F => F.P.name === 'Bo').P.id;
  s.film = film(id); c.T.close(); await s.till(() => s.F.figs.size === 1, b); assert.deepEqual(s.F.names, ['Bo']); s.F.set(false); s.film = null; await s.go(2); assert.equal(s.people.list.size, 0);
});

test('his line was away for a moment and he is back before the film is over: the same figure, not a second one', async t => {
  const s = setup(t); s.F.set(true); const b = s.mate('Bo', { x: 2, y: 1, z: -3 }); await s.till(() => s.people.list.size === 1 && b.T.people.size, b); const id = [...s.F.figs.keys()][0], F = s.F.figs.get(id), c = F.c;
  s.film = film(id); s.F.set(false); s.F.set(true); await s.till(() => s.F.talk?.people.size, b); await s.go(3, b); assert.equal(s.F.figs.get(id), F); assert.equal(F.c, c); s.film = null; await s.go(10, b); assert.equal(s.F.figs.size, 1); assert.equal(s.people.list.size, 1); assert.equal(s.people.count, 1);
});

test('the giant of his fight takes the stand that the film asks for, only while it is drawn', async t => {
  const s = setup(t); s.F.set(true); const b = s.mate('Bo', { x: 2, y: 1, z: -3 }); await s.till(() => s.people.list.size === 1 && b.T.people.size, b); const seen = [], draw = s.F.foes.draw; s.F.foes.draw = (...a) => { seen.push([s.stood, !!a[3]]); draw.apply(s.F.foes, a); };
  await s.go(1, b); s.film = film([...s.F.figs.keys()][0]); await s.go(1, b); s.film = { ...s.film, who: null }; await s.go(1, b); assert.deepEqual(seen, [[0, false], [1, true], [0, true]]); assert.equal(s.stood, 0);
});

test('the film is as far on for you as for him: what watch() lets through, the film also jumps ahead', () => {
  const most = +of('combat/integration.js').match(/since > (\d+)/)[1], ahead = +of('combat/finale.js').match(/ahead: min\((\d+)/)[1]; assert.equal(ahead, most);
});

test('who closes the page in the middle of his own great spell has won: the blow lands and the recording is on the phone before the page is gone', async () => {
  const s = of('combat/integration.js'), body = s.match(/const parting = e => \{(.*?)\n?\}, page = /s)?.[1]; assert.ok(body, 'the part that says goodbye'); for (const on of ["'visibilitychange', parting", "'pagehide', parting"]) assert.equal(s.split(on).length, 3, 'heard, and given back: ' + on);
  const run = (type, hidden, F, active = true) => { const did = []; new Function('e', 'root', 'active', 'F', 'duel', 'struck', body)({ type }, { ownerDocument: { hidden } }, active, F, { finish() { did.push('kept'); return Promise.resolve(); } }, () => { did.push('struck'); F.result = 'win'; }); return did.join(); }, on = o => ({ finale: { skill: 53 }, result: null, ...o });
  assert.equal(run('pagehide', false, on()), 'struck,kept'); assert.equal(run('visibilitychange', true, on()), 'struck,kept'); assert.equal(run('visibilitychange', false, on()), '', 'coming back is no goodbye'); assert.equal(run('pagehide', true, on({ finale: null })), '', 'no film'); assert.equal(run('pagehide', true, on({ result: 'win' })), '', 'only once'); assert.equal(run('pagehide', true, on(), false), '');
  const { createStore } = await import('../../web/sky/echo/store.js'), M = new Map(), box = { getItem: k => M.get(k) ?? null, setItem: (k, v) => M.set(k, v), removeItem: k => M.delete(k) }, store = createStore({ call: () => new Promise(() => {}), id: 'two', store: box }); store.do('huntEnd', { hunt: 'h1', tape: 'abc' }).catch(() => {});
  assert.equal(JSON.parse(M.get('echo.hunt.two'))[0].args.hunt, 'h1', 'in the same breath'); store.close();
});

test('Escape in a film never opens the sheet of the settings behind it, and if that sheet is ever open you can see it', async () => {
  const menu = of('combat/integration.js').match(/const menu = \(tab, id\) => \{(.*?)\n  \};/s)[1], run = on => { const did = []; new Function('tab', 'id', 'F', 'finale', 'active', 'input', 'controller', 'pause', 'available', 'context', menu)('settings', null, {}, { on }, true, { surface: q => did.push(q) }, { reset() {} }, { show: () => did.push('sheet') }, () => true, {}); return did.join(); };
  assert.equal(run(true), ''); assert.equal(run(false), 'modal,sheet');
  const name = of('echo/settings.js').match(/box\.className = '([\w-]+)'; box\.hidden = true/)[1]; assert.ok(of('combat/diamond.css').split('\n').find(l => l.includes('.rt-film >')).includes(`:not(.${name})`), name);
});

test('Hot Lines, Starless Hour and Altar of Still Water: a friend who comes in 5 s late is still in the film, and at the same second of its sound', async () => {
  const { createTrack, clockOf } = await import('../../web/sky/combat/finale_track.js'), { FILES } = await import('../../web/sky/files.js'), engine = of('combat/finale.js');
  assert.match(engine, /going\.heard = clockOf\(S\.t \+ going\.ahead, def\.slow\)/, 'the sound jumps as far ahead as the picture');
  for (const id of [60, 64, 65]) {
    const def = (await import(`../../web/sky/combat/finale_${id}.js`)).default; assert.equal(def.id, id); assert.ok(def.long > 5 + 1.5, id + ' is over before the friend is there'); assert.ok(!def.late || def.late < def.long); assert.ok(def.shots.at(-1).to >= def.long - .01, id + ' has a picture to its end');
    if (!Object.hasOwn(FILES, `ult/f${id}.mp3`)) { assert.equal(id, 60, id + ' has no sound'); continue; }
    const began = [], ctx = { currentTime: 7, decodeAudioData: (b, ok) => { ok({ duration: def.long }); }, createBufferSource: () => ({ connect() {}, stop() {}, start: (at, from) => began.push(+(from - (at - 7)).toFixed(3)) }), createGain: () => ({ connect() {}, disconnect() {}, gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} } }) };
    const track = createTrack({ tap: { ctx, sfx: {} } }, { get: async () => new ArrayBuffer(8) }), at = clockOf(5, def.slow) - (def.lead || 0); track.unpack(id); for (let i = 0; i < 50 && !track.ready(id); i++) await new Promise(ok => setTimeout(ok, 2)); assert.ok(track.start(id, at)); assert.deepEqual(began, [+at.toFixed(3)]); track.stop();
  }
});

test('the film begins: the whole recording with its last step is on the phone at once, and it is sent and paid once, whatever happens', async () => {
  const { createTape, decodeTape } = await import('../../web/sky/combat/profile_codec.js'), { createStore } = await import('../../web/sky/echo/store.js');
  const a = createTape(), b = createTape(), some = [{}, { x: .4, y: .9, yaw: 1 }, { x: .4, y: .9, yaw: 1.1 }, {}, {}, { attack: true }, {}, {}]; for (let n = 1; n < 40; n++) { const i = some[n * 5 % some.length]; a.push(i); b.push(i); const before = a.encode(), ahead = a.encode({}), c = createTape(); for (let m = 1; m <= n; m++) c.push(some[m * 5 % some.length]); c.push({}); assert.equal(ahead, c.encode(), 'as if the step was taken'); assert.equal(a.encode(), before, 'the recording itself is where it was'); assert.equal([...decodeTape(ahead)].length, n + 1); } assert.equal(a.encode(), b.encode());
  const make = () => { const M = new Map(); return { M, getItem: k => M.get(k) ?? null, setItem: (k, v) => M.set(k, v), removeItem: k => M.delete(k) }; }, wait = () => new Promise(ok => setTimeout(ok, 30)), kept = box => JSON.parse(box.M.get('echo.hunt.two') || '[]'), service = sent => async (action, args) => { if (action === 'huntEnd') sent.push(args); return { ok: true, now: Date.now() }; };
  // the phone closes the game without a word: next time it is sent, once
  { const box = make(), sent = [], one = createStore({ call: service(sent), id: 'two', store: box }), rid = one.hold('huntEnd', { hunt: 'h1', tape: 'abc' }); assert.equal(kept(box)[0].args.rid, rid); await wait(); assert.equal(sent.length, 0, 'not while the film plays'); /* gone, no close() */ const again = createStore({ call: service(sent), id: 'two', store: box }); again.do('hello').catch(() => {}); await wait(); assert.deepEqual(sent.map(q => [q.hunt, q.rid]), [['h1', rid]]); assert.deepEqual(kept(box), []); again.close(); one.close(); }
  // the film ends as always: one request, and nothing stays behind
  { const box = make(), sent = [], s = createStore({ call: service(sent), id: 'two', store: box }), rid = s.hold('huntEnd', { hunt: 'h2', tape: 'abc' }); await s.do('huntEnd', { hunt: 'h2', rid, tape: 'abcd' }); assert.deepEqual(sent.map(q => [q.tape, q.rid]), [['abcd', rid]]); assert.deepEqual(kept(box), []); s.close(); }
  assert.match(of('combat/integration.js'), /function epic\(o\) \{ const \{ skill, to, late \} = o; duel\?\.hold\?\.\(\)/);
});
