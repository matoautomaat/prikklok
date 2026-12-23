// WOK WARS: playing together. Supabase Realtime (Broadcast + Presence) is only
// a mailbox here: there is no game server. Every phone runs its own runner, the
// room's host runs the bots and is the referee.
//
// Who talks to whom (this shape is what keeps us inside the free plan, where
// every delivery counts as a message, 100 a second for the whole project):
//   room topic          host -> everyone: 'r' the room, 's' a snapshot, 'b' bye
//   room topic + "-" + session   one per player, only that player and the host
//                       listen: 'u' player -> host, 'd' host -> that player
// A round of updates for N players costs 3N - 2 messages; everybody shouting to
// everybody would cost N * N. The rate follows from N, and each message carries
// several samples, so movement stays smooth when messages are few.
//
// Everything that comes in is data from a stranger: checked, clamped, or dropped.
import { makeCourse } from './places.js';
import { POWERS } from './sim.js';

export const MAX_PLAYERS = 12, MAX_BOTS = 12, KEEP_SEAT = 20;
const V = 1, LETTERS = 'BCDFGHJKMNPRSTWXYZ'; // no vowels (no words), nothing that looks like something else
const LEAD = 4500, GIVE_UP = 45000, MAX_FRAME = 200000, MAX_PAYLOAD = 24000;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const isNum = x => typeof x === 'number' && Number.isFinite(x);
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const int = (x, a, b, d = a) => (isNum(x) ? clamp(Math.round(x), a, b) : d);
const wrap = a => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
const fail = code => Object.assign(new Error(code), { code });

