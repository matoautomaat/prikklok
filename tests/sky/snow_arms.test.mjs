// WOLKENTUIN: the princess of the ice in your arms (web/sky/echo/snow/arms.js, follow.js). Real walking on a real land, no graphics card. How it looks is judged on pictures.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.innerWidth = 844; globalThis.innerHeight = 390;
const { createFollow } = await import('../../web/sky/echo/snow/follow.js'), { createArms, LINGER } = await import('../../web/sky/echo/snow/arms.js'), { PLACES } = await import('../../web/sky/echo/snow/places.js'), C = (await import('../../web/sky/places/skerry.js')).makeCourse(), { readFileSync } = await import('node:fs');
const DT = .05;
function body(x, y, z) { const P = { x, y, z, yaw: 0, on: true, shown: 1, fresh: false, played: [], play(m) { P.played.push(m); }, set(a, b, c, d) { P.x = a; P.y = b; P.z = c; P.yaw = d; } }, root = { position: { x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; } }, rotation: { y: 0 } }; const B = { P, root, yaw: 0, r: .3, h: 1.6, k: 1, place(a, b, c, d = B.yaw) { root.position.set(a, b, c); root.rotation.y = B.yaw = d; P.set(a, b, c, d); return B; }, fade(k) { B.k = k; P.on = k > .01; return B; }, lookAt() { return B; }, float(on) { B.floats = on; return B; } }; return B; }
function stand(mode, { x = PLACES.open.x, z = PLACES.open.z } = {}) {
  const me = { x, y: C.ground(x, z), z, yaw: 0, vx: 0, vz: 0, ground: true }, G = { ready: true, fight: false, lifts: 0, talk: false, home: { ...PLACES.eira, y: C.ground(PLACES.eira.x, PLACES.eira.z) } }, K = { C, me, w: {}, places: PLACES, t: k => k, fight: () => G.fight, up: () => false, riding: () => false }, B = body(x + 1.2, me.y, z), f = { k: 'e', B, mode, bye: false, held: false, follow: createFollow(K, B, { side: -1 }) };
  if (mode === 'follow') f.follow.start(); const A = createArms(K, f, { ready: () => G.ready, lift: () => { G.lifts++; }, home: () => G.home, talks: () => G.talk });
  return { me, G, K, B, f, A, go(sec, stop) { for (let i = 0; i < sec / DT; i++) { if (f.mode === 'follow') f.follow.update(DT); A.update(DT, G.fight); if (stop?.()) return true; } return !stop; }, d: q => Math.hypot(B.root.position.x - q.x, B.root.position.z - q.z) };
}
const carry = (W, x, z) => { W.me.x = x; W.me.z = z; W.me.y = C.ground(x, z); W.B.P.set(x, W.me.y + 1, z, 1); };

test('on the way home: up, along with you, down, and she walks on with you', () => {
  const W = stand('follow'); W.go(1); const q = W.A.free; assert.equal(q.id, 'ice'); assert.equal(q.a, W.B.P); assert.ok(q.still, 'only when you stand still, or you could never sail with her'); W.f.held = { x: 1 }; assert.ok(q.hold(true)); assert.ok(W.f.arms); assert.equal(W.f.held, false, 'who waited comes along again'); assert.equal(W.A.free, null, 'only once'); assert.equal(q.hold(true), false);
  const at = { ...W.B.root.position }; carry(W, W.me.x + 8, W.me.z + 3); W.go(1); assert.deepEqual([W.B.root.position.x, W.B.root.position.z], [at.x, at.z], 'nobody but your arms leads her'); assert.ok(Math.hypot(W.f.follow.b.x - W.me.x, W.f.follow.b.z - W.me.z) < .1, 'the quest knows where she is'); assert.ok(W.f.follow.on); assert.equal(W.f.follow.point({ x: 0, z: 0 }), false, 'she shows no way from your arms');
  W.B.P.set(W.me.x + .8, W.me.y, W.me.z, 0); assert.ok(q.hold(false)); assert.ok(W.d(W.me) < .9); assert.equal(W.f.follow.state, 'follow'); W.go(2); assert.ok(W.d(W.me) < 4); assert.ok(W.f.follow.shown > .9); assert.equal(W.A.on, false, 'she does not go home'); assert.ok(W.A.free, 'and up again');
});
test('not while she cannot: in a fight, in the air, on her way home, or when the story needs her', () => {
  const W = stand('follow'); W.go(1); W.G.ready = false; assert.equal(W.A.free, null); W.G.ready = true; W.f.bye = true; assert.equal(W.A.free, null); W.f.bye = false; W.G.fight = true; W.go(.2); assert.equal(W.A.free, null); W.G.fight = false; W.go(.2); assert.ok(W.A.free); for (const m of ['cage', 'film', 'tea', '']) { W.f.mode = m; assert.equal(W.A.free, null, m); } W.f.mode = 'follow'; W.f.follow.dispose(); assert.equal(W.A.free, null);
});
test('at home: she stands beside you, then walks to her place by herself; a word keeps her, and she can go up again', () => {
  const W = stand('home', { x: PLACES.eira.x - 5, z: PLACES.eira.z + 5 }), q = W.A.free; assert.ok(!q.still); assert.ok(q.hold(true)); assert.equal(W.G.lifts, 1); assert.ok(q.hold(false)); assert.ok(W.A.on && !W.A.going); W.G.talk = true; W.go(LINGER + 2); assert.ok(!W.A.going, 'you are talking'); W.G.talk = false; W.go(.2); assert.ok(W.A.going);
  const g = W.A.free; assert.ok(g, 'also while she walks'); assert.ok(g.hold(true)); assert.ok(!W.A.on); g.hold(false); let last = { ...W.B.root.position }, step = 0; assert.ok(W.go(60, () => { const o = W.B.root.position; step = Math.max(step, Math.hypot(o.x - last.x, o.z - last.z)); last = { ...o }; return !W.A.on; }), 'she arrives'); assert.ok(W.d(W.G.home) < 1.4, W.d(W.G.home)); assert.ok(step < .25, 'never a jump: ' + step);
});
test('far away she is at her place again', () => { const W = stand('home', { x: PLACES.eira.x - 5, z: PLACES.eira.z + 5 }), q = W.A.free; q.hold(true); q.hold(false); W.me.x += 60; assert.ok(W.go(3, () => !W.A.on)); assert.ok(W.d(W.G.home) < .1); assert.equal(W.B.k, 1); });
test('her palace melts while she lies in your arms: she stays until you set her down, says goodbye and is gone', () => {
  const W = stand('palace'), q = W.A.free; q.hold(true); for (let i = 0; i < 200; i++) assert.ok(W.A.fades(DT)); assert.equal(W.B.k, 1); q.hold(false); let n = 0; while (W.A.fades(DT)) n++; assert.ok(n * DT > 1 && n * DT < 3, n * DT); assert.ok(W.B.k < .05); assert.ok(!W.A.on); assert.equal(stand('palace').A.fades(DT), false, 'who was not carried goes at once, as before');
});
test('the conductor, the button and your friends know her', () => {
  const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'), main = read('main.js'), carry = read('echo/carry.js'), run = read('echo/snow/run.js'); assert.match(carry, /parts\.snow\?\.free/); assert.match(main, /k === 'carry' \? \{ free: .{0,260}!parts\.snow\?\.full/); assert.match(run, /if \(f\.arms\) parts\.carry\?\.drop\?\.\(\);.*else arrive\(f\)/); assert.match(run, /talk\.stop\(\); let_\(F\.e\); arms\.stop\(\);/); assert.match(read('echo/mates_guest.js'), /ARMS = .*\|ice\|/);
});
