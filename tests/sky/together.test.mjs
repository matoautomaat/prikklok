// WOLKENTUIN: playing in the same land as a colleague (web/sky/echo/together.js), on a pretend line and a pretend clock. Nothing online is touched:
// whether the real channel answers the way this one does can only be seen on the real one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLine, createTogether, createTrack, pack, unpack, pace, cleanName, cleanLook, topicOf, STEP, LOST, MOST, BUDGET, KEEP, ANSWER } from '../../web/sky/echo/together.js';
import { togetherToday } from '../../supabase/functions/echo/server.js';
import { rng } from '../../web/sky/echo/rules/rand.js';

function clock(seed = 1) { // time that only goes on when we say so
  let now = 1000, n = 0; const L = new Map(), T = { now: () => now, random: rng(seed), setTimeout(f, ms) { L.set(++n, { f, at: now + ms, n }); return n; }, clearTimeout(h) { L.delete(h); }, get waiting() { return L.size; } };
  T.go = async ms => { const end = now + ms; for (;;) { await null; await null; await null; const q = [...L.entries()].filter(([, o]) => o.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0]; if (!q) break; L.delete(q[0]); now = Math.max(now, q[1].at); q[1].f(); } now = end; };
  return T;
}
function hall(T, { delay = 60 } = {}) { // one channel for everybody, as the real one: you do not hear yourself, and what is said takes a moment
  const all = new Set(), log = [];
  return { log, all, down: false, line({ topic, msg, up }) { const me = { topic, msg, on: false }; T.setTimeout(() => { if (all.has(me)) { me.on = true; up(true); } }, 30); all.add(me); const H = this;
    return { get up() { return me.on; }, send(k, o) { if (!me.on) return false; const text = JSON.stringify(o); log.push({ at: T.now(), k, o, size: text.length, topic }); for (const q of all) if (q !== me && q.topic === topic) T.setTimeout(() => { if (all.has(q) && q.on && !H.down) q.msg(k, JSON.parse(text)); }, delay * (0.6 + T.random())); return true; }, close() { all.delete(me); me.on = false; }, me }; } };
}
const ROOM = 'sky-0123456789abcdef0123456789abcdef', day = 864e5;
function phone(T, H, name, { here = 'isles', at = { x: 0, y: 1, z: 0, yaw: 0, ground: true }, ask, look = { who: 'bo', palette: 2 } } = {}) {
  const heard = [], P = { name, at: { vx: 0, vy: 0, vz: 0, ...at }, look, heard, on: true, T: createTogether({ ask: ask || (async () => ({ room: ROOM, name, now: 0, until: day })), line: o => (P.line = H.line(o)), me: () => ({ look: P.look }), here, T, on: Object.fromEntries(['come', 'go', 'wave', 'run', 'state'].map(k => [k, (...a) => heard.push([k, ...a])])) }) };
  P.said = k => heard.filter(h => h[0] === k); return P;
}
async function play(T, list, s, step = () => {}) { for (let i = 0; i < s * 20; i++) { await T.go(50); step(i / 20); for (const p of list) if (p.on) p.T.update(p.at); } }

test('two in the same land see each other come, walk, wave and go', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An Janssens'), b = phone(T, H, 'Bo', { at: { x: 5, y: 1, z: 0, yaw: 1, ground: true }, look: { who: 'xin', palette: 3, umbrella: 4 } });
  await play(T, [a, b], 3); assert.equal(a.T.people.size, 1); assert.equal(b.T.people.size, 1);
  const inA = [...a.T.people.values()][0], inB = [...b.T.people.values()][0]; assert.equal(inA.name, 'Bo'); assert.equal(inB.name, 'An'); assert.deepEqual([inA.look.who, inA.look.palette, inA.look.umbrella], ['xin', 3, 4]); assert.equal(a.T.state, 'on');
  // b walks a circle; what a sees of it is smooth and close to it, a little later
  const was = []; let worst = 0, jump = 0, last = null;
  await play(T, [a, b], 12, s => { const w = 5 / 6; Object.assign(b.at, { x: 5 + 6 * Math.sin(s * w), z: 6 - 6 * Math.cos(s * w), vx: 5 * Math.cos(s * w), vz: 5 * Math.sin(s * w), yaw: Math.PI / 2 - s * w }); was.push([b.at.x, b.at.z]); if (s < 3) return; const o = inA.at({}), d = Math.min(...was.slice(-30).map(q => Math.hypot(q[0] - o.x, q[1] - o.z))); worst = Math.max(worst, d); if (last) jump = Math.max(jump, Math.hypot(o.x - last.x, o.z - last.z)); last = { ...o }; });
  assert.ok(worst < 0.25, `at most ${worst.toFixed(2)} m beside the road`); assert.ok(jump < 0.6, `no jumps: ${jump.toFixed(2)} m in one picture of 0.05 s, he runs 0.25`);
  a.T.wave(); a.T.wave(); await play(T, [a, b], 0.5); assert.equal(b.said('wave').length, 1, 'two waves at once are one'); assert.equal(a.said('wave').length, 0);
  b.T.run('run_meadow', 0); b.T.run('run_meadow', 41.237); await play(T, [a, b], 0.5); assert.deepEqual(a.said('run').map(r => r.slice(2)), [['run_meadow', 0], ['run_meadow', 41.24]]);
  b.T.close(); b.on = false; await play(T, [a], 1); /* a moment: a goodbye can be written by somebody else */ assert.equal(a.T.people.size, 0); assert.equal(a.said('go').length, 1);
});

