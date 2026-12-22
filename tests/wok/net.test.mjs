// WOK WARS multiplayer, tested without a network: a pretend Supabase Realtime
// (the Phoenix protocol over fake sockets, with delay, jitter, loss and
// messages overtaking each other) in pretend time. Run: node --test tests/wok/
// VERBOSE=1 prints the numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createNet, encode, decode, cleanName, cleanCode, roomTopic } from '../../web/wok/net.js';
import { createRace, newRunner } from '../../web/wok/sim.js';

const say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
function rand(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------ pretend time
function makeWorld(o = {}) {
  const W = { t: 0, R: rand(o.seed || 1), q: [], n: 0, clients: [], lag: 35, jitter: 25, loss: 0.01, perSecond: 100, count: 0, kicks: 0, log: [], race: 0, ...o };
  const before = (a, b) => a.t - b.t || a.n - b.n;
  W.at = (t, f) => { const e = { t: Math.max(t, W.t), n: W.n++, f }; let i = W.q.length; W.q.push(e); while (i) { const p = (i - 1) >> 1; if (before(W.q[p], e) <= 0) break; W.q[i] = W.q[p]; i = p; } W.q[i] = e; return e; };
  const pop = () => { const top = W.q[0], e = W.q.pop(); if (W.q.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= W.q.length) break; if (c + 1 < W.q.length && before(W.q[c + 1], W.q[c]) < 0) c++; if (before(W.q[c], e) >= 0) break; W.q[i] = W.q[c]; i = c; } W.q[i] = e; } return top; };
  W.run = async ms => { const end = W.t + ms; let k = 0; while (W.q.length && W.q[0].t <= end) { const e = pop(); W.t = e.t; e.f?.(); if (++k % 8 === 0) await null; } W.t = end; for (let i = 0; i < 6; i++) await null; };
  W.until = async (f, max = 20000, what = 'something') => { const end = W.t + max; while (!f()) { if (W.t >= end) assert.fail('waited in vain for ' + what); await W.run(50); } };

  // ---------------------------------------------------------- the pretend server
  const topics = new Map(); let refs = 0;
  W.topics = topics;
  const recent = [];
  const tally = n => { W.count += n; recent.push([W.t, n]); while (recent[0][0] < W.t - 5000) recent.shift(); const now5 = recent.reduce((s, r) => s + r[1], 0) / 5; if (now5 > (W.peak || 0)) { W.peak = now5; W.peakAt = W.t; } };
  const deliver = (s, m, lossy) => { if (!s.live || lossy && W.R() < W.loss) return; const c = s.client; tally(1); const at = W.t + c.lag + W.R() * W.jitter; if (!lossy) s.lastOut = Math.max(s.lastOut || 0, at); W.at(lossy ? at : s.lastOut, () => c.wake(() => s.live && s.ws.onmessage?.({ data: typeof m === 'string' ? m : JSON.stringify(m) }))); };
  const metas = (tp, ok) => { const o = {}; for (const [s, x] of tp.pres) if (ok(s)) (o[x.key] ||= { metas: [] }).metas.push(x.meta); return o; };
  // As seen on the real service (22-12-2026): it has several machines. Presence on
  // your own one is told at once, the rest in rounds of 1.5 s, and the first
  // presence_state knows only your own machine.
  const round = f => W.at(Math.ceil((W.t + 1) / 1500) * 1500, f);
  const tell = (s, topic, joins, leaves) => { if (topics.get(topic)?.subs.has(s) && (Object.keys(joins).length || Object.keys(leaves).length)) deliver(s, { topic, event: 'presence_diff', payload: { joins, leaves }, ref: null }); };
  const diff = (tp, topic, joins, leaves, from) => { for (const [s, o] of tp.subs) if (o.presence) { if (s.node === from.node) tell(s, topic, joins, leaves); else round(() => tell(s, topic, joins, leaves)); } };
  const out = (s, topic) => { const tp = topics.get(topic); if (!tp?.subs.has(s)) return; tp.subs.delete(s); const p = tp.pres.get(s); if (p) { tp.pres.delete(s); diff(tp, topic, {}, { [p.key]: { metas: [p.meta] } }, s); } if (!tp.subs.size) topics.delete(topic); };
  W.gone = s => { if (!s.live) return; s.live = false; for (const t of [...topics.keys()]) out(s, t); };
  function server(s, text) {
    const m = JSON.parse(text), { topic, event, payload: p, ref } = m;
    const reply = (status, response = {}) => { if (s.live) W.at(W.t + s.client.lag + W.R() * W.jitter, () => s.client.wake(() => s.live && s.ws.onmessage?.({ data: JSON.stringify({ topic, event: 'phx_reply', ref, payload: { status, response } }) }))); };
    if (topic === 'phoenix') return reply('ok');
    assert.ok(topic.startsWith('realtime:'));
    if (event === 'phx_join') {
      const tp = topics.get(topic) || topics.set(topic, { subs: new Map(), pres: new Map() }).get(topic);
      tp.subs.set(s, { presence: p.config.presence.enabled, key: p.config.presence.key || 'k' + ++refs, jr: ref }); reply('ok', { postgres_changes: [] });
      if (p.config.presence.enabled) W.at(W.t + 5, () => deliver(s, { topic, event: 'presence_state', payload: metas(tp, o => o.node === s.node), ref: null }));
      if (p.config.presence.enabled) round(() => tell(s, topic, metas(tp, o => o.node !== s.node), {}));
      return;
    }
    const tp = topics.get(topic), me = tp?.subs.get(s); if (!me) return reply('error', { reason: 'unmatched topic' });
    if (event === 'phx_leave') { out(s, topic); return reply('ok'); }
    if (event === 'broadcast') { tally(1); W.tap?.(topic, p, s); for (const o of tp.subs.keys()) if (o !== s) deliver(o, { topic, event: 'broadcast', payload: p, ref: null }, true); return; }
    if (event === 'presence') {
      tally(1); const old = tp.pres.get(s);
      if (p.event === 'untrack') { if (old) { tp.pres.delete(s); diff(tp, topic, {}, { [old.key]: { metas: [old.meta] } }, s); } return; }
      assert.ok(Object.keys(p.payload).length <= 10, 'presence keys');
      const meta = { ...p.payload, phx_ref: 'r' + ++refs }; tp.pres.set(s, { key: me.key, meta });
      diff(tp, topic, { [me.key]: { metas: [meta] } }, old ? { [me.key]: { metas: [old.meta] } } : {}, s); reply('ok');
    }
  }
  W.kickAll = () => { W.kicks++; for (const [topic, tp] of [...topics]) for (const s of [...tp.subs.keys()]) { deliver(s, { topic, event: 'system', payload: { status: 'error', extension: 'system', message: 'Too many messages per second' }, ref: null }); deliver(s, { topic, event: 'phx_close', payload: {}, ref: tp.subs.get(s).jr }); out(s, topic); } };

  // ---------------------------------------------------------- one phone
  W.client = (id, opt = {}) => {
    const c = { id, lag: opt.lag ?? W.lag * (0.6 + W.R()), skew: W.R() * 1e6, asleep: false, held: [], socks: [], offline: false, ev: {}, log: [], vis: null };
    c.wake = f => { if (c.asleep) c.held.push(f); else f(); };
    const transport = {
      now: () => W.t + c.skew, random: W.R, clearTimeout: e => { if (e) e.f = null; },
      setTimeout: (f, ms) => { const e = W.at(W.t + Math.max(1, ms), () => { const g = e.g; e.f = null; c.wake(() => { if (e.g) g(); }); }); e.g = f; const h = {}; Object.defineProperty(h, 'f', { set() { e.f = null; e.g = null; } }); return h; },
      visibility: cb => { c.vis = cb; return () => { c.vis = null; }; },
      connect: () => {
        const ws = { bufferedAmount: 0, send: d => { const l = c.lag + W.R() * W.jitter; assert.ok(d.length < 60000, 'huge'); s.last = Math.max(s.last, W.t + l); W.at(s.last, () => { if (s.live) server(s, d); }); }, close: () => { W.at(Math.max(s.last, W.t + c.lag), () => W.gone(s)); } };
        const s = { ws, client: c, live: false, last: 0, node: Math.floor(W.R() * 2) };
        c.socks.push(s);
        if (c.offline) W.at(W.t + 300, () => c.wake(() => ws.onclose?.())); else W.at(W.t + c.lag * 3, () => { s.live = true; c.wake(() => ws.onopen?.()); });
        return ws;
      },
    };
    c.net = createNet({ url: 'https://x.test', key: 'k', me: { id, name: opt.name || 'Kok ' + id, look: { hat: 2, col: '#aa3300' } }, transport, limits: { messagesPerSecond: W.perSecond } });
    for (const e of ['players', 'room', 'starting', 'event', 'results', 'rematch', 'correction', 'hostchanged', 'closed', 'status']) { c.ev[e] = []; c.net.on(e, x => { c.ev[e].push(x); c['on_' + e]?.(x); }); }
    // the network falls away: cut() is noticed at once, hush() only by silence
    c.cut = () => { c.offline = true; for (const s of c.socks) { const was = s.live; W.gone(s); if (was) c.wake(() => s.ws.onclose?.()); } };
    c.back = () => { c.offline = false; };
    c.sleep = () => { c.vis?.(false); c.asleep = true; };
    c.wakeUp = () => { c.asleep = false; const h = c.held; c.held = []; for (const f of h) f(); c.vis?.(true); };
    player(W, c, opt); W.clients.push(c); return c;
  };
  return W;
}

