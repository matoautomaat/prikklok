// ECHO ISLES: GUESTS. People from outside whom the owner invited: they play the game and reach nothing else. Tables: supabase/echo_guests.sql.
//   const G = makeGuests({ sql, secret })
//     G.join({ code, name, once }, from)     an invite and a play name -> { key, id, name }      from: the address of who asks, only ever kept as a hash of today
//     G.who(key) -> { id, name, now }        who holds this key; only ever looked up among guests. Nobody: 28000, as a colleague whose sign-in is over
//     G.owner(staff, action, args)           invite, invites, inviteOff, guestOff: only after isOwner (server.js asks that)
//     G.room({ id, name, now })              today's channel of the guests. G.hostRoom({ staff, name, now }): the same channel for the owner, under a play name
// Keys: `echoguest_` and 256 bits. The sign-in of a colleague is plain hex, so the one can never be taken for the other: server.js looks at
// the first letters and asks only one of the two. The database has hashes only, and no code or key is ever written in a log.
const PREFIX = 'echoguest_', KEY = /^echoguest_[0-9a-f]{64}$/, CODE = /^[A-Za-z0-9_-]{22}$/, ONCE = /^[0-9a-f]{32}$/, UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isGuestKey = token => typeof token === 'string' && token.startsWith(PREFIX); // also a broken one: it still never goes to the colleagues
export const LIMITS = { people: 5, days: 14, guests: 50, links: 20, mine: 20, all: 200, slot: 600 }; // people a link, days a link, guests in all, open links; tries in `slot` seconds from one address and from everybody
export const FRESH = 3e5; // ms a room name is good for at a guest's phone: after that it asks again, so who was removed is left behind in an old room
// no_invite is the one answer for a link that never was, is full, too old or taken back, and for a full house: nobody can find out which
export const GUEST_REFUSALS = ['no_invite', 'bad_name', 'slow', 'many'];
const no = code => { throw Object.assign(Error(code), { code }); };
const out = () => { throw Object.assign(Error('This invitation is no longer valid.'), { code: '28000' }); };
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''), bytes = new TextEncoder(), ms = d => (d == null ? null : new Date(d).getTime());
const hash = async text => hex(await crypto.subtle.digest('SHA-256', bytes.encode('wolkentuin-guest/' + text)));
const fresh = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); // 128 bits in 22 letters

// A play name: letters of any language and digits, one word, 2 to 14 of them (as many as stand above a head, cleanName in together.js) and at least two real letters. null: that is no name
export function playName(v) {
  const s = [...String(typeof v === 'string' ? v : '').slice(0, 80).normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]/gu, '').replace(/^\p{M}+/u, '').replace(/(\p{M}{2})\p{M}+/gu, '$1')];
  return s.length >= 2 && s.length <= 14 && s.filter(c => /\p{L}/u.test(c)).length >= 2 ? s.join('') : null;
}

// The address of who asks, for the limit on tries. Only what Cloudflare itself sets, in front of Supabase: one address, and a request that brings this header along is
// refused there (error 1000; developers.cloudflare.com, "Cloudflare HTTP headers" and "Error 1000"). Never x-forwarded-for: it begins with what the client wrote, and its last entry may be a
// machine of the platform, the same for everybody. Not there: '', and then only the limit for everybody counts. Of IPv6 the first half: one line at home has all the rest to itself
export function callerOf(headers) {
  const v = (headers.get('cf-connecting-ip') ?? '').trim().toLowerCase(); if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) return v;
  if (!/^[0-9a-f:]{2,39}$/.test(v) || !v.includes(':')) return '';
  const [a, b] = v.split('::'), l = a ? a.split(':') : [], r = b ? b.split(':') : [], all = b === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill('0'), ...r];
  return all.length === 8 ? all.slice(0, 4).map(q => q.replace(/^0+(?=.)/, '')).join(':') + '::/64' : '';
}