test('nobody else there: three small words and then silence', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An'); let s = 0; await play(T, [a], 300, t => { a.at.x = s = t * 4; }); assert.ok(H.log.length <= 3, `${H.log.length}`); assert.ok(H.log.every(m => m.k === 'hi')); assert.ok(s > 0);
  const b = phone(T, H, 'Bo'); await play(T, [a, b], 2); assert.equal(a.T.people.size, 1, 'who comes later is still seen');
});

test('somewhere else is not here, and tomorrow is another channel', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An'), b = phone(T, H, 'Bo', { here: 'castle' }); await play(T, [a, b], 6); assert.equal(a.T.people.size + b.T.people.size, 0);
  let n = 0; const ask = async () => ({ room: ROOM.slice(0, -1) + n++, name: 'Cy', now: 0, until: 120000 }), c = phone(T, H, 'Cy', { ask }); await play(T, [c], 200); assert.ok(n >= 2, 'asked again'); assert.notEqual(H.log.at(-1).topic, H.log.filter(m => m.o.n === 'Cy')[0].topic);
});

test('never more than four places a second, and with more people less often: the whole channel stays under its share', async () => {
  for (const n of [2, 4, 5, 9]) {
    const T = clock(n), H = hall(T), L = Array.from({ length: n }, (_, i) => phone(T, H, 'P' + i, { at: { x: i * 3, y: 1, z: 0, ground: true } })); await play(T, L, 8); H.log.length = 0;
    await play(T, L, 20, s => L.forEach((p, i) => { p.at.x = i * 3 + s * 5; p.at.vx = 5; })); const steps = H.log.filter(m => m.k === 's'), places = steps.reduce((a, m) => a + m.o.s.length, 0) / n / 20, delivered = steps.length / 20 * n;
    assert.ok(places <= 1000 / STEP + 0.1, `${n}: ${places} places a second`); assert.ok(places > 3, `${n}: ${places}`); assert.ok(delivered <= BUDGET * 1.12, `${n} people: ${delivered.toFixed(0)} messages a second`); assert.ok(L.every(p => p.T.people.size === n - 1));
    if (n === 4) assert.ok([...L[0].T.people.values()].every(p => p.track.late >= STEP * 2), 'cover both ticks until the next broadcast');
    assert.ok(Math.max(...H.log.map(m => m.size)) < 1600, 'small');
  }
  assert.equal(pace(2), STEP); assert.ok(pace(12) > 2500);
});

test('who stands still says almost nothing and stays', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An'), b = phone(T, H, 'Bo'); await play(T, [a, b], 5); H.log.length = 0; await play(T, [a, b], 60); assert.ok(H.log.length <= 2 * 60000 / KEEP + 2, `${H.log.length}`); assert.equal(a.T.people.size, 1);
  const P = [...a.T.people.values()][0]; await play(T, [a, b], 0.1, () => { b.at.x = 0; }); await play(T, [a, b], 2, s => { b.at.x = s * 5; b.at.vx = 5; }); const o = P.at({}); assert.ok(o.x > 4 && o.x < 10.5, `starts walking at once: ${o.x}`);
});

test('a phone that falls silent is gone after a while, also when it is our own line', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An'), b = phone(T, H, 'Bo'); await play(T, [a, b], 3); b.on = false; await play(T, [a], LOST / 1000 + 1); assert.equal(a.T.people.size, 0);
  b.on = true; await play(T, [a, b], 9); assert.equal(a.T.people.size, 1, 'and back again by itself'); assert.equal(b.T.people.size, 1); a.line.me.on = false; await play(T, [a, b], LOST / 1000 + 1); assert.equal(a.T.people.size, 0);
});

