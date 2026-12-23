// WOLKENTUIN, the race to the top of the sky castle: alone, with two and with three on one gong, with a clock that is wrong and a message that is lost;
// the small save that keeps your best time; and the whole of it once in the real land with the real rules (echo/castle.js, sim.js).
//   node tests/sky/race.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const A = new URL('../../web/sky/', import.meta.url).href, { createRace, words, COUNT, REACH, newId } = await import(A + 'echo/race.js'), { createProfile } = await import(A + 'profile.js');

const START = { x: -4, y: 0, z: 12 }, FINISH = { x: 0, y: 80, z: -40, r: 3 };
// a little world: one clock for everybody, a line that passes on what somebody says (late, or not at all), and phones
function world() {
  const T = { ms: 5e6, line: [], phones: [] };
  T.phone = (name, { off = 0, lag = 40, start = START, lose = () => false } = {}) => {
    const q = { name, id: 'p' + name, me: { ...start, ground: {} }, log: [], best: null, ears: [], free: true };
    q.R = createRace({ start: START, finish: FINISH, me: q.me, clock: () => T.ms + off * 7, common: () => T.ms + off, free: () => q.free, best: () => q.best, keep: s => { q.best = s; }, on: { beat: n => q.log.push(n), go: () => q.log.push('go'), done: R => q.log.push('done ' + R.s), stop: w => q.log.push('stop ' + w), mate: m => q.log.push(m.name + ' ' + (m.out ? 'out' : m.s)) } });
    q.mates = { send: m => { q.said = (q.said || 0) + 1; const copy = JSON.stringify(m); for (const o of T.phones) if (o !== q && !lose(m, q.said)) T.line.push([T.ms + lag, o, { id: q.id, name }, JSON.parse(copy)]); }, hear: f => { q.ears.push(f); return () => { q.ears = q.ears.filter(e => e !== f); }; } }; q.leave = q.R.join(q.mates); T.phones.push(q); return q;
  };
  T.run = (sec, each) => { for (let i = 0; i < Math.round(sec * 30); i++) { T.ms += 1000 / 30; each?.(T); for (const m of T.line.filter(m => m[0] <= T.ms)) { T.line.splice(T.line.indexOf(m), 1); for (const f of m[1].ears) f(m[2], m[3]); } for (const q of T.phones) q.R.update(); } }; return T;
}
// climbs evenly and stands at the gate after `sec` seconds from now
const climb = (T, q, sec) => { const t0 = T.ms, y0 = q.me.y; q.me.ground = null; return () => { const k = Math.min(1, (T.ms - t0) / 1000 / sec); q.me.y = y0 + (FINISH.y - y0) * k; if (k >= 1) Object.assign(q.me, { x: FINISH.x, z: FINISH.z, y: FINISH.y, ground: {} }); }; };