// ------------------------------------------------------------ one phone's game
// A bot of sim.js stands in for the person. Every phone has only its own runner
// in its race; the host also has the bots.
function player(W, c, opt) {
  c.race = null; const net = c.net;
  const only = rs => { const r = c.race.runners; r.length = 0; r.push(...rs); };
  c.on_starting = s => {
    c.fixes = 0; c.finished = false; c.start = s;
    const all = s.order.map(id => { const b = s.bots.find(q => q.id === id); return newRunner(id, { bot: { skill: b ? b.skill : opt.skill ?? 0.75 } }); });
    c.race = createRace({ seed: s.seed, level: s.level, runners: all });
    c.meR = all.find(r => r.id === c.id) || null; c.bots = all.filter(r => s.bots.some(b => b.id === r.id));
    only([c.meR, ...(net.room.isHost ? c.bots : [])].filter(Boolean));
    if (!c.ticking) { c.ticking = true; W.at(W.t + 5, frame); }
  };
  c.on_hostchanged = h => {
    if (!c.race || net.room.state !== 'race') return;
    if (!h.me) return only([c.meR].filter(Boolean));
    c.bots = h.bots.map(b => Object.assign(newRunner(b.id, { bot: { skill: b.skill } }), { x: b.x, y: b.y, z: b.z, yaw: b.yaw, cp: b.cp, node: b.node, done: b.done }));
    only([c.meR, ...c.bots].filter(Boolean));
  };
  c.on_correction = k => { c.fixes++; const p = c.meR; if (!p || c.stubborn) return; Object.assign(p, { x: k.x, y: k.y, z: k.z, vx: 0, vy: 0, vz: 0, cp: k.cp, node: c.race.C.checkpoints[k.cp].node, done: 0, ground: null, dead: 0 }); c.finished = false; };
  c.on_event = e => {
    const p = c.race?.runners.find(r => r.id === e.id);
    if (e.type === 'pick') { if (c.race && e.k) c.race.C.items[e.item].until = e.until + 3.2; if (p && e.id === c.id) p.power = e.k; for (const l of e.lost || []) if (l === c.id) c.meR.power = null; }
    if (e.type === 'hit' && p && p.safe <= 0) { p.vx = e.vx; p.vy = e.vy; p.vz = e.vz; p.stun = 0.85; p.safe = 1.95; p.ground = null; }
    if (e.type === 'rice' && p) p.sticky = 2.6;
  };
  function frame() {
    if (c.dead) return; W.at(W.t + 33, frame);
    if (c.asleep || !c.race || net.room.state !== 'race') return;
    const g = c.race, t = net.clock(); let k = 0;
    while (g.clock < t && k++ < 1200) {
      g.step({});
      for (const e of g.ev) {
        if (e.type === 'respawn' && e.help && e.id === c.id) c.meR.penalty = (c.meR.penalty || 0) + 10; // a person pays for help, a bot doesn't
        if ((e.type === 'pick' || e.type === 'power') && (e.id === c.id || net.room.isHost)) net.sendEvent(e.type, e);
      }
      g.ev.length = 0;
    }
    if (c.meR) { c.cheat?.(c.meR, g); net.sendState(c.meR, g.clock); if (c.meR.done && !c.finished) { c.finished = true; net.finish(c.meR.done + (c.lie || 0)); } }
    if (net.room.isHost) net.sendBots(c.bots, g.clock);
    c.each?.(t);
  }
}