test('off is off: a goodbye, no timers left, nothing said after it', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An'), b = phone(T, H, 'Bo'); await play(T, [a, b], 3); a.T.close(); assert.equal(H.log.at(-1).k, 'b'); const n = H.log.length; a.T.update(a.at); a.T.wave(); a.T.run('run_meadow', 1); a.T.close(); assert.equal(H.log.length, n); b.T.close(); await T.go(2000); assert.equal(T.waiting, 0); assert.equal(a.T.people.size, 0);
  let ok; const c = phone(T, H, 'Cy', { ask: () => new Promise(r => { ok = r; }) }); c.T.close(); ok({ room: ROOM, name: 'Cy', now: 0, until: day }); await T.go(500); assert.equal(H.all.size, 0, 'switched off while the server was still thinking: never on the channel');
});

test('the server does not know it, or is away: the game goes on, and it is not asked for ever', async () => {
  const T = clock(), H = hall(T); let n = 0; const a = phone(T, H, 'An', { ask: async () => { n++; throw Object.assign(new Error('bad'), { code: 'bad' }); } }); await play(T, [a], 600); assert.equal(n, 2); assert.equal(a.T.state, 'none'); assert.equal(H.log.length, 0);
  let m = 0; const b = phone(T, H, 'Bo', { ask: async () => { if (++m < 4) throw Object.assign(new Error('x'), { code: 'network' }); return { room: ROOM, name: 'Bo', now: 0, until: day }; } }); await play(T, [b], 200); assert.equal(m, 4); assert.equal(b.T.state, 'on');
  const c = phone(T, H, 'Cy', { ask: async () => ({ room: null }) }); await play(T, [c], 2); assert.equal(c.T.state, 'none');
});

test('what comes in is checked or dropped', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An'); await play(T, [a], 1); const say = (k, o) => a.line.me.msg(k, o), s = [0, 1, 1, 1, 0, 0, 0, 0, 1, 0], i = 'abcdefghij';
  for (const m of [{}, { i: 'x' }, { i: '__proto__' }, { i, s: null }, { i, s: [1] }, { i, s: [0, NaN, 1, 1, 0, 0, 0, 0, 1, 0] }, { i, s: [0, '1', 1, 1, 0, 0, 0, 0, 1, 0] }]) say('hi', m); assert.equal(a.T.people.size, 0);
  say('hi', { i, n: '<img src=x onerror=1> Jan', l: { who: 'boss', palette: 1e9, head: '../../x', face: 7 }, s, a: 0 }); const P = a.T.people.get(i); assert.ok(P); assert.doesNotMatch(P.name, /[<>=]/); assert.deepEqual(P.look, { who: 'lan', palette: 7, umbrella: 0 });
  for (const m of [{ i }, { i, s: 'x' }, { i, s: [[1]] }, { i, s: [[1e99, 1e99, 0, 0, 0, 0, 0, 0, 1, 0], 'x'] }]) say('s', m); say('r', { i, r: 'a/b', t: 3 }); say('r', { i, r: 'run_meadow', t: 'x' }); say('nonsense', { i }); assert.equal(a.said('run').length, 0); const o = P.at({}); assert.ok([o.x, o.y, o.z, o.yaw].every(Number.isFinite)); say('s', { i, s: [[1e9, 1e9, -1e9, 1, 0, 0, 0, 0, 1023, 1]] }); assert.ok(Math.abs(P.at({}).x) <= 2000);
  for (let n = 0; n < 40; n++) say('hi', { i: 'z'.repeat(8) + String(10 + n), n: 'Z', s, a: 0 }); assert.equal(a.T.people.size, MOST);
  assert.equal(cleanName('  Jan-Willem de Vries'), 'Jan-Willem'); assert.equal(cleanName('陈丽'), '陈丽'); assert.equal(cleanName(7), '?'); assert.equal([...cleanName('x'.repeat(200))].length, 14); assert.equal(cleanLook(null).who, 'lan'); assert.equal(topicOf('short', 'isles'), null); assert.equal(topicOf(ROOM, '../x'), null);
});

