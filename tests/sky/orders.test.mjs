// The wishes of the guests in Chen's Garden on the page (web/sky/echo/orders): where a bubble goes, its picture, and who asks, brings and leaves. The service itself: tests/echo/orders.test.mjs.
import test from 'node:test'; import assert from 'node:assert/strict';
const node = () => { const l = new Set(); return { style: {}, children: [], textContent: '', classList: { add: (...k) => k.forEach(q => l.add(q)), remove: (...k) => k.forEach(q => l.delete(q)), toggle: (k, v) => (v ?? !l.has(k) ? l.add(k) : l.delete(k)), contains: k => l.has(k) }, set innerHTML(v) { this.children = [node(), node(), node()]; }, get firstChild() { return this.children[0]; }, get lastChild() { return this.children.at(-1); }, append(...e) { this.children.push(...e); }, insertAdjacentHTML() {}, remove() {}, getContext: () => ({ drawImage() {}, putImageData() {} }) }; };
globalThis.document = { createElement: node, head: node() }; globalThis.ImageData = class {}; globalThis.requestAnimationFrame = f => f();
const { createOrders, placeOf, hushed, LASTS, OUT } = await import('../../web/sky/echo/orders/index.js'), { raster } = await import('../../web/sky/echo/orders/picture.js'), { MENU } = await import('../../web/sky/echo/rules/orders.js'), plan = await import('../../web/sky/places/resto_plan.js');
const settle = () => new Promise(r => setTimeout(r, 0));

test('a bubble stays over the head, and goes to the edge when the guest is not in the picture', () => {
  for (const [w, h] of [[844, 390], [390, 844]]) {
    const a = placeOf(.5, .4, true, w, h); assert.deepEqual([a.x, a.y, a.edge], [w / 2, h * .4, false]);
    for (const [X, Y, front] of [[1.6, .5, true], [-2, .4, true], [.5, -3, true], [.5, 4, true], [.5, .5, false], [.1, .4, false], [.9, .6, false], [40, -40, false]]) { const q = placeOf(X, Y, front, w, h); assert.ok(q.edge && q.x >= 39 && q.x <= w - 39 && q.y >= 60 && q.y <= h * .61, `${w} ${X},${Y},${front}: ${q.x},${q.y}`); if (!front) assert.ok(Math.min(q.x, w - q.x) < 42, 'behind you: at a side'); }
    assert.ok(placeOf(1.6, .5, true, w, h).x > w / 2 && placeOf(-2, .5, true, w, h).x < w / 2); assert.ok(placeOf(.9, .5, false, w, h).x < w / 2, 'behind you everything is the other way round');
  }
});
test('no bubble over a guest who is not drawn, and none over your own plate', () => {
  const up = { y: 100, edge: false }, low = { y: 250, edge: false }, side = { y: 100, edge: true };
  assert.deepEqual([hushed(undefined, false, low, 390), hushed(1, false, side, 390), hushed(.3, false, up, 390)], [false, false, true]);
  assert.deepEqual([hushed(1, true, up, 390), hushed(1, true, low, 390), hushed(1, true, side, 390)], [false, true, true]);
});
test('what can be made has a picture', () => { for (const k of MENU) { const l = raster(k, 40); let n = 0; for (let i = 3; i < l.length; i += 4) n += l[i] > 200; assert.ok(n > 150, `${k}: ${n}`); } assert.equal(raster('nothing', 20), null); });