const BOTS = n => Array.from({ length: n }, (_, i) => ({ id: 'bot' + i, name: 'Bot ' + i, skill: 0.3 + 0.1 * i }));
async function lobby(W, n, o = {}) {
  const cs = Array.from({ length: n }, (_, i) => W.client('u' + i, { skill: 0.65 + 0.03 * i }));
  let code; cs[0].net.create({ level: 1, ...o }).then(r => { code = r.code; });
  await W.until(() => code, 5000, 'a room');
  for (const c of cs.slice(1)) { let err; c.net.join(code).then(() => { c.in = true; }, e => { err = e; }); await W.run(150 + W.R() * 250); c.err = () => err; }
  await W.until(() => cs.slice(1).every(c => c.in), 9000, 'everybody in');
  await W.until(() => cs.every(c => c.net.room.players.length === n), 5000, 'everybody seen by everybody');
  return { cs, code };
}
const agree = (cs, f) => { const a = cs.map(c => JSON.stringify(f(c))); for (const x of a) assert.equal(x, a[0]); };
const table = c => c.ev.results.at(-1).map(r => [r.id, r.place, r.time]);

for (const [n, bots, lvl] of [[2, 4, 1], [6, 3, 2], [12, 2, 1]]) test(`${n} phones: lobby, race, results, rematch`, async () => {
  const W = makeWorld({ seed: 40 + n, lag: 35, jitter: 30, loss: 0.015 });
  const { cs, code } = await lobby(W, n);
  const [H] = cs;
  assert.equal(H.net.room.isHost, true); assert.equal(cs.filter(c => c.net.room.isHost).length, 1);
  assert.match(code, /^[B-Z]{4}$/); assert.ok(!roomTopic(code).includes(code));
  cs.forEach(c => c.net.setReady(true)); H.net.setLevel(lvl); cs.at(-1).net.emote('👋');
  await W.until(() => cs.every(c => c.net.room.players.every(p => p.ready) && c.net.room.level === lvl), 8000, 'ready');
  await W.until(() => cs.slice(0, -1).every(c => c.ev.event.some(e => e.type === 'emote' && e.k === '👋')), 3000, 'the emote');
  const lob = W.count; await W.run(20000); say(n, 'lobby messages a minute', (W.count - lob) * 3);
  // two too many, or a wrong code
  if (n === 12) { let why; W.client('x').net.join(code).catch(e => { why = e.code; }); await W.run(4000); assert.equal(why, 'full'); }
  let bad; W.client('y').net.join('ZZZZ').catch(e => { bad = e.code; }); await W.run(6000); assert.equal(bad, 'notfound');

  // how well do the others look on my screen, and do the clocks agree?
  const err = [], late = [], skew = [];
  const watch = () => {
    if (H.net.room.state !== 'race') return; W.at(W.t + 500, watch);
    const t = cs.map(c => c.net.clock()); if (t[0] > -2) skew.push(Math.max(...t) - Math.min(...t));
    for (const c of cs) if (c.meR) { (c.path ||= []).push([c.race.clock, c.meR.x, c.meR.y, c.meR.z]); }
  };
  for (const c of cs) c.each = () => { (c.path ||= []).push([c.race.clock, c.meR.x, c.meR.y, c.meR.z]); if (c.path.length > 200) c.path.shift(); };
  const look = () => {
    if (H.net.room.state !== 'race') return; W.at(W.t + 170, look);
    for (const c of cs.slice(0, 3)) for (const o of cs) if (o !== c && c.net.clock() > 1) {
      const r = c.net.remote(o.id); if (!r) continue; const d = c.net.stats.delay, t = c.net.clock() - d, p = o.path; let i = p.length - 1; while (i > 0 && p[i][0] > t) i--;
      if (!p[i + 1]) continue; const u = (t - p[i][0]) / (p[i + 1][0] - p[i][0]), q = k => p[i][k] + (p[i + 1][k] - p[i][k]) * u;
      if (Math.hypot(p[i + 1][1] - p[i][1], p[i + 1][3] - p[i][3]) < 1) err.push(Math.hypot(r.x - q(1), r.z - q(3))); late.push(d);
    }
  };
  const c0 = W.count, t0 = W.t; W.peak = 0;
  H.net.start({ bots: BOTS(bots) });
  await W.until(() => cs.every(c => c.ev.starting.length === 1), 3000, 'the start');
  agree(cs, c => c.start.seed + '/' + c.start.at + '/' + c.start.order); assert.ok(H.net.clock() < -2);
  watch(); look();
  await W.until(() => cs.every(c => c.ev.results.length === 1), 500000, 'results');
  agree(cs, table);
  const rows = cs[0].ev.results[0]; assert.equal(rows.length, n + bots); assert.ok(rows.filter(r => r.done && !r.bot).length >= Math.min(n, 2));
  for (const c of cs) if (c.meR.done) { const r = rows.find(q => q.id === c.id); if (r.done) assert.ok(Math.abs(r.time - c.meR.done) < 0.01); }
  const fixes = cs.map(c => c.fixes); assert.equal(fixes.reduce((a, b) => a + b, 0), 0, 'honest runners sent back: ' + JSON.stringify(H.net.stats.refs));
  const s = (W.t - t0) / 1000; err.sort((a, b) => a - b); skew.sort((a, b) => a - b);
  say(n, `race ${s.toFixed(0)} s, ${W.count - c0} messages, ${((W.count - c0) / s).toFixed(1)}/s, worst 5 s ${W.peak.toFixed(1)}/s at ${((W.peakAt - t0) / 1000).toFixed(0)} s, ${H.net.stats.hz} Hz, delay ${(late.reduce((a, b) => a + b, 0) / late.length).toFixed(2)} s, place error median ${err[err.length >> 1].toFixed(2)} p95 ${err[err.length * 0.95 | 0].toFixed(2)} m, clocks apart p95 ${(skew[skew.length * 0.95 | 0] * 1000).toFixed(0)} ms`);
  assert.ok(W.peak <= W.perSecond, 'over the limit of the plan'); assert.ok(err[err.length >> 1] < 0.4); assert.ok(skew[skew.length * 0.95 | 0] < 0.06);

  cs.forEach(c => c.net.rematchVote());
  await W.until(() => cs.every(c => c.ev.starting.length === 2 && c.ev.rematch.length === 1), 5000, 'the rematch');
  agree(cs, c => c.start.seed + '/' + c.start.order); assert.notEqual(cs[0].ev.starting[0].seed, cs[0].ev.starting[1].seed);
  await W.run(15000); assert.ok(cs.every(c => c.net.clock() > 5 && c.net.room.state === 'race'));
  assert.ok(cs[1].net.remote(cs[0].id).s > 5);
});