test('a place survives the journey, a jump far away is a jump, and who is lost in the air stands still', () => {
  const q = unpack(pack({ x: 1.234, y: -5.6, z: 78.9, yaw: 7, vx: 3.21, vy: 0, vz: -2, ground: true, glide: false, climb: true, anim: 'sit' }, 1234.5)); assert.deepEqual([q.t, q.x, q.y, q.z, q.vx, q.vz, q.does], [1235, 1.23, -5.6, 78.9, 3.2, -2, 2]); assert.ok(Math.abs(q.yaw - (7 - Math.PI * 2)) < 0.01);
  const R = createTrack(), at = (t, x, o = {}) => unpack(pack({ x, y: 0, z: 0, yaw: 0, ground: true, ...o }, t)); R.add([at(0, 0)], 1000); R.add([at(250, 0)], 1250); R.add([at(500, 300)], 1500); let between = 0; for (let t = 1500; t < 2600; t += 16) { const x = R.at(t).x; if (x > 1 && x < 299) between++; } assert.equal(between, 0);
  const S = createTrack(); S.add([at(0, 0, { vx: 6, vy: 4, ground: false })], 1000); const o = S.at(9000); assert.ok(o.x <= 1.6 && o.ground && Math.hypot(o.vx, o.vy) < 0.01); assert.equal(createTrack().at(0), null);
});

// ------------------------------------------------------------ the words of the channel itself
function socket(T, { answer = 'ok' } = {}) { const all = []; return { all, connect(url) { const s = { url, sent: [], bufferedAmount: 0, closed: false, send(t) { const m = JSON.parse(t); s.sent.push(m); if (m.event === 'phx_join' && answer) T.setTimeout(() => s.onmessage?.({ data: JSON.stringify({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: answer, response: {} } }) }), 20); if (m.event === 'heartbeat' && !s.deaf) T.setTimeout(() => s.onmessage?.({ data: JSON.stringify({ topic: 'phoenix', event: 'phx_reply', ref: m.ref, payload: { status: 'ok' } }) }), 20); }, close() { s.closed = true; } }; all.push(s); T.setTimeout(() => s.onopen?.(), 10); return s; } }; }
test('the line joins, speaks, keeps alive, and comes back by itself', async () => {
  const T = clock(), W = socket(T), heard = [], ups = [], L = createLine({ url: 'https://example.test', key: 'k/1', topic: 'sky-a', msg: (k, o) => heard.push([k, o]), up: v => ups.push(v), connect: W.connect, T }); assert.equal(L.send('hi', {}), false); await T.go(100); const s = W.all[0];
  assert.equal(s.url, 'wss://example.test/realtime/v1/websocket?apikey=k%2F1&vsn=1.0.0'); assert.equal(s.sent[0].topic, 'realtime:sky-a'); assert.deepEqual(s.sent[0].payload.config.broadcast, { ack: false, self: false }); assert.deepEqual(s.sent[0].payload.config.postgres_changes, []); assert.deepEqual(ups, [true]);
  L.send('w', { i: 'x' }); const m = s.sent.at(-1); assert.deepEqual([m.topic, m.event, m.payload, m.join_ref], ['realtime:sky-a', 'broadcast', { type: 'broadcast', event: 'w', payload: { i: 'x' } }, s.sent[0].ref]);
  const say = o => s.onmessage({ data: typeof o === 'string' ? o : JSON.stringify(o) }); say({ topic: 'realtime:sky-a', event: 'broadcast', payload: { type: 'broadcast', event: 's', payload: { i: 1 } } }); say({ topic: 'realtime:other', event: 'broadcast', payload: { event: 's', payload: {} } }); say('nonsense'); say('null'); say('x'.repeat(30000)); assert.deepEqual(heard, [['s', { i: 1 }]]);
  await T.go(65000); assert.equal(s.sent.filter(q => q.event === 'heartbeat').length, 3); assert.equal(W.all.length, 1); s.deaf = true; await T.go(45000); assert.ok(s.closed); assert.equal(W.all.length, 2, 'no answer to a heartbeat: a new line'); assert.deepEqual(ups, [true, false, true]);
  L.close(); assert.equal(W.all[1].sent.at(-1).event, 'phx_leave'); assert.ok(W.all[1].closed); await T.go(200000); assert.equal(W.all.length, 2); assert.equal(T.waiting, 0);
});
test('a line that is refused is tried less and less often', async () => {
  const T = clock(), W = socket(T, { answer: 'error' }), L = createLine({ url: 'https://example.test', key: 'k', topic: 'sky-a', msg() {}, connect: W.connect, T }); await T.go(600000); assert.ok(W.all.length < 22, `${W.all.length} in ten minutes`); L.close(); assert.equal(T.waiting, 0);
});