test('the time as you read it', () => { assert.equal(words(83.47), '1:23,4'); assert.equal(words(83.47, true), '1:23.4'); assert.equal(words(0), '0:00,0'); assert.equal(words(9.99), '0:09,9'); assert.equal(words(600), '10:00,0'); assert.match(newId(), /^[a-z]{8}$/); });
test('alone: 3, 2, 1, up, and the clock stands still on your feet before the gate', () => {
  const T = world(), q = T.phone('a'); assert.ok(q.R.near); q.R.press(); assert.equal(q.R.phase, 'count'); T.run(COUNT + 0.1); assert.deepEqual(q.log, [3, 2, 1, 'go']); assert.equal(q.R.phase, 'run');
  const c = climb(T, q, 30); T.run(29, c); assert.equal(q.R.phase, 'run'); T.run(2, c); assert.equal(q.R.phase, 'done'); assert.ok(Math.abs(q.R.s - 30.1) < 0.3, String(q.R.s)); assert.equal(q.best, q.R.s); assert.ok(q.R.better); assert.equal(q.R.place, 1); const s = q.R.s; T.run(5); assert.equal(q.R.s, s, 'it stands still');
});
test('flying past the gate does not count, only standing there; and the best time only gets better', () => {
  const T = world(), q = T.phone('a'); q.best = 12.5; q.R.press(); T.run(COUNT + 0.1); const c = climb(T, q, 20); T.run(20.2, () => { c(); q.me.ground = null; }); assert.equal(q.R.phase, 'run'); q.me.ground = {}; T.run(0.1); assert.equal(q.R.phase, 'done'); assert.equal(q.best, 12.5); assert.equal(q.R.better, false); assert.equal(q.R.had, 12.5);
});
test('falling: nothing stops you, the clock runs on and you climb again', () => {
  const T = world(), q = T.phone('a'); q.R.press(); T.run(COUNT + 0.1); let c = climb(T, q, 20); T.run(12, c); const y = q.me.y; assert.ok(y > 40); T.run(3, () => { q.me.y = Math.max(0, q.me.y - 1); }); assert.equal(q.R.phase, 'run'); q.me.x = -4; q.me.z = 12; c = climb(T, q, 20); T.run(20.5, c); assert.equal(q.R.phase, 'done'); assert.ok(q.R.s > 34.5 && q.R.s < 36, String(q.R.s));
});
test('a ride up in one go is no climbing; the cross stops it; the gong begins again', () => {
  const T = world(), q = T.phone('a'); q.R.press(); T.run(COUNT + 1); q.me.y = 80; T.run(0.1); assert.equal(q.R.phase, 'idle'); assert.equal(q.log.at(-1), 'stop carried'); q.me.y = 0; q.R.press(); T.run(1); q.R.stop(); assert.equal(q.R.phase, 'idle'); T.run(3); assert.equal(q.R.phase, 'idle', 'stopped in the 3-2-1 stays stopped'); q.R.press(); T.run(COUNT + 5); assert.ok(q.R.s > 4); q.R.press(); assert.equal(q.R.phase, 'count'); T.run(COUNT + 0.2); assert.ok(q.R.s < 0.4, 'the clock begins at nought'); assert.equal(q.best, null);
});
test('two pretend players on one gong: together away, both see both times and who was first', () => {
  const T = world(), a = T.phone('an'), b = T.phone('bo', { off: 180, lag: 120, start: { x: 2, y: 0, z: 16 } }); a.R.press(); T.run(COUNT + 0.4); assert.equal(a.R.phase, 'run'); assert.equal(b.R.phase, 'run'); assert.equal(a.R.id, b.R.id); assert.ok(Math.abs(a.R.s - b.R.s) < 0.25, `${a.R.s} ${b.R.s}`); assert.equal(a.R.list().length, 2); assert.equal(b.R.list().length, 2);
  const ca = climb(T, a, 40), cb = climb(T, b, 33); T.run(34, () => { ca(); cb(); }); assert.equal(b.R.phase, 'done'); assert.equal(b.R.place, 1); assert.equal(a.R.phase, 'run'); assert.equal(a.log.at(-1), 'bo ' + b.R.s); T.run(8, () => { ca(); cb(); }); assert.equal(a.R.phase, 'done'); assert.equal(a.R.place, 2);
  for (const q of [a, b]) { const l = q.R.list(); assert.deepEqual(l.map(m => m.s), [b.R.s, a.R.s]); assert.deepEqual(l.map(m => m.me), q === b ? [true, false] : [false, true]); } assert.equal(a.best, a.R.s); assert.equal(b.best, b.R.s); assert.ok(!JSON.stringify([a.best, b.best]).includes('bo'), 'nothing of the other is kept');
});
test('who strikes at the same moment follows the first; who stops is shown as stopped; a third can go on', () => {
  const T = world(), a = T.phone('a'), b = T.phone('b'), c = T.phone('c'); a.R.press(); T.run(0.03); b.R.press(); T.run(COUNT + 0.5); assert.equal(new Set([a, b, c].map(q => q.R.id)).size, 1); b.R.stop(); T.run(0.3); assert.ok(a.R.list().find(m => m.name === 'b').out); assert.ok(c.log.includes('b out')); assert.equal(a.R.phase, 'run'); assert.equal(c.R.phase, 'run');
});
test('a phone whose clock is wrong starts with the others, and a lost message comes again', () => {
  const T = world(), a = T.phone('a', { lose: (m, n) => m.done && n < 4 }), b = T.phone('b', { off: 9e5 }); a.R.press(); T.run(COUNT + 0.4); assert.equal(b.R.phase, 'run'); assert.ok(Math.abs(a.R.s - b.R.s) < 0.4); const c = climb(T, a, 10); T.run(10.3, c); assert.equal(a.R.phase, 'done'); T.run(7); assert.equal(b.R.list()[0].s, a.R.s, 'told again after 2 and 6 s');
});
test('who is far away, busy or already racing is left alone; nonsense does nothing', () => {
  const T = world(), a = T.phone('a'), far = T.phone('far', { start: { x: 40, y: 0, z: 50 } }), busy = T.phone('busy'), up = T.phone('up'); busy.free = false; up.R.press(); T.line.length = 0; T.run(COUNT + 1); T.line.length = 0; for (const q of [a]) if (q.R.phase !== 'idle') q.R.stop(); T.line.length = 0; const id = up.R.id; a.R.press(); T.run(1); assert.equal(far.R.phase, 'idle'); assert.equal(busy.R.phase, 'idle'); assert.equal(up.R.id, id);
  for (const m of [null, {}, { start: 1 }, { start: 1, id: 'zz', at: 1 }, { start: 1, id: 'abcdefgh', at: 'x' }, { done: 1, id: up.R.id, s: -4 }, { done: 1, id: up.R.id, s: 'NaN' }, { done: 1, id: up.R.id, s: 1e9 }]) for (const f of up.ears) f({ id: 'x', name: 'x' }, m); assert.equal(up.R.phase, 'run'); assert.ok(up.R.list().every(m => m.s == null)); for (let i = 0; i < 40; i++) for (const f of up.ears) f({ id: 'm' + i, name: 'm' }, { in: 1, id: up.R.id }); assert.ok(up.R.list().length <= 13, 'no crowd without end'); a.leave(); assert.equal(a.ears.length, 0);
});
test('your best time stays in the save of the phone, and only that', () => {
  const m = {}, store = { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }, s = createProfile('me', store); assert.equal(s.best('castle'), null); assert.ok(s.beat('castle', 95.3)); assert.ok(!s.beat('castle', 99)); assert.ok(s.beat('castle', 90.1)); assert.ok(!s.beat('castle', NaN)); assert.ok(!s.beat('castle', 0)); assert.equal(createProfile('me', store).best('castle'), 90.1); s.set({ sfx: 0.5 }); assert.equal(createProfile('me', store).best('castle'), 90.1);
  const k = Object.keys(m)[0], d = JSON.parse(m[k]); for (const bad of [null, 5, [], { castle: 'x' }, { castle: -3 }, { castle: 1e9 }, { 'A b': 40 }]) { m[k] = JSON.stringify({ ...d, best: bad }); assert.equal(createProfile('me', store).best('castle'), null); } delete d.best; m[k] = JSON.stringify(d); assert.equal(createProfile('me', store).best('castle'), null, 'a save from before the race');
});