test('the host leaves in the middle of a race', async () => {
  for (const how of ['leave', 'cut', 'sleep']) {
    const W = makeWorld({ seed: 7 }), { cs } = await lobby(W, 4), [A, B, C, D] = cs;
    A.net.start({ bots: BOTS(3), grace: 60 });
    await W.run(30000);
    const was = B.net.remote('bot1'), t = B.net.clock(), at = W.t; assert.ok(was.s > 10);
    if (how === 'leave') { A.net.leave(); A.dead = true; } else if (how === 'cut') { A.cut(); } else A.sleep();
    await W.until(() => B.net.room.isHost && [C, D].every(c => c.ev.hostchanged.some(h => h.id === 'u1')), 6000, 'a new host');
    say(how, 'new host after', ((W.t - at) / 1000).toFixed(1), 's'); assert.ok(W.t - at < (how === 'cut' ? 5000 : 3000));
    assert.equal(cs.slice(1).filter(c => c.net.room.isHost).length, 1);
    await W.run(3000);
    const now = C.net.remote('bot1'); assert.ok(now.s >= was.s - 8, 'bots go on from where they were'); assert.ok(Math.abs(C.net.clock() - t - (W.t - at) / 1000) < 0.15, 'the clock goes on');
    if (how !== 'leave') {
      await W.run(5000); if (how === 'cut') A.back(); else A.wakeUp();
      await W.until(() => !A.net.room.isHost && A.ev.hostchanged.at(-1)?.id === 'u1' && !B.net.room.players.find(p => p.id === 'u0').lost, 9000, 'the old host as a player');
      assert.equal(A.net.room.players[0].id, 'u0', 'kept its place');
    }
    const live = how === 'leave' ? [B, C, D] : cs;
    await W.until(() => live.every(c => c.ev.results.length === 1), 500000, 'results'); agree(live, table);
    assert.equal(B.ev.results[0].length, 7); assert.equal(live.reduce((s, c) => s + c.fixes, 0), 0, how + JSON.stringify(B.net.stats.refs));
    if (how === 'leave') assert.equal(B.ev.results[0].find(r => r.id === 'u0').gone, true); else assert.ok(A.ev.results[0].find(r => r.id === 'u0').done);
  }
});