test('the server: a name nobody can work out, the same all day for everybody, another one tomorrow, and only a first name', async () => {
  const now = 20000 * day + 5000, q = o => togetherToday({ secret: 'a-secret', name: 'An Janssens', now, ...o }), a = await q(), b = await q({ name: 'Bo', now: now + day - 6000 }); assert.equal(a.room, b.room); assert.match(a.room, /^sky-[0-9a-f]{32}$/); assert.equal(a.name, 'An'); assert.equal(a.until, 20001 * day);
  assert.notEqual((await q({ now: now + day })).room, a.room); assert.notEqual((await q({ secret: 'other' })).room, a.room); assert.equal((await q({ secret: '' })).room, null); assert.ok(topicOf(a.room, 'isles')); assert.doesNotMatch(JSON.stringify(a), /secret|Janssens/);
  const id = '6f1c2f2e-1111-4222-8333-444455556666', w = await q({ staff: id }); assert.match(w.who, /^[0-9a-f]{12}$/); assert.equal((await q({ staff: id, now: now + 40 * day, name: 'Anna' })).who, w.who, 'the same person on every day'); assert.notEqual((await q({ staff: id + '7' })).who, w.who); assert.notEqual((await q({ staff: id, secret: 'other' })).who, w.who); assert.equal(w.room, a.room); assert.equal('who' in a, false); assert.doesNotMatch(JSON.stringify(w), /6f1c2f2e/);
});

test('after a pause the first step arrives as quickly as in continuous motion', () => {
  const pos = (t, x, vx = 0) => unpack(pack({ x, vx, ground: true }, t));
  for (const pause of [0, 1000, 2500, 3500, 4750]) {
    const track = createTrack();
    for (let t = 0; t <= 1000; t += STEP) track.add([pos(t, 0)], t);
    const start = 1000 + pause;
    let last = 0;
    for (let t = 0; t <= 2000; t += 10) {
      if (t === STEP) track.add([pos(start, 0), pos(start + t, 5 * t / 1000, 5)], start + t);
      else if (t && !(t % STEP)) track.add([pos(start + t, 5 * t / 1000, 5)], start + t);
      const x = track.at(start + t).x;
      if (t === 500) assert.ok(x > 0.3, 'still waiting after ' + pause + 'ms idle');
      assert.ok(x >= last && x - last < 0.08, 'no backward motion or speed spikes');
      last = x;
    }
  }
});

test('late, missing, duplicate and reordered updates keep moving forward on a straight road', () => {
  const track = createTrack(), sample = t => unpack(pack({ x:t/200, vx:5, ground:true }, t));
  let last = 0;
  for (let t = 0; t <= 5600; t += 10) {
    if (t % STEP === 0 && t !== 1500 && t !== 2750) track.add([sample(t)], t);
    if (t === 1680) track.add([sample(1500)], t);
    if (t === 3100) {
      const was = track.late;
      track.add([sample(2750),sample(3000)], t);
      assert.equal(track.late, was);
    }
    const x = track.at(t).x;
    assert.ok(x >= last && x - last <= 0.057, 'no snap at ' + t);
    last = x;
  }
});

test('a stopped player sends the final position on the next available broadcast', async () => {
  const T = clock(), H = hall(T, { delay: 0 }), a = phone(T,H,'An'), b = phone(T,H,'Bo');
  await play(T,[a,b],5);
  const epoch = H.log.find(q => q.k === 's' && q.o.i === a.T.id).at;
  const align = (STEP - (T.now() - epoch) % STEP) % STEP;
  await T.go(align); a.T.update(a.at);
  H.log.length = 0;
  const first = T.now();
  // Two frames straddle the sample deadline. The second sample must queue
  // briefly to respect the channel rate and then go out, even at rest.
  for (const [ms,x,vx] of [[350,1,6],[150,1.3,0],[250,1.3,0],[250,1.3,0]]) {
    await T.go(ms); a.at.x=x; a.at.vx=vx; a.T.update(a.at);
  }
  const steps = H.log.filter(q => q.k === 's');
  assert.equal(steps.at(-1).o.s.at(-1)[1],1.3);
  assert.ok(steps.at(-1).at-first<=1000);
  assert.ok(steps.every((q,i)=>!i || q.at-steps[i-1].at>=STEP-8));
});

test('changing clothes while waiting for the first reply reaches the other player', async () => {
  const T = clock(), H = hall(T, { delay: 350 }), a = phone(T, H, 'An');
  await play(T, [a], 8);
  const b = phone(T, H, 'Bo');
  await play(T, [a, b], 0.1);
  assert.equal(b.T.people.size, 0);
  b.look.palette = 5;
  await play(T, [a, b], 2.8);
  assert.equal(a.T.people.get(b.T.id).look.palette, 5);
});

