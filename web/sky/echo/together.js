// WOLKENTUIN: playing in the same land as a colleague. This file is only the talking, no pictures (those are in friends.js), so it runs in a test too.
// There is no game server: the phones say to each other where they are, over the broadcast channel of the project. Nothing is stored anywhere.
//
//   createLine({ url, key, topic, msg, up, connect, T })     one websocket, one channel: join, say, hear, and come back by itself. -> { send(event, o), close(), up }
//   createTogether({ ask, line, me, here, on, T })           who else is here. ask() -> { room, name, until, now } from the server (server.js: `together`)
//      .update(at)   every picture; at: where you are (x y z yaw vx vy vz and the marks below)      .people  Map id -> { name, look, waved, at(o) }
//      .wave(), .run(id, seconds), .race(m), .close()     m: a word of the race to the sky castle (race.js), as raceWord lets it through
//      .say({ q } | { m })   something you say (chat.js): a phrase by its code or your own words -> 0 said, more: ms to wait, less: nobody who can hear it or nothing in it.   on.word(P, { q } | { m }) somebody says something   on.copy() somebody writes under your own `i`
//
// What is said: hi (first name, character, where), s (steps of where you are), w (a wave), r (a road of the trials), c (the climb to the sky castle), t (something somebody says), b (gone). A phone that does not know a word leaves it alone. Nobody's number or account is in it:
// `i` is made up, for one tab and one day (friends.js; so that somebody you do not want to hear stays quiet when they load the page again). It proves nothing: whoever knows the channel can write any `i` and any name. As long as nobody answers the first hi, nothing at all is said. Everything that comes in is checked or dropped.
import { WEAR_ID, SLOTS } from './rules/wear.js';

export const STEP = 250, KEEP = 5000, LOST = 14000, MOST = 12, BUDGET = 50; // ms between two places, ms between two signs of life when you stand still, ms without a sign and somebody is gone, people at once, messages a second for everybody together
const MARKS = ['ground', 'glide', 'slide', 'vine', 'rail', 'dive', 'climb', 'sinking', 'flip', 'lift'], DOES = ['', 'wave', 'sit'], WHO = ['lan', 'bo', 'xin', 'asami', 'masker'];
const num = (v, a, b) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : null), isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), wrap = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const idOf = v => (typeof v === 'string' && /^[a-z0-9]{8,12}$/.test(v) ? v : null);
export const cleanName = v => [...String(typeof v === 'string' ? v : '').slice(0, 80).normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'’-]/gu, '').replace(/(\p{M}{2})\p{M}+/gu, '$1').trim().split(/\s+/)[0]].slice(0, 14).join('') || '?'; // a first name, never more
export const cleanLook = v => { const l = isObj(v) ? v : {}, o = { who: WHO.includes(l.who) ? l.who : 'lan', palette: Math.round(num(l.palette, 0, 7) ?? 0), umbrella: Math.round(num(l.umbrella, 0, 11) ?? 0) }; for (const k of SLOTS) if (typeof l[k] === 'string' && Object.hasOwn(WEAR_ID, l[k]) && WEAR_ID[l[k]].slot === k) o[k] = l[k]; return o; };
const WORDS = ['start', 'in', 'done', 'stop']; // of the race to the sky castle: one word, which race, and when it begins or how long it took. Nothing else gets through
export const raceWord = v => { if (!isObj(v) || typeof v.id !== 'string' || !/^[a-z]{8}$/.test(v.id)) return null; const k = WORDS.filter(q => v[q]); if (k.length !== 1) return null; const o = { [k[0]]: 1, id: v.id }; if (v.start && (o.at = num(v.at, 0, 1e14)) == null || v.done && (o.s = num(v.s, 0, 36000)) == null) return null; return o; };
// chat: what somebody says. Plain text and never more than that: no control or unseen marks, no letters that turn the line round, no towers of marks; every language and the small faces stay (the joiner between two parts of one face too). No look-behind here: an older iPhone cannot read it.
export const LONG = 100, PHRASE = /^[a-z]{2,12}$/, SAYS = [[1, 1500], [6, 20000]], HEARS = [[3, 1500], [7, 20000]], HALL = [[8, 1500], [30, 20000]]; // characters; the code of a ready phrase; how often, [times, ms]: you, and what we take from one other person (a little more: the line can bring two at once), and from all of them together
export const cleanText = v => [...String(typeof v === 'string' ? v : '').slice(0, 600).normalize('NFC').replace(/[\p{Z}\s]+/gu, ' ').replace(/(?![\u200d\ufe0f])[\p{C}\p{Default_Ignorable_Code_Point}\u2800]/gu, '').replace(/([\p{Extended_Pictographic}\p{Emoji_Modifier}\ufe0f]?)\u200d(?=(\p{Extended_Pictographic}?))/gu, (z, a, b) => (a && b ? z : a)).replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/ +/g, ' ').trim()].slice(0, LONG).join('').replace(/[\u200d ]+$/, '');
export const wordOf = v => { if (!isObj(v)) return null; if (v.q !== undefined) return typeof v.q === 'string' && PHRASE.test(v.q) ? { q: v.q } : null; const m = cleanText(v.m); return m ? { m } : null; };
export const createLimit = rules => { const L = [], keep = Math.max(...rules.map(r => r[1])); return now => { while (L.length && now - L[0] >= keep) L.shift(); let wait = 0; for (const [n, ms] of rules) { const a = L[L.length - n]; if (a != null) wait = Math.max(wait, a + ms - now); } if (wait <= 0) L.push(now); return Math.max(0, wait); }; }; // 0: go ahead, and it counts; more: so many ms too early
export const topicOf = (room, here) => (/^[a-z0-9-]{16,80}$/.test(room || '') && /^[a-z]{2,16}$/.test(here || '') ? `${room}-${here}` : null);
export const pace = n => Math.max(STEP, Math.round(1000 * n * n / BUDGET)); // ms between two messages: everybody hears everybody, so with more people everybody says less often (and more places at once)