// ------------------------------------------------------------ cleaning input
const cleanId = x => { const s = typeof x === 'number' ? String(x) : x; return typeof s === 'string' && /^[\w.:-]{1,48}$/.test(s) && s !== '__proto__' ? s : null; };
const cleanSess = x => (typeof x === 'string' && /^[a-z0-9]{8,16}$/.test(x) ? x : null);
export function cleanName(x) {
  if (typeof x !== 'string') return 'Player';
  const s = x.slice(0, 200).normalize('NFC').replace(/[\p{C}<>&"'`\\]/gu, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim();
  return [...s].slice(0, 20).join('').trim() || 'Player';
}
function cleanLook(x, depth = 0) { // numbers, short strings, booleans, and small objects or lists of them
  if (x === null || typeof x === 'boolean') return x;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  if (typeof x === 'string') return x.slice(0, 40).replace(/[^\w#.,:/ -]/g, '');
  if (depth > 2 || typeof x !== 'object') return null;
  if (Array.isArray(x)) return x.slice(0, 16).map(v => cleanLook(v, depth + 1));
  const o = {}; let n = 0;
  for (const k of Object.keys(x)) if (/^[a-zA-Z][\w-]{0,23}$/.test(k) && !(k in Object.prototype) && ++n <= 24) o[k] = cleanLook(x[k], depth + 1);
  return o;
}
const packLook = x => { const s = JSON.stringify(cleanLook(x ?? null)); return s.length <= 600 ? s : 'null'; };
const openLook = s => { if (typeof s !== 'string' || s.length > 600) return null; try { return cleanLook(JSON.parse(s)); } catch { return null; } };
const cleanEmote = k => (isNum(k) ? int(k, 0, 99) : typeof k === 'string' ? [...k.replace(/[\p{C}<>&"'`\\]/gu, '')].slice(0, 12).join('') || null : null);

// 128 bits out of a string, so that a topic doesn't show the code. It is no
// secret: whoever has this file and the 4 letters can work it out.
function topicHash(str) {
  let a = 1779033703, b = 3144134277, c = 1013904242, d = 2773480762;
  for (let r = 0; r < 3; r++) for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i) + r;
    a = b ^ Math.imul(a ^ k, 597399067); b = c ^ Math.imul(b ^ k, 2869860233); c = d ^ Math.imul(c ^ k, 951274213); d = a ^ Math.imul(d ^ k, 2716044179);
  }
  a = Math.imul(c ^ (a >>> 18), 597399067); b = Math.imul(d ^ (b >>> 22), 2869860233); c = Math.imul(a ^ (c >>> 17), 951274213); d = Math.imul(b ^ (d >>> 19), 2716044179);
  return [a, b, c, d].map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
export const GRACE = 120; // seconds the others still get once the first person is up
export const roomTopic = code => 'wok3-' + topicHash('wok-wars/keuken/' + code);
export const cleanCode = c => { const s = String(c ?? '').toUpperCase().replace(/[^A-Z]/g, ''); return s.length === 4 && [...s].every(l => LETTERS.includes(l)) ? s : null; };

// ------------------------------------------------------------ the wire format
// One sample is 15 bytes: time to 5 ms, place to 2 cm, speed to 0.25 m/s.
const F = { ground: 1, slide: 2, climb: 4, stun: 8, dead: 16, safe: 32, shield: 64, chili: 128, sticky: 256, whirl: 512, flip: 1024, sprint: 2048, trail: 4096, power: 8192, done: 16384, spring: 32768 };
const SB = 15, HB = 5;
export function sample(p, t) {
  let f = 0;
  for (const k in F) if (k === 'ground' ? p.ground : p[k] > 0 || p[k] === true || (k === 'power' && p.power)) f |= F[k];
  return { t, x: p.x, y: p.y, z: p.z, vx: p.vx, vy: p.vy, vz: p.vz, yaw: p.yaw, f, cp: p.cp | 0 };
}
export function encode(list, base) {
  let n = 1; for (const r of list) n += HB + r.smp.length * SB;
  const u = new Uint8Array(n), d = new DataView(u.buffer); let i = 0;
  const pos = v => clamp(Math.round((v || 0) * 50), -32767, 32767), vel = v => clamp(Math.round((v || 0) * 4), -127, 127);
  d.setUint8(i++, list.length);
  for (const r of list) {
    d.setUint8(i++, r.slot); d.setUint8(i++, r.smp.length); d.setUint8(i++, clamp(r.falls | 0, 0, 255)); d.setUint8(i++, clamp(r.coins | 0, 0, 255)); d.setUint8(i++, clamp(r.pen | 0, 0, 255));
    for (const s of r.smp) {
      d.setInt16(i, clamp(Math.round((s.t - base) * 200), -32767, 32767)); d.setInt16(i + 2, pos(s.x)); d.setInt16(i + 4, pos(s.y)); d.setInt16(i + 6, pos(s.z));
      d.setInt8(i + 8, vel(s.vx)); d.setInt8(i + 9, vel(s.vy)); d.setInt8(i + 10, vel(s.vz));
      d.setUint8(i + 11, Math.round((wrap(s.yaw || 0) + Math.PI) / (Math.PI * 2) * 255)); d.setUint16(i + 12, s.f & 65535); d.setUint8(i + 14, clamp(s.cp, 0, 255));
      i += SB;
    }
  }
  let str = ''; for (const b of u) str += String.fromCharCode(b);
  return btoa(str);
}
export function decode(b64, base) { // the list, or null when anything is off
  if (typeof b64 !== 'string' || !b64 || b64.length > 12000 || !isNum(base)) return null;
  let str; try { str = atob(b64); } catch { return null; }
  const n = str.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = str.charCodeAt(i);
  const d = new DataView(u.buffer), out = []; let i = 1; const c = u[0];
  if (c > MAX_PLAYERS + MAX_BOTS) return null;
  for (let k = 0; k < c; k++) {
    if (i + HB > n) return null;
    const r = { slot: u[i], falls: u[i + 2], coins: u[i + 3], pen: u[i + 4], smp: [] }, m = u[i + 1];
    i += HB;
    if (m > 24 || i + m * SB > n) return null;
    for (let j = 0; j < m; j++, i += SB) r.smp.push({
      t: base + d.getInt16(i) / 200, x: d.getInt16(i + 2) / 50, y: d.getInt16(i + 4) / 50, z: d.getInt16(i + 6) / 50,
      vx: d.getInt8(i + 8) / 4, vy: d.getInt8(i + 9) / 4, vz: d.getInt8(i + 10) / 4, yaw: u[i + 11] / 255 * Math.PI * 2 - Math.PI, f: d.getUint16(i + 12), cp: u[i + 14],
    });
    out.push(r);
  }
  return i === n ? out : null;
}

// ------------------------------------------------------------ the transport
// Swap it for a pretend one in tests: connect(url) gives something with
// send(text), close(), and onopen / onmessage({data}) / onclose.
export function webTransport() {
  // performance.now() stands still on some phones while they sleep; Date shows how long that was
  let adj = 0, lastD = Date.now(), lastP = performance.now();
  return {
    connect: url => new WebSocket(url),
    now() {
      const D = Date.now(), p = performance.now(), slept = (D - lastD) - (p - lastP);
      if (slept > 300 && slept < 864e5) adj += slept;
      lastD = D; lastP = p; return p + adj;
    },
    setTimeout: (f, ms) => setTimeout(f, ms), clearTimeout: h => clearTimeout(h),
    random: () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296,
    // cb(true) when the page comes back, cb(false) when it goes away
    visibility(cb) {
      if (typeof document === 'undefined') return () => {};
      const v = () => cb(document.visibilityState !== 'hidden'), on = () => cb(true), off = () => cb(false);
      document.addEventListener('visibilitychange', v); addEventListener('online', on); addEventListener('pageshow', on); addEventListener('pagehide', off);
      return () => { document.removeEventListener('visibilitychange', v); removeEventListener('online', on); removeEventListener('pageshow', on); removeEventListener('pagehide', off); };
    },
  };
}

// The Phoenix channels protocol, as far as we need it: join, leave, heartbeat,
// broadcast, presence. One socket, many topics; it comes back by itself.
function makeSocket(T, url, key, on) {
  const full = url.replace(/^http/, 'ws').replace(/\/+$/, '') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(key) + '&vsn=1.0.0';
  const chans = new Map(), S = { sent: 0, got: 0, bytes: 0, open: false, lastRx: 0 };
  let ws = null, ref = 0, tries = 0, timer = null, hb = null, hbRef = null, dead = null, stopped = true, downAt = 0;
  const raw = m => { if (!ws || !S.open) return false; try { const s = JSON.stringify(m); ws.send(s); S.sent++; S.bytes += s.length; return true; } catch { return false; } };
  const later = ms => { T.clearTimeout(timer); timer = T.setTimeout(open, ms); };

  function open() {
    timer = null; if (stopped || ws) return;
    let w; try { w = T.connect(full); } catch { return down(null); }
    ws = w;
    const slow = T.setTimeout(() => { if (ws === w && !S.open) down(w); }, 8000);
    w.onopen = () => { T.clearTimeout(slow); if (ws !== w) return; S.open = true; S.lastRx = T.now(); hbRef = null; beat(); for (const c of chans.values()) c.join(); };
    w.onmessage = e => { if (ws === w) rx(e.data); };
    w.onclose = () => { T.clearTimeout(slow); if (ws === w) down(w); };
    w.onerror = () => {};
  }
  function down(w) {
    if (w) { w.onopen = w.onmessage = w.onclose = null; try { w.close(); } catch { /* it is gone already */ } }
    ws = null; if (S.open || !downAt) downAt = T.now();
    S.open = false; T.clearTimeout(hb); T.clearTimeout(dead); hbRef = null;
    for (const c of chans.values()) c.fell();
    on.down?.();
    if (!stopped) later([200, 700, 1500, 3000, 5000][Math.min(tries++, 4)] * (0.8 + 0.4 * T.random()));
  }
  function beat() { T.clearTimeout(hb); hb = T.setTimeout(() => { probe(8000); beat(); }, 20000); }
  // is anybody there? no answer in time: start over
  function probe(ms) {
    if (!S.open) { if (!stopped && !ws) later(0); return; }
    if (hbRef) return;
    const w = ws; hbRef = String(++ref); raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: hbRef });
    T.clearTimeout(dead); dead = T.setTimeout(() => { if (ws === w && hbRef) down(w); }, ms);
  }
  function rx(text) {
    S.lastRx = T.now(); S.got++;
    if (typeof text !== 'string' || text.length > MAX_FRAME) return;
    let m; try { m = JSON.parse(text); } catch { return; }
    if (!isObj(m) || typeof m.event !== 'string') return;
    if (m.topic === 'phoenix') { if (m.ref === hbRef) { hbRef = null; T.clearTimeout(dead); } return; }
    const c = chans.get(m.topic); if (!c) return;
    const p = isObj(m.payload) ? m.payload : {};
    if (m.event === 'phx_reply') return c.reply(m.ref, p);
    if (m.event === 'broadcast') { if (typeof p.event === 'string' && isObj(p.payload) && text.length < MAX_PAYLOAD) c.o.msg?.(p.event, p.payload); return; }
    if (m.event === 'presence_state') { c.pres = new Map(); c.presIn(p); c.synced = true; return c.o.presence?.(c.pres); }
    if (m.event === 'presence_diff') { c.presIn(p.joins); c.presOut(p.leaves); return c.synced && c.o.presence?.(c.pres); }
    if (m.event === 'system' && p.status === 'error') { if (/too many|rate limit/i.test(String(p.message))) { c.hold = 1500 + 1500 * T.random(); on.throttled?.(); } return; }
    if ((m.event === 'phx_error' || m.event === 'phx_close') && c.state !== 'left' && (m.join_ref ?? m.ref ?? c.jr) === c.jr) c.again();
  }
  function channel(name, o) { // o: { key, msg, presence, up, down, refused }
    const topic = 'realtime:' + name;
    const c = { o, state: 'closed', jr: null, pres: new Map(), synced: false, tracked: null, n: 0, hold: 0, t: null };
    c.join = () => {
      T.clearTimeout(c.t); if (!S.open || c.state === 'left') return;
      c.state = 'joining'; c.synced = false; c.jr = String(++ref);
      raw({ topic, event: 'phx_join', ref: c.jr, join_ref: c.jr, payload: { config: { broadcast: { ack: false, self: false }, presence: { enabled: !!o.presence, key: o.key || '' }, postgres_changes: [], private: false } } });
      const w = ws; c.t = T.setTimeout(() => { if (ws === w && c.state === 'joining') down(w); }, 8000);
    };
    c.reply = (r, p) => {
      if (r !== c.jr || c.state !== 'joining') return;
      T.clearTimeout(c.t);
      if (p.status === 'ok') { c.state = 'joined'; c.n = 0; tries = 0; downAt = 0; if (c.tracked) c.track(c.tracked); o.up?.(); return; }
      const why = String(p.response?.reason || p.response?.error || 'refused').slice(0, 200);
      if (/JWT|Unauthorized|TenantNotFound|Disabled/i.test(why)) { c.state = 'closed'; return o.refused?.(why); }
      if (/rate|too_many|too many/i.test(why)) { c.hold = 2000; on.throttled?.(); }
      c.again();
    };
    c.again = () => { const was = c.state; c.state = 'closed'; if (was === 'joined') o.down?.(); T.clearTimeout(c.t); c.t = T.setTimeout(c.join, c.hold || Math.min(8000, 400 * 2 ** c.n++)); c.hold = 0; };
    c.fell = () => { const was = c.state; T.clearTimeout(c.t); if (was === 'left') return; c.state = 'closed'; c.synced = false; if (was === 'joined') o.down?.(); };
    c.send = (event, payload) => c.state === 'joined' && !(ws.bufferedAmount > 60000) && raw({ topic, event: 'broadcast', ref: String(++ref), join_ref: c.jr, payload: { type: 'broadcast', event, payload } });
    c.track = payload => { c.tracked = payload; if (c.state === 'joined') raw({ topic, event: 'presence', ref: String(++ref), join_ref: c.jr, payload: { type: 'presence', event: 'track', payload } }); };
    c.untrack = () => { c.tracked = null; if (c.state === 'joined') raw({ topic, event: 'presence', ref: String(++ref), join_ref: c.jr, payload: { type: 'presence', event: 'untrack' } }); };
    c.leave = () => { if (c.state === 'joined' || c.state === 'joining') raw({ topic, event: 'phx_leave', payload: {}, ref: String(++ref), join_ref: c.jr }); c.state = 'left'; T.clearTimeout(c.t); if (chans.get(topic) === c) chans.delete(topic); };
    c.presIn = o => { if (isObj(o)) for (const k of Object.keys(o).slice(0, 200)) { const ms = o[k]?.metas; if (!Array.isArray(ms)) continue; const l = c.pres.get(k) || []; for (const m of ms.slice(0, 6)) if (isObj(m) && !l.some(q => q.phx_ref === m.phx_ref)) l.push(m); c.pres.set(k, l); } };
    c.presOut = o => { if (isObj(o)) for (const k of Object.keys(o)) { const l = c.pres.get(k), ms = o[k]?.metas; if (!l || !Array.isArray(ms)) continue; const r = l.filter(q => !ms.some(m => m?.phx_ref === q.phx_ref)); if (r.length) c.pres.set(k, r); else c.pres.delete(k); } };
    chans.get(topic)?.leave(); chans.set(topic, c); c.join();
    return c;
  }
  return {
    S, channel, probe,
    start() { if (stopped) { stopped = false; tries = 0; downAt = T.now(); open(); } },
    stop() { stopped = true; T.clearTimeout(timer); T.clearTimeout(hb); T.clearTimeout(dead); for (const c of [...chans.values()]) c.leave(); const w = ws; ws = null; S.open = false; if (w) { w.onopen = w.onmessage = w.onclose = null; try { w.close(); } catch { /* fine */ } } },
    offline: () => (S.open || !downAt ? 0 : T.now() - downAt),
  };
}

// ============================================================ the net itself
export function createNet({ url, key, me, transport, limits } = {}) {
  const T = { ...webTransport(), ...transport };
  const perSecond = limits?.messagesPerSecond || 100; // the project's plan: Free 100, Pro 500
  const my = { id: cleanId(me?.id) || 'p' + Math.floor(T.random() * 1e9).toString(36), name: cleanName(me?.name), look: packLook(me?.look) };
  const newSess = () => Array.from({ length: 10 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(T.random() * 36)]).join('');
  const subs = new Map();
  const emit = (e, ...a) => { for (const f of [...(subs.get(e) || [])]) try { f(...a); } catch (err) { console.error('net:', e, err); } };
  let R = null, status = null, loopT = null, scale = 1, unsee = null, roomsCh = null, roomsPub = null, roomsT = null;
  const listers = new Set();
  const setStatus = s => { if (s !== status) { status = s; emit('status', s); } };

  const sock = makeSocket(T, url, key, {
    down() { if (R) { setStatus(R.up1 ? 'lost' : 'connecting'); R.gapAt = T.now(); } },
    throttled() { scale = Math.max(0.3, scale * 0.6); if (R?.H) { R.dt = pace(); } },
  });
  const wantSocket = () => { if (R || listers.size || roomsPub) { sock.start(); unsee ??= T.visibility?.(seen) || null; } else { sock.stop(); unsee?.(); unsee = null; setStatus(null); } };

  // ---------------------------------------------------------- small helpers
  const now = () => T.now(), roomNow = () => now() + R.off;
  const byId = id => R.roster.find(p => p.id === id), mine = () => byId(my.id);
  const isHost = () => !!R?.H, others = () => R.roster.filter(p => p.id !== my.id && !p.lost);
  const raceTime = () => (R.race ? (roomNow() - R.race.at) / 1000 : 0);
  const racing = () => R?.st === 'race' && R.race;
  const amRacer = () => racing() && R.race.order.includes(my.id) && !mine()?.gone;

  // How long between two snapshots, in ms, for the number of people here now.
  function pace() {
    const all = 1 + others().length, rac = 1 + others().filter(p => !p.watch).length;
    const hz = clamp(perSecond * 0.7 * scale / Math.max(1, 2 * (rac - 1) + all), 1.2, 12);
    return Math.round(1000 / hz);
  }
  const perMsg = () => Math.max(1, Math.round(11 * R.dt / 1000)); // samples in one message

  // ---------------------------------------------------------- the shared clock
  function clock() {
    if (!R?.race) return 0;
    const n = now(), want = raceTime(), K = R.K;
    if (!K || K.race !== R.race.n) { R.K = { race: R.race.n, n, v: want }; return want; }
    const dt = Math.max(0, (n - K.n) / 1000), v = K.v + dt, err = want - v;
    K.n = n;
    K.v = err > 0.5 ? want : v + (err < -0.5 ? -0.5 * dt : clamp(err, -0.05 * dt, 0.05 * dt)); // never back
    const need = clamp(R.need - clamp(0.06 + R.dt / 2500, 0.1, 0.24), 0.12, 1.2); // the rest is guessed ahead
    R.delay += clamp(need - R.delay, -0.15 * dt, 0.25 * dt);
    R.need = Math.max(0, R.need - (R.need > 0.5 ? 0.25 * R.need : 0.03) * dt); // after one long silence: soon close behind again
    return K.v;
  }
  function pong(c, held, t) { // an answer to a message we sent at c
    if (!isNum(c) || !isNum(held) || !isNum(t) || held < 0) return;
    const n = now(), rtt = n - c - held;
    if (rtt < 0 || rtt > 5000 || Math.abs(t) > 1e12) return;
    if (R.pings.length > 3 && Math.abs(t + rtt / 2 - n - R.off) > 1000 + rtt) { if (++R.odd < 4) return; R.pings = []; } // a clock doesn't jump
    R.odd = 0;
    R.pings.push({ rtt, off: t + rtt / 2 - n, at: n });
    if (R.pings.length > 12) R.pings.shift();
    let b = null; for (const p of R.pings) if (n - p.at < 60000 && (!b || p.rtt < b.rtt)) b = p;
    R.off = b.off; R.rtt = b.rtt; R.ping = Math.round(rtt);
    R.jit = Math.min(80, R.pings.reduce((s, p) => s + p.rtt - b.rtt, 0) / R.pings.length);
  }

  // ---------------------------------------------------------- where others are
  const track = id => R.tracks.get(id) || R.tracks.set(id, { buf: [], falls: 0, coins: 0, pen: 0, emote: null, emoteTill: 0 }).get(id);
  function feed(id, smp, meta) {
    const tr = track(id), last = tr.buf.at(-1);
    if (meta) { tr.falls = meta.falls; tr.coins = meta.coins; tr.pen = meta.pen; }
    let fresh = 0;
    for (const s of smp) {
      const l = tr.buf.at(-1);
      if (l && s.t <= l.t + 0.002) { if (s.t < l.t - 0.002 && !tr.buf.some(q => Math.abs(q.t - s.t) < 0.004)) { let i = tr.buf.length; while (i && tr.buf[i - 1].t > s.t) i--; tr.buf.splice(i, 0, s); } continue; }
      tr.buf.push(s); fresh++;
    }
    if (tr.buf.length > 60) tr.buf.splice(0, tr.buf.length - 60);
    if (fresh && last && smp[0].t - last.t < 2.5 * R.dt / perMsg() / 1000) R.need = Math.max(R.need, clock() - last.t); // how old the newest was just before this came
  }
  function remote(id, t) {
    if (!R?.race || !R.tracks.has(id) || byId(id)?.gone) return null;
    const tr = track(id), b = tr.buf; if (!b.length) return null;
    const rt = (isNum(t) ? t : clock()) - R.delay;
    let i = b.length - 1; while (i > 0 && b[i].t > rt) i--;
    const p = b[i], q = b[i + 1], o = { id, x: p.x, y: p.y, z: p.z, vx: p.vx, vy: p.vy, vz: p.vz, yaw: p.yaw, cp: p.cp };
    if (q && rt > p.t) {
      const h = q.t - p.t, u = (rt - p.t) / h, d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d > 19 * h + 2.5 || q.y - p.y > 21 * h + 2.5) { if (u > 0.5) Object.assign(o, { x: q.x, y: q.y, z: q.z }); } // fell and came back: don't glide there
      else {
        const u2 = u * u, u3 = u2 * u, w = h > 0.5 ? 0 : 1, m0 = (u3 - 2 * u2 + u) * h * w, m1 = (u3 - u2) * h * w, k1 = 3 * u2 - 2 * u3, k0 = 1 - k1;
        for (const [a, v] of [['x', 'vx'], ['y', 'vy'], ['z', 'vz']]) { o[a] = w ? k0 * p[a] + k1 * q[a] + m0 * p[v] + m1 * q[v] : p[a] + (q[a] - p[a]) * u; o[v] = p[v] + (q[v] - p[v]) * u; }
      }
      o.yaw = wrap(p.yaw + wrap(q.yaw - p.yaw) * u); if (u > 0.5) o.cp = q.cp;
    } else if (rt > p.t && !(p.f & (F.dead | F.done))) { // nothing newer: guess a little ahead
      const e = Math.min(rt - p.t, 0.25);
      o.x += p.vx * e; o.z += p.vz * e; if (!(p.f & F.ground)) o.y += p.vy * e - 11 * e * e;
    }
    const f = q && (rt - p.t) / (q.t - p.t) > 0.5 ? q.f : p.f;
    for (const k in F) o[k] = k === 'ground' ? !!(f & F[k]) : f & F[k] ? 1 : 0;
    const n = now(); o.emote = tr.emoteTill > n ? tr.emote : null; o.emoteT = Math.max(0, (tr.emoteTill - n) / 1000);
    o.falls = tr.falls; o.coins = tr.coins; o.lost = !!byId(id)?.lost;
    const fin = R.race.fin.find(r => r[0] === id); if (fin) o.done = fin[1];
    o.s = R.C.checkpoints[o.cp] ? R.C.progress(o) : 0;
    return o;
  }

  // ---------------------------------------------------------- my own runner
  function sendState(p, t) {
    if (!amRacer() || !p) return;
    const c = isNum(t) ? t : clock(), gap = R.dt / perMsg() / 1000, M = R.me;
    if (isHost()) { M.last = own(my.id, p, c).last; return hostPump(); }
    M.falls = p.falls; M.coins = p.coins; M.pen = Math.round((p.penalty || 0) / 10);
    if (c - M.t >= gap - 0.004 || c < M.t) {
      const s = sample(p, c), l = M.last;
      M.t = c - M.t > gap * 2 || c < M.t ? c : M.t + gap;
      const still = l && l.f === s.f && l.cp === s.cp && Math.hypot(s.x - l.x, s.y - l.y, s.z - l.z) < 0.03 && Math.abs(wrap(s.yaw - l.yaw)) < 0.1;
      if (still && c - l.t < 1) M.held = s;
      else {
        if (M.held && c - M.held.t < 0.5 && M.held.t > (l?.t ?? -99)) M.out.push(M.held); // where it stood just before it moved
        M.held = null; M.out.push(s); M.last = s; if (M.out.length > 12) M.out.shift();
      }
    }
    pump();
  }
  function pump() {
    if (!R || !R.up1) return;
    if (isHost()) return hostPump();
    if (!racing()) return;
    const n = now(), lead = 25 + R.rtt / 2 + R.jit, k = Math.floor((roomNow() + lead) / R.dt); // just in time for the host's next snapshot
    if (k !== R.me.k) { R.me.k = k; if (R.me.out.length || R.me.fin != null || R.ev.length || n - R.me.sent > 1000) return sendUp(); }
    if (R.urgent && n - R.me.sent > 50 && spend(perSecond * 0.05 / Math.max(1, others().length))) sendUp();
  }
  // a few messages may jump the queue; the rest wait for their turn
  function spend(rate) { const n = now(), U = R.tok; U.v = Math.min(2, U.v + (n - U.t) / 1000 * Math.max(0.25, rate)); U.t = n; if (U.v < 1) return false; U.v--; return true; }
  function sendUp(q) {
    const M = R.me, n = now(), m = { v: V, s: R.sess, c: Math.round(n), rv: R.rv, tm: R.term, p: R.ping | 0, rd: M.ready ? 1 : 0, ag: M.again ? 1 : 0 };
    if (q) m.q = 1;
    if (racing()) {
      m.n = R.race.n; m.fa = M.fix;
      if (M.out.length) { m.b = +clock().toFixed(3); m.d = encode([{ slot: 0, falls: M.falls, coins: M.coins, pen: M.pen, smp: M.out }], m.b); }
      if (M.fin != null) m.f = M.fin;
    }
    if (R.ev.length) m.e = R.ev.slice(0, 8);
    if (R.upCh.send('u', m)) { M.sent = n; M.out = []; R.urgent = false; }
  }

  // ---------------------------------------------------------- the room, as told by the host
  const flags = p => (p.ready ? 1 : 0) | (p.lost ? 2 : 0) | (p.watch ? 4 : 0) | (p.again ? 8 : 0) | (p.gone ? 16 : 0);
  function packRoom() {
    const r = R.race;
    return {
      v: V, h: R.sess, hi: my.id, tm: R.term, rv: R.rv, st: R.st, lv: R.level, pb: R.pub ? 1 : 0, t: Math.round(roomNow()), dt: R.dt, sq: R.seq,
      ps: R.roster.map(p => [p.id, p.sess, p.name, p.look, flags(p), p.ping | 0]),
      ra: r ? { n: r.n, sd: r.seed, lv: r.level, at: r.at, re: r.re ? 1 : 0, o: r.order, b: r.bots.map(b => [b.id, b.name, b.look, b.skill]), f: r.fin } : null,
      rs: R.res,
    };
  }
  function openRoom(m) {
    if (m.v !== V || !cleanSess(m.h) || !cleanId(m.hi) || !Number.isInteger(m.tm) || !Number.isInteger(m.rv) || !['lobby', 'race', 'results'].includes(m.st) || !isNum(m.t) || Math.abs(m.t) > 1e12 || !Array.isArray(m.ps) || m.ps.length > MAX_PLAYERS + 4) return null;
    const ps = [], seen = new Set();
    for (const a of m.ps) {
      if (!Array.isArray(a)) return null;
      const id = cleanId(a[0]), sess = cleanSess(a[1]), f = int(a[4], 0, 31); if (!id || !sess || seen.has(id)) return null;
      seen.add(id); ps.push({ id, sess, name: cleanName(a[2]), look: JSON.stringify(openLook(a[3])), ready: !!(f & 1), lost: !!(f & 2), watch: !!(f & 4), again: !!(f & 8), gone: !!(f & 16), ping: int(a[5], 0, 9999) });
    }
    if (!seen.has(m.hi)) return null;
    let ra = null;
    if (m.ra) {
      const r = m.ra; if (!isObj(r) || !Number.isInteger(r.n) || !Number.isInteger(r.sd) || !isNum(r.at) || r.at > m.t + 20000 || r.at < m.t - 36e5 || !Array.isArray(r.o) || r.o.length > MAX_PLAYERS + MAX_BOTS || !Array.isArray(r.b) || r.b.length > MAX_BOTS || !Array.isArray(r.f)) return null;
      const order = r.o.map(cleanId); if (order.includes(null) || new Set(order).size !== order.length) return null;
      const bots = r.b.map(b => (Array.isArray(b) && cleanId(b[0]) ? { id: b[0], name: cleanName(b[1]), look: JSON.stringify(openLook(b[2])), skill: isNum(b[3]) ? clamp(b[3], 0, 1) : 0.5 } : null)); if (bots.includes(null)) return null;
      const fin = r.f.slice(0, 32).filter(f => Array.isArray(f) && order.includes(f[0]) && isNum(f[1]) && f[1] > 0 && f[1] < 9999).map(f => [f[0], f[1]]);
      ra = { n: r.n, seed: r.sd >>> 0, level: int(r.lv, 1, 3), at: r.at, re: !!r.re, order, bots, fin };
    }
    if (m.st !== 'lobby' && !ra) return null;
    const rs = Array.isArray(m.rs) ? m.rs.slice(0, 32).filter(r => Array.isArray(r) && cleanId(r[0]) && ra?.order.includes(r[0])).map(r => [r[0], isNum(r[1]) ? r[1] : null, isNum(r[2]) ? r[2] : 0, int(r[3], 0, 255), int(r[4], 0, 255), r[5] ? 1 : 0]) : null;
    return { h: m.h, hi: m.hi, tm: m.tm, rv: m.rv, st: m.st, lv: int(m.lv, 1, 3), pub: !!m.pb, t: m.t, dt: int(m.dt, 60, 1500), sq: int(m.sq, 0, 1e9), ps, ra, rs };
  }
  function onRoom(m) {
    const r = openRoom(m); if (!r || r.h === R.sess) return;
    const n = now(), same = r.h === R.hostSess, cur = R.roster.findIndex(p => p.sess === R.hostSess), idx = R.roster.findIndex(p => p.sess === r.h);
    if (same ? r.tm < R.term || (r.tm === R.term && r.rv < R.rv) : false) return;
    if (!same && R.hostSess) { // somebody else says they are the host now
      // two took over in the same round: the one who sat down first keeps it
      const tie = r.tm === R.term && r.tm > 1 && idx >= 0 && cur >= 0 && idx < cur;
      if (r.tm <= R.term && !tie) { if (isHost()) tellRoom(300); return; }
      if (tie) { /* fine */ } else if (isHost()) { if (!(n - R.gapAt < 10000 || (idx >= 0 && idx < cur))) { R.term = r.tm + 1; return tellRoom(0); } } // I never left
      else if (!(n - R.lastHost > 1200 || R.hostGone || idx < 0 || idx < cur)) return;
      if (!R.joining && idx < 0) return; // not even from this room
    }
    const mineIn = r.ps.find(p => p.id === my.id); if (mineIn && mineIn.sess !== R.sess) return; // still about my previous visit
    if (!mineIn) return;
    const wasHost = isHost(), newHost = R.hostSess !== r.h, had = !!R.hostSess;
    if (wasHost) dropHost();
    R.hostId = r.hi; R.hostSess = r.h; R.term = r.tm; R.rv = r.rv; R.lastHost = n; R.hostGone = 0; R.dt = r.dt; R.seq = Math.max(R.seq, r.sq);
    if (!R.pings.length) R.off = r.t + 60 - n;
    if (newHost) { R.fast = 3; R.nextPing = n + 100 * T.random(); if (had) { R.pings = R.pings.map(p => ({ ...p, rtt: p.rtt + 50 })); } }
    R.st = r.st; R.level = r.lv; R.pub = r.pub; R.roster = r.ps;
    const old = R.race; R.res = r.rs;
    for (const p of r.ps) R.who.set(p.id, p);
    if (r.ra && r.ra.n !== old?.n) { newRace(r.ra); if (!R) return; }
    else if (r.ra && old) { old.fin = r.ra.fin; if (old.fin.some(f => f[0] === my.id)) R.me.fin = null; }
    if (R.joining) R.joining(null);
    if (newHost && had) emit('hostchanged', { id: r.hi, me: false, bots: null });
    changed();
    if (r.rs && r.st === 'results') showResults();
  }
  function newRace(ra) {
    R.race = ra; R.C = makeCourse({ seed: ra.seed, level: ra.level }); R.tracks = new Map(); R.K = null; R.need = 0; R.delay = 0.12; R.shown = null;
    R.me = { ...R.me, out: [], t: -99, last: null, held: null, k: null, fin: null, fix: 0, falls: 0, coins: 0, pen: 0, ready: false, again: false };
    R.ev = []; R.items = new Map(); R.holds = new Map(); for (const p of R.roster) R.who.set(p.id, p);
    clock();
    const info = { seed: ra.seed, level: ra.level, at: ra.at, order: ra.order.slice(), bots: ra.bots.map(b => ({ id: b.id, name: b.name, look: openLook(b.look), skill: b.skill })), watch: !ra.order.includes(my.id), race: ra.n };
    if (ra.re) emit('rematch', info);
    emit('starting', info);
    loop();
  }
  const rowsOut = () => (R.res || []).map((r, i) => { const p = byId(r[0]) || R.who.get(r[0]), b = R.race.bots.find(q => q.id === r[0]); return { place: i + 1, id: r[0], name: p?.name || b?.name || '', look: openLook(p?.look || b?.look || 'null'), bot: !!b, me: r[0] === my.id, time: r[1], done: r[1] != null, s: r[2], falls: r[3], coins: r[4], gone: !!r[5] }; });
  function showResults() { if (R.shown === R.race.n) return; R.shown = R.race.n; R.me.fin = null; emit('results', rowsOut()); }
  const playersOut = () => (R ? R.roster.map(p => ({ id: p.id, name: p.name, look: openLook(p.look), ready: !!p.ready, again: !!p.again, host: p.id === R.hostId, me: p.id === my.id, ping: p.id === my.id && !isHost() ? R.ping | 0 : p.ping | 0, lost: !!p.lost, watch: !!p.watch, gone: !!p.gone })) : []);
  function changed() { emit('players', playersOut()); emit('room', room); }

  // ---------------------------------------------------------- what the host sends
  function onSnap(m) {
    if (m.v !== V || m.h !== R.hostSess || m.tm !== R.term || !isNum(m.t)) return;
    const n = now(); R.lastHost = n; if (R.hostGone !== 1 || n - R.byeAt > 1500) R.hostGone = 0; R.dt = int(m.dt, 60, 1500, R.dt);
    if (Array.isArray(m.a)) for (const a of m.a.slice(0, 16)) if (Array.isArray(a) && a[0] === R.sess) { pong(a[1], a[2], m.t); acked(a[3]); }
    if (Array.isArray(m.pg)) for (const g of m.pg.slice(0, 16)) if (Array.isArray(g)) { const p = byId(g[0]); if (p) p.ping = int(g[1], 0, 9999); }
    if (racing() && m.n === R.race.n) {
      const l = m.d ? decode(m.d, m.b) : null, t = raceTime();
      if (l) for (const r of l) { const id = R.race.order[r.slot]; if (id && id !== my.id) feed(id, r.smp.filter(s => s.t < t + 2 && s.t > t - 30), r); }
    }
    if (Array.isArray(m.e)) for (const e of m.e.slice(0, 24)) gameEvent(e);
    if (int(m.rv, 0, 1e9) > R.rv && n - R.me.sent > 700) sendUp(); // it sees which version I have and repeats the room
  }
  const acked = n => { if (isNum(n)) R.ev = R.ev.filter(e => e[0] > n); };
  function onPrivate(m) { // only for me
    if (m.v !== V || m.h !== R.hostSess || m.tm !== R.term) return;
    R.lastHost = now(); if (R.hostGone !== 1 || now() - R.byeAt > 1500) R.hostGone = 0;
    if (Array.isArray(m.a)) { pong(m.a[0], m.a[1], m.t); acked(m.a[2]); }
    if (isObj(m.x) && racing() && m.n === R.race.n && Number.isInteger(m.x.n)) {
      const k = R.C.checkpoints[m.x.cp]; if (!k) return;
      if (m.x.n > R.me.fix) { R.me.fix = m.x.n; R.me.out = []; R.me.held = R.me.last = null; R.me.fin = null; emit('correction', { x: k.x, y: k.y + 1.6, z: k.z, cp: m.x.cp }); }
      R.urgent = true;
    }
  }
  const NUM = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw', 'time', 'until'];
  function gameEvent(e) {
    if (!Array.isArray(e) || !Number.isInteger(e[0]) || typeof e[1] !== 'string' || !isObj(e[2]) || R.evSeen.has(e[0])) return;
    const inRace = racing() || R.race, d = e[2], id = cleanId(d.id), o = { type: e[1], id };
    if (!['pick', 'power', 'hit', 'rice', 'emote', 'finish'].includes(e[1]) || !id || !(byId(id) || inRace && R.race.order.includes(id))) return;
    if (e[1] !== 'emote' && (!inRace || d.n !== R.race.n)) return;
    for (const k of NUM) if (k in d) { if (!isNum(d[k])) return; o[k] = clamp(d[k], -9999, 9999); }
    if ('from' in d) o.from = cleanId(d.from);
    if ('by' in d) o.by = ['whirl', 'tackle'].includes(d.by) ? d.by : null;
    if ('place' in d) o.place = int(d.place, 1, 32);
    if ('i' in d) { o.item = int(d.i, 0, 999); if (!R.C.items[o.item]) return; }
    if ('lost' in d) o.lost = Array.isArray(d.lost) ? d.lost.map(cleanId).filter(Boolean).slice(0, 12) : [];
    if ('k' in d) o.k = e[1] === 'emote' ? cleanEmote(d.k) : POWERS.includes(d.k) ? d.k : null;
    R.evSeen.add(e[0]); if (R.evSeen.size > 400) R.evSeen = new Set([...R.evSeen].slice(-200));
    R.seq = Math.max(R.seq, e[0]);
    if (o.type === 'pick' && o.k) { R.items.set(o.item, o.until); R.holds.set(id, o.k); }
    if (o.type === 'power') R.holds.delete(id);
    if (o.type === 'finish' && !isHost()) { const f = R.race.fin; if (!f.some(q => q[0] === id)) { f.push([id, o.time]); f.sort((a, b) => a[1] - b[1]); } if (id === my.id) R.me.fin = null; }
    if (o.type === 'emote') { const tr = track(id); tr.emote = o.k; tr.emoteTill = now() + 2600; }
    emit('event', o);
  }

  // ============================================================ being the host
  function becomeHost() {
    R.hostId = my.id; R.hostSess = R.sess; R.hostGone = 0;
    R.H = { ups: new Map(), ev: [], claims: new Map(), k: null, sent: 0, roomAt: null, roomLast: -1e9, pg: 0, end: null, ref: new Map(), echo: new Map(), bots: new Map() };
    for (const p of R.roster) if (p.id !== my.id) { p.rx = now(); openUp(p); }
    R.dt = pace();
  }
  function dropHost() { for (const c of R.H.ups.values()) c.leave(); R.H = null; pubRoom(); }
  function openUp(p) {
    const H = R.H, sess = p.sess; H.ups.get(p.id)?.leave();
    p.echo = null; p.evMax = 0;
    H.ups.set(p.id, sock.channel(R.topic + '-' + sess, { msg: (e, m) => { if (R?.H === H && e === 'u') onUp(p.id, sess, m); } }));
  }
  function tellRoom(ms = 120) { if (!isHost()) return; const at = now() + ms; if (R.H.roomAt == null || at < R.H.roomAt) R.H.roomAt = at; }
  function touch(ms) { R.rv++; tellRoom(ms); R.dt = pace(); changed(); pubRoom(); }

  function seat(id, s, name, look) { // somebody is here: new, back, or on another phone
    if (id === my.id) return;
    let p = byId(id);
    if (p && p.sess === s) { if (p.lost) { p.lost = false; p.rx = now(); touch(); } return; }
    if (p) { Object.assign(p, { sess: s, name, look, lost: false, rx: now() }); openUp(p); const r = R.H.ref.get(id); if (racing() && r) fix(p, r); return touch(); }
    if (R.roster.length >= MAX_PLAYERS) { R.main.send('n', { v: V, h: R.sess, to: s, why: 'full' }); return; }
    p = { id, sess: s, name, look, ready: false, again: false, lost: false, gone: false, watch: R.st === 'race', ping: 0, rx: now() };
    R.roster.push(p); openUp(p); touch();
  }
  function unseat(p) { R.H.ups.get(p.id)?.leave(); R.H.ups.delete(p.id); R.roster = R.roster.filter(q => q !== p); }
  function lose(p) { if (!p.lost) { p.lost = true; p.lostAt = now(); touch(); } }

  function onUp(id, sess, m) {
    const p = byId(id), n = now();
    if (!p || p.sess !== sess || m.s !== sess || m.v !== V) return;
    p.rate = Math.max(0, (p.rate || 0) - (n - (p.rateAt || n)) / 1000 * 20) + 1; p.rateAt = n; if (p.rate > 30) return; // a flood
    if (m.bye) { if (racing() && !p.watch) { p.gone = p.lost = true; p.lostAt = n; } else unseat(p); return touch(); }
    p.rx = n; if (p.lost) { p.lost = false; touch(); }
    p.ping = int(m.p, 0, 9999); if (isNum(m.c)) p.echo = { c: m.c, at: n };
    const rd = !!m.rd && R.st !== 'race', ag = !!m.ag && R.st === 'results';
    if (rd !== !!p.ready || ag !== !!p.again) { p.ready = rd; p.again = ag; touch(); }
    if (racing() && m.n === R.race.n && !p.watch && !p.gone) {
      const r = R.H.ref.get(id) || newRef(id);
      if (int(m.fa, 0, 1e6) >= r.fix) r.held = false;
      const l = m.d ? decode(m.d, m.b) : null;
      if (l?.length === 1 && !r.held) judge(p, r, l[0]);
      if (r.held && n - r.told > 400) tellFix(p, r);
      if (isNum(m.f) && !r.held) judgeFinish(p, r, m.f);
    }
    if (Array.isArray(m.e)) for (const e of m.e.slice(0, 8)) if (Array.isArray(e) && Number.isInteger(e[0]) && e[0] > (p.evMax || 0) && typeof e[1] === 'string' && isObj(e[2])) { p.evMax = e[0]; askEvent(id, e[1], e[2], false); }
    if (m.q) R.H.ups.get(id).send('d', { v: V, h: R.sess, tm: R.term, t: Math.round(roomNow()), a: [m.c, 0, p.evMax || 0] });
    if ((int(m.rv, 0, 1e9) < R.rv || m.tm !== R.term) && n - R.H.roomLast > 700) tellRoom(0);
  }

  // ---------------------------------------------------------- the referee
  function newRef(id, s) {
    const k = R.C.checkpoints[0];
    const r = { t: -9, x: k.x, y: k.y, z: k.z, cp: 0, allow: 16, air: 0, pen: 0, penT: 0, fix: 1000 * R.term, held: false, told: 0, no: 0, before: 0, past: false, early: 0, out: [], falls: 0, coins: 0, f: 0, vx: 0, vz: 0, slideAt: -9, yaw: 0, ...s };
    R.H.ref.set(id, r); return r;
  }
  const FAST = 11.5, SLACK = 14; // m/s that you can keep up, and what you may be ahead of that for a moment (dash, slide)
  function reason(r, s, pen, T1) { // null when this is a move a runner can make
    const C = R.C, dt = s.t - r.t, d = Math.hypot(s.x - r.x, s.z - r.z);
    if (s.t > T1 + 0.3 && s.t > 0) return 'time';
    if (s.t < 0 && r.t > -9 && d > 2.5) return 'early';
    const K = C.checkpoints, helped = pen > r.pen && pen - r.pen === 1 && s.t - r.penT > 6 && r.cp + 1 < K.length, top = r.cp + (helped ? 1 : 0), k = K[top], far = FAST * Math.min(dt, 8), near = 3.5 + (dt > 0.2 ? far : 0);
    if (s.cp === top && Math.hypot(s.x - k.x, s.z - k.z) < near && s.y > k.y - (dt > 0.2 ? 8 : 1) && s.y < k.y + 9) { if (helped) { r.pen = pen; r.penT = s.t; r.cp = top; } r.allow = SLACK; r.air = 0; return null; } // back at the checkpoint
    const allow = Math.min(SLACK, r.allow) + FAST * dt;
    if (d > allow) return 'speed';
    if (s.y - r.y > 20.5 * dt + 1.5) return 'height';
    if (s.cp > r.cp) {
      const q = K[s.cp]; if (!q) return 'checkpoint';
      const reach = 2.5 + far;
      if (Math.abs(s.x - q.x) > q.hx + reach || Math.abs(s.z - q.z) > q.hz + reach || (dt < 0.6 && Math.abs(s.y - q.y) > 5)) return 'checkpoint';
    }
    let under = false; for (const o of C.near(s.x, s.z)) if ((o.kind === 'ramp' ? o.y0 : o.cy) < s.y + 4 && (o.kind === 'ramp' ? o.y1 : o.cy) > s.y - 11) { under = true; break; } // a stair counts from its foot to its top
    const air = under ? 0 : r.air + Math.min(dt, 1); if (air > 3.2) return 'fly';
    r.air = air; r.allow = Math.min(SLACK, allow - d);
    return null;
  }
  function judge(p, r, l) {
    const T1 = raceTime(), fine = [];
    for (const s of l.smp) {
      if (s.t <= r.t + 0.002) continue;
      const why = reason(r, s, l.pen, T1);
      if (why) { r.why = why; if (++r.no >= 3 || why === 'skipped' || why === 'checkpoint' || why === 'help') { fix(p, r); break; } continue; }
      r.no = 0; take(r, s); fine.push(s);
    }
    if (l.falls >= r.falls) r.falls = l.falls; r.coins = Math.min(l.coins, R.C.coins.length);
    if (fine.length) { r.out.push(...fine); feed(p.id, fine, { falls: r.falls, coins: r.coins, pen: r.pen }); }
  }
  function take(r, s) {
    const f = R.C.finish, cp = Math.max(r.cp, s.cp);
    if (cp > r.cp) r.penT = s.t;
    Object.assign(r, { t: s.t, x: s.x, y: s.y, z: s.z, vx: s.vx, vz: s.vz, yaw: s.yaw, f: s.f, cp });
    if (s.f & F.slide) r.slideAt = s.t;
    if (!r.past) { if (cp === R.C.checkpoints.length - 1 && s.y > f.y - 1.5 && (s.x - f.x) * f.fx + (s.z - f.z) * f.fz > -0.1) r.past = true; else r.before = s.t; }
  }
  function fix(p, r) { // back to the last checkpoint that counted
    const k = R.C.checkpoints[r.cp]; r.fix++; r.held = true; r.no = 0; r.count = (r.count || 0) + 1;
    Object.assign(r, { x: k.x, y: k.y + 1.6, z: k.z, t: Math.max(r.t, raceTime() - 0.1), allow: SLACK, air: 0, past: false, early: 0 });
    r.before = r.t; tellFix(p, r);
  }
  function tellFix(p, r) { r.told = now(); R.H.ups.get(p.id)?.send('d', { v: V, h: R.sess, tm: R.term, n: R.race.n, x: { n: r.fix, cp: r.cp } }); }
  function judgeFinish(p, r, time) {
    if (R.race.fin.some(f => f[0] === p.id)) return;
    const cross = time - r.pen * 10, C = R.C, n = now();
    if (!r.past) { r.early ||= n; if (n - r.early > 2500) fix(p, r); return; } // its steps may still be on the way
    if (cross < r.before - 0.15 || cross > raceTime() + 0.3 || cross > r.t + 0.15 || cross < Math.hypot(C.finish.x - C.checkpoints[0].x, C.finish.z - C.checkpoints[0].z) / 17) return fix(p, r);
    finished(p.id, time);
  }
  function finished(id, time) {
    const fin = R.race.fin; if (fin.some(f => f[0] === id) || !(time > 0)) return;
    fin.push([id, +time.toFixed(3)]); fin.sort((a, b) => a[1] - b[1]);
    say('finish', { id, time: +time.toFixed(3), place: fin.findIndex(f => f[0] === id) + 1 });
    R.H.firstHuman ??= byId(id) ? raceTime() : null; touch(700); // the event says it now, the room for whoever missed it
  }

  // ---------------------------------------------------------- power-ups and hits
  function say(type, d) { const e = [++R.seq, type, { ...d, ...(type === 'emote' ? {} : { n: R.race.n }) }]; const once = type === 'emote'; R.H.ev.push({ e, at: once ? -1e9 : now(), left: once ? 2 : 3 }); R.urgent = true; gameEvent(e); }
  const whereIs = id => R.H.ref.get(id);
  function askEvent(id, type, d, own) { // own: from the host's own phone (its runner, its bots)
    if (type === 'emote') { const k = cleanEmote(d.k), p = byId(id); if (k != null && p && !(now() - p.emoAt < 700)) { p.emoAt = now(); say('emote', { id, k }); } return; }
    if (!racing() || !R.race.order.includes(id) || R.race.fin.some(f => f[0] === id)) return;
    const r = whereIs(id), t = raceTime(), H = R.H; if (!r || t < 0) return;
    if (type === 'pick') {
      const i = d.i, it = R.C.items[i]; if (!Number.isInteger(i) || !it) return;
      const at = clamp(isNum(d.t) ? d.t : t, t - 0.8, t);
      if ((!own && Math.hypot(it.x - r.x, it.z - r.z) > 1.6 + 6) || (R.items.get(i) || 0) > at || R.holds.has(id)) return say('pick', { id, i, k: null });
      const c = H.claims.get(i) || H.claims.set(i, { due: now() + 90, l: [] }).get(i);
      if (!c.l.some(q => q.id === id)) c.l.push({ id, at });
    } else if (type === 'power') {
      let k = R.holds.get(id); if (own) k = POWERS.includes(d.k) ? d.k : k;
      if (!k) return;
      if (k === 'cookie') k = ['shield', 'chili', 'bounce', 'whirl', 'dash'].includes(d.k) ? d.k : 'shield';
      R.holds.delete(id);
      say('power', { id, k, x: +r.x.toFixed(2), y: +r.y.toFixed(2), z: +r.z.toFixed(2), yaw: +r.yaw.toFixed(2) });
      const rest = R.race.order.filter(q => q !== id && whereIs(q) && !R.race.fin.some(f => f[0] === q) && !byId(q)?.gone).map(q => [q, whereIs(q)]).filter(([, o]) => !(o.f & F.dead));
      if (k === 'whirl') for (const [q, o] of rest) { const dx = o.x - r.x, dz = o.z - r.z, l = Math.hypot(dx, dz) || 1; if (l < 5.2 && Math.abs(o.y - r.y) < 3 && !(o.f & F.safe)) say('hit', { id: q, from: id, by: 'whirl', vx: +(dx / l * 8).toFixed(2), vy: 6, vz: +(dz / l * 8).toFixed(2) }); }
      if (k === 'rice') {
        const s = o => R.C.progress(o); let best = null, bd = 30;
        for (const [q, o] of rest) { const l = Math.hypot(o.x - r.x, o.z - r.z) + (s(o) < s(r) ? 8 : 0); if (l < bd) { bd = l; best = q; } }
        if (best) say('rice', { id: best, from: id });
      }
    } else if (type === 'tackle') {
      const o = whereIs(cleanId(d.to)); if (!o || d.to === id || o.f & (F.safe | F.dead) || R.race.fin.some(f => f[0] === d.to)) return;
      const dx = o.x - r.x, dz = o.z - r.z, l = Math.hypot(dx, dz) || 1;
      if (!own && t - r.slideAt > 1.2 || l > 4.5 || Math.abs(o.y - r.y) > 2 || t - (r.tackle || -9) < 0.8) return;
      r.tackle = t; say('hit', { id: d.to, from: id, by: 'tackle', vx: +(dx / l * 6).toFixed(2), vy: 4, vz: +(dz / l * 6).toFixed(2) });
    }
  }
  function settleClaims() {
    const n = now(); for (const [i, c] of R.H.claims) if (n >= c.due) {
      R.H.claims.delete(i); c.l.sort((a, b) => a.at - b.at);
      const w = c.l.find(q => !R.holds.has(q.id)); if (!w) continue;
      const until = +(raceTime() + 5).toFixed(2), k = POWERS[Math.floor(T.random() * POWERS.length)];
      say('pick', { id: w.id, i, k, until, lost: c.l.filter(q => q !== w).map(q => q.id) });
    }
  }

  // ---------------------------------------------------------- the host's round
  function own(id, p, t) { // the host's runner or a bot: straight into the snapshot
    const r = R.H.ref.get(id) || newRef(id), c = isNum(t) ? t : clock(), gap = R.dt / perMsg() / 1000;
    r.falls = p.falls; r.coins = p.coins; r.pen = 0;
    if (c - (r.st ?? -99) < gap - 0.004) return r;
    const s = sample(p, c); r.st = c - (r.st ?? -99) > gap * 2 ? c : r.st + gap;
    if (s.y < -60) return r;
    if (Math.hypot(s.x - r.x, s.y - r.y, s.z - r.z) > 0.03 || s.f !== r.f || c - r.t > 1) { take(r, s); r.last = s; r.out.push(s); if (id !== my.id) feed(id, [s], { falls: p.falls, coins: p.coins, pen: 0 }); }
    return r;
  }
  function sendBots(list, t) {
    if (!isHost() || !racing() || !Array.isArray(list)) return;
    for (const p of list) if (R.race.bots.some(b => b.id === p?.id)) { own(p.id, p, t); if (p.done > 0) finished(p.id, p.done); }
    hostPump();
  }
  function hostPump() {
    const H = R.H, n = now();
    settleClaims();
    const k = Math.floor(roomNow() / R.dt), due = k !== H.k;
    if (H.roomAt != null && n >= H.roomAt) { H.roomAt = null; H.roomLast = n; if (others().length || R.roster.length > 1) R.main.send('r', packRoom()); if (!racing() && H.twice !== R.rv) { H.twice = R.rv; tellRoom(900); } } // outside a race nothing else shows that one got lost
    if (!racing() && !H.ev.length) return;
    if (due) { H.k = k; snap(n - H.sent > 900); } else if (R.urgent && n - H.sent > 60 && spend(perSecond * 0.07 / (1 + others().length))) snap(true);
  }
  function snap(force) {
    const H = R.H, n = now(), rac = racing(), list = [];
    if (!others().length) { for (const r of H.ref.values()) r.out = []; H.ev = []; return; }
    if (rac) R.race.order.forEach((id, slot) => { const r = H.ref.get(id); if (r?.out.length) { list.push({ slot, falls: r.falls, coins: r.coins, pen: r.pen, smp: r.out.slice(-12) }); } });
    const a = []; for (const p of R.roster) if (p.echo) a.push([p.sess, p.echo.c, Math.round(n - p.echo.at), p.evMax || 0]);
    if (!force && !list.length && !H.ev.length) return;
    const m = { v: V, h: R.sess, tm: R.term, rv: R.rv, t: Math.round(roomNow()), dt: R.dt };
    if (rac) m.n = R.race.n;
    if (list.length) { m.b = +raceTime().toFixed(3); m.d = encode(list, m.b); }
    if (H.ev.length) m.e = H.ev.slice(0, 24).map(e => e.e);
    if (a.length) m.a = a;
    if (n - H.pg > 4000) { H.pg = n; m.pg = R.roster.map(p => [p.id, p.ping | 0]); }
    if (!R.main.send('s', m)) return;
    H.sent = n; R.urgent = false; for (const p of R.roster) p.echo = null; for (const r of H.ref.values()) r.out = [];
    H.ev = H.ev.filter(e => --e.left > 0 || n - e.at < 900);
  }
  function hostRules() {
    const H = R.H, n = now(), quiet = racing() ? 3500 : 28000;
    for (const p of R.roster.slice()) if (p.id !== my.id) {
      if (!p.lost && n - p.rx > quiet) lose(p);
      if (p.lost && !p.gone && n - p.lostAt > KEEP_SEAT * 1000) { if (racing() && !p.watch) { p.gone = true; touch(); } else { unseat(p); touch(); } }
    }
    if (R.st === 'results') {
      const here = R.roster.filter(p => !p.lost); if (here.length && here.every(p => p.again || p.ready)) start({ ...R.opt, bots: undefined, again: true });
      return;
    }
    if (!racing()) return;
    const t = raceTime(), fin = R.race.fin, run = R.roster.filter(p => R.race.order.includes(p.id)), left = run.filter(p => !p.gone && !fin.some(f => f[0] === p.id)), first = fin.find(f => byId(f[0]));
    if (!left.length) H.end ??= n + 2500; else H.end = null;
    if ((H.end && n >= H.end) || (first && t > Math.max(first[1], H.firstHuman || 0) + (R.opt?.grace ?? GRACE)) || t > (R.opt?.max ?? 480)) finishRace();
  }
  function finishRace() {
    const ra = R.race, rows = ra.order.map(id => { const r = R.H.ref.get(id), f = ra.fin.find(q => q[0] === id), p = byId(id); return [id, f ? f[1] : null, f ? +R.C.finish.s.toFixed(1) : r ? +R.C.progress(r).toFixed(1) : 0, clamp(r?.falls | 0, 0, 255), clamp(r?.coins | 0, 0, 255), !f && (!p && !ra.bots.some(b => b.id === id) || p?.gone) ? 1 : 0]; });
    rows.sort((a, b) => (a[1] != null && b[1] != null ? a[1] - b[1] : a[1] != null ? -1 : b[1] != null ? 1 : a[5] - b[5] || b[2] - a[2]));
    R.res = rows; R.st = 'results'; R.me.again = R.me.ready = false;
    for (const p of R.roster.slice()) { p.ready = p.again = p.watch = false; if (p.gone && p.lost) unseat(p); p.gone = false; }
    touch(0); showResults();
  }
  function start({ bots, grace = GRACE, max = 480, again = false, seed } = {}) {
    if (!isHost()) throw fail('nothost');
    if (R.st === 'race') throw fail('busy');
    const list = (bots || (R.race?.bots.map(b => ({ ...b, look: openLook(b.look) })) ?? [])).slice(0, MAX_BOTS).map((b, i) => ({ id: cleanId(b.id) && !byId(b.id) ? cleanId(b.id) : 'bot' + (i + 1), name: cleanName(b.name), look: packLook(b.look), skill: isNum(b.skill) ? clamp(b.skill, 0, 1.15) : 0.5 }));
    for (const p of R.roster) { p.watch = !!p.lost; p.gone = p.ready = p.again = false; }
    R.opt = { grace, max }; R.st = 'race'; R.res = null;
    const H = R.H; H.ref = new Map(); H.claims = new Map(); H.ev = []; H.end = null; H.firstHuman = null; R.dt = pace();
    newRace({ n: (R.race?.n || 0) + 1, seed: isNum(seed) ? seed >>> 0 : Math.floor(T.random() * 2147483647), level: R.level, at: Math.round(roomNow() + LEAD), re: again, order: [...R.roster.filter(p => !p.watch).map(p => p.id), ...list.map(b => b.id)], bots: list, fin: [] });
    if (R?.H !== H) return null;
    touch(0); T.setTimeout(() => { if (R?.H === H) tellRoom(0); }, 500); // once more, for who missed it
    return { seed: R.race.seed, at: R.race.at };
  }

  // ---------------------------------------------------------- when the host goes
  function takeOver() {
    const old = R.hostId, n = now(), op = byId(old);
    if (op && op.id !== my.id && (R.hostGone || n - R.lastHost > 1200)) { op.lost = true; op.lostAt = n; }
    R.term++; R.rv++; R.seq += 200;
    becomeHost();
    let bots = null;
    if (racing()) {
      for (const id of R.race.order) {
        const tr = R.tracks.get(id), s = tr?.buf.at(-1), l = id === my.id ? R.me.last : s;
        if (l) { const r = newRef(id, { ...l, falls: tr?.falls | 0, coins: tr?.coins | 0, pen: tr?.pen | 0, before: l.t - 0.2 }); r.last = l; }
      }
      bots = R.race.bots.map(b => {
        const l = R.H.ref.get(b.id), k = R.C.checkpoints, cp = l?.cp || 0; let node = k[cp].node, bd = 1e9;
        const end = k[cp + 1] ? k[cp + 1].node : R.C.nodes.length - 1;
        if (l) for (let i = k[cp].node; i <= end; i++) { const q = R.C.nodes[i], d = Math.hypot(q.x - l.x, q.z - l.z); if (d < bd) { bd = d; node = i; } }
        return { id: b.id, name: b.name, look: openLook(b.look), skill: b.skill, x: l?.x ?? k[0].x, y: (l?.y ?? k[0].y) + 0.05, z: l?.z ?? k[0].z, vx: l?.vx || 0, vy: 0, vz: l?.vz || 0, yaw: l?.yaw || 0, cp, node, falls: l?.falls || 0, done: R.race.fin.find(f => f[0] === b.id)?.[1] || 0 };
      });
      if (R.me.fin != null) finished(my.id, R.me.fin);
    }
    const p = mine(); if (p) { p.ready = R.me.ready; p.again = R.me.again; }
    emit('hostchanged', { id: my.id, me: true, bots }); if (!R?.H) return;
    const H = R.H; touch(0); T.setTimeout(() => { if (R?.H === H) tellRoom(0); }, 350);
  }
  function watchHost() {
    const n = now(), rac = racing(), gone = R.hostGone, quiet = n - R.lastHost, wait = gone === 1 ? 100 : rac ? 2500 : gone ? 6000 : 20000;
    const since = gone === 1 ? n - R.byeAt : gone && !rac ? n - gone : quiet; // 1 = said goodbye, a time = left the presence list
    if (n - R.joinedAt < Math.min(wait, 2500)) return;
    if ((rac ? Math.max(quiet, gone === 1 ? since : 0) : since) < wait) return;
    if (!rac && quiet < 1000 && gone !== 1) return;
    const line = R.roster.filter(p => p.id !== R.hostId && !p.lost && (p.id === my.id || !left(p.id))), k = line.findIndex(p => p.id === my.id);
    if (k < 0) return;
    // in a silent lobby everybody heard the host last at another moment, up to a ping apart
    if (since >= wait + k * (gone === 1 ? 700 : rac || gone ? 1300 : 6500)) takeOver(); else if (rac && !R.asked) { R.asked = true; sock.probe(2000); }
  }

  // ---------------------------------------------------------- the heartbeat of it all
  function loop() {
    T.clearTimeout(loopT); if (!R) return;
    const n = now(), gap = n - R.loopAt; R.loopAt = n;
    loopT = T.setTimeout(loop, racing() ? 30 : 150);
    if (gap > 2000) seen(true, gap);
    if (R.up1 && sock.offline() > GIVE_UP) return close('lost');
    if (!R.up1 || !R.hostSess) return;
    if (R.main.state !== 'joined') return;
    if (isHost()) { hostRules(); if (!R?.H) return; } else {
      if (n - R.lastHost < 1000) R.asked = false;
      const p = mine(); if (p && !racing() && (p.ready !== R.me.ready || p.again !== R.me.again) && n - R.me.sent > 1200) R.urgent = true; // that one got lost
      if (R.ev.length && !racing() && n - R.me.sent > 800) R.urgent = true;
      if (n >= R.nextPing && (!racing() || !amRacer())) { sendUp(true); R.fast > 0 ? R.fast-- : 0; R.nextPing = n + (R.fast > 0 ? 350 : racing() ? 5000 : n - R.joinedAt > 180000 ? 12000 : 6000); }
      if (!racing() && R.me.sent > R.lastHost && n - R.me.sent > 2500) sendUp(true); // no answer: ask again before calling the host lost
      watchHost();
    }
    if (racing()) clock();
    if (scale < 1 && n - (R.easedAt ||= n) > 30000) { R.easedAt = n; scale = Math.min(1, scale * 1.2); if (isHost()) R.dt = pace(); }
    pump(); if (!racing() && !isHost() && R.urgent && n - R.me.sent > 80) sendUp();
  }
  function seen(here, gap = 0) {
    if (!R) { if (here && listers.size) sock.probe(3000); return; }
    const n = now();
    if (!here) { // a phone going to sleep in the middle of a race hands the whistle over
      if (isHost() && racing() && others().length) { R.gapAt = n; R.main.send('b', { v: V, h: R.sess, tm: R.term, stay: 1 }); }
      return;
    }
    if (gap > 2000) R.gapAt = n;
    R.nextPing = n; R.fast = 2; if (gap > 1500) { R.lastHost = n; R.joinedAt = n; }
    sock.probe(2500);
  }

  // ---------------------------------------------------------- coming in, going out
  const latest = l => l.reduce((a, m) => (cleanSess(m.s) && (!a || int(m.j, 0, 1e15) > int(a.j, 0, 1e15)) ? m : a), null);
  function onPresence(pres) {
    // The real service starts with an empty list; people on its other machines
    // come in 1 to 2 s later. So: not on the list means nothing, unless they were.
    const r = R; if (!r) return;
    for (const id of pres.keys()) r.seen.add(id);
    const me2 = (pres.get(my.id) || []).find(m => cleanSess(m.s) && m.s !== r.sess && int(m.j, 0, 1e15) > r.born); if (me2) return close('elsewhere');
    if (isHost()) {
      for (const [k, l] of pres) { const id = cleanId(k), m = latest(l); if (id && m && id !== my.id) seat(id, m.s, cleanName(m.n), JSON.stringify(openLook(m.l))); }
      for (const p of r.roster) if (p.id !== my.id && left(p.id)) lose(p);
    } else if (r.hostSess && r.hostGone !== 1) {
      const there = (pres.get(r.hostId) || []).some(m => m.s === r.hostSess);
      if (there) { r.hostGone = 0; r.hostSeen = r.hostSess; } else if (r.hostSeen === r.hostSess) r.hostGone ||= now();
    }
  }
  const left = id => R.seen.has(id) && !R.main.pres.has(id);
  function onMain(e, m) {
    if (!R) return;
    if (e === 'r') onRoom(m);
    else if (e === 's') { if (R.hostSess && !isHost()) onSnap(m); else if (isHost() && m.h !== R.sess && int(m.tm, 0, 1e9) <= R.term && now() - R.H.roomLast > 700) tellRoom(0); }
    else if (e === 'b') { if (m.v === V && m.h === R.hostSess && m.tm === R.term && !isHost()) { R.hostGone = 1; R.byeAt = now(); } }
    else if (e === 'n') { if (m.v === V && m.to === R.sess && R.joining) R.joining(fail(['full', 'taken'].includes(m.why) ? m.why : 'refused')); }
    else if (e === 'h') { // somebody at the door
      const id = cleanId(m.id), s = cleanSess(m.s); if (m.v !== V || !id || !s) return;
      if (id === my.id) { if (s !== R.sess && int(m.j, 0, 1e15) > R.born) close('elsewhere'); return; }
      if (isHost()) { const was = byId(id)?.sess === s; seat(id, s, cleanName(m.n), JSON.stringify(openLook(m.l))); if (was) tellRoom(0); }
    } else if (e === 'w') { if (isHost() && m.v === V && cleanSess(m.s)) R.main.send('n', { v: V, h: R.sess, to: m.s, why: 'taken' }); }
  }
  function enter(code) {
    const sess = newSess(), topic = roomTopic(code), n = now();
    R = {
      code, topic, sess, born: Date.now(), up1: false, joinedAt: n, loopAt: n, gapAt: -1e9, H: null, hostId: null, hostSess: null, term: 0, rv: 0, st: 'lobby', level: 1, pub: false, roster: [], race: null, res: null, opt: null,
      off: 0, rtt: 100, jit: 10, ping: 0, pings: [], odd: 0, K: null, need: 0, delay: 0.12, dt: 100, seq: 0, evSeen: new Set(), ev: [], evN: 0, urgent: false, tok: { v: 2, t: n }, tracks: new Map(), who: new Map(), items: new Map(), holds: new Map(),
      me: { out: [], t: -99, last: null, held: null, k: null, fin: null, fix: 0, sent: 0, ready: false, again: false }, lastHost: n, hostGone: 0, byeAt: 0, fast: 3, nextPing: n, joining: null, first: null, seen: new Set(), hostSeen: null,
    };
    const r = R;
    setStatus('connecting'); wantSocket();
    r.upCh = sock.channel(topic + '-' + sess, { msg: (e, m) => { if (R === r && e === 'd' && !isHost()) onPrivate(m); } });
    r.main = sock.channel(topic, {
      key: my.id, presence: p => { if (R === r) onPresence(p); }, msg: (e, m) => { if (R === r) onMain(e, m); },
      up() {
        if (R !== r) return; r.up1 = true; r.seen.clear(); r.hostSeen = null; const f = r.first; r.first = null; f?.();
        r.joinedAt = r.lastHost = now(); r.nextPing = now() + 150; r.fast = 3; setStatus('online'); if (isHost()) tellRoom(400); },
      down() { if (R === r) { r.gapAt = now(); setStatus('lost'); } }, refused: why => { if (R === r) close('refused: ' + why); },
    });
    loop();
    return r;
  }
  const card = () => ({ v: V, s: R.sess, n: my.name, l: my.look, j: R.born });
  function first(r) { // until the room's topic is open
    return new Promise((ok, no) => {
      const t = T.setTimeout(() => done(fail('offline')), 12000);
      const done = (e, v) => { T.clearTimeout(t); r.joining = r.first = null; if (e) { if (R === r) drop(); no(e); } else ok(v); };
      r.joining = e => done(e || fail('refused')); r.first = () => done(null);
    });
  }
  async function create({ level = 1, public: pub = false } = {}) {
    if (R) leave();
    for (let i = 0; i < 6; i++) {
      const r = enter(Array.from({ length: 4 }, () => LETTERS[Math.floor(T.random() * LETTERS.length)]).join(''));
      await first(r); if (R !== r) throw fail('left');
      const taken = await new Promise(ok => { r.joining = () => ok(true); r.main.send('w', { v: V, s: r.sess }); T.setTimeout(() => ok(false), 700); });
      r.joining = null; if (R !== r) throw fail('left');
      if (taken) { drop(); continue; }
      r.level = int(level, 1, 3); r.pub = !!pub; r.term = 1; r.rv = 1;
      r.roster = [{ id: my.id, sess: r.sess, name: my.name, look: my.look, ready: false, lost: false, watch: false, again: false, gone: false, ping: 0 }];
      becomeHost(); r.main.track(card()); changed(); pubRoom();
      return { code: r.code };
    }
    throw fail('busy');
  }
  async function join(code) {
    const c = cleanCode(code); if (!c) throw fail('badcode');
    if (R) leave();
    const r = enter(c); await first(r); if (R !== r) throw fail('left');
    await new Promise((ok, no) => {
      let n = 0, t = null;
      const done = e => { T.clearTimeout(t); r.joining = null; if (e) { if (R === r) drop(); no(e); } else ok(); };
      const nag = () => { // knock; nobody in 4 s and nobody on the list: there is no such room
        if (n >= 4 && !r.seen.size || n >= 12) return done(fail(n < 12 ? 'notfound' : 'noreply'));
        n++; r.main.send('h', { v: V, id: my.id, s: r.sess, n: my.name, l: my.look, j: r.born }); t = T.setTimeout(nag, 1000);
      };
      r.joining = done; nag();
    });
    r.main.track(card());
    return { code: c };
  }
  function drop() { // quietly
    const r = R; if (!r) return; if (r.H) { for (const c of r.H.ups.values()) c.leave(); r.H = null; }
    r.main.leave(); r.upCh.leave(); R = null; T.clearTimeout(loopT); pubRoom(); wantSocket();
  }
  function leave() {
    const r = R; if (!r) return;
    const j = r.joining; r.joining = null;
    if (r.H) { if (others().length) r.main.send('b', { v: V, h: r.sess, tm: r.term }); } else if (r.hostSess) r.upCh.send('u', { v: V, s: r.sess, bye: 1 });
    drop(); j?.(fail('left')); emit('players', []); emit('room', room);
  }
  function close(why) { const j = R?.joining; if (R) R.joining = null; drop(); j?.(fail(why)); emit('players', []); emit('room', room); emit('closed', why); }

  // ---------------------------------------------------------- public rooms
  function openRooms() { roomsCh ??= sock.channel('wok3-rooms', { key: newSess(), msg() {}, presence: () => { const l = roomList(); for (const f of listers) f(l); } }); }
  function roomList() {
    const l = []; if (!roomsCh) return l;
    for (const ms of roomsCh.pres.values()) { const m = ms.at(-1), c = cleanCode(m?.c); if (c && m.v === V && !l.some(q => q.code === c) && l.length < 50) l.push({ code: c, host: cleanName(m.h), players: int(m.n, 1, MAX_PLAYERS), max: MAX_PLAYERS, level: int(m.l, 1, 3), state: ['lobby', 'race', 'results'].includes(m.s) ? m.s : 'lobby' }); }
    return l.sort((a, b) => (a.state === 'lobby' ? 0 : 1) - (b.state === 'lobby' ? 0 : 1) || b.players - a.players || (a.code < b.code ? -1 : 1));
  }
  function pubRoom() { // at most one change in 3 s: presence is the scarcest thing on the free plan
    const w = isHost() && R.pub ? { v: V, c: R.code, h: my.name, n: R.roster.length, l: R.level, s: R.st } : null, s = JSON.stringify(w);
    if (s === JSON.stringify(roomsPub)) return;
    const had = !!roomsPub; roomsPub = w; T.clearTimeout(roomsT); roomsT = null;
    if (!w) { if (had && roomsCh) { roomsCh.untrack(); if (!listers.size) { roomsCh.leave(); roomsCh = null; } } return; }
    if (!had) { openRooms(); roomsCh.track(w); } else roomsT = T.setTimeout(() => { if (roomsPub && roomsCh) roomsCh.track(roomsPub); }, 3000);
  }
  function listRooms(cb) {
    const f = l => { try { cb(l); } catch (e) { console.error('net: rooms', e); } };
    listers.add(f); wantSocket(); const had = roomsCh; openRooms(); if (had?.synced) f(roomList());
    return () => { listers.delete(f); if (!listers.size && !roomsPub && roomsCh) { roomsCh.leave(); roomsCh = null; } wantSocket(); };
  }

  // ---------------------------------------------------------- what the game sees
  const room = {
    get code() { return R?.code || null; }, get isHost() { return isHost(); }, get players() { return playersOut(); }, get level() { return R?.level || 1; }, get public() { return !!R?.pub; },
    get state() { return R ? (R.hostSess ? R.st : 'joining') : 'idle'; }, get race() { return R?.race ? { seed: R.race.seed, level: R.race.level, at: R.race.at, order: R.race.order.slice() } : null; }, get results() { return R?.res ? rowsOut() : null; },
  };
  const mark = (k, b) => { if (!R) return; R.me[k] = !!b; if (isHost()) { const p = mine(); if (p && p[k] !== !!b) { p[k] = !!b; touch(); } } else R.urgent = true; };
  return {
    on(e, f) { (subs.get(e) || subs.set(e, new Set()).get(e)).add(f); return () => subs.get(e)?.delete(f); },
    off(e, f) { subs.get(e)?.delete(f); },
    create, join, leave, listRooms, room, clock, remote, sendState, sendBots,
    setReady: b => { if (R && R.st !== 'race') mark('ready', b); },
    setLevel(l) { if (isHost() && R.st !== 'race') { R.level = int(l, 1, 3); touch(); } },
    start: o => start(o),
    rematchVote: (b = true) => { if (R?.st === 'results') mark('again', b); },
    emote(k) { k = cleanEmote(k); if (R && k != null) { if (isHost()) askEvent(my.id, 'emote', { k }, true); else if (R.hostSess) { R.ev.push([++R.evN, 'emote', { k }]); R.urgent = true; } } },
    // type 'pick' { item } | 'power' { k } | 'tackle' { to }; the host may add id for a bot. An event of sim.js can go in as it is.
    sendEvent(type, data = {}) {
      if (!racing() || !['pick', 'power', 'tackle', 'hit'].includes(type) || !isObj(data)) return false;
      let id = my.id, d; const t = +clock().toFixed(3);
      if (isHost() && data.id != null && R.race.bots.some(b => b.id === data.id)) id = data.id; else if (!amRacer()) return false;
      if (type === 'pick') {
        let i = data.item ?? data.i;
        if (!Number.isInteger(i)) { let bd = 9; R.C.items.forEach((q, k) => { const l = Math.hypot(q.x - data.x, q.z - data.z); if (l < bd) { bd = l; i = k; } }); }
        if (!R.C.items[i]) return false; d = { i, t };
      } else if (type === 'power') d = { k: data.k };
      else { const to = cleanId(data.to); if (!to) return false; type = 'tackle'; d = { to }; }
      if (isHost()) { askEvent(id, type, d, true); return true; }
      if (R.ev.length > 12) return false;
      R.ev.push([++R.evN, type, d]); R.urgent = true; return true;
    },
    finish(time) { if (!amRacer() || !isNum(time)) return; const v = +time.toFixed(3); if (isHost()) finished(my.id, v); else if (R.me.fin == null && !R.race.fin.some(f => f[0] === my.id)) { R.me.fin = v; R.urgent = true; } },
    get stats() { return { sent: sock.S.sent, received: sock.S.got, bytesSent: sock.S.bytes, hz: R ? +(1000 / R.dt).toFixed(1) : 0, delay: R ? +R.delay.toFixed(3) : 0, rtt: R ? Math.round(R.rtt) : 0, term: R?.term || 0, refs: R?.H ? Object.fromEntries([...R.H.ref].map(([k, r]) => [k, { fixes: r.count || 0, why: r.why || null, cp: r.cp }])) : null }; },
    destroy() { leave(); listers.clear(); if (roomsCh) { roomsCh.leave(); roomsCh = null; } sock.stop(); unsee?.(); unsee = null; subs.clear(); },
  };
}