test('phone frame rates keep a pair near four movement broadcasts per second', async () => {
  for (const hz of [15, 30, 60, 90, 120]) {
    const T = clock(), H = hall(T, { delay: 0 }), a = phone(T, H, 'An'), b = phone(T, H, 'Bo');
    await play(T, [a, b], 6);
    H.log.length = 0;
    for (let frame = 1; frame <= hz * 10; frame++) {
      await T.go(1000 / hz);
      a.at.x = 5 * frame / hz;
      a.at.vx = 5;
      a.T.update(a.at);
      b.T.update(b.at);
    }
    const sends = H.log.filter(q => q.k === 's' && q.o.i === a.T.id);
    assert.ok(sends.length >= 37 && sends.length <= 41, hz + ' Hz sent ' + sends.length + ' packets');
    for (let i = 1; i < sends.length; i++) {
      const ms = sends[i].at - sends[i - 1].at;
      assert.ok(ms >= STEP - 8 && ms <= 280, hz + ' Hz gap ' + ms);
    }
  }
});

test('a slow phone does not throw a jumping friend upwards and then pull them back', () => {
  const track = createTrack();
  const frames = [[0, 0, 0], [300, 0, 0], [800, 0.61, 8.1], [1500, 1.1, 6.5],
    [2000, 1.36, 3.2], [2400, 1.5, 1], [3000, 1.52, -0.5], [3600, 1.42, -2.3],
    [4300, 0.61, -8.1], [4800, 0, 0]];
  let last = 0, high = 0;
  for (let t = 0; t <= 5500; t += 10) {
    if (t === frames[0]?.[0]) {
      const [, y, vy] = frames.shift();
      track.add([unpack(pack({ y, vy, ground: !y }, t))], t);
    }
    const { y } = track.at(t);
    assert.ok(y >= -0.01 && y <= 1.6, 'jump height ' + y + ' at ' + t);
    assert.ok(Math.abs(y - last) < 0.18, 'correction ' + (y - last) + ' at ' + t);
    high = Math.max(y, high); last = y;
  }
  assert.ok(high >= 1.5);
  assert.equal(last, 0);
});

test('two players who both lose contact can rediscover each other after a stall', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An'), b = phone(T, H, 'Bo');
  await play(T, [a, b], 8);
  assert.equal(a.T.people.size + b.T.people.size, 2);
  H.down = true;
  await play(T, [a, b], LOST / 1000 + 1);
  assert.equal(a.T.people.size + b.T.people.size, 0);
  H.down = false;
  await play(T, [a, b], 5);
  assert.ok(a.T.people.has(b.T.id) && b.T.people.has(a.T.id));
  b.on = false; b.line.me.on = false;
  await play(T, [a], LOST / 1000 + 8);
  H.log.length = 0;
  await play(T, [a], 20);
  assert.equal(H.log.length, 0, 'discovery stops if no one responds');
});

test('a guest asks for the room every few minutes: the same room keeps the line, another one is moved to, and who is taken out is gone at once', async () => {
  const T = clock(), H = hall(T), N = { room: ROOM, no: false }; let asks = 0; const ask = name => async () => { asks++; if (N.no === name) throw Object.assign(Error('auth'), { code: 'auth' }); return { room: N.room, name, now: T.now(), until: T.now() + 3e5 }; };
  const a = phone(T, H, 'Mila', { ask: ask('Mila') }), b = phone(T, H, 'Juno', { ask: ask('Juno') }); await play(T, [a, b], 3); const line = a.line; assert.equal(a.T.people.size, 1);
  await play(T, [a, b], 700); assert.ok(asks >= 6, String(asks)); assert.equal(a.line, line); assert.equal(a.said('go').length + b.said('go').length, 0, 'nobody blinks'); assert.equal(a.T.state, 'on');
  N.room = ROOM.replace('0', 'f'); N.no = 'Juno'; await play(T, [a, b], 340); assert.notEqual(a.line, line); assert.equal(a.T.people.size + b.T.people.size, 0); assert.equal(a.T.state, 'on'); assert.equal(b.T.state, 'none'); assert.equal([...H.all].length, 1, 'only who may stay has a line');
});

