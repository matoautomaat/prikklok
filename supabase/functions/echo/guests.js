// ECHO ISLES: GUESTS. People from outside whom the owner invited: they play the game and reach nothing else. Tables: supabase/echo_guests.sql.
//   const G = makeGuests({ sql, secret })
//     G.join({ code, name, once }, from)     an invite and a play name -> { key, id, name }      from: the address of who asks, only ever kept as a hash of today
//     G.who(key) -> { id, name, now }        who holds this key; only ever looked up among guests. Nobody: 28000, as a colleague whose sign-in is over
//     G.owner(staff, action, args)           invite, invites, inviteOff, guestOff: only after isOwner (server.js asks that)
//     G.count(id, heavy)                     one more question of this guest; too many in ten minutes: slow
//     G.tidy(id), G.sweep()                  his own fights that are long over; what is left of who was removed weeks ago
//     G.room({ id, name, now })              today's channel of the guests. G.hostRoom({ staff, name, now }): the same channel for the owner, under a play name
// Keys: `echoguest_` and 256 bits. The sign-in of a colleague is plain hex, so the one can never be taken for the other: server.js looks at
// the first letters and asks only one of the two. The database has hashes only, and no code or key is ever written in a log.
const PREFIX = 'echoguest_', KEY = /^echoguest_[0-9a-f]{64}$/, CODE = /^[A-Za-z0-9_-]{22}$/, ONCE = /^[0-9a-f]{32}$/, UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isGuestKey = token => typeof token === 'string' && token.startsWith(PREFIX); // also a broken one: it still never goes to the colleagues
export const LIMITS = { people: 5, days: 14, guests: 50, links: 20, mine: 20, all: 200, slot: 600, calls: 1500, fights: 60, unused: 60, emptied: 28 }; // people a link, days a link, guests in all, open links; tries in `slot` seconds from one address, and wrong ones from everybody; questions of one guest in that time (the rules let about 900 through), and fights that are played again here; days a key lives without being used; days until the name and the game of who was removed are emptied
export const FRESH = 3e5; // ms a room name is good for at a guest's phone: after that it asks again, so who was removed is left behind in an old room
// no_invite is the one answer for a link that never was, is full, too old or taken back, and for a full house: nobody can find out which
// name_taken is only said to who holds a good link, or to who wants to be called Host. closed: the switch for all guests (index.ts, ECHO_GUESTS)
export const GUEST_REFUSALS = ['no_invite', 'bad_name', 'name_taken', 'slow', 'many', 'closed'];
const no = code => { throw Object.assign(Error(code), { code }); };
const DAY = 864e5;
// The secret ECHO_GUESTS as words: nothing -> open; 'off' -> closed; 'on 2027-03-01' -> open, and since that day (the last time it was opened). Anything else is a mistake, and then it stays closed.
// The day matters for erasing. While it is closed nobody can play, so the days without playing count from there at the earliest; and without a day nobody is ever taken out for not playing:
// whoever forgets it after a long pause erases nobody
export function gateOf(text, now = Date.now()) {
  const v = String(text ?? '').trim().toLowerCase(); if (!v) return { open: true, since: null };
  const d = /^on (\d{4}-\d\d-\d\d)$/.exec(v)?.[1], t = d ? Date.parse(d + 'T00:00:00Z') : NaN; if (!(t <= now + DAY) || new Date(t).toISOString().slice(0, 10) !== d) return { open: false, since: null };
  return { open: true, since: new Date(Math.min(t, now)).toISOString() };
}
const out = () => { throw Object.assign(Error('This invitation is no longer valid.'), { code: '28000' }); };
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''), bytes = new TextEncoder(), ms = d => (d == null ? null : new Date(d).getTime());
const hash = async text => hex(await crypto.subtle.digest('SHA-256', bytes.encode('wolkentuin-guest/' + text)));
const fresh = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); // 128 bits in 22 letters