// the real land: the gong, the button, standing still in the 3-2-1, falling, the gate, the cross
const FOLK = 'export async function createFolk(){ const mk=kind=>{ const P={kind,x:0,y:0,z:0,yaw:0,set(x,y,z,yaw){Object.assign(P,{x,y,z}); if(yaw!==undefined)P.yaw=yaw; return P;},at:()=>({x:P.x,y:P.y+1.6,z:P.z}),play(){return P;}}; for(const k of ["look","fade","glow","mood","talk","show","remove"])P[k]=()=>P; return P;}; return { make:mk, braid(){ const h={down(){return h;},now(){return h;},pull(){}}; return h; }, update(){}, dispose(){} }; }';
const { registerHooks } = await import('node:module'); registerHooks({ resolve: (s, c, n) => (s.endsWith('/folk.js') ? { url: 'folk:stub', shortCircuit: true } : n(s, c)), load: (u, c, n) => (u === 'folk:stub' ? { format: 'module', source: FOLK, shortCircuit: true } : n(u, c)) });
test('in the land itself: strike it, stand still, climb, fall, the gate and the cross', async () => {
  const made = [], el = () => { const e = { style: {}, on: new Set(), kids: [], className: '', textContent: '', classList: { toggle(c, v) { v ? e.on.add(c) : e.on.delete(c); }, add(c) { e.on.add(c); }, remove(c) { e.on.delete(c); } }, append(...l) { e.kids.push(...l); }, remove() {}, offsetWidth: 100, offsetHeight: 40 }; made.push(e); return e; };
  Object.assign(globalThis, { document: { createElement: el, head: el(), body: el() }, innerWidth: 390, innerHeight: 844 });
  const { makeCourse } = await import(A + 'places/castle.js'), { createCastle } = await import(A + 'echo/castle.js'), S = await import(A + 'sim.js'), THREE = await import(A + '../vendor/three-0.188.0/three-wok.min.js'), root = el();
  const C = makeCourse({ level: 1 }), p = S.newRunner('me'), W = S.createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), m = {}, save = createProfile('me', { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }), me = { x: 0, y: 0, z: 0 }, said = [], now = { ms: 1e6 }, real = Date.now; Date.now = () => now.ms;
  try {
    save.tell('cs.seen'); save.tell('cs.task'); const t = Object.assign((k, o = {}) => (t.all[k] ? t.all[k][0] : k).replace(/\{(\w+)\}/g, (_, q) => o[q]), { all: { ...C.texts }, add: o => Object.assign(t.all, o), of: o => o?.nl || '', lang: 'nl' });
    const X = { C, W, me, p, cam: { yaw: 0, pitch: 0.2, hands: 0 }, save, t, store: { now: () => now.ms }, play: () => true, ui: { root, layer: () => el(), say: s => said.push(s) }, input: { tick() {}, reset() {} }, w: { camera: new THREE.PerspectiveCamera(), scene: new THREE.Scene(), look: { toon: () => new THREE.MeshBasicMaterial() }, fx: { burst() {} }, lampsOf() {} }, pieces: { has: () => false }, sound: null, audio: { play() {} }, show: async f => f(), hop() {}, duel: async () => ({ won: true }) };
    const L = createCastle(X); await L.first(); const G = L.race, R = G.run, I = { x: 0, z: 0, jump: false }, frame = (n = 1, hand = {}) => { for (let i = 0; i < n; i++) { now.ms += 1000 / 30; for (let k = 0; k < 2; k++) { if (L.busy) { L.hands({ x: 0, z: 0, jump: false, ...hand }); Object.assign(I, { x: 0, z: 0, jump: false }); } else Object.assign(I, { x: 0, z: 0, jump: false }, hand); W.step({ me: I }); W.ev.length = 0; } Object.assign(me, { x: p.x, y: p.y, z: p.z }); L.update(1 / 30, now.ms / 1000); } }, stand = q => Object.assign(p, { x: q.x, y: q.y + 0.05, z: q.z, vx: 0, vy: 0, vz: 0, ground: null, last: null });
    const g = L.where('gong'); stand(g); frame(20); assert.ok(p.ground, 'you stand at the gong'); assert.ok(Math.hypot(p.x - R.start.x, p.z - R.start.z) < REACH); assert.equal(L.near?.id, 'gong'); assert.equal(L.near.label, 'Race'); L.near.use(); assert.equal(R.phase, 'count'); assert.equal(L.busy, 'race'); assert.equal(L.near, null); const x = p.x, z = p.z; frame(30, { x: 1, z: 1 }); assert.ok(Math.hypot(p.x - x, p.z - z) < 0.05, 'no head start'); frame(48); assert.equal(R.phase, 'run'); assert.equal(L.busy, ''); assert.equal(L.wish?.key, 'cs.race');
    frame(20, { x: 0, z: -1 }); assert.ok(Math.hypot(p.x - x, p.z - z) > 1, 'and now you go'); const F = R.finish; for (let y = p.y; y < F.y + 1; y += 0.4) { Object.assign(p, { x: F.x + 9, y, z: F.z, vy: 0, vx: 0, vz: 0, ground: null }); frame(1); } assert.equal(R.phase, 'run'); stand({ x: F.x + 40, y: 10, z: 20 }); frame(60); assert.equal(R.phase, 'run', 'fallen, and the clock runs on'); const s0 = R.s; for (let y = p.y; y < F.y + 1; y += 0.4) { Object.assign(p, { x: F.x + 9, y, z: F.z, vy: 0, vx: 0, vz: 0, ground: null }); frame(1); } stand({ x: F.x, y: F.y, z: F.z }); frame(25); assert.equal(R.phase, 'done', `at the gate ${[p.x, p.y, p.z]} against ${JSON.stringify(F)}`); assert.ok(R.s > s0); assert.equal(save.best('castle'), R.s); assert.ok(made.some(e => e.textContent === words(R.s)), 'your time is on the card');
    frame(400); assert.equal(R.phase, 'idle', 'the card goes by itself'); stand(g); frame(20); assert.match(L.near.name, /Beste/); L.near.use(); frame(80); assert.equal(R.phase, 'run'); const cross = made.find(e => e.ariaLabel === 'Stoppen'); cross.onclick(); assert.equal(R.phase, 'idle'); assert.ok(!root.on.has('is-racing')); L.dispose();
  } finally { Date.now = real; }
});