test('a phone drops out and comes back, another stays away, a third arrives late', async () => {
  const W = makeWorld({ seed: 11 }), { cs, code } = await lobby(W, 4), [A, B, C, D] = cs;
  A.net.start({ bots: BOTS(1) }); await W.run(25000);
  B.cut(); C.cut(); await W.run(9000);
  assert.ok(A.net.room.players.find(p => p.id === 'u1').lost); assert.equal(B.ev.status.at(-1), 'lost');
  B.back(); await W.until(() => B.ev.status.at(-1) === 'online' && !A.net.room.players.find(p => p.id === 'u1').lost, 8000, 'B back');
  const L = W.client('late'); L.net.join(code); await W.until(() => L.ev.starting.length === 1, 5000, 'watching');
  assert.equal(L.ev.starting[0].watch, true); await W.run(2000); assert.ok(L.net.remote('u0').s > 5); L.net.sendState(newRunner('late')); L.net.finish(3);
  await W.run(12000); assert.equal(A.net.remote('u2'), null, 'gone after 20 s');
  await W.until(() => [A, B, D, L].every(c => c.ev.results.length === 1), 500000, 'results'); agree([A, B, D, L], table);
  const r = id => A.ev.results[0].find(q => q.id === id);
  assert.ok(r('u1').done); assert.equal(B.fixes, 0); assert.equal(r('u2').gone, true); assert.equal(r('late'), undefined);
  await W.until(() => C.ev.closed.length === 1, 60000, 'C gives up'); assert.equal(C.ev.closed[0], 'lost');
  assert.equal(L.net.room.players.find(p => p.id === 'late').watch, false, 'joins the next one');
});