// ------------------------------------------------------------ somebody who shouts or writes under another name (GUESTS: people from outside are in a room too)
const hi = (i, o = {}) => ({ i, n: 'X' + i, l: {}, s: pack({ x: 0, y: 1, z: 0, yaw: 0 }, 1), ...o }), nameN = n => 'z' + String(n).padStart(9, '0');
test('two thousand messages in one moment stay small: few figures, few answers; and the friend who was there is still there', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An'), b = phone(T, H, 'Bo'); await play(T, [a, b], 3); H.log.length = 0; const me = [...H.all].find(q => q.me === undefined && q.topic && q !== b.line.me);
  for (let n = 0; n < 1000; n++) { a.line.me.msg('hi', hi(nameN(n), { a: 1 })); a.line.me.msg('b', { i: nameN(n) }); } assert.ok(a.said('come').length <= 1 + MOST, `${a.said('come').length} figures`); assert.ok(a.T.people.size <= MOST);
  await play(T, [a, b], 10, s => { b.at.x = s; for (let n = 0; n < 10; n++) a.line.me.msg('hi', hi(nameN(5000 + Math.round(s * 1000) + n), { a: 1 })); }); assert.ok(a.said('come').length <= 1 + MOST + 2 * 10 + 2, `${a.said('come').length} figures in ten seconds`); assert.ok([...a.T.people.values()].some(P => P.name === 'Bo'), 'who goes on talking stays');
  assert.ok(H.log.filter(m => m.k === 'hi' && m.o.a === 0).length <= 2 * (10000 / ANSWER + 3), 'three greetings back at once, then one every five seconds'); a.T.close(); b.T.close(); await T.go(200); assert.equal(T.waiting, 0, 'nothing is left waiting');
});
test('a goodbye that somebody else writes does nothing to who goes on; a real one works at once, and a page that is loaded again is there again', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An'), b = phone(T, H, 'Bo'), run = s => { b.at.x = s * 3; b.at.vx = 3; }; await play(T, [a, b], 3, run); const P = [...a.T.people.values()][0];
  for (let n = 0; n < 5; n++) { a.line.me.msg('b', { i: b.T.id }); await play(T, [a, b], 1, run); } assert.equal(a.said('go').length, 0); assert.equal([...a.T.people.values()][0], P);
  const id = b.T.id; b.T.close(); b.on = false; await play(T, [a], 1); assert.equal(a.said('go').length, 1); assert.equal(a.T.people.size, 0);
  const c = phone(T, H, 'Bo'); await play(T, [a, c], 2, () => {}); assert.equal(a.T.people.size, 1); a.line.me.msg('b', { i: c.T.id }); a.line.me.msg('hi', hi(c.T.id)); assert.equal(a.said('come').length, 3, 'a new clock is a new figure'); assert.ok(id);
});
test('who stands still says little: a goodbye somebody else writes does nothing to him either, and a real one works after six seconds', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An'), b = phone(T, H, 'Bo'); await play(T, [a, b], 4); for (let n = 0; n < 6; n++) { a.line.me.msg('b', { i: b.T.id }); await play(T, [a, b], 3.5); } assert.equal(a.said('go').length, 0); await play(T, [a, b], 6); b.T.close(); b.on = false; await play(T, [a], 4); assert.equal(a.T.people.size, 1); await play(T, [a], 3); assert.equal(a.T.people.size, 0);
});
test('who comes a second after another sees everybody within a second', async () => {
  const T = clock(), H = hall(T), L = ['An', 'Bo', 'Cas'].map(n => phone(T, H, n)); await play(T, L, 20); for (const n of ['Dee', 'Eef', 'Fay']) { const p = phone(T, H, n); L.push(p); await play(T, L, 1); assert.equal(p.T.people.size, L.length - 1, n); }
});
test('fourteen and more in one land: nobody vanishes and comes back', async () => {
  const T = clock(), H = hall(T), L = Array.from({ length: 15 }, (_, n) => phone(T, H, 'P' + 'abcdefghijklmno'[n])); await play(T, L, 20, s => L.forEach((p, n) => { if (n % 2) p.at.x = s; })); const n = L.map(p => p.said('go').length); await play(T, L, 60, s => L.forEach((p, i) => { if (i % 2) p.at.x = 20 + s; })); assert.deepEqual(L.map(p => p.said('go').length), n); for (const p of L) assert.equal(p.T.people.size, MOST);
});
test('the list of who is online: two thousand messages stay small, a goodbye somebody else writes does nothing to who goes on, and a full list takes in who comes', async () => {
  const { createList, MOST_LIST, EVERY } = await import('../../web/sky/echo/mates_list.js'), T = clock(), H = hall(T); let l = null, n = 0, painted = 0; const o = createList({ ask: async () => ({ room: ROOM, name: 'An', now: 0, until: day }), line: q => (l = H.line(q)), here: 'isles', T, on: () => painted++ }), p = (i, q = {}) => l.me.msg('p', { i, n: 'Y' + i.replace(/\d/g, d => 'abcdefghij'[d]), h: 'isles', w: 'bo', d: '', a: 1, ...q }); await T.go(500); H.log.length = 0;
  p('realfriend', { n: 'Bo' }); await T.go(1000); for (let i = 0; i < 1000; i++) { p(nameN(i)); l.me.msg('b', { i: nameN(i) }); } assert.equal(o.list.length, MOST_LIST); assert.ok(painted <= 2 * MOST_LIST, `${painted}`); assert.ok(o.list.some(q => q.name === 'Bo')); await T.go(4000); assert.ok(H.log.length <= 2);
  await T.go(3000); assert.deepEqual(o.list.map(q => q.name), ['Bo'], 'the others said goodbye'); l.me.msg('b', { i: 'realfriend' }); await T.go(2000); p('realfriend', { n: 'Bo' }); await T.go(8000); assert.equal(o.list.length, 1, 'he goes on');
  l.me.msg('b', { i: 'realfriend' }); p('realfriend2', { n: 'Bo' }); assert.deepEqual(o.list.map(q => q.id), ['realfriend2'], 'loaded again: one line'); for (let i = 0; i < MOST_LIST + 1; i++) { p(nameN(i)); await T.go(600); } assert.equal(o.list.length, MOST_LIST); assert.ok(!o.list.some(q => q.name === 'Bo') && o.list.some(q => q.id === nameN(MOST_LIST))); o.close(); await T.go(100); assert.equal(T.waiting, 0); assert.ok(EVERY > 0);
});
test('a full land: who comes takes the place of who was silent longest', async () => {
  const T = clock(), H = hall(T), a = phone(T, H, 'An'); await play(T, [a], 1); for (let n = 0; n < MOST; n++) { a.line.me.msg('hi', hi(nameN(n))); await T.go(100); } a.line.me.msg('s', { i: nameN(0), s: [pack({ x: 1, y: 1, z: 0, yaw: 0 }, 900)] }); await T.go(1000); a.line.me.msg('hi', hi(nameN(98))); assert.ok(!a.T.people.has(nameN(98)), 'not for somebody who was heard just now'); await T.go(4500);
  a.line.me.msg('hi', hi(nameN(99))); assert.equal(a.T.people.size, MOST); assert.ok(a.T.people.has(nameN(99)) && a.T.people.has(nameN(0)) && !a.T.people.has(nameN(1)));
});
test('a whole land at once is there at once, and a line that stood still is heard', async () => {
  const T = clock(), H = hall(T), L = Array.from({ length: 9 }, (_, n) => phone(T, H, 'P' + 'abcdefghi'[n])); await play(T, L, 8); for (const p of L) assert.equal(p.T.people.size, 8, p.name);
  const a = L[0], from = H.log.length; H.down = true; await play(T, L, 6, s => L.forEach(p => { p.at.x = s * 4; })); H.down = false; for (const m of H.log.slice(from)) if (m.o.i !== a.T.id) a.line.me.msg(m.k, m.o); await play(T, L, 1); assert.equal(a.T.people.size, 8);
});
test('what somebody says he beat before is left out while you do not trust the room', async () => {
  for (const trust of [true, false]) { const T = clock(), H = hall(T); let l = null; const o = createTogether({ trust: () => trust, ask: async () => ({ room: ROOM, name: 'An', now: 0, until: day }), line: q => (l = H.line(q)), me: () => ({ look: {} }), here: 'isles', T }); await T.go(100); l.me.msg('hi', hi(nameN(1), { b: ['meadow1.0.5'], bt: ['open-abc-def'] })); const P = o.people.get(nameN(1)); assert.deepEqual([P.beaten?.length ?? 0, Object.keys(P.beatenBy ?? {}).length], trust ? [1, 1] : [0, 0]); o.close(); }
});
test('the time of the room is over and nobody says the next one: out of it, and on asking; also when the question hangs. Here and in the list of who is online', async () => {
  const { createList } = await import('../../web/sky/echo/mates_list.js');
  for (const how of ['fails', 'hangs']) for (const list of [false, true]) {
    const T = clock(), H = hall(T); let n = 0, ok = true; const ask = async () => { n++; if (ok) return { room: n < 3 ? ROOM : ROOM.replace(/.$/, '0'), name: 'An', who: 'abcdef123456', now: 0, until: 3e5 }; if (how === 'hangs') return new Promise(() => {}); throw Object.assign(Error('refused'), { code: 'refused' }); };
    const o = list ? createList({ ask, line: q => H.line(q), here: 'isles', T }) : createTogether({ ask, line: q => H.line(q), me: () => ({ look: {} }), here: 'isles', T }); await T.go(1000); assert.equal(H.all.size, 1); ok = false; await T.go(3e5 - 2000); assert.equal(H.all.size, 1, 'not before its time');
    await T.go(50000); assert.equal(H.all.size, 0, `${how} ${list}: left`); const m = n; await T.go(36e5); assert.ok(n > m + 5, `asks on: ${n - m}`); ok = true; await T.go(4e5); assert.equal(H.all.size, 1, 'and back'); o.close(); assert.equal(H.all.size, 0);
  }
});