export function makeGuests({ sql, secret = '' }) {
  const made = async (what, n) => { const key = await crypto.subtle.importKey('raw', bytes.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', key, bytes.encode('wolkentuin/' + what))).slice(0, n * 2); };
  const DAY = 864e5;
  async function room(mark, name, now) { // another word in the same secret: whoever knows this name cannot work out the one of the colleagues. It changes every day and with every guest who is removed
    if (!secret) return { room: null, name: '', now, until: now + DAY };
    const day = Math.floor(now / DAY), [{ n }] = await sql`select count(*)::int as n from echo_guest.guests where not active`;
    return { room: 'sky-' + await made(`together-guests/${day}/${n}`, 16), name, who: await made(mark, 6), now, until: Math.min((day + 1) * DAY, now + FRESH) };
  }
  // Counted outside the transaction of join, so a refusal does not take the count back
  async function knock(from) {
    const slot = Math.floor(Date.now() / 1000 / LIMITS.slot), who = from ? await made(`guest-from/${Math.floor(Date.now() / DAY)}/${from}`, 12) : 'unknown';
    await sql`delete from echo_guest.tries where slot < ${slot - 1}`;
    const count = async w => (await sql`insert into echo_guest.tries (who, slot) values (${w}, ${slot}) on conflict (who, slot) do update set n = echo_guest.tries.n + 1 returning n`)[0].n;
    if (from && await count(who) > LIMITS.mine) no('slow'); // who is over his own limit does not use up that of everybody
    if (await count('all') > LIMITS.all) no('slow');
  }
  return {
    async join({ code, name, once } = {}, from = '') {
      if (!secret) no('no_invite');
      await knock(from);
      const play = playName(name); if (!play) no('bad_name');
      if (typeof code !== 'string' || !CODE.test(code) || typeof once !== 'string' || !ONCE.test(once)) no('no_invite');
      // The key follows from the secret, the link and a number only this phone knows: the answer got lost, it asks again and gets the same key, not a second place
      const codeHash = await hash('code/' + code), key = PREFIX + await made(`guest-key/${codeHash}/${once}`, 32), keyHash = await hash('key/' + key);
      const me = await sql.begin(async q => {
        await q`select set_config('statement_timeout', '8000', true), set_config('lock_timeout', '5000', true)`;
        await q`select pg_advisory_xact_lock(hashtext('echo_guest.join'))`; // one at a time: six at once with a link for five is five
        const [was] = await q`select id, name, active from echo_guest.guests where key_hash = ${keyHash}`; if (was) return was.active ? was : null;
        const [link] = await q`
          update echo_guest.invites set used = used + 1
           where code_hash = ${codeHash} and revoked_at is null and expires_at > now() and used < max_people
             and (select count(*) from echo_guest.guests where active) < ${LIMITS.guests} returning id`;
        return link ? (await q`insert into echo_guest.guests (name, key_hash, invite) values (${play}, ${keyHash}, ${link.id}) returning id, name`)[0] : null;
      });
      if (!me) no('no_invite');
      return { key, id: me.id, name: me.name };
    },
    async who(key) {
      if (!KEY.test(key)) out();
      const [me] = await sql`select id, name, last_seen < now() - interval '5 minutes' as old, (extract(epoch from clock_timestamp()) * 1000)::float8 as now from echo_guest.guests where key_hash = ${await hash('key/' + key)} and active`;
      if (!me) out();
      if (me.old) await sql`update echo_guest.guests set last_seen = now() where id = ${me.id}`;
      return { id: me.id, name: me.name, now: Math.floor(me.now) };
    },
    // the colleague who made the link this guest came with (db.js, acrossTickets): an id for the service, never told to a phone
    hostOf: async (q, id) => (await q`select i.made_by from echo_guest.guests g join echo_guest.invites i on i.id = g.invite where g.id = ${id} and g.active`)[0]?.made_by ?? null,
    room: ({ id, name, now }) => room(`guest-mate/${id}`, name, now),
    hostRoom: ({ staff, name, now }) => room(`guest-host/${staff}`, playName(name) ?? 'Host', now), // never the name of the staff app
    async owner(staff, action, args = {}) {
      const id = args?.id; if (action !== 'invite' && action !== 'invites' && !(typeof id === 'string' && UUID.test(id))) no('bad');
      if (action === 'inviteOff') await sql`update echo_guest.invites set revoked_at = now() where id = ${id} and revoked_at is null`;
      // Who is removed could come straight back with the link that brought him in: so that link goes too
      if (action === 'guestOff') await sql.begin(async q => {
        await q`select pg_advisory_xact_lock(hashtext('echo_guest.join'))`; // not between two halves of somebody coming in
        const [g] = await q`update echo_guest.guests set active = false, removed_at = now() where id = ${id} and active returning invite`;
        if (g) await q`update echo_guest.invites set revoked_at = now() where id = ${g.invite} and revoked_at is null`;
      });
      let made_ = null;
      if (action === 'invite') {
        if (!secret) no('many');
        const code = fresh(), codeHash = await hash('code/' + code);
        const [l] = await sql`
          insert into echo_guest.invites (code_hash, made_by, max_people, expires_at)
          select ${codeHash}, ${staff}::uuid, ${LIMITS.people}, now() + make_interval(days => ${LIMITS.days})
           where (select count(*) from echo_guest.invites where revoked_at is null and expires_at > now() and used < max_people) < ${LIMITS.links} returning id`;
        if (!l) no('many'); made_ = { id: l.id, code }; // the only time the code leaves the server
      }
      const links = await sql`select id, max_people, used, made_at, expires_at, revoked_at is null and expires_at > now() as open from echo_guest.invites i
        where (revoked_at is null and expires_at > now()) or exists (select 1 from echo_guest.guests g where g.invite = i.id and g.active) order by made_at desc limit 80`;
      const guests = await sql`select id, name, invite, last_seen from echo_guest.guests where active order by created_at limit 80`;
      return { ...(made_ && { made: made_ }), most: LIMITS.guests, links: links.map(l => ({ id: l.id, max: l.max_people, used: l.used, at: ms(l.made_at), until: ms(l.expires_at), open: l.open, guests: guests.filter(g => g.invite === l.id).map(g => ({ id: g.id, name: g.name, seen: ms(g.last_seen) })) })) };
    },
  };
}