// ------------------------------------------------------------ one place: [ms, x, y, z, yaw, vx, vy, vz, marks, does]
const r = (v, k) => Math.round((Number.isFinite(v) ? v : 0) * k) / k;
export function pack(at, t) { let f = 0; MARKS.forEach((k, i) => { if (at[k]) f |= 1 << i; }); return [Math.round(t), r(at.x, 100), r(at.y, 100), r(at.z, 100), r(wrap(at.yaw || 0), 100), r(at.vx, 10), r(at.vy, 10), r(at.vz, 10), f, Math.max(0, DOES.indexOf(at.anim || ''))]; }
export function unpack(a) {
  if (!Array.isArray(a) || a.length !== 10) return null; const v = [[0, 1e10], [-2000, 2000], [-500, 1500], [-2000, 2000], [-4, 4], [-60, 60], [-60, 60], [-60, 60], [0, 1023], [0, DOES.length - 1]].map(([lo, hi], i) => num(a[i], lo, hi)); if (v.includes(null)) return null;
  return { t: v[0], x: v[1], y: v[2], z: v[3], yaw: v[4], vx: v[5], vy: v[6], vz: v[7], f: v[8] | 0, does: v[9] | 0 };
}

// Where somebody is between two places we heard of. We look a little in the past, so there is always a next one to go to; how far follows from how often they come.
export function createTrack() {
  const L = []; let off = null, late = 400, seen = null;
  return {
    get empty() { return !L.length; }, get late() { return late; },
    add(list, now) { // now: when it came in, on our own clock
      for (const q of list) { const l = L.at(-1); if (l && q.t <= l.t) continue; L.push(q); } while (L.length > 40) L.shift(); const l = L.at(-1); if (!l) return; const o = now - l.t; off = off == null ? o : o < off ? o : off + Math.min(o - off, 1500) * 0.02; /* their clock against ours: the quickest message tells it best */
      const gap = seen == null ? 0 : now - seen; seen = now; const want = Math.min(4000, Math.max(320, (gap < KEEP - 800 ? gap : STEP) + 90 + (o - off) * 0.7)); late += (want - late) * (want > late ? 0.5 : 0.08);
    },
    at(now, o = {}) {
      if (!L.length) return null; const t = now - off - late; let i = L.length - 1; while (i > 0 && L[i].t > t) i--; const a = L[i], b = L[i + 1]; let m = a, stop = 0;
      Object.assign(o, { x: a.x, y: a.y, z: a.z, yaw: a.yaw, vx: a.vx, vy: a.vy, vz: a.vz });
      if (b && t > a.t) {
        const h = (b.t - a.t) / 1000, u = (t - a.t) / 1000 / h, far = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); if (u > 0.5) m = b;
        if (far > 24 * h + 3) { if (u > 0.5) Object.assign(o, { x: b.x, y: b.y, z: b.z, yaw: b.yaw, vx: b.vx, vy: b.vy, vz: b.vz }); } // a cloud took them along: there at once
        else { const u2 = u * u, u3 = u2 * u, k1 = 3 * u2 - 2 * u3, w = h > 0.6 ? 0 : h, m0 = (u3 - 2 * u2 + u) * w, m1 = (u3 - u2) * w; for (const [p, v] of [['x', 'vx'], ['y', 'vy'], ['z', 'vz']]) { o[p] = w ? a[p] * (1 - k1) + b[p] * k1 + a[v] * m0 + b[v] * m1 : a[p] + (b[p] - a[p]) * u; o[v] = a[v] + (b[v] - a[v]) * u; } o.yaw = wrap(a.yaw + wrap(b.yaw - a.yaw) * u); }
      } else if (t > a.t) { // nothing newer: a small step on, then stand
        const e = Math.min((t - a.t) / 1000, 0.25); stop = Math.min(1, Math.max(0, (t - a.t) / 1000 - 0.25) * 3); o.x += a.vx * e; o.z += a.vz * e; if (!(a.f & 1)) o.y += a.vy * e; for (const v of ['vx', 'vy', 'vz']) o[v] *= 1 - stop;
      }
      MARKS.forEach((k, j) => { o[k] = !!(m.f >> j & 1); }); if (stop >= 1 && Math.hypot(a.vx, a.vy, a.vz) > 0.5) { /* lost in the middle of a step: he just stands there */ o.ground = true; for (const k of MARKS) if (k !== 'ground' && k !== 'lift') o[k] = false; } o.anim = DOES[m.does] || null; return o;
    },
  };
}