test('cheaters: teleport, speed, skipping, an impossible time', async () => {
  const W = makeWorld({ seed: 21, loss: 0 }), { cs } = await lobby(W, 5), [A, T, S, F, K] = cs;
  let jumped = 0;
  T.cheat = (p, g) => { if (!jumped && g.clock > 15) { jumped = W.t; const k = g.C.checkpoints[9]; Object.assign(p, { x: k.x, y: k.y + 1, z: k.z, cp: 9, node: k.node }); } };
  S.stubborn = true; S.cheat = (p, g) => { if (g.clock > 10) { p.x += 0.9; p.done = 0; } }; // 27 m/s east, forever
  F.cheat = (p, g) => { if (g.clock > 12 && !F.once) { F.once = 1; F.net.finish(12); } };
  K.stubborn = true; K.cheat = (p, g) => { if (g.clock > 8) p.cp = Math.max(p.cp, 13); };
  A.net.start({ bots: [] });
  await W.until(() => T.fixes > 0, 30000, 'the teleporter sent back'); say('teleport undone after', W.t - jumped, 'ms'); assert.ok(W.t - jumped < 900);
  assert.ok(T.ev.correction[0].cp < 9); assert.ok(A.net.remote('u1').cp < 9);
  await W.until(() => A.ev.results.length === 1, 500000, 'results');
  const r = id => A.ev.results[0].find(q => q.id === id); say(A.ev.results[0].map(q => q.id + ':' + (q.time ?? '-') + ' s' + q.s).join('  '));
  assert.equal(r('u2').done, false); assert.equal(r('u4').done, false); assert.ok(F.fixes >= 1); assert.ok(!r('u3').time || r('u3').time > 40); assert.ok(r('u0').done);
  assert.equal(A.net.stats.refs.u0.fixes, 0);
});