// A play name: letters of any language and digits, one word, 2 to 14 of them (as many as stand above a head, cleanName in together.js) and at least two real letters. null: that is no name
export function playName(v) {
  const s = [...String(typeof v === 'string' ? v : '').slice(0, 80).replace(/\p{Default_Ignorable_Code_Point}/gu, '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]/gu, '').replace(/^\p{M}+/u, '').replace(/(\p{M}{2})\p{M}+/gu, '$1')];
  return s.length >= 2 && s.length <= 14 && s.filter(c => /\p{L}/u.test(c)).length >= 2 ? s.join('') : null;
}

// Two names that look the same are the same: capitals, accents, and letters of another alphabet or digits that look like a Latin one. Only to compare, never shown
const LIKE = Object.fromEntries(['人入', 'aаαɑΑА4', 'bвВβΒ', 'cсСϲ', 'dԁđ', 'eеЕεΕ3', 'gɡ', 'hһнНΗħ', 'jјЈ', 'kкКκΚ', 'liіІιΙıł1ӏ', 'mмМΜ', 'nпηΝ', 'oоОοΟσø0', 'pрРρΡ', 'qԛ', 'rгГ', 'sѕЅ5', 'tтТτΤŧƭ', 'uυμц', 'vνѵ', 'wԝωш', 'xхХχΧ', 'yуУΥγ', 'zζΖ'].flatMap(l => { const [a, ...r] = [...l]; return r.map(c => [c, a]); }));
export const foldName = n => [...String(n ?? '').normalize('NFKD').replace(/[\p{M}\p{Default_Ignorable_Code_Point}]/gu, '')].map(c => { const q = LIKE[c] ?? c.toLowerCase(); return LIKE[q] ?? q; }).join('').replace(/rn/g, 'm').replace(/vv/g, 'w');
const HOSTS = ['Host', '主人'].map(foldName); // what the owner is called when he gives no name: nobody else is

// Who comes in may use the alphabets of LIKE and Chinese, without the letters for sounds and for old books: many of those look like a Latin one too, and nobody can know them all
const READ = /^(?:\p{Script=Latin}|\p{Script=Greek}|\p{Script=Cyrillic}|\p{Script=Han}|\p{M}|[0-9])+$/u, ODD = /[\u0250-\u02af\u1d00-\u1dbf\ua720-\ua7ff]/u;

// The address of who asks, for the limit on tries. Only what Cloudflare itself sets, in front of Supabase: one address, and a request that brings this header along is
// refused there (error 1000; developers.cloudflare.com, "Cloudflare HTTP headers" and "Error 1000"). Never x-forwarded-for: it begins with what the client wrote, and its last entry may be a
// machine of the platform, the same for everybody. Not there: '', and then only the limit for everybody counts. Of IPv6 the first half: one line at home has all the rest to itself
export function callerOf(headers) {
  const v = (headers.get('cf-connecting-ip') ?? '').trim().toLowerCase(); if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) return v;
  if (!/^[0-9a-f:]{2,39}$/.test(v) || !v.includes(':')) return '';
  const [a, b] = v.split('::'), l = a ? a.split(':') : [], r = b ? b.split(':') : [], all = b === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill('0'), ...r];
  return all.length === 8 ? all.slice(0, 4).map(q => q.replace(/^0+(?=.)/, '')).join(':') + '::/64' : '';
}