// ------------------------------------------------------------ the line: Supabase Realtime, as far as we need it (the same words as wok/net.js, that was tried on the real one)
export const web = { now: () => performance.now(), setTimeout: (f, ms) => setTimeout(f, ms), clearTimeout: h => clearTimeout(h), random: Math.random };
export function createLine({ url, key, topic, msg, up = () => {}, connect = u => new WebSocket(u), T = web }) {
  const full = url.replace(/^http/, 'ws').replace(/\/+$/, '') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(key) + '&vsn=1.0.0', name = 'realtime:' + topic; let ws = null, ref = 0, join = null, on = false, shut = false, tries = 0, again = null, beat = null, asked = null, wait = null;
  const say = m => { try { ws.send(JSON.stringify(m)); return true; } catch { return false; } };
  function open() {
    again = null; if (shut) return; let s; try { s = ws = connect(full); } catch { return down(null); } wait = T.setTimeout(() => down(s), 10000);
    s.onopen = () => { if (ws === s) say({ topic: name, event: 'phx_join', ref: join = String(++ref), join_ref: join, payload: { config: { broadcast: { ack: false, self: false }, presence: { enabled: false, key: '' }, postgres_changes: [], private: false } } }); };
    s.onmessage = e => { if (ws === s) hear(e.data); }; s.onclose = () => { if (ws === s) down(s); }; s.onerror = () => {};
  }
  function down(s, ms = 0) { // away: try again, longer and longer apart
    if (s && ws !== s) return; for (const h of [wait, beat]) T.clearTimeout(h); if (s) { s.onopen = s.onmessage = s.onclose = null; try { s.close(); } catch { /* gone already */ } } ws = null; asked = null; if (on) { on = false; up(false); }
    if (!shut) { T.clearTimeout(again); again = T.setTimeout(open, Math.max(ms, Math.min(60000, 1000 * 2 ** Math.min(tries++, 6))) * (0.8 + 0.4 * T.random())); }
  }
  const pulse = () => { beat = T.setTimeout(() => { if (asked) return down(ws); asked = String(++ref); say({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: asked }); pulse(); }, 20000); };
  function hear(text) {
    if (typeof text !== 'string' || text.length > 20000) return; let m; try { m = JSON.parse(text); } catch { return; } if (!isObj(m)) return; const p = isObj(m.payload) ? m.payload : {};
    if (m.topic === 'phoenix') { if (m.ref === asked) asked = null; return; } if (m.topic !== name) return;
    if (m.event === 'broadcast') { if (typeof p.event === 'string' && isObj(p.payload)) msg(p.event, p.payload); return; }
    if (m.event === 'phx_reply' && m.ref === join) { T.clearTimeout(wait); if (p.status !== 'ok') { tries = Math.max(tries, 4); return down(ws); } if (!on) { on = true; tries = 0; pulse(); up(true); } return; }
    if (m.event === 'system' && p.status === 'error' || m.event === 'phx_error' || m.event === 'phx_close') down(ws, 15000); // too busy, or closed: a good while of silence
  }
  open();
  return {
    get up() { return on; }, send: (event, payload) => on && !(ws.bufferedAmount > 40000) && say({ topic: name, event: 'broadcast', ref: String(++ref), join_ref: join, payload: { type: 'broadcast', event, payload } }),
    close() { if (shut) return; shut = true; T.clearTimeout(again); if (on) say({ topic: name, event: 'phx_leave', payload: {}, ref: String(++ref), join_ref: join }); on = false; down(ws); },
  };
}