test('power-ups: two hands on one box, hits, and what you do not have', async () => {
  const W = makeWorld({ seed: 5, loss: 0.03 }), { cs } = await lobby(W, 3), [A, B, C] = cs;
  A.net.start({ bots: [] }); await W.until(() => A.net.clock() > 0.5, 9000);
  const N = A.race.C.nodes, it = A.race.C.items[0], far = p => Math.hypot(p.x - it.x, p.z - it.z), last = N.reduce((b, p, i) => (far(p) < far(N[b]) ? i : b), 0);
  const put = c => { // along the course to the box, at a pace the referee believes
    const q = { x: c.meR.x, y: c.meR.y, z: c.meR.z }, way = [...N.slice(0, last + 1), { x: it.x + 0.5, y: it.y - 1, z: it.z }];
    c.cheat = p => {
      const w = way[0], dx = w.x - q.x, dy = w.y - q.y, dz = w.z - q.z, l = Math.hypot(dx, dy, dz), k = Math.min(1, 0.15 / (l || 1));
      q.x += dx * k; q.y += dy * k; q.z += dz * k; if (l < 0.15 && way.length > 1) way.shift();
      Object.assign(p, q, { vx: 0, vz: 0, vy: 0, cp: 0, safe: 0, dead: 0, done: 0 });
    };
  };
  for (const c of cs) { c.meR.bot.react = 1e9; put(c); for (const i of c.race.C.items) i.until = 1e9; }
  await W.run(16000); const n0 = cs.map(c => c.ev.event.length);
  for (const c of [B, C]) c.net.sendEvent('pick', { item: 0 });
  await W.run(1500);
  const got = cs.map((c, i) => c.ev.event.slice(n0[i]).filter(e => e.type === 'pick' && e.item === 0 && e.k));
  if (got[0].length) { agree(cs, c => c.ev.event.filter(e => e.type === 'pick' && e.k).map(e => [e.id, e.k])); assert.equal(got[0].length, 1); assert.equal(got[0][0].lost.length, 1); }
  const before = A.ev.event.length; C.net.sendEvent('hit', { to: 'u0' }); (got[0][0]?.id === 'u1' ? C : B).net.sendEvent('power', { k: 'whirl' }); B.net.sendEvent('nonsense', {});
  await W.run(1000); assert.equal(A.ev.event.slice(before).filter(e => e.type !== 'pick').length, 0, 'no slide, no tackle; no box, no power');
  assert.ok(got[0].length, 'somebody got the box');
});

test('rubbish on the line', async () => {
  const W = makeWorld({ seed: 9 }), { cs, code } = await lobby(W, 3), [A, B] = cs;
  A.net.start({ bots: BOTS(1) }); await W.run(9000);
  let snapM, upM; W.tap = (t, p) => { if (p.event === 's' && p.payload.d) snapM = p.payload; if (p.event === 'u' && p.payload.d) upM = [t, p.payload]; };
  await W.run(2000); W.tap = null;
  const R = W.R, junk = () => { const l = [null, NaN, -1, 1e99, '', 'x'.repeat(5000), [], {}, [[[]]], '__proto__', true, { id: 'u0' }, [[1, 'hit', { id: 'u1', vx: 'a' }]], '\u202e<b>', 65535]; return l[Math.floor(R() * l.length)]; };
  const main = 'realtime:' + roomTopic(code);
  const shout = (topic, event, payload) => { for (const s of W.topics.get(topic)?.subs.keys() || []) W.at(W.t + 5, () => s.live && s.ws.onmessage?.({ data: JSON.stringify({ topic, event: 'broadcast', payload: { event, payload, type: 'broadcast' }, ref: null }) })); };
  const roomBefore = JSON.stringify(B.net.room.players.map(p => [p.id, p.name, p.host])), quiet = console.error; let errors = 0; console.error = () => { errors++; };
  for (let i = 0; i < 1500; i++) {
    const base = i % 3 === 0 ? { ...snapM } : i % 3 === 1 ? { ...upM[1], s: R() < 0.5 ? junk() : upM[1].s } : { v: 1, h: 'aaaaaaaaaa', hi: 'u1', tm: 99, rv: 9, st: 'race', t: 5, dt: 5, ps: [['u1', 'aaaaaaaaaa', 'x', '{}', 0, 0]] };
    const ks = Object.keys(base); base[ks[Math.floor(R() * ks.length)]] = junk(); if (i % 3 === 0) base.e = [[1e6 + i, 'hit', { id: 'u1', n: 1, vx: junk() }], junk()];
    shout(i % 3 === 1 ? upM[0] : main, i % 3 === 0 ? 's' : i % 3 === 1 ? 'u' : R() < 0.5 ? 'r' : ['b', 'n', 'h', 'q', '__proto__'][i % 5], base);
    for (const s of B.socks) if (s.live) s.ws.onmessage({ data: [junk(), '{', '[]', 'null', JSON.stringify({ topic: main, event: junk(), payload: junk() }), JSON.stringify({ topic: main, event: 'presence_diff', payload: { joins: { zz: { metas: junk() }, constructor: { metas: [null] } }, leaves: junk() } }), 'y'.repeat(300000)][i % 7] });
    if (i % 25 === 0) await W.run(40);
  }
  await W.run(4000); console.error = quiet;
  assert.equal(errors, 0); assert.equal(JSON.stringify(B.net.room.players.map(p => [p.id, p.name, p.host])).slice(0, 60), roomBefore.slice(0, 60)); assert.equal(B.net.room.players.find(p => p.host).id, 'u0'); assert.equal({}.polluted, undefined);
  await W.until(() => cs.every(c => c.ev.results.length === 1), 500000, 'results'); agree(cs, table);
  // cleaning
  assert.equal(cleanName('<img src=x>  \u202eJan\u0000 "'), 'img src=x Jan'); assert.equal([...cleanName('é'.repeat(99))].length, 20); assert.equal(cleanName(7), 'Player');
  assert.equal(cleanCode(' bcdf '), 'BCDF'); assert.equal(cleanCode('ABCD'), null); assert.equal(decode('AAAA!', 0), null); assert.equal(decode(btoa('\x05\x00\x09'), 0), null);
  const smp = [{ t: 61.23, x: -101.5, y: 3.26, z: 220.08, vx: 9.5, vy: -26, vz: 0.25, yaw: -3, f: 4097, cp: 14 }], d = decode(encode([{ slot: 3, falls: 2, coins: 9, pen: 1, smp }], 61), 61)[0].smp[0];
  for (const k in smp[0]) assert.ok(Math.abs(d[k] - smp[0][k]) < 0.03, k);
});

