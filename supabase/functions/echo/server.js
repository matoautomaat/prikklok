// ECHO ISLES on the server: who is asking, then the rules (rules/core.js) on the database (db.js).
// index.ts puts this behind a web address; tests/echo/server.test.mjs runs it on a Postgres of its own.
import { createCore, ALL_REFUSALS } from './rules/core.js';
import { makeDb } from './db.js';
import { makeGuests, isGuestKey, GUEST_REFUSALS } from './guests.js'; // GUESTS: people from outside, with tables and keys of their own
import './rules/tale_foes.js'; import './rules/tales.js'; import './rules/snow.js'; import './rules/orders.js'; import './rules/skyrace.js'; // core.js asks for it when it is needed; named here so that it always goes along

export const MAX_BODY = 24000; // entire request, including the token and any combat recording
const dice = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

// A phone tells that its picture went black (web/sky/echo/watch.js): a few numbers and short words for the log, never who it was
export const troubleOf = a => JSON.stringify(Object.fromEntries(['why', 'ph', 'sec', 'land', 'tier', 'lean', 'px'].map(k => [k, a?.[k]]).filter(([, v]) => Number.isFinite(v) || typeof v === 'string' && /^[a-z]{1,12}$/.test(v))));


// Playing together (web/sky/echo/together.js): the name of today's channel, for who is signed in and asks for it. Nobody can work it out without the secret
// of the server, and tomorrow it is another one. Nothing is written down: who asked, and when, is not kept anywhere, not in the log either. (When somebody was last in the game: the action `seen` in rules/core.js.)
// `who`: a mark that is always the same for the same person, so that a colleague you do not want to hear stays quiet after he closes the app. It cannot be turned back into a staff number.
const DAY = 864e5, first = name => String(name ?? '').trim().split(/\s+/)[0] || '?';
export async function togetherToday({ secret, name, now, staff = null }) {
  if (!secret) return { room: null, name: '', now, until: now + DAY };
  const day = Math.floor(now / DAY), text = new TextEncoder(), key = await crypto.subtle.importKey('raw', text.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const made = async (what, n) => [...new Uint8Array(await crypto.subtle.sign('HMAC', key, text.encode('wolkentuin/' + what))).slice(0, n)].map(b => b.toString(16).padStart(2, '0')).join('');
  return { room: 'sky-' + await made(`together/${day}`, 16), name: first(name), ...(staff == null ? {} : { who: await made(`mate/${staff}`, 6) }), now, until: (day + 1) * DAY };
}

// Ordinary staff and turn-based requests never need to load the replay graph.
// An explicit null provider is the server rollback switch.
// bosses: which of the big ones fight in real time (rules/hunt.js). Each only after its longest fight was measured (tests/sky/giants-open.test.mjs);
// who is not in the list stays turn by turn (duel.js).
export const OPEN_GIANTS = ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle', 'bellhart', 'skerrok', 'croaker', 'plough', 'empress', 'ashyoke', 'uninvited', 'knell', 'ozmarel', 'vhorrak', 'vesper'];
// How smooth the game runs on a phone (web/sky/main.js, every minute): only these numbers and two small words, never who it is.
export const speedOf = a => JSON.stringify(Object.fromEntries(['fps', 'late', 'js', 'long', 'step', 'tier', 'px', 'sec', 'land', 'ph', 'calls', 'tri', 'geo', 'tex', 'prog', 'lean', 'mode', 'rate', 'saves', 'sums', 'build', 'draw', 'again', 'heat', 'cool', 'idle', 'mps', 'thrift'].map(k => [k, a?.[k]]).filter(([, v]) => Number.isFinite(v) || typeof v === 'string' && /^[a-z]{1,12}$/.test(v))));
export const verifiedHunts = async () => ({ ...(await import('./sky/combat/profile_server.js')).serverEngine, bosses: OPEN_GIANTS });
/** @param {{sql: import('npm:postgres@3.4.5').Sql, roll?: typeof dice, secret?: string, realtime?: typeof verifiedHunts | null}} options */
// Who may open every spell to try it out (the switch in the settings): a mark that cannot be turned back into a staff number.
export const TESTERS = ['2363b1fc6023f7745d99677efad87a355c3c008f2d204c032f665187390a5498'];
const markOf = async (word, staff) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(word + staff)))].map(b => b.toString(16).padStart(2, '0')).join('');
export const isTester = async staff => TESTERS.includes(await markOf('sky-tester/', staff));
// LEVELS: whose own screen goes on counting from the level of before the great levelling (rebase in rules/mood.js). For the eye only.
export const SHOWN = ['34ac566030d4bb75f0c8b62c2811b2e066160ec1a97ba44ebfab3daceff2b3c3'];
export const isShown = async staff => SHOWN.includes(await markOf('sky-shown/', staff));
// GUESTS: who may invite people from outside and take that back. A list of its own, so that somebody who may test one day does not invite as well.
export const OWNERS = [TESTERS[0]];
const HOST = ['invite', 'invites', 'inviteOff', 'guestOff'];
// guestSql: connections of their own for guests, so that they never hold one a colleague waits for. open(): the switch for all guests at once, since(): the day it was opened (index.ts, gateOf in guests.js)
export function makeEcho({ sql, guestSql = sql, open = () => true, since = () => null, roll = dice, secret = '', realtime = verifiedHunts, owners = OWNERS }) {
  const isOwner = async staff => owners.includes(await markOf('sky-tester/', staff)), guests = makeGuests({ sql: guestSql, secret, since }), hosts = makeGuests({ sql, secret, since }), shut = () => { if (!open()) throw Object.assign(Error('closed'), { code: 'closed' }); };
  // A fight of the owner and a guest side by side counts for both (acrossTickets in db.js). Nobody else's does, and nothing else goes across
  const core = createCore(makeDb(sql, { over: async (q, staff) => (open() && await isOwner(staff) ? { guests: true } : null) }), undefined, realtime);
  const outside = createCore(makeDb(guestSql, { guests: true, over: async (q, id) => { const owner = await guests.hostOf(q, id); return owner && await isOwner(owner) ? { owner } : null; } }), undefined, realtime);
  async function guest({ token, action, args }) { // never goes near current_staff, and every table it reaches is one of guests
    shut(); const me = await guests.who(token); await guests.count(me.id, action === 'huntEnd' && typeof args?.tape === 'string' && !args.more); // the last part of a recording: that fight is played again here. Asking how it went, or leaving, is not
    if (action === 'me') return { id: me.id, name: me.name }; // the page with a key out of a personal link
    if (action === 'together') return guests.room(me);
    if (action === 'trouble') { console.log('echo trouble', troubleOf(args)); return {}; }
    if (action === 'speed') { console.log('echo speed', speedOf(args)); return {}; }
    const a = await outside.run({ staff: me.id, action, args: args ?? {}, now: me.now, roll });
    if (action === 'hello') await guests.tidy(me.id).then(() => guests.sweep()).catch(e => console.error('echo tidy', e?.code ?? ''));
    return a;
  }
  return async function run({ token, action, args } = {}, from = '') {
    if (isGuestKey(token)) return guest({ token, action, args });
    if (action === 'join') { shut(); return guests.join(args ?? {}, from); } // nobody is signed in yet
    // the time of the database: one clock for everybody, whichever machine answers
    const [me] = await sql`select s.id, s.name, (extract(epoch from clock_timestamp()) * 1000)::float8 as now from app_private.current_staff(${typeof token === 'string' ? token : ''}) s`;
    if ((HOST.includes(action) || action === 'together' && args?.with === 'guests') && await isOwner(me.id)) {
      if (action === 'together' || action === 'invite') shut();
      return action === 'together' ? hosts.hostRoom({ staff: me.id, name: args.name, now: Math.floor(me.now) }) : { ...await hosts.owner(me.id, action, args ?? {}), ...(!open() && { closed: true }) };
    }
    if (action === 'together' && args?.with === 'guests') throw Object.assign(Error('bad'), { code: 'bad' }); // not the room of the colleagues by mistake
    if (action === 'together') return togetherToday({ secret, name: me.name, now: Math.floor(me.now), staff: me.id });
    if (action === 'trouble') { console.log('echo trouble', troubleOf(args)); return {}; }
    if (action === 'speed') { console.log('echo speed', speedOf(args)); return {}; }
    if (action === 'hello' && await isOwner(me.id)) await hosts.sweep().catch(e => console.error('echo sweep', e?.code ?? '')); // what guests are told about erasing is also true when no guest plays any more
    return core.run({ staff: me.id, tester: await isTester(me.id), shown: await isShown(me.id), action, args: args ?? {}, now: Math.floor(me.now), roll });
  };
}

// What the app hears when it did not work: { status, body }. A refusal of the rules is its own word (`message` = `code`,
// the store looks at that). Trouble with the database is a 503 without a word: the store tries again by itself.
// Anything else is ours to repair: it goes in the log, and the app hears no details.
export function sayNo(e, log = console.error) {
  const code = e?.code;
  if (code === '28000') return { status: 401, body: { code, message: e.message } };
  if (code === 'P0001') return { status: 403, body: { code, message: e.message } }; // an account that can only look
  if (ALL_REFUSALS.includes(code) || GUEST_REFUSALS.includes(code)) return { status: 400, body: { code, message: code } };
  log('echo', code ?? '', e?.stack ?? String(e));
  if (/^(08|40|53|55|57)...$|^CONNECT|^E(CONN|PIPE|TIMEDOUT|HOST|NOTFOUND)/.test(code ?? '')) return { status: 503, body: { code: 'busy' } };
  return { status: 400, body: { code: 'refused', message: 'refused' } };
}