// ------------------------------------------------------------ who else is here
// me() -> { look }; here: the land; on: { come(P), go(P), wave(P), run(P, id, s), race(P, m), state(k) }     k: 'wait' | 'on' | 'none' (it does not work now)
export function createTogether({ ask, line, me, here, on = {}, T = web, before = null }) { // before: { id, name } who you were in this tab just now
  const people = new Map(), says = createLimit(SAYS), hall = createLimit(HALL), ears = new Map(); let id = Array.from({ length: 10 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(T.random() * 36)]).join(''), old = false, warned = -1e9; const t0 = T.now(), tell = (k, ...a) => { try { on[k]?.(...a); } catch (e) { console.error('together', e); } };
  let L = null, name = '?', shut = false, timer = null, out = [], held = null, last = null, sampled = -1e9, said = -1e9, at = null, dress = '', hello = 0, greeted = -1e9, misses = 0, state = 'wait', asked = 0;
  const later = (f, ms) => { T.clearTimeout(timer); timer = T.setTimeout(f, ms); }, set = k => { if (k !== state) { state = k; tell('state', k); } }, clock = () => T.now() - t0;
  async function begin() { // the name of today's channel. It changes every day; then we ask again
    const n = ++asked; let a = null; try { a = await ask(); } catch (e) { if (shut || n !== asked) return; set('none'); if (['network', 'slow', 'busy'].includes(e?.code) || misses < 1) later(begin, Math.min(300000, 15000 * 2 ** misses++)); return; } // an old server does not know the question: asked twice, then left alone
    if (shut || n !== asked) return; const topic = topicOf(a?.room, here); if (!topic) return set('none'); misses = 0; name = cleanName(a.name); if (before && before.name === name && idOf(before.id)) { id = before.id; old = true; } before = null; L?.send('b', { i: id }); L?.close(); forget(); L = line({ topic, msg: hear, up: v => { if (shut) return; if (v) { set('on'); hello = 2; if (old) { old = false; L?.send('b', { i: id }); } /* whoever still has you from before begins anew */ greet(); } else set('wait'); } });
    later(begin, Math.min(864e5, Math.max(60000, (num(a.until, 0, 1e14) ?? 0) - (num(a.now, 0, 1e14) ?? 0))) + 2000 + 20000 * T.random());
  }
  const forget = () => { for (const P of [...people.values()]) drop(P); }, drop = P => { if (people.delete(P.id)) tell('go', P); };
  const ear = (who, now) => { // how often somebody is heard: kept beside `people`, so going and coming back does not begin a new count; and one count for everybody together, for who takes a new `i` every time
    let e = ears.get(who); if (e) ears.delete(who); else { e = createLimit(HEARS); if (ears.size >= 60) ears.delete(ears.keys().next().value); } ears.set(who, e); return !e(now) && !hall(now); };
  const greet = (back = false) => { if (!at) return; greeted = T.now(); L?.send('hi', { i: id, n: name, l: cleanLook(me().look), t: 1 /* this version hears what is said */, a: back ? 0 : 1, s: pack(at, clock()) }); };
  function hear(k, m) {
    if (shut) return; const who = idOf(m.i); if (!who) return; const now = T.now(); if (who === id) { if (k === 't' && wordOf(m) && now - warned > 60000) { warned = now; tell('copy'); } return; } /* the line never brings back your own: somebody else writes under your name */ let P = people.get(who);
    if (k === 'b') { if (P) drop(P); return; }
    if (k === 'hi') {
      const s = unpack(m.s); if (!s) return; if (!P && people.size >= MOST) return; const fresh = !P; P ||= { id: who, name: '', look: null, track: createTrack(), heard: 0, waved: -1e9, run: null, hears: false, at(o) { return this.track.at(T.now(), o); } };
      if (fresh) P.name = cleanName(m.n); /* a name does not change on the way */ P.hears = m.t === 1; P.look = cleanLook(m.l); P.heard = now; P.track.add([s], now); if (fresh) { people.set(who, P); tell('come', P); } else tell('look', P); if (m.a) T.setTimeout(() => { if (!shut && people.has(who)) greet(true); }, 60 + 500 * T.random()); return;
    }
    if (!P) { if (people.size < MOST && !hello) hello = 1; return; } P.heard = now; // somebody we do not know yet: say hi again
    if (k === 's') { const l = Array.isArray(m.s) ? m.s.slice(0, 24).map(unpack) : [null]; if (!l.includes(null)) P.track.add(l, now); } else if (k === 'w') { if (now - P.waved > 900) { P.waved = now; tell('wave', P); } }
    else if (k === 'r') { const q = typeof m.r === 'string' && /^[a-z_]{3,24}$/.test(m.r) ? m.r : null, s = num(m.t, 0, 3600); if (q && s != null) tell('run', P, q, s); }
    else if (k === 'c') { const q = raceWord(m.c); if (q) tell('race', P, q); }
    else if (k === 't') { const q = wordOf(m); if (q && ear(who, now)) tell('word', P, q); }
  }
  const same = (a, b) => a && a[8] === b[8] && a[9] === b[9] && Math.hypot(a[1] - b[1], a[2] - b[2], a[3] - b[3]) < 0.04 && Math.abs(wrap(a[4] - b[4])) < 0.12;
  const flush = () => { if (!out.length) return; const s = out.slice(-24); if (L.send('s', { i: id, s })) { out = []; said = T.now(); } };
  begin();
  return {
    people, get id() { return id; }, get name() { return name; }, get state() { return state; },
    update(where) {
      if (shut) return; const now = T.now(), first = !at; at = where; for (const P of [...people.values()]) if (now - P.heard > LOST) drop(P); // also when it is our own line that is gone
      if (!L?.up) { out = []; return; } if (first) greet();
      const w = JSON.stringify(cleanLook(me().look)); if (w !== dress) { if (dress && people.size) greet(true); dress = w; } // you put something else on
      if (hello && now - greeted > 3000) { greeted = now; hello--; if (!people.size || hello === 0) greet(); if (people.size) hello = 0; } // the first hi can get lost: once more, and then it is quiet
      if (!people.size) { out = []; held = last = null; return; } if (now - sampled < STEP - 4) return; sampled = now - sampled < STEP * 2 ? sampled + STEP : now; const s = pack(at, clock());
      if (same(last, s)) { held = s; if (now - said > KEEP) { out.push(last = s); held = null; flush(); } return; }
      if (held && s[0] - held[0] < STEP * 2) out.push(held); held = null; out.push(last = s); if (out.length > 24) out.shift(); if (now - said >= pace(people.size + 1) - 8) flush();
    },
    wave() { return !!people.size && !!L?.send('w', { i: id }); }, run(r, t) { return !!people.size && !!L?.send('r', { i: id, r, t: Math.round(t * 100) / 100 }); }, race(m) { const c = raceWord(m); return !!c && !!people.size && !!L?.send('c', { i: id, c }); },
    say(v) { const q = wordOf(v); if (shut || !q || !L?.up || ![...people.values()].some(P => P.hears)) return -1; /* a page of before this version hears nothing */ const wait = says(T.now()); return wait || (L.send('t', { i: id, ...q }) ? 0 : -1); },
    close() { if (shut) return; L?.send('b', { i: id }); shut = true; T.clearTimeout(timer); L?.close(); L = null; forget(); },
  };
}