test('sleeping in the lobby, two phones for one person, too many messages, public rooms', async () => {
  const W = makeWorld({ seed: 13 }), V = W.client('viewer'); let list = null; const stop = V.net.listRooms(l => { list = l; });
  const { cs, code } = await lobby(W, 3, { public: true }), [A, B, C] = cs;
  await W.until(() => list?.[0]?.players === 3, 9000, 'the list'); assert.equal(list.length, 1); assert.equal(list[0].code, code); assert.equal(list[0].state, 'lobby');
  // the host looks at another app for a moment: still the host
  A.sleep(); await W.run(8000); A.wakeUp(); await W.run(2000); assert.equal(A.net.room.isHost, true); assert.equal(B.net.room.players[0].host, true);
  // and for longer: not any more
  A.sleep(); await W.until(() => B.net.room.isHost, 30000, 'B as host'); await W.run(3000); A.wakeUp(); await W.until(() => !A.net.room.isHost && A.net.room.players.length === 3, 8000, 'A as a guest');
  await W.until(() => list.length === 1 && list[0].host === 'Kok u1', 9000, 'the list follows the host');
  // the same person on a second phone takes the seat
  const C2 = W.client('u2'); C2.skewed = 1; await new Promise(r => setTimeout(r, 3)); let ok; C2.net.join(code).then(() => { ok = true; });
  await W.until(() => ok && C.ev.closed.length === 1, 9000, 'the second phone'); assert.equal(C.ev.closed[0], 'elsewhere'); assert.equal(B.net.room.players.length, 3);
  // the server throws everybody out because of the limit: they slow down and come back
  B.net.start({ bots: BOTS(1) }); await W.run(15000); const hz = B.net.stats.hz; W.kickAll(); await W.run(9000);
  const live = [A, B, C2]; assert.ok(live.every(c => c.ev.status.at(-1) === 'online')); assert.equal(live.filter(c => c.net.room.isHost).length, 1); assert.ok(live.find(c => c.net.room.isHost).net.stats.hz < hz);
  await W.until(() => live.every(c => c.ev.results.length === 1), 500000, 'results'); agree(live, table);
  stop(); for (const c of live) c.net.leave(); await W.run(1000); assert.equal(W.topics.size, 0, 'nothing left behind'); assert.equal(A.net.room.state, 'idle');
});