async function room() {
  const W = { sent: [], wait: 0, next: [], fail: false, now: 0, gifts: new Map() }, person = (seat, x, z, party) => { const P = { at: { id: seat }, on: true, x, y: 0, z, yaw: 0, seat: .45, size: 1, busy: false, steps: null, g: new Float32Array(60), party }; return P; }, table = () => ({ state: 'here', stay: 300, bill: false });
  const [x0, z0, x1, z1] = Object.entries(plan.ROOMS).filter(([k]) => k !== 'kitchen').map(q => q[1].box).sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]))[0], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; W.people = [0, 1, 2, 3].map(i => person('s' + i, cx + i - 1.5, cz, table()));
  const me = { x: cx, y: 0, z: cz }, clock = performance.now.bind(performance); performance.now = () => W.now; W.end = () => { performance.now = clock; };
  const env = { w: { camera: null }, at: { x: 0, y: 0, z: 0, yaw: 0 }, me, plan, t: k => ({ 'order.got': '+{c} coins +{x} XP', 'order.coins': '+{c} coins', 'order.fun': 'for fun' })[k], audio: null, ui: { layer: node, each: () => () => {}, icon: () => '', root: node() }, store: { do: async (_, a) => { W.sent.push(a); if (W.fail) throw new Error('network'); if (a.do === 'ask') return { wait: 45000, fresh: W.next.shift() }; if (a.do === 'cook') return { ticket: { id: 9, dish: a.dish, seed: 7, level: 1 } }; if (a.do === 'bring') return { wait: 45000, tier: 3, got: a.id ? { coins: 4, xp: 25 } : { coins: 0, xp: 0 } }; return { wait: 1000 }; } }, part: k => (k === 'crowd' ? { people: W.people, jobs: W.jobs, servers: W.servers } : k === 'acts' ? { gifts: W.gifts } : null) };
  W.O = await createOrders(env); W.me = me; W.home = { ...me }; W.go = async (s, step = .5) => { for (let t = 0; t < s; t += step) { W.now += step * 1000; W.O.update(); await settle(); } }; W.did = k => W.sent.filter(q => q.do === k); return W;
}
test('come in, somebody asks, the wrong dish, the right one, and out', async () => {
  const W = await room(); try {
    W.next.push({ id: 1, thing: 'tea' }); await W.go(4); assert.equal(W.did('in').length, 1); const o = W.O.open[0]; assert.equal(W.O.wants(o.seat), 'tea'); assert.equal(W.O.open.length, 1); assert.ok(o.e.children[0]);
    assert.equal(W.O.offer(o.P, { thing: 'juice' }), false); assert.equal(o.mode, 'no'); assert.equal(o.P.act, 'no'); o.P.steps[0][1](.4, .3); await W.go(2); assert.equal(o.mode, 'ask'); assert.equal(W.O.offer(W.people.find(P => P !== o.P), { thing: 'juice' }), true, 'who asked nothing takes anything');
    assert.deepEqual(await W.O.begun('tea'), { seed: 7, level: 1, ticket: 9 }); assert.equal(W.O.offer(o.P, { thing: 'tea' }), true); assert.equal(W.O.served({ seat: o.seat, thing: 'tea', ticket: 9, log: [1, 1] }), true); W.gifts.set(o.seat, { t: 0, name: 'tea', P: o.P }); assert.equal(o.mode, 'heart'); await settle(); assert.equal(o.e.lastChild.textContent, '+4 coins +25 XP'); { const { rid, ...b } = W.did('bring')[0]; assert.match(rid, /^[\w-]{4,40}$/, 'a number of its own: sent twice it pays once'); assert.deepEqual(b, { do: 'bring', id: 1, ticket: 9, log: [1, 1] }); } assert.equal(W.O.wants(o.seat), null); assert.equal(W.O.served({ seat: o.seat, thing: 'tea', ticket: 9, log: [1, 1] }), false, 'no second time'); await W.go(1); assert.equal(W.O.open.length, 1, 'one heart, not two');
    W.me.x += 200; await W.go(1); assert.equal(W.did('out').length, 0, 'a step outside is not leaving'); await W.go(OUT + 1); assert.equal(W.did('out').length, 1); assert.equal(W.O.inside, false); assert.equal(await W.O.begun('tea'), null);
  } finally { W.O.dispose(); W.end(); }
});
test('who still waits for his own food is not given a wish: a waiter would put a plate on yours', async () => {
  const W = await room(); try {
    const [a, b, c, d] = W.people.map(P => P.at.id); W.jobs = [{ id: a, kind: 'rice' }, { id: d, clear: true }]; W.servers = [{ job: { id: b, kind: 'soup' }, list: [{ id: c, kind: 'duck' }, { id: b, kind: 'soup' }] }];
    W.next.push({ id: 1, thing: 'tea' }); await W.go(4); assert.equal(W.O.open[0].seat, d, 'an old plate that goes away is no reason'); W.O.open[0].P.party.state = 'going'; await W.go(5); assert.equal(W.O.open.length, 0); W.servers[0].list[0].done = true; await W.go(3); assert.equal(W.O.open[0].seat, c);
  } finally { W.O.dispose(); W.end(); }
});
test('the wish passes on when the guest leaves or a friend was first; after some minutes it goes by itself', async () => {
  const W = await room(); try {
    W.next.push({ id: 1, thing: 'tea' }); await W.go(4); const a = W.O.open[0]; a.P.party.state = 'going'; await W.go(3); const b = W.O.open[0]; assert.equal(b.id, 1); assert.notEqual(b.P, a.P); W.gifts.set(b.seat, { t: 0, name: 'juice', P: b.P }); await W.go(1); assert.ok(W.O.open.some(o => o.mode === 'heart' && o.P === b.P), 'you see that somebody brought it'); await W.go(3); const c = W.O.open.find(o => o.id === 1); assert.ok(c && c.P !== b.P && c.mode === 'ask'); await W.go(LASTS + 5, 5); assert.equal(W.O.open.filter(o => o.id === 1).length, 0); assert.deepEqual(W.did('drop').map(q => q.id), [1]);
  } finally { W.O.dispose(); W.end(); }
});
test('no line: nobody asks and nothing breaks; without a ticket the guest is happy but pays nothing; what has no picture is not asked', async () => {
  const W = await room(); try {
    W.fail = true; await W.go(10); assert.equal(W.O.open.length, 0); assert.ok(W.did('in').length <= 1, 'not every picture again'); assert.equal(await W.O.begun('tea'), null); await W.go(20); W.fail = false; W.next.push({ id: 5, thing: 'nothing' }, { id: 6, thing: 'juice' }); await W.go(25); assert.deepEqual(W.did('drop').map(q => q.id), [5]); await W.go(50); const o = W.O.open[0]; assert.equal(o.thing, 'juice'); assert.equal(W.O.served({ seat: o.seat, thing: 'juice' }), true); await settle(); assert.equal(W.did('bring').length, 0); assert.ok(o.e.classList.contains('has-line') && o.e.lastChild.textContent === 'for fun', 'one quiet line, no coins'); assert.deepEqual(W.did('drop').map(q => q.id), [5, 6]);
  } finally { W.O.dispose(); W.end(); }
});