export function makeGuests({ sql, secret = '', since = () => null }) {
  const made = async (what, n) => { const key = await crypto.subtle.importKey('raw', bytes.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', key, bytes.encode('wolkentuin/' + what))).slice(0, n * 2); };
  async function room(mark, name, now, id = null) { // another word in the same secret: whoever knows this name cannot work out the one of the colleagues. It changes every day and with every guest who is removed
    if (!secret) return { room: null, with: 'guests', name: '', now, until: now + DAY };
    const day = Math.floor(now / DAY), [{ n, here }] = id ? await sql`select count(*) filter (where not active)::int as n, coalesce(bool_or(id = ${id} and active), false) as here from echo_guest.guests` : await sql`select count(*)::int as n, true as here from echo_guest.guests where not active`;
    if (!here) out(); // removed between the two questions: he never hears the name of the room after him
    return { room: 'sky-' + await made(`together-guests/${day}/${n}`, 16), with: 'guests' /* the page of the owner goes nowhere without this word */, name, who: await made(mark, 6), now, until: Math.min((day + 1) * DAY, now + FRESH) };
  }
  // Counted outside every other transaction, so a refusal does not take the count back
  const slotNow = () => Math.floor(Date.now() / 1000 / LIMITS.slot);
  async function add(who) { const slot = slotNow(), [{ n }] = await sql`insert into echo_guest.tries (who, slot) values (${who}, ${slot}) on conflict (who, slot) do update set n = echo_guest.tries.n + 1 returning n`; if (n === 1) await sql`delete from echo_guest.tries where slot < ${slot - 1}`; return n; }
  const ends = q => q`greatest(last_seen, ${since()}::timestamptz) + make_interval(days => ${LIMITS.unused})`, lives = q => q`active and ${ends(q)} > now()`; // a key that is never used ends by itself, and its place is free again. greatest() leaves out a day that is not there
  return {
    async join({ code, name, once } = {}, from = '') {
      // What can never be right is not counted and never asked
      if (!secret || typeof code !== 'string' || !CODE.test(code) || typeof once !== 'string' || !ONCE.test(once)) no('no_invite');
      const play = playName(name); if (!play || !READ.test(play) || ODD.test(play)) no('bad_name'); const like = foldName(play); if (HOSTS.includes(like)) no('name_taken');
      if (from && await add(await made(`guest-from/${Math.floor(Date.now() / DAY)}/${from}`, 12)) > LIMITS.mine) no('slow');
      // The key follows from the secret, the link and a number only this phone knows: the answer got lost, it asks again and gets the same key, not a second place
      const codeHash = await hash('code/' + code), key = PREFIX + await made(`guest-key/${codeHash}/${once}`, 32), keyHash = await hash('key/' + key);
      const open = async q => (await q`select id from echo_guest.invites where code_hash = ${codeHash} and revoked_at is null and expires_at > now() and used < max_people and (select count(*) from echo_guest.guests where ${lives(q)}) < ${LIMITS.guests}`)[0];
      const known = async q => (await q`select id, name, ${lives(q)} as lives from echo_guest.guests where key_hash = ${keyHash}`)[0];
      // Somebody with a good link never waits for who tries wrong ones: only those count for everybody
      const wrong = async () => no(await add('all') > LIMITS.all ? 'slow' : 'no_invite');
      const was = await known(sql); if (was ? !was.lives : !await open(sql)) await wrong();
      const me = was ?? await sql.begin(async q => {
        await q`select set_config('statement_timeout', '8000', true), set_config('lock_timeout', '5000', true)`;
        await q`select pg_advisory_xact_lock(hashtext('echo_guest.join'))`; // one at a time: six at once with a link for five is five
        const now = await known(q); if (now) return now.lives ? now : null;
        if (!await open(q)) return null;
        if ((await q`select name from echo_guest.guests where ${lives(q)}`).some(g => foldName(g.name) === like)) return 'taken';
        const [link] = await q`update echo_guest.invites set used = used + 1 where code_hash = ${codeHash} and revoked_at is null and expires_at > now() and used < max_people returning id`;
        return link ? (await q`insert into echo_guest.guests (name, key_hash, invite) values (${play}, ${keyHash}, ${link.id}) returning id, name`)[0] : null;
      });
      if (me === 'taken') no('name_taken'); if (!me) await wrong();
      return { key, id: me.id, name: me.name };
    },
    async count(id, heavy = false) {
      const n = await add('guest/' + id); if (n % 100 === 0) await this.tidy(id).catch(e => console.error('echo tidy', e?.code ?? '')); // also for who never says hello again
      if (n > LIMITS.calls) no('slow');
      if (heavy && await add('fight/' + id) > LIMITS.fights) no('slow');
    },
    // His own fights and duels that are over: nobody asks for them after three days (HUNT_KEEP in the rules). Begun and never ended: after eight. A few hundred at a time, and only here: the tables of colleagues are left as they are
    async tidy(id) {
      await sql`delete from echo_guest.echo_fights where id in (select id from echo_guest.echo_fights where staff_id = ${id} and (done_at < now() - interval '3 days' or at < now() - interval '8 days') order by at limit 200)`;
      await sql`delete from echo_guest.echo_duels where id in (select id from echo_guest.echo_duels where staff_id = ${id} and (done_at < now() - interval '3 days' or at < now() - interval '8 days') order by at limit 200)`;
    },
    // Who was removed weeks ago: no name and no game any more. The row itself stays, switched off: the name of the room counts them
    async sweep() {
      await sql.begin(async q => {
        if (since()) await q`update echo_guest.guests set active = false, removed_at = ${ends(q)} where active and ${ends(q)} <= now()`; // a key that ended by itself: out since that day, and emptied like who was removed. Never while the game is closed for guests, or when nobody said since when it is open (gateOf)
        const ids = (await q`update echo_guest.guests set name = null where id in (select id from echo_guest.guests where not active and name is not null and removed_at < now() - make_interval(days => ${LIMITS.emptied}) limit 20) returning id`).map(g => g.id);
        for (const t of ids.length ? ['echo_fights', 'echo_duels', 'echo_creatures', 'echo_players'] : []) await q`delete from ${q('echo_guest.' + t)} where staff_id = any (string_to_array(${ids.join(',')}, ',')::uuid[])`;
      });
    },
    async who(key) {
      if (!KEY.test(key)) out();
      const [me] = await sql`select id, name, last_seen < now() - interval '5 minutes' as old, (extract(epoch from clock_timestamp()) * 1000)::float8 as now from echo_guest.guests where key_hash = ${await hash('key/' + key)} and ${lives(sql)}`;
      if (!me) out();
      if (me.old) await sql`update echo_guest.guests set last_seen = now() where id = ${me.id}`;
      return { id: me.id, name: me.name, now: Math.floor(me.now) };
    },
    // the colleague who made the link this guest came with (db.js, acrossTickets): an id for the service, never told to a phone
    hostOf: async (q, id) => (await q`select i.made_by from echo_guest.guests g join echo_guest.invites i on i.id = g.invite where g.id = ${id} and g.active`)[0]?.made_by ?? null,
    room: ({ id, name, now }) => room(`guest-mate/${id}`, name, now, id),
    hostRoom: ({ staff, name, now }) => room(`guest-host/${staff}`, playName(name) ?? 'Host', now), // never the name of the staff app
    async owner(staff, action, args = {}) {
      const id = args?.id, people = args?.people ?? 1; if (action === 'invite' && !(Number.isInteger(people) && people >= 1 && people <= LIMITS.people)) no('bad'); if (action !== 'invite' && action !== 'invites' && !(typeof id === 'string' && UUID.test(id))) no('bad');
      if (action === 'inviteOff') await sql`update echo_guest.invites set revoked_at = now() where id = ${id} and revoked_at is null`;
      // One person can take every place of a link. So everybody who came with it goes, unless the owner says `only` this one. The link closes either way, or he would come straight back
      if (action === 'guestOff') await sql.begin(async q => {
        await q`select pg_advisory_xact_lock(hashtext('echo_guest.join'))`; // not between two halves of somebody coming in
        const [g] = await q`select invite from echo_guest.guests where id = ${id} and active`;
        if (g) await q`update echo_guest.guests set active = false, removed_at = now() where active and ${args.only === true ? q`id = ${id}` : q`invite = ${g.invite}`}`;
        if (g) await q`update echo_guest.invites set revoked_at = now() where id = ${g.invite} and revoked_at is null`;
      });
      await this.sweep(); let made_ = null;
      if (action === 'invite') {
        if (!secret) no('many');
        const code = fresh(), codeHash = await hash('code/' + code);
        const [l] = await sql`
          insert into echo_guest.invites (code_hash, made_by, max_people, expires_at)
          select ${codeHash}, ${staff}::uuid, ${people}, now() + make_interval(days => ${LIMITS.days})
           where (select count(*) from echo_guest.invites where revoked_at is null and expires_at > now() and used < max_people) < ${LIMITS.links} returning id`;
        if (!l) no('many'); made_ = { id: l.id, code }; // the only time the code leaves the server
      }
      const links = await sql`select id, max_people, used, made_at, expires_at, revoked_at is null and expires_at > now() as open from echo_guest.invites i
        where (revoked_at is null and expires_at > now()) or exists (select 1 from echo_guest.guests g where g.invite = i.id and g.active) order by made_at desc limit 80`;
      const guests = await sql`select id, name, invite, last_seen from echo_guest.guests where active order by last_seen desc limit 80`, marks = new Map(); for (const g of secret ? guests : []) marks.set(g.id, await made(`guest-mate/${g.id}`, 6)); // mark: as in the room, so the owner sees who of them is there now
      return { ...(made_ && { made: made_ }), most: LIMITS.guests, links: links.map(l => ({ id: l.id, max: l.max_people, used: l.used, at: ms(l.made_at), until: ms(l.expires_at), open: l.open, guests: guests.filter(g => g.invite === l.id).map(g => ({ id: g.id, name: g.name, mark: marks.get(g.id) ?? null, seen: ms(g.last_seen) })) })) };
    },
  };
}
